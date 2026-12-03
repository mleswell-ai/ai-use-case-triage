// Rules tests: worked cases for the schools pack with expected outcomes, plus properties every rule pack must keep.
// Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIT } from './load.mjs';

const S = (pack, o) => AIT.clean({ pack, ...o });
const tier = s => AIT.evaluate(s).tier;
const conds = s => AIT.evaluate(s).ctl.map(c => c.t);
const PACKS = ['edu'];

/* ---------- worked cases: [pack, description, answers, expected tier, expected hard stops] ---------- */
const CASES = [
  ['edu', 'lesson resources on the trust platform', { users: 'staff', data: 'none', tool: 'enterprise', use: 'draft', review: 'every' }, 1, 0],
  ['edu', 'newsletter published externally', { users: 'staff', data: 'none', tool: 'enterprise', use: 'draft', review: 'every', flags: ['external'] }, 1, 0],
  ['edu', 'anonymised cohort analysis across schools', { users: 'shared', data: 'anon', tool: 'enterprise', use: 'inform', review: 'every', scale: 'multi' }, 1, 0],
  ['edu', 'SEND plans summarised', { users: 'staff', data: 'special', tool: 'enterprise', use: 'inform', review: 'every', tell: 'yes' }, 3, 0],
  ['edu', 'personal data in a consumer chatbot', { users: 'staff', data: 'personal', tool: 'consumer', use: 'draft', review: 'every', tell: 'yes' }, 4, 1],
  ['edu', 'detector without full review', { users: 'staff', data: 'personal', tool: 'specialist', use: 'individual', review: 'sample', stakes: 'detect', tell: 'yes', sup: '1111111111111' }, 4, 1],
  ['edu', 'under-13s with an unassessed tool', { users: 'child', data: 'none', tool: 'unsure', use: 'draft', review: 'none' }, 4, 1],
  ['edu', 'NEA support with full supplier evidence', { users: 'adult', data: 'none', tool: 'specialist', use: 'draft', review: 'sample', stakes: 'nea', sup: '1111111111111' }, 3, 0],
  ['edu', 'pupil chatbot, supplier fails filtering', { users: 'teen', data: 'none', tool: 'specialist', use: 'draft', review: 'none', sup: '1121111111111' }, 4, 1],
  ['edu', 'automated decision about a pupil', { users: 'staff', data: 'personal', tool: 'enterprise', use: 'automated', review: 'none', tell: 'yes' }, 4, 1],
  ['edu', 'deepfake of staff', { users: 'staff', data: 'none', tool: 'enterprise', use: 'draft', review: 'every', flags: ['likeness'] }, 4, 1],
  ['edu', 'agent acting openly on personal data', { users: 'shared', data: 'personal', tool: 'enterprise', use: 'inform', review: 'sample', acts: 'open', tell: 'yes' }, 3, 0],
  ['edu', 'agent acting through a consumer tool', { users: 'staff', data: 'none', tool: 'consumer', use: 'draft', review: 'every', acts: 'open' }, 4, 1],
  ['edu', 'agent with reversible actions only', { users: 'staff', data: 'none', tool: 'enterprise', use: 'draft', review: 'every', acts: 'bounded' }, 2, 0]];

for (const [pack, name, o, want, stops] of CASES) {
  test(`${pack}: ${name} -> tier ${want}`, () => {
    const r = AIT.evaluate(S(pack, o));
    assert.equal(r.tier, want, r.why.map(w => w.t).join(' | '));
    assert.equal(r.stops > 0 ? 1 : 0, stops);
  });
}

/* ---------- properties ---------- */
test('every preset loads cleanly and is stable through the page address', () => {
  for (const id of PACKS) for (const p of AIT.packs[id].presets) {
    const s = S(id, p), back = AIT.decode(AIT.encode(s));
    back.name = s.name;
    assert.deepEqual(back, s, p.name);
  }
});

test('tier 4 happens exactly when there is a hard stop, and then no conditions are offered', () => {
  for (const id of PACKS) for (const s of sample(id, 400)) {
    const r = AIT.evaluate(s);
    assert.equal(r.tier === 4, r.stops > 0);
    if (r.tier === 4) assert.equal(r.ctl.length, 0);
  }
});

