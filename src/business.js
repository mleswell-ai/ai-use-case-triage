/* AI use-case triage: Business mode engine.
   A line-by-line JavaScript port of the Python implementation (reference/triage.py). Both read the same file, rules/business-rules.json, and a parity
   check (scripts/parity_check.py) proves they give identical results.
   Pure functions only: no DOM, no storage, no network. The model never sets a tier: only apply() does.

   How a tier is set (rules/business-rules.json, "how_tiers_work"):
     1. Each rule whose conditions all match "fires" and sets a minimum tier.
     2. The highest tier of any fired rule wins. This is a cautious judgement call: averaging could
        let a low-risk answer offset a high-risk one. Cox (2008) shows coarse risk scores mislead,
        but does not test highest against average, so it is labelled a judgement call, not a finding.
     3. Three or more counted Amber rules together make Red.
     4. Any hard stop makes the idea Not permitted as designed. */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {});

  class TriageError extends Error {
    constructor(message, detail) { super(message); this.name = 'TriageError'; this.detail = detail || {}; }
  }

  /* ---------- checking the rules file (port of check_rules) ---------- */
  function checkRules(rules) {
    const problems = [];
    for (const key of ['version', 'tiers', 'inputs', 'derived', 'rules', 'combine', 'conditions', 'sources']) {
      if (!(key in rules)) problems.push(`missing top-level key '${key}'`);
    }
    if (problems.length) throw new TriageError(problems.join('; '));
    const tiers = new Set(rules.tiers.map(t => t.level));
    if (tiers.size !== 4 || ![1, 2, 3, 4].every(n => tiers.has(n))) problems.push('tiers must be levels 1 to 4');
    const fields = new Set([...Object.keys(rules.inputs), ...Object.keys(rules.derived)]);
    const condIds = new Set(rules.conditions.map(c => c.id));
    const sourceIds = new Set(Object.keys(rules.sources));
    const seen = new Set();
    const checkClauses = (clauses, where) => {
      for (const c of clauses) {
        if ('any' in c) { checkClauses(c.any, where); continue; }
        if (!fields.has(c.field)) { problems.push(`${where}: unknown field '${c.field}'`); continue; }
        if (!['in', 'not_in', 'contains_any'].includes(c.op || 'in')) problems.push(`${where}: unknown op '${c.op}'`);
        const spec = rules.inputs[c.field];
        if (spec && spec.allowed) for (const v of c.values) if (!spec.allowed.includes(v)) problems.push(`${where}: value '${v}' not allowed for ${c.field}`);
      }
    };
    for (const [name, d] of Object.entries(rules.derived)) checkClauses(d.any, `derived ${name}`);
    for (const r of rules.rules) {
      if (seen.has(r.id)) problems.push(`duplicate rule id ${r.id}`);
      seen.add(r.id);
      if (!tiers.has(r.tier)) problems.push(`${r.id}: tier ${r.tier} not defined`);
      checkClauses(r.when, r.id);
      for (const cid of r.conditions || []) if (!condIds.has(cid)) problems.push(`${r.id}: unknown condition ${cid}`);
      for (const s of r.sources || []) if (!sourceIds.has(s)) problems.push(`${r.id}: unknown source ${s}`);
    }
    for (const k of rules.consistency_checks || []) checkClauses(k.when, `consistency check ${k.id}`);
    for (const c of rules.conditions) {
      for (const sid of c.superseded_by || []) if (!condIds.has(sid)) problems.push(`${c.id}: superseded_by unknown condition ${sid}`);
      if (!['set-up', 'standing'].includes(c.type)) problems.push(`${c.id}: type must be set-up or standing`);
    }
    for (const cid of rules.always_conditions) if (!condIds.has(cid)) problems.push(`always_conditions: unknown condition ${cid}`);
    if (problems.length) throw new TriageError('rules.json has problems: ' + problems.join('; '));
    return rules;
  }

  /* ---------- checking an idea's answers (port of check_idea) ---------- */
  /* Nothing is guessed: a missing required answer is an error, and Unknown must be given explicitly. */
  function checkIdea(idea, rules) {
    const problems = [], missing = [], clean = {};
    for (const [name, spec] of Object.entries(rules.inputs)) {
      const raw = idea[name];
      if (!(name in idea) || raw === null || raw === undefined || raw === '') {
        if (spec.required !== false) { problems.push(`'${name}' is missing`); missing.push(name); }
        continue;
      }
      let value = raw;
      if (spec.type === 'list') {
        if (typeof value === 'string') value = value.split(';').map(v => v.trim()).filter(Boolean);
        const bad = value.filter(v => !spec.allowed.includes(v));
        if (bad.length) problems.push(`'${name}' has values not allowed: ${bad.join(', ')}`);
        value = [...new Set(value)].sort();
      } else if (spec.type === 'choice') {
        value = String(value).trim();
        if (!spec.allowed.includes(value)) problems.push(`'${name}' = '${value}' is not one of ${spec.allowed.join(', ')}`);
      } else {
        value = String(value).trim();
      }
      clean[name] = value;
    }
    if (problems.length) throw new TriageError('Idea answers are incomplete or invalid: ' + problems.join('; '), { missing });
    return clean;
  }

  /* ---------- applying the rules (port of apply_rules) ---------- */
  function clauseTrue(clause, facts) {
    if ('any' in clause) return clause.any.some(c => clauseTrue(c, facts));
    const value = facts[clause.field], op = clause.op || 'in';
    if (op === 'contains_any') return value.some(v => clause.values.includes(v));
    if (op === 'not_in') return !clause.values.includes(value);
    return clause.values.includes(value);
  }
  const allTrue = (clauses, facts) => clauses.every(c => clauseTrue(c, facts));

  /* Dates are plain YYYY-MM-DD strings handled in UTC, so results never shift with the viewer's time zone. */
  const iso = d => d.toISOString().slice(0, 10);
  const parseDate = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s)); if (!m) throw new TriageError(`Invalid date '${s}'`); return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); };
  const addDays = (d, n) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + n));
  /* Same day N months later, clipped to the month's last day (as _add_months in Python). */
  function addMonths(d, months) {
    const t = d.getUTCMonth() + months, y = d.getUTCFullYear() + Math.floor(t / 12), m = ((t % 12) + 12) % 12;
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last)));
  }
  const todayIso = () => { const n = new Date(); return iso(new Date(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()))); };

  function apply(idea, rules, asOf) {
    const day = parseDate(asOf || todayIso());
    const facts = checkIdea(idea, rules);

    /* Derived facts, for example has_personal = personal or special data, with Unknown treated as Yes. */
    for (const [name, d] of Object.entries(rules.derived)) facts[name] = d.any.some(c => clauseTrue(c, facts));

    /* Contradictory answers are rejected, not guessed: the proposer fixes them. */
    const clashes = (rules.consistency_checks || []).filter(k => allTrue(k.when, facts));
    if (clashes.length) throw new TriageError('Answers contradict each other: ' + clashes.map(k => k.error).join(' '), { clashes: clashes.map(k => k.id) });

    const fired = rules.rules.filter(r => allTrue(r.when, facts));
    let tier = Math.max(1, ...fired.map(r => r.tier));

    /* Several moderate risks together are treated as one serious risk. */
    const combine = rules.combine;
    const amberCount = fired.filter(r => r.tier === 2 && r.counts_for_combine !== false).length;
    const combined = tier === 2 && amberCount >= combine.min_amber_rules;
    if (combined) tier = combine.tier;

    const tierInfo = rules.tiers.find(t => t.level === tier);
    const fn = facts.function, ownerRole = `${fn} lead`;
    const regulatedLead = rules.regulated_leads[facts.regulated_output] || ownerRole;
    const role = tpl => tpl.split('{function} lead').join(ownerRole).split('{regulated_lead}').join(regulatedLead);

    const reasons = fired.map(r => ({ rule: r.id, tier: r.tier, reason: r.explain }));
    if (combined) reasons.push({ rule: combine.id, tier: combine.tier, reason: combine.explain });

    const reviewDate = tierInfo.review_months ? iso(addMonths(day, tierInfo.review_months)) : null;

    const conditions = [];
    if (tier < 4) {
      let wanted = [...rules.always_conditions];
      for (const r of fired) wanted = wanted.concat(r.conditions || []);
      if (combined) wanted = wanted.concat(combine.conditions || []);
      const byId = Object.fromEntries(rules.conditions.map(c => [c.id, c])), wantedSet = new Set(wanted), seen = new Set();
      for (const cid of wanted) {
        if (seen.has(cid)) continue;
        seen.add(cid);
        /* A lighter condition is dropped when a stricter one covers it (for example C04 when C05 applies). */
        if ((byId[cid].superseded_by || []).some(x => wantedSet.has(x))) continue;
        const c = byId[cid];
        conditions.push({ id: cid, text: c.text, owner_role: role(c.owner), type: c.type,
          due_date: c.type === 'set-up' ? iso(addDays(day, c.due_days)) : reviewDate });
      }
      conditions.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    }

    const ruleIds = fired.map(r => r.id).concat(combined ? [combine.id] : []);
    const str = v => (v === undefined || v === null ? '' : v);
    return {
      rules_version: rules.version,
      triage_date: iso(day),
      tier: tierInfo.name,
      tier_level: tier,
      tier_meaning: tierInfo.meaning,
      route: tierInfo.route,
      approvals_needed: tierInfo.approvals,
      rules_fired: ruleIds.length ? ruleIds : ['BASELINE'],
      reasons: reasons.length ? reasons : [{ rule: 'BASELINE', tier: 1, reason: rules.baseline_explain }],
      redesign_needed: fired.filter(r => r.tier === 4).map(r => r.explain),
      conditions,
      register_entry: {
        idea_id: str(idea.idea_id), title: str(idea.title), function: fn, owner_role: ownerRole,
        tier: tierInfo.name, route: tierInfo.route, rules_fired: ruleIds.length ? ruleIds.join('; ') : 'BASELINE',
        status: 'Proposed', approved_by: '', approved_date: '', review_date: reviewDate || '' } };
  }

  /* ---------- redesign: single answer changes that lower the tier ---------- */
  /* Not part of the Python engine: a page convenience. Each suggestion is tested by re-running apply(),
     and "Unknown" is never suggested, because guessing an answer is not a redesign. */
  function fixes(idea, rules, asOf) {
    const cur = apply(idea, rules, asOf).tier_level, out = [];
    /* Tier after one change, or null if the change makes the answers contradict each other. */
    const tierIf = change => { try { return apply({ ...idea, ...change }, rules, asOf).tier_level; } catch (e) { return null; } };
    for (const [name, spec] of Object.entries(rules.inputs)) {
      if (spec.type === 'choice' && name !== 'function') {
        let best = null; /* the one alternative answer that lowers the tier most */
        for (const v of spec.allowed) {
          if (v === 'Unknown' || v === idea[name]) continue;
          const t = tierIf({ [name]: v });
          if (t !== null && t < cur && (!best || t < best.tier)) best = { field: name, value: v, tier: t };
        }
        if (best) out.push(best);
      }
      if (spec.type === 'list' && Array.isArray(idea[name])) {
        for (const v of idea[name]) {
          const t = tierIf({ [name]: idea[name].filter(x => x !== v) });
          if (t !== null && t < cur) out.push({ field: name, remove: v, tier: t });
        }
      }
    }
    return out.sort((a, b) => a.tier - b.tier).slice(0, 5);
  }

  /* ---------- small helpers shared by the page and the tests ---------- */
  /* RFC 4180 CSV reader for the bundled test cases. */
  function parseCsv(text) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    const head = rows.shift() || [];
    return rows.filter(r => r.some(x => x !== '')).map(r => Object.fromEntries(head.map((h, i) => [h, r[i] === undefined ? '' : r[i]])));
  }
  /* A shared link carries the answers but never the title or free text other than the tool name. */
  function encode(idea, rules) {
    const o = {};
    for (const [name, spec] of Object.entries(rules.inputs)) if (spec.type !== 'text' || name === 'vendor') if (idea[name] !== undefined) o[name] = idea[name];
    const u = new TextEncoder().encode(JSON.stringify(o)); let b = ''; u.forEach(c => { b += String.fromCharCode(c); });
    return 'b1.' + btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(h, rules) {
    const m = /^#?b1\.([A-Za-z0-9_-]+)$/.exec(String(h || ''));
    if (!m) return null;
    try {
      const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), o = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
      const idea = {};
      for (const [name, spec] of Object.entries(rules.inputs)) {
        const v = o[name]; if (v === undefined) continue;
        if (spec.type === 'list') idea[name] = (Array.isArray(v) ? v : String(v).split(';').map(x => x.trim())).filter(x => spec.allowed.includes(x));
        else if (spec.type === 'choice' && spec.allowed.includes(v)) idea[name] = v;
        else if (spec.type === 'text' && typeof v === 'string') idea[name] = v.slice(0, 140);
      }
      return idea;
    } catch (e) { return null; }
  }

  AIT.biz = { TriageError, checkRules, checkIdea, apply, fixes, parseCsv, encode, decode, addMonths, todayIso };
})(typeof globalThis !== 'undefined' ? globalThis : window);
