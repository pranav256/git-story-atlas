import test from 'node:test';
import assert from 'node:assert/strict';
import { activityFor, normalizeCommit, parseRepository, visibleCommits } from './core.mjs';

test('normalizes a GitHub commit without assuming a linked account', () => {
  const row = normalizeCommit({ sha: 'abcdef012', commit: { message: 'Title\nbody', author: { name: 'Ada', date: '2026-12-01T10:00:00Z' } } });
  assert.deepEqual([row.sha, row.message, row.author], ['abcdef0', 'Title', 'Ada']);
});

test('builds a fixed daily window and counts matching commits', () => {
  const now = new Date('2026-12-06T12:00:00Z');
  const days = activityFor([{ date: '2026-12-06T01:00:00Z' }, { date: '2026-12-05T19:00:00Z' }, { date: '2026-12-05T23:30:00-02:00' }, { date: 'bad' }], now, 3);
  assert.deepEqual(days.map(({ key, count }) => [key, count]), [['2026-12-04', 0], ['2026-12-05', 1], ['2026-12-06', 2]]);
});

test('accepts only a single owner/repository path', () => {
  assert.deepEqual(parseRepository('  https://github.com/ owner / repo.git  '), { owner: 'owner', name: 'repo' });
  assert.equal(parseRepository('owner/repo/issues'), null);
  assert.equal(parseRepository('owner/'), null);
});

test('filters commit text and authors case-insensitively', () => {
  const rows = [{ author: 'Ada', message: 'Fix mobile layout', sha: 'abc' }, { author: 'Lin', message: 'Add search', sha: 'def' }];
  assert.deepEqual(visibleCommits(rows, 'all', 'MOBILE'), [rows[0]]);
  assert.deepEqual(visibleCommits(rows, 'Lin'), [rows[1]]);
});