test('"Not sure" never scores lower than any confirmed answer would', () => {
  for (const id of PACKS) for (const s of sample(id, 300)) for (const q of ['data', 'tool']) {
    const unsure = tier(S(id, { ...s, [q]: 'unsure' }));
    const lowest = Math.min(...AIT.packs[id].q[q].o.filter(o => o[0] !== 'unsure' && o[0] !== 'specialist').map(o => tier(S(id, { ...s, [q]: o[0] }))));
    assert.ok(unsure >= lowest, `${id} ${q}`);
  }
});

test('adding an "also applies" flag never lowers the tier', () => {
  for (const id of PACKS) for (const s of sample(id, 300)) for (const f of ['wellbeing', 'record', 'external', 'likeness']) {
    if (s.flags.includes(f)) continue;
    assert.ok(tier(S(id, { ...s, flags: [...s.flags, f] })) >= tier(s), `${id} ${f}`);
  }
});

test('more autonomy never lowers the tier', () => {
  const order = ['none', 'approve', 'bounded', 'open'];
  for (const id of PACKS) for (const s of sample(id, 300)) {
    const t = order.map(a => tier(S(id, { ...s, acts: a })));
    for (let i = 1; i < t.length; i++) assert.ok(t[i] >= t[i - 1], `${id} ${order[i]}`);
  }
});

test('regression (v3): the recording notice appears only when the use case records', () => {
  for (const id of PACKS) for (const s of sample(id, 300)) {
    const has = conds(s).includes('Tell everyone present before each recording starts.');
    if (AIT.evaluate(s).tier < 4) assert.equal(has, s.flags.includes('record'));
  }
});

test('every condition has a named owner from the pack and no condition repeats', () => {
  for (const id of PACKS) for (const s of sample(id, 300)) {
    const r = AIT.evaluate(s), roles = Object.values(AIT.packs[id].roles);
    r.ctl.forEach(c => assert.ok(roles.includes(c.o), `${id}: ${c.o}`));
    assert.equal(new Set(r.ctl.map(c => c.t)).size, r.ctl.length);
  }
});

test('every redesign suggestion really lowers the tier', () => {
  for (const id of PACKS) for (const s of sample(id, 120)) {
    const cur = tier(s);
    for (const f of AIT.fixes(s)) assert.ok(f.t < cur);
  }
});

test('the three-moderate-risks rule makes any combination of three scores of 2 or more Assured', () => {
  for (const id of PACKS) for (const s of sample(id, 300)) {
    const r = AIT.evaluate(s);
    if (Object.values(r.d).filter(v => v >= 2).length >= 3) assert.ok(r.tier >= 3);
  }
});

/* ---------- value, gates, outputs ---------- */
test('value: the rubric totals 4 to 12 and drives the portfolio call', () => {
  const base = { users: 'staff', data: 'none', tool: 'enterprise', use: 'draft', review: 'every' };
  assert.equal(AIT.value(S('edu', base)).call.k, 'unrated');
  assert.equal(AIT.value(S('edu', { ...base, v: { time: 3, reach: 3, benefit: 2, ease: 1 } })).call.k, 'fast');
  assert.equal(AIT.value(S('edu', { ...base, v: { time: 1, reach: 1, benefit: 1, ease: 1 } })).score, 4);
  assert.equal(AIT.value(S('edu', { ...base, data: 'special', tell: 'yes', v: { time: 3, reach: 3, benefit: 3, ease: 3 } })).call.k, 'assure');
  assert.equal(AIT.value(S('edu', { ...base, data: 'special', tell: 'yes', v: { time: 1, reach: 2, benefit: 2, ease: 2 } })).call.k, 'park');
  assert.equal(AIT.value(S('edu', { ...base, tool: 'consumer', data: 'personal', v: { time: 3, reach: 3, benefit: 3, ease: 3 } })).call.k, 'redesign');
});

test('value: net capacity deducts checking time and uses the pack\'s working weeks', () => {
  const v = AIT.value(S('edu', { v: { people: 10, saved: 30, check: 12 } }));
  assert.equal(v.net, Math.round(10 * 18 / 60 * 39));
  assert.equal(AIT.value(S('edu', { v: { people: 10 } })).net, null);
});

