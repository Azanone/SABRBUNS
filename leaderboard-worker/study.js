// Batch study: follow the next N batches from the moment someone gets them until everything is picked.
// Only reads Picqer (the batch details the live loop already reads every 15 s).
// Per batch: time to bind (letters + containers), time to the first pick, pick time, pauses, every location and
// when it was done. From that: a realistic target per batch (seconds per stop + per item) and how everyone does against it.
import { NOT_PEOPLE } from './game.js';

const PAUSE = 10 * 60; // a gap of 10+ min between two picks = a pause, not walking
// Picqer times are Amsterdam wall clock ("2026-12-06 13:02:11"): the worker runs in UTC, so take the offset off
const AMS = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const ms = (s) => {
  const str = String(s || '').trim();
  if (!str) return null;
  if (/[zZ]|[+-]\d\d:?\d\d$/.test(str)) { const t = Date.parse(str); return isFinite(t) ? t : null; }
  const u = Date.parse(str.replace(' ', 'T') + 'Z');
  if (!isFinite(u)) return null;
  const off = Date.parse(AMS.format(new Date(u)).replace(' ', 'T') + 'Z') - u; // +1 h winter, +2 h summer
  return u - off;
};
// aisle: hall + aisle for TRL locations ("H1.G02.06" → H1.G02), else letters ("A12-03" → A) or the first number ("12-03-01" → 12)
const aisleOf = (loc) => {
  const L = String(loc || '').trim();
  const h = L.match(/^(H\d+)[.\-\s]+([A-Za-z]*\d+)/i);
  if (h) return `${h[1]}.${h[2]}`.toUpperCase();
  const m = L.match(/^[A-Za-z]+|^\d+/); return m ? m[0].toUpperCase() : '?';
};
const med = (a) => { const s = a.filter((x) => isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const q = (a, p) => { const s = a.filter((x) => isFinite(x)).sort((x, y) => x - y); if (!s.length) return null; const i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); };
const r1 = (x) => (x == null ? null : Math.round(x * 10) / 10);

export function newStudy(want, wh, now) {
  return { on: true, want: Math.max(1, Math.min(200, +want || 50)), wh: wh ? String(wh) : null, started: now, ended: null, b: {}, order: [], skip: {} };
}

function look(d) {
  const locs = {};
  let items = 0, total = 0;
  for (const p of d.products || []) {
    const k = String(p.stock_location || '').trim() || `#${p.idproduct}`;
    const L = (locs[k] = locs[k] || { need: 0, got: 0, skus: 0 });
    L.skus++;
    // picked in the Picqer app counts as amount_picked, in the browser first as amount_collected: take the highest
    for (const x of p.picklists || []) { L.need += +x.amount || 0; L.got += Math.min(Math.max(+x.amount_collected || 0, +x.amount_picked || 0), +x.amount || 0); }
  }
  for (const L of Object.values(locs)) { items += L.got; total += L.need; }
  const pls = (d.picklists || []).filter((p) => p.status !== 'cancelled');
  const openPl = pls.filter((p) => p.status !== 'closed');
  const isB = (p) => !!String(p.alias || '').trim() && !!p.picking_container;
  return { locs, items, total, n: pls.length, anyBound: openPl.some(isB), allBound: openPl.length > 0 && openPl.every(isB) };
}
const whoOf = (b) => { const a = b.assigned_to; return a && typeof a === 'object' ? String(a.iduser ?? '') : a != null ? String(a) : b.assigned_to_iduser != null ? String(b.assigned_to_iduser) : ''; };

// ids the live loop must read every cycle (the ones being followed right now)
export function studyActive(S) {
  if (!S || !S.on) return [];
  return S.order.filter((id) => { const r = S.b[id]; return r && !r.end && !r.gone; });
}

// quick = the 5 s in-between look: only the followed batches, no new ones, nothing marked gone
export function studyTick(S, open, details, { now, proxies = [], quick = false }) {
  if (!S || !S.on) return S;
  const skipWho = new Set([...proxies.map(String), ...NOT_PEOPLE]);
  const det = new Map(details.map((d) => [String(d.idpicklist_batch), d]));
  const openIds = new Set(open.map((b) => String(b.idpicklist_batch)));
  const t = (x) => Math.round(x / 1000); // seconds since the epoch, compact

  // 1) the ones we follow
  for (const id of studyActive(S)) {
    const r = S.b[id];
    const d = det.get(id);
    // not in the open list anymore: the worker read it one last time (d) to see how it ended.
    // still open + still someone on it (the list was just short / slow) = keep following, not gone
    const stillOpen = d && d.status === 'open' && whoOf(d);
    const left = !openIds.has(id) && !stillOpen;
    if (d && d._404) { // Picqer says it doesn't exist anymore: really removed (all its picklists taken out)
      if (r.got >= r.total && r.total > 0) r.end = r.last; else { r.gone = t(now); r.del = 1; }
      continue;
    }
    if (left && !d) { // that last look failed (busy / rate limit): keep trying, ~10 min before giving up
      r.miss = (r.miss || 0) + 1;
      if (r.miss >= 40) { if (r.got >= r.total && r.total > 0) r.end = r.last; else r.gone = t(now); }
      continue;
    }
    r.miss = 0;
    if (!d) continue;
    const s = look(d);
    const sec = t(now);
    if (left) {
      // finished (Picqer closes a batch when everything is picked): done now, the last locations too
      if ((s.total > 0 && s.items >= s.total) || d.status === 'completed') {
        // the end = when Picqer completed it (a slow last look doesn't make the batch slower)
        const ca = ms(d.completed_at), endSec = ca && t(ca) <= sec && t(ca) >= (r.last || r.seen) ? t(ca) : sec;
        for (const [k, L] of Object.entries(s.locs)) { const o = (r.locs[k] = r.locs[k] || [L.need, null, L.skus]); if (o[1] == null) o[1] = endSec; }
        if (!r.first) { r.first = endSec; r.blind = 1; } // never saw a pick: done, but not timed
        if (!r.bound) r.bound = r.first;
        r.got = s.total || r.got; r.total = s.total || r.total; r.end = endSec; r.last = endSec;
      } else if (d.status === 'open' && !whoOf(d)) { // given back (nobody on it): gone after 2 min, someone may take it again
        r.unas = r.unas || sec;
        if (sec - r.unas >= 120) { r.got = s.items; r.gone = sec; r.back = 1; }
      } else { r.got = s.items; r.gone = sec; } // removed / cancelled before it was picked
      continue;
    }
    r.unas = null;
    if (whoOf(d) && whoOf(d) !== r.who) { r.who2 = whoOf(d); } // handed to someone else
    r.last = sec;
    const sig = `${s.items}|${s.anyBound}|${s.allBound}`;
    if (sig !== r.sig) { r.sig = sig; r.chg = sec; } // last change: the 5 s looks stop for quiet batches
    if (s.anyBound && !r.bindStart) r.bindStart = sec;
    if (s.allBound && !r.bound) r.bound = sec;
    if (s.items > 0 && !r.first) { r.first = sec; if (!r.bound) r.bound = sec; } // picking started = binding was done
    r.total = s.total; r.n = s.n;
    for (const [k, L] of Object.entries(s.locs)) {
      const o = (r.locs[k] = r.locs[k] || [L.need, null, L.skus]);
      o[0] = L.need; o[2] = L.skus;
      if (o[1] == null && L.need > 0 && L.got >= L.need) o[1] = sec;
    }
    r.got = s.items;
    if (s.total > 0 && s.items >= s.total) r.end = sec;
  }

  if (quick) return S;
  // 2) new ones: every batch someone gets after the study started (one warehouse). Batches that were already
  // on someone when it started are left out (base), the rest all count, even if picking already began (late)
  // (on someone at the start = only when it was just made and nothing picked yet, like before)
  const base = !S.base && !S.order.length ? new Set(open.map((b) => String(b.idpicklist_batch))) : null;
  S.base = 1;
  for (const b of open) {
    const id = String(b.idpicklist_batch);
    if (S.b[id] || S.skip[id]) continue;
    if (S.order.length >= S.want) break;
    const d = det.get(id);
    if (base && base.has(id)) { // already on someone when the study started: only if just made and nothing picked yet
      const made = ms((d && d.created_at) || b.created_at);
      if (!d || look(d).items > 0 || (made && made < S.started - 2 * 60000)) { S.skip[id] = 1; continue; }
    }
    if (!d) continue;
    const who = whoOf(b);
    if (!who || skipWho.has(who)) { S.skip[id] = 1; continue; }
    if (S.wh && String(b.idwarehouse) !== S.wh) { S.skip[id] = 1; continue; }
    const s = look(d);
    if (!s.total) { S.skip[id] = 1; continue; } // nothing to pick in it
    const sec = t(now), late = s.items > 0; // already picking when first seen: kept, but left out of the timing model
    S.b[id] = {
      id, nr: String(d.picklist_batchid || b.picklist_batchid || id), wh: String(b.idwarehouse || d.idwarehouse || ''), who,
      type: String(d.type || b.type || ''), created: ms(d.created_at || b.created_at) ? t(ms(d.created_at || b.created_at)) : null,
      seen: sec, preBound: s.allBound, bindStart: s.anyBound ? sec : null, bound: s.allBound ? sec : null, first: null, end: null, gone: null, last: sec,
      n: s.n, total: s.total, got: s.items, late: late ? 1 : 0,
      locs: Object.fromEntries(Object.entries(s.locs).map(([k, L]) => [k, [L.need, late && L.need > 0 && L.got >= L.need ? sec : null, L.skus]])),
    };
    if (late) { S.b[id].first = sec; S.b[id].bound = S.b[id].bound || sec; if (s.items >= s.total) S.b[id].end = sec; }
    S.order.push(id);
  }
  // forget skip marks of batches that are no longer open
  for (const id of Object.keys(S.skip)) if (!openIds.has(id)) delete S.skip[id];
  // all N followed and finished → the study stops by itself
  if (S.order.length >= S.want && !studyActive(S).length && !S.ended) { S.ended = t(now); S.on = false; }
  return S;
}

// break times for everyone (Amsterdam): this time never counts, not for bind, first pick, pick or gaps
const BREAKS = [['12:00', '12:30'], ['15:30', '15:45'], ['17:45', '18:00'], ['21:00', '21:30']];
const amsDay = (sec) => AMS.format(new Date(sec * 1000)).slice(0, 10);
// seconds of break time between two moments (unix s)
export function breakSec(a, b) {
  if (a == null || b == null || b <= a) return 0;
  let tot = 0;
  const days = new Set([amsDay(a), amsDay(b)]);
  for (const d of days) for (const [f, u] of BREAKS) {
    const s0 = ms(`${d} ${f}:00`) / 1000, s1 = ms(`${d} ${u}:00`) / 1000;
    tot += Math.max(0, Math.min(b, s1) - Math.max(a, s0));
  }
  return tot;
}
const net = (a, b) => (a == null || b == null ? null : Math.max(0, b - a - breakSec(a, b)));

// one batch → its numbers
function rowOf(r) {
  const locs = Object.entries(r.locs).map(([k, v]) => ({ k, need: v[0], at: v[1], skus: v[2] }));
  const stops = locs.length, items = r.total, skus = locs.reduce((a, l) => a + l.skus, 0);
  const aisles = new Set(locs.map((l) => aisleOf(l.k))).size;
  const done = locs.filter((l) => l.at != null).sort((a, b) => a.at - b.at);
  // gaps between picks (finished locations, 15 s resolution), break time taken out. 10+ min = a pause (not in pick time)
  const gaps = [];
  let pause = 0, maxGap = 0, maxGapAt = null;
  const marks = (r.first != null ? [{ at: r.first, k: null }] : []).concat(done);
  for (let i = 1; i < marks.length; i++) {
    const g = net(marks[i - 1].at, marks[i].at);
    if (g > maxGap) { maxGap = g; maxGapAt = marks[i - 1].at; }
    if (i === 1 && r.first != null) continue; // first pick → first full stop: not a stop-to-stop walk
    if (g >= PAUSE) { pause += g; continue; }
    gaps.push({ g, sw: aisleOf(marks[i].k) !== aisleOf(marks[i - 1].k) });
  }
  const pick = r.end && r.first ? r.end - r.first : null;
  const brk = r.first != null ? breakSec(r.first, r.end || r.last || r.first) : 0; // break time while picking
  // start = when the batch was made (pickers make their own: binding counts from there), else first seen
  const start = r.created && r.created <= r.seen && r.seen - r.created <= 15 * 60 ? r.created : r.seen;
  const active = pick != null ? Math.max(0, pick - brk - pause) : null;
  return {
    id: r.id, nr: r.nr, wh: r.wh, who: r.who, type: r.type, n: r.n, items, stops, skus, aisles,
    state: r.end ? 'done' : r.gone ? (r.back ? 'given back' : r.del ? 'removed' : 'gone') : r.first ? 'picking' : r.bound ? 'bound' : 'waiting', late: !!(r.late || r.blind), who2: r.who2 || null,
    seen: r.seen, first: r.first, preBound: !!r.preBound,
    bind: r.late || r.blind ? null : r.bound != null && !r.preBound ? net(start, Math.max(start, r.bound)) : r.preBound ? 0 : null,
    setup: r.late || r.blind || !r.first ? null : net(start, Math.max(start, r.first)), // made → first pick (cart ready: boxes in, full ones out)
    toFirst: r.first && r.bound ? net(r.bound, Math.max(r.bound, r.first)) : null,
    pick, pause, brk, active, total: r.end ? r.end - r.seen : null,
    maxGap: r.late || r.blind ? null : marks.length > 1 ? maxGap : null, maxGapAt, // longest stretch without a pick (toilet, chat…)
    got: r.got, gaps,
    perStop: active != null && stops ? active / stops : null, perItem: active != null && items ? active / items : null,
  };
}

// least squares: active = a + b*stops + c*items (falls back to seconds per stop alone with few batches)
function fit(rows) {
  const X = rows.map((r) => [1, r.stops, r.items]), y = rows.map((r) => r.active);
  if (rows.length >= 8) {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0];
    X.forEach((x, i) => { for (let a = 0; a < 3; a++) { v[a] += x[a] * y[i]; for (let b = 0; b < 3; b++) A[a][b] += x[a] * x[b]; } });
    for (let a = 0; a < 3; a++) A[a][a] += 1e-6; // tiny ridge
    const sol = solve3(A, v);
    if (sol && sol[1] >= 0 && sol[2] >= 0 && sol[0] >= 0) return { a: sol[0], b: sol[1], c: sol[2], kind: 'fit' };
  }
  const ps = med(rows.map((r) => r.active / Math.max(1, r.stops)));
  return ps == null ? null : { a: 0, b: ps, c: 0, kind: 'per stop' };
}
function solve3(A, v) {
  const M = A.map((row, i) => [...row, v[i]]);
  for (let c = 0; c < 3; c++) {
    let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-9) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < 3; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let k = c; k < 4; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((row, i) => row[3] / M[i][i]);
}

