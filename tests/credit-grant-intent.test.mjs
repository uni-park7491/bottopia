import test from 'node:test';
import assert from 'node:assert/strict';
import { GrantIntentTracker, grantDefinitelyRejected, readStoredGrant, serializeGrant, validGrantInput } from '../app/admin/credits/grant-intent.ts';

const member = '11111111-1111-4111-8111-111111111111';
const firstId = '22222222-2222-4222-8222-222222222222';
const nextId = '33333333-3333-4333-8333-333333333333';
const input = () => ({ userId: member, credits: 100, reason: '테스트 지급' });

test('grant inputs require an existing UUID shape, bounded integer credits and a nonempty reason', () => {
  assert.equal(validGrantInput(input()), true);
  assert.equal(validGrantInput({ ...input(), credits: 1 }), true);
  assert.equal(validGrantInput({ ...input(), credits: 1_000_000 }), true);
  for (const credits of [0, -1, 1.5, 1_000_001, NaN, Infinity, '100']) assert.equal(validGrantInput({ ...input(), credits }), false);
  for (const reason of ['', '   ', 'x'.repeat(201), null]) assert.equal(validGrantInput({ ...input(), reason }), false);
  assert.equal(validGrantInput({ ...input(), userId: 'not-a-member-id' }), false);
});

test('retrying after a lost response reuses the same request key and input', () => {
  const tracker = new GrantIntentTracker();
  let created = 0;
  const createId = () => { created++; return firstId; };
  const first = tracker.prepare(input(), createId);
  const retry = tracker.prepare(input(), createId);
  assert.equal(created, 1);
  assert.equal(retry.requestId, first.requestId);
  assert.deepEqual(retry.input, first.input);
});

test('an unresolved request cannot be replaced by a different member, amount or reason', () => {
  const tracker = new GrantIntentTracker();
  tracker.prepare(input(), () => firstId);
  for (const other of [{ ...input(), userId: nextId }, { ...input(), credits: 101 }, { ...input(), reason: '다른 지급' }]) {
    assert.throws(() => tracker.prepare(other, () => nextId), /이전 지급/);
  }
  assert.equal(tracker.prepare(input(), () => nextId).requestId, firstId);
});

test('a refresh can restore and replay the pending request without issuing another key', () => {
  const first = new GrantIntentTracker().prepare(input(), () => firstId);
  const persisted = serializeGrant(first);
  const restored = readStoredGrant(persisted);
  const next = new GrantIntentTracker();
  next.restore(restored);
  const replay = next.prepare(input(), () => { throw new Error('must not create a new key'); });
  assert.equal(replay.requestId, firstId);
  assert.equal(replay.state, 'pending');
});

test('a duplicate successful click replays until the operator starts a new input', () => {
  const tracker = new GrantIntentTracker();
  tracker.prepare(input(), () => firstId);
  tracker.confirm(firstId);
  assert.equal(tracker.prepare(input(), () => nextId).requestId, firstId);
  tracker.beginNewInput();
  assert.equal(tracker.prepare(input(), () => nextId).requestId, nextId);
});

test('an old response cannot confirm or clear a newer request', () => {
  const tracker = new GrantIntentTracker();
  tracker.prepare(input(), () => firstId); tracker.confirm(firstId); tracker.beginNewInput();
  tracker.prepare(input(), () => nextId);
  tracker.reject(firstId); tracker.confirm(firstId);
  assert.equal(tracker.prepare(input(), () => firstId).requestId, nextId);
  assert.throws(() => tracker.prepare({ ...input(), credits: 200 }, () => firstId), /이전 지급/);
});

test('a definite server rejection allows a corrected request', () => {
  const tracker = new GrantIntentTracker();
  tracker.prepare(input(), () => firstId); tracker.reject(firstId);
  assert.equal(tracker.prepare({ ...input(), credits: 200 }, () => nextId).requestId, nextId);
});

test('invalid persisted data fails visibly instead of silently discarding an unresolved grant', () => {
  assert.equal(readStoredGrant(null), null);
  for (const raw of ['', '{}', '{broken', JSON.stringify({ version: 1, requestId: firstId, input: { ...input(), credits: -1 } })]) {
    assert.throws(() => readStoredGrant(raw), Error);
  }
});

test('auth or rate-limit denial during a retry cannot discard an earlier uncertain grant', () => {
  for (const status of [400, 401, 403, 409, 429]) {
    assert.equal(grantDefinitelyRejected(status, { error: 'rejected' }, false), true);
    assert.equal(grantDefinitelyRejected(status, { error: 'rejected' }, true), false);
  }
  assert.equal(grantDefinitelyRejected(503, { error: 'unavailable' }, false), false);
  assert.equal(grantDefinitelyRejected(200, {}, false), false);
  assert.equal(grantDefinitelyRejected(400, null, false), false);
});
