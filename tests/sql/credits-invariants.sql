-- Deployment verification only on a new, empty credit store with an existing profile.
-- Every fixture is rolled back. Never replace the ROLLBACK with COMMIT.
begin;
do $$
declare u uuid; r uuid:=gen_random_uuid(); op uuid:=gen_random_uuid(); op2 uuid:=gen_random_uuid();
  v jsonb; w public.boto_credit_wallets; n integer; q uuid; slot uuid;
begin
  if exists(select 1 from public.boto_credit_wallets) or exists(select 1 from public.boto_credit_operations) or exists(select 1 from public.boto_credit_ledger) then raise exception 'Verification requires empty credit tables'; end if;
  select id into u from public.profiles order by created_at limit 1;
  if u is null then raise exception 'Verification requires a profile fixture'; end if;
  v:=public.boto_credit_grant(u,u,1000,r,'Rollback-only verification');
  assert (v->>'replayed')::boolean=false;
  v:=public.boto_credit_grant(u,u,1000,r,'Rollback-only verification');
  assert (v->>'replayed')::boolean=true;
  select * into w from public.boto_credit_wallets where user_id=u;
  assert w.available=1000 and w.reserved=0;
  assert (select count(*) from public.boto_credit_ledger where kind='grant')=1;
  begin
    perform public.boto_credit_grant(u,u,1001,r,'Rollback-only verification');
    raise exception 'changed duplicate grant was accepted';
  exception when sqlstate 'P0001' then if sqlerrm<>'idempotency_conflict' then raise; end if; end;
  v:=public.boto_credit_reserve(u,op,repeat('a',64),'sume','seedance-2-5',100,'test-v1',6591000);
  assert (v->>'created')::boolean=true;
  v:=public.boto_credit_reserve(u,op,repeat('a',64),'sume','seedance-2-5',999,'new-version',9999999);
  assert (v->>'created')::boolean=false and (v->'operation'->>'credits')::bigint=100;
  begin
    perform public.boto_credit_reserve(u,op,repeat('b',64),'sume','seedance-2-5',100,'test-v1',6591000);
    raise exception 'changed duplicate reservation was accepted';
  exception when sqlstate 'P0001' then if sqlerrm<>'idempotency_conflict' then raise; end if; end;
  select * into w from public.boto_credit_wallets where user_id=u;
  assert w.available=900 and w.reserved=100;
  perform public.boto_credit_attach(u,op,'rollback-task-1','rollback-receipt-1');
  perform public.boto_credit_attach(u,op,'rollback-task-1','rollback-receipt-1');
  perform public.boto_credit_mark_unknown(u,op,'provider_timeout');
  select * into w from public.boto_credit_wallets where user_id=u;
  assert w.available=900 and w.reserved=100;
  perform public.boto_credit_settle(u,op,'succeeded',6591000);
  perform public.boto_credit_settle(u,op,'succeeded',6591000);
  select * into w from public.boto_credit_wallets where user_id=u;
  assert w.available=900 and w.reserved=0;
  assert (select count(*) from public.boto_credit_ledger where kind='capture')=1;
  begin
    perform public.boto_credit_settle(u,op,'failed');
    raise exception 'conflicting settlement was accepted';
  exception when sqlstate 'P0001' then if sqlerrm<>'settlement_conflict' then raise; end if; end;
  perform public.boto_credit_reserve(u,op2,repeat('c',64),'sume','seedance-2-5',100,'test-v1',6591000);
  perform public.boto_credit_settle(u,op2,'failed');
  perform public.boto_credit_settle(u,op2,'failed');
  select * into w from public.boto_credit_wallets where user_id=u;
  assert w.available=900 and w.reserved=0;
  assert (select count(*) from public.boto_credit_ledger where kind='release')=1;
  begin
    perform public.boto_credit_reserve(u,gen_random_uuid(),repeat('d',64),'sume','seedance-2-5',901,'test-v1',6591000);
    raise exception 'insufficient balance was accepted';
  exception when sqlstate 'P0001' then if sqlerrm<>'insufficient_credits' then raise; end if; end;
  for n in 1..4 loop
    q:=gen_random_uuid();if n=1 then slot:=q;end if;
    perform public.boto_credit_reserve(u,q,repeat('e',64),'sume','seedance-2-5',100,'test-v1',6591000);
  end loop;
  begin
    perform public.boto_credit_reserve(u,gen_random_uuid(),repeat('f',64),'sume','seedance-2-5',100,'test-v1',6591000);
    raise exception 'fifth active operation was accepted';
  exception when sqlstate 'P0001' then if sqlerrm<>'queue_full' then raise; end if; end;
  perform public.boto_credit_mark_unknown(u,slot,'provider_network');
  assert (select count(*) from public.boto_credit_operations where state in ('submitting','queued','running','unknown'))=4;
  perform public.boto_credit_settle(u,slot,'failed');
  perform public.boto_credit_reserve(u,gen_random_uuid(),repeat('f',64),'sume','seedance-2-5',100,'test-v1',6591000);
  select * into w from public.boto_credit_wallets where user_id=u;
  assert w.available>=0 and w.reserved=400 and w.available+w.reserved=900;
  assert w.available=(select sum(available_delta) from public.boto_credit_ledger where user_id=u);
  assert w.reserved=(select sum(reserved_delta) from public.boto_credit_ledger where user_id=u);
  begin
    update public.boto_credit_ledger set reason='changed';
    raise exception 'ledger mutation was accepted';
  exception when sqlstate 'P0001' then if sqlerrm<>'ledger_immutable' then raise; end if; end;
  assert not has_function_privilege('anon','public.boto_credit_grant(uuid,uuid,bigint,uuid,text)','execute');
  assert not has_function_privilege('authenticated','public.boto_credit_reserve(uuid,uuid,text,text,text,bigint,text,bigint)','execute');
  assert not has_table_privilege('authenticated','public.boto_credit_wallets','update');
end;
$$;
rollback;
select jsonb_build_object('suite','credit_rollback_invariants','passed',true,'persistedWallets',(select count(*) from public.boto_credit_wallets),'persistedLedger',(select count(*) from public.boto_credit_ledger),'persistedOperations',(select count(*) from public.boto_credit_operations)) as verification;
