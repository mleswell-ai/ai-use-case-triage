// Business mode tests: the 42 reviewed worked examples, judged by the same criteria as the
// Python runner (tier, route, exact conditions, key rules fired, owner and due date on every condition),
// plus properties of the engine and the rules file. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AIT } from './load.mjs';

const B = AIT.biz, RULES = B.checkRules(AIT.BIZ_RULES), CASES = B.parseCsv(AIT.BIZ_CASES), DAY = '2026-12-03';
const split = t => t.split(';').map(x => x.trim()).filter(Boolean);
const routeFor = Object.fromEntries(RULES.tiers.map(t => [t.name, t.route]));

test('the bundled test file holds the 42 approved cases', () => {
  assert.equal(CASES.length, 42);
  assert.equal(new Set(CASES.map(c => c.test_id)).size, 42);
});

for (const c of CASES) {
  test(`${c.test_id}: ${c.title} -> ${c.expected_tier}`, () => {
    const r = B.apply(c, RULES, DAY);
    assert.equal(r.tier, c.expected_tier, r.rules_fired.join(', '));
    assert.equal(r.route, routeFor[c.expected_tier]);
    assert.deepEqual(r.conditions.map(x => x.id).sort(), split(c.expected_conditions).sort());
    for (const k of split(c.expected_key_rules)) assert.ok(r.rules_fired.includes(k), 'key rule ' + k + ' did not fire');
    for (const x of r.conditions) assert.ok(x.owner_role && !x.owner_role.includes('{') && x.due_date, x.id + ' owner or due date missing');
  });
}

/* deterministic sample of answer sets, including Unknowns: each answer is the lowest-risk option
   two times in three, otherwise random, so every tier and the combine rule are reached */
const SAFE = { client_data: 'N', personal_data: 'N', special_category: 'N', automated_decision: 'N', people_decision: 'N', monitoring: 'N',
  regulated_output: 'none', external_publication: 'N', client_facing: 'N', vendor_status: 'approved_platform', human_review: 'Y',
  autonomy: 'content_only', scale: 'team', people_told: 'Not applicable', function: 'Tax' };
function sample(n) {
  let x = 98765; const rnd = m => { x = (x * 1103515245 + 12345) >>> 0; return x % m; }, out = [];
  for (let i = 0; i < n; i++) {
    const idea = { vendor: 'Tool' };
    for (const [name, spec] of Object.entries(RULES.inputs)) {
      if (spec.type === 'choice') idea[name] = rnd(3) ? SAFE[name] : spec.allowed[rnd(spec.allowed.length)];
      if (spec.type === 'list') idea[name] = spec.allowed.filter((v, j) => (j === 0 && rnd(2)) || rnd(6) === 0);
    }
    if (idea.personal_data !== 'N' && idea.people_told === 'Not applicable') idea.people_told = 'Unknown';
    try { out.push({ idea, r: B.apply(idea, RULES, DAY) }); } catch (e) { /* contradictions are tested separately */ }
  }
  return out;
}
const S = sample(1500);

test('the sample covers all four tiers', () => {
  assert.deepEqual([...new Set(S.map(x => x.r.tier))].sort(), ['Amber', 'Green', 'Not permitted', 'Red']);
});

test('Not permitted happens exactly when a hard stop fires, and then no conditions are offered', () => {
  for (const { r } of S) {
    const stop = r.rules_fired.some(id => id.startsWith('NP'));
    assert.equal(r.tier === 'Not permitted', stop);
    if (stop) { assert.equal(r.conditions.length, 0); assert.ok(r.redesign_needed.length > 0); }
  }
});

test('the tier is never below the highest rule that fired', () => {
  const byId = Object.fromEntries(RULES.rules.map(x => [x.id, x.tier]));
  for (const { r } of S) assert.ok(r.tier_level >= Math.max(1, ...r.rules_fired.map(id => byId[id] || 1)));
});

test('three counted Amber rules make Red, and the combine condition is added', () => {
  for (const { r } of S.filter(x => x.r.rules_fired.includes('COMBINED'))) {
    assert.equal(r.tier, 'Red'); assert.ok(r.conditions.some(c => c.id === 'C21'));
  }
  assert.ok(S.some(x => x.r.rules_fired.includes('COMBINED')), 'sample never reached the combine rule');
});

test('every condition has a named owner and a due date; review dates follow the tier', () => {
  for (const { r } of S) {
    for (const c of r.conditions) { assert.ok(!c.owner_role.includes('{')); assert.match(c.due_date, /^\d{4}-\d{2}-\d{2}$/); }
    assert.equal(r.register_entry.review_date === '', r.tier === 'Not permitted');
  }
});

test('every Redesign suggestion really lowers the tier, and none relies on answering Unknown', () => {
  for (const { idea, r } of S.slice(0, 300)) for (const f of B.fixes(idea, RULES, DAY)) {
    const changed = f.remove ? { ...idea, [f.field]: idea[f.field].filter(v => v !== f.remove) } : { ...idea, [f.field]: f.value };
    assert.ok(B.apply(changed, RULES, DAY).tier_level < r.tier_level);
    assert.notEqual(f.value, 'Unknown');
  }
});

