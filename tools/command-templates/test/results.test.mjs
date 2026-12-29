// Tests for results.mjs. No model calls. Run by tools/testing/test-structure.sh.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { appendResult, hashText, isUsageLimit, needsRun, readResults } from './results.mjs';

const key = { name: 'context: x', backend: 'mcpvault', model: 'sonnet' };
const inputs = { 'vault-context.md': 'aaa', scenario: 'bbb' };
const current = (i) => inputs[i];

// A results file in a folder of its own, removed afterwards.
function withFile(fn) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bedrock-results-'));
  try { fn(path.join(dir, 'results.jsonl')); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('a scenario never run needs running', () => withFile((file) => {
  assert.deepEqual(readResults(file), []);
  assert.equal(needsRun([], key, current), true);
}));

test('a pass is kept only for the same backend, model and inputs', () => withFile((file) => {
  appendResult(file, { ...key, ok: true, inputs });
  assert.equal(needsRun(readResults(file), key, current), false);
  assert.equal(needsRun(readResults(file), { ...key, backend: 'rest-api' }, current), true);
  assert.equal(needsRun(readResults(file), { ...key, model: 'haiku' }, current), true);
  assert.equal(needsRun(readResults(file), key, (i) => (i === 'scenario' ? 'changed' : inputs[i])), true);
}));

test('the latest result counts, and a damaged line is skipped', () => withFile((file) => {
  appendResult(file, { ...key, ok: true, inputs });
  appendResult(file, { ...key, ok: false, inputs });
  fs.appendFileSync(file, 'not json\n');
  assert.equal(needsRun(readResults(file), key, current), true);
  assert.equal(readResults(file).length, 2);
}));

test('line endings do not change the hash', () => {
  assert.equal(hashText('a\r\nb\r\n'), hashText('a\nb\n'));
  assert.notEqual(hashText('a'), hashText('b'));
});

test('a usage-limit message is told apart from any other mention of a limit', () => {
  for (const t of ["You've hit your 5-hour limit · resets 8:10am", "You've hit your weekly limit", 'API Error: out of usage credits']) assert.equal(isUsageLimit(t), true, t);
  for (const t of ['The note is over the 15 KB limit', 'No open items.', '']) assert.equal(isUsageLimit(t), false, t);
});
