-- Apply after 20261130171505_canvas_credits.sql. No seed or automatic grants.
begin;

create table public.boto_credit_coupons (
  id uuid primary key default gen_random_uuid(),
  issuer_id uuid not null references auth.users(id),
  request_id uuid not null unique,
  code_hash text not null unique check(code_hash ~ '^[a-f0-9]{64}$'),
  suffix text not null check(suffix ~ '^[A-F0-9]{4}$'),
  amount integer not null check(amount between 1 and 1000000),
  max_uses integer not null check(max_uses between 1 and 10000),
  uses integer not null default 0 check(uses between 0 and max_uses),
  created_at timestamptz not null default clock_timestamp(),
  expires_at timestamptz not null check(isfinite(expires_at) and expires_at > created_at),
  revoked_at timestamptz,
  check(amount::bigint * max_uses <= 1000000000)
);
create index boto_credit_coupons_issuer on public.boto_credit_coupons(issuer_id,created_at desc,id desc);
create table public.boto_credit_redemptions (
  coupon_id uuid not null references public.boto_credit_coupons(id),
  user_id uuid not null references auth.users(id),
  grant_id uuid not null unique references public.boto_credit_ledger(id),
  redeemed_at timestamptz not null default clock_timestamp(),
  primary key(coupon_id,user_id)
);
create index boto_credit_redemptions_member on public.boto_credit_redemptions(user_id,redeemed_at desc);
alter table public.boto_credit_coupons enable row level security;
alter table public.boto_credit_redemptions enable row level security;
revoke all on public.boto_credit_coupons,public.boto_credit_redemptions from public,anon,authenticated,service_role;
grant select,insert on public.boto_credit_coupons,public.boto_credit_redemptions to service_role;
grant update(uses,revoked_at) on public.boto_credit_coupons to service_role;

-- The HTTP layer verifies the owner. No code plaintext reaches the database.
create function public.boto_coupon_issue(p_actor uuid,p_request uuid,p_hash text,p_suffix text,p_amount integer,p_max integer,p_expires timestamptz)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.boto_credit_coupons; replay boolean;
begin
  if p_actor is null or p_request is null or p_hash is null or p_hash !~ '^[a-f0-9]{64}$'
     or p_suffix is null or p_suffix !~ '^[A-F0-9]{4}$' or p_amount is null or p_amount not between 1 and 1000000
     or p_max is null or p_max not between 1 and 10000 or p_amount::bigint*p_max > 1000000000
     or p_expires is null or not isfinite(p_expires) then raise exception 'invalid_coupon'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_request::text,7021));
  select * into c from public.boto_credit_coupons where request_id=p_request for update;
  replay := found;
  if replay then
    if (c.issuer_id,c.code_hash,c.suffix,c.amount,c.max_uses,c.expires_at)
       is distinct from (p_actor,p_hash,p_suffix,p_amount,p_max,p_expires) then raise exception 'idempotency_conflict'; end if;
    if c.revoked_at is not null or c.expires_at<=clock_timestamp() or c.uses>=c.max_uses then raise exception 'coupon_inactive'; end if;
  else
    if p_expires<=clock_timestamp() or p_expires>clock_timestamp()+interval '366 days' then raise exception 'invalid_coupon'; end if;
    insert into public.boto_credit_coupons(issuer_id,request_id,code_hash,suffix,amount,max_uses,expires_at)
      values (p_actor,p_request,p_hash,p_suffix,p_amount,p_max,p_expires) returning * into c;
  end if;
  return jsonb_build_object('id',c.id,'replayed',replay);
end;
$$;

create function public.boto_coupon_revoke(p_actor uuid,p_coupon uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
begin
  update public.boto_credit_coupons set revoked_at=coalesce(revoked_at,clock_timestamp())
    where id=p_coupon and issuer_id=p_actor;
  if not found then raise exception 'coupon_inactive'; end if;
  return jsonb_build_object('id',p_coupon,'revoked',true);
end;
$$;

create function public.boto_coupon_redeem(p_user uuid,p_hash text)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare c public.boto_credit_coupons; credit jsonb;
begin
  if p_user is null or p_hash is null or p_hash !~ '^[a-f0-9]{64}$' then raise exception 'coupon_inactive'; end if;
  -- Serialize the last slot, repeat attempts and revocation before inspecting the limit.
  select * into c from public.boto_credit_coupons where code_hash=p_hash for update;
  if not found then raise exception 'coupon_inactive'; end if;
  if exists(select 1 from public.boto_credit_redemptions where coupon_id=c.id and user_id=p_user) then
    return jsonb_build_object('credits',c.amount,'replayed',true);
  end if;
  if c.revoked_at is not null or c.expires_at<=clock_timestamp() or c.uses>=c.max_uses then raise exception 'coupon_inactive'; end if;
  credit := public.boto_credit_grant(c.issuer_id,p_user,c.amount::bigint,gen_random_uuid(),'쿠폰 적립');
  if (credit->>'replayed')::boolean is distinct from false then raise exception 'idempotency_conflict'; end if;
  insert into public.boto_credit_redemptions(coupon_id,user_id,grant_id)
    values(c.id,p_user,(credit#>>'{grant,id}')::uuid);
  update public.boto_credit_coupons set uses=uses+1 where id=c.id and expires_at>clock_timestamp();
  if not found then raise exception 'coupon_inactive'; end if;
  return jsonb_build_object('credits',c.amount,'replayed',false);
end;
$$;

-- Count only final capture rows, including those whose reservation was made last month.
create function public.boto_credit_month_usage(p_user uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('credits',coalesce(sum(amount),0),'generations',count(*))
    from public.boto_credit_ledger where user_id=p_user and kind='capture'
      and created_at >= (date_trunc('month',now() at time zone 'Asia/Seoul') at time zone 'Asia/Seoul')
      and created_at <= now()
$$;

revoke all on function public.boto_coupon_issue(uuid,uuid,text,text,integer,integer,timestamptz),
  public.boto_coupon_revoke(uuid,uuid),public.boto_coupon_redeem(uuid,text),public.boto_credit_month_usage(uuid)
  from public,anon,authenticated;
grant execute on function public.boto_coupon_issue(uuid,uuid,text,text,integer,integer,timestamptz),
  public.boto_coupon_revoke(uuid,uuid),public.boto_coupon_redeem(uuid,text),public.boto_credit_month_usage(uuid)
  to service_role;
commit;
