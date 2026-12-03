// Builds one self-contained HTML file: styles, embedded fonts and scripts inlined.
//   node scripts/build.mjs            -> docs/index.html (GitHub Pages; strict Content Security Policy)
//   node scripts/build.mjs --artifact -> dist/ai-use-case-triage-artifact.html (no CSP, for hosts that inject their own runtime)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { FILES, PAGE, dataScript } from '../test/load.mjs';
const root = new URL('..', import.meta.url);
const read = f => readFileSync(new URL(f, root));
const artifact = process.argv.includes('--artifact');
const css = read('src/styles.css').toString().replace(/@font:([\w.-]+\.woff2)/g, (_, f) => 'data:font/woff2;base64,' + read('assets/' + f).toString('base64'));
const js = ('/* ---- rules/business-rules.json and rules/business-test-cases.csv, embedded unchanged ---- */\n' + dataScript() + '\n' +
  [...FILES, ...PAGE].map(f => `/* ---- ${f} ---- */\n` + read(f).toString()).join('\n')).replace(/<\/script/gi, '<\\/script');
let html = read('src/index.html').toString().replace('/*@css*/', () => css).replace('/*@js*/', () => js);
if (artifact) html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, '').replace('</title>', '</title>\n<link rel="artifact-thumbnail" href="thumb.png">');
const out = artifact ? 'dist/ai-use-case-triage-artifact.html' : 'docs/index.html';
mkdirSync(new URL(out.split('/')[0] + '/', root), { recursive: true });
writeFileSync(new URL(out, root), html);
console.log('Built ' + out + ' (' + Math.round(html.length / 1024) + ' KB)');
