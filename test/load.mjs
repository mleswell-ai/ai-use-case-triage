// Loads the browser scripts into this Node process in the same order as the page.
// The Business mode rules and test cases are read from rules/ exactly as the build embeds them.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
export const FILES = ['src/engine.js', 'src/packs/education.js', 'src/frameworks.js', 'src/parse.js', 'src/outputs.js', 'src/business.js', 'src/business-form.js', 'src/business-parse.js'];
/* Page-only scripts, loaded after FILES by the build. business-ui.js must run before app.js: it sets the mode first. */
export const PAGE = ['src/business-ui.js', 'src/app.js'];
export const DATA = { BIZ_RULES: 'rules/business-rules.json', BIZ_CASES: 'rules/business-test-cases.csv' };
const root = new URL('..', import.meta.url);
export const read = f => readFileSync(new URL(f, root), 'utf8');
/* The same line the build puts at the top of the page's script. */
export const dataScript = () => 'globalThis.AIT = globalThis.AIT || {};\n' +
  'AIT.BIZ_RULES = ' + read(DATA.BIZ_RULES).trim() + ';\n' +
  'AIT.BIZ_CASES = ' + JSON.stringify(read(DATA.BIZ_CASES)) + ';\n';
vm.runInThisContext(dataScript(), { filename: 'rules-data' });
for (const f of FILES) vm.runInThisContext(read(f), { filename: f });
export const AIT = globalThis.AIT;
