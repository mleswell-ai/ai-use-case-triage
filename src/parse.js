/* Describe-it-in-a-sentence: keyword rules that run on the page. No AI, nothing sent anywhere.
   Each filled answer records the words it matched; anything unmatched keeps a cautious default and is marked for checking. */
(function (G) {
  'use strict';
  const AIT = (G.AIT = G.AIT || {});
  function parse(txt, packId) {
    const P = AIT.pack(packId), edu = P.id === 'edu';
    const t = ' ' + String(txt || '').toLowerCase() + ' ', s = { ...AIT.blank(P), flags: [] }, hit = new Set(), ev = {};
    let lm = '';
    const has = re => {
      const m = re.exec(t);
      if (m) { const st = t.lastIndexOf(' ', m.index) + 1, en = t.indexOf(' ', m.index + Math.max(m[0].length, 1) - 1); lm = t.slice(st, en < 0 ? undefined : en).trim().replace(/[.,;:!?]+$/, ''); }
      return !!m;
    };
    const set = (k, v, why) => { s[k] = v; hit.add(k); if (why) ev[k] = '=' + why; else if (lm) ev[k] = lm.slice(0, 60); lm = ''; };

    /* who uses it */
    if (edu) {
      const pupilUse = has(/(pupils?|students?|learners?|children|kids|class)\b[^.]{0,40}\b(use|uses|using|chat|ask|talk|type|interact|get|access)|chatbot|tutor bot|revision bot|ai tutor/);
      const yr = t.match(/\b(?:year|yr|y)\s?(\d{1,2})\b/);
      if (pupilUse || (yr && has(/pupils?|students?|chatbot|tutor/))) {
        let u = 'teen';
        if (yr) { const n = +yr[1]; u = n >= 12 ? 'adult' : n >= 9 ? 'teen' : 'child'; }
        else if (has(/sixth form|post-?16|a-?level|college/)) u = 'adult';
        else if (has(/primary|ks1|ks2|reception|eyfs|ks3/)) u = 'child';
        set('users', u);
      } else if (has(/parents?|governors?|newsletter|letters? home|share with|report to|website/)) set('users', 'shared');
      else if (has(/\b(i|we|staff|teachers?|leaders?|slt|senco|dsl|office|admin|hr)\b/)) set('users', 'staff');
    } else {
      if (has(/children|under.?18s?|young people|vulnerable|at.risk|patients? in crisis/) && has(/use|chat|talk|ask|interact|bot/)) set('users', 'child');
      else if (has(/(customers?|clients?|public|citizens?|residents?|patients?|members?|visitors?|users?)\b[^.]{0,40}\b(use|chat|ask|talk|type|interact)|website chatbot|customer.service (bot|chatbot)|public.facing|on the website|virtual assistant/)) set('users', 'adult');
      else if (has(/customers?|clients?|board|partners?|press|share with|report to|newsletter|website/)) set('users', 'shared');
      else if (has(/\b(i|we|staff|team|colleagues|employees|managers?|analysts?|hr|finance|legal)\b/)) set('users', 'staff');
    }
    lm = '';
    /* data */
    if (has(edu ? /\bsend\b|ehcp|\bsen\b|health|medical|safeguard|child protection|cpoms|ethnic|behaviour|exclusion|sanction|mental health|disab|free school meal|\bfsm\b/
      : /health|medical|clinical|diagnos|ethnic|religio|disab|criminal|convictions?|biometric|sexual|trade union|grievance|disciplinary|safeguard|financial hardship|debt|benefits claim/)) set('data', 'special');
    else if (has(/names?\b|named|attendance|attainment|individual|pupil data|student data|customer (data|records|details)|case notes|coursework|essays?|cvs?\b|applica|appraisal|performance|personnel|hr records|emails? from|contact details|complaints?|inbox|transcri|recording|meeting/)) set('data', 'personal');
    else if (has(/anonymi|aggregat|cohort|trends|percentages|headline data|kpis?\b|dashboard|whole-school data/)) set('data', 'anon');
    else if (has(/lesson|resource|quiz|newsletter|policy|curriculum|worksheet|plan|letter|generic|ideas|marketing copy|blog|social post|product description|code/)) set('data', 'none');
    /* tool */
    if (has(/chatgpt (enterprise|team|edu)|claude (enterprise|team)|gemini|google workspace|notebooklm|copilot/)) set('tool', 'enterprise');
    else if (has(/free |chatgpt|personal account|public (ai|chatbot)|claude\.ai/)) set('tool', 'consumer');
    else if (has(/gptzero|turnitin|zerogpt|copyleaks|\bapp\b|platform|edtech|vendor|supplier|product|tool from|new tool|trial of|magicschool|teachmate|aila|oak|note.?taker|chatbot|virtual assistant|screening (tool|software)/)) set('tool', 'specialist');
    /* use of output */
    if (has(/automatic\w*\s+\w*\s*(decid|shortlist|reject|allocat|sanction|grade|mark|approve)|auto-?(reject|shortlist|grade|mark|approve)|without (a )?human/)) set('use', 'automated');
    else if (has(/\bmark|grade|shortlist|screen\w* (cvs|applica)|decide|allocat|sanction|exclu|appraisal|recruit|hiring|eligib|credit|support plan|set(ting)? targets|performance review/)) set('use', 'individual');
    else if (has(/summar|analy|insight|briefing|identify|spot|trends|report|minutes|notes|triage|answer|respond|repl/)) set('use', 'inform');
    else if (has(/draft|write|writing|plan|create|generat|resource|lesson|newsletter|letter|ideas|quiz|copy/)) set('use', 'draft');
    /* checking */
    if (has(/without (check|review)|unchecked|straight to|automatically sen/)) set('review', 'none');
    else if (has(/spot.?check|sample/)) set('review', 'sample');
    else if (AIT.direct(s) && hit.has('users')) { lm = ''; set('review', 'none', 'people use it directly, so responses go unchecked'); }
    else if (has(/check|review|edit/)) set('review', 'every');
    /* actions */
    if (has(/\bagents?\b|agentic|automatically (send|reply|replies|update|book|file|close|pay|order)|sends? (emails?|messages?|replies)|updates? (records|the crm|the mis|tickets)|\bmcp\b|connector|zapier|power automate|workflow automation/)) {
      if (has(/approv|review before|draft for|suggest/)) set('acts', 'approve');
      else if (has(/tag|label|file|sort|categor|calendar hold/) && !has(/send|reply|repl|update|pay|order|book/)) set('acts', 'bounded');
      else set('acts', 'open');
    } else if (hit.has('use')) set('acts', 'none', 'nothing suggests it takes actions on its own');
    /* stakes */
    if (edu) {
      if (has(/detect|ai checker|gptzero|written by ai|ai-written|ai written/)) set('stakes', 'detect');
      else if (has(/\bmark|grade/) && has(/coursework|nea|gcse|a-?level|exam|essay|work/)) set('stakes', 'marking');
      else if (has(/coursework|\bnea\b|controlled assessment/)) set('stakes', 'nea');
      else if (has(/quiz|retrieval|revision|formative|feedback|homework/)) set('stakes', 'formative');
      else if (hit.has('use')) set('stakes', 'no');
    } else {
      if (has(/monitor\w* (staff|employees|workers|productivity)|productivity|keystroke|profil|fraud (flag|score)|risk scor|sentiment of staff/)) set('stakes', 'monitor');
      else if (has(/financial advice|legal advice|clinical|medical advice|health advice|safety advice|regulated|investment|mortgage|insurance claim|tax advice/)) set('stakes', 'regulated');
      else if (has(/internal|board|kpis?\b|analysis|forecast/)) set('stakes', 'low');
      else if (hit.has('use')) set('stakes', 'no');
    }
    /* scale */
    if (has(edu ? /trust-?wide|across (the |our )?(trust|schools)|all (our |the )?schools|every school|several schools/ : /organisation-?wide|company-?wide|across (the |our )?(organisation|company|business)|all (staff|employees|departments)|every department|whole (organisation|company)/)) set('scale', 'multi');
    else if (has(/\bmy class|\bmy\b|department|\bteam\b|\bclass\b/)) set('scale', 'one');
    /* also applies */
    if (has(/wellbeing|feelings|worries|worried|pastoral|counsel|lonely|anxiety|emotional support|mental health support/)) s.flags.push('wellbeing');
    if (has(/record|transcri|minutes|meeting notes|voice notes|note.?taker|call notes/)) s.flags.push('record');
    if (has(/newsletter|website|social media|letters? home|press|publish|marketing/)) s.flags.push('external');
    if (has(/deepfake|avatar|voice clon|(photo|image|picture|video)s? of (pupils|students|staff|children|customers|employees)/)) s.flags.push('likeness');
    if (s.flags.includes('record') && !hit.has('data')) set('data', 'personal', 'recordings capture personal data about everyone present');
    if (edu && s.stakes === 'detect' && !['individual', 'automated'].includes(s.use)) set('use', 'individual', 'a detection result feeds a judgement about a named pupil');
    if (s.flags.length) hit.add('flags');
    s.name = String(txt || '').trim().replace(/\s+/g, ' ').replace(/^./, c => c.toUpperCase()).slice(0, 120);
    return { s: AIT.clean(s), hit, ev };
  }
  AIT.parse = parse;
})(typeof globalThis !== 'undefined' ? globalThis : window);
