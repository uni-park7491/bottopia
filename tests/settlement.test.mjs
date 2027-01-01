import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { createSettlementHandlers } from '../lib/settlement/server.ts';
import { economics, initialAmounts, summarize, kstDay } from '../lib/settlement/model.ts';
import { ordersCsv } from '../lib/settlement/csv.ts';

const owner = crypto.randomUUID(), member = crypto.randomUUID();
const origin = 'https://example.test';
const url = origin + '/api/admin/settlement';
const query = '?from=2024-01-01&to=2024-01-31';
const get = (q = query) => new Request(url + q);
const entry = {
  day: '2024-01-30', order_ref: 'DEMO-001', label: '테스트', status: 'verified', evidence: '테스트 증빙',
  fee: 100000, received: 35000, media: 140000, labor: 30000, production: 25000, trial: 5000, coupon: 5000, other: 1000,
};
const save = (change = {}, expectedRevision = 0) => ({ requestId: crypto.randomUUID(), expectedRevision, entry: { ...entry, ...change } });
const post = (payload = save(), from = origin) => new Request(url, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...(from ? { origin: from } : {}) }, body: JSON.stringify(payload),
});
const fixture = (overrides = {}) => createSettlementHandlers({
  user: async () => ({ id: owner }), owner: async () => ({ id: owner }), guard: async () => null,
  rpc: async () => { throw new Error('private failure'); }, ...overrides,
});

test('new orders start with zero costs, keep fee and receipts explicit and preserve saved edits', () => {
  const fresh = initialAmounts(null);
  assert.deepEqual(fresh, {fee:'',received:'',media:'0',production:'0',labor:'0',trial:'0',coupon:'0',other:'0'});
  const saved = initialAmounts(entry);
  for (const k in saved) assert.equal(saved[k], String(entry[k]));
});

test('settlement dates, weighted margin, partial payment and separation of media, drafts, voids and zero fees', () => {
  assert.equal(kstDay(new Date('2024-01-31T15:00:00Z')), '2024-02-01');
  assert.deepEqual(economics(entry), { costs: 66000, profit: 34000, outstanding: 65000, margin: 34 });
  assert.equal(economics({ ...entry, fee: 0, received: 0 }).margin, null);
  const summary = summarize([entry, { ...entry, status: 'draft' }, { ...entry, status: 'void' }, { ...entry, fee: 50000, received: 50000 }]);
  assert.equal(summary.fee, 150000);
  assert.equal(summary.outstanding, 65000);
  assert.equal(summary.profit, 18000);
  assert.equal(summary.margin, 12);
  assert.equal(summary.open, 1);
  assert.equal(summary.drafts, 1);
});

test('CSV only includes verified orders and neutralizes spreadsheet formulas, quotes and delimiters', () => {
  const csv = ordersCsv([{ ...entry, revision: 1, recorded_at: '2024-01-30T00:00Z', label: '  =SUM(1,2)"', evidence: '\u200b＠test' }, { ...entry, label: 'hidden', status: 'draft' }]);
  assert.ok(csv.startsWith('\ufeff'));
  assert.match(csv, /"'  =SUM\(1,2\)"""/);
  assert.ok(csv.includes("'\u200b＠test"));
  assert.doesNotMatch(csv, /hidden/);
});

test('all report, CSV and save endpoints deny missing, ordinary or mismatched identities before touching storage', async () => {
  let calls = 0;
  for (const [user, admin, status] of [[null, null, 401], [member, null, 403], [member, owner, 403]]) {
    const api = fixture({ user: async () => user && { id: user }, owner: async () => admin && { id: admin }, rpc: async () => calls++ });
    for (const response of [await api.get(get()), await api.get(get(query + '&format=csv')), await api.post(post())]) {
      assert.equal(response.status, status);
      assert.equal(response.headers.get('cache-control'), 'private, no-store');
    }
  }
  assert.equal(calls, 0);
});

test('owner input validation, origin limits, rate guard and safe database failures', async () => {
  let calls = 0;
  const api = fixture({ rpc: async () => calls++ });
  for (const from of ['', 'https://other.example']) assert.equal((await api.post(post(save(), from))).status, 403);
  for (const q of ['?from=2024-02-31&to=2024-03-01', '?from=2024-01-01&to=2025-01-01', '?from=2024-02-02&to=2024-01-01', query + '&from=2024-01-02', query + '&actor=abc']) {
    assert.equal((await api.get(get(q))).status, 400);
  }
  const invalid = [{ fee: -1 }, { media: 0.1 }, { fee: '2000' }, { labor: null }, { coupon: 100000000001 }, { evidence: ' ' },
    { status: 'draft' }, { status: 'void' }, { day: '2099-01-01' }, { order_ref: 'xx' }, { received: 100001 }, { label: 'a\nx' }];
  for (const bad of [...invalid.map(change => save(change)), { ...save(), actorId: member }, { ...save(), requestId: 'x' }, save({ label: 'x'.repeat(5000) })]) {
    assert.equal((await api.post(post(bad))).status, 400, JSON.stringify(bad).slice(0, 150));
  }
  const limited = fixture({ guard: async () => new Response('', { status: 429 }), rpc: async () => calls++ });
  assert.equal((await limited.post(post())).status, 429);
  assert.equal(calls, 0);
  for (const response of [await fixture().get(get()), await fixture().post(post())]) {
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /private failure/);
  }
});

