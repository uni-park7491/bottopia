-- Rollback-only verification on empty agent budget tables.
begin;
do $$
declare u uuid; op uuid:=gen_random_uuid(); op2 uuid:=gen_random_uuid(); op3 uuid:=gen_random_uuid();
  a jsonb;b jsonb;c jsonb; response jsonb:='{"status":200,"body":{"message":"test","model":"claude-opus-5-5"}}'::jsonb;
  m public.boto_agent_months;
begin
  if exists(select 1 from public.boto_agent_operations) or exists(select 1 from public.boto_agent_months) then raise exception 'Verification requires empty agent budget tables'; end if;
  select id into u from public.profiles order by created_at limit 1;
  if u is null then raise exception 'Verification requires a profile fixture'; end if;
  a:=public.boto_agent_reserve(u,op,repeat('a',64),500,1000);assert a->>'state'='new';
  b:=public.boto_agent_reserve(u,op,repeat('a',64),500,1000);assert b->>'state'='pending' and b->>'id'=a->>'id';
  begin
    perform public.boto_agent_reserve(u,op,repeat('b',64),500,1000);raise exception 'changed input accepted';
  exception when sqlstate 'P0001' then if sqlerrm<>'idempotency_conflict' then raise; end if; end;
  perform public.boto_agent_settle(u,(a->>'id')::uuid,180,response);
  perform public.boto_agent_settle(u,(a->>'id')::uuid,180,response);
  select * into m from public.boto_agent_months;assert m.spent_microusd=180 and m.reserved_microusd=0;
  b:=public.boto_agent_reserve(u,op,repeat('a',64),500,1000);assert b->>'state'='replayed' and b->'response'=response;
  begin
    perform public.boto_agent_reserve(u,gen_random_uuid(),repeat('b',64),900,1000);raise exception 'monthly cap exceeded';
  exception when sqlstate 'P0001' then if sqlerrm<>'agent_budget_exhausted' then raise; end if; end;
  b:=public.boto_agent_reserve(u,op2,repeat('c',64),600,1000);
  perform public.boto_agent_mark_unknown(u,(b->>'id')::uuid);
  select * into m from public.boto_agent_months;assert m.spent_microusd=180 and m.reserved_microusd=600;
  begin
    perform public.boto_agent_release(u,(b->>'id')::uuid);raise exception 'unknown hold refunded';
  exception when sqlstate 'P0001' then if sqlerrm<>'settlement_conflict' then raise; end if; end;
  begin
    perform public.boto_agent_reserve(u,gen_random_uuid(),repeat('d',64),300,1000);raise exception 'hold excluded from cap';
  exception when sqlstate 'P0001' then if sqlerrm<>'agent_budget_exhausted' then raise; end if; end;
  c:=public.boto_agent_reserve(u,op3,repeat('e',64),100,1000);
  perform public.boto_agent_release(u,(c->>'id')::uuid);
  perform public.boto_agent_release(u,(c->>'id')::uuid);
  c:=public.boto_agent_reserve(u,op3,repeat('e',64),100,1000);assert c->>'state'='replayed' and c->'response'->>'status'='502';
  select * into m from public.boto_agent_months;assert m.spent_microusd=180 and m.reserved_microusd=600;
  perform public.boto_agent_settle(u,(b->>'id')::uuid,500,response);
  perform public.boto_agent_mark_unknown(u,(b->>'id')::uuid);
  select * into m from public.boto_agent_months;assert m.spent_microusd=680 and m.reserved_microusd=0;
  assert not has_function_privilege('anon','public.boto_agent_reserve(uuid,uuid,text,bigint,bigint)','execute');
  assert not has_table_privilege('authenticated','public.boto_agent_operations','select');
  assert not has_table_privilege('authenticated','public.boto_agent_months','update');
end;
$$;
rollback;
select jsonb_build_object('suite','agent_budget_rollback_invariants','passed',true,'persistedMonths',(select count(*) from public.boto_agent_months),'persistedOperations',(select count(*) from public.boto_agent_operations)) as verification;
