/* AI use-case triage: Business mode "describe it in a sentence".
   Keyword rules that run on this page: no AI and nothing sent anywhere. They only pre-fill answers.
   Each filled answer records the words it matched, so the page can show why; anything not matched is
   left unanswered, which the rules treat as Not sure (the cautious default) until the person confirms it.
   The rules are cautious by design: a phrase that could mean a lower-risk answer only fills it when
   the wording is explicit (for example "checked by" for human review). */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {});

  /* [field, value, pattern]; the first match for a field wins, so riskier answers are listed first. */
  const RULES = [
    ['function', 'Audit', /\baudit(s|or|ors|ing)?\b|journal entr|sampling|going concern/],
    ['function', 'Tax', /\btax(es|ation)?\b|\bvat\b|hmrc|r&d claim/],
    ['function', 'Legal', /\blegal\b|contract|clause|lawyer|solicitor|litigation|disclosure|\bnda\b/],
    ['function', 'People', /\bhr\b|\bpeople team\b|recruit|candidate|\bcvs?\b|shortlist|appraisal|performance review|payroll|absence|sickness|onboarding|employee|grievance|disciplin/],
    ['function', 'Finance', /\bfinance\b|invoice|ledger|budget|accounts payable|accounts receivable|cash ?flow|expense|month-end|forecast/],
    ['function', 'Technology', /\b(it|technology) (team|function)\b|security alert|\bcode\b|developer|helpdesk|service desk|software|cyber/],
    ['function', 'Business Development and Marketing', /marketing|brand|social media|\bbd\b|business development|pitch|tender|press release|newsletter|website|\bcrm\b/],
    ['function', 'Advisory', /advisory|consult|due diligence|deal|valuation|market scan|sector team/],

    ['vendor_status', 'consumer', /free (ai |chat)?(tool|chatbot|version|account)|personal (account|login)|public chatbot|consumer|chatgpt(?! enterprise)|gemini app|free chatbot/],
    ['vendor_status', 'unassessed', /new (vendor|supplier|tool|start-?up|product)|not (yet )?assessed|unassessed|a startup|trial of|third-party (tool|app)/],
    ['vendor_status', 'approved_platform', /copilot|microsoft 365|\bm365\b|approved (platform|tool)|our (enterprise|firm'?s?) (ai|platform)/],
    ['vendor_status', 'assessed_supplier', /assessed supplier|approved supplier|existing supplier|passed (the |our )?(supplier )?assessment/],

    ['info:special category', true, /health|medical|sickness|disab|ethnic|religio|sexual orientation|trade union|biometric|diagnos|occupational health/],
    ['info:personal data', true, /\bcvs?\b|candidate|employee|staff (data|record|names|details)|named|names|personal|individual|appraisal|payroll|email|inbox|customer|client contact|grievance|absence|interview/],
    ['info:client confidential', true, /client|engagement|working paper|client ledger/],
    ['info:internal', true, /internal|policy|policies|board|budget|our (own )?(data|documents|templates)|knowledge base|intranet|minutes|meeting/],
    ['info:public', true, /\bpublic(ly)?\b|published|market report|legislation|news|press|website content|open data/],

    ['people_decision', 'Y', /shortlist|screen(ing)? (cvs?|candidates|applicants)|hiring|recruit|promotion|appraisal|performance (rating|review|score)|disciplin|\bpay (decision|review)|client acceptance|eligib|redundan/],
    ['automated_decision', 'Y', /auto(matically)? (reject|decline|approve|accept|decide|refuse)|without (a )?(human|person|anyone) (deciding|review|checking)|no human (review|involvement)/],
    ['monitoring', 'Y', /monitor(s|ing)? (staff|employees|people|productivity|activity)|productivity|keystroke|track(s|ing)? (staff|employees|individuals)|profil(e|ing) (staff|clients|individuals)|risk scor/],

    ['regulated_output', 'legal_advice', /legal advice|advice to clients on (law|legal)|contract (review|advice)|draft(s|ing)? (legal )?advice/],
    ['regulated_output', 'audit_assurance', /audit (work|evidence|file|testing|opinion|procedure)|assurance|journal entr|sampling|substantive test/],
    ['regulated_output', 'tax_advice', /tax (return|advice|computation|filing)|file(s)? (tax|returns)|r&d claim/],

    ['human_review', 'N', /without (review|checking|anyone checking|human review)|not (reviewed|checked)|no (review|checking)|straight to (clients|customers|the client)|auto(matically)? (send|post|publish|file|reply|respond)/],
    ['human_review', 'Y', /(checked|reviewed|approved) by|before (it is |they are )?(sent|used|published|filed)|review(s)? (every|each)|human in the loop/],

    ['external_publication', 'Y', /\bpublish(es|ing)? (it|them|on|to|online)|post(s|ed|ing)? (on|to) (the )?(website|social)|social media|press release|newsletter|send(s)? (it |them )?to clients|client portal|marketing (copy|content|material)|tender response/],
    ['client_facing', 'Y', /(clients?|customers?|the public|candidates) (can )?(ask|chat|talk|type|use it|query)|client-facing (chat|bot|assistant)|chatbot (for|on) (the )?(website|portal|clients)|portal where clients/],

    ['autonomy', 'open', /auto(matically)? (send|pay|file|submit|post|publish|update records|change|delete|book)|agent (that )?(pays|sends|files|submits|books|updates)|without approval/],
    ['autonomy', 'bounded', /auto(matically)? (tag|label|categori[sz]e|sort|route|file documents)|tags|labels|categori[sz]es|routes tickets/],
    ['autonomy', 'approve_each', /suggests? (actions|replies|changes)|(a )?person (approves|presses send)|for approval|draft(s)? (a )?repl(y|ies) (for|that) (staff|a person)/],
    ['autonomy', 'content_only', /\b(summari[sz]e|summar(y|ies)|draft|drafts|drafting|translate|rewrite|compare|extract|analy[sz]e|explain|outline)\b/],

    ['scale', 'firmwide', /firm-?wide|whole firm|all (staff|employees|functions|offices)|across the firm|every (function|office)/],
    ['scale', 'function', /(whole|across the|the) (function|department)|all (auditors|tax staff|lawyers|partners)/],
    ['scale', 'team', /\b(one|a|our|small) team\b|pilot (team|group)/]];

  function parse(text) {
    const t = ' ' + String(text || '').toLowerCase().replace(/[’']/g, "'") + ' ';
    const out = { info: [] }, hit = new Set(), ev = {};
    for (const [field, value, re] of RULES) {
      if (field.startsWith('info:')) {
        const tick = field.slice(5), m = re.exec(t);
        if (m && !out.info.includes(tick)) { out.info.push(tick); hit.add('info'); ev.info = (ev.info ? ev.info + '; ' : '') + m[0].trim(); }
        continue;
      }
      if (hit.has(field)) continue;
      const m = re.exec(t);
      if (m) { out[field] = value; hit.add(field); ev[field] = m[0].trim(); }
    }
    /* A sensitive type the sentence does not mention is marked Not sure, never No: missing personal data
       would lower the tier, so the person must clear it. "People told" and the tool's name are never guessed. */
    if (hit.has('info')) out.unsure = AIT.bizForm.SENSITIVE.map(x => x[0]).filter(x => !out.info.includes(x));
    else delete out.info;
    return { a: out, hit, ev };
  }

  AIT.bizParse = parse;
})(typeof globalThis !== 'undefined' ? globalThis : window);
