import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { couponExpiration, kstDay, readCouponIntent } from '../app/admin/credits/coupon-intent.ts';
import { createCouponHandlers, couponRpcError } from '../lib/credits/coupons.ts';

const origin='https://studio.invalid', id=()=>crypto.randomUUID(), owner=id(), user=id(), other=id();
const request=(body,source=origin)=>new Request(origin+'/api/credits/coupons',{method:'POST',headers:{'content-type':'application/json',...(source?{origin:source}:{})},body:JSON.stringify(body)});
function fixture({current=user,admin=null,guard=async()=>null,rpc,list}={}){
  const calls=[];
  const handlers=createCouponHandlers({
    user:async()=>current?{id:current}:null,owner:async()=>admin?{id:admin}:null,
    siteUrl:origin, secret:'ephemeral-test-only',guard,
    rpc:rpc??(async(name,args)=>{calls.push({name,args});return name==='boto_coupon_issue'?{id:owner}:name==='boto_credit_month_usage'?{credits:10,generations:1}:{credits:100,replayed:false};}),
    list:list??(async actor=>{calls.push({actor});return [];}),
  });
  return {...handlers,calls};
}
const valid=()=>({requestId:id(),credits:100,limit:1,expiresAt:new Date(Date.now()+86400000).toISOString()});

test('only owner can issue, list or revoke, and redeem requires sign-in, origin and rate limit',async()=>{
  const anonymous=fixture({current:null});
  for(const action of ['issue','list','revoke','redeem','usage'])assert.equal((await anonymous[action](request({}))).status,401);
  assert.equal(anonymous.calls.length,0);
  for(const admin of [null,owner]){
    const member=fixture({admin});
    for(const action of ['issue','list','revoke'])assert.equal((await member[action](request(valid()))).status,403);
    assert.equal(member.calls.length,0);
  }
  for(const action of ['issue','revoke','redeem']){
    const api=fixture({current:owner,admin:owner,guard:async()=>new Response(null,{status:429})});
    for(const source of ['','https://elsewhere.invalid'])assert.equal((await api[action](request({},source))).status,403);
    assert.equal((await api[action](request({}))).status,429);
    assert.equal(api.calls.length,0);
  }
});

test('credit amount, issuer, recipient, dates and issuance limits cannot be forged',async()=>{
  const api=fixture({current:owner,admin:owner});
  for(const patch of [{credits:0},{credits:1.5},{credits:1_000_001},{credits:'100'},{actor:user},{code:'hello'},{limit:-1},{limit:10001},{limit:9999,credits:1_000_000},{expiresAt:'2001-01-01T00:00:00.000Z'},{expiresAt:'not-a-date'},{requestId:'abc'}]){
    assert.equal((await api.issue(request({...valid(),...patch}))).status,400);
  }
  for(const patch of [{amount:200},{userId:user},{code:''},{code:'0'.repeat(3000)}]){
    assert.equal((await api.redeem(request({code:'f'.repeat(24),...patch}))).status,400);
  }
  assert.equal(api.calls.length,0);
});

test('retries keep one code, database sees only digest and suffix, member reads only own usage',async()=>{
  const issuer=fixture({current:owner,admin:owner}),member=fixture(),data=valid();
  const r=await issuer.issue(request(data)),{code}=await r.json();
  assert.equal(r.headers.get('cache-control'),'private, no-store');
  assert.match(code,/^([0-9A-F]{4}-){5}[0-9A-F]{4}$/);
  assert.equal((await (await issuer.issue(request(data))).json()).code,code);
  const redeemResponse=await member.redeem(request({code:code.toLowerCase().replaceAll('-',' ')}));
  assert.equal(redeemResponse.status,200);assert.deepEqual(member.calls[0].args,{p_user:user,p_hash:issuer.calls[0].args.p_hash});
  assert.equal(JSON.stringify(issuer.calls).includes(code.replaceAll('-','')),false);
  await member.usage(new Request(origin+'?userId='+other));
  assert.deepEqual(member.calls[1].args,{p_user:user});
  const broken=fixture({rpc:async()=>{throw new Error(code)}});
  const result=await broken.redeem(request({code}));
  assert.equal(result.status,503);assert.ok(!(await result.text()).includes(code));
});

