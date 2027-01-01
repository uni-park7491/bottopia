-- Apply after canvas_credits and credit_coupons. Records are private, manual
-- accounting notes. Neither routine can move credits, run ads or transfer money.
begin;

create table public.boto_settlement_entries (
  order_ref text not null check (order_ref ~ '^[A-Z0-9][A-Z0-9._/-]{0,47}$'),
  revision integer not null check (revision > 0),
  request_id uuid not null unique,
  actor_id uuid not null references auth.users(id),
  recorded_at timestamptz not null default now(),
  day date not null check (day between date '2000-01-01' and date '2099-12-31'),
  label text not null check (length(trim(label)) between 1 and 80 and label !~ '[[:cntrl:]]'),
  status text not null check (status in ('draft', 'verified', 'void')),
  evidence text not null check (length(evidence) <= 200 and evidence !~ '[[:cntrl:]]'),
  fee bigint not null check (fee between 0 and 100000000000),
  received bigint not null check (received between 0 and fee),
  media bigint not null check (media between 0 and 100000000000),
  labor bigint not null check (labor between 0 and 100000000000),
  production bigint not null check (production between 0 and 100000000000),
  trial bigint not null check (trial between 0 and 100000000000),
  coupon bigint not null check (coupon between 0 and 100000000000),
  other bigint not null check (other between 0 and 100000000000),
  primary key (order_ref, revision),
  check (status = 'draft' or length(trim(evidence)) >= 4),
  check (status <> 'draft' or received = 0),
  check (status <> 'verified' or day <= (recorded_at at time zone 'Asia/Seoul')::date)
);
create index boto_settlement_actor on public.boto_settlement_entries(actor_id);
create index boto_settlement_recent on public.boto_settlement_entries(order_ref, revision desc);
alter table public.boto_settlement_entries enable row level security;
revoke all on public.boto_settlement_entries from public, anon, authenticated, service_role;
grant select, insert on public.boto_settlement_entries to service_role;

-- The server checks getOwnerUser(), Origin and rate limits before supplying
-- p_actor. Retries reuse the exact entry, edits append a new immutable revision.
create function public.boto_settlement_save(p_actor uuid, p_request uuid, p_expected integer, p_entry jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  prior public.boto_settlement_entries;
  saved public.boto_settlement_entries;
  item public.boto_settlement_entries;
begin
  if p_actor is null or p_request is null or p_expected is null or p_expected < 0
    or p_entry is null or jsonb_typeof(p_entry) <> 'object' then
    raise exception 'invalid_entry';
  end if;
  item := jsonb_populate_record(null::public.boto_settlement_entries, p_entry);
  if item.order_ref is null or p_entry <> (to_jsonb(item) - array['request_id','actor_id','recorded_at','revision']) then
    raise exception 'invalid_entry';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_request::text, 6201));
  select * into saved from public.boto_settlement_entries where request_id = p_request;
  if found then
    if saved.actor_id <> p_actor or saved.revision - 1 <> p_expected
      or p_entry <> (to_jsonb(saved) - array['request_id','actor_id','recorded_at','revision']) then
      raise exception 'revision_conflict';
    end if;
    return jsonb_build_object('revision', saved.revision, 'replayed', true);
  end if;
  perform pg_advisory_xact_lock(hashtextextended(item.order_ref, 6202));
  select * into prior from public.boto_settlement_entries
    where order_ref = item.order_ref order by revision desc limit 1;
  if coalesce(prior.revision, 0) <> p_expected or prior.status = 'void'
    or (prior.status = 'verified' and item.status = 'draft')
    or (item.status = 'void' and (prior.revision is null or
      (to_jsonb(prior) - array['request_id','actor_id','recorded_at','revision','status','evidence'])
        <> (p_entry - array['status','evidence']))) then
    raise exception 'revision_conflict';
  end if;
  insert into public.boto_settlement_entries
    (order_ref, revision, request_id, actor_id, day, label, status, evidence, fee, received, media, labor, production, trial, coupon, other)
  values
    (item.order_ref, p_expected + 1, p_request, p_actor, item.day, item.label, item.status, item.evidence,
     item.fee, item.received, item.media, item.labor, item.production, item.trial, item.coupon, item.other)
  returning * into saved;
  return jsonb_build_object('revision', saved.revision, 'replayed', false);
end;
$$;

-- A single stable statement supplies one snapshot. Filter by day only AFTER
-- choosing the newest revision to prevent a corrected order from being counted
-- in two periods. Coupon grants are identified by FK, never by free-text reason.
create function public.boto_settlement_report(p_from date, p_to date)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
  t0 timestamptz := p_from::timestamp at time zone 'Asia/Seoul';
  t1 timestamptz := (p_to + 1)::timestamp at time zone 'Asia/Seoul';
  result jsonb;
begin
  if p_from is null or p_to is null or p_from < date '2000-01-01' or p_to > date '2099-12-31'
    or p_to - p_from not between 0 and 365 then raise exception 'invalid_period'; end if;
  with latest as (
    select distinct on (order_ref) * from public.boto_settlement_entries
      order by order_ref, revision desc
  ), orders as (
    select * from latest where day between p_from and p_to
      order by day desc, order_ref limit 1001
  ), flow as (
    select
      coalesce(sum(l.amount) filter (where l.kind='grant' and r.grant_id is null),0) as grants,
      coalesce(sum(l.amount) filter (where l.kind='grant' and r.grant_id is not null),0) as coupons,
      coalesce(sum(l.amount) filter (where l.kind='reserve'),0) as reservations,
      coalesce(sum(l.amount) filter (where l.kind='capture'),0) as spent,
      coalesce(sum(l.amount) filter (where l.kind='release'),0) as returned,
      coalesce(sum(o.actual_cost_microusd) filter (where l.kind in ('capture','release')),0) as cost_microusd,
      count(*) filter (where l.kind in ('capture','release') and o.actual_cost_microusd is null) as missing_costs,
      count(*) filter (where l.kind in ('capture','release') and o.actual_cost_microusd is not null) as known_costs
    from public.boto_credit_ledger l
      left join public.boto_credit_redemptions r on r.grant_id=l.id
      left join public.boto_credit_operations o on o.id=l.operation_id
    where l.created_at >= t0 and l.created_at < t1
  ), balances as (
    select coalesce(sum(available),0) as available, coalesce(sum(reserved),0) as reserved
    from public.boto_credit_wallets
  ), pending as (
    select id, provider, model, state, credits, created_at
    from public.boto_credit_operations where state in ('submitting','queued','running','unknown')
  )
  select jsonb_build_object(
    'asOf', now(),
    'orders', coalesce((select jsonb_agg(to_jsonb(orders) - array['actor_id','request_id'] order by day desc, order_ref) from orders),'[]'::jsonb),
    'flow', (select to_jsonb(flow) from flow),
    'balances', (select to_jsonb(balances) from balances),
    'pending', coalesce((select jsonb_agg(to_jsonb(pending) order by created_at,id) from pending),'[]'::jsonb)
  ) into result;
  if jsonb_array_length(result->'orders') > 1000 then raise exception 'period_too_large'; end if;
  return result;
end;
$$;

revoke all on function public.boto_settlement_save(uuid,uuid,integer,jsonb), public.boto_settlement_report(date,date)
  from public, anon, authenticated;
grant execute on function public.boto_settlement_save(uuid,uuid,integer,jsonb), public.boto_settlement_report(date,date)
  to service_role;
commit;