test('ephemeral PostgreSQL verifies private RPC, order revision history, credit flows, KST periods and no wallet side effects', async () => {
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key); create table public.profiles(id uuid primary key); grant select on public.profiles to service_role;');
    for (const file of ['20261130171505_canvas_credits.sql', '20270101044500_credit_coupons.sql', '20270101220000_owner_settlement.sql']) {
      await db.exec(await readFile(new URL('../supabase/migrations/' + file, import.meta.url), 'utf8'));
    }
    await db.query('insert into auth.users values ($1),($2)', [owner, member]);
    await db.query('insert into public.profiles values ($1)', [member]);
    const rpc = async (name, args) => (await db.query('select public.' + name + '(' + args.map((_, i) => '$' + (i + 1)).join(',') + ') as v', args)).rows[0].v;
    const api = fixture({ rpc: async (name, args) => {
      try { return { data: await rpc(name, Object.values(args)), error: null }; }
      catch (err) { if (err.message === 'revision_conflict') return { data: null, error: err }; throw err; }
    } });
    const report = async q => {
      const response = await api.get(get(q));
      assert.equal(response.status, 200);
      return response.json();
    };
    assert.equal((await db.query("select relrowsecurity from pg_class where relname='boto_settlement_entries'")).rows[0].relrowsecurity, true);
    for (const role of ['anon', 'authenticated']) {
      await db.exec('set role ' + role);
      await assert.rejects(db.query('select * from public.boto_settlement_entries'), /permission denied/);
      await assert.rejects(rpc('boto_settlement_report', [entry.day, entry.day]), /permission denied/);
      await assert.rejects(rpc('boto_settlement_save', [owner, crypto.randomUUID(), 0, entry]), /permission denied/);
      await db.exec('reset role');
    }
    await db.exec('set role service_role');
    assert.deepEqual((await report()).orders, []);
    const grant = await rpc('boto_credit_grant', [owner, member, 100, crypto.randomUUID(), '쿠폰 적립']);
    await rpc('boto_coupon_issue', [owner, crypto.randomUUID(), 'a'.repeat(64), 'ABCD', 12, 1, new Date(Date.now() + 86400000).toISOString()]);
    await rpc('boto_coupon_redeem', [member, 'a'.repeat(64)]);
    for (const [state, amount, cost] of [['succeeded', 20, 120000], ['failed', 8, null], ['unknown', 15, null]]) {
      const id = crypto.randomUUID();
      await rpc('boto_credit_reserve', [member, id, 'b'.repeat(64), 'sume', 'test', amount, 'v1', 100000]);
      if (state === 'unknown') await rpc('boto_credit_mark_unknown', [member, id, 'timeout']);
      else await rpc('boto_credit_settle', [member, id, state, cost]);
    }
    const now = kstDay();
    const current = await report('?from=' + now + '&to=' + now);
    assert.deepEqual(current.flow, { grants: 100, coupons: 12, reservations: 43, spent: 20, returned: 8, cost_microusd: 120000, known_costs: 1, missing_costs: 1 });
    assert.deepEqual(current.balances, { available: 77, reserved: 15 });
    assert.equal(current.pending[0].state, 'unknown');
    assert.ok(!JSON.stringify(current).includes(member));
    // Insert boundary fixtures without mutating the immutable ledger.
    await db.query("insert into public.boto_credit_ledger(user_id,actor_id,request_id,kind,amount,available_delta,reserved_delta,created_at) select $1,$2,gen_random_uuid(),'grant',amount,amount,0,ts from (values(1,'2023-12-31T14:59:59Z'::timestamptz),(2,'2023-12-31T15:00Z'),(4,'2024-01-31T14:59:59.999Z'),(8,'2024-01-31T15:00Z')) as x(amount,ts)", [member, owner]);
    assert.equal((await report()).flow.grants, 6);
    assert.equal((await report()).flow.coupons, 0);
    assert.ok(grant.grant.id);
    const draft = save({ status: 'draft', received: 0, evidence: '' });
    assert.deepEqual(await (await api.post(post(draft))).json(), { revision: 1, replayed: false });
    assert.deepEqual(await (await api.post(post(draft))).json(), { revision: 1, replayed: true });
    assert.equal((await api.post(post({ ...draft, entry }))).status, 409);
    assert.equal((await api.post(post(save()))).status, 409);
    assert.equal((await api.post(post(save({}, 1)))).status, 200);
    assert.equal((await api.post(post(save({ status: 'draft', received: 0 }, 2)))).status, 409);
    assert.equal((await report()).orders[0].revision, 2);
    const csv = await api.get(get(query + '&format=csv'));
    assert.match(csv.headers.get('content-disposition'), /attachment/);
    assert.match(await csv.text(), /DEMO-001/);
    const edited = save({ day: '2024-02-01' }, 2);
    assert.equal((await api.post(post(edited))).status, 200);
    assert.deepEqual((await report()).orders, []);
    assert.equal((await api.post(post(save({ ...edited.entry, status: 'void', fee: 123456 }, 3)))).status, 409);
    assert.equal((await api.post(post(save({ ...edited.entry, status: 'void' }, 3)))).status, 200);
    assert.equal((await api.post(post(save({}, 4)))).status, 409);
    assert.equal((await db.query('select count(*)::int as n from public.boto_settlement_entries')).rows[0].n, 4);
    await assert.rejects(db.query('delete from public.boto_settlement_entries'), /permission denied/);
    await assert.rejects(db.query('update public.boto_settlement_entries set fee=0'), /permission denied/);
    assert.deepEqual((await report()).balances, current.balances);
  } finally { await db.close(); }
});
