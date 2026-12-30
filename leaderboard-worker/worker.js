// Picqer Suite · leaderboard middle stop (Cloudflare Worker + 1 Durable Object)
// Every minute (cron) it asks Picqer for the picklists closed in the last 15 min, once for everyone,
// keeps today's stats, the coins and king of the hill in a Durable Object, and every PC reads from here.
// Hands out user ids and numbers only (no names): every PC turns ids into names with its own Picqer login.
//
// Settings (Worker -> Settings -> Variables and Secrets):
//   PICQER_KEY   secret  the Picqer API key (never in GitHub)
//   PICQER_HOST  text    trl-fulfilment.picqer.com      (from wrangler.jsonc)
//   WAREHOUSE    text    Bunsenstraat                   (from wrangler.jsonc) the main one: shift goal + BE counter
//   WAREHOUSES   text    Bunsenstraat,Barnsteen         (from wrangler.jsonc) every warehouse with a board (name or id, comma separated)
//   PROXIES      text    user ids that never count, comma separated (optional)
//   ADMIN_KEY    secret  lets POST /admin/grant {id, coins} with header X-Admin-Key add or take coins (optional)
import { DurableObject } from 'cloudflare:workers';
import { SKINS, newState, tick, profile, buy, equip, paint, grant, totals, crate, pickTick, pickBoard, chart, openDrop, useItem, tradeOp, tradesFor, buyPass, adminOp, OWNER, shiftReport, reportWhs, fxOp, dailyLogin, errPoints, friendOp, chatSend, chatRead, pairKey, liveDue, liveTick, liveBoard, unboundList, LIVE_ACTIVE_MIN, annFor, annSeen, SHOP_X, PTS_FIRST, PTS_EXTRA, PTS_EXTRA_SINGLE, PTS_MAX, PTS_MULTI } from './game.js';
import { newStudy, studyTick, studyView, studyActive } from './study.js';

const ams = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const amsNow = (t = Date.now()) => ams.format(new Date(t));
const BE_TAG = 'BE Pick-up'; // the Picqer tag the shift leaders' counter counts (open picklists)
// the header pills (team feature beCounter): key, label on the pill, tag name to find in Picqer, fallback tag id
const TAG_PILLS = [{ key: 'be', label: 'BE Pick-up', find: BE_TAG, id: 252185 }, { key: 'eig', label: 'EIGENAAR', find: 'EIGENAAR' }];
const cors = (h = {}) => ({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key', ...h });
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: cors({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }) });
const PROXIES_DEFAULT = '36135,29011,25084,33549,16983'; // 16983 = a machine, not a person

async function picqer(env, path) {
  const host = String(env.PICQER_HOST || '').replace(/\/+$/, '');
  const base = /^https?:\/\//.test(host) ? host : `https://${host}`;
  const r = await fetch(`${base}/api/v1${path}`, {
    headers: { Authorization: 'Basic ' + btoa(`${String(env.PICQER_KEY || '').trim()}:`), Accept: 'application/json', 'User-Agent': 'SABR Picqer Suite leaderboard' },
  });
  if (!r.ok) { const e = new Error(`Picqer HTTP ${r.status}`); e.status = r.status; throw e; }
  return r.json();
}
// warehouses: names → Picqer ids (asked once per 6 h). A name matches the exact name, else a name that contains it.
let whCache = null;
async function whAll(env) {
  if (whCache && Date.now() - whCache.at < 6 * 3600000) return whCache;
  const list = (await picqer(env, '/warehouses')) || [];
  const nm = (w) => String(w.name).trim().toLowerCase();
  const find = (x) => { const k = String(x || '').trim().toLowerCase(); return !k ? null : list.find((w) => String(w.idwarehouse) === k) || list.find((w) => nm(w) === k) || list.find((w) => nm(w).includes(k)) || null; };
  const asW = (w) => (w ? { id: String(w.idwarehouse), name: String(w.name).trim() } : null);
  const main = asW(find(env.WAREHOUSE));
  const want = String(env.WAREHOUSES || [env.WAREHOUSE, 'Barnsteen'].filter(Boolean).join(',')).split(',').map((x) => x.trim()).filter(Boolean);
  const whs = [];
  const missing = [];
  for (const x of want) { const w = asW(find(x)); if (!w) missing.push(x); else if (!whs.find((y) => y.id === w.id)) whs.push(w); }
  if (main && !whs.find((y) => y.id === main.id)) whs.unshift(main);
  whCache = { at: Date.now(), main, whs, missing };
  return whCache;
}
// the main warehouse (shift goal, BE counter) · null = no filter
async function warehouse(env) { return (await whAll(env)).main; }
// every warehouse with a board · [null] = no filter at all (nothing configured / found)
async function warehouses(env) { const w = await whAll(env); return w.whs.length ? w.whs : [w.main || null]; }
// fulfilment customers that count heavier (SHOP_X in game.js, by name): id → multiplier, read at most every 6 h
let shopXc = { at: 0, map: {} };
async function shopX(env) {
  if (Date.now() - shopXc.at < 6 * 3600000) return shopXc.map;
  const map = {};
  try {
    for (let off = 0; off < 2000; off += 100) {
      const page = (await picqer(env, `/fulfilment/customers?offset=${off}`)) || [];
      for (const c of page) { const x = SHOP_X[String(c.name || '').trim().toLowerCase()]; if (x) map[String(c.idfulfilment_customer)] = x; }
      if (page.length < 100) break;
    }
    shopXc = { at: Date.now(), map };
  } catch (_) { shopXc.at = Date.now() - 5.5 * 3600000; } // try again in 30 min
  return shopXc.map;
}
const plProducts = (p) => (p.products || []).map((x) => ({ productcode: x.productcode, has_parts: !!x.has_parts, amount: +x.amount || 1 }));
async function closedRows(env, min, from = null) {
  const sx = await shopX(env);
  const since = from || amsNow(Date.now() - min * 60000);
  const ws = await warehouses(env), rows = [];
  for (const w of ws) {
    for (let off = 0; off < 5000; off += 100) {
      const page = await picqer(env, `/picklists?status=closed&closed_after=${encodeURIComponent(since)}${w ? `&idwarehouse=${w.id}` : ''}&offset=${off}`);
      // only what the game needs
      rows.push(...page.map((p) => ({ idpicklist: p.idpicklist, nr: p.picklistid || '', closed_by_iduser: p.closed_by_iduser, closed_at: p.closed_at, wh: w ? w.id : String(p.idwarehouse || ''), shopX: sx[String(p.idfulfilment_customer)] || 1, products: plProducts(p) })));
      if (page.length < 100) break;
    }
  }
  const main = await warehouse(env);
  return { whs: ws.filter(Boolean), main: main ? main.id : '', wh: main ? main.name : '', rows };
}
// open (all pages) / completed (newest 100) batches of every warehouse, each tagged with its warehouse
async function batchList(env, status) {
  const out = [];
  for (const w of await warehouses(env)) {
    // open: every page (a pile of old / troll batches pushed new ones off page 1 → the study and idle missed them)
    // completed: the newest page is enough
    const list = [];
    for (let off = 0; off < (status === 'open' ? 1500 : 100); off += 100) {
      const page = (await picqer(env, `/picklists/batches?status=${status}${w ? `&idwarehouse=${w.id}` : ''}${off ? `&offset=${off}` : ''}`)) || [];
      list.push(...page);
      if (page.length < 100) break;
    }
    out.push(...list.filter((b) => !w || String(b.idwarehouse) === String(w.id)).map((b) => ({ ...b, wh: w ? w.id : String(b.idwarehouse || '') })));
  }
  return out;
}

