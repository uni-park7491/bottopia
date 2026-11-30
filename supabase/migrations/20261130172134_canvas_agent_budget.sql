begin;
create table public.boto_agent_months (
  month text primary key check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  limit_microusd bigint not null check (limit_microusd between 1 and 100000000),
  spent_microusd bigint not null default 0 check (spent_microusd>=0),
  reserved_microusd bigint not null default 0 check (reserved_microusd>=0),
  check (spent_microusd+reserved_microusd<=limit_microusd)
);
create table public.boto_agent_operations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id),
  operation_id uuid not null,
  month text not null references public.boto_agent_months(month),
  fingerprint text not null check (fingerprint ~ '^[a-f0-9]{64}$'),
  reserved_microusd bigint not null check (reserved_microusd between 1 and 2000000),
  actual_microusd bigint check (actual_microusd>=0 and actual_microusd<=reserved_microusd),
  state text not null default 'pending' check (state in ('pending','unknown','succeeded','rejected')),
  response jsonb check (octet_length(response::text)<=400000),
  created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
  unique(user_id,operation_id)
);
create index boto_agent_operations_user on public.boto_agent_operations(user_id,created_at desc);
alter table public.boto_agent_months enable row level security;
alter table public.boto_agent_operations enable row level security;
revoke all on public.boto_agent_months,public.boto_agent_operations from public,anon,authenticated;
grant select,insert,update on public.boto_agent_months,public.boto_agent_operations to service_role;

create function public.boto_agent_reserve(p_user uuid,p_operation uuid,p_fingerprint text,p_reserve bigint,p_limit bigint)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare o public.boto_agent_operations; b public.boto_agent_months; m text:=to_char(clock_timestamp() at time zone 'UTC','YYYY-MM');
begin
  if p_user is null or p_operation is null or p_fingerprint is null or p_fingerprint!~'^[a-f0-9]{64}$' or p_reserve is null or p_reserve not between 1 and 2000000 or p_limit is null or p_limit not between 1 and 100000000 then raise exception using errcode='P0001',message='invalid_agent_reservation'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user::text||':'||p_operation::text,1902));
  select * into o from public.boto_agent_operations where user_id=p_user and operation_id=p_operation;
  if found then
    if o.fingerprint<>p_fingerprint then raise exception using errcode='P0001',message='idempotency_conflict'; end if;
    return jsonb_build_object('id',o.id,'state',case when o.state in ('succeeded','rejected') then 'replayed' else 'pending' end,'response',o.response);
  end if;
  insert into public.boto_agent_months(month,limit_microusd) values(m,p_limit) on conflict do nothing;
  select * into b from public.boto_agent_months where month=m for update;
  if b.spent_microusd+b.reserved_microusd+p_reserve>least(b.limit_microusd,p_limit) then raise exception using errcode='P0001',message='agent_budget_exhausted'; end if;
  update public.boto_agent_months set limit_microusd=least(limit_microusd,p_limit),reserved_microusd=reserved_microusd+p_reserve where month=m;
  insert into public.boto_agent_operations(user_id,operation_id,month,fingerprint,reserved_microusd) values(p_user,p_operation,m,p_fingerprint,p_reserve) returning * into o;
  return jsonb_build_object('id',o.id,'state','new');
end;
$$;

create function public.boto_agent_settle(p_user uuid,p_id uuid,p_cost bigint,p_response jsonb)
returns void language plpgsql security invoker set search_path='' as $$
declare o public.boto_agent_operations;
begin
  if p_cost is null or p_cost<0 or p_response is null or octet_length(p_response::text)>400000 then raise exception using errcode='P0001',message='invalid_agent_settlement'; end if;
  select * into o from public.boto_agent_operations where id=p_id and user_id=p_user;
  if not found then raise exception using errcode='P0001',message='operation_not_found'; end if;
  perform 1 from public.boto_agent_months where month=o.month for update;
  select * into o from public.boto_agent_operations where id=p_id and user_id=p_user for update;
  if o.state='succeeded' then
    if o.actual_microusd<>p_cost or o.response<>p_response then raise exception using errcode='P0001',message='settlement_conflict'; end if;
    return;
  end if;
  if o.state='rejected' or p_cost>o.reserved_microusd then raise exception using errcode='P0001',message='settlement_conflict'; end if;
  update public.boto_agent_months set reserved_microusd=reserved_microusd-o.reserved_microusd,spent_microusd=spent_microusd+p_cost where month=o.month;
  update public.boto_agent_operations set state='succeeded',actual_microusd=p_cost,response=p_response,updated_at=now() where id=o.id;
end;
$$;

create function public.boto_agent_release(p_user uuid,p_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare o public.boto_agent_operations;
begin
  select * into o from public.boto_agent_operations where id=p_id and user_id=p_user;
  if not found then raise exception using errcode='P0001',message='operation_not_found'; end if;
  perform 1 from public.boto_agent_months where month=o.month for update;
  select * into o from public.boto_agent_operations where id=p_id and user_id=p_user for update;
  if o.state='rejected' then return; end if;
  if o.state<>'pending' then raise exception using errcode='P0001',message='settlement_conflict'; end if;
  update public.boto_agent_months set reserved_microusd=reserved_microusd-o.reserved_microusd where month=o.month;
  update public.boto_agent_operations set state='rejected',actual_microusd=0,response=jsonb_build_object('status',502,'body',jsonb_build_object('error','Claude가 이 요청을 접수하지 않아 대화 예산을 반환했습니다. 설정을 확인한 뒤 새 요청을 작성해주세요.','code','provider_rejected')),updated_at=now() where id=o.id;
end;
$$;

create function public.boto_agent_mark_unknown(p_user uuid,p_id uuid)
returns void language plpgsql security invoker set search_path='' as $$
begin
  update public.boto_agent_operations set state='unknown',updated_at=now() where id=p_id and user_id=p_user and state='pending';
  if not found and not exists(select 1 from public.boto_agent_operations where id=p_id and user_id=p_user) then raise exception using errcode='P0001',message='operation_not_found'; end if;
end;
$$;

revoke all on function public.boto_agent_reserve(uuid,uuid,text,bigint,bigint),public.boto_agent_settle(uuid,uuid,bigint,jsonb),public.boto_agent_release(uuid,uuid),public.boto_agent_mark_unknown(uuid,uuid) from public,anon,authenticated;
grant execute on function public.boto_agent_reserve(uuid,uuid,text,bigint,bigint),public.boto_agent_settle(uuid,uuid,bigint,jsonb),public.boto_agent_release(uuid,uuid),public.boto_agent_mark_unknown(uuid,uuid) to service_role;
commit;
