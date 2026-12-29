// What the command harness has already proved, so a rerun need not pay for it again.
// One JSON line per scenario: { name, backend, model, ok, commit, at, failed, inputs }.
// `inputs` holds a hash of everything the scenario ran, so a pass goes stale when one changes.
import crypto from 'node:crypto';
import fs from 'node:fs';

export const hashText = (text) => crypto.createHash('sha1').update(text.replace(/\r/g, '')).digest('hex').slice(0, 12);

// A spent allowance makes every later assertion fail for no reason, so the run stops on it.
export const isUsageLimit = (text) => /hit your [^.\n]{0,40}limit|out of usage credits/i.test(text);

export function readResults(file) {
  let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch { return []; }
  return text.split('\n').flatMap((line) => { try { return line.trim() ? [JSON.parse(line)] : []; } catch { return []; } });
}

export function appendResult(file, record) {
  fs.appendFileSync(file, `${JSON.stringify(record)}\n`);
}

// True unless the latest result for this scenario, backend and model is a pass on the same inputs.
export function needsRun(records, { name, backend, model }, currentHash) {
  const last = records.filter((r) => r.name === name && r.backend === backend && r.model === model).pop();
  if (!last || !last.ok) return true;
  return Object.entries(last.inputs || {}).some(([input, hash]) => currentHash(input) !== hash);
}
