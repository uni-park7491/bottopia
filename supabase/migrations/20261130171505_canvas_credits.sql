begin;

create table public.boto_credit_wallets (
  user_id uuid primary key references auth.users(id),
  available bigint not null default 0 check (available >= 0),
  reserved bigint not null default 0 check (reserved >= 0),
  updated_at timestamptz not null default now(),
  check (available + reserved <= 1000000000)
);
create table public.boto_credit_pool (
  id text primary key check (id = 'generation'),
  max_active integer not null default 4 check (max_active = 4)
);
insert into public.boto_credit_pool(id) values ('generation');
create table public.boto_credit_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  operation_id uuid not null,
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  provider text not null check (provider in ('sume','kie','beat','opensand')),
  model text not null check (length(model) between 1 and 80),
  credits bigint not null check (credits between 1 and 1000000),
  price_version text not null check (length(price_version) between 1 and 80),
  estimated_cost_microusd bigint not null check (estimated_cost_microusd between 1 and 1000000000),
  actual_cost_microusd bigint check (actual_cost_microusd between 0 and 1000000000),
  state text not null default 'submitting' check (state in ('submitting','queued','running','unknown','succeeded','failed')),
  task_id text check (task_id ~ '^[A-Za-z0-9_-]{1,180}$'),
  receipt text check (length(receipt) <= 3000),
  error_code text check (error_code ~ '^[A-Za-z0-9_]{1,80}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id,operation_id)
);
create unique index boto_credit_provider_task on public.boto_credit_operations(provider,task_id) where task_id is not null;
create index boto_credit_operations_user on public.boto_credit_operations(user_id,created_at desc);
create index boto_credit_operations_active on public.boto_credit_operations(state) where state in ('submitting','queued','running','unknown');
create table public.boto_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  actor_id uuid not null references auth.users(id),
  operation_id uuid references public.boto_credit_operations(id),
  request_id uuid,
  kind text not null check (kind in ('grant','reserve','capture','release')),
  amount bigint not null check (amount between 1 and 1000000),
  available_delta bigint not null,
  reserved_delta bigint not null,
  reason text check (length(reason) <= 200),
  created_at timestamptz not null default now(),
  check ((kind='grant' and request_id is not null and operation_id is null and available_delta=amount and reserved_delta=0)
    or (kind='reserve' and request_id is null and operation_id is not null and available_delta=-amount and reserved_delta=amount)
    or (kind='capture' and request_id is null and operation_id is not null and available_delta=0 and reserved_delta=-amount)
    or (kind='release' and request_id is null and operation_id is not null and available_delta=amount and reserved_delta=-amount))
);
create unique index boto_credit_grant_once on public.boto_credit_ledger(request_id) where kind='grant';
create unique index boto_credit_reserve_once on public.boto_credit_ledger(operation_id) where kind='reserve';
create unique index boto_credit_settle_once on public.boto_credit_ledger(operation_id) where kind in ('capture','release');
create index boto_credit_ledger_user on public.boto_credit_ledger(user_id,created_at desc);

alter table public.boto_credit_wallets enable row level security;
alter table public.boto_credit_pool enable row level security;
alter table public.boto_credit_operations enable row level security;
alter table public.boto_credit_ledger enable row level security;
revoke all on public.boto_credit_wallets,public.boto_credit_pool,public.boto_credit_operations,public.boto_credit_ledger from public,anon,authenticated;
grant select,insert,update on public.boto_credit_wallets,public.boto_credit_operations to service_role;
grant select,update on public.boto_credit_pool to service_role;
grant select,insert on public.boto_credit_ledger to service_role;

create function public.boto_credit_ledger_immutable() returns trigger
language plpgsql security invoker set search_path='' as $$
begin raise exception using errcode='P0001',message='ledger_immutable'; end;
$$;
create trigger boto_credit_ledger_immutable before update or delete on public.boto_credit_ledger
for each row execute function public.boto_credit_ledger_immutable();
revoke all on function public.boto_credit_ledger_immutable() from public,anon,authenticated;

