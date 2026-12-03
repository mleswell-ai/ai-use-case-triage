/* AI use-case triage: Business mode form model.
   The person answers fewer, plainer questions; this file turns them into the exact answers the rules
   engine expects (src/business.js), so the rules and their tests are untouched.
     - One "information that goes in" question replaces four: the client, personal and special category
       questions always repeat what the ticked information types say, so they are derived from the ticks,
       and a "not sure whether it includes" row records Not sure for any of them.
     - Follow-up questions appear only when they matter: "people told" only if personal data may be used,
       and "takes effect automatically" only if the output may feed a decision about a person.
       A hidden question takes the answer that keeps the rules' consistency checks satisfied.
     - An unanswered question counts as Not sure, the rules' cautious default, and the result is provisional.
   Pure functions only: no DOM, no storage, no network. */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {});
  /* Information types: tick code (the rules' data_types value) and the Yes/No/Not sure question it answers. */
  const SENSITIVE = [['client confidential', 'client_data'], ['personal data', 'personal_data'], ['special category', 'special_category']];
  /* Questions shown, in order; info is the merged information question. */
  const ORDER = ['function', 'vendor_status', 'info', 'people_told', 'people_decision', 'automated_decision', 'monitoring',
    'regulated_output', 'human_review', 'external_publication', 'client_facing', 'autonomy', 'scale'];

  const blank = () => ({ title: '', vendor: '', info: [], unsure: [] });
  const mayBePersonal = a => ['personal data', 'special category'].some(t => a.info.includes(t) || a.unsure.includes(t)) || (!a.info.length && !a.unsure.length);
  const mayDecide = a => a.people_decision !== 'N';
  function visible(a) {
    return ORDER.filter(q => (q !== 'people_told' || mayBePersonal(a)) && (q !== 'automated_decision' || mayDecide(a)));
  }
  const answered = (a, q) => q === 'info' ? a.info.length > 0 || a.unsure.length > 0 : a[q] !== undefined && a[q] !== '';
  /* Questions still to answer (they count as Not sure); function has no Not sure, so it must be answered. */
  const missing = a => visible(a).filter(q => !answered(a, q));

  /* Form answers -> the engine's idea. Returns null until the proposing function is chosen. */
  function toIdea(a, rules) {
    if (!a.function) return null;
    const ticked = a.info.length > 0 || a.unsure.length > 0, idea = { title: a.title || '', function: a.function };
    if (a.idea_id) idea.idea_id = a.idea_id;
    idea.data_types = [...a.info];
    for (const [tick, field] of SENSITIVE) idea[field] = a.info.includes(tick) ? 'Y' : (a.unsure.includes(tick) || !ticked) ? 'Unknown' : 'N';
    for (const q of ORDER) {
      if (q === 'info' || q === 'function') continue;
      const shown = visible(a).includes(q);
      if (q === 'people_told') idea[q] = shown ? (a[q] || 'Unknown') : 'Not applicable';
      else if (q === 'automated_decision') idea[q] = shown ? (a[q] || 'Unknown') : 'N';
      else idea[q] = a[q] || 'Unknown';
    }
    const lookup = Object.entries(rules.vendor_lookup).find(([k, v]) => !k.startsWith('_') && k !== 'Unknown' && v === a.vendor_status && v === 'approved_platform');
    idea.vendor = (a.vendor || '').trim() || (a.vendor_status === 'approved_platform' && lookup ? lookup[0] : 'Not named');
    return idea;
  }

  /* An engine idea (for example a test case) -> form answers. */
  function fromIdea(idea) {
    const list = v => Array.isArray(v) ? v : String(v || '').split(';').map(x => x.trim()).filter(Boolean);
    const a = blank();
    a.title = idea.title || ''; a.vendor = idea.vendor || ''; if (idea.idea_id) a.idea_id = idea.idea_id;
    a.info = list(idea.data_types);
    a.unsure = SENSITIVE.filter(([t, f]) => idea[f] === 'Unknown').map(([t]) => t);
    for (const q of ORDER) if (q !== 'info' && idea[q] !== undefined && idea[q] !== '' && idea[q] !== 'Not applicable') a[q] = idea[q];
    return a;
  }

  /* A hard stop fires only on a confirmed answer, so a provisional result can understate the outcome.
     List each single answer to an open question (or confirming a Not sure information type) that would
     make the idea Not permitted, so the page can warn before anyone relies on a provisional tier. */
  function stopRisks(a, rules, apply) {
    const out = [], tierIf = b => { const i = toIdea(b, rules); if (!i) return 0; try { return apply(i, rules).tier_level; } catch (e) { return 0; } };
    for (const q of missing(a)) {
      if (q === 'info' || q === 'function') continue;
      for (const v of rules.inputs[q].allowed) if (v !== 'Unknown' && v !== 'Not applicable' && tierIf({ ...a, [q]: v }) === 4) { out.push({ q, value: v }); break; }
    }
    for (const t of a.unsure) if (tierIf({ ...a, info: [...a.info, t], unsure: a.unsure.filter(x => x !== t) }) === 4) out.push({ q: 'info', value: t });
    return out;
  }

  /* Share links carry the answers, never the idea's title. Anything not in the rules' allowed values is dropped. */
  function encode(a) {
    const o = {}; for (const k of Object.keys(a)) if (k !== 'title' && k !== 'idea_id') o[k] = a[k];
    const u = new TextEncoder().encode(JSON.stringify(o)); let b = ''; u.forEach(c => { b += String.fromCharCode(c); });
    return 'b2.' + btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(h, rules) {
    const m = /^#?b2\.([A-Za-z0-9_-]+)$/.exec(String(h || ''));
    if (!m) return null;
    try {
      const b = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), o = JSON.parse(new TextDecoder().decode(Uint8Array.from(b, c => c.charCodeAt(0))));
      const a = blank(), types = rules.inputs.data_types.allowed, sens = SENSITIVE.map(x => x[0]);
      if (Array.isArray(o.info)) a.info = o.info.filter(x => types.includes(x));
      if (Array.isArray(o.unsure)) a.unsure = o.unsure.filter(x => sens.includes(x) && !a.info.includes(x));
      if (typeof o.vendor === 'string') a.vendor = o.vendor.slice(0, 140);
      for (const q of ORDER) if (q !== 'info' && rules.inputs[q].allowed.includes(o[q])) a[q] = o[q];
      return a;
    } catch (e) { return null; }
  }

  AIT.bizForm = { ORDER, SENSITIVE, blank, visible, answered, missing, toIdea, fromIdea, mayBePersonal, mayDecide, stopRisks, encode, decode };
})(typeof globalThis !== 'undefined' ? globalThis : window);
