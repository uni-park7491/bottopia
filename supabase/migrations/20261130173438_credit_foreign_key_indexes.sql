begin;
create index boto_credit_ledger_actor on public.boto_credit_ledger(actor_id);
create index boto_agent_operations_month on public.boto_agent_operations(month);
commit;
