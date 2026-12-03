/* Plain-text outputs: the approval record and an ATRS-style transparency record draft. */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {});
  const fmt = dt => dt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const addM = (dt, m) => new Date(dt.getFullYear(), dt.getMonth() + m, dt.getDate());
  const toolName = (P, s) => s.tool === 'enterprise' ? P.guide.enterprise : s.tool === 'specialist' ? P.guide.specialist : s.tool === 'consumer' ? 'a consumer AI tool' : 'an AI tool not yet confirmed';
  const ans = (P, s, id) => AIT.opt(P, id, s[id])[1];
  const hrs = n => n == null ? 'not estimated' : n.toLocaleString('en-GB') + ' hours a year (modelled capacity, not cash)';

  function recordText(s, r, now) {
    const P = AIT.pack(s.pack), T = AIT.TIERS[r.tier], v = AIT.value(s, r), sx = AIT.supStats(P, s);
    now = now || new Date();
    const rv = T.rev ? fmt(addM(now, T.rev)) : 'Not applicable';
    const qs = Object.keys(P.q).filter(id => !P.q[id].multi && (!P.q[id].when || P.q[id].when(s)));
    return ['AI USE-CASE APPROVAL RECORD', 'Reference: ' + AIT.ref(s), 'Date: ' + fmt(now), 'Rule pack: ' + P.name, 'Use case: ' + (s.name || 'Untitled'),
      'Tier: ' + r.tier + ' - ' + T.n + ' (' + P.who[r.tier] + ')', 'Sign-off route: ' + AIT.signoff(s, r).join(' > '), 'Review: ' + rv, '',
      'Answers:', ...qs.map(id => '- ' + P.q[id].l + ' ' + ans(P, s, id)),
      '- Also applies: ' + (s.flags.length ? s.flags.map(f => AIT.opt(P, 'flags', f)[1]).join('; ') : 'none'),
      ...(s.tool === 'specialist' ? ['- Supplier check: ' + sx.met + ' met, ' + sx.no + ' not met, ' + sx.unk + ' unknown, of ' + sx.n + ' applicable ' + P.stdLabel] : []), '',
      'Value: ' + (v.score == null ? 'not rated' : v.score + ' of 12 (time ' + s.v.time + ', reach ' + s.v.reach + ', benefit ' + s.v.benefit + ', ease ' + s.v.ease + ')') + '. Portfolio call: ' + v.call.n + '.',
      'Expected net capacity: ' + hrs(v.net) + '.', '',
      'Reasons:', ...r.why.map(w => '- ' + w.t), '',
      r.ctl.length ? 'Conditions (owner):' : 'Conditions: none; redesign required.', ...r.ctl.map(c => '- ' + c.t + ' (' + c.o + (c.g ? ', every use' : ', before use') + ')'), '',
      'Rules v' + AIT.RULES_VERSION + ', sources checked ' + AIT.CHECKED + '. Not legal advice; the DPO confirms lawful basis and DPIA outcomes.'].join('\n');
  }

  /* Structured after the two tiers of the Algorithmic Transparency Recording Standard. A draft to complete, not a submission. */
  function atrsText(s, r) {
    const P = AIT.pack(s.pack), v = AIT.value(s, r), owners = [...new Set(r.ctl.map(c => c.o))];
    const human = s.use === 'automated' ? 'No meaningful human involvement (not permitted as designed).' : ans(P, s, 'review') + '. ' + (s.use === 'individual' ? 'A named decision-maker makes and records each decision; the AI output is one input.' : 'Outputs inform or support staff, who stay responsible for what is used.');
    return ['ALGORITHMIC TRANSPARENCY RECORD (ATRS-STYLE DRAFT)', 'Check headings against the current ATRS template before publishing.', '',
      'TIER 1: SUMMARY', '- Name: ' + (s.name || 'Untitled'), '- Description: ' + toolName(P, s).replace(/^./, c => c.toUpperCase()) + ', used for: ' + AIT.lc(s.name || 'this purpose') + '.',
      '- How it is used: ' + ans(P, s, 'use') + '. ' + ans(P, s, 'users') + '.', '- Contact: [team mailbox]', '',
      'TIER 2: DETAIL', '1. Owner and responsibility', '- Senior owner: ' + (r.tier === 3 ? P.roles.sponsor : P.roles.ai), '- Condition owners: ' + (owners.join(', ') || 'none'), '- External supplier: ' + (s.tool === 'specialist' ? '[supplier name]' : s.tool === 'enterprise' ? '[platform provider]' : '[to confirm]'), '',
      '2. Description and rationale', '- Benefit sought: ' + (s.v.benefit ? P.value.benefit[s.v.benefit - 1] : '[not rated]') + '.', '- Expected net capacity: ' + hrs(v.net) + '.', '- Alternatives considered: [record the non-AI option]', '',
      '3. Decision-making process and human oversight', '- ' + human, '- Autonomy: ' + ans(P, s, 'acts') + '.', '- Appeals or challenge: [route]', '',
      '4. Tool specification', '- Type: ' + ans(P, s, 'tool') + '.', '- Model and version: [from supplier]', '- Supplier assurance: ' + (s.tool === 'specialist' ? (() => { const x = AIT.supStats(P, s); return x.met + ' of ' + x.n + ' ' + P.stdLabel + ' evidenced'; })() : 'Not applicable') + '.', '',
      '5. Data', '- Data used: ' + ans(P, s, 'data') + '.', '- Scale: ' + ans(P, s, 'scale') + '.', '- People told: ' + (AIT.hasP(s) ? ans(P, s, 'tell') : 'No personal data') + '.', '',
      '6. Risks, mitigations and impact assessments', '- Risk tier: ' + r.tier + ' - ' + AIT.TIERS[r.tier].n + '.', ...r.why.slice(0, 5).map(w => '- ' + w.t), ...r.ctl.filter(c => !c.g).map(c => '- Mitigation: ' + c.t),
      '- DPIA: ' + (s.data === 'special' || (AIT.hasP(s) && s.scale === 'multi') ? 'Required' : AIT.hasP(s) ? 'Screen with the DPO' : 'Not required on these answers') + '.'].join('\n');
  }
  const csvCell = c => { c = String(c ?? ''); if (/^[=+\-@\t\r]/.test(c)) c = "'" + c; return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; };
  const toCsv = rows => rows.map(r => r.map(csvCell).join(',')).join('\n');
  Object.assign(AIT, { recordText, atrsText, toCsv, fmt, addM });
})(typeof globalThis !== 'undefined' ? globalThis : window);
