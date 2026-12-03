import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { breakGaps, gaps } from '../../dist/js/data.js';

const archive = JSON.parse(readFileSync(new URL('../../dist/data/demo-feb2020.json', import.meta.url), 'utf8'));

test('case study uses the two missing Diglis observations without inventing data', () => {
  const rows = archive.series['2085'];
  const before = Date.parse('2020-02-13T12:00:00Z');
  const after = Date.parse('2020-02-13T12:45:00Z');
  assert.deepEqual(gaps(rows), [[before, after]]);
  assert.equal(rows.length, 959);
  assert.equal((archive.now - archive.start) / 900_000 + 1, 961);
  assert.equal(rows.find(p => p[0] === before)[1], 3.824);
  assert.equal(rows.find(p => p[0] === after)[1], 3.843);
  assert.equal(breakGaps(rows).find(p => p[0] === before + 1)[1], null);
});