export function studyView(S, names = {}, whNames = {}) {
  if (!S) return { on: false, none: true };
  const rows = S.order.map((id) => rowOf(S.b[id]));
  const done = rows.filter((r) => r.state === 'done' && !r.late && r.active > 0 && r.stops > 0);
  const model = done.length ? fit(done) : null;
  const pred = (r) => (model ? model.a + model.b * r.stops + model.c * r.items : null);
  done.forEach((r) => { r.pred = pred(r); r.ratio = r.pred ? r.active / r.pred : null; });
  // "good" = what the best quarter does: the 25th percentile of actual/predicted
  const good = q(done.map((r) => r.ratio), 0.25), typical = q(done.map((r) => r.ratio), 0.5);
  const target = (r) => (model ? { typical: pred(r) * (typical || 1), good: pred(r) * (good || 1) } : null);
  rows.forEach((r) => { if (r.state !== 'done' && model) r.pred = pred(r); r.target = target(r); r.name = names[r.who] || `#${r.who}`; r.whName = whNames[r.wh] || ''; });
  const allGaps = done.flatMap((r) => r.gaps);
  const people = {};
  for (const r of done) {
    const p = (people[r.who] = people[r.who] || { who: r.who, name: r.name, n: 0, ratios: [], binds: [], perStop: [] });
    p.n++; p.ratios.push(r.ratio); if (r.bind != null && !r.preBound) p.binds.push(r.bind); p.perStop.push(r.perStop);
  }
  const ppl = Object.values(people).map((p) => ({ who: p.who, name: p.name, n: p.n, ratio: r1(med(p.ratios) * 100), bind: med(p.binds), perStop: r1(med(p.perStop)) }))
    .sort((a, b) => (a.ratio ?? 999) - (b.ratio ?? 999));
  const binds = rows.filter((r) => r.bind != null && !r.preBound).map((r) => r.bind);
  rows.forEach((r) => { delete r.gaps; });
  return {
    on: !!S.on, want: S.want, wh: S.wh, whName: S.wh ? whNames[S.wh] || '' : '', started: S.started, ended: S.ended,
    counts: { tracked: rows.length, done: rows.filter((r) => r.state === 'done').length, picking: rows.filter((r) => r.state === 'picking').length, waiting: rows.filter((r) => r.state === 'waiting' || r.state === 'bound').length, gone: rows.filter((r) => r.state === 'gone' || r.state === 'given back' || r.state === 'removed').length, late: rows.filter((r) => r.late).length },
    model: model && { a: r1(model.a), b: r1(model.b), c: r1(model.c), kind: model.kind, good: r1(good), typical: r1(typical) },
    stats: {
      bind: { med: med(binds), p25: q(binds, 0.25), p75: q(binds, 0.75), n: binds.length },
      toFirst: med(done.map((r) => r.toFirst)), setup: med(done.map((r) => r.setup)), setupLong: done.filter((r) => r.setup > 300).length,
      perStop: r1(med(done.map((r) => r.perStop))), perItem: r1(med(done.map((r) => r.perItem))),
      gapSame: r1(med(allGaps.filter((g) => !g.sw).map((g) => g.g))), gapSwitch: r1(med(allGaps.filter((g) => g.sw).map((g) => g.g))),
      pauses: done.filter((r) => r.pause > 0).length,
      bindOk: done.filter((r) => r.bind != null && (r.bind < 120 || (r.bind >= 300 && r.bind <= 540))).length,
      firstOk: done.filter((r) => r.toFirst != null && r.toFirst < 90).length, firstN: done.filter((r) => r.toFirst != null).length,
      bindN: done.filter((r) => r.bind != null).length, gapLong: done.filter((r) => r.maxGap >= 180).length, maxGap: med(done.map((r) => r.maxGap)),
      stops: r1(med(done.map((r) => r.stops))), items: r1(med(done.map((r) => r.items))), active: med(done.map((r) => r.active)),
    },
    people: ppl,
    rows: rows.reverse(),
  };
}