test('ephemeral Postgres enforces coupon limits, reuses wallet, and keeps spent credits separate from reservations and refunds',async()=>{
  const db=new PGlite();
  try{
    await db.exec('create role anon;create role authenticated;create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create table public.profiles(id uuid primary key); grant select on public.profiles to service_role;');
    for(const file of ['20261130171505_canvas_credits','20270101044500_credit_coupons'])await db.exec(await readFile(new URL('../supabase/migrations/'+file+'.sql',import.meta.url),'utf8'));
    await db.query('insert into auth.users values ($1),($2),($3)',[owner,user,other]);
    await db.exec('insert into public.profiles select id from auth.users;');
    const q=async(sql,args=[])=>(await db.query(sql,args)).rows[0];
    for (const role of ['anon','authenticated']) {
      await db.exec('set role '+role);
      await assert.rejects(db.query('select public.boto_coupon_redeem($1,$2)',[user,'d'.repeat(64)]),/permission denied/);
      await assert.rejects(db.query('select * from public.boto_credit_coupons'),/permission denied/);
      await assert.rejects(db.query('select * from public.boto_credit_redemptions'),/permission denied/);
      await assert.rejects(db.query('select public.boto_coupon_issue($1,$2,$3,$4,100,1,now())',[owner,id(),'d'.repeat(64),'FFFF']),/permission denied/);
      await assert.rejects(db.query('select public.boto_coupon_revoke($1,$2)',[owner,id()]),/permission denied/);
      await assert.rejects(db.query('select public.boto_credit_month_usage($1)',[user]),/permission denied/);
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    const rpc=async(name,args)=>{
      const params=Object.keys(args).map((key,i)=>key+' => $'+(i+1)).join(',');
      try{return (await q('select public.'+name+'('+params+') as result',Object.values(args))).result}
      catch(err){couponRpcError(err)}
    };
    const admin=fixture({current:owner,admin:owner,rpc}),one=fixture({current:user,rpc}),two=fixture({current:other,rpc});
    const data=valid(),issue=async b=>{const res=await admin.issue(request(b));assert.equal(res.status,200);return res.json()};
    // A lost/rolled-back transaction must leave neither a coupon nor a credit.
    await db.exec('begin');
    const transient = await issue(valid());
    assert.equal((await one.redeem(request({code:transient.code}))).status,200);
    await db.exec('rollback');
    for(const table of ['boto_credit_coupons','boto_credit_redemptions','boto_credit_ledger','boto_credit_wallets']){
      assert.equal((await q('select count(*)::int n from public.'+table)).n,0);
    }
    const trial = valid(), unused = await issue(trial);
    const wrongOwner = fixture({current:other,admin:other,rpc});
    assert.equal((await wrongOwner.revoke(request({id:unused.id}))).status,409);
    for(let attempt=0;attempt<2;attempt++){
      assert.deepEqual(await (await admin.revoke(request({id:unused.id}))).json(),{id:unused.id,revoked:true});
    }
    assert.equal((await one.redeem(request({code:unused.code}))).status,409);
    assert.equal((await admin.issue(request(trial))).status,409);
    assert.equal((await q('select uses from public.boto_credit_coupons where id=$1',[unused.id])).uses,0);
    assert.equal((await q('select count(*)::int n from public.boto_credit_ledger')).n,0);
    const first=await issue(data);
    assert.deepEqual(await issue(data),first);
    assert.equal((await admin.issue(request({...data,credits:50}))).status,409);
    const redeem=(api,coupon=first)=>api.redeem(request({code:coupon.code}));
    const raced=await Promise.all([redeem(one),redeem(one),redeem(two)]);
    assert.deepEqual(raced.map(r=>r.status),[200,200,409]);
    assert.deepEqual(await raced[0].json(),{credits:100,replayed:false});
    assert.deepEqual(await raced[1].json(),{credits:100,replayed:true});
    assert.equal((await q('select uses from public.boto_credit_coupons where id=$1',[first.id])).uses,1);
    assert.equal((await q('select count(*)::int n from public.boto_credit_ledger')).n,1);
    assert.deepEqual(await q(`select l.actor_id, l.user_id, l.kind, l.reason, l.amount::int
      from public.boto_credit_ledger l join public.boto_credit_redemptions r on l.id=r.grant_id and l.user_id=r.user_id
      where r.coupon_id=$1`,[first.id]),{actor_id:owner,user_id:user,kind:'grant',reason:'쿠폰 적립',amount:100});
    const balance=async()=>(await q('select available::int,reserved::int from public.boto_credit_wallets where user_id=$1',[user]));
    assert.deepEqual(await balance(),{available:100,reserved:0});
    const usage=async()=>(await one.usage(new Request(origin))).json();
    const reserve=async op=>q("select public.boto_credit_reserve($1,$2,repeat('a',64),'sume','seedance-2-5',50,'test',1000)",[user,op]);
    const settle=async (op,outcome)=>q('select public.boto_credit_settle($1,$2,$3)',[user,op,outcome]);
    const op=id();await reserve(op);
    assert.deepEqual(await usage(),{credits:0,generations:0});
    assert.deepEqual(await balance(),{available:50,reserved:50});
    await settle(op,'succeeded');await settle(op,'succeeded');
    const failed=id();await reserve(failed);await settle(failed,'failed');
    assert.deepEqual(await usage(),{credits:50,generations:1});
    assert.deepEqual(await balance(),{available:50,reserved:0});
    const second=await issue({...valid(),limit:2});
    assert.equal((await redeem(two,second)).status,200);
    assert.equal((await admin.revoke(request({id:second.id}))).status,200);
    assert.equal((await redeem(one,second)).status,409);
    assert.deepEqual(await (await redeem(two,second)).json(),{credits:100,replayed:true});
    const third=await issue(valid());
    await db.exec('reset role');
    await db.query("update public.boto_credit_coupons set created_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=$1",[third.id]);
    await db.exec('set role service_role');
    assert.equal((await redeem(one,third)).status,409);
    const last=await issue(valid());
    await db.query('update public.boto_credit_wallets set available=1000000000 where user_id=$1',[user]);
    assert.equal((await redeem(one,last)).status,409);
    assert.equal((await q('select uses from public.boto_credit_coupons where id=$1',[last.id])).uses,0);
    assert.equal((await q('select count(*)::int n from public.boto_credit_redemptions where coupon_id=$1',[last.id])).n,0);
    assert.equal((await redeem(two,last)).status,200);
    assert.equal((await q("select count(*)::int n from public.boto_credit_ledger where kind='grant'")).n,3);
  }finally{await db.close()}
});

test('account switches, invalid member input and unexpected RPC fields fail closed', async () => {
  const api = fixture({ current: owner, admin: owner });
  for (const action of ['issue', 'revoke', 'redeem', 'list', 'usage']) {
    const changed = request(valid());
    changed.headers.set('X-Boto-Member', other);
    assert.equal((await api[action](changed)).status, 409);
    const crossSite = request(valid());
    crossSite.headers.set('sec-fetch-site', 'cross-site');
    assert.equal((await api[action](crossSite)).status, 403);
  }
  for (const body of [{ id: 'bad' }, { id: id(), actor: user }]) {
    assert.equal((await api.revoke(request(body))).status, 400);
  }
  assert.equal(api.calls.length, 0);
  const invalid = fixture({ current: owner, admin: owner, rpc: async () => ({ id: other, revoked: true, credits: -1 }) });
  assert.equal((await invalid.revoke(request({ id: id() }))).status, 503);
  assert.equal((await invalid.usage(new Request(origin))).status, 503);
  assert.equal((await invalid.redeem(request({ code: 'A'.repeat(24) }))).status, 503);
});

test('owner-only pages omit hashes, identifiers and extra fields, and enforce per-user limits', async () => {
  const time = new Date().toISOString();
  const metadata = {
    id: id(), suffix: '0FFA', amount: 10, max_uses: 5, uses: 1,
    expires_at: time, created_at: time, revoked_at: null,
  };
  const calls = [];
  const api = fixture({
    current: owner, admin: owner,
    guard: async (_request, action, limit, member) => {
      calls.push([action, limit, member]);
      return null;
    },
    list: async (actor, offset, count) => {
      assert.deepEqual([actor, offset, count], [owner, 25, 26]);
      return Array.from({ length: count }, () => ({ ...metadata, code_hash: 'private', issuer_id: owner, request_id: id() }));
    },
  });
  const response = await api.list(new Request(origin + '?page=2&userId=' + user));
  assert.equal(response.headers.get('vary'), 'Cookie');
  const { coupons, hasMore } = await response.json();
  assert.equal(hasMore, true);
  assert.equal(coupons.length, 25);
  for (const row of coupons) assert.deepEqual(row, metadata);
  assert.deepEqual(calls[0], ['credits-coupon-list', 240, owner]);
  await api.redeem(request({ code: 'invalid' }));
  assert.deepEqual(calls[1], ['credits-coupon-redeem', 15, owner]);
  for (const page of ['-1', '0', '2.5', '1000000']) assert.equal((await api.list(new Request(origin + '?page=' + page))).status, 400);
  const blocked = fixture({ current: owner, admin: owner, guard: async () => new Response(null, { status: 429 }) });
  for (const method of ['list', 'usage']) assert.equal((await blocked[method](new Request(origin))).status, 429);
  assert.equal(blocked.calls.length, 0);
});

test('pending browser requests retain a stable ID and respect the selected KST calendar day', () => {
  assert.equal(kstDay(Date.parse('2027-01-01T15:00:00Z')), '2027-01-02');
  assert.equal(couponExpiration('2028-02-29'), '2028-02-29T14:59:59.999Z');
  for (const day of ['2027-02-29', '2027-01-32', '2027-01-01t00:00', '']) assert.throws(() => couponExpiration(day));
  const saved = { ...valid(), expiresAt: couponExpiration('2027-02-28') };
  assert.deepEqual(readCouponIntent(JSON.stringify({ ...saved, code: 'never keep a code' })), saved);
  for (const patch of [{ requestId: 'bad' }, { credits: 0 }, { limit: 1.5 }, { expiresAt: '2027-02-28T23:59:59.999Z' }]) {
    assert.throws(() => readCouponIntent(JSON.stringify({ ...saved, ...patch })));
  }
});
