// ==UserScript==
// @name         Picqer Warehouse Tools (TRL, 2nd warehouse)
// @namespace    trl.picqer.warehouse
// @version      1.2
// @description  For the other warehouse: yellow DAYSON batches + UNBOUND tags + "DAYSON alle gele", Unpick all, Picklijsten vrijmaken (unpick + free), Shift+B = M boxes (isolated picklists on a carton box, newest first).
// @match        https://*.picqer.com/*
// @run-at       document-idle
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Azanone/SABRBUNS/main/picqer-warehouse.user.js
// @downloadURL  https://raw.githubusercontent.com/Azanone/SABRBUNS/main/picqer-warehouse.user.js
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window) return;

  // ---------- settings (per PC, gear in the Shift+B panel) ----------
  const LS_CFG = 'pqwh_cfg_v1';
  const DEF = {
    wh: '',            // warehouse id ('' = first one whose name has "barnsteen", else every warehouse)
    dayson: 29011,     // DaysonGaria
    threshold: 3,      // 1..3 open picklists left = yellow (dayson)
    maxCheck: 50,      // batches with more picklists: no dayson check
    singles: 10,       // singles batches: 1..10 open picklists left = dayson (any size)
    park: 192326207,   // closed picklist: containers get linked to it, so the open picklist is free again
  };
  const cfg = (() => { try { return { ...DEF, ...(JSON.parse(localStorage.getItem(LS_CFG) || '{}') || {}) }; } catch (_) { return { ...DEF }; } })();
  const saveCfg = () => { try { localStorage.setItem(LS_CFG, JSON.stringify(cfg)); } catch (_) {} };
  cfg.dayson = 29011; // fixed account

  const PATH = location.pathname;
  const YELLOW = '#eab308', GRAY = '#6b7280', GREEN = '#16a34a';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  function addStyle(id, css) { if (document.getElementById(id)) return; const s = document.createElement('style'); s.id = id; s.textContent = css; document.head.appendChild(s); }

  // ---------- Picqer API (your own login), retries on 429 / 5xx ----------
  async function api(method, url, body) {
    for (let i = 0; ; i++) {
      const r = await fetch(url.startsWith('/api/') || url.startsWith('!') ? url.replace(/^!/, '') : `/api/v1${url}`, { // '!' = a Picqer page route, not the API
        method, credentials: 'same-origin', cache: 'no-store',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
        body: body ? JSON.stringify(body) : undefined,
      });
      if ((r.status === 429 || r.status >= 500) && i < 4) { await sleep(r.status === 429 ? 3000 * (i + 1) : 1000 * (i + 1)); continue; }
      if (!r.ok) { const e = new Error(`${method} ${url} → ${r.status}`); e.status = r.status; throw e; }
      if (r.status === 204) return null;
      return r.json().catch(() => null);
    }
  }
  async function pool(items, n, fn) {
    let i = 0;
    await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } }));
  }
  async function pages(path, onPage) {
    const out = [], sep = path.includes('?') ? '&' : '?';
    for (let off = 0; off < 100000; off += 100) {
      const p = (await api('GET', `${path}${sep}offset=${off}`)) || [];
      out.push(...p);
      if (onPage) onPage(out.length);
      if (p.length < 100) break;
    }
    return out;
  }
  let WH = null;
  async function warehouses() { if (!WH) WH = ((await api('GET', '/warehouses')) || []).filter((w) => w.active !== false); return WH; }
  async function whId() {
    if (cfg.wh) return String(cfg.wh);
    const w = (await warehouses()).find((x) => /barnsteen/i.test(x.name || ''));
    return w ? String(w.idwarehouse) : '';
  }

  function toast(msg, ms = 3500) {
    let box = document.getElementById('pqwh-toast');
    if (!box) { box = document.createElement('div'); box.id = 'pqwh-toast'; box.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:2147483646;display:flex;flex-direction:column;gap:6px;pointer-events:none'; document.body.appendChild(box); }
    const el = document.createElement('div');
    el.style.cssText = 'background:#22242b;color:#fff;font:600 13px/1.4 system-ui,sans-serif;padding:9px 14px;border-radius:6px;box-shadow:0 4px 14px rgba(0,0,0,.35);max-width:420px';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), ms);
  }

  const BJ = new Map();
  function batchJson(id, maxAge = 20000) {
    const c = BJ.get(String(id));
    if (c && (c.p || Date.now() - c.at < maxAge)) return c.p || Promise.resolve(c.d);
    const p = api('GET', `/picklists/batches/${id}`).then((d) => { BJ.set(String(id), { at: Date.now(), d }); return d; }).catch((e) => { BJ.delete(String(id)); throw e; });
    BJ.set(String(id), { at: 0, p });
    return p;
  }
  const openOf = (b) => (b && b.picklists || []).filter((p) => p.status !== 'closed' && p.status !== 'cancelled');

  // ---------- the core: unpick everything on a picklist, then take its containers off ----------
  async function unpick(idpicklist) {
    const pl = await api('GET', `/picklists/${idpicklist}`);
    let n = 0;
    for (const p of (pl && pl.products) || []) {
      const got = +p.amount_picked || 0;
      if (got <= 0) continue;
      const locs = (p.pick_locations || []).filter((l) => l.idpicklist_product_location && (+l.amount_picked || 0) > 0);
      if (locs.length) {
        for (const l of locs) { await api('POST', `/picklists/${idpicklist}/pick`, { idpicklist_product_location: +l.idpicklist_product_location, amount: -(+l.amount_picked) }); n += +l.amount_picked; }
      } else {
        await api('POST', `/picklists/${idpicklist}/pick`, { idpicklist_product: +p.idpicklist_product, amount: -got }); n += got;
      }
    }
    return n;
  }
  async function containersOf(idpicklist) {
    const r = await api('GET', `/picking-containers?idpicklist=${idpicklist}`);
    return (Array.isArray(r) ? r : r ? [r] : []).filter((c) => c && c.idpicking_container && String(c.idpicklist) === String(idpicklist));
  }
  // Picqer has no "unlink container": a container holds one picklist, so link it to an old closed one
  async function freePicklist(idpicklist, boxes) {
    const units = await unpick(idpicklist);
    const list = boxes || (await containersOf(idpicklist));
    for (const c of list) await api('POST', `/picking-containers/${c.idpicking_container}/link`, { idpicklist: +cfg.park });
    return { units, boxes: list.length };
  }
  async function freeMany(ids, progress) {
    let ok = 0, bad = 0, units = 0, boxes = 0;
    for (let k = 0; k < ids.length; k++) {
      progress && progress(`${k + 1}/${ids.length}`);
      try { const r = await freePicklist(ids[k].id, ids[k].boxes); ok++; units += r.units; boxes += r.boxes; } catch (e) { console.warn('[vrijmaken]', ids[k].id, e); bad++; }
    }
    return { ok, bad, units, boxes };
  }

  // ---------- DAYSON: open picklists → out of the batch, onto DaysonGaria, a note in the chat ----------
  async function toDayson(batch, picklists) {
    let moved = 0;
    for (const p of picklists) {
      const id = +p.idpicklist;
      try {
        await api('POST', `/picklists/${id}/comments`, { body: `Toewijzing: -> Dayson Garia (uit batch ${batch.picklist_batchid || batch.idpicklist_batch})`, is_visible_fulfilment: false, show_at_related: false }).catch(() => {});
        await api('POST', '!/picklists/batches/unlink', { idpicklist: id, idpicklists: [id] });
        await api('POST', `/picklists/${id}/assign`, { iduser: +cfg.dayson });
        moved++;
      } catch (e) { console.warn('[dayson]', id, e); }
    }
    return moved;
  }

  /* =======================================================================
   *  BATCHES LIST: yellow = dayson (1..3 open picklists), UNBOUND tag, DAYSON alle gele
   * ======================================================================= */
  function batchesList() {
    if (!/^\/picklists\/batches\/?$/.test(PATH)) return;
    addStyle('pqwh-pulse', '@keyframes pqwhp{50%{opacity:.5}}');
    const tag = (after, text, bg, fg, title) => {
      const s = document.createElement('span');
      s.className = 'pqwh-tag';
      s.textContent = text;
      if (title) s.title = title;
      s.style.cssText = `background:${bg};color:${fg || '#fff'};padding:2px 6px;border-radius:4px;margin-left:8px;font-size:10px;font-weight:bold`;
      after.after(s);
      return s;
    };
    let wid = null, active = 0;
    const q = [];
    const pump = () => { while (active < 6 && q.length) { active++; q.shift()().finally(() => { active--; pump(); }); } };
    const blue = new Map(); // batch id → { b, open } (the yellow ones)
    const sing = new Map(); // singles batches with 1..10 open picklists left

    async function scan() {
      if (wid === null) wid = await whId().catch(() => '');
      document.querySelectorAll('.picqer-table tbody tr').forEach((row) => {
        const t = row.textContent;
        const link = row.querySelector('a[href*="/picklists/batches/"]');
        if (!link || link.dataset.pqwh) return;
        link.dataset.pqwh = '1';
        if (t.includes('Compleet') || t.includes('Geannuleerd')) return;
        const single = t.toLowerCase().includes('singles');
        const id = (link.getAttribute('href').match(/\/picklists\/batches\/(\d+)/) || [])[1];
        if (!id) return;
        const ld = tag(link, 'SCANNING…', '#fde68a', '#713f12');
        ld.style.animation = 'pqwhp 1s infinite';
        q.push(() => batchJson(id).then((b) => {
          ld.remove();
          if (!b || !Array.isArray(b.picklists)) return;
          if (wid && b.idwarehouse && String(b.idwarehouse) !== String(wid)) return; // other warehouse
          const open = openOf(b);
          if (single || String(b.type || '').toLowerCase() === 'singles') { // singles: no letters / containers, no 50 limit
            const day = open.length > 0 && open.length <= cfg.singles;
            row.style.borderLeft = `6px solid ${day ? YELLOW : GREEN}`;
            if (day) { tag(link, 'DAYSON SINGLES', YELLOW, '#422006', `${open.length} open picklist${open.length > 1 ? 's' : ''} left`); sing.set(id, { b, open }); }
            else sing.delete(id);
            return;
          }
          const unbound = open.filter((p) => !String(p.alias || '').trim() || !p.picking_container).length;
          if (unbound) tag(link, `UNBOUND (${unbound})`, GRAY);
          const isDay = b.picklists.length <= cfg.maxCheck && open.length > 0 && open.length <= cfg.threshold;
          row.style.borderLeft = `6px solid ${isDay ? YELLOW : GREEN}`;
          if (isDay) { tag(link, 'DAYSON', YELLOW, '#422006', `${open.length} open picklist${open.length > 1 ? 's' : ''} left`); blue.set(id, { b, open }); }
          else blue.delete(id);
        }).catch(() => { ld.textContent = '⚠'; ld.style.animation = ''; }));
        pump();
      });
    }

    async function all(btn, from, what) {
      if (btn.disabled) return;
      const list = [...from.values()].filter(({ open }) => open.length);
      if (!list.length) { toast(`Geen ${what} op deze pagina`); return; }
      const pls = list.reduce((a, x) => a + x.open.length, 0);
      const part = list.reduce((a, x) => a + x.open.filter((p) => (+p.total_collected || 0) > 0).length, 0);
      if (!confirm(`${list.length} ${what} · ${pls} open picklist(s) naar Dayson Garia?\n\nBatches: ${list.map((x) => x.b.picklist_batchid || x.b.idpicklist_batch).join(', ')}${part ? `\n\nLet op: ${part} daarvan ${part > 1 ? 'zijn' : 'is'} al (deels) gepickt.` : ''}`)) return;
      btn.disabled = true;
      let moved = 0;
      for (let k = 0; k < list.length; k++) {
        btn.textContent = `⏳ batch ${k + 1}/${list.length}`;
        const fresh = await batchJson(list[k].b.idpicklist_batch, 0).catch(() => list[k].b);
        moved += await toDayson(fresh, openOf(fresh).filter((p) => String(p.assigned_to_iduser || '') !== String(cfg.dayson)));
      }
      toast(`${moved} picklist(s) uit ${list.length} batch(es) naar Dayson Garia`);
      btn.textContent = 'Klaar!';
      setTimeout(() => location.reload(), 900);
    }
    function draw() {
      if (document.getElementById('pqwh-dayson-all')) return true;
      const ac = document.querySelector('.header-actions') || document.querySelector('.page-heading, .page-title');
      if (!ac) return false;
      const mk = (id, text, title, from, what) => {
        const b = document.createElement('button');
        b.id = id;
        b.className = 'btn';
        b.title = title;
        b.setAttribute('style', `background:${YELLOW}!important;color:#422006!important;margin-left:10px;font-weight:bold;border:none;padding:6px 16px;cursor:pointer`);
        b.textContent = text;
        b.onclick = (e) => { e.preventDefault(); all(b, from, what); };
        ac.appendChild(b);
      };
      mk('pqwh-dayson-all', 'DAYSON alle gele', `Alle gele batches op deze pagina (1 tot ${cfg.threshold} open picklists): de open picklists naar Dayson Garia`, blue, 'gele batch(es)');
      mk('pqwh-dayson-sing', 'DAYSON singles', `Alle singles batches op deze pagina met 1 tot ${cfg.singles} open picklists: die picklists naar Dayson Garia`, sing, 'singles batch(es)');
      return true;
    }
    scan();
    setInterval(() => { scan(); draw(); }, 4000);
    draw();
  }

  /* =======================================================================
   *  BATCH PAGE: Picklijsten vrijmaken (gray) = unpick all + containers off, every open picklist
   * ======================================================================= */
  function batchPage() {
    const m = PATH.match(/^\/picklists\/batches\/(\d+)\/?$/);
    if (!m) return;
    const BID = m[1];
    async function go(btn) {
      if (btn.disabled) return;
      const label = btn.textContent;
      btn.disabled = true; btn.textContent = '⏳ opzoeken';
      try {
        const b = await batchJson(BID, 0);
        const open = openOf(b);
        const found = [];
        await pool(open, 4, async (p) => { const boxes = await containersOf(p.idpicklist).catch(() => []); found.push({ id: p.idpicklist, boxes, picked: +p.total_collected || 0 }); });
        const withSomething = found.filter((x) => x.boxes.length || x.picked > 0);
        if (!withSomething.length) { toast('Niks om vrij te maken: geen containers en niks gepickt'); return; }
        const picked = withSomething.filter((x) => x.picked > 0).length;
        if (!confirm(`${withSomething.length} open picklist(s) in deze batch vrijmaken?\n\n• alles wat gepickt is wordt teruggezet (unpick)${picked ? ` · ${picked} picklist(s) met picks` : ''}\n• de containers gaan eraf (${withSomething.reduce((a, x) => a + x.boxes.length, 0)})`)) return;
        const r = await freeMany(withSomething, (p) => { btn.textContent = `⏳ vrijmaken ${p}`; });
        toast(`${r.ok} picklist(s) vrij · ${r.units} stuks teruggezet · ${r.boxes} container(s) eraf${r.bad ? ` · ${r.bad} mislukt` : ''}`);
        btn.textContent = 'Klaar!';
        setTimeout(() => location.reload(), 900);
      } catch (e) {
        console.error(e);
        toast('Vrijmaken: fout · ' + (e && e.message || e));
      } finally {
        btn.disabled = false;
        if (btn.textContent !== 'Klaar!') btn.textContent = label;
      }
    }
    const draw = () => {
      if (document.getElementById('pqwh-free')) return true;
      const ac = document.querySelector('.header-actions');
      if (!ac) return false;
      const b = document.createElement('button');
      b.id = 'pqwh-free';
      b.className = 'btn';
      b.setAttribute('style', `background:${GRAY}!important;color:#fff!important;margin-left:10px;font-weight:bold;border:none;padding:6px 16px;cursor:pointer`);
      b.textContent = 'Picklijsten vrijmaken';
      b.title = 'Alle open picklists: unpick all + containers eraf';
      b.onclick = (e) => { e.preventDefault(); go(b); };
      ac.appendChild(b);
      return true;
    };
    if (!draw()) { let n = 0; const iv = setInterval(() => { if (draw() || ++n > 30) clearInterval(iv); }, 500); }
  }

  /* =======================================================================
   *  PICKLIST PAGE: Unpick all
   * ======================================================================= */
  function picklistPage() {
    const m = PATH.match(/^\/picklists\/(\d+)\/?$/);
    if (!m) return;
    const id = m[1];
    async function go(b) {
      if (b.disabled) return;
      b.disabled = true; b.textContent = 'Unpicking…';
      try {
        const n = await unpick(id);
        if (!n) { toast('Niks gepickt op deze picklijst'); b.disabled = false; b.textContent = 'Unpick all'; return; }
        location.reload();
      } catch (e) {
        console.error(e);
        toast('Unpick mislukt · ' + (e && e.message || e));
        b.disabled = false; b.textContent = 'Unpick all';
      }
    }
    const draw = () => {
      if (document.getElementById('pqwh-unpick')) return true;
      const c = document.querySelector('.card-heading-controls .stack') || document.querySelector('.header-actions');
      if (!c) return false;
      const b = document.createElement('button');
      b.type = 'button'; b.id = 'pqwh-unpick'; b.className = 'btn btn-sm';
      b.textContent = 'Unpick all';
      b.onclick = () => go(b);
      c.prepend(b);
      return true;
    };
    if (!draw()) { let n = 0; const iv = setInterval(() => { if (draw() || ++n > 20) clearInterval(iv); }, 500); }
  }

  /* =======================================================================
   *  SHIFT+B: M boxes = open picklists not in a batch, on a container whose name starts with M (carton box)
   *  newest first (last changed = last picked / packed), with Picklijsten vrijmaken for all or one
   * ======================================================================= */
  let pan = null, busy = false, stop = false, data = null;
  function panel() {
    if (pan) { pan.remove(); pan = null; return; }
    addStyle('pqwh-st', `
      #pqwh-pan{position:fixed;inset:5vh 50% auto auto;transform:translateX(50%);width:min(760px,94vw);max-height:90vh;overflow:auto;z-index:2147483600;background:#fff;color:#0f172a;border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,.35);font:14px/1.45 system-ui,sans-serif}
      #pqwh-pan .hd{display:flex;align-items:center;gap:8px;padding:14px 16px;border-bottom:1px solid #e2e8f0;position:sticky;top:0;background:inherit;z-index:1}
      #pqwh-pan h2{margin:0;font-size:18px;flex:1} #pqwh-pan .mut{color:#64748b;font-size:12px}
      #pqwh-pan button,#pqwh-pan select,#pqwh-pan input{font:inherit;padding:5px 10px;border:1px solid #cbd5e1;border-radius:8px;background:#fff;color:inherit;cursor:pointer}
      #pqwh-pan .free{background:${GRAY};border-color:${GRAY};color:#fff;font-weight:700}
      #pqwh-pan .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 16px}
      #pqwh-pan .row{display:flex;align-items:center;gap:10px;padding:9px 16px;border-top:1px solid #f1f5f9}
      #pqwh-pan .row b{font-size:14px} #pqwh-pan .row .sp{flex:1}
      #pqwh-pan .open{background:${GREEN};border-color:${GREEN};color:#fff;font-weight:700;text-decoration:none;padding:5px 12px;border-radius:8px}
      #pqwh-pan .set{padding:10px 16px;background:#f8fafc;display:grid;grid-template-columns:auto 1fr;gap:6px 10px;align-items:center}
      html.pq-dark #pqwh-pan,body.dark #pqwh-pan{background:#161a24;color:#e2e8f0} html.pq-dark #pqwh-pan .set{background:#0f131c}`);
    pan = document.createElement('div');
    pan.id = 'pqwh-pan';
    document.body.appendChild(pan);
    pan.addEventListener('click', onClick);
    pan.addEventListener('change', onChange);
    render();
    if (!data) check();
  }
  const hm = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  const ago = (s) => { const t = Date.parse(String(s || '').replace(' ', 'T')); if (!isFinite(t)) return ''; const m = Math.max(0, Math.round((Date.now() - t) / 60000)); return m < 60 ? `${m} min` : m < 2880 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} dagen`; };
  let prog = '', showSet = false;
  async function render() {
    if (!pan) return;
    const whs = await warehouses().catch(() => []);
    const cur = await whId().catch(() => '');
    const list = data ? data.list : [];
    let h = `<div class="hd"><h2>📦 M dozen <span class="mut">open picklists op een kartonnen doos (M…), niet in een batch · nieuwste eerst</span></h2><button data-a="set" title="Instellingen">⚙</button><button data-a="x">✕</button></div>`;
    if (showSet) h += `<div class="set">
      <span>Warehouse</span><select data-c="wh"><option value="">auto (Barnsteen)</option>${whs.map((w) => `<option value="${w.idwarehouse}"${String(cfg.wh) === String(w.idwarehouse) ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}</select>
      <span>Dayson bij</span><span><input data-c="threshold" type="number" min="1" max="10" value="${cfg.threshold}" style="width:70px"> open picklists of minder (geel)</span>
      <span>Dayson singles bij</span><span><input data-c="singles" type="number" min="1" max="50" value="${cfg.singles}" style="width:70px"> open picklists of minder</span>
      <span>Dayson check tot</span><span><input data-c="maxCheck" type="number" min="5" max="500" value="${cfg.maxCheck}" style="width:70px"> picklists per batch</span>
      <span>Gesloten picklijst</span><span><input data-c="park" type="number" value="${cfg.park}" style="width:130px"> <span class="mut">containers worden hieraan gekoppeld</span></span></div>`;
    const info = busy ? esc(prog) : data ? `gecheckt ${hm(data.at)} · ${esc(data.whName || 'alle warehouses')} · ${data.nOpen} open · ${data.nFree} zonder batch gecheckt` : '';
    h += `<div class="bar">${busy ? '<button data-a="stop">Stop</button>' : `<button data-a="check">${data ? 'Opnieuw checken' : 'Check'}</button>`}<span class="mut">${info}</span><span style="flex:1"></span>
      ${list.length && !busy ? `<button data-a="copy">Kopieer lijst</button><button class="free" data-a="freeall">Picklijsten vrijmaken (${list.length})</button>` : ''}</div>`;
    if (data && data.err) h += `<div class="bar" style="color:#dc2626">⚠ ${esc(data.err)}</div>`;
    if (data && !list.length && !busy) h += '<div class="bar mut">Geen picklists op een M doos buiten een batch.</div>';
    h += list.map((x) => `<div class="row"><div><b>${esc(x.pl.picklistid)} · ${esc(x.boxes.map((c) => c.name).join(', '))}</b><div class="mut">${+(x.pl.totalproducts ?? x.pl.total_products) || 0} stuks${+(x.pl.totalpicked ?? x.pl.total_picked) ? ` · ${x.pl.totalpicked ?? x.pl.total_picked} gepickt` : ''} · laatst bijgewerkt ${ago(x.pl.updated || x.pl.updated_at)} geleden · ${esc(x.pl.deliveryname || '')}</div></div><span class="sp"></span>
      <button class="free" data-a="free1" data-id="${x.pl.idpicklist}">Vrijmaken</button><a class="open" href="/picklists/${x.pl.idpicklist}" target="_blank">Open</a></div>`).join('');
    pan.innerHTML = h;
  }
  async function check() {
    if (busy) return;
    busy = true; stop = false;
    const set = (t) => { prog = t; const el = pan && pan.querySelector('.bar .mut'); if (el) el.textContent = t; };
    set('open picklists…'); render();
    const out = { at: Date.now(), list: [], nOpen: 0, nFree: 0 };
    try {
      const wid = await whId();
      out.whName = ((await warehouses()).find((w) => String(w.idwarehouse) === String(wid)) || {}).name || '';
      const open = (await pages(`/picklists?status=new${wid ? `&idwarehouse=${wid}` : ''}`, (n) => set(`open picklists ${n}…`)))
        .filter((pl) => pl.status === 'new' && (!wid || String(pl.idwarehouse) === String(wid)));
      const free = open.filter((pl) => !pl.idpicklist_batch);
      out.nOpen = open.length; out.nFree = free.length;
      let k = 0;
      await pool(free, 6, async (pl) => {
        if (stop) return;
        try {
          const boxes = (await containersOf(pl.idpicklist)).filter((c) => /^m/i.test(String(c.name || '').trim()));
          if (boxes.length) out.list.push({ pl, boxes });
        } catch (e) { out.err = e.message || String(e); }
        set(`${open.length} open · containers ${++k}/${free.length}…`);
      });
      const t = (pl) => Date.parse(String(pl.updated || pl.updated_at || pl.created || '').replace(' ', 'T')) || 0;
      out.list.sort((a, b) => t(b.pl) - t(a.pl)); // newest first
      if (stop) out.err = 'gestopt, lijst is niet compleet';
    } catch (e) { out.err = e.message || String(e); }
    data = out; busy = false;
    render();
  }
  async function onClick(e) {
    const el = e.target.closest('[data-a]');
    if (!el) return;
    const a = el.dataset.a;
    if (a === 'x') return panel();
    if (a === 'set') { showSet = !showSet; return render(); }
    if (a === 'check') return check();
    if (a === 'stop') { stop = true; return; }
    if (a === 'copy') {
      const txt = data.list.map((x) => `${x.pl.picklistid}\t${x.boxes.map((c) => c.name).join(', ')}\t${ago(x.pl.updated || x.pl.updated_at)}`).join('\n');
      try { await navigator.clipboard.writeText(txt); toast('Lijst gekopieerd'); } catch (_) { toast('Kopiëren lukte niet'); }
      return;
    }
    if (a === 'freeall' || a === 'free1') {
      const items = a === 'freeall' ? data.list : data.list.filter((x) => String(x.pl.idpicklist) === el.dataset.id);
      if (!items.length) return;
      if (!confirm(`${items.length === 1 ? `${items[0].pl.picklistid} vrijmaken` : `${items.length} picklists vrijmaken`}?\n\n• alles wat gepickt is wordt teruggezet (unpick)\n• de M doos gaat eraf`)) return;
      el.disabled = true;
      const r = await freeMany(items.map((x) => ({ id: x.pl.idpicklist, boxes: x.boxes })), (p) => { el.textContent = `⏳ ${p}`; });
      toast(`${r.ok} picklist(s) vrij · ${r.units} stuks teruggezet · ${r.boxes} doos/dozen eraf${r.bad ? ` · ${r.bad} mislukt` : ''}`);
      const done = new Set(items.map((x) => String(x.pl.idpicklist)));
      data.list = data.list.filter((x) => !done.has(String(x.pl.idpicklist)));
      render();
    }
  }
  function onChange(e) {
    const k = e.target.dataset.c;
    if (!k) return;
    cfg[k] = k === 'wh' ? e.target.value : +e.target.value || DEF[k];
    saveCfg();
    if (k === 'wh') { data = null; render(); check(); }
  }
  // Shift+B = M boxes panel. A barcode scanner types fast (pb#10078515 = a batch scan): a key right before or
  // right after the B means it was a scan, so then nothing opens and the key is NOT swallowed (Picqer needs it)
  let lastKey = 0, pendingB = null;
  document.addEventListener('keydown', (e) => {
    const now = Date.now(), gap = now - lastKey;
    lastKey = now;
    if (pendingB) { clearTimeout(pendingB); pendingB = null; } // another key came quickly: it was a scan
    if (!e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.code !== 'KeyB' || e.repeat) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
    if (gap < 300) return; // a key just before: part of a scan
    pendingB = setTimeout(() => { pendingB = null; if (Date.now() - lastKey >= 250) panel(); }, 300);
  }, true);

  const safe = (n, f) => { try { f(); } catch (e) { console.error('[warehouse tools]', n, e); } };
  safe('batches', batchesList);
  safe('batch', batchPage);
  safe('picklist', picklistPage);
})();
