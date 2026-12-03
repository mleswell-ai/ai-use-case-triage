/* AI use-case triage: rules engine.
   Pure functions only: no DOM, no storage, no network. Loaded by the page and by the tests.
   A rule pack (src/packs/*.js) supplies the questions, wording, roles, supplier standards and sector rules;
   this file holds the logic every pack shares. */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {});
  AIT.packs = AIT.packs || {};
  const RULES_VERSION = '4.0';
  const CHECKED = '3 December 2026';

  const TIERS = [null,
    { n: 'Routine', c: 't1', d: 'Proceed under the acceptable use policy.', rev: 12 },
    { n: 'Conditional', c: 't2', d: 'Proceed once the conditions are in place.', rev: 12 },
    { n: 'Assured', c: 't3', d: 'Data protection review and senior sign-off before any use.', rev: 6 },
    { n: 'Not permitted', c: 't4', d: 'Not approvable as designed. Redesign and resubmit.', rev: 0 }];

  const DIM_KEYS = ['data', 'decision', 'people', 'tool', 'oversight', 'stakes', 'autonomy'];
  const DIRECT = ['adult', 'teen', 'child'];
  const VALUE_KEYS = ['time', 'reach', 'benefit', 'ease'];
  const HIGH_VALUE = 9; /* of 12: four criteria scored 1 to 3 */
  const PILOT_SHARE = 0.6; /* pilot gate: net time benefit in at least 60% of pilot cases, quality no worse */
  const STAGES = ['Proposed', 'Approved', 'Piloting', 'Scaled', 'Stopped', 'Returned', 'Retired'];

  /* ---------- helpers ---------- */
  const pack = id => AIT.packs[id] || AIT.packs.edu;
  const opt = (P, id, v) => (P.q[id].o.find(o => o[0] === v) || P.q[id].o[0]);
  const direct = s => DIRECT.includes(s.users);
  const hasP = s => ['personal', 'special', 'unsure'].includes(s.data) || s.flags.includes('record');
  const applic = (P, s) => P.std.map((x, i) => i).filter(i => !P.std[i][2] || direct(s));
  function supStats(P, s) {
    const a = applic(P, s); let met = 0, no = 0;
    a.forEach(i => { if (s.sup[i] === '1') met++; else if (s.sup[i] === '2') no++; });
    return { n: a.length, met, no, unk: a.length - met - no };
  }
  function toolScore(P, s) {
    if (s.tool !== 'specialist') return opt(P, 'tool', s.tool)[3];
    const x = supStats(P, s); return x.no ? 4 : x.unk ? 3 : 1;
  }
  const unassured = (P, s) => s.tool === 'consumer' || s.tool === 'unsure' || (s.tool === 'specialist' && toolScore(P, s) >= 3);
  const role = (P, k) => P.roles[k] || k;
  const lc = x => x.charAt(0).toLowerCase() + x.slice(1);

  function blank(P) {
    return { pack: P.id, name: '', users: 'staff', data: 'unsure', tool: 'unsure', use: 'draft', review: 'every', stakes: 'no',
      acts: 'none', scale: 'site', tell: 'no', flags: [], sup: '0'.repeat(P.std.length),
      v: { time: 0, reach: 0, benefit: 0, ease: 0, people: '', saved: '', check: '' } };
  }
  /* Normalise any state object (from a link, storage, an import or a preset) against a pack. */
  function clean(v) {
    v = v && typeof v === 'object' ? v : {};
    const P = pack(v.pack), b = blank(P), s = { ...b, ...v, pack: P.id };
    Object.keys(P.q).forEach(id => { const q = P.q[id]; if (!q.multi && !q.o.some(o => o[0] === s[id])) s[id] = b[id]; });
    const fk = P.q.flags.o.map(f => f[0]);
    s.flags = Array.isArray(s.flags) ? [...new Set(s.flags.filter(f => fk.includes(f)))] : [];
    const re = new RegExp('^[012]{' + P.std.length + '}$');
    s.sup = re.test(s.sup || '') ? s.sup : b.sup;
    const vv = v.v && typeof v.v === 'object' ? v.v : {};
    s.v = { ...b.v };
    VALUE_KEYS.forEach(k => { const n = +vv[k]; s.v[k] = [1, 2, 3].includes(n) ? n : 0; });
    ['people', 'saved', 'check'].forEach(k => { const n = vv[k]; s.v[k] = n === '' || n == null || !isFinite(+n) || +n < 0 ? '' : Math.min(+n, 1e6); });
    s.name = String(s.name || '').slice(0, 140);
    if (!hasP(s)) s.tell = 'yes';
    return s;
  }

  /* ---------- risk ---------- */
  function evaluate(s) {
    const P = pack(s.pack), T = P.T, f = new Set(s.flags), why = [], ctl = [], stops = [];
    const sc = id => opt(P, id, s[id])[3];
    const d = { data: sc('data'), decision: sc('use'), people: sc('users'), tool: toolScore(P, s), oversight: sc('review'), stakes: sc('stakes'), autonomy: sc('acts') };
    if (f.has('record')) d.data = Math.max(d.data, 3);
    if (f.has('wellbeing') && direct(s)) d.people = 4;
    if (d.data <= 1 && !direct(s) && s.acts !== 'open') d.tool = Math.min(d.tool, 2);
    if (f.has('external')) d.oversight = Math.min(4, d.oversight + 1);
    if (s.acts === 'open' && hasP(s)) d.autonomy = 4;
    const max = Math.max(...Object.values(d));
    let tier = max <= 1 ? 1 : Math.min(max, 3);
    DIM_KEYS.forEach(k => { if (d[k] === max && max >= 2) why.push({ t: P.dims[k].n + ' scores ' + max + ' of 4: ' + lc(P.dims[k].r) + '.', c: Math.min(max, 3) }); });
    const floor = (t, msg) => { if (tier < t) tier = t; why.push({ t: msg, c: t }); };
    const sx = supStats(P, s), notMet = applic(P, s).filter(i => s.sup[i] === '2');
    const api = { s, P, f, d, floor, stops, why, direct: direct(s), hasP: hasP(s), unassured: unassured(P, s) };

    /* hard stops shared by every pack */
    if (s.use === 'automated') stops.push('A decision about a named person would take effect without meaningful human involvement. UK GDPR rules on solely automated significant decisions apply, and a person must stay accountable.');
    if (hasP(s) && s.tool === 'consumer') stops.push(T.stopConsumer);
    if (f.has('likeness')) stops.push('Generating the likeness of real people creates deepfake and safeguarding risks that consent cannot reliably manage.');
    if (s.users === 'child' && unassured(P, s)) stops.push(T.stopChild);
    if (direct(s) && f.has('wellbeing') && unassured(P, s)) stops.push(T.stopWellbeing);
    if (s.tool === 'specialist' && direct(s)) { const bad = notMet.filter(i => P.crit.direct.includes(i)); if (bad.length) stops.push('The supplier does not meet ' + P.stdShort + ' ' + bad.map(i => (i + 1) + ' (' + P.std[i][0].toLowerCase() + ')').join(' and ') + ' for a product people use directly.'); }
    if (s.tool === 'specialist' && hasP(s) && s.sup[P.crit.privacy] === '2') stops.push('The supplier does not meet ' + P.stdShort + ' ' + (P.crit.privacy + 1) + ' (' + P.std[P.crit.privacy][0].toLowerCase() + ') and personal data would go in.');
    if (s.acts === 'open' && unassured(P, s)) stops.push('The AI would act on its own through a product with no supplier assurance. An unassessed product cannot be given permission to act.');
    if (s.acts === 'open' && s.users === 'child') stops.push(T.stopChildAgent);
    if (s.acts !== 'none' && s.use === 'automated') { /* covered by the automated-decision stop */ }

    if (s.tool === 'specialist') {
      if (sx.no) why.push({ t: 'Supplier check: ' + sx.no + ' applicable ' + P.stdShort + (sx.no > 1 ? 's' : '') + ' not met.', c: 3 });
      else if (sx.unk) why.push({ t: 'Supplier check: ' + sx.unk + ' of ' + sx.n + ' applicable ' + P.stdShort + 's not yet evidenced.', c: 2 });
    }
    if (s.data === 'special') floor(3, 'Sensitive data: a DPIA is likely to be required under the ICO screening criteria.');
    if (s.data === 'unsure') why.push({ t: 'Data type not confirmed, so it is scored as personal data.', c: 3 });
    if (s.tool === 'unsure') why.push({ t: 'Tool not confirmed, so it is scored as unassessed.', c: 2 });
    if (direct(s)) floor(unassured(P, s) ? 3 : 2, T.direct);
    if (direct(s) && f.has('wellbeing')) floor(3, T.wellbeingFloor);
    if (s.use === 'individual' && s.review !== 'every') floor(3, 'A decision about a person relies on partly checked output; automation bias lets errors through.');
    if (hasP(s) && s.tell !== 'yes') floor(2, 'People whose data is used have not been told yet; transparency is a legal requirement.');
    if (hasP(s) && s.scale === 'multi') floor(3, 'Personal data at this scale counts as large-scale processing under ICO DPIA screening.');
    if (f.has('record')) floor(2, 'Recordings capture personal data about everyone present.');
    if (s.acts === 'open') floor(3, 'The AI takes actions that are hard to reverse, so a named owner must approve its permissions and be able to stop it (UK AI Playbook principle 4: meaningful human control).');
    if (s.acts === 'bounded') floor(2, 'The AI acts on its own within set limits, so its permissions and action log need an owner.');
    if (P.rules) P.rules(api);
    if (Object.values(d).filter(v => v >= 2).length >= 3) floor(3, 'Three or more moderate risks combine.');
    if (stops.length) { tier = 4; stops.slice().reverse().forEach(t => why.unshift({ t, c: 4 })); }
    if (!why.length) why.push({ t: T.low, c: 1 });

    /* conditions: [text, role key, every time it is used?] */
    const C = (t, o, g) => { if (!ctl.some(c => c.t === t)) ctl.push({ t, k: o, o: role(P, o), g: !!g }); };
    C('Check every output for accuracy, bias and fit before it is used.', 'staff', 1);
    if (s.data === 'none') C('Keep names and identifying details out of prompts.', 'staff', 1);
    if (s.data === 'anon') C('Remove names and suppress small groups that could identify someone before upload.', 'data');
    if (s.data === 'unsure') C('Confirm exactly what data goes in, then re-run the triage.', 'dpo');
    if (hasP(s)) C('Confirm the lawful basis and that prompts are not used to train models.', 'dpo');
    if (s.data === 'special') C('Complete or update the DPIA and record the Article 9 condition.', 'dpo');
    if (s.tool === 'unsure') C('Confirm which product and contract this runs under.', 'it');
    if (s.tool === 'specialist' && (sx.unk || sx.no)) C('Get supplier evidence for the ' + (sx.unk + sx.no) + ' open ' + P.stdLabel + '.', 'it');
    if (s.tool === 'consumer' && !hasP(s)) C(T.consumerNoData, 'staff', 1);
    if (direct(s)) T.ctlDirect.forEach(c => C(c[0], c[1]));
    if (direct(s) && f.has('wellbeing')) C(T.ctlWellbeing, 'dsl');
    if (s.use === 'individual') C('The named decision-maker records their own reasoning; the AI output is one input.', 'mgr', 1);
    if (s.review !== 'every' && s.use !== 'draft') C('Move to full review by someone with subject or case expertise.', 'lead');
    if (direct(s) && s.review === 'none') C('Sample conversations each half term and act on what you find.', 'lead', 1);
    if (s.acts === 'approve') C('Read each proposed action before approving it.', 'staff', 1);
    if (s.acts === 'bounded' || s.acts === 'open') {
      C('Give the AI the fewest permissions it needs and record who approved them.', 'it');
      C('Keep a log of every action and a way to pause the AI at once.', 'it');
    }
    if (s.acts === 'open') {
      C('Test with realistic cases in a sandbox before it acts on live systems or people.', 'prog');
      C('Name the owner accountable for the AI’s actions and review its permissions monthly.', 'sponsor');
    }
    if (f.has('record')) { C('Agree a retention period and delete raw audio once transcribed.', 'dpo'); C('Tell everyone present before each recording starts.', 'chair', 1); }
    if (f.has('external')) C('Check accuracy, copyright and image rights before each publication.', 'comms', 1);
    if (hasP(s) && s.tell !== 'yes') C(T.ctlTell, 'dpo');
    if (P.conds) P.conds(api, C);
    if (s.scale === 'multi') C(T.ctlScale, 'prog');
    if (tier === 2) C(T.ctlTier2, 'ai');
    if (tier === 3) C(T.ctlTier3, 'sponsor');
    return { tier, d, why, ctl: tier === 4 ? [] : ctl, stops: stops.length };
  }

  function signoff(s, r) {
    const P = pack(s.pack);
    if (r.tier === 4) return ['Proposer', 'Returned for redesign'];
    const own = new Set(r.ctl.map(c => c.k)), out = ['Proposer'];
    if (r.tier >= 2) out.push(role(P, 'ai'));
    ['it', 'dpo', 'dsl', 'comp'].forEach(k => { if (own.has(k)) out.push(role(P, k)); });
    if (r.tier === 3) out.push(role(P, 'sponsor'));
    return out;
  }

  /* Single changes that would lower the tier, best first. */
  function fixes(s) {
    const P = pack(s.pack), cur = evaluate(s).tier, out = [];
    Object.keys(P.q).forEach(id => {
      const q = P.q[id]; if (q.multi || (q.when && !q.when(s))) return;
      const ci = q.o.findIndex(o => o[0] === s[id]); let best = null;
      q.o.forEach((o, i) => {
        if (i === ci || o[0] === 'unsure') return;
        const t = evaluate(clean({ ...s, [id]: o[0] })).tier, dist = Math.abs(i - ci);
        if (t < cur && (!best || t < best.t || (t === best.t && dist < best.dist))) best = { l: q.l + ' Change to “' + o[1] + '”.', t, dist };
      });
      if (best) out.push(best);
    });
    s.flags.forEach(fl => { const t = evaluate(clean({ ...s, flags: s.flags.filter(x => x !== fl) })).tier; if (t < cur) out.push({ l: 'Remove “' + opt(P, 'flags', fl)[1] + '” from the design.', t, dist: 0 }); });
    if (s.tool === 'specialist') {
      const a = applic(P, s), open = a.filter(i => s.sup[i] !== '1');
      if (open.length) { const t = evaluate(clean({ ...s, sup: P.std.map((x, i) => a.includes(i) ? '1' : s.sup[i]).join('') })).tier; if (t < cur) out.push({ l: 'Get supplier evidence for standards ' + open.map(i => i + 1).join(', ') + '.', t, dist: 1 }); }
    }
    return out.sort((a, b) => a.t - b.t || a.dist - b.dist).slice(0, 4);
  }

  /* ---------- value ---------- */
  /* The programme's prioritisation rubric: a pass-or-fail safety gate, then time saved, reach,
     benefit and ease, each scored 1 to 3 (maximum 12). Net capacity is modelled separately. */
  function netHours(P, saved, check, people) {
    if (saved === '' || people === '' || saved == null || people == null) return null;
    const c = check === '' || check == null ? 0 : +check;
    return Math.round((+people) * ((+saved) - c) / 60 * P.weeks);
  }
  function value(s, r) {
    const P = pack(s.pack), v = s.v, rated = VALUE_KEYS.every(k => v[k] >= 1);
    const score = rated ? VALUE_KEYS.reduce((a, k) => a + v[k], 0) : null;
    r = r || evaluate(s);
    const gate = r.tier < 4;
    let call = null;
    if (!gate) call = { k: 'redesign', n: 'Redesign', d: 'Fails the safety gate, so it is not prioritised until it is redesigned.' };
    else if (score == null) call = { k: 'unrated', n: 'Not yet rated', d: 'Rate time, reach, benefit and ease to place it on the portfolio.' };
    else if (score >= HIGH_VALUE) call = r.tier <= 2 ? { k: 'fast', n: 'Fast-track', d: 'High value and low risk: approve, pilot quickly and plan to scale.' } : { k: 'assure', n: 'Assure, then pilot', d: 'High value but higher risk: complete the assurance conditions, then pilot with close checking.' };
    else call = r.tier <= 2 ? { k: 'allow', n: 'Allow, low priority', d: 'Low risk but modest value: allow under policy without central support.' } : { k: 'park', n: 'Park', d: 'Modest value does not yet justify the assurance effort. Revisit if the value case improves.' };
    return { score, max: 12, gate, call, net: netHours(P, v.saved, v.check, v.people) };
  }

  /* ---------- lifecycle gates ---------- */
  function pilotGate(p) {
    p = p || {};
    const n = +p.n || 0, k = +p.k || 0;
    if (!n) return { pass: false, state: 'none', share: null, msg: 'No pilot evidence recorded yet.' };
    const share = Math.min(k, n) / n, pass = !!p.q && share >= PILOT_SHARE;
    const msg = (Math.round(share * 100)) + '% of ' + n + ' cases with a net time benefit; quality ' + (p.q ? 'no worse' : 'not confirmed as no worse') + '.';
    return { pass, state: pass ? 'pass' : 'fail', share, msg: (pass ? 'Passes' : 'Does not pass') + ' the pilot gate: ' + msg };
  }
  /* Returns null if the move is allowed, otherwise the reason it is blocked. */
  function stageBlock(entry, stage, r) {
    const done = new Set(entry.done || []), open = r.ctl.filter(c => !c.g && !done.has(c.t));
    if (r.tier === 4 && ['Approved', 'Piloting', 'Scaled'].includes(stage)) return 'Gate 1: it fails the safety check, so it cannot be approved. Redesign it first.';
    if (stage === 'Piloting' && open.length) return 'Gate 2: ' + open.length + ' set-up condition' + (open.length > 1 ? 's are' : ' is') + ' still open.';
    if (stage === 'Piloting' && r.tier === 3 && !['Approved', 'Piloting', 'Scaled'].includes(entry.stage)) return 'Gate 2: an Assured use case needs sign-off (Approved) before a pilot.';
    if (stage === 'Scaled' && !pilotGate(entry.pilot).pass) return 'Gate 3: record pilot evidence that passes the gate (quality no worse and a net time benefit in at least 60% of cases) before scaling.';
    return null;
  }
  function gates(entry, r) {
    const g3 = pilotGate(entry.pilot), done = new Set(entry.done || []), open = r.ctl.filter(c => !c.g && !done.has(c.t));
    const st = entry.stage, past = x => STAGES.indexOf(st) >= STAGES.indexOf(x) && STAGES.indexOf(st) <= 3;
    return [
      { n: 'Safety', ok: r.tier < 4 },
      { n: 'Set-up', ok: r.tier < 4 && !open.length && (r.tier < 3 || past('Approved')) },
      { n: 'Pilot', ok: g3.pass },
      { n: 'Scale', ok: st === 'Scaled' },
      { n: 'Review', ok: !!(entry.real && entry.real.saved !== '' && entry.real.saved != null) }];
  }

  /* ---------- state in the page address ---------- */
  const b64e = str => { const u = new TextEncoder().encode(str); let b = ''; u.forEach(c => { b += String.fromCharCode(c); }); return btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const b64d = str => { const b = atob(str.replace(/-/g, '+').replace(/_/g, '/')); return new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))); };
  /* The use-case name is never put in the address, so a shared link carries no free text. */
  function encode(s) {
    const P = pack(s.pack), o = { p: s.pack };
    Object.keys(P.q).forEach(id => { if (!P.q[id].multi) o[id] = s[id]; });
    o.f = s.flags; o.x = s.sup; o.v = s.v;
    return 's' + RULES_VERSION.split('.')[0] + '.' + b64e(JSON.stringify(o));
  }
  /* Also reads links and register entries made by version 3 ("t-..."). */
  const V3 = {
    users: [['staff', 'staff'], ['shared', 'shared'], ['p16', 'adult'], ['p13', 'teen'], ['pu13', 'child']],
    data: ['none', 'anon', 'personal', 'special', 'unsure'], tool: ['enterprise', 'specialist', 'consumer', 'unsure'],
    use: ['draft', 'inform', 'individual', 'automated'], review: ['every', 'sample', 'none'],
    stakes: ['no', 'formative', 'nea', 'marking', 'detect'], scale: ['one', 'site', 'multi'], tell: ['yes', 'no'],
    flags: ['wellbeing', 'record', 'external', 'likeness'] };
  function decode(h) {
    h = String(h || '').replace(/^#/, '');
    let m = /^s4\.([A-Za-z0-9_-]+)$/.exec(h);
    if (m) {
      try { const o = JSON.parse(b64d(m[1])); const st = { ...o, pack: o.p, flags: o.f, sup: o.x }; delete st.p; delete st.f; delete st.x; return clean(st); } catch (e) { return null; }
    }
    m = /^t-(\d{8})-(\d{1,2})-([012]{13})$/.exec(h);
    if (!m) return null;
    const keys = ['users', 'data', 'tool', 'use', 'review', 'stakes', 'scale', 'tell'], st = { pack: 'edu', sup: m[3], flags: [] };
    let ok = true;
    keys.forEach((k, i) => { const x = V3[k][+m[1][i]]; if (x == null) ok = false; else st[k] = Array.isArray(x) ? x[1] : x; });
    V3.flags.forEach((fl, i) => { if (+m[2] & (1 << i)) st.flags.push(fl); });
    return ok ? clean(st) : null;
  }
  const hashStr = x => { let h = 7; for (let i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) >>> 0; return h.toString(36).toUpperCase().padStart(6, '0').slice(-6); };
  const ref = s => 'AIT-' + hashStr(encode({ ...s, v: {} }) + s.name);

  Object.assign(AIT, { RULES_VERSION, CHECKED, TIERS, DIM_KEYS, VALUE_KEYS, HIGH_VALUE, PILOT_SHARE, STAGES,
    pack, opt, direct, hasP, applic, supStats, toolScore, unassured, blank, clean, evaluate, signoff, fixes,
    value, netHours, pilotGate, stageBlock, gates, encode, decode, ref, lc });
})(typeof globalThis !== 'undefined' ? globalThis : window);