const r3 = (x) => Math.round(x * 1000) / 1000;
export class Game extends DurableObject {
  // every state load remembers everyone's coins, so the save after it can write down who got / spent what and why (coin trace)
  async load() {
    const st = (await this.ctx.storage.get('state')) || newState();
    const snap = {};
    for (const [id, a] of Object.entries(st.acct || {})) snap[id] = [+a.coins || 0, +a.spent || 0];
    (this._snaps = this._snaps || new WeakMap()).set(st, snap);
    return st;
  }
  async save(st, cat, note = '') {
    const snap = (this._snaps && this._snaps.get(st)) || null;
    await this.ctx.storage.put('state', st);
    if (!snap) return;
    const now = Date.now();
    for (const [id, a] of Object.entries(st.acct || {})) {
      const [c0, s0] = snap[id] || [0, 0], dIn = r3((+a.coins || 0) - c0), dOut = r3((+a.spent || 0) - s0);
      if (!dIn && !dOut) continue;
      const k = `led:${id}`, L = (await this.ctx.storage.get(k)) || { since: now, open: r3(c0 - s0), tot: {}, log: [] };
      const T = (L.tot[cat] = L.tot[cat] || { in: 0, out: 0, n: 0 });
      // a negative coins change (old style take) counts as out
      if (dIn > 0) T.in = r3(T.in + dIn); else if (dIn < 0) T.out = r3(T.out - dIn);
      if (dOut > 0) T.out = r3(T.out + dOut); else if (dOut < 0) T.in = r3(T.in - dOut);
      T.n++;
      L.log.push([now, cat, r3(dIn - dOut), r3((+a.coins || 0) - (+a.spent || 0)), String(note || '').slice(0, 80)]);
      if (L.log.length > 400) L.log = L.log.slice(-400);
      await this.ctx.storage.put(k, L);
    }
  }
  async ledger(id) { return (await this.ctx.storage.get(`led:${id}`)) || null; }
  // the great reset: coins, skins, colors, crates, items, pass, effects, pity → 0 for everyone (work stats, names,
  // streaks, achievements, friends stay). A full copy is kept first so it can be undone.
  async resetOp(op, b) {
    const list = (await this.ctx.storage.get('backups')) || [];
    if (op === 'backups') return { ok: true, backups: list };
    if (op === 'restore') {
      const key = String(b.key || ''), bk = list.find((x) => x.key === key);
      if (!bk) return { err: 'no such backup' };
      const st = await this.ctx.storage.get(key);
      if (!st) return { err: 'backup is empty' };
      await this.ctx.storage.put('state', st);
      return { ok: true, note: `restored the copy of ${new Date(bk.at).toISOString()}` };
    }
    if (String(b.confirm || '') !== 'RESET') return { err: 'type RESET to confirm' };
    const st = await this.load(), now = Date.now(), key = `backup:${now}`;
    await this.ctx.storage.put(key, st);
    list.unshift({ key, at: now, people: Object.keys(st.acct).length });
    for (const old of list.splice(5)) await this.ctx.storage.delete(old.key); // keep the last 5 copies
    await this.ctx.storage.put('backups', list);
    let n = 0;
    for (const a of Object.values(st.acct)) {
      n++;
      Object.assign(a, { coins: 0, spent: 0, owned: [], skin: null, color: null, inv: [], stolen: null, fx: null, fxOwned: [], pass: null,
        boostUntil: 0, skinOffUntil: 0, shieldUntil: 0, frozenUntil: 0, dry: 0, dryAny: 0, cdry: 0, opened: 0, found: 0, crates: 0 });
    }
    st.trades = {};
    (st.log = st.log || []).push({ at: now, what: `admin RESET: coins, skins, crates, items, pass of ${n} people → 0 (copy ${key})` });
    await this.ctx.storage.put('state', st);
    // the coin trace starts over too
    const keys = await this.ctx.storage.list({ prefix: 'led:' });
    const ks = [...keys.keys()];
    for (let i = 0; i < ks.length; i += 100) await this.ctx.storage.delete(ks.slice(i, i + 100));
    await this.adminDiscord(st, [st.log[st.log.length - 1]]).catch(() => {});
    return { ok: true, note: `reset ${n} people · copy saved (${key})`, backups: list };
  }
  async tick(rows, wh, proxies, whs = [], main = '') {
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const board = tick(st, rows, { now: Date.now(), min: 15, today: amsNow().slice(0, 10), proxies, wh, whs, main, rnd });
    await this.save(st, 'packing', 'closed picklists · quests · streak · king · drops');
    await this.ensureAlarm();
    return board;
  }
  // packing: closed picklists of the last 15 min (every warehouse) → boards, coins, king
  async packRound() { const r = await this.closedInc(15); return this.tick(r.rows, r.wh, proxiesOf(this.env), r.whs, r.main); }
  // closed picklists of the last 15 min without asking the same ones every 15 s: keep them here and only ask what closed since
  // the last look (90 s overlap). Everything again every 10 min, or when this instance just woke up.
  async closedInc(min) {
    const now = Date.now(), since = amsNow(now - min * 60000), c = this._closed;
    const full = !c || now - c.full > 10 * 60000 || now - c.at > 60000;
    const r = await closedRows(this.env, min, full ? null : amsNow(c.at - 90000));
    const map = full ? new Map() : c.map;
    for (const p of r.rows) map.set(String(p.idpicklist), p);
    for (const [k, p] of map) if (String(p.closed_at || '') < since) map.delete(k);
    this._closed = { at: now, full: full ? now : c.full, map };
    return { ...r, rows: [...map.values()] };
  }
  async board() { return (await this.load()).board; }
  // what someone packed in the last 15 min, picklist by picklist (click on a name in the leaderboard)
  async packed(id, wh) {
    const st = await this.load(), P = st.plist || { at: 0, by: {} };
    const key = Object.keys(P.by).find((k) => k === `${wh}|${id}`) || Object.keys(P.by).find((k) => k.endsWith(`|${id}`));
    const rows = (key && P.by[key]) || [];
    return { at: P.at, id: String(id), wh: key ? key.split('|')[0] : String(wh), secPerPt: P.spp ? P.spp[key ? key.split('|')[0] : wh] || null : null,
      norm: { first: PTS_FIRST, extra: PTS_EXTRA, extraSingle: PTS_EXTRA_SINGLE, multi: PTS_MULTI, max: isFinite(PTS_MAX) ? PTS_MAX : null }, rows: rows.map(([pl, nr, at, units, codes, x, pts, kind]) => ({ pl, nr, at, units, codes, x, pts, kind })) };
  }
  async boardAll() {
    const st = await this.load(), b = st.board;
    if (!b) return b;
    const today = amsNow().slice(0, 10), packed = ((st.hours[today] || {}).packed) || Array(24).fill(0);
    const oc = st.goal && st.goal.target ? (await this.ctx.storage.get('openCount')) || null : null;
    let goal = null;
    if (st.goal && st.goal.target) {
      // start = the count typed in Shift+9, else the first count at / after the start time (else the first one we have)
      const ss = oc && oc.day === today ? oc.samples : [];
      const fromAt = Date.parse(`${today}T${st.goal.from || '18:00'}:00`) - 3600000; // Amsterdam (winter) → UTC, close enough for picking a sample
      const first = ss.find((x) => x.at >= fromAt) || null;
      goal = { ...st.goal, open: oc ? oc.n : null, openAt: oc ? oc.at : null, start: st.goal.start || (first ? first.n : null), startAuto: !st.goal.start, samples: ss.slice(-40), wh: String(st.mainWh || ''), whName: ((st.whNames || {})[st.mainWh] || '') };
    }
    return { ...b, picks: await this.picks(), flags: st.flags || {}, goal };
  }
  // picking: which completed batches are new (not counted yet)
  async newBatchIds(ids) { const st = await this.load(); const seen = new Set(st.pseen || []); return ids.filter((x) => !seen.has(String(x))); }
  async markBatches(ids) { const st = await this.load(); st.pseen = (st.pseen || []).concat(ids.map(String)).slice(-600); await this.ctx.storage.put('state', st); }
  async pickTick(batches, proxies) {
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const b = pickTick(st, batches, { now: Date.now(), today: amsNow().slice(0, 10), proxies, main: st.mainWh || '', rnd });
    await this.save(st, 'picking', 'pick points · batch drops');
    return b;
  }
  // picks = completed batches today (points, coins) + live picking (last 15 min, idle) per person
  async picks() {
    const now = Date.now(), st = await this.load();
    const b = pickBoard(st, now, amsNow().slice(0, 10));
    const live = liveBoard(await this.ctx.storage.get('live'), now);
    const ids = new Set([...b.people.map((p) => p.id), ...Object.keys(live)]);
    const zero = { batches: 0, locations: 0, items: 0, points: 0, hour: 0 };
    const main = String(st.mainWh || '');
    // where are they now: live picking first (where they collected last), else today's batches
    const all = [...ids].map((id) => { const r = { ...zero, ...(b.people.find((p) => p.id === id) || { id }), live: live[id] || null }; r.wh = (r.live && r.live.wh) || r.wh || main; return r; });
    b.all = all;
    b.people = all.filter((r) => !main || r.wh === main); // older scripts: the main warehouse only
    b.whs = Object.entries(st.whNames || {}).map(([id, name]) => ({ id, name }));
    b.activeMin = LIVE_ACTIVE_MIN;
    return b;
  }
  // every 15 s (own alarm, the cron is only a backup): packing board + coins, completed batches, live picking
  async ensureAlarm() { if (!(await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(Date.now() + 3000); }
  async alarm() {
    const t0 = Date.now();
    try { await this.cycle(); await this.ctx.storage.delete('liveErr'); } catch (e) { console.log('cycle', e.message); await this.ctx.storage.put('liveErr', { at: Date.now(), err: String(e.message || e) }); }
    // batch study: look at the followed batches again every 5 s between the 15 s cycles (max 8 batches → ≤ 64 extra Picqer calls a min)
    try { await this.studyQuick(t0); } catch (e) { console.log('study quick', e.message); }
    await this.ctx.storage.setAlarm(Math.max(Date.now() + 3000, t0 + 15000));
  }
  async studyQuick(t0) {
    for (const at of [t0 + 5000, t0 + 10000]) {
      const S = await this.studyLoad(false);
      // only batches that changed in the last 2 min (a picker on a break or not started yet = the 15 s cycle is enough)
      const sec = Math.round(Date.now() / 1000);
      const ids = studyActive(S).filter((id) => sec - ((S.b[id] && (S.b[id].chg || S.b[id].seen)) || 0) <= 120).slice(0, 8);
      if (!S || !S.on || !ids.length) return;
      if (Date.now() > at + 2500) continue; // the cycle took too long: skip this one
      await new Promise((r) => setTimeout(r, Math.max(0, at - Date.now())));
      const now = Date.now();
      const det = (await Promise.all(ids.map((id) => picqer(this.env, `/picklists/batches/${id}`).catch(() => null)))).filter(Boolean);
      const S2 = await this.studyLoad(false); // fresh: the cycle may have changed it meanwhile
      if (!S2 || !S2.on) return;
      await this.studySave(studyTick(S2, ids.map((id) => ({ idpicklist_batch: id })), det, { now, quick: true }), true);
    }
  }
  async cycle() {
    const env = this.env;
    try { await this.packRound(); } catch (e) { console.log('pack', e.message); }
    try { await this.picksDone(); } catch (e) { console.log('picks', e.message); }
    await this.live();
    try { await this.report(); } catch (e) { console.log('report', e.message); }
    try { await this.openCount(); } catch (e) { console.log('open count', e.message); }
    try { await this.beCount(); } catch (e) { console.log('be count', e.message); }
  }
  // BE Pick-up: open picklists with that tag, every cycle (15 s) from 06:00 until 23:00 (Amsterdam), for the shift leaders' counter
  // header pills for the shift leaders (06:00-23:00, main warehouse): open picklists per tag. Only reads Picqer.
  // id = the Picqer tag id for the link (filter_tags_in), found by name in /tags (6 h), the BE id as a fallback
  async tagIds() {
    if (this._tags && Date.now() - this._tags.at < 6 * 3600000) return this._tags.list;
    const all = [];
    for (let off = 0; off < 2000; off += 100) { const page = (await picqer(this.env, `/tags?offset=${off}`)) || []; all.push(...page); if (page.length < 100) break; }
    const list = TAG_PILLS.map((t) => {
      const k = t.find.toLowerCase(), hit = all.find((x) => String(x.title || '').trim().toLowerCase() === k) || all.find((x) => String(x.title || '').toLowerCase().includes(k));
      return { ...t, title: hit ? String(hit.title).trim() : t.find, id: hit ? hit.idtag : t.id || null };
    });
    this._tags = { at: Date.now(), list };
    return list;
  }
  async beCount() {
    const hm = amsNow().slice(11, 16);
    if (hm >= '23:00' || hm < '06:00') return;
    const w = await warehouse(this.env);
    const o = (await this.ctx.storage.get('beCount')) || {};
    const now = Date.now(), day = amsNow().slice(0, 10);
    if (o.at && o.day === day && now - o.at < 28000) return; // header pills: every 30 s
    const tags = await this.tagIds().catch(() => TAG_PILLS.map((t) => ({ ...t, title: t.find, id: t.id || null })));
    if (o.day !== day) { o.day = day; o.peak = 0; o.tags = {}; }
    o.tags = o.tags || {};
    for (const t of tags) {
      let n = 0;
      for (let off = 0; off < 5000; off += 100) {
        const page = (await picqer(this.env, `/picklists?status=new&tag=${encodeURIComponent(t.title)}${w ? `&idwarehouse=${w.id}` : ''}&offset=${off}`)) || [];
        n += page.filter((p) => p.status === 'new').length;
        if (page.length < 100) break;
      }
      const x = (o.tags[t.key] = o.tags[t.key] || {});
      x.prev = x.n == null ? n : x.n; x.n = n; x.peak = Math.max(x.peak || 0, n); x.id = t.id; x.label = t.label;
      if (t.key === 'be') { o.prev = o.n == null ? n : o.n; o.n = n; o.peak = Math.max(o.peak || 0, n); } // older scripts read these
    }
    o.at = now;
    await this.ctx.storage.put('beCount', o);
  }
  // shift leaders: batches with pick progress but unbound picklists (from the live loop, nothing extra asked from Picqer)
  async shift() {
    const L = await this.ctx.storage.get('live');
    const list = unboundList(L);
    if (!list.length) return { ub: [] };
    const nm = await this.userNames().catch(() => ({}));
    const wn = Object.fromEntries((await warehouses(this.env).catch(() => [])).filter(Boolean).map((w) => [w.id, w.name]));
    return { ub: list.map((x) => ({ ...x, name: nm[x.who] || `#${x.who}`, whName: wn[x.wh] || '' })) };
  }
  async be() {
    const o = (await this.ctx.storage.get('beCount')) || null;
    if (!o || Date.now() - o.at >= 5 * 60000) return { n: null };
    const tags = TAG_PILLS.map((t) => ({ key: t.key, label: t.label, ...((o.tags || {})[t.key] || {}) })).filter((t) => t.n != null);
    return { n: o.n, prev: o.prev, peak: o.peak, at: o.at, tags };
  }
  // completed batches → pick points + coins (new ones only, max 15 details per round)
  // shift goal = how many picklists may still be open at the end time: count the open ones every 3 min (only with a goal)
  async openCount() {
    const st = await this.load();
    if (!st.goal || !st.goal.target) return;
    const o = (await this.ctx.storage.get('openCount')) || { samples: [] };
    if (o.at && Date.now() - o.at < 3 * 60000) return;
    const w = await warehouse(this.env);
    let n = 0;
    for (let off = 0; off < 20000; off += 100) {
      const page = (await picqer(this.env, `/picklists?status=new${w ? `&idwarehouse=${w.id}` : ''}&offset=${off}`)) || [];
      n += page.filter((p) => p.status === 'new').length;
      if (page.length < 100) break;
    }
    const now = Date.now(), day = amsNow().slice(0, 10);
    if (o.day !== day) { o.day = day; o.samples = []; }
    o.samples = (o.samples || []).concat({ at: now, n }).slice(-500); // today, every 3 min
    o.at = now; o.n = n;
    await this.ctx.storage.put('openCount', o);
  }
  async picksDone() {
    const env = this.env;
    if (this._pdAt && Date.now() - this._pdAt < 28000) return; // every 30 s is enough for coins on finished batches
    this._pdAt = Date.now();
    const mine = await batchList(env, 'completed');
    const today = amsNow().slice(0, 10);
    const isNew = new Set((await this.newBatchIds(mine.map((b) => b.idpicklist_batch))).map(String));
    const old = mine.filter((b) => isNew.has(String(b.idpicklist_batch)) && String(b.completed_at || '').slice(0, 10) < today);
    if (old.length) await this.markBatches(old.map((b) => b.idpicklist_batch));
    const todo = mine.filter((b) => isNew.has(String(b.idpicklist_batch)) && String(b.completed_at || '').slice(0, 10) >= today).slice(0, 15);
    if (!todo.length) return;
    const full = (await Promise.all(todo.map((b) => picqer(env, `/picklists/batches/${b.idpicklist_batch}`).then((d) => (d ? { ...d, wh: b.wh } : null)).catch(() => null)))).filter(Boolean);
    await this.pickTick(full, proxiesOf(env));
  }
  // cron (every minute): only makes sure the 15 s loop runs; if it died, do a round now
  async kick() {
    await this.ensureAlarm();
    const st = await this.load();
    if (!st.board || Date.now() - st.board.at > 60000) await this.cycle();
  }
  async live() {
    const env = this.env, now = Date.now();
    const rawOpen = await batchList(env, 'open');
    await this.btTrack(rawOpen, now).catch((e) => console.log('btrack', e.message));
    const open = rawOpen.filter((b) => b.status === 'open' && b.assigned_to);
    const openSet = new Set(open.map((b) => String(b.idpicklist_batch)));
    // batch study: the followed batches are read every cycle (15 s), also when they are quiet
    let S = await this.studyLoad(false);
    if (S && S.on && !S.rev1) { // once: the ones marked gone by too few last looks (4.13-4.20) get looked at again
      S = await this.studyLoad(true);
      for (const id of S.order) { const r = S.b[id]; if (r && r.gone && !r.back && r.seen) { r.gone = null; r.miss = 0; delete (S.fin || {})[id]; } }
      S.rev1 = 1; S._migrate = true;
    }
    // first: followed batches that left the open list, read them to see how they ended (done or removed)
    const due = [];
    for (const id of studyActive(S)) if (!openSet.has(id) && due.length < 30) due.push({ idpicklist_batch: id, _left: 1 });
    const dueIds0 = new Set(due.map((b) => String(b.idpicklist_batch)));
    for (const b of liveDue(await this.ctx.storage.get('live'), open, now, 60)) if (!dueIds0.has(String(b.idpicklist_batch)) && due.length < 70) due.push(b);
    const want = new Set(studyActive(S));
    if (S && S.on && S.order.length < S.want) open.forEach((b) => { if (!S.b[String(b.idpicklist_batch)] && !S.skip[String(b.idpicklist_batch)]) want.add(String(b.idpicklist_batch)); });
    const dueIds = new Set(due.map((b) => String(b.idpicklist_batch)));
    open.forEach((b) => { if (want.has(String(b.idpicklist_batch)) && !dueIds.has(String(b.idpicklist_batch)) && due.length < 85) due.push(b); });
    const details = [];
    // 6 at a time: one batch with all its products takes Picqer a few seconds. Rate limited (429): stop for this round
    let limited = false;
    for (let i = 0; i < due.length && !limited; i += 6) {
      const got = await Promise.all(due.slice(i, i + 6).map((b) => picqer(env, `/picklists/batches/${b.idpicklist_batch}`).catch((e) => {
        if (e.status === 429) limited = true;
        if (e.status === 404 && b._left) return { idpicklist_batch: b.idpicklist_batch, _404: true };
        console.log('live batch', b.idpicklist_batch, e.message); return null;
      })));
      details.push(...got.filter(Boolean));
    }
    if (limited) await this.ctx.storage.put('live429', now);
    await this.ctx.storage.put('liveTook', Date.now() - now);
    const L = liveTick(await this.ctx.storage.get('live'), open, details.filter((d) => openSet.has(String(d.idpicklist_batch))), { now, proxies: proxiesOf(env) }); // live board: only open batches
    await this.ctx.storage.put('live', L);
    if (S && S.on) await this.studySave(studyTick(S, open, details, { now, proxies: proxiesOf(this.env) }), true);
  }
  // the study is kept as 1 small key + 1 key per batch (a storage value may be 128 KB at most)
  async studyLoad(all) {
    const S = await this.ctx.storage.get('study');
    if (!S) return null;
    if (S.b && Object.keys(S.b).length) { const old = S.b; S.b = {}; for (const [id, r] of Object.entries(old)) S.b[id] = r; S._migrate = true; }
    S.b = S.b || {};
    const ids = all ? S.order : S.order.filter((id) => !(S.fin || {})[id]);
    for (let i = 0; i < ids.length; i += 100) {
      const got = await this.ctx.storage.get(ids.slice(i, i + 100).map((id) => `stb:${id}`));
      for (const [k, r] of got) S.b[k.slice(4)] = r;
    }
    // finished ones not loaded: stub so studyTick skips them
    for (const id of S.order) if (!S.b[id]) S.b[id] = { id, end: 1 };
    return S;
  }
  async studySave(S, onlyLive) {
    const { b, _migrate, ...meta } = S;
    meta.fin = meta.fin || {};
    const put = {};
    for (const id of S.order) {
      const r = b[id];
      if (!r || (r.end === 1 && !r.seen)) continue; // stub
      if (onlyLive && meta.fin[id] && !_migrate) continue;
      put[`stb:${id}`] = r;
      if (r.end || r.gone) meta.fin[id] = 1;
    }
    const keys = Object.entries(put);
    for (let i = 0; i < keys.length; i += 100) await this.ctx.storage.put(Object.fromEntries(keys.slice(i, i + 100)));
    await this.ctx.storage.put('study', meta);
  }
  // ---------- batch log: every batch from the moment it shows up, who it was given to and every change ----------
  // (Picqer's API has no "made by": that comes from the PCs (/bmade, the suite on the PC that made it) or else
  // the first person it was given to). Kept per day, today + yesterday. Only reads Picqer.
  async btTrack(raw, now) {
    const day = amsNow(now).slice(0, 10), k = `bt:${day}`;
    const T = (await this.ctx.storage.get(k)) || { b: {} };
    const L = (await this.ctx.storage.get('live')) || { b: {} };
    let dirty = false;
    const whoOf = (b) => { const a = b.assigned_to; return a && typeof a === 'object' ? String(a.iduser ?? '') || null : a != null ? String(a) : null; };
    const alerts = [];
    for (const b of raw) {
      const id = String(b.idpicklist_batch), who = whoOf(b);
      let r = T.b[id];
      if (!r) {
        // only batches made today (older ones that are still open are not "new")
        const made = Date.parse(String(b.created_at || '').replace(' ', 'T')) || now;
        if (amsNow(made).slice(0, 10) !== day) continue;
        r = T.b[id] = { nr: String(b.picklist_batchid || id), title: String(b.title || b.display_title || '').slice(0, 60), wh: String(b.idwarehouse || ''), made, seen: now, n: +b.total_picklists || 0, a: [[now, who]] };
        dirty = true;
        continue;
      }
      if (+b.total_picklists && r.n !== +b.total_picklists) { r.n = +b.total_picklists; dirty = true; }
      const last = r.a[r.a.length - 1][1];
      if (last !== who) {
        r.a.push([now, who]); dirty = true;
        if (r.a.length > 20) r.a = r.a.slice(-20);
        // given back without picking anything, soon after getting it
        const got = [...r.a].reverse().find((x, i) => i > 0 && x[1] === last);
        const items = ((L.b || {})[id] || {}).items || 0;
        if (last && !who && !items && got && now - got[0] < 30 * 60000) { r.flag = { by: last, at: now, mins: Math.round((now - got[0]) / 60000) }; alerts.push({ id, r, by: last }); }
      }
    }
    if (dirty) {
      const ids = Object.keys(T.b);
      if (ids.length > 800) for (const id of ids.sort((x, y) => T.b[x].seen - T.b[y].seen).slice(0, ids.length - 800)) delete T.b[id];
      await this.ctx.storage.put(k, T);
    }
    if (alerts.length) {
      const st = await this.load();
      const url = (st.hooks || {}).game || (st.hooks || {}).admin || (st.hooks || {}).log;
      if (url) {
        const nm = await this.userNames().catch(() => ({}));
        await discord(url, alerts.map((x) => `🚩 \`${amsNow(now).slice(11, 16)}\` **${nm[x.by] || '#' + x.by}** gave back batch **${x.r.nr}** (${x.r.title || 'no title'}, ${x.r.n} picklists) after ${x.r.flag.mins} min without picking anything${x.r.by ? ` · made by ${nm[x.r.by] || '#' + x.r.by}` : ''}`).join('\n')).catch(() => {});
      }
    }
  }
  // auto batch, shared over all PCs: on / off + which PC runs it (beat every 30 s) + who it gives batches to.
  // The batches themselves are made by that PC with its own Picqer login; the worker only keeps the state.
  // last pick per person (the live loop sees it within 15 s): auto batch uses it for who is really picking
  // price fixer lock: only products the worker itself just looked up (price ≤ 0.02) may be set, and only to 1, within 5 min
  async supaAllow(idorder, ids) {
    const m = (await this.ctx.storage.get('supaOk')) || {}, now = Date.now();
    for (const k of Object.keys(m)) if (now - m[k] > 300000) delete m[k];
    for (const id of ids) m[`${idorder}|${id}`] = now;
    await this.ctx.storage.put('supaOk', m);
  }
  async supaUse(idorder, id) {
    const m = (await this.ctx.storage.get('supaOk')) || {}, k = `${idorder}|${id}`;
    const ok = m[k] && Date.now() - m[k] <= 300000;
    if (ok) { delete m[k]; await this.ctx.storage.put('supaOk', m); }
    return !!ok;
  }
  async lastPick() { const L = await this.ctx.storage.get('live'); return { now: Date.now(), last: (L && L.last) || {} }; }
  async autoGet() { const s = (await this.ctx.storage.get('auto')) || { on: false }; return { ...s, now: Date.now() }; }
  async autoOp(b) {
    const now = Date.now();
    let s = (await this.ctx.storage.get('auto')) || { on: false, log: [] };
    const nm = String(b.name || '').slice(0, 40), by = String(b.by || ''), pc = String(b.pc || '').slice(0, 24);
    const lg = (t) => { s.log = (s.log || []).concat([[now, t]]).slice(-40); };
    if (b.op === 'on') {
      const c = b.cfg || {};
      const cfg = { wh: String(c.wh || '').slice(0, 20), whName: String(c.whName || '').slice(0, 60), shops: (Array.isArray(c.shops) ? c.shops : []).slice(0, 200).filter((x) => /^\d+$/.test(String(x))).map(Number),
        max: Math.min(200, Math.max(2, +c.max || 15)), be: ['mix', 'no', 'only'].includes(c.be) ? c.be : 'mix' };
      if (!cfg.wh || !cfg.shops.length) return { ok: false, err: 'warehouse + shops needed', state: { ...s, now } };
      s = { on: true, at: now, by, byName: nm, cfg, runner: { pc, name: nm, ts: now }, people: {}, gone: {}, rlog: [], log: s.log || [], paused: s.paused || s.ban || {} };
      lg(`on · ${nm} · ${cfg.whName || cfg.wh}`);
    } else if (b.op === 'pause') { // paused people get no new auto batches until resumed (stays when auto goes off / on)
      const u = String(b.uid || '');
      if (!/^\d+$/.test(u)) return { ok: false, err: 'uid?' };
      s.paused = s.paused || s.ban || {}; delete s.ban;
      if (b.on) { s.paused[u] = { name: String(b.uname || '').slice(0, 60), by: nm, at: now }; lg(`pause ${b.uname || u} · ${nm}`); }
      else if (s.paused[u]) { delete s.paused[u]; lg(`resume ${b.uname || u} · ${nm}`); }
    } else if (b.op === 'off') {
      if (s.on) { s.on = false; s.offAt = now; s.offBy = by; s.offName = nm; lg(`off · ${nm}`); }
    } else if (b.op === 'claim') { // "Take over": this PC runs it from now on, and keeps it (others only take it after 5 min silence)
      if (!s.on) return { ok: false, err: 'auto is off', state: { ...s, now } };
      if (!pc) return { ok: false, err: 'pc?' };
      if (!s.runner || s.runner.pc !== pc) lg(`taken over by ${nm} (button)`);
      s.runner = { pc, name: nm, ts: now };
      s.pin = pc;
    } else if (b.op === 'beat') {
      if (!s.on || (b.at && +b.at !== s.at)) return { ok: false, state: { ...s, now } };
      const hold = s.pin && s.runner && s.pin === s.runner.pc ? 300000 : 90000; // a PC that took it over keeps it longer
      if (s.runner && s.runner.pc !== pc && now - s.runner.ts < hold) return { ok: false, state: { ...s, now } }; // another PC runs it
      if (s.runner && s.runner.pc !== pc) lg(`taken over by ${nm}'s PC`);
      s.runner = { pc, name: nm, ts: now };
      if (b.people && typeof b.people === 'object') s.people = b.people;
      if (b.gone && typeof b.gone === 'object') s.gone = b.gone;
      if (Array.isArray(b.log)) s.rlog = b.log.slice(-15);
      if (JSON.stringify(s).length > 60000) { s.rlog = []; s.gone = {}; }
    } else return { ok: false, err: 'op?' };
    await this.ctx.storage.put('auto', s);
    return { ok: true, state: { ...s, now } };
  }
  // a PC says: I made this batch / I (un)assigned it
  async btReport(id, by, how) {
    const day = amsNow().slice(0, 10), k = `bt:${day}`, T = (await this.ctx.storage.get(k)) || { b: {} };
    const now = Date.now();
    const r = T.b[String(id)] = T.b[String(id)] || { nr: String(id), title: '', wh: '', made: now, seen: now, n: 0, a: [] };
    if (how === 'made' && !r.by) r.by = String(by);
    (r.ev = r.ev || []).push([now, String(by), String(how).slice(0, 12)]);
    if (r.ev.length > 20) r.ev = r.ev.slice(-20);
    await this.ctx.storage.put(k, T);
    return { ok: true };
  }
  async btView() {
    const today = amsNow().slice(0, 10), y = amsNow(Date.now() - 86400000).slice(0, 10);
    const [A, B] = [await this.ctx.storage.get(`bt:${today}`), await this.ctx.storage.get(`bt:${y}`)];
    const nm = await this.userNames().catch(() => ({}));
    const wn = Object.fromEntries((await warehouses(this.env).catch(() => [])).filter(Boolean).map((w) => [w.id, w.name]));
    const rows = [];
    for (const T of [A, B]) for (const [id, r] of Object.entries((T && T.b) || {})) {
      const first = (r.a.find((x) => x[1]) || [])[1] || null;
      rows.push({ id, ...r, whName: wn[r.wh] || '', made_by: r.by || null, made_byName: r.by ? nm[r.by] || '#' + r.by : null, first, firstName: first ? nm[first] || '#' + first : null,
        a: r.a.map(([t, u]) => [t, u, u ? nm[u] || '#' + u : null]), ev: (r.ev || []).map(([t, u, h]) => [t, u, nm[u] || '#' + u, h]), flagName: r.flag ? nm[r.flag.by] || '#' + r.flag.by : null });
    }
    rows.sort((a, b) => b.made - a.made);
    return { rows: rows.slice(0, 600) };
  }
  // batch study (Shift+9 starts it, shift leaders look at it): only reads Picqer
  async study() {
    const S = await this.studyLoad(true);
    const nm = await this.userNames().catch(() => ({}));
    const wn = Object.fromEntries((await warehouses(this.env).catch(() => [])).filter(Boolean).map((w) => [w.id, w.name]));
    return studyView(S, nm, wn);
  }
  async studyAdmin(b) {
    const s = b.study || {};
    let S = await this.studyLoad(true);
    if (s.start || s.clear) { const old = await this.ctx.storage.get('study'); if (old) for (let i = 0; i < old.order.length; i += 100) await this.ctx.storage.delete(old.order.slice(i, i + 100).map((id) => `stb:${id}`)); }
    if (s.start) S = newStudy(s.want, s.wh, Date.now());
    else if (s.stop && S) { S.on = false; S.ended = S.ended || Math.round(Date.now() / 1000); }
    else if (s.resume && S) { S.on = true; S.ended = null; if (s.want) S.want = Math.max(S.order.length, Math.min(200, +s.want)); }
    else if (s.clear) { await this.ctx.storage.delete('study'); return { ok: true, study: await this.study() }; }
    if (S) await this.studySave(S, false);
    return { ok: true, study: await this.study() };
  }
  async chart(date, wh) { return chart(await this.load(), date, wh); }
  async inv(kind, id, uid, target) {
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const res = kind === 'open' ? openDrop(st, id, uid, Date.now(), rnd) : useItem(st, id, uid, target, Date.now());
    if (res.ok) await this.save(st, kind === 'open' ? 'crate open' : 'item', kind === 'open' ? res.tier : '');
    return { ...res, profile: profile(st, id, amsNow().slice(0, 10)) };
  }
  // open up to 10 crates in one go (one save)
  async openMany(id, uids) {
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const now = Date.now(), all = [];
    for (const uid of [...new Set(uids)].slice(0, 10)) { const r = openDrop(st, id, uid, now, rnd); if (r.ok) all.push({ uid, tier: r.tier, got: r.got }); }
    if (all.length) await this.save(st, 'crate open', `${all.length} at once`);
    return all.length ? { ok: true, all, profile: profile(st, id, amsNow().slice(0, 10)) } : { err: 'no such crates', profile: profile(st, id, amsNow().slice(0, 10)) };
  }
  // trade PIN: set once (first trade), asked when you send / accept a trade and when you say OK. 5 wrong = 15 min locked
  async pinCheck(id, b) {
    const k = `pin:${id}`, P = await this.ctx.storage.get(k);
    const hash = async (salt, pin) => {
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 60000 }, key, 256);
      return [...new Uint8Array(bits)].map((x) => x.toString(16).padStart(2, '0')).join('');
    };
    const pin = String(b.pin || '');
    if (!P) {
      if (!b.pinNew) return { needPin: 'set', err: 'make a trade PIN first' };
      if (!/^\d{4,6}$/.test(String(b.pinNew))) return { needPin: 'set', err: 'PIN = 4 to 6 numbers' };
      const salt = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
      await this.ctx.storage.put(k, { salt, hash: await hash(salt, b.pinNew), at: Date.now(), fails: 0, lock: 0 });
      return { ok: true };
    }
    if (P.lock > Date.now()) return { needPin: 'enter', err: `too many wrong PINs · try again in ${Math.ceil((P.lock - Date.now()) / 60000)} min` };
    if (!pin) return { needPin: 'enter', err: 'trade PIN needed' };
    if ((await hash(P.salt, pin)) !== P.hash) {
      P.fails = (P.fails || 0) + 1;
      if (P.fails >= 5) { P.lock = Date.now() + 15 * 60000; P.fails = 0; }
      await this.ctx.storage.put(k, P);
      return { needPin: 'enter', err: P.lock > Date.now() ? 'wrong PIN · locked for 15 min' : `wrong PIN · ${5 - P.fails} tries left` };
    }
    if (P.fails) { P.fails = 0; await this.ctx.storage.put(k, P); }
    return { ok: true };
  }
  async trade(id, op, b) {
    if (['request', 'accept', 'ok'].includes(op)) {
      const pc = await this.pinCheck(String(id), b);
      if (!pc.ok) return { ...pc, trades: tradesFor(await this.load(), String(id), Date.now()) };
    }
    const st = await this.load();
    const before = new Set(Object.values(st.trades || {}).filter((t) => t.status === 'done').map((t) => t.id));
    const res = tradeOp(st, id, op, b, Date.now());
    await this.save(st, 'trade', op);
    // finished trades → Discord (game webhook, else admin, else logs)
    const done = Object.values(st.trades || {}).filter((t) => t.status === 'done' && !before.has(t.id));
    if (done.length) await this.gameDiscord(done.map((t) => ({ kind: 'trade', t }))).catch((e) => console.log('trade discord', e.message));
    return { ...res, trades: tradesFor(st, String(id), Date.now()) };
  }
  async pass(id) {
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const res = buyPass(st, id, Date.now(), amsNow().slice(0, 10), rnd);
    if (res.ok) await this.save(st, 'pass');
    return { ...res, profile: profile(st, id, amsNow().slice(0, 10)) };
  }
  async admin(op, target, b) {
    if (op === 'ledger') return { ok: true, ledger: await this.ledger(String(target)), pin: !!(await this.ctx.storage.get(`pin:${target}`)) };
    if (op === 'pinreset') { await this.ctx.storage.delete(`pin:${target}`); return { ok: true, note: 'trade PIN removed · they make a new one at their next trade' }; }
    if (op === 'reset' || op === 'restore' || op === 'backups') return this.resetOp(op, b);
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const logBefore = new Set(st.log || []);
    const res = adminOp(st, op, target, b, Date.now(), amsNow().slice(0, 10), rnd);
    // every new admin line → Discord right away (Admin webhook, else the Logs one)
    const fresh = (st.log || []).filter((x) => !logBefore.has(x) && /^admin/.test(x.what || ''));
    if (res.ok && fresh.length) await this.adminDiscord(st, fresh, op === 'announce' ? b : null).catch((e) => console.log('admin discord', e.message));
    if (res.ok && op !== 'look' && op !== 'log' && op !== 'anns' && !(op === 'flags' && !b.flags) && !(op === 'hooks' && !b.hooks) && !(op === 'goal' && !b.goal)) await this.save(st, 'admin', op);
    if (op === 'hooks' && b.test) {
      const which = b.test === 'report' ? 'report' : b.test === 'admin' ? 'admin' : b.test === 'game' ? 'game' : 'log';
      const url = (st.hooks || {})[which];
      if (!url) return { ...res, err: 'no webhook for that yet' };
      if (which === 'report') {
        const today = amsNow().slice(0, 10), nm = await this.userNames();
        for (const w of reportWhs(st, today)) { const r = await discord(url, shiftReport(st, today, nm, w)); if (!r.ok) return { ...res, err: `Discord said ${r.status}` }; }
        return res;
      }
      const r = await discord(url, which === 'admin' ? '✅ Picqer Suite admin log webhook works' : which === 'game' ? '✅ Picqer Suite game webhook works (trades + spins)' : '✅ Picqer Suite log webhook works');
      return { ...res, ...(r.ok ? {} : { err: `Discord said ${r.status}` }) };
    }
    return { ...res, ...(target && st.acct[target] ? { profile: profile(st, target, amsNow().slice(0, 10)) } : {}) };
  }
  // trades + skin crate spins to Discord as they happen · names read from Picqer (never written)
  async gameDiscord(evs) {
    const st = await this.load();
    const url = (st.hooks || {}).game || (st.hooks || {}).admin || (st.hooks || {}).log;
    if (!url) return;
    const nm = await this.userNames().catch(() => ({}));
    const who = (id) => nm[id] || `#${id}`, t = amsNow().slice(11, 16);
    const skn = (s) => (SKINS.find((x) => x.id === s) || { name: s }).name;
    const side = (o) => { const p = []; if (o.coins) p.push(`${Math.round(o.coins).toLocaleString('nl-NL')} coins`); for (const s of o.skins || []) p.push(skn(s)); if ((o.uids || []).length) p.push(`${o.uids.length} item${o.uids.length > 1 ? 's' : ''}/crate${o.uids.length > 1 ? 's' : ''}`); return p.join(', ') || 'nothing'; };
    const lines = evs.map((e) => {
      if (e.kind === 'trade') { const x = e.t; return `🤝 \`${t}\` **${who(x.from)}** ⇄ **${who(x.to)}** · ${who(x.from)} gave ${side(x.offer[x.from] || {})} · ${who(x.to)} gave ${side(x.offer[x.to] || {})}`; }
      const r = e.res;
      return `🎰 \`${t}\` **${who(e.id)}** spun the skin crate → **${skn(r.won)}**${r.dup ? ` (dupe, +${Math.round(r.back).toLocaleString('nl-NL')} coins back)` : ''}${r.pity ? ' · pity' : ''}`;
    });
    await discord(url, lines.join('\n'));
  }
  // Shift+9 actions to Discord as they happen · ids → names (read from Picqer, never written)
  async adminDiscord(st, lines, ann) {
    const url = (st.hooks || {}).admin || (st.hooks || {}).log;
    if (!url) return;
    const nm = await this.userNames().catch(() => ({}));
    const t = amsNow().slice(11, 16);
    const txt = lines.map((x) => `🛠️ \`${t}\` ${String(x.what).replace(/^admin:\s*/, '').replace(/→ (\d+)$/, (m, id) => '→ ' + (nm[id] || '#' + id))}`).join('\n');
    const extra = ann && ann.text ? `\n> ${String(ann.text).slice(0, 500).replace(/\n/g, '\n> ')}` : '';
    await discord(url, txt + extra);
  }
  // names for the report (Picqer users, kept 12 h)
  async userNames() {
    const c = await this.ctx.storage.get('names');
    if (c && Date.now() - c.at < 12 * 3600000) return c.map;
    const map = {};
    for (let off = 0; off < 3000; off += 100) {
      const page = (await picqer(this.env, `/users?offset=${off}`).catch(() => [])) || [];
      for (const u of page) map[u.iduser] = [u.firstname, u.lastname].filter(Boolean).join(' ') || u.username || `#${u.iduser}`;
      if (page.length < 100) break;
    }
    await this.ctx.storage.put('names', { at: Date.now(), map });
    return map;
  }
  // a PC had a slow page / crash: its last log lines to Discord (max 1 per person per 5 min)
  async diag(id, name, ver, lines) {
    const st = await this.load(), url = (st.hooks || {}).log;
    if (!url) return { ok: false, err: 'no log webhook' };
    const last = (await this.ctx.storage.get('diagAt')) || {};
    if (Date.now() - (last[id] || 0) < 5 * 60000) return { ok: true, skipped: true };
    last[id] = Date.now();
    await this.ctx.storage.put('diagAt', last);
    const body = String(lines || '').slice(-1700);
    await discord(url, `🐢 **${String(name || '#' + id).slice(0, 60)}** · ${String(ver).slice(0, 10)}\n\`\`\`\n${body}\n\`\`\``);
    return { ok: true };
  }
  // end of shift report once a day at hooks.reportAt (Amsterdam time)
  async report() {
    const st = await this.load(), h = st.hooks || {};
    if (!h.report) return;
    const now = amsNow(), today = now.slice(0, 10), hm = now.slice(11, 16);
    if (st.reportDay === today || hm < (h.reportAt || '22:30')) return;
    st.reportDay = today;
    await this.ctx.storage.put('state', st);
    const nm = await this.userNames();
    for (const w of reportWhs(st, today)) await discord(h.report, shiftReport(st, today, nm, w)); // one per warehouse that worked today
  }
  async trades(id) { return { trades: tradesFor(await this.load(), String(id), Date.now()) }; }
  // announcements (Shift+9): what this person didn't see yet · seen = never again (on any PC)
  async ann(id) { return { ann: annFor(await this.load(), String(id), Date.now()) }; }
  async annSeen(id, aid) { const st = await this.load(); if (annSeen(st, String(id), String(aid), Date.now())) await this.ctx.storage.put('state', st); return { ok: true }; }
  async seenNews(id, at) { const st = await this.load(); const a = st.acct[String(id)]; if (a && a.news) { a.news = a.news.filter((x) => x.at > at); await this.ctx.storage.put('state', st); } return { ok: true }; }
  // Suite settings per Picqer account (own key each, so the game state stays small)
  async getSettings(id) { return (await this.ctx.storage.get('set:' + id)) || null; }
  async putSettings(id, cfg, at) {
    const cur = await this.ctx.storage.get('set:' + id);
    if (cur && cur.at > at) return { ok: false, err: 'newer settings already saved', ...cur };
    const v = { cfg, at };
    await this.ctx.storage.put('set:' + id, v);
    return { ok: true, at };
  }
  async health() {
    const st = await this.load(), L = (await this.ctx.storage.get('live')) || { b: {}, ev: [] };
    const bs = Object.values(L.b);
    const W = await whAll(this.env).catch((e) => ({ err: e.message }));
    return { stateBytes: JSON.stringify(st).length, accounts: Object.keys(st.acct).length, alarm: await this.ctx.storage.getAlarm(), liveErr: (await this.ctx.storage.get('liveErr')) || null, liveTookMs: (await this.ctx.storage.get('liveTook')) || null,
      warehouses: W.err ? W : { main: W.main, all: W.whs, notFound: W.missing },
      live: { batches: bs.length, lastCheck: bs.length ? Math.max(...bs.map((b) => b.checked)) : null, events: L.ev.length, pickers: Object.keys(L.last || {}).length } };
  }
  async totals() { return { at: Date.now(), people: totals(await this.load()) }; }
  // v = the script version asking (392 = 3.92). The daily login reward starts with 3.92 (older scripts can't show it).
  async profile(id, v = 0) {
    const st = await this.load(), today = amsNow().slice(0, 10), now = Date.now();
    if (v >= 392 && dailyLogin(st, id, today, now, () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296)) await this.save(st, 'daily login');
    return profile(st, id, today, now, v);
  }
  // shipment error: half the points for the packer. Checks in Picqer (read only) that the picklist is real, open, ours, and has the error comment.
  async err(id, plId) {
    const env = this.env;
    const pl = await picqer(env, `/picklists/${plId}`).catch(() => null);
    if (!pl || !pl.idpicklist) return { err: 'no such picklist' };
    if (pl.status === 'closed' || pl.status === 'cancelled') return { err: 'that picklist is closed' };
    const ws = (await warehouses(env)).filter(Boolean), w = ws.find((x) => String(x.id) === String(pl.idwarehouse));
    if (ws.length && !w) return { err: 'not one of our warehouses' };
    const com = await picqer(env, `/picklists/${plId}/comments`).catch(() => null);
    if (!/Verzendfout/i.test(JSON.stringify(com || ''))) return { err: 'no shipment error on that picklist' };
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const res = errPoints(st, id, { idpicklist: pl.idpicklist, nr: pl.picklistid || '', shopX: (await shopX(this.env))[String(pl.idfulfilment_customer)] || 1, products: plProducts(pl) }, { now: Date.now(), today: amsNow().slice(0, 10), wh: w ? w.id : '', proxies: proxiesOf(env), rnd });
    if (res.ok) await this.save(st, 'shipment error', String(plId));
    return res;
  }
  async friend(id, op, to) {
    const st = await this.load();
    const res = friendOp(st, id, op, to);
    if (res.ok) await this.ctx.storage.put('state', st);
    return { ...res, profile: profile(st, id, amsNow().slice(0, 10)) };
  }
  async chatGet(id, other, since) {
    const st = await this.load();
    if (!((st.acct[id] || {}).friends || []).includes(other)) return { err: 'only with friends', msgs: [] };
    const msgs = (await this.ctx.storage.get('chat:' + pairKey(id, other))) || [];
    if (chatRead(st, id, other)) await this.ctx.storage.put('state', st);
    return { msgs: msgs.filter((m) => m.at > since) };
  }
  async chatPost(id, to, text) {
    const st = await this.load(), k = 'chat:' + pairKey(id, to);
    const msgs = (await this.ctx.storage.get(k)) || [];
    const res = chatSend(st, msgs, id, to, text, Date.now());
    if (res.ok) { await this.ctx.storage.put(k, msgs); await this.ctx.storage.put('state', st); }
    return res;
  }
  async change(kind, id, skin) {
    const st = await this.load();
    const rnd = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    const res = kind === 'grant' ? grant(st, id, skin) : kind === 'crate' ? crate(st, id, rnd) : kind === 'buy' ? buy(st, id, skin, amsNow().slice(0, 10)) : kind === 'fx' ? fxOp(st, id, skin) : kind === 'color' ? paint(st, id, skin) : equip(st, id, skin);
    if (res.ok) await this.save(st, kind === 'crate' ? 'skin crate' : kind === 'buy' ? 'shop' : kind, skin || '');
    if (res.ok && kind === 'crate') await this.gameDiscord([{ kind: 'spin', id: String(id), res }]).catch((e) => console.log('spin discord', e.message));
    return { ...res, profile: profile(st, id, amsNow().slice(0, 10), Date.now(), 392) };
  }
}