test('contradictory and missing answers are rejected, not guessed', () => {
  const base = CASES.find(c => c.test_id === 'TC03');
  assert.throws(() => B.apply({ ...base, personal_data: 'Y', people_told: 'Not applicable' }, RULES, DAY), /contradict/);
  assert.throws(() => B.apply({ ...base, automated_decision: 'Y', people_decision: 'N' }, RULES, DAY), /contradict/);
  assert.throws(() => B.apply({ ...base, vendor: '' }, RULES, DAY), e => e.detail.missing.includes('vendor'));
  assert.throws(() => B.apply({ ...base, scale: 'galaxy' }, RULES, DAY), /not one of/);
});

test('a typo in the rules file is caught before it can change a tier', () => {
  const bad = JSON.parse(JSON.stringify(AIT.BIZ_RULES));
  bad.rules[0].when[0].field = 'automated_decisoin';
  assert.throws(() => B.checkRules(bad), /unknown field/);
  const bad2 = JSON.parse(JSON.stringify(AIT.BIZ_RULES));
  bad2.rules[5].conditions.push('C99');
  assert.throws(() => B.checkRules(bad2), /unknown condition C99/);
});

test('review dates clip to the end of the month', () => {
  assert.equal(B.addMonths(new Date(Date.UTC(2026, 7, 31)), 6).toISOString().slice(0, 10), '2027-02-28');
  assert.equal(B.addMonths(new Date(Date.UTC(2027, 7, 31)), 6).toISOString().slice(0, 10), '2028-02-29');
});

test('a shared link carries the answers but never the title', () => {
  const c = { ...CASES[1] }, h = B.encode(c, RULES), back = B.decode('#' + h, RULES);
  assert.ok(!Buffer.from(h.slice(3), 'base64url').toString().includes(c.title));
  assert.equal(back.title, undefined);
  assert.equal(B.apply({ ...back, title: c.title, idea_id: c.idea_id }, RULES, DAY).tier, c.expected_tier);
  assert.equal(B.decode('#b1.!!!', RULES), null);
});

/* ---------- the plain-English form and the describe box ---------- */
const F = AIT.bizForm;
const level = name => RULES.tiers.find(t => t.name === name).level;

test('the simpler form gives exactly the rules result for all 42 worked examples', () => {
  for (const c of CASES) {
    const want = B.apply(c, RULES, DAY), got = B.apply(F.toIdea(F.fromIdea(c), RULES), RULES, DAY);
    assert.deepEqual([got.tier, got.rules_fired, got.conditions], [want.tier, want.rules_fired, want.conditions], c.test_id);
  }
});

test('in the worked examples the sensitive questions always repeat the information types (so merging them loses nothing)', () => {
  for (const c of CASES) for (const [tick, field] of F.SENSITIVE) assert.equal(c[field] === 'Y', split(c.data_types).includes(tick), c.test_id + ' ' + field);
});

test('hidden follow-up questions never create a contradiction', () => {
  const a = { ...F.blank(), function: 'Tax', info: ['public'], people_decision: 'N' };
  assert.ok(!F.visible(a).includes('people_told')); assert.ok(!F.visible(a).includes('automated_decision'));
  assert.doesNotThrow(() => B.apply(F.toIdea(a, RULES), RULES, DAY));
});

test('unanswered questions count as Not sure, so answering never needs to start from a riskier place', () => {
  const a = { ...F.blank(), function: 'Audit' };
  assert.equal(F.missing(a).length, F.visible(a).length - 1);
  assert.equal(B.apply(F.toIdea(a, RULES), RULES, DAY).tier, 'Red');
  assert.equal(F.toIdea({ ...F.blank() }, RULES), null, 'no result until the function is chosen');
});

test('the describe box never marks client, personal or special category data as absent', () => {
  for (const c of CASES) {
    const p = AIT.bizParse(c.title + '. ' + c.description);
    if (!p.a.info) continue;
    for (const [tick] of F.SENSITIVE) assert.ok(p.a.info.includes(tick) || p.a.unsure.includes(tick), c.test_id + ' ' + tick);
  }
});

test('describe box alone: on every worked example the provisional tier is at least the reviewed one, or the page warns it could be Not permitted', () => {
  for (const c of CASES) {
    const p = AIT.bizParse(c.title + '. ' + c.description);
    const a = { ...F.blank(), ...p.a, info: p.a.info || [], unsure: p.a.unsure || [], function: p.a.function || c.function };
    const r = B.apply(F.toIdea(a, RULES), RULES, DAY);
    if (r.tier_level < level(c.expected_tier)) assert.ok(level(c.expected_tier) === 4 && F.stopRisks(a, RULES, B.apply).length > 0, c.test_id + ' under-tiered without a warning');
  }
});

test('form share links carry the answers but never the title, and drop unknown values', () => {
  const a = { ...F.fromIdea(CASES[1]), scale: 'galaxy' }, h = F.encode(a), back = F.decode('#' + h, RULES);
  assert.ok(!Buffer.from(h.slice(3), 'base64url').toString().includes(CASES[1].title));
  assert.equal(back.title, ''); assert.equal(back.scale, undefined);
  assert.equal(B.apply(F.toIdea(back, RULES), RULES, DAY).tier_level, B.apply(F.toIdea({ ...a, scale: undefined }, RULES), RULES, DAY).tier_level);
});
