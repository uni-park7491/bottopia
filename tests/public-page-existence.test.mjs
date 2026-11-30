import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicWorkExists, publicCreatorExists } from '../lib/public-page-existence.ts';

const id = '33333333-3333-4333-8333-333333333333';
function fixture(rows = [], { configured = true, error = false, throws = false } = {}) {
  const calls = [];
  const deps = { configured, admin: () => {
    calls.push(['admin']);
    if (throws) throw new Error('private configuration detail');
    return { from: table => {
      const filters = [];
      const query = {
        select: columns => { calls.push(['select', table, columns]); return query; },
        eq: (key, value) => { filters.push([key, value]); return query; },
        maybeSingle: async () => {
          calls.push(['filters', table, filters]);
          return { data: rows.find(row => filters.every(([key, value]) => row[key] === value)) ?? null, error: error ? { message: 'private database detail' } : null };
        },
      };
      return query;
    } };
  } };
  return { deps, calls };
}

test('work existence checks only published rows and preserves UUID versus slug lookup', async () => {
  for (const input of [id, 'public-work', 'a'.repeat(36)]) {
    const f = fixture([{ id, slug: input === id ? 'public-work' : input, published: true }]);
    assert.equal(await publicWorkExists(input, f.deps), true);
    assert.deepEqual(f.calls.at(-1)[2], [[input === id ? 'id' : 'slug', input], ['published', true]]);
  }
  assert.equal(await publicWorkExists(id, fixture([{ id, published: false }]).deps), false);
  assert.equal(await publicWorkExists('-'.repeat(36), fixture().deps), false);
});

test('missing work differs from unavailable configuration or database, without throwing details', async () => {
  assert.equal(await publicWorkExists(id, fixture().deps), false);
  for (const options of [{ error: true }, { throws: true }, { configured: false }]) {
    const f = fixture([], options);
    assert.equal(await publicWorkExists(id, f.deps), null);
    if (options.configured === false) assert.deepEqual(f.calls, []);
  }
});

test('creator existence normalizes handles and matches the public role/status gate', async () => {
  const cases = [
    ['MEMBER', 'APPROVED', true], ['CREATOR', 'APPROVED', true],
    ['FOUNDING_CREATOR', 'PENDING', true], ['ADMIN', 'PENDING', true],
    ['MEMBER', 'PENDING', false], ['CREATOR', 'PENDING', false],
    ['ADMIN', 'SUSPENDED', false], ['FOUNDING_CREATOR', 'SUSPENDED', false],
  ];
  for (const [role, creator_status, expected] of cases) {
    const f = fixture([{ handle: 'bot.topia', role, creator_status }]);
    assert.equal(await publicCreatorExists('BOT.TOPIA', f.deps), expected);
    assert.deepEqual(f.calls.at(-1)[2], [['handle', 'bot.topia']]);
  }
});

test('only a confirmed missing/hidden creator returns false; unavailable reads stay unknown', async () => {
  assert.equal(await publicCreatorExists('missing', fixture().deps), false);
  const invalid = fixture();
  assert.equal(await publicCreatorExists('...', invalid.deps), false);
  assert.deepEqual(invalid.calls, []);
  for (const options of [{ error: true }, { throws: true }, { configured: false }]) {
    const f = fixture([], options);
    assert.equal(await publicCreatorExists('bot.topia', f.deps), null);
    if (options.configured === false) assert.deepEqual(f.calls, []);
  }
});
