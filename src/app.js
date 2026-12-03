/* AI use-case triage: page behaviour. All decisions come from the rules engine (engine.js and the rule packs). */
(function () {
  'use strict';
  const A = window.AIT;
  const $ = id => document.getElementById(id);
  const esc = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = n => Number(n).toLocaleString('en-GB');
  const TIERS = A.TIERS;
  const TABS = [['why', 'Why'], ['ctl', 'Conditions'], ['fix', 'Redesign'], ['com', 'Comms'], ['rec', 'Record']];
  const VK = A.VALUE_KEYS, VL = { time: 'Time saved', reach: 'Reach', benefit: 'Benefit', ease: 'Ease' };
  const KEY = 'aitriage4', REGKEY = 'aitriage4reg';

  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  let s = A.decode(location.hash) || (ls(KEY) ? A.clean(ls(KEY)) : null) || A.clean({ ...A.packs.edu.presets[0], pack: 'edu' });
  let P = A.pack(s.pack), auto = new Set(), checks = new Set(), evid = {}, last = 0, tab = 'why', rec = 'appr', downloads = null, built = '';

  /* ---------- static markup that depends on the pack ---------- */
  function build() {
    if (built === P.id) return; built = P.id;
    $('desc').placeholder = P.id === 'edu' ? 'For example: Year 9 pupils use a free chatbot to get feedback on history coursework' : 'For example: an agent in Copilot replies automatically to routine customer emails';
    $('ex').innerHTML = '<span>Or try:</span>' + P.presets.map((p, i) => `<button type="button" data-p="${i}">${esc(p.name)}</button>`).join('');
    $('qs').innerHTML = Object.keys(P.q).map(id => {
      const q = P.q[id];
      const sup = id === 'tool' ? `<div class="sup" id="sup"><div class="suph"><span><b>Supplier check</b> against the ${esc(P.stdLabel)}</span><span id="supN" class="ref"></span></div>` + P.std.map((x, i) => `<div class="std" id="std-${i}"><div><span class="nm">${i + 1}. ${esc(x[0])}</span><small>${esc(x[1])}</small></div><div class="tri" role="radiogroup" aria-label="Check ${i + 1}: ${esc(x[0])}"><label><input class="sr" type="radio" name="std${i}" value="0">Unknown</label><label class="y"><input class="sr" type="radio" name="std${i}" value="1">Met</label><label class="n"><input class="sr" type="radio" name="std${i}" value="2">Not met</label></div></div>`).join('') + '</div>' : '';
      return `<div class="q" id="q-${id}" role="group" aria-labelledby="l-${id}"><div class="qh"><h3 id="l-${id}">${esc(q.l)}</h3><span id="m-${id}"></span></div><div class="seg">${q.o.map(o => `<label class="pill${q.multi ? ' chk' : ''}"><input class="sr" type="${q.multi ? 'checkbox' : 'radio'}" name="${id}" id="${id}-${o[0]}" value="${o[0]}">${esc(o[1])}</label>`).join('')}</div><p class="hint" id="h-${id}"></p><p class="ev" id="e-${id}" hidden></p>${sup}</div>`;
    }).join('');
    $('vq').innerHTML = VK.map(k => `<div class="vr" role="radiogroup" aria-labelledby="vl-${k}"><h3 id="vl-${k}">${VL[k]}</h3>${P.value[k].map((d, i) => `<label><input class="sr" type="radio" name="v-${k}" value="${i + 1}"><b>${i + 1}</b>${esc(d)}</label>`).join('')}</div>`).join('');
    $('scale').innerHTML = TIERS.slice(1).map((t, i) => `<div class="s${i + 1}" style="background:var(--${t.c})">${i + 1} ${t.n}</div>`).join('');
    $('rubric').innerHTML = A.DIM_KEYS.map(k => `<tr><td data-l="Dimension"><b>${esc(P.dims[k].n)}</b></td><td data-l="Raised by">${esc(P.dims[k].r)}</td><td data-l="Basis">${esc(P.dims[k].b)}</td></tr>`).join('');
    $('tiers').innerHTML = TIERS.slice(1).map((t, i) => `<li style="--c:var(--${t.c})"><b>${i + 1}. ${t.n}.</b> ${t.d}<span class="own">${esc(P.who[i + 1])}${t.rev ? '; review after ' + t.rev + ' months' : ''}</span></li>`).join('');
    $('limits').textContent = P.scope + ' It structures a decision; it is not legal advice, and the DPO confirms lawful basis and DPIA outcomes. Generated notices and transparency records are drafts for the DPO to approve. EU AI Act duties for high-risk systems listed in Annex III, including education and employment, apply from 2 December 2027 and bind organisations serving the EU; here they are a procurement signal. ICO automated decision-making guidance under the Data (Use and Access) Act 2025 is still in draft. Rules v' + A.RULES_VERSION + ', sources checked ' + A.CHECKED + '.';
    const X = A.CROSSWALK;
    $('xwalk').innerHTML = '<thead><tr>' + X.cols.map(c => `<th>${esc(c)}</th>`).join('') + '</tr></thead><tbody>' + X.rows.map(r => '<tr>' + r.map((c, i) => `<td data-l="${esc(X.cols[i])}">${i === 0 ? '<b>' + esc(c) + '</b>' : i === 4 && c ? esc('Principles ' + c) : esc(c || '-')}</td>`).join('') + '</tr>').join('') + '</tbody>';
    $('xnote').textContent = X.note + ' UK AI Playbook principles: ' + A.PLAYBOOK.map((p, i) => (i + 1) + ' ' + p).join('; ') + '.';
    $('src').innerHTML = P.sources.concat(A.SHARED_SOURCES).map(x => `<li><a href="${esc(x[1])}" rel="noopener">${esc(x[0])}</a></li>`).join('');
    $('tabs').innerHTML = TABS.map(t => `<button class="tab" role="tab" id="tab-${t[0]}" aria-controls="p-${t[0]}" type="button">${t[1]} <span class="c" id="c-${t[0]}"></span></button>`).join('');
    show(tab);
  }
  function sync() {
    Object.keys(P.q).forEach(id => { if (!P.q[id].multi) { const el = $(id + '-' + s[id]); if (el) el.checked = true; } });
    P.q.flags.o.forEach(f => { $('flags-' + f[0]).checked = s.flags.includes(f[0]); });
    P.std.forEach((x, i) => { const el = document.querySelector(`input[name=std${i}][value="${s.sup[i]}"]`); if (el) el.checked = true; });
    VK.forEach(k => document.querySelectorAll(`input[name=v-${k}]`).forEach(el => { el.checked = +el.value === s.v[k]; }));
    ['people', 'saved', 'check'].forEach(k => { const el = $('n-' + k); if (document.activeElement !== el) el.value = s.v[k]; });
  }

  /* ---------- comms (staff guidance card and notice) ---------- */
  function comms(st, r) {
    const T = TIERS[r.tier], g = P.guide, pupil = A.direct(st);
    const tool = st.tool === 'enterprise' ? g.enterprise : st.tool === 'specialist' ? g.specialist : st.tool === 'consumer' ? 'a consumer AI tool' : 'the agreed AI tool';
    if (r.tier === 4) return '<p class="empty">No staff guidance or notice is produced for a design that is not permitted. Use Redesign, then re-run the triage.</p>';
    const can = [`Use ${tool} only for this approved purpose: ${esc(A.lc(st.name || 'this use case'))}.`];
    if (st.use === 'draft') can.push('Draft, adapt and improve material you then edit and own.');
    if (st.use === 'inform') can.push('Summarise and analyse to inform your own professional judgement.');
    if (st.use === 'individual') can.push('Use the output as one input to a decision you make and record yourself.');
    if (st.acts === 'approve') can.push('Approve the actions it proposes once you have read them.');
    if (st.acts === 'bounded' || st.acts === 'open') can.push('Let it carry out the routine actions it is approved for, within its set permissions.');
    const must = r.ctl.filter(c => c.g).map(c => esc(c.t)), not = [];
    if (st.data === 'none') not.push('Enter names, photos or anything that could identify a person.');
    if (st.data === 'anon') not.push('Enter named data or small groups that could identify someone.');
    not.push(st.tool !== 'consumer' ? 'Use a personal or free AI account for this work instead.' : 'Enter any personal data.');
    not.push('Let the AI make or communicate a decision about a person on its own.');
    if (st.acts !== 'none') not.push('Widen the AI’s permissions or connect it to new systems without approval.');
    g.notMust(st).forEach(x => not.push(x));
    not.push('Create images, video or voice of real people.');
    const tell = [];
    if (pupil || st.flags.includes('wellbeing')) tell.push(g.dsl);
    if (A.hasP(st)) tell.push('the DPO if personal data is entered by mistake (a possible data breach)');
    if (st.stakes !== 'no' && !['formative', 'low'].includes(st.stakes)) tell.push(g.tellExtra);
    tell.push('the ' + P.roles.ai.replace(/^School/, 'school') + ' with errors, bias or ideas to improve this use');
    const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
    const staff = `<div class="doc" id="staffDoc"><h4>Staff guidance: ${esc(st.name || 'AI use case')}</h4><p><b>Tier ${r.tier}, ${T.n}.</b> ${T.d}</p><b>You can</b><ul>${can.map(x => `<li>${x}</li>`).join('')}</ul>${must.length ? `<b>You must</b><ul>${must.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<b>You must not</b><ul>${not.map(x => `<li>${esc(x)}</li>`).join('')}</ul><b>Tell</b><ul>${tell.map(x => `<li>${esc(cap(x))}.</li>`).join('')}</ul></div>`;
    let notice = '';
    if (A.hasP(st) || pupil) {
      const data = st.data === 'special' ? 'This involves some sensitive information, ' + g.sensitive + ', and we completed a data protection impact assessment before using it.' : A.hasP(st) ? 'This involves some personal information, ' + g.personal + '.' : 'People are asked not to enter personal information.';
      const lines = [`${pupil ? g.directWho : 'Staff use'} ${tool} to support ${A.lc(st.name || 'our work')}.`, data, 'Information entered is not used to train the supplier’s AI models and is stored securely under our contract.',
        st.use === 'draft' || st.use === 'inform' ? (st.review === 'every' ? 'Staff check what the AI produces before it is used.' : st.review === 'sample' ? 'Staff regularly spot-check what the AI produces.' : (pupil ? 'Responses go straight to the person using it, so staff review a sample of conversations regularly.' : 'Outputs are used without a check before use; staff review them afterwards.')) : 'A member of staff makes and records every decision; the AI is never the only basis for a decision about ' + g.noticeWho + '.',
        st.acts === 'open' || st.acts === 'bounded' ? 'Where the AI takes routine actions, every action is logged and a named member of staff is responsible for it.' : '',
        pupil ? g.safeguard : '', 'If you have questions or wish to object, please contact our Data Protection Officer.'].filter(Boolean);
      notice = `<div class="dochd"><h3>Notice</h3><button class="btn sm ghost" type="button" data-copy="parDoc">Copy</button></div><div class="doc" id="parDoc"><h4>${esc(g.noticeTitle)}</h4><p>${lines.map(esc).join(' ')}</p><p class="note">Draft. Before publishing, the DPO confirms each statement is true for this product and contract.</p></div>`;
    }
    return `<div class="dochd"><h3>Staff guidance card</h3><button class="btn sm ghost" type="button" data-copy="staffDoc">Copy</button></div>${staff}${notice}`;
  }

  /* ---------- triage render ---------- */
  function render() {
    s = A.clean(s); P = A.pack(s.pack); build();
    const r = A.evaluate(s), T = TIERS[r.tier], v = A.value(s, r), rv = T.rev ? A.fmt(A.addM(new Date(), T.rev)) : '';
    Object.keys(P.q).forEach(id => {
      const q = P.q[id];
      $('q-' + id).hidden = !!(q.when && !q.when(s));
      const o = q.multi ? null : A.opt(P, id, s[id]);
      $('h-' + id).textContent = q.multi ? s.flags.map(f => A.opt(P, 'flags', f)[2] + '.').join(' ') : (o && o[2] ? o[2] + '.' : '');
      $('m-' + id).innerHTML = checks.has(id) ? '<span class="mark check">Please check</span>' : auto.has(id) ? '<span class="mark auto">From your description</span>' : '';
      const e = $('e-' + id);
      if (evid[id] && auto.has(id)) { e.hidden = false; e.innerHTML = evid[id].startsWith('=') ? esc('Because ' + evid[id].slice(1) + '.') : 'Matched <q>' + esc(evid[id]) + '</q>'; } else e.hidden = true;
    });
    const showSup = s.tool === 'specialist'; $('sup').hidden = !showSup;
    if (showSup) { const a = A.applic(P, s), x = A.supStats(P, s); P.std.forEach((z, i) => { $('std-' + i).hidden = !a.includes(i); }); $('supN').textContent = x.met + '/' + x.n + ' met'; }
    $('uc').textContent = s.name || 'Untitled use case'; $('ref').textContent = A.ref(s);
    $('tn').textContent = r.tier; $('tn').style.color = r.tier === 2 ? '#a07800' : r.tier === 4 ? '#111' : `var(--${T.c})`;
    $('tt').textContent = T.n; $('td').textContent = T.d + (rv ? ' Review: ' + rv + '.' : '');
    $('meters').innerHTML = A.DIM_KEYS.map(k => { const x = r.d[k], col = x >= 4 ? '#111' : x === 3 ? 'var(--t3)' : x === 2 ? 'var(--t2)' : 'var(--t1)'; return `<div class="m"><span>${esc(P.dims[k].n)}</span><div class="track" role="img" aria-label="${esc(P.dims[k].n)} ${x} of 4"><div class="fill" style="width:${Math.max(x, .15) * 25}%;background:${col}"></div></div><span class="v">${x}/4</span></div>`; }).join('');
    $('val').innerHTML = `<div class="sc">${v.score == null ? '–' : v.score}<small>/12</small></div><div class="cl">Value: ${esc(v.call.n)}</div><div>${v.net == null ? esc(v.call.d) : esc('Modelled net capacity ' + num(v.net) + ' hours a year. ') + esc(v.call.d)}</div>`;
    $('netHint').textContent = v.net == null ? 'Add people and minutes to model net capacity after checking (' + P.weeks + ' working weeks a year).' : 'Modelled net capacity: ' + num(v.net) + ' hours a year after checking and rework, over ' + P.weeks + ' working weeks. Capacity, not cash.';
    $('route').innerHTML = '<span class="lbl">Sign-off route</span>' + A.signoff(s, r).map(x => `<span class="r">${esc(x)}</span>`).join('<span class="a" aria-hidden="true">→</span>');
    [...$('scale').children].forEach((el, i) => el.classList.toggle('on', i + 1 === r.tier));
    const bar = $('bar'); bar.className = 'bar ' + T.c; bar.style.background = `var(--${T.c})`; $('barT').textContent = 'Tier ' + r.tier + ': ' + T.n + ' · ' + v.call.n;
    $('why').innerHTML = r.why.map(w => `<li style="--c:var(--t${w.c})">${esc(w.t)}</li>`).join('');
    const li = c => `<li>${esc(c.t)}<span class="own">Owner: ${esc(c.o)}</span></li>`, pre = r.ctl.filter(c => !c.g), gg = r.ctl.filter(c => c.g);
    $('ctl').innerHTML = r.ctl.length ? (pre.length ? '<li class="grp">Before use</li>' + pre.map(li).join('') : '<li class="grp">Nothing to set up before use</li>') + '<li class="grp">Every time it is used</li>' + gg.map(li).join('') : '<li class="empty">No conditions can make this design acceptable. See Redesign.</li>';
    const fx = A.fixes(s);
    $('fix').innerHTML = fx.length ? fx.map(x => `<li style="--c:var(--${TIERS[x.t].c})">${esc(x.l)}<span class="own">Moves to tier ${x.t}, ${TIERS[x.t].n}</span></li>`).join('') : (r.tier === 1 ? '<li class="empty">Already at the lowest tier.</li>' : '<li class="empty">No single change lowers the tier. Several answers need to change together; start with the highest meters on the tag.</li>');
    $('c-why').textContent = r.why.length; $('c-ctl').textContent = pre.length + '+' + gg.length; $('c-fix').textContent = fx.length;
    $('comms').innerHTML = comms(s, r);
    $('record').textContent = rec === 'atrs' ? A.atrsText(s, r) : A.recordText(s, r);
    $('recNote').textContent = rec === 'atrs' ? 'Structured after the two tiers of the UK Algorithmic Transparency Recording Standard, mandatory for central government and many arm’s length bodies. Fill the bracketed fields before publishing.' : 'The answers live in the page address (never the name), so a shared link opens this triage for your DPO or reviewer.';
    if (last && last !== r.tier) { const c = $('card'); c.classList.remove('swing'); void c.offsetWidth; c.classList.add('swing'); }
    last = r.tier; ls(KEY, s);
    if (document.body.dataset.mode !== 'biz') { try { history.replaceState(null, '', '#' + A.encode(s)); } catch (e) { /* sandboxed frames may refuse */ } }
  }
  function show(id) { tab = id; TABS.forEach(t => { const on = t[0] === id, b = $('tab-' + t[0]); if (!b) return; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; $('p-' + t[0]).hidden = !on; }); }

  /* ---------- register: shared store inside Claude, this browser otherwise ---------- */
  let reg = [], db = null, col = null, regErr = '', loading = false, readOnly = false;
  const now0 = new Date();
  const legacyStage = e => e.stage || ({ Proposed: 'Proposed', Approved: 'Approved', Returned: 'Returned', Retired: 'Retired' }[e.status] || 'Proposed');
  function entry(st, extra) {
    const r = A.evaluate(st);
    return { name: st.name || 'Untitled use case', pack: st.pack, state: A.encode(st), ref: A.ref(st), tier: r.tier, stage: r.tier === 4 ? 'Returned' : 'Proposed', done: [],
      created: new Date().toISOString(), review: r.tier < 4 ? A.addM(new Date(), TIERS[r.tier].rev).toISOString() : '', example: false,
      pilot: { n: '', k: '', q: false }, real: { saved: '', check: '' }, ...extra };
  }
  function rowState(e) { const st = A.decode(e.state); if (!st) return null; st.name = String(e.name || ''); return st; }
  function view() {
    return reg.map(e => {
      if (e.pack && e.pack !== 'edu') return null; /* entries from the retired organisations pack are not shown */
      const st = rowState(e); if (!st) return null;
      const r = A.evaluate(st), done = new Set(Array.isArray(e.done) ? e.done.map(String) : []), en = { ...e, stage: legacyStage(e) };
      const pre = r.ctl.filter(c => !c.g), v = A.value(st, r), P2 = A.pack(st.pack);
      const real = en.real && en.real.saved !== '' && en.real.saved != null ? A.netHours(P2, en.real.saved, en.real.check, st.v.people) : null;
      return { e: en, st, r, v, pre, open: pre.filter(c => !done.has(c.t)), done, real, gates: A.gates(en, r), P: P2 };
    }).filter(Boolean);
  }
  function matrix(v) {
    const W = Math.max(340, Math.min(560, $('matrix').clientWidth || 560)), H = W < 460 ? 280 : 300, L = 64, R = 10, Tp = 10, B = 34, cw = (W - L - R) / 9, rh = (H - Tp - B) / 4;
    const X = sc => L + (sc - 4 + .5) * cw, Y = t => Tp + (4 - t + .5) * rh, pts = v.filter(x => x.v.score != null && x.e.stage !== 'Retired');
    let g = '';
    for (let t = 1; t <= 4; t++) g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${Tp + (4 - t) * rh}" y2="${Tp + (4 - t) * rh}"/><text x="${L - 8}" y="${Y(t)}" text-anchor="end" dominant-baseline="central">${t} ${TIERS[t].n}</text>`;
    g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}"/>`;
    for (let sc = 4; sc <= 12; sc += 2) g += `<text x="${X(sc)}" y="${H - B + 16}" text-anchor="middle">${sc}</text>`;
    g += `<text x="${(L + W - R) / 2}" y="${H - 2}" text-anchor="middle">Value score out of 12</text>`;
    const tx = L + (A.HIGH_VALUE - 4) * cw, ty = Tp + 2 * rh;
    g += `<line class="th" x1="${tx}" x2="${tx}" y1="${Tp + rh}" y2="${H - B}"/><line class="th" x1="${L}" x2="${W - R}" y1="${ty}" y2="${ty}"/>`;
    g += `<text class="ql" x="${W - R - 6}" y="${Tp + rh + 16}" text-anchor="end">Assure, then pilot</text><text class="ql" x="${W - R - 6}" y="${H - B - 8}" text-anchor="end">Fast-track</text><text class="ql" x="${L + 6}" y="${Tp + rh + 16}">Park</text><text class="ql" x="${L + 6}" y="${H - B - 8}">Allow</text><text class="ql" x="${L + 6}" y="${Tp + 18}">Redesign</text>`;
    const seen = {};
    pts.forEach((x, i) => {
      const k = x.v.score + '-' + x.r.tier, n = seen[k] = (seen[k] || 0) + 1, off = [[0, 0], [12, -8], [-12, 8], [12, 8], [-12, -8], [0, 14], [0, -14]][(n - 1) % 7];
      const T = TIERS[x.r.tier];
      g += `<g class="dot" tabindex="0" role="button" data-id="${esc(x.e._id)}" data-act="open" aria-label="${esc(x.e.name)}: tier ${x.r.tier}, value ${x.v.score}"><title>${esc(x.e.name)} (tier ${x.r.tier}, value ${x.v.score}, ${esc(x.e.stage)})</title><circle cx="${X(x.v.score) + off[0]}" cy="${Y(x.r.tier) + off[1]}" r="10" fill="var(--${T.c})"/><text class="dl ${T.c}" x="${X(x.v.score) + off[0]}" y="${Y(x.r.tier) + off[1]}">${i + 1}</text></g>`;
    });
    $('matrix').innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="group" aria-label="Use cases plotted by risk tier and value score">${g}</svg>`;
    const unr = v.filter(x => x.v.score == null && x.e.stage !== 'Retired').length;
    $('mxNote').textContent = unr ? unr + ' not yet rated' : '';
    $('mxLeg').innerHTML = pts.map((x, i) => `<span>${i + 1}. ${esc(x.e.name)}</span>`).join('');
  }
  function renderReg() {
    const v = view().sort((a, b) => b.r.tier - a.r.tier || String(a.e.name).localeCompare(String(b.e.name))), live = v.filter(x => !['Retired', 'Stopped'].includes(x.e.stage));
    $('regN').textContent = v.length ? '(' + v.length + ')' : '';
    const pending = live.filter(x => x.e.stage === 'Proposed').length, inUse = live.filter(x => ['Piloting', 'Scaled'].includes(x.e.stage));
    const openC = live.filter(x => x.e.stage !== 'Returned').reduce((a, x) => a + x.open.length, 0);
    const hours = inUse.reduce((a, x) => a + Math.max(0, (x.real != null ? x.real : x.v.net) || 0), 0), realised = inUse.filter(x => x.real != null).length;
    const soon = live.filter(x => x.e.review && (new Date(x.e.review) - now0) / 864e5 <= 60).length;
    const fast = live.filter(x => x.v.call.k === 'fast' && x.e.stage === 'Proposed').length;
    const byOwner = {}; live.filter(x => x.e.stage !== 'Returned').forEach(x => x.open.forEach(c => { byOwner[c.o] = (byOwner[c.o] || 0) + 1; }));
    const owners = Object.entries(byOwner).sort((a, b) => b[1] - a[1]), top = owners[0];
    $('find').textContent = live.length ? `${live.length} use case${live.length > 1 ? 's' : ''} in the pipeline: ${inUse.length} in pilot or at scale, ${pending} awaiting a decision${fast ? ' (' + fast + ' ready to fast-track)' : ''}, and ${openC} set-up condition${openC === 1 ? '' : 's'} still open${top ? ', most with the ' + top[0] : ''}.` : 'The register is empty. Triage a use case and add it here, or add the worked examples.';
    $('kpis').innerHTML = [[live.length, 'use cases in the pipeline'], [pending, 'awaiting a decision'], [inUse.length, 'in pilot or at scale'], [num(hours), 'net hours a year from those in use' + (realised ? ' (' + realised + ' measured)' : ' (modelled)')], [openC, 'set-up conditions open'], [soon, 'reviews due within 60 days']].map(k => `<div class="kpi"><b>${k[0]}</b><span>${k[1]}</span></div>`).join('');
    matrix(v);
    const cnt = {}; v.forEach(x => { cnt[x.e.stage] = (cnt[x.e.stage] || 0) + 1; }); const mxs = Math.max(1, ...Object.values(cnt));
    $('pipe').innerHTML = A.STAGES.map(st => `<div class="hb"><span>${st}</span><div class="tr"><div style="width:${(cnt[st] || 0) / mxs * 100}%"></div></div><span class="v">${cnt[st] || 0}</span></div>`).join('');
    const mx = top ? top[1] : 1;
    $('owners').innerHTML = owners.length ? owners.slice(0, 7).map(o => `<div class="hb"><span>${esc(o[0])}</span><div class="tr"><div style="width:${o[1] / mx * 100}%"></div></div><span class="v">${o[1]}</span></div>`).join('') : '<p class="empty">No open conditions.</p>';
    const dis = readOnly ? ' disabled' : '';
    $('rows').innerHTML = v.length ? v.map(x => {
      const id = esc(x.e._id), T = TIERS[x.r.tier], rv = x.e.review ? new Date(x.e.review) : null, over = rv && rv < now0 && !['Retired', 'Stopped', 'Returned'].includes(x.e.stage), p = x.e.pilot || {}, re = x.e.real || {}, g3 = A.pilotGate(p);
      return `<tr><td data-l="Use case"><b>${esc(x.e.name)}</b>${x.e.example ? '<span class="exb">Example</span>' : ''}<span class="own"><span class="ref">${esc(x.e.ref)}</span> · ${esc(x.P.short)}</span></td>
<td data-l="Tier"><span class="chip ${T.c}" style="background:var(--${T.c})">${x.r.tier} ${T.n}</span></td>
<td data-l="Value"><b>${x.v.score == null ? '–' : x.v.score + '/12'}</b><span class="own">${esc(x.v.call.n)}${x.v.net != null ? '<br>' + num(x.v.net) + ' h/yr modelled' : ''}</span></td>
<td data-l="Stage and gates"><select data-id="${id}" data-act="stage" aria-label="Stage for ${esc(x.e.name)}"${dis}>${A.STAGES.map(o => `<option${o === x.e.stage ? ' selected' : ''}>${o}</option>`).join('')}</select><div class="gates" aria-label="Gates passed">${x.gates.map((gt, i) => `<span class="${gt.ok ? 'ok' : ''}" title="Gate ${i + 1}: ${gt.n}${gt.ok ? ' passed' : ''}">${i + 1} ${gt.n}</span>`).join('')}</div></td>
<td data-l="Set-up conditions">${x.pre.length ? `<details class="cond"><summary>${x.pre.length - x.open.length} of ${x.pre.length} done</summary>${x.pre.map(c => `<label><input type="checkbox" data-id="${id}" data-act="done" data-c="${esc(c.t)}"${x.done.has(c.t) ? ' checked' : ''}${dis}><span>${esc(c.t)}<span class="own">${esc(c.o)}</span></span></label>`).join('')}</details>` : x.r.tier === 4 ? '<span class="empty">Redesign</span>' : '<span class="empty">None before use</span>'}</td>
<td data-l="Pilot and review evidence">${x.r.tier === 4 ? '<span class="empty">Not applicable</span>' : `<details class="cond"><summary>${g3.state === 'pass' ? 'Pilot passed' : g3.state === 'fail' ? 'Pilot not passed' : 'Add evidence'}${x.real != null ? ' · reviewed' : ''}</summary><div class="pe">
<label>Pilot cases<input type="number" min="0" step="1" data-id="${id}" data-act="ev" data-f="pilot.n" value="${esc(p.n ?? '')}"${dis}></label><label>With net time benefit<input type="number" min="0" step="1" data-id="${id}" data-act="ev" data-f="pilot.k" value="${esc(p.k ?? '')}"${dis}></label>
<label class="cb"><input type="checkbox" data-id="${id}" data-act="ev" data-f="pilot.q"${p.q ? ' checked' : ''}${dis}> Quality no worse than before</label><span class="gm${g3.pass ? ' pass' : ''}">${esc(g3.msg)}</span>
<label>Measured minutes saved a week<input type="number" min="0" step="1" data-id="${id}" data-act="ev" data-f="real.saved" value="${esc(re.saved ?? '')}"${dis}></label><label>Measured checking minutes<input type="number" min="0" step="1" data-id="${id}" data-act="ev" data-f="real.check" value="${esc(re.check ?? '')}"${dis}></label>
<span class="gm">${x.real != null ? esc('Realised ' + num(x.real) + ' h/yr against ' + (x.v.net != null ? num(x.v.net) : 'no') + ' modelled.') : 'At review, enter measured minutes per person to compare realised with modelled capacity.'}</span></div></details>`}</td>
<td data-l="Review" class="num${over ? ' over' : ''}">${rv ? A.fmt(rv) + (over ? ' overdue' : '') : 'None'}</td>
<td data-l=""><button class="lnk" type="button" data-id="${id}" data-act="open">Open</button>${readOnly ? '' : ` <button class="lnk" type="button" data-id="${id}" data-act="del">Remove</button>`}</td></tr>`;
    }).join('') : '<tr><td colspan="8" class="empty">Nothing here yet.</td></tr>';
    $('seed').hidden = readOnly || v.some(x => x.e.example && x.st.pack === 'edu');
    $('restore').disabled = readOnly;
    $('store').textContent = loading ? 'Loading the shared register…' : regErr ? regErr : db ? 'Shared register: everyone who can open this page sees the same entries' + (readOnly ? ' (view only for you).' : '.') : 'Saved in this browser only. Use Back up to keep a copy or move it to another device.';
    $('csv').textContent = A.toCsv([['Reference', 'Use case', 'Rule pack', 'Tier', 'Value (of 12)', 'Portfolio call', 'Modelled net hours a year', 'Realised net hours a year', 'Stage', 'Gates passed', 'Set-up conditions done', 'Set-up conditions total', 'Open condition owners', 'Review date', 'Example']]
      .concat(v.map(x => [x.e.ref, x.e.name, x.P.short, x.r.tier + ' ' + TIERS[x.r.tier].n, x.v.score ?? '', x.v.call.n, x.v.net ?? '', x.real ?? '', x.e.stage, x.gates.filter(g => g.ok).length, x.pre.length - x.open.length, x.pre.length, [...new Set(x.open.map(c => c.o))].join('; '), x.e.review ? A.fmt(new Date(x.e.review)) : '', x.e.example ? 'Yes' : 'No'])));
  }
  function localSave() { ls(REGKEY, reg); }
  async function put(id, data, isNew) {
    if (db) {
      try { if (isNew) await col.doc(id).set(data); else await col.doc(id).update(data); return true; } catch (e) {
        if (e && e.code === 'invalid_argument') { readOnly = true; regErr = 'You can view this register but not change it.'; } else if (e && e.code === 'quota_exceeded') regErr = 'The register is full. Remove retired entries to add more.'; else regErr = 'Could not save just now. Try again in a moment.';
        renderReg(); return false;
      }
    }
    const i = reg.findIndex(e => e._id === id);
    if (isNew && i < 0) reg.push({ ...data, _id: id }); else if (i >= 0) reg[i] = { ...reg[i], ...data };
    localSave(); renderReg(); return true;
  }
  async function del(id) { if (db) { try { await col.doc(id).delete(); } catch (e) { regErr = 'Could not remove just now.'; renderReg(); } return; } reg = reg.filter(e => e._id !== id); localSave(); renderReg(); }
  const newId = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  /* Worked examples show the full lifecycle: some scaled with measured benefit, some piloting, one returned. */
  const DEMO = {
    edu: [[5, 'Scaled', { n: 20, k: 16, q: true }, { saved: 22, check: 9 }], [13, 'Scaled', { n: 12, k: 10, q: true }, { saved: 50, check: 15 }], [0, 'Proposed'], [1, 'Returned'], [9, 'Piloting', { n: 8, k: 6, q: true }], [2, 'Approved'], [0, 'Proposed']] };
  async function seed() {
    const have = new Set(view().filter(x => x.e.example).map(x => x.st.pack));
    for (const id of ['edu'].filter(p => !have.has(p))) {
      for (const [k, p] of A.packs[id].presets.entries()) {
        const st = A.clean({ ...p, pack: id }), r = A.evaluate(st), [age, stage, pilot, real] = DEMO[id][k] || [0, 'Proposed'], c = A.addM(new Date(), -age);
        const pre = r.ctl.filter(x => !x.g).map(x => x.t), allDone = ['Piloting', 'Scaled', 'Approved'].includes(stage);
        await put(newId(), entry(st, { example: true, stage: r.tier === 4 ? 'Returned' : stage, created: c.toISOString(), review: r.tier < 4 ? A.addM(c, TIERS[r.tier].rev).toISOString() : '', done: allDone ? pre : pre.slice(0, 1), pilot: pilot || { n: '', k: '', q: false }, real: real || { saved: '', check: '' } }), true);
      }
    }
  }
  function startLocal() {
    const v = ls(REGKEY), old = ls('aitriage3reg');
    reg = Array.isArray(v) ? v.filter(e => e && typeof e === 'object' && e._id) : [];
    if (!reg.length && Array.isArray(old) && old.length) { reg = old.filter(e => e && e._id && e.state).map(e => ({ ...e, pack: 'edu', stage: legacyStage(e) })); localSave(); }
    if (!reg.length && !ls('aitriage4seeded')) { ls('aitriage4seeded', 1); seed(); }
    renderReg();
  }
  async function initCaps() {
    const use = window.claude && window.claude.use; if (!use) { startLocal(); return; }
    use('downloads').then(x => { downloads = x; }).catch(() => {});
    let d = null; try { d = await use('db'); } catch (e) { d = null; }
    if (!d) { startLocal(); return; }
    db = d; col = db.collection('register'); loading = true; renderReg();
    const timer = setTimeout(() => { if (loading) { loading = false; regErr = 'The shared register cannot be reached yet; entries may be out of date.'; renderReg(); } }, 10000);
    col.limit(500).onSnapshot(snap => {
      reg = snap.docs.map(x => ({ ...(x.data() || {}), _id: x.id }));
      if (!snap.metadata.fromCache) { clearTimeout(timer); loading = false; if (regErr.startsWith('The shared')) regErr = ''; }
      renderReg();
    }, err => { clearTimeout(timer); loading = false; if (err && err.code === 'revoked') { db = null; startLocal(); return; } regErr = 'The shared register is unavailable; showing nothing from it.'; renderReg(); });
  }
  async function save(name, txt, type, m) {
    if (downloads) { try { await downloads.save({ filename: name, data: txt }); m.textContent = 'Saved ' + name + '.'; return; } catch (e) { /* fall back below */ } }
    try { const u = URL.createObjectURL(new Blob([txt], { type })), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); m.textContent = 'Downloaded ' + name + '.'; }
    catch (e) { m.textContent = 'The download was blocked here. Use Copy instead.'; }
  }

  /* ---------- events ---------- */
  $('f').addEventListener('change', e => {
    const t = e.target;
    if (t.name && t.name.startsWith('std')) { const i = +t.name.slice(3); s.sup = s.sup.slice(0, i) + t.value + s.sup.slice(i + 1); }
    else if (t.name && t.name.startsWith('v-')) s.v[t.name.slice(2)] = +t.value;
    else if (t.name === 'flags') s.flags = P.q.flags.o.map(f => f[0]).filter(k => $('flags-' + k).checked);
    else if (t.name) s[t.name] = t.value;
    auto.delete(t.name); checks.delete(t.name); render();
  });
  $('f').addEventListener('input', e => { const t = e.target; if (t.id && t.id.startsWith('n-')) { s.v[t.id.slice(2)] = t.value; render(); } });
  $('descForm').addEventListener('submit', e => {
    e.preventDefault(); const v = $('desc').value.trim();
    if (v.length < 8) { $('status').textContent = 'Add a little more detail, such as who uses it and what data goes in.'; return; }
    const p = A.parse(v, P.id); s = A.clean({ ...p.s, v: s.v }); auto = new Set(p.hit); evid = p.ev;
    checks = new Set(Object.keys(P.q).filter(id => !P.q[id].multi && !p.hit.has(id) && id !== 'tell')); if (A.hasP(s)) checks.add('tell');
    sync(); render(); show('why');
    const n = Object.keys(P.q).filter(id => !P.q[id].multi && p.hit.has(id)).length, tot = Object.keys(P.q).filter(id => !P.q[id].multi).length;
    $('status').innerHTML = `<b>Filled ${n} of ${tot} answers from your description.</b> Check anything marked "Please check"; the published rules set the tier.` + (s.tool === 'specialist' ? ' Complete the supplier check for the product.' : '');
  });
  $('ex').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; s = A.clean({ ...P.presets[+b.dataset.p], pack: P.id }); auto.clear(); checks.clear(); evid = {}; $('desc').value = ''; render(); sync(); $('status').textContent = 'Loaded example: ' + s.name + '.'; });
  /* Business mode (business-ui.js) owns the page address while it is shown; on return, this view writes its own again. */
  document.addEventListener('ait:mode', e => { if (e.detail === 'edu') { render(); sync(); } });
  $('tabs').addEventListener('click', e => { const b = e.target.closest('.tab'); if (b) show(b.id.slice(4)); });
  $('tabs').addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const i = TABS.findIndex(t => t[0] === tab), n = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length; show(TABS[n][0]); $('tab-' + TABS[n][0]).focus(); });
  document.querySelectorAll('[data-rec]').forEach(b => b.addEventListener('click', () => { rec = b.dataset.rec; document.querySelectorAll('[data-rec]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); render(); }));
  $('reset').addEventListener('click', () => { s = A.blank(P); auto.clear(); evid = {}; checks = new Set(['data', 'tool']); $('desc').value = ''; render(); sync(); $('regMsg').textContent = 'Cleared. Describe the use case above to start.'; $('desc').focus(); });
  $('addReg').addEventListener('click', async () => {
    if (readOnly) { $('regMsg').textContent = 'You can view the register but not add to it.'; return; }
    const b = $('addReg'); b.disabled = true; const ok = await put(newId(), entry(s), true); b.disabled = false;
    $('regMsg').innerHTML = ok ? 'Added to the register as ' + esc(A.ref(s)) + '. <button class="lnk" type="button" id="goReg">View register</button>' : esc(regErr);
  });
  document.addEventListener('click', async e => {
    const c = e.target.closest('[data-copy]');
    if (c) {
      const el = $(c.dataset.copy), txt = el.innerText || el.textContent, m = c.closest('.reg') ? $('regMsg2') : $('msg');
      const sel = () => { const rg = document.createRange(); rg.selectNodeContents(el); const w = getSelection(); w.removeAllRanges(); w.addRange(rg); m.textContent = 'Copying is blocked here. The text is selected: press Ctrl+C or Cmd+C.'; };
      try { navigator.clipboard.writeText(txt).then(() => { m.textContent = 'Copied.'; }, sel); } catch (er) { sel(); }
      return;
    }
    if (e.target.id === 'goReg') { setView('reg'); return; }
    const a = e.target.closest('[data-act]'); if (!a || a.tagName === 'SELECT' || a.tagName === 'INPUT') return;
    const id = a.dataset.id, en = reg.find(x => x._id === id); if (!en) return;
    if (a.dataset.act === 'open') { const st = rowState(en); if (st) { s = st; auto.clear(); checks.clear(); evid = {}; render(); sync(); setView('tri'); show('why'); scrollTo({ top: 0 }); } }
    if (a.dataset.act === 'del') { if (a.dataset.confirm) await del(id); else { a.dataset.confirm = '1'; a.textContent = 'Confirm remove'; setTimeout(() => { if (a.isConnected) { delete a.dataset.confirm; a.textContent = 'Remove'; } }, 4000); } }
  });
  document.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('g.dot'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); g.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
  $('rows').addEventListener('change', async e => {
    const t = e.target, id = t.dataset.id, en = reg.find(x => x._id === id); if (!en) return;
    if (t.dataset.act === 'stage') {
      const st = rowState(en), r = A.evaluate(st), cur = { ...en, stage: legacyStage(en) }, why = A.stageBlock(cur, t.value, r);
      if (why) { t.value = cur.stage; $('regMsg2').textContent = en.name + ': ' + why; return; }
      $('regMsg2').textContent = ''; await put(id, { stage: t.value }, false);
    }
    if (t.dataset.act === 'done') { const d = new Set(Array.isArray(en.done) ? en.done : []); t.checked ? d.add(t.dataset.c) : d.delete(t.dataset.c); await put(id, { done: [...d] }, false); }
    if (t.dataset.act === 'ev') {
      const [grp, f] = t.dataset.f.split('.'), obj = { ...(en[grp] || {}) };
      obj[f] = t.type === 'checkbox' ? t.checked : (t.value === '' ? '' : Math.max(0, +t.value));
      if (grp === 'pilot' && legacyStage(en) === 'Scaled' && !A.pilotGate(obj).pass) { $('regMsg2').textContent = en.name + ': this evidence would no longer pass the pilot gate, so the stage moves back to Piloting.'; await put(id, { [grp]: obj, stage: 'Piloting' }, false); return; }
      await put(id, { [grp]: obj }, false);
    }
  });
  $('seed').addEventListener('click', async () => { $('seed').disabled = true; await seed(); $('seed').disabled = false; });
  $('dlRec').addEventListener('click', () => save(A.ref(s) + (rec === 'atrs' ? '-transparency' : '') + '.txt', $('record').textContent, 'text/plain', $('msg')));
  $('dlCsv').addEventListener('click', () => save('ai-use-register.csv', $('csv').textContent, 'text/csv', $('regMsg2')));
  $('backup').addEventListener('click', () => save('ai-use-register-backup.json', JSON.stringify({ format: 'ai-use-case-triage', rules: A.RULES_VERSION, exported: new Date().toISOString(), entries: reg }, null, 1), 'application/json', $('regMsg2')));
  $('restore').addEventListener('change', async e => {
    const file = e.target.files && e.target.files[0]; e.target.value = ''; if (!file) return;
    const m = $('regMsg2');
    try {
      if (file.size > 2e6) throw new Error('too big');
      const j = JSON.parse(await file.text()), list = Array.isArray(j) ? j : j && Array.isArray(j.entries) ? j.entries : null;
      if (!list) throw new Error('shape');
      let added = 0, updated = 0, skipped = 0;
      for (const x of list.slice(0, 500)) {
        if (!x || typeof x !== 'object' || !A.decode(x.state)) { skipped++; continue; }
        const id = typeof x._id === 'string' && /^[\w-]{1,40}$/.test(x._id) ? x._id : newId(), exists = reg.some(r => r._id === id);
        const clean = { name: String(x.name || 'Untitled use case').slice(0, 140), pack: 'edu', state: String(x.state), ref: String(x.ref || ''), tier: +x.tier || 0, stage: A.STAGES.includes(x.stage) ? x.stage : legacyStage(x),
          done: Array.isArray(x.done) ? x.done.map(String).slice(0, 50) : [], created: String(x.created || ''), review: String(x.review || ''), example: !!x.example, pilot: x.pilot && typeof x.pilot === 'object' ? { n: x.pilot.n ?? '', k: x.pilot.k ?? '', q: !!x.pilot.q } : { n: '', k: '', q: false }, real: x.real && typeof x.real === 'object' ? { saved: x.real.saved ?? '', check: x.real.check ?? '' } : { saved: '', check: '' } };
        if (await put(id, clean, !exists)) exists ? updated++ : added++;
      }
      m.textContent = `Restored: ${added} added, ${updated} updated${skipped ? ', ' + skipped + ' skipped because they could not be read' : ''}.`;
    } catch (er) { m.textContent = 'That file is not a register backup from this tool.'; }
  });
  function setView(vw) { const isReg = vw === 'reg'; $('v-tri').setAttribute('aria-pressed', String(!isReg)); $('v-reg').setAttribute('aria-pressed', String(isReg)); document.querySelectorAll('.tri-view').forEach(x => { x.hidden = isReg; }); $('regView').hidden = !isReg; $('bar').hidden = isReg; if (isReg) renderReg(); }
  $('v-tri').addEventListener('click', () => setView('tri'));
  $('v-reg').addEventListener('click', () => setView('reg'));
  window.addEventListener('hashchange', () => { const v = A.decode(location.hash); if (v && A.encode(v) !== A.encode(s)) { s = { ...v, name: s.name }; render(); sync(); } });

  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!$('regView').hidden) renderReg(); }, 150); });
  render(); sync(); show('why'); renderReg(); initCaps();
})();