test('pilot gate: quality no worse and at least 60% of cases with a net benefit', () => {
  assert.equal(AIT.pilotGate({ n: 10, k: 6, q: true }).pass, true);
  assert.equal(AIT.pilotGate({ n: 10, k: 5, q: true }).pass, false);
  assert.equal(AIT.pilotGate({ n: 10, k: 10, q: false }).pass, false);
  assert.equal(AIT.pilotGate({ n: 0, k: 0, q: true }).state, 'none');
});

test('stage gates block unsafe or unevidenced moves', () => {
  const t3 = S('edu', { users: 'staff', data: 'special', tool: 'enterprise', use: 'inform', review: 'every', tell: 'yes' }), r3 = AIT.evaluate(t3);
  const pre = r3.ctl.filter(c => !c.g).map(c => c.t);
  assert.match(AIT.stageBlock({ stage: 'Proposed', done: pre }, 'Piloting', r3), /sign-off/);
  assert.match(AIT.stageBlock({ stage: 'Approved', done: [] }, 'Piloting', r3), /set-up condition/);
  assert.equal(AIT.stageBlock({ stage: 'Approved', done: pre }, 'Piloting', r3), null);
  assert.match(AIT.stageBlock({ stage: 'Piloting', done: pre, pilot: { n: 10, k: 4, q: true } }, 'Scaled', r3), /Gate 3/);
  assert.equal(AIT.stageBlock({ stage: 'Piloting', done: pre, pilot: { n: 10, k: 7, q: true } }, 'Scaled', r3), null);
  const r4 = AIT.evaluate(S('edu', { data: 'personal', tool: 'consumer' }));
  assert.match(AIT.stageBlock({ stage: 'Returned', done: [] }, 'Approved', r4), /Gate 1/);
});

test('links and register entries made by version 3 still open', () => {
  const s = AIT.decode('#t-30100110-0-1111111111110');
  assert.equal(s.pack, 'edu'); assert.equal(s.users, 'teen'); assert.equal(s.tool, 'specialist'); assert.equal(s.stakes, 'formative');
  assert.equal(AIT.decode('#nonsense'), null);
  assert.equal(AIT.decode('#s4.!!!'), null);
});

test('the page address never carries the use-case name', () => {
  const s = S('edu', { name: 'Jane Smith grievance' });
  assert.ok(!Buffer.from(AIT.encode(s).slice(3), 'base64url').toString().includes('Jane'));
});

test('describe box fills answers from keywords and marks evidence', () => {
  const p = AIT.parse('Year 9 pupils use a free chatbot to get feedback on history coursework', 'edu');
  assert.equal(p.s.users, 'teen'); assert.equal(p.s.tool, 'consumer'); assert.equal(p.s.stakes, 'nea');
});

test('records state the rules version and a transparency draft covers both ATRS tiers', () => {
  const s = S('edu', AIT.packs.edu.presets[2]), r = AIT.evaluate(s);
  assert.match(AIT.recordText(s, r), new RegExp('Rules v' + AIT.RULES_VERSION.replace('.', '\\.')));
  const a = AIT.atrsText(s, r);
  assert.match(a, /TIER 1: SUMMARY/); assert.match(a, /TIER 2: DETAIL/); assert.match(a, /Mitigation:/);
});

test('CSV export neutralises spreadsheet formulas', () => {
  assert.equal(AIT.toCsv([['=HYPERLINK("x")', 'a,b']]), '"\'=HYPERLINK(""x"")","a,b"');
});

/* deterministic pseudo-random sample of answer combinations */
function sample(id, n) {
  const P = AIT.packs[id], qs = Object.keys(P.q).filter(k => !P.q[k].multi), out = [];
  let x = 12345;
  const rnd = m => { x = (x * 1103515245 + 12345) >>> 0; return x % m; };
  for (let i = 0; i < n; i++) {
    const o = {};
    qs.forEach(k => { const opts = P.q[k].o; o[k] = opts[rnd(opts.length)][0]; });
    o.flags = P.q.flags.o.map(f => f[0]).filter(() => rnd(5) === 0);
    o.sup = P.std.map(() => rnd(3)).join('');
    out.push(S(id, o));
  }
  return out;
}