const game = (env) => env.GAME.get(env.GAME.idFromName('main'));
// send a message to a Discord webhook
async function discord(url, content) {
  try { return await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: String(content).slice(0, 1990), allowed_mentions: { parse: [] } }) }); }
  catch (e) { return { ok: false, status: 0 }; }
}
const proxiesOf = (env) => String(env.PROXIES || PROXIES_DEFAULT).split(',').map((x) => x.trim()).filter(Boolean);
// the board is old (or the first time): a packing round + completed batches right now
async function run(env) {
  const g = game(env);
  // right after a deploy the object can still run the old code (no packRound yet): then the old way
  const board = await g.packRound().catch(async () => { const r = await closedRows(env, 15); return g.tick(r.rows, r.wh, proxiesOf(env)); });
  try { await g.picksDone(); } catch (e) { console.log('picks', e.message); }
  return board;
}

export default {
  async scheduled(_ev, env, ctx) { ctx.waitUntil(game(env).kick()); },
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors() });
    const url = new URL(req.url);
    try {
      if (url.pathname === '/leaderboard') {
        // board + pickers in 1 call (the free plan counts calls); right after a deploy the old object may not know it yet
        let b = await game(env).boardAll().catch(() => game(env).board());
        if (!b || Date.now() - b.at > 3 * 60000) b = await run(env); // cron behind (or first time): do it now
        return json(b.picks ? b : { ...b, picks: await game(env).picks() });
      }
      if (url.pathname === '/totals') return json(await game(env).totals());
      if (url.pathname === '/picks') return json(await game(env).picks());
      if (url.pathname === '/chart') {
        const d = String(url.searchParams.get('date') || '');
        if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ err: 'date needed (YYYY-MM-DD)' }, 400);
        const w = String(url.searchParams.get('wh') || '');
        return json(await game(env).chart(d, /^\d+$/.test(w) ? w : ''));
      }
      if ((url.pathname === '/open' || url.pathname === '/use') && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (url.pathname === '/open' && Array.isArray(b.uids) && /^\d+$/.test(String(b.id || ''))) return json(await game(env).openMany(String(b.id), b.uids.map(String).slice(0, 10)));
        if (!/^\d+$/.test(String(b.id || '')) || !b.uid) return json({ err: 'id and uid needed' }, 400);
        return json(await game(env).inv(url.pathname.slice(1), String(b.id), String(b.uid), b.target ? String(b.target) : null));
      }
      if (url.pathname === '/pass' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || ''))) return json({ err: 'id needed' }, 400);
        return json(await game(env).pass(String(b.id)));
      }
      if (url.pathname === '/trade' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || '')) || !b.op) return json({ err: 'id and op needed' }, 400);
        return json(await game(env).trade(String(b.id), String(b.op), b));
      }
      if (url.pathname === '/diag' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || ''))) return json({ err: 'id needed' }, 400);
        return json(await game(env).diag(String(b.id), b.name, b.ver, b.lines));
      }
      if (url.pathname === '/friend' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || '')) || !b.op) return json({ err: 'id and op needed' }, 400);
        return json(await game(env).friend(String(b.id), String(b.op), String(b.to || '')));
      }
      if (url.pathname === '/chat') {
        if (req.method === 'POST') {
          const b = await req.json().catch(() => ({}));
          if (!/^\d+$/.test(String(b.id || '')) || !/^\d+$/.test(String(b.to || ''))) return json({ err: 'id and to needed' }, 400);
          return json(await game(env).chatPost(String(b.id), String(b.to), String(b.text || '')));
        }
        const id = String(url.searchParams.get('id') || ''), w = String(url.searchParams.get('with') || '');
        if (!/^\d+$/.test(id) || !/^\d+$/.test(w)) return json({ err: 'id and with needed' }, 400);
        return json(await game(env).chatGet(id, w, +url.searchParams.get('since') || 0));
      }
      if (url.pathname === '/trades') {
        const id = String(url.searchParams.get('id') || '');
        if (!/^\d+$/.test(id)) return json({ err: 'id needed' }, 400);
        return json(await game(env).trades(id));
      }
      if (url.pathname === '/seen' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || ''))) return json({ err: 'id needed' }, 400);
        return json(await game(env).seenNews(String(b.id), +b.at || 0));
      }
      if (url.pathname === '/ann') {
        if (req.method === 'POST') {
          const b = await req.json().catch(() => ({}));
          if (!/^\d+$/.test(String(b.id || '')) || !b.aid) return json({ err: 'id and aid needed' }, 400);
          return json(await game(env).annSeen(String(b.id), String(b.aid)));
        }
        const id = String(url.searchParams.get('id') || '');
        if (!/^\d+$/.test(id)) return json({ err: 'id needed' }, 400);
        return json(await game(env).ann(id));
      }
      if (url.pathname === '/health') return json(await game(env).health());
      if (url.pathname === '/settings') {
        const id = String(url.searchParams.get('id') || '');
        if (!/^\d+$/.test(id)) return json({ err: 'id needed' }, 400);
        if (req.method === 'POST') {
          const b = await req.json().catch(() => ({}));
          const text = JSON.stringify(b.cfg || null);
          if (!b.cfg || typeof b.cfg !== 'object' || text.length > 60000) return json({ err: 'bad settings' }, 400);
          return json(await game(env).putSettings(id, b.cfg, +b.at || Date.now()));
        }
        return json((await game(env).getSettings(id)) || { cfg: null, at: 0 });
      }
      if (url.pathname === '/be') return json(await game(env).be());
      if (url.pathname === '/shift') return json(await game(env).shift());
      if (url.pathname === '/study') return json(await game(env).study());
      if (url.pathname === '/blog') return json(await game(env).btView());
      if (url.pathname === '/lastpick') return json(await game(env).lastPick());
      if (url.pathname === '/packed') return json(await game(env).packed(url.searchParams.get('id') || '', url.searchParams.get('wh') || ''));
      if (url.pathname === '/auto') {
        if (req.method !== 'POST') return json(await game(env).autoGet());
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.by || '')) || !b.pc) return json({ err: 'by + pc needed' }, 400);
        return json(await game(env).autoOp(b));
      }
      if (url.pathname === '/bmade' && req.method === 'POST') { const b = await req.json().catch(() => ({})); if (!/^\d+$/.test(String(b.id || '')) || !/^\d+$/.test(String(b.by || ''))) return json({ err: 'id + by needed' }, 400); return json(await game(env).btReport(String(b.id), String(b.by), String(b.how || 'made'))); }
      // price fixer (Sendcloud "Items value must be higher than 0.02"): passes 2 Supabase functions through, nothing else.
      // Key = Cloudflare secret SUPA_KEY (if the functions want one). The worker itself doesn't call Picqer for this.
      if (url.pathname === '/supa' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const fn = String(b.fn || '');
        if (!['get_order_products', 'update_order_product_price'].includes(fn)) return json({ ok: false, err: 'fn?' }, 400);
        const key = String(env.SUPA_KEY || '').trim();
        const h = { 'Content-Type': 'application/json' };
        const body = b.body || {};
        if (fn === 'update_order_product_price') {
          if (+body.price !== 1 || !(await game(env).supaUse(String(body.orderId), String(body.idorder_product)))) return json({ ok: false, status: 403, data: { error: 'not allowed: only price 1, for a product with price 0 that was just looked up' } }, 403);
          b.body = { orderId: +body.orderId, idorder_product: +body.idorder_product, price: 1, environment: 'production' };
        } else b.body = { picklistId: +body.picklistId, environment: 'production' };
        if (key) { h.apikey = key; h.Authorization = `Bearer ${key}`; }
        const r = await fetch(`https://msyytopejdfoqavzspot.supabase.co/functions/v1/${fn}`, { method: 'POST', headers: h, body: JSON.stringify(b.body || {}) });
        const txt = await r.text();
        let data = null; try { data = JSON.parse(txt); } catch (_) { data = { raw: txt.slice(0, 300) }; }
        if (r.ok && fn === 'get_order_products' && data && data.idorder) {
          const low = (data.products || []).filter((p) => (+p.price || 0) <= 0.02).map((p) => String(p.idorder_product));
          if (low.length) await game(env).supaAllow(String(data.idorder), low);
        }
        return json({ ok: r.ok, status: r.status, data }, r.ok ? 200 : 502);
      }
      if (url.pathname === '/err' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || '')) || !/^\d+$/.test(String(b.picklist || ''))) return json({ err: 'id and picklist needed' }, 400);
        return json(await game(env).err(String(b.id), String(b.picklist)));
      }
      if (url.pathname === '/profile') {
        const id = url.searchParams.get('id');
        if (!/^\d+$/.test(id || '')) return json({ err: 'id needed' }, 400);
        const v = Math.round(parseFloat(url.searchParams.get('v') || '0') * 100) || 0; // 3.92 → 392
        return json(await game(env).profile(id, v));
      }
      if ((url.pathname === '/buy' || url.pathname === '/equip' || url.pathname === '/crate' || url.pathname === '/color' || url.pathname === '/fx') && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || ''))) return json({ err: 'id needed' }, 400);
        return json(await game(env).change(url.pathname.slice(1), String(b.id), b.skin ? String(b.skin) : null));
      }
      // owner panel (Shift+9 on Ahmad's account). With ADMIN_KEY set as a secret, that key is needed too.
      if (url.pathname === '/admin' && req.method === 'POST') {
        const b = await req.json().catch(() => ({}));
        const key = String(env.ADMIN_KEY || '').trim();
        if (String(b.by) !== OWNER || (key && req.headers.get('X-Admin-Key') !== key)) return json({ err: 'not allowed' }, 403);
        if (b.op === 'study') return json(await game(env).studyAdmin(b));
        return json(await game(env).admin(String(b.op || ''), String(b.target || ''), b));
      }
      if (url.pathname === '/admin/grant' && req.method === 'POST') {
        const key = String(env.ADMIN_KEY || '').trim();
        if (!key || req.headers.get('X-Admin-Key') !== key) return json({ err: 'not allowed' }, 403);
        const b = await req.json().catch(() => ({}));
        if (!/^\d+$/.test(String(b.id || ''))) return json({ err: 'id needed' }, 400);
        return json(await game(env).change('grant', String(b.id), b.coins));
      }
      return new Response('Picqer Suite leaderboard · /leaderboard · /profile?id=', { headers: cors() });
    } catch (e) {
      return json({ err: e.message }, 502);
    }
  },
};