-- Invoked only by the server after getOwnerUser and same-site/rate checks.
create function public.boto_credit_grant(p_actor uuid,p_user uuid,p_amount bigint,p_request uuid,p_reason text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare w public.boto_credit_wallets; e public.boto_credit_ledger;
begin
  if p_actor is null or p_user is null or p_request is null or p_amount is null or p_amount<1 or p_amount>1000000 or p_reason is null or length(trim(p_reason)) not between 1 and 200 then
    raise exception using errcode='P0001',message='invalid_grant';
  end if;
  -- Serialize the idempotency key even when a retry changes the recipient.
  perform pg_advisory_xact_lock(hashtextextended(p_request::text,1901));
  select * into e from public.boto_credit_ledger where request_id=p_request and kind='grant';
  if found then
    if e.actor_id<>p_actor or e.user_id<>p_user or e.amount<>p_amount or e.reason<>trim(p_reason) then raise exception using errcode='P0001',message='idempotency_conflict'; end if;
    select * into w from public.boto_credit_wallets where user_id=p_user;
    return jsonb_build_object('grant',jsonb_build_object('id',e.id,'amount',e.amount,'createdAt',e.created_at,'reason',e.reason),'wallet',jsonb_build_object('availableCredits',w.available,'reservedCredits',w.reserved),'replayed',true);
  end if;
  if not exists(select 1 from public.profiles where id=p_user) then raise exception using errcode='P0001',message='member_not_found'; end if;
  insert into public.boto_credit_wallets(user_id) values(p_user) on conflict do nothing;
  select * into w from public.boto_credit_wallets where user_id=p_user for update;
  if w.available+w.reserved+p_amount>1000000000 then raise exception using errcode='P0001',message='wallet_limit'; end if;
  update public.boto_credit_wallets set available=available+p_amount,updated_at=now() where user_id=p_user returning * into w;
  insert into public.boto_credit_ledger(user_id,actor_id,request_id,kind,amount,available_delta,reserved_delta,reason)
  values(p_user,p_actor,p_request,'grant',p_amount,p_amount,0,trim(p_reason)) returning * into e;
  return jsonb_build_object('grant',jsonb_build_object('id',e.id,'amount',e.amount,'createdAt',e.created_at,'reason',e.reason),'wallet',jsonb_build_object('availableCredits',w.available,'reservedCredits',w.reserved),'replayed',false);
end;
$$;

create function public.boto_credit_reserve(p_user uuid,p_operation uuid,p_fingerprint text,p_provider text,p_model text,p_credits bigint,p_price_version text,p_cost_microusd bigint)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare o public.boto_credit_operations; w public.boto_credit_wallets; n integer;
begin
  if p_user is null or p_operation is null or p_fingerprint is null or p_fingerprint!~'^[a-f0-9]{64}$' or p_provider is null or p_provider not in ('sume','kie','beat','opensand') or p_model is null or length(p_model) not between 1 and 80 or p_credits is null or p_credits not between 1 and 1000000 or p_price_version is null or length(p_price_version) not between 1 and 80 or p_cost_microusd is null or p_cost_microusd not between 1 and 1000000000 then
    raise exception using errcode='P0001',message='invalid_reservation';
  end if;
  perform 1 from public.boto_credit_pool where id='generation' for update;
  if not found then raise exception using errcode='P0001',message='pool_unavailable'; end if;
  select * into o from public.boto_credit_operations where user_id=p_user and operation_id=p_operation;
  if found then
    if o.fingerprint<>p_fingerprint or o.provider<>p_provider or o.model<>p_model then raise exception using errcode='P0001',message='idempotency_conflict'; end if;
    return jsonb_build_object('created',false,'operation',to_jsonb(o));
  end if;
  select count(*) into n from public.boto_credit_operations where state in ('submitting','queued','running','unknown');
  if n>=4 then raise exception using errcode='P0001',message='queue_full'; end if;
  insert into public.boto_credit_wallets(user_id) values(p_user) on conflict do nothing;
  select * into w from public.boto_credit_wallets where user_id=p_user for update;
  if w.available<p_credits then raise exception using errcode='P0001',message='insufficient_credits'; end if;
  update public.boto_credit_wallets set available=available-p_credits,reserved=reserved+p_credits,updated_at=now() where user_id=p_user;
  insert into public.boto_credit_operations(user_id,operation_id,fingerprint,provider,model,credits,price_version,estimated_cost_microusd)
  values(p_user,p_operation,p_fingerprint,p_provider,p_model,p_credits,p_price_version,p_cost_microusd) returning * into o;
  insert into public.boto_credit_ledger(user_id,actor_id,operation_id,kind,amount,available_delta,reserved_delta)
  values(p_user,p_user,o.id,'reserve',p_credits,-p_credits,p_credits);
  return jsonb_build_object('created',true,'operation',to_jsonb(o));
end;
$$;

create function public.boto_credit_attach(p_user uuid,p_operation uuid,p_task text,p_receipt text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare o public.boto_credit_operations;
begin
  if p_task is null or p_task!~'^[A-Za-z0-9_-]{1,180}$' or p_receipt is null or length(p_receipt) not between 1 and 3000 then raise exception using errcode='P0001',message='invalid_task'; end if;
  select * into o from public.boto_credit_operations where user_id=p_user and operation_id=p_operation for update;
  if not found then raise exception using errcode='P0001',message='operation_not_found'; end if;
  if o.task_id is not null then
    if o.task_id<>p_task or o.receipt<>p_receipt then raise exception using errcode='P0001',message='idempotency_conflict'; end if;
    return to_jsonb(o);
  end if;
  if o.state not in ('submitting','unknown') then raise exception using errcode='P0001',message='operation_terminal'; end if;
  update public.boto_credit_operations set task_id=p_task,receipt=p_receipt,state='queued',updated_at=now(),error_code=null where id=o.id returning * into o;
  return to_jsonb(o);
end;
$$;

create function public.boto_credit_mark_unknown(p_user uuid,p_operation uuid,p_code text)
returns void language plpgsql security invoker set search_path='' as $$
begin
  if p_code is null or p_code!~'^[A-Za-z0-9_]{1,80}$' then raise exception using errcode='P0001',message='invalid_error_code'; end if;
  update public.boto_credit_operations set state='unknown',error_code=p_code,updated_at=now()
  where user_id=p_user and operation_id=p_operation and state in ('submitting','queued','running','unknown');
end;
$$;

create function public.boto_credit_settle(p_user uuid,p_operation uuid,p_state text,p_actual_cost_microusd bigint default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare o public.boto_credit_operations; k text;
begin
  if p_state is null or p_state not in ('queued','running','succeeded','failed') or (p_actual_cost_microusd is not null and p_actual_cost_microusd not between 0 and 1000000000) then raise exception using errcode='P0001',message='invalid_settlement'; end if;
  perform 1 from public.boto_credit_pool where id='generation' for update;
  select * into o from public.boto_credit_operations where user_id=p_user and operation_id=p_operation for update;
  if not found then raise exception using errcode='P0001',message='operation_not_found'; end if;
  if o.state in ('succeeded','failed') then
    if p_state in ('succeeded','failed') and p_state<>o.state then raise exception using errcode='P0001',message='settlement_conflict'; end if;
    return to_jsonb(o);
  end if;
  if p_state in ('succeeded','failed') then
    perform 1 from public.boto_credit_wallets where user_id=p_user for update;
    update public.boto_credit_wallets set reserved=reserved-o.credits,available=available+case when p_state='failed' then o.credits else 0 end,updated_at=now() where user_id=p_user;
    if not found then raise exception using errcode='P0001',message='wallet_unavailable'; end if;
    k:=case when p_state='failed' then 'release' else 'capture' end;
    insert into public.boto_credit_ledger(user_id,actor_id,operation_id,kind,amount,available_delta,reserved_delta)
    values(p_user,p_user,o.id,k,o.credits,case when p_state='failed' then o.credits else 0 end,-o.credits);
  end if;
  update public.boto_credit_operations set state=p_state,actual_cost_microusd=coalesce(p_actual_cost_microusd,actual_cost_microusd),updated_at=now() where id=o.id returning * into o;
  return to_jsonb(o);
end;
$$;

revoke all on function public.boto_credit_grant(uuid,uuid,bigint,uuid,text),public.boto_credit_reserve(uuid,uuid,text,text,text,bigint,text,bigint),public.boto_credit_attach(uuid,uuid,text,text),public.boto_credit_mark_unknown(uuid,uuid,text),public.boto_credit_settle(uuid,uuid,text,bigint) from public,anon,authenticated;
grant execute on function public.boto_credit_grant(uuid,uuid,bigint,uuid,text),public.boto_credit_reserve(uuid,uuid,text,text,text,bigint,text,bigint),public.boto_credit_attach(uuid,uuid,text,text),public.boto_credit_mark_unknown(uuid,uuid,text),public.boto_credit_settle(uuid,uuid,text,bigint) to service_role;

commit;
