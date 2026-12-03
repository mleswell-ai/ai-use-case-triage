// Reads a JSON list of {idea, as_of} from the file given, runs each through the browser engine
// (src/business.js), and prints the results as JSON. Used by scripts/parity_check.py.
import { readFileSync } from 'node:fs';
import { AIT } from '../test/load.mjs';
const rules = AIT.biz.checkRules(AIT.BIZ_RULES);
const items = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const out = items.map(({ idea, as_of }) => {
  try { return { ok: true, result: AIT.biz.apply(idea, rules, as_of) }; }
  catch (e) { if (e.name !== 'TriageError') throw e; return { ok: false, error: e.message }; }
});
process.stdout.write(JSON.stringify(out));
