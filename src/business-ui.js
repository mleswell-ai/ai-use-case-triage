/* AI use-case triage: Business mode page behaviour, and the switch between Business and Schools.
   The person answers plain questions (src/business-form.js), or describes the idea in a sentence
   (src/business-parse.js); every decision comes from the rules engine (src/business.js) reading
   rules/business-rules.json. This file only decides layout and wording. */
(function () {
  'use strict';
  const A = window.AIT, B = A.biz, F = A.bizForm, R = B.checkRules(A.BIZ_RULES), CASES = B.parseCsv(A.BIZ_CASES);
  const $ = id => document.getElementById(id);
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const MODEKEY = 'aitriageMode', KEY = 'aitriageBiz2';
  const TC = ['', 't1', 't2', 't3', 't4'];
  const YN = { Y: 'Yes', N: 'No', Unknown: 'Not sure' };
  /* Plain-English labels for the codes in rules.json. */
  const LABELS = {
    regulated_output: { none: 'No', legal_advice: 'Legal advice', audit_assurance: 'Audit or assurance work', tax_advice: 'Tax advice or returns', Unknown: 'Not sure' },
    vendor_status: { approved_platform: 'The firm’s approved platform', assessed_supplier: 'A supplier that has passed assessment', unassessed: 'A supplier not yet assessed', consumer: 'A consumer or free tool', Unknown: 'Not sure' },
    autonomy: { content_only: 'No, it only produces content', approve_each: 'It suggests actions a person approves', bounded: 'It acts within tight, reversible limits', open: 'It acts in ways that are hard to reverse', Unknown: 'Not sure' },
    scale: { team: 'One team', function: 'One function', firmwide: 'Firm-wide', Unknown: 'Not sure' },
    people_told: { Y: 'Yes', N: 'Not yet', Unknown: 'Not sure' },
    info: { public: 'Public information', internal: 'Internal firm information', 'client confidential': 'Client information', 'personal data': 'Personal data', 'special category': 'Special category data' } };
  const Q = {
    function: ['Which function is proposing it?', 'Sets who owns the idea and its conditions.'],
    vendor_status: ['Which tool would it use?', 'Microsoft 365 Copilot and GitHub Copilot are the firm’s approved platforms.'],
    info: ['What information goes into it?', 'Tick everything that applies. Contracts, ledgers, bills and emails usually name people, so they include personal data. Special category data means health, ethnicity, religion, sexual orientation, trade union membership or biometrics.'],
    people_told: ['Have the people whose data is used been told?', 'For example through an updated privacy notice.'],
    people_decision: ['Does the output feed a decision about a named person?', 'Such as hiring, performance, pay, discipline or accepting a client.'],
    automated_decision: ['Would that decision take effect without a person actively deciding?', 'For example a candidate rejected or a client refused automatically.'],
    monitoring: ['Does it monitor, score or profile staff or clients as individuals?', ''],
    regulated_output: ['Is the output part of legal, audit or tax work?', 'Relied on as, or directly forming part of, legal advice, audit or assurance work, or tax advice or returns.'],
    human_review: ['Does someone with the right knowledge check every output before it is used?', ''],
    external_publication: ['Is the output published or sent outside the firm?', ''],
    client_facing: ['Do clients or the public use the tool directly?', 'They type into it or talk to it themselves.'],
    autonomy: ['Can it take actions on its own?', 'Such as sending messages, filing, paying or changing records.'],
    scale: ['How widely would it be used?', ''] };
  const SHORT = { function: 'Function', vendor_status: 'Tool', info: 'Information', people_told: 'People told', people_decision: 'Decision about a person', automated_decision: 'Takes effect automatically',
    monitoring: 'Monitoring', regulated_output: 'Legal, audit or tax work', human_review: 'Every output checked', external_publication: 'Published outside the firm', client_facing: 'Clients use it directly', autonomy: 'Acts on its own', scale: 'How widely' };
  const label = (q, v) => (LABELS[q] && LABELS[q][v]) || YN[v] || v;
  const tierOf = n => R.tiers.find(t => t.name === n || t.level === n);
  const src = id => R.sources[id] || { body: id, year: '', url: '' };
  const fmt = iso => iso ? new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';
  const ls = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  const why = c => String(c.why_expected || '').replace(/^./, x => x.toUpperCase());
  const ITEMS = q => q === 'info' ? R.inputs.data_types.allowed : R.inputs[q].allowed;

  /* ---------- state ---------- */
  const FIRST = CASES.find(c => c.test_id === 'TC02') || CASES[0];
  const saved = ls(KEY);
  let a = F.decode(location.hash, R), loaded = null, edited = false, auto = new Set(), ev = {}, tab = 'why', last = 0;
  if (!a && saved && saved.a) { a = { ...F.blank(), ...saved.a }; loaded = saved.loaded || null; edited = !!saved.edited; }
  if (!a) { a = F.fromIdea(FIRST); if (/not assessed|^unknown$/i.test(a.vendor)) a.vendor = ''; loaded = FIRST.test_id; }

  /* ---------- static markup ---------- */
  function qHtml(q) {
    const [h, hint] = Q[q], head = `<div class="qh"><h3 id="bl-${q}">${esc(h)}</h3><span id="bm-${q}"></span></div>`;
    if (q === 'info') {
      return `<div class="q" id="bq-info" role="group" aria-labelledby="bl-info">${head}<div class="seg">${ITEMS('info').map(v => `<label class="pill chk"><input class="sr" type="checkbox" name="info" value="${esc(v)}">${esc(label('info', v))}</label>`).join('')}</div>` +
        `<div class="unsure" id="bunsure"><span>Not sure whether it includes:</span>${F.SENSITIVE.map(([t]) => `<label class="pill chk sm"><input class="sr" type="checkbox" name="unsure" value="${esc(t)}">${esc(label('info', t))}</label>`).join('')}</div><p class="hint">${esc(hint)}</p><p class="ev" id="be-info" hidden></p></div>`;
    }
    const opts = ITEMS(q).filter(v => v !== 'Not applicable');
    return `<div class="q" id="bq-${q}" role="radiogroup" aria-labelledby="bl-${q}">${head}<div class="seg">${opts.map(v => `<label class="pill"><input class="sr" type="radio" name="${q}" value="${esc(v)}">${esc(label(q, v))}</label>`).join('')}</div>` +
      (q === 'vendor_status' ? `<label class="tlab">Tool or supplier name <small>(optional)</small><input class="tin" type="text" id="bi-vendor" name="vendor" maxlength="140" autocomplete="off" list="bvendors"></label>` : '') +
      (hint ? `<p class="hint">${esc(hint)}</p>` : '') + `<p class="ev" id="be-${q}" hidden></p></div>`;
  }
  function build() {
    $('bqs').innerHTML = `<label class="tlab big" for="bi-title">Name of the idea <small>(optional)</small><input class="tin" type="text" id="bi-title" name="title" maxlength="140" autocomplete="off" placeholder="For example: Contract clause comparison"></label>` +
      F.ORDER.map(qHtml).join('') + `<datalist id="bvendors">${Object.keys(R.vendor_lookup).filter(k => !k.startsWith('_') && !/unknown|not assessed/i.test(k)).map(k => `<option value="${esc(k)}">`).join('')}</datalist>`;
    const picks = [1, 2, 3, 4].map(l => CASES.find(c => tierOf(c.expected_tier).level === l && c.borderline !== 'Y')).filter(Boolean);
    $('bizEx').innerHTML = '<span>Or try:</span>' + picks.map(c => `<button type="button" data-case="${esc(c.test_id)}">${esc(c.title)} <small>${esc(c.expected_tier)}</small></button>`).join('');
    $('bizCase').innerHTML = '<option value="">All ' + CASES.length + ' worked examples…</option>' + R.tiers.map(t => `<optgroup label="${esc(t.name)}">` + CASES.filter(c => c.expected_tier === t.name).map(c => `<option value="${esc(c.test_id)}">${esc(c.title + (c.borderline === 'Y' ? ' (borderline)' : ''))}</option>`).join('') + '</optgroup>').join('');
    $('bscale').innerHTML = R.tiers.map(t => `<div class="s${t.level}" style="background:var(--${TC[t.level]})">${t.level} ${esc(t.name)}</div>`).join('');
    /* method section, all from the rules file */
    $('bHow').textContent = R.how_tiers_work;
    $('bTiers').innerHTML = R.tiers.map(t => `<li style="--c:var(--${TC[t.level]})"><b>${t.level}. ${esc(t.name)}.</b> ${esc(t.meaning)}<span class="own">${esc(t.route)}${t.review_months ? '; review after ' + t.review_months + ' months' : ''}</span></li>`).join('');
    const ruleRow = r => `<tr><td data-l="Rule"><span class="rid">${esc(r.id)}</span> <b>${esc(r.name)}</b></td><td data-l="Sets at least"><span class="chip ${TC[r.tier]}" style="background:var(--${TC[r.tier]})">${esc(tierOf(r.tier).name)}</span></td><td data-l="Evidence">${(r.sources || []).map(s => esc(src(s).body + ' ' + src(s).year)).join('; ')}</td><td data-l="Strength of support">${esc(r.strength)}</td></tr>`;
    $('bRules').innerHTML = '<thead><tr><th>Rule</th><th>Sets at least</th><th>Evidence</th><th>Strength of support</th></tr></thead><tbody>' + R.rules.map(ruleRow).join('') + ruleRow({ ...R.combine, name: 'Three or more moderate risks together' }) + '</tbody>';
    $('bSrc').innerHTML = Object.entries(R.sources).filter(([k]) => k !== 'JUDGEMENT').map(([k, s]) => `<li><a href="${esc(s.url)}" rel="noopener">${esc(s.body + ' (' + s.year + '), ' + s.title)}</a><span class="own">Strength: ${esc(s.strength)}${s.flags ? '. ' + esc(s.flags) : ''}${s.checked ? ' Checked ' + esc(fmt(s.checked)) + '.' : ''}</span></li>`).join('');
    $('bVer').textContent = 'Rules v' + R.version + ' (' + fmt(R.date) + '): ' + R.rules.length + ' rules, ' + R.conditions.length + ' conditions, ' + Object.keys(R.sources).length + ' sources. Changes to the rules need sign-off from the programme lead and the Data Protection Officer.';
  }

  function sync() {
    $('bi-title').value = a.title || ''; $('bi-vendor').value = a.vendor || '';
    for (const q of F.ORDER) {
      if (q === 'info') {
        document.querySelectorAll('#bq-info input[name=info]').forEach(el => { el.checked = a.info.includes(el.value); });
        document.querySelectorAll('#bq-info input[name=unsure]').forEach(el => { el.checked = a.unsure.includes(el.value); el.closest('label').hidden = a.info.includes(el.value); });
        $('bunsure').hidden = F.SENSITIVE.every(([t]) => a.info.includes(t));
      } else document.querySelectorAll(`#bq-${q} input`).forEach(el => { el.checked = a[q] === el.value; });
    }
  }

  /* ---------- the approval request: everything the approver needs, ready to send ---------- */
  function requestText(idea, r, open) {
    const pre = r.conditions.filter(c => c.type === 'set-up'), std = r.conditions.filter(c => c.type === 'standing');
    const byId = Object.fromEntries(R.rules.concat([R.combine]).map(x => [x.id, x]));
    const ans = F.visible(a).map(q => '- ' + Q[q][0] + ' ' + (q === 'info'
      ? (a.info.map(v => label('info', v)).join('; ') || 'Not answered') + (a.unsure.length ? ' (not sure about: ' + a.unsure.map(v => label('info', v).toLowerCase()).join(', ') + ')' : '')
      : (a[q] ? label(q, a[q]) : 'Not answered (treated as Not sure)')));
    const lines = [`Subject: AI use-case ${r.tier_level === 4 ? 'triage result' : 'approval request'}: ${idea.title || 'Untitled idea'} (${r.tier}${open.length ? ', provisional' : ''})`, '',
      `Idea: ${idea.title || 'Untitled idea'}`, `Proposing function: ${idea.function} (owner: ${r.register_entry.owner_role})`, `Tool: ${idea.vendor} (${label('vendor_status', idea.vendor_status)})`, '',
      `Result: ${r.tier}. ${r.tier_meaning}`, r.tier_level === 4 ? 'Next step: redesign and resubmit.' : `Sign-off needed: ${r.route}.`];
    if (r.register_entry.review_date) lines.push(`Review by: ${fmt(r.register_entry.review_date)}`);
    if (open.length) lines.push(`Provisional: ${open.length} question${open.length > 1 ? 's were' : ' was'} not answered and counted as Not sure.`);
    lines.push('', 'Why:', ...r.reasons.map(x => `- ${byId[x.rule] ? byId[x.rule].name || 'Several moderate risks together' : 'No risk factor applies'}: ${x.reason}`), '');
    if (r.tier_level === 4) lines.push('What must change:', ...r.redesign_needed.map(t => '- ' + t));
    else lines.push(pre.length ? 'Before use (owner, due date):' : 'Nothing to set up before use.', ...pre.map(c => `- ${c.text} (${c.owner_role}, ${fmt(c.due_date)})`), '', 'Every time it is used:', ...std.map(c => `- ${c.text} (${c.owner_role})`));
    lines.push('', 'Answers given:', ...ans, '', `Triaged ${fmt(r.triage_date)} with AI use-case triage rules v${r.rules_version}. The rules structure the decision; the named approvers make it.`);
    return lines.join('\n');
  }

  /* ---------- render ---------- */
  function render() {
    const vis = F.visible(a), open = F.missing(a), idea = F.toIdea(a, R);
    F.ORDER.forEach(q => { $('bq-' + q).hidden = !vis.includes(q); });
    F.ORDER.forEach(q => {
      const m = $('bm-' + q), e = $('be-' + q), isOpen = open.includes(q), isAuto = auto.has(q);
      m.innerHTML = q === 'function' && isOpen ? '<span class="mark check">Needed</span>' : isOpen ? '<span class="mark check">Not answered</span>' : (q === 'info' && a.unsure.length) ? '<span class="mark check">Please check</span>' : isAuto ? '<span class="mark auto">From your description</span>' : '';
      if (isAuto && ev[q]) { e.hidden = false; e.innerHTML = 'Matched <q>' + esc(ev[q]) + '</q>'; } else e.hidden = true;
    });
    $('buc').textContent = a.title || 'Untitled idea'; $('bref').textContent = 'Rules v' + R.version;
    $('bprog').innerHTML = open.length ? `<b>Provisional:</b> ${vis.length - open.length} of ${vis.length} questions answered. Unanswered ones count as Not sure, the riskier answer.` : `All ${vis.length} questions answered.`;
    $('bprog').className = 'prog' + (open.length ? ' warn' : '');
    if (!idea) {
      $('btn').textContent = '?'; $('btn').style.color = 'var(--mute)'; $('btt').textContent = 'Start here'; $('btd').textContent = 'Describe the idea above, or choose the proposing function.';
      $('bnext').innerHTML = ''; [...$('bscale').children].forEach(el => el.classList.remove('on'));
      ['bwhy', 'bctl', 'bfix'].forEach(id => { $(id).innerHTML = ''; }); ['breq', 'bregcsv', 'bjson'].forEach(id => { $(id).textContent = ''; });
      ['why', 'ctl', 'fix'].forEach(k => { $('bc-' + k).textContent = ''; }); $('bexp').className = 'exp'; $('bexp').innerHTML = ''; $('bcopyreq').disabled = true;
      return save();
    }
    $('bcopyreq').disabled = false;
    const r = B.apply(idea, R), L = r.tier_level;
    $('btn').textContent = L; $('btn').style.color = L === 2 ? '#a07800' : L === 4 ? '#111' : `var(--${TC[L]})`;
    const prov = open.length && L < 4; /* a hard stop needs confirmed answers, and other answers cannot remove it */
    $('btt').textContent = r.tier + (prov ? ' (provisional)' : '');
    if (open.length && L === 4) { $('bprog').innerHTML = `${vis.length - open.length} of ${vis.length} questions answered. Not permitted already applies, whatever the other answers are.`; $('bprog').className = 'prog'; } $('btd').textContent = r.tier_meaning;
    const pre = r.conditions.filter(c => c.type === 'set-up'), std = r.conditions.filter(c => c.type === 'standing');
    const owners = [...new Set(pre.map(c => c.owner_role))];
    const risks = L < 4 && (open.length || a.unsure.length) ? F.stopRisks(a, R, B.apply) : [];
    $('bnext').innerHTML = '<span class="lbl">What happens next</span><ol>' + (L === 4
      ? '<li>Not approvable as designed. The Redesign tab shows what would change that.</li>'
      : `<li>${pre.length ? `Set up ${pre.length} condition${pre.length > 1 ? 's' : ''} first (${esc(owners.join(', '))})` : 'Nothing to set up before use'}.</li><li>Sign-off: ${esc(r.route)}.</li><li>Review by ${esc(fmt(r.register_entry.review_date))}.</li>`) + '</ol>' +
      (risks.length ? `<p class="risk">Could be <b>Not permitted</b> if ${risks.map(x => esc(x.q === 'info' ? 'it includes ' + label('info', x.value).toLowerCase() : SHORT[x.q].toLowerCase() + ' is “' + label(x.q, x.value) + '”')).join(', or ')}. Answer those before relying on this result.</p>` : '');
    [...$('bscale').children].forEach((el, i) => el.classList.toggle('on', i + 1 === L));
    /* Why: every rule that applied, with its evidence and strength of support */
    const byId = Object.fromEntries(R.rules.concat([R.combine]).map(x => [x.id, x]));
    $('bwhy').innerHTML = r.reasons.map(x => {
      const rule = byId[x.rule], srcs = rule ? (rule.sources || []).filter(s => s !== 'JUDGEMENT').map(s => `<a href="${esc(src(s).url || '#')}" rel="noopener">${esc(src(s).body + ' ' + src(s).year)}</a>`).join('; ') : '';
      return `<li style="--c:var(--${TC[x.tier]})"><b>${esc(rule ? rule.name || 'Several moderate risks together' : 'No risk factor applies')}</b> <span class="rid">${esc(x.rule)}</span><br>${esc(x.reason)}${rule ? `<span class="own">${srcs ? 'Evidence: ' + srcs + '. ' : ''}Support: ${esc(rule.strength)}</span>` : ''}</li>`;
    }).join('');
    /* Conditions */
    const li = c => `<li>${esc(c.text)}<span class="own">Owner: ${esc(c.owner_role)} · ${c.type === 'set-up' ? 'due ' + esc(fmt(c.due_date)) : 'every use'}</span></li>`;
    $('bctl').innerHTML = L === 4 ? '<li class="empty">No conditions can make this design acceptable. See Redesign.</li>' : (pre.length ? '<li class="grp">Before use</li>' + pre.map(li).join('') : '<li class="grp">Nothing to set up before use</li>') + '<li class="grp">Every time it is used</li>' + std.map(li).join('');
    /* Redesign: single changes tested against the rules, worded as the form's own questions */
    const fx = B.fixes(idea, R).map(f => {
      if (f.remove) return { t: f.tier, l: 'Keep ' + label('info', f.remove).toLowerCase() + ' out of it' };
      if (!SHORT[f.field] || !vis.includes(f.field)) return null; /* client, personal and special data are covered by the information question */
      return { t: f.tier, l: Q[f.field][0].replace(/\?$/, '') + ': ' + label(f.field, f.value) };
    }).filter(Boolean);
    $('bfix').innerHTML = (L === 4 ? r.redesign_needed.map(t => `<li style="--c:var(--t4)">${esc(t)}</li>`).join('') : '') + (fx.length ? fx.map(f => `<li style="--c:var(--${TC[f.t]})">${esc(f.l)}<span class="own">Moves to ${f.t} ${esc(tierOf(f.t).name)}</span></li>`).join('') : (L === 1 ? '<li class="empty">Already at the lowest tier.</li>' : '<li class="empty">No single change lowers the tier; several answers need to change together.</li>'));
    /* Approval request, register row and full result */
    $('breq').textContent = requestText(idea, r, L < 4 ? open : []);
    const cols = Object.keys(r.register_entry), q = v => { v = String(v); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    $('bregcsv').textContent = cols.join(',') + '\n' + cols.map(k => q(r.register_entry[k])).join(',');
    $('bjson').textContent = JSON.stringify(r, null, 2);
    $('bc-why').textContent = r.reasons.length; $('bc-ctl').textContent = L === 4 ? '' : r.conditions.length; $('bc-fix').textContent = fx.length || '';
    /* A worked example shows whether the page gives its reviewed result */
    const kase = loaded && CASES.find(c => c.test_id === loaded);
    if (kase && !edited) {
      const ok = r.tier === kase.expected_tier && kase.expected_conditions.split(';').map(x => x.trim()).filter(Boolean).sort().join() === r.conditions.map(c => c.id).sort().join();
      $('bexp').className = 'exp ' + (ok ? 'ok' : 'bad');
      $('bexp').innerHTML = `<b>Worked example: ${ok ? 'matches the reviewed result' : 'does not match the reviewed result'}</b> (${esc(kase.expected_tier)}). ${esc(why(kase))}`;
    } else { $('bexp').className = 'exp'; $('bexp').innerHTML = kase ? 'Worked example, edited: no longer compared with its reviewed result.' : ''; }
    if (last && last !== L) { const c = $('bcard'); c.classList.remove('swing'); void c.offsetWidth; c.classList.add('swing'); }
    last = L;
    const bar = $('bbar'); bar.className = 'bar biz-only ' + TC[L]; bar.style.background = `var(--${TC[L]})`; $('bbarT').textContent = 'Tier ' + L + ': ' + r.tier + (prov ? ' (provisional)' : '');
    save();
  }
  function save() {
    ls(KEY, { a, loaded, edited });
    if (document.body.dataset.mode === 'biz') { try { history.replaceState(null, '', '#' + F.encode(a)); } catch (e) { /* sandboxed frames may refuse */ } }
  }
  function show(id) { tab = id; ['why', 'ctl', 'fix', 'req'].forEach(k => { const on = k === id, b = $('btab-' + k); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $('bp-' + k).hidden = !on; }); }
  const say = t => { $('bizStatus').innerHTML = t; };
  function load(id) { const c = CASES.find(x => x.test_id === id); if (!c) return; a = F.fromIdea(c); if (/not assessed|^unknown$/i.test(a.vendor)) a.vendor = ''; /* placeholder names in the test data are not tool names */ loaded = id; edited = false; auto.clear(); ev = {}; $('bdesc').value = ''; sync(); render(); say('Loaded worked example: ' + esc(c.title) + '. Change any answer to see the rules respond.'); }

  /* ---------- mode switch ---------- */
  function setMode(m) {
    document.body.dataset.mode = m; ls(MODEKEY, m);
    document.querySelectorAll('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === m)));
    document.title = (m === 'biz' ? 'Business' : 'Schools') + ' - AI Use-Case Triage';
    if (m === 'biz') render();
    document.dispatchEvent(new CustomEvent('ait:mode', { detail: m }));
  }
  const h = location.hash;
  const start = /^#b2\./.test(h) ? 'biz' : /^#(s4\.|t-)/.test(h) ? 'edu' : (ls(MODEKEY) === 'edu' ? 'edu' : 'biz');
  document.body.dataset.mode = start;

  /* ---------- events ---------- */
  function copy(txt, ok) {
    const m = $('bmsg'), no = 'Copying is blocked here. Select the text and press Ctrl+C or Cmd+C.';
    try { navigator.clipboard.writeText(txt).then(() => { m.textContent = ok; }, () => { m.textContent = no; }); } catch (e) { m.textContent = no; }
  }
  document.addEventListener('DOMContentLoaded', () => {
    build(); sync(); show('why'); setMode(start);
    document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { if (document.body.dataset.mode !== b.dataset.mode) setMode(b.dataset.mode); }));
    $('bf').addEventListener('change', e => {
      const t = e.target, checked = n => v => document.querySelector(`#bq-info input[name=${n}][value="${CSS.escape(v)}"]`).checked;
      if (t.name === 'info') { a.info = ITEMS('info').filter(checked('info')); a.unsure = a.unsure.filter(x => !a.info.includes(x)); }
      else if (t.name === 'unsure') a.unsure = F.SENSITIVE.map(x => x[0]).filter(v => checked('unsure')(v) && !a.info.includes(v));
      else if (F.ORDER.includes(t.name)) a[t.name] = t.value;
      else return;
      auto.delete(t.name === 'unsure' ? 'info' : t.name); edited = true; sync(); render();
    });
    $('bf').addEventListener('input', e => {
      const t = e.target; if (!t.classList.contains('tin')) return;
      a[t.name] = t.value.slice(0, 140); if (t.name !== 'title') edited = true;
      /* a known tool name answers the tool question; the person can still change it */
      if (t.name === 'vendor' && Object.prototype.hasOwnProperty.call(R.vendor_lookup, t.value) && !t.value.startsWith('_') && R.vendor_lookup[t.value] !== 'Unknown') { a.vendor_status = R.vendor_lookup[t.value]; sync(); }
      render();
    });
    $('bdescForm').addEventListener('submit', e => {
      e.preventDefault(); const v = $('bdesc').value.trim();
      if (v.length < 8) { say('Add a little more detail, such as what information goes in and who uses the output.'); return; }
      const p = A.bizParse(v);
      a = { ...F.blank(), ...p.a, info: p.a.info || [], unsure: p.a.unsure || [] };
      a.title = v.length <= 60 ? v.replace(/[.!]+$/, '') : v.slice(0, 57).replace(/\s+\S*$/, '') + '…';
      loaded = null; edited = true; auto = new Set(p.hit); ev = p.ev; sync(); render(); show('why');
      const vis = F.visible(a), n = vis.filter(q => p.hit.has(q)).length;
      say(`<b>Filled ${n} of ${vis.length} answers from your description.</b> Check the ones marked, and answer the rest: until you do, they count as Not sure.`);
    });
    $('bizCase').addEventListener('change', e => { if (e.target.value) load(e.target.value); e.target.value = ''; });
    $('bizEx').addEventListener('click', e => { const b = e.target.closest('button[data-case]'); if (b) load(b.dataset.case); });
    $('btabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) show(b.id.slice(5)); });
    $('btabs').addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const K = ['why', 'ctl', 'fix', 'req'], i = K.indexOf(tab), n = K[(i + (e.key === 'ArrowRight' ? 1 : 3)) % 4]; show(n); $('btab-' + n).focus(); });
    $('breset').addEventListener('click', () => { a = F.blank(); loaded = null; edited = false; auto.clear(); ev = {}; $('bdesc').value = ''; sync(); render(); say('Cleared. Describe your idea in a sentence, or answer the questions below.'); $('bdesc').focus(); });
    $('bcopyreq').addEventListener('click', () => { show('req'); copy($('breq').textContent, 'Approval request copied. Paste it into an email to the approvers.'); });
    $('bshare').addEventListener('click', () => copy(location.href, 'Link copied. It carries the answers, never the idea’s name.'));
    document.addEventListener('click', e => { const b = e.target.closest('[data-bcopy]'); if (b) copy($(b.dataset.bcopy).textContent, 'Copied.'); });
    $('bdl').addEventListener('click', () => {
      try {
        const name = (a.title || 'ai-use-case').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) + '-triage.txt';
        const u = URL.createObjectURL(new Blob([$('breq').textContent + '\n\n---\nRegister row (CSV)\n' + $('bregcsv').textContent], { type: 'text/plain' })), l = document.createElement('a');
        l.href = u; l.download = name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); $('bmsg').textContent = 'Downloaded ' + name + '.';
      } catch (er) { $('bmsg').textContent = 'The download was blocked here. Use Copy instead.'; }
    });
    window.addEventListener('hashchange', () => { const v = F.decode(location.hash, R); if (v && F.encode(v) !== F.encode(a)) { a = { ...v, title: a.title }; loaded = null; edited = true; auto.clear(); sync(); if (document.body.dataset.mode !== 'biz') setMode('biz'); else render(); } });
  });
})();
