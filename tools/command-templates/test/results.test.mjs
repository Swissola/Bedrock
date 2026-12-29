// Tests for results.mjs. No model calls. Run by tools/testing/test-structure.sh.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { appendResult, hashText, isUsageLimit, needsRun, readResults } from './results.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bedrock-results-'));
try {
  const file = path.join(dir, 'results.jsonl');
  const key = { name: 'context: x', backend: 'mcpvault', model: 'sonnet' };
  const inputs = { 'vault-context.md': 'aaa', scenario: 'bbb' };
  const current = (i) => inputs[i];
  assert.deepEqual(readResults(file), [], 'no file yet: no results');
  assert.equal(needsRun([], key, current), true, 'never run: run it');

  appendResult(file, { ...key, ok: true, inputs });
  assert.equal(needsRun(readResults(file), key, current), false, 'passed on the same inputs: skip');
  assert.equal(needsRun(readResults(file), { ...key, backend: 'rest-api' }, current), true, 'the other backend is its own result');
  assert.equal(needsRun(readResults(file), { ...key, model: 'haiku' }, current), true, 'another model is its own result');
  assert.equal(needsRun(readResults(file), key, (i) => (i === 'scenario' ? 'changed' : inputs[i])), true, 'an input changed: the pass is stale');

  appendResult(file, { ...key, ok: false, inputs });
  assert.equal(needsRun(readResults(file), key, current), true, 'the latest result failed: run it');

  fs.appendFileSync(file, 'not json\n');
  assert.equal(readResults(file).length, 2, 'a damaged line is skipped, not fatal');

  assert.equal(hashText('a\r\nb\r\n'), hashText('a\nb\n'), 'line endings do not change the hash');
  assert.notEqual(hashText('a'), hashText('b'));

  for (const t of ["You've hit your 5-hour limit · resets 8:10am", "You've hit your weekly limit", 'API Error: out of usage credits']) assert.equal(isUsageLimit(t), true, t);
  for (const t of ['The note is over the 15 KB limit', 'No open items.', '']) assert.equal(isUsageLimit(t), false, t);
  console.log('results: all assertions passed');
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
