import test from 'node:test';
import assert from 'node:assert/strict';
import { today, countdown, putScore, summarize, sections, maximum } from '../past-exam/records.mjs';

test('the December card follows Japan calendar dates', () => {
  assert.equal(today(Date.parse('2026-11-30T15:00:00Z')), '2026-12-01');
  assert.equal(countdown('2026-11-30'), null);
  assert.match(countdown('2026-12-01'), /19日/);
  assert.match(countdown('2026-12-19'), /明日/);
  assert.match(countdown('2026-12-20'), /本番/);
  assert.equal(countdown(today(Date.parse('2026-12-20T15:00:00Z'))), null);
});

test('section means use three most recently attempted distinct papers, including zero, excluding retries', () => {
  const records = { rounds: {} };
  for (const [round, score, day] of [[76, 10, '2025-10-01'], [75, 0, '2025-10-02'], [74, 6, '2025-10-04'], [73, 6, '2025-10-03']]) {
    putScore(records, round, 12, 'first', score, day);
  }
  putScore(records, 75, 12, 'retry', 10, '2025-10-05');
  const partial = summarize(records.rounds);
  assert.equal(partial.known, 1);
  assert.equal(partial.estimate, null);
  assert.deepEqual(partial.weak, { section: 12, count: 3, mean: 4, rate: .4 });
  for (const n of sections.slice(0, -1)) putScore(records, 74, n, 'first', maximum(n), '2025-10-04');
  assert.equal(summarize(records.rounds).estimate, 94);
  assert.throws(() => putScore(records, 74, 12, 'first', 7, '2025-10-04'));
});
