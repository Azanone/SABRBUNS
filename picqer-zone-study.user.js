// ==UserScript==
// @name         Picqer Zone Study (TRL)
// @namespace    trl.picqer.zonestudy
// @version      1.2
// @description  Shift+Z on Picqer: reads the last ~70 batches named "Zone 2 > NL/BUI > M" / "Zone 2 > België > M" (read only) and shows how much shorter they could be: stops, aisles, picklists per batch, and a re-batch of the same picklists with fewer stops. CSV export.
// @match        https://*.picqer.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Azanone/SABRBUNS/main/picqer-zone-study.user.js
// @downloadURL  https://raw.githubusercontent.com/Azanone/SABRBUNS/main/picqer-zone-study.user.js
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window) return;

  // ---------- what to study (gear in the panel changes it, saved on this PC) ----------
  const LS = 'pqzs_cfg_v1';
  const DEF = { names: 'Zone 2 > NL/BUI > M\nZone 2 > België > M', want: 70, pages: 40, gapMin: 45 };
  const cfg = () => ({ ...DEF, ...(JSON.parse(localStorage.getItem(LS) || '{}')) });
  const saveCfg = (c) => localStorage.setItem(LS, JSON.stringify(c));

  // ---------- helpers (read only: only GET calls to Picqer) ----------
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const nl = (x, d = 0) => (x == null || !isFinite(x) ? '–' : Number(x).toLocaleString('nl-NL', { maximumFractionDigits: d, minimumFractionDigits: d }));
  const ts = (s) => (s ? Date.parse(String(s).replace(' ', 'T')) : NaN);
  const mmss = (sec) => { if (sec == null || !isFinite(sec)) return '–'; sec = Math.round(sec); const m = Math.floor(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}` : `${m}:${String(sec % 60).padStart(2, '0')}`; };
  async function get(path, tries = 4) {
    for (let i = 0; i < tries; i++) {
      const r = await fetch(`/api/v1${path}`, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
      if (r.status === 429) { await sleep(3000 * (i + 1)); continue; }
      if (!r.ok) throw new Error(`${path} → ${r.status}`);
      return r.json();
    }
    throw new Error(`${path} → 429 (too many calls)`);
  }
  const titleOf = (b) => b.title || b.display_title || b.name || b.description || '';
  // location = SECTION.AISLE.STOP(.height.slot) e.g. 2A.04.06.4.C → section 2A, aisle 04, stop 06 (height doesn't matter)
  // 2.RELING.4 → section 2RELING, stop 4 · different heights at the same spot = 1 stop · a section switch walks like ~3 stops
  const SECTION_COST = 3;
  function parseLoc(loc) {
    const p = String(loc || '').trim().split('.').filter(Boolean);
    if (!p.length) return { sec: '?', aisle: '', stop: '?' };
    if (p.length >= 2 && !/^\d+$/.test(p[1])) return { sec: p[0] + p[1], aisle: '', stop: p[2] || '0' }; // 2.RELING.1
    return { sec: p[0], aisle: p[1] || '', stop: p[2] || p[1] || '0' };
  }
  const locKey = (loc) => { const x = parseLoc(loc); return `${x.sec}|${x.aisle}|${x.stop}`; }; // one stop
  const aisleOf = (k) => k.split('|').slice(0, 2).join('|');
  const secOf = (k) => k.split('|')[0];
  const cmpKey = (a, b) => { const A = a.split('|'), B = b.split('|'); for (let i = 0; i < 3; i++) { const c = A[i].localeCompare(B[i], 'nl', { numeric: true }); if (c) return c; } return 0; };
  // walking effort of a set of stops, in route order: every stop 1, every aisle change +1, every section change +3
  function effort(keys) {
    const k = [...keys].sort(cmpKey);
    let e = k.length;
    for (let i = 1; i < k.length; i++) { if (secOf(k[i]) !== secOf(k[i - 1])) e += SECTION_COST; else if (aisleOf(k[i]) !== aisleOf(k[i - 1])) e += 1; }
    return e;
  }
  
  // ---------- 1. find the batches ----------
  async function findBatches(c, log) {
    const names = c.names.split('\n').map(norm).filter(Boolean);
    const out = [];
    for (let page = 0; page < c.pages && out.length < c.want; page++) {
      const list = await get(`/picklists/batches?offset=${page * 100}`);
      for (const b of list) {
        const t = norm(titleOf(b));
        if (names.some((n) => t === n || t.includes(n))) out.push(b);
        if (out.length >= c.want) break;
      }
      log(`batches zoeken · pagina ${page + 1} · ${out.length} gevonden`);
      if (list.length < 100) break;
      await sleep(350);
    }
    return out;
  }

  // ---------- 2. read each batch: picklist → locations ----------
  function analyse(b, d) {
    const live = (d.picklists || []).filter((p) => p.status !== 'cancelled');
    const liveIds = new Set(live.map((p) => String(p.idpicklist)));
    const pl = new Map(); // idpicklist → { locs:Set, units }
    const locs = new Map(); // loc → units
    for (const pr of d.products || []) {
      const L = locKey(pr.stock_location);
      for (const x of pr.picklists || []) {
        const id = String(x.idpicklist);
        if (!liveIds.has(id)) continue;
        const a = +x.amount || 0;
        if (!pl.has(id)) pl.set(id, { locs: new Set(), units: 0 });
        const P = pl.get(id); P.locs.add(L); P.units += a;
        locs.set(L, (locs.get(L) || 0) + a);
      }
    }
    const sorted = [...locs.keys()].sort(cmpKey);
    let switches = 0; for (let i = 1; i < sorted.length; i++) if (aisleOf(sorted[i]) !== aisleOf(sorted[i - 1])) switches++;
    const units = [...locs.values()].reduce((a, x) => a + x, 0);
    const created = ts(d.created_at || b.created_at), done = ts(d.completed_at || b.completed_at);
    return {
      id: String(b.idpicklist_batch), nr: String(d.picklist_batchid || b.picklist_batchid || b.idpicklist_batch), title: titleOf(d) || titleOf(b),
      zone: /belgi/i.test(titleOf(d) || titleOf(b)) ? 'BE' : 'NL', status: d.status || b.status,
      created, done, dur: isFinite(created) && isFinite(done) && done > created ? (done - created) / 1000 : null,
      picklists: pl.size, units, skus: (d.products || []).length, stops: locs.size, aisles: new Set(sorted.map(aisleOf)).size, switches,
      sections: new Set(sorted.map(secOf)).size, effort: effort(sorted),
      singles: [...pl.values()].filter((p) => p.locs.size === 1).length,
      who: d.assigned_to && typeof d.assigned_to === 'object' ? d.assigned_to.full_name || d.assigned_to.name || '' : '',
      pl, // for the re-batch
    };
  }

  // ---------- 3. re-batch: same picklists, same batch size, fewest new stops first ----------
  function rebatch(picklists, size) {
    const left = new Map(picklists.map((p) => [p.id, p]));
    const batches = [];
    while (left.size) {
      // seed: the picklist with the most locations (hardest to place later)
      let seed = null; for (const p of left.values()) if (!seed || p.locs.size > seed.locs.size) seed = p;
      const cur = new Set(seed.locs), members = [seed]; left.delete(seed.id);
      let curE = effort(cur);
      while (members.length < size && left.size) {
        let best = null, bestNew = Infinity, bestOv = -1, bestE = 0;
        for (const p of left.values()) { // the picklist that adds the least walking (stops + aisle/section changes)
          let ov = 0; const add = []; for (const l of p.locs) { if (cur.has(l)) ov++; else add.push(l); }
          const e = add.length ? effort([...cur, ...add]) : curE, nw = e - curE;
          if (nw < bestNew || (nw === bestNew && ov > bestOv)) { best = p; bestNew = nw; bestOv = ov; bestE = e; }
        }
        curE = bestE;
        for (const l of best.locs) cur.add(l);
        members.push(best); left.delete(best.id);
      }
      const aisles = new Set([...cur].map(aisleOf));
      batches.push({ n: members.length, stops: cur.size, aisles: aisles.size, sections: new Set([...cur].map(secOf)).size, effort: effort(cur) });
    }
    return batches;
  }
  // pools = batches of the same zone made close together (they could have been batched together)
  function pools(rows, gapMin) {
    const out = [];
    for (const zone of ['NL', 'BE']) {
      const z = rows.filter((r) => r.zone === zone && isFinite(r.created)).sort((a, b) => a.created - b.created);
      let cur = [];
      for (const r of z) {
        if (cur.length && r.created - cur[cur.length - 1].created > gapMin * 60000) { out.push(cur); cur = []; }
        cur.push(r);
      }
      if (cur.length) out.push(cur);
    }
    return out.map((g) => {
      const size = Math.max(...g.map((r) => r.picklists)) || 15;
      const all = g.flatMap((r) => [...r.pl.entries()].map(([id, p]) => ({ id, locs: p.locs })));
      const nb = rebatch(all, size);
      const before = g.reduce((a, r) => a + r.stops, 0), after = nb.reduce((a, x) => a + x.stops, 0);
      const aB = g.reduce((a, r) => a + r.aisles, 0), aA = nb.reduce((a, x) => a + x.aisles, 0);
      const eB = g.reduce((a, r) => a + r.effort, 0), eA = nb.reduce((a, x) => a + x.effort, 0);
      return { eB, eA, zone: g[0].zone, from: g[0].created, to: g[g.length - 1].created, batches: g.length, newBatches: nb.length, picklists: all.length, size, before, after, aB, aA, nrs: g.map((r) => r.nr) };
    });
  }

  // ---------- panel ----------
  const css = `
    #pqzs{position:fixed;inset:0;z-index:2147483640;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto;font:13px system-ui,-apple-system,"Segoe UI",sans-serif}
    #pqzs .card{background:#fff;color:#0f172a;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.3);width:1180px;max-width:100%;padding:16px 20px}
    #pqzs h2{margin:0;font-size:18px} #pqzs h3{margin:18px 0 6px;font-size:12px;text-transform:uppercase;letter-spacing:.05em;color:#64748b}
    #pqzs .top{display:flex;align-items:center;gap:10px;flex-wrap:wrap} #pqzs .sp{flex:1}
    #pqzs button{font:600 13px system-ui,sans-serif;padding:6px 12px;border:1px solid #cbd5e1;border-radius:7px;background:#fff;cursor:pointer;color:inherit}
    #pqzs button.p{background:#2563eb;border-color:#2563eb;color:#fff}
    #pqzs .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px}
    #pqzs .k{background:#f1f5f9;border-radius:8px;padding:8px 10px} #pqzs .k small{display:block;color:#64748b;font-size:11px} #pqzs .k b{font-size:17px;font-variant-numeric:tabular-nums}
    #pqzs .k.good{background:#dcfce7} #pqzs .k.good b{color:#166534}
    #pqzs table{width:100%;border-collapse:collapse;font-size:12px} #pqzs th{text-align:left;color:#64748b;font-weight:600;padding:5px 6px;border-bottom:1px solid #e2e8f0;cursor:pointer;white-space:nowrap}
    #pqzs td{padding:4px 6px;border-bottom:1px solid #f1f5f9;font-variant-numeric:tabular-nums;white-space:nowrap} #pqzs td.n,#pqzs th.n{text-align:right}
    #pqzs .mut{color:#94a3b8} #pqzs .ok{color:#15803d;font-weight:700} #pqzs .bad{color:#b91c1c;font-weight:700}
    #pqzs .log{margin-top:10px;color:#475569} #pqzs textarea,#pqzs input{font:13px system-ui,sans-serif;border:1px solid #cbd5e1;border-radius:6px;padding:5px 8px}
    #pqzs .tip{background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:8px;padding:9px 11px;line-height:1.55;margin-top:10px}
    #pqzs .scroll{max-height:420px;overflow:auto;border:1px solid #e2e8f0;border-radius:8px}`;
  let rows = [], P = [], sortK = 'created', sortD = -1, running = false;
  let tab = 'zone'; // 'zone' | 'people'
  // ---------- tab 2: batches per person in a time frame (open + completed) ----------
  const pad = (n) => String(n).padStart(2, '0');
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const PP = { date: today(), from: '18:00', to: '21:00', by: 'made', rows: null, who: null, busy: false, log: '', sort: 'batches' };
  const inFrame = (t) => { const a = Date.parse(`${PP.date}T${PP.from}`), b = Date.parse(`${PP.date}T${PP.to}`) + 59999; return isFinite(t) && t >= a && t <= (b < a ? b + 86400000 : b); };
  async function runPeople() {
    if (PP.busy) return;
    PP.busy = true; PP.rows = null; PP.who = null;
    const start = Date.parse(`${PP.date}T${PP.from}`);
    const found = [];
    try {
      for (let page = 0; page < 60; page++) { // newest first: stop once a whole page is older than the frame (+1 day slack for late completes)
        const list = await get(`/picklists/batches?offset=${page * 100}`);
        let older = 0;
        for (const b of list) {
          const c = ts(b.created_at), d = ts(b.completed_at);
          if ((PP.by === 'made' && inFrame(c)) || (PP.by === 'done' && inFrame(d))) found.push(b);
          if (isFinite(c) && c < start - 86400000) older++;
        }
        PP.log = `batches zoeken · pagina ${page + 1} · ${found.length} in het tijdvak`; render();
        if (list.length < 100 || older === list.length) break;
        await sleep(350);
      }
      found.splice(0, found.length, ...found.filter((b) => String(b.status) !== 'canceled' && String(b.status) !== 'cancelled'));
      const out = [];
      for (let i = 0; i < found.length; i++) {
        try { out.push(analyse(found[i], await get(`/picklists/batches/${found[i].idpicklist_batch}`))); } catch (e) { console.warn('[per person]', e); }
        PP.log = `batch ${i + 1}/${found.length} gelezen…`; render();
        await sleep(700);
      }
      PP.rows = out; PP.log = `${out.length} batches (open + klaar) · ${PP.date} ${PP.from}–${PP.to} · ${PP.by === 'made' ? 'gemaakt' : 'klaar'} in dit tijdvak`;
    } catch (e) { PP.log = `Gestopt: ${e.message}`; PP.rows = PP.rows || []; }
    PP.busy = false; render();
  }
  function peopleHtml() {
    const R = PP.rows || [];
    const by = new Map();
    for (const r of R) { const k = r.who || '(niemand)'; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
    const sum = (L, k) => L.reduce((a, r) => a + (+r[k] || 0), 0);
    const med = (L) => { const d = L.map((r) => r.dur).filter((x) => x != null).sort((a, b) => a - b); return d.length ? d[Math.floor(d.length / 2)] : null; };
    const people = [...by.entries()].map(([who, L]) => ({ who, L, batches: L.length, done: L.filter((r) => r.status === 'completed').length, picklists: sum(L, 'picklists'), units: sum(L, 'units'), stops: sum(L, 'stops'), effort: sum(L, 'effort'), med: med(L) }))
      .sort((a, b) => (b[PP.sort] || 0) - (a[PP.sort] || 0) || b.units - a.units);
    const form = `<div class="top" style="margin-top:10px;gap:8px">
        <label>Dag <input type="date" data-p="date" value="${esc(PP.date)}"></label>
        <label>Van <input type="time" data-p="from" value="${esc(PP.from)}"></label>
        <label>Tot <input type="time" data-p="to" value="${esc(PP.to)}"></label>
        <label>Tel batches die <select data-p="by"><option value="made"${PP.by === 'made' ? ' selected' : ''}>gemaakt zijn</option><option value="done"${PP.by === 'done' ? ' selected' : ''}>klaar zijn</option></select> in dit tijdvak</label>
        <button class="p" data-a="prun"${PP.busy ? ' disabled' : ''}>${PP.busy ? 'Bezig…' : 'Laden'}</button></div>
      <div class="log">${esc(PP.log || 'Kies een tijdvak en druk op Laden. Alle batches (open + klaar), niet alleen de zone.')}</div>`;
    if (!PP.rows) return form;
    if (PP.who != null) {
      const P2 = people.find((p) => p.who === PP.who);
      if (!P2) { PP.who = null; return peopleHtml(); }
      const L = P2.L.slice().sort((a, b) => a.created - b.created);
      return form + `<h3><button data-a="pback">‹ terug</button> ${esc(P2.who)} · ${P2.batches} batches</h3>
        <div class="g"><div class="k"><small>Batches (klaar)</small><b>${P2.batches} (${P2.done})</b></div><div class="k"><small>Picklijsten</small><b>${nl(P2.picklists)}</b></div><div class="k"><small>Stuks</small><b>${nl(P2.units)}</b></div>
        <div class="k"><small>Stops</small><b>${nl(P2.stops)}</b></div><div class="k"><small>Loopscore</small><b>${nl(P2.effort)}</b></div><div class="k"><small>Stuks per batch</small><b>${nl(P2.units / P2.batches, 1)}</b></div>
        <div class="k"><small>Gemaakt → klaar (mediaan)</small><b>${mmss(P2.med)}</b></div></div>
        <div class="scroll" style="margin-top:10px"><table><tr><th>Batch</th><th>Naam</th><th>Gemaakt</th><th>Klaar</th><th class="n">Gemaakt→klaar</th><th class="n">Picklijsten</th><th class="n">Stuks</th><th class="n">SKUs</th><th class="n">Stops</th><th class="n">Gangen</th><th class="n">Secties</th><th class="n">Loopscore</th><th>Status</th></tr>
        ${L.map((r) => `<tr><td><a href="/picklists/batches/${esc(r.id)}" target="_blank">${esc(r.nr)}</a></td><td>${esc(r.title || '–')}</td><td>${isFinite(r.created) ? new Date(r.created).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '–'}</td><td>${isFinite(r.done) ? new Date(r.done).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '<span class="mut">open</span>'}</td><td class="n">${mmss(r.dur)}</td><td class="n">${r.picklists}</td><td class="n">${r.units}</td><td class="n">${r.skus}</td><td class="n">${r.stops}</td><td class="n">${r.aisles}</td><td class="n">${r.sections}</td><td class="n">${r.effort}</td><td class="${r.status === 'completed' ? 'ok' : 'mut'}">${esc(r.status)}</td></tr>`).join('')}</table></div>
        <div class="tip">Gemaakt → klaar = hoe lang de batch openstond, inclusief wachten en pauzes. Geen echte picktijd.</div>`;
    }
    const sth = (k, t) => `<th class="n" data-ps="${k}" style="cursor:pointer">${t}${PP.sort === k ? ' ▼' : ''}</th>`;
    return form + `<h3>${people.length} personen · klik op een naam</h3><div class="scroll"><table><tr><th class="n">#</th><th>Wie</th>${sth('batches', 'Batches')}${sth('done', 'Klaar')}${sth('picklists', 'Picklijsten')}${sth('units', 'Stuks')}${sth('stops', 'Stops')}${sth('effort', 'Loopscore')}<th class="n">Gemaakt→klaar (med.)</th></tr>
      ${people.map((p, i) => `<tr data-who="${esc(p.who)}" style="cursor:pointer"><td class="n">${i + 1}</td><td><b>${esc(p.who)}</b></td><td class="n"><b>${p.batches}</b></td><td class="n">${p.done}</td><td class="n">${nl(p.picklists)}</td><td class="n">${nl(p.units)}</td><td class="n">${nl(p.stops)}</td><td class="n">${nl(p.effort)}</td><td class="n">${mmss(p.med)}</td></tr>`).join('') || '<tr><td colspan="9" class="mut">geen batches in dit tijdvak</td></tr>'}</table></div>`;
  }

  function open() {
    if (document.getElementById('pqzs')) return;
    if (!document.getElementById('pqzs-css')) { const s = document.createElement('style'); s.id = 'pqzs-css'; s.textContent = css; document.head.appendChild(s); }
    const ov = document.createElement('div'); ov.id = 'pqzs';
    ov.innerHTML = '<div class="card"></div>';
    ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
    document.body.appendChild(ov);
    render();
  }
  const card = () => document.querySelector('#pqzs .card');

  function render(logTxt) {
    const c = cfg(), el = card(); if (!el) return;
    const n = rows.length;
    const sum = (k) => rows.reduce((a, r) => a + (+r[k] || 0), 0);
    const avg = (k) => (n ? sum(k) / n : null);
    const before = P.reduce((a, p) => a + p.before, 0), after = P.reduce((a, p) => a + p.after, 0);
    const aB = P.reduce((a, p) => a + p.aB, 0), aA = P.reduce((a, p) => a + p.aA, 0);
    const eB = P.reduce((a, p) => a + p.eB, 0), eA = P.reduce((a, p) => a + p.eA, 0);
    const saved = eB ? (1 - eA / eB) * 100 : null; // verdict on walking effort (stops + aisle/section changes)
    const sorted = rows.slice().sort((a, b) => ((a[sortK] ?? -1) > (b[sortK] ?? -1) ? 1 : (a[sortK] ?? -1) < (b[sortK] ?? -1) ? -1 : 0) * sortD);
    const th = (k, t, num) => `<th data-s="${k}" class="${num ? 'n' : ''}">${t}${sortK === k ? (sortD > 0 ? ' ▲' : ' ▼') : ''}</th>`;
    el.innerHTML = `
      <div class="top"><h2>Batch study</h2><button data-tab="zone" class="${tab === 'zone' ? 'p' : ''}">Zone</button><button data-tab="people" class="${tab === 'people' ? 'p' : ''}">Per persoon</button><span class="mut">alleen lezen</span><span class="sp"></span><button data-a="x">✕</button></div>
      ${tab === 'people' ? peopleHtml() : `<div class="top" style="margin-top:8px"><span class="mut">${esc(c.names.split('\n').join(' · '))}</span><span class="sp"></span>
        <button data-a="cfg">⚙</button><button data-a="csv"${n ? '' : ' disabled'}>CSV</button><button class="p" data-a="run"${running ? ' disabled' : ''}>${running ? 'Bezig…' : n ? 'Opnieuw' : `Start · ${c.want} batches`}</button></div>
      <div class="cfg" style="display:none;margin-top:10px">
        <div class="g"><label>Batch namen (1 per regel)<br><textarea rows="3" style="width:100%" data-c="names">${esc(c.names)}</textarea></label>
        <label>Aantal batches<br><input type="number" data-c="want" value="${c.want}" min="5" max="500"></label>
        <label>Samen poolen als ze binnen … min gemaakt zijn<br><input type="number" data-c="gapMin" value="${c.gapMin}" min="5" max="600"></label></div>
        <button data-a="save" style="margin-top:8px">Opslaan</button></div>
      <div class="log">${esc(logTxt || (n ? `${n} batches gelezen` : 'Druk op Start. Het leest batch voor batch (± 1 per sec), Picqer wordt niet aangepast.'))}</div>
      ${n ? `
      <h3>Gemiddeld per batch</h3><div class="g">
        <div class="k"><small>Picklijsten</small><b>${nl(avg('picklists'), 1)}</b></div>
        <div class="k"><small>Stuks</small><b>${nl(avg('units'), 1)}</b></div>
        <div class="k"><small>Stops (locaties)</small><b>${nl(avg('stops'), 1)}</b></div>
        <div class="k"><small>Gangpaden</small><b>${nl(avg('aisles'), 1)}</b></div>
        <div class="k"><small>Secties (2A, 2B, reling…)</small><b>${nl(avg('sections'), 1)}</b></div>
        <div class="k"><small>Loopscore</small><b>${nl(avg('effort'), 1)}</b></div>
        <div class="k"><small>Stops per picklijst</small><b>${nl(sum('stops') / Math.max(1, sum('picklists')), 2)}</b></div>
        <div class="k"><small>Stuks per stop</small><b>${nl(sum('units') / Math.max(1, sum('stops')), 2)}</b></div>
        <div class="k"><small>Singles (1 locatie)</small><b>${nl((sum('singles') / Math.max(1, sum('picklists'))) * 100, 0)}%</b></div>
        <div class="k"><small>Gemaakt → klaar (mediaan)</small><b>${mmss((() => { const d = rows.map((r) => r.dur).filter((x) => x != null).sort((a, b) => a - b); return d.length ? d[Math.floor(d.length / 2)] : null; })())}</b></div>
      </div>
      <h3>Kan het korter? Zelfde picklijsten, zelfde batchgrootte, opnieuw verdeeld</h3><div class="g">
        <div class="k"><small>Loopscore nu</small><b>${nl(eB)}</b></div>
        <div class="k good"><small>Loopscore na herverdelen</small><b>${nl(eA)}</b></div>
        <div class="k good"><small>Minder lopen</small><b>${nl(saved, 0)}%</b></div>
        <div class="k"><small>Stops nu → daarna</small><b>${nl(before)} → ${nl(after)}</b></div>
        <div class="k"><small>Gangpaden nu → daarna</small><b>${nl(aB)} → ${nl(aA)}</b></div>
      </div>
      <div class="tip"><b>Loopscore</b> = elke stop 1, elke gangwissel +1, elke sectiewissel (2A → 2B, reling…) +3. Een stop = sectie + gang + plek (2A.04.06), de hoogte (4.C) telt niet.<br>Batches van dezelfde zone die binnen ${c.gapMin} min na elkaar gemaakt zijn, tellen als één pool: die picklijsten hadden samen verdeeld kunnen worden.
      Per pool worden ze opnieuw in batches van dezelfde grootte gezet, elke keer de picklijst erbij die het minste extra lopen toevoegt.
      ${saved != null ? (saved >= 10 ? `<b>${nl(saved, 0)}% minder lopen = het loont om deze zone slimmer te batchen</b> (bv. via Optimized batches in plaats van op volgorde).` : `Maar ${nl(saved, 0)}% minder lopen: deze batches zijn al redelijk goed verdeeld.`) : ''}
      BE en NL worden niet gemengd (ander vervoer).</div>
      <h3>Per pool (${P.length})</h3><div class="scroll"><table><tr><th>Zone</th><th>Van</th><th>Tot</th><th class="n">Batches</th><th class="n">Picklijsten</th><th class="n">Grootte</th><th class="n">Loopscore nu</th><th class="n">Daarna</th><th class="n">Winst</th><th>Batches</th></tr>
        ${P.map((p) => `<tr><td>${p.zone}</td><td>${new Date(p.from).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</td><td>${new Date(p.to).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}</td><td class="n">${p.batches}</td><td class="n">${p.picklists}</td><td class="n">${p.size}</td><td class="n">${p.eB}</td><td class="n">${p.eA}</td><td class="n ${p.eB && 1 - p.eA / p.eB >= 0.1 ? 'ok' : ''}">${p.eB ? nl((1 - p.eA / p.eB) * 100, 0) + '%' : '–'}</td><td class="mut">${esc(p.nrs.join(', '))}</td></tr>`).join('')}</table></div>
      <h3>Per batch (${n}) · klik op een kop om te sorteren</h3><div class="scroll"><table><tr>${th('nr', 'Batch')}${th('zone', 'Zone')}${th('created', 'Gemaakt')}${th('who', 'Wie')}${th('picklists', 'Picklijsten', 1)}${th('units', 'Stuks', 1)}${th('skus', 'SKUs', 1)}${th('stops', 'Stops', 1)}${th('aisles', 'Gangen', 1)}${th('sections', 'Secties', 1)}${th('effort', 'Loopscore', 1)}${th('dur', 'Gemaakt→klaar', 1)}${th('status', 'Status')}</tr>
        ${sorted.map((r) => `<tr><td><a href="/picklists/batches/${esc(r.id)}" target="_blank">${esc(r.nr)}</a></td><td>${r.zone}</td><td>${isFinite(r.created) ? new Date(r.created).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '–'}</td><td>${esc(r.who || '')}</td><td class="n">${r.picklists}</td><td class="n">${r.units}</td><td class="n">${r.skus}</td><td class="n">${r.stops}</td><td class="n">${r.aisles}</td><td class="n">${r.sections}</td><td class="n">${r.effort}</td><td class="n">${mmss(r.dur)}</td><td class="mut">${esc(r.status || '')}</td></tr>`).join('')}</table></div>` : ''}`}`;
  }

  async function run() {
    if (running) return;
    running = true; rows = []; P = [];
    const c = cfg();
    const log = (t) => render(t);
    try {
      const list = await findBatches(c, log);
      if (!list.length) { running = false; render('Geen batches gevonden met die naam. Check de naam via ⚙ (precies zoals in Picqer).'); return; }
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        try { const d = await get(`/picklists/batches/${b.idpicklist_batch}`); rows.push(analyse(b, d)); }
        catch (e) { console.warn('[zone study]', b.idpicklist_batch, e); }
        log(`batch ${i + 1}/${list.length} gelezen…`);
        await sleep(900); // gentle on Picqer's rate limit
      }
      P = pools(rows, c.gapMin);
      running = false;
      render(`${rows.length} batches gelezen · ${new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}`);
    } catch (e) {
      running = false;
      render(`Gestopt: ${e.message}${rows.length ? ` · ${rows.length} batches tot nu` : ''}`);
    }
  }

  function csv() {
    const head = ['batch', 'zone', 'gemaakt', 'wie', 'picklijsten', 'stuks', 'skus', 'stops', 'gangpaden', 'secties', 'loopscore', 'gemaakt_tot_klaar_sec', 'status'];
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [head.join(';'), ...rows.map((r) => [r.nr, r.zone, isFinite(r.created) ? new Date(r.created).toISOString() : '', r.who, r.picklists, r.units, r.skus, r.stops, r.aisles, r.sections, r.effort, r.dur == null ? '' : Math.round(r.dur), r.status].map(q).join(';'))];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `zone-study-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  document.addEventListener('click', (e) => {
    const root = e.target.closest('#pqzs'); if (!root) return;
    const a = e.target.closest('[data-a]')?.dataset.a, s = e.target.closest('[data-s]')?.dataset.s;
    if (s) { if (sortK === s) sortD = -sortD; else { sortK = s; sortD = -1; } render(); return; }
    const tb = e.target.closest('[data-tab]')?.dataset.tab; if (tb) { tab = tb; render(); return; }
    const ps = e.target.closest('[data-ps]')?.dataset.ps; if (ps) { PP.sort = ps; render(); return; }
    const wh = e.target.closest('[data-who]'); if (wh) { PP.who = wh.dataset.who; render(); return; }
    if (a === 'pback') { PP.who = null; render(); return; }
    if (a === 'prun') { root.querySelectorAll('[data-p]').forEach((x) => { PP[x.dataset.p] = x.value; }); runPeople(); return; }
    if (a === 'x') root.remove();
    if (a === 'run') run();
    if (a === 'csv') csv();
    if (a === 'cfg') { const b = root.querySelector('.cfg'); b.style.display = b.style.display === 'none' ? '' : 'none'; }
    if (a === 'save') {
      const c = cfg();
      root.querySelectorAll('[data-c]').forEach((x) => { c[x.dataset.c] = x.type === 'number' ? Math.max(1, +x.value || DEF[x.dataset.c]) : x.value; });
      saveCfg(c); render('Opgeslagen');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.getElementById('pqzs')?.remove();
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyZ' && !e.repeat) { e.preventDefault(); open(); }
  }, true);
})();
