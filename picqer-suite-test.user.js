// ==UserScript==
// @name         Picqer Suite (TRL) TEST
// @namespace    trl.picqer.suite.test
// @version      4.47
// @description  TEST version: only on the test PC, turn the normal Picqer Suite off there. All TRL Picqer tools in one script: batcher, auto print + next, product colors, picker dashboard, ZAP, DAYSON, error handler and more. Teams decide who may use what. Shift+8 (*) = settings, teams, colors.
// @match        https://*.picqer.com/*
// @run-at       document-start
// @grant        none
// @require      https://raw.githubusercontent.com/Azanone/SABRBUNS/main/teams.js
// @require      https://raw.githubusercontent.com/Azanone/SABRBUNS/main/colors.js
// @updateURL    https://raw.githubusercontent.com/Azanone/SABRBUNS/main/picqer-suite-test.user.js
// @downloadURL  https://raw.githubusercontent.com/Azanone/SABRBUNS/main/picqer-suite-test.user.js
// ==/UserScript==

(() => {
  'use strict';
  // TEST build: a small red TEST tag bottom left, so nobody mistakes this PC for a normal one
  var PQ_TEST_BUILD = true; // (this block is left out of the normal script)
  try {
    const tag = () => { if (!document.body || document.getElementById('pq-test-tag')) return !!document.body; const d = document.createElement('div'); d.id = 'pq-test-tag'; d.textContent = 'SUITE TEST'; d.title = 'Picqer Suite TEST version'; d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:2147483646;background:#dc2626;color:#fff;font:800 11px system-ui,sans-serif;letter-spacing:.05em;padding:3px 8px;border-radius:6px;pointer-events:none;opacity:.9'; document.body.appendChild(d); return true; };
    if (!tag()) document.addEventListener('DOMContentLoaded', tag);
  } catch (_) {}
  // the hidden frame that reads the Batch maken page for the BATCHES / FEDEX pills: no suite in there
  try { if (window.top !== window && window.name === 'pq-presets') return; } catch (_) {}
  // batch log: this PC made a batch / (un)assigned one → remember it, the suite tells the worker a moment later
  try {
    const q = (how, id) => { try { const a = JSON.parse(sessionStorage.getItem('pq_bt_q') || '[]'); a.push([how, String(id), Date.now()]); sessionStorage.setItem('pq_bt_q', JSON.stringify(a.slice(-30))); } catch (_) {} };
    const look = (method, url, text) => {
      if (!/post|put/i.test(method || '')) return;
      const u = String(url || '');
      const asg = u.match(/\/picklists\/batches\/(\d+)\/(un)?assign/);
      if (asg) return q(asg[2] ? 'unassign' : 'assign', asg[1]);
      if (!/\/picklists\/batches(\/start[^?]*)?\/?(\?|$)/.test(u)) return;
      try { const j = JSON.parse(text || 'null'); const one = Array.isArray(j) ? j : [j]; for (const b of one) if (b && b.idpicklist_batch) q('made', b.idpicklist_batch); } catch (_) {}
    };
    const F0 = window.fetch;
    window.fetch = function (input, init) {
      const p = F0.apply(this, arguments);
      try {
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const m = String((init && init.method) || (input && input.method) || 'GET');
        if (/post|put/i.test(m) && /\/picklists\/batches/.test(url)) p.then((r) => r.clone().text().then((t) => look(m, url, t))).catch(() => {});
      } catch (_) {}
      return p;
    };
    const XO0 = XMLHttpRequest.prototype.open, XS0 = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (m, u) { this.__pqBt = /\/picklists\/batches/.test(String(u)) && /post|put/i.test(m) ? [m, String(u)] : null; return XO0.apply(this, arguments); };
    XMLHttpRequest.prototype.send = function () { if (this.__pqBt) { const [m, u] = this.__pqBt; this.addEventListener('load', () => { try { look(m, u, this.responseType && this.responseType !== 'text' ? JSON.stringify(this.response) : this.responseText); } catch (_) {} }); } return XS0.apply(this, arguments); };
  } catch (_) {}
  // Batch maken page: keep the JSON answers Picqer's own page gets, so the BATCHES / FEDEX pills can learn where the numbers come from
  if (location.pathname === '/picklists/batches/start') {
    const keep = (url, text) => { try { if (!text || text.length > 2e6 || !/^[\s]*[[{]/.test(text)) return; (window.__pqJson = window.__pqJson || []).push({ url: String(url), text }); if (window.__pqJson.length > 40) window.__pqJson.shift(); } catch (_) {} };
    try {
      const F = window.fetch;
      window.fetch = function (input, init) {
        const p = F.apply(this, arguments);
        const url = typeof input === 'string' ? input : (input && input.url) || '';
        const m = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        if (m === 'GET') p.then((r) => r.clone().text().then((t) => keep(new URL(url, location.href).href, t))).catch(() => {});
        return p;
      };
      const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, u) { this.__pqGet = /get/i.test(m) ? new URL(u, location.href).href : null; return XO.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function () {
        if (this.__pqGet) this.addEventListener('load', () => { try { if (!this.responseType || this.responseType === 'text') keep(this.__pqGet, this.responseText); else if (this.responseType === 'json') keep(this.__pqGet, JSON.stringify(this.response)); } catch (_) {} });
        return XS.apply(this, arguments);
      };
    } catch (_) {}
  }
  if (window.__pqSuite) return;
  window.__pqSuite = true;

  // SKIN FIRST (before anything else, document-start): the last skin this PC showed, exactly as it was,
  // so the new page is drawn in the skin right away instead of white first. The real check comes later.
  // on the login page nobody is logged in: forget whose skin was last, so the next person starts clean
  const ON_LOGIN = /^\/login(\/|$)/.test(location.pathname);
  if (ON_LOGIN) { try { localStorage.removeItem('pqsuite_skin_last_v1'); } catch (_) {} }
  const EARLY_SKIN = ON_LOGIN ? null : (() => {
    try {
      const l = JSON.parse(localStorage.getItem('pqsuite_skin_last_v1') || 'null');
      if (!l || !l.id || !l.base) return null;
      const fl = JSON.parse(localStorage.getItem('pqsuite_flags_v1') || 'null');
      if (fl && fl.skins === false && localStorage.getItem('pqsuite_skinson_v1') !== '1') return null; // Ahmad switched skins off for everyone (unless always on for you)
      const r = document.documentElement;
      const put = (id, css) => { const st = document.createElement('style'); st.id = id; st.textContent = css; (document.head || r).appendChild(st); };
      if (l.vars) {
        r.classList.add('pq-dark');
        if (l.cls) String(l.cls).split(' ').filter(Boolean).forEach((c) => r.classList.add(c));
        for (const [k, v] of Object.entries(l.vars)) r.style.setProperty(k, v);
        const d = JSON.parse(localStorage.getItem('pqsuite_dark_css_v1') || 'null');
        put('pq-skin-dark', (d && d.css) || '');
      }
      put('pq-skin', l.base);
      return l.id;
    } catch (_) { return null; }
  })();

  /* =========================================================================
   *  SHARED FILES in the GitHub repo (not in this file):
   *    teams.js  = who may use what
   *    colors.js = product colors for picklist lines (each PC can add its own on top)
   *  Edit them on GitHub and commit. Every PC picks them up by itself within
   *  about 10 minutes. No @version bump needed.
   *  Easiest: Shift+8 -> Teams / Colors -> Copy ... -> paste over the file on GitHub -> commit.
   *
   *  Which copy counts: the newest copy this PC fetched from GitHub, else the copy
   *  Tampermonkey loaded with the script (@require), else the fallback below.
   * ========================================================================= */
  const RAW = 'https://raw.githubusercontent.com/Azanone/SABRBUNS/main/';
  const SUITE_VERSION = (typeof GM_info !== 'undefined' && GM_info.script && GM_info.script.version) || '4.12';
  const REMOTE_EVERY = 5 * 60 * 1000;              // fetch each file at most every 5 min per PC
  const FALLBACK_TEAMS = {                         // only if there is no teams.js at all
    teams: [{ name: 'Shift leaders', allow: '*', users: [32247, 'Ahmad Saber'] }],
    leftovers: { allow: ['comboAlert', 'shipErr', 'banner', 'autoNext', 'cardColor', 'pickAll', 'bulkSingles', 'skins'] },
  };
  const okAllow = (a) => a === '*' || (Array.isArray(a) && a.every((f) => typeof f === 'string'));
  function validTeams(d) {
    return !!d && Array.isArray(d.teams) && !!d.leftovers && okAllow(d.leftovers.allow) &&
      d.teams.every((t) => t && typeof t.name === 'string' && okAllow(t.allow) && Array.isArray(t.users) &&
        t.users.every((u) => typeof u === 'number' || typeof u === 'string'));
  }
  function validColors(d) {
    return !!d && typeof d === 'object' && !Array.isArray(d) &&
      Object.entries(d).every(([k, v]) => k.trim() && typeof v === 'string' && v.trim() && v.length <= 40);
  }
  const REMOTE = {
    teams: { file: 'teams.js', varName: 'PQ_TEAMS', ls: 'pqsuite_teams_remote_v1', lsTry: 'pqsuite_teams_try_v1', valid: validTeams, fallback: FALLBACK_TEAMS },
    colors: { file: 'colors.js', varName: 'PQ_COLORS', ls: 'pqsuite_colors_remote_v1', lsTry: 'pqsuite_colors_try_v1', valid: validColors, fallback: {} },
  };
  // teams.js / colors.js -> object. Reads what comes after "PQ_... =" like JSON, but also takes
  // // comments, 'single quotes', trailing commas and keys without quotes, so normal edits don't break it.
  function parseCfgFile(txt, varName = 'PQ_TEAMS', file = 'teams.js') {
    const m = new RegExp(varName + '\\s*=\\s*').exec(txt);
    let i = m ? m.index + m[0].length : txt.indexOf('{');
    if (i < 0) throw new Error(`no "${varName} = { … }" in ${file}`);
    const n = txt.length;
    let out = '', depth = 0;
    const dropTrailingComma = () => { const k = out.search(/,\s*$/); if (k >= 0) out = out.slice(0, k) + out.slice(k + 1); };
    for (; i < n; i++) {
      const c = txt[i];
      if (c === '/' && txt[i + 1] === '/') { while (i < n && txt[i] !== '\n') i++; out += '\n'; continue; }
      if (c === '/' && txt[i + 1] === '*') { const e = txt.indexOf('*/', i + 2); if (e < 0) break; i = e + 1; continue; }
      if (c === '"' || c === "'") {
        let s = '', j = i + 1;
        for (; j < n && txt[j] !== c; j++) {
          if (txt[j] === '\\' && j + 1 < n) { const x = txt[++j]; s += x === 'n' ? '\n' : x === 't' ? '\t' : x; continue; }
          if (txt[j] === '\n') throw new Error(`string not closed in ${file} near "${s.slice(0, 30)}"`);
          s += txt[j];
        }
        if (j >= n) throw new Error(`string not closed in ${file}`);
        out += JSON.stringify(s);
        i = j;
        continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        let j = i;
        while (j < n && /[\w$]/.test(txt[j])) j++;
        const word = txt.slice(i, j);
        let k = j;
        while (k < n && /\s/.test(txt[k])) k++;
        if (txt[k] === ':') out += JSON.stringify(word);
        else if (['true', 'false', 'null'].includes(word)) out += word;
        else throw new Error(`unexpected "${word}" in ${file}`);
        i = j - 1;
        continue;
      }
      if (c === '{' || c === '[') { depth++; out += c; continue; }
      if (c === '}' || c === ']') {
        dropTrailingComma();
        out += c;
        if (--depth === 0) return JSON.parse(out);
        continue;
      }
      out += c;
    }
    throw new Error(`${file} ends too early (a } or ] is missing)`);
  }
  const parseTeamsFile = (txt) => parseCfgFile(txt, 'PQ_TEAMS', 'teams.js');
  function remoteSrc(r) {
    try {
      const c = JSON.parse(localStorage.getItem(r.ls) || 'null');
      if (c && r.valid(c.data)) return { data: c.data, from: 'github', ts: c.ts };
    } catch (_) {}
    try { if (r.valid(window[r.varName])) return { data: window[r.varName], from: 'require' }; } catch (_) {}
    return { data: r.fallback, from: 'fallback' };
  }
  const TEAMS_SRC = remoteSrc(REMOTE.teams);
  const TEAMS = TEAMS_SRC.data.teams;
  const LEFTOVERS = TEAMS_SRC.data.leftovers;
  let COLORS_SRC = remoteSrc(REMOTE.colors);       // colors can change live

  const FEATURE_INFO = {
    settings: 'Shift+8 settings + teams',
    comboBatcher: 'Combo batcher (Ctrl+Shift+B)',
    comboAlert: 'Combo changed popup',
    replenish: 'Replenish alert',
    shipErr: 'Shipment error handler',
    addrFix: 'Address fixer',
    banner: 'Error banner + hide comments',
    batchOpt: 'Batch overview tags',
    zap: 'ZAP',
    dayson: 'DAYSON',
    unpick: 'Unpick all',
    manco: 'Manco button (books missing stock off the location)',
    pickStats: 'Picker dashboard (Ctrl+Alt+P)',
    leaderboard: 'Leaderboard: your rank in closed picklists (last 15 min)',
    autoNext: 'Auto print + auto next (A)',
    cardColor: 'Product colors on picklists',
    colors: 'Edit this PC\'s colors (Shift+8)',
    pickAll: 'Picqer "Pick alles" buttons',
    truePickAll: 'True pick all: no Pick alles button → A ticks every line',
    bulkSingles: 'Picqer "Verwerk in bulk"',
    skins: 'Skins / themes (looks of Picqer)',
    chat: 'Chat with friends (🪙 panel)',
    beCounter: 'BE Pick-up + EIGENAAR counters in the header (until 23:00)',
    shiftTools: 'Shift leader tools: AANVULADVIES pill, MEGAMULTI progress bar, unbound batch alert, batch study (Ctrl+Alt+S)',
  };
  const FEATURES = Object.keys(FEATURE_INFO);
  const VERSION = (typeof GM_info !== 'undefined' && GM_info && GM_info.script && GM_info.script.version) || '';
  const normS = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const sameName = (a, b) => !!normS(a) && normS(a).toLowerCase() === normS(b).toLowerCase();
  const isIdLike = (u) => typeof u === 'number' || /^\d+$/.test(String(u));

  // who is logged in to Picqer right now (id from the page, name from the header)
  function readUser() {
    let id = null, name = '';
    try { id = JSON.parse(document.getElementById('bundle-script-tag-picqer').dataset.params).user.id; } catch (_) {}
    try { name = normS(document.querySelector('.layout-header-account .d-mobile-none')?.childNodes[0]?.textContent); } catch (_) {}
    return { id: id == null ? null : String(id), name };
  }
  function teamFor(user, teams = TEAMS) {
    for (const t of teams) {
      for (const u of t.users || []) {
        if (isIdLike(u) ? !!user.id && String(u) === user.id : !!user.name && sameName(u, user.name)) return t;
      }
    }
    return null;
  }
  let ME = { id: null, name: '' };
  // only the owner sees and changes the teams (Shift+8 -> Teams)
  const OWNER_ID = '32247'; // Ahmad Saber
  let openToolSettings = null; // ⚙ in a tool -> small settings card (set by settingsPanel)
  const isOwner = () => String(ME.id || '') === OWNER_ID;
  // which file this script updates from: the TEST script follows picqer-suite-test.user.js, the normal one picqer-suite.user.js
  const SCRIPT_FILE = (() => { try { return typeof PQ_TEST_BUILD !== 'undefined' || (typeof GM_info !== 'undefined' && /\bTEST\b/.test(GM_info.script.name)) ? 'picqer-suite-test.user.js' : 'picqer-suite.user.js'; } catch (_) { return 'picqer-suite.user.js'; } })();
  let TEAM = null;
  const allowOf = (t) => (t ? t.allow : LEFTOVERS.allow);
  const can = (f) => { const a = allowOf(TEAM); return a === '*' || (Array.isArray(a) && a.includes(f)); };
  const teamName = () => (TEAM ? TEAM.name : 'Leftovers');
  [...TEAMS, LEFTOVERS].forEach((t) => Array.isArray(t.allow) && t.allow.forEach((f) => {
    if (!FEATURES.includes(f)) console.warn(`[pq-suite] unknown feature "${f}" in team ${t.name || 'Leftovers'}`);
  }));

  /* =========================================================================
   *  SETTINGS
   * ========================================================================= */
  const SCHEMA = [
    { id: 'comboBatcher', title: 'Combo batcher', hint: 'Ctrl+Shift+B', fields: [
      { k: 'ignoreCodes', label: 'Ignore productcodes (flyers), comma separated', type: 'list', def: ['8720299635869'] },
      { k: 'minGroup', label: 'Min picklists per combo', type: 'num', def: 2 },
      { k: 'flyerOrder', label: 'Flyer order in grouped batch (first → last)', type: 'list', def: ['GLW-FLYER-NL', 'GLW-FLYER-DE'] },
      { k: 'skipParked', label: 'Skip picklists parked by zap / dayson / error handler', type: 'bool', def: true },
      { k: 'batchMax', label: 'Optimized batches: max picklists per batch', type: 'num', def: 15 },
      { k: 'highlightTags', label: 'BE pick-up tags (badge + always last in the batch), comma separated', type: 'list', def: ['BE pick-up'] },
      { k: 'skipTags', label: 'Never batch picklists with these tags (every tab), comma separated', type: 'list', def: ['EIGENAAR'] },
    ]},
    { id: 'comboAlert', title: 'Combo changed popup', hint: 'popup on [COMBO CHANGED] comment', fields: [
      { k: 'beep', label: 'Beep', type: 'bool', def: true },
    ]},
    { id: 'shiftTools', title: 'Shift leader tools', hint: 'aanvuladvies pill · megamulti bar · unbound alert', fields: [
      { k: 'aanvul', label: 'AANVULADVIES pill in the header (how many, click = the page)', type: 'bool', def: true },
      { k: 'batchPill', label: 'BATCHES pill (left): multi picklists of these presets ÷ batch size, rounded up', type: 'bool', def: true },
      { k: 'multiPresets', label: 'Presets for the BATCHES pill (Batch maken page, exact names)', type: 'list', def: ['H1 > België > M', 'H1 > NL/BUI > M'] },
      { k: 'batchSize', label: 'Picklists per batch', type: 'num', def: 15 },
      { k: 'fedexPill', label: 'FEDEX pill (until the time below)', type: 'bool', def: true },
      { k: 'fedexPresets', label: 'Presets for the FEDEX pill', type: 'list', def: ['FedEx > M', 'FedEx > S'] },
      { k: 'fedexUntil', label: 'FEDEX pill until (hh:mm)', type: 'text', def: '16:00' },
      { k: 'mmBar', label: 'Progress bar at the top on a MEGAMULTI batch', type: 'bool', def: true },
      { k: 'unbound', label: 'Message when a batch has picks but unbound picklists', type: 'bool', def: true },
      { k: 'beep', label: 'Beep on the unbound message', type: 'bool', def: true },
    ]},
    { id: 'upsellHide', title: 'Hide upsell bundle lines', hint: 'for everyone · _upsell_type / __kaching_bundles / _bundle_id / _instant-ref', fields: [] },
    { id: 'replenish', title: 'Replenish alert', hint: 'toast on new aanvuladvies', fields: [
      { k: 'intervalSec', label: 'Check every (sec)', type: 'num', def: 60 },
      { k: 'beep', label: 'Beep', type: 'bool', def: true },
    ]},
    { id: 'shipErr', title: 'Shipment error handler', hint: 'multi page + singles dialog', fields: [
      { k: 'anim', label: 'Animation when an error gets fixed', type: 'sel', opts: [['line', 'Line clear'], ['slot', 'Slot machine']], def: 'line' },
      { k: 'comment', label: 'Write error in comments', type: 'bool', def: true },
      { k: 'urgent', label: 'Make urgent', type: 'bool', def: true },
      { k: 'unlink', label: 'Remove from batch', type: 'bool', def: true },
      { k: 'label', label: 'Print internal label with the error', type: 'bool', def: true },
      { k: 'assign', label: 'Assign to user', type: 'bool', def: true },
      { k: 'assignTo', label: 'Assign to user id (Interne labels, fixed)', type: 'num', def: 25084 },
    ]},
    { id: 'addrFix', title: 'Address fixer', hint: 'SendCloud address / city too long', fields: [
      { k: 'addrMax', label: 'Max address line length', type: 'num', def: 40 },
      { k: 'cityUkOnly', label: 'City fix UK only', type: 'bool', def: false },
    ]},
    { id: 'banner', title: 'Shipment error banner', hint: 'header banner + hide comments', fields: [
      { k: 'hidePinned', label: 'Hide pinned comments', type: 'bool', def: true },
      { k: 'hideComments', label: 'Hide comments + log on picklist page', type: 'bool', def: true },
    ]},
    { id: 'batchOpt', title: 'Batch optimizer', hint: 'batches overview', fields: [
      { k: 'unboundTag', label: 'UNBOUND tag', type: 'bool', def: true },
      { k: 'pickedTag', label: 'Green tag on dayson batches: open picklists that are picked', type: 'bool', def: true },
      { k: 'pickedOnlyPartial', label: 'Green tag: only half picked (leave out fully picked)', type: 'bool', def: true },
      { k: 'borderLines', label: 'Colored borders', type: 'bool', def: true },
      { k: 'deepScan', label: 'Deep scan batches', type: 'bool', def: true },
      { k: 'daysonThreshold', label: 'Dayson threshold (open picklists)', type: 'num', def: 3 },
      { k: 'scanInterval', label: 'Rescan every (ms)', type: 'num', def: 5000 },
      { k: 'maxConcurrent', label: 'Max parallel requests', type: 'num', def: 30 },
      { k: 'debugTiming', label: 'Log timing to console', type: 'bool', def: false },
    ]},
    { id: 'zap', title: 'ZAP & Print', hint: 'Z on picklist · Ctrl+Alt+Z overview', fields: [
      { k: 'assignTo', label: 'Assign to user id', type: 'num', def: 36135 },
      { k: 'hotkey', label: 'Hotkey', type: 'text', def: 'z' },
      { k: 'showHint', label: 'Show "press Z" hint', type: 'bool', def: true },
    ]},
    { id: 'dayson', title: 'DAYSON open picklists', hint: 'button on the batches list', fields: [
      { k: 'assignTo', label: 'Assign to user id (DaysonGaria, fixed)', type: 'num', def: 29011 },
      { k: 'skipIfAlready', label: 'Skip if already assigned', type: 'bool', def: true },
      { k: 'concurrency', label: 'Parallel lookups', type: 'num', def: 5 },
      { k: 'pickedTags', label: 'Green tag on picklists that are picked but not closed', type: 'bool', def: true },
      { k: 'pickedOnlyPartial', label: 'Green tag: only half picked (leave out fully picked)', type: 'bool', def: true },
    ]},
    { id: 'zaplog', title: 'ZAP log (shared)', hint: 'used by ZAP + DAYSON', always: true, fields: [
      { k: 'proxyIds', label: 'Proxy user ids (never count as picker)', type: 'list', def: ['36135', '29011', '25084', '16983'] },
      { k: 'cacheDays', label: 'Keep stats (days)', type: 'num', def: 7 },
      { k: 'postToChat', label: 'Post to chat', type: 'bool', def: true },
      { k: 'includeMissing', label: 'Missing lines in chat', type: 'bool', def: false },
    ]},
    { id: 'unpick', title: 'Unpick all', hint: 'button next to Pick alles', fields: [] },
    { id: 'manco', title: 'Manco button', hint: 'picklist page · per line that is not fully picked', fields: [] },
    { id: 'autoNext', always: true, switchKey: 'next', title: 'Auto next', hint: 'after a shipment: the next picklist of the batch opens by itself',
      note: 'Works in a batch: as soon as the shipment is made you go to the next picklist that still needs packing.', fields: [
      { k: 'next', label: 'Go to the next picklist after a shipment', type: 'bool', def: false }, // 3.91: off unless you turn it on (new key: everyone starts off once)
      { k: 'skipClosed', label: 'You land on a closed picklist: go on to the next one right away (not when you came back with <)', type: 'bool', def: true },
      { k: 'delayMs', label: 'Wait before going on (ms)', type: 'num', def: 800 },
    ] },
    { id: 'autoPrint', cfgId: 'autoNext', switchKey: 'printLabel', title: 'Auto print label', hint: 'prints the shipping label as soon as the shipment is made',
      note: 'Only fill in a printer id when the label does not come out of the right printer by itself.', fields: [
      { k: 'printLabel', label: 'Print the shipping label', type: 'bool', def: true },
      { k: 'printerId', label: 'Printer id (leave empty if it works)', type: 'text', def: '' },
    ] },
    { id: 'pickAllKey', cfgId: 'autoNext', title: 'Pick all (A)', hint: 'press A on a picklist to pick everything',
      note: () => `Two kinds — your team decides which one you get:\n• Pick all: A presses Picqer's own "Pick alles" button. Everything is picked in 1 go.\n• True pick all: A ticks every product line ✓ one by one, the same as picking them by hand, and waits for Picqer after each line (stops by itself if Picqer says it goes too fast). A bit slower, but every line is really picked.\nYou have: ${can('truePickAll') ? 'TRUE pick all' : can('pickAll') ? 'normal pick all' : 'no pick all (not for your team)'}.`, fields: [
      { k: 'pickAllKey', label: 'Key for pick all', type: 'text', def: 'a' },
    ] },
    { id: 'pickStats', title: 'Picker dashboard', hint: 'Ctrl+Alt+P · pick · pack · charts · TV: add #pickers to a Picqer link', fields: [
      { k: 'warehouse', label: 'Warehouse for auto batch (name or id)', type: 'text', def: 'Bunsenstraat' },
    ]},
    { id: 'leaderboard', title: 'Leaderboard', hint: 'points in the last 15 min · your rank bottom right · Ctrl+Alt+L = everyone · Ctrl+Alt+P = pick / pack / charts · 🪙 at the top = inventory, stats, shop', fields: [
      { k: 'url', label: 'Middle stop (Cloudflare worker link, empty = every PC asks Picqer itself)', type: 'text', def: 'https://sabrbuns.nitroxylazanone.workers.dev' },
      { k: 'windowMin', label: 'Count closed picklists of the last (min)', type: 'num', def: 15 },
      { k: 'warehouse', label: 'My warehouse (name or id): rank card, goal bar and idle alerts when I\'m not on a board · empty = all', type: 'text', def: 'Bunsenstraat' },
      { k: 'widget', label: 'Show my rank bottom right', type: 'bool', def: true },
      { k: 'theme', label: 'Look: auto, light or dark', type: 'text', def: 'auto' },
      { k: 'feed', label: 'Live feed: pop up when someone gets an epic or legendary crate', type: 'bool', def: true },
      { k: 'trades', label: 'Others can send me trade requests', type: 'bool', def: true },
    ]},
    { id: 'cardColor', title: 'Product colors', hint: 'colored bar per exact product code · colors in Shift+8 → Colors', fields: [
      { k: 'qtyBadge', label: 'Show "2x" badge when more than 1', type: 'bool', def: true },
    ]},
  ];

  const LS_CFG = 'pqsuite_cfg_v1';
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

  // ---------- diagnostics log (Ctrl+Alt+D): what was slow, what waited, what broke. Copy it and send it to Ahmad / Claude ----------
  const DIAG_LS = 'pqsuite_diag_v1';
  let diagBuf = null, diagT = null;
  function diag(kind, text) {
    try {
      if (!diagBuf) diagBuf = lsGet(DIAG_LS, []) || [];
      diagBuf.push([Date.now(), kind, String(text).slice(0, 300), location.pathname.slice(0, 60)]);
      if (kind === 'SLOWPAGE' || kind === 'crash' || (kind === 'long' && /busy (\d{4,})/.test(text) && +RegExp.$1 > 5000)) diagSend();
      if (diagBuf.length > 600) diagBuf.splice(0, diagBuf.length - 600);
      clearTimeout(diagT);
      diagT = setTimeout(() => { const cur = lsGet(DIAG_LS, []) || []; const seen = new Set(cur.map((x) => x[0] + x[1] + x[2])); lsSet(DIAG_LS, cur.concat(diagBuf.filter((x) => !seen.has(x[0] + x[1] + x[2]))).slice(-600)); diagBuf = null; }, 1500);
    } catch (_) {}
  }
  // something was really slow / broke: the last lines go to Ahmad's Discord by themselves (max 1 per 10 min per PC)
  let diagSendT = null;
  function diagSend() {
    if (diagSendT) return;
    diagSendT = setTimeout(() => {
      diagSendT = null;
      try {
        const last = +lsGet('pqsuite_diag_sent', 0) || 0;
        const url = (lsGet('pqsuite_lb_url_v1', '') || '').replace(/\/+$/, '') || 'https://sabrbuns.nitroxylazanone.workers.dev';
        if (Date.now() - last < 10 * 60000 || !ME.id) return;
        lsSet('pqsuite_diag_sent', Date.now());
        const rows = (lsGet(DIAG_LS, []) || []).concat(diagBuf || []).slice(-35);
        const lines = rows.map((r) => `${new Date(r[0]).toLocaleTimeString('nl-NL')} ${r[1]} ${r[2]} [${r[3]}]`).join('\n');
        fetch(`${url}/diag`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ME.id, name: ME.name, ver: SUITE_VERSION, lines }), keepalive: true }).catch(() => {});
      } catch (_) {}
    }, 4000);
  }
  // barcode scanners "type" a few ms per key: a shortcut only counts as a lone key press (nothing right before or after)
  const KEY_T = [];
  window.addEventListener('keydown', (e) => { if (/^(Shift|Control|Alt|Meta|CapsLock)$/.test(e.key)) return; KEY_T.push(e.timeStamp); if (KEY_T.length > 40) KEY_T.shift(); }, true);
  function loneKey(e, fn) {
    const t = e.timeStamp;
    if (KEY_T.some((x) => x < t && t - x < 100)) { diag('scan', `ignored ${e.shiftKey ? 'Shift+' : ''}${e.key} (scanner)`); return; }
    setTimeout(() => { if (KEY_T.some((x) => x > t && x - t < 170)) diag('scan', `ignored ${e.shiftKey ? 'Shift+' : ''}${e.key} (scanner)`); else fn(); }, 180);
  }
  try {
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    let lcp = 0;
    new PerformanceObserver((l) => { const es = l.getEntries(); if (es.length) lcp = es[es.length - 1].startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((x) => { if (x.duration > 1000) diag('long', `page busy ${Math.round(x.duration)} ms (main thread blocked)`); })).observe({ type: 'longtask', buffered: true });
    window.addEventListener('load', () => setTimeout(() => {
      const n = (performance.getEntriesByType('navigation') || [])[0] || nav || {};
      const msg = `load ${Math.round(n.loadEventStart || 0)} ms · html ${Math.round(n.responseEnd || 0)} ms · biggest paint ${Math.round(lcp)} ms`;
      if ((n.loadEventStart || 0) > 8000 || lcp > 8000) diag('SLOWPAGE', msg); // normal page loads don't go in the log anymore
    }, 3000));
    window.addEventListener('error', (e) => diag('jserr', `${e.message} @ ${String(e.filename || '').split('/').pop()}:${e.lineno}`));
    window.addEventListener('unhandledrejection', (e) => { const r = e.reason; diag('jserr', `promise: ${(r && (r.message || r)) || '?'}`.slice(0, 200)); });
  } catch (_) {}

  // ---------- API gate: all tabs on this PC together stay under Picqer's rate limit ----------
  //  every /api/v1 call from the suite waits for a slot (max API_PER_MIN a minute for the whole PC, a little gap between calls).
  //  Picqer says 429 (too many): every tab stops for a bit (Retry-After) and the call is tried again by itself.
  const API_PER_MIN = Math.max(20, +lsGet('pqsuite_api_per_min', 0) || 300);
  const GATE = 'pqsuite_api_gate_v1';
  const gateSleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  let gateLast = 0;
  async function gateWait() {
    for (let n = 0; n < 400; n++) {
      const now = Date.now();
      const g = lsGet(GATE, null) || { t: [], pause: 0 };
      if (g.pause > now) { await gateSleep(Math.min(g.pause - now + 30 + Math.random() * 200, 30000)); continue; }
      if (now - gateLast < 25) { await gateSleep(25 - (now - gateLast)); continue; }
      const t = (g.t || []).filter((x) => now - x < 60000);
      if (t.length >= API_PER_MIN) { await gateSleep(Math.min(60000 - (now - t[0]) + 50 + Math.random() * 300, 30000)); continue; }
      t.push(now);
      gateLast = now;
      lsSet(GATE, { t, pause: g.pause || 0 });
      return;
    }
  }
  function gatePause(res, ms0) {
    let ra = ms0 ? ms0 / 1000 : NaN;
    try { ra = parseFloat(res.headers.get('Retry-After')); } catch (_) {}
    const ms = Math.min(120000, Math.max(5000, (Number.isFinite(ra) ? ra * 1000 : 15000)));
    const g = lsGet(GATE, null) || { t: [], pause: 0 };
    g.pause = Math.max(g.pause || 0, Date.now() + ms);
    lsSet(GATE, g);
    console.info(`[suite] Picqer says too many requests · all tabs wait ${Math.round(ms / 1000)} s`);
    diag('pause', `all tabs pause ${Math.round(ms / 1000)} s (Picqer limit almost reached)`);
  }
  // fast = the combo batcher (you clicked, you are waiting): no per-minute cap or gap, only waits when Picqer
  // really says too many (429) or almost nothing is left. Background stuff keeps the cap.
  let fastFetch = (input, init) => fetch(input, init);
  async function gateFastWait() {
    for (let n = 0; n < 60; n++) {
      const g = lsGet(GATE, null);
      const now = Date.now();
      if (!g || !(g.pause > now)) return;
      await gateSleep(Math.min(g.pause - now + 30, 30000));
    }
  }
  try {
    const realFetch = window.fetch.bind(window);
    const urlOf = (input) => { try { const u = new URL(typeof input === 'string' ? input : input.url, location.href); return u.pathname.replace('/api/v1', '') + (u.search.length > 60 ? u.search.slice(0, 60) + '…' : u.search); } catch (_) { return '?'; } };
    // logged out (session ended while the tab was open): a plain call gets "401 + sign in" and Chrome shows its popup.
    // With X-Requested-With Picqer answers 403 without that challenge, so no popup. After one such 403: quiet for a minute.
    const OUT = 'pqsuite_logged_out_v1';
    const xrw = (input, init) => {
      try {
        const h = new Headers((init && init.headers) || (typeof input !== 'string' && input && input.headers) || {});
        if (!h.has('X-Requested-With')) h.set('X-Requested-With', 'XMLHttpRequest');
        return { ...(init || {}), headers: h };
      } catch (_) { return init; }
    };
    const gated = async (input, init, fast) => {
      init = xrw(input, init);
      if (Date.now() - (+lsGet(OUT, 0) || 0) < 60000) return new Response('', { status: 401, statusText: 'logged out' });
      // logged out (login page): never ask Picqer's API, its 401 makes Chrome show a "sign in" popup
      if (/^\/(login|password|logout)/.test(location.pathname)) return new Response('', { status: 401, statusText: 'logged out' });
      let res;
      for (let i = 0; i < 4; i++) {
        const w0 = performance.now();
        if (fast) await gateFastWait(); else await gateWait();
        const waited = performance.now() - w0;
        if (waited > 2000) diag('wait', `suite call waited ${Math.round(waited / 1000)} s in the line · ${urlOf(input)}`);
        const f0 = performance.now();
        res = await realFetch(input, init);
        if (res.status === 401) { lsSet(OUT, Date.now()); return res; }
        if (res.status === 403 && !/json/i.test(res.headers.get('content-type') || '')) {
          // really logged out? Picqer's own pages then send you to /login (a 403 can also be "not allowed for you")
          const home = await realFetch('/', { method: 'HEAD', redirect: 'manual', credentials: 'same-origin' }).catch(() => null);
          if (home && home.type === 'opaqueredirect') { lsSet(OUT, Date.now()); diag('out', 'logged out · the suite stops asking Picqer for a minute'); }
          return res;
        }
        const took = performance.now() - f0;
        if (took > 4000) diag('slow', `suite call ${Math.round(took / 1000)} s · ${res.status} · ${urlOf(input)}`);
        if (res.status === 429) diag('429', `Picqer: too many requests · ${urlOf(input)}`);
        // Picqer's limit (500 a minute) is shared by everyone on the same key: almost used up -> everyone here slows down first
        let left = NaN;
        try { left = parseInt(res.headers.get('X-RateLimit-Remaining'), 10); } catch (_) {}
        if (res.status !== 429 && Number.isFinite(left) && left < 40) gatePause(res, left < 15 ? 20000 : 6000);
        if (res.status !== 429) return res;
        gatePause(res);
      }
      return res;
    };
    fastFetch = (input, init) => gated(input, init, true);
    // Only the suite's own calls wait in the gate. Picqer's own page (it calls /api/v1 too) always goes straight through,
    // otherwise a busy batcher could make Picqer itself wait up to a minute.
    const OWN_FILE = (() => { try { const m = String(new Error().stack).split('\n').map((l) => (l.match(/\(?((?:https?|chrome-extension|moz-extension|blob|file):[^\s)]+?|userscript[^\s)]*?|<anonymous>):\d+:\d+\)?\s*$/) || [])[1]).filter(Boolean); return m[0] || ''; } catch (_) { return ''; } })();
    const fromSuite = () => {
      if (!OWN_FILE) return true;
      try {
        // first caller that is not one of the fetch wrappers (the suite wraps fetch more than once)
        // Chrome: "    at fn (url:1:2)", Firefox / Zen: "fn@url:1:2". Skip this check itself and the fetch wrappers.
        const callers = String(new Error().stack).split('\n').map((l) => l.trim())
          .filter((l) => /:\d+:\d+\)?$/.test(l) && !/^(at )?fromSuite\b|fromSuite@|^at (window\.)?fetch \(|^(window\.)?fetch@|^async\*?(window\.)?fetch@/.test(l));
        return !callers.length || callers[0].includes(OWN_FILE);
      } catch (_) { return true; }
    };
    window.fetch = async function (input, init) {
      let url = '';
      try { url = new URL(typeof input === 'string' ? input : input.url, location.href); } catch (_) {}
      if (!url || url.origin !== location.origin || !url.pathname.startsWith('/api/v1/')) return realFetch(input, init);
      if (!fromSuite()) { // Picqer itself: never wait (only timed for the log)
        const f0 = performance.now();
        const p = realFetch(input, init);
        p.then((r) => { const took = performance.now() - f0; if (took > 4000) diag('picqer', `Picqer's own call ${Math.round(took / 1000)} s · ${r.status} · ${urlOf(input)}`); }).catch(() => {});
        return p;
      }
      return gated(input, init, false);
    };
  } catch (_) {}

  // ---------- settings belong to the Picqer ACCOUNT, not the PC ----------
  //  On this PC: pqsuite_cfg_u_<user id> = {at, cfg}. In the cloud (middle stop): the same, so another PC gets them too.
  //  Before the page says who you are, the settings of whoever used this PC last are used; then they switch.
  const cfgKey = (uid) => `pqsuite_cfg_u_${uid}`;
  const LS_CFG_LAST = 'pqsuite_cfg_lastuid_v1';
  function savedCfg(uid) {
    const mine = uid ? lsGet(cfgKey(uid), null) : null;
    if (mine && mine.cfg) return mine.cfg;
    return lsGet(LS_CFG, {}) || {}; // first time for this account on this PC: start from the old PC settings
  }
  function loadCfg(uid) {
    const saved = savedCfg(uid);
    const out = {};
    for (const m of SCHEMA) {
      const id = m.cfgId || m.id; // some cards only show a part of another section (Auto print / Pick all = autoNext)
      const s = saved[id] || {};
      if (!out[id]) out[id] = { enabled: m.always ? true : s.enabled !== false };
      for (const f of m.fields) out[id][f.k] = s[f.k] !== undefined ? s[f.k] : f.def;
    }
    // old "Auto print + auto next" switched off as a whole: keep both off
    if (saved.autoNext && saved.autoNext.enabled === false && saved.autoNext.goNext !== false) { out.autoNext.next = false; out.autoNext.printLabel = false; }
    // fixed accounts, the same on every PC (an old saved value doesn't win): DaysonGaria + Interne labels
    if (out.dayson) out.dayson.assignTo = 29011;
    if (out.shipErr) out.shipErr.assignTo = 25084;
    return out;
  }
  const CFG = loadCfg(lsGet(LS_CFG_LAST, null));
  // switch to another account's settings in place (features keep their reference to CFG.<section>)
  function useCfgOf(uid) {
    const fresh = loadCfg(uid);
    for (const id of Object.keys(fresh)) { if (!CFG[id]) CFG[id] = {}; Object.assign(CFG[id], fresh[id]); }
  }
  // these used to stay on the PC: own product colors, the batcher's choices (tab, shops, snoozed, BE, max, who, auto batch people)
  const X_KEYS = ['pqsuite_colors_local_v1', 'cb_tab', 'cb_shops', 'cb_snoozed', 'cb_opt_be', 'cb_opt_max', 'cb_opt_show', 'cb_assign', 'cb_gassign', 'cb_gsize', 'cb_auto_users', 'cb_auto_wh', 'pqsuite_inv_sort_v1'];
  function xRead() { const x = {}; for (const k of X_KEYS) { try { const v = localStorage.getItem(k); if (v != null && v.length < 6000) x[k] = v; } catch (_) {} } return x; }
  function xWrite(x) { if (!x || typeof x !== 'object') return; for (const k of X_KEYS) { try { if (typeof x[k] === 'string') localStorage.setItem(k, x[k]); else localStorage.removeItem(k); } catch (_) {} } }
  function saveCfg(out) {
    const uid = String(ME.id || '');
    out._x = xRead();
    const v = { at: Date.now(), cfg: out };
    if (uid) lsSet(cfgKey(uid), v); else lsSet(LS_CFG, out);
    const url = String((out.leaderboard && out.leaderboard.url) || '').trim().replace(/\/+$/, '');
    if (uid && url) {
      return fetch(`${url}/settings?id=${encodeURIComponent(uid)}`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v), keepalive: true })
        .catch(() => {});
    }
    return Promise.resolve();
  }
  // after the page knows who you are: newer settings in the cloud (changed on another PC)? use them
  async function syncCfg() {
    const uid = String(ME.id || '');
    const url = String((CFG.leaderboard && CFG.leaderboard.url) || '').trim().replace(/\/+$/, '');
    if (!uid || !url) return;
    const local = lsGet(cfgKey(uid), null);
    let remote;
    try { remote = await (await fetch(`${url}/settings?id=${encodeURIComponent(uid)}`, { credentials: 'omit', cache: 'no-store' })).json(); } catch (_) { return; }
    if (remote && remote.cfg && (!local || remote.at > local.at)) {
      const changed = JSON.stringify(remote.cfg) !== JSON.stringify(local && local.cfg);
      lsSet(cfgKey(uid), { at: remote.at, cfg: remote.cfg });
      if (remote.cfg._x) xWrite(remote.cfg._x); // colors + batcher choices of this account
      // first time on this PC with this account: reload once so everything runs with your settings
      if (changed && !sessionStorage.getItem('pqsuite_cfg_synced_' + uid)) {
        try { sessionStorage.setItem('pqsuite_cfg_synced_' + uid, '1'); } catch (_) {}
        location.reload();
      }
    } else if (local && local.cfg && (!remote || !remote.cfg || local.at > remote.at)) {
      saveCfg(local.cfg); // this PC has newer ones (or the cloud has none yet): put them in the cloud
    }
    xWatch();
  }
  // a choice changed on this PC (a color, a batcher dropdown): save it to the account, at most every 20 s
  let xTimer = null;
  function xWatch() {
    if (xTimer) return;
    const uid = String(ME.id || '');
    let last = JSON.stringify(((lsGet(cfgKey(uid), null) || {}).cfg || {})._x || {});
    const check = () => {
      const now = JSON.stringify(xRead());
      if (now === last) return;
      last = now;
      const cur = lsGet(cfgKey(uid), null);
      saveCfg((cur && cur.cfg) || JSON.parse(JSON.stringify(CFG)));
    };
    xTimer = setInterval(check, 20000);
    window.addEventListener('pagehide', check);
  }
  const on = (id) => CFG[id] && CFG[id].enabled;

  /* =========================================================================
   *  SHARED HELPERS
   * ========================================================================= */
  const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
  const myUserId = () => {
    try { return JSON.parse(document.getElementById('bundle-script-tag-picqer').dataset.params).user.id; }
    catch (_) { return ''; }
  };
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const jsonHeaders = () => ({
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-CSRF-TOKEN': csrf(),
    'X-Requested-With': 'XMLHttpRequest',
  });
  const PATH = location.pathname;
  const picklistPageId = () => (location.pathname.match(/^\/picklists\/(\d+)\/?$/) || [])[1] || null;
  const isTyping = (e) => {
    const t = e.target;
    return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable);
  };
  // per picklist in a batch: how much is picked (at the table) and is it closed. from GET /api/v1/picklists/batches/{id}
  // normal batches have the counts per picklist inside each product line (products[].picklists[])
  // one batch as JSON, shared: the same batch asked twice within maxAge (or while it is still loading) = 1 call to Picqer
  const BJ = new Map();
  function batchJson(idBatch, maxAge = 5000) {
    const k = String(idBatch), c = BJ.get(k);
    if (c && (c.p || Date.now() - c.at < maxAge)) return c.p || Promise.resolve(c.d);
    const p = fastFetch(`/api/v1/picklists/batches/${k}`, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
      .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); })
      .then((d) => { BJ.set(k, { at: Date.now(), d }); return d; })
      .catch((e) => { BJ.delete(k); throw e; });
    BJ.set(k, { at: 0, p });
    if (BJ.size > 300) BJ.delete(BJ.keys().next().value);
    return p;
  }
  async function batchPickState(idBatch) {
    const d = await batchJson(idBatch);
    const out = new Map();
    const get = (id) => { const k = String(id); if (!out.has(k)) out.set(k, { id: k, alias: '', status: '', total: 0, picked: 0 }); return out.get(k); };
    for (const pl of d.picklists || []) { const e = get(pl.idpicklist); e.alias = pl.alias || ''; e.status = pl.status || ''; }
    for (const p of d.products || []) {
      for (const q of Array.isArray(p.picklists) ? p.picklists : []) {
        if (!q || q.amount == null || q.idpicklist == null) continue;
        const e = get(q.idpicklist), n = +q.amount || 0;
        e.total += n;
        e.picked += Math.min(n, +q.amount_picked || 0);
      }
    }
    for (const e of out.values()) e.closed = /^(closed|cancelled)$/i.test(e.status);
    return out;
  }
  // (partly) picked at the table but not closed yet
  const pickedNotClosed = (state) => [...state.values()].filter((e) => !e.closed && e.total > 0 && e.picked > 0)
    .sort((a, b) => String(a.alias).localeCompare(String(b.alias), 'nl', { numeric: true }));
  const SHIPERR_TAG_RE = /\[shiperr v\d/;
  const ADDRFIX_TAG_RE = /\[addrfix v\d/;

  function beep(freq = 700, vol = 0.07, len = 0.12) {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = freq; g.gain.value = vol;
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + len);
    } catch (_) {}
  }

  // DOM_TICK goes up when Picqer adds or removes elements: timers skip their work when nothing changed
  let DOM_TICK = 0;
  try { new MutationObserver(() => { DOM_TICK++; }).observe(document.documentElement || document, { childList: true, subtree: true }); } catch (_) {}

  // ? = what is this. Click → a small card with the explanation, click anywhere else → gone
  const helpBtn = (text) => (text ? `<button type="button" class="pq-q" data-q="${escHtml(text)}" title="what is this?">?</button>` : '');
  function helpInit() {
    addStyle('pq-q-style', `
      .pq-q{display:inline-grid;place-items:center;width:16px;height:16px;padding:0;margin:0 0 0 6px;border-radius:50%;border:1px solid #cbd5e1;background:#f8fafc;color:#64748b;font:700 10.5px/1 system-ui,sans-serif;cursor:pointer;vertical-align:middle;flex:none}
      .pq-q:hover{color:#0f172a;border-color:#64748b}
      html.pq-dark .pq-q{background:#1e293b;border-color:#334155;color:#94a3b8}
      #pq-q-pop{position:fixed;z-index:2147483647;max-width:300px;background:#0f172a;color:#e2e8f0;border-radius:10px;padding:10px 12px;font:500 12.5px/1.5 system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.3);white-space:pre-line}
    `);
    document.addEventListener('click', (e) => {
      const b = e.target.closest && e.target.closest('.pq-q');
      const old = document.getElementById('pq-q-pop');
      if (!b) { if (old && !e.target.closest('#pq-q-pop')) old.remove(); return; }
      e.preventDefault(); e.stopPropagation();
      if (old) { old.remove(); if (old.dataset.for === b.dataset.q) return; }
      const pop = document.createElement('div');
      pop.id = 'pq-q-pop';
      pop.dataset.for = b.dataset.q;
      pop.textContent = b.dataset.q;
      document.body.appendChild(pop);
      const r = b.getBoundingClientRect();
      pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left - 10)) + 'px';
      pop.style.top = (r.bottom + pop.offsetHeight + 8 > innerHeight ? r.top - pop.offsetHeight - 6 : r.bottom + 6) + 'px';
    }, true);
  }
  // switches for everyone, set by Ahmad (Shift+9), come with the leaderboard every 30 s. false = off on every PC
  const LS_FLAGS = 'pqsuite_flags_v1';
  const flagOff = (k) => { const f = lsGet(LS_FLAGS, null); return !!(f && f[k] === false); };
  window.addEventListener('storage', (e) => { if (e.key === LS_FLAGS) window.dispatchEvent(new Event('pq-flags')); });
  const HELP = {
    comboBatcher: 'Makes batches out of open picklists.\nPer combo: picklists with exactly the same products → 1 batch.\nGrouped: several combos in 1 batch (MEGAMULTI), in the order you choose.\nOptimized: the fewest different products per batch, named BELGIE / MIX / NON BELGIE.\nAuto batch: someone finishes a batch → they get the next one by themselves.',
    comboAlert: 'A picklist got a [COMBO CHANGED] comment (the products change from the one before in a grouped batch) → you get a popup so you don\'t miss it.',
    manco: 'On a picklist, every line that is not fully picked gets a Manco button: it takes the missing amount off the stock of that location (reason manco). Asks first, and a line can only be booked once.',
    replenish: 'Picqer has new aanvuladvies (stock to refill) → a small message on screen.',
    shipErr: 'A shipment fails (address, carrier…) → the picklist is handled for you: the error in the comments, urgent, out of the batch, an internal label, given to the right person.',
    addrFix: 'SendCloud refuses addresses or cities that are too long → this shortens them so the label can be made.',
    banner: 'Shows a shipment error at the top of the picklist, and hides comments you don\'t need while packing.',
    batchOpt: 'On the batches page: tags per batch (UNBOUND, DAYSON, picked) and colored borders, so you see at a glance what is going on.',
    zap: 'Z on a picklist: it goes to the ZAP person and gets printed. Ctrl+Alt+Z = overview of everything that got zapped.',
    dayson: 'Batches list: DAYSON alle blauwe = every blue batch (few open picklists left) gives its open picklists to DAYSON, after a confirm. Batch page: Picklijsten vrijmaken (work in progress) + green picked tags.',
    zaplog: 'The shared log behind ZAP and DAYSON. Proxy ids are accounts that never count as a picker or packer.',
    unpick: 'A button next to Pick alles that takes back everything that was picked on the picklist.',
    autoNext: 'In a batch: the shipment is made → the next picklist that still needs packing opens by itself.',
    pickAllKey: 'A on a picklist = Picqer\'s own Pick alles button. No such button for you there: every line gets ticked one by one (only teams with true pick all).',
    pickStats: 'Ctrl+Alt+P: who is picking right now (last 15 min, idle time), who packs, and charts per hour for any day. Bunsenstraat / Barnsteen at the top: switch warehouse. The idle alert is for the pickers of your own warehouse.',
    leaderboard: 'Packing points of the last 15 min: by how many products a picklist has to scan (single: 1,334 +0,1 per extra piece; multi: 2 + 0,4 per product; Clearly x1,25). Every warehouse (Bunsenstraat, Barnsteen) has its own board and king. Your rank bottom right (the warehouse you work in), Ctrl+Alt+L for everyone: switch warehouse at the top. Points are coins for the shop, crates and the pass (🪙 at the top), the same everywhere.',
    cardColor: 'A colored bar per product code on picklists, so look-alike products are easy to tell apart.',
    shiftTools: 'For shift leaders. Ctrl+Alt+S = Batch study (the next N batches timed: bind, first pick, pick time per stop / item, a realistic target and how everyone does). AANVULADVIES pill next to BE Pick-up / EIGENAAR (how many replenish advices there are, click = that page, every 60 sec). On a batch named MEGAMULTI: a progress bar at the top (picklists picked, items, %). And a message when a batch somebody is picking still has unbound picklists (no letter or no container) while there are picks on it.',
    upsellHide: 'On for everyone. Under product names some webshops add lines like "_upsell_type: bundle", "__kaching_bundles: …", "_bundle_id: …" or "_instant-ref: …". Those lines are hidden, the product name and location stay.',
    beCounter: 'In the header next to the coins: how many open picklists have the tag BE Pick-up, and how many EIGENAAR. Click one = those picklists in Picqer. Counts live (every 15 sec), gone after 23:00.',
  };
  function addStyle(id, css) {
    if (document.getElementById(id)) return;
    const s = document.createElement('style');
    s.id = id;
    s.textContent = css;
    (document.head || document.documentElement).appendChild(s);
  }

  /* =========================================================================
   *  BANNER: early CSS (document-start)
   * ========================================================================= */
  function bannerEarly() {
    const C = CFG.banner;
    const onPl = /^\/picklists\/\d+\/?$/.test(PATH);
    let css = '';
    if (C.hidePinned) css += '.card.pinned-comment, .pinned-comment { display: none !important; }';
    if (onPl && C.hideComments) css += `
      .log-timeline { display: none !important; }
      html:not(.pq-show-comments) .card:has(#comments),
      html:not(.pq-show-comments) #comments { display: none !important; }
      #pq-show-comments-btn {
        display: inline-flex; align-items: center; gap: 6px; margin: 4px 0 12px;
        padding: 2px 6px; border: 0; background: none; border-radius: 4px;
        font-size: 12px; color: inherit; opacity: .45; cursor: pointer;
      }
      #pq-show-comments-btn:hover { opacity: .8; background: rgba(0,0,0,.05); }
      html.pq-show-comments #pq-show-comments-btn { display: none; }`;
    if (css) addStyle('pq-hide-css', css);

    // backup: hide tagged comment blocks, debounced so it doesnt eat cpu
    const hideTagged = () => {
      const shown = document.documentElement.classList.contains('pq-show-comments');
      document.querySelectorAll(shown ? '.pinned-comment__body' : '.pinned-comment__body, .comment-body').forEach((b) => {
        if (SHIPERR_TAG_RE.test(b.textContent) || ADDRFIX_TAG_RE.test(b.textContent)) {
          const card = b.closest('.card, .pinned-comment, .comment');
          if (card) card.style.setProperty('display', 'none', 'important');
        }
      });
    };
    let t = null;
    // only when comments (or our style tag going missing) are involved
    const COMMENTISH = '.pinned-comment__body, .comment-body, .comment, .pinned-comment, #comments';
    const relevant = (recs) => recs.some((r) => [...r.addedNodes].some((n) => n.nodeType === 1 && (n.matches(COMMENTISH) || n.querySelector(COMMENTISH))) ||
      [...r.removedNodes].some((n) => n.id === 'pq-hide-css'));
    const mo = new MutationObserver((recs) => {
      if (t || !relevant(recs)) return;
      t = setTimeout(() => { t = null; if (css && !document.getElementById('pq-hide-css')) addStyle('pq-hide-css', css); hideTagged(); }, 250);
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    return () => { mo.disconnect(); clearTimeout(t); document.getElementById('pq-hide-css')?.remove(); };
  }

  /* =========================================================================
   *  BANNER: main (picklist page)
   * ========================================================================= */
  function bannerMain() {
    const id = picklistPageId();
    if (!id) return;
    const C = CFG.banner;

    if (C.hideComments) {
      const card = document.getElementById('comments')?.closest('.card');
      if (card && !document.getElementById('pq-show-comments-btn')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = 'pq-show-comments-btn';
        btn.innerHTML = '<i class="far fa-comments"></i> Toon opmerkingen';
        btn.addEventListener('click', () => {
          document.documentElement.classList.add('pq-show-comments');
          card.querySelectorAll('.comment').forEach((c) => c.style.removeProperty('display'));
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        card.parentNode.insertBefore(btn, card);
      }
    }

    const API = `${location.origin}/api/v1/picklists/${id}`;
    const get = (url) => fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
    const dismissKey = (msg, fixed) => `pq-shiperr-dismiss-${id}-${fixed ? 'f' : 'e'}-${msg}`;
    const isDismissed = (k) => { try { return !!localStorage.getItem(k); } catch (_) { return false; } };

    function render({ msg, who, when, fixed, live }) {
      document.getElementById('pq-shiperr-banner')?.remove();
      const key = dismissKey(msg, fixed);
      if (isDismissed(key)) return;
      const notices = document.querySelector('header.layout-header .layout-header-notices');
      const el = document.createElement(notices ? 'li' : 'div');
      el.id = 'pq-shiperr-banner';
      const bg = fixed ? 'hsl(45, 90%, 78%)' : 'hsl(0, 83%, 82%)';
      const fg = fixed ? 'hsl(35, 80%, 20%)' : 'hsl(0, 70%, 25%)';
      el.style.cssText = `display:flex;align-items:center;gap:8px;min-width:0;max-width:100%;
        padding:4px 10px;border-radius:6px;background:${bg};color:${fg};font-size:13px;line-height:1.3;list-style:none`
        + (notices ? '' : ';position:fixed;top:0;left:0;right:0;z-index:2147483647;border-radius:0');
      el.innerHTML = `
        <i class="far fa-triangle-exclamation" style="flex:none"></i>
        <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${escHtml(msg)}">
          <b>${fixed ? 'Adres aangepast, probeer opnieuw:' : 'Verzendfout:'}</b> ${escHtml(msg)}
          <span style="opacity:.75;font-size:11px;margin-left:4px">${live ? 'zojuist' : escHtml(`${who} · ${when}`)}</span>
        </span>
        <button type="button" title="Sluiten" style="flex:none;background:none;border:0;color:inherit;font-size:18px;line-height:1;cursor:pointer;padding:0 2px">&times;</button>`;
      el.querySelector('button').addEventListener('click', () => {
        try { localStorage.setItem(key, '1'); } catch (_) {}
        el.remove();
      });
      (notices || document.body).appendChild(el);
    }

    async function load() {
      const [pl, comments] = await Promise.all([get(API), get(`${API}/comments`)]);
      if (pl.status === 'closed' || pl.status === 'cancelled') return;
      const list = comments.sort((a, b) => b.idcomment - a.idcomment);
      const err = list.find((c) => SHIPERR_TAG_RE.test(c.body || ''));
      if (!err) return;
      const fix = list.find((c) => ADDRFIX_TAG_RE.test(c.body || ''));
      render({
        msg: err.body.split('\n')[0].replace(/^Verzendfout:\s*/, ''),
        who: err.author?.full_name || '',
        when: err.created_at,
        fixed: !!fix && fix.idcomment > err.idcomment,
      });
    }

    window.addEventListener('pq-shiperr', (e) => { if (e.detail?.id === id) render({ msg: e.detail.msg, live: true }); });
    window.addEventListener('pq-addrfix-done', () => load().catch(() => {}));
    load().catch((e) => console.warn('[shiperr-banner]', e));
  }

  /* =========================================================================
   *  SHIPMENT ERROR HANDLER
   * ========================================================================= */
  function shipErr() {
    const C = CFG.shipErr;
    const TAG = 'shiperr v2';
    const visible = (el) => !!el && !el.closest('.hidden') && el.getClientRects().length > 0;

    // only real shipment errors: red alert with .alert__container (like the original logger)
    // AND the text is about shipping. Works also when the error shows right after a page refresh.
    const SHIP_WORDS = /zending|verzend|shipment|label|sendcloud|postnl|dhl|dpd|gls|ups|carrier|vervoerder|parcel|pakket|adres|address|postcode|zipcode|city|plaats|receiver|validation/i;
    // the page alert (.alert__container) AND the red box inside the "Zending maken" popup (no .alert__container there)
    let lastBox = null;
    function findError(root) {
      for (const box of root.querySelectorAll('.alert.alert-danger .alert__container, .alert-danger, .modal .alert, dialog .alert, [role="dialog"] .alert')) {
        const al = box.closest('.alert, .alert-danger') || box;
        if (!visible(al)) continue;
        const c = box.matches('.alert__container') ? box : box.querySelector('.alert__container') || box;
        const msg = norm(c.textContent).replace(/\s*(Print internal label|Interne? label printen|Pauzeer)\s*$/i, '').trim();
        if (msg && SHIP_WORDS.test(msg)) { lastBox = al; return msg; }
      }
      return null;
    }

    function current() {
      const dlg = document.getElementById('singles-picklist-dialogue');
      if (visible(dlg)) {
        const a = dlg.querySelector('.picklist-details a[href^="/picklists/"]');
        const id = a && (a.getAttribute('href').match(/^\/picklists\/(\d+)/) || [])[1];
        if (!id) return null;
        return { id, ref: norm(a.textContent), mode: 'single', err: findError(dlg) || findError(document) };
      }
      const id = picklistPageId();
      if (id) return { id, ref: '', mode: 'multi', err: findError(document) };
      return null;
    }

    async function post(url, body) {
      const r = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: jsonHeaders(), body: JSON.stringify(body) });
      if (!r.ok) throw new Error(`${r.status}`);
      return r;
    }

    // same call as ZAP: form post, picqer prints it on your label printer
    const LABEL_MAX = 150;
    async function postForm(url, fields) {
      const fd = new FormData();
      fd.append('_token', csrf());
      for (const [k, v] of Object.entries(fields)) fd.append(k, v);
      const r = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'X-CSRF-TOKEN': csrf() }, body: fd });
      if (!r.ok) throw new Error(`${r.status}`);
      return r;
    }
    async function printLabel(pid, err) {
      const note = `VERZENDFOUT: ${err}`;
      try {
        await postForm(`/picklists/${pid}/internal-label`, { note });
      } catch (e) {
        if (note.length <= LABEL_MAX) throw e;
        await postForm(`/picklists/${pid}/internal-label`, { note: note.slice(0, LABEL_MAX - 3) + '...' });
      }
    }

    async function lastLoggedError(id) {
      try {
        const r = await fetch(`/api/v1/picklists/${id}/comments`, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (!r.ok) return null;
        const list = (await r.json()).sort((a, b) => b.idcomment - a.idcomment);
        const c = list.find((c) => SHIPERR_TAG_RE.test(c.body || ''));
        return c ? norm(c.body.split('\n')[0].replace(/^Verzendfout:\s*/, '')) : null;
      } catch (_) { return null; }
    }

    async function step(name, fn, out) {
      try { await fn(); out.push(`${name} ✓`); }
      catch (e) { out.push(`${name} ✗ (${e.message})`); }
    }

    function toast(ref, res) {
      const t = document.createElement('div');
      const ok = res.every((r) => r.includes('✓'));
      t.style.cssText = `position:fixed;top:16px;right:16px;z-index:100002;background:#fff;border-left:4px solid ${ok ? '#dc2626' : '#f59e0b'};
        border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.16);padding:10px 14px;max-width:340px;
        font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1f2937`;
      t.innerHTML = `<b>Verzendfout · ${escHtml(ref)}</b><div style="color:#6b7280;margin-top:3px">${escHtml(res.join(' · ') || 'gelogd')}</div>`;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 6000);
    }

    // ---- Sendcloud "Items value must be higher than 0.02": products with price 0 → price 1 (via the worker → Supabase), then try again
    const PRICE_ERR = /items value must be higher than 0[.,]02|item values are required to be greater than zero/i;
    const fixing = new Set();
    // ---- the fix animation, for every error the suite fixes itself: one block / reel per step ----
    //  Line clear (default): red blocks turn green per step, the line clears at the end. Slot machine: a reel per step lands on ✓, jackpot.
    function fixAnim(title) {
      addStyle('pq-fx-style', `
        #pq-fx{position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:100004;background:#fff;border:2px solid #2563eb;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.22);padding:14px 20px;font:600 15px system-ui,sans-serif;color:#0f172a;min-width:340px;max-width:560px;text-align:center}
        #pq-fx.ok{border-color:#16a34a} #pq-fx.bad{border-color:#dc2626}
        #pq-fx .row{display:flex;gap:6px;justify-content:center;margin:10px 0 6px;min-height:30px;flex-wrap:wrap}
        #pq-fx .blk{width:26px;height:26px;border-radius:5px;background:#f87171;transition:background .3s,transform .35s,opacity .35s}
        #pq-fx .blk.ok{background:#4ade80} #pq-fx .blk.gone{transform:scale(0);opacity:0}
        #pq-fx .reel{width:46px;height:46px;border-radius:9px;border:1px solid #cbd5e1;background:#f8fafc;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800}
        #pq-fx .reel.ok{color:#16a34a;border-color:#86efac;background:#f0fdf4}
        #pq-fx .st{font-weight:500;font-size:13px;color:#475569} #pq-fx .big{font-size:20px;font-weight:900;letter-spacing:.06em;animation:pqfxpop .4s ease-out}
        #pq-fx.ok .big{color:#16a34a} #pq-fx.bad .big{color:#dc2626}
        @keyframes pqfxpop{from{transform:scale(.3);opacity:0}to{transform:scale(1);opacity:1}}
        @media (prefers-reduced-motion:reduce){#pq-fx *{animation:none!important;transition:none!important}}`);
      document.getElementById('pq-fx')?.remove();
      const slot = C.anim === 'slot';
      const b = document.createElement('div'); b.id = 'pq-fx';
      b.innerHTML = `<div>${escHtml(title)}</div><div class="row"></div><div class="st">even wachten, niks printen…</div>`;
      document.body.appendChild(b);
      const row = b.querySelector('.row'), st = b.querySelector('.st');
      const SYM = ['€', '7', '★', '?', '!', '#'];
      let cur = null, timer = null;
      const finishCur = () => {
        if (!cur) return;
        clearInterval(timer); timer = null;
        cur.classList.add('ok'); if (slot) cur.textContent = '✓';
        cur = null;
      };
      return {
        step(label) { // a new step starts (the one before is done)
          finishCur();
          cur = document.createElement('div'); cur.className = slot ? 'reel' : 'blk'; row.appendChild(cur);
          if (slot) { let i = 0; const el = cur; timer = setInterval(() => { el.textContent = SYM[i++ % SYM.length]; }, 70); }
          st.textContent = label;
        },
        done(msg, sub) {
          finishCur();
          b.className = 'ok';
          const end = () => { b.innerHTML = `<div class="big">${slot ? 'JACKPOT' : 'LINE CLEAR'}</div><div>${escHtml(msg)}</div>${sub ? `<div class="st">${escHtml(sub)}</div>` : ''}`; setTimeout(() => b.remove(), 6000); };
          if (slot) setTimeout(end, 350);
          else { setTimeout(() => row.querySelectorAll('.blk').forEach((x) => x.classList.add('gone')), 250); setTimeout(end, 650); }
        },
        fail(msg) {
          clearInterval(timer);
          if (cur) { cur.style.background = slot ? '' : '#dc2626'; if (slot) cur.textContent = '✗'; }
          b.className = 'bad';
          b.insertAdjacentHTML('afterbegin', '<div class="big">GAME OVER</div>');
          st.textContent = msg;
          setTimeout(() => b.remove(), 12000);
        },
      };
    }
    async function supa(fn, body) {
      const u = String((CFG.leaderboard && CFG.leaderboard.url) || '').trim().replace(/\/+$/, '');
      if (!u) throw new Error('no worker url');
      const r = await fetch(`${u}/supa`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fn, body }) });
      const j = await r.json().catch(() => null);
      if (!j || !j.ok) throw new Error(`${fn} ${(j && j.status) || r.status}${j && j.data && (j.data.error || j.data.message || j.data.raw) ? ': ' + String(j.data.error || j.data.message || j.data.raw).slice(0, 120) : ''}`);
      return j.data;
    }
    async function priceFix({ id, ref, mode }) {
      if (fixing.has(id)) return true;
      fixing.add(id);
      const fx = fixAnim(`Order wordt gefixt · ${ref || '#' + id}`);
      try {
        fx.step('order ophalen…');
        const d = await supa('get_order_products', { picklistId: +id, environment: 'production' });
        const idorder = d && d.idorder;
        const low = ((d && d.products) || []).filter((p) => (+p.price || 0) <= 0.02 && (+p.amount || 0) - (+p.amount_cancelled || 0) > 0);
        if (!idorder) throw new Error('no order found');
        if (!low.length) throw new Error('no product with price 0 found');
        for (const p of low) { fx.step(`${p.productcode || p.name} → €1`); await supa('update_order_product_price', { orderId: idorder, idorder_product: p.idorder_product, price: 1, environment: 'production' }); }
        console.log('[pricefix]', { picklist: id, order: idorder, fixed: low.map((p) => p.productcode) });
        // try the shipment again (same button the packer would press)
        // the "Zending maken" button of the popup the error is in, else the one on the page
        const pop = lastBox && lastBox.closest('.modal, dialog, [role="dialog"], #singles-picklist-dialogue');
        const byText = (root) => root && [...root.querySelectorAll('button, a.btn, input[type=submit]')].find((b) => visible(b) && /zending maken|create shipment/i.test(b.textContent || b.value || ''));
        // = the popup's own submit (the button with the .creating-shipment-spinner in it). Never the page's button, that opens a 2nd popup
        const subm = (root) => root && [...root.querySelectorAll('.creating-shipment-spinner')].map((sp) => sp.closest('button, a.btn, input[type=submit]')).find((b) => b && visible(b));
        const btn = subm(pop) || subm(document) || byText(pop);
        fx.step('zending klaarzetten…');
        fx.done(`Order gefixt · ${low.length} product${low.length === 1 ? '' : 'en'} op €1`, btn ? 'zending wordt opnieuw gemaakt…' : 'maak de zending opnieuw');
        if (btn) setTimeout(() => btn.click(), 1300);
        return true;
      } catch (e) {
        console.warn('[pricefix]', e);
        fx.fail(`${e.message} · gewone verzendfout-afhandeling`);
        return false;
      } finally {
        setTimeout(() => fixing.delete(id), 60000); // the same picklist can be fixed again after a minute
      }
    }

    const done = new Set();
    let busy = false;

    async function handle({ id, ref, mode, err }) {
      console.log('[shiperr] seen', { id, mode, err, price: PRICE_ERR.test(err) });
      if (PRICE_ERR.test(err) && !done.has(id + '|pricefix')) { // fix the prices first: no label, no urgent, no comment
        done.add(id + '|pricefix');
        busy = true;
        try { if (await priceFix({ id, ref, mode })) { done.add(id + '|' + err); return; } }
        finally { busy = false; }
      }
      const key = id + '|' + err;
      if (done.has(key) || busy) return;
      done.add(key);
      busy = true;
      try {
        window.dispatchEvent(new CustomEvent('pq-shiperr', { detail: { id, msg: err, mode } }));
        const pid = parseInt(id, 10);
        // same error already logged on this picklist = no 2nd label / comment
        const isNew = (await lastLoggedError(id)) !== err;
        const res = [];
        if (C.urgent) await step('urgent', () => post('/picklists/make-urgent', { idpicklists: [pid] }), res);
        if (C.unlink) await step('uit batch', () => post('/picklists/batches/unlink', { idpicklist: pid, idpicklists: [pid] }), res);
        // an error the suite fixes itself (address / city too long → address fixer) gets no internal label
        const fixable = use('addrFix') && (/receiver's address line exceeds the \d+-character limit/i.test(err) || /validation_error \(city\): Ensure this value has at most \d+ characters/i.test(err));
        if (C.label && isNew && !fixable) await step('label', () => printLabel(pid, err), res);
        else if (C.label && isNew && fixable) res.push('geen label (wordt gefixt)');
        if (C.assign) await step('toegewezen', () => post(`/api/v1/picklists/${pid}/assign`, { iduser: +C.assignTo }), res);

        if (C.comment && isNew) {
          await post(`/api/v1/picklists/${pid}/comments`, {
            body: `Verzendfout: ${err}\nActies: ${res.join(' · ') || '-'}\n[${TAG} pl=${id} ${mode} by=${myUserId()} ts=${Date.now()}]`,
          });
        }
        // the packer did the work but can't close it: half the points (the middle stop checks the picklist + the comment itself)
        if (C.comment && isNew && can('leaderboard')) {
          const u = String((CFG.leaderboard && CFG.leaderboard.url) || '').trim().replace(/\/+$/, '');
          if (u) fetch(`${u}/err`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: String(myUserId()), picklist: String(pid) }) }).catch(() => {});
        }
        console.log(`[shiperr] ${mode} ${ref || id}:`, err, res);
        toast(ref || `#${id}`, res);
      } catch (e) {
        console.warn('[shiperr]', e);
        done.delete(key);
      } finally {
        busy = false;
      }
    }

    let seenTick = -1;
    setInterval(() => {
      if (document.hidden || busy || seenTick === DOM_TICK) return; // nothing changed on the page
      seenTick = DOM_TICK;
      const c = current();
      if (c && c.err) handle(c);
    }, 700);
  }

  /* =========================================================================
   *  ADDRESS FIXER (picklist page)
   * ========================================================================= */
  function addrFix() {
    const id = picklistPageId();
    if (!id) return;
    const C = CFG.addrFix;
    const ADDR_TRIGGER = "The receiver's address line exceeds the 40-character limit";
    const CITY_RE = /validation_error \(city\): Ensure this value has at most (\d+) characters/i;
    const ADDR_MAX = +C.addrMax || 40;
    const API = `${location.origin}/api/v1/picklists/${id}`;

    const low = (s) => norm(s).toLowerCase();
    const flat = (s) => low(s).replace(/[\s,]/g, '');
    const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const countryName = (code) => { try { return new Intl.DisplayNames(['nl'], { type: 'region' }).of(code) || code; } catch (_) { return code; } };
    const get = (url) => fetch(url, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then((r) => { if (!r.ok) throw new Error('api ' + r.status); return r.json(); });
    const log = (...a) => console.log('[addrfix]', ...a);
    const zipRegex = (zip) => new RegExp(esc(zip.replace(/\s+/g, '')).split('').join('\\s*'), 'gi');
    const splitParts = (s) => (s || '').split(',').map(norm).filter(Boolean);

    function fit(parts, max) {
      const head = [];
      let i = 0;
      for (; i < parts.length; i++) {
        if (head.length && [...head, parts[i]].join(', ').length > max) break;
        head.push(parts[i]);
      }
      let first = head.join(', ');
      let rest = parts.slice(i);
      if (first.length > max) {
        const words = first.split(' ');
        let cut = '', j = 0;
        for (; j < words.length; j++) {
          const next = cut ? cut + ' ' + words[j] : words[j];
          if (cut && next.length > max) break;
          cut = next;
        }
        rest = [words.slice(j).join(' '), ...rest].filter(Boolean);
        first = cut;
      }
      return { head: first, rest: rest.join(', ') };
    }
    const appendA2 = (a2, extra) => {
      if (!extra) return a2;
      if (a2 && flat(a2).includes(flat(extra))) return a2;
      return [a2, extra].filter(Boolean).join(', ');
    };
    function fixAddress(b) {
      let parts = splitParts(b.a1);
      if (b.zip) parts = parts.map((p) => norm(p.replace(zipRegex(b.zip), ''))).filter(Boolean);
      if (b.city) parts = parts.filter((p) => low(p) !== low(b.city));
      const { head, rest } = fit(parts, ADDR_MAX);
      return { ...b, a1: head, a2: rest ? [rest, b.a2].filter(Boolean).join(', ') : b.a2 };
    }
    function fixCity(b, limit) {
      let parts = splitParts(b.city);
      if (b.zip) parts = parts.map((p) => norm(p.replace(zipRegex(b.zip), ''))).filter(Boolean);
      parts = parts.map((p) => {
        const w = p.split(' ');
        if (w.length % 2 === 0) {
          const h = w.length / 2;
          if (low(w.slice(0, h).join(' ')) === low(w.slice(h).join(' '))) return w.slice(0, h).join(' ');
        }
        return p;
      });
      const addrParts = new Set([...splitParts(b.a1), ...splitParts(b.a2)].map(flat));
      const seen = new Set();
      parts = parts.filter((p, i) => {
        const k = flat(p);
        if (!k || seen.has(k)) return false;
        seen.add(k);
        if (i > 0 && addrParts.has(k)) return false;
        return true;
      });
      const { head, rest } = fit(parts, limit);
      return { ...b, city: head, a2: appendA2(b.a2, rest) };
    }

    function confirmDialog(before, after, { title, subtitle, counts }) {
      return new Promise((resolve) => {
        const keep = new Map();
        `${after.a1} ${after.a2} ${after.city}`.split(/\s+/).forEach((w) => {
          const k = w.replace(/,/g, '').toLowerCase();
          if (k) keep.set(k, (keep.get(k) || 0) + 1);
        });
        const markRemoved = (str) => str.split(/(\s+)/).map((tok) => {
          const k = tok.replace(/,/g, '').trim().toLowerCase();
          if (!k) return escHtml(tok);
          if (keep.get(k) > 0) { keep.set(k, keep.get(k) - 1); return escHtml(tok); }
          return `<s style="color:#dc2626">${escHtml(tok)}</s>`;
        }).join('');
        const empty = '<i style="opacity:.4">leeg</i>';
        const cnt = (s, max, aft) => max == null ? '' :
          `<div style="font-size:11px;opacity:.5;${aft && s.length > max ? 'color:#dc2626;opacity:1' : ''}">${s.length}/${max} tekens</div>`;
        const row = (label, key, diff) => {
          const b = before[key], a = after[key], max = counts[key];
          return `<tr>
            <td style="padding:4px 8px;opacity:.6">${label}</td>
            <td style="padding:4px 8px">${b ? (diff ? markRemoved(b) : escHtml(b)) : empty}${cnt(b, max, false)}</td>
            <td style="padding:4px 8px;${b !== a ? 'font-weight:600' : ''}">${a ? escHtml(a) : empty}${cnt(a, max, true)}</td>
          </tr>`;
        };
        const wrapEl = document.createElement('div');
        wrapEl.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
        wrapEl.innerHTML = `
          <div style="background:#fff;color:#111;border-radius:8px;max-width:680px;width:100%;padding:18px;font:14px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.3)">
            <div style="font-weight:600;font-size:16px;margin-bottom:4px">${escHtml(title)}</div>
            <div style="opacity:.7;margin-bottom:12px">${escHtml(subtitle)}</div>
            <table style="width:100%;border-collapse:collapse">
              <tr style="font-size:12px;opacity:.6"><th></th><th style="text-align:left;padding:4px 8px">Voor</th><th style="text-align:left;padding:4px 8px">Na</th></tr>
              ${row('Adres 1', 'a1', true)}
              ${row('Adres 2', 'a2', true)}
              ${row('Postcode', 'zip', false)}
              ${row('Plaats', 'city', true)}
              ${row('Land', 'countryLabel', false)}
            </table>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:16px">
              <button type="button" class="btn btn-default" data-x="no">Annuleer</button>
              <button type="button" class="btn btn-primary" data-x="yes">Opslaan</button>
            </div>
          </div>`;
        wrapEl.addEventListener('click', (e) => {
          const x = e.target.dataset?.x || (e.target === wrapEl ? 'no' : null);
          if (!x) return;
          wrapEl.remove();
          resolve(x === 'yes');
        });
        document.body.appendChild(wrapEl);
      });
    }

    async function save(p, a) {
      const body = new URLSearchParams({
        _token: csrf(), name: p.deliveryname || '', contactname: p.deliverycontact || '',
        address: a.a1, address2: a.a2, zipcode: a.zip, city: a.city,
        region: p.deliveryregion || '', country: p.deliverycountry || '', submit: '',
      });
      const r = await fetch(`${location.origin}/picklists/${id}/change-address`, {
        method: 'POST', credentials: 'same-origin',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' }, body,
      });
      if (!r.ok) throw new Error('save ' + r.status);
    }

    async function logFix(kind, before, after) {
      const labels = { a1: 'Adres 1', a2: 'Adres 2', city: 'Plaats' };
      const changes = Object.keys(labels).filter((k) => before[k] !== after[k])
        .map((k) => `${labels[k]}: "${before[k]}" -> "${after[k]}"`).join('\n');
      const body = `${kind} aangepast:\n${changes}\n[addrfix v1 pl=${id} by=${myUserId()} ts=${Date.now()}]`;
      await fetch(`${API}/comments`, { method: 'POST', credentials: 'same-origin', headers: jsonHeaders(), body: JSON.stringify({ body }) }).catch(() => {});
    }

    let running = false;
    async function run(liveMsg) {
      if (running) return;
      running = true;
      try {
        const p = await get(API);
        if (p.status === 'closed' || p.status === 'cancelled') return log('skip: status', p.status);
        let msg = liveMsg;
        if (!msg) {
          const list = (await get(`${API}/comments`)).sort((a, b) => b.idcomment - a.idcomment);
          const err = list.find((c) => SHIPERR_TAG_RE.test(c.body || ''));
          if (!err) return;
          const fix = list.find((c) => ADDRFIX_TAG_RE.test(c.body || ''));
          if (fix && fix.idcomment > err.idcomment) return log('skip: already fixed after last error');
          msg = err.body;
        }
        const country = (p.deliverycountry || '').toUpperCase();
        const before = {
          a1: norm(p.deliveryaddress), a2: norm(p.deliveryaddress2),
          zip: norm(p.deliveryzipcode), city: norm(p.deliverycity), countryLabel: countryName(country),
        };
        let after, opts, kind;
        const cityMatch = msg.match(CITY_RE);
        if (msg.includes(ADDR_TRIGGER)) {
          if (country !== 'GB') return log('skip: address fix is UK only, country', country);
          after = fixAddress(before);
          kind = 'Adres';
          opts = { title: 'Adres aanpassen?', subtitle: `SendCloud: adresregel langer dan ${ADDR_MAX} tekens`, counts: { a1: ADDR_MAX, a2: ADDR_MAX } };
        } else if (cityMatch) {
          if (C.cityUkOnly && country !== 'GB') return log('skip: city fix is UK only, country', country);
          const limit = +cityMatch[1] || 30;
          after = fixCity(before, limit);
          kind = 'Plaats';
          opts = { title: 'Plaats aanpassen?', subtitle: `SendCloud: plaats langer dan ${limit} tekens`, counts: { city: limit, a2: ADDR_MAX } };
        } else {
          return;
        }
        if (['a1', 'a2', 'city'].every((k) => before[k] === after[k])) return log('skip: nothing to change');
        if (!(await confirmDialog(before, after, opts))) return log('cancelled');
        await save(p, after);
        await logFix(kind, before, after);
        window.dispatchEvent(new CustomEvent('pq-addrfix-done', { detail: { id } }));
        setTimeout(() => location.reload(), 600);
      } catch (e) {
        console.warn('[addrfix]', e);
      } finally {
        running = false;
      }
    }

    window.addEventListener('pq-shiperr', (e) => { if (e.detail?.id === id) run(e.detail.msg); });
    run();
  }

  /* =========================================================================
   *  UNPICK ALL (picklist page)
   * ========================================================================= */
  function unpickAll() {
    const id = picklistPageId();
    if (!id) return;

    async function unpick(locationId, amount) {
      const r = await fetch(`/api/v1/picklists/${id}/pick`, {
        method: 'POST', credentials: 'same-origin', headers: jsonHeaders(),
        body: JSON.stringify({ idpicklist_product_location: Number(locationId), amount: -amount }),
      });
      if (!r.ok) throw new Error(`unpick failed for ${locationId}: ${r.status}`);
      return r.json();
    }

    async function run(button) {
      const jobs = [];
      document.querySelectorAll('.picklist-line').forEach((row) => {
        const span = row.querySelector('.amount-picked');
        const picked = span ? Number(span.textContent.trim()) : 0;
        if (picked > 0) jobs.push({ locationId: row.dataset.idpicklistProductLocation, amount: picked, code: row.dataset.productcode });
      });
      if (!jobs.length) { alert('Nothing picked on this picklist.'); return; }
      button.disabled = true;
      button.textContent = 'Unpicking...';
      try {
        for (const j of jobs) { await unpick(j.locationId, j.amount); console.log(`unpicked ${j.amount}x ${j.code}`); }
        location.reload();
      } catch (err) {
        console.error(err);
        alert('Something went wrong, check the console.');
        button.disabled = false;
        button.textContent = 'Unpick all';
      }
    }

    const draw = () => {
      if (document.getElementById('pq-unpick-btn')) return true;
      const controls = document.querySelector('.card-heading-controls .stack');
      if (!controls) return false;
      const b = document.createElement('button');
      b.type = 'button';
      b.id = 'pq-unpick-btn';
      b.className = 'btn btn-sm';
      b.textContent = 'Unpick all';
      b.addEventListener('click', () => run(b));
      controls.prepend(b);
      return true;
    };
    if (!draw()) { let n = 0; const iv = setInterval(() => { if (draw() || ++n > 20) clearInterval(iv); }, 500); }
  }

  /* =========================================================================
   *  COMBO ALERT
   * ========================================================================= */
  function comboAlert() {
    const C = CFG.comboAlert;
    const MARKER = '[COMBO CHANGED]';
    addStyle('ca-style', `
      #ca-ov{position:fixed;inset:0;z-index:100000;background:rgba(15,23,42,.35);display:flex;align-items:flex-start;justify-content:center;padding-top:14vh}
      #ca-box{width:420px;max-width:92vw;background:#fff;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.18);
        font:14px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1f2937;overflow:hidden;animation:ca-in .12s ease-out}
      #ca-box .hd{display:flex;align-items:center;gap:8px;padding:14px 18px;border-bottom:1px solid #e5e7eb;font-weight:600;font-size:15px}
      #ca-box .dot{width:8px;height:8px;border-radius:50%;background:#f59e0b}
      #ca-box .bd{padding:14px 18px;line-height:1.55}
      #ca-box .ln{padding:3px 0;font-weight:500}
      #ca-box .add{color:#15803d}
      #ca-box .rem{color:#b91c1c}
      #ca-box .ft{display:flex;justify-content:space-between;align-items:center;padding:10px 18px;background:#f9fafb;border-top:1px solid #e5e7eb}
      #ca-box .hint{font-size:12px;color:#6b7280}
      #ca-box button{background:#2563eb;color:#fff;border:0;border-radius:6px;padding:7px 16px;font:600 13px inherit;cursor:pointer}
      #ca-box button:hover{background:#1d4ed8}
      @keyframes ca-in{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}`);

    function body(combo) {
      combo = combo.replace(/^["'“”„\s]+|["'“”\s]+$/g, '');
      if (!combo) return 'Next picklists have a different combination.';
      const parts = combo.split(' ; ').map((p) => p.trim()).filter(Boolean);
      if (!parts.some((p) => /^[+-] /.test(p))) return escHtml(combo);
      return parts.map((p) => `<div class="ln ${p[0] === '+' ? 'add' : p[0] === '-' ? 'rem' : ''}">${escHtml(p)}</div>`).join('');
    }

    function show(text) {
      if (document.getElementById('ca-ov')) return;
      const ov = document.createElement('div');
      ov.id = 'ca-ov';
      ov.innerHTML = `
        <div id="ca-box">
          <div class="hd"><span class="dot"></span>Combo changed</div>
          <div class="bd">${body(text.replace(MARKER, '').trim())}</div>
          <div class="ft"><span class="hint">Space / Enter to continue</span><button>OK</button></div>
        </div>`;
      function onKey(e) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          kill();
        }
      }
      function kill() { ov.remove(); window.removeEventListener('keydown', onKey, true); }
      ov.querySelector('button').onclick = kill;
      ov.onclick = (e) => { if (e.target === ov) kill(); };
      window.addEventListener('keydown', onKey, true);
      document.body.appendChild(ov);
      if (C.beep) beep(660, 0.08, 0.12);
    }

    const seen = new Set();
    function scan() {
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: (n) => n.nodeValue.includes(MARKER) && !n.parentElement.closest('#ca-ov, #cb-overlay, #pqs-ov, textarea, input')
          ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP,
      });
      const node = walker.nextNode();
      if (!node) return;
      const text = norm(node.parentElement.textContent || node.nodeValue);
      const key = location.pathname + '|' + text;
      if (seen.has(key)) return;
      seen.add(key);
      check(text).then((t) => { if (t) show(t); });
    }
    // the comment can be old (a MEGAMULTI that was cancelled, the picklist now in another batch): check against the
    // batch it is in NOW. Popup only if the products really change from the picklist before it, with the real change.
    const PL_ID = (location.pathname.match(/^\/picklists\/(\d+)/) || [])[1];
    async function check(text) {
      if (!PL_ID) return text; // not a picklist page: as before
      try {
        const r = await fetch(`/api/v1/picklists/${PL_ID}`, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
        if (!r.ok) return text;
        const pl = await r.json();
        if (!pl.idpicklist_batch) return null; // not in a batch anymore: nothing changes
        const b = await batchJson(pl.idpicklist_batch, 15000);
        const live = (b.picklists || []).filter((x) => x.status !== 'cancelled' && x.alias)
          .sort((x, y) => x.alias.length - y.alias.length || x.alias.localeCompare(y.alias));
        const i = live.findIndex((x) => String(x.idpicklist) === String(PL_ID));
        if (i <= 0) return null; // first in the batch (or not found): no change before it
        const prevId = String(live[i - 1].idpicklist), me = {}, prev = {}, names = {};
        for (const pr of b.products || []) {
          const code = String(pr.productcode || pr.idproduct);
          names[code] = pr.name || code;
          for (const x of pr.picklists || []) {
            const id = String(x.idpicklist), a = +x.amount || 0;
            if (id === String(PL_ID)) me[code] = (me[code] || 0) + a;
            else if (id === prevId) prev[code] = (prev[code] || 0) + a;
          }
        }
        const lines = [];
        for (const c of Object.keys(me)) if (me[c] !== prev[c]) lines.push(`+ ${me[c]}x ${names[c]}`);
        for (const c of Object.keys(prev)) if (me[c] !== prev[c]) lines.push(`- ${prev[c]}x ${names[c]}`);
        return lines.length ? `${MARKER} ${lines.join(' ; ')}` : null; // same products as the one before = old comment
      } catch (_) { return text; } // can't check: better a popup too many than one missed
    }
    // only look at what Picqer adds (a comment with the marker), not the whole page every second
    let maybe = document.body.textContent.indexOf(MARKER) !== -1;
    new MutationObserver((recs) => {
      if (maybe) return;
      for (const r of recs) for (const n of r.addedNodes) if ((n.nodeType === 1 || n.nodeType === 3) && (n.textContent || '').indexOf(MARKER) !== -1) { maybe = true; return; }
    }).observe(document.body, { childList: true, subtree: true });
    setInterval(() => {
      if (!maybe || document.hidden || document.getElementById('ca-ov')) return;
      maybe = false;
      scan();
    }, 1000);
  }

  // ---------- MEGAMULTI progress bar on the picklist page (whoever packs it sees how far the batch is) ----------
  function megaBarPicklist() {
    const int = (x) => Math.floor(+x || 0).toLocaleString('nl-NL');
    if (!/^\/picklists\/\d+/.test(location.pathname)) return;
    const batchId = () => { const a = document.querySelector('.part-of-batch a[href*="/picklists/batches/"], .page-heading a[href*="/picklists/batches/"]'); return a && (a.getAttribute('href').match(/batches\/(\d+)/) || [])[1]; };
    addStyle('pq-mm-style', `
      #pq-mm{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:10px;padding:3px 24px;background:#fff;border-bottom:1px solid #e2e8f0;font:500 11px system-ui,sans-serif;color:#0f172a;line-height:16px}
      #pq-mm b.t{font-weight:800;letter-spacing:.04em;color:#7c3aed;white-space:nowrap}
      #pq-mm .mb{flex:1;height:6px;border-radius:999px;background:#ede9fe;position:relative;overflow:hidden;min-width:80px}
      #pq-mm .mb i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,#8b5cf6,#6366f1);transition:width .6s}
      #pq-mm .mb.ok i{background:#10b981}
      #pq-mm span{white-space:nowrap;font-variant-numeric:tabular-nums} #pq-mm .mut{color:#64748b}
      html.pq-dark #pq-mm{background:var(--th-bg,#0f1117);border-color:rgba(255,255,255,.08);color:#e2e8f0}
      html.pq-dark #pq-mm .mb{background:rgba(255,255,255,.1)} html.pq-dark #pq-mm .mut{color:#94a3b8}
      @media (max-width:700px){#pq-mm .mut{display:none}}`);
    // where you are = the slot letter (a..z, aa..az, ba..bz …) read from the page, no call.
    // batch size: read once per batch and kept on this PC, checked again at most every 5 min
    const LS_MB = 'pq_mm_batches';
    const slotNr = (al) => [...String(al).toLowerCase()].reduce((n, c) => n * 26 + (c.charCodeAt(0) - 96), 0);
    const aliasHere = () => { const el = document.querySelector('.part-of-batch') || document.querySelector('.page-heading'); const m = el && el.textContent.match(/Alias\s+([A-Za-z]{1,3})\b/); return m ? m[1] : null; };
    async function info(id) {
      const all = lsGet(LS_MB, {}) || {};
      const c = all[id];
      if (c && Date.now() - c.at < 5 * 60000) return c;
      let b = null;
      try { b = await batchJson(id, 8000); } catch (_) { return c || null; }
      if (!b || !Array.isArray(b.picklists)) return c || null;
      const live = b.picklists.filter((p) => p.status !== 'cancelled');
      const slots = live.map((p) => slotNr(p.alias || '')).filter((n) => n > 0);
      const x = { at: Date.now(), mm: /MEGAMULTI/i.test([b.title, b.display_title, b.name, b.description].filter(Boolean).join(' ')), n: live.length, last: slots.length ? Math.max(...slots) : live.length, nr: String(b.picklist_batchid || id) };
      all[id] = x;
      const keys = Object.keys(all); if (keys.length > 50) keys.sort((k1, k2) => all[k1].at - all[k2].at).slice(0, keys.length - 50).forEach((k) => delete all[k]);
      lsSet(LS_MB, all);
      return x;
    }
    async function tick() {
      const id = batchId();
      if (!id) { document.getElementById('pq-mm')?.remove(); return; }
      const x = await info(id);
      if (!x || !x.mm) { document.getElementById('pq-mm')?.remove(); return; }
      const al = aliasHere(), pos = al ? slotNr(al) : 0, tot = Math.max(x.last || 0, x.n || 0, pos);
      const pct = tot && pos ? Math.min(100, Math.round((pos / tot) * 100)) : 0;
      let bar = document.getElementById('pq-mm');
      if (!bar) { bar = document.createElement('div'); bar.id = 'pq-mm'; }
      const host = document.querySelector('.layout-content');
      if (host && bar.parentNode !== host) host.prepend(bar); else if (!host && !bar.parentNode) document.body.prepend(bar);
      bar.title = `MEGAMULTI batch ${x.nr} · picklist ${pos || '?'} of ${tot}${al ? ` (slot ${al.toUpperCase()})` : ''}`;
      bar.innerHTML = `<b class="t">MEGAMULTI</b><span><b>${pos || '?'}</b> / ${int(tot)}</span><div class="mb${pct >= 100 ? ' ok' : ''}"><i style="width:${pct}%"></i></div><span><b>${pct}%</b></span><span class="mut">${al ? `slot ${escHtml(al.toUpperCase())} · ` : ''}${int(Math.max(0, tot - pos))} to go</span>`;
    }
    setTimeout(tick, 600);
    setInterval(() => { if (!document.hidden) tick(); }, 60000); // only the cache: a real call at most every 5 min
  }

  // ---------- BE Pick-up counter (team feature, until 23:00): open picklists with that tag, counts down live ----------
  function tagPillStyle() {
    addStyle('pq-be-style', `
        #pq-tags{display:inline-flex;align-items:center;margin-right:10px;border:1px solid rgba(255,255,255,.16);border-radius:8px;overflow:hidden;height:24px}
        .pq-tagpill{display:inline-flex;align-items:center;gap:6px;height:100%;padding:0 9px;color:inherit !important;font:600 10.5px system-ui,sans-serif;letter-spacing:.03em;white-space:nowrap;text-decoration:none !important;transition:background .15s}
        .pq-tagpill + .pq-tagpill{border-left:1px solid rgba(255,255,255,.16)}
        .pq-tagpill span{opacity:.7;text-transform:uppercase}
        a.pq-tagpill{cursor:pointer} a.pq-tagpill:hover{background:rgba(255,255,255,.1)}
        .pq-tagpill.stale{opacity:.55} .pq-tagpill.stale b::after{content:'?';margin-left:1px;opacity:.7}
        .pq-tagpill b{font-size:12px;font-weight:800;font-variant-numeric:tabular-nums;display:inline-block}
        .pq-tagpill.dn b{animation:pqBeDn 1.4s ease} .pq-tagpill.up b{animation:pqBeUp 1.4s ease}
        @keyframes pqBeDn{0%{color:#4ade80;transform:translateY(-4px)}100%{transform:none}}
        @keyframes pqBeUp{0%{color:#fb7185;transform:translateY(4px)}100%{transform:none}}`);
  }
  // the small pill group in Picqer's header (BE / EIGENAAR from the worker, AANVULADVIES from shiftTools)
  function tagGroup() {
    const hdr = document.querySelector('.layout-header-navigation');
    if (!hdr) return null;
    tagPillStyle();
    let nav = document.getElementById('pq-tags');
    if (!nav || !nav.isConnected) { nav = nav || document.createElement('div'); nav.id = 'pq-tags'; hdr.prepend(nav); }
    return nav;
  }
  // left → right: BATCHES · BE · EIGENAAR · AANVULADVIES · FEDEX
  const PILL_RANK = { 'pq-tag-batches': 0, 'pq-tag-be': 1, 'pq-tag-eig': 2, 'pq-tag-aanvul': 8, 'pq-tag-fedex': 9 };
  function tagOrder() {
    const nav = document.getElementById('pq-tags');
    if (!nav) return;
    const kids = [...nav.children], rank = (el) => PILL_RANK[el.id] ?? 5;
    const sorted = [...kids].sort((a, b) => rank(a) - rank(b));
    if (sorted.some((el, i) => el !== kids[i])) sorted.forEach((el) => nav.appendChild(el));
  }
  function tagGroupTidy() { const n = document.getElementById('pq-tags'); if (n && !n.children.length) n.remove(); }
  const OWN_PILLS = new Set(['pq-tag-aanvul', 'pq-tag-batches', 'pq-tag-fedex']); // pills the BE loop must leave alone
  function tagPills() {
    const URL_ = norm(String((CFG.leaderboard && CFG.leaderboard.url) || '')).replace(/\/+$/, '');
    const int = (x) => Math.floor(+x || 0).toLocaleString('nl-NL');
    async function beTick() {
      const pills = () => [...document.querySelectorAll('.pq-tagpill')].filter((x) => !OWN_PILLS.has(x.id));
      const gone = () => { pills().forEach((x) => x.remove()); tagGroupTidy(); };
      if (!can('beCounter') || !URL_ || new Date().getHours() >= 23) { gone(); return; }
      let j = null;
      try { j = await (await fetch(`${URL_}/be`, { credentials: 'omit', cache: 'no-store' })).json(); } catch (_) {}
      if (!j || j.n == null) { gone(); return; }
      const nav = tagGroup();
      if (!nav) return;
      // older worker: only the BE number
      const tags = Array.isArray(j.tags) && j.tags.length ? j.tags : [{ key: 'be', label: 'BE Pick-up', n: j.n, peak: j.peak, id: 252185 }];
      const keep = new Set(tags.map((t) => 'pq-tag-' + t.key));
      pills().forEach((x) => { if (!keep.has(x.id)) x.remove(); });
      [...tags].reverse().forEach((t) => { // prepend in reverse = BE first, then EIGENAAR
        const id = 'pq-tag-' + t.key, href = t.id ? `${location.origin}/picklists?filter_tags_in=${encodeURIComponent(t.id)}` : '';
        let el = document.getElementById(id);
        if (!el || !el.isConnected || (href ? el.tagName !== 'A' : el.tagName === 'A')) { el?.remove(); el = document.createElement(href ? 'a' : 'div'); el.id = id; el.className = 'pq-tagpill'; }
        if (href) el.href = href;
        nav.prepend(el);
        const was = el.dataset.n == null ? null : +el.dataset.n;
        el.dataset.n = t.n;
        el.title = `open picklists with the tag ${t.label} · most today ${t.peak || t.n}${href ? ' · click to see them' : ''}`;
        el.innerHTML = `<span>${escHtml(t.label)}</span><b>${int(t.n)}</b>`;
        if (was != null && was !== t.n) { el.classList.remove('dn', 'up'); void el.offsetWidth; el.classList.add(t.n < was ? 'dn' : 'up'); }
      });
      tagOrder();
    }
    setInterval(() => { if (!document.hidden) beTick(); }, 15000);
    setTimeout(beTick, 1500);
  }

  /* =========================================================================
   *  SHIFT LEADER TOOLS (team feature shiftTools)
   *   - AANVULADVIES pill in the header group (count of /products/replenish-advice, 60 s, shared by tabs)
   *   - MEGAMULTI progress bar on a batch page whose batch is named MEGAMULTI
   *   - message when a batch has picks but still unbound picklists (worker /shift, reads Picqer only)
   * ========================================================================= */
  function shiftTools() {
    const C = CFG.shiftTools || {};
    const URL_ = norm(String((CFG.leaderboard && CFG.leaderboard.url) || '')).replace(/\/+$/, '');
    const int = (x) => Math.floor(+x || 0).toLocaleString('nl-NL');
    const AURL = '/products/replenish-advice', LS_A = 'pq_aanvul', LS_ALOCK = 'pq_aanvul_lock';

    // ---------- AANVULADVIES pill ----------
    async function aanvulCount() {
      const c = lsGet(LS_A, null);
      // the replenish alert (if on) reads the same page every minute and leaves the count → only ask Picqer ourselves when it went quiet
      const maxAge = use('replenish') ? Math.max(15, +(CFG.replenish || {}).intervalSec || 60) * 1000 + 15000 : 58000;
      if (c && Date.now() - c.at < maxAge) return c;
      if (Date.now() - lsGet(LS_ALOCK, 0) < 20000) return c; // another tab is asking right now
      if (use('replenish') && Date.now() - lsGet('ra_last', 0) < 15000) { setTimeout(aanvulTick, 4000); return c; } // the replenish alert is asking right now → use its answer
      lsSet(LS_ALOCK, Date.now());
      try {
        const r = await fetch(AURL, { credentials: 'same-origin', cache: 'no-store' });
        if (!r.ok) return c;
        const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
        const table = doc.querySelector('.replenish-advice-table');
        if (!table) return c;
        const n = table.querySelectorAll('tbody tr').length;
        const more = !!doc.querySelector('.pagination li a[rel="next"], .pagination .next:not(.disabled)');
        const out = { n, more, at: Date.now() };
        lsSet(LS_A, out);
        return out;
      } catch (_) { return c; } finally { lsSet(LS_ALOCK, 0); }
    }
    function aanvulPill(c) {
      let el = document.getElementById('pq-tag-aanvul');
      if (!c || C.aanvul === false) { el?.remove(); tagGroupTidy(); return; }
      const nav = tagGroup();
      if (!nav) return;
      if (!el || !el.isConnected) { el = document.createElement('a'); el.id = 'pq-tag-aanvul'; el.className = 'pq-tagpill'; el.href = location.origin + AURL; }
      if (el.parentNode !== nav) nav.appendChild(el);
      tagOrder();
      const was = el.dataset.n == null ? null : +el.dataset.n;
      el.dataset.n = c.n;
      el.title = `replenish advice (aanvuladvies) · ${c.n}${c.more ? '+' : ''} products to refill · click to see them`;
      el.innerHTML = `<span>Aanvuladvies</span><b>${int(c.n)}${c.more ? '+' : ''}</b>`;
      if (was != null && was !== c.n) { el.classList.remove('dn', 'up'); void el.offsetWidth; el.classList.add(c.n < was ? 'dn' : 'up'); }
    }
    async function aanvulTick() { if (C.aanvul === false) return aanvulPill(null); aanvulPill(await aanvulCount()); }
    if (C.aanvul !== false) {
      setTimeout(() => { const c = lsGet(LS_A, null); if (c) aanvulPill(c); }, 900); // last known number right away
      setTimeout(aanvulTick, use('replenish') ? 6000 : 1200); // the replenish alert asks at 3 s: wait for its answer
      setInterval(() => { if (!document.hidden) aanvulTick(); }, 15000); // cheap: only asks Picqer when the shared count is 1 min old
      window.addEventListener('storage', (e) => { if (e.key === LS_A && e.newValue) { try { aanvulPill(JSON.parse(e.newValue)); } catch (_) {} } });
    }

    // ---------- BATCHES (left) + FEDEX pills: counts from Picqer's "Batch maken" page (presets), 60 s, shared by tabs ----------
    const SURL = '/picklists/batches/start', LS_P = 'pq_presets', LS_PLOCK = 'pq_presets_lock';
    const normName = (x) => String(x || '').replace(/\s+/g, ' ').trim().toLowerCase();
    function parsePresets(doc) {
      const out = {};
      for (const btn of doc.querySelectorAll('a, button')) {
        if (!/^\s*aanmaken\s*$/i.test(btn.textContent || '')) continue;
        // the row: go up until the text holds a preset name and the count
        let row = btn.parentElement;
        for (let i = 0; i < 4 && row && !/>/.test(row.textContent || ''); i++) row = row.parentElement;
        if (!row) continue;
        // every text piece on its own (textContent glues "M" and "27" together)
        const parts = [];
        const tw = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT);
        for (let t = tw.nextNode(); t; t = tw.nextNode()) parts.push(t.nodeValue);
        const txt = parts.join(' ').replace(/aanmaken/ig, ' ').replace(/\bsingles\b/ig, ' ').replace(/\s+/g, ' ').trim();
        const m = txt.match(/^(.*?)\s+(\d[\d.]*)\s*$/);
        if (!m) continue;
        out[normName(m[1])] = parseInt(m[2].replace(/\./g, ''), 10) || 0;
      }
      return out;
    }
    // ---- where the numbers come from (learned on the Batch maken page itself) ----
    // Picqer draws that page with JavaScript, so its HTML has no numbers. On the page we see the drawn list AND the JSON
    // answers the page got (or JSON inside the HTML): the one holding the same names + numbers is remembered (url + keys),
    // and every other tab asks that url directly once a minute.
    const LS_SRC = 'pq_presets_src', LS_DIAG = 'pq_presets_diag';
    function jsonBlobs(doc) { // JSON that sits inside the HTML (data-page="{…}", <script type="application/json">, …)
      const out = [];
      for (const el of doc.querySelectorAll('[data-page], [wire\\:initial-data], [data-props], [data-state], script[type="application/json"], script[type="application/ld+json"], script#__NEXT_DATA__')) {
        for (const v of [el.getAttribute('data-page'), el.getAttribute('wire:initial-data'), el.getAttribute('data-props'), el.getAttribute('data-state'), el.tagName === 'SCRIPT' ? el.textContent : null]) if (v && /^\s*[[{]/.test(v)) out.push(v);
      }
      for (const sc of doc.querySelectorAll('script:not([src])')) { // window.x = {…} style
        const t = sc.textContent || '';
        if (t.length < 200000 && />\s*[MS]\b/.test(t)) { const m = t.match(/=\s*(\{[\s\S]*\}|\[[\s\S]*\])\s*;?\s*$/); if (m) out.push(m[1]); }
      }
      return out;
    }
    const parseJ = (t) => { try { return JSON.parse(t); } catch (_) { return null; } };
    // every object in the JSON that has a string field equal to a preset name → { name: {obj, nameKey} }
    function findNamed(j, want) {
      const hits = {};
      const walk = (o, d) => {
        if (!o || typeof o !== 'object' || d > 12) return;
        if (Array.isArray(o)) { o.forEach((x) => walk(x, d + 1)); return; }
        for (const [k, v] of Object.entries(o)) if (typeof v === 'string' && want.has(normName(v))) hits[normName(v)] = hits[normName(v)] || { o, nameKey: k };
        for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v, d + 1);
      };
      walk(j, 0);
      return hits;
    }
    const numOf = (v) => (typeof v === 'number' ? v : typeof v === 'string' && /^\d+$/.test(v) ? +v : null);
    function countsFrom(j, src) {
      const out = {};
      const walk = (o, d) => {
        if (!o || typeof o !== 'object' || d > 12) return;
        if (Array.isArray(o)) { o.forEach((x) => walk(x, d + 1)); return; }
        const nm = o[src.nameKey], n = numOf(o[src.countKey]);
        if (typeof nm === 'string' && n != null) out[normName(nm)] = n;
        for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v, d + 1);
      };
      walk(j, 0);
      return out;
    }
    // on the page: match drawn numbers to a JSON answer → remember the url + keys
    let refetched = false;
    async function learn(drawn) {
      const names = new Set(Object.keys(drawn));
      if (names.size < 2) return null;
      const cands = [...(window.__pqJson || []).map((x) => ({ url: x.url, text: x.text })), ...jsonBlobs(document).map((t) => ({ url: 'html', text: t }))];
      // the page asked before this script could listen: ask the same Picqer urls once more ourselves (max 8, only once)
      if (!refetched) {
        refetched = true;
        const seen = new Set(cands.map((c) => c.url));
        const urls = performance.getEntriesByType('resource').filter((e) => /^(fetch|xmlhttprequest)$/.test(e.initiatorType) && e.name.startsWith(location.origin) && !seen.has(e.name) && !/\/api\/v1\/(users|picklists\/\d+\/pick)/.test(e.name)).map((e) => e.name);
        for (const u of [...new Set(urls)].slice(-8)) {
          try { const r = await fetch(u, { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } }); if (r.ok) cands.push({ url: u, text: await r.text() }); } catch (_) {}
        }
      }
      for (const c of cands) {
        const j = parseJ(c.text);
        if (!j) continue;
        const hits = findNamed(j, names);
        const hn = Object.keys(hits);
        if (hn.length < 2) continue;
        // which key holds the drawn number for (almost) every hit
        const score = {};
        for (const n of hn) for (const [k, v] of Object.entries(hits[n].o)) if (numOf(v) === drawn[n]) score[k] = (score[k] || 0) + 1;
        const best = Object.entries(score).sort((a, b) => b[1] - a[1])[0];
        if (best && best[1] >= Math.max(2, Math.ceil(hn.length * 0.8))) {
          const src = { url: c.url === 'html' ? location.origin + SURL : c.url, html: c.url === 'html', nameKey: hits[hn[0]].nameKey, countKey: best[0], at: Date.now() };
          lsSet(LS_SRC, src);
          return src;
        }
      }
      return null;
    }
    // no list drawn yet: find the preset names in JSON inside the HTML and take the number that sits next to them
    function guessJson(doc) {
      const want = new Set([...(C.multiPresets || ['H1 > België > M', 'H1 > NL/BUI > M']), ...(C.fedexPresets || ['FedEx > M', 'FedEx > S'])].map(normName));
      for (const t of jsonBlobs(doc)) {
        const j = parseJ(t);
        if (!j) continue;
        const hits = findNamed(j, want), hn = Object.keys(hits);
        if (hn.length < 2) continue;
        const keys = {};
        for (const n of hn) for (const [k, v] of Object.entries(hits[n].o)) if (numOf(v) != null && !/^id|_id$|^id_|sort|order|position/i.test(k)) keys[k] = (keys[k] || 0) + 1;
        const best = Object.entries(keys).sort((a, b) => b[1] - a[1] || (/count|picklist|open|amount|total/i.test(b[0]) ? 1 : 0) - (/count|picklist|open|amount|total/i.test(a[0]) ? 1 : 0))[0];
        if (!best) continue;
        const src = { url: location.origin + SURL, html: true, nameKey: hits[hn[0]].nameKey, countKey: best[0], at: Date.now(), guessed: true };
        return { src, p: countsFrom(j, src) };
      }
      return null;
    }
    async function viaSource(src) {
      const r = await fetch(src.url, { credentials: 'same-origin', cache: 'no-store', headers: src.html ? {} : { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
      if (!r.ok || /\/login/.test(r.url)) throw new Error(`HTTP ${r.status}`);
      const t = await r.text();
      if (!src.html) return countsFrom(parseJ(t) || {}, src);
      let out = {};
      for (const b of jsonBlobs(new DOMParser().parseFromString(t, 'text/html'))) { const j = parseJ(b); if (j) Object.assign(out, countsFrom(j, src)); }
      return out;
    }
    function frameRead() {
      return new Promise((done) => {
        const f = document.createElement('iframe');
        f.name = 'pq-presets';
        f.setAttribute('aria-hidden', 'true'); f.tabIndex = -1;
        f.style.cssText = 'position:fixed;left:-9999px;top:0;width:1200px;height:900px;border:0;visibility:hidden;pointer-events:none';
        let n = 0, t = null;
        const end = (p, why) => { clearInterval(t); f.remove(); done({ p: p || {}, why }); };
        f.src = SURL;
        t = setInterval(() => {
          n++;
          let p = {};
          try {
            const d = f.contentDocument;
            if (!d) return n > 40 ? end({}, 'frame blocked') : null;
            if (/\/login/.test(d.location.pathname)) return end({}, 'logged out');
            if (d.body) p = parsePresets(d);
          } catch (e) { return end({}, 'frame blocked'); }
          if (Object.keys(p).length) end(p, 'frame'); else if (n > 40) end({}, 'frame: nothing drawn in 20 s');
        }, 500);
        document.body.appendChild(f);
      });
    }
    async function presetCounts(force) {
      const c = lsGet(LS_P, null);
      if (!force && c && Date.now() - c.at < 58000) return c;
      if (Date.now() - lsGet(LS_PLOCK, 0) < 30000) return c;
      const dg0 = lsGet(LS_DIAG, null);
      lsSet(LS_PLOCK, Date.now());
      const tried = [];
      try {
        let p = {};
        // 1) the learned source (JSON url or JSON in the HTML)
        const src = lsGet(LS_SRC, null);
        if (src) { try { p = await viaSource(src); tried.push('source ' + Object.keys(p).length); } catch (e) { tried.push('source ' + e.message); } }
        // 2) the page's HTML, in case Picqer puts the list in it (drawn rows, or JSON inside the HTML)
        if (!Object.keys(p).length) {
          const r = await fetch(SURL, { credentials: 'same-origin', cache: 'no-store' });
          if (r.ok && !/\/login/.test(r.url)) {
            const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
            p = parsePresets(doc);
            if (!Object.keys(p).length) { const g = guessJson(doc); if (g) { p = g.p; lsSet(LS_SRC, g.src); tried.push('json in html'); } }
          }
          tried.push('html ' + Object.keys(p).length);
        }
        // 3) the page in a hidden frame
        if (!Object.keys(p).length) { const f = await frameRead(); p = f.p; tried.push(f.why); }
        lsSet(LS_DIAG, { at: Date.now(), ok: !!Object.keys(p).length, tried: tried.join(' · ') });
        if (!Object.keys(p).length) return c;
        const out = { at: Date.now(), p };
        lsSet(LS_P, out);
        return out;
      } catch (e) { lsSet(LS_DIAG, { at: Date.now(), ok: false, tried: tried.concat(e.message).join(' · ') }); return c; } finally { lsSet(LS_PLOCK, 0); }
    }
    const sumOf = (p, names) => { let n = 0, found = 0; for (const x of names || []) { const v = p[normName(x)]; if (v != null) { n += v; found++; } } return found ? n : null; };
    function pill(id, label, value, title, on) {
      let el = document.getElementById(id);
      if (!on || value == null) { el?.remove(); tagGroupTidy(); return; }
      const nav = tagGroup();
      if (!nav) return;
      if (!el || !el.isConnected) { el = document.createElement('a'); el.id = id; el.className = 'pq-tagpill'; el.href = location.origin + SURL; nav.appendChild(el); }
      const was = el.dataset.n == null ? null : +el.dataset.n;
      el.dataset.n = value; el.title = title;
      el.innerHTML = `<span>${escHtml(label)}</span><b>${int(value)}</b>`;
      if (was != null && was !== value) { el.classList.remove('dn', 'up'); void el.offsetWidth; el.classList.add(value < was ? 'dn' : 'up'); }
      tagOrder();
    }
    function untilOk() {
      const m = String(C.fedexUntil || '16:00').match(/(\d{1,2})[:.](\d{2})/);
      const d = new Date(), lim = m ? +m[1] * 60 + +m[2] : 960;
      return d.getHours() * 60 + d.getMinutes() < lim;
    }
    function presetPaint(c) {
      const p = (c && c.p) || null;
      if (!p) return;
      const age = Date.now() - c.at, dg = lsGet(LS_DIAG, null);
      const stale = age > 3 * 60000 ? ` · ⚠ not updated since ${new Date(c.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}${dg && !dg.ok ? ` (${dg.tried})` : ''} · open Batch maken once` : '';
      const size = Math.max(1, +C.batchSize || 15);
      const multi = sumOf(p, C.multiPresets || ['H1 > België > M', 'H1 > NL/BUI > M']);
      const nb = multi == null ? null : Math.ceil(multi / size);
      pill('pq-tag-batches', 'Batches', nb, multi == null ? '' : `${multi} multi picklists (${(C.multiPresets || []).join(' + ')}) ÷ ${size} = ${(multi / size).toFixed(1).replace('.', ',')} → ${nb} batches · click = Batch maken${stale}`, C.batchPill !== false);
      document.getElementById('pq-tag-batches')?.classList.toggle('stale', !!stale);
      const fx = sumOf(p, C.fedexPresets || ['FedEx > M', 'FedEx > S']);
      pill('pq-tag-fedex', 'FedEx', fx, `FedEx picklists to batch (${(C.fedexPresets || []).join(' + ')}) · shows until ${C.fedexUntil || '16:00'} · click = Batch maken${stale}`, C.fedexPill !== false && untilOk());
    }
    async function presetTick() { presetPaint(await presetCounts()); }
    window.__pqPresetDiag = () => ({ cache: lsGet(LS_P, null), src: lsGet(LS_SRC, null), diag: lsGet(LS_DIAG, null) });
    if (C.batchPill !== false || C.fedexPill !== false) {
      setTimeout(() => presetPaint(lsGet(LS_P, null)), 900);
      setTimeout(presetTick, 1500);
      setInterval(() => { if (!document.hidden) presetTick(); }, 15000); // cheap: Picqer only asked when the shared count is 1 min old
      window.addEventListener('storage', (e) => { if (e.key === LS_P && e.newValue) { try { presetPaint(JSON.parse(e.newValue)); } catch (_) {} } });
      // on the Batch maken page itself: read it from the page, no call
      if (location.pathname === SURL) { // drawn by Picqer after load: keep reading while you are here (every 5 s, no calls)
        let learned = false, learning = false;
        const here = async () => { const p = parsePresets(document); if (Object.keys(p).length) { const o = { at: Date.now(), p }; lsSet(LS_P, o); presetPaint(o); if (!learned && !learning) { learning = true; try { learned = !!(await learn(p)); } catch (_) {} learning = false; } } };
        setTimeout(here, 1200); setInterval(() => { if (!document.hidden) here(); }, 5000);
      }
    }

    // ---------- MEGAMULTI progress bar ----------
    const BATCH_ID = (location.pathname.match(/^\/picklists\/batches\/(\d+)/) || [])[1];
    const isMM = (b) => /MEGAMULTI/i.test([b && (b.title || b.name || b.description), document.querySelector('h1')?.textContent, document.title].filter(Boolean).join(' '));
    function mmStyle() {
      addStyle('pq-mm-style', `
        #pq-mm{position:sticky;top:0;z-index:50;display:flex;align-items:center;gap:10px;padding:3px 24px;background:#fff;border-bottom:1px solid #e2e8f0;font:500 11px system-ui,sans-serif;color:#0f172a;line-height:16px}
        #pq-mm b.t{font-weight:800;letter-spacing:.04em;color:#7c3aed;white-space:nowrap}
        #pq-mm .mb{flex:1;height:6px;border-radius:999px;background:#ede9fe;position:relative;overflow:hidden;min-width:80px}
        #pq-mm .mb i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:linear-gradient(90deg,#8b5cf6,#6366f1);transition:width .6s}
        #pq-mm .mb.ok i{background:#10b981}
        #pq-mm span{white-space:nowrap;font-variant-numeric:tabular-nums} #pq-mm .mut{color:#64748b}
        html.pq-dark #pq-mm{background:var(--th-bg,#0f1117);border-color:rgba(255,255,255,.08);color:#e2e8f0}
        html.pq-dark #pq-mm .mb{background:rgba(255,255,255,.1)} html.pq-dark #pq-mm .mut{color:#94a3b8}
        @media (max-width:700px){#pq-mm .mut{display:none}}`);
    }
    function mmRender(b) {
      const live = (b.picklists || []).filter((p) => p.status !== 'cancelled');
      const tot = live.reduce((a, p) => a + (+p.total_products || 0), 0), got = live.reduce((a, p) => a + Math.min(+p.total_collected || 0, +p.total_products || 0), 0);
      const picked = live.filter((p) => p.status === 'closed' || ((+p.total_products || 0) > 0 && (+p.total_collected || 0) >= (+p.total_products || 0))).length;
      const closed = live.filter((p) => p.status === 'closed').length;
      const pct = tot ? Math.round((got / tot) * 100) : 0;
      mmStyle();
      let bar = document.getElementById('pq-mm');
      if (!bar) { bar = document.createElement('div'); bar.id = 'pq-mm'; }
      const host = document.querySelector('.layout-content');
      if (host && bar.parentNode !== host) host.prepend(bar); else if (!host && !bar.parentNode) document.body.prepend(bar);
      bar.title = `MEGAMULTI batch ${b.picklist_batchid || BATCH_ID} · ${picked} of ${live.length} picklists fully picked · ${closed} closed · ${got} of ${tot} items`;
      bar.innerHTML = `<b class="t">MEGAMULTI</b><span>${int(picked)}/${int(live.length)} picklists</span><div class="mb${pct >= 100 ? ' ok' : ''}"><i style="width:${pct}%"></i></div><span><b>${pct}%</b></span><span class="mut">${int(got)}/${int(tot)} items · ${int(closed)} closed</span>`;
    }
    let mmOn = null; // null = not known yet, false = not a megamulti
    async function mmTick() {
      if (!BATCH_ID) return;
      let b = null;
      try { b = await batchJson(BATCH_ID, 8000); } catch (_) {} // shared with the picked tags on this page
      if (!b || !Array.isArray(b.picklists)) return;
      BD.b = b; BD.at = Date.now();
      if (mmOn === null) mmOn = isMM(b);
      if (mmOn && C.mmBar !== false) mmRender(b); else document.getElementById('pq-mm')?.remove();
      perfRender(b);
      if (document.getElementById('pq-bd-ov')) bdRender();
    }
    // ---------- every batch page: picking progress + performance bar, and the full details panel ----------
    const BD = { b: null, at: 0, st: null, stAt: 0 }; // batch json + its batch study row
    const mmss = (sec) => { if (sec == null || !isFinite(sec)) return '–'; sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}` : `${m}:${String(sec % 60).padStart(2, '0')}`; };
    async function bdStudy(force) {
      if (!URL_ || (!force && Date.now() - BD.stAt < 30000)) return BD.st;
      BD.stAt = Date.now();
      try { const j = await (await fetch(`${URL_}/study`, { credentials: 'omit', cache: 'no-store' })).json(); BD.stAll = j; BD.st = ((j && j.rows) || []).find((r) => String(r.id) === String(BATCH_ID)) || null; } catch (_) {}
      return BD.st;
    }
    function bdCalc(b) { // stops (locations), items, picklists from the batch json
      const locs = {};
      for (const p of b.products || []) {
        const k = String(p.stock_location || '').trim() || '(no location)';
        const L = (locs[k] = locs[k] || { k, need: 0, got: 0, skus: [] });
        let need = 0, got = 0;
        for (const x of p.picklists || []) { need += +x.amount || 0; got += Math.min(Math.max(+x.amount_collected || 0, +x.amount_picked || 0), +x.amount || 0); }
        L.need += need; L.got += got; L.skus.push({ code: p.productcode || '', name: p.name || '', need, got });
      }
      const L = Object.values(locs).sort((a, b2) => a.k.localeCompare(b2.k, 'nl', { numeric: true }));
      const items = L.reduce((a, x) => a + x.got, 0), total = L.reduce((a, x) => a + x.need, 0);
      const stopsDone = L.filter((x) => x.need > 0 && x.got >= x.need).length;
      const aisles = new Set(L.map((x) => (x.k.match(/^([^.]+\.[^.]+)/) || [])[1] || x.k));
      const live = (b.picklists || []).filter((p) => p.status !== 'cancelled');
      return { L, items, total, stops: L.length, stopsDone, aisles: aisles.size, live, cancelled: (b.picklists || []).length - live.length,
        closed: live.filter((p) => p.status === 'closed').length, pct: total ? Math.round((items / total) * 100) : 0 };
    }
    const whoName = (b) => { const a = b.assigned_to; return a && typeof a === 'object' ? a.full_name || a.name || a.username || '' : ''; };
    function bdTimes(r, k) { // elapsed (live) / target / projection from the study row
      if (!r) return null;
      const nowS = Date.now() / 1000;
      const el = r.active != null ? r.active : r.first ? nowS - r.first : null;
      const tg = r.target && r.target.typical, good = r.target && r.target.good;
      const proj = r.active == null && el != null && k.pct >= 5 ? el / (k.pct / 100) : null;
      return { el, tg, good, proj, done: r.active != null, started: !!r.first };
    }
    function perfStyle() {
      addStyle('pq-perf-style', `
        #pq-perf{position:sticky;top:0;z-index:49;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:5px 24px;background:#fff;border-bottom:1px solid #e2e8f0;font:500 12px system-ui,sans-serif;color:#0f172a;line-height:18px}
        #pq-mm + #pq-perf{top:23px}
        #pq-perf b.t{font-weight:800;letter-spacing:.04em;color:#2563eb;white-space:nowrap}
        #pq-perf .mb{flex:1;height:8px;border-radius:999px;background:#dbeafe;position:relative;overflow:hidden;min-width:120px}
        #pq-perf .mb i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:#2563eb;transition:width .6s}
        #pq-perf .mb.ok i{background:#16a34a} #pq-perf .mb.late i{background:#dc2626}
        #pq-perf span{white-space:nowrap;font-variant-numeric:tabular-nums} #pq-perf .mut{color:#64748b}
        #pq-perf .ok{color:#15803d;font-weight:700} #pq-perf .bad{color:#b91c1c;font-weight:700}
        html.pq-dark #pq-perf{background:var(--th-bg,#0f1117);border-color:rgba(255,255,255,.08);color:#e2e8f0} html.pq-dark #pq-perf .mb{background:rgba(255,255,255,.1)} html.pq-dark #pq-perf .mut{color:#94a3b8}`);
    }
    function perfRender(b) {
      perfStyle();
      const k = bdCalc(b), t = bdTimes(BD.st, k);
      let bar = document.getElementById('pq-perf');
      if (!bar) { bar = document.createElement('div'); bar.id = 'pq-perf'; bar.title = 'click = all details of this batch'; bar.style.cursor = 'pointer'; bar.onclick = () => bdOpen(); }
      const host = document.querySelector('.layout-content');
      const mm = document.getElementById('pq-mm');
      if (mm && mm.parentNode) { if (mm.nextSibling !== bar) mm.after(bar); } else if (host && bar.parentNode !== host) host.prepend(bar); else if (!host && !bar.parentNode) document.body.prepend(bar);
      const late = t && t.tg && t.el != null && !t.done && t.started && t.el > t.tg;
      let tm = '';
      if (t && t.el != null) {
        tm = `<span>⏱ <b>${mmss(t.el)}</b>${t.tg ? ` / 🎯 ${mmss(t.tg)}` : ''}</span>`;
        if (t.done && t.tg) tm += `<span class="${t.el <= t.tg ? 'ok' : 'bad'}">${Math.round((t.el / t.tg) * 100)}% of target</span>`;
        else if (t.proj && t.tg) tm += `<span class="${t.proj <= t.tg ? 'ok' : 'bad'}">on pace for ≈ ${mmss(t.proj)}</span>`;
      } else if (BD.st && !BD.st.first) tm = '<span class="mut">not started yet</span>';
      else if (!BD.st) tm = '<span class="mut">no times (not in the batch study)</span>';
      const who = whoName(b);
      bar.innerHTML = `<b class="t">BATCH</b>${who ? `<span><b>${escHtml(who)}</b></span>` : '<span class="mut">nobody</span>'}` +
        `<span>${int(k.stopsDone)}/${int(k.stops)} stops</span><div class="mb${k.pct >= 100 ? ' ok' : late ? ' late' : ''}"><i style="width:${k.pct}%"></i></div>` +
        `<span><b>${k.pct}%</b></span><span class="mut">${int(k.items)}/${int(k.total)} items · ${int(k.live.length)} picklists</span>${tm}<span class="mut">details ›</span>`;
    }
    function bdOpen() {
      if (document.getElementById('pq-bd-ov')) return;
      const ov = document.createElement('div'); ov.id = 'pq-bd-ov';
      ov.innerHTML = '<div id="pq-bd"><div class="mut">Loading…</div></div>';
      ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-bdx]')) ov.remove(); });
      document.body.appendChild(ov);
      Promise.all([BD.b && Date.now() - BD.at < 15000 ? BD.b : batchJson(BATCH_ID, 8000).then((b) => (BD.b = b)), bdStudy(true), (BD.blogLoad ? BD.blogLoad() : null)]).then(bdRender, bdRender);
    }
    function bdRender() {
      const box = document.getElementById('pq-bd');
      const b = BD.b;
      if (!box) return;
      if (!b) { box.innerHTML = '<div class="bad">Could not load the batch</div><button class="cb-btn" data-bdx>Close</button>'; return; }
      addStyle('pq-bd-style', `
        #pq-bd-ov{position:fixed;inset:0;z-index:100003;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto;font:13px system-ui,-apple-system,"Segoe UI",sans-serif}
        #pq-bd{background:#fff;color:#0f172a;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.3);width:1000px;max-width:100%;padding:16px 20px}
        html.pq-dark #pq-bd{background:#161a24;color:#e2e8f0}
        #pq-bd h2{margin:0;font-size:18px} #pq-bd h3{margin:16px 0 6px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:#64748b}
        #pq-bd .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
        #pq-bd .k{background:#f1f5f9;border-radius:8px;padding:7px 10px} html.pq-dark #pq-bd .k{background:rgba(255,255,255,.06)}
        #pq-bd .k small{display:block;color:#64748b;font-size:11px} #pq-bd .k b{font-size:15px;font-variant-numeric:tabular-nums}
        #pq-bd table{width:100%;border-collapse:collapse;font-size:12px} #pq-bd th{text-align:left;color:#64748b;font-weight:600;padding:4px 6px;border-bottom:1px solid #e2e8f0}
        #pq-bd td{padding:4px 6px;border-bottom:1px solid #f1f5f9;font-variant-numeric:tabular-nums} html.pq-dark #pq-bd td,html.pq-dark #pq-bd th{border-color:rgba(255,255,255,.08)}
        #pq-bd .mut{color:#94a3b8} #pq-bd .ok{color:#15803d;font-weight:700} #pq-bd .bad{color:#b91c1c;font-weight:700}
        #pq-bd .cols{display:grid;grid-template-columns:1fr 1fr;gap:16px} @media (max-width:800px){#pq-bd .cols{grid-template-columns:1fr}}
        #pq-bd .x{margin-left:auto;border:0;background:none;font-size:20px;cursor:pointer;color:inherit}`);
      const k = bdCalc(b), r = BD.st, t = bdTimes(r, k);
      const lgAll = BD.blog ? BD.blog() : null, lg = (lgAll && (lgAll.rows || []).find((x) => x.id === BATCH_ID)) || null;
      const hmS = (sec) => (sec ? new Date(sec * 1000).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '–');
      const hmM = (ms) => (ms ? new Date(ms).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '–');
      const kv = (label, val, cls = '') => `<div class="k"><small>${label}</small><b class="${cls}">${val}</b></div>`;
      const created = b.created_at ? Date.parse(String(b.created_at).replace(' ', 'T')) : 0;
      const plRows = k.live.slice().sort((a, b2) => String(a.alias || '').length - String(b2.alias || '').length || String(a.alias || '').localeCompare(String(b2.alias || '')))
        .map((p) => { const tp = +p.total_products || 0, tc = Math.min(+p.total_collected || 0, tp); return `<tr><td><b>${escHtml(String(p.alias || '–').toUpperCase())}</b></td><td><a href="/picklists/${escHtml(p.idpicklist)}">${escHtml(p.picklistid || p.idpicklist)}</a></td><td>${tc}/${tp}</td><td class="${p.status === 'closed' ? 'ok' : tp && tc >= tp ? 'ok' : ''}">${escHtml(p.status === 'closed' ? 'closed' : tp && tc >= tp ? 'picked' : tc ? 'picking' : 'open')}</td></tr>`; }).join('');
      const todo = k.L.filter((x) => x.got < x.need);
      const locRows = todo.slice(0, 40).map((x) => `<tr><td><b>${escHtml(x.k)}</b></td><td>${x.got}/${x.need}</td><td class="mut">${escHtml(x.skus.map((s2) => s2.code).join(', ')).slice(0, 80)}</td></tr>`).join('');
      box.innerHTML = `<div style="display:flex;align-items:center;gap:10px"><h2>Batch ${escHtml(b.picklist_batchid || BATCH_ID)}${b.title ? ` · ${escHtml(b.title)}` : ''}</h2><span class="mut">${escHtml(b.type || '')} · ${escHtml(b.status || '')}</span><button class="x" data-bdx aria-label="Close">×</button></div>
        <h3>Who</h3><div class="g">
          ${kv('Picking now', escHtml(whoName(b) || 'nobody'))}
          ${kv('Made', `${hmM(created || (lg && lg.made))}${lg && lg.made_byName ? ` · ${escHtml(lg.made_byName)}` : ''}`)}
          ${kv('Had it', lg && lg.a && lg.a.length ? lg.a.map(([t2, , n]) => `${hmM(t2)} ${escHtml(n || 'nobody')}`).join(' → ') : '–')}
          ${lg && lg.flag ? kv('Flag', `🚩 ${escHtml(lg.flagName || '')} gave it back after ${lg.flag.mins} min`, 'bad') : ''}
        </div>
        <h3>Progress</h3><div class="g">
          ${kv('Picked', `${k.pct}% · ${int(k.items)}/${int(k.total)} items`)}
          ${kv('Stops', `${int(k.stopsDone)}/${int(k.stops)} done`)}
          ${kv('Aisles', int(k.aisles))}
          ${kv('Picklists', `${int(k.live.length)}${k.cancelled ? ` <span class="mut">(+${k.cancelled} cancelled)</span>` : ''}`)}
          ${kv('Closed', `${int(k.closed)}/${int(k.live.length)}`)}
          ${kv('SKUs', int((b.products || []).length))}
        </div>
        <h3>Times ${r ? '' : '<span class="mut" style="text-transform:none;letter-spacing:0">· not in the batch study, so no times</span>'}</h3>${r ? `<div class="g">
          ${kv('State', escHtml(r.state || '–'))}
          ${kv('Bind (made → all bound)', mmss(r.bind), r.bind == null ? '' : r.bind < 120 || (r.bind >= 300 && r.bind <= 540) ? 'ok' : r.bind > 540 ? 'bad' : '')}
          ${kv('Setup (made → 1st pick)', mmss(r.setup))}
          ${kv('Bound → 1st pick', mmss(r.toFirst), r.toFirst == null ? '' : r.toFirst <= 90 ? 'ok' : 'bad')}
          ${kv('First pick', hmS(r.first))}
          ${kv(t && t.done ? 'Pick time' : 'Elapsed', mmss(t && t.el), t && t.tg && t.el != null && t.started ? (t.el <= t.tg ? 'ok' : 'bad') : '')}
          ${kv('Target (normal)', mmss(t && t.tg))}
          ${kv('Target (good)', mmss(t && t.good))}
          ${t && t.proj ? kv('On pace for', mmss(t.proj), t.tg ? (t.proj <= t.tg ? 'ok' : 'bad') : '') : ''}
          ${kv('Longest gap', mmss(r.maxGap), r.maxGap > 300 ? 'bad' : '')}
          ${kv('Pauses (10+ min)', mmss(r.pause))}
          ${kv('Breaks in it', mmss(r.brk))}
          ${r.perStop != null ? kv('Per stop', `${Math.round(r.perStop)} s`) : ''}
        </div>` : ''}
        <div class="cols"><div><h3>Picklists</h3><table><tr><th>Slot</th><th>Picklist</th><th>Items</th><th>State</th></tr>${plRows || '<tr><td colspan="4" class="mut">none</td></tr>'}</table></div>
        <div><h3>Stops still to do (${todo.length})</h3><table><tr><th>Location</th><th>Picked</th><th>Products</th></tr>${locRows || '<tr><td colspan="3" class="ok">all picked</td></tr>'}</table>${todo.length > 40 ? `<div class="mut">+${todo.length - 40} more</div>` : ''}</div></div>`;
    }
    if (BATCH_ID) {
      bdStudy();
      setInterval(() => { if (!document.hidden) bdStudy(); }, 30000);
    }
    if (BATCH_ID) {
      setTimeout(mmTick, 800);
      setInterval(() => { if (!document.hidden) mmTick(); }, 20000);
      document.addEventListener('click', (e) => { if (!e.target.closest('#pq-bd-ov, #pq-perf')) setTimeout(mmTick, 1500); }, true); // a tick on a line → fresh numbers soon
    }

    // ---------- unbound batch with picks → message ----------
    const LS_UB = 'pq_ub_seen';
    addStyle('pq-ub-style', `
      #pq-ub-wrap{position:fixed;top:16px;left:50%;transform:translateX(-50%);z-index:100002;display:flex;flex-direction:column;gap:8px;width:380px;max-width:calc(100vw - 32px)}
      .pq-ub{background:#fff;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.18);border-left:4px solid #f59e0b;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1f2937;padding:10px 12px;animation:ra-in .15s ease-out}
      .pq-ub .h{display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:14px}
      .pq-ub .h button{background:none;border:0;color:#9ca3af;font-size:18px;line-height:1;cursor:pointer}
      .pq-ub p{margin:4px 0 8px;color:#4b5563}
      .pq-ub a{color:#d97706;font-weight:700;text-decoration:none}
      html.pq-dark .pq-ub{background:#1e2230;color:#e2e8f0} html.pq-dark .pq-ub p{color:#94a3b8}
      @keyframes ra-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}`);
    function ubShow(x) {
      let wrap = document.getElementById('pq-ub-wrap');
      if (!wrap) { wrap = document.createElement('div'); wrap.id = 'pq-ub-wrap'; document.body.appendChild(wrap); }
      document.getElementById('pq-ub-' + x.id)?.remove();
      const t = document.createElement('div');
      t.className = 'pq-ub'; t.id = 'pq-ub-' + x.id;
      t.innerHTML = `<div class="h">⚠ Unbound batch with picks<button title="Close">×</button></div>
        <p>Batch <b>${escHtml(x.nr)}</b> · ${escHtml(x.name)}${x.whName ? ' · ' + escHtml(x.whName) : ''}<br>${int(x.ub)} picklist${x.ub === 1 ? '' : 's'} without a letter or container · ${int(x.items)}/${int(x.total)} picked</p>
        <a href="${location.origin}/picklists/batches/${encodeURIComponent(x.id)}">Open the batch →</a>`;
      t.querySelector('button').onclick = () => t.remove();
      wrap.appendChild(t);
      if (C.beep !== false) { try { const a = new AudioContext(), o = a.createOscillator(), g = a.createGain(); o.frequency.value = 660; g.gain.value = 0.06; o.connect(g); g.connect(a.destination); o.start(); o.stop(a.currentTime + 0.18); } catch (_) {} }
    }
    async function ubTick() {
      if (!URL_ || C.unbound === false) return;
      let j = null;
      try { j = await (await fetch(`${URL_}/shift`, { credentials: 'omit', cache: 'no-store' })).json(); } catch (_) {}
      if (!j || !Array.isArray(j.ub)) return;
      const seen = lsGet(LS_UB, {}), now = Date.now(), live = new Set(j.ub.map((x) => String(x.id)));
      for (const k of Object.keys(seen)) if (!live.has(k) && now - seen[k] > 24 * 3600000) delete seen[k]; // seen once = never again for that batch (kept 24 h)
      for (const k of Object.keys(seen)) if (!live.has(k)) document.getElementById('pq-ub-' + k)?.remove(); // bound now → card away
      const fresh = j.ub.filter((x) => !seen[String(x.id)]); // only once per batch, on any tab of this PC
      fresh.forEach((x) => { seen[String(x.id)] = now; });
      lsSet(LS_UB, seen);
      fresh.forEach(ubShow); // once per batch, in the tab that saw it first
    }
    if (URL_ && C.unbound !== false) {
      setTimeout(ubTick, 3000);
      setInterval(() => { if (!document.hidden) ubTick(); }, 30000);
    }

    // ---------- batch log: who made a batch, who gave it back (overview tags + Ctrl+Alt+B list) ----------
    if (URL_) {
      let blog = null, blogAt = 0;
      const hm2 = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
      async function blogLoad() { try { blog = await (await fetch(`${URL_}/blog`, { credentials: 'omit', cache: 'no-store' })).json(); blogAt = Date.now(); } catch (_) {} return blog; }
      BD.blogLoad = () => (blog && Date.now() - blogAt < 20000 ? Promise.resolve(blog) : blogLoad()); BD.blog = () => blog; // for the details panel
      addStyle('pq-bt-style', `
        .pq-bt{display:inline-block;margin-left:6px;padding:1px 6px;border-radius:5px;font:700 10px system-ui,sans-serif;background:#e0e7ff;color:#3730a3;vertical-align:middle;white-space:nowrap}
        .pq-bt.flag{background:none;padding:0;font-size:12px;cursor:help} html.pq-dark .pq-bt{background:rgba(99,102,241,.2);color:#c7d2fe} html.pq-dark .pq-bt.flag{background:rgba(239,68,68,.2);color:#fecaca}
        #pq-bl-ov{position:fixed;inset:0;z-index:100003;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto;font:13px system-ui,-apple-system,"Segoe UI",sans-serif}
        #pq-bl{background:#fff;color:#0f172a;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.3);width:1000px;max-width:100%;padding:16px 18px}
        html.pq-dark #pq-bl{background:#161a24;color:#e2e8f0}
        #pq-bl h2{margin:0 0 4px;font-size:17px} #pq-bl .sub{color:#64748b;font-size:12px;margin-bottom:10px}
        #pq-bl input{font:inherit;font-size:12px;padding:5px 9px;border:1px solid #cbd5e1;border-radius:6px;background:transparent;color:inherit;width:240px}
        #pq-bl label{font-size:12px;margin-left:10px}
        #pq-bl table{width:100%;border-collapse:collapse;font-size:12px;margin-top:8px} #pq-bl th{text-align:left;color:#64748b;font-weight:600;padding:5px 6px;border-bottom:1px solid #e2e8f0}
        #pq-bl td{padding:5px 6px;border-bottom:1px solid #f1f5f9;vertical-align:top} html.pq-dark #pq-bl td,html.pq-dark #pq-bl th{border-color:rgba(255,255,255,.08)}
        #pq-bl tr.flag td{background:rgba(239,68,68,.08)} #pq-bl .mut{color:#94a3b8} #pq-bl a{color:#6366f1;font-weight:700;text-decoration:none}`);
      const madeTxt = (r) => r.made_byName ? `by ${r.made_byName}` : r.firstName ? `1st: ${r.firstName}` : '';
      function blogTag() { // batches overview: a little tag next to each batch number
        if (!/^\/picklists\/batches\/?$/.test(location.pathname) || !blog) return;
        const by = new Map((blog.rows || []).map((r) => [r.id, r]));
        for (const a of document.querySelectorAll('a[href*="/picklists/batches/"]')) {
          if (a.closest('#pq-bl, #pq-st, .pq-lb-ov')) continue; // only Picqer's own table
          const id = (a.getAttribute('href').match(/\/picklists\/batches\/(\d+)\/?$/) || [])[1];
          const r = id && by.get(id);
          if (!r) continue;
          let t = a.parentNode.querySelector('.pq-bt');
          const txt = r.flag ? '🚩' : ''; // only a small flag when someone gave it back without picking; the rest on the batch page (🧾)
          if (!txt) { t?.remove(); continue; }
          if (!t) { t = document.createElement('span'); t.className = 'pq-bt'; a.after(t); }
          if (t.textContent !== txt) t.textContent = txt;
          t.classList.toggle('flag', !!r.flag);
          t.title = `made ${hm2(r.made)}${r.made_byName ? ' by ' + r.made_byName : ' (made on a PC without the suite: first person it went to shown)'} · given to: ${r.a.map(([t2, , n]) => `${hm2(t2)} ${n || '— nobody'}`).join(' → ')}`;
        }
      }
      // batch page: a small 🧾 next to the title, click = who made it and who had it
      const BID = (location.pathname.match(/^\/picklists\/batches\/(\d+)\/?$/) || [])[1];
      if (BID) setTimeout(() => {
        const h = document.querySelector('h1.page-title, .page-title h1, h1');
        if (!h || document.getElementById('pq-bt-chip')) return;
        const c = document.createElement('button');
        c.id = 'pq-bt-chip'; c.type = 'button'; c.title = 'everything about this batch: who, progress, times, picklists, stops to do';
        c.textContent = '🧾 Details';
        c.style.cssText = 'margin-left:10px;border:1px solid #cbd5e1;border-radius:7px;background:none;cursor:pointer;font:600 13px system-ui,sans-serif;padding:3px 10px;opacity:.8;vertical-align:middle;position:relative;color:inherit';
        c.onmouseenter = () => (c.style.opacity = '1'); c.onmouseleave = () => (c.style.opacity = '.45');
        c.onclick = async (e) => {
          e.stopPropagation();
          if (BATCH_ID) { bdOpen(); return; }
          let pop = document.getElementById('pq-bt-pop');
          if (pop) { pop.remove(); return; }
          if (!blog || Date.now() - blogAt > 20000) await blogLoad();
          const r = ((blog && blog.rows) || []).find((x) => x.id === BID);
          pop = document.createElement('div'); pop.id = 'pq-bt-pop';
          const rc = c.getBoundingClientRect();
          pop.style.cssText = `position:fixed;left:${Math.round(rc.left)}px;top:${Math.round(rc.bottom + 6)}px;z-index:100004;max-width:420px;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:10px;box-shadow:0 12px 30px rgba(0,0,0,.18);padding:10px 12px;font:12.5px/1.5 system-ui,sans-serif`;
          if (document.documentElement.classList.contains('pq-dark')) { pop.style.background = '#161a24'; pop.style.color = '#e2e8f0'; pop.style.borderColor = 'rgba(255,255,255,.12)'; }
          pop.innerHTML = !r ? '<span style="color:#94a3b8">not in the log (made before tracking or more than 2 days ago)</span>'
            : `<div><b>made</b> ${hm2(r.made)} ${r.made_byName ? `by <b>${escHtml(r.made_byName)}</b>` : `<span style="color:#94a3b8">· made on a PC without the suite</span>`}</div>
               <div><b>had it</b> ${r.a.map(([t, , n]) => `<span style="color:#94a3b8">${hm2(t)}</span> ${n ? escHtml(n) : '<i style="color:#94a3b8">nobody</i>'}`).join(' → ')}</div>
               ${r.flag ? `<div style="color:#dc2626;font-weight:700">🚩 ${escHtml(r.flagName)} gave it back after ${r.flag.mins} min, nothing picked</div>` : ''}`;
          document.body.appendChild(pop);
          setTimeout(() => document.addEventListener('click', function off(ev) { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('click', off); } }), 0);
        };
        h.appendChild(c);
      }, 1200);
      if (/^\/picklists\/batches\/?$/.test(location.pathname)) {
        blogLoad().then(blogTag);
        setInterval(() => { if (!document.hidden) blogLoad().then(blogTag); }, 30000);
        new MutationObserver(() => { clearTimeout(blogTag.t); blogTag.t = setTimeout(blogTag, 300); }).observe(document.body, { childList: true, subtree: true });
      }
      let blQ = '', blFlag = false;
      function blRender() {
        const box = document.getElementById('pq-bl');
        if (!box) return;
        const q = blQ.toLowerCase();
        const rows = ((blog && blog.rows) || []).filter((r) => (!blFlag || r.flag) && (!q || [r.nr, r.title, r.made_byName, r.firstName, ...r.a.map((x) => x[2])].join(' ').toLowerCase().includes(q)));
        box.innerHTML = `<div style="display:flex;align-items:flex-start;gap:10px"><div style="flex:1"><h2>🧾 Batch log</h2><div class="sub">every batch made today + yesterday · made by = the PC that made it (with the suite), else the first person it went to · 🚩 = given back without picking</div></div><button data-bl="x" style="font:inherit;padding:4px 10px;border:1px solid #cbd5e1;border-radius:6px;background:transparent;color:inherit;cursor:pointer">✕</button></div>
          <input placeholder="search a name, batch, title…" value="${escHtml(blQ)}"><label><input type="checkbox" ${blFlag ? 'checked' : ''} data-bl="flag" style="width:auto"> only 🚩</label>
          <table><tr><th>Batch</th><th>Made</th><th>Title</th><th>Picklists</th><th>Made by</th><th>Given to</th></tr>
          ${rows.map((r) => `<tr class="${r.flag ? 'flag' : ''}"><td><a href="${location.origin}/picklists/batches/${encodeURIComponent(r.id)}" target="_blank">${escHtml(r.nr)}</a></td><td>${hm2(r.made)}<div class="mut">${new Date(r.made).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' })}</div></td><td>${escHtml(r.title || '')}<div class="mut">${escHtml(r.whName || '')}</div></td><td>${r.n || ''}</td>
            <td>${r.made_byName ? `<b>${escHtml(r.made_byName)}</b>` : r.firstName ? `<span class="mut">1st:</span> ${escHtml(r.firstName)}` : '<span class="mut">?</span>'}</td>
            <td>${r.a.map(([t, , n]) => `<span class="mut">${hm2(t)}</span> ${n ? escHtml(n) : '<i class="mut">nobody</i>'}`).join(' → ')}${r.flag ? `<div style="color:#dc2626;font-weight:700">🚩 ${escHtml(r.flagName)} gave it back after ${r.flag.mins} min, nothing picked</div>` : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">nothing yet</td></tr>'}</table>`;
        const inp = box.querySelector('input:not([type=checkbox])');
        inp.oninput = () => { blQ = inp.value; const p = inp.selectionStart; blRender(); const i2 = document.querySelector('#pq-bl input:not([type=checkbox])'); i2.focus(); i2.setSelectionRange(p, p); };
        box.querySelector('[data-bl="flag"]').onchange = (e) => { blFlag = e.target.checked; blRender(); };
        box.querySelector('[data-bl="x"]').onclick = () => document.getElementById('pq-bl-ov')?.remove();
      }
      async function blOpen() {
        if (document.getElementById('pq-bl-ov')) { document.getElementById('pq-bl-ov').remove(); return; }
        const ov = document.createElement('div'); ov.id = 'pq-bl-ov'; ov.innerHTML = '<div id="pq-bl"><div class="sub">loading…</div></div>';
        ov.addEventListener('mousedown', (e) => { if (e.target === ov) ov.remove(); });
        document.body.appendChild(ov);
        await blogLoad(); blRender();
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && document.getElementById('pq-bl-ov')) { document.getElementById('pq-bl-ov').remove(); return; }
        if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === 'KeyB') { e.preventDefault(); blOpen(); }
      });
    }

    // ---------- batch study dashboard (Ctrl+Alt+S): the next N batches, timed from getting them to everything picked ----------
    if (URL_) {
      const ss = (x) => { if (x == null || !isFinite(x)) return '–'; x = Math.round(x); const h = Math.floor(x / 3600), m = Math.floor((x % 3600) / 60), sec = x % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`; };
      const pctCls = (p) => (p == null ? '' : p <= 90 ? 'g' : p <= 110 ? 'o' : 'b');
      // bind: under 2 min good, 5-9 min good too (optimized batches: boxes in, full ones out), 2-5 so-so, over 9 bad
      const bindCls = (x) => (x == null ? '' : x < 120 || (x >= 300 && x <= 540) ? 'ok' : x > 540 ? 'bad' : 'meh');
      let stTimer = null, stData = null, stMsg = '';
      addStyle('pq-st-style', `
        #pq-st-ov{position:fixed;inset:0;z-index:100003;background:rgba(15,23,42,.45);display:flex;align-items:flex-start;justify-content:center;padding:4vh 16px;overflow:auto;font:13px system-ui,-apple-system,"Segoe UI",sans-serif}
        #pq-st{background:#fff;color:#0f172a;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.3);width:1100px;max-width:100%;padding:18px 20px 22px}
        #pq-st h2{margin:0;font-size:18px;font-weight:800} #pq-st .sub{color:#64748b;font-size:12px;margin-top:2px}
        #pq-st .top{display:flex;align-items:flex-start;gap:12px} #pq-st .sp{flex:1}
        #pq-st button,#pq-st select,#pq-st input{font:inherit;font-size:12px;padding:5px 10px;border:1px solid #cbd5e1;border-radius:6px;background:#fff;color:inherit;cursor:pointer}
        #pq-st input{width:56px;cursor:text} #pq-st button.pri{background:#4f46e5;border-color:#4f46e5;color:#fff;font-weight:700}
        #pq-st .own{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:10px;padding:8px 10px;background:#f8fafc;border-radius:8px;font-size:12px}
        #pq-st .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:14px 0}
        #pq-st .k{background:#f8fafc;border-radius:8px;padding:9px 11px} #pq-st .k b{display:block;font-size:20px;font-weight:800;font-variant-numeric:tabular-nums}
        #pq-st .k span{font-size:11px;color:#64748b}
        #pq-st .tg{background:linear-gradient(90deg,#eef2ff,#f5f3ff);border-radius:10px;padding:11px 14px;margin-bottom:14px;line-height:1.55}
        #pq-st .tg b.f{font-size:15px}
        #pq-st h3{font-size:13px;font-weight:800;margin:16px 0 6px;text-transform:uppercase;letter-spacing:.05em;color:#475569}
        #pq-st table{width:100%;border-collapse:collapse;font-size:12px} #pq-st th{text-align:left;color:#64748b;font-weight:600;padding:5px 6px;border-bottom:1px solid #e2e8f0;white-space:nowrap}
        #pq-st td{padding:5px 6px;border-bottom:1px solid #f1f5f9;font-variant-numeric:tabular-nums;white-space:nowrap} #pq-st td.n{text-align:right} #pq-st th.n{text-align:right}
        #pq-st .pc{font-weight:800;padding:1px 6px;border-radius:5px} #pq-st .pc.g{background:#dcfce7;color:#166534} #pq-st .pc.o{background:#fef3c7;color:#92400e} #pq-st .pc.b{background:#fee2e2;color:#991b1b}
        #pq-st .st{font-size:11px;padding:1px 6px;border-radius:5px;background:#f1f5f9;color:#475569} #pq-st .st.picking{background:#e0e7ff;color:#3730a3} #pq-st .st.done{background:#dcfce7;color:#166534} #pq-st td .ok{color:#16a34a;font-weight:700} #pq-st td .meh{color:#d97706;font-weight:700} #pq-st td .bad{color:#dc2626;font-weight:700} #pq-st .st.given-back,#pq-st .st.removed{background:#fee2e2;color:#991b1b}
        #pq-st a{color:#4f46e5;text-decoration:none;font-weight:600} #pq-st .mut{color:#94a3b8} #pq-st .wrap{overflow:auto}
        #pq-st .err{color:#b91c1c;margin-top:8px}
        html.pq-dark #pq-st{background:#161a24;color:#e2e8f0} html.pq-dark #pq-st .k,html.pq-dark #pq-st .own{background:rgba(255,255,255,.05)}
        html.pq-dark #pq-st .tg{background:rgba(99,102,241,.14)} html.pq-dark #pq-st button,html.pq-dark #pq-st select,html.pq-dark #pq-st input{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.15)}
        html.pq-dark #pq-st td{border-color:rgba(255,255,255,.06)} html.pq-dark #pq-st th{border-color:rgba(255,255,255,.12)}`);
      function stChart(rows, m) {
        const pts = rows.filter((r) => r.state === 'done' && !r.late && r.active > 0);
        if (pts.length < 2) return '';
        const W = 520, H = 190, P = 30, maxX = Math.max(...pts.map((r) => r.stops)) * 1.08, maxY = Math.max(...pts.map((r) => r.active), ...(m ? pts.map((r) => r.pred || 0) : [])) * 1.1;
        const x = (v) => P + (v / maxX) * (W - P - 8), y = (v) => H - 20 - (v / maxY) * (H - 30);
        const dots = pts.map((r) => `<circle cx="${x(r.stops).toFixed(1)}" cy="${y(r.active).toFixed(1)}" r="4" fill="${r.ratio == null ? '#94a3b8' : r.ratio <= 0.9 ? '#16a34a' : r.ratio <= 1.1 ? '#d97706' : '#dc2626'}" opacity=".85"><title>${escHtml(r.nr)} · ${escHtml(r.name)} · ${r.stops} stops · ${ss(r.active)}</title></circle>`).join('');
        const line = m && m.kind === 'per stop' ? `<line x1="${x(0)}" y1="${y(0)}" x2="${x(maxX)}" y2="${y(m.b * maxX)}" stroke="#6366f1" stroke-width="2" stroke-dasharray="5 4"/><line x1="${x(0)}" y1="${y(0)}" x2="${x(maxX)}" y2="${y(m.b * maxX * (m.good || 1))}" stroke="#16a34a" stroke-width="1.5" stroke-dasharray="2 4"/>` : '';
        return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;max-width:${W}px;height:auto" role="img" aria-label="stops vs pick time">
          <line x1="${P}" y1="${H - 20}" x2="${W - 8}" y2="${H - 20}" stroke="currentColor" opacity=".2"/><line x1="${P}" y1="10" x2="${P}" y2="${H - 20}" stroke="currentColor" opacity=".2"/>
          <text x="${W - 8}" y="${H - 6}" text-anchor="end" font-size="10" fill="currentColor" opacity=".6">stops →</text><text x="${P + 4}" y="18" font-size="10" fill="currentColor" opacity=".6">pick time (no pauses)  · max ${ss(maxY)}</text>
          ${line}${dots}</svg>`;
      }
      function stRender() {
        const box = document.getElementById('pq-st');
        if (!box) return;
        const v = stData;
        const own = isOwner();
        const whs = (window.__pqWhs || []);
        if (!v) { box.innerHTML = '<div class="mut">loading…</div>'; return; }
        const c = v.counts || {}, st = v.stats || {}, m = v.model;
        const status = v.none ? 'not started yet' : v.on ? `following ${c.tracked || 0}/${v.want} batches${v.whName ? ` · only ${escHtml(v.whName)}` : ''} · ${c.picking || 0} picking · ${c.waiting || 0} waiting · ${c.done || 0} done` : `ended · ${c.done || 0} of ${c.tracked || 0} done`;
        const ex = m ? (() => { const s0 = Math.round(st.stops || 20), i0 = Math.round(st.items || 40), t = m.a + m.b * s0 + m.c * i0; return `a normal batch here (${s0} stops, ${i0} items): <b>${ss(t * (m.typical || 1))}</b> normal · <b>${ss(t * (m.good || 1))}</b> good`; })() : '';
        let h = `<div class="top"><div><h2>📊 Batch study</h2><div class="sub">${status}${v.started ? ` · since ${new Date(v.started).toLocaleString('nl-NL', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}</div></div><span class="sp"></span><button data-a="pp" title="Batches per person in a time frame (Ctrl+Alt+L)">👥 Per person</button><button data-a="re">↻</button><button data-a="x">✕</button></div>`;
        if (own) h += `<div class="own">${v.on ? `<button data-a="stop">Stop</button>` : `<span>Follow the next</span><input type="number" class="sw" min="5" max="200" value="${v.want || 50}"><span>batches in</span><select class="swh"><option value="">every warehouse</option>${whs.map((w) => `<option value="${escHtml(w.id)}">${escHtml(w.name)}</option>`).join('')}</select><button class="pri" data-a="start">${v.none ? 'Start' : 'Start over'}</button>${!v.none && (c.tracked || 0) < 200 ? `<button data-a="resume">Go on (+${v.want || 50})</button>` : ''}`}${!v.none ? '<span class="sp"></span><button data-a="clear">Delete study</button>' : ''}</div>`;
        if (stMsg) h += `<div class="err">${escHtml(stMsg)}</div>`;
        if (v.none) { box.innerHTML = h + `<p class="mut" style="margin-top:14px">Nothing followed yet.${own ? ' Start it above: from then on every batch that somebody gets is timed until everything is picked.' : ' Ahmad starts it.'}</p>`; return; }
        h += `<div class="kp">
          <div class="k"><b>${ss(st.bind && st.bind.med)}</b><span>made → bound (letters + containers)${st.bind && st.bind.n ? ` · ${ss(st.bind.p25)}–${ss(st.bind.p75)}` : ''}</span></div>
          <div class="k"><b>${ss(st.toFirst)}</b><span>bound → first pick · has to be under 1:30${st.firstN ? ` · ${st.firstOk}/${st.firstN} ok` : ''}</span></div>
          <div class="k"><b>${st.bindN ? `${st.bindOk}/${st.bindN}` : '–'}</b><span>bind ok (under 2 min, or 5–9 min)</span></div>
          <div class="k"><b>${ss(st.maxGap)}</b><span>longest gap without a pick (median)${st.gapLong ? ` · ${st.gapLong} batch${st.gapLong > 1 ? 'es' : ''} with 3+ min` : ''}</span></div>
          <div class="k"><b>${ss(st.setup)}</b><span>made → first pick · up to 5 min is normal (boxes in, full ones out)${st.setupLong ? ` · ${st.setupLong} over 5 min` : ''}</span></div>
          <div class="k"><b>${st.perStop == null ? '–' : st.perStop + ' s'}</b><span>per stop (location)</span></div>
          <div class="k"><b>${st.perItem == null ? '–' : st.perItem + ' s'}</b><span>per item</span></div>
          <div class="k"><b>${st.gapSame == null ? '–' : st.gapSame + ' s'} · ${st.gapSwitch == null ? '–' : st.gapSwitch + ' s'}</b><span>stop → stop · same aisle · other aisle</span></div>
          <div class="k"><b>${ss(st.active)}</b><span>pick time of a batch (${st.stops ?? '–'} stops) · breaks (12:00 · 15:30 · 17:45 · 21:00) don't count · ${st.pauses || 0} with a pause of 10+ min</span></div>
        </div>`;
        h += m ? `<div class="tg">🎯 <b class="f">Target = ${m.a ? `${ss(m.a)} + ` : ''}${m.b} s per stop${m.c ? ` + ${m.c} s per item` : ''}</b> <span class="mut">(${m.kind === 'fit' ? 'fitted on' : 'median of'} ${c.done} batches, pauses of 10+ min left out)</span><br>
            Good = <b>${Math.round((m.good || 1) * 100)}%</b> of that (what the best quarter does) · ${ex}<br>
            <span class="mut">bind target: ${ss(st.bind && st.bind.p25)} good · ${ss(st.bind && st.bind.med)} normal · times are ±5 s (the worker looks every 5 s at followed batches)</span></div>`
          : `<div class="tg mut">🎯 The target shows once the first batches are done.</div>`;
        h += stChart(v.rows || [], m);
        if ((v.people || []).length) {
          h += `<h3>People</h3><div class="wrap"><table><tr><th>Picker</th><th class="n">Batches</th><th class="n">vs target</th><th class="n">Bind</th><th class="n">Per stop</th></tr>${v.people.map((p) => `<tr><td>${escHtml(p.name)}</td><td class="n">${p.n}</td><td class="n"><span class="pc ${pctCls(p.ratio)}">${p.ratio == null ? '–' : Math.round(p.ratio) + '%'}</span></td><td class="n">${ss(p.bind)}</td><td class="n">${p.perStop == null ? '–' : p.perStop + ' s'}</td></tr>`).join('')}</table></div><div class="mut" style="font-size:11px;margin-top:4px">vs target: 100% = normal, under 100% = faster than normal</div>`;
        }
        h += `<h3>Batches</h3><div class="wrap"><table><tr><th>Batch</th><th>Picker</th><th></th><th class="n">Picklists</th><th class="n">Stops</th><th class="n">Items</th><th class="n">Aisles</th><th class="n" title="from when the batch was made">Bind</th><th class="n">→ 1st pick</th><th class="n" title="made → first pick · up to 5 min is normal">Setup</th><th class="n" title="break time + pauses of 10+ min taken out">Pick</th><th class="n" title="longest time without a pick · 3+ min orange · 5+ min red">Longest gap</th><th class="n" title="break time (12:00, 15:30, 17:45, 21:00) + pauses of 10+ min, not in pick time">Break</th><th class="n">Target</th><th class="n">Result</th></tr>
          ${(v.rows || []).map((r) => { const p = r.ratio == null ? null : Math.round(r.ratio * 100); return `<tr><td><a href="${location.origin}/picklists/batches/${encodeURIComponent(r.id)}" target="_blank">${escHtml(r.nr)}</a>${r.whName && !v.wh ? ` <span class="mut">${escHtml(r.whName)}</span>` : ''}</td><td>${escHtml(r.name)}</td><td><span class="st ${r.state.replace(/\s+/g, '-')}">${r.state}${r.late ? ' <i class="mut" title="not timed (already being picked when first seen, or finished without a pick being seen) · not in the target">untimed</i>' : ''}${r.state === 'picking' && r.items ? ` ${Math.round((r.got / r.items) * 100)}%` : ''}</span></td>
            <td class="n">${r.n}</td><td class="n">${r.stops}</td><td class="n">${r.items}</td><td class="n">${r.aisles}</td><td class="n">${r.preBound ? '<span class="mut" title="was bound already when it was given out">pre</span>' : `<span class="${bindCls(r.bind)}">${ss(r.bind)}</span>`}</td><td class="n"><span class="${r.toFirst == null ? '' : r.toFirst < 90 ? 'ok' : 'bad'}" title="has to be under 1:30">${ss(r.toFirst)}</span></td><td class="n"${r.setup > 300 ? ' style="color:#d97706;font-weight:700" title="over 5 min"' : ''}>${ss(r.setup)}</td><td class="n">${ss(r.active)}</td><td class="n"><span class="${r.maxGap == null ? '' : r.maxGap >= 300 ? 'bad' : r.maxGap >= 180 ? 'meh' : ''}" title="longest time without a pick${r.maxGapAt ? ' · from ' + new Date(r.maxGapAt * 1000).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : ''} (breaks not counted)">${r.maxGap == null ? '–' : ss(r.maxGap)}</span></td><td class="n">${r.brk || r.pause ? `<span class="mut" title="break time${r.pause ? ' + pauses of 10+ min' : ''}, not in pick time">${ss((r.brk || 0) + (r.pause || 0))}</span>` : ''}</td>
            <td class="n">${r.target ? `${ss(r.target.typical)}` : '–'}</td><td class="n">${p == null ? '' : `<span class="pc ${pctCls(p)}">${p}%</span>`}</td></tr>`; }).join('')}</table></div>`;
        box.innerHTML = h;
      }
      async function stLoad() {
        try { stData = await (await fetch(`${URL_}/study`, { credentials: 'omit', cache: 'no-store' })).json(); } catch (e) { stMsg = 'could not reach the worker'; }
        if (!window.__pqWhs) { try { const r = await fetch('/api/v1/warehouses', { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } }); if (r.ok) window.__pqWhs = (await r.json()).filter((w) => w.active !== false).map((w) => ({ id: String(w.idwarehouse), name: w.name })); } catch (_) {} }
        stRender();
      }
      async function stAdmin(study) {
        if (!unlocked() && !(await unlock('the batch study'))) return;
        const key = lsGet('pqsuite_admin_key', '');
        stMsg = '';
        try {
          const r = await fetch(`${URL_}/admin`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Admin-Key': key } : {}) }, body: JSON.stringify({ by: String(ME.id || ''), op: 'study', study }) });
          const j = await r.json().catch(() => ({}));
          if (r.status === 403) stMsg = 'admin key needed on this PC: open Shift+9 once and fill it in';
          else if (j.study) stData = j.study;
          else if (j.err) stMsg = j.err;
        } catch (_) { stMsg = 'could not reach the worker'; }
        stRender();
      }
      function stClose() { document.getElementById('pq-st-ov')?.remove(); clearInterval(stTimer); stTimer = null; }
      function stOpen() {
        if (document.getElementById('pq-st-ov')) return stClose();
        const ov = document.createElement('div');
        ov.id = 'pq-st-ov';
        ov.innerHTML = '<div id="pq-st"></div>';
        document.body.appendChild(ov);
        ov.addEventListener('mousedown', (e) => { if (e.target === ov) stClose(); });
        ov.addEventListener('click', (e) => {
          const a = e.target.closest('[data-a]')?.dataset.a;
          if (!a) return;
          if (a === 'x') stClose();
          else if (a === 'pp') { stClose(); if (window.__pqPPOpen) window.__pqPPOpen(); }
          else if (a === 're') stLoad();
          else if (a === 'stop') stAdmin({ stop: true });
          else if (a === 'resume') stAdmin({ resume: true, want: ((stData && stData.counts && stData.counts.tracked) || 0) + ((stData && stData.want) || 50) });
          else if (a === 'clear') { if (confirmInline(e.target, 'Sure? click again')) stAdmin({ clear: true }); }
          else if (a === 'start') stAdmin({ start: true, want: +ov.querySelector('.sw').value || 50, wh: ov.querySelector('.swh').value || null });
        });
        stRender(); stLoad();
        stTimer = setInterval(() => { if (!document.hidden && document.getElementById('pq-st-ov')) stLoad(); }, 20000);
      }
      // a second click within 3 s confirms (no browser dialogs)
      function confirmInline(btn, txt) {
        if (btn.dataset.sure && Date.now() - +btn.dataset.sure < 3000) return true;
        btn.dataset.sure = Date.now(); btn.textContent = txt; return false;
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && document.getElementById('pq-st-ov') && !document.getElementById('pq-lock')) { stClose(); return; }
        if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === 'KeyS') { e.preventDefault(); stOpen(); }
      });
    }
  }

  /* =========================================================================
   *  BATCH LOG (everyone): tells the worker which batches this PC made / (un)assigned, so shift leaders see
   *  who made a batch and who gave it back (Picqer itself does not say who made a batch).
   * ========================================================================= */
  function batchWatch() {
    const URL_ = norm(String((CFG.leaderboard && CFG.leaderboard.url) || '')).replace(/\/+$/, '');
    if (!URL_ || !ME.id) return;
    const send = (how, id) => fetch(`${URL_}/bmade`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, by: ME.id, how }) }).catch(() => {});
    const flush = () => {
      let a = [];
      try { a = JSON.parse(sessionStorage.getItem('pq_bt_q') || '[]'); sessionStorage.removeItem('pq_bt_q'); } catch (_) {}
      const seen = new Set();
      for (const [how, id] of a) { const k = how + id; if (seen.has(k)) continue; seen.add(k); send(how, id); }
    };
    flush();
    setInterval(flush, 3000);
    // made from "Batch maken" (a normal form → lands on the new batch): new batch page coming from there = made here
    const m = location.pathname.match(/^\/picklists\/batches\/(\d+)\/?$/);
    let nav = '';
    try { nav = (performance.getEntriesByType('navigation')[0] || {}).type || ''; } catch (_) {}
    if (m && nav === 'navigate' && /\/picklists\/batches(\/start|\/create|\/new|\?|$)/.test(document.referrer.replace(location.origin, ''))) {
      fetch(`/api/v1/picklists/batches/${m[1]}`, { credentials: 'same-origin', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } })
        .then((r) => (r.ok ? r.json() : null)).then((b) => {
          const t = b && Date.parse(String(b.created_at || '').replace(' ', 'T'));
          if (t && Date.now() - t < 3 * 60000) send('made', m[1]);
        }).catch(() => {});
    }
  }

  /* =========================================================================
   *  PATCH NOTES (everyone): small 📝 button in the header next to the coins. A new version pops the notes once.
   * ========================================================================= */
  const PATCH_NOTES = [
    { v: '4.47', d: '1 Jan 2027', n: ['👥 Batches per person: Ctrl+Alt+L (P was taken), loads way faster (list shows at once, details 4 at a time), looks like Picqer'] },
    { v: '4.46', d: '1 Jan 2027', n: ['👥 Batches per person (shift leaders, Ctrl+Alt+L or 👥 in the batch study): pick a time frame, who did the most batches (open + completed), click a name for all their batches'] },
    { v: '4.45', d: '31 Dec 2026', n: ['🧱 Fix animation: Line clear (default) or Slot machine, choose it in Shift+8 → Shipment error handler', '⚙️ Everyone can open Shift+8 and sees only the tools their team has'] },
    { v: '4.44', d: '31 Dec 2026', n: ['🐛 Price fixer presses the Zending maken button inside the popup (no 2nd popup anymore)'] },
    { v: '4.43', d: '31 Dec 2026', n: ['🐛 Shipment errors are now also seen inside the Zending maken popup (price fixer + handler), and the fixer presses that popup button again'] },
    { v: '4.42', d: '31 Dec 2026', n: ['🏷️ Shipment error handler prints no internal label for errors the suite fixes itself (address / city too long)'] },
    { v: '4.41', d: '31 Dec 2026', n: ['💶 Price fixer also on "Item values are required to be greater than zero for customs declaration"'] },
    { v: '4.40', d: '31 Dec 2026', n: ['💶 Sendcloud "Items value must be higher than 0.02": the order gets fixed by itself (products with price 0 → price 1), a big message shows it, no internal label, and the shipment is made again'] },
    { v: '4.39', d: '30 Dec 2026', n: ['🏆 Multis: 2 + 0,4 per product (2 products = 2,8 · 3 = 3,2), no max anymore', '🎯 Packing colors: 69+ blue · 60+ dark green · 44+ green · 35+ orange · less red'] },
    { v: '4.37', d: '29 Dec 2026', n: ['🏆 Multis: 2 points for the first 2 products, +0,4 per product after that (singles stay 1,334 +0,1 per extra piece)'] },
    { v: '4.36', d: '29 Dec 2026', n: ['🎯 Packing colors: 63+ blue · 55+ dark green · 40+ green · 32+ orange · less red'] },
    { v: '4.35', d: '29 Dec 2026', n: ['🏆 Singles (1 kind of product): +0,1 per extra piece instead of +0,4'] },
    { v: '4.34', d: '29 Dec 2026', n: ['🎯 Packing colors: 75+ blue · 60+ dark green · 45+ green · 32+ orange · less red'] },
    { v: '4.33', d: '29 Dec 2026', n: ['🔁 Shift+R and the update icon follow the script you have (the TEST one checks the test file)'] },
    { v: '4.32', d: '29 Dec 2026', n: ['👆 Leaderboard (Ahmad): click a name → every picklist they closed in the last 15 min, gap to the one before, target, points + details with the breakdown', '🏆 Packing points by how many products a picklist has to scan: 1 product = 1,334, every extra one +0,4 (max 12). Clearly picklists count x1,25'] },
    { v: '4.30', d: '29 Dec 2026', n: ['📊 Every batch page: bar at the top with who, stops, % picked, elapsed / target and the pace it is on', '🧾 The 🧾 on a batch page is now a Details button: who made / had it, progress, all times from the batch study, picklists and the stops still to do'] },
    { v: '4.29', d: '29 Dec 2026', n: ['🏷️ Auto batch: Take over button when it runs on another PC (it stays on yours, others only take it back after 5 min silence)', '⏱️ Auto batch: elapsed / target time next to each batch (target from the batch study)'] },
    { v: '4.28', d: '28 Dec 2026', n: ['📉 Manco button on the picklist page (shift leaders): per line that is not fully picked, takes the missing amount off that location with reason manco. Asks first, only once per line'] },
    { v: '4.27', d: '27 Dec 2026', n: ['📊 MEGAMULTI bar on the picklist page counts from the slot letter (A–Z, AA–AZ, BA…): batch size read once and kept, checked again every 5 min'] },
    { v: '4.26', d: '27 Dec 2026', n: ['📊 MEGAMULTI progress bar now also on the picklist page while you pack: which picklist you are on (from the slot letter) of how many', '🔔 Combo changed popup checks the batch the picklist is in now: no popup from old comments of a cancelled MEGAMULTI, and it shows the real change'] },
    { v: '4.25', d: '24 Dec 2026', n: ['📦 Grouped batch: choose the batch size (max picklists per batch). More than that = split into several MEGAMULTIs in the same order, empty = all in 1'] },
    { v: '4.24', d: '13 Dec 2026', n: ['📊 Batch study: bind green under 2 min or 5–9 min, first pick has to be under 1:30, new Longest gap column', '☕ Breaks (12:00–12:30, 15:30–15:45, 17:45–18:00, 21:00–21:30) never count in the study'] },
    { v: '4.23', d: '6 Dec 2026', n: ['🏁 Milestones: 100 / 250 / 500 / 1k… picklists closed and 10 / 25 / 50 / 100… batches picked = coins + a crate (Stats tab)', '🎁 Opening a few crates at once looks right again'] },
    { v: '4.22', d: '6 Dec 2026', n: ['🔒 DaysonGaria (29011) and Interne labels (25084) are fixed on every PC, and never count as a picker'] },
    { v: '4.21', d: '6 Dec 2026', n: ['📊 Batch study: no more fake "gone", a batch is only removed when Picqer says it doesn\'t exist. Old gone ones get checked again', '⏱️ Bind / Setup now really count from when the batch was made (time zone fix), done time = when Picqer completed it'] },
    { v: '4.20', d: '6 Dec 2026', n: ['⏸ Auto batch: pause people (no new auto batches until ▶ resume, shared over every PC). Replaces ban'] },
    { v: '4.18', d: '4 Dec 2026', n: ['🤖 Auto batch only takes people who make a batch after it went on or are picking right now, and drops anyone who picked nothing for 15 min'] },
    { v: '4.17', d: '4 Dec 2026', n: ['🤖 Auto batch is for everyone in the warehouse: make a batch yourself → you get the next ones, out after 15 min not bound / not picked or when a shift leader cancels it', '🌐 Auto batch on / off is shared over every PC (↻ to check, turn off from anywhere)'] },
    { v: '4.16', d: '4 Dec 2026', n: ['🧹 Picklijsten vrijmaken works: every container of the batch is taken off its open picklist, the picklists are unbound again'] },
    { v: '4.15', d: '3 Dec 2026', n: ['📊 Batch study: aisles counted right (H1.G02 ≠ H1.G03)', '⏱️ Bind + new Setup column count from when the batch was made, up to 5 min setup is normal'] },
    { v: '4.14', d: '2 Dec 2026', n: ['🔵 Batches list: DAYSON alle blauwe, every blue batch to DAYSON at once (asks first)', '🧹 Batch page: the DAYSON button is now Picklijsten vrijmaken (work in progress)'] },
    { v: '4.13', d: '2 Dec 2026', n: ['📊 Batch study follows every batch someone gets (was skipping most of them)', '💤 Idle alert after 8 min and again every 8 min, counted live from the last pick'] },
    { v: '4.11', d: '2 Dec 2026', n: ['🧾 Batch log: who made a batch and who gave it back (shift leaders: Ctrl+Alt+B, or the little 🧾 next to the title on a batch page)', '🧮 BATCHES pill checks every minute'] },
    { v: '4.10', d: '2 Dec 2026', n: ['🔒 Trade PIN: you make one at your first trade, then it asks it when you send / accept a trade and when you say OK', '📝 Patch notes: this button, new versions pop up once', '♻️ Ahmad can reset every coin / skin / crate (a copy is kept)', '🧾 Every coin you get or spend is written down now'] },
    { v: '4.09', d: '2 Dec 2026', n: ['🌙 Admin + settings readable in dark mode'] },
    { v: '4.08', d: '2 Dec 2026', n: ['🛠️ Shift+9: see someone’s skins + inventory, who has which skin'] },
    { v: '4.07', d: '1 Dec 2026', n: ['⚡ Pick all (A): without Picqer’s Pick alles button it picks everything, reloads once and makes the shipment by itself (also presses the blue Zending maken)', 'With the Pick alles button: A just clicks it'] },
    { v: '4.04', d: '1 Dec 2026', n: ['📦 Grouped batch: BE pick-up all first (option) + max SKUs per shop', '🛒 Optimized batches keep their own shops', '🤝 Trades + spins go to Discord'] },
    { v: '4.02', d: '28 Nov 2026', n: ['🎨 50 new skins', '🎁 Open up to 10 crates at once, blue / purple / gold reveal', '🍀 Pity: a crate for sure within 50 rolls (from 35 the chance goes up), a rare within 300'] },
    { v: '4.00', d: '27 Nov 2026', n: ['📚 Inventory stacks (×3)', '🧮 BATCHES pill + FEDEX pill (shift leaders)'] },
  ];
  function patchNotes() {
    const CUR = PATCH_NOTES[0].v, KEY = 'pqsuite_pn_seen_v1';
    const vnum = (v) => String(v || '0').split('.').reduce((a, x) => a * 1000 + (+x || 0), 0);
    addStyle('pq-pn-style', `
      #pq-pn-b{display:inline-flex;align-items:center;gap:4px;margin-right:8px;height:24px;padding:0 8px;border-radius:7px;border:1px solid rgba(255,255,255,.16);color:inherit !important;font:700 11px system-ui,sans-serif;text-decoration:none !important;cursor:pointer;position:relative}
      #pq-pn-b:hover{background:rgba(255,255,255,.1)} #pq-pn-b.new::after{content:'';position:absolute;top:-3px;right:-3px;width:8px;height:8px;border-radius:50%;background:#f43f5e;box-shadow:0 0 0 2px rgba(0,0,0,.25)}
      #pq-pn{position:fixed;inset:0;z-index:2147483004;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.45);padding:16px;font:13px system-ui,-apple-system,"Segoe UI",sans-serif}
      #pq-pn .pn{width:min(460px,100%);max-height:80vh;overflow:auto;background:#fff;color:#0f172a;border-radius:14px;box-shadow:0 24px 60px rgba(0,0,0,.3);padding:18px 20px}
      html.pq-dark #pq-pn .pn{background:#111827;color:#f1f5f9}
      #pq-pn h2{margin:0 0 2px;font-size:17px} #pq-pn .sub{color:#64748b;font-size:12px;margin-bottom:12px}
      #pq-pn .v{margin:12px 0 4px;font-weight:800} #pq-pn .v small{font-weight:500;color:#64748b;margin-left:6px} #pq-pn .v.cur{color:#6366f1}
      #pq-pn ul{margin:0;padding-left:18px} #pq-pn li{margin:3px 0;line-height:1.4}
      #pq-pn .bt{display:flex;justify-content:flex-end;margin-top:14px} #pq-pn button{font:700 12.5px system-ui,sans-serif;padding:7px 18px;border-radius:8px;border:0;background:#6366f1;color:#fff;cursor:pointer}`);
    const seen = () => { try { return localStorage.getItem(KEY) || ''; } catch (_) { return ''; } };
    const isNew = () => vnum(seen()) < vnum(CUR);
    function open() {
      document.getElementById('pq-pn')?.remove();
      const last = seen();
      const d = document.createElement('div');
      d.id = 'pq-pn';
      d.innerHTML = `<div class="pn"><h2>📝 What's new</h2><div class="sub">Picqer Suite ${escHtml(CUR)}</div>${PATCH_NOTES.map((p, i) => `<div class="v${i === 0 ? ' cur' : ''}">${escHtml(p.v)}<small>${escHtml(p.d)}${vnum(p.v) > vnum(last) && last ? ' · new for you' : ''}</small></div><ul>${p.n.map((x) => `<li>${escHtml(x)}</li>`).join('')}</ul>`).join('')}<div class="bt"><button>Got it</button></div></div>`;
      document.body.appendChild(d);
      const close = () => { d.remove(); try { localStorage.setItem(KEY, CUR); } catch (_) {} document.getElementById('pq-pn-b')?.classList.remove('new'); };
      d.querySelector('button').onclick = close;
      d.addEventListener('mousedown', (e) => { if (e.target === d) close(); });
      document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape' && document.getElementById('pq-pn')) { close(); document.removeEventListener('keydown', esc); } });
    }
    function button() {
      const nav = document.querySelector('.layout-header-navigation');
      if (!nav) return;
      let b = document.getElementById('pq-pn-b');
      if (!b) {
        b = document.createElement('a'); b.id = 'pq-pn-b'; b.href = '#'; b.title = 'Patch notes · what changed';
        b.innerHTML = '📝<span>' + escHtml(CUR) + '</span>';
        b.addEventListener('click', (e) => { e.preventDefault(); open(); });
      }
      const coin = document.getElementById('pq-hb'), acc = nav.querySelector('.layout-header-account');
      const before = coin || acc;
      if (before && before.parentNode && b.nextSibling !== before) before.parentNode.insertBefore(b, before);
      else if (!before && !b.isConnected) nav.appendChild(b);
      b.classList.toggle('new', isNew());
    }
    button();
    setInterval(button, 4000); // the coins button comes later: stay next to it
    if (isNew() && !/\/login/.test(location.pathname)) setTimeout(open, seen() ? 1800 : 3500); // first time ever: a bit later
  }

  /* =========================================================================
   *  HIDE UPSELL BUNDLE LINES (everyone): "_upsell_type: bundle", "__kaching_bundles: …", "_bundle_id: …",
   *  "_instant-ref: …" under product names. Removes only those lines (text + their <br>), the product name and
   *  location stay. Works on the text itself (no innerHTML rewrite = Picqer's buttons keep working).
   * ========================================================================= */
  function upsellHide() {
    const RX = /^\s*(_upsell_type|__kaching_bundles|_bundle_id|_instant-ref)\s*:/i;
    const clean = (root) => {
      const box = root.querySelectorAll ? root.querySelectorAll('.stack__item.stack__item--grow') : [];
      for (const item of box) {
        if (!/_upsell_type|__kaching_bundles|_bundle_id|_instant-ref/i.test(item.textContent || '')) continue;
        const tw = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
        const kill = [];
        for (let t = tw.nextNode(); t; t = tw.nextNode()) if (RX.test(t.nodeValue)) kill.push(t);
        for (const t of kill) {
          let p = t.previousSibling;
          while (p && p.nodeType === 3 && !p.nodeValue.trim()) p = p.previousSibling; // whitespace between
          if (p && p.nodeName === 'BR') p.remove();
          else { const n = t.nextSibling; if (n && n.nodeName === 'BR') n.remove(); }
          t.remove();
        }
      }
    };
    clean(document);
    let q = false;
    new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; clean(document); }); })
      .observe(document.body, { childList: true, subtree: true });
  }

  /* =========================================================================
   *  REPLENISH ALERT
   * ========================================================================= */
  function replenish() {
    const C = CFG.replenish;
    const ADVICE_URL = '/products/replenish-advice';
    const EVERY = Math.max(15, +C.intervalSec || 60) * 1000;
    const LS_KNOWN = 'ra_known', LS_LAST = 'ra_last', LS_EVENT = 'ra_event';

    async function fetchAdvice() {
      const r = await fetch(ADVICE_URL, { credentials: 'same-origin', cache: 'no-store' });
      if (!r.ok) return null;
      const doc = new DOMParser().parseFromString(await r.text(), 'text/html');
      const table = doc.querySelector('.replenish-advice-table');
      if (!table) return null;
      const clean = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
      return [...table.querySelectorAll('tbody tr')].map((tr) => {
        const a = tr.querySelector('a[data-product-bubble]');
        const tds = tr.querySelectorAll('td');
        return {
          id: a ? a.dataset.productBubble : clean(tds[1]),
          code: clean(a),
          name: clean(a && a.nextElementSibling),
          from: [...(tds[3] ? tds[3].querySelectorAll('.location-label') : [])].map((l) => l.childNodes[0].textContent.trim()).join(', '),
          to: clean(tds[5]),
          amount: clean(tds[6]),
        };
      });
    }

    async function poll() {
      if (Date.now() - lsGet(LS_LAST, 0) < EVERY - 2000) return;
      lsSet(LS_LAST, Date.now());
      let items;
      try { items = await fetchAdvice(); } catch (_) { return; }
      if (!items) return;
      lsSet('pq_aanvul', { n: items.length, at: Date.now() }); // the AANVULADVIES pill reads this too
      const known = lsGet(LS_KNOWN, null);
      lsSet(LS_KNOWN, items.map((i) => i.id));
      if (known === null) return;
      const fresh = items.filter((i) => !known.includes(i.id));
      if (!fresh.length) return;
      lsSet(LS_EVENT, { t: Date.now(), items: fresh, total: items.length });
      toast(fresh, items.length);
    }

    window.addEventListener('storage', (e) => {
      if (e.key !== LS_EVENT || !e.newValue) return;
      try { const ev = JSON.parse(e.newValue); toast(ev.items, ev.total); } catch (_) {}
    });

    addStyle('ra-style', `
      #ra-wrap{position:fixed;top:16px;right:16px;z-index:100001;display:flex;flex-direction:column;gap:8px;width:340px;max-width:calc(100vw - 32px)}
      .ra-t{background:#fff;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.16);border-left:4px solid #2563eb;
        font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1f2937;animation:ra-in .15s ease-out;overflow:hidden}
      .ra-hd{display:flex;justify-content:space-between;align-items:center;padding:10px 12px 6px;font-weight:600;font-size:14px}
      .ra-x{background:none;border:0;color:#9ca3af;font-size:18px;line-height:1;cursor:pointer;padding:0 2px}
      .ra-x:hover{color:#374151}
      .ra-bd{padding:0 12px 8px;max-height:220px;overflow:auto}
      .ra-row{padding:5px 0;border-top:1px solid #f1f5f9}
      .ra-row:first-child{border-top:0}
      .ra-row b{font-weight:600}
      .ra-row small{color:#6b7280;display:block}
      .ra-ft{padding:8px 12px;background:#f9fafb;border-top:1px solid #e5e7eb;display:flex;justify-content:space-between;align-items:center}
      .ra-ft a{color:#2563eb;font-weight:600;text-decoration:none}
      .ra-ft span{color:#6b7280;font-size:12px}
      @keyframes ra-in{from{opacity:0;transform:translateX(12px)}to{opacity:1;transform:none}}`);

    function toast(items, total) {
      let wrap = document.getElementById('ra-wrap');
      if (!wrap) { wrap = document.createElement('div'); wrap.id = 'ra-wrap'; document.body.appendChild(wrap); }
      const t = document.createElement('div');
      t.className = 'ra-t';
      t.innerHTML = `
        <div class="ra-hd">${items.length} new replenish advice${items.length > 1 ? 's' : ''}<button class="ra-x" title="Close">×</button></div>
        <div class="ra-bd">${items.map((i) => `
          <div class="ra-row"><b>${escHtml(i.code)}</b> · ${escHtml(i.amount)}
            <small>${escHtml(i.name)}</small>
            <small>${escHtml(i.from || '-')} → ${escHtml(i.to || '-')}</small></div>`).join('')}</div>
        <div class="ra-ft"><span>${total} on the list</span><a href="${ADVICE_URL}">Open aanvuladvies</a></div>`;
      t.querySelector('.ra-x').onclick = () => t.remove();
      wrap.prepend(t);
      while (wrap.children.length > 3) wrap.lastChild.remove();
      if (C.beep) beep(740, 0.06, 0.1);
    }

    setInterval(poll, EVERY);
    setTimeout(poll, 3000);
  }

  /* =========================================================================
   *  BATCH OPTIMIZER (batches overview)
   * ========================================================================= */
  function batchOpt() {
    if (!/^\/picklists\/batches\/?$/.test(PATH)) return;
    const C = CFG.batchOpt;
    const COLORS = { dayson: '#2563eb', unbound: '#6c757d', clear: '#28a745', picked: '#28a745' };
    try { localStorage.removeItem('picqerBatchCache'); } catch (_) {}

    let active = 0;
    const queue = [];
    const pump = () => {
      while (active < (+C.maxConcurrent || 30) && queue.length) { active++; queue.shift()(() => { active--; pump(); }); }
    };
    const schedule = (job) => { queue.push(job); pump(); };

    const createLoader = (target) => {
      const l = document.createElement('span');
      l.className = 'picqer-loader-tag';
      l.innerText = ' SCANNING...';
      l.style = 'background:#ffc107;color:#212529;padding:2px 6px;border-radius:4px;margin-left:8px;font-size:10px;font-weight:bold;animation:pqpulse 1s infinite;';
      target.after(l);
      return l;
    };
    const isClosed = (r) => r.classList.contains('picklist-closed') || r.querySelector('.fa-check') || r.textContent.includes('Verwerkt') || r.textContent.includes('Compleet');
    const addTag = (target, text, color, textColor, title) => {
      const s = document.createElement('span');
      s.innerText = text;
      if (title) s.title = title;
      s.style = `background:${color};color:${textColor || 'white'};padding:2px 6px;border-radius:4px;margin-left:8px;font-size:10px;font-weight:bold;`;
      target.after(s);
      return s;
    };

    const applyVisuals = (row, d) => {
      const target = row.querySelector('a[href*="/picklists/batches/"]');
      if (!target || target.hasAttribute('data-labeled')) return;
      target.setAttribute('data-labeled', 'true');
      const isDayson = d.openPicklists > 0 && d.openPicklists <= (+C.daysonThreshold || 3);
      if (C.unboundTag && d.unbound > 0) addTag(target, `UNBOUND (${d.unbound})`, COLORS.unbound);
      if (C.borderLines) row.style.borderLeft = `6px solid ${isDayson ? COLORS.dayson : COLORS.clear}`;
      return { isDayson, anchor: target };
    };
    // green tag: which open picklists of a dayson batch are already (partly) picked at the table
    const pickedTag = (anchor, all) => {
      const list = C.pickedOnlyPartial === false ? all : all.filter((e) => e.picked < e.total);
      if (!list.length) return;
      const txt = list.length <= 3 ? list.map((e) => `${e.alias || '?'} ${e.picked}/${e.total}`).join(' · ') : `${list.length} gepickt`;
      addTag(anchor, txt, COLORS.picked, 'white', `Gepickt maar nog niet gesloten:\n${list.map((e) => `${e.alias || e.id}: ${e.picked} van ${e.total}`).join('\n')}`)
        .classList.add('pq-picked-ov');
    };

    // FAST WAY: per batch 1 small API call (JSON) instead of loading the whole batch page.
    //  It lists every picklist with status, letter (alias), container and picked/total, so it also gives
    //  the "picked but not closed" tag without a second call. 6 at a time.
    let apiActive = 0;
    const apiQueue = [];
    const apiPump = () => { while (apiActive < 6 && apiQueue.length) { apiActive++; apiQueue.shift()(() => { apiActive--; apiPump(); }); } };
    const analyze = (row, url, batchId) => {
      const target = row.querySelector('a[href*="/picklists/batches/"]');
      const loader = createLoader(target);
      apiQueue.push((done) => {
        batchJson(batchId, 20000) // Picqer redraws this table now and then: the same batch within 20 s = no new call
          .then((b) => {
            if (!b || !Array.isArray(b.picklists)) throw new Error('no picklists');
            loader.remove();
            const live = b.picklists.filter((p) => p.status !== 'closed' && p.status !== 'cancelled');
            const unbound = live.filter((p) => !String(p.alias || '').trim() || !p.picking_container).length;
            const v = applyVisuals(row, { openPicklists: live.length, totalPicklists: b.picklists.length, unbound });
            if (v && v.isDayson && C.pickedTag !== false) {
              const st = new Map(b.picklists.map((p) => [p.idpicklist, { id: p.picklistid, alias: p.alias, picked: +p.total_collected || 0, total: +p.total_products || 0, closed: p.status === 'closed' || p.status === 'cancelled' }]));
              pickedTag(v.anchor, pickedNotClosed(st));
            }
          })
          .catch((e) => { console.info('[suite] batch scan via API failed, opening the page', e && e.message); analyzeHtml(row, url, batchId, loader); })
          .finally(done);
      });
      apiPump();
    };
    // old way (only if the API does not work): open each batch page and read its table
    const analyzeHtml = (row, url, batchId, loader) => {
      schedule((done) => {
        const t0 = performance.now();
        fetch(url, { credentials: 'same-origin' }).then((r) => r.text()).then((html) => {
          const t1 = performance.now();
          loader.remove();
          let total = 0, open = 0, unbound = 0;
          const m = html.match(/<table[^>]*class="[^"]*batch-picklists-table[^"]*"[\s\S]*?<\/table>/i);
          if (m) {
            new DOMParser().parseFromString(m[0], 'text/html').querySelectorAll('tbody tr').forEach((r) => {
              total++;
              if (isClosed(r)) return;
              open++;
              const alias = r.querySelector('.picklist-alias');
              const cont = r.querySelector('.picklist-container-id');
              if (!alias?.textContent.trim() || !cont?.textContent.trim()) unbound++;
            });
          }
          const v = applyVisuals(row, { openPicklists: open, totalPicklists: total, unbound });
          if (C.debugTiming) console.log(`[Picqer] batch ${batchId}: open ${open}/${total} | unbound ${unbound} | fetch ${Math.round(t1 - t0)}ms | parse ${Math.round(performance.now() - t1)}ms`);
          if (!v || !v.isDayson || C.pickedTag === false) return done();
          return batchPickState(batchId).then((st) => pickedTag(v.anchor, pickedNotClosed(st))).catch(() => {}).then(done);
        }).catch(() => { loader.innerText = '⚠️ ERROR'; done(); });
      });
    };

    const scanTable = () => {
      document.querySelectorAll('.picqer-table tbody tr').forEach((row) => {
        const txt = row.textContent;
        if (txt.includes('Compleet') || txt.includes('Geannuleerd') || txt.toLowerCase().includes('singles')) {
          if (C.borderLines && !row.style.borderLeft) row.style.borderLeft = `6px solid ${COLORS.clear}`;
          return;
        }
        const link = row.querySelector('a[href*="/picklists/batches/"]');
        if (link && !link.hasAttribute('data-checked')) {
          link.setAttribute('data-checked', 'true');
          if (C.deepScan) analyze(row, link.href, link.href.split('/').pop());
        }
      });
    };

    addStyle('pq-pulse', '@keyframes pqpulse{0%{opacity:1}50%{opacity:.5}100%{opacity:1}}');
    scanTable();
    setInterval(scanTable, Math.max(1000, +C.scanInterval || 5000));
  }

  /* =========================================================================
   *  ZAPLOG CORE (shared by ZAP + DAYSON)
   * ========================================================================= */
  const ZL = (() => {
    const C = CFG.zaplog;
    const LS = { LOG: 'picqer_zaplog_events_v1', USERS: 'picqer_zaplog_users_v1', ME: 'picqer_zaplog_me_v1' };
    const DAY = 86400000;
    const TAG_RE = /\[zaplog v1([^\]]*)\]/g;
    const CHAT_EXTRA = { is_visible_fulfilment: false, show_at_related: false };
    const COMMENTS_TTL = 300000;
    let USERS = null;
    const isProxy = (id) => (C.proxyIds || []).map(String).includes(String(id));

    function toast(msg, ms = 3000) {
      let box = document.getElementById('zaplog-toast');
      if (!box) {
        box = document.createElement('div');
        box.id = 'zaplog-toast';
        box.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:2147483646;display:flex;flex-direction:column;gap:6px;pointer-events:none;';
        document.body.appendChild(box);
      }
      const el = document.createElement('div');
      el.style.cssText = 'background:#22242b;color:#fff;font:600 13px/1.4 Arial,sans-serif;padding:9px 14px;border-radius:6px;box-shadow:0 4px 14px rgba(0,0,0,.35);max-width:380px;';
      el.textContent = msg;
      box.appendChild(el);
      setTimeout(() => el.remove(), ms);
    }

    const cacheDays = () => +C.cacheDays || 7;
    function loadEvents() {
      const cutoff = Date.now() - cacheDays() * DAY;
      const raw = lsGet(LS.LOG, []);
      const kept = Array.isArray(raw) ? raw.filter((e) => e && e.ts >= cutoff) : [];
      if (kept.length !== (raw || []).length) lsSet(LS.LOG, kept);
      return kept;
    }
    function addEvents(newOnes) {
      if (!newOnes.length) return;
      const all = loadEvents();
      const seen = new Set(all.map((e) => e.picklistId + '|' + e.ts));
      for (const e of newOnes) if (!seen.has(e.picklistId + '|' + e.ts)) all.push(e);
      const cutoff = Date.now() - cacheDays() * DAY;
      lsSet(LS.LOG, all.filter((e) => e && e.ts >= cutoff).slice(-4000));
    }

    async function loadUsers(force) {
      if (USERS && !force) return USERS;
      const cached = lsGet(LS.USERS, null);
      if (!force && cached && Date.now() - cached.ts < DAY) { USERS = cached.map; return USERS; }
      const map = (cached && cached.map) || {};
      try {
        const r = await fetch('/api/v1/users?limit=500', { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (r.ok) {
          const j = await r.json();
          for (const u of (Array.isArray(j) ? j : (j.data || []))) {
            const id = String(u.iduser ?? u.id ?? '');
            if (!id) continue;
            map[id] = [u.firstname, u.lastname].filter(Boolean).join(' ').trim() || u.username || u.name || ('Gebruiker #' + id);
          }
        }
      } catch (_) {}
      USERS = map;
      lsSet(LS.USERS, { ts: Date.now(), map });
      return USERS;
    }
    function nameFor(id) {
      if (id == null || id === '') return 'Niemand';
      const m = USERS || lsGet(LS.USERS, { map: {} }).map || {};
      return m[String(id)] || ('Gebruiker #' + id);
    }
    function learnNames(pairs) {
      const c = lsGet(LS.USERS, { ts: Date.now(), map: {} });
      let changed = false;
      for (const [id, name] of pairs) {
        if (!id || !name || c.map[String(id)] === name) continue;
        c.map[String(id)] = name;
        changed = true;
      }
      if (!changed) return;
      USERS = c.map;
      lsSet(LS.USERS, c);
    }

    async function whoAmI() {
      const stored = lsGet(LS.ME, null);
      if (stored && stored.id) return stored;
      let me = null;
      try {
        const acc = document.querySelector('.layout-header-account');
        const hit = acc && acc.querySelector('img')?.getAttribute('src')?.match(/\/users\/(\d+)\/avatar/);
        if (hit) me = { id: hit[1], name: norm(acc.querySelector('.d-mobile-none')?.childNodes[0]?.textContent) || null };
      } catch (_) {}
      if (!me && myUserId()) me = { id: String(myUserId()), name: null };
      if (me) {
        await loadUsers();
        if (!me.name) me.name = nameFor(me.id); else learnNames([[me.id, me.name]]);
        lsSet(LS.ME, me);
        return me;
      }
      return { id: null, name: 'Onbekend' };
    }
    function setMeInteractive() {
      const cur = lsGet(LS.ME, { id: '', name: '' });
      const id = prompt('Jouw Picqer gebruikers-ID:', cur.id || '');
      if (id === null) return;
      const name = prompt('Jouw naam:', cur.name || nameFor(id)) || nameFor(id);
      lsSet(LS.ME, { id: String(id).trim(), name: String(name).trim() });
      learnNames([[String(id).trim(), String(name).trim()]]);
      toast('Opgeslagen: ' + name);
    }

    const chatUrl = (pid) => `/api/v1/picklists/${pid}/comments`;
    const COMMENTS_CACHE = new Map();
    const COMMENTS_RE = /\/api\/v1\/picklists\/(\d+)\/comments/;
    function rememberComments(pid, arr) {
      if (!Array.isArray(arr)) return;
      COMMENTS_CACHE.set(String(pid), { ts: Date.now(), arr });
      learnNames(arr.map((c) => [c && c.author && c.author.iduser, c && c.author && (c.author.full_name || c.author.username)]));
    }
    function installCommentsCache() {
      if (window.__zaplogCache) return;
      window.__zaplogCache = true;
      const of = window.fetch;
      window.fetch = function (input, init) {
        const url = String(typeof input === 'string' ? input : (input && input.url) || '');
        const method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        const p = of.apply(this, arguments);
        const m = method === 'GET' && url.match(COMMENTS_RE);
        if (m) p.then((res) => { try { res.clone().json().then((j) => rememberComments(m[1], Array.isArray(j) ? j : (j && j.data))).catch(() => {}); } catch (_) {} }).catch(() => {});
        return p;
      };
      const oo = XMLHttpRequest.prototype.open;
      XMLHttpRequest.prototype.open = function (method, url) {
        const m = String(method).toUpperCase() === 'GET' && String(url).match(COMMENTS_RE);
        if (m) this.addEventListener('load', () => { try { const j = JSON.parse(this.responseText); rememberComments(m[1], Array.isArray(j) ? j : (j && j.data)); } catch (_) {} });
        return oo.apply(this, arguments);
      };
    }

    async function postChat(pid, text) {
      if (!C.postToChat) return false;
      try {
        const res = await fetch(chatUrl(pid), { method: 'POST', credentials: 'same-origin', headers: jsonHeaders(), body: JSON.stringify(Object.assign({ body: text }, CHAT_EXTRA)) });
        if (!res.ok) toast('Chatbericht mislukt (' + res.status + ')');
        COMMENTS_CACHE.delete(String(pid));
        return res.ok;
      } catch (_) { toast('Chatbericht mislukt'); return false; }
    }
    async function fetchComments(pid) {
      const hit = COMMENTS_CACHE.get(String(pid));
      if (hit && Date.now() - hit.ts < COMMENTS_TTL) return hit.arr;
      try {
        const r = await fetch(chatUrl(pid), { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (!r.ok) return null;
        const j = await r.json();
        const arr = Array.isArray(j) ? j : (j.data || j.comments || []);
        rememberComments(pid, arr);
        return arr;
      } catch (_) { return null; }
    }
    const commentsToText = (arr) => arr.map((c) => (typeof c === 'string' ? c : (c.body || c.comment || c.text || ''))).join('\n');

    const buildTag = (o) => `[zaplog v1 pl=${o.picklistId} from=${o.from.id || 0} to=${o.to.id || 0} by=${o.by.id || 0} ts=${o.ts} src=${o.src}]`;
    function parseTags(html) {
      const out = [];
      let m;
      TAG_RE.lastIndex = 0;
      while ((m = TAG_RE.exec(html)) !== null) {
        const o = {};
        for (const kv of m[1].trim().split(/\s+/)) { const i = kv.indexOf('='); if (i > 0) o[kv.slice(0, i)] = kv.slice(i + 1); }
        if (o.from) out.push({ from: o.from, to: o.to, by: o.by, ts: parseInt(o.ts, 10) || 0, src: o.src });
      }
      return out.sort((a, b) => a.ts - b.ts);
    }
    async function readTags(pid) {
      const hit = COMMENTS_CACHE.get(String(pid));
      if (hit && Date.now() - hit.ts < COMMENTS_TTL) return parseTags(commentsToText(hit.arr));
      if (String(picklistPageId()) === String(pid)) {
        const local = parseTags(document.documentElement.innerHTML);
        if (local.length) return local;
      }
      const arr = await fetchComments(pid);
      if (arr !== null) return parseTags(commentsToText(arr));
      try { const r = await fetch('/picklists/' + pid, { credentials: 'same-origin' }); if (r.ok) return parseTags(await r.text()); } catch (_) {}
      return [];
    }
    async function fetchAssignee(pid) {
      try {
        const r = await fetch('/api/v1/picklists/' + pid, { headers: { Accept: 'application/json' }, credentials: 'same-origin' });
        if (r.ok) {
          const d = (await r.json());
          const x = d.data || d;
          const id = x.assigned_to_iduser ?? x.iduser_assigned ?? x.iduser ?? null;
          return { id: id == null ? null : String(id), ref: x.picklistid || null };
        }
      } catch (_) {}
      return { id: null, ref: null };
    }
    async function resolveOriginal(pid, currentId) {
      const tags = await readTags(pid);
      let cur = currentId ? String(currentId) : null;
      if (!tags.length) return { id: cur, via: cur ? 'toewijzing' : 'geen' };
      let idx = tags.length - 1, hops = 0;
      while (cur && idx >= 0 && hops < 25) {
        let found = -1;
        for (let i = idx; i >= 0; i--) if (String(tags[i].to) === cur) { found = i; break; }
        if (found < 0) break;
        cur = String(tags[found].from);
        idx = found - 1;
        hops++;
      }
      if (!cur || cur === '0' || isProxy(cur)) {
        const first = tags.find((t) => t.from && t.from !== '0' && !isProxy(t.from));
        if (first) return { id: first.from, via: 'opmerkingen' };
      }
      return { id: cur, via: hops ? 'opmerkingen' : (cur ? 'toewijzing' : 'geen') };
    }
    function chatMessage(o) {
      const lines = ['Toewijzing: ' + nameFor(o.from.id) + ' -> ' + nameFor(o.to.id)];
      if (C.includeMissing && o.missing && o.missing.length) {
        lines.push('Ontbrekend: ' + o.missing.length + ' regel(s)');
        for (const m of o.missing.slice(0, 15)) lines.push('  - ' + m.loc + ' : ' + m.name + (m.qty > 1 ? ' [' + m.qty + 'x]' : ''));
        if (o.missing.length > 15) lines.push('  - ... +' + (o.missing.length - 15) + ' meer');
      }
      lines.push(buildTag(o));
      return lines.join('\n');
    }

    // ---------- overview (Ctrl+Alt+Z) ----------
    const startOfDay = () => { const x = new Date(); x.setHours(0, 0, 0, 0); return x.getTime(); };
    const startOfWeek = () => { const x = new Date(); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); x.setHours(0, 0, 0, 0); return x.getTime(); };
    const hhmm = (ts) => new Date(ts).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    const dayLabel = (ts) => new Date(ts).toLocaleDateString('nl-NL', { weekday: 'short', day: '2-digit', month: '2-digit' });
    function groupByPerson(events) {
      const map = new Map();
      for (const ev of events) {
        const key = ev.from.id ? 'id:' + ev.from.id : 'nm:' + (ev.from.name || 'onbekend');
        if (!map.has(key)) map.set(key, { id: ev.from.id, name: ev.from.name || nameFor(ev.from.id), count: 0, lines: 0, events: [] });
        const g = map.get(key);
        g.count++; g.lines += (ev.missing || []).length; g.events.push(ev);
      }
      return [...map.values()].sort((a, b) => b.count - a.count || b.lines - a.lines);
    }
    function injectStyle() {
      addStyle('zaplog-style', `
#zaplog-ov{position:fixed;inset:0;z-index:2147483647;background:rgba(10,11,14,.62);display:flex;align-items:center;justify-content:center;font-family:Arial,Helvetica,sans-serif}
#zaplog-ov *{box-sizing:border-box}
#zaplog-card{width:min(760px,94vw);max-height:88vh;background:#191b21;color:#e9eaee;border-radius:12px;box-shadow:0 18px 60px rgba(0,0,0,.55);display:flex;flex-direction:column;overflow:hidden}
#zaplog-card h2{margin:0;font-size:16px;font-weight:700}
.zl-head{display:flex;align-items:center;gap:12px;padding:14px 18px;background:#20232b;border-bottom:1px solid #2c303a}
.zl-head .zl-sub{font-size:11px;color:#8d93a3}
.zl-x{margin-left:auto;background:none;border:0;color:#8d93a3;font-size:22px;line-height:1;cursor:pointer;padding:0 4px}
.zl-tabs{display:flex;gap:6px;padding:10px 18px 0}
.zl-tab{background:#23262f;border:1px solid #2c303a;color:#aeb4c2;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:700;cursor:pointer}
.zl-tab.on{background:#6f42c1;border-color:#6f42c1;color:#fff}
.zl-body{padding:12px 18px 6px;overflow:auto;flex:1}
.zl-row{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:8px;cursor:pointer}
.zl-row:hover{background:#22252e}
.zl-cnt{min-width:46px;font-size:15px;font-weight:800;color:#c7a6ff}
.zl-nm{flex:1;font-size:13px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.zl-meta{font-size:11px;color:#8d93a3;white-space:nowrap}
.zl-bar{height:4px;border-radius:3px;background:#6f42c1;min-width:3px}
.zl-barwrap{width:120px;background:#2a2e38;border-radius:3px;overflow:hidden}
.zl-det{display:none;padding:2px 10px 12px 56px;font-size:12px;color:#c3c8d4}
.zl-det.on{display:block}
.zl-pl{margin:8px 0 0;padding:8px 10px;background:#20232b;border-left:3px solid #6f42c1;border-radius:0 6px 6px 0}
.zl-pl a{color:#c7a6ff;text-decoration:none;font-weight:700}
.zl-it{margin:3px 0 0 2px;color:#9aa1b1}
.zl-it b{color:#ff8b8b}
.zl-empty{padding:28px 10px;text-align:center;color:#8d93a3;font-size:13px}
.zl-foot{display:flex;align-items:center;gap:10px;padding:10px 18px;background:#20232b;border-top:1px solid #2c303a;font-size:11px;color:#8d93a3}
.zl-btn{background:#2a2e38;border:1px solid #343945;color:#c3c8d4;border-radius:6px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer}
.zl-btn:hover{background:#333846;color:#fff}
.zl-btn.warn:hover{background:#7a2230;border-color:#7a2230;color:#fff}`);
    }
    function renderOverview(range) {
      const body = document.getElementById('zaplog-body');
      if (!body) return;
      const from = range === 'day' ? startOfDay() : range === 'week' ? startOfWeek() : Date.now() - 7 * DAY;
      const events = loadEvents().filter((e) => e.ts >= from);
      const groups = groupByPerson(events);
      if (!groups.length) {
        body.innerHTML = '<div class="zl-empty">Nog niks gelogd in deze periode.</div>';
      } else {
        const max = groups[0].count;
        body.innerHTML = groups.map((g, i) => {
          const det = g.events.slice().sort((a, b) => b.ts - a.ts).map((ev) => {
            const items = (ev.missing || []).length
              ? ev.missing.map((m) => `<div class="zl-it">${escHtml(m.loc)} : ${escHtml(m.name)}${m.qty > 1 ? ' <b>[' + m.qty + 'x]</b>' : ''}</div>`).join('')
              : '<div class="zl-it">geen regels vastgelegd</div>';
            return `<div class="zl-pl"><a href="/picklists/${escHtml(ev.picklistId)}" target="_blank">#${escHtml(ev.picklistRef || ev.picklistId)}</a>
              <span class="zl-meta"> ${escHtml(dayLabel(ev.ts))} ${escHtml(hhmm(ev.ts))} &middot; naar ${escHtml(ev.to.name || nameFor(ev.to.id))} &middot; door ${escHtml(ev.by.name || nameFor(ev.by.id))} &middot; ${escHtml(ev.src)}</span>${items}</div>`;
          }).join('');
          return `<div class="zl-row" data-i="${i}"><div class="zl-cnt">${g.count}x</div><div class="zl-nm">${escHtml(g.name)}</div>
            <div class="zl-barwrap"><div class="zl-bar" style="width:${Math.round(g.count / max * 100)}%"></div></div>
            <div class="zl-meta">${g.lines} regel(s)</div></div><div class="zl-det" data-d="${i}">${det}</div>`;
        }).join('');
        body.querySelectorAll('.zl-row').forEach((r) => r.addEventListener('click', () => body.querySelector(`.zl-det[data-d="${r.dataset.i}"]`)?.classList.toggle('on')));
      }
      const tot = document.getElementById('zaplog-tot');
      if (tot) tot.textContent = `${events.length} picklist(s) · ${groups.length} perso(o)n(en) · ${events.reduce((n, e) => n + (e.missing || []).length, 0)} ontbrekende regels`;
    }
    function closeOverview() { document.getElementById('zaplog-ov')?.remove(); }
    function openOverview() {
      if (document.getElementById('zaplog-ov')) return closeOverview();
      injectStyle();
      loadUsers();
      const me = lsGet(LS.ME, { name: null });
      const wrap = document.createElement('div');
      wrap.id = 'zaplog-ov';
      wrap.innerHTML = `<div id="zaplog-card">
        <div class="zl-head"><h2>ZAP overzicht</h2><span class="zl-sub">wie is er overgenomen &middot; cache ${cacheDays()} dagen</span>${can('settings') ? '<button class="zl-x zl-gear" id="zaplog-gear" title="ZAP settings" style="margin-left:auto;font-size:17px">⚙</button>' : ''}<button class="zl-x" id="zaplog-x"${can('settings') ? ' style="margin-left:0"' : ''}>&times;</button></div>
        <div class="zl-tabs"><button class="zl-tab on" data-r="day">Vandaag</button><button class="zl-tab" data-r="week">Deze week</button><button class="zl-tab" data-r="7d">7 dagen</button></div>
        <div class="zl-body" id="zaplog-body"></div>
        <div class="zl-foot"><span id="zaplog-tot"></span><span style="margin-left:auto"></span><span>ik: <b>${escHtml(me.name || 'onbekend')}</b></span>
          <button class="zl-btn" id="zaplog-me">wijzig</button><button class="zl-btn warn" id="zaplog-clr">wis log</button></div></div>`;
      document.body.appendChild(wrap);
      wrap.addEventListener('click', (e) => { if (e.target === wrap) closeOverview(); });
      wrap.querySelector('#zaplog-x').addEventListener('click', closeOverview);
      wrap.querySelector('#zaplog-gear')?.addEventListener('click', () => { closeOverview(); openToolSettings && openToolSettings({ title: 'ZAP', mods: [{ id: 'zap' }, { id: 'zaplog' }, { id: 'dayson' }] }); });
      wrap.querySelectorAll('.zl-tab').forEach((t) => t.addEventListener('click', () => {
        wrap.querySelectorAll('.zl-tab').forEach((x) => x.classList.remove('on'));
        t.classList.add('on');
        renderOverview(t.dataset.r);
      }));
      wrap.querySelector('#zaplog-me').addEventListener('click', () => { setMeInteractive(); closeOverview(); });
      wrap.querySelector('#zaplog-clr').addEventListener('click', () => {
        if (confirm('Hele log wissen?')) { localStorage.removeItem(LS.LOG); renderOverview(document.querySelector('.zl-tab.on')?.dataset.r || 'day'); }
      });
      renderOverview('day');
    }
    let overviewInstalled = false;
    function installOverview() {
      if (overviewInstalled) return;
      overviewInstalled = true;
      window.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.altKey && e.code === 'KeyZ') { e.preventDefault(); openOverview(); }
        else if (e.ctrlKey && e.altKey && e.code === 'KeyU') { e.preventDefault(); setMeInteractive(); }
        else if (e.key === 'Escape') closeOverview();
      }, true);
    }

    return { toast, addEvents, loadUsers, nameFor, whoAmI, postChat, fetchAssignee, resolveOriginal, chatMessage, installCommentsCache, installOverview };
  })();

  /* =========================================================================
   *  ZAP & PRINT (picklist page)
   * ========================================================================= */
  function zap() {
    const id = picklistPageId();
    if (!id) return;
    const C = CFG.zap;
    const ASSIGN_TO = String(C.assignTo);
    const HOTKEY = String(C.hotkey || 'z').toLowerCase();

    function collectMissing() {
      const missing = [];
      document.querySelectorAll('.picklist-line').forEach((line) => {
        const pickedEl = line.querySelector('.amount-picked');
        const totalEl = line.querySelector('.amount');
        if (!pickedEl || !totalEl) return;
        const picked = parseInt(pickedEl.innerText, 10) || 0;
        const total = parseInt(totalEl.innerText, 10) || 0;
        if (picked >= total) return;
        const loc = line.querySelector('.location-label')?.innerText.trim() || 'No Loc';
        let name = 'Unknown';
        const container = line.querySelector('.stack__item--grow');
        if (container) {
          const clone = container.cloneNode(true);
          clone.querySelectorAll('.stack, .label').forEach((el) => el.remove());
          name = clone.innerText.trim().split('\n')[0];
        }
        missing.push({ loc, name, qty: total - picked });
      });
      return missing;
    }
    const labelFor = (m) => (m.qty > 1 ? ` ${m.loc} : ${m.name} [!! ${m.qty}x !!]` : `${m.loc} : ${m.name}`);

    async function zapPicklist(btn) {
      if (btn && btn.disabled) return;
      const missing = collectMissing();
      if (!missing.length) { ZL.toast('Alles is al gepickt'); return; }
      if (btn) { btn.innerText = '⏳...'; btn.disabled = true; }
      const token = csrf();
      const headers = { 'X-CSRF-TOKEN': token, 'Content-Type': 'application/json', Accept: 'application/json' };
      const pid = parseInt(id, 10);
      try {
        await ZL.loadUsers();
        const [assignee, me] = await Promise.all([ZL.fetchAssignee(id), ZL.whoAmI()]);
        const original = await ZL.resolveOriginal(id, assignee.id);
        const ev = {
          ts: Date.now(), picklistId: String(id), picklistRef: assignee.ref, src: 'zap',
          from: { id: original.id, name: ZL.nameFor(original.id), via: original.via },
          to: { id: ASSIGN_TO, name: ZL.nameFor(ASSIGN_TO) },
          by: { id: me.id, name: me.name }, missing,
        };
        if (btn) btn.innerText = '💬...';
        await ZL.postChat(id, ZL.chatMessage(ev));
        if (btn) btn.innerText = '⏳...';
        await fetch('/picklists/make-urgent', { method: 'POST', headers, body: JSON.stringify({ idpicklists: [pid] }) });
        await fetch('/picklists/batches/unlink', { method: 'POST', headers, body: JSON.stringify({ idpicklist: pid, idpicklists: [pid] }) });
        for (const m of missing) {
          const fd = new FormData();
          fd.append('_token', token);
          fd.append('note', labelFor(m));
          await fetch(`/picklists/${id}/internal-label`, { method: 'POST', headers: { 'X-CSRF-TOKEN': token }, body: fd });
        }
        await fetch(`/api/v1/picklists/${id}/assign`, { method: 'POST', headers, body: JSON.stringify({ iduser: ASSIGN_TO }) });
        ZL.addEvents([ev]);
        ZL.toast(`Overgenomen van ${ev.from.name} · ${missing.length} regel(s)`);
        setTimeout(() => location.reload(), 700);
      } catch (e) {
        console.error(e);
        if (btn) { btn.disabled = false; btn.innerText = 'Error'; }
      }
    }

    function drawButton() {
      if (document.getElementById('zap-btn')) return true;
      const ac = document.querySelector('.header-actions');
      if (!ac) return false;
      const btn = document.createElement('button');
      btn.id = 'zap-btn';
      btn.className = 'btn';
      btn.setAttribute('style', 'background:#6f42c1!important;color:#fff!important;margin-left:10px;font-weight:bold;border:none;padding:6px 16px;cursor:pointer;');
      btn.innerHTML = ' ZAP';
      btn.onclick = (e) => { e.preventDefault(); zapPicklist(btn); };
      ac.appendChild(btn);
      return true;
    }

    function hint() {
      if (!C.showHint || document.getElementById('picqer-zap-indicator')) return;
      const el = document.createElement('div');
      el.id = 'picqer-zap-indicator';
      el.innerHTML = `<div style="position:fixed;bottom:70px;left:20px;background:#6f42c1;color:#fff;padding:10px 15px;border-radius:5px;font-family:Arial,sans-serif;font-size:14px;font-weight:bold;z-index:9999;box-shadow:0 2px 10px rgba(0,0,0,.3);cursor:pointer;user-select:none;line-height:1.4;">
        Druk <kbd style="background:#333;padding:2px 6px;border-radius:3px;font-family:monospace;">${escHtml(HOTKEY.toUpperCase())}</kbd> om te zappen
        <div style="font-weight:400;font-size:11px;opacity:.85;margin-top:3px;">Ctrl+Alt+Z = overzicht</div></div>`;
      el.addEventListener('click', () => el.remove());
      document.body.appendChild(el);
    }

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey || isTyping(e)) return;
      if (document.getElementById('zaplog-ov') || document.getElementById('pqs-ov') || document.getElementById('ca-ov')) return;
      if (e.key.toLowerCase() === HOTKEY) loneKey(e, () => zapPicklist(document.getElementById('zap-btn')));
    });
    setTimeout(hint, 1000);
    ZL.loadUsers();
    if (!drawButton()) { let n = 0; const iv = setInterval(() => { if (drawButton() || ++n > 30) clearInterval(iv); }, 500); }
  }

  /* =========================================================================
   *  BATCHES PER PERSON (shift leaders · Ctrl+Alt+P, or 👥 in the batch study): pick a time frame → who did the most batches
   *  (open + completed), click a name → all their batches with the details. Read only.
   * ========================================================================= */
  function peopleReport() {
    if (window.__pqPP) return; window.__pqPP = true;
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


    // looks like Picqer: its own card / btn / picqer-table / form-control classes, only the popup frame is ours
    const PPCSS = `
      #pq-pp{position:fixed;inset:0;z-index:100003;background:rgba(15,23,42,.35);display:flex;align-items:flex-start;justify-content:center;padding:5vh 16px;overflow:auto}
      #pq-pp > .card{width:1100px;max-width:100%;margin:0}
      #pq-pp .pp-form{display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end}
      #pq-pp .pp-form label{display:flex;flex-direction:column;gap:4px;font-weight:500;margin:0}
      #pq-pp .pp-form .form-control{width:auto;min-width:120px}
      #pq-pp .pp-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:4px 0 12px}
      #pq-pp .pp-stat{border:1px solid var(--color-border,#e5e7eb);border-radius:8px;padding:8px 12px}
      #pq-pp .pp-stat small{display:block;color:#6b7280} #pq-pp .pp-stat b{font-size:18px;font-variant-numeric:tabular-nums}
      #pq-pp .pp-scroll{max-height:60vh;overflow:auto}
      #pq-pp table td,#pq-pp table th{white-space:nowrap} #pq-pp .n{text-align:right;font-variant-numeric:tabular-nums}
      #pq-pp tr[data-who]{cursor:pointer} #pq-pp tr[data-who]:hover td{background:rgba(37,99,235,.06)}
      #pq-pp th[data-ps]{cursor:pointer}
      #pq-pp .pp-bar{height:4px;border-radius:2px;background:#dbeafe;overflow:hidden;margin-top:8px} #pq-pp .pp-bar i{display:block;height:100%;background:#2563eb;transition:width .3s}`;
    const pad = (n) => String(n).padStart(2, '0');
    const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    const PP = { date: today(), from: '18:00', to: '21:00', by: 'made', rows: null, who: null, busy: false, log: '', sort: 'batches', got: 0, total: 0 };
    const frame = () => { const a = Date.parse(`${PP.date}T${PP.from}`); let b = Date.parse(`${PP.date}T${PP.to}`) + 59999; if (b < a) b += 86400000; return [a, b]; };
    const personOf = (b) => { const x = b.assigned_to; return x && typeof x === 'object' ? x.full_name || x.name || x.username || '' : ''; };
    function quickRow(b) { // straight from the list: shows at once, the details (stops, walking) come in after
      const c = ts(b.created_at), d = ts(b.completed_at);
      return { id: String(b.idpicklist_batch), nr: String(b.picklist_batchid || b.idpicklist_batch), title: titleOf(b), status: b.status, created: c, done: d,
        dur: isFinite(c) && isFinite(d) && d > c ? (d - c) / 1000 : null, picklists: +b.total_picklists || 0, units: +b.total_products || 0,
        skus: null, stops: null, aisles: null, sections: null, effort: null, who: personOf(b), quick: true };
    }
    async function runPeople() {
      if (PP.busy) return;
      PP.busy = true; PP.rows = []; PP.who = null; PP.got = 0; PP.total = 0;
      const [A, B] = frame();
      const found = [];
      try {
        // 1) the list, newest first · "made": stop at the first page that starts before the frame · "done": 1 day slack
        for (let page = 0; page < 60; page++) {
          const list = await get(`/picklists/batches?offset=${page * 100}`);
          for (const b of list) {
            if (/cancel/i.test(String(b.status))) continue;
            const t = PP.by === 'made' ? ts(b.created_at) : ts(b.completed_at);
            if (isFinite(t) && t >= A && t <= B) found.push(b);
          }
          const last = ts((list[list.length - 1] || {}).created_at);
          PP.rows = found.map(quickRow); PP.log = `batches zoeken · ${found.length} gevonden`; ppRender();
          if (list.length < 100 || (isFinite(last) && last < (PP.by === 'made' ? A : A - 86400000))) break;
        }
        // 2) the details, 4 at a time (Picqer allows that; a 429 waits and tries again)
        PP.total = found.length;
        let next = 0;
        const worker = async () => {
          while (next < found.length) {
            const k = next++, b = found[k];
            try { const d = await get(`/picklists/batches/${b.idpicklist_batch}`); const r = analyse(b, d); r.who = personOf(d) || personOf(b); PP.rows[k] = r; } catch (e) { console.warn('[per person]', e); }
            PP.got++; PP.log = `details ${PP.got}/${PP.total}…`;
            if (PP.got % 3 === 0 || PP.got === PP.total) ppRender();
          }
        };
        await Promise.all([worker(), worker(), worker(), worker()]);
        PP.log = `${PP.rows.length} batches (open + klaar) · ${PP.date} ${PP.from}–${PP.to} · ${PP.by === 'made' ? 'gemaakt' : 'klaar'} in dit tijdvak`;
      } catch (e) { PP.log = `Gestopt: ${e.message}`; }
      PP.busy = false; ppRender();
    }
    const fmt = (x, d = 0) => (x == null ? '<span class="text-muted">…</span>' : nl(x, d));
    function peopleHtml() {
      const R = (PP.rows || []).filter(Boolean);
      const by = new Map();
      for (const r of R) { const k = r.who || '(niemand)'; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
      const sum = (L, k) => (L.some((r) => r[k] == null) ? null : L.reduce((a, r) => a + (+r[k] || 0), 0));
      const med = (L) => { const d = L.map((r) => r.dur).filter((x) => x != null).sort((a, b) => a - b); return d.length ? d[Math.floor(d.length / 2)] : null; };
      const people = [...by.entries()].map(([who, L]) => ({ who, L, batches: L.length, done: L.filter((r) => r.status === 'completed').length, picklists: sum(L, 'picklists'), units: sum(L, 'units'), stops: sum(L, 'stops'), effort: sum(L, 'effort'), med: med(L) }))
        .sort((a, b) => (b[PP.sort] || 0) - (a[PP.sort] || 0) || (b.units || 0) - (a.units || 0));
      const form = `<div class="pp-form">
          <label>Dag<input class="form-control" type="date" data-p="date" value="${esc(PP.date)}"></label>
          <label>Van<input class="form-control" type="time" data-p="from" value="${esc(PP.from)}"></label>
          <label>Tot<input class="form-control" type="time" data-p="to" value="${esc(PP.to)}"></label>
          <label>Tel batches die<select class="form-control" data-p="by"><option value="made"${PP.by === 'made' ? ' selected' : ''}>gemaakt zijn</option><option value="done"${PP.by === 'done' ? ' selected' : ''}>klaar zijn</option></select></label>
          <button type="button" class="btn btn-primary" data-a="prun"${PP.busy ? ' disabled' : ''}>${PP.busy ? 'Bezig…' : 'Laden'}</button></div>
        <p class="text-muted" style="margin:8px 0 0">${esc(PP.log || 'Kies een tijdvak en druk op Laden. Alle batches, open en klaar.')}</p>
        ${PP.busy && PP.total ? `<div class="pp-bar"><i style="width:${Math.round((PP.got / PP.total) * 100)}%"></i></div>` : ''}`;
      if (!PP.rows) return `<div class="card-section">${form}</div>`;
      if (PP.who != null) {
        const P2 = people.find((p) => p.who === PP.who);
        if (!P2) { PP.who = null; return peopleHtml(); }
        const L = P2.L.slice().sort((a, b) => a.created - b.created);
        const hm = (t) => (isFinite(t) ? new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '');
        return `<div class="card-section">${form}</div><div class="card-section">
          <p><button type="button" class="btn btn-default btn-sm" data-a="pback">‹ Terug</button> <b style="margin-left:8px;font-size:16px">${esc(P2.who)}</b></p>
          <div class="pp-stats"><div class="pp-stat"><small>Batches (klaar)</small><b>${P2.batches} (${P2.done})</b></div><div class="pp-stat"><small>Picklijsten</small><b>${fmt(P2.picklists)}</b></div><div class="pp-stat"><small>Stuks</small><b>${fmt(P2.units)}</b></div>
          <div class="pp-stat"><small>Stops</small><b>${fmt(P2.stops)}</b></div><div class="pp-stat"><small>Loopscore</small><b>${fmt(P2.effort)}</b></div><div class="pp-stat"><small>Gemaakt → klaar (mediaan)</small><b>${mmss(P2.med)}</b></div></div>
          <div class="pp-scroll"><table class="picqer-table"><thead><tr><th>Batch</th><th>Naam</th><th>Gemaakt</th><th>Klaar</th><th class="n">Gemaakt→klaar</th><th class="n">Picklijsten</th><th class="n">Stuks</th><th class="n">SKUs</th><th class="n">Stops</th><th class="n">Gangen</th><th class="n">Secties</th><th class="n">Loopscore</th><th>Status</th></tr></thead><tbody>
          ${L.map((r) => `<tr><td><a href="/picklists/batches/${esc(r.id)}" target="_blank">${esc(r.nr)}</a></td><td>${esc(r.title || '–')}</td><td>${hm(r.created)}</td><td>${hm(r.done) || '<span class="text-muted">open</span>'}</td><td class="n">${mmss(r.dur)}</td><td class="n">${fmt(r.picklists)}</td><td class="n">${fmt(r.units)}</td><td class="n">${fmt(r.skus)}</td><td class="n">${fmt(r.stops)}</td><td class="n">${fmt(r.aisles)}</td><td class="n">${fmt(r.sections)}</td><td class="n">${fmt(r.effort)}</td><td>${r.status === 'completed' ? '<span class="label label-success">klaar</span>' : '<span class="label label-default">open</span>'}</td></tr>`).join('')}</tbody></table></div>
          <p class="text-muted" style="margin-top:8px">Gemaakt → klaar = hoe lang de batch openstond, inclusief wachten en pauzes, geen echte picktijd.</p></div>`;
      }
      const sth = (k, t) => `<th class="n" data-ps="${k}">${t}${PP.sort === k ? ' ▼' : ''}</th>`;
      return `<div class="card-section">${form}</div><div class="card-section"><div class="pp-scroll"><table class="picqer-table"><thead><tr><th class="n">#</th><th>Medewerker</th>${sth('batches', 'Batches')}${sth('done', 'Klaar')}${sth('picklists', 'Picklijsten')}${sth('units', 'Stuks')}${sth('stops', 'Stops')}${sth('effort', 'Loopscore')}<th class="n">Gemaakt→klaar</th></tr></thead><tbody>
        ${people.map((p, i) => `<tr data-who="${esc(p.who)}"><td class="n">${i + 1}</td><td><a href="#" onclick="return false">${esc(p.who)}</a></td><td class="n"><b>${p.batches}</b></td><td class="n">${p.done}</td><td class="n">${fmt(p.picklists)}</td><td class="n">${fmt(p.units)}</td><td class="n">${fmt(p.stops)}</td><td class="n">${fmt(p.effort)}</td><td class="n">${mmss(p.med)}</td></tr>`).join('') || `<tr><td colspan="9" class="text-muted">${PP.busy ? 'laden…' : 'geen batches in dit tijdvak'}</td></tr>`}</tbody></table></div></div>`;
    }
    function ppOpen() {
      if (document.getElementById('pq-pp')) return;
      if (!document.getElementById('pq-pp-css')) { const s2 = document.createElement('style'); s2.id = 'pq-pp-css'; s2.textContent = PPCSS; document.head.appendChild(s2); }
      const ov = document.createElement('div'); ov.id = 'pq-pp';
      ov.innerHTML = '<div class="card"></div>';
      ov.addEventListener('click', (e) => { if (e.target === ov) ov.remove(); });
      document.body.appendChild(ov);
      ppRender();
    }
    function ppRender() {
      const el = document.querySelector('#pq-pp > .card'); if (!el) return;
      el.innerHTML = `<div class="card-header"><h2 class="card-heading">Batches per medewerker</h2><div class="card-heading-controls"><button type="button" class="btn btn-default btn-sm" data-a="x">Sluiten</button></div></div>${peopleHtml()}`;
    }
    document.addEventListener('click', (e) => {
      const root = e.target.closest('#pq-pp'); if (!root) return;
      const a = e.target.closest('[data-a]')?.dataset.a;
      const ps = e.target.closest('[data-ps]')?.dataset.ps; if (ps) { PP.sort = ps; ppRender(); return; }
      const wh = e.target.closest('[data-who]'); if (wh) { e.preventDefault(); PP.who = wh.dataset.who; ppRender(); return; }
      if (a === 'x') root.remove();
      if (a === 'pback') { PP.who = null; ppRender(); }
      if (a === 'prun') { root.querySelectorAll('[data-p]').forEach((x) => { PP[x.dataset.p] = x.value; }); runPeople(); }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('pq-pp')) { document.getElementById('pq-pp').remove(); return; }
      if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === 'KeyL') { e.preventDefault(); ppOpen(); }
    });
    window.__pqPPOpen = ppOpen;
  }

  /* =========================================================================
   *  MANCO (picklist page): per line that is not fully picked, book the missing amount off its location
   *  POST /api/v1/products/{id}/stock/{warehouse}  {type:'manual', change:-N, reason:'manco', idlocation}
   * ========================================================================= */
  function manco() {
    const plId = picklistPageId();
    if (!plId) return;
    const LS_MC = 'pq_manco_done'; // picklist|line -> booked, so a reload can not book it twice
    addStyle('pq-manco-style', `
      .pq-manco{margin-left:8px;padding:1px 8px;border:1px solid #fca5a5;border-radius:6px;background:#fff;color:#b91c1c;font:600 12px system-ui,sans-serif;line-height:20px;cursor:pointer;vertical-align:middle}
      .pq-manco:hover{background:#fef2f2} .pq-manco[disabled]{cursor:default;opacity:1}
      .pq-manco.ok{border-color:#86efac;color:#166534;background:#f0fdf4}`);
    let wh = null;
    const warehouse = async () => {
      if (wh) return wh;
      const r = await fetch(`/api/v1/picklists/${plId}`, { credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' } });
      if (!r.ok) throw new Error(`picklist ${r.status}`);
      wh = (await r.json()).idwarehouse;
      if (!wh) throw new Error('no warehouse on the picklist');
      return wh;
    };
    const done = () => lsGet(LS_MC, {}) || {};
    function draw() {
      document.querySelectorAll('.picklist-line').forEach((line) => {
        const pk = line.querySelector('.amount-picked'), tt = line.querySelector('.amount'), loc = line.querySelector('a.location-label');
        const prod = line.querySelector('a[href*="/products/"]');
        if (!pk || !tt || !loc || !prod) return;
        const key = `${plId}|${line.dataset.idpicklistProduct || prod.textContent.trim()}|${(loc.getAttribute('href').match(/locations\/(\d+)/) || [])[1]}`;
        const missing = (+(tt.dataset.amount ?? tt.textContent) || 0) - (+(pk.dataset.amount ?? pk.textContent) || 0);
        let b = line.querySelector('.pq-manco');
        const booked = done()[key];
        if (!booked && missing <= 0) { b?.remove(); return; }
        if (!b) { b = document.createElement('button'); b.type = 'button'; b.className = 'pq-manco'; loc.parentNode.appendChild(b); }
        if (booked) { b.className = 'pq-manco ok'; b.disabled = true; b.textContent = `−${booked} manco geboekt`; return; }
        if (b.dataset.busy) return;
        b.textContent = `Manco −${missing}`;
        b.onclick = (e) => { e.preventDefault(); e.stopPropagation(); book(line, b, key, missing, prod, loc); };
      });
    }
    async function book(line, b, key, n, prod, loc) {
      const pid = (prod.getAttribute('href').match(/products\/(\d+)/) || [])[1];
      const idloc = (loc.getAttribute('href').match(/locations\/(\d+)/) || [])[1];
      const name = (line.querySelector('.picklist-product-list__item__label')?.parentNode?.parentNode?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80);
      if (!pid || !idloc) return alert('Manco: product or location not found on the page');
      if (done()[key]) return draw();
      if (!confirm(`Manco boeken?\n\n−${n} × ${prod.textContent.trim()}\n${name}\nLocatie ${loc.textContent.trim()}\n\nDe voorraad gaat echt ${n} omlaag.`)) return;
      b.dataset.busy = '1'; b.disabled = true; b.textContent = 'Bezig…';
      try {
        const w = await warehouse();
        const r = await fetch(`/api/v1/products/${pid}/stock/${w}`, { method: 'POST', credentials: 'same-origin',
          headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
          body: JSON.stringify({ type: 'manual', change: -n, reason: 'manco', idlocation: +idloc }) });
        if (!r.ok) throw new Error(`Picqer ${r.status} ${(await r.text()).slice(0, 160)}`);
        const all = done(); all[key] = n;
        const ks = Object.keys(all); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach((k) => delete all[k]);
        lsSet(LS_MC, all);
        console.log('[pq-suite] manco', { picklist: plId, product: pid, location: idloc, change: -n });
      } catch (e) {
        alert(`Manco niet geboekt: ${e.message}`);
        b.disabled = false;
      }
      delete b.dataset.busy;
      draw();
    }
    draw();
    setInterval(() => { if (!document.hidden) draw(); }, 1500); // amounts change when someone picks
  }

  /* =========================================================================
   *  DAYSON: move open picklists to the DAYSON account (log + chat + out of the batch + assign)
   *  Used by "DAYSON alle blauwe" on the batches list. The batch page has "Picklijsten vrijmaken" now (WIP).
   * ========================================================================= */
  async function daysonMove(ids, progress) {
    const C = CFG.dayson, ASSIGN_TO = String(C.assignTo);
    const headers = { 'X-CSRF-TOKEN': csrf(), 'Content-Type': 'application/json', Accept: 'application/json' };
    await ZL.loadUsers();
    const me = await ZL.whoAmI();
    let done = 0, i = 0;
    const info = new Array(ids.length);
    await Promise.all(Array.from({ length: Math.min(Math.max(1, +C.concurrency || 5), ids.length) }, async () => {
      while (i < ids.length) {
        const k = i++, pid = ids[k];
        const a = await ZL.fetchAssignee(pid);
        const original = await ZL.resolveOriginal(pid, a.id);
        progress && progress(`opzoeken ${++done}/${ids.length}`);
        info[k] = { pid, current: a.id, ref: a.ref, original };
      }
    }));
    const todo = C.skipIfAlready ? info.filter((x) => String(x.current) !== ASSIGN_TO) : info;
    const events = [];
    for (let k = 0; k < todo.length; k++) {
      const x = todo[k];
      progress && progress(`${k + 1}/${todo.length}`);
      const ev = {
        ts: Date.now(), picklistId: String(x.pid), picklistRef: x.ref, src: 'batch',
        from: { id: x.original.id, name: ZL.nameFor(x.original.id), via: x.original.via },
        to: { id: ASSIGN_TO, name: ZL.nameFor(ASSIGN_TO) },
        by: { id: me.id, name: me.name }, missing: [],
      };
      await ZL.postChat(x.pid, ZL.chatMessage(ev));
      const pid = parseInt(x.pid, 10);
      await fetch('/picklists/batches/unlink', { method: 'POST', headers, body: JSON.stringify({ idpicklist: pid, idpicklists: [pid] }) });
      await fetch(`/api/v1/picklists/${x.pid}/assign`, { method: 'POST', headers, body: JSON.stringify({ iduser: ASSIGN_TO }) });
      events.push(ev);
    }
    if (events.length) ZL.addEvents(events);
    return { moved: events.length, skipped: info.length - todo.length };
  }

  function pqPopup(title, text) {
    document.getElementById('pq-popup')?.remove();
    addStyle('pq-popup-st', `#pq-popup{position:fixed;inset:0;z-index:2147483600;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center}
      #pq-popup .bx{background:#fff;color:#0f172a;border-radius:14px;padding:22px 24px;min-width:280px;max-width:90vw;box-shadow:0 20px 50px rgba(0,0,0,.3);font:14px/1.45 system-ui,sans-serif;text-align:center}
      #pq-popup h3{margin:0 0 8px;font-size:17px} #pq-popup p{margin:0 0 16px;color:#475569}
      #pq-popup button{background:#2563eb;color:#fff;border:0;border-radius:8px;padding:7px 18px;font-weight:700;cursor:pointer}
      html.pq-dark #pq-popup .bx{background:#161a24;color:#e2e8f0} html.pq-dark #pq-popup p{color:#94a3b8}`);
    const o = document.createElement('div');
    o.id = 'pq-popup';
    o.innerHTML = `<div class="bx"><h3>${escHtml(title)}</h3><p>${escHtml(text)}</p><button>OK</button></div>`;
    o.addEventListener('click', (e) => { if (e.target === o || e.target.tagName === 'BUTTON') o.remove(); });
    document.body.appendChild(o);
  }

  /* =========================================================================
   *  DAYSON (batch detail page): picked tags + "Picklijsten vrijmaken"
   * ========================================================================= */
  function dayson() {
    if (!/^\/picklists\/batches\/\d+\/?$/.test(PATH)) return;
    const C = CFG.dayson;

    // green tag on every picklist that is (partly) picked at the table but not closed
    const BATCH_ID = (PATH.match(/^\/picklists\/batches\/(\d+)/) || [])[1];
    let pickState = null;
    addStyle('pq-picked-style', `.pq-picked-tag{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#dcfce7;color:#15803d;border:1px solid #86efac;font-size:11px;font-weight:700;white-space:nowrap;vertical-align:middle}
      .pq-picked-tag.full{background:#28a745;color:#fff;border-color:#28a745}`);
    const rowId = (tr) => tr.querySelector('[data-idpicklist]')?.getAttribute('data-idpicklist')
      || ((tr.querySelector('a[href*="/picklists/"]')?.getAttribute('href') || '').match(/\/picklists\/(\d+)/) || [])[1];
    function paintPicked() {
      if (!pickState || C.pickedTags === false) return;
      document.querySelectorAll('.batch-picklists-table tbody tr').forEach((tr) => {
        const e = pickState.get(String(rowId(tr) || ''));
        const show = e && !e.closed && e.total > 0 && e.picked > 0 && (C.pickedOnlyPartial === false || e.picked < e.total);
        const want = show ? `${e.picked}/${e.total} gepickt` : '';
        let tag = tr.querySelector('.pq-picked-tag');
        if (!want) { if (tag) tag.remove(); return; }
        if (!tag) {
          tag = document.createElement('span');
          tag.className = 'pq-picked-tag';
          tag.title = 'Gepickt maar nog niet gesloten';
          const alias = tr.querySelector('.picklist-alias');
          if (alias) alias.after(tag); else tr.firstElementChild?.appendChild(tag);
        }
        if (tag.textContent !== want) tag.textContent = want;
        tag.classList.toggle('full', e.picked >= e.total);
      });
    }
    async function loadPicked() {
      if (!BATCH_ID || C.pickedTags === false || document.hidden) return;
      try { pickState = await batchPickState(BATCH_ID); paintPicked(); } catch (_) {}
    }
    loadPicked();
    setInterval(loadPicked, 20000);
    setInterval(paintPicked, 1500);

    // Picklijsten vrijmaken: Picqer has no "unlink container" call, but a container holds one picklist.
    // So every container of this batch gets linked to an old closed picklist → the open picklists are free (unbound).
    const PARK_PL = 192326207;
    async function freeAll(btn) {
      if (!BATCH_ID || btn.disabled) return;
      const H = { 'X-CSRF-TOKEN': csrf(), 'Content-Type': 'application/json', Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
      const api = async (m, u, body) => { const r = await fetch(u, { method: m, credentials: 'same-origin', headers: H, body: body ? JSON.stringify(body) : undefined }); if (!r.ok) throw new Error(`${m} ${u} → ${r.status}`); return r.status === 204 ? null : r.json().catch(() => null); };
      const label = btn.textContent;
      btn.disabled = true; btn.textContent = '⏳ opzoeken';
      try {
        const b = await batchJson(BATCH_ID, 0);
        const live = (b && b.picklists || []).filter((p) => p.status !== 'closed' && p.status !== 'cancelled');
        // which container is on which picklist (ask Picqer per picklist, 6 at a time)
        const found = [];
        for (let k = 0; k < live.length; k += 6) {
          const got = await Promise.all(live.slice(k, k + 6).map((p) => api('GET', `/api/v1/picking-containers?idpicklist=${p.idpicklist}`).catch(() => null)));
          got.forEach((list, j) => (Array.isArray(list) ? list : []).forEach((c) => { if (c && c.idpicking_container) found.push({ c: c.idpicking_container, name: c.name, pl: live[k + j] }); }));
          btn.textContent = `⏳ opzoeken ${Math.min(k + 6, live.length)}/${live.length}`;
        }
        if (!found.length) { ZL.toast('Geen containers gekoppeld aan open picklists in deze batch'); return; }
        const picked = new Set(found.filter((x) => (+x.pl.total_collected || 0) > 0).map((x) => x.pl.idpicklist)).size;
        const warn = picked ? `\n\nLet op: ${picked} daarvan ${picked > 1 ? 'zijn' : 'is'} al (deels) gepickt.` : '';
        if (!confirm(`${found.length} container(s) loskoppelen van ${new Set(found.map((x) => x.pl.idpicklist)).size} open picklist(s) in deze batch?\n\nDe picklists worden daarna weer vrij (niet gebonden).${warn}`)) return;
        let ok = 0, bad = 0;
        for (let k = 0; k < found.length; k++) {
          btn.textContent = `⏳ vrijmaken ${k + 1}/${found.length}`;
          try { await api('POST', `/api/v1/picking-containers/${found[k].c}/link`, { idpicklist: PARK_PL }); ok++; } catch (e) { console.warn('[vrijmaken]', e); bad++; }
        }
        ZL.toast(`${ok} container(s) losgekoppeld${bad ? ` · ${bad} mislukt` : ''}`);
        btn.textContent = 'Klaar!';
        setTimeout(() => location.reload(), 900);
      } catch (e) {
        console.error(e);
        ZL.toast('Vrijmaken: fout · ' + (e && e.message || e));
      } finally {
        btn.disabled = false;
        if (btn.textContent !== 'Klaar!') btn.textContent = label;
      }
    }
    function drawButton() {
      if (document.getElementById('pq-free-btn')) return true;
      const ac = document.querySelector('.header-actions');
      if (!ac) return false;
      const btn = document.createElement('button');
      btn.id = 'pq-free-btn';
      btn.className = 'btn';
      btn.setAttribute('style', 'background:#FF0034!important;color:#fff!important;margin-left:10px;font-weight:bold;border:none;padding:6px 16px;cursor:pointer;');
      btn.textContent = 'Picklijsten vrijmaken';
      btn.onclick = (e) => { e.preventDefault(); freeAll(btn); };
      ac.appendChild(btn);
      return true;
    }
    if (!drawButton()) { let n = 0; const iv = setInterval(() => { if (drawButton() || ++n > 30) clearInterval(iv); }, 500); }
  }

  /* =========================================================================
   *  DAYSON ALL (batches list): every blue (dayson) batch → its open picklists to DAYSON, with a confirm
   * ========================================================================= */
  function daysonAll() {
    if (!/^\/picklists\/batches\/?$/.test(PATH)) return;
    const TH = +CFG.batchOpt.daysonThreshold || 3;
    let busy = false;
    // the blue ones: open batches on the page with 1..threshold open picklists (same rule as the blue border)
    async function findBlue(btn) {
      const ids = [];
      document.querySelectorAll('.picqer-table tbody tr').forEach((row) => {
        const t = row.textContent;
        if (t.includes('Compleet') || t.includes('Geannuleerd') || t.toLowerCase().includes('singles')) return;
        const id = ((row.querySelector('a[href*="/picklists/batches/"]')?.getAttribute('href') || '').match(/\/picklists\/batches\/(\d+)/) || [])[1];
        if (id && !ids.includes(id)) ids.push(id);
      });
      const out = [];
      let n = 0;
      for (let k = 0; k < ids.length; k += 6) {
        const got = await Promise.all(ids.slice(k, k + 6).map((id) => batchJson(id, 20000).catch(() => null)));
        got.forEach((b, j) => {
          if (!b || !Array.isArray(b.picklists)) return;
          const live = b.picklists.filter((p) => p.status !== 'closed' && p.status !== 'cancelled');
          if (live.length > 0 && live.length <= TH) out.push({ id: ids[k + j], nr: b.picklist_batchid || ids[k + j], open: live.map((p) => String(p.idpicklist)), busy: live.filter((p) => (+p.total_collected || 0) > 0).length });
        });
        btn.textContent = `⏳ zoeken ${(n += 6) > ids.length ? ids.length : n}/${ids.length}`;
      }
      return out;
    }
    async function go(btn) {
      if (busy) return;
      busy = true; btn.disabled = true;
      try {
        const blue = await findBlue(btn);
        const pls = blue.reduce((a, b) => a + b.open.length, 0), part = blue.reduce((a, b) => a + b.busy, 0);
        if (!blue.length) { ZL.toast('Geen blauwe (dayson) batches op deze pagina'); return; }
        const warn = part ? `\n\nLet op: ${part} daarvan ${part > 1 ? 'zijn' : 'is'} al (deels) gepickt.` : '';
        if (!confirm(`${blue.length} blauwe batch(es) · ${pls} open picklist(s) overzetten naar ${ZL.nameFor(String(CFG.dayson.assignTo))}?\n\nBatches: ${blue.map((b) => b.nr).join(', ')}${warn}`)) return;
        let moved = 0, skipped = 0;
        for (let k = 0; k < blue.length; k++) {
          const r = await daysonMove(blue[k].open, (p) => { btn.textContent = `⏳ batch ${k + 1}/${blue.length} · ${p}`; });
          moved += r.moved; skipped += r.skipped;
        }
        ZL.toast(`${moved} picklist(s) uit ${blue.length} batch(es) overgezet${skipped ? ` · ${skipped} overgeslagen` : ''}`);
        btn.textContent = 'Klaar!';
        setTimeout(() => location.reload(), 900);
        return;
      } catch (e) {
        console.error(e);
        ZL.toast('DAYSON alle blauwe: fout · ' + (e && e.message || e));
      } finally {
        busy = false; btn.disabled = false;
        if (btn.textContent !== 'Klaar!') btn.textContent = 'DAYSON alle blauwe';
      }
    }
    function drawButton() {
      if (document.getElementById('pq-dayson-all')) return true;
      const ac = document.querySelector('.header-actions') || document.querySelector('.page-heading, h1.page-title, .page-title');
      if (!ac) return false;
      const btn = document.createElement('button');
      btn.id = 'pq-dayson-all';
      btn.className = 'btn';
      btn.title = 'Alle blauwe batches op deze pagina (1 tot ' + TH + ' open picklists): de open picklists naar DAYSON';
      btn.setAttribute('style', 'background:#2563eb!important;color:#fff!important;margin-left:10px;font-weight:bold;border:none;padding:6px 16px;cursor:pointer;');
      btn.textContent = 'DAYSON alle blauwe';
      btn.onclick = (e) => { e.preventDefault(); go(btn); };
      ac.appendChild(btn);
      return true;
    }
    ZL.loadUsers();
    if (!drawButton()) { let n = 0; const iv = setInterval(() => { if (drawButton() || ++n > 30) clearInterval(iv); }, 500); }
    setInterval(drawButton, 3000); // Picqer redraws the header now and then
  }

  /* =========================================================================
   *  COMBO BATCHER (Ctrl+Shift+B)
   * ========================================================================= */
  // ⚙ in the batcher: per tab only what matters there
  const CB_TAB_SETTINGS = {
    single: { title: 'Per combo', mods: [{ id: 'comboBatcher', keys: ['ignoreCodes', 'minGroup', 'skipParked'] }] },
    grouped: { title: 'Grouped batch', mods: [{ id: 'comboBatcher', keys: ['ignoreCodes', 'minGroup', 'flyerOrder', 'skipParked'] }] },
    opt: { title: 'Optimized batches + auto batch', mods: [{ id: 'comboBatcher', keys: ['batchMax', 'highlightTags', 'skipTags', 'skipParked', 'ignoreCodes'] }] },
    iso: { title: 'Isolated', mods: [{ id: 'comboBatcher', keys: ['skipParked'] }] },
  };
  function comboBatcher() {
    const C = CFG.comboBatcher;
    // always your own Picqer login (like before): no shared API key, so no shared rate limit with other PCs
    async function api(method, path, body) {
      const headers = jsonHeaders();
      const r = await fastFetch(location.origin + '/api/v1' + path, { method, credentials: 'same-origin', headers, body: body ? JSON.stringify(body) : undefined });
      const text = await r.text();
      if (!r.ok) {
        const e = new Error(`HTTP ${r.status}: ${text.slice(0, 200)}`);
        e.status = r.status;
        e.rate = r.status === 429;
        throw e;
      }
      return text ? JSON.parse(text) : null;
    }
    buildComboBatcher({
      api,
      store: { get: lsGet, set: lsSet },
      conf: {
        ignoreCodes: C.ignoreCodes,
        minGroup: C.minGroup,
        flyerOrder: C.flyerOrder,
        skipAssignedTo: C.skipParked ? [CFG.shipErr.assignTo, CFG.zap.assignTo, CFG.dayson.assignTo] : [],
        batchMax: C.batchMax,
        highlightTags: C.highlightTags,
        skipTags: C.skipTags,
        openSettings: can('settings') ? (tab) => openToolSettings && openToolSettings(CB_TAB_SETTINGS[tab] || CB_TAB_SETTINGS.single) : null,
        autoWarehouse: CFG.pickStats ? CFG.pickStats.warehouse : '', // auto batch: same warehouse as the picker dashboard
        // auto batch on / off is shared over every PC via the worker (one PC runs it, any PC can see it + turn it off)
        sync: (() => { const u = norm(String((CFG.leaderboard && CFG.leaderboard.url) || '')).replace(/\/+$/, ''); return u ? { url: u, me: () => ({ id: ME.id, name: ME.name }) } : null; })(),
        // batch name, the same call Picqer's own "edit title" makes
        setTitle: async (id, title) => {
          try {
            const r = await fastFetch(`${location.origin}/api/v1/picklists/batches/${id}/title`, { method: 'POST', credentials: 'same-origin',
              headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-CSRF-TOKEN': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
              body: new URLSearchParams({ _method: 'patch', title }).toString() });
            return r.ok;
          } catch (_) { return false; }
        },
      },
    });
  }

  // =====================================================================
  //  COMBO BATCHER CORE (same code in standalone + suite)
  // =====================================================================
  function buildComboBatcher({ api, store, conf }) {
    const IGNORE_CODES = (conf.ignoreCodes || []).map(String);
    const MIN_GROUP = Math.max(2, +conf.minGroup || 2);
    const FLYER_ORDER = (conf.flyerOrder || []).map(String).filter(Boolean);
    const SKIP_USERS = (conf.skipAssignedTo || []).map(String).filter((s) => s && s !== '0');
    const MARKER = '[COMBO CHANGED]';
    const PAGE = 100;
    const setTitle = conf.setTitle || (async () => false);
    const nameBatch = async (id, title) => { if (!(await setTitle(id, title))) log(`⚠ could not name batch ${id} "${title}"`); };
    let isoStop = false; // stop button of the Isolated tab (also checked by pagesFast, which the scan uses)
    const EXACT_MAX = 15; // exact best order up to this many combos per flyer block
    const BATCH_MAX = Math.min(200, Math.max(2, +conf.batchMax || 15)); // optimized tab: max picklists per batch
    const PALETTE = ['#2563eb', '#7c3aed', '#0d9488', '#ea580c', '#db2777', '#16a34a', '#ca8a04', '#0891b2', '#e11d48', '#4f46e5'];

    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

    // batches with picklists that have one of these tags get a lime badge (BE pick-up).
    // "BE pick-up", "BE Pickup", "Pick-up BE" all count as the same tag.
    const canonTag = (s) => String(s || '').toLowerCase().replace(/pick[\s_-]*up/g, 'pickup').split(/[^a-z0-9]+/).filter(Boolean).sort().join(' ');
    const HL_TAGS = (conf.highlightTags || ['BE pick-up']).map(String).map((s) => s.trim()).filter(Boolean);
    const HL_CANON = HL_TAGS.map(canonTag).filter(Boolean);
    const HL_LABEL = HL_TAGS[0] || 'BE pick-up';
    function hasHlTag(pl) {
      if (!HL_CANON.length || !pl || !pl.tags) return false;
      const tags = Array.isArray(pl.tags) ? pl.tags : Object.values(pl.tags);
      return tags.some((t) => HL_CANON.includes(canonTag(t && typeof t === 'object' ? t.title || t.name : t)));
    }
    // picklists with one of these tags never go in a batch (EIGENAAR = owner's own orders)
    const SKIP_TAGS = (conf.skipTags || ['EIGENAAR']).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
    function hasSkipTag(pl) {
      if (!SKIP_TAGS.length || !pl || !pl.tags) return false;
      const tags = Array.isArray(pl.tags) ? pl.tags : Object.values(pl.tags);
      return tags.some((t) => { const n = String(t && typeof t === 'object' ? t.title || t.name : t).toLowerCase(); return SKIP_TAGS.some((k) => n.includes(k)); });
    }
    const hlCount = (pls) => pls.reduce((n, pl) => n + (hasHlTag(pl) ? 1 : 0), 0);
    const hlBadge = (n) => (n ? `<span class="cb-delta cb-lime" title="${n} picklist${n === 1 ? '' : 's'} with the ${esc(HL_LABEL)} tag · they get the last letters (grouped batch: the last of their combo)">${esc(HL_LABEL)} ${n}</span>` : '');

    // snoozed picklists: leave them out (default), take them too, or only them
    const SNZ_MODES = { out: 'Without snoozed', with: 'With snoozed', only: 'Only snoozed' };
    let snoozeMode = SNZ_MODES[store.get('cb_snoozed', 'out')] ? store.get('cb_snoozed', 'out') : 'out';
    const statusesFor = (m) => (m === 'only' ? ['snoozed'] : m === 'with' ? ['new', 'snoozed'] : ['new']);
    let allowedStatus = new Set(statusesFor(snoozeMode));
    const isSnoozed = (pl) => !!pl && pl.status === 'snoozed';
    const snzCount = (pls) => pls.reduce((n, pl) => n + (isSnoozed(pl) ? 1 : 0), 0);
    const snzBadge = (n) => (n ? `<span class="cb-delta cb-snz" title="${n} snoozed picklist${n === 1 ? '' : 's'} · they get unsnoozed when they go in a batch">snoozed ${n}</span>` : '');
    // different products of some combos (what the picker walks to)
    const skuCount = (gs) => new Set(gs.flatMap((g) => g.items.map((i) => i.code))).size;

    // ---------- api helpers ----------
    async function apiRetry(method, path, body, opt = {}) {
      let fails = 0;
      for (let i = 0; i < 8; i++) {
        try { return await api(method, path, body); }
        catch (e) {
          if (e.rate) { await sleep(1500 * (i + 1)); continue; }
          if (opt.retry5xx && e.status >= 500 && fails < 2) { fails++; await sleep(800); continue; }
          throw e;
        }
      }
      throw new Error('Rate limited too many times');
    }

    async function pool(items, limit, fn) {
      let i = 0;
      await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
        while (i < items.length) { const k = i++; await fn(items[k], k); }
      }));
    }

    async function paginate(path, onPage) {
      const out = [];
      const sep = path.includes('?') ? '&' : '?';
      for (let offset = 0; ; offset += PAGE) {
        const page = (await apiRetry('GET', `${path}${sep}offset=${offset}`, null, { retry5xx: true })) || [];
        out.push(...page);
        if (onPage) onPage(out.length);
        if (page.length < PAGE) break;
      }
      return out;
    }

    // ---------- shops ----------
    let shops = [];
    // two shop choices: Per combo + Grouped batch share one, Optimized (+ auto batch) has its own → picking a shop to look
    // for a grouped batch does not slip into the auto batches that are running
    const shopsGrp = new Set(store.get('cb_shops', []) || []);
    const shopsOpt = new Set(store.get('cb_shops_opt', null) || store.get('cb_shops', []) || []);
    let selectedShops = shopsGrp; // the one the Shops button shows (follows the tab)
    const saveShops = () => { store.set('cb_shops', [...shopsGrp]); store.set('cb_shops_opt', [...shopsOpt]); autoPl = null; }; // only called on clicks, after init
    const inGrp = (shop) => shopsGrp.has(shop), allShops = () => new Set([...shopsGrp, ...shopsOpt]);
    const shopName = (id) => (shops.find((s) => s.idfulfilment_customer === id) || {}).name || `#${id}`;
    async function loadShops() {
      if (shops.length) return;
      shops = (await paginate('/fulfilment/customers')).sort((a, b) => a.name.localeCompare(b.name));
    }

    // ---------- grouping ----------
    let skippedSingles = 0, skippedParked = 0, gid = 0;
    let multis = []; // every picklist with 2+ products that may go in a batch (optimized tab)
    const byId = new Map();

    function comboKey(pl) {
      const map = {};
      for (const p of pl.products || []) {
        if (IGNORE_CODES.includes(String(p.productcode))) continue;
        if (p.has_parts) continue; // samenstelling: the parts are the real products
        map[p.productcode] = (map[p.productcode] || 0) + p.amount;
      }
      const codes = Object.keys(map).sort();
      if (!codes.length) return null;
      if (codes.length === 1) return { single: true }; // 1 different product = singles batch
      return {
        key: `${pl.idfulfilment_customer}|${pl.idwarehouse}|` + codes.map((c) => `${c}x${map[c]}`).join(','),
        items: codes.map((c) => ({ code: c, amount: map[c], name: ((pl.products.find((p) => p.productcode === c) || {}).name || c).trim() })),
        amt: new Map(codes.map((c) => [c, map[c]])),
      };
    }

    // may this picklist go in a batch? null = no, 'parked' / 'single' = no (counted), else its combo
    function classify(pl, statuses) {
      if (!pl || !statuses.has(pl.status) || pl.idpicklist_batch) return null;
      // never batch (every tab): assigned to someone (zap / dayson / error handler / given to a person), urgent, or a skip tag like EIGENAAR
      if (pl.assigned_to_iduser != null && String(pl.assigned_to_iduser) !== '0') return 'parked';
      if (pl.urgent === true || pl.urgent === 1 || pl.urgent === '1') return 'parked';
      if (hasSkipTag(pl)) return 'parked';
      const ck = comboKey(pl);
      if (!ck) return null;
      return ck.single ? 'single' : ck;
    }

    function group(picklists) {
      const groups = {};
      skippedSingles = 0;
      skippedParked = 0;
      multis = [];
      for (const pl of picklists) {
        const ck = classify(pl, allowedStatus);
        if (!ck) continue;
        if (ck === 'parked') { skippedParked++; continue; }
        if (ck === 'single') { skippedSingles++; continue; }
        multis.push({ pl, items: ck.items, combo: ck.key });
        let g = groups[ck.key];
        if (!g) {
          g = groups[ck.key] = {
            id: 'g' + (++gid), key: ck.key, shop: pl.idfulfilment_customer, warehouse: pl.idwarehouse,
            items: ck.items, amt: ck.amt, picklists: [], checked: false, used: false,
          };
        }
        g.picklists.push(pl);
      }
      const out = Object.values(groups).filter((g) => g.picklists.length >= MIN_GROUP);
      byId.clear();
      out.forEach((g) => byId.set(g.id, g));
      return out;
    }

    // which flyer block a combo belongs to (NL first, then DE, then the rest)
    function flyerRank(g) {
      let r = FLYER_ORDER.length;
      for (const it of g.items) { const i = FLYER_ORDER.indexOf(it.code); if (i >= 0 && i < r) r = i; }
      return r;
    }

    // number of products that change between 2 combos (added, removed or other amount)
    function diff(a, b) {
      let n = 0;
      for (const [code, amt] of a.amt) if (b.amt.get(code) !== amt) n++;
      for (const code of b.amt.keys()) if (!a.amt.has(code)) n++;
      return n;
    }

    function comboDiff(oldItems, newItems) {
      const k = (i) => `${i.code}x${i.amount}`;
      const oldK = new Set(oldItems.map(k)), newK = new Set(newItems.map(k));
      const plus = newItems.filter((i) => !oldK.has(k(i))).map((i) => `+ ${i.amount}x ${i.name}`);
      const min = oldItems.filter((i) => !newK.has(k(i))).map((i) => `- ${i.amount}x ${i.name}`);
      return [...plus, ...min].join(' ; ');
    }
    const comboLabel = (items) => items.map((i) => `${i.amount}x ${i.name}`).join(' + ');
    const aliasSort = (a, b) => (a.alias && b.alias ? a.alias.length - b.alias.length || a.alias.localeCompare(b.alias) : 0);

    function seqChanges(seq) {
      let n = 0;
      for (let i = 1; i < seq.length; i++) if (seq[i].shop === seq[i - 1].shop) n += diff(seq[i - 1], seq[i]);
      return n;
    }

    // ---------- order optimizer ----------
    // Looks at the whole sequence, not just the next step: picks the order with the
    // fewest product changes in total. Flyer blocks stay in FLYER_ORDER, the switch
    // between blocks is optimized too. Ties -> start with the biggest combo.
    function optimize(list) {
      if (list.length < 2) return list.slice();
      const nodes = list.slice().sort((a, b) => b.picklists.length - a.picklists.length || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
      const N = nodes.length;
      const total = nodes.reduce((s, g) => s + g.picklists.length, 0);
      const eps = 0.5 / (total + 1); // tiny tie breaker, never outweighs 1 real change
      const w = new Float64Array(N);
      nodes.forEach((g, i) => (w[i] = eps * g.picklists.length));
      const M = new Float64Array(N * N);
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) M[i * N + j] = i === j ? 0 : diff(nodes[i], nodes[j]) + w[j];
      const byRank = new Map();
      nodes.forEach((g, i) => { const r = flyerRank(g); if (!byRank.has(r)) byRank.set(r, []); byRank.get(r).push(i); });
      const blocks = [...byRank.keys()].sort((a, b) => a - b).map((r) => byRank.get(r));
      const seq = blocks.every((b) => b.length <= EXACT_MAX) ? exactChain(blocks, M, N) : heuristic(blocks, M, N, w);
      return seq.map((i) => nodes[i]);
    }

    // exact: Held-Karp per block, chained over the blocks (end of block k feeds block k+1)
    function exactChain(blocks, M, N) {
      let prev = null;
      for (const block of blocks) {
        const n = block.length, S = 1 << n, full = S - 1;
        const dp = new Float64Array(S * n).fill(Infinity);
        const par = new Int8Array(S * n).fill(-1);
        const entry = new Int32Array(n).fill(-1);
        for (let v = 0; v < n; v++) {
          let best = 0, bi = -1;
          if (prev) {
            best = Infinity;
            for (let i = 0; i < prev.length; i++) {
              const c = prev[i].total + M[prev[i].node * N + block[v]];
              if (c < best) { best = c; bi = i; }
            }
          }
          dp[(1 << v) * n + v] = best;
          entry[v] = bi;
        }
        for (let mask = 1; mask < S; mask++) {
          for (let v = 0; v < n; v++) {
            if (!(mask & (1 << v))) continue;
            const cur = dp[mask * n + v];
            if (cur === Infinity) continue;
            const row = block[v] * N;
            for (let x = 0; x < n; x++) {
              if (mask & (1 << x)) continue;
              const j = (mask | (1 << x)) * n + x;
              const c = cur + M[row + block[x]];
              if (c < dp[j]) { dp[j] = c; par[j] = v; }
            }
          }
        }
        const states = [];
        for (let e = 0; e < n; e++) {
          const path = [];
          let mask = full, v = e;
          for (;;) {
            path.push(block[v]);
            const p = par[mask * n + v];
            if (p < 0) break;
            mask &= ~(1 << v);
            v = p;
          }
          path.reverse();
          const from = entry[block.indexOf(path[0])];
          states.push({ node: block[e], total: dp[full * n + e], path: (prev && from >= 0 ? prev[from].path : []).concat(path) });
        }
        prev = states;
      }
      let best = prev[0];
      for (const s of prev) if (s.total < best.total - 1e-12) best = s;
      return best.path;
    }

    // big blocks: multi start greedy + 2-opt + or-opt, moves stay inside their block
    function heuristic(blocks, M, N, w) {
      const blockOf = new Int32Array(N);
      blocks.forEach((b, bi) => b.forEach((x) => (blockOf[x] = bi)));
      const c = (a, b) => M[a * N + b];
      const seqCost = (s) => { let t = 0; for (let i = 1; i < s.length; i++) t += c(s[i - 1], s[i]); return t; };
      const reverse = (s, i, j) => { while (i < j) { const t = s[i]; s[i] = s[j]; s[j] = t; i++; j--; } };

      function greedy(start) {
        const used = new Uint8Array(N);
        const s = [start];
        used[start] = 1;
        for (let bi = 0; bi < blocks.length; bi++) {
          for (;;) {
            const last = s[s.length - 1];
            let best = -1, bc = Infinity;
            for (const x of blocks[bi]) if (!used[x]) { const v = c(last, x); if (v < bc) { bc = v; best = x; } }
            if (best < 0) break;
            used[best] = 1;
            s.push(best);
          }
        }
        return s;
      }

      function improve(s) {
        const n = s.length;
        for (let pass = 0; pass < 40; pass++) {
          let improved = false;
          for (let i = 0; i < n - 1; i++) {
            for (let j = i + 1; j < n && blockOf[s[j]] === blockOf[s[i]]; j++) {
              let d = w[s[i]] - w[s[j]];
              if (i > 0) d += c(s[i - 1], s[j]) - c(s[i - 1], s[i]);
              if (j < n - 1) d += c(s[i], s[j + 1]) - c(s[j], s[j + 1]);
              if (d < -1e-9) { reverse(s, i, j); improved = true; }
            }
          }
          for (let L = 1; L <= 3; L++) {
            for (let i = 0; i + L <= n; i++) {
              const j = i + L - 1;
              const b = blockOf[s[i]];
              if (blockOf[s[j]] !== b) continue;
              const pv = i > 0 ? s[i - 1] : -1, nx = j < n - 1 ? s[j + 1] : -1;
              const gain = (pv >= 0 ? c(pv, s[i]) : 0) + (nx >= 0 ? c(s[j], nx) : 0) - (pv >= 0 && nx >= 0 ? c(pv, nx) : 0);
              const seg = s.slice(i, j + 1);
              const rest = s.slice(0, i).concat(s.slice(j + 1));
              let bestD = -1e-9, bestP = -1;
              for (let p = 0; p <= rest.length; p++) {
                if (p === i) continue;
                const A = p > 0 ? rest[p - 1] : -1, B = p < rest.length ? rest[p] : -1;
                if (!((A >= 0 && blockOf[A] === b) || (B >= 0 && blockOf[B] === b))) continue;
                const add = (A >= 0 ? c(A, seg[0]) : 0) + (B >= 0 ? c(seg[L - 1], B) : 0) - (A >= 0 && B >= 0 ? c(A, B) : 0);
                if (add - gain < bestD) { bestD = add - gain; bestP = p; }
              }
              if (bestP >= 0) {
                rest.splice(bestP, 0, ...seg);
                for (let k = 0; k < n; k++) s[k] = rest[k];
                improved = true;
              }
            }
          }
          if (!improved) break;
        }
        return s;
      }

      let best = null, bestC = Infinity;
      for (const st of blocks[0].slice(0, 12)) {
        const s = improve(greedy(st));
        const sc = seqCost(s);
        if (sc < bestC - 1e-9) { bestC = sc; best = s; }
      }
      return best;
    }

    const bestCache = new Map();
    function bestChanges(sel) {
      const k = sel.map((g) => g.id).sort().join(',');
      if (!bestCache.has(k)) bestCache.set(k, seqChanges(optimize(sel)));
      return bestCache.get(k);
    }

    // ---------- batch packer (optimized tab) ----------
    // sets = product ids per picklist, K = max picklists per batch. Returns batches (index lists)
    // with the fewest different products summed over all batches; on a tie, fewer batches.
    // Putting 2 batches together never adds products, so batches end up as full as they can.
    function packBatches(sets, K, opt = {}) {
      const n = sets.length;
      K = Math.max(1, K | 0);
      if (!n) return [];
      if (n <= K) return [sets.map((_, i) => i)];
      let M = 0;
      for (const s of sets) for (const x of s) if (x >= M) M = x + 1;
      const skuItems = Array.from({ length: M }, () => []);
      sets.forEach((s, i) => s.forEach((x) => skuItems[x].push(i)));
      const EPS = 1e-3;
      const runs = opt.runs || (n <= 400 ? 3 : 2);
      const budget = opt.iters || Math.min(500000, Math.max(40000, n * 1500));

      function mulberry32(a) {
        return function () {
          a |= 0; a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      // identical product sets = one type
      const typeOf = new Int32Array(n);
      const types = [];
      {
        const idx = new Map();
        sets.forEach((s, i) => {
          const k = s.slice().sort((a, b) => a - b).join(',');
          let t = idx.get(k);
          if (t == null) { t = types.length; idx.set(k, t); types.push([]); }
          types[t].push(i);
          typeOf[i] = t;
        });
      }

      // greedy start: build the cheapest full batch, take it out, repeat
      function construct(rnd) {
        const left = new Uint8Array(n).fill(1);
        const inBatch = new Uint8Array(n);
        const inB = new Int32Array(M);
        const ac = new Int32Array(n); // products this picklist would add to the batch being built
        const typeLeft = types.map((t) => t.length);
        const nSeeds = n > 500 ? 3 : 5;
        let nLeft = n;
        const out = [];
        while (nLeft > 0) {
          if (nLeft <= K) { const all = []; for (let i = 0; i < n; i++) if (left[i]) all.push(i); out.push(all); break; }
          const order = [];
          typeLeft.forEach((c, t) => { if (c > 0) order.push([c, t]); });
          order.sort((a, b) => b[0] - a[0]);
          const seeds = order.slice(0, nSeeds).map((x) => types[x[1]].find((i) => left[i]));
          for (let r = 0; r < 2; r++) { let i = (rnd() * n) | 0; for (let k = 0; k < n && !left[i]; k++) i = (i + 1) % n; seeds.push(i); }
          let best = null, bestU = Infinity;
          for (const s0 of new Set(seeds)) {
            for (let i = 0; i < n; i++) ac[i] = sets[i].length;
            const mem = [];
            let u = 0;
            const put = (b) => {
              mem.push(b); inBatch[b] = 1;
              for (const x of sets[b]) if (inB[x]++ === 0) { u++; for (const j of skuItems[x]) ac[j]--; }
            };
            put(s0);
            while (mem.length < K) {
              let bi = -1, bc = 1e9, bs = -1;
              for (let i = 0; i < n; i++) {
                if (!left[i] || inBatch[i]) continue;
                const c = ac[i];
                if (c < bc || (c === bc && sets[i].length > bs)) { bc = c; bs = sets[i].length; bi = i; }
              }
              if (bi < 0) break;
              put(bi);
            }
            for (const b of mem) { inBatch[b] = 0; for (const x of sets[b]) inB[x]--; }
            if (u < bestU) { bestU = u; best = mem; }
          }
          for (const i of best) { left[i] = 0; typeLeft[typeOf[i]]--; }
          nLeft -= best.length;
          out.push(best);
        }
        return out;
      }

      function solve(seed) {
        const rnd = mulberry32(seed);
        const start = construct(rnd);
        const B = start.length + 2;
        const cnt = new Int32Array(B * M);
        const size = new Int32Array(B), cost = new Int32Array(B);
        const where = new Int32Array(n).fill(-1), pos = new Int32Array(n);
        const mem = Array.from({ length: B }, () => []);
        const markI = new Int32Array(M), markJ = new Int32Array(M);
        let tag = 0;
        function add(i, b) {
          const base = b * M;
          for (const x of sets[i]) if (cnt[base + x]++ === 0) cost[b]++;
          pos[i] = mem[b].length; mem[b].push(i); where[i] = b; size[b]++;
        }
        function rem(i) {
          const b = where[i], base = b * M;
          for (const x of sets[i]) if (--cnt[base + x] === 0) cost[b]--;
          const m = mem[b], p = pos[i], last = m.pop();
          if (last !== i) { m[p] = last; pos[last] = p; }
          size[b]--; where[i] = -1;
        }
        const addCost = (i, b) => { let c = 0; const base = b * M; for (const x of sets[i]) if (cnt[base + x] === 0) c++; return c; };
        const remGain = (i, b) => { let c = 0; const base = b * M; for (const x of sets[i]) if (cnt[base + x] === 1) c++; return c; };
        function swapDelta(i, j) {
          const a = where[i] * M, b = where[j] * M;
          tag++;
          for (const x of sets[i]) markI[x] = tag;
          for (const x of sets[j]) markJ[x] = tag;
          let d = 0;
          for (const x of sets[i]) if (markJ[x] !== tag) { if (cnt[a + x] === 1) d--; if (cnt[b + x] === 0) d++; }
          for (const x of sets[j]) if (markI[x] !== tag) { if (cnt[b + x] === 1) d--; if (cnt[a + x] === 0) d++; }
          return d;
        }
        const total = () => { let t = 0, nb = 0; for (let b = 0; b < B; b++) if (size[b]) { t += cost[b]; nb++; } return t + EPS * nb; };
        start.forEach((m, b) => m.forEach((i) => add(i, b)));

        // simulated annealing: move or swap picklists between batches that share products
        let cur = total(), bestCur = cur;
        const bestWhere = Int32Array.from(where);
        const T0 = 1.2, T1 = 0.03;
        let T = T0;
        for (let it = 0; it < budget; it++) {
          if ((it & 1023) === 0) T = T0 * Math.pow(T1 / T0, it / budget);
          const i = (rnd() * n) | 0, A = where[i], si = sets[i];
          let Bt;
          if (rnd() < 0.85) { const lst = skuItems[si[(rnd() * si.length) | 0]]; Bt = where[lst[(rnd() * lst.length) | 0]]; }
          else Bt = (rnd() * B) | 0;
          if (Bt === A) continue;
          if (size[Bt] < K) {
            const delta = addCost(i, Bt) - remGain(i, A) + EPS * ((size[Bt] === 0 ? 1 : 0) - (size[A] === 1 ? 1 : 0));
            if (delta <= 0 || rnd() < Math.exp(-delta / T)) { rem(i); add(i, Bt); cur += delta; }
          } else {
            const m = mem[Bt], j = m[(rnd() * m.length) | 0];
            const delta = swapDelta(i, j);
            if (delta <= 0 || rnd() < Math.exp(-delta / T)) { rem(i); rem(j); add(i, Bt); add(j, A); cur += delta; }
          }
          if (cur < bestCur - 1e-9) { bestCur = cur; bestWhere.set(where); }
        }
        for (let i = 0; i < n; i++) if (where[i] >= 0) rem(i);
        for (let i = 0; i < n; i++) add(i, bestWhere[i]);

        // clean up: best single moves / swaps until nothing improves
        // a swap i<->j can only win if (move i alone) + (move j alone) < 0, so skip the rest fast
        const minR = new Float64Array(B * B);
        for (let pass = 0; pass < 30; pass++) {
          let improved = false;
          minR.fill(Infinity);
          for (let j = 0; j < n; j++) {
            const b = where[j], g = remGain(j, b);
            for (let a = 0; a < B; a++) { if (a === b) continue; const r = addCost(j, a) - g; if (r < minR[b * B + a]) minR[b * B + a] = r; }
          }
          for (let i = 0; i < n; i++) {
            const A = where[i], gi = remGain(i, A);
            let bestD = -1e-9, bestB = -1, bestJ = -1;
            for (let b = 0; b < B; b++) {
              if (b === A) continue;
              const ri = addCost(i, b) - gi;
              if (size[b] < K) {
                const d = ri + EPS * ((size[b] === 0 ? 1 : 0) - (size[A] === 1 ? 1 : 0));
                if (d < bestD) { bestD = d; bestB = b; bestJ = -1; }
              }
              if (!size[b] || ri + minR[b * B + A] >= 0) continue;
              for (const j of mem[b]) { const d = swapDelta(i, j); if (d < bestD) { bestD = d; bestB = b; bestJ = j; } }
            }
            if (bestB >= 0) {
              if (bestJ < 0) { rem(i); add(i, bestB); } else { rem(i); rem(bestJ); add(i, bestB); add(bestJ, A); }
              improved = true;
            }
          }
          // 2 batches that fit together: put them together (never costs extra products, saves a batch)
          for (;;) {
            let ba = -1, bb = -1, bd = Infinity;
            for (let a = 0; a < B; a++) {
              if (!size[a]) continue;
              for (let b = a + 1; b < B; b++) {
                if (!size[b] || size[a] + size[b] > K) continue;
                let u = cost[a];
                for (let x = 0; x < M; x++) if (cnt[b * M + x] && !cnt[a * M + x]) u++;
                const d = u - cost[a] - cost[b];
                if (d < bd) { bd = d; ba = a; bb = b; }
              }
            }
            if (ba < 0) break;
            for (const i of mem[bb].slice()) { rem(i); add(i, ba); }
            improved = true;
          }
          if (!improved) break;
        }
        const batches = [];
        let t = 0;
        for (let b = 0; b < B; b++) if (size[b]) { batches.push(mem[b].slice()); t += cost[b]; }
        return { batches, total: t };
      }

      let best = null;
      for (let r = 0; r < runs; r++) {
        const s = solve(1 + r * 7919);
        if (!best || s.total < best.total || (s.total === best.total && s.batches.length < best.batches.length)) best = s;
      }
      return best.batches;
    }

    // ---------- full batches (auto batch) ----------
    // for every size k = 1..K: k picklists with the fewest different products (SKUs); same count -> the oldest.
    // sets = product codes per picklist, ids = idpicklist (lower = older).
    // Returns res[k] = { pick: indexes, skus, age } (null when there are less than k picklists).
    // Grows a set of products from many starting points (each time the products that make the most picklists
    // complete per product added); for each size it drops the products not needed and takes the oldest that fit.
    function bestBySize(sets, ids, K) {
      const n = sets.length;
      const res = new Array(Math.max(0, K) + 1).fill(null);
      if (!(K > 0) || !n) return res;
      const skuIdx = new Map(), typeMap = new Map(), types = [];
      const typeOf = new Int32Array(n);
      sets.forEach((codes, i) => {
        const u = [...new Set(codes.map(String))].sort();
        const key = u.join('\u0001');
        let t = typeMap.get(key);
        if (t == null) {
          t = types.length;
          typeMap.set(key, t);
          types.push({ sk: u.map((c) => { if (!skuIdx.has(c)) skuIdx.set(c, skuIdx.size); return skuIdx.get(c); }), n: 0 });
        }
        types[t].n++;
        typeOf[i] = t;
      });
      const S = skuIdx.size, T = types.length;
      const cnt = types.map((t) => t.n);
      const withSku = Array.from({ length: S }, () => []);
      types.forEach((t, j) => t.sk.forEach((x) => withSku[x].push(j)));
      const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => ids[a] - ids[b]); // oldest first
      const inU = new Uint8Array(S), cov = new Uint8Array(T), seen = new Int32Array(T);
      const inU2 = new Uint8Array(S), cov2 = new Uint8Array(T);
      let mark = 0, have = 0;
      const fits = (j) => { for (const x of types[j].sk) if (!inU[x]) return false; return true; };

      // size k with the products we have now: drop the ones not needed, then the oldest k that fit.
      // every product left is needed, so any k of the picklists that fit use exactly those products
      function finish(k) {
        inU2.set(inU); cov2.set(cov);
        let h = have, usz = 0;
        for (let x = 0; x < S; x++) usz += inU2[x];
        for (;;) {
          let bx = -1, bLoss = Infinity;
          for (let x = 0; x < S; x++) {
            if (!inU2[x]) continue;
            let loss = 0;
            for (const j of withSku[x]) if (cov2[j]) loss += cnt[j];
            if (h - loss >= k && loss < bLoss) { bLoss = loss; bx = x; }
          }
          if (bx < 0) break;
          inU2[bx] = 0; usz--;
          for (const j of withSku[bx]) if (cov2[j]) { cov2[j] = 0; h -= cnt[j]; }
        }
        const r = res[k];
        if (r && r.skus < usz) return;
        const pick = [];
        let age = 0;
        for (const i of order) if (cov2[typeOf[i]]) { pick.push(i); age += ids[i]; if (pick.length === k) break; }
        if (!r || usz < r.skus || (usz === r.skus && age < r.age)) res[k] = { pick, skus: usz, age };
      }

      function grow(seed) {
        inU.fill(0); cov.fill(0);
        for (const x of seed) inU[x] = 1;
        have = 0;
        for (let j = 0; j < T; j++) if (fits(j)) { cov[j] = 1; have += cnt[j]; }
        for (let k = 1; ;) {
          for (; k <= Math.min(K, have); k++) finish(k);
          if (have >= K) return;
          let bi = -1, bScore = -1, bNew = Infinity;
          for (let i = 0; i < T; i++) {
            if (cov[i]) continue;
            const nw = types[i].sk.filter((x) => !inU[x]);
            for (const x of nw) inU[x] = 1;
            let gain = 0;
            mark++;
            for (const x of nw) for (const j of withSku[x]) if (!cov[j] && seen[j] !== mark) { seen[j] = mark; if (fits(j)) gain += cnt[j]; }
            for (const x of nw) inU[x] = 0;
            const score = gain / Math.max(1, nw.length);
            if (score > bScore + 1e-9 || (score > bScore - 1e-9 && nw.length < bNew)) { bScore = score; bi = i; bNew = nw.length; }
          }
          if (bi < 0) return;
          const nw = types[bi].sk.filter((x) => !inU[x]);
          for (const x of nw) inU[x] = 1;
          mark++;
          for (const x of nw) for (const j of withSku[x]) if (!cov[j] && seen[j] !== mark) { seen[j] = mark; if (fits(j)) { cov[j] = 1; have += cnt[j]; } }
        }
      }

      const seeds = [[]];
      types.map((t, j) => j).sort((a, b) => cnt[b] - cnt[a]).slice(0, 150).forEach((j) => seeds.push(types[j].sk));
      for (const sd of seeds) grow(sd);
      return res;
    }
    // exactly K picklists with the fewest SKUs (indexes), null when there are less than K
    function bestFull(sets, ids, K) { const r = bestBySize(sets, ids, K)[K]; return r ? r.pick : null; }

    // ---------- UI ----------
    const style = document.createElement('style');
    style.textContent = `
      #cb-overlay{position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.45);display:none;align-items:center;justify-content:center}
      #cb-panel{width:780px;max-width:95vw;max-height:90vh;display:flex;flex-direction:column;background:#f1f5f9;border-radius:12px;
        box-shadow:0 16px 48px rgba(0,0,0,.3);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;font-size:13px;color:#0f172a;overflow:hidden}
      #cb-panel button,#cb-panel input{font-family:inherit}
      .cb-head{background:#fff;border-bottom:1px solid #e2e8f0;flex:none}
      .cb-top{padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px}
      .cb-top b{font-size:15px}
      #cb-status{color:#64748b;font-size:12px;margin-top:2px}
      .cb-topbtns{display:flex;gap:6px}
      .cb-btn{background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:6px 10px;cursor:pointer;font-size:12px;font-weight:600;color:#0f172a}
      .cb-btn:hover{background:#e2e8f0}
      .cb-btn:disabled{opacity:.5;cursor:default}
      .cb-btn.hot{background:#fef3c7;border-color:#f59e0b;color:#92400e}
      .cb-tabs{display:flex;padding:0 14px;gap:4px}
      .cb-tab{background:none;border:0;border-bottom:2px solid transparent;padding:8px 10px;font-size:12px;font-weight:600;color:#64748b;cursor:pointer}
      .cb-tab.on{color:#0f172a;border-color:#0f172a}
      .cb-log{display:none;max-height:120px;overflow:auto;padding:8px 14px;font:12px ui-monospace,Menlo,Consolas,monospace;color:#334155;white-space:pre-wrap;background:#f8fafc;border-top:1px solid #e2e8f0}
      .cb-body{flex:1;overflow:auto;min-height:120px}
      .cb-empty{padding:28px;text-align:center;color:#64748b}
      .cb-card{margin:12px;background:#fff;border:1px solid #e2e8f0;border-left:5px solid var(--c);border-radius:10px;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,.04)}
      .cb-card-hd{display:flex;align-items:center;gap:8px;padding:9px 12px;background:var(--t);border-bottom:1px solid #e2e8f0}
      .cb-card-hd b{color:var(--c);font-size:13px}
      .cb-card-hd small{color:#64748b}
      .cb-sp{flex:1}
      .cb-dot{width:10px;height:10px;border-radius:3px;background:var(--c);flex:none}
      .cb-row{padding:10px 12px;border-top:1px solid #f1f5f9;display:flex;gap:12px;align-items:center}
      .cb-card-hd + .cb-row,.cb-sub + .cb-row{border-top:0}
      #cb-grouped .cb-row{cursor:pointer}
      #cb-grouped .cb-row:hover{background:#f8fafc}
      #cb-grouped .cb-row.on{background:var(--t)}
      .cb-count{font-size:18px;font-weight:700;min-width:42px;text-align:center}
      .cb-items{flex:1;min-width:0}
      .cb-items div{line-height:1.5}
      .cb-items small{color:#94a3b8}
      .cb-sub{padding:4px 12px;font-size:10px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--c);background:#f8fafc;border-top:1px solid #f1f5f9}
      .cb-delta{font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;white-space:nowrap}
      .cb-ds{background:#f1f5f9;color:#64748b}
      .cb-dg{background:#dcfce7;color:#15803d}
      .cb-da{background:#fef3c7;color:#b45309}
      .cb-dr{background:#fee2e2;color:#b91c1c}
      .cb-go{background:#16a34a;color:#fff;border:0;border-radius:6px;padding:7px 12px;font-size:12px;font-weight:600;cursor:pointer;white-space:nowrap}
      .cb-go:disabled{background:#94a3b8;cursor:default}
      .cb-chk{width:16px;height:16px;flex:none;cursor:pointer;accent-color:var(--c)}
      .cb-ord{display:flex;flex-direction:column;gap:2px}
      .cb-ord button{background:#f1f5f9;border:0;border-radius:4px;width:22px;height:17px;cursor:pointer;font-size:9px;line-height:1;color:#475569}
      .cb-ord button:disabled{opacity:.35;cursor:default}
      .cb-bar{position:sticky;bottom:0;background:#fff;border-top:1px solid #e2e8f0;padding:10px 14px;display:flex;flex-direction:column;gap:8px;box-shadow:0 -4px 12px rgba(15,23,42,.06)}
      .cb-strip{display:flex;gap:3px;overflow-x:auto;padding-bottom:2px}
      .cb-cube{flex:none;height:22px;min-width:24px;padding:0 6px;border-radius:5px;background:var(--c);color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;box-sizing:border-box}
      .cb-barrow{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
      .cb-acts{display:flex;gap:6px;flex:none}
      .cb-warn{color:#dc2626;font-weight:600}
      .cb-muted{color:#94a3b8}
      #cb-shops{padding:10px 14px;border-top:1px solid #f1f5f9;display:none}
      .cb-maxsku{display:inline-flex;align-items:center;gap:4px;margin-right:6px} .cb-maxsku input{width:52px !important;padding:3px 5px;border:1px solid #e2e8f0;border-radius:6px;font-size:12px} .cb-maxsku .cb-btn{padding:3px 8px;font-size:11.5px}
      #cb-shops input[type=text]{width:100%;box-sizing:border-box;padding:7px 9px;border:1px solid #e2e8f0;border-radius:6px;margin-bottom:8px;font-size:13px}
      .cb-chips{display:flex;flex-wrap:wrap;gap:6px;max-height:180px;overflow:auto}
      .cb-chip{border:1px solid #e2e8f0;background:#fff;border-radius:999px;padding:4px 10px;cursor:pointer;font-size:12px;font-weight:600;color:#475569}
      .cb-chip.on{background:#0f172a;color:#fff;border-color:#0f172a}
      .cb-shops-act{display:flex;gap:6px;margin-top:8px}
      #cb-opt .cb-row{cursor:pointer}
      #cb-opt .cb-row:hover{background:#f8fafc}
      #cb-opt .cb-row.on{background:var(--t)}
      #cb-opt .cb-row.cb-done{cursor:default;opacity:.6;background:#f8fafc}
      .cb-optbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 12px 0;padding:8px 12px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;color:#334155;font-size:12px}
      .cb-optbar input{width:54px;padding:4px 6px;margin:0 4px;border:1px solid #cbd5e1;border-radius:6px;font-size:13px;font-weight:700;text-align:center}
      .cb-sku{display:inline-block;max-width:250px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:top;background:#f1f5f9;border-radius:5px;padding:2px 7px;margin:0 4px 4px 0;font-size:12px;line-height:1.45}
      .cb-sku b{font-weight:700;color:#0f172a}
      .cb-sel{max-width:210px;padding:6px 8px;border:1px solid #e2e8f0;border-radius:6px;font-size:12px;font-weight:600;background:#fff;color:#0f172a}
      .cb-lime{background:#a3e635;color:#1a2e05}
      .cb-snz{background:#ede9fe;color:#6d28d9}
      .cb-isobar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 12px 0;font-size:12px}
      html.pq-dark .cb-isowh{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.15)}
      .cb-isowh{font:inherit;font-weight:600;padding:4px 8px;border:1px solid #d1d5db;border-radius:6px;background:#fff;color:inherit;cursor:pointer}
      .cb-isobar .cb-sp{flex:1}
      .cb-isocount{margin:12px 12px 0;font-size:13px;color:#334155}
      .cb-isorow .cb-items a{color:inherit;text-decoration:none}
      .cb-isorow .cb-items a:hover{text-decoration:underline}
      .cb-isorow a.cb-go{text-decoration:none}
      .cb-topbtns{flex:none;align-items:center}
      .cb-topbtns .cb-btn{white-space:nowrap}
      .cb-topbtns .cb-sel{max-width:150px;padding:5px 6px}
      .cb-shopskus{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px;font-size:12px;color:#334155}
      .cb-shopskus span{white-space:nowrap}
      .cb-shopskus i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:5px;background:var(--c)}
      .cb-sum .cb-muted{font-size:11px;margin-top:2px}
      .cb-auto{margin:12px 12px 0;background:#fff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden}
      .cb-auto.on{border-color:#86efac;box-shadow:0 0 0 3px #dcfce7}
      .cb-auto-hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:9px 12px;border-bottom:1px solid #f1f5f9}
      .cb-auto-hd b{font-size:13px}
      .cb-auto-how{flex:1 1 200px;font-size:11px;line-height:1.35}
      .cb-auto-sp{flex:1}
      .cb-auto-effall{font:800 15px system-ui,sans-serif;color:#059669;margin-left:6px}
      .cb-auto-effall small,.cb-auto-eff small{font-weight:500;font-size:10.5px;color:#64748b}
      .cb-auto-eff{font:700 12.5px system-ui,sans-serif;color:#059669;margin:0 8px;white-space:nowrap}
      .cb-tabq{display:inline-flex;align-items:center;margin-left:4px}
      .cb-auto-live{background:#16a34a;color:#fff;font-size:10px;font-weight:800;letter-spacing:.06em;padding:2px 7px;border-radius:999px}
      .cb-btn.cb-auto-stop{background:#fee2e2;border-color:#fecaca;color:#b91c1c}
      .cb-auto-people{padding:6px 12px 8px;display:flex;flex-direction:column;gap:3px}
      .cb-auto-p{display:flex;align-items:center;gap:8px;font-size:12px;min-height:24px}
      .cb-auto-p b{flex:none;min-width:120px;font-weight:600}
      .cb-auto-st{flex:1;color:#475569;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .cb-auto-dot{width:8px;height:8px;border-radius:50%;flex:none;background:#cbd5e1}
      .cb-auto-dot.go{background:#16a34a}
      .cb-auto-dot.make{background:#2563eb;animation:cbpulse 1s infinite}
      .cb-auto-dot.wait{background:#f59e0b}
      .cb-auto-dot.bad{background:#dc2626}
      @keyframes cbpulse{50%{opacity:.3}}
      .cb-auto-x{background:none;border:0;color:#94a3b8;cursor:pointer;font-size:12px;padding:2px 4px}
      .cb-auto-x:hover{color:#dc2626}
      .cb-auto-skip{background:none;border:0;color:#64748b;cursor:pointer;font-size:11px;text-decoration:underline;padding:2px 4px;white-space:nowrap;flex:none}
      .cb-auto-skip:hover{color:#0f172a}
      .cb-auto-add{margin-top:3px}
      .cb-auto-note{padding:0 12px 8px;font-size:12px}
      .cb-auto-log{padding:6px 12px 8px;border-top:1px solid #f1f5f9;background:#f8fafc;font:11px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#334155;max-height:96px;overflow:auto}
      .cb-tab.cb-autotab::after{content:'';display:inline-block;width:7px;height:7px;border-radius:50%;background:#16a34a;margin-left:6px;vertical-align:1px}
      #cb-autopill{position:fixed;right:16px;bottom:96px;z-index:99998;display:flex;align-items:center;gap:8px;max-width:min(440px,calc(100vw - 32px));padding:7px 13px;border-radius:999px;
        background:#0f172a;color:#fff;font:12px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.25);cursor:pointer;box-sizing:border-box}
      #cb-autopill i{width:8px;height:8px;border-radius:50%;background:#22c55e;flex:none;animation:cbpulse 2s infinite}
      #cb-autopill.bad i{background:#ef4444;animation:none}
      #cb-autopill.other i{background:#f59e0b;animation:none}
      #cb-autopill b{white-space:nowrap}
      #cb-autopill span{white-space:nowrap;color:#cbd5e1}
      #cb-autopill small{color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}`;
    document.head.appendChild(style);

    const overlay = document.createElement('div');
    overlay.id = 'cb-overlay';
    overlay.innerHTML = `
      <div id="cb-panel">
        <div class="cb-head">
          <div class="cb-top">
            <div><b>Batches</b><div id="cb-status">-</div></div>
            <div class="cb-topbtns"><select class="cb-sel cb-snzsel" title="Snoozed picklists">${Object.entries(SNZ_MODES).map(([k, l]) => `<option value="${k}"${k === snoozeMode ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="cb-btn cb-shopbtn">Shops (0)</button><button class="cb-btn cb-scan">Scan</button>${conf.openSettings ? '<button class="cb-btn cb-gear" title="Settings for this tab">⚙</button>' : ''}<button class="cb-btn cb-x">✕</button></div>
          </div>
          <div id="cb-shops">
            <input type="text" placeholder="Search shop…">
            <div class="cb-chips"></div>
            <div class="cb-shops-act"><button class="cb-btn cb-all">All</button><button class="cb-btn cb-none">None</button></div>
          </div>
          <div class="cb-tabs"><button class="cb-tab on" data-tab="single">Per combo</button><button class="cb-tab" data-tab="grouped">Grouped batch</button><button class="cb-tab" data-tab="opt">Optimized batches</button><button class="cb-tab" data-tab="iso">Isolated</button><span class="cb-tabq"></span></div>
          <div class="cb-log"></div>
        </div>
        <div class="cb-body">
          <div id="cb-single"></div>
          <div id="cb-grouped" style="display:none"></div>
          <div id="cb-auto" style="display:none"></div>
          <div id="cb-opt" style="display:none"></div>
          <div id="cb-iso" style="display:none"></div>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    // auto batch on in this tab -> small pill bottom right while the popup is closed
    const pill = document.createElement('div');
    pill.id = 'cb-autopill';
    pill.style.display = 'none';
    pill.title = 'Auto batch is on in this tab · click to open';
    document.body.appendChild(pill);

    const panel = overlay.querySelector('#cb-panel');
    const $status = panel.querySelector('#cb-status');
    const $single = panel.querySelector('#cb-single');
    const $grouped = panel.querySelector('#cb-grouped');
    const $opt = panel.querySelector('#cb-opt');
    const $auto = panel.querySelector('#cb-auto');
    const $iso = panel.querySelector('#cb-iso');
    const $shops = panel.querySelector('#cb-shops');
    const $chips = panel.querySelector('.cb-chips');
    const $search = $shops.querySelector('input');
    const $shopBtn = panel.querySelector('.cb-shopbtn');
    const $scanBtn = panel.querySelector('.cb-scan');
    const $log = panel.querySelector('.cb-log');
    const $snz = panel.querySelector('.cb-snzsel');

    let lastGroups = null;      // all combos of the last scan
    let shopOrder = [];         // shop ids, order of the cards
    let orderByShop = new Map(); // shop id -> combo ids in grouped order
    const colorOf = new Map();
    let busy = false;
    let tab = 'single';
    // isolated tab
    let isoData = null, isoBusy = false, isoAt = 0, isoErr = '', isoProg = '';
    // last result is shared by every tab for 5 min → opening the tab shows it right away
    const LS_ISO = 'pq_iso_last', LS_ISONEG = 'pq_iso_neg';
    // warehouse of the isolated tab: own dropdown ('' = not chosen → the auto batch warehouse, 'all' = every warehouse); remembered per PC
    let isoWh = (() => { try { return localStorage.getItem('pq_iso_wh') || ''; } catch (_) { return ''; } })();
    const isoWid = () => (isoWh === 'all' ? '' : isoWh || autoWhId() || '');
    const isoKey = () => `${LS_ISO}_${isoWh === 'all' ? 'all' : isoWid() || 'all'}`;
    // tab opened: warehouses first (dropdown + which saved result), show the saved one, check when it is older than 5 min
    async function isoOpen() {
      await loadWarehouses();
      if (isoBusy || tab !== 'iso') return;
      if (!isoData) isoLoad();
      renderIso();
      if (!isoData || Date.now() - isoAt > 5 * 60000) isoCheck();
    }
    function isoLoad() {
      isoData = null; isoAt = 0;
      try { const c = JSON.parse(localStorage.getItem(isoKey()) || 'null'); if (c && c.at && Date.now() - c.at < 30 * 60000) { isoData = c.data; isoAt = c.at; } } catch (_) {}
    }
    let warehouses = null;
    const isoColor = new Map();

    // optimized tab
    let optMax = Math.min(200, Math.max(2, +store.get('cb_opt_max', BATCH_MAX) || BATCH_MAX));
    // BE pick-up in the optimized batches (and auto batch): mix = BE + the rest, no = without BE, only = BE only
    let beMode = ['mix', 'no', 'only'].includes(store.get('cb_opt_be', 'mix')) ? store.get('cb_opt_be', 'mix') : 'mix';
    let optGroups = [];          // per shop + warehouse: { key, shop, warehouse, batches, done, stale }
    let optReady = false, optJob = null, oid = 0;
    const taken = new Set();     // picklists this popup already put in a batch
    let users = null, usersErr = '', usersJob = null;
    let assignee = String(store.get('cb_assign', '') || '');
    let optShow = !!store.get('cb_opt_show', false); // the batches themselves: hidden, people + on/off is enough
    // efficiency per person today: picklists per different product (SKU) of the batches auto batch gave them
    const effDay = () => new Date().toISOString().slice(0, 10);
    function effGet() { const e = store.get('cb_auto_eff', null); return e && e.day === effDay() ? e : { day: effDay(), by: {} }; }
    function effAdd(uid, pl, sku) { const e = effGet(); const r = (e.by[uid] = e.by[uid] || { b: 0, pl: 0, sku: 0 }); r.b++; r.pl += pl; r.sku += sku; store.set('cb_auto_eff', e); }
    const effTxt = (r) => (r && r.sku ? (r.pl / r.sku).toFixed(1).replace('.', ',') : '–');
    let gAssign = String(store.get('cb_gassign', '') || '');

    // auto batch (optimized tab): on per browser tab, 1 tab per PC does the work
    const AUTO_POLL_MS = 30000;   // look at the watched people every 30 s
    const AUTO_GAP_MS = 60000;    // never 2 batches for 1 person within a minute
    const AUTO_PER_HOUR = 12;     // safety cap per person
    const AUTO_FRESH_MS = 15000;  // picklists older than this get fetched again before a batch is made
    const AUTO_IDLE_MS = 120000;  // nothing to batch: look again after 2 min
    const AUTO_RECHECK_MS = 300000; // a fully picked batch: read it again at least every 5 min
    const AUTO_LOCK = 'cb_auto_lock', AUTO_OFF = 'cb_auto_off';
    const AUTO_TAB = Math.random().toString(36).slice(2);
    const ss = {
      get(k, d) { try { const v = sessionStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
      set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
    };
    const ls = {
      get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} },
      del(k) { try { localStorage.removeItem(k); } catch (_) {} },
    };
    const AUTO_TOP = (() => { try { return window.top === window.self; } catch (_) { return false; } })(); // never inside an iframe
    let autoOnAt = +ss.get('cb_auto_on', 0) || 0;
    let autoOn = AUTO_TOP && autoOnAt > 0;
    let autoUsers = (store.get('cb_auto_users', []) || []).map(String);
    const autoSkip = new Set((store.get('cb_auto_skip', []) || []).map(String)); // batches "counted as done" by hand (stuck ones)
    let autoWh = String(store.get('cb_auto_wh', '') || '');
    let autoLog = ss.get('cb_auto_log', []) || [];
    const autoState = new Map();  // person -> what they are doing now
    const autoHalt = new Map();   // person -> why auto stopped for them
    const autoSeen = new Map();   // batch id -> last progress read
    const autoOnce = new Set();   // messages that go in the log once
    let autoRunning = false, autoOther = false, autoErr = '', autoStop = '', autoPl = null, autoIdleUntil = 0, autoIdleTxt = '', whTried = false;
    // ---- shared auto batch (worker): everyone in the warehouse, no names to pick ----
    // someone makes / gets a batch in that warehouse themselves → they are in, from then on they get the next one.
    // Out: an auto batch of theirs not bound and not picked for 15 min, or a shift leader cancelled / took it off them.
    const GS = conf.sync && conf.sync.url ? conf.sync : null;
    const AUTO_DROP_MS = 15 * 60000;
    const AUTO_PC = (() => { let v = ls.get('cb_auto_pc'); if (!v) { v = Math.random().toString(36).slice(2, 10); ls.set('cb_auto_pc', v); } return String(v); })();
    let G = null;                  // last shared state from the worker
    const autoPeople = new Map();  // uid -> { since }
    const autoGoneP = new Map();   // uid -> { why, at } (dropped, shown for a while)
    const madeIds = new Set((store.get('cb_auto_madeids', []) || []).map(String)); // batches auto made (they never make someone join)
    const autoWho = () => (GS ? [...autoPeople.keys()] : autoUsers);
    const paused = (u) => !!(G && G.paused && G.paused[String(u)]); // stays in, gets no new auto batches
    if (GS) { autoOn = false; autoOnAt = 0; }

    const log = (msg) => { $log.style.display = 'block'; $log.textContent += msg + '\n'; $log.scrollTop = $log.scrollHeight; };
    const clearLog = () => { $log.textContent = ''; $log.style.display = 'none'; };
    const orderedGroups = (shop) => (orderByShop.get(shop) || []).map((id) => byId.get(id)).filter((g) => g && !g.used);

    const isOpen = () => overlay.style.display === 'flex';
    async function open() {
      overlay.style.display = 'flex';
      renderPill();
      try { await loadShops(); } catch (e) { $status.textContent = 'Could not load shops: ' + e.message; }
      renderChips();
      if (tab === 'iso' && !isoBusy) isoOpen();
      if (tab === 'opt') renderAuto();
      if (!selectedShops.size) { $shops.style.display = 'block'; $status.textContent = 'Pick shops, then Scan'; }
      else if (!lastGroups) scan();
    }
    const close = () => { overlay.style.display = 'none'; renderPill(); };
    pill.onclick = () => { open(); showTab('opt'); };

    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.code === 'KeyB') { e.preventDefault(); e.stopPropagation(); isOpen() ? close() : open(); }
      else if (e.key === 'Escape' && isOpen()) close();
    }, true);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    panel.querySelector('.cb-x').onclick = close;
    $scanBtn.onclick = () => { $shops.style.display = 'none'; scan(); };
    $snz.onchange = () => {
      if (busy) { $snz.value = snoozeMode; return; }
      snoozeMode = SNZ_MODES[$snz.value] ? $snz.value : 'out';
      store.set('cb_snoozed', snoozeMode);
      if (selectedShops.size) scan();
    };
    $shopBtn.onclick = () => ($shops.style.display = $shops.style.display === 'block' ? 'none' : 'block');
    $search.oninput = renderChips;
    panel.querySelector('.cb-all').onclick = () => { visibleShops().forEach((s) => selectedShops.add(s.idfulfilment_customer)); saveShops(); renderChips(); };
    panel.querySelector('.cb-none').onclick = () => { selectedShops.clear(); saveShops(); renderChips(); };
    const TAB_HELP = {
      single: 'Picklists with exactly the same products, per shop. Create batch = 1 batch of that combo.',
      grouped: 'Tick combos, put them in order, Create MEGAMULTI → 1 batch with every ticked combo after each other, named MEGAMULTI and given to who you pick. A comment marks every switch to the next combo.',
      opt: 'Auto batch: add people and turn it on. When someone has picked everything of their batch, they get the next one by themselves (fewest different products, BE pick-up last). Named BELGIE / MIX / NON BELGIE.\nEfficiency = picklists per different product (SKU) in their batches today. Higher = less walking.',
      iso: 'Picklists with a container that are not in a batch, picklists that are half picked, and picklists parked (ZAP / DAYSON / error person) for more than a day.',
    };
    function showTab(name) {
      tab = ['single', 'grouped', 'opt', 'iso'].includes(name) ? name : 'single';
      const was = selectedShops;
      selectedShops = tab === 'opt' ? shopsOpt : shopsGrp;
      if (was !== selectedShops) renderChips();
      panel.querySelectorAll('.cb-tab').forEach((x) => x.classList.toggle('on', x.dataset.tab === tab));
      $single.style.display = tab === 'single' ? '' : 'none';
      $grouped.style.display = tab === 'grouped' ? '' : 'none';
      $opt.style.display = tab === 'opt' && optShow ? '' : 'none';
      $auto.style.display = tab === 'opt' ? '' : 'none';
      $iso.style.display = tab === 'iso' ? '' : 'none';
      $snz.style.display = tab === 'iso' ? 'none' : ''; // the isolated check always takes only active picklists
      store.set('cb_tab', tab);
      const q = panel.querySelector('.cb-tabq');
      if (q) q.innerHTML = helpBtn(TAB_HELP[tab]);
      renderAuto();
      if (tab === 'opt') renderOpt();
      if (tab === 'iso') { renderIso(); if (isOpen() && !isoBusy) isoOpen(); }
    }
    panel.querySelectorAll('.cb-tab').forEach((t) => { t.onclick = () => showTab(t.dataset.tab); });
    const gear = panel.querySelector('.cb-gear');
    if (gear) gear.onclick = () => conf.openSettings(tab);
    // first tab only once everything below exists (the Optimized / Isolated tab use things defined further down)
    const firstTab = store.get('cb_tab', 'single');
    $grouped.style.display = $opt.style.display = $auto.style.display = $iso.style.display = 'none';
    setTimeout(() => showTab(firstTab), 0);

    function visibleShops() {
      const q = $search.value.trim().toLowerCase();
      return shops.filter((s) => !q || s.name.toLowerCase().includes(q));
    }
    function renderChips() {
      $shopBtn.textContent = `Shops (${selectedShops.size})${tab === 'opt' ? ' · optimized' : ''}`;
      $chips.innerHTML = '';
      for (const s of visibleShops()) {
        const c = document.createElement('button');
        c.className = 'cb-chip' + (selectedShops.has(s.idfulfilment_customer) ? ' on' : '');
        c.textContent = s.name;
        c.onclick = () => {
          const id = s.idfulfilment_customer;
          selectedShops.has(id) ? selectedShops.delete(id) : selectedShops.add(id);
          saveShops(); renderChips();
        };
        $chips.appendChild(c);
      }
    }

    // ---------- scan ----------
    async function scan() {
      if (busy) return;
      $single.innerHTML = '';
      $grouped.innerHTML = '';
      $opt.innerHTML = '';
      clearLog();
      lastGroups = null;
      shopOrder = [];
      orderByShop = new Map();
      bestCache.clear();
      multis = [];
      optGroups = [];
      optReady = false;
      taken.clear();
      autoPl = null; // auto fetches fresh too
      if (!allShops().size) { $status.textContent = 'No shops selected'; $shops.style.display = 'block'; return; }
      busy = true;
      $scanBtn.disabled = true;
      $snz.disabled = true;
      try {
        const ids = [...allShops()]; // both choices in one scan, every tab keeps to its own shops
        const counts = new Map();
        const all = [];
        const sts = statusesFor(snoozeMode);
        allowedStatus = new Set(sts);
        const prog = () => { let n = 0; counts.forEach((v) => (n += v)); $status.textContent = `Loading ${ids.length} shop${ids.length === 1 ? '' : 's'} · ${n} picklists…`; };
        prog();
        if (ids.length > 4) {
          // many shops: all open picklists in pages of 100 (4 at a time) and keep the chosen shops = way fewer calls
          const want = new Set(ids.map(String));
          for (const st of sts) {
            const list = await pagesFast(`/picklists?status=${st}`, (n) => { counts.set(`all|${st}`, n); prog(); });
            all.push(...list.filter((pl) => pl.status === st && want.has(String(pl.idfulfilment_customer))));
          }
        } else {
          await pool(ids, 3, async (id) => {
            for (const st of sts) {
              const list = await paginate(`/picklists?idfulfilment_customer=${id}&status=${st}`, (n) => { counts.set(`${id}|${st}`, n); prog(); });
              all.push(...list);
            }
          });
        }

        lastGroups = group(all);
        colorOf.clear();
        [...allShops()].sort((a, b) => shopName(a).localeCompare(shopName(b))).forEach((s, i) => colorOf.set(s, PALETTE[i % PALETTE.length]));
        const totals = new Map();
        lastGroups.forEach((g) => totals.set(g.shop, (totals.get(g.shop) || 0) + g.picklists.length));
        shopOrder = [...totals.keys()].sort((a, b) => totals.get(b) - totals.get(a));
        for (const shop of shopOrder) orderByShop.set(shop, optimize(lastGroups.filter((g) => g.shop === shop)).map((g) => g.id));

        const nSnz = snzCount(all);
        $status.textContent = `${all.length} picklists · ${lastGroups.length} combos · ${skippedSingles} singles skipped` +
          `${skippedParked ? ` · ${skippedParked} parked skipped` : ''} · ${allShops().size} shop${allShops().size === 1 ? '' : 's'}` +
          (snoozeMode === 'only' ? ' · only snoozed' : snoozeMode === 'with' ? ` · ${nSnz} snoozed in` : '');
      } catch (e) {
        $status.textContent = 'Error: ' + e.message;
      } finally {
        busy = false;
        $scanBtn.disabled = false;
        $snz.disabled = false;
        renderSingles();
        renderGrouped();
        renderOpt();
      }
    }

    // snoozed picklists are hidden in Picqer: wake them up first, then they go in the batch like the rest
    async function wakeUp(pls, onStep) {
      const sn = pls.filter(isSnoozed);
      if (!sn.length) return 0;
      let ok = 0, k = 0;
      await pool(sn, 3, async (pl) => {
        try { await apiRetry('POST', `/picklists/${pl.idpicklist}/snooze`, { snooze_until: null }, { retry5xx: true }); pl.status = 'new'; ok++; }
        catch (e) { log(`✗ unsnooze ${pl.picklistid || pl.idpicklist}: ${String(e.message).slice(0, 100)}`); }
        if (onStep) onStep(++k, sn.length);
      });
      log(`${ok}/${sn.length} snoozed picklist${sn.length === 1 ? '' : 's'} unsnoozed`);
      return sn.length;
    }
    const snzNote = (n) => (n ? `\n${n} snoozed picklist${n === 1 ? '' : 's'} get${n === 1 ? 's' : ''} unsnoozed first` : '');

    const itemsHtml = (g) => g.items.map((i) => `<div>${i.amount}× ${esc(i.name)} <small>${esc(i.code)}</small></div>`).join('');

    function card(shop, meta, controls, body) {
      const c = colorOf.get(shop) || '#64748b';
      return `<section class="cb-card" style="--c:${c};--t:${c}14">
        <header class="cb-card-hd">${controls.left || ''}<span class="cb-dot"></span><b>${esc(shopName(shop))}</b><small>${meta}</small><span class="cb-sp"></span>${controls.right || ''}</header>
        ${body}</section>`;
    }

    // ---------- tab 4: isolated = open picklist with a picking container linked, but not in a batch ----------
    // 1) all open picklists (status "new" = active, snoozed / paused / closed left out)
    // 2) the ones in a batch are fine, skip them
    // 3) only for the rest: ask Picqer if a container is linked to that picklist
    const ageOf = (s) => {
      const t = s ? new Date(String(s).replace(' ', 'T')).getTime() : NaN;
      if (!isFinite(t)) return '';
      const m = Math.max(0, Math.round((Date.now() - t) / 60000));
      return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} days`;
    };
    const boxName = (c) => { const n = String(c.name == null ? c.idpicking_container : c.name).trim(); return /^container/i.test(n) ? n : `Container ${n}`; };
    // isoStop: declared at the top (scan uses pagesFast too)
    // pages of 100, 4 at a time
    async function pagesFast(path, onPage) {
      const out = [];
      const seen = new Set();
      const sep = path.includes('?') ? '&' : '?';
      for (let off = 0, done = false; !done && off < 200000; off += 4 * PAGE) {
        const pages = await Promise.all([0, 1, 2, 3].map((i) => apiRetry('GET', `${path}${sep}offset=${off + i * PAGE}`, null, { retry5xx: true }).then((p) => p || [])));
        for (const p of pages) {
          for (const x of p) { const k = String(x.idpicklist); if (!seen.has(k)) { seen.add(k); out.push(x); } }
          if (p.length < PAGE) done = true;
        }
        if (onPage) onPage(out.length);
        if (isoStop) break;
      }
      return out;
    }
    async function isoCheck() {
      if (isoBusy) return;
      isoBusy = true;
      isoStop = false;
      isoErr = '';
      const setProg = (t) => { isoProg = t; const el = $iso.querySelector('.cb-iso-prog'); if (el) el.textContent = t; };
      setProg('open picklists…');
      renderIso();
      try {
        await loadWarehouses();
        const wid = isoWid(); // the dropdown, else the auto batch warehouse (Bunsenstraat); empty = all
        const key = isoKey();
        loadUsers().catch(() => {});
        const open = (await pagesFast(`/picklists?status=new${wid ? `&idwarehouse=${encodeURIComponent(wid)}` : ''}`, (n) => setProg(`open picklists ${n}…`)))
          .filter((pl) => pl.status === 'new' && (!wid || String(pl.idwarehouse) === String(wid)));
        const free = open.filter((pl) => !pl.idpicklist_batch);
        const inBatch = open.length - free.length;
        const list = [];
        let k = 0, bad = 0, badMsg = '';
        setProg(`${open.length} open · ${inBatch} in a batch · containers…`);
        // 1 call per picklist without a batch (Picqer has tens of thousands of containers, so reading them all is slower)
        // a picklist that had no container and did not change since is skipped for 10 min (shared by tabs) → a re-check is mostly instant
        let neg = {};
        try { neg = JSON.parse(localStorage.getItem(LS_ISONEG) || '{}') || {}; } catch (_) {}
        const negNew = {}, ver = (pl) => String(pl.updated || pl.updated_at || '');
        const todo = free.filter((pl) => {
          const n = neg[pl.idpicklist];
          if (n && n[0] === ver(pl) && Date.now() - n[1] < 10 * 60000) { negNew[pl.idpicklist] = n; k++; return false; }
          return true;
        });
        await pool(todo, 8, async (pl) => {
          if (isoStop) return;
          try {
            const r = await apiRetry('GET', `/picking-containers?idpicklist=${pl.idpicklist}`, null, { retry5xx: true });
            const boxes = (Array.isArray(r) ? r : r ? [r] : []).filter((c) => c && String(c.idpicklist) === String(pl.idpicklist));
            if (boxes.length) list.push({ pl, boxes });
            else negNew[pl.idpicklist] = [ver(pl), Date.now()];
          } catch (e) { bad++; badMsg = e.message || String(e); }
          setProg(`${open.length} open · ${inBatch} in a batch · containers ${++k}/${free.length}…`);
        });
        list.sort((a, b) => String(a.pl.created || '').localeCompare(String(b.pl.created || '')));
        [...new Set(list.map((x) => x.pl.idfulfilment_customer))].sort((a, b) => shopName(a).localeCompare(shopName(b)))
          .forEach((s, i) => isoColor.set(s, colorOf.get(s) || PALETTE[i % PALETTE.length]));
        // half picked (something picked, not everything) and parked (zap / dayson / error person) for more than a day
        const tot = (pl) => +(pl.totalproducts ?? pl.total_products ?? 0) || (pl.products || []).reduce((n, p) => n + (+p.amount || 0), 0);
        const got = (pl) => +(pl.totalpicked ?? pl.total_picked ?? 0) || (pl.products || []).reduce((n, p) => n + (+p.amount_picked || 0), 0);
        const ageMs = (pl) => Date.now() - Date.parse(String(pl.updated || pl.created || '').replace(' ', 'T'));
        const half = open.filter((pl) => { const g = got(pl), t = tot(pl); return g > 0 && g < t; })
          .sort((a, b) => ageMs(b) - ageMs(a)).map((pl) => ({ pl, got: got(pl), tot: tot(pl) }));
        const parked = open.filter((pl) => pl.assigned_to_iduser != null && SKIP_USERS.includes(String(pl.assigned_to_iduser)) && ageMs(pl) > 86400000)
          .sort((a, b) => ageMs(b) - ageMs(a));
        isoData = { list, half, parked, nOpen: open.length, nInBatch: inBatch, nChecked: k, nFree: free.length, stopped: isoStop, wh: wid ? whNameOf(wid) : '' };
        isoAt = Date.now();
        try { localStorage.setItem(LS_ISONEG, JSON.stringify(negNew)); } catch (_) {}
        if (!isoStop) try { localStorage.setItem(key, JSON.stringify({ at: isoAt, data: isoData })); } catch (_) { try { localStorage.removeItem(key); } catch (__) {} }
        if (bad) isoErr = `${bad} picklist${bad === 1 ? '' : 's'} could not be checked (${badMsg})`;
      } catch (e) {
        isoErr = e.message || String(e);
      } finally {
        isoBusy = false;
        renderIso();
      }
    }
    function renderIso() {
      if (tab !== 'iso') return;
      const hm = (t) => new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
      const whName = (id) => ((warehouses || []).find((w) => w.idwarehouse === id) || {}).name || '';
      const userName = (id) => ((users || []).find((u) => u.id === String(id)) || {}).name || `#${id}`;
      const list = isoData ? isoData.list : [];
      const multiWh = new Set(list.map((x) => x.pl.idwarehouse)).size > 1;
      const info = isoBusy ? `<span class="cb-iso-prog">${esc(isoProg)}</span>${isoData ? ` · showing ${hm(isoAt)} meanwhile` : ''}`
        : isoData ? `checked ${hm(isoAt)}${isoData.wh ? ` · only ${isoData.wh}` : ''} · ${isoData.nOpen} open picklists · ${isoData.nInBatch} in a batch · ${isoData.nChecked}${isoData.stopped ? ` of ${isoData.nFree}` : ''} without a batch checked for a container${isoData.stopped ? ' · stopped' : ''}`
        : 'Open picklists (not snoozed or paused) that have a container but are not in a batch';
      const whs = (warehouses || []).filter((w) => w.active !== false);
      const cur = isoWh === 'all' ? 'all' : isoWid();
      const whSel = whs.length > 1 ? `<select class="cb-isowh" title="Warehouse to check"${isoBusy ? ' disabled' : ''}>${whs.map((w) => `<option value="${esc(String(w.idwarehouse))}"${String(w.idwarehouse) === String(cur) ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}<option value="all"${cur === 'all' || !cur ? ' selected' : ''}>All warehouses</option></select>` : '';
      let html = `<div class="cb-isobar">${whSel}${isoBusy ? '<button class="cb-btn" data-act="isostop">Stop</button>' : `<button class="cb-btn" data-act="isocheck">${isoData ? 'Check again' : 'Check'}</button>`}
        <span class="cb-muted">${info}</span><span class="cb-sp"></span>${list.length && !isoBusy ? '<button class="cb-btn" data-act="isocopy">Copy list</button>' : ''}</div>`;
      if (isoErr && !isoBusy) html += `<div class="cb-isocount cb-warn">⚠ ${esc(isoErr)}</div>`;
      if (isoData) { // while checking again the last result stays visible
        if (!list.length) html += `<div class="cb-empty">No isolated picklists${isoData.stopped ? ' so far' : ''}. Every open picklist with a container is in a batch</div>`;
        else {
          html += `<div class="cb-isocount"><b>${list.length}</b> isolated picklist${list.length === 1 ? '' : 's'} · oldest first</div>`;
          const shopsIn = [...new Set(list.map((x) => x.pl.idfulfilment_customer))].sort((a, b) => shopName(a).localeCompare(shopName(b)));
          html += shopsIn.map((shop) => {
            const rows = list.filter((x) => x.pl.idfulfilment_customer === shop);
            const c = isoColor.get(shop) || '#64748b';
            return `<section class="cb-card" style="--c:${c};--t:${c}14"><header class="cb-card-hd"><span class="cb-dot"></span><b>${esc(shopName(shop))}</b><small>${rows.length} isolated</small></header>
              ${rows.map(({ pl, boxes }) => {
                const units = (pl.products || []).reduce((n, p) => n + (+p.amount || 0), 0) || +pl.totalproducts || 0;
                return `<div class="cb-row cb-isorow">
                  <div class="cb-items"><div><a href="/picklists/${pl.idpicklist}" target="_blank"><b>${esc(pl.picklistid || pl.idpicklist)}</b></a> · <b>${esc(boxes.map(boxName).join(', '))}</b></div>
                  <small>${units ? `${units} unit${units === 1 ? '' : 's'} · ` : ''}${pl.created ? `made ${ageOf(pl.created)} ago` : ''}${pl.assigned_to_iduser ? ` · assigned to ${esc(userName(pl.assigned_to_iduser))}` : ''}${multiWh && whName(pl.idwarehouse) ? ` · ${esc(whName(pl.idwarehouse))}` : ''}</small></div>
                  ${hlBadge(hasHlTag(pl) ? 1 : 0)}
                  <a class="cb-go" href="/picklists/${pl.idpicklist}" target="_blank">Open</a>
                </div>`;
              }).join('')}</section>`;
          }).join('');
        }
      }
      if (isoData && !isoBusy) {
        const pRow = (pl, extra) => `<div class="cb-row cb-isorow"><div class="cb-items"><div><a href="/picklists/${pl.idpicklist}" target="_blank"><b>${esc(pl.picklistid || pl.idpicklist)}</b></a> · ${esc(shopName(pl.idfulfilment_customer))}</div>
          <small>${extra}${pl.created ? ` · made ${ageOf(pl.created)} ago` : ''}${pl.assigned_to_iduser ? ` · ${esc(userName(pl.assigned_to_iduser))}` : ''}${pl.idpicklist_batch ? ' · in a batch' : ''}</small></div>
          <a class="cb-go" href="/picklists/${pl.idpicklist}" target="_blank">Open</a></div>`;
        const half = isoData.half || [], parked = isoData.parked || [];
        html += `<section class="cb-card" style="--c:#f97316;--t:#f9731614"><header class="cb-card-hd"><span class="cb-dot"></span><b>Half picked</b><small>${half.length} · something picked, not everything</small></header>
          ${half.map((x) => pRow(x.pl, `<b>${x.got}/${x.tot}</b> picked`)).join('') || '<div class="cb-empty">none</div>'}</section>`;
        html += `<section class="cb-card" style="--c:#64748b;--t:#64748b14"><header class="cb-card-hd"><span class="cb-dot"></span><b>Parked for more than a day</b><small>${parked.length} · ZAP / DAYSON / error person</small></header>
          ${parked.map((pl) => pRow(pl, 'parked')).join('') || '<div class="cb-empty">none</div>'}</section>`;
      }
      $iso.innerHTML = html;
    }
    $iso.addEventListener('change', (e) => {
      const sel = e.target.closest('.cb-isowh');
      if (!sel || isoBusy) return;
      isoWh = sel.value;
      try { localStorage.setItem('pq_iso_wh', isoWh); } catch (_) {}
      isoLoad(); isoErr = '';
      renderIso();
      if (!isoData || Date.now() - isoAt > 5 * 60000) isoCheck();
    });
    $iso.addEventListener('click', async (e) => {
      const el = e.target.closest('[data-act]');
      if (!el) return;
      if (el.dataset.act === 'isocheck') isoCheck();
      else if (el.dataset.act === 'isostop') { isoStop = true; el.textContent = 'Stopping…'; el.disabled = true; }
      else if (el.dataset.act === 'isocopy' && isoData) {
        const txt = isoData.list.map(({ pl, boxes }) => `${pl.picklistid || pl.idpicklist}\t${boxes.map(boxName).join(', ')}\t${shopName(pl.idfulfilment_customer)}`).join('\n');
        try { await navigator.clipboard.writeText(txt); el.textContent = 'Copied ✓'; } catch (_) { el.textContent = 'Copy failed'; }
      }
    });

    // ---------- tab 1: one batch per combo ----------
    function renderSingles() {
      if (!lastGroups) return;
      if (!lastGroups.length) { $single.innerHTML = '<div class="cb-empty">No matching combos</div>'; return; }
      $single.innerHTML = shopOrder.filter(inGrp).map((shop) => {
        const list = lastGroups.filter((g) => g.shop === shop).sort((a, b) => b.picklists.length - a.picklists.length);
        const n = list.reduce((s, g) => s + g.picklists.length, 0);
        return card(shop, `${list.length} combos · ${n} picklists`, {}, list.map((g) => {
          const be = g.used ? 0 : hlCount(g.picklists);
          return `
          <div class="cb-row${be ? ' cb-be' : ''}">
            <div class="cb-count">${g.picklists.length}x</div>
            <div class="cb-items">${itemsHtml(g)}</div>
            ${hlBadge(be)}
            ${snzBadge(g.used ? 0 : snzCount(g.picklists))}
            <button class="cb-go" data-act="one" data-g="${g.id}" ${g.used ? 'disabled' : ''}>${g.used ? esc(g.usedLabel || 'Done') : 'Create batch'}</button>
          </div>`;
        }).join(''));
      }).join('');
    }

    $single.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act="one"]');
      if (b && !b.disabled) createOne(byId.get(b.dataset.g), b);
    });

    async function createOne(g, btn) {
      if (busy || !g) return;
      if (!confirm(`Create batch with ${g.picklists.length} picklists?${snzNote(snzCount(g.picklists))}`)) return;
      busy = true;
      btn.disabled = true;
      btn.textContent = 'Creating…';
      try {
        await wakeUp(g.picklists, (k, n) => { btn.textContent = `Unsnoozing ${k}/${n}…`; });
        btn.textContent = 'Creating…';
        const be = g.picklists.filter(hasHlTag);
        const ids = g.picklists.filter((p) => !hasHlTag(p)).concat(be).map((p) => p.idpicklist);
        const { batch: res, failed } = await createBatchBeLast(ids, new Set(be.map((p) => p.idpicklist)));
        g.used = true;
        g.usedLabel = `Batch ${res.picklist_batchid}`;
        markTaken(ids.filter((id) => !failed.includes(id)));
        if (failed.length) log(`⚠ Batch ${res.picklist_batchid}: ${failed.length} picklist${failed.length === 1 ? '' : 's'} could not go in (not open anymore?)`);
        log(`✓ Batch ${res.picklist_batchid} · ${ids.length - failed.length} picklists · ${comboLabel(g.items)}${be.length ? ` · ${be.length} ${HL_LABEL} last` : ''}`);
      } catch (e) {
        alert('Failed: ' + e.message);
      } finally {
        busy = false;
        renderSingles();
        renderGrouped();
        renderOpt();
      }
    }

    // ---------- tab 2: one grouped batch ----------

    // biggest grouped batch of one shop with at most k different products: the combos that give the most picklists.
    // Greedy from every combo as a start (combos that add no new SKU always go in), keep the best.
    function bestWithin(list, k) {
      const gs = list.map((g) => ({ g, codes: new Set(g.items.map((i) => i.code)), n: g.picklists.length })).filter((x) => x.codes.size <= k);
      let best = { n: 0, ids: new Set() };
      for (const seed of gs) {
        const S = new Set(seed.codes), ids = new Set([seed.g.id]);
        let n = seed.n;
        for (;;) {
          let pick = null, score = -1;
          for (const x of gs) {
            if (ids.has(x.g.id)) continue;
            let add = 0;
            for (const c of x.codes) if (!S.has(c)) add++;
            if (S.size + add > k) continue;
            const sc = add === 0 ? Infinity : x.n / add;
            if (sc > score || (sc === score && pick && x.n > pick.n)) { score = sc; pick = x; }
          }
          if (!pick) break;
          ids.add(pick.g.id); n += pick.n;
          for (const c of pick.codes) S.add(c);
        }
        if (n > best.n) best = { n, ids };
      }
      return best.ids;
    }
    const beFirst = () => store.get('cb_befirst', false) === true;
    const gSize = () => Math.max(0, parseInt(store.get('cb_gsize', 0), 10) || 0); // max picklists per grouped batch, 0 = no limit
    function renderGrouped() {
      if (!lastGroups) return;
      const shopsLeft = shopOrder.filter((s) => inGrp(s) && orderedGroups(s).length);
      if (!shopsLeft.length) { $grouped.innerHTML = `<div class="cb-empty">${lastGroups.length ? 'Nothing left to group' : 'No matching combos'}</div>`; return; }
      let html = '';
      shopsLeft.forEach((shop, si) => {
        const list = orderedGroups(shop);
        const nSel = list.filter((g) => g.checked).length;
        const n = list.reduce((s, g) => s + g.picklists.length, 0);
        const hasRanks = FLYER_ORDER.length > 0 && list.some((g) => flyerRank(g) < FLYER_ORDER.length);
        let lastSel = null, lastRow = null, lastRank = null;
        const rows = list.map((g, idx) => {
          let sub = '';
          if (hasRanks) {
            const r = flyerRank(g);
            if (r !== lastRank) { sub = `<div class="cb-sub">${esc(r < FLYER_ORDER.length ? FLYER_ORDER[r] : 'other')}</div>`; lastRank = r; }
          }
          const ref = g.checked ? lastSel : lastRow;
          const d = ref ? diff(ref, g) : null;
          const badge = d == null
            ? '<span class="cb-delta cb-ds">start</span>'
            : `<span class="cb-delta ${d <= 1 ? 'cb-dg' : d <= 3 ? 'cb-da' : 'cb-dr'}" title="${d} product${d === 1 ? '' : 's'} change vs the ${g.checked ? 'previous selected' : 'previous'} combo">${d} change${d === 1 ? '' : 's'}</span>`;
          if (g.checked) lastSel = g;
          lastRow = g;
          const be = hlCount(g.picklists);
          return `${sub}<div class="cb-row${g.checked ? ' on' : ''}${be ? ' cb-be' : ''}" data-g="${g.id}">
            <input type="checkbox" class="cb-chk" data-act="chk" ${g.checked ? 'checked' : ''}>
            <div class="cb-count">${g.picklists.length}x</div>
            <div class="cb-items">${itemsHtml(g)}</div>
            ${hlBadge(be)}
            ${snzBadge(snzCount(g.picklists))}
            ${badge}
            <div class="cb-ord"><button data-act="up" ${idx === 0 ? 'disabled' : ''}>▲</button><button data-act="down" ${idx === list.length - 1 ? 'disabled' : ''}>▼</button></div>
          </div>`;
        }).join('');
        const left = `<input type="checkbox" class="cb-chk" data-act="shopchk" data-shop="${shop}" title="Select whole shop" ${nSel && nSel === list.length ? 'checked' : ''} data-ind="${nSel > 0 && nSel < list.length ? 1 : 0}">`;
        const mk = (store.get('cb_maxsku', {}) || {})[shop] || '';
        const right = `<span class="cb-maxsku" title="Max different products (SKUs) for this shop: picks the combos that give the most picklists with at most that many SKUs"><input type="number" min="1" max="99" placeholder="max" value="${esc(String(mk))}" data-shop="${shop}"><button class="cb-btn" data-act="maxsku" data-shop="${shop}">SKUs ✓</button></span><div class="cb-ord"><button data-act="sup" data-shop="${shop}" ${si === 0 ? 'disabled' : ''}>▲</button><button data-act="sdown" data-shop="${shop}" ${si === shopsLeft.length - 1 ? 'disabled' : ''}>▼</button></div>`;
        const sel = list.filter((g) => g.checked);
        html += card(shop, `${list.length} combos · ${n} picklists · ${skuCount(list)} SKUs${nSel ? ` · <b>${nSel} selected · ${skuCount(sel)} SKUs</b>` : ''}`, { left, right }, rows);
      });
      html += `<div class="cb-bar">
        <div class="cb-strip"></div>
        <div class="cb-barrow"><div class="cb-sum"></div>
          <div class="cb-acts"><select class="cb-sel cb-gbe" title="Where the ${esc(HL_LABEL)} picklists go in the MEGAMULTI"><option value="last"${!beFirst() ? ' selected' : ''}>${esc(HL_LABEL)} last per combo</option><option value="first"${beFirst() ? ' selected' : ''}>${esc(HL_LABEL)} all first</option></select><select class="cb-sel cb-gassign" title="Who picks this MEGAMULTI">${assignOptions(gAssign)}</select><span class="cb-maxsku" title="Max picklists per batch. Empty = everything in 1 batch. More picklists than this = split into several MEGAMULTI batches, in the same order"><input type="number" class="cb-gsize" min="1" max="999" placeholder="all" value="${esc(String(gSize() || ''))}"> per batch</span><button class="cb-btn" data-act="opt">Optimize order</button><button class="cb-go" data-act="create">Create MEGAMULTI</button></div></div>
      </div>`;
      $grouped.innerHTML = html;
      $grouped.querySelectorAll('[data-ind="1"]').forEach((el) => (el.indeterminate = true));
      if (!users && !usersErr && !usersJob) loadUsers().then(() => { const sel = $grouped.querySelector('.cb-gassign'); if (sel) sel.innerHTML = assignOptions(gAssign); });
      refreshFooter();
    }

    // selected combos -> per shop (in batch order): how many different products
    function shopSkus(seq) {
      const out = [];
      for (const g of seq) {
        let x = out.find((o) => o.shop === g.shop);
        if (!x) out.push((x = { shop: g.shop, gs: [] }));
        x.gs.push(g);
      }
      return out.map((x) => ({ shop: x.shop, skus: skuCount(x.gs) }));
    }

    function selectedSeq() {
      const out = [];
      for (const shop of shopOrder) if (inGrp(shop)) for (const g of orderedGroups(shop)) if (g.checked) out.push(g);
      return out;
    }

    function refreshFooter() {
      const $sum = $grouped.querySelector('.cb-sum');
      if (!$sum) return;
      const $strip = $grouped.querySelector('.cb-strip');
      const go = $grouped.querySelector('[data-act="create"]');
      const opt = $grouped.querySelector('[data-act="opt"]');
      const seq = selectedSeq();
      const n = seq.reduce((s, g) => s + g.picklists.length, 0);
      const changes = seqChanges(seq);
      const nShops = new Set(seq.map((g) => g.shop)).size;
      const wh = new Set(seq.map((g) => g.warehouse)).size;
      const nBe = seq.reduce((s, g) => s + hlCount(g.picklists), 0);
      const nSnz = seq.reduce((s, g) => s + snzCount(g.picklists), 0);
      const perShop = shopSkus(seq);
      $sum.innerHTML = seq.length
        ? `<b>${n}</b> picklists · ${seq.length} combos${nShops > 1 ? ` · ${nShops} shops` : ''} · <b>${changes}</b> product change${changes === 1 ? '' : 's'}` +
          `${nBe ? ` · ${nBe} ${esc(HL_LABEL)} ${beFirst() ? 'first' : 'last per combo'}` : ''}${nSnz ? ` · ${nSnz} snoozed` : ''}${wh > 1 ? ' · <span class="cb-warn">mixed warehouses</span>' : ''}` +
          `<div class="cb-shopskus">${perShop.map((x) => `<span style="--c:${colorOf.get(x.shop) || '#64748b'}"><i></i>${esc(shopName(x.shop))} <b>${x.skus}</b> SKU${x.skus === 1 ? '' : 's'}</span>`).join('')}` +
          `${perShop.length > 1 ? `<span class="cb-muted">${skuCount(seq)} SKUs total</span>` : ''}</div>`
        : '<span class="cb-muted">Tick combos or a whole shop</span>';
      if (seq.length && gSize() && n > gSize()) $sum.insertAdjacentHTML('afterbegin', `<b>${Math.ceil(n / gSize())} batches</b> of max ${gSize()} · `);
      go.textContent = seq.length && gSize() && n > gSize() ? `Create ${Math.ceil(n / gSize())} MEGAMULTIs` : 'Create MEGAMULTI';
      $strip.innerHTML = seq.map((g, i) => `<span class="cb-cube" style="--c:${colorOf.get(g.shop) || '#64748b'}${i && seq[i - 1].shop !== g.shop ? ';margin-left:10px' : ''}" title="${esc(shopName(g.shop))} · ${esc(comboLabel(g.items))}">${g.picklists.length}</span>`).join('');
      $strip.style.display = seq.length ? '' : 'none';
      let best = 0;
      for (const shop of shopOrder) {
        const sel = orderedGroups(shop).filter((g) => g.checked);
        if (sel.length > 1) best += bestChanges(sel);
      }
      const save = changes - best;
      opt.textContent = save > 0 ? `Optimize · −${save} change${save === 1 ? '' : 's'}` : 'Optimize order';
      opt.classList.toggle('hot', save > 0);
      go.disabled = busy || !seq.length || wh > 1;
    }

    function optimizeAll() {
      for (const shop of shopOrder) {
        const list = orderedGroups(shop);
        const sel = list.filter((g) => g.checked), rest = list.filter((g) => !g.checked);
        const ordered = sel.length ? optimize(sel).concat(optimize(rest)) : optimize(list);
        orderByShop.set(shop, ordered.map((g) => g.id));
      }
    }

    $grouped.addEventListener('change', (e) => {
      if (e.target.matches('.cb-gassign')) { gAssign = e.target.value; store.set('cb_gassign', gAssign); }
      if (e.target.matches('.cb-gbe')) { store.set('cb_befirst', e.target.value === 'first'); refreshFooter(); }
      if (e.target.matches('.cb-gsize')) { store.set('cb_gsize', Math.max(0, parseInt(e.target.value, 10) || 0)); refreshFooter(); }
    });
    $grouped.addEventListener('keydown', (e) => { // Enter in a max SKUs box = pick
      if (e.key === 'Enter' && e.target.matches('.cb-maxsku input')) { e.preventDefault(); $grouped.querySelector(`[data-act="maxsku"][data-shop="${e.target.dataset.shop}"]`)?.click(); }
    });
    $grouped.addEventListener('click', (e) => {
      if (busy) return;
      const el = e.target.closest('[data-act]');
      const row = e.target.closest('.cb-row');
      const g = row && byId.get(row.dataset.g);
      if (!el) { if (g) { g.checked = !g.checked; renderGrouped(); } return; }
      if (el.disabled) return;
      const act = el.dataset.act;
      if (act === 'chk' && g) { g.checked = el.checked; renderGrouped(); }
      else if (act === 'maxsku') {
        const shop = Number(el.dataset.shop), inp = $grouped.querySelector(`.cb-maxsku input[data-shop="${shop}"]`), k = Math.max(1, parseInt(inp && inp.value, 10) || 0);
        if (!k) return;
        const all = store.get('cb_maxsku', {}) || {}; all[shop] = k; store.set('cb_maxsku', all);
        const pick = bestWithin(orderedGroups(shop), k);
        orderedGroups(shop).forEach((x) => (x.checked = pick.has(x.id)));
        if (!pick.size) alert(`No combo of ${shopName(shop)} fits in ${k} SKU${k === 1 ? '' : 's'}`);
        renderGrouped();
      }
      else if (act === 'shopchk') { const shop = Number(el.dataset.shop); orderedGroups(shop).forEach((x) => (x.checked = el.checked)); renderGrouped(); }
      else if ((act === 'up' || act === 'down') && g) {
        const ids = orderedGroups(g.shop).map((x) => x.id);
        const i = ids.indexOf(g.id), j = act === 'up' ? i - 1 : i + 1;
        if (j < 0 || j >= ids.length) return;
        [ids[i], ids[j]] = [ids[j], ids[i]];
        orderByShop.set(g.shop, ids);
        renderGrouped();
      } else if (act === 'sup' || act === 'sdown') {
        const shop = Number(el.dataset.shop);
        const vis = shopOrder.filter((s) => orderedGroups(s).length);
        const i = vis.indexOf(shop), j = act === 'sup' ? i - 1 : i + 1;
        if (i < 0 || j < 0 || j >= vis.length) return;
        [vis[i], vis[j]] = [vis[j], vis[i]];
        shopOrder = vis.concat(shopOrder.filter((s) => !vis.includes(s)));
        renderGrouped();
      } else if (act === 'opt') { optimizeAll(); renderGrouped(); }
      else if (act === 'create') createGrouped(selectedSeq(), el);
    });

    async function createGrouped(seq, go) {
      if (busy || !seq.length) return;
      const total = seq.reduce((s, g) => s + g.picklists.length, 0);
      const nShops = new Set(seq.map((g) => g.shop)).size;
      // letter order: combo after combo, inside each combo the BE pick-up picklists last
      // or (option) every BE pick-up picklist first, so that is done, then the combos as usual
      const fullPlan = beFirst()
        ? seq.flatMap((g) => g.picklists.filter(hasHlTag)).concat(seq.flatMap((g) => g.picklists.filter((p) => !hasHlTag(p))))
        : seq.flatMap((g) => g.picklists.filter((p) => !hasHlTag(p)).concat(g.picklists.filter(hasHlTag)));
      const size = gSize() && gSize() < fullPlan.length ? gSize() : fullPlan.length;
      const chunks = [];
      for (let i = 0; i < fullPlan.length; i += size) chunks.push(fullPlan.slice(i, i + size));
      const nBeAll = fullPlan.filter(hasHlTag).length;
      const nSnz = snzCount(fullPlan);
      if (!confirm(`Create ${chunks.length > 1 ? `${chunks.length} batches (${chunks.map((c) => c.length).join(' + ')})` : '1 batch'} with ${total} picklists · ${seq.length} combos${nShops > 1 ? ` · ${nShops} shops` : ''}, in this order?` +
        `\nSKUs: ${shopSkus(seq).map((x) => `${shopName(x.shop)} ${x.skus}`).join(' · ')}` +
        `${nBeAll ? `\n${nBeAll} ${HL_LABEL} picklist${nBeAll === 1 ? '' : 's'} ${beFirst() ? 'go first in the batch (all of them), then the combos' : 'go last in their combo'}` : ''}${snzNote(nSnz)}`)) return;
      busy = true;
      $scanBtn.disabled = true;
      $grouped.querySelectorAll('button, input').forEach((el) => (el.disabled = true));
      clearLog();
      const t0 = Date.now();
      const secs = () => Math.round((Date.now() - t0) / 1000);
      const comboOf = new Map();
      seq.forEach((g) => g.picklists.forEach((p) => comboOf.set(p.idpicklist, g)));
      const ref = (pid) => ((comboOf.get(pid) || { picklists: [] }).picklists.find((p) => p.idpicklist === pid) || {}).picklistid || pid;
      let batchId = null, batchNr = null;
      const made = []; // chunks that became a batch: [{ nr, ids }]
      try {
        await wakeUp(fullPlan, (k, n) => { go.textContent = `Unsnoozing ${k}/${n}…`; });
        for (let ci = 0; ci < chunks.length; ci++) {
        const plan = chunks[ci], total = plan.length, part = chunks.length > 1 ? ` (${ci + 1}/${chunks.length})` : '';
        const nBe = plan.filter(hasHlTag).length;
        const runs = [];
        plan.forEach((p) => { const g = comboOf.get(p.idpicklist); if (runs[runs.length - 1] !== g) runs.push(g); });
        batchId = null; batchNr = null;
        go.textContent = `Creating batch${part}…`;
        // first call: the first run of 1 combo all at once
        let first = 1;
        while (first < plan.length && comboOf.get(plan[first].idpicklist) === runs[0] && hasHlTag(plan[first]) === hasHlTag(plan[0])) first++;
        const batch = await apiRetry('POST', '/picklists/batches', { idpicklists: plan.slice(0, first).map((p) => p.idpicklist), type: 'normal' });
        batchId = batch.idpicklist_batch;
        batchNr = batch.picklist_batchid;
        await nameBatch(batchId, 'MEGAMULTI');
        if (gAssign) {
          try { await apiRetry('POST', `/picklists/batches/${batchId}/assign`, { iduser: Number(gAssign) }); log(`→ assigned to ${userName(gAssign)}`); }
          catch (e) { log(`⚠ assign failed: ${String(e.message).slice(0, 100)}`); }
        }
        made.push({ nr: batchNr, ids: plan.map((p) => p.idpicklist) });
        let added = first;
        log(`Batch ${batchNr}${part} created · ${added} picklists`);

        // the rest in the planned order -> slots (A, B, C...) follow it, BE pick-up gets the last ones.
        // ONE BY ONE on purpose: adding several at the same time makes Picqer
        // hand out the same slot letter twice (G, G, G, G) and auto-next skips them.
        const failed = [];
        for (let k = first; k < plan.length; k++) {
          const pid = plan[k].idpicklist;
          go.textContent = `Adding ${added}/${total}${part}${hasHlTag(plan[k]) ? ` · ${HL_LABEL}` : ''} · ${secs()}s`;
          try { await apiRetry('POST', `/picklists/batches/${batchId}/picklists`, { idpicklist: pid }, { retry5xx: true }); }
          catch (e) { failed.push(pid); log(`✗ ${ref(pid)}: ${String(e.message).slice(0, 120)}`); }
          added++;
        }

        // read the real order back, then 1 comment per combo switch
        go.textContent = 'Checking order…';
        const fresh = await apiRetry('GET', `/picklists/batches/${batchId}`, null, { retry5xx: true });
        const order = [...((fresh && fresh.picklists) || [])].sort(aliasSort);
        const slotCount = new Map();
        order.forEach((p) => p.alias && slotCount.set(p.alias, (slotCount.get(p.alias) || 0) + 1));
        const dups = [...slotCount].filter(([, c]) => c > 1).map(([a]) => a);
        if (dups.length) log(`⚠ Same slot letter twice: ${dups.join(', ')} · auto-next 3.1 still goes through all of them`);

        const toMark = [];
        let prev = null;
        for (const p of order) {
          const g = comboOf.get(p.idpicklist);
          if (!g) continue;
          if (prev && g !== prev) toMark.push({ p, g, prev });
          prev = g;
        }
        const expected = Math.max(0, runs.length - 1); // switches in the plan (the BE tail can repeat a combo)
        if (toMark.length > expected) {
          log(`✗ Picqer mixed the combos (${toMark.length} switches instead of ${expected}). NO comments placed.`);
          log(`  Order: ${order.map((p) => p.alias || p.picklistid).join(' ')}`);
          alert(`Batch ${batchNr} made but Picqer did not keep the combo order.\nNo comments placed. Check the log.`);
        } else {
          let c = 0;
          go.textContent = `Comments 0/${toMark.length}…`;
          await pool(toMark, 4, async ({ p, g, prev: pg }) => {
            const body = g.shop !== pg.shop
              ? `${MARKER} SHOP: ${shopName(g.shop)} ; ${g.items.map((i) => `+ ${i.amount}x ${i.name}`).join(' ; ')}`
              : `${MARKER} ${comboDiff(pg.items, g.items)}`;
            try { await apiRetry('POST', `/picklists/${p.idpicklist}/comments`, { body }); }
            catch (e) { log(`✗ comment ${p.picklistid}: ${String(e.message).slice(0, 80)}`); }
            go.textContent = `Comments ${++c}/${toMark.length}…`;
          });
        }
        const inBatch = order.filter((p) => comboOf.has(p.idpicklist)).length;
        const beIds = new Set(plan.filter(hasHlTag).map((p) => p.idpicklist));
        // every combo: once a BE pick-up came, no normal one of that combo after it
        const beSeen = new Set();
        let lastOk = true;
        for (const p of order) {
          const g = comboOf.get(p.idpicklist);
          if (!g) continue;
          if (beIds.has(p.idpicklist)) beSeen.add(g); else if (beSeen.has(g)) lastOk = false;
        }
        log(`✓ Batch ${batchNr} · ${inBatch}/${total} picklists · ${toMark.length} switches · ${seqChanges(runs)} product changes` +
          `${nBe ? ` · ${nBe} ${HL_LABEL} ${lastOk ? 'last in their combo' : 'NOT all last in their combo, check the batch'}` : ''} · ${secs()}s${failed.length ? ` · ${failed.length} failed` : ''}`);
        }
      } catch (e) {
        log('✗ ' + e.message);
        alert('Failed: ' + e.message);
      } finally {
        if (made.length === chunks.length) {
          const label = made.length > 1 ? `In batches ${made.map((m) => m.nr).join(', ')}` : `In batch ${batchNr}`;
          seq.forEach((g) => { g.used = true; g.usedLabel = label; });
          markTaken(seq.flatMap((g) => g.picklists.map((p) => p.idpicklist)));
        } else if (made.length) markTaken(made.flatMap((m) => m.ids)); // stopped halfway: only what went in a batch
        busy = false;
        $scanBtn.disabled = false;
        renderSingles();
        renderGrouped();
        renderOpt();
      }
    }

    // picklists that went in a batch: out of the combos, and redo the optimized batches they were in
    function markTaken(ids) {
      ids.forEach((id) => taken.add(id));
      bestCache.clear();
      for (const g of lastGroups || []) {
        if (g.used) continue;
        const before = g.picklists.length;
        g.picklists = g.picklists.filter((p) => !taken.has(p.idpicklist));
        if (g.picklists.length < before && g.picklists.length < MIN_GROUP) { g.used = true; g.usedLabel = 'Already in a batch'; g.checked = false; }
      }
      for (const og of optGroups) if (og.batches.some((b) => b.ms.some((m) => taken.has(m.pl.idpicklist)))) og.stale = true;
    }

    // ---------- tab 3: optimized batches (fewest different products per batch) ----------
    const comboOfItems = (items) => items.map((i) => `${i.code}x${i.amount}`).join(',');

    // inside a batch (= letter order): flyer NL block, then DE, then the rest; in a block the
    // same combo together and the most alike combo next
    // BE pick-up picklists always last
    const isBeM = (m) => hasHlTag(m.pl);
    // optimizer batches get a name: BELGIE (only BE pick-up), NON BELGIE (none), MIX
    const beTitle = (ms) => { const n = ms.filter(isBeM).length; return n === 0 ? 'NON BELGIE' : n === ms.length ? 'BELGIE' : 'MIX'; };
    function orderPicks(list) {
      return orderRun(list.filter((m) => !isBeM(m))).concat(orderRun(list.filter(isBeM)));
    }
    function orderRun(list) {
      const byCombo = new Map();
      for (const m of list) {
        const k = comboOfItems(m.items);
        if (!byCombo.has(k)) byCombo.set(k, []);
        byCombo.get(k).push(m);
      }
      const blocks = new Map();
      for (const ms of byCombo.values()) {
        ms.sort((a, b) => a.pl.idpicklist - b.pl.idpicklist);
        const g = { ms, items: ms[0].items, amt: new Map(ms[0].items.map((i) => [i.code, i.amount])) };
        const r = flyerRank(g);
        if (!blocks.has(r)) blocks.set(r, []);
        blocks.get(r).push(g);
      }
      const out = [];
      let prev = null;
      for (const r of [...blocks.keys()].sort((a, b) => a - b)) {
        const rest = blocks.get(r).sort((a, b) => b.ms.length - a.ms.length);
        for (;;) {
          let bi = -1, bd = Infinity;
          if (prev) rest.forEach((g, i) => { const d = diff(prev, g); if (d < bd || (d === bd && g.ms.length > rest[bi].ms.length)) { bd = d; bi = i; } });
          else if (rest.length) bi = 0;
          if (bi < 0) break;
          prev = rest.splice(bi, 1)[0];
          out.push(...prev.ms);
        }
      }
      return out;
    }

    function makeBatch(og, members, keepOrder) {
      const ms = keepOrder ? members.slice() : orderPicks(members);
      const sku = new Map();
      for (const m of ms) for (const it of m.items) {
        const s = sku.get(it.code) || { code: it.code, name: it.name, qty: 0, n: 0 };
        s.qty += it.amount;
        s.n++;
        sku.set(it.code, s);
      }
      return {
        id: 'o' + (++oid), og, ms,
        skus: [...sku.values()].sort((a, b) => b.n - a.n || b.qty - a.qty || a.name.localeCompare(b.name)),
        combos: new Set(ms.map((m) => comboOfItems(m.items))).size,
        be: hlCount(ms.map((m) => m.pl)),
        snz: snzCount(ms.map((m) => m.pl)),
        checked: false, done: null,
      };
    }

    // what you get when you just batch by date (oldest first), to compare
    function stopsByDate(list, K) {
      const s = list.slice().sort((a, b) => a.pl.idpicklist - b.pl.idpicklist);
      let t = 0;
      for (let i = 0; i < s.length; i += K) {
        const u = new Set();
        for (const m of s.slice(i, i + K)) for (const it of m.items) u.add(it.code);
        t += u.size;
      }
      return t;
    }

    // picklists of 1 shop -> batches of max optMax, cleanest first (fewest products per picklist)
    function packInto(og, members) {
      const codeId = new Map();
      const sets = members.map((m) => m.items.map((it) => {
        if (!codeId.has(it.code)) codeId.set(it.code, codeId.size);
        return codeId.get(it.code);
      }));
      return packBatches(sets, optMax)
        .map((idx) => makeBatch(og, idx.map((i) => members[i])))
        .sort((a, b) => a.skus.length / a.ms.length - b.skus.length / b.ms.length || b.ms.length - a.ms.length);
    }

    function beOk(pl) { return !hasSkipTag(pl) && (beMode === 'mix' || (beMode === 'only') === hasHlTag(pl)); }
    const BE_LABEL = { mix: 'België included', no: 'België excluded', only: 'België only' };
    const beSelect = () => `<select class="cb-sel cb-bemode" title="BE pick-up picklists (Optimized tab + auto batch)">${Object.entries(BE_LABEL).map(([k, v]) => `<option value="${k}"${k === beMode ? ' selected' : ''}>${v}</option>`).join('')}</select>`;
    function setBe(v) {
      if (!BE_LABEL[v] || v === beMode) return;
      beMode = v;
      store.set('cb_opt_be', beMode);
      optGroups.forEach((g) => (g.stale = true));
      if (autoPl) autoPl.plan = null;
      if (autoOn) autoAddLog(BE_LABEL[beMode]);
      renderOpt();
      renderAuto();
    }
    function computeGroup(og) {
      const free = multis.filter((m) => m.pl.idfulfilment_customer === og.shop && m.pl.idwarehouse === og.warehouse && !taken.has(m.pl.idpicklist) && beOk(m.pl));
      og.batches = packInto(og, free);
      og.free = free.length;
      og.stale = false;
    }

    function ensureOpt() {
      if (optJob) return optJob;
      optJob = (async () => {
        if (!optReady) {
          const map = new Map();
          for (const m of multis) {
            const k = m.pl.idfulfilment_customer + '|' + m.pl.idwarehouse;
            if (!map.has(k)) map.set(k, { key: k, shop: m.pl.idfulfilment_customer, warehouse: m.pl.idwarehouse, batches: [], done: [], stale: true, free: 0 });
          }
          optGroups = [...map.values()];
          optReady = true;
        }
        // again until nothing is stale: a batch made meanwhile (auto) can make another shop stale
        for (let todo = optGroups.filter((g) => g.stale); todo.length; todo = optGroups.filter((g) => g.stale)) {
          for (let k = 0; k < todo.length; k++) {
            $opt.innerHTML = `<div class="cb-empty">Optimizing ${esc(shopName(todo[k].shop))}${todo.length > 1 ? ` (${k + 1}/${todo.length})` : ''}…</div>`;
            if (k % 3 === 0) await sleep(0); // let the page breathe, without waiting for nothing
            computeGroup(todo[k]);
          }
        }
      })().finally(() => { optJob = null; });
      return optJob;
    }

    function loadUsers() {
      if (users) return Promise.resolve(users);
      if (!usersJob) {
        usersJob = (async () => {
          try {
            const list = await paginate('/users?active=true');
            users = list.filter((u) => u && u.active !== false).map((u) => ({
              id: String(u.iduser),
              name: [u.firstname, u.lastname].filter(Boolean).join(' ').trim() || u.username || `#${u.iduser}`,
            })).sort((a, b) => a.name.localeCompare(b.name));
            usersErr = '';
          } catch (e) {
            usersErr = (e && e.message) || 'could not load';
          }
          usersJob = null;
          return users;
        })();
      }
      return usersJob;
    }

    function userName(id) {
      const u = (users || []).find((x) => x.id === String(id));
      return u ? u.name : `user #${id}`;
    }

    function assignOptions(cur = assignee) {
      let o = `<option value="">${users ? 'Assign to nobody' : usersErr ? 'Assign to nobody (users not loaded)' : 'Loading users…'}</option>`;
      if (cur && !(users || []).some((u) => u.id === cur)) o += `<option value="${esc(cur)}" selected>${esc(userName(cur))}</option>`;
      for (const u of users || []) o += `<option value="${esc(u.id)}" ${u.id === cur ? 'selected' : ''}>${esc(u.name)}</option>`;
      return o;
    }

    function optShown() {
      return optGroups.filter((g) => shopsOpt.has(g.shop) && (g.batches.length || g.done.length)).sort((a, b) => b.free - a.free || shopName(a.shop).localeCompare(shopName(b.shop)));
    }
    function optSelected() {
      const out = [];
      for (const g of optShown()) for (const b of g.batches) if (b.checked) out.push(b);
      return out;
    }
    function findOpt(id) {
      for (const g of optGroups) for (const b of g.batches) if (b.id === id) return b;
      return null;
    }

    function skuBadge(n) {
      return `<span class="cb-delta ${n <= 4 ? 'cb-dg' : n <= 8 ? 'cb-da' : 'cb-dr'}">${n} SKU${n === 1 ? '' : 's'}</span>`;
    }

    function optRow(b) {
      const chips = b.skus.map((s) => `<span class="cb-sku" title="${esc(s.code)} · in ${s.n} picklist${s.n === 1 ? '' : 's'}"><b>${s.qty}×</b> ${esc(s.name)}</span>`).join('');
      const sub = `<div class="cb-muted">${b.combos} combo${b.combos === 1 ? '' : 's'}</div>`;
      if (b.done) {
        return `<div class="cb-row cb-done"><div class="cb-count">${b.ms.length}x</div><div class="cb-items">${chips}</div>${hlBadge(b.be)}<span class="cb-delta cb-ds">${esc(b.done)}</span></div>`;
      }
      return `<div class="cb-row${b.checked ? ' on' : ''}${b.be ? ' cb-be' : ''}" data-b="${b.id}">
        <input type="checkbox" class="cb-chk" data-act="ochk" ${b.checked ? 'checked' : ''}>
        <div class="cb-count">${b.ms.length}x</div>
        <div class="cb-items">${chips}${sub}</div>
        ${hlBadge(b.be)}
        ${snzBadge(b.snz)}
        ${skuBadge(b.skus.length)}
      </div>`;
    }

    async function renderOpt() {
      if (tab !== 'opt') return;
      if (!lastGroups) { $opt.innerHTML = `<div class="cb-empty">${busy ? 'Scanning…' : 'Scan first'}</div>`; return; }
      try {
        await ensureOpt();
        drawOpt();
      } catch (e) {
        $opt.innerHTML = `<div class="cb-empty cb-warn">Optimizing failed: ${esc(e.message)}</div>`;
        return;
      }
      if (!users && !usersErr) {
        loadUsers().then(() => {
          const sel = $opt.querySelector('.cb-assign');
          if (sel) sel.innerHTML = assignOptions();
        });
      }
    }

    function drawOpt() {
      if (tab !== 'opt' || !lastGroups) return;
      const groups = optShown();
      if (!groups.length) {
        $opt.innerHTML = (beMode !== 'mix' ? `<div class="cb-optbar">${beSelect()}</div>` : '') +
          `<div class="cb-empty">No picklists with 2+ products to batch${beMode !== 'mix' ? ` (${BE_LABEL[beMode]})` : ''}</div>`;
        return;
      }
      const all = groups.flatMap((g) => g.batches);
      const stops = all.reduce((s, b) => s + b.skus.length, 0);
      groups.forEach((g) => (g.byDate = stopsByDate(g.batches.flatMap((b) => b.ms), optMax)));
      const byDate = groups.reduce((s, g) => s + g.byDate, 0);
      const twoWh = new Set(groups.map((g) => g.shop)).size < groups.length;
      let html = `<div class="cb-optbar">
          <label>Max <input type="number" class="cb-max" min="2" max="200" value="${optMax}"> picklists per batch</label>
          ${beSelect()}
          ${all.length ? `<button class="cb-btn" data-act="oall">${all.every((b) => b.checked) ? 'None' : 'All'}</button>` : ''}
          <span class="cb-sp"></span>
          <span>${all.length} batch${all.length === 1 ? '' : 'es'} · <b>${stops}</b> SKU stops${byDate > stops ? ` <span class="cb-muted">· by date ${byDate} (−${Math.round((1 - stops / byDate) * 100)}%)</span>` : ''}</span>
        </div>`;
      for (const g of groups) {
        const nSel = g.batches.filter((b) => b.checked).length;
        const nPl = g.batches.reduce((s, b) => s + b.ms.length, 0);
        const gStops = g.batches.reduce((s, b) => s + b.skus.length, 0);
        const left = g.batches.length
          ? `<input type="checkbox" class="cb-chk" data-act="oshop" data-k="${esc(g.key)}" title="Select whole shop" ${nSel && nSel === g.batches.length ? 'checked' : ''} data-ind="${nSel > 0 && nSel < g.batches.length ? 1 : 0}">`
          : '';
        const meta = g.batches.length
          ? `${g.batches.length} batch${g.batches.length === 1 ? '' : 'es'} · ${nPl} picklists · ${gStops} SKU stops${g.byDate > gStops ? ` · by date ${g.byDate}` : ''}${nSel ? ` · ${nSel} selected` : ''}`
          : 'all done';
        html += card(g.shop, meta + (twoWh ? ` · warehouse ${esc(g.warehouse)}` : ''), { left }, g.batches.map(optRow).join('') + g.done.map(optRow).join(''));
      }
      html += `<div class="cb-bar">
        <div class="cb-barrow"><div class="cb-sum"></div>
          <div class="cb-acts"><select class="cb-sel cb-assign" title="Assign the new batches to">${assignOptions()}</select><button class="cb-btn" data-act="ocombine">Combine into 1</button><button class="cb-go" data-act="ocreate">Create batches</button></div></div>
      </div>`;
      $opt.innerHTML = html;
      $opt.querySelectorAll('[data-ind="1"]').forEach((el) => (el.indeterminate = true));
      refreshOptFooter();
    }

    function refreshOptFooter() {
      const $sum = $opt.querySelector('.cb-sum');
      if (!$sum) return;
      const sel = optSelected();
      const nPl = sel.reduce((s, b) => s + b.ms.length, 0);
      const stops = sel.reduce((s, b) => s + b.skus.length, 0);
      const plan = sel.length >= 2 ? planCombined(sel) : null;
      let combLine = '';
      if (plan && plan.mixedWh) combLine = '<div class="cb-muted cb-warn">combine: different warehouses can not go in 1 batch</div>';
      else if (plan) {
        combLine = `<div class="cb-muted">combined: 1 batch · ${plan.keep.length} picklists · ${plan.skus} SKU${plan.skus === 1 ? '' : 's'}` +
          `${plan.out.length ? ` · ${plan.out.length} stay out (max ${optMax})` : ''}${plan.be ? ` · ${plan.be} ${esc(HL_LABEL)}` : ''}</div>`;
      }
      $sum.innerHTML = sel.length
        ? `<b>${sel.length}</b> batch${sel.length === 1 ? '' : 'es'} · ${nPl} picklists · <b>${stops}</b> SKU stops${combLine}`
        : '<span class="cb-muted">Tick batches or a whole shop</span>';
      const go = $opt.querySelector('[data-act="ocreate"]');
      go.disabled = busy || !sel.length;
      go.textContent = sel.length ? `Create ${sel.length} batch${sel.length === 1 ? '' : 'es'}` : 'Create batches';
      const comb = $opt.querySelector('[data-act="ocombine"]');
      comb.disabled = busy || !plan || plan.mixedWh;
      comb.textContent = plan && !plan.mixedWh ? `Combine into 1 (${plan.keep.length})` : 'Combine into 1';
      comb.title = plan ? (plan.mixedWh ? 'Different warehouses can not go in 1 batch' : `1 batch, max ${optMax} picklists`) : 'Tick 2 or more batches';
    }

    // ticked batches -> 1 batch, never more than optMax picklists. If they don't fit, keep the
    // set with the fewest different products (start from 1 ticked batch, add the picklists that
    // bring the fewest new products); the rest stays as a new batch in its shop.
    function planCombined(list) {
      const ogOf = new Map();
      list.forEach((b) => b.ms.forEach((m) => ogOf.set(m, b.og)));
      const all = list.flatMap((b) => b.ms);
      let keep = all;
      if (all.length > optMax) {
        let best = null, bestSkus = Infinity;
        for (const seed of list) {
          const chosen = seed.ms.slice(0, optMax);
          const have = new Set(chosen.flatMap((m) => m.items.map((it) => it.code)));
          const pool = all.filter((m) => !chosen.includes(m));
          while (chosen.length < optMax && pool.length) {
            let bi = -1, bc = Infinity, bo = -1;
            pool.forEach((m, i) => {
              let c = 0, o = 0;
              for (const it of m.items) { if (have.has(it.code)) o++; else c++; }
              const sameShop = ogOf.get(m) === seed.og;
              if (c < bc || (c === bc && (o > bo || (o === bo && sameShop && ogOf.get(pool[bi]) !== seed.og)))) { bc = c; bo = o; bi = i; }
            });
            const m = pool.splice(bi, 1)[0];
            chosen.push(m);
            m.items.forEach((it) => have.add(it.code));
          }
          if (have.size < bestSkus) { bestSkus = have.size; best = chosen; }
        }
        keep = best;
      }
      const keepSet = new Set(keep);
      const out = all.filter((m) => !keepSet.has(m));
      // letters: shop after shop as shown, inside a shop the normal order (NL flyers, then DE...),
      // all BE pick-up picklists at the very end
      const ogs = [...new Set(list.map((b) => b.og))];
      const part = (be) => ogs.flatMap((og) => orderRun(keep.filter((m) => ogOf.get(m) === og && isBeM(m) === be)));
      const ordered = part(false).concat(part(true));
      return {
        list, ogs, ogOf, keep: ordered, out,
        skus: new Set(ordered.flatMap((m) => m.items.map((it) => it.code))).size,
        be: hlCount(ordered.map((m) => m.pl)),
        mixedWh: new Set(list.map((b) => b.og.warehouse)).size > 1,
      };
    }

    async function createCombined(list, go) {
      if (busy || list.length < 2) return;
      const plan = planCombined(list);
      if (plan.mixedWh) return;
      const who = assignee ? userName(assignee) : '';
      const nShops = new Set(plan.keep.map((m) => plan.ogOf.get(m).shop)).size;
      if (!confirm(`Combine ${list.length} batches into 1 batch with ${plan.keep.length} picklists${nShops > 1 ? ` from ${nShops} shops` : ''}` +
        `${plan.out.length ? `\n${plan.out.length} picklists stay out (max ${optMax})` : ''}${who ? `\nAssign to ${who}` : ''}?${snzNote(snzCount(plan.keep.map((m) => m.pl)))}`)) return;
      busy = true;
      $scanBtn.disabled = true;
      $opt.querySelectorAll('button, input, select').forEach((el) => (el.disabled = true));
      clearLog();
      go.textContent = 'Creating…';
      const ids = plan.keep.map((m) => m.pl.idpicklist);
      try {
        await wakeUp(plan.keep.map((m) => m.pl), (k, n) => { go.textContent = `Unsnoozing ${k}/${n}…`; });
        go.textContent = 'Creating…';
        const { batch, failed } = await createBatchBeLast(ids, beSetOf(plan.keep));
        const nr = batch.picklist_batchid || batch.idpicklist_batch;
        await nameBatch(batch.idpicklist_batch, beTitle(plan.keep));
        let to = '';
        if (assignee) {
          try {
            await apiRetry('POST', `/picklists/batches/${batch.idpicklist_batch}/assign`, { iduser: Number(assignee) });
            to = ` → ${who}`;
          } catch (e) {
            to = ' · not assigned';
            log(`✗ assign batch ${nr}: ${String(e.message).slice(0, 120)}`);
          }
        }
        // each shop card: its part of the new batch as done, what did not fit goes back as new batches
        for (const og of plan.ogs) {
          og.batches = og.batches.filter((b) => !list.includes(b));
          const mine = plan.keep.filter((m) => plan.ogOf.get(m) === og);
          const rest = plan.out.filter((m) => plan.ogOf.get(m) === og);
          if (mine.length) {
            const d = makeBatch(og, mine);
            d.done = `✓ Batch ${nr} (combined)${to}`;
            og.done.push(d);
          }
          if (rest.length) og.batches.push(...packInto(og, rest));
        }
        markTaken(ids.filter((id) => !failed.includes(id)));
        if (failed.length) log(`⚠ Batch ${nr}: ${failed.length} picklist${failed.length === 1 ? '' : 's'} could not go in (not open anymore?)`);
        else if (batch.total_picklists != null && batch.total_picklists < ids.length) log(`⚠ Batch ${nr}: Picqer took ${batch.total_picklists} of ${ids.length} picklists`);
        const nIn = ids.length - failed.length;
        log(`✓ Batch ${nr} · ${list.length} batches combined · ${nIn} picklist${nIn === 1 ? '' : 's'} · ${plan.skus} SKUs${to}` +
          `${plan.out.length ? ` · ${plan.out.length} stayed out` : ''}`);
      } catch (e) {
        log(`✗ ${String(e.message).slice(0, 160)}`);
        alert('Failed: ' + e.message);
      } finally {
        busy = false;
        $scanBtn.disabled = false;
        renderSingles();
        renderGrouped();
        renderOpt();
      }
    }

    $opt.addEventListener('click', (e) => {
      if (busy) return;
      const el = e.target.closest('[data-act]');
      const row = e.target.closest('.cb-row[data-b]');
      const b = row && findOpt(row.dataset.b);
      if (!el) { if (b) { b.checked = !b.checked; drawOpt(); } return; }
      if (el.disabled) return;
      const act = el.dataset.act;
      if (act === 'ochk' && b) { b.checked = el.checked; drawOpt(); }
      else if (act === 'oshop') {
        const g = optGroups.find((x) => x.key === el.dataset.k);
        if (g) g.batches.forEach((x) => (x.checked = el.checked));
        drawOpt();
      } else if (act === 'oall') {
        const list = optGroups.flatMap((g) => g.batches);
        const on = !list.every((x) => x.checked);
        list.forEach((x) => (x.checked = on));
        drawOpt();
      } else if (act === 'ocreate') createOpt(optSelected(), el);
      else if (act === 'ocombine') createCombined(optSelected(), el);
    });

    $opt.addEventListener('change', (e) => {
      if (busy && !e.target.matches('.cb-bemode')) return; // the BE choice always counts (auto batch can be busy any moment)
      if (e.target.matches('.cb-bemode')) {
        setBe(e.target.value);
      } else if (e.target.matches('.cb-assign')) {
        assignee = e.target.value;
        store.set('cb_assign', assignee);
      } else if (e.target.matches('.cb-max')) {
        const v = Math.min(200, Math.max(2, parseInt(e.target.value, 10) || BATCH_MAX));
        e.target.value = v;
        if (v === optMax) return;
        optMax = v;
        store.set('cb_opt_max', v);
        optGroups.forEach((g) => (g.stale = true));
        if (autoPl) autoPl.plan = null;
        renderOpt();
        renderAuto();
      }
    });

    // 1 call per batch; only when Picqer refuses (a picklist not open anymore) go one by one
    async function createBatch(ids) {
      try {
        return { batch: await apiRetry('POST', '/picklists/batches', { idpicklists: ids, type: 'normal' }), failed: [] };
      } catch (e) {
        if (!(e.status >= 400 && e.status < 500)) throw e;
        const failed = [];
        let batch = null, k = 0;
        for (; k < ids.length && !batch; k++) {
          try { batch = await apiRetry('POST', '/picklists/batches', { idpicklists: [ids[k]], type: 'normal' }); }
          catch (e2) { if (!(e2.status >= 400 && e2.status < 500)) throw e2; failed.push(ids[k]); }
        }
        if (!batch) throw new Error(`Picqer refused all ${ids.length} picklists (${String(e.message).slice(0, 100)})`);
        for (; k < ids.length; k++) {
          try { await apiRetry('POST', `/picklists/batches/${batch.idpicklist_batch}/picklists`, { idpicklist: ids[k] }, { retry5xx: true }); }
          catch (_) { failed.push(ids[k]); }
        }
        return { batch, failed };
      }
    }

    // BE pick-up picklists get the last letters: make the batch with the rest, then add them
    // one by one (like "Toevoegen aan batch"), so Picqer hands them the next letters
    async function createBatchBeLast(ids, beIds) {
      const main = ids.filter((id) => !beIds.has(id));
      const be = ids.filter((id) => beIds.has(id));
      if (!main.length || !be.length) return createBatch(ids);
      const res = await createBatch(main);
      for (const id of be) {
        try { await apiRetry('POST', `/picklists/batches/${res.batch.idpicklist_batch}/picklists`, { idpicklist: id }, { retry5xx: true }); }
        catch (_) { res.failed.push(id); }
      }
      return res;
    }
    const beSetOf = (ms) => new Set(ms.filter(isBeM).map((m) => m.pl.idpicklist));

    async function createOpt(list, go) {
      if (busy || !list.length) return;
      const nPl = list.reduce((s, b) => s + b.ms.length, 0);
      const who = assignee ? userName(assignee) : '';
      if (!confirm(`Create ${list.length} batch${list.length === 1 ? '' : 'es'} with ${nPl} picklists${who ? ` and assign to ${who}` : ''}?${snzNote(list.reduce((s, b) => s + snzCount(b.ms.map((m) => m.pl)), 0))}`)) return;
      busy = true;
      $scanBtn.disabled = true;
      $opt.querySelectorAll('button, input, select').forEach((el) => (el.disabled = true));
      clearLog();
      const t0 = Date.now();
      let ok = 0;
      for (let k = 0; k < list.length; k++) {
        const b = list[k];
        go.textContent = `Batch ${k + 1}/${list.length}…`;
        const ids = b.ms.map((m) => m.pl.idpicklist);
        try {
          await wakeUp(b.ms.map((m) => m.pl), (i, n) => { go.textContent = `Batch ${k + 1}/${list.length} · unsnoozing ${i}/${n}…`; });
          go.textContent = `Batch ${k + 1}/${list.length}…`;
          const { batch, failed } = await createBatchBeLast(ids, beSetOf(b.ms));
          const nr = batch.picklist_batchid || batch.idpicklist_batch;
          await nameBatch(batch.idpicklist_batch, beTitle(b.ms));
          let to = '';
          if (assignee) {
            try {
              await apiRetry('POST', `/picklists/batches/${batch.idpicklist_batch}/assign`, { iduser: Number(assignee) });
              to = ` → ${who}`;
            } catch (e) {
              to = ' · not assigned';
              log(`✗ assign batch ${nr}: ${String(e.message).slice(0, 120)}`);
            }
          }
          b.done = `✓ Batch ${nr}${to}`;
          b.checked = false;
          b.og.batches = b.og.batches.filter((x) => x !== b);
          b.og.done.push(b);
          markTaken(ids.filter((id) => !failed.includes(id)));
          if (failed.length) log(`⚠ Batch ${nr}: ${failed.length} picklist${failed.length === 1 ? '' : 's'} could not go in (not open anymore?)`);
          else if (batch.total_picklists != null && batch.total_picklists < ids.length) log(`⚠ Batch ${nr}: Picqer took ${batch.total_picklists} of ${ids.length} picklists`);
          const nIn = ids.length - failed.length;
          log(`✓ Batch ${nr} · ${nIn} picklist${nIn === 1 ? '' : 's'} · ${b.skus.length} SKU${b.skus.length === 1 ? '' : 's'}${to}`);
          ok++;
        } catch (e) {
          log(`✗ batch ${k + 1}: ${String(e.message).slice(0, 160)}`);
        }
      }
      log(`Done · ${ok}/${list.length} batches · ${Math.round((Date.now() - t0) / 1000)}s`);
      busy = false;
      $scanBtn.disabled = false;
      renderSingles();
      renderGrouped();
      renderOpt();
    }

    // ---------- auto batch: whoever has picked everything gets the next optimized batch ----------
    // done = every open batch assigned to them has amount_collected = amount (what the app shows as picked)
    // then: fresh active picklists of the ticked shops, only the chosen warehouse, packed like this tab
    // (max optMax), the batch with the fewest SKUs per picklist gets made and assigned to them
    // (function declarations: renderAuto can already run while the popup gets built)
    function hm(t) { return new Date(t).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }); }
    function short(e) { return String((e && e.message) || e || '').replace(/\s+/g, ' ').trim().slice(0, 120); }
    function batchNr(b) { return (b && (b.picklist_batchid || b.idpicklist_batch)) || '?'; }
    function whNameOf(id) { return ((warehouses || []).find((w) => String(w.idwarehouse) === String(id)) || {}).name || (id ? `warehouse ${id}` : ''); }

    function assigneeOf(b) {
      const a = b && b.assigned_to;
      if (a && typeof a === 'object') return a.iduser != null ? String(a.iduser) : null;
      if (a != null && /^\d+$/.test(String(a))) return String(a);
      return b && b.assigned_to_iduser != null ? String(b.assigned_to_iduser) : null;
    }
    // picked in the app = amount_collected. normal batches: per picklist inside the product line, singles: on the line
    function progressOf(d) {
      let units = 0, v = 0;
      for (const p of (d && d.products) || []) {
        const parts = Array.isArray(p.picklists) && p.picklists.some((q) => q && q.amount != null) ? p.picklists : [p];
        for (const q of parts) { const n = +(q && q.amount) || 0; units += n; v += Math.min(n, +(q && q.amount_collected) || 0); }
      }
      return { units, v, done: units > 0 && v >= units };
    }
    // still busy: something not collected yet, or we can't tell
    function isInc(x) { return !!x.err || (x.units > 0 ? x.v < x.units : x.npl > 0); }

    function autoAddLog(txt) {
      autoLog.push({ t: Date.now(), txt });
      if (autoLog.length > 40) autoLog = autoLog.slice(-40);
      ss.set('cb_auto_log', autoLog);
    }
    function autoLogOnce(key, txt) { if (!autoOnce.has(key)) { autoOnce.add(key); autoAddLog(txt); } }
    function autoMadeAll() { return store.get('cb_auto_made', {}) || {}; }
    function autoMadeOf(uid) { return autoMadeAll()[uid] || null; }
    function autoSaveMade(uid, rec) { const all = autoMadeAll(); all[uid] = rec; store.set('cb_auto_made', all); }

    async function loadWarehouses() {
      whTried = true;
      if (warehouses && warehouses.length) return warehouses;
      try { warehouses = (await apiRetry('GET', '/warehouses', null, { retry5xx: true })) || []; } catch (_) { warehouses = warehouses || []; }
      return warehouses;
    }
    // chosen in the panel, else the configured one (suite: the picker dashboard's warehouse), else the only one
    function autoWhId() {
      const list = warehouses || [];
      if (autoWh && (!list.length || list.some((w) => String(w.idwarehouse) === autoWh))) return autoWh;
      const want = String(conf.autoWarehouse == null ? '' : conf.autoWarehouse).trim().toLowerCase();
      const nm = (w) => String(w.name || '').trim().toLowerCase();
      const hit = want ? list.find((w) => String(w.idwarehouse) === want) || list.find((w) => nm(w) === want) || list.find((w) => nm(w).includes(want)) : null;
      if (hit) return String(hit.idwarehouse);
      return list.length === 1 ? String(list[0].idwarehouse) : '';
    }
    function openBatches() { return paginate('/picklists/batches?status=open'); }

    // the open batches of 1 person + the one auto made for them, with how much is picked
    async function autoLook(uid, open) {
      const mine = new Map();
      for (const b of open) if (assigneeOf(b) === uid) mine.set(String(b.idpicklist_batch), b);
      const made = autoMadeOf(uid);
      if (made && made.id && !mine.has(String(made.id))) mine.set(String(made.id), null);
      const out = [];
      for (const [id, b] of mine) {
        if (autoSkip.has(id)) continue; // counted as done by hand
        const c = autoSeen.get(id);
        if (b && c && c.done && c.upd === b.updated_at && Date.now() - c.at < AUTO_RECHECK_MS) { out.push(c); continue; } // fully picked, nothing changed
        try {
          const d = await apiRetry('GET', `/picklists/batches/${id}`, null, { retry5xx: true });
          const gone = !d || (d.status && d.status !== 'open');
          const ours = made && String(made.id) === id;
          if (gone || (!b && assigneeOf(d) !== uid)) { // completed, or given to someone else
            autoSeen.delete(id);
            if (!b && ours) autoSaveMade(uid, { ...made, id: null });
            if (GS && ours && !(d && d.status === 'completed')) autoDrop(uid, gone ? `batch ${made.nr} was cancelled` : `batch ${made.nr} was taken off them`);
            continue;
          }
          const p = progressOf(d);
          if (GS && ours && p.v === 0 && !(d.picklists || []).some((q) => q && q.picking_container) && Date.now() - made.at >= AUTO_DROP_MS) {
            autoDrop(uid, `batch ${made.nr} not bound or picked in 15 min`);
            continue;
          }
          const x = { id, nr: batchNr(d), upd: b ? b.updated_at : d.updated_at, at: Date.now(), units: p.units, v: p.v, done: p.done,
            npl: +(d.total_picklists != null ? d.total_picklists : (d.picklists || []).length) || 0 };
          autoSeen.set(id, x);
          out.push(x);
        } catch (e) {
          if (e.status === 404) {
            autoSeen.delete(id);
            if (made && String(made.id) === id) { autoSaveMade(uid, { ...made, id: null }); if (GS) autoDrop(uid, `batch ${made.nr} was cancelled`); }
            continue;
          }
          out.push({ id, nr: b ? batchNr(b) : made && String(made.id) === id ? made.nr : id, err: short(e) });
        }
      }
      return out;
    }

    // fresh picklists that may go in an auto batch, per shop (active only, this warehouse, ticked shops, not taken)
    function autoMembers(list, wid) {
      const NEW = new Set(['new']); // auto never takes snoozed picklists
      const byShop = new Map(), seen = new Set();
      for (const pl of list) {
        if (!pl || seen.has(pl.idpicklist)) continue;
        seen.add(pl.idpicklist);
        if (String(pl.idwarehouse) !== String(wid) || taken.has(pl.idpicklist) || !shopsOpt.has(pl.idfulfilment_customer) || !beOk(pl)) continue;
        const ck = classify(pl, NEW);
        if (!ck || typeof ck === 'string') continue;
        const shop = pl.idfulfilment_customer;
        if (!byShop.has(shop)) byShop.set(shop, []);
        byShop.get(shop).push({ pl, items: ck.items, combo: ck.key });
      }
      return byShop;
    }
    // 1 batch from 1 or 2 shops: letters shop after shop (normal order inside), BE pick-up all at the very end
    function autoBatchOf(parts, wid) {
      parts = parts.slice().sort((a, b) => b.ms.length - a.ms.length || shopName(a.shop).localeCompare(shopName(b.shop)));
      const ordered = [false, true].flatMap((be) => parts.flatMap((p) => orderRun(p.ms.filter((m) => isBeM(m) === be))));
      const b = makeBatch({ key: `auto|${parts[0].shop}|${wid}`, shop: parts[0].shop, warehouse: +wid, batches: [], done: [], stale: false, free: 0 }, ordered, true);
      b.shops = parts.map((p) => p.shop);
      return b;
    }
    // the batch of EXACTLY optMax picklists with the fewest SKUs in total: from 1 shop, or 2 shops together.
    // same SKUs -> 1 shop, then the oldest picklists. Nothing makes optMax -> [] with .short = picklists left
    function autoPlanOf(list, wid) {
      const K = optMax;
      const shops = [];
      let total = 0;
      for (const [shop, ms] of autoMembers(list, wid)) {
        total += ms.length;
        shops.push({ shop, ms, r: bestBySize(ms.map((m) => m.items.map((it) => it.code)), ms.map((m) => m.pl.idpicklist), K) });
      }
      const part = (s, k) => ({ shop: s.shop, ms: s.r[k].pick.map((i) => s.ms[i]), age: s.r[k].age });
      let best = null;
      const consider = (parts) => {
        const skus = new Set(parts.flatMap((p) => p.ms.flatMap((m) => m.items.map((it) => it.code)))).size;
        const age = parts.reduce((t, p) => t + p.age, 0);
        if (!best || skus < best.skus || (skus === best.skus && (parts.length < best.parts.length || (parts.length === best.parts.length && age < best.age)))) best = { parts, skus, age };
      };
      for (const s of shops) if (s.r[K]) consider([part(s, K)]);
      for (let i = 0; i < shops.length; i++) {
        for (let j = i + 1; j < shops.length; j++) {
          for (let k = 1; k < K; k++) if (shops[i].r[k] && shops[j].r[K - k]) consider([part(shops[i], k), part(shops[j], K - k)]);
        }
      }
      const plan = best ? [autoBatchOf(best.parts, wid)] : [];
      plan.short = best ? 0 : total;
      return plan;
    }
    async function autoNext(wid) {
      if (!autoPl || autoPl.wid !== wid || Date.now() - autoPl.at > AUTO_FRESH_MS) {
        const list = [];
        await pool([...shopsOpt], 3, async (id) => { list.push(...(await paginate(`/picklists?idfulfilment_customer=${id}&status=new`))); });
        autoPl = { at: Date.now(), wid, list, plan: null };
      }
      if (!autoPl.plan || autoPl.plan.k !== optMax || autoPl.plan.some((b) => b.ms.some((m) => taken.has(m.pl.idpicklist)))) {
        autoPl.plan = autoPlanOf(autoPl.list, wid);
        autoPl.plan.k = optMax;
      }
      return autoPl.plan[0] || null;
    }

    // make it with exactly as many picklists as planned. One Picqer refuses (not open anymore, someone else
    // batched it) gets swapped for the best other one of the same shop(s), before the BE pick-up ones go in,
    // so those still get the last letters
    async function autoCreate(b, wid) {
      const K = b.ms.length;
      const seq = b.ms; // letter order: shop after shop, BE pick-up at the end
      // the first shop's normal picklists in 1 call, the rest 1 by 1 so the letters follow (2 shops stay in 2 blocks)
      let cut = 1;
      while (cut < seq.length && !isBeM(seq[0]) && !isBeM(seq[cut]) && seq[cut].pl.idfulfilment_customer === seq[0].pl.idfulfilment_customer) cut++;
      const restMain = seq.slice(cut).filter((m) => !isBeM(m));
      const later = seq.slice(cut).filter(isBeM);
      const used = new Set(seq.map((m) => m.pl.idpicklist));
      const res = await createBatch(seq.slice(0, cut).map((m) => m.pl.idpicklist));
      const id = res.batch.idpicklist_batch;
      nameBatch(id, beTitle(seq));
      const failed = new Set(res.failed);
      const inB = seq.slice(0, cut).filter((m) => !failed.has(m.pl.idpicklist));
      let swapped = 0;
      const add = async (m) => {
        try { await apiRetry('POST', `/picklists/batches/${id}/picklists`, { idpicklist: m.pl.idpicklist }, { retry5xx: true }); inB.push(m); return true; }
        catch (_) { failed.add(m.pl.idpicklist); return false; }
      };
      const spare = (wantBe) => { // the one that brings the fewest new SKUs, then the oldest
        const have = new Set(inB.flatMap((m) => m.items.map((it) => it.code)));
        let best = null, bc = Infinity;
        const byShop = autoMembers(autoPl ? autoPl.list : [], wid);
        for (const m of (b.shops || [b.og.shop]).flatMap((sh) => byShop.get(sh) || [])) {
          if (used.has(m.pl.idpicklist) || isBeM(m) !== wantBe) continue;
          const c = m.items.filter((it) => !have.has(it.code)).length;
          if (c < bc || (c === bc && m.pl.idpicklist < best.pl.idpicklist)) { bc = c; best = m; }
        }
        if (best) used.add(best.pl.idpicklist);
        return best;
      };
      for (const m of restMain) await add(m);
      while (inB.length + later.length < K) { const m = spare(false); if (!m) break; if (await add(m)) swapped++; }
      for (const m of later) await add(m);
      while (inB.length < K) { const m = spare(true); if (!m) break; if (await add(m)) swapped++; } // a BE one was refused: another BE one
      return { batch: res.batch, inB, failed: [...failed], swapped };
    }

    async function autoMake(uid, wid) {
      const now = Date.now();
      const made = autoMadeOf(uid);
      const times = ((made && made.times) || []).filter((t) => now - t < 3600000);
      if (made && now - made.at < AUTO_GAP_MS) { autoState.set(uid, { st: 'wait', txt: `got batch ${made.nr} just now` }); return; }
      if (times.length >= AUTO_PER_HOUR) {
        autoState.set(uid, { st: 'cap', txt: `${times.length} batches in the last hour (max ${AUTO_PER_HOUR}) · waits` });
        autoLogOnce(`cap-${uid}`, `⚠ ${userName(uid)}: ${times.length} batches in the last hour · waits`);
        return;
      }
      if (now < autoIdleUntil) { autoState.set(uid, { st: 'wait', txt: autoIdleTxt }); return; }
      if (busy) { autoState.set(uid, { st: 'wait', txt: 'done · waits until the popup is free' }); return; }
      busy = true;
      try {
        $scanBtn.disabled = true;
        autoState.set(uid, { st: 'make' });
        renderAuto();
        const b = await autoNext(wid);
        if (!b) {
          const nLeft = autoPl && autoPl.plan ? autoPl.plan.short : 0; // picklists in shops that have less than optMax
          autoIdleUntil = Date.now() + AUTO_IDLE_MS;
          autoIdleTxt = nLeft
            ? `done · not ${optMax} picklists left, also not with 2 shops together (${nLeft} left) · looks again ${hm(autoIdleUntil)}`
            : `done · nothing to batch in ${whNameOf(wid)} · looks again ${hm(autoIdleUntil)}`;
          autoState.set(uid, { st: 'wait', txt: autoIdleTxt });
          autoLogOnce('idle', nLeft
            ? `Not ${optMax} picklists left in ${whNameOf(wid)}, also not with 2 shops together (${nLeft} left) · waits for more, looks again every ${Math.round(AUTO_IDLE_MS / 60000)} min`
            : `Nothing left to batch in ${whNameOf(wid)} · looks again every ${Math.round(AUTO_IDLE_MS / 60000)} min`);
          return;
        }
        // one more look right before: did they get a batch meanwhile (by hand, another PC)?
        const again = (await autoLook(uid, await openBatches())).filter(isInc);
        if (again.length) { autoState.set(uid, { st: 'busy', b: again[0], n: again.length }); return; }
        const { batch, inB, swapped } = await autoCreate(b, wid);
        const id = batch.idpicklist_batch, nr = batchNr(batch);
        autoSaveMade(uid, { id, nr, at: Date.now(), times: times.concat(Date.now()) });
        madeIds.add(String(id)); store.set('cb_auto_madeids', [...madeIds].slice(-400));
        const inIds = inB.map((m) => m.pl.idpicklist);
        inB.forEach((m) => { m.pl.idpicklist_batch = id; }); // our copy of the picklists knows too
        markTaken(inIds);
        if (autoPl) autoPl.plan = null; // that shop changed: plan again next time
        autoOnce.delete('idle');
        autoOnce.delete(`cap-${uid}`);
        try {
          await apiRetry('POST', `/picklists/batches/${id}/assign`, { iduser: Number(uid) });
        } catch (e) {
          autoHalt.set(uid, `batch ${nr} made but not assigned (${short(e)}) · auto stopped for them`);
          autoAddLog(`✗ Batch ${nr} made but could not assign it to ${userName(uid)} (${short(e)}) · auto stops for them`);
          return;
        }
        const nIn = inIds.length;
        const nSku = new Set(inB.flatMap((m) => m.items.map((it) => it.code))).size;
        effAdd(uid, nIn, nSku);
        const perShop = [...new Set(inB.map((m) => m.pl.idfulfilment_customer))].map((sh) => ({ sh, n: inB.filter((m) => m.pl.idfulfilment_customer === sh).length }));
        const where = perShop.length > 1 ? perShop.map((x) => `${shopName(x.sh)} ${x.n}`).join(' + ') : shopName(b.og.shop);
        autoAddLog(`✓ Batch ${nr} → ${userName(uid)} · ${nIn} picklist${nIn === 1 ? '' : 's'} · ${nSku} SKU${nSku === 1 ? '' : 's'} · ${where}` +
          `${swapped ? ` · ${swapped} swapped in (others were not open anymore)` : ''}${nIn < b.ms.length ? ` · ⚠ only ${nIn} could go in` : ''}`);
        // read it back: if we can't see who has it or how much is picked, auto would keep making batches
        const d = await apiRetry('GET', `/picklists/batches/${id}`, null, { retry5xx: true });
        const p = progressOf(d);
        if (assigneeOf(d) !== String(uid) || !(p.units > 0)) {
          autoStop = `Batch ${nr}: Picqer does not show ${assigneeOf(d) !== String(uid) ? `it assigned to ${userName(uid)}` : 'how much of it is picked'} · auto stopped to be safe`;
          setAutoOn(false, 'safety stop');
          return;
        }
        const x = { id: String(id), nr, upd: d.updated_at, at: Date.now(), units: p.units, v: p.v, done: p.done, npl: nIn };
        autoSeen.set(String(id), x);
        autoState.set(uid, { st: 'busy', b: x, n: 1 });
      } catch (e) {
        autoPl = null;
        autoIdleUntil = Date.now() + Math.min(AUTO_IDLE_MS, 60000);
        autoIdleTxt = `done · last try failed, tries again ${hm(autoIdleUntil)}`;
        autoState.set(uid, { st: 'err', txt: `failed: ${short(e)}` });
        autoAddLog(`✗ ${userName(uid)}: ${short(e)}`);
      } finally {
        busy = false;
        $scanBtn.disabled = false;
        if (lastGroups) { renderSingles(); renderGrouped(); renderOpt(); }
      }
    }

    async function autoTick() {
      if (!AUTO_TOP || !autoOn || autoRunning) return;
      if (!GS && (+ls.get(AUTO_OFF) || 0) > autoOnAt) { setAutoOn(false, 'turned off in another tab'); return; }
      const lock = ls.get(AUTO_LOCK);
      if (lock && lock.tab !== AUTO_TAB && Date.now() - lock.ts < AUTO_POLL_MS * 2.5) { autoOther = true; renderAuto(); return; }
      autoOther = false;
      ls.set(AUTO_LOCK, { tab: AUTO_TAB, ts: Date.now() });
      autoRunning = true;
      try {
        if (GS) { // the worker says if this PC may run it (one PC at a time)
          const r = await gSend('beat', { at: G && G.at, people: gPeopleOut(), gone: Object.fromEntries(autoGoneP), log: autoLog.slice(-12) });
          if (!r || !r.ok) { if (r && r.state) gApply(r.state); return; }
          gTakeOver(r.state);
          G = r.state;
        }
        if (!GS && !autoUsers.length) { autoErr = 'Nobody to watch'; return; }
        if (!shopsOpt.size) { autoErr = 'No shops ticked (Optimized tab)'; return; }
        loadShops().catch(() => {});
        loadUsers().catch(() => {});
        await loadWarehouses();
        const wid = autoWhId();
        if (!wid) { autoErr = 'Pick the warehouse'; return; }
        const open = await openBatches();
        if (GS) {
          // last pick per person from the worker (null = not reachable: then only new batches count, nobody dropped for it)
          let act = null;
          try { const j = await (await fetch(`${GS.url}/lastpick`, { credentials: 'omit', cache: 'no-store' })).json(); if (j && j.last) act = { last: j.last, skew: Date.now() - (+j.now || Date.now()) }; } catch (_) {}
          const lastOf = (u) => (act && act.last[u] ? +act.last[u] + act.skew : 0);
          const now = Date.now();
          // out: nothing picked for 15 min (a fresh auto batch / just joined gets those 15 min first)
          if (act) for (const [u, p] of [...autoPeople]) {
            if (paused(u)) { p.since = now; continue; } // paused: never dropped for not picking
            const m = autoMadeOf(u);
            const ref = Math.max(lastOf(u), p.since || 0, m && m.id ? +m.at || 0 : 0);
            if (now - ref >= AUTO_DROP_MS) autoDrop(u, 'nothing picked for 15 min');
          }
          // in: a batch in this warehouse that auto didn't make, made after auto went on, or they are picking right now
          const onAt = (G && G.at) || autoOnAt;
          for (const b of open) {
            const uid = assigneeOf(b);
            if (!uid || autoPeople.has(uid) || SKIP_USERS.includes(uid) || String(b.idwarehouse) !== String(wid) || madeIds.has(String(b.idpicklist_batch))) continue;
            const made = Date.parse(String(b.created_at || '').replace(' ', 'T'));
            const fresh = isFinite(made) && made >= onAt - 60000;
            const picking = now - lastOf(uid) < 10 * 60000;
            if (!fresh && !picking) continue;
            autoPeople.set(uid, { since: now });
            autoGoneP.delete(uid); autoHalt.delete(uid);
            autoAddLog(`+ ${userName(uid)} (batch ${batchNr(b)}) · gets the next one automatically`);
          }
        }
        const done = [];
        for (const uid of autoWho()) {
          if (autoHalt.has(uid)) continue;
          const bs = await autoLook(uid, open);
          if (GS && !autoPeople.has(uid)) continue; // dropped just now
          if (GS && paused(uid)) continue; // paused: watched, but no new batch
          const inc = bs.filter(isInc);
          if (inc.length) { autoState.set(uid, { st: 'busy', b: inc[0], n: inc.length }); continue; }
          done.push(uid);
        }
        autoErr = '';
        for (const uid of done) {
          if (!autoOn || !autoWho().includes(uid)) break;
          await autoMake(uid, wid);
        }
      } catch (e) {
        autoErr = short(e);
      } finally {
        autoRunning = false;
        if (autoOn) ls.set(AUTO_LOCK, { tab: AUTO_TAB, ts: Date.now() });
        renderAuto();
      }
    }

    function setAutoOn(on, why) {
      autoOn = on;
      autoState.clear();
      if (on) {
        autoOnAt = Date.now();
        if (!GS) ss.set('cb_auto_on', autoOnAt);
        autoStop = ''; autoErr = ''; autoOther = false;
        autoHalt.clear(); autoOnce.clear();
        autoIdleUntil = 0; autoPl = null;
        autoAddLog(GS ? `Auto on · everyone in ${whNameOf(autoWhId())}` : `Auto on · ${autoUsers.map(userName).join(', ')} · ${whNameOf(autoWhId())}`);
        autoKick(50);
      } else {
        ss.set('cb_auto_on', 0);
        if (GS) { autoPeople.clear(); autoGoneP.clear(); }
        const l = ls.get(AUTO_LOCK);
        if (l && l.tab === AUTO_TAB) ls.del(AUTO_LOCK);
        autoAddLog(`Auto off${why ? ` · ${why}` : ''}`);
      }
      renderAuto();
    }

    async function autoToggle() {
      if (GS) return gToggle();
      if (autoOn) { ls.set(AUTO_OFF, Date.now()); autoStop = ''; setAutoOn(false); return; } // off in every tab of this PC
      if (!AUTO_TOP) { alert('Open Picqer in its own tab for auto batch'); return; }
      if (!autoUsers.length) { alert('Add who should get batches first'); return; }
      if (!shopsOpt.size) { alert('Tick shops first (Shops button at the top, on the Optimized tab)'); return; }
      await loadWarehouses();
      const wid = autoWhId();
      if (!wid) { alert('Pick the warehouse first'); renderAuto(); return; }
      if (!confirm(`Auto batch ON for: ${autoUsers.map(userName).join(', ')}\n${whNameOf(wid)} · ${[...shopsOpt].map(shopName).join(', ')} · always exactly ${optMax} picklists per batch (the Max box)\n\n` +
        `Every time one of them has picked everything (collected = total), the batch of ${optMax} with the fewest SKUs gets made and assigned to them. ` +
        `That can be 2 shops together when that means fewer SKUs. Less than ${optMax} left: it waits for more.\n` +
        'Only active picklists (no snoozed). Keep this tab open and use it on 1 PC only.')) return;
      if (!autoWh) { autoWh = wid; store.set('cb_auto_wh', wid); }
      setAutoOn(true);
    }

    // ---- shared state helpers ----
    async function gSend(op, body) {
      const me = GS.me() || {};
      try {
        const r = await fetch(`${GS.url}/auto`, op
          ? { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ op, by: String(me.id || ''), name: me.name || '', pc: AUTO_PC, ...(body || {}) }) }
          : { credentials: 'omit', cache: 'no-store' });
        return await r.json();
      } catch (_) { return null; }
    }
    function gPeopleOut() {
      const o = {};
      for (const [u, p] of autoPeople) { const st = autoState.get(u); o[u] = { name: userName(u), since: p.since, made: autoMadeOf(u), txt: paused(u) ? '⏸ paused · no new batches' : autoHalt.get(u) || (st ? autoText(st)[1] : 'checking…'), cls: paused(u) ? 'wait' : autoHalt.has(u) ? 'bad' : st ? autoText(st)[0] : 'wait' }; }
      return o;
    }
    function gApplyCfg(c) {
      if (!c) return;
      if (c.wh) autoWh = String(c.wh);
      if (Array.isArray(c.shops) && c.shops.length) { shopsOpt.clear(); c.shops.forEach((x) => shopsOpt.add(x)); }
      if (c.max) optMax = Math.min(200, Math.max(2, +c.max));
      if (c.be) beMode = c.be;
      autoPl = null;
    }
    // this PC starts running it (turned on here, or the PC that ran it is gone): take over who is in
    function gTakeOver(st) {
      if (G && G.runner && G.runner.pc === AUTO_PC && autoPeople.size) return;
      if (autoPeople.size) return;
      for (const [u, p] of Object.entries((st && st.people) || {})) {
        autoPeople.set(u, { since: p.since || Date.now() });
        if (p.made && p.made.id) { autoSaveMade(u, p.made); madeIds.add(String(p.made.id)); }
      }
    }
    function gApply(st) {
      if (!st) return;
      G = st;
      if (!st.on) {
        autoOther = false;
        if (autoOn) setAutoOn(false, st.offName ? `turned off by ${st.offName}` : 'turned off');
        renderAuto();
        return;
      }
      const hold = st.pin && st.runner && st.pin === st.runner.pc ? 300000 : 90000;
      const mine = !st.runner || st.runner.pc === AUTO_PC || (st.now || Date.now()) - st.runner.ts >= hold;
      autoOther = mine ? false : st.runner.name || 'another PC';
      if (!mine && autoPeople.size) autoPeople.clear(); // another PC runs it now: its list counts (taken back over from the worker if it comes back here)
      if (!autoOn) { gApplyCfg(st.cfg); autoOn = true; autoOnAt = st.at; autoStop = ''; autoErr = ''; autoHalt.clear(); autoIdleUntil = 0; }
      renderAuto();
    }
    async function gPoll() {
      const st = await gSend();
      if (!st) { autoErr = 'worker not reachable'; renderAuto(); return; }
      gApply(st);
      if (st.on && !autoOther && AUTO_TOP) autoTick().catch((e) => console.warn('[auto batch]', e));
    }
    async function gToggle() {
      if (autoOn) {
        if (!confirm(`Auto batch OFF for everyone?${autoOther ? `\n(it runs on ${autoOther}'s PC, that one stops within 30 s)` : ''}`)) return;
        const r = await gSend('off');
        if (r && r.state) gApply(r.state); else alert('Worker not reachable, try again');
        return;
      }
      if (!AUTO_TOP) { alert('Open Picqer in its own tab for auto batch'); return; }
      if (!shopsOpt.size) { alert('Tick shops first (Shops button at the top, on the Optimized tab)'); return; }
      await loadWarehouses();
      const wid = autoWhId();
      if (!wid) { alert('Pick the warehouse first'); renderAuto(); return; }
      if (!confirm(`Auto batch ON for everyone in ${whNameOf(wid)}\n${[...shopsOpt].map(shopName).join(', ')} · exactly ${optMax} picklists per batch\n\n` +
        'Someone who makes or gets a batch there after this (or is picking right now) is in: every time they picked everything, the next optimized batch gets made and given to them.\n' +
        'Out again after 15 min without picking anything, or when a shift leader cancels their auto batch / takes it off them. Making a batch themselves = in again.\n\n' +
        'It is on for every PC (any shift leader sees it and can turn it off). This PC runs it: keep a Picqer tab open here. Closed? Another PC with Picqer open takes over.')) return;
      if (!autoWh) { autoWh = wid; store.set('cb_auto_wh', wid); }
      const r = await gSend('on', { cfg: { wh: wid, whName: whNameOf(wid), shops: [...shopsOpt], max: optMax, be: beMode } });
      if (!r || !r.ok) { alert('Could not turn it on' + (r && r.err ? `: ${r.err}` : ' (worker not reachable)')); return; }
      autoPeople.clear(); autoGoneP.clear();
      setAutoOn(true);
      gApply(r.state);
    }
    async function gPause(uid, on) {
      const r = await gSend('pause', { uid: String(uid), uname: userName(uid), on: !!on });
      if (!r || !r.ok) { alert('Could not save' + (r && r.err ? `: ${r.err}` : ' (worker not reachable)')); renderAuto(); return; }
      G = { ...(G || {}), paused: r.state.paused || {} };
      autoAddLog(`${on ? '⏸' : '▶'} ${userName(uid)} ${on ? 'paused' : 'resumed'}`);
      if (!on && autoOn) autoKick(300);
      renderAuto();
    }
    function autoDrop(uid, why) {
      if (!autoPeople.has(uid)) return;
      autoPeople.delete(uid); autoState.delete(uid); autoHalt.delete(uid);
      autoGoneP.set(uid, { why, at: Date.now(), name: userName(uid) });
      const m = autoMadeOf(uid); if (m && m.id) autoSaveMade(uid, { ...m, id: null });
      autoAddLog(`− ${userName(uid)}: ${why} · out until they make a batch themselves`);
    }

    // target + elapsed per batch: from the batch study (worker), read at most once a minute
    let stRows = null, stAt = 0;
    function studyRows() {
      if (!GS || Date.now() - stAt < 60000) return;
      stAt = Date.now();
      fetch(`${GS.url}/study`, { credentials: 'omit', cache: 'no-store' }).then((r) => r.json()).then((j) => {
        stRows = new Map(((j && j.rows) || []).map((r) => [String(r.id), r]));
        renderAuto();
      }).catch(() => {});
    }
    const mmss = (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}` : `${m}:${String(sec % 60).padStart(2, '0')}`; };
    function timeTxt(id) {
      studyRows();
      const r = stRows && stRows.get(String(id));
      if (!r) return '';
      const from = r.first || r.seen; // picking time counts from the first pick, before that from when the batch was seen
      const el = from ? Date.now() / 1000 - from : null;
      const tg = r.target && r.target.typical;
      if (el == null) return '';
      return ` · ${r.first ? '' : 'not started · '}⏱ ${mmss(el)}${tg ? ` / 🎯 ${mmss(tg)}${r.first && el > tg ? ' ⚠' : ''}` : ''}`;
    }
    function autoText(s) {
      if (s.st === 'off') return ['', 'auto is off'];
      if (s.st === 'look') return ['wait', 'checking…'];
      if (s.st === 'make') return ['make', 'done → making the next batch…'];
      if (s.st === 'busy') {
        const b = s.b;
        const more = s.n > 1 ? ` · +${s.n - 1} more open` : '';
        if (b.err) return ['wait', `batch ${b.nr} · can't read it (${b.err})${more}`];
        if (!b.units) return ['wait', `batch ${b.nr} · can't read how much is picked${more}`];
        return ['go', `batch ${b.nr} · ${b.v}/${b.units} picked${timeTxt(b.id)}${more}`];
      }
      return [s.st === 'cap' || s.st === 'err' ? 'bad' : 'wait', s.txt || ''];
    }

    function renderPill() {
      const show = autoOn && !isOpen();
      pill.style.display = show ? '' : 'none';
      if (!show) return;
      const last = autoLog.length ? autoLog[autoLog.length - 1] : null;
      pill.className = autoOther ? 'other' : autoStop || autoErr || autoHalt.size ? 'bad' : '';
      const n = GS ? (autoOther ? Object.keys((G && G.people) || {}).length : autoPeople.size) : autoUsers.length;
      pill.innerHTML = `<i></i><b>Auto batch</b><span>${autoOther ? (typeof autoOther === 'string' ? `runs on ${esc(autoOther)}'s PC · ${n} in` : 'runs in another tab') : `${GS ? 'everyone · ' : ''}${n} ${n === 1 ? 'person' : 'people'}`}</span>` +
        `${last ? `<small>${esc(hm(last.t))} ${esc(last.txt)}</small>` : ''}`;
    }

    function renderAuto() {
      renderPill();
      const tb = panel.querySelector('.cb-tab[data-tab="opt"]');
      if (tb) tb.classList.toggle('cb-autotab', autoOn);
      if (tab !== 'opt') return;
      if (isOpen()) { // (each loads once, so no render loop)
        if (!users && !usersErr && !usersJob) loadUsers().then(renderAuto);
        if (!whTried && !(warehouses && warehouses.length)) loadWarehouses().then(renderAuto);
      }
      // don't pull an open dropdown away from under the mouse
      const f = document.activeElement;
      if (f && f.tagName === 'SELECT' && $auto.contains(f)) return;
      const wid = autoWhId();
      const whs = warehouses || [];
      const whSel = whs.length > 1 || (!wid && whs.length)
        ? `<select class="cb-sel cb-autowh" title="Only picklists of this warehouse"${autoOn ? ' disabled' : ''}>${wid ? '' : '<option value="">Pick warehouse…</option>'}` +
          `${whs.map((w) => `<option value="${esc(w.idwarehouse)}"${String(w.idwarehouse) === wid ? ' selected' : ''}>${esc(w.name)}</option>`).join('')}</select>`
        : wid ? `<span class="cb-muted">${esc(whNameOf(wid))}</span>` : '';
      const gPeople = () => { // shared mode: who is in (from this PC, or what the PC that runs it reported)
        const remote = autoOther && G ? G.people || {} : null;
        const rows = remote
          ? Object.entries(remote).map(([u, p]) => `<div class="cb-auto-p"><span class="cb-auto-dot ${esc(p.cls || 'wait')}"></span><b>${esc(p.name || userName(u))}</b><span class="cb-auto-st" title="${esc(p.txt || '')}">${esc(p.txt || '')}</span></div>`)
          : [...autoPeople.keys()].map((uid) => {
            const halt = autoHalt.get(uid);
            const s = autoState.get(uid) || { st: 'look' };
            const [cls, txt] = paused(uid) ? ['wait', '⏸ paused · no new batches'] : halt ? ['bad', halt] : autoText(s);
            const skip = !halt && s.st === 'busy' && s.b && s.b.id
              ? `<button class="cb-auto-skip" data-act="autoskip" data-u="${esc(uid)}" data-b="${esc(s.b.id)}" data-nr="${esc(s.b.nr)}" title="Stuck (something can't be picked)? Count this batch as done so they get the next one">count as done</button>` : '';
            return `<div class="cb-auto-p"><span class="cb-auto-dot ${cls}"></span><b>${esc(userName(uid))}</b><span class="cb-auto-st${cls === 'bad' ? ' cb-warn' : ''}" title="${esc(txt)}">${esc(txt)}</span>${skip}` +
              (paused(uid) ? `<button class="cb-auto-x" data-act="autoresume" data-u="${esc(uid)}" title="Resume: gets auto batches again">▶</button>`
                : `<button class="cb-auto-x" data-act="autopause" data-u="${esc(uid)}" title="Pause: no new auto batches until resumed">⏸</button>`) +
              `<button class="cb-auto-x" data-act="autodel" data-u="${esc(uid)}" title="Take out (in again when they make a batch themselves)">✕</button></div>`;
          });
        const goneSrc = remote ? Object.entries((G && G.gone) || {}) : [...autoGoneP];
        const gone = goneSrc.filter(([, g]) => g && Date.now() - g.at < 2 * 3600000).sort((a, b) => b[1].at - a[1].at).slice(0, 8)
          .map(([u, g]) => `<div class="cb-auto-p cb-muted"><span class="cb-auto-dot"></span><b>${esc(g.name || userName(u))}</b><span class="cb-auto-st" title="${esc(g.why)}">out ${esc(hm(g.at))} · ${esc(g.why)}</span></div>`);
        const pList = Object.entries((G && G.paused) || {});
        const pSel = `<select class="cb-sel cb-autopause"><option value="">${users ? '⏸ Pause someone' : 'Loading users…'}</option>` +
          (users || []).filter((u) => !paused(u.id) && !SKIP_USERS.includes(u.id)).map((u) => `<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('') + '</select>';
        const pHtml = `<div class="cb-auto-add">${pSel}${pList.map(([u, b]) => ` <span class="cb-chip" title="paused by ${esc(b.by || '?')} ${esc(hm(b.at))}">⏸ ${esc(b.name || userName(u))} <button class="cb-auto-x" data-act="autoresume" data-u="${esc(u)}" title="Resume">▶</button></span>`).join('')}</div>`;
        return pHtml + (rows.join('') || `<div class="cb-muted">${autoOn ? 'nobody yet · people join when they make or get a batch in this warehouse themselves' : 'off · when on, everyone who makes a batch in this warehouse gets the next ones automatically'}</div>`) + gone.join('');
      };
      const people = GS ? '' : autoUsers.map((uid) => {
        const halt = autoHalt.get(uid);
        const s = autoOn ? autoState.get(uid) || { st: 'look' } : { st: 'off' };
        const [cls, txt] = halt ? ['bad', halt] : autoText(s);
        // stuck batch (something can't be picked) -> count it as done by hand, then they get the next one
        const skip = !halt && s.st === 'busy' && s.b && s.b.id
          ? `<button class="cb-auto-skip" data-act="autoskip" data-u="${esc(uid)}" data-b="${esc(s.b.id)}" data-nr="${esc(s.b.nr)}" title="Stuck (something can't be picked)? Count this batch as done so they get the next one">count as done</button>`
          : '';
        const ef = effGet().by[uid];
        return `<div class="cb-auto-p"><span class="cb-auto-dot ${cls}"></span><b>${esc(userName(uid))}</b>` +
          `<span class="cb-auto-eff" title="${ef ? `${ef.b} batches · ${ef.pl} picklists · ${ef.sku} SKUs today` : 'no batches yet today'}">${effTxt(ef)}<small>/SKU</small></span>` +
          `<span class="cb-auto-st${cls === 'bad' ? ' cb-warn' : ''}" title="${esc(txt)}">${esc(txt)}</span>${skip}` +
          `<button class="cb-auto-x" data-act="autodel" data-u="${esc(uid)}" title="Stop watching">✕</button></div>`;
      }).join('');
      const pickable = (users || []).filter((u) => !autoUsers.includes(u.id) && !SKIP_USERS.includes(u.id));
      const addSel = `<select class="cb-sel cb-autoadd"><option value="">${users ? '+ Add person' : usersErr ? 'Users not loaded' : 'Loading users…'}</option>` +
        `${pickable.map((u) => `<option value="${esc(u.id)}">${esc(u.name)}</option>`).join('')}</select>`;
      const notes = [];
      if (autoStop) notes.push(`<div class="cb-auto-note cb-warn">⚠ ${esc(autoStop)}</div>`);
      if (autoOn && autoOther) notes.push(`<div class="cb-auto-note cb-muted">${typeof autoOther === 'string' ? `Runs on ${esc(autoOther)}'s PC${G && G.byName ? ` · turned on by ${esc(G.byName)} ${esc(hm(G.at))}` : ''} · you can turn it off here <button class="cb-btn" data-act="autoclaim" title="Run it on this PC from now on (the other PC stops, and only takes it back if this PC is gone for 5 min)">Take over</button>` : 'Runs in another tab on this PC'}</div>`);
      if (GS && autoOn && !autoOther && G && G.byName) notes.push(`<div class="cb-auto-note cb-muted">Runs on this PC · turned on by ${esc(G.byName)} ${esc(hm(G.at))} · on for every PC</div>`);
      if (autoOn && autoErr) notes.push(`<div class="cb-auto-note cb-warn">⚠ ${esc(autoErr)}</div>`);
      const logSrc = GS && autoOther && G ? (G.rlog || []) : autoLog;
      const logHtml = logSrc.slice(-8).reverse().map((l) => `<div><span class="cb-muted">${esc(hm(l.t))}</span> ${esc(l.txt)}</div>`).join('');
      const all = Object.values(effGet().by).reduce((t, r) => ({ b: t.b + r.b, pl: t.pl + r.pl, sku: t.sku + r.sku }), { b: 0, pl: 0, sku: 0 });
      $auto.innerHTML = `<div class="cb-auto${autoOn ? ' on' : ''}">
        <div class="cb-auto-hd"><b>Auto batch</b>${autoOn ? '<span class="cb-auto-live">ON</span>' : ''}
          <span class="cb-auto-effall" title="${all.b} batches today">${effTxt(all)}<small> picklists / SKU</small></span>
          <span class="cb-auto-sp"></span>
          ${beSelect()}${whSel}<button class="cb-btn" data-act="optshow" title="the batches themselves + log">${optShow ? 'Hide batches' : 'Batches'}</button>${GS ? '<button class="cb-btn" data-act="autosync" title="Check now if auto batch is on (shared over all PCs)">↻</button>' : ''}<button class="${autoOn ? 'cb-btn cb-auto-stop' : 'cb-go'}" data-act="autotoggle">${autoOn ? 'Turn off' : 'Turn on'}</button></div>
        <div class="cb-auto-people">${GS ? gPeople() : `${people || '<div class="cb-muted">add who gets batches</div>'}<div class="cb-auto-add">${addSel}</div>`}</div>
        ${notes.join('')}${optShow && logHtml ? `<div class="cb-auto-log">${logHtml}</div>` : ''}
      </div>`;
    }

    $auto.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      if (el.dataset.act === 'autotoggle') autoToggle();
      else if (el.dataset.act === 'autosync') { el.textContent = '…'; gPoll().finally(() => renderAuto()); }
      else if (el.dataset.act === 'autoclaim') {
        el.disabled = true; el.textContent = 'Taking over…';
        gSend('claim').then((r) => {
          if (!r || !r.ok) { alert(`Could not take over: ${(r && r.err) || 'worker not reachable'}`); renderAuto(); return; }
          gTakeOver(r.state); gApply(r.state);
          if (AUTO_TOP) autoTick().catch((e2) => console.warn('[auto batch]', e2));
        });
      }
      else if (el.dataset.act === 'optshow') { optShow = !optShow; store.set('cb_opt_show', optShow); showTab('opt'); }
      else if (el.dataset.act === 'autoskip') {
        const u = el.dataset.u, id = String(el.dataset.b);
        if (!confirm(`Count batch ${el.dataset.nr} as done for ${userName(u)}?\nThen they get the next batch. For when something in it can't be picked.`)) return;
        autoSkip.add(id);
        store.set('cb_auto_skip', [...autoSkip].slice(-300));
        autoAddLog(`${userName(u)}: batch ${el.dataset.nr} counted as done by hand`);
        autoState.delete(u);
        renderAuto();
        if (autoOn) autoKick(50);
      } else if (el.dataset.act === 'autopause' || el.dataset.act === 'autoresume') {
        gPause(el.dataset.u, el.dataset.act === 'autopause');
      } else if (el.dataset.act === 'autodel' && GS) {
        autoDrop(el.dataset.u, 'taken out by hand');
        renderAuto();
      } else if (el.dataset.act === 'autodel') {
        const u = el.dataset.u;
        autoUsers = autoUsers.filter((x) => x !== u);
        store.set('cb_auto_users', autoUsers);
        autoHalt.delete(u);
        autoState.delete(u);
        renderAuto();
      }
    });
    $auto.addEventListener('change', (e) => {
      const t = e.target;
      if (t.matches('.cb-bemode')) setBe(t.value);
      else if (t.matches('.cb-autopause')) { const u = t.value; t.blur(); if (u) gPause(u, true); }
      else if (t.matches('.cb-autoadd')) {
        const u = t.value;
        t.blur();
        if (u && !autoUsers.includes(u)) {
          autoUsers.push(u);
          store.set('cb_auto_users', autoUsers);
          if (autoOn) { autoAddLog(`+ ${userName(u)}`); autoKick(50); }
        }
        renderAuto();
      } else if (t.matches('.cb-autowh')) {
        autoWh = t.value;
        store.set('cb_auto_wh', autoWh);
        autoPl = null;
        t.blur();
        renderAuto();
      }
    });

    // never let an error in a check go unseen or stop the next one
    function autoKick(ms) { setTimeout(() => { autoTick().catch((e) => console.warn('[auto batch]', e)); }, ms); }
    setInterval(() => { if (GS) gPoll(); else if (autoOn) autoTick().catch((e) => console.warn('[auto batch]', e)); }, AUTO_POLL_MS);
    if (GS) setTimeout(gPoll, 1500);
    window.addEventListener('pagehide', () => { const l = ls.get(AUTO_LOCK); if (l && l.tab === AUTO_TAB) ls.del(AUTO_LOCK); });
    if (autoOn && !GS) autoKick(1500); // was on in this tab before the page reloaded
    renderAuto();

    // test hook (harmless in real use)
    return { optimize, diff, flyerRank, seqChanges, packBatches, _byId: byId };
  }

  /* =========================================================================
   *  AUTO PRINT + AUTO NEXT (was "Picqer Automation Suite")
   *  After a shipment, also when Picqer refreshes the page to "Gesloten": print
   *  the label, then go to the next picklist of the batch. Double letters first,
   *  then Picqer's > in the batch bar. A = pick all, N or ▶ = next by hand.
   * ========================================================================= */
  function autoNext() {
    if (!PATH.startsWith('/picklists')) return;
    const C = CFG.autoNext;
    const STATUS = 'Zending succesvol aangemaakt';
    const PROCESSED_MIN = 3;          // "Verwerkt op ... door <you>" this recent counts as just made
    const LS_ON = 'pqsuite_autonext_on_v1';
    const pickKey = String(C.pickAllKey || 'a').toLowerCase();
    let isProcessing = false;
    const enabled = C.next === true; // Shift+8 -> Auto next (off unless you turned it on)
    let rowsPromise = null, flashAtLoad = new Set(), arrival = null, pendingWarn = null;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const nm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
    const P_RE = /P\d{4}-\d+/;
    const ss = {
      get: (k) => { try { return sessionStorage.getItem(k); } catch (_) { return null; } },
      set: (k, v) => { try { sessionStorage.setItem(k, v); } catch (_) {} },
      del: (k) => { try { sessionStorage.removeItem(k); } catch (_) {} },
    };
    const idOf = (u) => { try { return (new URL(u, location.href).pathname.match(/^\/picklists\/(\d+)\/?$/) || [])[1] || null; } catch (_) { return null; } };
    const PID = picklistPageId();
    // the old separate script still installed? then stay passive so nothing prints twice
    const oldScript = () => !!document.getElementById('picqer-auto-toolbar');

    // no bar at the top anymore: warnings + the end of a batch show as a small toast bottom left
    function setInfo(txt, warn, loud) {
      if (!txt) return;
      console.log('[auto-next]', txt);
      if (!warn && !loud) return;
      if (setInfo.last === txt && Date.now() - setInfo.at < 8000) return; // same message again: once is enough
      setInfo.last = txt; setInfo.at = Date.now();
      let box = document.getElementById('pq-an-toast');
      if (!box) {
        box = document.createElement('div');
        box.id = 'pq-an-toast';
        box.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:2147483646;display:flex;flex-direction:column;gap:6px;pointer-events:none;';
        document.body.appendChild(box);
      }
      const el = document.createElement('div');
      el.style.cssText = `background:${warn ? '#7c2d12' : '#22242b'};color:#fff;font:600 13px/1.4 Arial,sans-serif;padding:9px 14px;border-radius:6px;box-shadow:0 4px 14px rgba(0,0,0,.35);max-width:380px;`;
      el.textContent = txt;
      box.appendChild(el);
      setTimeout(() => el.remove(), warn ? 6000 : 3000);
    }

    // ---------- this page ----------
    const currentRef = () => { const m = nm(document.querySelector('h1')?.textContent).match(P_RE) || document.title.match(P_RE); return m ? m[0] : null; };
    const myName = () => nm(document.querySelector('.layout-header-account .d-mobile-none')?.childNodes[0]?.textContent).toLowerCase();
    const isClosed = () => !!document.querySelector('.label-picklist-closed') || /\b(Gesloten|Closed)\b/.test(nm(document.querySelector('h1.page-title, h1')?.textContent));
    const batchNav = () => document.querySelector('.part-of-batch__batch-navigation');
    const currentLetter = () => (nm(batchNav()?.textContent).match(/Alias\s+([A-Z]+)/i) || [])[1] || null;
    function usable(a) {
      if (!a || a.classList.contains('disabled') || a.getAttribute('aria-disabled') === 'true') return null;
      const id = idOf(a.getAttribute('href') || '');
      return id && id !== PID ? a.href : null;
    }
    const batchArrow = () => usable(batchNav()?.querySelector('.fa-chevron-right')?.closest('a'));
    const headerArrow = () => usable(document.querySelector('.navigation-btn-group .fa-chevron-right')?.closest('a'));
    function liveBatchId() {
      for (const a of document.querySelectorAll('.part-of-batch a[href*="/picklists/batches/"]')) {
        const m = (a.getAttribute('href') || '').match(/\/picklists\/batches\/(\d+)/);
        if (m) return m[1];
      }
      return null;
    }

    // batch + letter + next arrow are saved while the picklist is open, so they are known after the refresh
    const CTX = 'an_ctx_' + PID, DONE = 'an_done_' + PID;
    let lastCtx = '';
    function saveCtx() {
      if (!PID || isClosed()) return;
      const c = { batchId: liveBatchId(), letter: currentLetter(), arrow: batchArrow() };
      const s = JSON.stringify(c);
      if (s === lastCtx) return;
      lastCtx = s;
      ss.set(CTX, JSON.stringify({ ...c, t: Date.now() }));
    }
    function savedCtx() { try { return JSON.parse(ss.get(CTX) || 'null'); } catch (_) { return null; } }
    function ctx() {
      const s = savedCtx() || {};
      return { batchId: liveBatchId() || s.batchId || null, letter: currentLetter() || s.letter || null, arrow: batchArrow() || s.arrow || null, header: headerArrow() };
    }
    const wasHandled = () => !!ss.get(DONE);
    const markHandled = () => ss.set(DONE, String(Date.now()));
    function prune() {
      try {
        const cut = Date.now() - 12 * 3600e3;
        for (let k = sessionStorage.length - 1; k >= 0; k--) {
          const key = sessionStorage.key(k);
          if (!/^an_(ctx|done)_/.test(key || '')) continue;
          const v = sessionStorage.getItem(key);
          let t = 0;
          if (key.startsWith('an_done_')) t = +v || 0;
          else { try { t = JSON.parse(v).t || 0; } catch (_) {} }
          if (t < cut) sessionStorage.removeItem(key);
        }
      } catch (_) {}
    }

    // ---------- was a shipment just made? ----------
    const FLASH_SEL = '.alert-success, .alert, [role="alert"], .toast, .notification, .flash, [class*="toast"]';
    const flashEls = () => [...document.querySelectorAll(FLASH_SEL)].filter((el) => (el.textContent || '').includes(STATUS));
    let procCache = null;
    function processed() {
      if (procCache) return procCache;
      const txt = nm(document.querySelector('.header-subtitle')?.textContent);
      const m = txt.match(/(?:Verwerkt op|Processed on)\s+(\d{1,2})-(\d{1,2})-(\d{4}),?\s+(?:om\s+|at\s+)?(\d{1,2}):(\d{2})(?::\d{2})?(?:\s+(?:door|by)\s+(.+))?/i);
      if (!m) return null;
      const by = nm(m[6]).toLowerCase().split(/\s+(?:vanuit|from|toegewezen|assigned)\b/)[0].trim();
      procCache = { at: new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime(), by };
      return procCache;
    }
    function processedInfo() {
      const p = processed();
      if (!p) return { recent: false, byMe: false, byOther: false };
      const age = Date.now() - p.at, me = myName(), known = !!p.by && !!me;
      const byMe = known && (p.by === me || p.by.includes(me) || me.includes(p.by));
      return { recent: age > -2 * 60000 && age < PROCESSED_MIN * 60000, byMe, byOther: known && !byMe };
    }
    function shipmentJustMade() {
      if (!PID || wasHandled()) return null;
      const closed = isClosed();
      const flashes = flashEls();
      if (flashes.some((el) => !flashAtLoad.has(el)) && (closed || getShipmentId())) return 'shipment made';
      if (!closed) return null;
      if (flashes.length && !arrival) return 'shipment made';
      const p = processedInfo();
      if (p.byOther) return null;                       // someone else did it
      if (savedCtx()) return 'picklist closed';         // it was open in this tab, now closed
      if (p.byMe && p.recent) return 'picklist closed'; // you processed it just now
      return null;
    }

    // ---------- label ----------
    function getShipmentId() {
      const tag = document.getElementById('bundle-script-tag-picqer-picklists-show');
      if (tag) {
        try {
          const m = JSON.parse(tag.getAttribute('data-params'))?.createShipmentBackgroundActionStartUrl?.match(/shipment=(\d+)/);
          if (m && +m[1] > 0) return m[1];
        } catch (_) {}
      }
      let best = null;
      for (const a of document.querySelectorAll('a[href*="/shipments/"]')) {
        let u;
        try { u = new URL(a.getAttribute('href'), location.href); } catch (_) { continue; }
        if (u.host !== location.host) continue;
        const m = u.pathname.match(/\/shipments\/(\d+)/);
        if (m && (!best || +m[1] > +best)) best = m[1];
      }
      if (best) return best;
      const ids = [...document.documentElement.innerHTML.matchAll(/\/picklists\/shipments\/(\d+)/g)].map((x) => +x[1]).filter((n) => n > 0);
      return ids.length ? String(Math.max(...ids)) : null;
    }
    async function waitShipmentId(ms) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { const id = getShipmentId(); if (id) return id; await wait(250); }
      return null;
    }
    async function printLabel(shipmentId) {
      try {
        const r = await fetch(`/picklists/shipments/${shipmentId}/printlabel`, {
          method: 'POST', credentials: 'same-origin', headers: jsonHeaders(),
          body: JSON.stringify({ amount: 1, printer_id: C.printerId || '', idpicklist_shipment: shipmentId }),
        });
        return r.ok;
      } catch (_) { return false; }
    }

    // ---------- batch page ----------
    const actionOf = (row) => [...row.querySelectorAll('a,button')].find((b) => /^(verwerk|process)$/i.test(nm(b.textContent)));
    function rowHref(row) {
      const links = [...row.querySelectorAll('a[href]')];
      const a = links.find((l) => P_RE.test(l.textContent) && idOf(l.getAttribute('href'))) || links.find((l) => idOf(l.getAttribute('href')));
      return a ? a.getAttribute('href') : null;
    }
    function aliasOf(row) {
      const tag = nm(row.querySelector('.picklist-alias')?.textContent);
      if (tag) return tag.split(' ')[0];
      const cell = [...row.querySelectorAll('td')].map((td) => nm(td.textContent)).find((t) => /^[A-Z]{1,3}$/.test(t));
      if (cell) return cell;
      const first = nm(row.querySelector('td')?.textContent).split(' ')[0];
      return /^[A-Z]{1,3}$/i.test(first) ? first : '';
    }
    function parseRows(doc) {
      let rows = [...doc.querySelectorAll('.batch-picklists-table tbody tr')];
      if (!rows.length) rows = [...doc.querySelectorAll('tbody tr')];
      rows = rows.filter((r) => P_RE.test(r.textContent) && rowHref(r));
      const anyAction = rows.some((r) => actionOf(r));
      return rows.map((r) => {
        const href = rowHref(r);
        const green = r.classList.contains('picklist-closed') || r.classList.contains('success') || r.classList.contains('table-success');
        return {
          id: idOf(href), ref: (r.textContent.match(P_RE) || [])[0], alias: aliasOf(r), url: new URL(href, location.href).href,
          open: !(green || (anyAction ? !actionOf(r) : /Verwerkt|Compleet|Geannuleerd/.test(r.textContent))),
        };
      });
    }
    async function loadRows(batchId) {
      if (!batchId) return null;
      try {
        const r = await fetch(`/picklists/batches/${batchId}`, { credentials: 'same-origin', headers: { Accept: 'text/html' } });
        if (!r.ok) return null;
        const rows = parseRows(new DOMParser().parseFromString(await r.text(), 'text/html'));
        return rows.length ? rows : null;
      } catch (_) { return null; }
    }

    // ---------- next ----------
    function go(url, info, seen) {
      setInfo(info);
      ss.set('an_chain', JSON.stringify({ t: Date.now(), to: idOf(url), seen: [...seen, PID].slice(-80) }));
      if (pendingWarn) ss.set('an_warn', pendingWarn);
      location.assign(url);
    }
    function stop(info) {
      if (pendingWarn) setInfo(`${info} · ⚠ ${pendingWarn}`, true); else setInfo(info);
      isProcessing = false;
    }
    function takeChain() {
      let ch = null;
      try { ch = JSON.parse(ss.get('an_chain') || 'null'); } catch (_) {}
      ss.del('an_chain');
      return ch && ch.to === PID && Date.now() - ch.t < 20000 ? ch : null;
    }
    async function goNext(seen) {
      if (!PID) return stop('open a picklist first');
      const c = ctx();
      if (c.batchId && !rowsPromise) rowsPromise = loadRows(c.batchId);
      const rows = rowsPromise ? await Promise.race([rowsPromise, wait(2500).then(() => null)]) : null;
      const myRef = currentRef();
      const isMe = (p) => p.id === PID || (!!myRef && p.ref === myRef);
      const ok = (p) => p.open && !isMe(p) && !seen.includes(p.id);
      const i = rows ? rows.findIndex(isMe) : -1;
      const pick = (f) => !rows ? null : i < 0 ? (rows.find(f) || null) : (rows.slice(i + 1).find(f) || rows.slice(0, i).find(f) || null);
      if (c.letter) { // 1) same letter still open (the doubles: G, G, G)
        const L = c.letter.toUpperCase();
        const dup = pick((p) => ok(p) && p.alias.toUpperCase() === L);
        if (dup) return go(dup.url, `→ ${dup.alias} ${dup.ref} (same letter)`, seen);
      }
      if (c.arrow && !seen.includes(idOf(c.arrow))) { // 2) next letter = Picqer's > in the batch bar
        const row = rows && rows.find((p) => p.id === idOf(c.arrow));
        if (!row || row.open) return go(c.arrow, `→ next letter${row && row.alias ? ' ' + row.alias : ''}`, seen);
      }
      if (rows) { // 3) next one in the batch that is still open
        const nx = pick(ok);
        if (nx) return go(nx.url, `→ ${nx.alias} ${nx.ref}`, seen);
        setInfo('batch done ✓', false, true);
        return stop('batch done ✓');
      }
      if (!c.batchId && !c.letter && c.header && !seen.includes(idOf(c.header))) return go(c.header, '→ next', seen); // 4) no batch
      return stop(c.batchId || c.letter ? 'end of batch' : 'no next found');
    }

    async function printAndNext(why) {
      if (isProcessing) return;
      if (oldScript()) { setInfo('old "Picqer Automation Suite" still installed · delete it in Tampermonkey', true); return; }
      isProcessing = true;
      markHandled(); // never twice for the same picklist in this tab
      setInfo('✓ ' + why);
      const c = ctx();
      if (enabled && c.batchId && !rowsPromise) rowsPromise = loadRows(c.batchId); // load the batch while the label prints
      if (C.printLabel) {
        const shipmentId = await waitShipmentId(2500);
        if (shipmentId) {
          setInfo('printing label…');
          if (!(await printLabel(shipmentId))) pendingWarn = `${currentRef() || PID}: label print failed`;
        } else pendingWarn = `${currentRef() || PID}: no shipment found, label not printed`;
      }
      if (!enabled) return stop(pendingWarn ? 'auto next off' : C.printLabel ? 'label printed' : 'auto next off');
      if (pendingWarn) setInfo('⚠ ' + pendingWarn, true);
      await wait(+C.delayMs || 0);
      await goNext([]);
    }
    function check() {
      if (isProcessing) return;
      const why = shipmentJustMade();
      if (why) printAndNext(why);
    }

    // ---------- went back on purpose (< in the batch bar or the header, or the browser back button) ----------
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || !a.querySelector('.fa-chevron-left, .fa-angle-left, .fa-arrow-left')) return;
      const id = idOf(a.getAttribute('href') || '');
      if (id) ss.set('an_back', id);
    }, true);
    const cameBack = () => {
      const b = ss.get('an_back');
      if (b && b === PID) return true;
      try { return ['back_forward', 'reload'].includes((performance.getEntriesByType('navigation')[0] || {}).type); } catch (_) { return false; }
    };

    // ---------- true pick all ----------
    // clicks Picqer's own ✓ (pick this line) on every line, like picking by hand, so Picqer opens its
    // "Zending maken" popup itself (we don't touch that popup)
    // what is left on a line: the "1 / 1" text Picqer shows (its data-amount attributes don't always update)
    const lineLeft = (it) => {
      const m = nm(it.querySelector('.product-pick-status')?.textContent).match(/(\d+)\s*\/\s*(\d+)/);
      if (m) return +m[2] - +m[1];
      const num = (el) => +(nm(el?.textContent) || el?.dataset.amount || 0);
      return num(it.querySelector('.amount')) - num(it.querySelector('.amount-picked'));
    };
    const lineBtn = (it) => { const b = it.querySelector('button.product-pick-all'); return b && !b.disabled ? b : null; };
    const openLines = () => [...document.querySelectorAll('.picklist-product-list__item')].filter((it) => lineLeft(it) > 0 && lineBtn(it));
    // Picqer's own pick calls (the ✓ sends POST /api/v1/picklists/<id>/pick): we watch their answers, so we go
    // 1 line at a time, only after Picqer said OK. Too fast = Picqer's rate limit (429) and the line is NOT picked
    const pickNet = { n: 0, status: 0 };
    try {
      const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
      XMLHttpRequest.prototype.open = function (m, u) { this.__pqPick = /post/i.test(m) && /\/picklists\/\d+\/pick\/?(\?|$)/.test(String(u)); return XO.apply(this, arguments); };
      XMLHttpRequest.prototype.send = function () {
        if (this.__pqPick) this.addEventListener('loadend', () => { pickNet.n++; pickNet.status = this.status; });
        return XS.apply(this, arguments);
      };
    } catch (_) {}
    async function pickByLines() {
      let busy = 0; // Picqer said "too many" in a row
      for (let guard = 0; guard < 300; guard++) {
        const it = openLines()[0];
        if (!it) return 'done';
        const code = it.dataset.productcode || 'a line';
        const before = lineLeft(it), n0 = pickNet.n;
        lineBtn(it).click();
        const t0 = Date.now();
        while (Date.now() - t0 < 2500 && pickNet.n === n0) await wait(25); // Picqer's answer to this pick
        if (pickNet.n !== n0 && pickNet.status === 429 && busy < 3) { // too fast: wait a bit and do the same line again
          busy++;
          setInfo(`Picqer: slow down · waiting ${busy * 1.5} s…`, false, true);
          await wait(busy * 1500);
          continue;
        }
        if (pickNet.n !== n0 && pickNet.status && (pickNet.status < 200 || pickNet.status >= 300)) {
          setInfo(pickNet.status === 429 ? `Picqer: too many requests · ${code} not picked · press A again in a few sec`
            : `Picqer said no (HTTP ${pickNet.status}) to ${code} · press A again`, true); // no reload: the page keeps what got picked
          return 'error';
        }
        busy = 0;
        if (pickNet.n === n0) { // never saw the call: go by the line itself
          if (it.isConnected && lineLeft(it) === before && lineBtn(it)) { setInfo(`pick all: ${code} did not get picked`, true); return 'error'; }
          await wait(400);
        }
        await wait(120); // Picqer redraws the line, then the next one (was 450 ms)
      }
      return 'done';
    }

    async function truePickAll() {
      if (!PID) return setInfo('open a picklist first', true);
      if (isClosed()) return setInfo('this picklist is closed', true);
      if (openLines().length) { // the normal way: Picqer's own buttons
        isProcessing = true;
        setInfo('picking everything…', false, true);
        const res = await pickByLines();
        isProcessing = false;
        if (res === 'done') {
          setInfo('everything picked ✓', false, true); // Picqer opens its own "Zending maken" popup
          // the page did not follow (lines still look open while Picqer said OK to every pick)? then Picqer won't
          // open Zending maken either: reload once and press Zending maken ourselves. Page shows all picked = leave it to Picqer
          setTimeout(() => {
            if (isClosed()) return;
            const stale = [...document.querySelectorAll('.picklist-product-list__item')].some((it) => lineLeft(it) > 0);
            if (!stale) return confirmShip(null); // Picqer opened its own popup: press its Zending maken
            ss.set('pq_pa_ship', String(PID));
            location.reload();
          }, 2500);
        }
        return;
      }
      if ([...document.querySelectorAll('.picklist-product-list__item')].length && ![...document.querySelectorAll('.picklist-product-list__item')].some((it) => lineLeft(it) > 0)) {
        return setInfo('everything is picked already', false, true);
      }
      // no pick buttons on this page: Picqer's pick call per location, then reload
      setInfo('picking everything…', false, true);
      let pl;
      try {
        const r = await fetch(`/api/v1/picklists/${PID}`, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        pl = await r.json();
      } catch (e) { return setInfo(`pick all: could not read the picklist (${e.message})`, true); }
      const todo = [];
      let noLoc = 0;
      for (const p of pl.products || []) {
        const left = (+p.amount || 0) - (+(p.amount_picked != null ? p.amount_picked : p.amountpicked) || 0);
        if (left <= 0) continue;
        const locs = (p.pick_locations || []).filter((l) => (+l.amount || 0) - (+l.amount_picked || 0) > 0);
        if (!locs.length) { if (!p.has_parts) noLoc++; continue; } // a set (has_parts) gets picked through its parts
        for (const l of locs) todo.push({ id: l.idpicklist_product_location, amount: (+l.amount || 0) - (+l.amount_picked || 0), code: p.productcode });
      }
      if (!todo.length) return setInfo(noLoc ? `nothing to pick here (${noLoc} without a location)` : 'everything is picked already', !!noLoc, true);
      let ok = 0;
      const bad = [];
      for (const t of todo) {
        try {
          const r = await fetch(`/api/v1/picklists/${PID}/pick`, { method: 'POST', credentials: 'same-origin', headers: jsonHeaders(),
            body: JSON.stringify({ idpicklist_product_location: t.id, amount: t.amount }) });
          if (r.ok) ok++; else bad.push(`${t.code} (HTTP ${r.status})`);
        } catch (_) { bad.push(`${t.code} (no connection)`); }
      }
      if (bad.length || noLoc) setInfo(`picked ${ok}/${todo.length}${bad.length ? ` · not: ${bad.join(', ')}` : ''}${noLoc ? ` · ${noLoc} without a location` : ''}`, true);
      else setInfo(`picked all ${ok} ✓ · making the shipment…`, false, true);
      // this page has no pick buttons, so Picqer can't see the picks yet: reload once and press Picqer's own
      // "Zending maken" button right after (see shipAfterPick below)
      if (!bad.length && !noLoc) ss.set('pq_pa_ship', String(PID));
      setTimeout(() => location.reload(), bad.length ? 2500 : 300);
    }

    window.addEventListener('keydown', (e) => {
      if (isTyping(e) || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      if (document.getElementById('pqs-ov') || document.getElementById('zaplog-ov') || document.getElementById('ca-ov')) return;
      const cb = document.getElementById('cb-overlay');
      if (cb && cb.style.display === 'flex') return;
      const k = (e.key || '').toLowerCase();
      if (k !== pickKey) return;
      // a scanner typing an "a" in a barcode is not you pressing A
      loneKey(e, () => {
        if (!can('pickAll') && !can('truePickAll')) { if (document.querySelector('.pick-all-button')) setInfo('Pick alles is not for your team'); return; }
        // people with Picqer's own Pick alles button: A = that button (one click, Picqer does the rest)
        const btn = [...document.querySelectorAll('.pick-all-button')].find((b) => b.offsetParent !== null && !b.disabled && !b.dataset.pqLock && !b.classList.contains('disabled'));
        if (btn) { btn.click(); return; }
        // no Pick alles button for this person / picklist: tick every line (only teams with truePickAll)
        if (can('truePickAll') && PID) { if (!isProcessing) truePickAll(); return; }
      });
    });

    if (!PID) return; // batch page, singles etc: only the A key
    // after a pick all without pick buttons (the page reloaded to show the picks): press Picqer's "Zending maken"
    // Picqer's "Zending maken" popup (profile is preselected, weight filled in): press its blue Zending maken once
    const shipBtns = (root) => [...root.querySelectorAll('button, input[type="submit"], a.btn, a[role="button"]')].filter((b) => b.offsetParent !== null && !b.disabled && SHIPRX.test(b.textContent || b.value || ''));
    function confirmShip(first) {
      const before = new Set(shipBtns(document)); // the popup's button is a new one
      let n = 0;
      const look = () => {
        const dlg = [...document.querySelectorAll('.modal, [role="dialog"], .dialog, .vfm, .popup')].find((d) => d.offsetParent !== null && /zending maken/i.test(d.textContent || ''));
        const all = shipBtns(document);
        const go = (dlg && shipBtns(dlg).find((b) => b !== first)) || all.find((b) => b !== first && !before.has(b))
          || (!first && all.length > 1 ? all[all.length - 1] : null); // popup already open: its button comes last in the page
        if (go) {
          const box = dlg || go.closest('form, section, div[class*="modal" i], div[class*="dialog" i]') || document;
          const w = box.querySelector('input[name*="weight" i], input[id*="weight" i], input[name*="gewicht" i]') || box.querySelector('input[type="number"]');
          if (w && !String(w.value).trim()) return setInfo('fill in the weight, then Zending maken', true); // never send it without a weight
          setInfo('making the shipment ✓', false, true);
          go.click();
          return;
        }
        if (++n < 25) setTimeout(look, 200); // the popup takes a moment
        else setInfo('press Zending maken in the popup', true);
      };
      setTimeout(look, 300);
    }
    const SHIPRX = /^\s*(zending maken|zending aanmaken|maak zending|create shipment)\s*$/i;
    if (ss.get('pq_pa_ship') === String(PID)) {
      ss.del('pq_pa_ship');
      let n = 0;
      const tryShip = () => {
        if (isClosed()) return setInfo('done ✓');
        const btn = [...document.querySelectorAll('button, a.btn, a[role="button"], input[type="submit"]')].find((b) => b.offsetParent !== null && !b.disabled && SHIPRX.test(b.textContent || b.value || ''));
        if (btn) { setInfo('making the shipment…', false, true); btn.click(); confirmShip(btn); return; }
        if (++n < 20) setTimeout(tryShip, 300); // Picqer draws its buttons a moment after load
        else { setInfo('everything picked ✓ · press Zending maken', true); try { diag && diag('PICKALL', 'no Zending maken button found'); } catch (_) {} }
      };
      setTimeout(tryShip, 400);
    }
    prune();
    arrival = takeChain();
    const warn = ss.get('an_warn');
    const c0 = ctx();
    setInfo(isClosed() ? (wasHandled() ? 'done · ▶ = next' : 'closed') : c0.letter ? `letter ${c0.letter}` : c0.batchId ? 'in batch' : 'no batch');
    if (warn) { ss.del('an_warn'); setInfo('⚠ ' + warn, true); }
    const back = cameBack();
    if (ss.get('an_back') === PID) ss.del('an_back');
    if (isClosed() && arrival && !back) { // we jumped here ourselves but this one is done already: keep going
      const seen = arrival.seen || [];
      if (seen.includes(PID) || seen.length >= 60) { setInfo('went round the batch · stopped', true); return; }
      isProcessing = true;
      setInfo('already done → skipping');
      setTimeout(() => goNext(seen), 300);
      return;
    }
    saveCtx();
    flashAtLoad = new Set(flashEls());
    let t = null;
    new MutationObserver(() => {
      if (t || isProcessing) return;
      t = setTimeout(() => { t = null; saveCtx(); check(); }, 300);
    }).observe(document.body, { subtree: true, childList: true }); // elements only: text ticking on the page is no reason to look
    setTimeout(check, 600); // a moment later, so an old copy of the script shows up first if it is still installed
    setTimeout(check, 2000);
    // opened a picklist that is closed already (Gesloten) inside a batch: straight to the next one,
    // unless you went back to it on purpose, or it was just processed here (then the label goes first)
    if (enabled && C.skipClosed !== false && isClosed() && !back) {
      setTimeout(() => {
        if (isProcessing || shipmentJustMade()) return;
        const c = ctx();
        if (!c.batchId && !c.letter) return; // not in a batch: stay
        isProcessing = true;
        setInfo('closed → next', false, true);
        goNext([]);
      }, 750);
    }
  }

  /* =========================================================================
   *  PRODUCT COLORS (was "Picqer Card Color")
   *  Picklist lines get a colored bar when their PRODUCT CODE matches exactly
   *  (GLW-MASKER-75 does not match GLW-MASKER-750), plus a "2x" badge when more
   *  than 1. Colors: shared colors.js on GitHub + this PC's own (Shift+8 -> Colors),
   *  this PC's win.
   * ========================================================================= */
  const LS_COLORS_LOCAL = 'pqsuite_colors_local_v1';
  const okColor = (v) => /^#[0-9a-f]{3,8}$/i.test(v) || /^[a-z]{3,20}$/i.test(v) || /^(rgb|rgba|hsl|hsla)\([\d\s.,%]+\)$/i.test(v);
  const codeKey = (s) => String(s || '').trim().toUpperCase();
  function localColors() {
    let c = lsGet(LS_COLORS_LOCAL, null);
    if (!c || typeof c !== 'object' || Array.isArray(c)) {
      // first time: take over product codes the old Card Color script had on this PC
      // (names like "Testo Charge" are skipped, colors match on the exact code now)
      c = {};
      const old = lsGet('picqer_custom_colors', null);
      const shared = COLORS_SRC.data || {};
      if (old && typeof old === 'object') {
        for (const [k, v] of Object.entries(old)) if (k && !/\s/.test(k.trim()) && typeof v === 'string' && shared[k] !== v) c[k.trim()] = v;
      }
      lsSet(LS_COLORS_LOCAL, c);
    }
    return c;
  }
  // product code (upper case) -> color, this PC first
  function colorMap() {
    const map = new Map();
    for (const [k, v] of Object.entries(localColors())) if (codeKey(k) && okColor(v)) map.set(codeKey(k), v);
    for (const [k, v] of Object.entries(COLORS_SRC.data || {})) if (codeKey(k) && okColor(v) && !map.has(codeKey(k))) map.set(codeKey(k), v);
    return map;
  }
  // product code of a picklist line: data-productcode, else the code link at the top of the line
  const lineCode = (item) => (item.getAttribute('data-productcode') || item.querySelector('.picklist-product-list__item__label a')?.textContent || '').trim();
  const colorsChanged = () => window.dispatchEvent(new CustomEvent('pq-colors'));

  function cardColor() {
    if (!PATH.startsWith('/picklists')) return;
    const C = CFG.cardColor;
    addStyle('pq-cc-style', `.pq-cc-badge{position:absolute;left:-32px;top:50%;transform:translateY(-50%);background:#333;color:#fff;font-weight:700;font-size:13px;
      padding:3px 6px;border-radius:4px;box-shadow:1px 1px 4px rgba(0,0,0,.2);z-index:99;border:1px solid #fff;pointer-events:none}`);
    function paint() {
      const map = colorMap();
      document.querySelectorAll('.picklist-product-list__item').forEach((item) => {
        const code = lineCode(item);
        const color = flagOff('cardColor') ? '' : (code && map.get(codeKey(code))) || ''; // exact product code only
        const q = item.querySelector('.pickbuttons .amount');
        const qty = q ? parseInt(q.getAttribute('data-amount'), 10) || 1 : 1;
        const want = color && C.qtyBadge && qty > 1 ? `${qty}x` : '';
        const badge = item.querySelector(':scope > .pq-cc-badge');
        // already right? then leave the line alone (no extra page changes)
        if ((item.dataset.pqCc || '') === color && (badge ? badge.textContent : '') === want && (!color || item.style.borderLeft)) return;
        if (badge) badge.remove();
        if (!color) {
          if (item.dataset.pqCc) { item.style.borderLeft = ''; delete item.dataset.pqCc; }
          return;
        }
        item.style.borderLeft = `14px solid ${color}`;
        item.style.position = 'relative';
        item.dataset.pqCc = color;
        if (want) {
          const b = document.createElement('div');
          b.className = 'pq-cc-badge';
          b.textContent = want;
          item.appendChild(b);
        }
      });
    }
    let t = null;
    const later = () => { if (!t) t = setTimeout(() => { t = null; paint(); }, 200); };
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
    window.addEventListener('pq-colors', paint);
    window.addEventListener('pq-flags', paint);
    paint();
  }

  // =====================================================================
  //  LEADERBOARD + KING OF THE HILL + 🪙 PANEL (inventory · stats · shop) + SKINS + DROP CRATES
  //  points: by products to scan (1 = 1,334, +0,4 each extra, max 12; Clearly x1,25 on the worker) · lines with has_parts don't count (their parts do)
  //  colors = points in the last 15 min (nothing extrapolated):
  //    69+ blue · 60+ dark green · 44+ green · 35+ orange · less red
  //  king of the hill = #1 with 21+ points: +20 coins every minute on top. Packing points are coins too.
  //  Warehouses (3.86): every warehouse in WAREHOUSES (worker) gets its own board + king; the lists have a switch,
  //  the rank card shows the warehouse you work in. Announcements (3.86): Shift+9 → 📢, see ANNOUNCEMENTS below.
  //  The middle stop (Cloudflare worker) asks Picqer once a minute for everyone and keeps today, coins,
  //  the king and the skins. Without it every PC asks Picqer itself (then no king, coins or skins).
  // =====================================================================
  // skins 2.0 helpers: art sits in the header from the middle (the skins were drawn on a 1200 px wide header)
  const XC = (dx) => `calc(50% ${dx < 0 ? '-' : '+'} ${Math.abs(dx)}px)`;
  const FX = '#pq-void-fx', SKY = '#pq-sky';
  const live = (sel, anim) => `${FX}.live ${sel}{animation:${anim}}`;
  const liveSky = (sel, anim) => `html.pq-live ${SKY} ${sel}{animation:${anim}}`;
  const SPARK = 'clip-path:polygon(50% 0,60% 40%,100% 50%,60% 60%,50% 100%,40% 60%,0 50%,40% 40%)';
  const GLYPHS = 'ｱ7ｶ0ﾐ1ﾂ9ｦ4ﾘ8ｹ2ﾈ5ﾅ3ﾑ6ﾁｸ0ﾜ1ﾔ7ﾙ9ﾓ2ｴ8ﾎ4ﾃ6ｼ0ﾏ3ﾗ5ﾊ1ｲ7ｾ9ﾛ2ﾇ8ｳ4ﾋ6ﾌ0ﾍ3ｺ5ﾕ1ﾖ7ｿ9ｻ2ﾄ8ｷ4ﾆ6ﾒ0ｽ3ﾀ5ｵ1ﾉ7ﾝ9';
  // dark: the whole of Picqer goes dark in the skin's colors (th = tint hue, ah/as = accent hue/saturation)
  // keyframes of the 50 skins from skin lab 2 (11 s cycles: the movement sits in the first 4 s = one burst)
  const LAB_KF = `@keyframes bTw{0%{opacity:.25}9%{opacity:.75}18%{opacity:.25}27%{opacity:.75}36%,100%{opacity:.5}}@keyframes bSw{0%{transform:translateX(-110%)}35%,100%{transform:translateX(440%)}}@keyframes bOrb{0%,36%,100%{opacity:.7}18%{opacity:1}}@keyframes bSpin45{0%{transform:rotate(0)}36%,100%{transform:rotate(45deg)}}@keyframes bRing{0%{transform:scale(.3);opacity:.9}28%,100%{transform:scale(5);opacity:0}}@keyframes bRise{0%{transform:translateY(0);opacity:0}4%{opacity:1}30%{opacity:.9}36%,100%{transform:translateY(-50%);opacity:0}}@keyframes bDisk{0%{transform:rotate(-12deg) scaleY(.22) rotate(0)}36%,100%{transform:rotate(-12deg) scaleY(.22) rotate(360deg)}}@keyframes bWave{0%,36%,100%{transform:skewX(0) translateX(0)}12%{transform:skewX(14deg) translateX(-24px)}24%{transform:skewX(-10deg) translateX(12px)}}@keyframes bSpark{0%,16%,100%{transform:scale(0) rotate(0);opacity:0}6%{transform:scale(1) rotate(45deg);opacity:1}}@keyframes bGrid{0%{background-position:0 0,0 0}36%,100%{background-position:0 0,0 28px}}@keyframes bFall{0%{transform:translateY(0);opacity:.35}4%,32%{opacity:1}36%,100%{transform:translateY(55px);opacity:.35}}@keyframes bDrop{0%{background-position:0 0}36%,100%{background-position:-18px 90px}}@keyframes bBolt{0%,9%{opacity:0}10%{opacity:1}11%{opacity:.15}12.5%{opacity:1}15%,100%{opacity:0}}@keyframes bGlow{0%,36%,100%{filter:brightness(1)}18%{filter:brightness(1.35)}}@keyframes bSnow{0%{transform:translateY(0)}36%,100%{transform:translateY(52px)}}@keyframes bSnowP{0%{transform:translateY(0)}36%,100%{transform:translateY(260px)}}@keyframes bFoil{0%{background-position:0 0}36%,100%{background-position:400px 0}}@keyframes bPulse{0%{transform:translateX(0);opacity:0}3%{opacity:1}30%{transform:translateX(var(--dx));opacity:1}33%,100%{transform:translateX(var(--dx));opacity:0}}@keyframes bBob{0%,36%,100%{transform:translateY(0)}18%{transform:translateY(-4px)}}@keyframes bGlitch{0%,4%{opacity:0;transform:none}5%{opacity:1;transform:translateX(-14px)}6%{opacity:0}9%{opacity:1;transform:translateX(10px)}10%,100%{opacity:0;transform:none}}@keyframes bShoot{0%,6%{opacity:0;transform:rotate(-14deg) translateX(0)}8%{opacity:1}18%,100%{opacity:0;transform:rotate(-14deg) translateX(280px)}}@keyframes bSwim{0%,36%,100%{transform:var(--r) translateX(0)}18%{transform:var(--r) translateX(-14px)}}@keyframes bPetal{0%{background-position:0 0}36%,100%{background-position:-160px 52px}}@keyframes bPulseO{0%,36%,100%{opacity:.35}18%{opacity:.95}}@keyframes bBlink{0%,49%{opacity:1}50%,100%{opacity:0}}@keyframes bSpinF{0%{transform:rotate(0)}36%,100%{transform:rotate(360deg)}}@keyframes bZoom{0%{transform:scale(.2);opacity:0}5%{opacity:1}30%,100%{transform:scale(3.2);opacity:0}}@keyframes bFlick{0%,8%,11%,14%,36%,100%{opacity:1}9%,12.5%{opacity:.25}}@keyframes bTick{0%{transform:rotate(0)}9%{transform:rotate(30deg)}18%{transform:rotate(60deg)}27%{transform:rotate(90deg)}36%,100%{transform:rotate(120deg)}}@keyframes bSlide{0%{background-position:0 0}36%,100%{background-position:240px 0}}@keyframes bDiskB{0%{transform:rotate(8deg) scaleY(.2) rotate(0)}36%,100%{transform:rotate(8deg) scaleY(.2) rotate(-360deg)}}@keyframes bBobL{0%,36%,100%{transform:translateY(0) scale(1)}18%{transform:translateY(-14px) scale(1.12,.9)}}@keyframes bZoomW{0%{transform:scale(.25);opacity:0}6%{opacity:1}30%{transform:scale(1.5);opacity:1}36%,100%{transform:scale(2.2);opacity:0}}@keyframes bLas1{0%,36%,100%{transform:rotate(3deg)}18%{transform:rotate(-4deg)}}@keyframes bLas2{0%,36%,100%{transform:rotate(-3deg)}18%{transform:rotate(4deg)}}`;
  const SKIN_LOOK = {
    // ----- skin lab 2 (4.02) -----
    blackhole: { anim: true, art: true, accent: '#7dd3fc', line: '#e0f2fe', bg: 'radial-gradient(ellipse 300px 70px at calc(50% - 180px) 26px,rgba(125,211,252,.22),transparent 70%),linear-gradient(90deg,#010308,#06101f 55%,#0a1830)', dark: { th: 215, ah: 200, as: '100%', fx: 'sweep', stars: true, onAcc: '#031018' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 310px);top:-104px;width:260px;height:260px;border-radius:50%;background:conic-gradient(from 0deg,#fff,#7dd3fc,#1d4ed8,#fde68a,#fff,#7dd3fc,#1e3a8a,#fff);-webkit-mask:radial-gradient(circle,transparent 22%,#000 24%,#000 44%,transparent 66%);mask:radial-gradient(circle,transparent 22%,#000 24%,#000 44%,transparent 66%);transform:rotate(8deg) scaleY(.2)} ${FX}.live .a1{animation:bDiskB 11s cubic-bezier(.4,0,.2,1) 0s 1 both} ${FX} .a2{display:block;left:calc(50% - 200px);top:6px;width:40px;height:40px;border-radius:50%;background:#000;box-shadow:0 0 0 1.5px #fff,0 0 16px 5px rgba(125,211,252,.75),0 0 46px 12px rgba(29,78,216,.4)} ${FX} .a3{display:block;left:calc(50% - 212px);top:-6px;width:64px;height:64px;border-radius:50%;border:2px solid transparent;border-top-color:rgba(255,255,255,.85);filter:blur(.5px);transform:rotate(8deg)}` },
    phoenix: { anim: true, art: true, accent: '#ffb020', line: '#ffe08a', bg: 'radial-gradient(ellipse 120px 60px at calc(50% + 0px) 52px,rgba(255,236,170,.9),rgba(255,140,30,.5) 45%,transparent 75%),linear-gradient(90deg,#140401,#3d0d02 50%,#140401)', dark: { th: 18, ah: 36, as: '100%', fx: 'sweep', glow: true, onAcc: '#1a0a00' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 260px);top:0;width:260px;height:52px;background:repeating-conic-gradient(from 270deg at 100% 100%,rgba(255,176,32,.75) 0 3deg,rgba(255,80,20,.25) 3deg 7deg,transparent 7deg 11deg);-webkit-mask:radial-gradient(ellipse 100% 180% at 100% 100%,#000 30%,transparent 72%);mask:radial-gradient(ellipse 100% 180% at 100% 100%,#000 30%,transparent 72%)} ${FX}.live .a1{animation:bGlow 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 0px);top:0;width:260px;height:52px;background:repeating-conic-gradient(from 0deg at 0 100%,rgba(255,176,32,.75) 0 3deg,rgba(255,80,20,.25) 3deg 7deg,transparent 7deg 11deg);-webkit-mask:radial-gradient(ellipse 100% 180% at 0 100%,#000 30%,transparent 72%);mask:radial-gradient(ellipse 100% 180% at 0 100%,#000 30%,transparent 72%)} ${FX}.live .a2{animation:bGlow 11s ease-in-out 0s 1 both} ${FX} .a3{display:block;left:0;right:0;top:0;height:200%;background-image:radial-gradient(2px 2px at 30% 80%,#ffd27a,transparent),radial-gradient(1.5px 1.5px at 41% 64%,#ff7a1a,transparent),radial-gradient(2px 2px at 49% 90%,#fff1c2,transparent),radial-gradient(1.5px 1.5px at 56% 70%,#ffb020,transparent),radial-gradient(2px 2px at 64% 84%,#ff7a1a,transparent),radial-gradient(1.5px 1.5px at 72% 62%,#ffd27a,transparent)} ${FX}.live .a3{animation:bRise 11s ease-out 0s 1 both}` },
    kraken: { anim: true, art: true, s1: true, accent: '#2dd4bf', line: '#99f6e4', bg: 'radial-gradient(ellipse 500px 60px at calc(50% + 120px) 70px,rgba(45,212,191,.3),transparent 70%),linear-gradient(90deg,#01090c,#042129 60%,#06303a)', dark: { th: 186, ah: 174, as: '80%', fx: 'sweep', glow: true, onAcc: '#02201c' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 80px);top:0;width:420px;height:52px;transform-origin:50% 100%;background:radial-gradient(ellipse 12px 46px at calc(50% - 570px) 56px,#14b8a6 96%,transparent),radial-gradient(ellipse 15px 58px at calc(50% - 490px) 58px,#0d9488 96%,transparent),radial-gradient(ellipse 11px 38px at calc(50% - 420px) 56px,#14b8a6 96%,transparent),radial-gradient(ellipse 16px 62px at calc(50% - 350px) 60px,#0f766e 96%,transparent),radial-gradient(ellipse 12px 44px at calc(50% - 270px) 56px,#14b8a6 96%,transparent),radial-gradient(ellipse 14px 52px at calc(50% - 205px) 58px,#0d9488 96%,transparent)} ${FX}.live .a1{animation:bWave 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% - 80px);top:0;width:420px;height:52px;transform-origin:50% 100%;background:radial-gradient(circle 3px at calc(50% - 570px) 30px,#ccfbf1 60%,transparent),radial-gradient(circle 3px at calc(50% - 570px) 42px,#ccfbf1 60%,transparent),radial-gradient(circle 3.5px at calc(50% - 490px) 20px,#ccfbf1 60%,transparent),radial-gradient(circle 3.5px at calc(50% - 490px) 34px,#ccfbf1 60%,transparent),radial-gradient(circle 3px at calc(50% - 420px) 36px,#ccfbf1 60%,transparent),radial-gradient(circle 3.5px at calc(50% - 350px) 16px,#ccfbf1 60%,transparent),radial-gradient(circle 3.5px at calc(50% - 350px) 30px,#ccfbf1 60%,transparent),radial-gradient(circle 3.5px at calc(50% - 350px) 44px,#ccfbf1 60%,transparent),radial-gradient(circle 3px at calc(50% - 270px) 30px,#ccfbf1 60%,transparent),radial-gradient(circle 3px at calc(50% - 205px) 24px,#ccfbf1 60%,transparent),radial-gradient(circle 3px at calc(50% - 205px) 38px,#ccfbf1 60%,transparent)} ${FX}.live .a2{animation:bWave 11s ease-in-out 0s 1 both} ${FX} .s1{display:block;inset:0;opacity:.1;background:radial-gradient(circle,transparent 0 5px,#5eead4 5.5px 6.5px,transparent 7px) 0 0/210px 190px,radial-gradient(circle,transparent 0 3px,#5eead4 3.5px 4.2px,transparent 4.6px) 90px 70px/170px 230px}` },
    corona: { anim: true, art: true, accent: '#fde68a', line: '#fff7d6', bg: 'radial-gradient(circle at calc(50% + 200px) 26px,rgba(255,247,214,.5) 0,rgba(253,230,138,.22) 30px,transparent 110px),linear-gradient(90deg,#050403,#12100a 60%,#1a160c)', dark: { th: 42, ah: 45, as: '100%', fx: 'sweep', stars: true, onAcc: '#1a1400' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% + 40px);top:-134px;width:320px;height:320px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,247,214,.7) 0 1.2deg,transparent 1.2deg 9deg,rgba(253,230,138,.35) 9deg 10deg,transparent 10deg 20deg);-webkit-mask:radial-gradient(circle,transparent 5.5%,#000 6%,transparent 50%);mask:radial-gradient(circle,transparent 5.5%,#000 6%,transparent 50%)} ${FX}.live .a1{animation:bSpin45 11s cubic-bezier(.4,0,.2,1) 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 181px);top:7px;width:38px;height:38px;border-radius:50%;background:#000;box-shadow:0 0 0 1px rgba(255,247,214,.9),0 0 18px 6px rgba(255,247,214,.6)} ${FX} .a3{display:block;left:calc(50% + 210px);top:4px;width:12px;height:12px;background:radial-gradient(circle,#fff 0 20%,rgba(255,255,255,.5) 40%,transparent 70%)} ${FX}.live .a3{animation:bSpark 11s ease-in-out 0s 1 both}` },
    wormhole: { anim: true, art: true, accent: '#22d3ee', line: '#c4b5fd', bg: 'radial-gradient(ellipse 60px 22px at calc(50% + 100px) 26px,transparent 96%,rgba(34,211,238,.7) 98%,transparent 100%),radial-gradient(ellipse 120px 40px at calc(50% + 100px) 26px,transparent 97%,rgba(167,139,250,.6) 98.5%,transparent 100%),radial-gradient(ellipse 200px 62px at calc(50% + 100px) 26px,transparent 98%,rgba(34,211,238,.45) 99%,transparent 100%),radial-gradient(ellipse 300px 90px at calc(50% + 100px) 26px,transparent 98.5%,rgba(167,139,250,.35) 99.3%,transparent 100%),radial-gradient(ellipse 420px 100px at calc(50% + 100px) 26px,rgba(124,58,237,.45),transparent 70%),linear-gradient(90deg,#05030f,#0f0a2a)', dark: { th: 268, ah: 186, as: '95%', fx: 'sweep', stars: true, onAcc: '#02181c' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% + 40px);top:4px;width:120px;height:44px;border-radius:50%;border:2px solid rgba(34,211,238,.9)} ${FX}.live .a1{animation:bZoom 11s ease-in 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 40px);top:4px;width:120px;height:44px;border-radius:50%;border:2px solid rgba(196,181,253,.9)} ${FX}.live .a2{animation:bZoom 11s ease-in 1.3s 1 both} ${FX} .a3{display:block;left:calc(50% + 90px);top:16px;width:20px;height:20px;border-radius:50%;background:#000;box-shadow:0 0 12px 6px #000,0 0 26px 10px rgba(124,58,237,.6)}` },
    northcrown: { anim: true, art: true, s1: true, accent: '#6ee7b7', line: '#fde68a', bg: 'radial-gradient(circle 3px at calc(50% - 40px) 34px,#fff,transparent 4px),radial-gradient(circle 2.5px at calc(50% - 4px) 22px,#fff,transparent 3.5px),radial-gradient(circle 3px at calc(50% + 40px) 14px,#fff,transparent 4px),radial-gradient(circle 4px at calc(50% + 90px) 11px,#fde68a,transparent 5.5px),radial-gradient(circle 3px at calc(50% + 140px) 14px,#fff,transparent 4px),radial-gradient(circle 2.5px at calc(50% + 184px) 22px,#fff,transparent 3.5px),radial-gradient(circle 3px at calc(50% + 220px) 34px,#fff,transparent 4px),linear-gradient(90deg,#020a10,#06202a 60%,#082a30)', dark: { th: 160, ah: 150, as: '80%', fx: 'none', stars: true, onAcc: '#03201a' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 640px);right:-40px;top:-30px;height:90px;opacity:.75;background:repeating-linear-gradient(100deg,rgba(110,231,183,0) 0 30px,rgba(110,231,183,.4) 60px,rgba(167,139,250,.3) 90px,rgba(110,231,183,0) 130px);filter:blur(7px)} ${FX}.live .a1{animation:bWave 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 81px);top:2px;width:18px;height:18px;background:radial-gradient(circle,#fff 0 18%,rgba(253,230,138,.6) 36%,transparent 68%)} ${FX}.live .a2{animation:bSpark 11s ease-in-out 0s 1 both} ${FX} .s1{display:block;left:0;right:0;top:0;height:60%;opacity:.5;background:repeating-linear-gradient(100deg,rgba(110,231,183,0) 0 60px,rgba(110,231,183,.09) 120px,rgba(167,139,250,.07) 180px,rgba(110,231,183,0) 260px);filter:blur(16px)}` },
    leviathan: { anim: true, art: true, s1: true, accent: '#4ade80', line: '#bbf7d0', bg: 'linear-gradient(90deg,#010805,#031a10 60%,#052416)', dark: { th: 150, ah: 140, as: '70%', fx: 'sweep', glow: true, onAcc: '#03200d' }, css: `${LAB_KF}${FX} .a1{display:block;left:0;right:0;top:6px;height:46px;background:radial-gradient(circle at 50% 100%,transparent 0 11px,rgba(74,222,128,.5) 11.5px 13px,transparent 13.5px) 0 0/30px 19px,radial-gradient(circle at 50% 100%,transparent 0 11px,rgba(22,163,74,.6) 11.5px 13px,transparent 13.5px) 15px 19px/30px 19px,linear-gradient(180deg,transparent,rgba(22,101,52,.55));-webkit-mask:radial-gradient(ellipse 30% 150% at 58% 130%,#000 97%,transparent);mask:radial-gradient(ellipse 30% 150% at 58% 130%,#000 97%,transparent)} ${FX}.live .a1{animation:bSlide 11s linear 0s 1 both} ${FX} .a2{display:block;left:calc(50% - 200px);top:26px;width:26px;height:12px;border-radius:50%;background:radial-gradient(ellipse 3px 6px at 50% 50%,#000 90%,transparent),radial-gradient(ellipse,#fde047,#f59e0b 70%);box-shadow:0 0 14px 4px rgba(250,204,21,.6)} ${FX}.live .a2{animation:bPulseO 11s ease-in-out 0s 1 both} ${FX} .s1{display:block;inset:0;opacity:.06;background:radial-gradient(circle at 50% 100%,transparent 0 22px,#4ade80 22.5px 24px,transparent 24.5px) 0 0/60px 38px,radial-gradient(circle at 50% 100%,transparent 0 22px,#4ade80 22.5px 24px,transparent 24.5px) 30px 38px/60px 38px}` },
    timerift: { anim: true, art: true, accent: '#f5c451', line: '#5eead4', bg: 'linear-gradient(100deg,transparent 0 51.4%,rgba(94,234,212,.9) 51.5% 51.7%,transparent 51.8%),radial-gradient(ellipse 240px 70px at calc(50% + 20px) 26px,rgba(245,196,81,.2),transparent 70%),linear-gradient(90deg,#0b0802,#1d1505 51.5%,#04161a 51.6%,#052026)', dark: { th: 40, ah: 174, as: '70%', fx: 'sweep', glow: true, onAcc: '#1a1200' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 100px);top:-64px;width:180px;height:180px;border-radius:50%;background:repeating-conic-gradient(from -1deg,rgba(245,196,81,.95) 0 2deg,transparent 2deg 15deg);-webkit-mask:radial-gradient(closest-side,transparent 80%,#000 81%,#000 97%,transparent 98%);mask:radial-gradient(closest-side,transparent 80%,#000 81%,#000 97%,transparent 98%)} ${FX}.live .a1{animation:bTick 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% - 60px);top:-24px;width:100px;height:100px;border-radius:50%;border:1.5px solid rgba(245,196,81,.5);background:linear-gradient(#f5c451,#f5c451) 50% 22%/2px 30% no-repeat,linear-gradient(#f5c451,#f5c451) 68% 50%/24% 2px no-repeat} ${FX}.live .a2{animation:bSpinF 11s linear 0s 1 both} ${FX} .a3{display:block;left:calc(50% + 10px);top:0;width:30px;height:52px;background:linear-gradient(100deg,transparent 40%,rgba(255,255,255,.9) 50%,transparent 60%)} ${FX}.live .a3{animation:bGlitch 11s ease-in-out 0s 1 both}` },
    thunderdome: { anim: true, art: true, accent: '#fde047', line: '#93c5fd', bg: 'repeating-linear-gradient(60deg,rgba(148,163,184,.22) 0 1px,transparent 1px 14px),repeating-linear-gradient(-60deg,rgba(148,163,184,.22) 0 1px,transparent 1px 14px),linear-gradient(90deg,#05070c,#0f1524 60%,#141c30)', dark: { th: 222, ah: 48, as: '100%', fx: 'none', glow: true, onAcc: '#1a1500' }, css: `${LAB_KF}${FX} .a1{display:block;inset:0;background:radial-gradient(ellipse 320px 90px at calc(50% + 100px) 0,rgba(253,224,71,.5),transparent 70%),rgba(255,255,255,.08)} ${FX}.live .a1{animation:bBolt 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 80px);top:0;width:46px;height:52px;background:#fff;filter:drop-shadow(0 0 6px #fde047);clip-path:polygon(52% 0,70% 0,48% 40%,74% 40%,22% 100%,40% 54%,16% 54%)} ${FX}.live .a2{animation:bBolt 11s ease-in-out 0s 1 both} ${FX} .a3{display:block;left:calc(50% - 220px);top:0;width:34px;height:40px;background:#e0f2fe;filter:drop-shadow(0 0 5px #93c5fd);clip-path:polygon(52% 0,70% 0,48% 40%,74% 40%,22% 100%,40% 54%,16% 54%)} ${FX}.live .a3{animation:bBolt 11s ease-in-out .5s 1 both}` },
    lavalamp: { anim: true, art: true, accent: '#fb923c', line: '#f0abfc', bg: 'linear-gradient(90deg,#1a0526,#3b0a57 50%,#1a0526)', dark: { th: 285, ah: 24, as: '100%', fx: 'none', glow: true, onAcc: '#1a0a02' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 180px);top:8px;width:120px;height:70px;border-radius:50%;background:radial-gradient(circle at 40% 40%,#fdba74,#f97316 60%,#c2410c);filter:blur(5px)} ${FX}.live .a1{animation:bBobL 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 10px);top:-34px;width:150px;height:70px;border-radius:50%;background:radial-gradient(circle at 60% 60%,#f0abfc,#d946ef 60%,#a21caf);filter:blur(5px)} ${FX}.live .a2{animation:bBobL 11s ease-in-out 0s 1 both} ${FX} .a3{display:block;left:calc(50% + 220px);top:20px;width:80px;height:60px;border-radius:50%;background:radial-gradient(circle,#fde68a,#fb923c 70%);filter:blur(4px)} ${FX}.live .a3{animation:bBobL 11s ease-in-out 0s 1 both}` },
    glitch: { anim: true, art: true, accent: '#00f0ff', line: '#ff2a6d', bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.035) 0 1px,transparent 1px 3px),linear-gradient(#ff2a6d,#ff2a6d) 220px 14px/120px 3px no-repeat,linear-gradient(#00f0ff,#00f0ff) 226px 19px/120px 3px no-repeat,linear-gradient(#00f0ff,#00f0ff) 780px 34px/70px 2px no-repeat,linear-gradient(#ff2a6d,#ff2a6d) 900px 20px/40px 4px no-repeat,linear-gradient(90deg,#08040c,#120818 60%,#180a20)', dark: { th: 300, ah: 180, as: '100%', fx: 'none', glow: true, onAcc: '#001a1c' }, css: `${LAB_KF}${FX} .a1{display:block;left:0;right:0;top:10px;height:9px;background:linear-gradient(90deg,transparent,rgba(0,240,255,.75) 20%,rgba(255,42,109,.75) 60%,transparent)} ${FX}.live .a1{animation:bGlitch 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:0;right:0;top:32px;height:5px;background:linear-gradient(90deg,transparent 10%,rgba(255,42,109,.8) 40%,rgba(0,240,255,.8) 80%,transparent)} ${FX}.live .a2{animation:bGlitch 11s ease-in-out .25s 1 both} ${FX} .a3{display:block;left:calc(50% - 60px);top:0;width:160px;height:52px;background:rgba(255,255,255,.12);mix-blend-mode:overlay} ${FX}.live .a3{animation:bGlitch 11s ease-in-out .5s 1 both}` },
    radioactive: { anim: true, art: true, accent: '#d9f99d', line: '#facc15', bg: 'repeating-linear-gradient(135deg,#facc15 0 8px,#0a0a05 8px 16px) bottom/100% 4px no-repeat,radial-gradient(ellipse 220px 70px at calc(50% + 40px) 22px,rgba(190,242,100,.25),transparent 70%),linear-gradient(90deg,#070802,#14180a 60%,#1a1f0a)', dark: { th: 70, ah: 68, as: '95%', fx: 'none', glow: true, onAcc: '#141a00' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% + 12px);top:-4px;width:56px;height:56px;border-radius:50%;background:conic-gradient(from 30deg,#facc15 0 60deg,transparent 60deg 120deg,#facc15 120deg 180deg,transparent 180deg 240deg,#facc15 240deg 300deg,transparent 300deg);-webkit-mask:radial-gradient(circle,#000 0 14%,transparent 15% 24%,#000 25% 68%,transparent 69%);mask:radial-gradient(circle,#000 0 14%,transparent 15% 24%,#000 25% 68%,transparent 69%)} ${FX}.live .a1{animation:bTick 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 10px);top:-6px;width:60px;height:60px;border-radius:50%;border:2px solid rgba(190,242,100,.85)} ${FX}.live .a2{animation:bRing 11s ease-out 0s 1 both}` },
    neontokyo: { anim: true, art: true, accent: '#ff4fd8', line: '#22d3ee', bg: 'linear-gradient(#ff4fd8,#ff4fd8) 468px 18px/20px 4px no-repeat,linear-gradient(#22d3ee,#22d3ee) 642px 12px/4px 18px no-repeat,linear-gradient(#fde047,#fde047) 842px 26px/16px 3px no-repeat,linear-gradient(#0b0718,#0b0718) 400px 100%/50px 30px no-repeat,linear-gradient(#0d0920,#0d0920) 455px 100%/46px 44px no-repeat,linear-gradient(#0b0718,#0b0718) 506px 100%/34px 24px no-repeat,linear-gradient(#0d0920,#0d0920) 560px 100%/60px 36px no-repeat,linear-gradient(#0b0718,#0b0718) 628px 100%/32px 48px no-repeat,linear-gradient(#0d0920,#0d0920) 668px 100%/70px 28px no-repeat,linear-gradient(#0b0718,#0b0718) 744px 100%/40px 40px no-repeat,linear-gradient(#0d0920,#0d0920) 790px 100%/56px 22px no-repeat,linear-gradient(#0b0718,#0b0718) 830px 100%/40px 34px no-repeat,radial-gradient(ellipse 520px 70px at calc(50% + 50px) 60px,rgba(255,79,216,.45),rgba(34,211,238,.18) 60%,transparent 80%),linear-gradient(90deg,#070414,#150a30 60%,#1c0c3a)', dark: { th: 255, ah: 322, as: '100%', fx: 'none', glow: true, onAcc: '#1c0218' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 132px);top:18px;width:20px;height:4px;background:#ff4fd8;box-shadow:0 0 10px 3px #ff4fd8,174px -6px 0 -1px #22d3ee,174px -6px 10px 2px #22d3ee} ${FX}.live .a1{animation:bFlick 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:0;right:0;top:-60px;height:180px;opacity:.5;background:repeating-linear-gradient(102deg,transparent 0 22px,rgba(186,230,253,.5) 22px 23px,transparent 23px 47px)} ${FX}.live .a2{animation:bDrop 11s linear 0s 1 both}` },
    warpdrive: { anim: true, art: true, accent: '#93c5fd', line: '#e0f2fe', bg: 'radial-gradient(ellipse 200px 40px at calc(50% + 0px) 26px,rgba(224,242,254,.5),transparent 70%),linear-gradient(90deg,#02040a,#070f22 50%,#02040a)', dark: { th: 220, ah: 210, as: '100%', fx: 'none', stars: true, onAcc: '#04101c' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 300px);top:-274px;width:600px;height:600px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(224,242,254,.9) 0 .5deg,transparent .5deg 7deg,rgba(147,197,253,.7) 7deg 7.4deg,transparent 7.4deg 13deg);-webkit-mask:radial-gradient(circle,transparent 6%,#000 16%,#000 30%,transparent 50%);mask:radial-gradient(circle,transparent 6%,#000 16%,#000 30%,transparent 50%)} ${FX}.live .a1{animation:bZoomW 11s ease-in 0s 1 both} ${FX} .a2{display:block;left:calc(50% - 300px);top:-274px;width:600px;height:600px;border-radius:50%;opacity:.5;background:repeating-conic-gradient(from 3deg,rgba(255,255,255,.8) 0 .4deg,transparent .4deg 11deg);-webkit-mask:radial-gradient(circle,transparent 4%,#000 10%,transparent 34%);mask:radial-gradient(circle,transparent 4%,#000 10%,transparent 34%)}` },
    magmacore: { anim: true, art: true, accent: '#ff5a1f', line: '#fdba74', bg: 'linear-gradient(72deg,transparent 0 30%,rgba(255,138,48,.95) 30.1% 30.25%,transparent 30.35%),linear-gradient(131deg,transparent 0 40%,rgba(255,90,31,.95) 40.1% 40.22%,transparent 40.3%),linear-gradient(58deg,transparent 0 52%,rgba(255,170,80,.95) 52.1% 52.22%,transparent 52.3%),linear-gradient(118deg,transparent 0 61%,rgba(255,90,31,.9) 61.1% 61.25%,transparent 61.35%),linear-gradient(84deg,transparent 0 70%,rgba(255,138,48,.9) 70.1% 70.2%,transparent 70.3%),linear-gradient(140deg,transparent 0 76%,rgba(255,170,80,.9) 76.1% 76.2%,transparent 76.3%),linear-gradient(66deg,transparent 0 86%,rgba(255,90,31,.9) 86.1% 86.22%,transparent 86.3%),linear-gradient(90deg,#0c0706,#1c100c 60%,#22130d)', dark: { th: 12, ah: 20, as: '100%', fx: 'none', glow: true, onAcc: '#1a0600' }, css: `${LAB_KF}${FX} .a1{display:block;inset:0;background:radial-gradient(ellipse 600px 60px at 55% 110%,rgba(255,90,31,.55),transparent 70%)} ${FX}.live .a1{animation:bPulseO 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:0;right:0;top:0;height:200%;background-image:radial-gradient(2px 2px at 30% 80%,#ffb347,transparent),radial-gradient(1.5px 1.5px at 44% 66%,#ff5a1f,transparent),radial-gradient(2px 2px at 58% 88%,#ffd27a,transparent),radial-gradient(1.5px 1.5px at 71% 72%,#ff8c42,transparent),radial-gradient(2px 2px at 84% 84%,#ffb347,transparent)} ${FX}.live .a2{animation:bRise 11s ease-out 0s 1 both}` },
    blizzard: { anim: true, art: true, s1: true, accent: '#bae6fd', line: '#fff', bg: 'radial-gradient(ellipse 700px 60px at 50% 120%,rgba(255,255,255,.3),transparent 70%),linear-gradient(90deg,#0a1620,#16303f 50%,#0a1620)', dark: { th: 205, ah: 200, as: '90%', fx: 'none', glow: true, onAcc: '#04141c' }, css: `${LAB_KF}${FX} .a1{display:block;left:0;right:0;top:-90px;height:240px;background:radial-gradient(circle 1.6px,#fff 99%,transparent) 0 0/46px 38px,radial-gradient(circle 1px,#fff 99%,transparent) 20px 18px/62px 44px} ${FX}.live .a1{animation:bDrop 11s linear 0s 1 both} ${FX} .a2{display:block;left:0;right:0;top:-60px;height:170px;opacity:.6;background:radial-gradient(circle 2.2px,#e0f2fe 99%,transparent) 10px 6px/90px 60px} ${FX}.live .a2{animation:bSnow 11s linear 0s 1 both} ${FX} .s1{display:block;left:0;right:0;top:-270px;bottom:0;opacity:.2;background:radial-gradient(circle 1.6px,#fff 99%,transparent) 0 0/120px 130px,radial-gradient(circle 1px,#fff 99%,transparent) 60px 70px/170px 150px} ${FX}.live .s1{animation:bSnowP 11s linear 0s 1 both}` },
    statictv: { anim: true, art: true, accent: '#e5e7eb', line: '#9ca3af', bg: 'linear-gradient(90deg,#d4d4d4 0 14.28%,#eab308 0 28.57%,#22d3ee 0 42.85%,#22c55e 0 57.14%,#d946ef 0 71.42%,#ef4444 0 85.71%,#3b82f6 0) 860px 16px/126px 20px no-repeat,repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px),linear-gradient(90deg,#0a0a0b,#18181b 60%,#1f1f23)', dark: { th: 220, ah: 0, as: '0%', fx: 'none', onAcc: '#111' }, css: `${LAB_KF}${FX} .a1{display:block;inset:-8px;opacity:.09;background:repeating-conic-gradient(#fff 0 25%,transparent 0 50%) 0 0/3px 3px,repeating-conic-gradient(from 45deg,#000 0 25%,transparent 0 50%) 1px 1px/5px 5px} ${FX}.live .a1{animation:bGrid 11s steps(6) 0s 1 both} ${FX} .a2{display:block;left:0;right:0;top:-10px;height:10px;background:linear-gradient(180deg,transparent,rgba(255,255,255,.35),transparent)} ${FX}.live .a2{animation:bFall 11s linear 0s 1 both}` },
    lasergrid: { anim: true, art: true, accent: '#ff3355', line: '#fda4af', bg: 'radial-gradient(circle 1.2px,rgba(255,51,85,.6) 99%,transparent) 0 0/26px 26px,linear-gradient(90deg,#0a0204,#1c060c 60%,#240810)', dark: { th: 350, ah: 350, as: '100%', fx: 'none', glow: true, onAcc: '#1c0006' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 300px);top:25px;width:700px;height:2px;background:linear-gradient(90deg,transparent,#ff3355 15%,#fff 50%,#ff3355 85%,transparent);box-shadow:0 0 10px 2px rgba(255,51,85,.8);transform:rotate(3deg)} ${FX}.live .a1{animation:bLas1 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% - 300px);top:25px;width:700px;height:2px;background:linear-gradient(90deg,transparent,#ff3355 15%,#fff 50%,#ff3355 85%,transparent);box-shadow:0 0 10px 2px rgba(255,51,85,.8);transform:rotate(-3deg)} ${FX}.live .a2{animation:bLas2 11s ease-in-out 0s 1 both} ${FX} .a3{display:block;left:calc(50% + 40px);top:16px;width:20px;height:20px;background:radial-gradient(circle,#fff 0 20%,rgba(255,51,85,.7) 45%,transparent 70%)} ${FX}.live .a3{animation:bPulseO 11s ease-in-out 0s 1 both}` },
    seavent: { anim: true, art: true, s1: true, accent: '#fb923c', line: '#38bdf8', bg: 'radial-gradient(ellipse 130px 46px at calc(50% + 60px) 60px,rgba(255,170,80,.95),rgba(249,115,22,.5) 45%,transparent 75%),linear-gradient(90deg,#01050a,#04121f 60%,#051a2a)', dark: { th: 205, ah: 20, as: '100%', fx: 'none', glow: true, onAcc: '#1a0a02' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 60px);top:0;width:240px;height:200%;background-image:radial-gradient(circle 3px at 30% 80%,transparent 1.8px,rgba(186,230,253,.9) 2px 2.8px,transparent 3px),radial-gradient(circle 2px at 44% 62%,rgba(186,230,253,.8),transparent 2.5px),radial-gradient(circle 4px at 52% 92%,transparent 2.8px,rgba(186,230,253,.9) 3px 3.8px,transparent 4px),radial-gradient(circle 2px at 60% 72%,rgba(186,230,253,.8),transparent 2.5px),radial-gradient(circle 3px at 70% 86%,transparent 1.8px,rgba(186,230,253,.9) 2px 2.8px,transparent 3px)} ${FX}.live .a1{animation:bRise 11s ease-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 0px);top:10px;width:120px;height:60px;border-radius:50%;background:radial-gradient(ellipse,rgba(253,186,116,.5),transparent 70%)} ${FX}.live .a2{animation:bPulseO 11s ease-in-out 0s 1 both} ${FX} .s1{display:block;left:0;right:0;bottom:0;height:50%;background:radial-gradient(ellipse at 50% 130%,rgba(249,115,22,.14),transparent 60%)}` },
    meteor: { anim: true, art: true, accent: '#fcd34d', line: '#c7d2fe', bg: 'linear-gradient(90deg,#03040c,#0a0d24 60%,#10143a)', dark: { th: 232, ah: 40, as: '100%', fx: 'none', stars: true, onAcc: '#1a1300' }, css: `${LAB_KF}${FX} .a1,${FX} .a2,${FX} .a3{display:block;height:2px;width:110px;border-radius:2px;background:linear-gradient(90deg,transparent,rgba(252,211,77,.7) 60%,#fff);filter:drop-shadow(0 0 4px #fcd34d);transform:rotate(-14deg);opacity:0} ${FX}.live .a1,${FX}.live .a2,${FX}.live .a3{animation:bShoot 11s ease-in-out 0s 1 both} ${FX} .a1{left:calc(50% - 180px);top:44px} ${FX} .a2{left:calc(50% + 20px);top:50px;width:80px} ${FX} .a3{left:calc(50% + 160px);top:40px;width:130px}` },
    vaporwave: { accent: '#ff71ce', line: '#01cdfe', bg: 'repeating-linear-gradient(0deg,transparent 0 5px,#1a0b3a 5px 7px) 600px 100%/64px 26px no-repeat,radial-gradient(circle 32px at calc(50% + 32px) 46px,#fffb96 0,#ff71ce 80%,transparent 82%),repeating-linear-gradient(90deg,rgba(1,205,254,.35) 0 1px,transparent 1px 40px) 0 100%/100% 10px no-repeat,linear-gradient(180deg,transparent 80%,rgba(1,205,254,.5) 81%,transparent 83%),linear-gradient(180deg,#12062e,#2a0d55 70%,#3a1068)', dark: { th: 285, ah: 322, as: '100%', fx: 'sweep', glow: true, onAcc: '#1c0216' } },
    bubblegum: { accent: '#f472b6', line: '#fbcfe8', bg: 'radial-gradient(circle at 30% 30%,rgba(255,255,255,.55) 0 2px,transparent 3px) 0 0/120px 52px,radial-gradient(circle,transparent 0 12px,rgba(251,207,232,.5) 12.5px 14px,transparent 14.5px) 20px 6px/120px 52px,radial-gradient(circle,transparent 0 6px,rgba(251,207,232,.45) 6.5px 7.5px,transparent 8px) 80px 24px/150px 52px,linear-gradient(90deg,#2a0a1c,#5c1238 50%,#2a0a1c)', dark: { th: 330, ah: 330, as: '95%', fx: 'sweep', glow: true, onAcc: '#1c0410' } },
    cherrycola: { accent: '#f43f5e', line: '#fecdd3', bg: 'radial-gradient(circle 1.5px,rgba(254,205,211,.6) 99%,transparent) 0 0/38px 26px,radial-gradient(circle 1px,rgba(254,205,211,.5) 99%,transparent) 18px 12px/52px 34px,linear-gradient(180deg,rgba(255,255,255,.08),transparent 40%),linear-gradient(90deg,#120306,#2e0810 60%,#3a0a14)', dark: { th: 352, ah: 350, as: '85%', fx: 'sweep', glow: true, onAcc: '#1c0208' } },
    jellyfish: { anim: true, art: true, accent: '#e879f9', line: '#a5f3fc', bg: 'linear-gradient(90deg,#04031a,#0b0a3a 60%,#100d4a)', dark: { th: 245, ah: 290, as: '90%', fx: 'none', glow: true, onAcc: '#1a0320' }, css: `${LAB_KF}${FX} .a1{display:block;left:calc(50% - 80px);top:6px;width:44px;height:40px;background:radial-gradient(ellipse 22px 16px at 50% 16px,rgba(232,121,249,.85) 0 60%,transparent 62%),repeating-linear-gradient(90deg,transparent 0 5px,rgba(165,243,252,.6) 5px 6px,transparent 6px 9px) 6px 16px/32px 24px no-repeat;filter:drop-shadow(0 0 8px #e879f9)} ${FX}.live .a1{animation:bBob 11s ease-in-out 0s 1 both} ${FX} .a2{display:block;left:calc(50% + 100px);top:2px;width:60px;height:50px;background:radial-gradient(ellipse 30px 20px at 50% 20px,rgba(165,243,252,.8) 0 60%,transparent 62%),repeating-linear-gradient(90deg,transparent 0 6px,rgba(232,121,249,.6) 6px 7px,transparent 7px 11px) 8px 20px/44px 30px no-repeat;filter:drop-shadow(0 0 8px #a5f3fc)} ${FX}.live .a2{animation:bBob 11s ease-in-out .8s 1 both} ${FX} .a3{display:block;left:calc(50% + 260px);top:12px;width:32px;height:30px;background:radial-gradient(ellipse 16px 11px at 50% 11px,rgba(232,121,249,.7) 0 60%,transparent 62%),repeating-linear-gradient(90deg,transparent 0 4px,rgba(165,243,252,.5) 4px 5px,transparent 5px 8px) 5px 11px/22px 18px no-repeat} ${FX}.live .a3{animation:bBob 11s ease-in-out 0s 1 both}` },
    opal: { anim: true, art: true, accent: '#99f6e4', line: '#fbcfe8', bg: 'linear-gradient(90deg,#0d1620,#152030)', dark: { th: 200, ah: 175, as: '70%', fx: 'none', glow: true, onAcc: '#042019' }, css: `${LAB_KF}${FX} .a1{display:block;inset:0;opacity:.55;background:linear-gradient(110deg,#a5f3fc,#fbcfe8 20%,#fde68a 40%,#bbf7d0 60%,#c4b5fd 80%,#a5f3fc) 0 0/400px 100%;-webkit-mask:radial-gradient(ellipse 60px 30px at 20% 40%,#000,transparent),radial-gradient(ellipse 90px 40px at 46% 70%,#000,transparent),radial-gradient(ellipse 70px 30px at 68% 30%,#000,transparent),radial-gradient(ellipse 80px 36px at 88% 66%,#000,transparent);mask:radial-gradient(ellipse 60px 30px at 20% 40%,#000,transparent),radial-gradient(ellipse 90px 40px at 46% 70%,#000,transparent),radial-gradient(ellipse 70px 30px at 68% 30%,#000,transparent),radial-gradient(ellipse 80px 36px at 88% 66%,#000,transparent)} ${FX}.live .a1{animation:bFoil 11s linear 0s 1 both}` },
    lotus: { accent: '#f9a8d4', line: '#5eead4', bg: 'radial-gradient(ellipse 12px 40px at calc(50% + 0px) 46px,#fdf2f8,#f9a8d4 70%,transparent 72%),radial-gradient(ellipse 34px 14px at calc(50% - 32px) 44px,rgba(249,168,212,.85) 68%,transparent 70%),radial-gradient(ellipse 34px 14px at calc(50% + 32px) 44px,rgba(249,168,212,.85) 68%,transparent 70%),radial-gradient(ellipse 44px 10px at calc(50% - 52px) 50px,rgba(236,72,153,.7) 68%,transparent 70%),radial-gradient(ellipse 44px 10px at calc(50% + 52px) 50px,rgba(236,72,153,.7) 68%,transparent 70%),radial-gradient(ellipse 300px 30px at calc(50% + 0px) 56px,rgba(94,234,212,.25),transparent 70%),linear-gradient(90deg,#03120f,#06241f 50%,#03120f)', dark: { th: 172, ah: 330, as: '85%', fx: 'sweep', glow: true, onAcc: '#1c0612' } },
    cottoncandy: { accent: '#f9a8d4', line: '#bae6fd', bg: 'radial-gradient(ellipse 150px 36px at 18% 20%,rgba(249,168,212,.5),transparent 70%),radial-gradient(ellipse 190px 40px at 42% 90%,rgba(186,230,253,.45),transparent 70%),radial-gradient(ellipse 150px 34px at 64% 10%,rgba(249,168,212,.45),transparent 70%),radial-gradient(ellipse 200px 44px at 88% 80%,rgba(186,230,253,.45),transparent 70%),linear-gradient(90deg,#1a1030,#2a1a4a 50%,#1a1030)', dark: { th: 265, ah: 320, as: '90%', fx: 'sweep', glow: true, onAcc: '#1c0612' } },
    flamingo: { accent: '#fb7185', line: '#6ee7b7', bg: 'repeating-conic-gradient(from -20deg at calc(50% - 300px) 70px,rgba(16,185,129,.3) 0 4deg,transparent 4deg 10deg) 0 0/420px 100% no-repeat,repeating-conic-gradient(from -70deg at calc(50% - 400px) 76px,rgba(16,185,129,.3) 0 4deg,transparent 4deg 10deg) 100% 0/420px 100% no-repeat,linear-gradient(90deg,#3d0a1e,#8a1741 50%,#3d0a1e)', dark: { th: 335, ah: 160, as: '70%', fx: 'sweep', glow: true, onAcc: '#1c0208' } },
    stainedglass: { anim: true, accent: '#fbbf24', line: '#93c5fd', bg: 'repeating-linear-gradient(60deg,#0a0a12 0 2px,transparent 2px 34px),repeating-linear-gradient(-60deg,#0a0a12 0 2px,transparent 2px 34px),repeating-linear-gradient(0deg,#0a0a12 0 2px,transparent 2px 26px),conic-gradient(from 0deg at 50% 50%,#b91c1c,#d97706,#15803d,#1d4ed8,#7e22ce,#b91c1c) 0 0/136px 52px', dark: { th: 230, ah: 45, as: '95%', fx: 'sweep', glow: true, onAcc: '#1a1200' }, css: `${FX}::after{content:"";position:absolute;inset:0;background:rgba(5,5,12,.45)}` },
    prism: { anim: true, art: true, accent: '#e0e7ff', line: '#a5b4fc', bg: 'linear-gradient(8deg,transparent 0 49%,rgba(255,255,255,.9) 49.5% 50.5%,transparent 51%) 340px 0/260px 100% no-repeat,linear-gradient(180deg,#ef4444 0 16%,#f59e0b 0 33%,#eab308 0 50%,#22c55e 0 66%,#3b82f6 0 83%,#a855f7 0) 628px 8px/380px 36px no-repeat,linear-gradient(90deg,#05060c,#0e1020 60%,#14162c)', dark: { th: 230, ah: 200, as: '90%', fx: 'sweep', glow: true, onAcc: '#0a0a1c' }, css: `${FX}::before{content:"";position:absolute;left:calc(50% + 28px);top:8px;width:380px;height:36px;background:linear-gradient(90deg,transparent,#0b0c18 96%);-webkit-mask:linear-gradient(90deg,transparent,#000);mask:linear-gradient(90deg,transparent,#000)} ${FX} .a1{display:block;left:calc(50% - 14px);top:4px;width:52px;height:44px;background:linear-gradient(135deg,rgba(224,231,255,.5),rgba(165,180,252,.15));clip-path:polygon(50% 0,100% 100%,0 100%);filter:drop-shadow(0 0 6px rgba(224,231,255,.7))}` },
    grapesoda: { accent: '#c084fc', line: '#e9d5ff', bg: 'radial-gradient(circle 1.5px,rgba(233,213,255,.55) 99%,transparent) 0 0/36px 24px,radial-gradient(circle 2.5px,transparent 55%,rgba(233,213,255,.5) 60% 85%,transparent 90%) 14px 10px/70px 40px,linear-gradient(90deg,#16062a,#3b0f6b 50%,#16062a)', dark: { th: 275, ah: 272, as: '90%', fx: 'none', onAcc: '#15041f' } },
    ultraviolet: { accent: '#8b5cf6', line: '#c4b5fd', bg: 'linear-gradient(180deg,transparent 44%,rgba(196,181,253,.95) 49% 51%,transparent 56%),radial-gradient(ellipse 60% 220% at 50% 50%,rgba(124,58,237,.6),transparent 70%),linear-gradient(90deg,#050210,#0f0630 50%,#050210)', dark: { th: 262, ah: 262, as: '100%', fx: 'none', onAcc: '#fff' } },
    wizard: { accent: '#fcd34d', line: '#a5b4fc', bg: 'radial-gradient(circle 8px at calc(50% - 535px) 17px,#121745 7.5px,transparent 8px) 0 0/190px 52px,radial-gradient(circle 8px at calc(50% - 540px) 20px,#fcd34d 7.5px,transparent 8px) 0 0/190px 52px,radial-gradient(circle 1.5px,#fcd34d 99%,transparent) 120px 34px/190px 52px,radial-gradient(circle 1px,#e0e7ff 99%,transparent) 160px 12px/95px 52px,linear-gradient(90deg,#0a0d2e,#141a4a 50%,#0a0d2e)', dark: { th: 245, ah: 48, as: '95%', fx: 'none', onAcc: '#1a1300' } },
    midnightoil: { accent: '#67e8f9', line: '#a78bfa', bg: 'radial-gradient(ellipse 180px 30px at 30% 60%,rgba(103,232,249,.16),transparent 70%),radial-gradient(ellipse 220px 36px at 52% 30%,rgba(167,139,250,.18),transparent 70%),radial-gradient(ellipse 180px 30px at 76% 70%,rgba(244,114,182,.14),transparent 70%),linear-gradient(90deg,#030305,#0a0a10 50%,#030305)', dark: { th: 240, ah: 190, as: '60%', fx: 'none', onAcc: '#03181c' } },
    plum: { accent: '#d946ef', line: '#f5d0fe', bg: 'radial-gradient(ellipse 60% 200% at 50% 0,rgba(217,70,239,.22),transparent 70%),linear-gradient(90deg,#1c0a1f,#3d1445 50%,#1c0a1f)', dark: { th: 310, ah: 312, as: '60%', fx: 'none', onAcc: '#1c021f' } },
    galaxydust: { accent: '#93c5fd', line: '#ddd6fe', bg: 'radial-gradient(circle .8px,rgba(255,255,255,.55) 99%,transparent) 0 0/47px 31px,radial-gradient(circle .7px,rgba(221,214,254,.5) 99%,transparent) 19px 13px/61px 37px,radial-gradient(circle 1.3px,#93c5fd 99%,transparent) 15px 11px/77px 41px,radial-gradient(ellipse 50% 160% at 40% 50%,rgba(139,92,246,.35),transparent 70%),linear-gradient(90deg,#06041a,#100a30)', dark: { th: 258, ah: 215, as: '90%', fx: 'none', onAcc: '#04101c' } },
    velvet: { accent: '#e7c36a', line: '#e7c36a', bg: 'linear-gradient(180deg,transparent 0 88%,#e7c36a 88% 92%,transparent 92%),repeating-linear-gradient(90deg,rgba(0,0,0,.2) 0 30px,rgba(255,255,255,.05) 30px 60px),linear-gradient(90deg,#2a0618,#5a0d34 50%,#2a0618)', dark: { th: 335, ah: 42, as: '80%', fx: 'none', onAcc: '#1a1200' } },
    indigo: { accent: '#818cf8', line: '#c7d2fe', bg: 'radial-gradient(ellipse 70px 34px at 22% 30%,rgba(55,48,163,.9),transparent 72%),radial-gradient(ellipse 110px 40px at 48% 80%,rgba(67,56,202,.8),transparent 72%),radial-gradient(ellipse 60px 26px at 70% 20%,rgba(55,48,163,.9),transparent 72%),radial-gradient(ellipse 90px 30px at 90% 70%,rgba(67,56,202,.7),transparent 72%),linear-gradient(90deg,#070818,#0e1030)', dark: { th: 232, ah: 232, as: '85%', fx: 'none', onAcc: '#060a24' } },
    sky: { accent: '#0284c7', line: '#bae6fd', onAcc: '#fff', bg: 'linear-gradient(90deg,#0c4a6e,#0369a1 30%,#38bdf8 50%,#0369a1 70%,#0c4a6e)' },
    cement: { accent: '#57534e', line: '#d6d3d1', onAcc: '#fff', bg: 'linear-gradient(90deg,#292524,#44403c 40%,#78716c 55%,#44403c)' },
    pistachio: { accent: '#65a30d', line: '#d9f99d', onAcc: '#fff', bg: 'linear-gradient(90deg,#1a2e05,#3f6212 30%,#84cc16 50%,#3f6212 70%,#1a2e05)' },
    butter: { accent: '#eab308', line: '#fef9c3', onAcc: '#1a1400', bg: 'linear-gradient(90deg,#713f12,#a16207 30%,#fde047 50%,#a16207 70%,#713f12)' },
    clay: { accent: '#c2410c', line: '#fdba74', onAcc: '#fff', bg: 'linear-gradient(90deg,#431407,#7c2d12 35%,#c2410c 50%,#7c2d12 65%,#431407)' },
    ice: { accent: '#0891b2', line: '#cffafe', onAcc: '#fff', bg: 'linear-gradient(90deg,#164e63,#0e7490 30%,#67e8f9 50%,#0e7490 70%,#164e63)' },
    bone: { accent: '#a8a29e', line: '#f5f5f4', onAcc: '#1c1917', bg: 'linear-gradient(90deg,#44403c,#78716c 30%,#d6d3d1 50%,#78716c 70%,#44403c)' },
    steel: { accent: '#64748b', line: '#e2e8f0', onAcc: '#fff', bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 3px),linear-gradient(100deg,#1e293b,#475569 40%,#94a3b8 50%,#475569 60%,#1e293b)' },
    graphite: { accent: '#9ca3af', line: '#d1d5db', bg: 'linear-gradient(90deg,#0b0c0e,#1c1e22)', dark: { th: 220, ah: 215, as: '15%', fx: 'none', onAcc: '#111827' } },
    moss: { accent: '#84cc16', line: '#bef264', bg: 'linear-gradient(90deg,#0a1205,#1c2e0c)', dark: { th: 95, ah: 90, as: '50%', fx: 'none', onAcc: '#0f1a02' } },
    rust: { accent: '#ea580c', line: '#fdba74', bg: 'linear-gradient(90deg,#150803,#3a1608)', dark: { th: 16, ah: 18, as: '75%', fx: 'none', onAcc: '#1a0802' } },
    cocoa: { accent: '#b98a5e', line: '#e7cba9', bg: 'linear-gradient(90deg,#120a06,#2e1a0e)', dark: { th: 25, ah: 28, as: '45%', fx: 'none', onAcc: '#1a0f05' } },

    midnight: { bg: 'linear-gradient(90deg,#070b16,#111a33)', accent: '#6366f1', dark: { th: 228, ah: 239, as: '84%', fx: 'none' } },
    forest: { bg: 'linear-gradient(90deg,#064e3b,#065f46)', accent: '#10b981' },
    ocean: { bg: 'linear-gradient(90deg,#0c4a6e,#0e7490)', accent: '#06b6d4' },
    sunset: { bg: 'linear-gradient(90deg,#7c2d12,#be185d)', accent: '#f97316' },
    carbon: { bg: 'repeating-linear-gradient(135deg,#141416 0 6px,#1c1c20 6px 12px)', accent: '#a1a1aa', dark: { th: 240, ah: 240, as: '6%', fx: 'full' } },
    aurora: { bg: 'radial-gradient(circle at 25% 20%,rgba(139,92,246,.45),transparent 50%),linear-gradient(90deg,#120f2e,#0b2a33 55%,#062a22)', accent: '#8b5cf6', dark: { th: 252, ah: 258, as: '90%', fx: 'full' } },
    // Voidescent is a color now (Eclipse in red was the old skin): it paints any animated skin red and black
    voidescent: { color: true, bg: 'radial-gradient(circle at 50% 50%,transparent 18%,rgba(255,0,52,.6) 21%,transparent 30%),radial-gradient(circle at 50% 50%,#000 20%,transparent 21%),linear-gradient(90deg,#08080b,#1d040b)', accent: '#ff0034', dark: { th: 345, ah: 348, as: '100%', fx: 'full', stars: true } },
    sakura: { bg: 'linear-gradient(90deg,#831843,#db2777)', accent: '#ec4899' },
    arctic: { bg: 'linear-gradient(90deg,#1e3a5f,#3b82f6)', accent: '#38bdf8' },
    emerald: { bg: 'linear-gradient(90deg,#03140e,#06281c)', accent: '#10b981', dark: { th: 160, ah: 160, as: '84%', fx: 'none' } },
    lava: { bg: 'radial-gradient(circle at 15% 40%,rgba(249,115,22,.35),transparent 50%),linear-gradient(90deg,#1a0703,#3a0d06)', accent: '#f97316', dark: { th: 15, ah: 22, as: '95%', fx: 'none', onAcc: '#140700' } },
    nebula: { bg: 'radial-gradient(circle at 20% 30%,rgba(217,70,239,.4),transparent 45%),radial-gradient(circle at 70% 60%,rgba(59,130,246,.3),transparent 50%),linear-gradient(90deg,#0b0618,#1a0b2e)', accent: '#d946ef', dark: { th: 280, ah: 292, as: '84%', fx: 'full', stars: true } },
    neon: { bg: 'linear-gradient(90deg,#05010f,#1a0530 50%,#03141f)', accent: '#22d3ee', line: '#f0abfc', dark: { th: 250, ah: 188, as: '86%', fx: 'full', onAcc: '#03141a' } },
    gold: { bg: 'linear-gradient(90deg,#120e08,#2a1f0a)', accent: '#d4a017', line: '#fbbf24', dark: { th: 38, ah: 43, as: '81%', fx: 'none' } },
    crown: { bg: 'radial-gradient(circle at 18% 30%,rgba(251,191,36,.3),transparent 45%),linear-gradient(90deg,#120e08,#3f2d0c)', accent: '#d4a017', line: '#fbbf24', crown: true, dark: { th: 38, ah: 43, as: '81%', fx: 'none' } },
    // only from drop crates
    phantom: { bg: 'radial-gradient(circle at 30% 30%,rgba(203,213,225,.32),transparent 50%),linear-gradient(90deg,#06080b,#151c26)', accent: '#94a3b8', line: '#e2e8f0', dark: { th: 215, ah: 205, as: '28%', fx: 'none' } },
    inferno: { bg: 'radial-gradient(circle at 20% 85%,rgba(239,68,68,.6),transparent 50%),radial-gradient(circle at 70% 25%,rgba(251,146,60,.38),transparent 45%),linear-gradient(90deg,#0f0302,#2b0703)', accent: '#ef4444', line: '#fb923c', dark: { th: 5, ah: 10, as: '92%', fx: 'full', onAcc: '#1a0402' } },
    eclipse: { bg: 'radial-gradient(circle at 50% 50%,transparent 18%,rgba(251,191,36,.55) 21%,transparent 30%),radial-gradient(circle at 50% 50%,#000 20%,transparent 21%),linear-gradient(90deg,#05040a,#14101f)', accent: '#fbbf24', line: '#fde68a', dark: { th: 260, ah: 45, as: '95%', fx: 'full', stars: true, onAcc: '#1a1200' } },
    celestial: { bg: 'radial-gradient(circle at 25% 30%,rgba(250,204,21,.38),transparent 45%),radial-gradient(circle at 75% 65%,rgba(99,102,241,.42),transparent 50%),linear-gradient(90deg,#03051a,#0d1240)', accent: '#facc15', line: '#fde68a', dark: { th: 232, ah: 48, as: '96%', fx: 'full', stars: true, onAcc: '#1a1400' } },
    // ===== skins 2.0 (from the skin lab) · ✦ anim = moves in bursts, so it can get the Voidescent color =====
    // sw = the little preview in the shop (when the header art sits in the middle of the header)
    // gold
    supernova: { anim: true, art: true, accent: '#ffb347',
      bg: `radial-gradient(circle at ${XC(120)} 26px,rgba(255,244,214,.95) 0,rgba(255,179,71,.65) 10px,rgba(255,94,58,.3) 30px,transparent 90px),linear-gradient(90deg,#0a0502,#2a1206 60%,#2f1306)`,
      sw: 'radial-gradient(circle at 68% 50%,#fff4d6 0,#ffb347 10%,rgba(255,94,58,.45) 26%,transparent 50%),repeating-conic-gradient(from 0deg at 68% 50%,rgba(255,214,150,.4) 0 3deg,transparent 3deg 15deg),linear-gradient(90deg,#0a0502,#2f1306)',
      dark: { th: 25, ah: 33, as: '100%', fx: 'sweep', stars: true, onAcc: '#1a0d00' },
      css: `${FX} .a1{display:block;left:${XC(-40)};top:-134px;width:320px;height:320px;border-radius:50%;background:repeating-conic-gradient(from 0deg,rgba(255,214,150,.6) 0 2deg,transparent 2deg 15deg);-webkit-mask:radial-gradient(circle,#000 6%,transparent 60%);mask:radial-gradient(circle,#000 6%,transparent 60%)}
        ${FX} .a2{display:block;left:${XC(90)};top:-4px;width:60px;height:60px;border-radius:50%;border:2px solid rgba(255,224,178,.85);opacity:0}
        ${live('.a1', 'pqkSpin45 4s cubic-bezier(.4,0,.2,1) both')}${live('.a2', 'pqkRing 4s ease-out both')}` },
    singularity: { anim: true, art: true, accent: '#b388ff',
      bg: `radial-gradient(ellipse 260px 60px at ${XC(144)} 26px,rgba(179,136,255,.25),transparent 70%),linear-gradient(90deg,#030208,#0e0820 60%,#160b30)`,
      sw: 'radial-gradient(circle at 62% 50%,#000 0 11%,rgba(225,213,255,.95) 12.5%,transparent 15%),radial-gradient(ellipse 42% 12% at 62% 50%,#ffc08a,#b388ff 55%,transparent 72%),linear-gradient(90deg,#030208,#160b30)',
      dark: { th: 262, ah: 265, as: '100%', fx: 'sweep', stars: true, onAcc: '#12052a' },
      css: `${FX} .a1{display:block;left:${XC(34)};top:-84px;width:220px;height:220px;border-radius:50%;background:conic-gradient(from 0deg,#ffd29a,#ff7a59,#b388ff,#5b3cc4,#b388ff,#ff7a59,#ffd29a);-webkit-mask:radial-gradient(circle,transparent 25%,#000 27%,#000 46%,transparent 68%);mask:radial-gradient(circle,transparent 25%,#000 27%,#000 46%,transparent 68%);transform:rotate(-12deg) scaleY(.22)}
        ${FX} .a2{display:block;left:${XC(127)};top:9px;width:34px;height:34px;border-radius:50%;background:#000;box-shadow:0 0 0 2px rgba(225,213,255,.9),0 0 14px 4px rgba(179,136,255,.7),0 0 40px 10px rgba(179,136,255,.25)}
        ${FX} .a3{display:block;left:${XC(114)};top:-4px;width:60px;height:60px;border-radius:50%;border:3px solid transparent;border-top-color:rgba(255,196,150,.9);border-bottom-color:rgba(179,136,255,.45);filter:blur(.6px);transform:rotate(-12deg)}
        ${live('.a1', 'pqkDisk 4s cubic-bezier(.4,0,.2,1) both')}` },
    dragonfire: { anim: true, art: true, sky: true, accent: '#ff6b1a',
      bg: 'radial-gradient(circle at 50% 0,transparent 0 9px,rgba(255,200,87,.27) 9.5px 10.5px,transparent 11px) 0 0/20px 12px,radial-gradient(circle at 50% 0,transparent 0 9px,rgba(255,200,87,.27) 9.5px 10.5px,transparent 11px) 10px 6px/20px 12px,radial-gradient(ellipse at 30% 140%,rgba(255,107,26,.55),transparent 60%),linear-gradient(90deg,#160302,#3a0904 55%,#4a1004)',
      dark: { th: 8, ah: 22, as: '100%', fx: 'sweep', glow: true, onAcc: '#1a0700' },
      css: `${FX} .a1{display:block;left:0;right:0;top:0;height:200%;opacity:0;background-image:radial-gradient(2px 2px at 10% 80%,#ffb347,transparent),radial-gradient(1.5px 1.5px at 24% 62%,#ff6b1a,transparent),radial-gradient(2px 2px at 38% 92%,#ffd27a,transparent),radial-gradient(1.5px 1.5px at 51% 70%,#ff8c42,transparent),radial-gradient(2px 2px at 63% 86%,#ffb347,transparent),radial-gradient(1.5px 1.5px at 77% 66%,#ff6b1a,transparent),radial-gradient(2px 2px at 90% 90%,#ffd27a,transparent)}
        ${SKY} .s1{display:block;left:0;right:0;bottom:0;height:55%;background:radial-gradient(ellipse at 55% 135%,rgba(255,107,26,.2),transparent 62%)}
        ${live('.a1', 'pqkRise 4s ease-out both')}` },
    milkyway: { anim: true, sky: true, accent: '#e0e7ff',
      bg: 'linear-gradient(172deg,transparent 18%,rgba(224,231,255,.1) 36%,rgba(255,214,240,.24) 47%,rgba(8,10,28,.65) 50%,rgba(224,231,255,.22) 53%,rgba(200,210,255,.08) 66%,transparent 82%),linear-gradient(90deg,#03040c,#0b1030 60%,#121a44)',
      dark: { th: 232, ah: 228, as: '100%', fx: 'sweep', stars: true, hstars: true, onAcc: '#0b1020' },
      css: `${SKY} .s1{display:block;inset:-20%;background:linear-gradient(125deg,transparent 30%,rgba(199,210,254,.07) 42%,rgba(244,200,255,.1) 48%,rgba(0,0,0,.3) 50%,rgba(199,210,254,.09) 53%,transparent 66%)}` },
    borealis: { anim: true, art: true, sky: true, accent: '#4ade80',
      bg: 'linear-gradient(90deg,#020a10,#06202a 55%,#0a1f33)',
      sw: 'repeating-linear-gradient(90deg,rgba(74,222,128,0) 0,rgba(74,222,128,.55) 8px,rgba(45,212,191,.35) 14px,rgba(167,139,250,0) 22px,rgba(167,139,250,.3) 30px,rgba(74,222,128,0) 38px),linear-gradient(90deg,#020a10,#0a1f33)',
      dark: { th: 205, ah: 142, as: '76%', fx: 'none', stars: true, onAcc: '#03190b' },
      css: `${FX} .a1{display:block;left:-10%;width:120%;top:-14px;height:90px;background:repeating-linear-gradient(90deg,rgba(74,222,128,0) 0,rgba(74,222,128,.6) 14px,rgba(45,212,191,.4) 26px,rgba(167,139,250,0) 44px,rgba(167,139,250,.35) 60px,rgba(74,222,128,0) 78px);-webkit-mask:linear-gradient(180deg,#000 10%,transparent 75%);mask:linear-gradient(180deg,#000 10%,transparent 75%);filter:blur(5px);transform-origin:50% 0}
        ${FX} .a2{display:block;left:-10%;width:120%;top:-10px;height:70px;background:repeating-linear-gradient(90deg,rgba(45,212,191,0) 0,rgba(45,212,191,.35) 30px,rgba(74,222,128,0) 70px,rgba(192,132,252,.25) 100px,rgba(45,212,191,0) 130px);-webkit-mask:linear-gradient(180deg,#000,transparent 80%);mask:linear-gradient(180deg,#000,transparent 80%);filter:blur(8px);transform-origin:50% 0}
        ${SKY} .s1{display:block;left:0;right:0;top:0;height:50%;background:radial-gradient(ellipse at 30% -20%,rgba(74,222,128,.16),transparent 60%),radial-gradient(ellipse at 78% -30%,rgba(167,139,250,.15),transparent 55%)}
        ${live('.a1', 'pqkWave 4s ease-in-out both')}${live('.a2', 'pqkWave 4s ease-in-out reverse both')}` },
    diamond: { anim: true, art: true, accent: '#e0f2fe',
      bg: `conic-gradient(from 210deg at ${XC(-300)} 26px,rgba(255,255,255,.14) 0 30deg,transparent 30deg 60deg,rgba(186,230,253,.13) 60deg 100deg,transparent 100deg 160deg,rgba(255,255,255,.08) 160deg 200deg,transparent 200deg),conic-gradient(from 30deg at ${XC(160)} 20px,rgba(255,255,255,.12) 0 40deg,transparent 40deg 90deg,rgba(186,230,253,.15) 90deg 130deg,transparent 130deg 220deg,rgba(255,255,255,.1) 220deg 260deg,transparent 260deg),linear-gradient(90deg,#0b1424,#1c2d4a 50%,#23375a)`,
      sw: 'conic-gradient(from 210deg at 30% 50%,rgba(255,255,255,.2) 0 30deg,transparent 30deg 60deg,rgba(186,230,253,.18) 60deg 100deg,transparent 100deg 160deg,rgba(255,255,255,.12) 160deg 200deg,transparent 200deg),conic-gradient(from 30deg at 72% 40%,rgba(255,255,255,.16) 0 40deg,transparent 40deg 90deg,rgba(186,230,253,.2) 90deg 130deg,transparent 130deg),linear-gradient(90deg,#0b1424,#23375a)',
      dark: { th: 215, ah: 199, as: '90%', fx: 'none', glow: true, onAcc: '#0b1220' },
      css: `${FX} .a1{display:block;left:0;top:0;bottom:0;width:30%;background:linear-gradient(100deg,transparent 0,rgba(255,0,128,.38) 30%,rgba(255,200,0,.38) 40%,rgba(0,255,170,.38) 50%,rgba(0,170,255,.38) 60%,rgba(170,0,255,.38) 70%,transparent 100%);mix-blend-mode:screen;transform:translateX(-110%)}
        ${FX} .a2,${FX} .a3{display:block;width:16px;height:16px;background:#fff;${SPARK};transform:scale(0);opacity:0}
        ${FX} .a2{left:${XC(-228)};top:8px}${FX} .a3{left:${XC(180)};top:26px}
        ${live('.a1', 'pqvSw 3.8s cubic-bezier(.45,0,.2,1) both')}${live('.a2', 'pqkSpark 4s ease-in-out both')}${live('.a3', 'pqkSpark 2.8s ease-in-out 1.2s both')}`,
      page: 'html.pq-dark .card{box-shadow:0 0 0 1px hsl(215,14%,22%),inset 0 1px 0 rgba(255,255,255,.22),0 1px 4px rgba(0,0,0,.3)}' },
    // red
    synthwave: { anim: true, art: true, sky: true, accent: '#ff2fd0',
      bg: 'linear-gradient(180deg,#14002e 0%,#2b0050 60%,#4a0a64 100%)',
      sw: 'linear-gradient(180deg,transparent 62%,rgba(45,226,230,.55) 63% 65%,transparent 66%),radial-gradient(circle at 62% 100%,#ffd319 0,#ff8b2a 14%,#ff2975 26%,transparent 28%),linear-gradient(180deg,#14002e,#4a0a64)',
      dark: { th: 285, ah: 313, as: '100%', fx: 'none', glow: true, onAcc: '#1f0019' },
      css: `${FX} .a1{display:block;left:${XC(50)};top:8px;width:92px;height:92px;border-radius:50%;background:linear-gradient(180deg,#ffd319 0%,#ff8b2a 32%,#ff2975 62%,#8c1eff 100%);-webkit-mask:linear-gradient(180deg,#000 40%,transparent 40% 44%,#000 44% 54%,transparent 54% 60%,#000 60% 68%,transparent 68% 76%,#000 76%);mask:linear-gradient(180deg,#000 40%,transparent 40% 44%,#000 44% 54%,transparent 54% 60%,#000 60% 68%,transparent 68% 76%,#000 76%)}
        ${FX} .a2{display:block;left:-20%;right:-20%;bottom:-2px;height:24px;border-top:1px solid rgba(255,47,208,.9);background:linear-gradient(90deg,rgba(45,226,230,.6) 1px,transparent 1px) 0 0/28px 100%,linear-gradient(180deg,rgba(45,226,230,.6) 1px,transparent 1px) 0 0/100% 7px;background-color:#1a0033;transform:perspective(60px) rotateX(40deg);transform-origin:50% 100%}
        ${FX} .a3{display:block;left:${XC(16)};top:-34px;width:160px;height:120px;background:radial-gradient(closest-side,rgba(255,41,117,.5),transparent)}
        ${SKY} .s1{display:block;left:0;right:0;bottom:0;height:38%;background:linear-gradient(90deg,rgba(45,226,230,.07) 1px,transparent 1px) 0 0/48px 100%,linear-gradient(180deg,transparent,rgba(255,47,208,.1));-webkit-mask:linear-gradient(180deg,transparent,#000);mask:linear-gradient(180deg,transparent,#000)}
        ${live('.a2', 'pqkGrid 4s linear both')}` },
    coderain: { anim: true, art: true, sky: true, accent: '#22ff88',
      bg: 'linear-gradient(90deg,#010804,#03140a 60%,#052012)',
      sw: 'repeating-linear-gradient(90deg,rgba(34,255,136,.5) 0 2px,transparent 2px 9px),linear-gradient(180deg,rgba(1,8,4,.1),#010804),linear-gradient(90deg,#010804,#052012)',
      dark: { th: 140, ah: 142, as: '100%', fx: 'none', glow: true, onAcc: '#00170a' },
      css: `${FX} .a1,${SKY} .s1{font:700 11px/17px ui-monospace,Menlo,Consolas,monospace;letter-spacing:1px;writing-mode:vertical-rl;text-orientation:upright;overflow:hidden;color:rgba(34,255,136,.6)}
        ${FX} .a1::before{content:"${GLYPHS.repeat(3)}"}${SKY} .s1::before{content:"${GLYPHS.repeat(16)}"}
        ${FX} .a1{display:block;left:0;right:0;top:-55px;height:107px;opacity:.35;text-shadow:0 0 6px rgba(34,255,136,.7);-webkit-mask:linear-gradient(90deg,transparent ${XC(-390)},#000 ${XC(-300)},#000 ${XC(160)},transparent ${XC(250)});mask:linear-gradient(90deg,transparent ${XC(-390)},#000 ${XC(-300)},#000 ${XC(160)},transparent ${XC(250)})}
        ${SKY} .s1{display:block;inset:0;color:rgba(34,255,136,.06);font-size:14px;line-height:24px;letter-spacing:3px}
        ${live('.a1', 'pqkFall 4s linear both')}` },
    stormcell: { anim: true, art: true, sky: true, accent: '#c4b5fd',
      bg: 'radial-gradient(ellipse 160px 40px at 20% 0,rgba(148,163,184,.25),transparent 70%),radial-gradient(ellipse 220px 46px at 55% 0,rgba(100,116,139,.32),transparent 70%),radial-gradient(ellipse 180px 40px at 88% 0,rgba(148,163,184,.22),transparent 70%),linear-gradient(90deg,#05060f,#0f1230 60%,#171a3d)',
      sw: 'linear-gradient(105deg,transparent 46%,rgba(196,181,253,.3) 50%,transparent 54%) 0 0/8px 18px,radial-gradient(ellipse 60% 40% at 50% 0,rgba(148,163,184,.3),transparent 70%),linear-gradient(90deg,#05060f,#171a3d)',
      dark: { th: 240, ah: 255, as: '92%', fx: 'none', glow: true, onAcc: '#140a2e' },
      css: `${FX} .a1{display:block;inset:0;background:linear-gradient(105deg,transparent 46%,rgba(196,181,253,.26) 50%,transparent 54%) 0 0/12px 30px}
        ${FX} .a2{display:block;left:${XC(-38)};top:0;width:28px;height:52px;background:linear-gradient(180deg,#fff,#ddd6fe);clip-path:polygon(55% 0,18% 54%,46% 54%,28% 100%,84% 40%,54% 40%,74% 0);opacity:0}
        ${FX} .a3{display:block;inset:0;background:radial-gradient(ellipse 260px 60px at ${XC(-24)} 0,rgba(233,213,255,.55),transparent 70%);opacity:0}
        ${SKY} .s1{display:block;inset:0;background:rgba(196,181,253,.06);opacity:0}
        ${live('.a1', 'pqkDrop 4s linear both')}${live('.a2', 'pqkBolt 4s linear both')}${live('.a3', 'pqkBolt 4s linear both')}${liveSky('.s1', 'pqkBolt 4s linear both')}` },
    toxic: { anim: true, art: true, accent: '#b6ff00',
      bg: 'repeating-linear-gradient(135deg,#b6ff00 0 8px,#0b0f02 8px 16px) bottom/100% 4px no-repeat,radial-gradient(ellipse 320px 50px at 50% 120%,rgba(182,255,0,.28),transparent 70%),linear-gradient(90deg,#060801,#121a03 60%,#172003)',
      dark: { th: 85, ah: 80, as: '100%', fx: 'none', glow: true, onAcc: '#0a1400' },
      css: `${FX} .a1{display:block;left:0;right:0;top:0;height:200%;opacity:0;background-image:radial-gradient(circle at 12% 70%,transparent 3px,rgba(182,255,0,.55) 3.5px,transparent 4.5px),radial-gradient(circle at 28% 90%,transparent 2px,rgba(182,255,0,.5) 2.5px,transparent 3.5px),radial-gradient(circle at 41% 64%,transparent 4px,rgba(182,255,0,.45) 4.5px,transparent 5.5px),radial-gradient(circle at 66% 84%,transparent 2.5px,rgba(182,255,0,.55) 3px,transparent 4px),radial-gradient(circle at 79% 68%,transparent 3px,rgba(182,255,0,.5) 3.5px,transparent 4.5px),radial-gradient(circle at 93% 92%,transparent 2px,rgba(182,255,0,.5) 2.5px,transparent 3.5px)}
        ${FX} .a2{display:block;left:${XC(4)};top:5px;width:40px;height:40px;border-radius:50%;opacity:.35;background:conic-gradient(from -30deg,#b6ff00 0 60deg,transparent 60deg 120deg,#b6ff00 120deg 180deg,transparent 180deg 240deg,#b6ff00 240deg 300deg,transparent 300deg);-webkit-mask:radial-gradient(circle,#000 0 4px,transparent 4.5px 7px,#000 7.5px 19px,transparent 19.5px);mask:radial-gradient(circle,#000 0 4px,transparent 4.5px 7px,#000 7.5px 19px,transparent 19.5px)}
        ${live('.a1', 'pqkRise 4s ease-out both')}${live('.a2', 'pqkPulseO 4s ease-in-out both')}` },
    bloodmoon: { anim: true, art: true, accent: '#ff2a2a',
      bg: `radial-gradient(ellipse 280px 70px at ${XC(144)} 26px,rgba(255,42,42,.3),transparent 70%),linear-gradient(90deg,#070102,#1a0306 60%,#240408)`,
      sw: 'radial-gradient(circle at 64% 50%,#ff8064 0,#c2001a 14%,#5c0010 22%,rgba(255,42,42,.35) 23%,transparent 40%),linear-gradient(90deg,#070102,#240408)',
      dark: { th: 355, ah: 0, as: '100%', fx: 'sweep', stars: true, hstars: true, onAcc: '#fff' },
      css: `${FX} .a1{display:block;left:${XC(110)};top:-8px;width:68px;height:68px;border-radius:50%;background:radial-gradient(circle at 30% 34%,rgba(0,0,0,.2) 0 5px,transparent 6px),radial-gradient(circle at 62% 58%,rgba(0,0,0,.22) 0 8px,transparent 9px),radial-gradient(circle at 44% 74%,rgba(0,0,0,.16) 0 4px,transparent 5px),radial-gradient(circle at 70% 28%,rgba(0,0,0,.14) 0 3px,transparent 4px),radial-gradient(circle at 36% 36%,#ff8064,#c2001a 55%,#5c0010);box-shadow:0 0 24px 6px rgba(255,42,42,.45),0 0 60px 16px rgba(255,42,42,.18)}
        ${live('.a1', 'pqkGlow 4s ease-in-out both')}` },
    frostbite: { anim: true, art: true, sky: true, accent: '#67e8f9',
      bg: 'radial-gradient(circle at 0 0,rgba(224,242,254,.4),transparent 46px),radial-gradient(circle at 100% 100%,rgba(224,242,254,.28),transparent 50px),repeating-conic-gradient(from 0deg at 0 0,rgba(224,242,254,.09) 0 2deg,transparent 2deg 9deg),linear-gradient(90deg,#03101a,#082a3d 60%,#0b3349)',
      dark: { th: 200, ah: 190, as: '95%', fx: 'none', glow: true, onAcc: '#031a1f' },
      css: `${FX} .a1{display:block;left:0;right:0;top:-52px;height:104px;background-image:radial-gradient(1.6px 1.6px at 6% 20%,#fff,transparent),radial-gradient(1.2px 1.2px at 18% 70%,#e0f2fe,transparent),radial-gradient(2px 2px at 31% 40%,#fff,transparent),radial-gradient(1.2px 1.2px at 44% 85%,#fff,transparent),radial-gradient(1.6px 1.6px at 57% 15%,#e0f2fe,transparent),radial-gradient(2px 2px at 69% 60%,#fff,transparent),radial-gradient(1.2px 1.2px at 82% 30%,#fff,transparent),radial-gradient(1.6px 1.6px at 94% 75%,#e0f2fe,transparent);background-size:240px 52px}
        ${SKY} .s1{display:block;left:0;right:0;top:-260px;height:calc(100% + 260px);opacity:.4;background-image:radial-gradient(2px 2px at 10% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 30% 60%,#e0f2fe,transparent),radial-gradient(2.5px 2.5px at 52% 35%,#fff,transparent),radial-gradient(1.5px 1.5px at 71% 80%,#fff,transparent),radial-gradient(2px 2px at 88% 12%,#e0f2fe,transparent);background-size:300px 260px}
        ${live('.a1', 'pqkSnow 4s linear both')}${liveSky('.s1', 'pqkSnowP 4s linear both')}` },
    hologram: { anim: true, art: true, accent: '#7df9ff',
      bg: 'linear-gradient(90deg,#070a18,#121733 60%,#161b3d)',
      sw: 'repeating-linear-gradient(0deg,rgba(255,255,255,.08) 0 1px,transparent 1px 3px),linear-gradient(110deg,rgba(255,159,243,.45),rgba(125,249,255,.45),rgba(184,255,159,.35),rgba(255,213,125,.35),rgba(255,159,243,.45)),linear-gradient(90deg,#070a18,#161b3d)',
      dark: { th: 235, ah: 184, as: '100%', fx: 'none', glow: true, onAcc: '#04171a' },
      css: `${FX} .a1{display:block;left:-60px;right:-60px;top:0;bottom:0;background:linear-gradient(90deg,rgba(255,159,243,.4),rgba(125,249,255,.4),rgba(184,255,159,.32),rgba(255,213,125,.32),rgba(255,159,243,.4)) 0 0/400px 100%;transform:skewX(-24deg);mix-blend-mode:screen;opacity:.55}
        ${FX} .a2{display:block;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px)}
        ${live('.a1', 'pqkFoil 4s ease-in-out both')}`,
      page: 'html.pq-dark .card{background-image:linear-gradient(90deg,#ff9ff3,#7df9ff,#b8ff9f,#ffd57d,#ff9ff3);background-size:calc(100% - 24px) 2px;background-position:12px 0;background-repeat:no-repeat}' },
    circuit: { anim: true, art: true, accent: '#ffd166',
      bg: 'linear-gradient(90deg,#03130c,#06261a 60%,#072c1f)',
      sw: 'radial-gradient(circle at 60% 40%,#ffd166 0 2.5px,transparent 3px),linear-gradient(rgba(255,209,102,.55),rgba(255,209,102,.55)) 0 40%/60% 2px no-repeat,linear-gradient(rgba(255,209,102,.55),rgba(255,209,102,.55)) 60% 40%/2px 36% no-repeat,linear-gradient(rgba(255,209,102,.55),rgba(255,209,102,.55)) 100% 76%/40% 2px no-repeat,linear-gradient(90deg,#03130c,#072c1f)',
      dark: { th: 155, ah: 44, as: '100%', fx: 'none', glow: true, onAcc: '#1a1200' },
      css: `${FX} .a1{display:block;left:calc(50% - 600px);top:0;width:1200px;height:52px;background:radial-gradient(circle,#ffd166 0 2.5px,transparent 3px) 356px 10px/8px 8px no-repeat,radial-gradient(circle,#ffd166 0 2.5px,transparent 3px) 816px 4px/8px 8px no-repeat,radial-gradient(circle,#ffd166 0 2.5px,transparent 3px) 296px 41px/8px 8px no-repeat,radial-gradient(circle,#ffd166 0 2.5px,transparent 3px) 516px 19px/8px 8px no-repeat,repeating-linear-gradient(90deg,rgba(255,209,102,.6) 0 3px,transparent 3px 8px) 584px 6px/56px 4px no-repeat,repeating-linear-gradient(90deg,rgba(255,209,102,.6) 0 3px,transparent 3px 8px) 584px 42px/56px 4px no-repeat,linear-gradient(#0a1a12,#0a1a12) 580px 10px/64px 32px no-repeat,linear-gradient(rgba(255,209,102,.35),rgba(255,209,102,.35)) 578px 8px/68px 36px no-repeat,linear-gradient(rgba(255,209,102,.38),rgba(255,209,102,.38)) 0 13px/360px 2px no-repeat,linear-gradient(rgba(255,209,102,.38),rgba(255,209,102,.38)) 359px 13px/2px 26px no-repeat,linear-gradient(rgba(255,209,102,.38),rgba(255,209,102,.38)) 359px 37px/462px 2px no-repeat,linear-gradient(rgba(255,209,102,.38),rgba(255,209,102,.38)) 819px 7px/2px 32px no-repeat,linear-gradient(rgba(255,209,102,.38),rgba(255,209,102,.38)) 819px 7px/381px 2px no-repeat,linear-gradient(rgba(255,209,102,.25),rgba(255,209,102,.25)) 120px 44px/180px 2px no-repeat,linear-gradient(rgba(255,209,102,.25),rgba(255,209,102,.25)) 520px 22px/60px 2px no-repeat}
        ${FX} .a2,${FX} .a3{display:block;width:8px;height:8px;border-radius:50%;background:#fff6d5;box-shadow:0 0 8px 3px #ffd166;opacity:0}
        ${FX} .a2{left:calc(50% - 244px);top:34px;--dx:460px}${FX} .a3{left:calc(50% - 604px);top:10px;--dx:360px}
        ${live('.a2', 'pqkPulse 4s cubic-bezier(.5,0,.5,1) both')}${live('.a3', 'pqkPulse 3.4s cubic-bezier(.5,0,.5,1) .5s both')}` },
    abyss: { anim: true, art: true, sky: true, accent: '#2dd4bf',
      bg: `radial-gradient(ellipse 240px 60px at ${XC(120)} 0,rgba(45,212,191,.22),transparent 70%),linear-gradient(180deg,#041526,#020b16)`,
      sw: 'radial-gradient(ellipse 18% 30% at 62% 34%,rgba(204,251,241,.9),rgba(45,212,191,.35) 60%,transparent 75%),radial-gradient(1.5px 1.5px at 20% 70%,#99f6e4,transparent),radial-gradient(1.5px 1.5px at 40% 30%,#5eead4,transparent),radial-gradient(1.5px 1.5px at 85% 75%,#99f6e4,transparent),linear-gradient(180deg,#041526,#020b16)',
      dark: { th: 215, ah: 173, as: '80%', fx: 'none', glow: true, onAcc: '#03211b' },
      css: `${FX} .a1{display:block;left:0;right:0;top:0;height:200%;opacity:0;background-image:radial-gradient(1.5px 1.5px at 7% 78%,#99f6e4,transparent),radial-gradient(1px 1px at 19% 92%,#5eead4,transparent),radial-gradient(1.8px 1.8px at 33% 66%,#99f6e4,transparent),radial-gradient(1px 1px at 46% 88%,#5eead4,transparent),radial-gradient(1.5px 1.5px at 58% 74%,#ccfbf1,transparent),radial-gradient(1px 1px at 74% 95%,#5eead4,transparent),radial-gradient(1.8px 1.8px at 87% 70%,#99f6e4,transparent)}
        ${FX} .a2{display:block;left:${XC(102)};top:5px;width:36px;height:22px;border-radius:50% 50% 30% 30%/90% 90% 22% 22%;background:radial-gradient(ellipse at 50% 30%,rgba(204,251,241,.95),rgba(45,212,191,.45) 60%,rgba(45,212,191,.15) 80%);box-shadow:0 0 16px 4px rgba(45,212,191,.4)}
        ${FX} .a3{display:block;left:${XC(108)};top:24px;width:24px;height:30px;background:repeating-linear-gradient(90deg,rgba(153,246,228,.5) 0 1.5px,transparent 1.5px 6px);-webkit-mask:linear-gradient(180deg,#000,transparent);mask:linear-gradient(180deg,#000,transparent)}
        ${SKY} .s1{display:block;inset:0;background-image:radial-gradient(1.5px 1.5px at 12% 30%,rgba(153,246,228,.35),transparent),radial-gradient(1px 1px at 38% 70%,rgba(94,234,212,.3),transparent),radial-gradient(2px 2px at 66% 20%,rgba(153,246,228,.25),transparent),radial-gradient(1px 1px at 84% 60%,rgba(94,234,212,.3),transparent);background-size:340px 300px}
        ${SKY} .s2{display:block;left:0;right:0;top:0;height:45%;background:radial-gradient(ellipse at 60% -20%,rgba(45,212,191,.1),transparent 60%)}
        ${live('.a1', 'pqkRise 4s ease-in-out both')}${live('.a2', 'pqkBob 4s ease-in-out both')}${live('.a3', 'pqkBob 4s ease-in-out both')}` },
    // pink (a light sweep or a little movement)
    retro: { anim: true, art: true, sky: true, accent: '#ffcc00',
      bg: 'radial-gradient(circle at 30px 14px,#ffcc00 0 3px,transparent 3.5px) 0 0/260px 52px,radial-gradient(circle at 120px 34px,#00e0ff 0 2.5px,transparent 3px) 0 0/330px 52px,radial-gradient(circle at 60px 18px,transparent 0 4px,#ff4fa3 4.5px 6px,transparent 6.5px) 0 0/410px 52px,radial-gradient(circle at 200px 10px,#ff4fa3 0 2px,transparent 2.5px) 0 0/290px 52px,radial-gradient(circle at 250px 30px,transparent 0 3px,#00e0ff 3.5px 4.8px,transparent 5.2px) 0 0/370px 52px,linear-gradient(90deg,#130f2a,#241a4d)',
      sw: 'radial-gradient(circle at 25% 30%,#ffcc00 0 3px,transparent 3.5px),radial-gradient(circle at 70% 60%,#00e0ff 0 3px,transparent 3.5px),radial-gradient(circle at 50% 30%,transparent 0 4px,#ff4fa3 4.5px 6px,transparent 6.5px),linear-gradient(135deg,#ff4fa3 25%,transparent 25%) -4px 100%/16px 8px repeat-x,linear-gradient(225deg,#ff4fa3 25%,transparent 25%) -4px 100%/16px 8px repeat-x,linear-gradient(90deg,#130f2a,#241a4d)',
      dark: { th: 250, ah: 48, as: '100%', fx: 'sweep', glow: true, onAcc: '#1a1400' },
      css: `${FX} .a1{display:block;left:0;right:0;bottom:3px;height:8px;opacity:.75;background:linear-gradient(135deg,#ff4fa3 25%,transparent 25%) -4px 0/16px 8px,linear-gradient(225deg,#ff4fa3 25%,transparent 25%) -4px 0/16px 8px}
        ${SKY} .s1{display:block;inset:0;opacity:.07;background:radial-gradient(circle,#ffcc00 0 3px,transparent 3.5px) 0 0/140px 120px,radial-gradient(circle,#00e0ff 0 3px,transparent 3.5px) 70px 60px/140px 120px}` },
    cyber: { anim: true, art: true, accent: '#fcee0a',
      bg: `repeating-linear-gradient(135deg,#fcee0a 0 7px,#0a0a0a 7px 14px) bottom/100% 4px no-repeat,linear-gradient(#00f0ff,#00f0ff) ${XC(40)} 12px/64px 2px no-repeat,linear-gradient(#ff2a6d,#ff2a6d) ${XC(-300)} 32px/90px 2px no-repeat,linear-gradient(#fcee0a,#fcee0a) ${XC(160)} 22px/36px 2px no-repeat,linear-gradient(90deg,#0b0b06,#16150a 60%,#1a1808)`,
      sw: 'repeating-linear-gradient(135deg,#fcee0a 0 6px,#0a0a0a 6px 12px) bottom/100% 5px no-repeat,linear-gradient(#00f0ff,#00f0ff) 60% 30%/30% 2px no-repeat,linear-gradient(#ff2a6d,#ff2a6d) 20% 60%/35% 2px no-repeat,linear-gradient(90deg,#0b0b06,#1a1808)',
      dark: { th: 58, ah: 57, as: '97%', fx: 'sweep', glow: true, onAcc: '#000' },
      css: `${FX} .a1{display:block;inset:0;opacity:0;background:linear-gradient(#00f0ff,#00f0ff) ${XC(-130)} 16px/140px 3px no-repeat,linear-gradient(#ff2a6d,#ff2a6d) ${XC(-122)} 20px/140px 3px no-repeat,linear-gradient(#fcee0a,#fcee0a) ${XC(-80)} 30px/60px 2px no-repeat}
        ${live('.a1', 'pqkGlitch 4s steps(1) both')}`,
      page: 'html.pq-dark .page-heading h1,html.pq-dark .page-title{text-transform:uppercase;letter-spacing:.08em}' },
    obsidian: { anim: true, accent: '#c084fc',
      bg: 'linear-gradient(112deg,transparent 0 38%,rgba(255,255,255,.07) 44%,rgba(192,132,252,.18) 47%,transparent 54%),linear-gradient(112deg,transparent 0 60%,rgba(192,132,252,.09) 64%,transparent 70%),radial-gradient(ellipse 300px 60px at 85% -20%,rgba(168,85,247,.25),transparent 70%),linear-gradient(90deg,#040307,#0d0a14 60%,#110c1a)',
      dark: { th: 268, ah: 270, as: '90%', fx: 'sweep', glow: true, onAcc: '#16081f' },
      page: 'html.pq-dark .card{background-image:linear-gradient(160deg,hsl(268,10%,13%),hsl(268,8%,8%))}' },
    sapphire: { anim: true, art: true, accent: '#3b82f6',
      bg: `conic-gradient(from 200deg at ${XC(90)} 70px,rgba(147,197,253,.2) 0 18deg,transparent 18deg 36deg,rgba(96,165,250,.24) 36deg 52deg,transparent 52deg 74deg,rgba(191,219,254,.16) 74deg 92deg,transparent 92deg 112deg,rgba(59,130,246,.22) 112deg 130deg,transparent 130deg),linear-gradient(90deg,#030b24,#0a2160 60%,#0c2873)`,
      sw: 'conic-gradient(from 200deg at 60% 130%,rgba(147,197,253,.3) 0 18deg,transparent 18deg 36deg,rgba(96,165,250,.34) 36deg 52deg,transparent 52deg 74deg,rgba(191,219,254,.24) 74deg 92deg,transparent 92deg 112deg,rgba(59,130,246,.3) 112deg 130deg,transparent 130deg),linear-gradient(90deg,#030b24,#0c2873)',
      dark: { th: 222, ah: 217, as: '91%', fx: 'sweep', glow: true, onAcc: '#fff' },
      css: `${FX} .a2{display:block;left:${XC(40)};top:9px;width:14px;height:14px;background:#fff;${SPARK};transform:scale(0);opacity:0}
        ${live('.a2', 'pqkSpark 4s ease-in-out both')}` },
    rosegold: { anim: true, accent: '#e8a598',
      bg: 'linear-gradient(100deg,#1a0d0b 0%,#4a2824 25%,#b77a70 42%,#f1c4b9 48%,#b77a70 54%,#4a2824 75%,#2a1512 100%)',
      dark: { th: 12, ah: 10, as: '62%', fx: 'sweep', glow: true, onAcc: '#2a1410' } },
    starlight: { anim: true, art: true, accent: '#e2e8f0',
      bg: 'linear-gradient(90deg,#05081a,#0d1433 60%,#121a40)',
      sw: 'radial-gradient(1px 1px at 20% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 45% 70%,#fff,transparent),radial-gradient(1px 1px at 70% 25%,#fff,transparent),radial-gradient(1.5px 1.5px at 85% 60%,#e2e8f0,transparent),linear-gradient(160deg,transparent 40%,rgba(255,255,255,.6) 41%,transparent 43%),linear-gradient(90deg,#05081a,#121a40)',
      dark: { th: 228, ah: 220, as: '30%', fx: 'none', stars: true, hstars: true, onAcc: '#0b1020' },
      css: `${FX} .a1{display:block;left:${XC(-360)};top:8px;width:90px;height:1.5px;background:linear-gradient(90deg,transparent,#fff);opacity:0;transform:rotate(-14deg)}
        ${live('.a1', 'pqkShoot 4s ease-out both')}` },
    twilight: { anim: true, art: true, accent: '#fb7185',
      bg: 'linear-gradient(90deg,#1e1b4b 0%,#4c1d95 30%,#9d174d 60%,#b8400f 85%,#c2410c 100%)',
      dark: { th: 262, ah: 351, as: '95%', fx: 'sweep', glow: true, onAcc: '#2a050c' },
      css: `${FX} .a1{display:block;left:${XC(-40)};top:28px;width:80px;height:80px;border-radius:50%;background:radial-gradient(circle,#fdba74,#fb7185 70%);opacity:.6;filter:blur(1px)}` },
    plasma: { anim: true, art: true, accent: '#818cf8',
      bg: 'radial-gradient(ellipse 180px 50px at 30% 50%,rgba(129,140,248,.55),transparent 70%),radial-gradient(ellipse 160px 44px at 62% 40%,rgba(56,189,248,.4),transparent 70%),radial-gradient(ellipse 120px 40px at 82% 70%,rgba(192,132,252,.35),transparent 70%),linear-gradient(90deg,#05051a,#100c3a 60%,#120e44)',
      dark: { th: 240, ah: 234, as: '89%', fx: 'sweep', glow: true, onAcc: '#fff' },
      css: `${FX} .a1{display:block;inset:0;opacity:.35;background:radial-gradient(70px 16px at 40% 50%,rgba(224,231,255,.6),transparent 70%),radial-gradient(56px 12px at 62% 42%,rgba(186,230,253,.55),transparent 70%)}
        ${live('.a1', 'pqkPulseO 4s ease-in-out both')}` },
    koi: { anim: true, art: true, accent: '#ff7a45',
      bg: 'radial-gradient(circle at 30% 60%,transparent 10px,rgba(255,255,255,.07) 11px,transparent 13px,transparent 22px,rgba(255,255,255,.05) 23px,transparent 25px),radial-gradient(circle at 66% 30%,transparent 8px,rgba(255,255,255,.06) 9px,transparent 11px,transparent 19px,rgba(255,255,255,.04) 20px,transparent 22px),linear-gradient(90deg,#021422,#05304a 60%,#06334f)',
      sw: 'radial-gradient(ellipse 14% 9% at 40% 40%,#ff8a4c 98%,transparent),radial-gradient(ellipse 12% 8% at 66% 66%,#f5f1ea 98%,transparent),radial-gradient(circle at 30% 60%,transparent 10px,rgba(255,255,255,.08) 11px,transparent 13px),linear-gradient(90deg,#021422,#06334f)',
      dark: { th: 205, ah: 18, as: '100%', fx: 'sweep', glow: true, onAcc: '#1f0a02' },
      css: `${FX} .a1,${FX} .a2{display:block;width:34px;height:13px;border-radius:50% 60% 60% 50%/50% 50% 50% 50%;transform:var(--r)}
        ${FX} .a1::after,${FX} .a2::after{content:"";position:absolute;right:-9px;top:1px;width:12px;height:11px;background:inherit;clip-path:polygon(0 50%,100% 0,78% 50%,100% 100%)}
        ${FX} .a1{left:${XC(-170)};top:15px;--r:rotate(-8deg);background:radial-gradient(ellipse 5px 4px at 30% 50%,#fff 98%,transparent),radial-gradient(ellipse 6px 4px at 66% 42%,#ff4d12 98%,transparent),#ff8a4c}
        ${FX} .a2{left:${XC(0)};top:26px;--r:rotate(172deg);background:radial-gradient(ellipse 6px 4px at 34% 50%,#ff6a2a 98%,transparent),radial-gradient(ellipse 3px 3px at 64% 40%,#111 98%,transparent),#f5f1ea}
        ${live('.a1', 'pqkSwim 4s ease-in-out both')}${live('.a2', 'pqkSwim 3.2s ease-in-out .8s both')}` },
    hanami: { anim: true, art: true, accent: '#f9a8d4',
      bg: 'radial-gradient(3.5px 2px at 24% 30%,#f472b6 98%,transparent),radial-gradient(3px 2px at 38% 72%,#ec4899 98%,transparent),radial-gradient(3.5px 2px at 47% 22%,#f9a8d4 98%,transparent),radial-gradient(3px 2px at 58% 64%,#f472b6 98%,transparent),radial-gradient(3.5px 2px at 67% 36%,#ec4899 98%,transparent),radial-gradient(260px 60px at 60% 0,rgba(249,168,212,.2),transparent 70%),linear-gradient(90deg,#14040d,#300a21 60%,#360d26)',
      dark: { th: 330, ah: 327, as: '87%', fx: 'none', glow: true, onAcc: '#2a0618' },
      css: `${FX} .a1{display:block;inset:0;opacity:.8;background-image:radial-gradient(3px 2px at 20% 20%,#f9a8d4 98%,transparent),radial-gradient(3.5px 2px at 70% 70%,#f472b6 98%,transparent);background-size:160px 52px;animation:pqkPetal 4s linear infinite}` },
    // purple (still)
    blueprint: { sky: true, accent: '#60a5fa',
      bg: 'linear-gradient(rgba(191,219,254,.14) 1px,transparent 1px) 0 0/14px 14px,linear-gradient(90deg,rgba(191,219,254,.14) 1px,transparent 1px) 0 0/14px 14px,linear-gradient(rgba(191,219,254,.34) 1px,transparent 1px) 0 0/70px 70px,linear-gradient(90deg,rgba(191,219,254,.34) 1px,transparent 1px) 0 0/70px 70px,linear-gradient(90deg,#06183a,#0b2c66)',
      dark: { th: 218, ah: 213, as: '94%', fx: 'none', onAcc: '#04142b' },
      css: `${SKY} .s1{display:block;inset:0;background:linear-gradient(hsla(213,94%,68%,.05) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,hsla(213,94%,68%,.05) 1px,transparent 1px) 0 0/24px 24px}` },
    amethyst: { accent: '#a855f7',
      bg: `conic-gradient(from -40deg at ${XC(-340)} 70px,rgba(233,213,255,.26) 0 14deg,transparent 14deg 30deg,rgba(168,85,247,.45) 30deg 44deg,transparent 44deg 62deg,rgba(216,180,254,.3) 62deg 74deg,transparent 74deg),conic-gradient(from -24deg at ${XC(160)} 76px,rgba(216,180,254,.24) 0 10deg,transparent 10deg 24deg,rgba(168,85,247,.38) 24deg 40deg,transparent 40deg),linear-gradient(90deg,#12051d,#2a0d45 60%,#2e0f4d)`,
      sw: 'conic-gradient(from -40deg at 30% 140%,rgba(233,213,255,.3) 0 14deg,transparent 14deg 30deg,rgba(168,85,247,.5) 30deg 44deg,transparent 44deg 62deg,rgba(216,180,254,.34) 62deg 74deg,transparent 74deg),linear-gradient(90deg,#12051d,#2e0f4d)',
      dark: { th: 275, ah: 271, as: '91%', fx: 'none', onAcc: '#fff' } },
    crimson: { accent: '#e11d48',
      bg: 'linear-gradient(115deg,transparent 0 50%,rgba(225,29,72,.42) 50% 53%,transparent 53% 55%,rgba(225,29,72,.26) 55% 56.5%,transparent 56.5%),linear-gradient(90deg,#120208,#2e0712 60%,#33081a)',
      dark: { th: 350, ah: 347, as: '90%', fx: 'none', onAcc: '#fff' } },
    jade: { accent: '#2dd4bf',
      bg: 'radial-gradient(140px 40px at 20% 30%,rgba(110,231,183,.24),transparent 70%),radial-gradient(200px 50px at 58% 90%,rgba(16,185,129,.22),transparent 70%),radial-gradient(120px 30px at 74% 10%,rgba(167,243,208,.16),transparent 70%),linear-gradient(90deg,#03150f,#062b20 60%,#073022)',
      dark: { th: 168, ah: 172, as: '70%', fx: 'none', onAcc: '#03211b' } },
    copper: { accent: '#e8803a',
      bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 1px,transparent 1px 3px),linear-gradient(100deg,#1c0d05 0%,#4a2310 30%,#9a5326 46%,#d08a55 50%,#9a5326 54%,#4a2310 75%,#2a1307 100%)',
      dark: { th: 22, ah: 24, as: '80%', fx: 'none', onAcc: '#1a0a02' } },
    terminal: { sky: true, accent: '#ffb000',
      bg: 'repeating-linear-gradient(0deg,rgba(255,176,0,.08) 0 1px,transparent 1px 3px),radial-gradient(400px 60px at 50% 50%,rgba(255,176,0,.1),transparent 70%),linear-gradient(90deg,#0b0700,#1a1100)',
      dark: { th: 38, ah: 41, as: '100%', fx: 'none', onAcc: '#1a1000' },
      css: `${SKY} .s1{display:block;inset:0;background:repeating-linear-gradient(0deg,rgba(255,176,0,.03) 0 1px,transparent 1px 3px)}`,
      page: 'html.pq-dark .page-heading h1,html.pq-dark .page-title{font-family:ui-monospace,Menlo,Consolas,monospace;letter-spacing:0;background:none;-webkit-background-clip:border-box;background-clip:border-box;color:#ffb000;text-shadow:0 0 10px rgba(255,176,0,.45)}html.pq-dark .page-heading h1::after{content:"_";animation:pqkBlink 1.1s steps(1) infinite}' },
    orchid: { art: true, accent: '#e879f9',
      bg: `radial-gradient(circle at ${XC(96)} 26px,rgba(240,171,252,.3),transparent 70px),radial-gradient(260px 60px at 14% 130%,rgba(217,70,239,.32),transparent 70%),linear-gradient(90deg,#18051d,#350b3f 60%,#3a0d45)`,
      sw: 'radial-gradient(circle at 60% 30%,rgba(250,232,255,.6) 0 5px,transparent 5.5px),radial-gradient(circle at 72% 46%,rgba(250,232,255,.5) 0 5px,transparent 5.5px),radial-gradient(circle at 66% 66%,rgba(250,232,255,.42) 0 5px,transparent 5.5px),radial-gradient(circle at 54% 66%,rgba(250,232,255,.42) 0 5px,transparent 5.5px),radial-gradient(circle at 48% 46%,rgba(250,232,255,.5) 0 5px,transparent 5.5px),radial-gradient(circle at 60% 50%,#fde047 0 2.5px,transparent 3px),linear-gradient(90deg,#18051d,#3a0d45)',
      dark: { th: 300, ah: 292, as: '91%', fx: 'none', onAcc: '#24062b' },
      css: `${FX} .a1{display:block;left:${XC(74)};top:4px;width:44px;height:44px;opacity:.85;background:radial-gradient(circle at 50% 22%,rgba(250,232,255,.6) 0 8px,transparent 8.5px),radial-gradient(circle at 80% 44%,rgba(250,232,255,.5) 0 8px,transparent 8.5px),radial-gradient(circle at 68% 80%,rgba(250,232,255,.42) 0 8px,transparent 8.5px),radial-gradient(circle at 32% 80%,rgba(250,232,255,.42) 0 8px,transparent 8.5px),radial-gradient(circle at 20% 44%,rgba(250,232,255,.5) 0 8px,transparent 8.5px),radial-gradient(circle at 50% 54%,#fde047 0 4px,transparent 4.5px)}` },
    honey: { accent: '#fbbf24',
      bg: 'radial-gradient(circle,transparent 0 6px,rgba(251,191,36,.14) 6.5px 7.5px,transparent 8px) 0 0/18px 15.6px,radial-gradient(circle,transparent 0 6px,rgba(251,191,36,.14) 6.5px 7.5px,transparent 8px) 9px 7.8px/18px 15.6px,linear-gradient(90deg,#110b02,#2a1c04 60%,#2e1f06)',
      dark: { th: 40, ah: 43, as: '96%', fx: 'none', onAcc: '#1a1000' } },
    tidal: { accent: '#22d3ee',
      bg: 'radial-gradient(22px 10px at 50% 100%,transparent 70%,rgba(165,243,252,.17) 75%,transparent 86%) 0 0/30px 12px,radial-gradient(22px 10px at 50% 100%,transparent 70%,rgba(165,243,252,.1) 75%,transparent 86%) 15px 6px/30px 12px,linear-gradient(90deg,#02121a,#06303f 60%,#063645)',
      dark: { th: 192, ah: 188, as: '86%', fx: 'none', onAcc: '#031a1f' } },
    nightshade: { art: true, accent: '#a3e635',
      bg: 'radial-gradient(220px 50px at 56% 130%,rgba(163,230,53,.25),transparent 70%),radial-gradient(circle at 30% -40%,rgba(126,34,206,.45),transparent 50%),linear-gradient(90deg,#0d0515,#220e36 60%,#26103d)',
      sw: 'radial-gradient(circle at 46% 46%,#ede9fe 0 1.5px,transparent 2px),radial-gradient(circle at 50% 52%,#6d28d9 0 7px,transparent 7.5px),radial-gradient(circle at 60% 36%,#ede9fe 0 1.5px,transparent 2px),radial-gradient(circle at 64% 42%,#5b21b6 0 7px,transparent 7.5px),radial-gradient(220px 50px at 56% 130%,rgba(163,230,53,.3),transparent 70%),linear-gradient(90deg,#0d0515,#26103d)',
      dark: { th: 278, ah: 84, as: '78%', fx: 'none', onAcc: '#141a05' },
      css: `${FX} .a1{display:block;left:${XC(60)};top:8px;width:48px;height:34px;background:radial-gradient(10px 4px at 36px 6px,#a3e635 98%,transparent),linear-gradient(#a3e635,#a3e635) 26px 2px/2px 8px no-repeat,radial-gradient(circle at 10px 18px,#ede9fe 0 1.6px,transparent 2px),radial-gradient(circle at 13px 21px,#6d28d9 0 7px,transparent 7.5px),radial-gradient(circle at 25px 12px,#ede9fe 0 1.6px,transparent 2px),radial-gradient(circle at 28px 15px,#5b21b6 0 7px,transparent 7.5px),radial-gradient(circle at 36px 21px,#ede9fe 0 1.6px,transparent 2px),radial-gradient(circle at 39px 24px,#4c1d95 0 7px,transparent 7.5px)}` },
    // blue: light ones (Picqer stays light) and plain dark ones
    mint: { tint: true, accent: '#0d9488', line: '#99f6e4', bg: 'linear-gradient(90deg,#134e4a,#0f766e 30%,#14b8a6 50%,#0f766e 70%,#134e4a)' },
    lavender: { tint: true, accent: '#7c3aed', line: '#ddd6fe', bg: 'linear-gradient(90deg,#2e1065,#5b21b6 30%,#8b5cf6 50%,#5b21b6 70%,#2e1065)' },
    peach: { tint: true, accent: '#ea580c', line: '#fed7aa', bg: 'linear-gradient(90deg,#431407,#9a3412 30%,#f97316 50%,#9a3412 70%,#431407)' },
    slate: { tint: true, accent: '#475569', line: '#cbd5e1', bg: 'linear-gradient(90deg,#0f172a,#1e293b 40%,#334155 60%,#1e293b)' },
    lemon: { tint: true, accent: '#facc15', onAcc: '#1a1400', link: '#a16207', line: '#fef08a', bg: 'linear-gradient(90deg,#3f2d02,#854d0e 30%,#ca8a04 50%,#854d0e 70%,#3f2d02)' },
    coral: { tint: true, accent: '#e11d48', line: '#fecdd3', bg: 'linear-gradient(90deg,#4c0519,#9f1239 30%,#f43f5e 50%,#9f1239 70%,#4c0519)' },
    sand: { tint: true, accent: '#a87a3c', line: '#f5e6c8', bg: 'linear-gradient(90deg,#2b1f10,#6b4f2a 30%,#b08646 50%,#6b4f2a 70%,#2b1f10)', page: 'body,.layout{background-color:#f6f2ea !important}' },
    berry: { tint: true, accent: '#c026d3', line: '#f5d0fe', bg: 'linear-gradient(90deg,#3b0764,#86198f 30%,#c026d3 50%,#86198f 70%,#3b0764)' },
    denim: { tint: true, accent: '#3b5bdb', line: '#e8b04b', bg: 'repeating-linear-gradient(45deg,rgba(255,255,255,.05) 0 2px,transparent 2px 5px),repeating-linear-gradient(-45deg,rgba(0,0,0,.14) 0 2px,transparent 2px 5px),linear-gradient(90deg,#1a2347,#2b3f7e 50%,#1f2d5c)', page: '.layout-header{box-shadow:none !important;border-bottom:2px dashed #e8b04b}' },
    checkered: { tint: true, art: true, accent: '#ef4444', line: '#ffffff', bg: 'linear-gradient(90deg,#0b0b0d,#1f2937)',
      sw: 'repeating-conic-gradient(rgba(255,255,255,.2) 0 25%,transparent 0 50%) 0 0/10px 10px,linear-gradient(90deg,#0b0b0d,#1f2937)',
      css: `${FX} .a1{display:block;left:25%;width:50%;top:0;bottom:0;background:repeating-conic-gradient(rgba(255,255,255,.16) 0 25%,transparent 0 50%) 0 0/13px 13px;-webkit-mask:linear-gradient(90deg,transparent,#000 30%,#000 70%,transparent);mask:linear-gradient(90deg,transparent,#000 30%,#000 70%,transparent)}` },
    camo: { tint: true, accent: '#5d7030', line: '#c2b280', bg: 'radial-gradient(30px 11px at 40px 16px,#5f6b2e 98%,transparent) 0 0/170px 52px,radial-gradient(22px 9px at 62px 22px,#5f6b2e 98%,transparent) 0 0/170px 52px,radial-gradient(38px 13px at 120px 40px,#262c12 98%,transparent) 0 0/230px 52px,radial-gradient(18px 8px at 150px 30px,#262c12 98%,transparent) 0 0/230px 52px,radial-gradient(26px 10px at 70px 8px,#76843f 98%,transparent) 0 0/190px 52px,radial-gradient(16px 7px at 30px 44px,#8a7a52 98%,transparent) 0 0/250px 52px,linear-gradient(90deg,#3a4320,#47522a)' },
    navy: { accent: '#38bdf8', bg: 'linear-gradient(90deg,#06102a,#0f2150)', dark: { th: 218, ah: 199, as: '89%', fx: 'none', onAcc: '#04121c' } },
    mono: { accent: '#f4f4f5', bg: 'linear-gradient(90deg,#09090b,#18181b)', dark: { th: 220, ah: 220, as: '10%', fx: 'none', onAcc: '#0a0a0a' } },
    wine: { accent: '#fda4af', bg: 'linear-gradient(90deg,#1a0509,#3b0a16)', dark: { th: 345, ah: 351, as: '95%', fx: 'none', onAcc: '#2a050c' } },
    olive: { accent: '#e2c044', bg: 'linear-gradient(90deg,#0f1206,#232b0e)', dark: { th: 75, ah: 46, as: '74%', fx: 'none', onAcc: '#1a1400' } },
  };
  // skins belong to a Picqer account: saved per user id on this PC
  const LS_SKIN = 'pqsuite_skin_v2';
  const skinOf = (uid) => ((lsGet(LS_SKIN, null) || {})[String(uid || '')] || null);
  const skinSave = (uid, id, color) => { if (!uid) return; const all = lsGet(LS_SKIN, null) || {}; all[String(uid)] = { id: id || null, color: color || null, at: Date.now() }; lsSet(LS_SKIN, all); };

  // ---------- dark skins: the whole of Picqer dark in the skin's colors ----------
  //  skins/dark.css (on GitHub) = every color of Picqer's own CSS turned dark, made from picqer.css, with the
  //  skin's colors as variables. Loaded once a day, kept on this PC. On top: header, glow and movement from here.
  const DARK_LS = 'pqsuite_dark_css_v1';
  const ACC = (pct) => `color-mix(in srgb,var(--acc) ${pct}%,transparent)`;
  const DARK_BASE = `
    html.pq-dark{color-scheme:dark;background:hsl(var(--th),14%,4%)}
    html.pq-dark body{background:hsl(var(--th),14%,4%);color:hsl(var(--th),10%,92%)}
    html.pq-dark .layout{background:hsl(var(--th),14%,4%)}
    html.pq-dark ::selection{background:var(--acc);color:#fff}
    @view-transition{navigation:auto}
    ::view-transition-old(root),::view-transition-new(root){animation-duration:.14s}
    html.pq-dark .layout-header{--header-background-color:#0a0a0e;background:var(--hbg) !important;color:#f4f4f6;position:relative;overflow:hidden;box-shadow:0 1px 0 ${ACC(45)},0 10px 30px -18px ${ACC(60)}}
    html.pq-dark .layout-header > *{position:relative;z-index:1}
    html.pq-dark .layout-header-logo img,html.pq-dark .layout-header-logo svg{filter:drop-shadow(0 0 6px ${ACC(55)})}
    html.pq-dark .layout-navigation{background:linear-gradient(180deg,hsl(var(--th),16%,6%),hsl(var(--th),14%,4%));box-shadow:inset -1px 0 0 ${ACC(14)}}
    html.pq-dark .menu a.active,html.pq-dark .menu button.active{text-shadow:0 0 12px ${ACC(55)}}
    html.pq-dark .btn.btn-primary,html.pq-dark .btn-primary{background:var(--acc) !important;border-color:var(--acc) !important;color:var(--on-acc) !important;transition:box-shadow .2s ease,transform .15s ease}
    html.pq-dark .btn.btn-primary:hover,html.pq-dark .btn-primary:hover{box-shadow:0 0 0 1px ${ACC(60)},0 6px 22px ${ACC(45)};transform:translateY(-1px)}
    html.pq-dark .card{transition:box-shadow .25s ease}
    html.pq-dark .card:hover{box-shadow:0 0 0 1px ${ACC(28)},0 12px 30px -14px ${ACC(35)} !important}
    html.pq-dark .page-heading h1,html.pq-dark .page-title{background:linear-gradient(90deg,#fff,color-mix(in srgb,var(--acc) 35%,#fff));-webkit-background-clip:text;background-clip:text;color:transparent}
    html.pq-dark input,html.pq-dark select,html.pq-dark textarea{caret-color:var(--acc)}
    html.pq-dark canvas{filter:invert(1) hue-rotate(180deg) saturate(1.4)}
    html.pq-dark :focus-visible{outline-color:var(--acc)}
    html.pq-dark ::-webkit-scrollbar{width:11px;height:11px}
    html.pq-dark ::-webkit-scrollbar-track{background:hsl(var(--th),14%,5%)}
    html.pq-dark ::-webkit-scrollbar-thumb{background:hsl(var(--ah),30%,14%);border-radius:8px;border:2px solid hsl(var(--th),14%,5%)}
    html.pq-dark ::-webkit-scrollbar-thumb:hover{background:var(--acc)}
    #pq-void-fx{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
    #pq-void-fx .st{position:absolute;inset:-20px;opacity:.4;
      background-image:radial-gradient(1px 1px at 8% 30%,#fff,transparent),radial-gradient(1px 1px at 23% 70%,#fff,transparent),radial-gradient(1.5px 1.5px at 41% 22%,#fff,transparent),
        radial-gradient(1px 1px at 57% 64%,#fff,transparent),radial-gradient(1.5px 1.5px at 73% 35%,var(--acc),transparent),radial-gradient(1px 1px at 88% 58%,#fff,transparent),radial-gradient(1px 1px at 96% 20%,#fff,transparent)}
    #pq-void-fx .st.b{transform:translateX(37px);opacity:.25}
    #pq-void-fx.live .st{animation:pqvTw 1.9s ease-in-out 2 alternate}
    #pq-void-fx.live .st.b{animation-delay:.4s}
    #pq-void-fx .sw{position:absolute;left:0;bottom:0;height:2px;width:30%;background:linear-gradient(90deg,transparent,var(--acc),color-mix(in srgb,var(--acc) 55%,#fff),var(--acc),transparent);
      transform:translateX(-110%);filter:drop-shadow(0 0 6px var(--acc))}
    #pq-void-fx.live .sw{animation:pqvSw 3.8s cubic-bezier(.45,0,.2,1) 1 both}
    #pq-void-fx .orb{position:absolute;top:-60px;left:12%;width:220px;height:160px;border-radius:50%;background:radial-gradient(closest-side,${ACC(35)},transparent);
      opacity:.75}
    #pq-void-fx.live .orb{animation:pqvOrb 4s ease-in-out 1}
    @keyframes pqvTw{from{opacity:.15}to{opacity:.6}}
    @keyframes pqvSw{from{transform:translateX(-110%)}to{transform:translateX(440%)}}
    @keyframes pqvOrb{0%,100%{opacity:.75}50%{opacity:1}}
    @media (prefers-reduced-motion:reduce){#pq-void-fx *{animation:none !important}}`;
  // Voidescent: a starry sky behind Picqer. Stars = still pictures (no work for the PC), only a slow fade in/out
  // of 2 layers (the graphics card does that, nothing gets redrawn). Cards stay solid so text stays readable.
  const STILL_CSS = `html.pq-dark .btn-primary,html.pq-dark .card{transition:none !important}
    html.pq-dark .btn.btn-primary:hover,html.pq-dark .btn-primary:hover{transform:none}`;
  const STAR = (x, y, s, c = '#fff') => `radial-gradient(${s}px ${s}px at ${x}% ${y}%,${c},transparent)`;
  const starTile = (seed, n, big) => { let a = seed; const r = () => ((a = (a * 9301 + 49297) % 233280) / 233280); return Array.from({ length: n }, () => STAR((r() * 100).toFixed(1), (r() * 100).toFixed(1), big && r() > .7 ? 1.6 : 1, r() > .85 ? '#ff8099' : r() > .7 ? '#ffd6de' : '#fff')).join(','); };
  const STARS_CSS = `
    html.pq-starry body,html.pq-starry .layout{background:transparent !important}
    html.pq-starry{background:radial-gradient(ellipse at 15% -10%,color-mix(in srgb,var(--acc) 16%,transparent),transparent 55%),radial-gradient(ellipse at 100% 110%,color-mix(in srgb,var(--acc) 12%,transparent),transparent 50%),hsl(var(--th),20%,3%) !important}
    html.pq-starry .layout-navigation{background:rgba(8,6,9,.55) !important}
    #pq-stars{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;contain:strict}
    #pq-stars i{position:absolute;inset:0}
    #pq-stars .a{background-image:${starTile(7, 14, true)};background-size:420px 380px;opacity:.55}
    #pq-stars .b{background-image:${starTile(31, 10, false)};background-size:290px 330px;opacity:.35}
    html.pq-live #pq-stars .a{animation:pqStA 1.9s ease-in-out 2 alternate}
    html.pq-live #pq-stars .b{animation:pqStB 1.9s ease-in-out 2 alternate}
    #pq-stars .c{background-image:${starTile(97, 6, true)};background-size:610px 560px;opacity:.7}
    @keyframes pqStA{from{opacity:.25}to{opacity:.7}}
    @keyframes pqStB{from{opacity:.55}to{opacity:.15}}
    #pq-stars.still i{animation:none !important}
    @media (prefers-reduced-motion:reduce){#pq-stars i{animation:none !important}}`;
  // skins 2.0: <i> layers in the header (#pq-void-fx) and a still sky behind the page (#pq-sky).
  // Everything moves only during the burst (4 s every 11 s, class .live / html.pq-live), like the old fx.
  const ART_CSS = `
    #pq-void-fx{position:absolute;inset:0;pointer-events:none;z-index:0;overflow:hidden}
    #pq-void-fx i{position:absolute;display:none}
    #pq-sky{position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden;contain:strict}
    #pq-sky i{position:absolute;display:none}
    html.pq-skyon body,html.pq-skyon .layout{background:transparent !important}
    #pq-sky .sg{display:block;inset:0;background:radial-gradient(ellipse at 88% -12%,color-mix(in srgb,var(--acc) 15%,transparent),transparent 55%),radial-gradient(ellipse at -5% 112%,color-mix(in srgb,var(--acc) 10%,transparent),transparent 50%)}
    @keyframes pqkSpin45{from{transform:rotate(0)}to{transform:rotate(45deg)}}
    @keyframes pqkRing{0%{transform:scale(.3);opacity:.9}78%,100%{transform:scale(5);opacity:0}}
    @keyframes pqkRise{0%{transform:translateY(0);opacity:0}11%{opacity:1}83%{opacity:.9}100%{transform:translateY(-50%);opacity:0}}
    @keyframes pqkDisk{from{transform:rotate(-12deg) scaleY(.22) rotate(0)}to{transform:rotate(-12deg) scaleY(.22) rotate(360deg)}}
    @keyframes pqkWave{0%,100%{transform:skewX(0) translateX(0)}33%{transform:skewX(14deg) translateX(-24px)}66%{transform:skewX(-10deg) translateX(12px)}}
    @keyframes pqkSpark{0%,44%,100%{transform:scale(0) rotate(0);opacity:0}17%{transform:scale(1) rotate(45deg);opacity:1}}
    @keyframes pqkGrid{from{background-position:0 0,0 0}to{background-position:0 0,0 28px}}
    @keyframes pqkFall{0%{transform:translateY(0);opacity:.35}11%,89%{opacity:1}100%{transform:translateY(55px);opacity:.35}}
    @keyframes pqkDrop{from{background-position:0 0}to{background-position:-18px 90px}}
    @keyframes pqkBolt{0%,25%{opacity:0}28%{opacity:1}31%{opacity:.15}35%{opacity:1}42%,100%{opacity:0}}
    @keyframes pqkGlow{0%,100%{filter:brightness(1)}50%{filter:brightness(1.35)}}
    @keyframes pqkSnow{from{transform:translateY(0)}to{transform:translateY(52px)}}
    @keyframes pqkSnowP{from{transform:translateY(0)}to{transform:translateY(260px)}}
    @keyframes pqkFoil{from{background-position:0 0}to{background-position:400px 0}}
    @keyframes pqkPulse{0%{transform:translateX(0);opacity:0}8%{opacity:1}83%{transform:translateX(var(--dx));opacity:1}92%,100%{transform:translateX(var(--dx));opacity:0}}
    @keyframes pqkBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
    @keyframes pqkGlitch{0%,11%{opacity:0;transform:none}14%{opacity:1;transform:translateX(-14px)}17%{opacity:0}25%{opacity:1;transform:translateX(10px)}28%,100%{opacity:0;transform:none}}
    @keyframes pqkShoot{0%,17%{opacity:0;transform:rotate(-14deg) translateX(0)}22%{opacity:1}50%,100%{opacity:0;transform:rotate(-14deg) translateX(280px)}}
    @keyframes pqkSwim{0%,100%{transform:var(--r) translateX(0)}50%{transform:var(--r) translateX(-14px)}}
    @keyframes pqkPetal{from{background-position:0 0}to{background-position:-160px 52px}}
    @keyframes pqkPulseO{0%,100%{opacity:.35}50%{opacity:.95}}
    @keyframes pqkBlink{0%,49%{opacity:1}50%,100%{opacity:0}}
    @media (prefers-reduced-motion:reduce){#pq-void-fx i,#pq-sky i,.page-heading h1::after{animation:none !important}}`;
  // light skins with header art: the header holds the layer like the dark ones do
  const LIGHT_ART = '.layout-header{position:relative;overflow:hidden}.layout-header > *:not(#pq-void-fx){position:relative;z-index:1}';
  // ---------- colors (like Brawlhalla colors): paint an animated skin in other colors. Voidescent = red and black. ----------
  // The skin keeps its art and movement; the header art and the sky go through a red/black filter, Picqer itself gets the
  // Voidescent colors, and there are always stars (the Voidescent night).
  const VOID = { th: 345, ah: 348, as: '100%', acc: '#ff0034', on: '#fff', hbg: 'linear-gradient(90deg,#08080b,#1d040b)' };
  const VOID_CSS = (k) => `
    #pq-void-fx .bgx{display:block;inset:0;background:${k.bg}}
    #pq-void-fx,#pq-sky{filter:grayscale(1) sepia(1) hue-rotate(-50deg) saturate(5) brightness(.78) contrast(1.25)}
    html.pq-dark .card{background-image:linear-gradient(90deg,transparent,rgba(255,0,52,.65),transparent);background-size:100% 1px;background-repeat:no-repeat}`;
  // animated = moves (light sweep, glow orb or its own art): only those come in a color
  const animated = (k) => !!(k && k.dark && (k.anim || (k.dark.fx && k.dark.fx !== 'none')));
  function skyOn(k, vd) {
    const glow = !!(k.dark && k.dark.glow && !(k.dark.stars || vd));
    if (!(k.sky || glow) || !document.body || !document.documentElement.classList.contains('pq-skyon')) return;
    if (document.getElementById('pq-sky')) return;
    const d = document.createElement('div');
    d.id = 'pq-sky';
    d.innerHTML = (glow ? '<i class="sg"></i>' : '') + (k.sky ? '<i class="s1"></i><i class="s2"></i>' : '');
    document.body.prepend(d);
  }
  function starsOn() {
    if (!document.documentElement.classList.contains('pq-starry') || document.getElementById('pq-stars') || !document.body) return !!document.getElementById('pq-stars');
    const d = document.createElement('div');
    d.id = 'pq-stars';
    d.innerHTML = '<i class="c"></i><i class="a"></i><i class="b"></i>';
    document.body.prepend(d);
    return true;
  }
  // does this PC keep up? Measure ~1.5 s of frames a bit after the page is there.
  // Under ~40 fps with the stars twinkling: they stand still from now on (still stars cost nothing).
  function starsLagCheck(d) {
    if (d.classList.contains('still') || document.hidden) return;
    setTimeout(() => {
      if (document.hidden || !d.isConnected) return;
      let n = 0, worst = 0, last = performance.now();
      const t0 = last;
      const f = (t) => {
        n++; worst = Math.max(worst, t - last); last = t;
        if (t - t0 < 1500) return requestAnimationFrame(f);
        const fps = (n * 1000) / (t - t0);
        if (fps < 40) { d.classList.add('still'); lsSet('pqsuite_stars_still_v1', true); console.info(`[suite] stars stand still on this PC (${Math.round(fps)} fps)`); }
      };
      requestAnimationFrame(f);
    }, 4000);
  }
  function darkCss() {
    const c = lsGet(DARK_LS, null);
    if (!c || Date.now() - c.at > 86400000 || c.v !== SUITE_VERSION) {
      fetch(`${RAW}skins/dark.css?t=${Math.floor(Date.now() / 3600000)}`, { credentials: 'omit', cache: 'no-store' })
        .then((r) => (r.ok ? r.text() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((css) => {
          if (!/\.pq-dark/.test(css)) return;
          const fresh = !c || c.css !== css;
          lsSet(DARK_LS, { at: Date.now(), css, v: SUITE_VERSION });
          if (fresh && document.getElementById('pq-skin-dark')) document.getElementById('pq-skin-dark').textContent = css;
        })
        .catch((e) => console.info('[suite] dark.css not loaded:', e.message));
    }
    return c ? c.css : '';
  }
  function skinFx(k, vd) {
    if (!k) return true;
    starsOn();
    skyOn(k, vd);
    const kind = (k.dark && k.dark.fx) || 'none';
    const hst = kind === 'full' || !!(k.dark && k.dark.hstars);
    if (kind === 'none' && !k.art && !k.s1 && !(k.css && /\$\{FX\}|#pq-void-fx/.test(k.css)) && !hst && !vd) return true; // cheap skins: nothing in the header
    const h = document.querySelector('.layout-header');
    if (!h || h.querySelector('#pq-void-fx')) return !!h;
    const fx = document.createElement('div');
    fx.id = 'pq-void-fx';
    fx.innerHTML = (vd ? '<i class="bgx"></i>' : '') + (kind === 'full' ? '<div class="orb"></div>' : '') + (hst ? '<div class="st"></div><div class="st b"></div>' : '')
      + (k.art ? '<i class="a1"></i><i class="a2"></i><i class="a3"></i>' : '') + (k.s1 ? '<i class="s1"></i>' : '') + (kind !== 'none' ? '<div class="sw"></div>' : '');
    h.prepend(fx);
    if (!animated(k)) return true;
    // movement in bursts (4 s every 11 s, never in a hidden tab): looks alive, costs the PC ~nothing in between
    const ON = +window.__pqFxOn || 4000, EVERY = +window.__pqFxEvery || 11000;
    const burst = () => {
      if (!fx.isConnected) return;
      if (!document.hidden) { fx.classList.add('live'); document.documentElement.classList.add('pq-live'); setTimeout(() => { fx.classList.remove('live'); document.documentElement.classList.remove('pq-live'); }, ON); }
      setTimeout(burst, EVERY);
    };
    setTimeout(burst, 600);
    return true;
  }
  const SKIN_VARS = ['--th', '--ah', '--as', '--acc', '--on-acc', '--hbg'];
  // Ahmad can switch skins off for one person (Shift+9 → that person → Skins)
  const skinsOnMe = () => { try { return localStorage.getItem('pqsuite_skinson_v1') === '1'; } catch (_) { return false; } };
  const noSkinMe = () => { try { return !!(JSON.parse(localStorage.getItem('pqsuite_noskin_v1') || '{}') || {})[ME.id]; } catch (_) { return false; } };
  const LS_SKIN_LAST = 'pqsuite_skin_last_v1'; // the skin this PC showed last: put on right away on the next page (no white flash)
  let skinNow = EARLY_SKIN, skinBuilt = false;
  window.addEventListener('pq-flags', () => { skinBuilt = false; const m = ON_LOGIN ? {} : (skinOf(ME.id) || {}); applySkin(m.id, m.color); }); // skins switched off / on for everyone
  // color = 'voidescent' or nothing · only animated skins take a color
  function applySkin(id, color) {
    if (id === 'voidescent') { id = 'eclipse'; color = 'voidescent'; } // the old Voidescent skin = Eclipse in the Voidescent color
    id = SKIN_LOOK[id] && !SKIN_LOOK[id].color && (skinsOnMe() || (!flagOff('skins') && can('skins'))) && !noSkinMe() ? id : null; // off for everyone (Shift+9), not for this team, or off for this person
    const k = SKIN_LOOK[id];
    const vd = !!(k && color === 'voidescent' && animated(k));
    const key = id ? id + (vd ? '+void' : '') : null;
    // the early skin (from the last page) can be from an older version: rebuild it once per page
    if (skinNow === key && skinBuilt) { if (k) skinFx(k, vd); return; }
    skinNow = key;
    skinBuilt = true;
    if (!id) lsSet(LS_SKIN_LAST, null);
    ['pq-skin', 'pq-skin-dark', 'pq-void-fx', 'pq-stars', 'pq-sky'].forEach((x) => document.getElementById(x)?.remove());
    const root = document.documentElement;
    root.classList.remove('pq-dark', 'pq-starry', 'pq-skyon', 'pq-void', 'pq-live');
    SKIN_VARS.forEach((v) => root.style.removeProperty(v));
    if (!k) return;
    const extras = (k.css || '') + (vd ? VOID_CSS(k) : k.page || '');
    const crown = k.crown ? '.layout-header-account .d-mobile-none::before{content:"👑 "}' : '';
    const fxWait = () => { if (!skinFx(k, vd)) { let n = 0; const iv = setInterval(() => { if (skinFx(k, vd) || ++n > 30) clearInterval(iv); }, 500); } };
    if (k.dark) {
      const stars = !!(k.dark.stars || vd), sky = !!(k.sky || (k.dark.glow && !stars));
      const cls = [stars && 'pq-starry', sky && 'pq-skyon', vd && 'pq-void'].filter(Boolean);
      root.classList.add('pq-dark', ...cls);
      const P = vd ? VOID : { th: k.dark.th, ah: k.dark.ah, as: k.dark.as, acc: k.accent, on: k.dark.onAcc || (id === 'carbon' || id === 'gold' || id === 'crown' ? '#111' : '#fff'), hbg: k.bg };
      const vars = { '--th': String(P.th), '--ah': String(P.ah), '--as': P.as, '--acc': P.acc, '--on-acc': P.on, '--hbg': P.hbg };
      Object.entries(vars).forEach(([v, x]) => root.style.setProperty(v, x));
      const arty = k.art || k.s1 || k.css || sky || vd || k.dark.hstars;
      const base = DARK_BASE + (animated(k) ? '' : STILL_CSS) + (stars ? STARS_CSS : '') + (arty ? ART_CSS : '') + extras + crown;
      addStyle('pq-skin-dark', darkCss());
      addStyle('pq-skin', base);
      lsSet(LS_SKIN_LAST, { id: key, vars, base, cls: cls.join(' ') });
      fxWait();
      return;
    }
    const acc = k.accent, link = k.link || `color-mix(in srgb,${acc} 72%,#000)`;
    const light = `
      .layout-header{background:${k.bg} !important;box-shadow:inset 0 -3px 0 ${k.line || acc} !important}
      .btn-primary,.btn-primary:hover,.btn-primary:focus{background:${acc} !important;border-color:${acc} !important${k.onAcc ? `;color:${k.onAcc} !important` : ''}}
      .card{border-top:2px solid ${acc} !important}
      ${k.tint ? `.menu a.active,.menu button.active{color:${link} !important}.layout-content a:not(.btn){color:${link}}` : ''}
      ${k.art ? LIGHT_ART + ART_CSS : ''}${extras}${crown}`;
    addStyle('pq-skin', light);
    lsSet(LS_SKIN_LAST, { id: key, base: light });
    if (k.art) fxWait();
  }


  // crate colors, like CS:GO: blue common → purple → pink → red covert → gold ★
  const RARITY = { midnight: '#4b69ff', forest: '#4b69ff', ocean: '#4b69ff', sakura: '#4b69ff', arctic: '#4b69ff', sunset: '#8847ff', gold: '#8847ff', emerald: '#8847ff',
    aurora: '#d32ce6', lava: '#d32ce6', nebula: '#eb4b4b', neon: '#eb4b4b', crown: '#eb4b4b', carbon: '#eb4b4b', voidescent: '#e4ae39',
    phantom: '#d32ce6', inferno: '#eb4b4b', celestial: '#e4ae39', eclipse: '#e4ae39' };
  for (const [col, ids] of [['#4b69ff', 'mint lavender peach slate lemon coral sand berry denim checkered camo navy mono wine olive'],
    ['#8847ff', 'blueprint amethyst crimson jade copper terminal orchid honey tidal nightshade'], ['#d32ce6', 'retro cyber obsidian sapphire rosegold starlight twilight plasma koi hanami'],
    ['#eb4b4b', 'synthwave coderain stormcell toxic bloodmoon frostbite hologram circuit abyss'], ['#e4ae39', 'supernova singularity dragonfire milkyway borealis diamond'], ['#e4ae39', 'blackhole phoenix kraken corona wormhole northcrown leviathan timerift'], ['#eb4b4b', 'thunderdome lavalamp glitch radioactive neontokyo warpdrive magmacore blizzard statictv lasergrid seavent meteor'], ['#d32ce6', 'vaporwave bubblegum cherrycola jellyfish opal lotus cottoncandy flamingo stainedglass prism'], ['#8847ff', 'grapesoda ultraviolet wizard midnightoil plum galaxydust velvet indigo'], ['#4b69ff', 'sky cement pistachio butter clay ice bone steel graphite moss rust cocoa']]) ids.split(' ').forEach((x) => { RARITY[x] = col; });
  const swOf = (id) => { const k = SKIN_LOOK[id]; return (k && (k.sw || k.bg)) || '#334155'; }; // the little preview of a skin
  // ---------- newer version on GitHub? Tampermonkey only checks about once a day, so tell the person ----------
  const verNum = (v) => String(v || '0').split('.').map((x) => +x || 0);
  const newer = (a, b) => { const x = verNum(a), y = verNum(b); for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); } return false; };
  async function updateCheck() {
    const c = lsGet('pqsuite_update_v1', null);
    let latest = c && Date.now() - c.at < 30 * 60000 ? c.v : null;
    if (!latest) {
      try {
        const head = await (await fetch(`${RAW}${SCRIPT_FILE}?t=${Math.floor(Date.now() / 600000)}`, { credentials: 'omit', headers: { Range: 'bytes=0-600' } })).text();
        latest = (head.match(/@version\s+([\d.]+)/) || [])[1];
        if (latest) lsSet('pqsuite_update_v1', { at: Date.now(), v: latest });
      } catch (_) { return; }
    }
    if (!latest || !newer(latest, SUITE_VERSION)) return;
    updLatest = latest;
    updIcon();
    if (!updTimer) updTimer = setInterval(updIcon, 1500); // Picqer can redraw its header: put it back
  }
  // newer version: a small download icon in Picqer's header (hover = "new update", click = update like Shift+R)
  let updLatest = null, updTimer = null;
  function updIcon() {
    if (!updLatest || document.getElementById('pq-upd')) return;
    const nav = document.querySelector('.layout-header-navigation');
    if (!nav) return;
    addStyle('pq-upd-style', `
      #pq-upd{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:32px;min-height:32px;opacity:.5;transition:opacity .15s;cursor:pointer;text-decoration:none !important}
      #pq-upd:hover{opacity:1}
      #pq-upd::after{content:"";position:absolute;top:9px;right:7px;width:6px;height:6px;border-radius:50%;background:#10b981}
      #pq-upd .pq-upd-tip{position:absolute;top:calc(100% + 4px);right:0;white-space:nowrap;font:600 11.5px system-ui,sans-serif;background:#111827;color:#fff;padding:5px 9px;border-radius:7px;box-shadow:0 6px 18px rgba(0,0,0,.25);opacity:0;pointer-events:none;transform:translateY(-3px);transition:opacity .15s,transform .15s;z-index:2147483001}
      #pq-upd:hover .pq-upd-tip{opacity:1;transform:none}
    `);
    const a = document.createElement('a');
    a.id = 'pq-upd';
    a.href = '#';
    a.setAttribute('aria-label', `New update ${updLatest}`);
    a.innerHTML = `<i class="far fa-download"></i><span class="pq-upd-tip">New update · ${escHtml(updLatest)} · click to update</span>`;
    a.addEventListener('click', (e) => { e.preventDefault(); hardUpdate(); });
    const before = document.getElementById('pq-hb') || nav.querySelector('.layout-header-account');
    if (before && before.parentNode) before.parentNode.insertBefore(a, before); else nav.appendChild(a);
  }

  function leaderboard() {
    const C = CFG.leaderboard || {};
    const WIN = Math.max(1, +C.windowMin || 15) * 60000;
    const POLL = 30000; // your rank bottom right: fresh every 30 s (the middle stop works every 15 s)
    const URL_ = norm(String(C.url || '')).replace(/\/+$/, '');
    const LS_DATA = 'pqsuite_lb_v3', LS_LOCK = 'pqsuite_lb_lock_v1', LS_USERS = 'pqsuite_lb_users_v1';
    const TAB = Math.random().toString(36).slice(2);
    const ME_ID = String(ME.id || '');
    const proxies = new Set([...((CFG.zaplog && CFG.zaplog.proxyIds) || []).map(String), '16983']); // 16983 = a machine, never on a board
    const low = (x) => norm(String(x == null ? '' : x)).toLowerCase();
    const pad = (n) => String(n).padStart(2, '0');
    const stamp = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
    const fmt = (x) => (Math.round((+x || 0) * 10) / 10).toLocaleString('nl-NL');
    const int = (x) => Math.floor(+x || 0).toLocaleString('nl-NL');
    let wh = null, data = lsGet(LS_DATA, null), shown = null, prevRank = null, listOpen = false, prof = null;

    async function api(path) {
      for (let i = 0; i < 4; i++) {
        const r = await fetch('/api/v1' + path, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
        if (r.status === 429) { await new Promise((ok) => setTimeout(ok, 3000 * (i + 1))); continue; }
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      }
      throw new Error('Picqer says too many requests');
    }
    async function warehouse() {
      const W = norm(String(C.warehouse == null ? '' : C.warehouse));
      if (!W || wh) return wh;
      const c = lsGet('pqsuite_warehouses_v1', null); // warehouses barely change: once a day per PC
      const list = c && Date.now() - c.at < 86400000 ? c.list : (await api('/warehouses')) || [];
      if (!c || c.list !== list) lsSet('pqsuite_warehouses_v1', { at: Date.now(), list: list.map((w) => ({ idwarehouse: w.idwarehouse, name: w.name })) });
      const hit = list.find((w) => String(w.idwarehouse) === W) || list.find((w) => low(w.name) === low(W)) || list.find((w) => low(w.name).includes(low(W)));
      wh = hit ? { id: +hit.idwarehouse, name: norm(hit.name) } : { id: null, name: '' };
      return wh;
    }
    // user names: one load per PC per day, shared by every tab. Old names are used right away while it refreshes in the background.
    // (before: every widget + every tab loaded all /users pages at the same time when the cache ran out → Picqer slowed down)
    let namesP = null;
    function names() {
      const c = lsGet(LS_USERS, null);
      const fresh = c && c.map && Date.now() - c.at < 24 * 3600000;
      if (fresh) return Promise.resolve(c.map);
      const lock = lsGet('pqsuite_users_lock', 0);
      const busy = Date.now() - (+lock || 0) < 3 * 60000; // another tab is already loading them
      if (!namesP && !busy) {
        lsSet('pqsuite_users_lock', Date.now());
        namesP = (async () => {
          const map = {};
          for (let off = 0; off < 2000; off += 100) {
            const page = await api(`/users?offset=${off}`);
            (page || []).forEach((u) => { map[u.iduser] = [u.firstname, u.lastname].filter(Boolean).join(' ') || u.username || `#${u.iduser}`; });
            if (!page || page.length < 100) break;
          }
          lsSet(LS_USERS, { at: Date.now(), map });
          return map;
        })().finally(() => { namesP = null; lsSet('pqsuite_users_lock', 0); });
      }
      if (c && c.map) { if (namesP) namesP.catch(() => {}); return Promise.resolve(c.map); } // stale is fine, don't wait
      if (namesP) return namesP;
      // another tab is loading and we have nothing yet: wait for its result (max ~20 s)
      return new Promise((ok) => { let n = 0; const t = setInterval(() => { const d = lsGet(LS_USERS, null); if ((d && d.map) || ++n > 20) { clearInterval(t); ok((d && d.map) || {}); } }, 1000); });
    }
    function scoreRows(rows) {
      const by = new Map();
      for (const p of rows) {
        if (p.closed_by_iduser == null) continue;
        const prods = (p.products || []).filter((x) => !x.has_parts);
        const codes = new Set(prods.map((x) => x.productcode));
        if (!codes.size) continue;
        const units = prods.reduce((a, x) => a + Math.max(1, +x.amount || 1), 0);
        const r = by.get(String(p.closed_by_iduser)) || { id: String(p.closed_by_iduser), picklists: 0, multis: 0, singles: 0, points: 0 };
        r.picklists++;
        if (codes.size >= 2) r.multis++; else r.singles++;
        r.points = Math.round((r.points + (codes.size >= 2 ? 2 + 0.4 * units : 1.334 + 0.1 * (units - 1))) * 1000) / 1000; // same norm as the worker (without the shop bonus)
        by.set(r.id, r);
      }
      return [...by.values()];
    }

    async function poll() {
      const lock = lsGet(LS_LOCK, null);
      if (lock && lock.tab !== TAB && Date.now() - lock.ts < POLL * 1.6) return; // another tab on this PC does it
      lsSet(LS_LOCK, { tab: TAB, ts: Date.now() });
      try {
        let people = null, whName = '', via = '', king = null, pickPeople = null, goal = null, whsIn = null, mainId = '', tqIn = null;
        if (URL_) {
          try {
            const r = await fetch(`${URL_}/leaderboard`, { credentials: 'omit', cache: 'no-store' });
            const j = await r.json();
            if (!r.ok || !j.people) throw new Error(j.err || `HTTP ${r.status}`);
            people = j.people; whName = j.wh || ''; king = j.king || null; via = 'middle stop'; feedCheck(j.feed); eventCheck(j.event); tqIn = j.teamq || null; pickPeople = j.picks && (j.picks.all || j.picks.people); goal = j.goal || null;
            whsIn = Array.isArray(j.whs) && j.whs.length > 1 ? j.whs : null; mainId = String(j.main || (goal && goal.wh) || '');
            if (j.flags && JSON.stringify(j.flags) !== JSON.stringify(lsGet(LS_FLAGS, null))) { lsSet(LS_FLAGS, j.flags); window.dispatchEvent(new Event('pq-flags')); }
          } catch (e) { console.info('[leaderboard] middle stop:', e.message, '· asking Picqer myself'); }
        }
        if (!people) {
          const w = await warehouse();
          whName = w && w.name;
          const rows = [];
          for (let off = 0; off < 3000; off += 100) {
            const page = await api(`/picklists?status=closed&closed_after=${encodeURIComponent(stamp(Date.now() - WIN))}${w && w.id ? `&idwarehouse=${w.id}` : ''}&offset=${off}`);
            rows.push(...(page || []));
            if (!page || page.length < 100) break;
          }
          people = scoreRows(rows);
        }
        const map = await names().catch(() => ({}));
        const rows = (arr) => (arr || []).filter((r) => !proxies.has(String(r.id)))
          .map((r) => ({ ...r, id: String(r.id), name: map[r.id] || `#${r.id}`, n: r.picklists }))
          .sort((a, b) => b.points - a.points || b.n - a.n);
        const list = rows(people);
        // 2+ warehouses: a board + king each (Bunsenstraat, Barnsteen…)
        const whs = whsIn ? whsIn.map((w) => ({ id: String(w.id), name: norm(w.name || ''), list: rows(w.people), king: w.king || null })) : null;
        const plist = (pickPeople || []).filter((r) => !proxies.has(String(r.id))).map((r) => ({ ...r, id: String(r.id), name: map[r.id] || `#${r.id}`, wh: r.wh != null ? String(r.wh) : '' }));
        data = { at: Date.now(), wh: norm(whName || ''), list, king, via: via || 'Picqer', err: '', picks: plist, goal, whs, main: mainId, teamq: tqIn };
        teamqCheck(tqIn);
        idleCheck(plist);
      } catch (e) {
        data = { ...(data || { list: [] }), at: Date.now(), err: e.message };
      }
      lsSet(LS_DATA, data);
      lsSet(LS_LOCK, { tab: TAB, ts: Date.now() });
      render();
    }

    // colors: only what they really did in the last 15 min
    const per15 = (pts) => pts * 900000 / WIN;
    const tierOf = (p) => (p >= 69 ? 'blue' : p >= 60 ? 'dgreen' : p >= 44 ? 'green' : p >= 35 ? 'orange' : 'red');
    // pickers: live from the open batches (what is collected), checked every minute by the middle stop
    //  colors = pick points in the last 15 min · only people who collected something in the last hour count as picking
    const pickTier = (m) => (m >= 75 ? 'blue' : m >= 60 ? 'turq' : m >= 45 ? 'dgreen' : m >= 30 ? 'green' : m >= 18 ? 'orange' : 'red');
    const picking = (r) => r.live && r.live.idleMin != null && r.live.idleMin < 60;
    const idleTxt = (r) => (!r.live || r.live.idleMin == null ? '' : r.live.idleMin < 2 ? 'picking now' : `idle ${r.live.idleMin} min`);
    const idleCls = (r) => (!r.live || r.live.idleMin == null || r.live.idleMin < 5 ? '' : r.live.idleMin < 10 ? 'pk-idle' : 'pk-idle bad');
    function pickSort(list) {
      const act = list.filter(picking).sort((a, b) => b.live.m15 - a.live.m15 || a.live.idleMin - b.live.idleMin);
      let rank = 0, prev = null;
      return act.map((r, i) => { if (prev === null || r.live.m15 !== prev) rank = i + 1; prev = r.live.m15; return { ...r, rank, tier: pickTier(r.live.m15) }; });
    }
    // ---------- warehouses (Bunsenstraat, Barnsteen…): a board + king each. One warehouse = no switch anywhere ----------
    const LS_WH = 'pqsuite_lb_wh_v1';
    const whsOf = () => (data && data.whs && data.whs.length > 1 ? data.whs : [{ id: '', name: (data && data.wh) || '', list: (data && data.list) || [], king: (data && data.king) || null }]);
    const multiWh = () => whsOf().length > 1;
    const whById = (id) => whsOf().find((w) => w.id === String(id)) || whsOf()[0];
    const mainWh = () => String((data && data.main) || whsOf()[0].id);
    const whShort = (w) => String((w && w.name) || '').split(/\s+/)[0] || '#' + ((w && w.id) || '');
    // where I work right now: the board I'm on (most points), else where I picked last (null = not working)
    function myWh() {
      if (!multiWh()) return whsOf()[0].id;
      let best = null;
      for (const w of whsOf()) { const r = w.list.find((x) => x.id === ME_ID); if (r && (!best || r.points > best.p)) best = { id: w.id, p: r.points }; }
      if (best) return best.id;
      const pr = ((data && data.picks) || []).find((x) => x.id === ME_ID && x.wh && x.live && x.live.idleMin != null && x.live.idleMin < 60);
      return pr ? pr.wh : null;
    }
    // my warehouse from the settings (Shift+8 → Leaderboard → My warehouse)
    function setWh() {
      const k = low(C.warehouse || '');
      if (!k) return null;
      const ws = whsOf(), hit = ws.find((w) => w.id === k) || ws.find((w) => low(w.name) === k) || ws.find((w) => low(w.name).includes(k));
      return hit ? hit.id : null;
    }
    const homeWh = () => myWh() || setWh() || mainWh();
    // which warehouse the lists show: picked by hand (this PC, 12 h) → where I work → my warehouse setting
    let tvWh = null; // TV link with a warehouse (#pickers=<id>): that one while the TV dashboard is open
    function viewWh() {
      if (!multiWh()) return whsOf()[0].id;
      if (tvWh && whsOf().find((w) => w.id === tvWh)) return tvWh;
      const v = lsGet(LS_WH, null);
      if (v && v.id && Date.now() - v.at < 12 * 3600000 && whsOf().find((w) => w.id === v.id)) return v.id;
      return homeWh();
    }
    const setView = (id) => lsSet(LS_WH, { id: String(id), at: Date.now() });
    const picksIn = (list, id) => (!multiWh() ? list : list.filter((r) => (r.wh || mainWh()) === String(id)));
    const pickRanked = (id) => pickSort(picksIn((data && data.picks) || [], id == null ? viewWh() : id));
    function ranked(id) {
      const w = whById(id == null ? viewWh() : id);
      const list = w.list || [];
      const kingId = w.king ? String(w.king.id) : (data && data.via !== 'middle stop' && list[0] && per15(list[0].points) >= 21 ? list[0].id : null);
      let rank = 0, prev = null;
      return list.map((r, i) => {
        if (!prev || r.points !== prev.points) rank = i + 1;
        prev = r;
        const king = r.id === kingId;
        return { ...r, rank, king, kingMin: king && w.king ? w.king.min : null, tier: king ? 'gold' : tierOf(per15(r.points)) };
      });
    }
    // the switch above a list: Bunsenstraat 12 · Barnsteen 5 (how many on that board) · all = an "All" button first
    function whSwitch({ count = null, cur = viewWh(), all = false } = {}) {
      if (!multiWh()) return '';
      const btn = (id, label, n) => `<button data-whv="${escHtml(id)}" class="${cur === id ? 'on' : ''}">${escHtml(label)}${n != null ? `<small>${n}</small>` : ''}</button>`;
      return `<div class="lb-tabs lb-wh">${all ? btn('', 'All', null) : ''}${whsOf().map((w) => btn(w.id, w.name || whShort(w), count ? count(w) : null)).join('')}</div>`;
    }

    const theme = () => {
      if (document.documentElement.classList.contains('pq-dark')) return 'dark';
      const t = low(C.theme || 'auto');
      if (t === 'light' || t === 'dark') return t;
      try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (_) { return 'light'; }
    };
    addStyle('pq-lb-style', `
      .pq-lbx{--bg:#fff;--fg:#0f172a;--mut:#64748b;--line:#e2e8f0;--soft:#f8fafc;--hi:#eef2ff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:var(--fg)}
      .pq-lbx.dark{--bg:#111827;--fg:#f1f5f9;--mut:#94a3b8;--line:#1f2937;--soft:#0b1220;--hi:#1e293b}
      .pq-lbx .t-gold{--c:#d4a017} .pq-lbx .t-blue{--c:#3b82f6} .pq-lbx .t-turq{--c:#14b8a6} .pq-lbx .t-dgreen{--c:#059669}
      .pq-lbx .t-green{--c:#22c55e} .pq-lbx .t-orange{--c:#f97316} .pq-lbx .t-red{--c:#ef4444} .pq-lbx .t-none{--c:#94a3b8}
      #pq-lb{position:fixed;right:16px;bottom:16px;z-index:2147483000;cursor:pointer;user-select:none}
      #pq-lb .lb-card{display:flex;align-items:center;gap:12px;min-width:190px;padding:10px 14px 10px 12px;border-radius:12px;background:var(--bg);
        border:1px solid var(--line);border-left:4px solid var(--c);box-shadow:0 6px 20px rgba(15,23,42,.12);transition:transform .15s ease,box-shadow .15s ease}
      #pq-lb:hover .lb-card{transform:translateY(-2px);box-shadow:0 10px 26px rgba(15,23,42,.18)}
      #pq-lb .lb-rank{font:800 22px/1 system-ui,sans-serif;color:var(--c);min-width:34px;text-align:center}
      #pq-lb .lb-main{display:flex;flex-direction:column;gap:2px}
      #pq-lb .lb-pts{font:700 15px/1.2 system-ui,sans-serif}
      #pq-lb .lb-pts small{font-weight:500;color:var(--mut);font-size:12px}
      #pq-lb .lb-sub{font:500 11.5px/1.2 system-ui,sans-serif;color:var(--mut)}
      #pq-lb .lb-king{color:#b8860b;font-weight:700}
      #pq-lb.flash .lb-card{animation:lbFlash 1.2s ease}
      @keyframes lbFlash{0%{transform:translateY(6px);opacity:.4}40%{transform:none;opacity:1}}
      .pq-lb-ov{position:fixed;inset:0;z-index:2147483002;background:rgba(15,23,42,.38);display:flex;align-items:center;justify-content:center;padding:16px}
      .pq-lb-ov .lb-panel{width:min(560px,100%);max-height:calc(100vh - 48px);overflow:auto;background:var(--bg);border-radius:14px;border:1px solid var(--line);box-shadow:0 24px 60px rgba(0,0,0,.25);padding:18px 20px}
      .pq-lb-ov h2{margin:0;font:700 18px system-ui,sans-serif;display:flex;align-items:center;justify-content:space-between}
      .pq-lb-ov .lb-gear{border:1px solid var(--line);background:var(--soft);color:var(--mut);border-radius:8px;width:30px;height:30px;font-size:15px;cursor:pointer}
      .pq-lb-ov .lb-gear:hover{color:var(--fg)}
      .pq-lb-ov .lb-row.click{cursor:pointer;transition:background .12s}
      .pq-lb-ov .lb-row.click:hover{background:var(--hi)}
      .pq-lb-ov .lb-btn{font:600 11px system-ui,sans-serif;padding:2px 8px;border:1px solid rgba(127,127,127,.35);border-radius:6px;background:none;color:inherit;cursor:pointer}
      .pq-lb-ov .pk-t{width:100%;border-collapse:collapse;font-size:12px;margin-top:6px} .pq-lb-ov .pk-t th{text-align:left;opacity:.65;font-weight:600;padding:4px 6px;border-bottom:1px solid rgba(127,127,127,.25)}
      .pq-lb-ov .pk-t td{padding:4px 6px;border-bottom:1px solid rgba(127,127,127,.12);font-variant-numeric:tabular-nums} .pq-lb-ov .pk-t a{color:#6366f1;font-weight:700;text-decoration:none}
      .pq-lb-ov .pk-t tr.pk-ok td:nth-child(4){color:#16a34a;font-weight:700} .pq-lb-ov .pk-t tr.pk-mid td:nth-child(4){color:#d97706;font-weight:700} .pq-lb-ov .pk-t tr.pk-bad td:nth-child(4){color:#dc2626;font-weight:700}
      .pq-lb-ov .pk-t tr.pk-bd td{opacity:.85;font-size:12px;background:rgba(127,127,127,.07)}
      .pq-lb-ov .lb-back{border:1px solid var(--line);background:var(--soft);color:var(--fg);font:600 12px system-ui;padding:5px 10px;border-radius:7px;cursor:pointer;margin:10px 0 6px}
      .pq-lb-ov .lb-who{font:700 17px system-ui;margin:4px 0 0}
      .pq-lb-ov .lb-tabs{display:flex;gap:4px;margin:10px 0 2px;padding:3px;background:var(--soft);border:1px solid var(--line);border-radius:9px;width:max-content}
      .pq-lb-ov .lb-tabs button{border:0;background:none;color:var(--mut);font:600 12.5px system-ui;padding:5px 12px;border-radius:7px;cursor:pointer}
      .pq-lb-ov .lb-tabs button.on{background:var(--bg);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.12)}
      .pq-lb-ov .lb-meta{color:var(--mut);font-size:12px;margin:2px 0 14px}
      .pq-lb-ov .lb-wh{margin:10px 0 8px}
      .pq-lb-ov .lb-wh button small{margin-left:6px;font-weight:700;opacity:.65}
      .pq-lb-ov .lb-row{display:grid;grid-template-columns:36px 1fr auto;align-items:center;gap:10px;padding:9px 10px;border-radius:9px;border-left:3px solid var(--c)}
      .pq-lb-ov .lb-row+.lb-row{margin-top:4px}
      .pq-lb-ov .lb-row.me{background:var(--hi)}
      .pq-lb-ov .lb-row .r{font:700 15px system-ui;color:var(--c);text-align:center}
      .pq-lb-ov .lb-row .nm{font:600 14px system-ui;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .pq-lb-ov .lb-row .nm small{display:block;color:var(--mut);font-weight:500;font-size:11.5px}
      .pq-lb-ov .lb-row .v{font:700 15px system-ui;text-align:right}
      .pq-lb-ov .lb-row .v small{display:block;font:500 11px system-ui;color:var(--mut)}
      .pq-lb-ov .lb-empty{color:var(--mut);padding:18px 0;text-align:center}
      .pq-lb-ov .lb-legend{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px;color:var(--mut);font-size:11px}
      .pq-lb-ov .lb-legend i{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--c);margin-right:4px}
      .pq-lb-ov .pf-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
      .pq-lb-ov .pf-bal{text-align:right}
      .pq-lb-ov .pf-bal b{display:block;font:800 22px system-ui}
      .pq-lb-ov .pf-bal span{color:var(--mut);font-size:11px}
      .pq-lb-ov .pf-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:14px 0}
      .pq-lb-ov .pf-tile{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:9px 10px}
      .pq-lb-ov .pf-tile b{display:block;font:700 18px system-ui}
      .pq-lb-ov .pf-tile span{color:var(--mut);font-size:11px}
      .pq-lb-ov h3{font:700 13px system-ui;margin:16px 0 8px}
      .pq-lb-ov .pf-week{display:flex;align-items:flex-end;gap:6px;height:64px}
      .pq-lb-ov .pf-week div{flex:1;max-width:44px;display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;color:var(--mut)}
      .pq-lb-ov .pf-week i{display:block;width:100%;background:#6366f1;border-radius:4px 4px 0 0;min-height:2px}
      .pq-lb-ov .pf-shop{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
      .pq-lb-ov .pf-skin{border:1px solid var(--line);border-radius:10px;overflow:hidden;background:var(--bg)}
      .pq-lb-ov .pf-skin.on{outline:2px solid #6366f1}
      .pq-lb-ov .pf-sw{height:34px}
      .pq-lb-ov .pf-skin div.pf-in{padding:7px 8px}
      .pq-lb-ov .pf-skin b{font:600 12.5px system-ui;display:block}
      .pq-lb-ov .pf-skin span{color:var(--mut);font-size:11px}
      .pq-lb-ov .pf-skin button{margin-top:6px;width:100%;padding:5px 0;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:600 12px system-ui;cursor:pointer}
      .pq-lb-ov .pf-skin button.buy{background:#6366f1;border-color:#6366f1;color:#fff}
      .pq-lb-ov .pf-skin button:disabled{opacity:.45;cursor:default}
      .pq-lb-ov .pf-lim{color:#e11d48;font-weight:700}
      #pq-pf-ov.sh .sh-panel{width:min(1080px,100%);padding:18px 22px}
      .sh .sh-top{display:flex;align-items:center;gap:16px;padding-bottom:12px;border-bottom:1px solid var(--line)}
      .sh .sh-top > div:first-child{flex:1;min-width:0}
      .sh .sh-top .lb-tabs{margin:0}
      .sh .sh-coins{text-align:right;padding:6px 12px;border-radius:10px;background:var(--soft);border:1px solid var(--line)}
      .sh .sh-coins b{display:block;font:800 20px system-ui;line-height:1.1}
      .sh .sh-coins span{color:var(--mut);font-size:11px}
      .sh .sh-x{border:0;background:none;color:var(--mut);font-size:18px;cursor:pointer;padding:4px 6px}
      .sh .sh-note{margin-top:10px;padding:8px 12px;border-radius:8px;background:var(--hi);font-size:12.5px}
      .sh .sh-body{display:grid;grid-template-columns:1fr 400px;gap:20px}
      .sh .sh-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
      .sh .sh-skin{position:relative;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:var(--bg);display:flex;flex-direction:column}
      .sh .sh-skin::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--r)}
      .sh .sh-skin.on{outline:2px solid #6366f1}
      .sh .sh-sw{height:62px;display:flex;align-items:flex-end;justify-content:flex-end;padding:6px}
      .sh .sh-sw span{font:700 10.5px system-ui;color:#fff;background:rgba(0,0,0,.45);padding:2px 7px;border-radius:999px}
      .sh .sh-in{padding:8px 10px 4px}
      .sh .sh-in b{display:block;font:700 13.5px system-ui}
      .sh .sh-in small{color:var(--mut);font-size:11px}
      .sh .sh-skin button{margin:6px 10px 12px;padding:6px 0;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:700 12.5px system-ui;cursor:pointer}
      .sh .sh-skin button.buy::before{content:"🪙 "}
      .sh button.buy{background:#6366f1;border-color:#6366f1;color:#fff}
      .sh button.wear{background:#10b981;border-color:#10b981;color:#fff}
      .sh button:disabled{opacity:.45;cursor:default}
      .sh .sh-ltd{position:absolute;top:6px;left:6px;z-index:1;font-style:normal;font:800 9.5px system-ui;letter-spacing:.05em;color:#1c1400;background:linear-gradient(90deg,#fbbf24,#e4ae39);padding:2px 7px;border-radius:999px;box-shadow:0 0 12px rgba(228,174,57,.6)}
      .sh .sh-fine{display:block;color:var(--mut);font-size:11px;margin-top:10px}
      .sh .sh-crate{border-radius:14px;padding:14px;background:#0b0b12;color:#e2e8f0;border:1px solid #20202c;box-shadow:inset 0 0 50px rgba(99,102,241,.08)}
      .sh .sh-crate.jackpot{box-shadow:0 0 0 1px #e4ae39,0 0 30px rgba(228,174,57,.35),inset 0 0 50px rgba(228,174,57,.12)}
      .sh .sh-ct{display:flex;align-items:center;gap:10px}
      .sh .sh-ct b{display:block;font:700 14px system-ui;color:#fff}
      .sh .sh-ct small{color:#94a3b8;font-size:11.5px}
      .sh .sh-box{font-size:26px;width:44px;height:44px;display:grid;place-items:center;border-radius:10px;background:linear-gradient(135deg,#312e81,#831843)}
      .sh .sh-crate.spin .sh-box{animation:shShake .5s ease-in-out infinite}
      @keyframes shShake{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}
      .sh .cr-win{position:relative;margin:12px 0 10px;height:128px;overflow:hidden;border-radius:10px;background:#05050a;border:1px solid #1d1d28;box-shadow:inset 0 0 30px rgba(0,0,0,.9)}
      .sh .cr-win::before,.sh .cr-win::after{content:"";position:absolute;top:0;bottom:0;width:50px;z-index:2;pointer-events:none}
      .sh .cr-win::before{left:0;background:linear-gradient(90deg,#05050a,transparent)}
      .sh .cr-win::after{right:0;background:linear-gradient(-90deg,#05050a,transparent)}
      .sh .cr-strip{position:absolute;left:0;top:12px;display:flex;will-change:transform}
      .sh .cr-strip.go{transition:transform 7s cubic-bezier(.1,.66,.08,1)}
      .sh .cr-it{width:104px;height:102px;margin-right:8px;flex:none;border-radius:9px;background:#13131c;border-bottom:4px solid var(--r);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;box-shadow:inset 0 -26px 34px -26px var(--r)}
      .sh .cr-sw{width:78px;height:40px;border-radius:7px;border:1px solid rgba(255,255,255,.12)}
      .sh .cr-it b{color:#f1f5f9;font:700 11.5px system-ui}
      .sh .cr-it.won{outline:2px solid var(--r);box-shadow:0 0 24px var(--r),inset 0 -26px 34px -26px var(--r)}
      .sh .cr-mark{position:absolute;left:50%;top:0;bottom:0;width:2px;margin-left:-1px;z-index:3;background:#fbbf24;box-shadow:0 0 10px #fbbf24}
      .sh .cr-mark::before,.sh .cr-mark::after{content:"";position:absolute;left:-6px;border:7px solid transparent}
      .sh .cr-mark::before{top:0;border-top-color:#fbbf24}
      .sh .cr-mark::after{bottom:0;border-bottom-color:#fbbf24}
      .sh .cr-res{text-align:center;min-height:20px;font:500 13.5px system-ui;color:#e2e8f0}
      .sh .cr-jp{color:#fbbf24;font-size:15px;letter-spacing:.04em}
      .sh .cr-btns{display:flex;gap:8px;justify-content:center;margin:10px 0 4px;min-height:36px}
      .sh .cr-btns button{padding:9px 16px;border-radius:9px;border:1px solid #2a2a38;font:800 13px system-ui;cursor:pointer}
      .sh .cr-btns button.buy{background:linear-gradient(90deg,#6366f1,#a855f7);border:0;box-shadow:0 6px 20px rgba(139,92,246,.35)}
      .sh .sh-odds{display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;margin-top:10px;font-size:11.5px;color:#cbd5e1}
      .sh .sh-odds div{display:flex;align-items:center;gap:6px}
      .sh .sh-odds i{width:8px;height:8px;border-radius:2px;background:var(--r);flex:none}
      .sh .sh-odds span{margin-left:auto;color:#94a3b8}
      .sh .sh-crate .sh-fine{color:#64748b}
      @media (max-width:860px){.sh .sh-body{grid-template-columns:1fr}.sh .sh-top{flex-wrap:wrap}}
      .pq-lb-ov .pf-note{color:var(--mut);font-size:11.5px;margin-top:10px}
      @media (max-width:560px){.pq-lb-ov .pf-tiles,.pq-lb-ov .pf-shop{grid-template-columns:repeat(2,1fr)}}
    `);

    const box = document.createElement('div');
    box.id = 'pq-lb';
    box.className = 'pq-lbx';
    box.title = 'Leaderboard · click for everyone (Ctrl+Alt+L) · 🪙 at the top = inventory, stats, shop';
    box.addEventListener('click', () => (box.dataset.mode === 'pick' ? openPk(false) : showList()));
    if (C.widget !== false) document.body.appendChild(box);

    // ---------- shift goal: thin bar under Picqer's header (only when Ahmad set a goal, Shift+9) ----------
    function goalBar() {
      const g = data && data.goal;
      let bar = document.getElementById('pq-goal');
      if (!g || !g.target) { bar?.remove(); return; }
      if (multiWh() && g.wh && homeWh() !== String(g.wh)) { bar?.remove(); return; } // the goal is about another warehouse than where you work
      addStyle('pq-goal-style', `
        #pq-goal{min-height:18px;box-sizing:border-box;min-width:0;max-width:100%;display:flex;flex-wrap:wrap;align-items:center;gap:2px 10px;padding:1px 24px;line-height:16px;background:#fff;border-bottom:1px solid #e2e8f0;font:500 11px system-ui,sans-serif;color:#0f172a;position:sticky;top:var(--pq-hh,52px);z-index:5}
        #pq-goal b.t{font-weight:700;white-space:nowrap}
        #pq-goal .gb{flex:1;height:4px;border-radius:999px;background:#e2e8f0;position:relative;overflow:hidden;min-width:80px}
        #pq-goal .gb i{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:#4f46e5;transition:width .6s}
        #pq-goal .gb.ok i{background:#10b981} #pq-goal .gb.bad i{background:#f43f5e}
        #pq-goal .gb em{position:absolute;top:0;bottom:0;width:2px;background:#0f172a;opacity:.35}
        #pq-goal span{white-space:nowrap;font-variant-numeric:tabular-nums}
        #pq-goal .up{color:#059669;font-weight:600} #pq-goal .dn{color:#e11d48;font-weight:600} #pq-goal .mut{color:#64748b}
        html.pq-dark #pq-goal{background:var(--th-bg,#0f1117);border-color:rgba(255,255,255,.08);color:#e2e8f0}
        html.pq-dark #pq-goal .gb{background:rgba(255,255,255,.1)} html.pq-dark #pq-goal .gb em{background:#fff}
        html.pq-dark #pq-goal .mut{color:#94a3b8}
        @media (max-width:700px){#pq-goal .mut{display:none}}
      `);
      // plan: at `from` there were `start` open (e.g. 700 at 18:00), at `to` max `target` (e.g. 200 at 23:00) → a straight line in between
      const now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
      const hm = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
      const a = hm(g.from || '18:00'), z = hm(g.to || '23:00'), target = g.target, open = g.open, start = g.start;
      const fromTxt = g.from || '18:00', toTxt = g.to || '23:00';
      const ss = g.samples || [];
      const recent = ss.filter((x) => Date.now() - x.at < 70 * 60000);
      const rate = recent.length >= 2 ? ((recent[0].n - recent[recent.length - 1].n) / Math.max(10, (recent[recent.length - 1].at - recent[0].at) / 60000)) * 60 : null; // + = going down
      const rTxt = (r) => `${r >= 0 ? '−' : '+'}${int(Math.abs(Math.round(r)))}/h`;
      const planned = start != null && mins >= a ? Math.round(start - (start - target) * Math.min(1, (mins - a) / Math.max(1, z - a))) : null; // where it should be now
      const pct = open == null || start == null ? 0 : Math.min(100, Math.max(0, ((start - open) / Math.max(1, start - target)) * 100));
      const mark = planned == null || start == null ? null : Math.min(100, Math.max(0, ((start - planned) / Math.max(1, start - target)) * 100));
      const proj = open != null && rate != null && mins < z ? Math.round(open - rate * Math.max(0, (z - mins) / 60)) : null;
      let state = '';
      if (open != null && open <= target) state = '<span class="up">goal hit ✓</span>';
      else if (mins < a) state = `<span class="mut">starts ${escHtml(fromTxt)}</span>`;
      else if (planned != null && open != null) state = open <= planned ? `<span class="up">${int(planned - open)} ahead</span>` : `<span class="dn">${int(open - planned)} behind</span>`;
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'pq-goal';
      }
      // body is a css grid (header / nav + content): a loose child there blows up the nav column → put it on top of the content
      const host = document.querySelector('.layout-content');
      if (host && bar.parentNode !== host) { const hh = document.querySelector('.layout-header'); if (hh) bar.style.setProperty('--pq-hh', hh.offsetHeight + 'px'); host.prepend(bar); }
      else if (!host && !bar.parentNode) document.body.prepend(bar);
      bar.title = ss.length ? ss.slice(-12).map((x) => `${new Date(x.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}  ${x.n} open`).join('\n') : 'counting the open picklists… (every 3 min)';
      const info = [
        start != null ? `start: ${int(start)} open at ${fromTxt}` : `start: counting at ${fromTxt}`,
        `goal: max ${int(target)} open at ${toTxt}`,
        planned != null && mins < z ? `should be at ${int(planned)} now` : '',
        rate != null ? `pace: ${rTxt(rate)}` : '',
        proj != null && open > target ? `at this pace ~${int(Math.max(0, proj))} at ${toTxt}` : '',
        'the dark line on the bar = where it should be now',
      ].filter(Boolean).join('\n');
      const behind = planned != null && open != null && open > planned && !(open <= target);
      bar.innerHTML = `<b class="t">Shift goal</b><div class="gb${behind ? ' bad' : planned != null ? ' ok' : ''}"><i style="width:${pct.toFixed(1)}%"></i>${mark != null && mins < z ? `<em style="left:${mark.toFixed(1)}%"></em>` : ''}</div>
        <span><b>${int(target)}</b></span>${helpBtn([open != null ? `now: ${int(open)} open` : 'now: counting…', state.replace(/<[^>]+>/g, ''), info].filter(Boolean).join('\n'))}`;
    }
    function render() {
      safe('goal-bar', goalBar);
      const th = theme();
      box.classList.toggle('dark', th === 'dark');
      const home = homeWh(), atWh = multiWh() ? ` · ${escHtml(whShort(whById(home)))}` : '';
      const pl = pickRanked(home), pme = pl.find((r) => r.id === ME_ID);
      const packMe = ranked(home).find((r) => r.id === ME_ID);
      box.dataset.mode = pme && !packMe ? 'pick' : 'pack'; // pme = only when picking (something collected in the last hour)
      if (C.widget !== false && box.dataset.mode === 'pick') {
        const key = JSON.stringify(['pick', th, pme.tier, pme.rank, pme.live.m15, pme.live.idleMin, pme.live.batch, pl.length, home]);
        if (key !== shown) {
          shown = key;
          const gap = pme.rank > 1 ? pl[0].live.m15 - pme.live.m15 : 0, bt = pme.live.batch;
          box.innerHTML = `<div class="lb-card t-${pme.tier}"><div class="lb-rank">#${pme.rank}</div><div class="lb-main">
            <div class="lb-pts">${fmt(pme.live.m15)} <small>pick pts · 15 min</small></div>
            <div class="lb-sub"><span class="${idleCls(pme)}">${idleTxt(pme)}</span>${bt ? ` · batch ${int(bt.items)}/${int(bt.total)}` : ''} · ${pme.rank === 1 ? `#1 of ${pl.length}` : `${fmt(gap)} behind #1`}${atWh}</div></div></div>`;
          if (prevRank != null && pme.rank !== prevRank) { box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); }
          prevRank = pme.rank;
        }
      } else if (C.widget !== false) {
        const list = ranked(home);
        const me = list.find((r) => r.id === ME_ID);
        const key = JSON.stringify([th, me && me.tier, me && me.rank, me && me.points, me && me.kingMin, list.length, home]);
        if (key !== shown) {
          shown = key;
          const mins = Math.round(WIN / 60000);
          const gap = me && me.rank > 1 ? list[0].points - me.points : 0;
          box.innerHTML = `<div class="lb-card t-${me ? me.tier : 'none'}"><div class="lb-rank">${me ? '#' + me.rank : '–'}</div><div class="lb-main">
            <div class="lb-pts">${me ? fmt(me.points) : 0} <small>pts · ${mins} min</small></div>
            <div class="lb-sub">${me ? (me.king ? `<span class="lb-king">👑 king${me.kingMin != null ? ` · ${me.kingMin} min` : ''}</span>` : `${me.n} closed · ${me.rank === 1 ? `#1 of ${list.length}` : `${fmt(gap)} behind #1`}`) : list.length ? `${list.length} on the board` : 'nobody closed one yet'}${atWh}</div></div></div>`;
          if (me && prevRank != null && me.rank !== prevRank) { box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); }
          prevRank = me ? me.rank : null;
        }
      }
      if (listOpen) showList(true);
      if (pkTab === 'pack') showPk(true);
    }

    function overlay(id) {
      let ov = document.getElementById(id);
      if (!ov) {
        ov = document.createElement('div');
        ov.id = id;
        ov.className = 'pq-lb-ov pq-lbx';
        ov.addEventListener('click', (e) => { if (e.target === ov) close(id); });
        document.body.appendChild(ov);
      }
      ov.classList.toggle('dark', theme() === 'dark');
      return ov;
    }
    function close(id) {
      document.getElementById(id)?.remove();
      if (id === 'pq-lb-ov') listOpen = false;
      if (id === 'pq-pf-ov') { aimUid = null; chatWatch(false); }
      if (id === 'pq-pk-ov') { clearInterval(pkTimer); pkTimer = null; pkTv = false; tvWh = null; if (/^#pickers/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search); }
    }

    const lbGear = () => openToolSettings && openToolSettings({ title: 'Leaderboard', mods: [{ id: 'leaderboard', keys: can('settings') ? null : ['theme', 'widget'] }] });
    // Ctrl+Alt+L: "15 min" = who is fast right now · "Total" = all packing points ever (from the middle stop)
    let listTab = 'now', totQ = '', tot = lsGet('pqsuite_tot_v1', null), totErr = '', totBusy = false, who = null, whoProf = null, whoErr = '', totWh = '';
    async function loadWho(id) {
      who = id; whoProf = null; whoErr = '';
      showList(true);
      try {
        const r = await fetch(`${URL_}/profile?id=${encodeURIComponent(id)}`, { credentials: 'omit', cache: 'no-store' });
        const j = await r.json();
        if (!r.ok || j.err) throw new Error(j.err || `HTTP ${r.status}`);
        if (who === id) whoProf = j;
      } catch (e) { whoErr = e.message; }
      if (listOpen && who === id) showList(true);
    }
    function whoHtml() {
      const p = whoProf, row = ((tot && tot.list) || []).find((x) => x.id === who) || {};
      const nm = escHtml(row.name || `#${who}`);
      const back = '<button class="lb-back" data-lb="back">← Total</button>';
      if (!p) return `${back}<h3 class="lb-who">${nm}</h3><div class="lb-meta">${whoErr ? '⚠ ' + escHtml(whoErr) : 'Loading…'}</div>`;
      const t = p.today || {}, maxW = Math.max(1, ...(p.week || []).map((w) => w.points || 0));
      const tile = (v, l) => `<div class="pf-tile"><b>${v}</b><span>${l}</span></div>`;
      return `${back}<div class="pf-head"><div><h3 class="lb-who">${nm}</h3><div class="lb-meta" style="margin:2px 0 0">${p.king ? `👑 king right now · ${p.king.min} min` : p.rankToday ? `#${p.rankToday} today of ${p.ofToday}` : 'nothing closed today'}${p.skin ? ' · wears ' + escHtml(nameOfSkin(p.skin)) + (p.color ? ' · ' + escHtml(nameOfSkin(p.color)) : '') : ''}</div></div>
        <div class="pf-bal"><b>${int(p.balance)}</b><span>coins now</span></div></div>
        <div class="pf-tiles">
          ${tile(int(p.coins), 'coins earned in total')}${tile(int(p.spent), 'coins spent')}${tile(fmt(p.points), 'packing points in total')}${tile(int(p.picklists), 'closed in total')}
          ${tile((p.kingBest || 0) + ' min', 'longest king at once')}${tile((p.kingTotal || 0) + ' min', 'king in total')}${tile(int(Math.round((p.kingTotal || 0) * 20)), 'coins from king')}${tile((p.owned || []).length, 'skins owned')}
          ${tile(t.n || 0, 'closed today')}${tile(fmt(t.points), 'points today')}${tile(`${t.multis || 0} / ${t.singles || 0}`, 'multi / single today')}${tile((t.kingMin || 0) + ' min', 'king today')}
          ${tile(fmt(p.pickPoints), 'pick points in total')}${tile(int(p.batches), 'batches in total')}${tile(fmt((p.pickToday || {}).points), 'pick points today')}${tile(int((p.pickToday || {}).batches), 'batches today')}
        </div>
        ${msHtml(p.milestones)}
        <h3>Last days</h3>
        <div class="pf-week">${(p.week || []).map((w) => `<div title="${escHtml(w.day)} · ${fmt(w.points)} pts · ${w.n} closed"><i style="height:${Math.round(((w.points || 0) / maxW) * 48)}px"></i>${escHtml(w.day.slice(8, 10))}</div>`).join('')}</div>
        ${(p.owned || []).length ? `<div class="lb-meta" style="margin-top:10px">skins: ${p.owned.map(escHtml).join(', ')}</div>` : ''}`;
    }
    // milestones: a track per kind (picklists closed / batches picked), what you get at each, how far to the next
    function msHtml(M) {
      if (!M) return '';
      const row = (kind, title, icon) => {
        const x = M[kind];
        if (!x || !x.list) return '';
        const next = x.list.find((m) => !m.got);
        const prev = [...x.list].reverse().find((m) => m.got);
        const from = prev ? prev.m : 0, pct = next ? Math.max(0, Math.min(100, ((x.n - from) / (next.m - from)) * 100)) : 100;
        return `<div class="ms-row"><div class="ms-h"><b>${icon} ${title}</b><span>${int(x.n)}${next ? ` · ${int(next.m - x.n)} to ${int(next.m)}` : ' · all done'}</span></div>
          <div class="ms-bar"><i style="width:${pct.toFixed(1)}%"></i></div>
          <div class="ms-list">${x.list.map((m) => `<div class="ms-m${m.got ? ' got' : m === next ? ' nx' : ''}" style="--r:${TIER_COL[m.tier] || '#94a3b8'}" title="${int(m.m)} ${title.toLowerCase()} · +${int(m.coins)} coins + ${escHtml(tierName(m.tier))} crate"><b>${m.m >= 1000 ? `${m.m / 1000}k` : m.m}</b><span>${m.got ? '✓' : `+${int(m.coins)}`}</span><i>${TIER_ICON[m.tier] || '📦'}</i></div>`).join('')}</div></div>`;
      };
      addStyle('pq-ms-st', `.ms-row{margin:6px 0 12px}.ms-h{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:13px}.ms-h span{color:var(--mut,#64748b);font-size:12px}
        .ms-bar{height:6px;border-radius:9px;background:rgba(148,163,184,.25);margin:6px 0 8px;overflow:hidden}.ms-bar i{display:block;height:100%;background:linear-gradient(90deg,#e4ae39,#f5c542);border-radius:9px}
        .ms-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(62px,1fr));gap:6px}
        .ms-m{border:1px solid color-mix(in srgb,var(--r) 45%,transparent);border-radius:10px;padding:5px 4px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:1px;opacity:.6;font-size:11px}
        .ms-m b{font-size:13px}.ms-m span{color:var(--mut,#64748b);font-size:10.5px}.ms-m i{font-style:normal;font-size:14px}
        .ms-m.got{opacity:1;background:color-mix(in srgb,var(--r) 14%,transparent)}.ms-m.got span{color:#16a34a;font-weight:800}
        .ms-m.nx{opacity:1;box-shadow:0 0 0 2px var(--r)}`);
      return `<h3>Milestones</h3>${row('picklists', 'Picklists closed', '📦')}${row('batches', 'Batches picked', '⛏️')}`;
    }
    async function loadTotals() {
      if (!URL_ || totBusy) return;
      totBusy = true;
      try {
        const r = await fetch(`${URL_}/totals`, { credentials: 'omit', cache: 'no-store' });
        const j = await r.json();
        if (!r.ok || !j.people) throw new Error(j.err || `HTTP ${r.status}`);
        const map = await names().catch(() => ({}));
        tot = { at: j.at, list: j.people.filter((x) => !proxies.has(String(x.id))).map((x) => ({ ...x, id: String(x.id), name: map[x.id] || `#${x.id}` })) };
        lsSet('pqsuite_tot_v1', tot); // names for trading / items show up right away next time
        totErr = '';
      } catch (e) { totErr = e.message; } finally { totBusy = false; }
      if (listOpen && listTab === 'total') showList(true);
    }
    function showList(refresh) {
      if (refresh && !document.getElementById('pq-lb-ov')) return;
      const qf = document.activeElement && document.activeElement.classList.contains('lb-q') ? document.activeElement.selectionStart : null;
      close('pq-pf-ov');
      const ov = overlay('pq-lb-ov');
      listOpen = true;
      if (!isOwner()) listTab = 'now'; // Total: only Ahmad
      const tabs = !isOwner() ? '' : `<div class="lb-tabs"><button data-lt="now" class="${listTab === 'now' ? 'on' : ''}">Last ${Math.round(WIN / 60000)} min</button><button data-lt="total" class="${listTab === 'total' ? 'on' : ''}">Total</button></div>`;
      let body;
      if (listTab === 'total') {
        const hm = tot && tot.at ? new Date(tot.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '–';
        const meta = !URL_ ? 'needs the middle stop (Shift+8 → Leaderboard)' : `coins everyone has now · click someone for everything · ${hm}${totErr ? ' · ⚠ ' + escHtml(totErr) : ''}`;
        if (totWh && !whsOf().find((w) => w.id === totWh)) totWh = '';
        const rows = ((tot && tot.list) || []).filter((r) => !totWh || (r.wh || mainWh()) === totWh); // people from before the warehouses = the main one
        let rank = 0, prev = null;
        const ql = low(totQ);
        body = who ? whoHtml() : `${whSwitch({ cur: totWh, all: true })}<div class="lb-meta">${meta}</div><input class="lb-q" placeholder="Search a name…" value="${escHtml(totQ)}">` + (rows.length ? rows.map((r, i) => {
          if (prev === null || r.balance !== prev) rank = i + 1;
          prev = r.balance;
          return `<div class="lb-row click t-${rank === 1 ? 'gold' : 'none'}${r.id === ME_ID ? ' me' : ''}${ql && !low(r.name).includes(ql) ? ' hide' : ''}" data-n="${escHtml(low(r.name))}" data-who="${escHtml(r.id)}" title="Click for everything about ${escHtml(r.name)}"><span class="r">${rank === 1 ? '🏆' : '#' + rank}</span>
            <span class="nm">${nm(r)}${r.badges ? `<i class="lb-bd">${escHtml(r.badges)}</i>` : ''}<small>${int(r.picklists)} closed · ${fmt(r.points)} pts${r.pickPoints ? ` · ${fmt(r.pickPoints)} pick pts` : ''}${r.kingTotal ? ` · king ${int(r.kingTotal)} min` : ''}</small></span>
            <span class="v">${int(r.balance)}<small>coins</small></span></div>`;
        }).join('') : `<div class="lb-empty">${URL_ ? (tot ? 'Nobody has coins yet' : 'Loading…') : ''}</div>`);
      } else body = whSwitch({ count: (w) => w.list.length }) + packHtml();
      ov.innerHTML = `<div class="lb-panel"><h2>Leaderboard<button class="lb-gear" title="Leaderboard settings">⚙</button></h2>${tabs}${body}</div>`;
      ov.querySelectorAll('[data-whv]').forEach((b) => (b.onclick = () => { if (listTab === 'total') totWh = b.dataset.whv; else setView(b.dataset.whv); showList(true); }));
      ov.querySelector('.lb-gear').onclick = () => { close('pq-lb-ov'); lbGear(); };
      ov.querySelectorAll('[data-who]').forEach((b) => (b.onclick = () => loadWho(b.dataset.who)));
      ov.querySelectorAll('[data-pk]').forEach((b) => (b.onclick = () => loadPacked(b.dataset.pk)));
      ov.querySelector('[data-pkback]')?.addEventListener('click', () => { pkWho = null; pkData = null; showList(true); });
      ov.querySelectorAll('[data-pkd]').forEach((b) => (b.onclick = () => { const k = b.dataset.pkd; if (pkOpen.has(k)) pkOpen.delete(k); else pkOpen.add(k); showList(true); }));
      ov.querySelector('[data-lb="back"]')?.addEventListener('click', () => { who = null; showList(true); });
      const q = ov.querySelector('.lb-q');
      if (q) {
        q.addEventListener('input', () => {
          totQ = q.value;
          const v = low(totQ);
          ov.querySelectorAll('.lb-row[data-n]').forEach((r) => r.classList.toggle('hide', !!v && !r.dataset.n.includes(v)));
        });
        if (qf != null) { q.focus(); try { q.setSelectionRange(qf, qf); } catch (_) {} }
      }
      ov.querySelectorAll('[data-lt]').forEach((b) => (b.onclick = () => {
        who = null;
        listTab = b.dataset.lt;
        showList(true);
        if (listTab === 'total' && (!tot || Date.now() - tot.at > 60000)) loadTotals();
      }));
    }

    // ---------- my profile (🪙 button at the top) ----------
    async function loadProfile() {
      if (!URL_ || !ME_ID) return null;
      const r = await fetch(`${URL_}/profile?id=${encodeURIComponent(ME_ID)}&v=4.23`, { credentials: 'omit', cache: 'no-store' }); // v: this script knows the pop-ups up to 4.23 (daily login, milestones…)
      const j = await r.json();
      if (!r.ok || j.err) throw new Error(j.err || `HTTP ${r.status}`);
      return setProf(j);
    }
    async function change(kind, skin) {
      const r = await fetch(`${URL_}/${kind}`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ME_ID, skin }) });
      const j = await r.json();
      if (j.profile) setProf(j.profile);
      return j;
    }
    // ---------- 🪙 panel: Inventory (drop crates, items) · Stats · Shop (skins left, skin crate right, CS-style reel) ----------
    let pfTab = 'inv', spinning = false, shopF = 'all';
    const nameOfSkin = (id) => ((prof && prof.skins) || []).find((x) => x.id === id)?.name || id;
    // a color card (Voidescent): buy it, turn it on / off, try it on your skin
    function colorCard(p, s) {
      const own = (p.owned || []).includes(s.id), on = ('myColor' in p ? p.myColor : p.color) === s.id;
      const worn = 'mySkin' in p ? p.mySkin : p.skin;
      const btn = own ? (on ? '<button data-pc="off">Turn off</button>' : `<button class="wear" data-pc="on" data-s="${s.id}">Turn on</button>`)
        : s.limit && !s.left ? '<button disabled>Sold out</button>'
        : `<button class="buy" data-pf="buy" data-s="${s.id}" ${p.balance < s.price ? 'disabled' : ''}>${int(s.price)}</button>`;
      return `<div class="sh-skin sh-color${on ? ' on' : ''}${own ? ' own' : ''}" style="--r:${RARITY[s.id] || '#e4ae39'}">
        <em class="sh-ltd">★ ${s.limit ? `${s.left || 0}/${s.limit} · ` : ''}COLOR</em>
        <div class="sh-sw" style="background:${swOf(s.id)}">${on ? '<span>✓</span>' : ''}</div>
        <div class="sh-in"><b>${escHtml(s.name)}</b>${on && !animated(SKIN_LOOK[worn]) ? '<small>only shows on ✦ skins</small>' : ''}</div><button class="sh-try" data-tryc="${s.id}" title="try it on your skin for 10 sec">👁</button>${btn}</div>`;
    }
    // mystery shop: today's 3 discounted skins (the same for everyone, new at midnight)
    const dealOf = (p, id) => ((p && p.deals) || []).find((d) => d.id === id) || null;
    const priceOf = (p, s) => (dealOf(p, s.id) ? dealOf(p, s.id).price : s.price);
    function skinCard(p, s) {
      if (s.color) return colorCard(p, s);
      if (!SKIN_LOOK[s.id]) return `<div class="sh-skin"><div class="sh-sw" style="background:repeating-linear-gradient(135deg,#334155 0 8px,#3f4b5f 8px 16px)"></div><div class="sh-in"><b>${escHtml(s.name)}</b><small>update the script</small></div></div>`;
      const worn = 'mySkin' in p ? p.mySkin : p.skin;
      const own = (p.owned || []).includes(s.id), on = worn === s.id, look = SKIN_LOOK[s.id];
      const spinIds = new Set(((p.crate || {}).odds || []).map((o) => o.id));
      const btn = on ? '<button data-pf="off">Take off</button>' : own ? `<button class="wear" data-pf="wear" data-s="${s.id}">Wear</button>`
        : s.passOnly ? '<button disabled>🎟 Pass</button>'
        : s.crateOnly ? `<button disabled>${spinIds.has(s.id) ? '🎰 Spin only' : '📦 Drops'}</button>`
        : s.limit && !s.left ? '<button disabled>Sold out</button>'
        : `<button class="buy" data-pf="buy" data-s="${s.id}" ${p.balance < priceOf(p, s) ? 'disabled' : ''}>${dealOf(p, s.id) ? `<s>${int(s.price)}</s> ` : ''}${int(priceOf(p, s))}</button>`;
      return `<div class="sh-skin${on ? ' on' : ''}${own ? ' own' : ''}" style="--r:${RARITY[s.id] || '#94a3b8'}">
        ${dealOf(p, s.id) && !own ? `<em class="sh-only deal">−${dealOf(p, s.id).off}%</em>` : s.limit ? `<em class="sh-ltd">★ ${s.left || 0}/${s.limit}</em>` : s.passOnly ? '<em class="sh-only pass">PASS</em>' : s.crateOnly ? `<em class="sh-only">${spinIds.has(s.id) ? 'SPIN' : 'DROP'}</em>` : ''}
        <div class="sh-sw" style="background:${swOf(s.id)}">${on ? '<span>✓</span>' : ''}</div>
        <div class="sh-in"><b>${escHtml(s.name)}${look.crown ? ' 👑' : ''}${animated(look) ? ' <i class="sh-anim" title="animated · can get a color">✦</i>' : ''}</b></div><button class="sh-try" data-try="${s.id}" title="try it on for 10 sec">👁</button>${btn}</div>`;
    }
    // name effects: how your name looks on the boards, for everyone
    function fxShop(p) {
      const F = p.fx;
      if (!F || !F.list) return '';
      return `<h3>✍️ Name effects <small>everyone sees it on the boards</small></h3><div class="sh-grid">${F.list.map((f) => {
        const own = (F.owned || []).includes(f.id), on = F.on === f.id;
        const btn = on ? '<button data-fx="">Take off</button>' : own ? `<button class="wear" data-fx="${f.id}">Wear</button>` : `<button class="buy" data-fx="${f.id}" data-price="${f.price}" ${p.balance < f.price ? 'disabled' : ''}>${int(f.price)}</button>`;
        return `<div class="sh-skin${on ? ' on' : ''}${own ? ' own' : ''}" style="--r:#94a3b8"><div class="sh-sw fx-sw"><b class="fx fx-${f.id}">${escHtml(ME.name || 'Your name')}</b></div><div class="sh-in"><b>${escHtml(f.name)}</b></div>${btn}</div>`;
      }).join('')}</div>`;
    }
    const nm = (r) => (r.fx ? `<span class="fx fx-${escHtml(r.fx)}">${escHtml(r.name)}</span>` : escHtml(r.name));
    addStyle('pq-fx-style', `
      .fx{font-weight:800}
      .fx-glow{color:#f5b301;text-shadow:0 0 8px rgba(245,179,1,.8)}
      .fx-ice{color:#38bdf8;text-shadow:0 0 8px rgba(125,211,252,.9)}
      .fx-fire{background:linear-gradient(0deg,#ef4444,#f59e0b 70%,#fde047);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 4px rgba(239,68,68,.6))}
      .fx-neon{color:#f0abfc;text-shadow:0 0 4px #e879f9,0 0 12px #c026d3}
      .fx-toxic{color:#a3e635;text-shadow:0 0 8px rgba(132,204,22,.9)}
      .fx-shadow{color:#0f172a;text-shadow:2px 2px 0 #94a3b8}
      html.pq-dark .fx-shadow,.dark .fx-shadow{color:#f8fafc;text-shadow:2px 2px 0 #475569}
      .fx-rainbow{background:linear-gradient(90deg,#ef4444,#f59e0b,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:pqFxRb 4s linear infinite}
      .fx-voidfx{background:linear-gradient(90deg,#ff0034,#7f1d1d,#ff0034);background-size:200% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 5px rgba(255,0,52,.7));animation:pqFxRb 3s linear infinite}
      @keyframes pqFxRb{to{background-position:200% 0}}
      .sh .fx-sw{display:flex;align-items:center;justify-content:center;background:#0f172a !important;font-size:14px;overflow:hidden}
      .sh .sh-only.deal{background:#16a34a;color:#fff}
      .sh .buy s{opacity:.6;font-weight:500}
      .sh .bp-free{margin-top:2px;opacity:.95} .sh .bp-rowl{font:700 11px system-ui,sans-serif;color:var(--mut);margin:6px 2px 0;text-transform:uppercase;letter-spacing:.05em}
      .sh .bp-t.none{visibility:hidden}
      .sh .tq{margin:8px 0;padding:9px 12px;border:1px solid var(--line);border-radius:12px;background:var(--soft);font:600 12px system-ui,sans-serif}
      .sh .tq .qs-bar{margin-top:6px}
    `);
    function spinHtml(p) {
      if (!p.crate) return '';
      const odds = p.crate.odds || [];
      const list = `<div class="sp-list">${odds.slice().sort((a, b) => a.pct - b.pct).map((o) => `<div class="sp-it" style="--r:${RARITY[o.id] || '#94a3b8'}"><i style="background:${swOf(o.id)}"></i><b>${escHtml(nameOfSkin(o.id))}</b><small>${String(o.pct).replace('.', ',')}%</small>${(p.owned || []).includes(o.id) ? '<em>✓</em>' : ''}<button class="sh-try" data-try="${o.id}" title="try it on for 10 sec">👁</button></div>`).join('')}</div>`;
      return `<div class="sh-crate sp-card">
        <div class="sp-name"><b>Skin crate</b>${ii('crate')}</div>
        <div class="cr-win"><div class="cr-strip">${odds.slice().reverse().concat(odds).map((o) => reelCard(o.id)).join('')}</div><div class="cr-mark"></div></div>
        <div class="cr-res"></div>
        <div class="cr-btns"><button class="buy sp-go" data-crate ${p.balance < p.crate.price ? 'disabled' : ''}>🪙 ${int(p.crate.price)}</button></div>
        <small>${int(p.crates || 0)} opened${p.crate.pity ? ` · red or gold for sure within ${int(Math.max(1, p.crate.pity.at - p.crate.pity.dry))} spins` : ''}</small>
      </div>${list}`;
    }
    const reelCard = (id) => `<div class="cr-it" style="--r:${RARITY[id] || '#94a3b8'}"><div class="cr-sw" style="background:${swOf(id)}"></div><b>${escHtml(nameOfSkin(id))}</b></div>`;
    function statsHtml(p) {
      const t = p.today || {}, maxW = Math.max(1, ...(p.week || []).map((w) => w.points || 0));
      const tile = (v, l) => `<div class="pf-tile"><b>${v}</b><span>${l}</span></div>`;
      return `<div class="pf-tiles">
          ${tile(t.n || 0, 'closed today')}${tile(fmt(t.points), 'points today')}${tile(`${t.multis || 0} / ${t.singles || 0}`, 'multi / single')}${tile((t.kingMin || 0) + ' min', 'king today')}
          ${tile(fmt((p.pickToday || {}).points), 'pick points today')}${tile(int((p.pickToday || {}).batches), 'batches today')}${tile(int((p.pickToday || {}).locations), 'locations today')}${tile(int((p.pickToday || {}).items), 'products picked today')}
          ${tile(int(p.picklists), 'closed in total')}${tile(fmt(p.pickPoints), 'pick points in total')}${tile(int(p.batches), 'batches in total')}${tile(int(p.spent), 'coins spent')}
          ${tile((p.kingTotal || 0) + ' min', 'king in total')}${tile((p.kingBest || 0) + ' min', 'longest king streak')}${tile(int(p.coins), 'coins earned in total')}${tile(int(p.crates || 0), 'skin crates opened')}
          ${tile('🔥 ' + ((p.streak || {}).n || 0), 'day streak')}${tile((p.streak || {}).best || 0, 'best streak')}${tile(`${fmt((p.streak || {}).today)} / ${(p.streak || {}).goal || 100}`, 'streak goal today')}${tile(`${int((p.pity || {}).dry)} / ${int((p.pity || {}).at || 3000)}`, 'rolls to a sure rare crate')}
        </div>
        ${(p.ach || []).length ? `<h3>Achievements <small>${(p.ach || []).filter((x) => x.at).length}/${(p.ach || []).length}</small></h3><div class="ac-grid">${(p.ach || []).map((x) => `<div class="ac${x.at ? ' on' : ''}" title="${escHtml(x.desc)}${x.at ? ' · ' + new Date(x.at).toLocaleDateString('nl-NL') : ''}"><span>${escHtml(x.icon)}</span><b>${escHtml(x.name)}</b><small>${escHtml(x.desc)}</small></div>`).join('')}</div>` : ''}
        <h3>Last days ${ii('coins')}</h3>
        <div class="pf-week">${(p.week || []).map((w) => `<div title="${escHtml(w.day)} · ${fmt(w.points)} pts · ${w.n} closed"><i style="height:${Math.round(((w.points || 0) / maxW) * 48)}px"></i>${escHtml(w.day.slice(8, 10))}</div>`).join('')}</div>`;
    }
    function showProfile(note) {
      if (spinning) return;
      if (aimUid && document.activeElement && document.activeElement.classList.contains('iv-q') && !note) return; // typing a name: leave it
      if (pfTab === 'chat' && !note && document.activeElement && document.activeElement.classList.contains('ch-q')) return;
      close('pq-lb-ov');
      const ov = overlay('pq-pf-ov');
      ov.classList.add('sh');
      const nm = escHtml(ME.name || 'You');
      if (!URL_) { ov.innerHTML = `<div class="lb-panel"><h2>${nm}</h2><div class="lb-meta">The shop needs the middle stop (Shift+8 → Leaderboard)</div></div>`; return; }
      if (!prof) { ov.innerHTML = `<div class="lb-panel"><h2>Shop</h2><div class="lb-meta">${note ? escHtml(note) : 'Loading…'}</div></div>`; return; }
      const p = prof;
      const T = (k, t) => `<button data-pt="${k}" class="${pfTab === k ? 'on' : ''}">${t}</button>`;
      const nInv = (p.inv || []).length;
      ov.innerHTML = `<div class="lb-panel sh-panel">
        <div class="sh-top">
          <div class="lb-tabs">${T('inv', `Inventory${nInv ? ` <i class="sh-n">${nInv}</i>` : ''}`)}${can('chat') ? T('chat', `Chat${unreadOf(p) ? ` <i class="sh-n">${unreadOf(p)}</i>` : ''}`) : ''}${T('pass', 'Pass')}${T('spin', 'Spin')}${T('stats', 'Stats')}${T('shop', 'Shop')}${T('set', '⚙')}</div>
          <div class="sh-coins">🪙 <b>${int(p.balance)}</b></div>
          <button class="sh-x" data-pf-close title="Esc">✕</button>
        </div>
        ${note ? `<div class="sh-note">${escHtml(note)}</div>` : ''}
        ${pfTab === 'inv' ? invHtml(p) : pfTab === 'chat' && can('chat') ? chatHtml(p) : pfTab === 'pass' ? passHtml(p) : pfTab === 'spin' ? spinHtml(p) : pfTab === 'stats' ? statsHtml(p) : pfTab === 'set' ? setHtml() : (() => {
          const notMine = (p.skins || []).filter((s) => !(p.owned || []).includes(s.id));
          if (!notMine.length) return `<h3>Skins ${ii('skins')}</h3><div class="iv-empty">you own every skin</div>${fxShop(p)}`;
          const G = [['color', 'Colors'], ['#e4ae39', 'Gold'], ['#eb4b4b', 'Red'], ['#d32ce6', 'Pink'], ['#8847ff', 'Purple'], ['#4b69ff', 'Blue']];
          const keyOf = (s) => (s.color ? 'color' : RARITY[s.id] || '#4b69ff');
          const fits = (s) => shopF === 'all' || (shopF === 'anim' ? animated(SKIN_LOOK[s.id]) : keyOf(s) === shopF);
          const chips = [['all', 'All'], ['anim', '✦ Animated'], ...G.filter(([k]) => notMine.some((s) => keyOf(s) === k))]
            .map(([k, t]) => `<button class="sh-chip${shopF === k ? ' on' : ''}" data-sf="${k}">${k[0] === '#' ? `<i style="background:${k}"></i>` : ''}${t}</button>`).join('');
          const sec = (t, col, list) => (list.length ? `<div class="sh-gh">${col ? `<i style="background:${col}"></i>` : ''}<b>${t}</b><small>${list.length}</small></div><div class="sh-grid">${list.sort((a, b) => a.price - b.price).map((s) => skinCard(p, s)).join('')}</div>` : '');
          const body = G.map(([k, t]) => sec(t, k[0] === '#' ? k : '', notMine.filter((s) => !s.crateOnly && !s.passOnly && keyOf(s) === k && fits(s)))).join('')
            + sec('Only from the spin, drop crates or the pass', '', notMine.filter((s) => (s.crateOnly || s.passOnly) && fits(s)));
          const mid = new Date(); mid.setHours(24, 0, 0, 0);
          const deals = (p.deals || []).map((d) => notMine.find((s) => s.id === d.id)).filter(Boolean);
          const mystery = (p.deals || []).length ? `<h3>🎲 Mystery shop <small>new in ${Math.max(1, Math.ceil((mid - Date.now()) / 3600000))} h</small></h3>${deals.length ? `<div class="sh-grid">${deals.map((s) => skinCard(p, s)).join('')}</div>` : '<div class="iv-empty">you already own today\'s 3</div>'}` : '';
          return `${mystery}<h3>Skins ${ii('skins')}</h3><div class="sh-chips">${chips}</div>${body || '<div class="iv-empty">nothing here</div>'}${fxShop(p)}`;
        })()}
      </div>`;
      ov.querySelector('[data-pf-close]').onclick = () => close('pq-pf-ov');
      ov.querySelectorAll('[data-pt]').forEach((b) => (b.onclick = () => { pfTab = b.dataset.pt; aimUid = null; showProfile(); }));
      if (pfTab === 'inv') wireInv(ov);
      if (pfTab === 'set') wireSet(ov);
      ov.querySelectorAll('[data-try]').forEach((b) => (b.onclick = (e) => { e.stopPropagation(); trySkin(b.dataset.try); }));
      // a color: try it on the skin you wear (or on Eclipse when that one doesn't move), turn it on / off
      ov.querySelectorAll('[data-tryc]').forEach((b) => (b.onclick = (e) => {
        e.stopPropagation();
        const w = 'mySkin' in p ? p.mySkin : p.skin;
        trySkin(animated(SKIN_LOOK[w]) ? w : 'eclipse', b.dataset.tryc);
      }));
      ov.querySelectorAll('[data-pc]').forEach((b) => b.addEventListener('click', async () => {
        b.disabled = true;
        const c = b.dataset.pc === 'on' ? b.dataset.s : null;
        try { const j = await change('color', c); showProfile(j.err || (c ? `${nameOfSkin(c)} on ✓` : 'color off')); } catch (e) { showProfile('could not reach the middle stop'); }
      }));
      ov.querySelectorAll('[data-sf]').forEach((b) => (b.onclick = () => { shopF = b.dataset.sf; showProfile(); }));
      ov.querySelectorAll('[data-fx]').forEach((b) => (b.onclick = async () => {
        const f = b.dataset.fx || null;
        if (b.dataset.price && !confirm(`Buy this name effect for ${int(b.dataset.price)} coins?`)) return;
        b.disabled = true;
        try { const j = await change('fx', f); showProfile(j.err || ''); } catch (e) { showProfile('could not reach the middle stop'); }
      }));
      if (pfTab === 'pass') wirePass(ov);
      if (pfTab === 'chat') wireChat(ov); else chatWatch(false);
      wireInfo(ov);
      ov.querySelector('[data-crate]')?.addEventListener('click', (e) => openCrate(e.currentTarget));
      // park the idle reel somewhere in the middle
      const idle = ov.querySelector('.cr-strip');
      if (idle) idle.style.transform = `translate3d(${-Math.max(0, idle.scrollWidth / 2 - ov.querySelector('.cr-win').clientWidth / 2)}px,0,0)`;
      ov.querySelectorAll('[data-pf]').forEach((b) => b.addEventListener('click', async () => {
        const kind = b.dataset.pf === 'buy' ? 'buy' : 'equip';
        const skin = b.dataset.pf === 'off' ? null : b.dataset.s;
        if (b.dataset.pf === 'buy' && !confirm(`Buy ${nameOfSkin(skin)} for ${int(priceOf(p, p.skins.find((s) => s.id === skin) || { id: skin, price: 0 }))} coins?`)) return;
        b.disabled = true;
        try { const j = await change(kind, skin); showProfile(j.err || (kind === 'buy' ? `${nameOfSkin(skin)} bought ✓` : '')); } catch (e) { showProfile('could not reach the middle stop'); }
      }));
    }
    // ---------- crate: the middle stop picks the skin, then the reel spins to it (right side of the shop) ----------
    async function openCrate(btn) {
      if (spinning) return;
      if (btn) btn.disabled = true;
      let j;
      try {
        const r = await fetch(`${URL_}/crate`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ME_ID }) });
        j = await r.json();
      } catch (e) { j = { err: 'could not reach the middle stop' }; }
      if (!j.ok) { showProfile(j.err || 'crate failed'); return; }
      const before = prof;
      if (j.profile) setProf(j.profile);
      spin(j, before);
    }
    function spin(j, before) {
      const box = document.querySelector('#pq-pf-ov .sh-crate');
      if (!box) { showProfile(); return; }
      spinning = true;
      const coins = document.querySelector('#pq-pf-ov .sh-coins b');
      if (coins && prof) coins.textContent = int(prof.balance - (j.dup ? j.back : 0));
      const odds = (prof && prof.crate && prof.crate.odds) || [];
      const tot = odds.reduce((n, o) => n + o.pct, 0) || 1;
      const pick = () => { let x = Math.random() * tot; for (const o of odds) { if (x < o.pct) return o.id; x -= o.pct; } return odds[0] ? odds[0].id : j.won; };
      const N = 60, WIN = 52, W = 112;
      // a tease only now and then (1 in 4 spins): 1 red (gold is rare) just before or just after where it stops. Otherwise only what the odds give.
      const reds = odds.filter((o) => RARITY[o.id] === '#eb4b4b').map((o) => o.id), golds = odds.filter((o) => RARITY[o.id] === '#e4ae39').map((o) => o.id);
      const tPos = Math.random() < 0.25 ? (Math.random() < 0.5 ? WIN + 1 : WIN - 1) : -1;
      const tId = () => { const l = golds.length && Math.random() < 0.2 ? golds : reds; return l.length ? l[Math.floor(Math.random() * l.length)] : pick(); };
      const items = Array.from({ length: N }, (_, i) => (i === WIN ? j.won : i === tPos ? tId() : pick()));
      const winEl = box.querySelector('.cr-win');
      const old = box.querySelector('.cr-strip');
      const strip = document.createElement('div');
      strip.className = 'cr-strip go';
      strip.innerHTML = items.map(reelCard).join('');
      old.replaceWith(strip);
      box.querySelector('.cr-res').textContent = '';
      box.querySelector('.cr-btns').innerHTML = '';
      box.classList.add('spin');
      const stop = WIN * W + W / 2 - winEl.clientWidth / 2 + (Math.random() * 0.7 - 0.35) * (W - 14);
      let done = false;
      const finish = () => {
        if (done) return; done = true;
        spinning = false;
        box.classList.remove('spin');
        strip.style.transition = 'none';
        strip.style.transform = `translate3d(${-stop}px,0,0)`;
        strip.children[WIN].classList.add('won');
        if (coins && prof) coins.textContent = int(prof.balance);
        const nm = escHtml(nameOfSkin(j.won)), rare = ['#e4ae39', '#eb4b4b'].includes(RARITY[j.won]);
        if (rare) box.classList.add('jackpot');
        box.querySelector('.cr-res').innerHTML = (rare ? '<b class="cr-jp">🔥 JACKPOT 🔥</b><br>' : '') + (j.dup
          ? `<b style="color:${RARITY[j.won]}">${nm}</b> · you already had it · <b>+${int(j.back)} coins</b>`
          : `You got <b style="color:${RARITY[j.won]}">${nm}</b>!`);
        const can = prof && prof.crate && prof.balance >= prof.crate.price;
        box.querySelector('.cr-btns').innerHTML = `${!j.dup ? '<button class="wear" data-cr="wear">Wear it</button>' : ''}<button class="buy" data-cr="again" ${can ? '' : 'disabled'}>Again · 🪙 ${int((prof && prof.crate && prof.crate.price) || 0)}</button>`;
        box.querySelectorAll('[data-cr]').forEach((b) => (b.onclick = async () => {
          if (b.dataset.cr === 'wear') { const r = await change('equip', j.won).catch(() => ({})); showProfile(r.err || `wearing ${nameOfSkin(j.won)} ✓`); }
          else { box.classList.remove('jackpot'); b.disabled = true; openCrate(null); }
        }));
        // the skins on the left (owned / balance) follow, without touching the reel
        const left = document.querySelector('#pq-pf-ov .sh-grid');
        if (left && prof) left.innerHTML = (prof.skins || []).map((s) => skinCard(prof, s)).join('');
        document.querySelectorAll('#pq-pf-ov .sh-grid [data-pf]').forEach((b) => b.addEventListener('click', async () => {
          const kind = b.dataset.pf === 'buy' ? 'buy' : 'equip';
          const skin = b.dataset.pf === 'off' ? null : b.dataset.s;
          if (b.dataset.pf === 'buy' && !confirm(`Buy ${nameOfSkin(skin)}?`)) return;
          b.disabled = true;
          const r = await change(kind, skin).catch(() => ({ err: 'could not reach the middle stop' }));
          showProfile(r.err || '');
        }));
      };
      requestAnimationFrame(() => requestAnimationFrame(() => {
        strip.style.transform = `translate3d(${-stop}px,0,0)`;
        strip.addEventListener('transitionend', finish, { once: true });
        setTimeout(finish, 8300); // tab in the background: still finish
      }));
    }
    async function openProfile(tab) {
      if (document.getElementById('pq-pf-ov') && !tab) return close('pq-pf-ov');
      if (tab) pfTab = tab;
      else if (prof && (prof.inv || []).some((x) => x.kind === 'crate')) pfTab = 'inv';
      showProfile();
      try { await loadProfile(); showProfile(); } catch (e) { showProfile('could not load: ' + e.message); }
    }


    // ---------- 🪙 next to Picqer's own header buttons: coins + a tiny "+20 coins" when they go up ----------
    const TIER_COL = { common: '#b0c3d9', uncommon: '#5e98d9', rare: '#4b69ff', epic: '#d32ce6', legendary: '#e4ae39' };
    const TIER_ICON = { common: '📦', uncommon: '📦', rare: '🎁', epic: '🎁', legendary: '💎' };
    const TIER_ORDER = ['legendary', 'epic', 'rare', 'uncommon', 'common'];
    const ITEM_ICON = { boost: '⚡', shield: '🛡️', freeze: '❄️', skinoff: '🧥', double: '✨', steal: '🥷' };
    const ITEM_COL = { boost: '#10b981', shield: '#0ea5e9', freeze: '#38bdf8', skinoff: '#ef4444', double: '#f59e0b', steal: '#a855f7' };
    const LS_PROF = 'pqsuite_prof_v1', LS_NEWS = 'pqsuite_news_seen_v1';
    const fmt3 = (x) => (Math.round((+x || 0) * 1000) / 1000).toLocaleString('nl-NL');
    const tierName = (t) => (((prof && prof.tiers) || []).find((x) => x.id === t) || {}).name || (t ? t[0].toUpperCase() + t.slice(1) : '');
    const tierOne = (t) => (((prof && prof.tiers) || []).find((x) => x.id === t) || {}).one || ({ common: 150, uncommon: 500, rare: 2000, epic: 8000, legendary: 30000 })[t] || 0;
    const itemDef = (k) => ((prof && prof.items) || {})[k] || { name: k || '?', desc: '' };
    const leftTxt = (until) => { const m = Math.max(1, Math.ceil((until - Date.now()) / 60000)); return m >= 90 ? `${Math.round(m / 60)} h` : `${m} min`; };
    const agoTxt = (t) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`; };
    let lastBal = (() => { const c = lsGet(LS_PROF, null); return c && c.id === ME_ID && c.p ? c.p.balance : null; })();

    addStyle('pq-hb-style', `
      #pq-hb{display:inline-flex !important;align-items:center;gap:6px;width:auto !important;min-width:0 !important;padding:0 10px !important;position:relative;text-decoration:none !important;cursor:pointer}
      #pq-hb .pq-hb-n{font:600 12.5px/1 system-ui,sans-serif;font-variant-numeric:tabular-nums;opacity:.9;white-space:nowrap}
      #pq-hb.pq-hb-x2 .pq-hb-n::after{content:" x2";color:#f59e0b;font-weight:800}
      #pq-hb.pq-hb-frozen .pq-hb-n{opacity:.45}
      #pq-hb.pq-hb-new::before{content:"";position:absolute;top:9px;left:20px;width:7px;height:7px;border-radius:50%;background:#f59e0b;box-shadow:0 0 0 2px rgba(0,0,0,.15)}
      #pq-hb .pq-hb-plus{position:absolute;right:8px;top:calc(100% - 6px);font:600 10.5px system-ui,sans-serif;color:#10b981;white-space:nowrap;pointer-events:none;opacity:0;animation:pqPlus 2.8s ease forwards}
      @keyframes pqPlus{0%{opacity:0;transform:translateY(5px)}18%{opacity:.8;transform:none}70%{opacity:.8}100%{opacity:0;transform:translateY(-6px)}}
      .pq-drop{position:fixed;left:50%;top:72px;z-index:2147483003;display:flex;align-items:center;gap:14px;padding:14px 24px 14px 16px;border-radius:14px;overflow:hidden;background:#0b0b12;color:#e2e8f0;
        border:1px solid color-mix(in srgb,var(--r) 60%,transparent);box-shadow:0 18px 50px rgba(0,0,0,.45),0 0 44px color-mix(in srgb,var(--r) 35%,transparent);cursor:pointer;
        transform:translateX(-50%);animation:dpIn .65s cubic-bezier(.2,1.4,.4,1) both;font-family:system-ui,sans-serif}
      .pq-drop.out{animation:dpOut .4s ease forwards}
      .pq-drop .dp-box{font-size:30px;width:52px;height:52px;display:grid;place-items:center;border-radius:12px;background:radial-gradient(circle,color-mix(in srgb,var(--r) 45%,transparent),transparent 70%);animation:dpShake .45s ease-in-out .55s 3}
      .pq-drop .dp-t small{display:block;color:#94a3b8;font-size:10.5px;text-transform:uppercase;letter-spacing:.09em}
      .pq-drop .dp-t b{display:block;font:800 18px system-ui,sans-serif;color:var(--r);letter-spacing:.02em;margin:1px 0}
      .pq-drop .dp-t span{font:700 12.5px system-ui,sans-serif;color:#cbd5e1}
      .pq-drop.t-epic::after,.pq-drop.t-legendary::after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.2) 50%,transparent 65%);background-size:250% 100%;animation:dpShine 1.5s ease .6s 3;pointer-events:none}
      @keyframes dpIn{0%{opacity:0;transform:translate(-50%,-34px) scale(.8)}100%{opacity:1;transform:translate(-50%,0) scale(1)}}
      @keyframes dpOut{to{opacity:0;transform:translate(-50%,-16px) scale(.96)}}
      @keyframes dpShake{0%,100%{transform:rotate(0)}25%{transform:rotate(-10deg) scale(1.08)}75%{transform:rotate(10deg) scale(1.08)}}
      @keyframes dpShine{0%{background-position:150% 0}100%{background-position:-50% 0}}
      .iv-rev{position:fixed;inset:0;z-index:2147483004;background:rgba(5,5,10,.84);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#e2e8f0;font-family:system-ui,sans-serif}
      .iv-rev .rv-box{font-size:86px;filter:drop-shadow(0 0 34px var(--r));animation:rvShake .42s ease-in-out infinite}
      .iv-rev .rv-tier{font:800 22px system-ui,sans-serif;color:var(--r);letter-spacing:.08em;text-transform:uppercase}
      .iv-rev .rv-odds{color:#94a3b8;font:600 13px system-ui,sans-serif}
      .iv-rev .rv-sf{display:none;width:200px;height:200px;border-radius:20px;background:#0b0b12;border:1px solid color-mix(in srgb,var(--r) 70%,transparent);box-shadow:0 0 60px color-mix(in srgb,var(--r) 40%,transparent);align-items:center;justify-content:center;transition:border-color .15s,box-shadow .15s}
      .iv-rev.sf .rv-sf{display:flex}
      .iv-rev.sf .rv-box,.iv-rev.sf .rv-odds{display:none}
      .iv-rev.sf .rv-tier{display:block !important}
      .iv-rev .sf-it{display:flex;flex-direction:column;align-items:center;gap:10px;animation:sfPop .16s cubic-bezier(.2,1.6,.4,1)}
      .iv-rev .sf-it b{font:800 15px system-ui,sans-serif;color:#fff;text-align:center;max-width:180px}
      .iv-rev .sf-ic{font-size:64px;line-height:1}
      .iv-rev .sf-sw{width:130px;height:70px;border-radius:12px;border:1px solid rgba(255,255,255,.15)}
      .iv-rev .sf-it.win{animation:sfWin .6s cubic-bezier(.2,1.6,.4,1)}
      .iv-rev .sf-it.win b{color:var(--r);font-size:18px}
      .iv-rev.open .rv-sf{transform:scale(1.06);box-shadow:0 0 90px color-mix(in srgb,var(--r) 60%,transparent);transition:transform .4s}
      .iv-rev.jackpot .rv-sf{border-color:#fbbf24;box-shadow:0 0 0 2px #fbbf24,0 0 120px rgba(251,191,36,.55)}
      .iv-rev.g-gold .rv-sf{border-color:#f5c542;box-shadow:0 0 0 2px #f5c542,0 0 140px rgba(245,197,66,.6)}
      .iv-rev.g-purple .rv-sf{border-color:#b26bff;box-shadow:0 0 0 2px #b26bff,0 0 110px rgba(178,107,255,.5)}
      .iv-flash{position:fixed;inset:0;z-index:2147483006;pointer-events:none;animation:ivFl 1.1s ease-out forwards}
      .iv-flash.g-blue{background:radial-gradient(circle at 50% 50%,rgba(91,140,255,.75),rgba(91,140,255,.15) 45%,transparent 70%)}
      .iv-flash.g-purple{background:radial-gradient(circle at 50% 50%,rgba(178,107,255,.85),rgba(178,107,255,.2) 45%,transparent 72%)}
      .iv-flash.g-gold{background:radial-gradient(circle at 50% 50%,rgba(255,236,170,.95),rgba(245,197,66,.45) 35%,transparent 75%);animation-duration:1.9s}
      .iv-flash .rays{position:absolute;left:50%;top:50%;width:160vmax;height:160vmax;margin:-80vmax 0 0 -80vmax;background:repeating-conic-gradient(rgba(255,226,140,.38) 0 6deg,transparent 6deg 18deg);animation:ivRays 1.9s ease-out forwards;-webkit-mask:radial-gradient(circle,#000 10%,transparent 60%);mask:radial-gradient(circle,#000 10%,transparent 60%)}
      @keyframes ivFl{0%{opacity:0}12%{opacity:1}100%{opacity:0}}
      @keyframes ivRays{from{transform:rotate(0) scale(.6)}to{transform:rotate(40deg) scale(1.1)}}
      .iv-ob{display:flex;gap:6px;width:100%} .iv-ob .buy{flex:1} .iv-ob .buy+.buy{flex:0 0 auto;padding-left:9px;padding-right:9px}
      .iv-all{margin-left:auto;font:700 11.5px system-ui,sans-serif;padding:4px 10px;border-radius:7px;border:1px solid #c7d2fe;background:#eef2ff;color:#4338ca;cursor:pointer}
      .iv-multi{position:fixed!important;inset:0!important;margin:0!important;padding:16px!important;z-index:2147483004;background:rgba(5,5,10,.86);display:flex!important;flex-direction:column!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:center!important;gap:18px;color:#e2e8f0;font-family:system-ui,sans-serif;text-align:center;box-sizing:border-box}
      .iv-multi .mm-g{justify-content:center;max-width:calc(100vw - 32px)}
      .iv-multi .mm-t{font:800 20px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#cbd5e1}
      .iv-multi .mm-g{display:grid;grid-template-columns:repeat(var(--n),auto);gap:14px}
      .iv-multi .mm-c{width:118px;height:150px;perspective:700px;animation:mmIn .45s cubic-bezier(.2,1.5,.4,1) both;animation-delay:calc(var(--i) * 70ms)}
      .iv-multi.mm-row .mm-c{width:140px;height:176px}
      .iv-multi .mm-in{position:relative;width:100%;height:100%;transition:transform .55s cubic-bezier(.3,1.3,.5,1);transform-style:preserve-3d}
      .iv-multi .mm-f,.iv-multi .mm-b{position:absolute;inset:0;border-radius:14px;backface-visibility:hidden;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:#0e0f18;border:1px solid color-mix(in srgb,var(--r) 70%,transparent);box-shadow:0 0 26px color-mix(in srgb,var(--r) 30%,transparent)}
      .iv-multi .mm-f b{color:var(--r);font:800 12px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase}
      .iv-multi .mm-ic{font-size:50px;filter:drop-shadow(0 0 16px var(--r))}
      .iv-multi .mm-b{transform:rotateY(180deg);border-color:rgba(255,255,255,.12)}
      .iv-multi .mm-c.turn .mm-in{transform:rotateY(180deg)}
      .iv-multi.shake .mm-c:not(.turn) .mm-f{animation:rvShake .3s ease-in-out infinite}
      .iv-multi .mm-pz{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:6px}
      .iv-multi .mm-pz .sf-ic{font-size:40px;line-height:1} .iv-multi .mm-pz .sf-sw{width:84px;height:44px;border-radius:9px;border:1px solid rgba(255,255,255,.15)}
      .iv-multi .mm-pz b{font:800 12.5px system-ui,sans-serif;color:#fff;max-width:104px} .iv-multi .mm-pz small{font:600 10.5px system-ui,sans-serif;color:#94a3b8}
      .iv-multi .mm-c.turn.g-blue .mm-b{border-color:#5b8cff;box-shadow:0 0 22px rgba(91,140,255,.45)}
      .iv-multi .mm-c.turn.g-purple .mm-b{border-color:#b26bff;box-shadow:0 0 30px rgba(178,107,255,.6);background:linear-gradient(180deg,#1a1030,#0e0f18)}
      .iv-multi .mm-c.turn.g-gold .mm-b{border-color:#f5c542;box-shadow:0 0 0 1px #f5c542,0 0 44px rgba(245,197,66,.7);background:linear-gradient(180deg,#2a2008,#0e0f18);animation:mmGold 1.6s ease-in-out infinite}
      .iv-multi .mm-c.turn.g-gold .mm-pz b{color:#fde68a}
      .iv-multi.g-gold .mm-t{color:#f5c542} .iv-multi.g-purple .mm-t{color:#c4a1ff} .iv-multi.g-blue .mm-t{color:#93b4ff}
      .iv-multi .mm-res{min-height:44px;display:flex;align-items:center;gap:14px;opacity:0;transition:opacity .3s;font:700 14px system-ui,sans-serif}
      .iv-multi.done .mm-res{opacity:1}
      .iv-multi .mm-res button{font:700 13px system-ui,sans-serif;padding:8px 22px;border-radius:8px;border:0;background:#fff;color:#0f172a;cursor:pointer}
      @keyframes mmIn{from{transform:translateY(-40px) scale(.7);opacity:0}to{transform:none;opacity:1}}
      @keyframes mmGold{0%,100%{filter:brightness(1)}50%{filter:brightness(1.25)}}
      @media (max-width:700px){.iv-multi .mm-g{grid-template-columns:repeat(min(var(--n),3),auto)} .iv-multi .mm-c{width:96px;height:124px}}
      .iv-rev .rv-res{display:none;flex-direction:column;align-items:center;gap:8px;min-height:70px}
      .iv-rev.open .rv-res{display:flex;animation:rvIn .4s ease both}
      .iv-rev .rv-res span{color:#cbd5e1;font-size:13px}
      @keyframes sfPop{0%{transform:scale(.55);opacity:.2}100%{transform:scale(1);opacity:1}}
      @keyframes sfWin{0%{transform:scale(.4)}60%{transform:scale(1.25)}100%{transform:scale(1)}}
      .iv-rev .rv-got{display:none;flex-direction:column;align-items:center;gap:8px;min-width:240px;padding:24px 32px;border-radius:16px;background:#0b0b12;border:1px solid var(--r);box-shadow:0 0 70px color-mix(in srgb,var(--r) 45%,transparent);animation:rvIn .55s cubic-bezier(.2,1.4,.4,1) both;text-align:center}
      .iv-rev.open .rv-got{display:flex}
      .iv-rev.open .rv-box,.iv-rev.open .rv-tier,.iv-rev.open .rv-odds{display:none}
      .iv-rev .rv-ic{font-size:56px;line-height:1.1}
      .iv-rev .rv-sw{width:150px;height:62px;border-radius:10px;border:1px solid rgba(255,255,255,.15)}
      .iv-rev .rv-got small{color:var(--r);font:800 11px system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase}
      .iv-rev .rv-got b{font:800 21px system-ui,sans-serif;color:#fff}
      .iv-rev .rv-got span{color:#cbd5e1;font-size:13px}
      .iv-rev .rv-btns{display:flex;gap:8px;margin-top:8px}
      .iv-rev button{padding:9px 18px;border-radius:9px;border:1px solid #2a2a38;background:#16161f;color:#fff;font:800 13px system-ui,sans-serif;cursor:pointer}
      .iv-rev button.go{background:linear-gradient(90deg,#6366f1,#a855f7);border:0}
      .iv-rev button:disabled{opacity:.45;cursor:default}
      @keyframes rvShake{0%,100%{transform:rotate(0) scale(1)}25%{transform:rotate(-9deg) scale(1.07)}75%{transform:rotate(9deg) scale(1.07)}}
      @keyframes rvIn{0%{opacity:0;transform:scale(.55)}100%{opacity:1;transform:scale(1)}}
      .sh .iv-ev{margin:12px 0 0;padding:10px 14px;border-radius:10px;background:linear-gradient(90deg,#f59e0b,#ec4899);color:#fff;font:700 13px system-ui,sans-serif;box-shadow:0 6px 20px rgba(236,72,153,.3)}
      .sh .iv-eff{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
      .sh .iv-eff span{padding:5px 10px;border-radius:999px;font:600 12px system-ui,sans-serif;border:1px solid var(--line);background:var(--soft)}
      .sh .iv-eff .good{color:#059669} .sh .iv-eff .bad{color:#e11d48}
      .sh h3 small{color:var(--mut);font-weight:500;margin-left:4px}
      .sh .iv-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
      .sh .iv-n{position:absolute;top:6px;right:7px;font:800 11px system-ui,sans-serif;font-style:normal;padding:1px 6px;border-radius:999px;background:var(--r,#94a3b8);color:#fff;box-shadow:0 1px 3px rgba(0,0,0,.2)}
      .sh .iv-c{position:relative;border:1px solid var(--line);border-radius:12px;padding:12px 12px 10px;background:var(--bg);display:flex;flex-direction:column;align-items:center;text-align:center;gap:3px;overflow:hidden}
      .sh .iv-c::before{content:"";position:absolute;left:0;right:0;top:0;height:64px;background:radial-gradient(circle at 50% 0,color-mix(in srgb,var(--r) 32%,transparent),transparent 70%);pointer-events:none}
      .sh .iv-c::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--r)}
      .sh .iv-ic{font-size:30px;line-height:1.25;position:relative}
      .sh .iv-c b{font:700 13.5px system-ui,sans-serif;color:var(--r);position:relative}
      .sh .iv-c small{color:var(--mut);font-size:11px;min-height:28px;position:relative}
      .sh .iv-c button{margin-top:6px;width:100%;padding:6px 0;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:700 12.5px system-ui,sans-serif;cursor:pointer;position:relative}
      .sh .iv-empty{color:var(--mut);font-size:12.5px;padding:6px 0 4px}
      .sh .iv-odds{display:flex;flex-wrap:wrap;gap:12px;margin-top:18px;font-size:11px;color:var(--mut)}
      .sh .iv-odds i{display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--r);margin-right:5px}
      .sh .iv-aim{margin-top:12px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}
      .sh .iv-aim-h{display:flex;align-items:center;justify-content:space-between;font:700 13.5px system-ui,sans-serif}
      .sh .iv-aim input{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:500 13px system-ui,sans-serif;margin:8px 0;outline:none}
      .sh .iv-aim input:focus{border-color:#6366f1}
      .sh .iv-ppl{max-height:260px;overflow:auto;display:flex;flex-direction:column;gap:2px}
      .sh .iv-ppl button{text-align:left;border:0;background:none;color:var(--fg);font:600 13px system-ui,sans-serif;padding:7px 10px;border-radius:7px;cursor:pointer;display:flex;justify-content:space-between;gap:10px}
      .sh .iv-ppl button:hover{background:var(--hi)}
      .sh .iv-ppl button small{color:var(--mut);font-weight:500}
      .sh .iv-ppl .hide{display:none}
      .sh .iv-streak{margin-top:12px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft);display:flex;flex-direction:column;gap:7px}
      .sh .iv-streak b{display:block;font:800 15px system-ui,sans-serif}
      .sh .iv-streak small{color:var(--mut);font-size:11.5px}
      .sh .iv-bar{height:7px;border-radius:999px;background:var(--line);overflow:hidden}
      .sh .iv-bar i{display:block;height:100%;background:linear-gradient(90deg,#f97316,#facc15);border-radius:999px}
      .sh .iv-trade{display:flex;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap}
      .sh .iv-trade button{padding:7px 14px;border-radius:9px;border:1px solid var(--line);font:700 12.5px system-ui,sans-serif;cursor:pointer}
      .sh .iv-trade small{color:var(--mut);font-size:11.5px}
      .sh .iv-set{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft);cursor:pointer;margin-bottom:8px}
      .sh .iv-set input{margin-top:3px;width:16px;height:16px;accent-color:#6366f1}
      .sh .iv-set b{display:block;font:700 13.5px system-ui,sans-serif}
      .sh .iv-set small{color:var(--mut);font-size:12px}
      .pq-drop.feed{top:auto;bottom:90px;left:auto;right:16px;transform:none;animation:dpInR .6s cubic-bezier(.2,1.3,.4,1) both;padding:10px 18px 10px 12px}
      .pq-drop.feed.out{animation:dpOutR .4s ease forwards}
      .pq-drop.feed .dp-box{font-size:22px;width:38px;height:38px}
      .pq-drop.feed .dp-t b{font-size:14.5px}
      @keyframes dpInR{0%{opacity:0;transform:translateX(40px)}100%{opacity:1;transform:none}}
      @keyframes dpOutR{to{opacity:0;transform:translateX(30px)}}
      .pq-drop.tr-ask{cursor:default}
      .pq-drop .tr-ab{display:flex;gap:6px;margin-left:8px}
      .pq-drop .tr-ab button{padding:7px 12px;border-radius:8px;border:1px solid #2a2a38;background:#16161f;color:#fff;font:700 12.5px system-ui,sans-serif;cursor:pointer}
      .pq-drop .tr-ab button.yes{background:#6366f1;border-color:#6366f1}
      #pq-trade{z-index:2147483003}
      #pq-trade .tr-panel{width:min(760px,100%)}
      #pq-trade h2 span{font:700 18px system-ui,sans-serif}
      #pq-trade .tr-cols,#pq-trade .tr-done{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:6px}
      #pq-trade .tr-col{border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:var(--soft);min-width:0}
      #pq-trade h3{font:700 13px system-ui,sans-serif;margin:0 0 8px}
      #pq-trade h3.tr-sub{margin:12px 0 8px}
      #pq-trade .tr-coins{display:flex;align-items:center;gap:6px;margin-bottom:10px;font-size:13px}
      #pq-trade .tr-coins input{width:110px;padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:600 13px system-ui,sans-serif}
      #pq-trade .tr-coins small{color:var(--mut)}
      #pq-trade .tr-chips{display:flex;flex-wrap:wrap;gap:6px}
      #pq-trade .tr-chip{display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:600 12px system-ui,sans-serif;cursor:pointer}
      #pq-trade span.tr-chip{cursor:default}
      #pq-trade .tr-chip.on{border-color:var(--r);box-shadow:0 0 0 1px var(--r) inset;background:color-mix(in srgb,var(--r) 14%,var(--bg))}
      #pq-trade .tr-chip i{width:14px;height:14px;border-radius:4px;display:inline-block}
      #pq-trade .tr-none{color:var(--mut);font-size:12px}
      #pq-trade .tr-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:14px}
      #pq-trade .tr-foot button{padding:9px 20px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:800 13px system-ui,sans-serif;cursor:pointer}
      #pq-trade .tr-foot button.buy{background:#6366f1;border-color:#6366f1;color:#fff}
      #pq-trade .tr-foot button:disabled{opacity:.6;cursor:default}
      #pq-trade #tr-st{font:600 13px system-ui,sans-serif}
      @media (max-width:640px){#pq-trade .tr-cols,#pq-trade .tr-done{grid-template-columns:1fr}}
      .sh .lb-tabs .sh-n{font-style:normal;font-size:10.5px;background:#6366f1;color:#fff;border-radius:999px;padding:0 6px;margin-left:3px}
      .sh .sh-top{gap:12px}
      .sh .sh-top .lb-tabs{flex:1;width:auto;max-width:max-content}
      .sh .sh-coins{display:flex;align-items:center;gap:6px;padding:6px 12px;margin-left:auto}
      .sh .sh-coins b{display:inline;font:800 17px system-ui,sans-serif}
      .sh h3{display:flex;align-items:center;gap:6px}
      .pq-lbx .ii{width:16px;height:16px;border-radius:50%;border:1px solid var(--line);background:var(--soft);color:var(--mut);font:700 10px/14px system-ui,sans-serif;padding:0;cursor:pointer;flex:none;display:inline-grid;place-items:center}
      .pq-lbx .ii:hover{color:var(--fg);border-color:var(--mut)}
      .ii-pop{position:fixed;z-index:2147483005;width:260px;background:var(--bg);color:var(--fg);border:1px solid var(--line);border-radius:12px;box-shadow:0 14px 40px rgba(0,0,0,.22);padding:12px 14px;font:500 12.5px/1.45 system-ui,sans-serif}
      .ii-pop b{display:block;font:700 13px system-ui,sans-serif;margin-bottom:6px}
      .ii-pop p{margin:6px 0 0;color:var(--mut)}
      .ii-pop .ii-r{display:flex;align-items:center;gap:7px;padding:2px 0}
      .ii-pop .ii-r i{width:8px;height:8px;border-radius:2px;flex:none}
      .ii-pop .ii-r span{margin-left:auto;color:var(--mut);text-align:right;font-variant-numeric:tabular-nums;padding-left:10px}
      .sh .iv-top{display:flex;align-items:center;gap:8px;margin-top:14px}
      .sh .iv-top .iv-streak{flex:1;margin:0;flex-direction:row;align-items:center;gap:10px;padding:9px 12px}
      .sh .iv-streak b{font:800 14px system-ui,sans-serif;white-space:nowrap}
      .sh .iv-streak .iv-bar{flex:1}
      .sh .iv-streak small{white-space:nowrap;font-variant-numeric:tabular-nums}
      .sh .iv-tr{width:40px;height:40px;border-radius:10px;border:1px solid var(--line);background:var(--soft);font-size:18px;cursor:pointer}
      .sh .iv-tr:hover{background:var(--hi)}
      .sh .iv-c{padding:12px 10px 10px}
      .sh .iv-c b{font-size:13px}
      .sh .iv-empty{color:var(--mut)}
      .sh .iv-sets{display:flex;flex-direction:column;gap:6px;margin-top:14px;max-width:360px}
      .sh .iv-set{justify-content:space-between;align-items:center;margin:0;font:600 13.5px system-ui,sans-serif}
      .sh .iv-set input{margin:0}
      .sh .sh-only.pass{background:linear-gradient(90deg,#e4ae39,#f59e0b);color:#1c1400}
      .sh .sh-ct{justify-content:space-between}
      .sh .sh-ct > div:nth-child(2){flex:1}
      .sh .sh-crate .ii{border-color:#2a2a38;background:#16161f;color:#94a3b8}
      .sh .bp-head{display:flex;align-items:center;justify-content:space-between;margin-top:16px}
      .sh .bp-name{display:flex;align-items:center;gap:8px}
      .sh .bp-name b{font:800 18px system-ui,sans-serif}
      .sh .bp-name small{color:var(--mut);font-size:12px}
      .sh .bp-own{color:#10b981;font:800 15px system-ui,sans-serif}
      .sh .bp-buy{padding:8px 16px;border-radius:9px;border:0;font:800 13px system-ui,sans-serif;cursor:pointer}
      .sh .bp-lv{display:flex;align-items:center;gap:12px;margin:14px 0 12px}
      .sh .bp-n{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;font:800 17px system-ui,sans-serif;background:linear-gradient(135deg,#e4ae39,#f59e0b);color:#1c1400}
      .sh .bp-bar{flex:1;height:8px;border-radius:999px;background:var(--line);overflow:hidden}
      .sh .bp-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#e4ae39,#f59e0b)}
      .sh .bp-x{color:var(--mut);font:600 12px system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
      .sh .bp-track{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 10px;scroll-behavior:smooth}
      .sh .bp-t{position:relative;flex:none;width:72px;height:88px;border-radius:12px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;overflow:hidden}
      .sh .bp-t::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--r);opacity:.5}
      .sh .bp-t small{position:absolute;top:5px;left:7px;color:var(--mut);font:700 10.5px system-ui,sans-serif}
      .sh .bp-t .bp-ic{font-size:24px;line-height:1}
      .sh .bp-t em{font:700 10.5px system-ui,sans-serif;font-style:normal;color:var(--mut);min-height:12px}
      .sh .bp-t.big{width:96px;background:radial-gradient(circle at 50% 30%,color-mix(in srgb,var(--r) 25%,transparent),var(--soft) 70%)}
      .sh .bp-sw{display:block;width:44px;height:26px;border-radius:6px;border:1px solid rgba(255,255,255,.2)}
      .sh .bp-t.reach{border-color:var(--r)}
      .sh .bp-t.got{border-color:var(--r);background:color-mix(in srgb,var(--r) 12%,var(--bg))}
      .sh .bp-t.got::before{content:"✓";position:absolute;top:4px;right:7px;color:#10b981;font:800 11px system-ui,sans-serif}
      .sh .bp-t.got::after{opacity:1}
      .sh .bp-t.next{outline:2px solid #e4ae39;outline-offset:1px}
      .sh .bp-track.locked .bp-t:not(.reach){opacity:.55}
      .pq-drop .dp-box .bp-sw{width:38px;height:24px;border-radius:6px;display:block}
      .sh .sp-card{margin:28px auto 8px;max-width:640px;padding:28px 24px 20px;border-radius:18px;background:#0b0b12;color:#e2e8f0;border:1px solid #20202c;display:flex;flex-direction:column;align-items:center;gap:12px;box-shadow:inset 0 0 60px rgba(168,85,247,.12)}
      .sh .sp-box{font-size:64px;line-height:1;filter:drop-shadow(0 0 24px rgba(168,85,247,.6));animation:spFloat 3s ease-in-out infinite}
      .sh .sp-name{display:flex;align-items:center;gap:8px}
      .sh .sp-card .cr-win{align-self:stretch;margin:4px 0}
      .sh .sp-card .cr-res{min-height:20px}
      .sh .sp-name b{font:800 18px system-ui,sans-serif;color:#fff}
      .sh .sp-card .ii{border-color:#2a2a38;background:#16161f;color:#94a3b8}
      .sh .sp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;max-width:300px}
      .sh .sp-row i{width:26px;height:16px;border-radius:4px;border-bottom:2px solid var(--r)}
      .sh .sp-go{padding:11px 28px;border-radius:11px;border:0;font:800 14px system-ui,sans-serif;cursor:pointer;background:linear-gradient(90deg,#6366f1,#a855f7) !important;color:#fff;box-shadow:0 8px 24px rgba(139,92,246,.35)}
      .sh .sp-go:disabled{opacity:.45;cursor:default}
      .sh .sp-card small{color:#64748b;font-size:11.5px}
      @keyframes spFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
      .sh .ch-wrap{display:grid;grid-template-columns:240px 1fr;gap:14px;margin-top:14px;height:min(460px,60vh)}
      .sh .ch-left{display:flex;flex-direction:column;gap:4px;overflow:auto;min-width:0}
      .sh .ch-add{align-self:flex-start;padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:700 12px system-ui,sans-serif;cursor:pointer;margin-bottom:4px}
      .sh .ch-find .iv-ppl{max-height:200px}
      .sh .ch-q{width:100%;box-sizing:border-box;padding:7px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:500 12.5px system-ui,sans-serif;margin-bottom:6px;outline:none}
      .sh .ch-req{display:flex;align-items:center;gap:6px;padding:7px 10px;border-radius:9px;background:var(--hi);font:600 12.5px system-ui,sans-serif}
      .sh .ch-req span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .sh .ch-req button{width:26px;height:26px;border-radius:7px;border:1px solid var(--line);background:var(--bg);color:var(--fg);cursor:pointer;font-weight:800}
      .sh .ch-req button.buy{background:#6366f1;border-color:#6366f1;color:#fff}
      .sh .ch-f{position:relative;text-align:left;border:0;background:none;border-radius:9px;padding:8px 10px;cursor:pointer;color:var(--fg);display:grid;grid-template-columns:1fr auto;gap:2px 8px}
      .sh .ch-f:hover,.sh .ch-f.on{background:var(--hi)}
      .sh .ch-f b{font:700 13px system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .sh .ch-f i{font-style:normal;background:#6366f1;color:#fff;border-radius:999px;padding:0 7px;font:700 11px/18px system-ui,sans-serif}
      .sh .ch-f small{grid-column:1/-1;color:var(--mut);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .sh .ch-out{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}
      .sh .ch-out span{font-size:11px;color:var(--mut);background:var(--soft);border:1px solid var(--line);border-radius:999px;padding:2px 4px 2px 9px}
      .sh .ch-out button{border:0;background:none;color:var(--mut);cursor:pointer;font-size:11px}
      .sh .ch-right{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:12px;background:var(--soft);min-width:0;overflow:hidden}
      .sh .ch-none{margin:auto;font-size:40px;opacity:.25}
      .sh .ch-hd{display:flex;align-items:center;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line);background:var(--bg)}
      .sh .ch-hd b{font:800 14px system-ui,sans-serif}
      .sh .ch-rm{border:0;background:none;color:var(--mut);cursor:pointer;font-size:16px}
      .sh .ch-msgs{flex:1;overflow:auto;padding:12px 14px;display:flex;flex-direction:column;gap:4px}
      .sh .ch-m{max-width:75%;align-self:flex-start;background:var(--bg);border:1px solid var(--line);padding:7px 11px;border-radius:14px 14px 14px 4px;font:500 13px/1.4 system-ui,sans-serif;overflow-wrap:anywhere}
      .sh .ch-m.me{align-self:flex-end;background:#6366f1;border-color:#6366f1;color:#fff;border-radius:14px 14px 4px 14px}
      .sh .ch-day{align-self:center;color:var(--mut);font-size:11px;margin:6px 0}
      .sh .ch-in{display:flex;gap:6px;padding:10px;border-top:1px solid var(--line);background:var(--bg)}
      .sh .ch-in input{flex:1;min-width:0;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:500 13px system-ui,sans-serif;outline:none}
      .sh .ch-in input:focus{border-color:#6366f1}
      .sh .ch-in button{width:40px;border-radius:10px;border:0;background:#6366f1;color:#fff;font:800 15px system-ui,sans-serif;cursor:pointer}
      .pq-drop.feed .dp-t span{display:block;max-width:280px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      @media (max-width:640px){.sh .ch-wrap{grid-template-columns:1fr;height:auto}.sh .ch-right{height:380px}}
      .pq-lbx .lb-bd{font-style:normal;font-size:12px;margin-left:5px;letter-spacing:1px}
      .sh .sh-skin{position:relative}
      .sh .sh-anim{font-style:normal;font-size:11px;color:#ff4d6d;vertical-align:1px}
      .sh .sh-chips{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 4px}
      .sh .sh-chip{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:var(--soft);color:var(--fg);border-radius:999px;padding:5px 12px;font:600 12px system-ui,sans-serif;cursor:pointer;margin:0}
      .sh .sh-chip.on{background:var(--fg);color:var(--bg);border-color:var(--fg)}
      .sh .sh-chip i{width:9px;height:9px;border-radius:3px;display:block}
      .sh .sh-gh{display:flex;align-items:center;gap:8px;margin:18px 0 8px;font:700 12.5px system-ui,sans-serif}
      .sh .sh-gh i{width:10px;height:10px;border-radius:3px;display:block}
      .sh .sh-gh small{color:var(--mut);font-weight:600}
      .sh .sh-skin .sh-try{opacity:0;transition:opacity .15s}
      .sh .sh-skin:hover .sh-try,.sh .sh-skin .sh-try:focus-visible{opacity:1}
      .sh .sh-color{box-shadow:0 0 0 1px rgba(255,0,52,.35),0 0 18px rgba(255,0,52,.16)}
      .sh .sh-try{position:absolute;top:6px;right:6px;width:26px;height:22px;border-radius:7px;border:0;background:rgba(0,0,0,.45);color:#fff;font-size:12px;cursor:pointer;padding:0;margin:0}
      .sh .sh-skin .sh-try{margin:0}
      .sh .sp-list{max-width:640px;margin:10px auto 0;display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px}
      .sh .sp-it{position:relative;display:flex;align-items:center;gap:8px;padding:7px 38px 7px 8px;border:1px solid var(--line);border-left:3px solid var(--r);border-radius:9px;background:var(--soft);font:600 12.5px system-ui,sans-serif}
      .sh .sp-it i{width:36px;height:22px;border-radius:5px;flex:none;border:1px solid rgba(0,0,0,.15)}
      .sh .sp-it b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .sh .sp-it small{color:var(--mut);font-variant-numeric:tabular-nums}
      .sh .sp-it em{font-style:normal;color:#10b981;font-weight:800}
      .sh .sp-it .sh-try{top:50%;transform:translateY(-50%);right:6px;background:var(--bg);color:var(--fg);border:1px solid var(--line)}
      #pq-try{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483005;display:flex;align-items:center;gap:10px;padding:9px 10px 9px 16px;border-radius:999px;background:#0f172a;color:#fff;font:600 13px system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.35)}
      #pq-try button{border:0;border-radius:999px;padding:6px 12px;background:#6366f1;color:#fff;font:700 12px system-ui,sans-serif;cursor:pointer}
      .sh .qs{margin:14px 0 6px;padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:var(--soft);display:flex;flex-direction:column;gap:7px}
      .sh .qs-h{display:flex;align-items:center;gap:8px;margin-top:2px}
      .sh .qs-h b{font:800 13px system-ui,sans-serif} .sh .qs-h small{color:var(--mut);font-size:11px}
      .sh .qs-r{display:grid;grid-template-columns:minmax(0,1.4fr) 1fr auto auto;align-items:center;gap:10px;font:600 12.5px system-ui,sans-serif}
      .sh .qs-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .sh .qs-bar{height:6px;border-radius:999px;background:var(--line);overflow:hidden}
      .sh .qs-bar i{display:block;height:100%;background:linear-gradient(90deg,#10b981,#34d399);border-radius:999px}
      .sh .qs-p{color:var(--mut);font-size:11.5px;font-variant-numeric:tabular-nums;min-width:52px;text-align:right}
      .sh .qs-x{color:#e4ae39;font:800 11.5px system-ui,sans-serif;min-width:44px;text-align:right}
      .sh .qs-r.done{opacity:.55} .sh .qs-r.done .qs-n{color:#10b981}
      .sh .ac-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:8px}
      .sh .ac{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px;padding:10px 8px;border:1px solid var(--line);border-radius:12px;background:var(--soft);opacity:.4;filter:grayscale(1)}
      .sh .ac.on{opacity:1;filter:none;border-color:#e4ae39;background:color-mix(in srgb,#e4ae39 8%,var(--bg))}
      .sh .ac span{font-size:24px} .sh .ac b{font:700 12px system-ui,sans-serif} .sh .ac small{color:var(--mut);font-size:10.5px}
      .sh .sh-only{position:absolute;top:6px;left:6px;z-index:1;font-style:normal;font:800 9.5px system-ui,sans-serif;letter-spacing:.05em;color:#fff;background:linear-gradient(90deg,#d32ce6,#eb4b4b);padding:2px 7px;border-radius:999px}
      .pq-lbx .pk-idle{color:#f97316;font-weight:700} .pq-lbx .pk-idle.bad{color:#ef4444}
      .pq-lb-ov .lb-row .nm small b{font-weight:600}
      .pq-lb-ov .pk-h{font:700 13px system-ui,sans-serif;margin:18px 0 6px;color:var(--mut)}
      .pq-lb-ov .pk-h small{font-weight:500}
      .pq-lb-ov .lb-row.pk-off{opacity:.7}
      .pq-lb-ov .lb-q{width:100%;box-sizing:border-box;margin:0 0 10px;padding:8px 11px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:500 13px system-ui,sans-serif;outline:none}
      .pq-lb-ov .lb-q:focus{border-color:#6366f1}
      .pq-lb-ov .lb-row.hide{display:none}
      #pq-pk-ov .lb-panel{width:min(640px,100%)}
      #pq-pk-ov h2 span{display:flex;gap:6px}
      .pq-lb-ov .pk-date{display:flex;gap:6px;align-items:center;margin:4px 0 12px}
      .pq-lb-ov .pk-date input{padding:5px 8px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:600 13px system-ui,sans-serif;color-scheme:light dark}
      .pq-lb-ov .pk-date button{border:1px solid var(--line);background:var(--soft);color:var(--fg);font:700 13px system-ui,sans-serif;padding:5px 10px;border-radius:8px;cursor:pointer}
      .pq-lb-ov .pk-date button:disabled{opacity:.4;cursor:default}
      .pq-lb-ov .pk-sum{display:flex;gap:8px;margin:6px 0 4px}
      .pq-lb-ov .pk-sum div{flex:1;background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:8px 10px}
      .pq-lb-ov .pk-sum b{display:block;font:800 18px system-ui,sans-serif}
      .pq-lb-ov .pk-sum span{color:var(--mut);font-size:11px}
      .pq-lb-ov .pk-bars{display:flex;align-items:flex-end;gap:3px;height:156px;padding-top:4px}
      .pq-lb-ov .pk-bars div{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:3px;height:100%}
      .pq-lb-ov .pk-bars i{display:block;width:100%;border-radius:4px 4px 0 0;min-height:2px}
      .pq-lb-ov .pk-bars em{font:600 9.5px system-ui,sans-serif;font-style:normal;color:var(--mut);white-space:nowrap}
      .pq-lb-ov .pk-bars span{font-size:10px;color:var(--mut)}
      .pq-lb-ov.tv{background:var(--bg);padding:0}
      .pq-lb-ov.tv .lb-panel{width:100%;max-width:none;max-height:none;height:100%;border:0;border-radius:0;box-shadow:none;padding:28px 40px;zoom:1.35}
    `);

    function headerBtn() {
      if (!URL_ || !ME_ID) return;
      let a = document.getElementById('pq-hb');
      if (!a) {
        const nav = document.querySelector('.layout-header-navigation');
        if (!nav) return;
        a = document.createElement('a');
        a.id = 'pq-hb';
        a.href = '#';
        a.innerHTML = '<i class="far fa-coins"></i><span class="pq-hb-n"></span>';
        a.addEventListener('click', (e) => { e.preventDefault(); openProfile(); });
        const acc = nav.querySelector('.layout-header-account');
        if (acc && acc.parentNode) acc.parentNode.insertBefore(a, acc); else nav.appendChild(a);
      }
      const p = prof, now = Date.now();
      const n = a.querySelector('.pq-hb-n');
      const txt = p ? int(p.balance) : '';
      if (n.textContent !== txt) n.textContent = txt;
      const crates = p ? (p.inv || []).filter((x) => x.kind === 'crate').length : 0;
      const ev = p && ((p.event && p.event.until > now) || (p.effects && p.effects.boostUntil > now)), frozen = p && p.effects && p.effects.frozenUntil > now;
      const boost = p && p.effects && p.effects.boostUntil > now;
      a.classList.toggle('pq-hb-new', crates > 0 || (can('chat') && (unreadOf(p) > 0 || !!(p && p.social && p.social.reqIn && p.social.reqIn.length))));
      a.classList.toggle('pq-hb-x2', !!ev);
      a.classList.toggle('pq-hb-frozen', !!frozen);
      a.title = ['Inventory · stats · shop', crates ? `${crates} crate${crates > 1 ? 's' : ''} to open` : '', p && p.event && p.event.until > now ? `event: ${evTxt(p.event)}` : '', boost ? `coin boost x2 · ${leftTxt(p.effects.boostUntil)} left` : '', frozen ? `your coins are frozen (${leftTxt(p.effects.frozenUntil)})` : ''].filter(Boolean).join(' · ');
    }
    function coinGain(diff) {
      const a = document.getElementById('pq-hb');
      if (!a || !(diff > 0.0005)) return;
      a.querySelectorAll('.pq-hb-plus').forEach((x) => x.remove());
      const f = document.createElement('span');
      f.className = 'pq-hb-plus';
      f.textContent = `+${fmt3(diff)} coins`;
      a.appendChild(f);
      setTimeout(() => f.remove(), 2900);
    }
    // every new profile goes through here: header coins, the +X, crate drops / attacks on you
    function setProf(p) {
      if (!p) return p;
      prof = p;
      try { if ((localStorage.getItem('pqsuite_skinson_v1') === '1') !== !!p.skinsOn) { if (p.skinsOn) localStorage.setItem('pqsuite_skinson_v1', '1'); else localStorage.removeItem('pqsuite_skinson_v1'); skinBuilt = false; } } catch (_) {}
      try { const m = JSON.parse(localStorage.getItem('pqsuite_noskin_v1') || '{}') || {}; if (!!m[ME_ID] !== !!p.noSkins) { if (p.noSkins) { m[ME_ID] = 1; localStorage.removeItem('pqsuite_skin_last_v1'); } else delete m[ME_ID]; localStorage.setItem('pqsuite_noskin_v1', JSON.stringify(m)); skinBuilt = false; } } catch (_) {}
      skinSave(ME_ID, p.skin, p.color);
      applySkin(p.skin, p.color);
      lsSet(LS_PROF, { id: ME_ID, at: Date.now(), p });
      if (lastBal != null && p.balance > lastBal + 0.0005) coinGain(p.balance - lastBal);
      lastBal = p.balance;
      headerBtn();
      newsCheck(p);
      if (p.trades) handleTrades(p.trades);
      chatNotify(p);
      if (p.ann) annFeed(p.ann);
      return p;
    }
    async function pollProf() {
      if (!URL_ || !ME_ID || spinning || invBusy) return;
      const c = lsGet(LS_PROF, null);
      if (c && c.id === ME_ID && c.p && Date.now() - c.at < 25000) { if (c.at !== (prof && prof._at)) { c.p._at = c.at; setProf(c.p); } return; }
      try { await loadProfile(); } catch (_) {}
    }

    // ---------- something happened to you: a crate dropped, someone froze you, your shield blocked it ----------
    const newsQ = [];
    let newsBusy = false;
    function newsCheck(p) {
      const all = lsGet(LS_NEWS, null) || {};
      const seen = +all[ME_ID] || 0;
      const fresh = (p.news || []).filter((x) => x.at > seen).sort((a, b) => a.at - b.at);
      if (!fresh.length) return;
      const max = fresh[fresh.length - 1].at;
      all[ME_ID] = max;
      lsSet(LS_NEWS, all); // other tabs don't show it again
      newsQ.push(...fresh.slice(-6));
      showNews();
      fetch(`${URL_}/seen`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ME_ID, at: max }) }).catch(() => {});
    }
    async function showNews() {
      if (newsBusy || !newsQ.length) return;
      newsBusy = true;
      const x = newsQ.shift();
      const map = x.from ? await names().catch(() => ({})) : {};
      const who = escHtml(map[x.from] || 'someone');
      const el = document.createElement('div');
      el.className = 'pq-drop';
      let open = 'inv';
      if (x.kind === 'crate') {
        el.classList.add('t-' + x.tier);
        el.style.setProperty('--r', TIER_COL[x.tier] || '#94a3b8');
        el.innerHTML = `<div class="dp-box">${TIER_ICON[x.tier] || '📦'}</div><div class="dp-t"><small>${x.pity ? (x.tier === 'rare' ? 'pity crate · no rare in a long time' : 'pity crate · 50 rolls without a crate') : 'crate dropped'}</small><b>${escHtml(tierName(x.tier))} crate</b><span>1/${int(x.one || tierOne(x.tier))}</span></div>`;
      } else if (x.kind === 'feed') {
        const fm = await names().catch(() => ({}));
        el.classList.add('t-' + x.tier, 'feed');
        el.style.setProperty('--r', TIER_COL[x.tier] || '#94a3b8');
        el.innerHTML = `<div class="dp-box">${TIER_ICON[x.tier] || '🎁'}</div><div class="dp-t"><small>live drop</small><b>${escHtml(fm[x.id] || 'someone')} · ${escHtml(tierName(x.tier) || x.tier)} crate</b><span>1/${int(tierOne(x.tier))}</span></div>`;
        open = null;
      } else if (x.kind === 'streak') {
        el.style.setProperty('--r', '#f97316');
        el.innerHTML = `<div class="dp-box">🔥</div><div class="dp-t"><small>streak goal hit</small><b>Day ${int(x.n)} streak</b><span>+${int(x.coins)} coins${x.tier ? ` · ${escHtml(tierName(x.tier))} crate` : ''}</span></div>`;
      } else if (x.kind === 'idle') {
        el.style.setProperty('--r', '#f97316');
        el.classList.add('feed');
        el.innerHTML = `<div class="dp-box">💤</div><div class="dp-t"><small>idle ${int(x.min)} min</small><b>${escHtml(x.name)}</b>${x.batch ? `<span>batch ${int(x.batch.items)}/${int(x.batch.total)}</span>` : ''}</div>`;
        open = null;
        el.addEventListener('click', () => openPk(false));
      } else if (x.kind === 'quest') {
        el.style.setProperty('--r', '#10b981');
        el.innerHTML = `<div class="dp-box">✅</div><div class="dp-t"><small>${x.per === 'weekly' ? 'weekly' : 'daily'} quest done</small><b>${escHtml(x.name)}</b><span>+${int(x.xp)} XP</span></div>`;
        open = 'pass';
      } else if (x.kind === 'ach') {
        el.style.setProperty('--r', '#e4ae39');
        el.classList.add('t-legendary');
        el.innerHTML = `<div class="dp-box">${escHtml(x.icon)}</div><div class="dp-t"><small>achievement</small><b>${escHtml(x.name)}</b><span>${escHtml(x.desc)}</span></div>`;
        open = 'stats';
      } else if (x.kind === 'chat' || x.kind === 'freq') {
        el.style.setProperty('--r', '#6366f1');
        el.classList.add('feed');
        el.innerHTML = x.kind === 'chat' ? `<div class="dp-box">💬</div><div class="dp-t"><small>${escHtml(nameOf(x.from))}</small><span>${escHtml(x.text)}</span></div>` : `<div class="dp-box">🤝</div><div class="dp-t"><small>friend request</small><b>${escHtml(nameOf(x.from))}</b></div>`;
        open = 'chat';
        if (x.kind === 'chat') el.dataset.chat = x.from;
      } else if (x.kind === 'pass') {
        el.style.setProperty('--r', '#e4ae39');
        el.innerHTML = `<div class="dp-box">${rewardIc(x)}</div><div class="dp-t"><small>pass level${x.free ? ' · free track' : ''}</small><b>${int(x.lv)}</b><span>${escHtml(rewardTxt(x))}</span></div>`;
        open = 'pass';
      } else if (x.kind === 'login') {
        el.style.setProperty('--r', '#10b981');
        el.innerHTML = `<div class="dp-box">${x.crate ? '🎁' : '📅'}</div><div class="dp-t"><small>daily login · day ${int(x.n)}</small><b>${x.crate ? `${escHtml(tierName(x.crate))} crate` : `+${int(x.coins)} coins`}</b><span>day ${((x.n - 1) % 7) + 1} of 7 · day 7 = a crate</span></div>`;
        if (!x.crate) open = null;
      } else if (x.kind === 'teamq') {
        el.style.setProperty('--r', TIER_COL[x.tier] || '#10b981');
        el.innerHTML = `<div class="dp-box">🤝</div><div class="dp-t"><small>team quest done${x.wh ? ' · ' + escHtml(x.wh) : ''}</small><b>${escHtml(tierName(x.tier))} crate for everyone</b><span>${int(x.target)} picklists together</span></div>`;
      } else if (x.kind === 'milestone') {
        el.style.setProperty('--r', TIER_COL[x.tier] || '#e4ae39');
        el.classList.add('t-legendary');
        el.innerHTML = `<div class="dp-box">${x.what === 'batches' ? '⛏️' : '📦'}</div><div class="dp-t"><small>milestone</small><b>${int(x.n)} ${x.what === 'batches' ? 'batches picked' : 'picklists closed'}</b><span>+${int(x.coins)} coins · ${escHtml(tierName(x.tier))} crate</span></div>`;
        open = 'inv';
      } else if (x.kind === 'err') {
        el.style.setProperty('--r', '#f59e0b');
        el.innerHTML = `<div class="dp-box">⚠️</div><div class="dp-t"><small>shipment error</small><b>+${fmt(x.pts)} pts</b><span>half the points, you did the work</span></div>`;
        open = null;
      } else if (x.kind === 'toast') {
        el.style.setProperty('--r', '#6366f1');
        el.innerHTML = `<div class="dp-t"><span>${escHtml(x.msg)}</span></div>`;
        open = null;
      } else {
        const d = itemDef(x.item), blocked = x.kind === 'blocked';
        el.style.setProperty('--r', blocked ? '#10b981' : '#ef4444');
        const what = blocked ? 'your shield is used up' : x.item === 'freeze' ? `no coins for ${x.until ? leftTxt(x.until) : '20 min'}` : x.item === 'skinoff' ? `your skin is off for ${x.until ? leftTxt(x.until) : '30 min'}` : x.item === 'steal' ? `they wear your skin for ${x.until ? leftTxt(x.until) : '1 hour'} · you get it back after` : '';
        el.innerHTML = `<div class="dp-box">${blocked ? '🛡️' : ITEM_ICON[x.item] || '⚠️'}</div><div class="dp-t"><small>${blocked ? 'blocked' : 'you got hit'}</small><b>${who} · ${escHtml(d.name)}</b><span>${what}</span></div>`;
      }
      el.title = open ? 'click to open your inventory' : '';
      el.addEventListener('click', () => { el.remove(); if (el.dataset.chat) { chWith = el.dataset.chat; chMsgs = []; } if (open) openProfile(open); });
      document.body.appendChild(el);
      setTimeout(() => { el.classList.add('out'); setTimeout(() => { el.remove(); newsBusy = false; showNews(); }, 420); }, x.kind === 'toast' ? 4000 : x.kind === 'crate' || x.kind === 'feed' ? 5200 : 7000);
    }

    // ---------- Inventory tab: crates (open) and items (use) ----------
    let invBusy = false, aimUid = null, aimQ = '';
    const post = async (path, body) => (await fetch(`${URL_}/${path}`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })).json();
    function invHtml(p) {
      const now = Date.now(), e = p.effects || {};
      const eff = [];
      if (e.boostUntil > now) eff.push(['⚡ Coin boost x2', e.boostUntil, 'good']);
      if (e.shieldUntil > now) eff.push(['🛡️ Shield on', e.shieldUntil, 'good']);
      if (e.frozenUntil > now) eff.push(['❄️ Coins frozen', e.frozenUntil, 'bad']);
      if (e.skinOffUntil > now) eff.push(['🧥 Skin off', e.skinOffUntil, 'bad']);
      if (p.stolen && p.stolen.until > now) eff.push([`🥷 Wearing ${escHtml(((tot && tot.list) || []).find((r) => r.id === String(p.stolen.from))?.name || 'someone')}'s skin`, p.stolen.until, 'good']);
      const crates = (p.inv || []).filter((x) => x.kind === 'crate').sort((a, b) => TIER_ORDER.indexOf(a.tier) - TIER_ORDER.indexOf(b.tier) || a.at - b.at);
      const items = (p.inv || []).filter((x) => x.kind === 'item');
      // the same crate tier / item stacks into one card with ×n; the button opens / uses the oldest one
      const stack = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return [...m.values()].map((g) => g.sort((a, b) => (a.at || 0) - (b.at || 0))); };
      const nBadge = (g) => (g.length > 1 ? `<i class="iv-n">×${g.length}</i>` : '');
      const crateCard = (g) => { const x = g[0]; return `<div class="iv-c" style="--r:${TIER_COL[x.tier] || '#94a3b8'}" title="${g.length > 1 ? `${g.length} crates · oldest ` : ''}${agoTxt(x.at)}">${nBadge(g)}<div class="iv-ic">${TIER_ICON[x.tier] || '📦'}</div><b>${escHtml(tierName(x.tier))}</b><div class="iv-ob"><button class="buy" data-open="${escHtml(x.uid)}">Open</button>${g.length > 1 ? `<button class="buy" data-openmany="${escHtml(g.slice(0, 10).map((c) => c.uid).join(','))}" title="open ${Math.min(10, g.length)} at once">×${Math.min(10, g.length)}</button>` : ''}</div></div>`; };
      const itemCard = (g) => { const x = g[0], d = itemDef(x.item); return `<div class="iv-c" style="--r:${ITEM_COL[x.item] || '#94a3b8'}" title="${escHtml(d.desc)}">${nBadge(g)}<div class="iv-ic">${ITEM_ICON[x.item] || '❔'}</div><b>${escHtml(d.name)}</b><button class="${d.target ? 'buy' : 'wear'}" data-use="${escHtml(x.uid)}">${d.target ? 'Use on…' : 'Use'}</button></div>`; };
      const crateStacks = stack(crates, (x) => x.tier), itemStacks = stack(items, (x) => x.item);
      let aim = '';
      if (aimUid) {
        const x = aimUid === 'TRADE' ? { item: '' } : items.find((i) => i.uid === aimUid);
        if (!x) aimUid = null;
        else {
          const d = aimUid === 'TRADE' ? { name: '🤝 Trade' } : itemDef(x.item), ql = low(aimQ);
          const ppl = ((tot && tot.list) || []).filter((r) => r.id !== ME_ID).slice().sort((a, b) => a.name.localeCompare(b.name));
          aim = `<div class="iv-aim"><div class="iv-aim-h"><span>${ITEM_ICON[x.item] || ''} ${escHtml(d.name)} ${aimUid === 'TRADE' ? 'with' : 'on'} who?</span><button class="sh-x" data-aim-x title="cancel">✕</button></div>
            <input class="iv-q" placeholder="Search a name…" value="${escHtml(aimQ)}">
            <div class="iv-ppl">${tot ? ppl.map((r) => `<button data-tg="${escHtml(r.id)}" data-n="${escHtml(low(r.name))}" class="${ql && !low(r.name).includes(ql) ? 'hide' : ''}">${escHtml(r.name)}<small>${int(r.balance)} coins</small></button>`).join('') || '<div class="iv-empty">nobody yet</div>' : '<div class="iv-empty">Loading…</div>'}</div></div>`;
        }
      }
      // sort your skins: rarity (best first) · price · name · animated first · wearing first always
      const RO = ['#e4ae39', '#eb4b4b', '#d32ce6', '#8847ff', '#4b69ff'], ro = (x) => { const i = RO.indexOf(RARITY[x.id] || '#4b69ff'); return i < 0 ? 9 : i; };
      const SORTS = { rar: ['Rarity', (a, b) => ro(a) - ro(b) || b.price - a.price], price: ['Price', (a, b) => b.price - a.price], name: ['A–Z', (a, b) => a.name.localeCompare(b.name)], anim: ['✦ Animated', (a, b) => animated(SKIN_LOOK[b.id]) - animated(SKIN_LOOK[a.id]) || ro(a) - ro(b) || b.price - a.price], got: ['Newest', (a, b) => (p.owned || []).indexOf(b.id) - (p.owned || []).indexOf(a.id)] };
      const invSort = SORTS[lsGet('pqsuite_inv_sort_v1', 'rar')] ? lsGet('pqsuite_inv_sort_v1', 'rar') : 'rar';
      const sortChips = `<div class="sh-chips">${Object.entries(SORTS).map(([k, [t]]) => `<button class="sh-chip${invSort === k ? ' on' : ''}" data-isort="${k}">${t}</button>`).join('')}</div>`;
      const mySkins = (p.skins || []).filter((s) => !s.color && (p.owned || []).includes(s.id)).sort(SORTS[invSort][1]).sort((a, b) => (b.id === p.skin) - (a.id === p.skin)), myColors = (p.skins || []).filter((s) => s.color && (p.owned || []).includes(s.id));
      return `<div class="iv-top">${streakHtml(p)}<button class="iv-tr" data-trade title="Trade">🤝</button>${ii('trade')}</div>
        ${p.event && p.event.until > now ? `<div class="iv-ev">✨ ${escHtml(evTxt(p.event))} · ${leftTxt(p.event.until)}</div>` : ''}
        ${eff.length ? `<div class="iv-eff">${eff.map(([t, u, k]) => `<span class="${k}">${t} · ${leftTxt(u)}</span>`).join('')}</div>` : ''}
        ${aim}
        <h3>Crates <small>${crates.length || ''}</small> ${ii('drops')}${crates.length > 1 ? `<button class="iv-all" data-openmany="${escHtml([...crates].sort((a, b) => (a.at || 0) - (b.at || 0)).slice(0, 10).map((c) => c.uid).join(','))}">Open ${Math.min(10, crates.length)} at once</button>` : ''}</h3>
        ${crates.length ? `<div class="iv-grid">${crateStacks.map(crateCard).join('')}</div>` : '<div class="iv-empty">–</div>'}
        <h3>Items <small>${items.length || ''}</small> ${ii('items')}</h3>
        ${items.length ? `<div class="iv-grid">${itemStacks.map(itemCard).join('')}</div>` : '<div class="iv-empty">–</div>'}
        <h3>Themes <small>${mySkins.length || ''}</small></h3>
        ${mySkins.length ? `${mySkins.length > 3 ? sortChips : ''}<div class="sh-grid">${mySkins.map((s) => skinCard(p, s)).join('')}</div>` : '<div class="iv-empty">–</div>'}
        ${myColors.length ? `<h3>Colors ${ii('colors')}</h3><div class="sh-grid">${myColors.map((s) => colorCard(p, s)).join('')}</div>` : ''}`;
    }
    function wireInv(ov) {
      ov.querySelectorAll('[data-isort]').forEach((b) => (b.onclick = () => { lsSet('pqsuite_inv_sort_v1', b.dataset.isort); showProfile(); }));
      ov.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => openDropCrate(b.dataset.open, b)));
      ov.querySelectorAll('[data-openmany]').forEach((b) => (b.onclick = () => openManyCrates(b.dataset.openmany.split(',').filter(Boolean).slice(0, 10), b)));
      ov.querySelectorAll('[data-use]').forEach((b) => (b.onclick = () => {
        const x = ((prof && prof.inv) || []).find((i) => i.uid === b.dataset.use);
        if (!x) return;
        const d = itemDef(x.item);
        if (d.target) {
          aimUid = x.uid; aimQ = '';
          showProfile();
          if (!tot || Date.now() - tot.at > 60000) loadTotals().then(() => { if (aimUid) showProfile(); });
          setTimeout(() => document.querySelector('#pq-pf-ov .iv-q')?.focus(), 30);
          return;
        }
        if (x.item === 'double' && !confirm('Start a double points event? Everyone gets x2 coins for 1 hour.')) return;
        useIt(x.uid, null, b);
      }));
      ov.querySelector('[data-aim-x]')?.addEventListener('click', () => { aimUid = null; showProfile(); });
      ov.querySelector('[data-trade]')?.addEventListener('click', () => {
        aimUid = 'TRADE'; aimQ = '';
        showProfile();
        if (!tot || Date.now() - tot.at > 60000) loadTotals().then(() => { if (aimUid) showProfile(); });
        setTimeout(() => document.querySelector('#pq-pf-ov .iv-q')?.focus(), 30);
      });
      const q = ov.querySelector('.iv-q');
      if (q) q.addEventListener('input', () => {
        aimQ = q.value;
        const ql = low(aimQ);
        ov.querySelectorAll('.iv-ppl [data-n]').forEach((r) => r.classList.toggle('hide', !!ql && !r.dataset.n.includes(ql)));
      });
      ov.querySelectorAll('[data-tg]').forEach((b) => (b.onclick = () => {
        const nm = b.firstChild ? b.firstChild.textContent : b.dataset.tg;
        if (aimUid === 'TRADE') { tradeRequest(b.dataset.tg, nm); return; }
        const x = ((prof && prof.inv) || []).find((i) => i.uid === aimUid);
        if (!x) return;
        if (!confirm(`Use ${itemDef(x.item).name} on ${nm}?`)) return;
        useIt(x.uid, b.dataset.tg, b, nm);
      }));
    }
    async function useIt(uid, target, btn, nm) {
      if (invBusy) return;
      invBusy = true;
      if (btn) btn.disabled = true;
      const x = ((prof && prof.inv) || []).find((i) => i.uid === uid);
      const d = itemDef(x && x.item);
      let j;
      try { j = await post('use', { id: ME_ID, uid, target }); } catch (e) { j = { err: 'could not reach the middle stop' }; }
      invBusy = false;
      aimUid = null;
      if (j.profile) setProf(j.profile);
      showProfile(j.err || (j.blocked ? `🛡️ ${nm || 'they'} had a shield · your ${d.name} got blocked` : target ? `${ITEM_ICON[x.item] || ''} ${d.name} used on ${nm} ✓` : `${ITEM_ICON[x.item] || ''} ${d.name} is on ✓`));
    }
    async function openDropCrate(uid, btn) {
      if (invBusy || spinning) return;
      const x = ((prof && prof.inv) || []).find((i) => i.uid === uid);
      if (!x) return;
      invBusy = true;
      if (btn) btn.disabled = true;
      const rv = openStage(TIER_COL[x.tier] || '#94a3b8', '', `${tierName(x.tier)} crate`, '');
      rv.classList.add('sf');
      const pool = (TIER_LOOT[x.tier] || TIER_LOOT.common).map((k) => (k.startsWith('c:') ? sfCoins(+k.slice(2)) : k.startsWith('s:') ? sfSkin(k.slice(2)) : sfItem(k)));
      // prizes pop right away (fast) while the middle stop decides, then it slows down onto what you got
      let j = null, g = {};
      const fin = post('open', { id: ME_ID, uid }).catch(() => ({ err: 'could not reach the middle stop' })).then((r) => {
        j = r; g = (r && r.got) || {};
        if (!r || !r.ok) return null;
        return g.kind === 'coins' ? sfCoins(g.coins) : g.kind === 'skin' ? sfSkin(g.skin) : sfItem(g.item);
      });
      shuffleTo(rv.querySelector('.rv-sf'), pool, fin, () => {
        if (!j || !j.ok) { rv.remove(); invBusy = false; showProfile((j && j.err) || 'could not open it'); return; }
        if (j.profile) setProf(j.profile);
        if (x.tier === 'legendary' || x.tier === 'epic' || g.kind === 'skin') rv.classList.add('jackpot');
        const gr = gradeOf(x.tier, g);
        rv.classList.add('g-' + gr);
        gradeFlash(gr);
        const sub = g.kind === 'skin' ? (g.dup ? `already yours · +${int(g.coins)} coins` : 'drop only skin · yours now') : g.kind === 'item' ? escHtml(itemDef(g.item).desc) : '';
        rv.querySelector('.rv-res').innerHTML = `${sub ? `<span>${sub}</span>` : ''}<div class="rv-btns">${g.kind === 'skin' && !g.dup ? '<button class="go" data-rv="wear">Wear</button>' : ''}<button data-rv="ok">Nice</button></div>`;
        rv.classList.add('open');
        const done = async (wear) => {
          rv.remove();
          invBusy = false;
          if (wear) { const r = await change('equip', g.skin).catch(() => ({ err: 'could not reach the middle stop' })); showProfile(r.err || ''); }
          else showProfile();
        };
        rv.querySelectorAll('[data-rv]').forEach((b) => (b.onclick = () => done(b.dataset.rv === 'wear')));
      });
    }
    // ---------- how good a prize is, like Genshin: blue · purple · gold ----------
    const GRADE_COL = { blue: '#5b8cff', purple: '#b26bff', gold: '#f5c542' };
    function gradeOf(tier, g) {
      g = g || {};
      const sc = g.kind === 'skin' ? RARITY[g.skin] : null;
      if (tier === 'legendary' || sc === '#e4ae39' || sc === '#eb4b4b' || (g.kind === 'coins' && g.coins >= 10000)) return 'gold';
      if (tier === 'epic' || g.kind === 'skin' || g.item === 'double' || g.item === 'steal' || (g.kind === 'coins' && g.coins >= 1500)) return 'purple';
      return 'blue';
    }
    const GRADE_RANK = { blue: 0, purple: 1, gold: 2 };
    // the whole screen flashes in the color of the best prize (gold: rays + longer)
    function gradeFlash(gr) {
      const f = document.createElement('div');
      f.className = `iv-flash g-${gr}`;
      f.innerHTML = gr === 'gold' ? '<i class="rays"></i>' : '';
      document.body.appendChild(f);
      setTimeout(() => f.remove(), gr === 'gold' ? 1900 : 1100);
    }
    // open 2–10 crates: 2–4 = a row that opens one by one, 5–10 = a grid that drops in, flashes in the best color, then every card turns
    async function openManyCrates(uids, btn) {
      if (invBusy || spinning || !uids.length) return;
      const crates = uids.map((u) => ((prof && prof.inv) || []).find((i) => i.uid === u)).filter(Boolean);
      if (!crates.length) return;
      if (crates.length === 1) return openDropCrate(crates[0].uid, btn);
      invBusy = true;
      if (btn) btn.disabled = true;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      const n = crates.length, big = n >= 5;
      const ov = document.createElement('div');
      ov.className = `iv-multi ${big ? 'mm-big' : 'mm-row'}`; // (not "row": Picqer's Bootstrap .row turned it into a flex row)
      ov.style.setProperty('--n', String(big ? Math.ceil(n / 2) : n));
      ov.innerHTML = `<div class="mm-t">${n} crates</div><div class="mm-g">${crates.map((c, i) => `<div class="mm-c" style="--r:${TIER_COL[c.tier] || '#94a3b8'};--i:${i}"><div class="mm-in"><div class="mm-f"><div class="mm-ic">${TIER_ICON[c.tier] || '📦'}</div><b>${escHtml(tierName(c.tier))}</b></div><div class="mm-b"></div></div></div>`).join('')}</div><div class="mm-res"></div>`;
      document.body.appendChild(ov);
      const j = await post('open', { id: ME_ID, uids: crates.map((c) => c.uid) }).catch(() => ({ err: 'could not reach the middle stop' }));
      if (!j || !j.ok) { ov.remove(); invBusy = false; if (j && j.profile) setProf(j.profile); showProfile((j && j.err) || 'could not open them'); return; }
      if (j.profile) setProf(j.profile);
      const byUid = new Map(j.all.map((r) => [r.uid, r]));
      const res = crates.map((c) => byUid.get(c.uid)).filter(Boolean);
      const grades = res.map((r) => gradeOf(r.tier, r.got));
      const best = grades.reduce((a, b) => (GRADE_RANK[b] > GRADE_RANK[a] ? b : a), 'blue');
      const cards = [...ov.querySelectorAll('.mm-c')];
      // the back of each card = the prize
      res.forEach((r, i) => {
        const g = r.got || {}, gr = grades[i];
        const it = g.kind === 'coins' ? sfCoins(g.coins) : g.kind === 'skin' ? sfSkin(g.skin) : sfItem(g.item);
        const sub = g.kind === 'skin' && g.dup ? `<small>dupe · +${int(g.coins)}</small>` : '';
        cards[i].querySelector('.mm-b').innerHTML = `<div class="mm-pz g-${gr}" style="--c:${it.col}">${it.html}${sub}</div>`;
      });
      // shake → flash → turn
      await wait(big ? 900 : 500);
      ov.classList.add('shake');
      await wait(big ? 1100 : 700);
      ov.classList.add('g-' + best);
      gradeFlash(best);
      await wait(best === 'gold' ? 1200 : 700);
      for (let i = 0; i < cards.length; i++) {
        if (!ov.isConnected) break;
        cards[i].classList.add('turn', 'g-' + grades[i]);
        await wait(big ? (grades[i] === 'blue' ? 140 : 420) : 420);
      }
      // what you got in total
      const coins = res.reduce((a, r) => a + (r.got && r.got.kind === 'coins' ? r.got.coins : r.got && r.got.dup ? r.got.coins : 0), 0);
      const items = res.filter((r) => r.got && r.got.kind === 'item').length, skins = res.filter((r) => r.got && r.got.kind === 'skin' && !r.got.dup).length;
      ov.querySelector('.mm-res').innerHTML = `<span>${[coins ? `+${int(coins)} coins` : '', items ? `${items} item${items > 1 ? 's' : ''}` : '', skins ? `${skins} new skin${skins > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ')}</span><button data-mm="ok">Nice</button>`;
      ov.classList.add('done');
      const close = () => { ov.remove(); invBusy = false; showProfile(); };
      ov.querySelector('[data-mm="ok"]').onclick = close;
      ov.addEventListener('click', (e) => { if (e.target === ov && ov.classList.contains('done')) close(); });
    }
    // ---------- opening: things pop up one after another, slower and slower, until it lands on what you get ----------
    const TIER_LOOT = {
      common: ['c:80', 'boost', 'shield', 'c:140'], uncommon: ['c:300', 'boost', 'shield', 'freeze', 'skinoff', 'steal', 'c:450'],
      rare: ['c:1200', 'freeze', 'skinoff', 'steal', 'double', 's:phantom', 'c:1800'], epic: ['c:4000', 'double', 'steal', 's:phantom', 's:inferno', 'c:5500'],
      legendary: ['c:12000', 'double', 's:inferno', 's:celestial', 'c:18000'],
    };
    const sfCoins = (n) => ({ col: '#e4ae39', html: `<div class="sf-ic">🪙</div><b>${int(n)}</b>` });
    const sfItem = (k) => ({ col: ITEM_COL[k] || '#94a3b8', html: `<div class="sf-ic">${ITEM_ICON[k] || '❔'}</div><b>${escHtml(itemDef(k).name)}</b>` });
    const sfSkin = (id) => ({ col: RARITY[id] || '#94a3b8', html: `<div class="sf-sw" style="background:${swOf(id)}"></div><b>${escHtml(nameOfSkin(id))}</b>` });
    function openStage(col, icon, title, odds) {
      const rv = document.createElement('div');
      rv.className = 'iv-rev';
      rv.style.setProperty('--r', col);
      rv.innerHTML = `<div class="rv-box">${icon}</div><div class="rv-tier">${escHtml(title)}</div><div class="rv-odds">${escHtml(odds)}</div><div class="rv-sf"></div><div class="rv-res"></div>`;
      document.body.appendChild(rv);
      return rv;
    }
    function shuffleTo(box, pool, fin, done) {
      let delay = 55, last = -1, prize, ready = false;
      const t0 = Date.now();
      Promise.resolve(fin).then((x) => { prize = x; ready = true; });
      const show = (it, win) => { box.style.setProperty('--r', it.col); box.innerHTML = `<div class="sf-it${win ? ' win' : ''}">${it.html}</div>`; };
      const step = () => {
        if (!box.isConnected) return;
        if (ready && !prize) { done(); return; } // failed
        if (delay > 560) { show(prize, true); setTimeout(done, 700); return; }
        let k;
        do { k = Math.floor(Math.random() * pool.length); } while (pool.length > 1 && k === last);
        last = k;
        show(pool[k], false);
        if (ready && Date.now() - t0 > 500) delay *= 1.16;
        setTimeout(step, delay);
      };
      step();
    }


    // ---------- idle alert (people with the picker dashboard): a picker didn't collect anything for 8 min, again every 8 min ----------
    // idle is counted from their last pick (live.last) to now on this PC, not the minute the worker sent along
    const IDLE_MIN = 8, LS_IDLE = 'pqsuite_idle_seen_v2';
    function idleCheck(list) {
      if (!can('pickStats') || C.idleAlert === false) return;
      list = picksIn(list || [], homeWh()); // 2 warehouses: only the pickers where you work (or your warehouse setting)
      const seen = lsGet(LS_IDLE, null) || {};
      let changed = false;
      for (const r of list || []) {
        const L = r.live;
        if (!L || !L.last) continue;
        const min = Math.floor((Date.now() - L.last) / 60000);
        if (min < IDLE_MIN || min >= 60) continue;
        const key = `${r.id}:${L.last}:${Math.floor(min / IDLE_MIN)}`; // 8, 16, 24… min: one alert each
        if (seen[key]) continue;
        seen[key] = Date.now(); changed = true;
        newsQ.push({ kind: 'idle', id: r.id, name: r.name, min, batch: L.batch, at: Date.now() });
      }
      if (changed) { for (const k of Object.keys(seen)) if (Date.now() - seen[k] > 4 * 3600000) delete seen[k]; lsSet(LS_IDLE, seen); showNews(); }
    }
    // between two polls (30 s) the clock keeps going: check again every 15 s on what we have
    setInterval(() => { try { if (data && data.picks && !document.hidden) idleCheck(data.picks); } catch (e) {} }, 15000);

    // ---------- live feed: everyone sees epic + legendary drops (turn off in 🪙 → ⚙) ----------
    const LS_FEED = 'pqsuite_feed_seen_v1';
    // what an event gives, short: "Triple coins · x3 coins · x2 drops"
    function evTxt(e) { const parts = [(e.x == null ? 2 : e.x) > 1 ? `x${e.x == null ? 2 : e.x} coins` : '', e.luck > 1 ? `x${e.luck} drops` : '', e.xp > 1 ? `x${e.xp} pass XP` : ''].filter(Boolean).join(' · '); return e.name && e.name !== parts ? `${e.name} · ${parts}` : parts; }
    // a new event started: tell everyone once (a card at the top, like an announcement)
    function eventCheck(e) {
      if (!e || !(e.until > Date.now()) || !e.name) return; // the Double points item has its own pop-up
      const k = 'pqsuite_event_seen_v1', id = `ev${e.until}${e.name}`;
      if (lsGet(k, '') === id) return;
      lsSet(k, id);
      ANN.q.push({ id, local: true, at: Date.now(), title: '🎉 EVENT', text: `${evTxt(e)}\nfor ${leftTxt(e.until)}`, to: 'all', by: '' });
      annShow();
    }
    function feedCheck(feed) {
      if (!Array.isArray(feed) || !feed.length) return;
      const seen = +lsGet(LS_FEED, 0) || 0;
      const max = Math.max(...feed.map((x) => x.at));
      if (max <= seen) return;
      lsSet(LS_FEED, max); // other tabs: already shown
      if (C.feed === false) return;
      feed.filter((x) => x.at > seen && Date.now() - x.at < 15 * 60000 && String(x.id) !== ME_ID && !proxies.has(String(x.id)))
        .sort((a, b) => a.at - b.at).slice(-3).forEach((x) => newsQ.push({ ...x, kind: 'feed' }));
      showNews();
    }

    // ---------- streak + pity (inventory top, stats tab) ----------
    function streakHtml(p) {
      const s = p.streak;
      if (!s) return '<span></span>';
      const done = s.day === todayStr(), pct = Math.min(100, Math.round(((s.today || 0) / (s.goal || 100)) * 100));
      return `<div class="iv-streak" title="best ${s.best || 0}"><b>🔥 ${s.n || 0}</b><div class="iv-bar"><i style="width:${done ? 100 : pct}%"></i></div><small>${done ? '✓' : `${fmt(s.today)} / ${s.goal}`}</small>${ii('streak')}</div>`;
    }


    // ---------- 👁 try a skin for 10 sec (only on your screen) ----------
    let tryT = null;
    function trySkin(id, color) {
      if ((flagOff('skins') || !can('skins')) && !skinsOnMe()) return toast('skins are off right now');
      if (noSkinMe()) return toast('skins are off for you');
      clearInterval(tryT);
      document.getElementById('pq-try')?.remove();
      close('pq-pf-ov');
      skinBuilt = false;
      applySkin(id, color);
      let left = 10;
      const pill = document.createElement('div');
      pill.id = 'pq-try';
      pill.innerHTML = `<span>👁 ${escHtml(nameOfSkin(id))}${color ? ' · ' + escHtml(nameOfSkin(color)) : ''} · <b>${left}</b></span><button>stop</button>`;
      document.body.appendChild(pill);
      const stop = () => { clearInterval(tryT); pill.remove(); skinBuilt = false; const m = skinOf(ME_ID) || {}; applySkin(prof ? prof.skin : m.id, prof ? prof.color : m.color); openProfile(pfTab); };
      pill.querySelector('button').onclick = stop;
      tryT = setInterval(() => { left--; const b = pill.querySelector('b'); if (b) b.textContent = left; if (left <= 0) stop(); }, 1000);
    }

    // ---------- 🎟 battle pass ----------
    const rewardIc = (r) => (r.coins ? '🪙' : r.crate ? TIER_ICON[r.crate] || '📦' : r.item ? ITEM_ICON[r.item] || '❔' : r.skin ? `<i class="bp-sw" style="background:${swOf(r.skin)}"></i>` : '');
    const rewardTxt = (r) => (r.coins ? `${int(r.coins)} coins` : r.crate ? `${tierName(r.crate)} crate` : r.item ? itemDef(r.item).name : r.skin ? `${nameOfSkin(r.skin)} skin` : '');
    const rewardCol = (r) => (r.coins ? '#e4ae39' : r.crate ? TIER_COL[r.crate] : r.item ? ITEM_COL[r.item] : r.skin ? RARITY[r.skin] || '#e4ae39' : '#94a3b8');
    function passHtml(p) {
      const P = p.pass;
      if (!P) return '<div class="iv-empty">update the middle stop</div>';
      const S = P.season, n = S.levels.length, lv = P.lv, into = P.xp - lv * S.per;
      const days = Math.max(0, Math.ceil((new Date(S.ends + 'T23:59:59') - Date.now()) / 864e5));
      return `<div class="bp-head"><div class="bp-name"><b>${escHtml(S.name)}</b>${ii('pass')}<small>${days}d</small></div>
          ${P.owned ? '<span class="bp-own">✓</span>' : `<button class="buy bp-buy" data-bp ${p.balance < S.price ? 'disabled' : ''}>🪙 ${int(S.price)}</button>`}</div>
        <div class="bp-lv"><span class="bp-n">${lv}</span><div class="bp-bar"><i style="width:${lv >= n ? 100 : Math.round((into / S.per) * 100)}%"></i></div><span class="bp-x">${lv >= n ? 'max' : `${int(into)} / ${int(S.per)}`}</span></div>
        ${teamqHtml(p)}${questsHtml(p)}
        ${S.free ? `<div class="bp-rowl">Free · everyone</div><div class="bp-track bp-free">${S.levels.map((_, i) => {
          const L = i + 1, r = S.free[L];
          if (!r) return `<div class="bp-t none"><small>${L}</small><div class="bp-ic"></div><em></em></div>`;
          const got = L <= (P.gotF || 0);
          return `<div class="bp-t${got ? ' got' : ''}${L === lv + 1 ? ' next' : ''}" title="${L} · free · ${escHtml(rewardTxt(r))}" style="--r:${rewardCol(r)}"><small>${L}</small><div class="bp-ic">${rewardIc(r)}</div><em>${r.coins ? int(r.coins) : ''}</em></div>`;
        }).join('')}</div><div class="bp-rowl">Pass${P.owned ? '' : ' · 🔒 buy it to get these too'}</div>` : ''}
        <div class="bp-track${P.owned ? '' : ' locked'}">${S.levels.map((r, i) => {
          const L = i + 1, got = P.owned && L <= P.got, reached = L <= lv;
          return `<div class="bp-t${got ? ' got' : ''}${reached && !got ? ' reach' : ''}${L === lv + 1 ? ' next' : ''}${r.skin ? ' big' : ''}" title="${L} · ${escHtml(rewardTxt(r))}" style="--r:${rewardCol(r)}"><small>${L}</small><div class="bp-ic">${rewardIc(r)}</div><em>${r.coins ? int(r.coins) : ''}</em></div>`;
        }).join('')}</div>`;
    }
    function teamqHtml(p) {
      const q = p.teamq || (data && data.teamq);
      if (!q) return '';
      return `<div class="tq">🤝 Team quest${q.whName ? ' · ' + escHtml(q.whName) : ''}: ${q.done ? `done ✓ · ${escHtml(tierName(q.tier))} crate for everyone who packed there` : `close ${int(q.target)} picklists together → ${escHtml(tierName(q.tier))} crate for everyone (3+ closed there today)`}
        <div class="qs-bar"><i style="width:${Math.round((q.n / q.target) * 100)}%"></i></div>${q.done ? '' : `<small>${int(q.n)} / ${int(q.target)}</small>`}</div>`;
    }
    // a team quest started for the warehouse you work in: a card, once
    function teamqCheck(q) {
      if (!q || q.done || (multiWh() && homeWh() !== String(q.wh))) return;
      const k = 'pqsuite_teamq_seen_v1', id = `tq${q.at}`;
      if (lsGet(k, '') === id) return;
      lsSet(k, id);
      ANN.q.push({ id, local: true, at: Date.now(), title: '🤝 TEAM QUEST', text: `${q.whName ? q.whName + ': ' : ''}close ${int(q.target)} picklists together today\n→ a ${tierName(q.tier)} crate for everyone who closed 3 or more`, to: 'all', by: '' });
      annShow();
    }
    function questsHtml(p) {
      const qs = p.quests || [];
      if (!qs.length) return '';
      const now = new Date(), endDay = new Date(now); endDay.setHours(24, 0, 0, 0);
      const wd = (now.getDay() + 6) % 7, endWeek = new Date(now); endWeek.setDate(now.getDate() + (7 - wd)); endWeek.setHours(0, 0, 0, 0);
      const hl = (t) => { const m = Math.max(0, Math.round((t - now) / 60000)); return m >= 1440 ? `${Math.floor(m / 1440)}d` : m >= 60 ? `${Math.floor(m / 60)}h` : `${m}m`; };
      const row = (q) => `<div class="qs-r${q.done ? ' done' : ''}"><span class="qs-n">${q.done ? '✓ ' : ''}${escHtml(q.name)}</span><div class="qs-bar"><i style="width:${Math.round((q.prog / q.goal) * 100)}%"></i></div><span class="qs-p">${q.done ? '' : `${fmt(q.prog)}/${int(q.goal)}`}</span><span class="qs-x">+${int(q.xp)}</span></div>`;
      const d = qs.filter((q) => q.per === 'daily'), w = qs.filter((q) => q.per === 'weekly');
      return `<div class="qs"><div class="qs-h"><b>Daily</b><small>${hl(endDay)}</small>${ii('quests')}</div>${d.map(row).join('')}
        <div class="qs-h"><b>Weekly</b><small>${hl(endWeek)}</small></div>${w.map(row).join('')}</div>`;
    }
    function wirePass(ov) {
      ov.querySelector('[data-bp]')?.addEventListener('click', async (e) => {
        const S = prof.pass.season;
        if (!confirm(`${S.name} · ${int(S.price)} coins?`)) return;
        e.currentTarget.disabled = true;
        let j;
        try { j = await post('pass', { id: ME_ID }); } catch (_) { j = { err: 'could not reach the middle stop' }; }
        if (j.profile) setProf(j.profile);
        showProfile(j.err || '');
      });
      const cur = ov.querySelector('.bp-t.next') || ov.querySelector('.bp-t:last-child');
      if (cur) cur.parentNode.scrollLeft = cur.offsetLeft - 80;
    }

    // ---------- ⓘ: explanations only when you ask for them ----------
    const ii = (k) => `<button class="ii" data-ii="${k}" title="what is this?">?</button>`;
    function infoHtml(k) {
      const p = prof || {};
      const tiers = (p.tiers || []).slice().reverse();
      const odds = tiers.map((t) => `<div class="ii-r"><i style="background:${TIER_COL[t.id]}"></i>${escHtml(t.name)}<span>1/${int(t.one)}</span></div>`).join('');
      const S = p.pass && p.pass.season;
      const T = {
        drops: `<b>Drop crates</b>${odds}<p>1 roll per packed picklist · 3 per picked batch</p><p>No crate in ${(p.pity || {}).soft || 35} rolls = the chance goes up every roll · ${(p.pity || {}).anyAt || 50} rolls = a crate for sure · you're at ${int((p.pity || {}).any || 0)}</p><p>${int((p.pity || {}).at || 300)} rolls without rare = sure rare · you're at ${int((p.pity || {}).dry)}</p>`,
        items: `<b>Items</b>${Object.entries(p.items || {}).map(([k, d]) => `<div class="ii-r">${ITEM_ICON[k] || ''} ${escHtml(d.name)}<span>${escHtml(d.desc)}</span></div>`).join('')}<p>freeze / skin off: same person again after ${int(p.cooldown || 120)} min · a shield blocks 1</p>`,
        streak: `<b>Streak</b><p>${(p.streak || {}).goal || 100} points in a day (pack + pick)</p><p>+50 coins × day, max 500 · day 5 uncommon crate · day 10 rare</p><p>days off don't break it, a worked day under the goal does</p><p>best: ${(p.streak || {}).best || 0}</p>`,
        quests: '<b>Quests</b><p>3 a day, 3 a week, the same for everyone: 1 packing, 1 picking, 1 extra</p><p>done = XP for the pass by itself (also without the pass)</p><p>daily resets at midnight, weekly on Monday</p>',
        trade: '<b>Trade</b><p>pick someone · they accept · both put things in · both agree</p><p>changing anything = agree again</p>',
        pass: S ? `<b>${escHtml(S.name)}</b><p>20 XP per multi · 13 per single · 10 per pick point · ${int(S.per)} XP per level</p><p>rewards come in by themselves · bought later? you get every level you already reached</p><p>ends ${escHtml(S.ends.split('-').reverse().join('-'))} · level 25 = ${escHtml(nameOfSkin('eclipse'))}, only from the pass</p>` : '',
        crate: `<b>Skin crate</b>${((p.crate || {}).odds || []).map((o) => `<div class="ii-r"><i style="background:${RARITY[o.id] || '#94a3b8'}"></i>${escHtml(nameOfSkin(o.id))}<span>${String(o.pct).replace('.', ',')}%</span></div>`).join('')}<p>already have it: ¼ of its price back</p>`,
        skins: '<b>Skins</b><p>change Picqer for your account · dark skins make all of it dark</p><p>✦ = animated, can get a color · ★ limited · CRATE = skin crate or drop crates · DROP = only from drop crates · PASS = only from the pass</p>',
        colors: '<b>Colors</b><p>a color paints your animated skin (✦) in its own colors, the art and movement stay</p><p>Voidescent: red and black with stars · only 10 people can have it · on / off any time</p>',
        coins: '<b>Coins</b><p>1 per packing point · 1 per picking point · +20 a minute as king</p><p>boost and double event: x2 each · frozen: 0</p>',
      };
      return T[k] || '';
    }
    function wireInfo(ov) {
      ov.querySelectorAll('[data-ii]').forEach((b) => (b.onclick = (e) => {
        e.stopPropagation();
        const was = document.querySelector('.ii-pop');
        was?.remove();
        if (was && was.dataset.k === b.dataset.ii) return;
        const pop = document.createElement('div');
        pop.className = 'ii-pop pq-lbx' + (theme() === 'dark' ? ' dark' : '');
        pop.dataset.k = b.dataset.ii;
        pop.innerHTML = infoHtml(b.dataset.ii);
        document.body.appendChild(pop);
        const r = b.getBoundingClientRect();
        pop.style.left = Math.max(8, Math.min(innerWidth - pop.offsetWidth - 8, r.left - 12)) + 'px';
        pop.style.top = (r.bottom + pop.offsetHeight + 8 > innerHeight ? r.top - pop.offsetHeight - 6 : r.bottom + 6) + 'px';
      }));
    }
    document.addEventListener('click', (e) => { if (!e.target.closest('.ii-pop')) document.querySelector('.ii-pop')?.remove(); }, true);


    // ---------- 💬 chat with friends (friend request → accept → chat). New messages pop up, even with the panel closed ----------
    let chWith = null, chMsgs = [], chTimer = null, chDraft = '', chAdd = false, chQ = '';
    const LS_CHAT = 'pqsuite_chat_seen_v1';
    const nameOf = (id) => (((tot && tot.list) || []).find((r) => r.id === String(id)) || {}).name || (namesMap[id]) || `#${id}`;
    let namesMap = {};
    names().then((m) => { namesMap = m || {}; }).catch(() => {});
    const unreadOf = (p) => Object.values(((p && p.social) || {}).unread || {}).reduce((n, x) => n + x, 0);
    function chatNotify(p) {
      const so = p.social;
      if (!so || !can('chat')) return;
      const seen = lsGet(LS_CHAT, null) || {};
      const mine = seen[ME_ID] || { msg: 0, req: [] };
      let maxAt = mine.msg;
      for (const [fid, m] of Object.entries(so.last || {})) {
        if (m.from === ME_ID || m.at <= mine.msg || !(so.unread || {})[fid]) continue;
        maxAt = Math.max(maxAt, m.at);
        if (C.chatPop === false || (chWith === fid && document.getElementById('pq-pf-ov') && pfTab === 'chat')) continue;
        newsQ.push({ kind: 'chat', from: fid, text: m.text, at: m.at });
      }
      for (const fid of so.reqIn || []) if (!mine.req.includes(fid) && C.chatPop !== false) newsQ.push({ kind: 'freq', from: fid, at: Date.now() });
      seen[ME_ID] = { msg: maxAt, req: (so.reqIn || []).slice() };
      lsSet(LS_CHAT, seen);
      showNews();
    }
    async function friendDo(op, to) {
      let j;
      try { j = await post('friend', { id: ME_ID, op, to }); } catch (_) { j = { err: 'could not reach the middle stop' }; }
      if (j.profile) setProf(j.profile);
      chAdd = false;
      showProfile(j.err || '');
    }
    function chatHtml(p) {
      const so = p.social || { friends: [], reqIn: [], reqOut: [], unread: {}, last: {} };
      const fr = so.friends.slice().sort((a, b) => ((so.last[b] || {}).at || 0) - ((so.last[a] || {}).at || 0));
      const left = `
        <button class="ch-add" data-chadd>＋ friend</button>
        ${chAdd ? `<div class="ch-find"><input class="iv-q ch-q" placeholder="Search…" value="${escHtml(chQ)}"><div class="iv-ppl">${((tot && tot.list) || []).filter((r) => r.id !== ME_ID && !so.friends.includes(r.id)).sort((a, b) => a.name.localeCompare(b.name)).map((r) => `<button data-chreq="${escHtml(r.id)}" data-n="${escHtml(low(r.name))}" class="${chQ && !low(r.name).includes(low(chQ)) ? 'hide' : ''}">${escHtml(r.name)}${so.reqOut.includes(r.id) ? '<small>asked</small>' : ''}</button>`).join('')}</div></div>` : ''}
        ${so.reqIn.map((id) => `<div class="ch-req"><span>${escHtml(nameOf(id))}</span><button class="buy" data-chacc="${escHtml(id)}">✓</button><button data-chdec="${escHtml(id)}">✕</button></div>`).join('')}
        ${fr.map((id) => { const l = so.last[id], u = so.unread[id]; return `<button class="ch-f${chWith === id ? ' on' : ''}" data-chw="${escHtml(id)}"><b>${escHtml(nameOf(id))}</b>${u ? `<i>${u}</i>` : ''}<small>${l ? escHtml((l.from === ME_ID ? 'you: ' : '') + l.text) : ''}</small></button>`; }).join('') || (so.reqIn.length || chAdd ? '' : '<div class="iv-empty">add a friend to chat</div>')}
        ${so.reqOut.length ? `<div class="ch-out">${so.reqOut.map((id) => `<span>${escHtml(nameOf(id))} <button data-chcan="${escHtml(id)}" title="cancel">✕</button></span>`).join('')}</div>` : ''}`;
      const right = !chWith ? '<div class="ch-none">💬</div>' : `
        <div class="ch-hd"><b>${escHtml(nameOf(chWith))}</b><button class="ch-rm" data-chrm="${escHtml(chWith)}" title="remove friend">⋯</button></div>
        <div class="ch-msgs" id="ch-msgs"></div>
        <form class="ch-in"><input id="ch-text" maxlength="300" autocomplete="off" placeholder="Message…" value="${escHtml(chDraft)}"><button class="buy">↑</button></form>`;
      return `<div class="ch-wrap"><div class="ch-left">${left}</div><div class="ch-right">${right}</div></div>`;
    }
    function chatDraw() {
      const box = document.getElementById('ch-msgs');
      if (!box) return;
      const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 40;
      let lastDay = '';
      box.innerHTML = chMsgs.map((m) => {
        const d = new Date(m.at), day = d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' });
        const sep = day !== lastDay ? `<div class="ch-day">${day}</div>` : '';
        lastDay = day;
        return `${sep}<div class="ch-m${m.from === ME_ID ? ' me' : ''}" title="${d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}">${escHtml(m.text)}</div>`;
      }).join('') || '<div class="ch-day">say hi 👋</div>';
      if (atEnd || box.dataset.first !== '1') { box.scrollTop = box.scrollHeight; box.dataset.first = '1'; }
    }
    async function chatLoad(full) {
      if (!chWith) return;
      const w = chWith, since = full || !chMsgs.length ? 0 : chMsgs[chMsgs.length - 1].at;
      try {
        const j = await (await fetch(`${URL_}/chat?id=${ME_ID}&with=${w}&since=${since}`, { credentials: 'omit', cache: 'no-store' })).json();
        if (w !== chWith) return;
        if (j.msgs && j.msgs.length) { chMsgs = since ? chMsgs.concat(j.msgs) : j.msgs; chatDraw(); }
        else if (!since) { chMsgs = []; chatDraw(); }
        if (prof && prof.social && prof.social.unread && prof.social.unread[w]) { const u = { ...prof.social.unread }; delete u[w]; prof.social.unread = u; headerBtn(); }
      } catch (_) {}
    }
    function chatWatch(on) {
      clearInterval(chTimer); chTimer = null;
      if (on) chTimer = setInterval(() => { if (!document.getElementById('ch-msgs') || document.hidden) return; chatLoad(false); }, 4000);
    }
    function wireChat(ov) {
      ov.querySelector('[data-chadd]')?.addEventListener('click', () => {
        chAdd = !chAdd; chQ = ''; showProfile();
        if (chAdd && (!tot || Date.now() - tot.at > 60000)) loadTotals().then(() => { if (pfTab === 'chat') showProfile(); });
        setTimeout(() => document.querySelector('#pq-pf-ov .ch-q')?.focus(), 30);
      });
      const q = ov.querySelector('.ch-q');
      if (q) q.oninput = () => { chQ = q.value; const v = low(chQ); ov.querySelectorAll('[data-chreq]').forEach((b) => b.classList.toggle('hide', !!v && !b.dataset.n.includes(v))); };
      ov.querySelectorAll('[data-chreq]').forEach((b) => (b.onclick = () => friendDo('request', b.dataset.chreq)));
      ov.querySelectorAll('[data-chacc]').forEach((b) => (b.onclick = () => friendDo('accept', b.dataset.chacc)));
      ov.querySelectorAll('[data-chdec]').forEach((b) => (b.onclick = () => friendDo('decline', b.dataset.chdec)));
      ov.querySelectorAll('[data-chcan]').forEach((b) => (b.onclick = () => friendDo('cancel', b.dataset.chcan)));
      ov.querySelector('[data-chrm]')?.addEventListener('click', (e) => { if (confirm(`Remove ${nameOf(e.currentTarget.dataset.chrm)} as friend?`)) { const id = e.currentTarget.dataset.chrm; chWith = null; friendDo('remove', id); } });
      ov.querySelectorAll('[data-chw]').forEach((b) => (b.onclick = () => { if (chWith !== b.dataset.chw) { chWith = b.dataset.chw; chMsgs = []; chDraft = ''; } showProfile(); }));
      const f = ov.querySelector('.ch-in');
      if (f) {
        const inp = f.querySelector('#ch-text');
        inp.oninput = () => { chDraft = inp.value; };
        f.onsubmit = async (e) => {
          e.preventDefault();
          const text = inp.value.trim();
          if (!text) return;
          inp.value = ''; chDraft = '';
          chMsgs = chMsgs.concat({ at: Date.now(), from: ME_ID, text, temp: true });
          chatDraw();
          let j;
          try { j = await post('chat', { id: ME_ID, to: chWith, text }); } catch (_) { j = { err: 'not sent' }; }
          chMsgs = chMsgs.filter((m) => !m.temp);
          if (j.err) { inp.value = text; chDraft = text; toast('💬 ' + j.err); }
          chatLoad(false);
        };
        setTimeout(() => { inp.focus(); const n = inp.value.length; inp.setSelectionRange(n, n); }, 20);
        chatDraw();
        chatLoad(!chMsgs.length);
      }
      chatWatch(!!chWith);
    }

    // ---------- ⚙ settings tab in the panel (per account, synced like Shift+8) ----------
    function setHtml() {
      const row = (k, t) => `<label class="iv-set"><span>${t}</span><input type="checkbox" data-set="${k}" ${C[k] !== false ? 'checked' : ''}></label>`;
      return `<div class="iv-sets">${row('feed', 'Live drops')}${row('trades', 'Trade requests')}${row('widget', 'Rank card')}${can('chat') ? row('chatPop', 'Chat popups') : ''}${can('pickStats') ? row('idleAlert', 'Idle alert (every 8 min)') : ''}</div>`;
    }
    function wireSet(ov) {
      ov.querySelectorAll('[data-set]').forEach((b) => (b.onchange = () => { C[b.dataset.set] = b.checked; saveCfg(CFG); }));
    }

    // ---------- trading: request → they accept → both put things in → both agree → swap ----------
    let trades = [], trWatch = null, trOpen = null, trMine = null, trSendT = null, trBusy = false, trDirty = false;
    // remembered on this PC (all tabs, every page): a request / an ended trade only pops up once
    const lsIds = (key) => ({ has: (x) => (lsGet(key, []) || []).includes(x), add: (x) => { const a = lsGet(key, []) || []; if (!a.includes(x)) { a.push(x); lsSet(key, a.slice(-100)); } } });
    const trPrompted = lsIds('pqsuite_trade_asked_v1'), trSeenEnd = lsIds('pqsuite_trade_ended_v1');
    const trOther = (t) => (t.from === ME_ID ? t.to : t.from);
    // trade PIN: made at the first trade, asked when you send / accept a trade and when you say OK (once per trade)
    const trPins = {};
    function pinAsk(mode, msg) {
      return new Promise((done) => {
        document.getElementById('pq-pin')?.remove();
        const d = document.createElement('div');
        d.id = 'pq-pin';
        d.innerHTML = `<div class="pk"><b>${mode === 'set' ? '🔒 Make a trade PIN' : '🔒 Trade PIN'}</b><p>${mode === 'set' ? '4 to 6 numbers · you need it for every trade from now on · nobody else can trade with your stuff' : 'type your trade PIN'}</p>
          <input type="password" inputmode="numeric" maxlength="6" autocomplete="off" class="p1" placeholder="PIN">${mode === 'set' ? '<input type="password" inputmode="numeric" maxlength="6" autocomplete="off" class="p2" placeholder="same PIN again">' : ''}
          <div class="er">${escHtml(msg || '')}</div><div class="bt"><button class="no">Cancel</button><button class="ok">${mode === 'set' ? 'Save PIN' : 'OK'}</button></div></div>`;
        document.body.appendChild(d);
        const p1 = d.querySelector('.p1'), p2 = d.querySelector('.p2'), er = d.querySelector('.er');
        const end = (v) => { d.remove(); done(v); };
        const go = () => {
          const v = p1.value.trim();
          if (!/^\d{4,6}$/.test(v)) { er.textContent = '4 to 6 numbers'; return; }
          if (p2 && p2.value.trim() !== v) { er.textContent = 'not the same twice'; return; }
          end(v);
        };
        d.querySelector('.ok').onclick = go;
        d.querySelector('.no').onclick = () => end(null);
        d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') end(null); });
        setTimeout(() => p1.focus(), 20);
      });
    }
    async function tradePost(op, b) {
      let j;
      const tid = b && b.trade;
      const send = async (extra) => { try { return await post('trade', { id: ME_ID, op, ...b, ...extra }); } catch (e) { return { err: 'could not reach the middle stop' }; } };
      j = await send(tid && trPins[tid] ? { pin: trPins[tid] } : {});
      for (let i = 0; i < 4 && j && j.needPin; i++) {
        const v = await pinAsk(j.needPin, i || j.needPin === 'set' ? j.err : '');
        if (!v) { j = { ...j, err: 'cancelled · no PIN' }; break; }
        if (j.needPin === 'set') j = await send({ pinNew: v, pin: v });
        else j = await send({ pin: v });
        if (j && !j.needPin) { if (tid) trPins[tid] = v; if (j.trade) trPins[j.trade] = v; }
      }
      if (j.trades) handleTrades(j.trades);
      return j;
    }
    async function tradeRequest(to, nm) {
      const j = await tradePost('request', { to });
      aimUid = null;
      showProfile(j.err || `🤝 trade request sent to ${nm} · waiting for them to accept`);
      watchTrades();
    }
    function watchTrades() {
      if (trWatch) return;
      trWatch = setInterval(async () => {
        if (document.hidden && !trOpen) return;
        try {
          const j = await (await fetch(`${URL_}/trades?id=${ME_ID}`, { credentials: 'omit', cache: 'no-store' })).json();
          if (j.trades) handleTrades(j.trades);
        } catch (_) {}
      }, 3000);
    }
    async function handleTrades(list) {
      trades = list || [];
      const live = trades.filter((t) => t.status === 'pending' || t.status === 'open');
      if (!live.length && !trOpen && trWatch) { clearInterval(trWatch); trWatch = null; }
      if (live.length) watchTrades();
      const map = await names().catch(() => ({}));
      for (const t of trades) {
        const nm = map[trOther(t)] || `#${trOther(t)}`;
        if (t.status === 'pending' && t.to === ME_ID && !trPrompted.has(t.id)) {
          trPrompted.add(t.id);
          if (C.trades === false) { tradePost('decline', { trade: t.id }); continue; }
          tradeAsk(t, nm);
        }
        if (t.status === 'open' && (!trOpen || trOpen === t.id) && !trSeenEnd.has(t.id)) tradeWin(t, nm);
        if ((t.status === 'closed' || t.status === 'done') && !trSeenEnd.has(t.id)) {
          trSeenEnd.add(t.id);
          document.querySelector(`.pq-drop[data-tr="${t.id}"]`)?.remove();
          if (trOpen === t.id) tradeWin(t, nm);
          else if (t.status === 'closed' && t.why && !t.why.endsWith(':' + ME_ID) && (t.ended || t.at) > Date.now() - 2 * 60000) toast(`🤝 ${nm} ${t.why.startsWith('declined') ? 'declined' : 'cancelled'} the trade`);
          else if (t.status === 'done' && (t.ended || t.at) > Date.now() - 2 * 60000) toast(`🤝 trade with ${nm} done ✓`);
        }
      }
    }
    function toast(msg) {
      newsQ.push({ kind: 'toast', msg, at: Date.now() });
      showNews();
    }
    function tradeAsk(t, nm) {
      const el = document.createElement('div');
      el.className = 'pq-drop tr-ask';
      el.dataset.tr = t.id;
      el.style.setProperty('--r', '#6366f1');
      el.innerHTML = `<div class="dp-box">🤝</div><div class="dp-t"><small>trade request</small><b>${escHtml(nm)}</b><span>wants to trade with you</span></div><div class="tr-ab"><button data-ta="no">Decline</button><button class="yes" data-ta="yes">Accept</button></div>`;
      el.querySelectorAll('[data-ta]').forEach((b) => (b.onclick = async (e) => {
        e.stopPropagation();
        el.remove();
        if (b.dataset.ta === 'yes') { const j = await tradePost('accept', { trade: t.id }); if (j.err) toast('🤝 ' + j.err); }
        else tradePost('decline', { trade: t.id });
      }));
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 5 * 60000);
    }
    const trItemTxt = (x) => (x.kind === 'crate' ? `${TIER_ICON[x.tier] || '📦'} ${tierName(x.tier)} crate` : `${ITEM_ICON[x.item] || '❔'} ${itemDef(x.item).name}`);
    const trItemCol = (x) => (x.kind === 'crate' ? TIER_COL[x.tier] : ITEM_COL[x.item]) || '#94a3b8';
    function trSideHtml(o) {
      const bits = [];
      if (o.coins) bits.push(`<span class="tr-chip on" style="--r:#e4ae39">🪙 ${int(o.coins)} coins</span>`);
      (o.items || []).forEach((x) => bits.push(`<span class="tr-chip on" style="--r:${trItemCol(x)}">${escHtml(trItemTxt(x))}</span>`));
      (o.skins || []).forEach((s) => bits.push(`<span class="tr-chip on" style="--r:${RARITY[s] || '#94a3b8'}"><i style="background:${swOf(s)}"></i>${escHtml(nameOfSkin(s))}</span>`));
      return bits.join('') || '<span class="tr-none">nothing yet</span>';
    }
    async function tradeWin(t, nm) {
      let ov = document.getElementById('pq-trade');
      const first = !ov || trOpen !== t.id;
      if (first) {
        if (!ov) {
          ov = document.createElement('div');
          ov.id = 'pq-trade';
          ov.className = 'pq-lb-ov pq-lbx';
          document.body.appendChild(ov);
        }
        ov.classList.toggle('dark', theme() === 'dark');
        trOpen = t.id;
        const mine = t.offer[ME_ID] || { coins: 0, items: [], skins: [] };
        trMine = { coins: mine.coins || 0, uids: new Set((mine.items || []).map((x) => x.uid)), skins: new Set(mine.skins || []) };
        try { await loadProfile(); } catch (_) {}
        ov.innerHTML = `<div class="lb-panel tr-panel"><h2><span>🤝 Trade with ${escHtml(nm)}</span><button class="lb-gear" data-tw="x" title="cancel the trade">✕</button></h2>
          <div class="lb-meta">put in what you give · both press Agree · changing anything resets Agree</div>
          <div class="tr-cols"><div class="tr-col"><h3>You give</h3><label class="tr-coins">🪙 <input type="number" min="0" step="1" id="tr-c" value="${trMine.coins}"> <small>of ${int(prof ? prof.balance : 0)} coins</small></label><div id="tr-mine"></div></div>
          <div class="tr-col"><h3>${escHtml(nm)} gives</h3><div id="tr-them" class="tr-chips"></div></div></div>
          <div class="tr-foot"><div id="tr-st"></div><button class="buy" id="tr-ok">Agree</button></div></div>`;
        ov.querySelector('[data-tw="x"]').onclick = () => { tradePost('cancel', { trade: t.id }); trClose(); };
        ov.querySelector('#tr-ok').onclick = async (e) => { e.currentTarget.disabled = true; clearTimeout(trSendT); if (trDirty) await trSend(true); const j = await tradePost('ok', { trade: t.id }); if (j.err) trStatus(j.err); };
        ov.querySelector('#tr-c').oninput = (e) => { trMine.coins = Math.max(0, Math.round(+e.target.value || 0)); trQueue(); };
        trMineRender();
      }
      ov.querySelector('#tr-them').innerHTML = trSideHtml(t.offer[trOther(t)] || {});
      const okMe = !!(t.ok || {})[ME_ID], okThem = !!(t.ok || {})[trOther(t)];
      const btn = ov.querySelector('#tr-ok');
      if (t.status === 'done') {
        trSeenEnd.add(t.id);
        ov.querySelector('.tr-panel').innerHTML = `<h2>🤝 Trade done ✓</h2><div class="tr-done"><div><h3>You got</h3><div class="tr-chips">${trSideHtml(t.offer[trOther(t)] || {})}</div></div><div><h3>You gave</h3><div class="tr-chips">${trSideHtml(t.offer[ME_ID] || {})}</div></div></div><div class="tr-foot"><span></span><button class="buy" data-tw="close">Nice</button></div>`;
        ov.querySelector('[data-tw="close"]').onclick = trClose;
        loadProfile().then(() => { if (document.getElementById('pq-pf-ov')) showProfile(); }).catch(() => {});
        return;
      }
      if (t.status === 'closed') {
        trSeenEnd.add(t.id);
        const byMe = (t.why || '').endsWith(':' + ME_ID);
        ov.querySelector('.tr-panel').innerHTML = `<h2>🤝 Trade stopped</h2><div class="lb-meta">${byMe ? 'you cancelled it' : `${escHtml(nm)} ${(t.why || '').startsWith('declined') ? 'declined' : 'cancelled'} it`}</div><div class="tr-foot"><span></span><button data-tw="close">Close</button></div>`;
        ov.querySelector('[data-tw="close"]').onclick = trClose;
        return;
      }
      if (btn && !trBusy) { btn.disabled = okMe; btn.textContent = okMe ? (okThem ? 'Swapping…' : 'Agreed ✓') : 'Agree'; }
      trStatus(`${okMe ? '✅' : '⬜'} you · ${okThem ? '✅' : '⬜'} ${escHtml(nm)}`);
    }
    function trStatus(h) { const s = document.getElementById('tr-st'); if (s) s.innerHTML = h; }
    function trMineRender() {
      const box = document.getElementById('tr-mine');
      if (!box || !prof) return;
      const inv = prof.inv || [];
      const owned = (prof.owned || []);
      box.innerHTML = `<div class="tr-chips">${inv.map((x) => `<button class="tr-chip${trMine.uids.has(x.uid) ? ' on' : ''}" data-tu="${escHtml(x.uid)}" style="--r:${trItemCol(x)}">${escHtml(trItemTxt(x))}</button>`).join('') || '<span class="tr-none">no crates or items</span>'}</div>
        <h3 class="tr-sub">Skins</h3><div class="tr-chips">${owned.map((s) => `<button class="tr-chip${trMine.skins.has(s) ? ' on' : ''}" data-ts="${escHtml(s)}" style="--r:${RARITY[s] || '#94a3b8'}"><i style="background:${swOf(s)}"></i>${escHtml(nameOfSkin(s))}</button>`).join('') || '<span class="tr-none">no skins</span>'}</div>`;
      box.querySelectorAll('[data-tu]').forEach((b) => (b.onclick = () => { const u = b.dataset.tu; trMine.uids.has(u) ? trMine.uids.delete(u) : trMine.uids.add(u); trMineRender(); trQueue(); }));
      box.querySelectorAll('[data-ts]').forEach((b) => (b.onclick = () => { const s = b.dataset.ts; trMine.skins.has(s) ? trMine.skins.delete(s) : trMine.skins.add(s); trMineRender(); trQueue(); }));
    }
    function trQueue() { trDirty = true; clearTimeout(trSendT); trSendT = setTimeout(() => trSend(), 450); }
    async function trSend(quiet) {
      if (!trOpen || !trMine) return;
      trBusy = true;
      trDirty = false;
      const j = await tradePost('offer', { trade: trOpen, coins: trMine.coins, uids: [...trMine.uids], skins: [...trMine.skins] });
      trBusy = false;
      if (j.err && !quiet) trStatus('⚠ ' + escHtml(j.err));
      const btn = document.getElementById('tr-ok');
      if (btn && !quiet) { btn.disabled = false; btn.textContent = 'Agree'; }
    }
    function trClose() { document.getElementById('pq-trade')?.remove(); trOpen = null; trMine = null; }

    // ---------- Ctrl+Alt+P: pick · pack · charts (TV: any Picqer link with #pickers) ----------
    let pkTab = 'pick', picks = null, picksErr = '', chDate = null, chWh = '', chData = null, chBusy = '', chErr = '', chAt = 0, pkTv = false, pkTimer = null;
    const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
    const addDay = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`; };
    async function loadPicks() {
      try {
        const r = await fetch(`${URL_}/picks`, { credentials: 'omit', cache: 'no-store' });
        const j = await r.json();
        if (!r.ok || !j.people) throw new Error(j.err || `HTTP ${r.status}`);
        const map = await names().catch(() => ({}));
        picks = { at: j.at, list: (j.all || j.people).filter((x) => !proxies.has(String(x.id))).map((x) => ({ ...x, id: String(x.id), name: map[x.id] || `#${x.id}`, wh: x.wh != null ? String(x.wh) : '' })) };
        picksErr = '';
      } catch (e) { picksErr = e.message; }
      showPk(true);
    }
    // packed per hour = closed picklists, straight from Picqer (past days kept on this PC: they don't change anymore)
    const LS_CH = 'pqsuite_chart_v2'; // per warehouse + day
    try { localStorage.removeItem('pqsuite_chart_v1'); } catch (_) {}
    async function packedFromPicqer(date, W) {
      const w = W ? { id: W } : await warehouse();
      const out = Array(24).fill(0);
      let n = 0;
      for (let off = 0; off < 30000; off += 100) {
        const page = await api(`/picklists?status=closed&closed_after=${encodeURIComponent(date + ' 00:00:00')}&closed_before=${encodeURIComponent(addDay(date, 1) + ' 00:00:00')}${w && w.id ? `&idwarehouse=${w.id}` : ''}&offset=${off}`);
        (page || []).forEach((p) => { const h = +String(p.closed_at || '').slice(11, 13); if (String(p.closed_at || '').slice(0, 10) === date && h >= 0 && h < 24) out[h]++; });
        n += (page || []).length;
        if (chDate === date && chWh === (W || '')) { chBusy = `counting picklists… ${n}`; showPk(true); }
        if (!page || page.length < 100) break;
      }
      return out;
    }
    async function loadChart(date) {
      const W = multiWh() ? viewWh() : '';
      chDate = date; chWh = W; chErr = ''; chBusy = 'loading…';
      if (!chData || chData.date !== date || chData.wh !== W) chData = null;
      showPk(true);
      const mine = () => chDate === date && chWh === W;
      try {
        const mid = URL_ ? await fetch(`${URL_}/chart?date=${date}${W ? `&wh=${encodeURIComponent(W)}` : ''}`, { credentials: 'omit', cache: 'no-store' }).then((x) => x.json()).catch(() => null) : null;
        let packed;
        const c = lsGet(LS_CH, null) || {}, key = `${W}|${date}`;
        if (date !== todayStr() && c[key]) packed = c[key];
        else {
          packed = await packedFromPicqer(date, W);
          if (date < todayStr()) { c[key] = packed; const ks = Object.keys(c).sort((x, y) => x.split('|')[1].localeCompare(y.split('|')[1])); while (ks.length > 60) delete c[ks.shift()]; lsSet(LS_CH, c); }
        }
        if (!mine()) return;
        chData = { date, wh: W, packed, picked: mid && mid.have ? mid.picked : null };
        chAt = Date.now();
      } catch (e) { if (mine()) chErr = e.message; }
      if (mine()) { chBusy = ''; showPk(true); }
    }
    function bars(arr, lo, hi, color, f) {
      const part = arr.slice(lo, hi + 1), max = Math.max(1, ...part);
      return `<div class="pk-bars">${part.map((v, i) => `<div title="${pad(lo + i)}:00 – ${pad(lo + i + 1)}:00 · ${f(v)}"><em>${v ? f(v) : ''}</em><i style="height:${Math.round((v / max) * 118)}px;background:${v ? color : 'var(--line)'}"></i><span>${pad(lo + i)}</span></div>`).join('')}</div>`;
    }
    function chartHtml() {
      const t = todayStr(), d = chDate || t;
      const nav = `<div class="pk-date"><button data-dd="-1" title="day before">‹</button><input type="date" class="pk-in" value="${d}" max="${t}"><button data-dd="1" title="day after" ${d >= t ? 'disabled' : ''}>›</button><button data-dd="0" ${d === t ? 'disabled' : ''}>Today</button></div>`;
      if (chErr) return `${nav}<div class="lb-empty">⚠ ${escHtml(chErr)}</div>`;
      if (!chData) return `${nav}<div class="lb-empty">${escHtml(chBusy || 'loading…')}</div>`;
      const P = chData.packed, K = chData.picked;
      const used = (a) => (a || []).map((v, i) => (v ? i : -1)).filter((i) => i >= 0);
      const hrs = [...used(P), ...used(K)];
      const lo = Math.min(6, ...hrs), hi = Math.max(21, ...hrs);
      const sum = (a) => (a || []).reduce((n, v) => n + v, 0);
      const peak = (a) => a.reduce((b, v, i) => (v > a[b] ? i : b), 0);
      const tp = sum(P), pk = peak(P);
      return `${nav}<div class="pk-sum"><div><b>${int(tp)}</b><span>picklists packed</span></div><div><b>${tp ? `${int(P[pk])}` : '–'}</b><span>${tp ? `busiest hour · ${pad(pk)}:00` : 'busiest hour'}</span></div><div><b>${K ? fmt(sum(K)) : '–'}</b><span>pick points</span></div></div>
        <h3>📦 Packed per hour <small style="color:var(--mut);font-weight:500">closed picklists · from Picqer</small></h3>${bars(P, lo, hi, '#6366f1', int)}
        <h3>⛏ Picked per hour <small style="color:var(--mut);font-weight:500">pick points of completed batches</small></h3>${K ? bars(K, lo, hi, '#10b981', fmt) : '<div class="lb-empty">no picking data for this day · the middle stop counts picking from 10 Nov 2026 on</div>'}
        ${chBusy ? `<div class="lb-meta" style="margin-top:8px">${escHtml(chBusy)}</div>` : ''}`;
    }
    // Ahmad: click a name → every picklist they closed in the last 15 min, with the gap to the one before, a target and the points
    let pkWho = null, pkData = null, pkErr = '', pkOpen = new Set();
    const mmssL = (sec) => { if (sec == null || !isFinite(sec)) return '–'; sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
    async function loadPacked(id, quiet) {
      if (!URL_) return;
      if (!quiet) { pkWho = id; pkData = null; pkErr = ''; pkOpen = new Set(); showList(true); }
      try { pkData = await (await fetch(`${URL_}/packed?id=${encodeURIComponent(id)}&wh=${encodeURIComponent(viewWh() || '')}`, { credentials: 'omit', cache: 'no-store' })).json(); pkData.got = Date.now(); pkErr = ''; }
      catch (_) { pkErr = 'could not reach the worker'; }
      if (pkWho === id) showList(true);
    }
    function packedHtml() {
      const r0 = ranked(whById(viewWh()).id).find((x) => x.id === pkWho) || { id: pkWho, name: '#' + pkWho };
      if (pkData && Date.now() - (pkData.got || 0) > 30000) { pkData.got = Date.now(); loadPacked(pkWho, true); } // fresh every 30 s while open
      const N = (pkData && pkData.norm) || { first: 1.334, extra: 0.4, extraSingle: 0.1, multi: 2, max: null }, spp = pkData && pkData.secPerPt;
      const L = ((pkData && pkData.rows) || []).slice();
      const ts = (x) => Date.parse(String(x.at || '').replace(' ', 'T'));
      const n2 = (x) => String(Math.round(x * 1000) / 1000).replace('.', ',');
      let prev = null;
      const rows = L.map((x) => {
        const t = ts(x), gap = prev != null && x.kind === 'pl' && t > prev ? (t - prev) / 1000 : null;
        if (x.kind === 'pl' && isFinite(t)) prev = t;
        const tg = spp && x.kind === 'pl' ? x.pts * spp : null;
        const cls = gap == null || tg == null ? '' : gap <= tg ? 'pk-ok' : gap <= tg * 1.5 ? 'pk-mid' : 'pk-bad';
        const open = pkOpen.has(x.pl + x.at);
        const isS = x.codes === 1, per = isS ? (N.extraSingle != null ? N.extraSingle : 0.1) : N.extra, mb = N.multi != null ? N.multi : 2;
        const raw = isS ? N.first + per * (x.units - 1) : mb + per * x.units;
        const bd = x.kind === 'err' ? 'shipment error: half the points of this picklist (the packer could not close it)'
          : `${isS ? `single (1 kind): ${n2(N.first)} + ${n2(per)} × ${x.units - 1} extra` : `multi: ${n2(mb)} + ${n2(per)} × ${x.units} products`} = ${n2(raw)}${N.max && raw > N.max ? ` → max ${n2(N.max)}` : ''}${x.x && x.x !== 1 ? ` × ${n2(x.x)} (shop bonus)` : ''} = <b>${n2(x.pts)}</b>`;
        return `<tr class="${cls}"><td>${escHtml(String(x.at || '').slice(11, 16))}</td><td><a href="/picklists/${escHtml(x.pl)}" target="_blank">${escHtml(x.nr || x.pl)}</a></td>
          <td>${x.kind === 'err' ? '<i>shipment error</i>' : `${x.units} <small>${x.codes} kind${x.codes === 1 ? '' : 's'}</small>`}</td>
          <td>${mmssL(gap)}</td><td>${mmssL(tg)}</td><td><b>${n2(x.pts)}</b>${x.x && x.x !== 1 ? ' <small>×' + n2(x.x) + '</small>' : ''}</td>
          <td><button class="lb-btn" data-pkd="${escHtml(x.pl + x.at)}">${open ? 'hide' : 'details'}</button></td></tr>${open ? `<tr class="pk-bd"><td colspan="7">${bd}</td></tr>` : ''}`;
      });
      const tot = L.reduce((a, x) => a + (+x.pts || 0), 0), units = L.reduce((a, x) => a + (+x.units || 0), 0);
      return `<div class="lb-meta"><button class="lb-btn" data-pkback>‹ back</button> <b>${nm(r0)}</b> · last ${Math.round(WIN / 60000)} min · ${L.filter((x) => x.kind === 'pl').length} picklists · ${units} products · ${n2(tot)} pts${pkErr ? ' · ⚠ ' + escHtml(pkErr) : ''}</div>
        <div class="lb-meta">gap = time since they closed the picklist before (Picqer gives no scan times, so close to close) · target = points × ${spp ? `${n2(spp)} s` : '…'} per point (what the whole warehouse does now, median)</div>
        ${!pkData ? `<div class="lb-empty">${pkErr ? '' : 'Loading…'}</div>` : L.length ? `<table class="pk-t"><tr><th>Closed</th><th>Picklist</th><th>Products</th><th>Gap</th><th>Target</th><th>Points</th><th></th></tr>${rows.join('')}</table>` : '<div class="lb-empty">Nothing in the last 15 min</div>'}`;
    }
    function packHtml() {
      if (pkWho && isOwner()) return packedHtml();
      const vw = whById(viewWh()), list = ranked(vw.id);
      const mins = Math.round(WIN / 60000);
      const at = data && data.at ? new Date(data.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '–';
      return `<div class="lb-meta">last ${mins} min · points by products to scan · Clearly x1,25${vw.name ? ' · ' + escHtml(vw.name) : ''} · ${at}${data && data.err ? ' · ⚠ ' + escHtml(data.err) : ''}</div>
        ${list.length ? list.map((r) => `<div class="lb-row t-${r.tier}${r.id === ME_ID ? ' me' : ''}${isOwner() && URL_ ? ' click" data-pk="' + escHtml(r.id) + '" title="Click: every picklist they closed in the last 15 min' : ''}"><span class="r">${r.king ? '👑' : '#' + r.rank}</span>
          <span class="nm">${nm(r)}${r.badges ? `<i class="lb-bd">${escHtml(r.badges)}</i>` : ''}<small>${r.n} closed · ${r.units != null ? `${int(r.units)} products` : `${r.multis} multi · ${r.singles} single`}${r.king && r.kingMin != null ? ` · king ${r.kingMin} min` : ''}</small></span>
          <span class="v">${fmt(r.points)}<small>pts</small></span></div>`).join('') : `<div class="lb-empty">Nobody closed a picklist in the last ${mins} min</div>`}
        <div class="lb-legend"><span class="t-blue"><i></i>69+</span><span class="t-dgreen"><i></i>60+</span><span class="t-green"><i></i>44+</span><span class="t-orange"><i></i>35+</span><span class="t-red"><i></i>less</span><span>👑 king = #1 with 21+ · +20 coins a minute</span></div>`;
    }
    function pickHtml() {
      const all = picksIn((picks && picks.list) || [], viewWh());
      const act = pickSort(all);
      const rest = all.filter((r) => !picking(r) && r.points > 0).sort((a, b) => b.points - a.points);
      const hm = picks && picks.at ? new Date(picks.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }) : '–';
      const row = (r) => {
        const L = r.live, bt = L.batch;
        return `<div class="lb-row t-${r.tier}${r.id === ME_ID ? ' me' : ''}"><span class="r">${r.rank === 1 ? '🏆' : '#' + r.rank}</span>
          <span class="nm">${nm(r)}${r.badges ? `<i class="lb-bd">${escHtml(r.badges)}</i>` : ''}<small><b class="${idleCls(r)}">${idleTxt(r)}</b> · ${int(L.locs15)} locations · ${int(L.items15)} products in 15 min${bt ? ` · batch ${int(bt.items)}/${int(bt.total)}` : ''}</small></span>
          <span class="v">${fmt(L.m15)}<small>pts · 15 min · ${fmt(r.points)} today</small></span></div>`;
      };
      return `<div class="lb-meta">picking now · 3 per location + 0,2 per product collected · color = last 15 min · ${hm}${picksErr ? ' · ⚠ ' + escHtml(picksErr) : ''}</div>
        ${act.length ? act.map(row).join('') : `<div class="lb-empty">${picks ? 'Nobody collected anything in the last hour' : picksErr ? '' : 'Loading…'}</div>`}
        <div class="lb-legend"><span class="t-blue"><i></i>75+</span><span class="t-turq"><i></i>60+</span><span class="t-dgreen"><i></i>45+</span><span class="t-green"><i></i>30+</span><span class="t-orange"><i></i>18+</span><span class="t-red"><i></i>less</span><span>pick points in the last 15 min · idle = nothing collected</span></div>
        ${rest.length ? `<h3 class="pk-h">Not picking right now <small>completed today</small></h3>${rest.map((r) => `<div class="lb-row t-none pk-off${r.id === ME_ID ? ' me' : ''}"><span class="r">–</span>
          <span class="nm">${nm(r)}${r.badges ? `<i class="lb-bd">${escHtml(r.badges)}</i>` : ''}<small>${int(r.batches)} batch${r.batches === 1 ? '' : 'es'} · ${int(r.locations)} locations · ${int(r.items)} products${r.live && r.live.last ? ` · last pick ${new Date(r.live.last).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}` : ''}</small></span>
          <span class="v">${fmt(r.points)}<small>pts today</small></span></div>`).join('')}` : ''}`;
    }
    function showPk(refresh) {
      if (refresh && !document.getElementById('pq-pk-ov')) return;
      const ov = overlay('pq-pk-ov');
      ov.classList.toggle('tv', pkTv);
      const tab = (k, t) => `<button data-pk="${k}" class="${pkTab === k ? 'on' : ''}">${t}</button>`;
      const body = !URL_ ? '<div class="lb-empty">needs the middle stop (Shift+8 → Leaderboard)</div>' : pkTab === 'pack' ? packHtml() : pkTab === 'chart' ? chartHtml() : pickHtml();
      const pkCount = pkTab === 'pack' ? (w) => w.list.length : pkTab === 'pick' ? (w) => pickSort(picksIn((picks && picks.list) || [], w.id)).length : null;
      const keep = document.activeElement && document.activeElement.classList.contains('pk-in');
      if (keep) return; // don't throw away an open date picker
      ov.innerHTML = `<div class="lb-panel"><h2>Pickers &amp; packers<span><button class="lb-gear" data-pkx="tv" title="Copy the TV link">📺</button><button class="lb-gear" data-pkx="close" title="Esc">✕</button></span></h2>
        <div class="lb-tabs">${tab('pick', '⛏ Pick')}${tab('pack', '📦 Pack')}${tab('chart', '📈 Charts')}</div>${URL_ ? whSwitch({ count: pkCount }) : ''}${body}</div>`;
      ov.querySelectorAll('[data-whv]').forEach((b) => (b.onclick = () => {
        if (pkTv) tvWh = b.dataset.whv;
        setView(b.dataset.whv);
        showPk(true);
        if (pkTab === 'chart') loadChart(chDate || todayStr());
      }));
      ov.querySelectorAll('[data-pk]').forEach((b) => (b.onclick = () => {
        pkTab = b.dataset.pk;
        showPk(true);
        if (pkTab === 'pick') loadPicks();
        if (pkTab === 'chart' && (!chData || Date.now() - chAt > 300000)) loadChart(chDate || todayStr());
      }));
      ov.querySelector('[data-pkx="close"]').onclick = () => close('pq-pk-ov');
      ov.querySelector('[data-pkx="tv"]').onclick = async (e) => {
        const link = `${location.origin}/picklists/batches#pickers${multiWh() ? '=' + viewWh() : ''}`;
        try { await navigator.clipboard.writeText(link); e.currentTarget.textContent = '✓'; } catch (_) { prompt('TV link:', link); }
      };
      ov.querySelectorAll('[data-dd]').forEach((b) => (b.onclick = () => { const n = +b.dataset.dd; loadChart(n ? addDay(chDate || todayStr(), n) : todayStr()); }));
      const din = ov.querySelector('.pk-in');
      if (din) din.addEventListener('change', () => { if (/^\d{4}-\d{2}-\d{2}$/.test(din.value) && din.value <= todayStr()) { din.blur(); loadChart(din.value); } });
    }
    function openPk(tv) {
      if (document.getElementById('pq-pk-ov')) return;
      pkTv = !!tv;
      if (tv) { pkTab = 'pick'; const m = location.hash.match(/^#pickers=(\d+)/); tvWh = m ? m[1] : null; if (tvWh) setView(tvWh); }
      showPk();
      if (!URL_) return;
      loadPicks();
      if (pkTab === 'chart') loadChart(chDate || todayStr());
      clearInterval(pkTimer);
      pkTimer = setInterval(() => {
        if (pkTab === 'pick') loadPicks();
        else if (pkTab === 'chart' && chDate === todayStr() && !chBusy && Date.now() - chAt > 300000) loadChart(chDate);
      }, 30000);
    }

    const typing = (t) => t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName));
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.altKey && !e.shiftKey && (e.key || '').toLowerCase() === 'l') { e.preventDefault(); if (document.getElementById('pq-lb-ov')) close('pq-lb-ov'); else showList(); return; }
      if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'Digit9' && isOwner() && URL_ && !typing(e.target)) { loneKey(e, () => (document.getElementById('pq-adm-ov') ? openAdmin() : unlock('Shift+9', true).then((ok) => ok && openAdmin()))); return; }
      if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === 'KeyP' && use('pickStats')) { e.preventDefault(); if (document.getElementById('pq-pk-ov')) close('pq-pk-ov'); else openPk(false); return; }
      if (e.key === 'Escape' && document.getElementById('pq-lock')) return;
      if (e.key === 'Escape') {
        const rv = document.querySelector('.iv-rev.open');
        if (rv) { rv.querySelector('[data-rv="ok"]')?.click(); return; }
        if (spinning || invBusy) return;
        close('pq-lb-ov'); close('pq-pf-ov'); close('pq-pk-ov'); close('pq-adm-ov');
      }
    });
    try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { shown = null; render(); }); } catch (_) {}
    window.addEventListener('storage', (e) => { if (e.key === LS_DATA) { data = lsGet(LS_DATA, data); render(); } });
    render();
    const due = !data || Date.now() - data.at > POLL;
    setTimeout(poll, due ? 1500 + Math.random() * 2000 : POLL - (Date.now() - data.at));
    setInterval(() => { if (!document.hidden || !data || Date.now() - data.at > POLL * 3) poll(); }, POLL);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (!data || Date.now() - data.at > POLL)) poll(); });

    // ---------- Shift+9 (only Ahmad): give / take coins, crates, items, skins, pass, XP ----------
    let adm = { who: null, q: '', p: null, note: '', log: null, flags: null, hooks: null, hookOpen: false, goal: undefined, needKey: false, evOpen: false, ev: undefined, annOpen: false, anns: null, annText: '', annTo: 'all', annH: '8' };
    async function adminPost(op, target, extra = {}) {
      const key = lsGet('pqsuite_admin_key', '');
      const r = await fetch(`${URL_}/admin`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json', ...(key ? { 'X-Admin-Key': key } : {}) }, body: JSON.stringify({ by: ME_ID, op, target, ...extra }) });
      const j = await r.json().catch(() => ({ err: `HTTP ${r.status}` }));
      // wrong / no key on this PC: ask for it in the panel itself (no browser prompt, those can be blocked or hide behind)
      if (r.status === 403) { adm.needKey = true; if (document.getElementById('pq-adm-ov')) showAdmin(); return { err: 'admin key needed on this PC' }; }
      adm.needKey = false;
      return j;
    }
    const admItems = () => Object.keys(ITEM_ICON);
    const RANK_OF = (id) => ({ '#e4ae39': 5, '#eb4b4b': 4, '#d32ce6': 3, '#8847ff': 2, '#4b69ff': 1 })[RARITY[id]] || 0;
    function showAdmin() {
      try { showAdminInner(); } catch (e) {
        diag('crash', `admin panel: ${e && e.message}`);
        const ov = overlay('pq-adm-ov');
        ov.innerHTML = `<div class="lb-panel sh-panel ad-panel"><h2>Admin</h2><div class="sh-note">⚠ ${escHtml((e && e.message) || String(e))} · Ctrl+Alt+D → Copy and send it</div></div>`;
      }
    }
    function showAdminInner() {
      const ov = overlay('pq-adm-ov');
      ov.classList.add('sh');
      const ppl = ((tot && tot.list) || []).slice().sort((a, b) => a.name.localeCompare(b.name));
      const ql = low(adm.q);
      const p = adm.p, who = ppl.find((x) => x.id === adm.who);
      const opt = (arr) => arr.map(([v, t]) => `<option value="${escHtml(v)}">${escHtml(t)}</option>`).join('');
      const tiers = ['common', 'uncommon', 'rare', 'epic', 'legendary'].map((t) => [t, tierName(t)]);
      const skins = ((prof && prof.skins) || []).map((x) => [x.id, x.name]);
      // announcements: everyone in the game + everyone else in Picqer (names this PC knows)
      const users = (lsGet(LS_USERS, null) || {}).map || {};
      const nameOf = (id) => (ppl.find((r) => r.id === String(id)) || {}).name || users[id] || '#' + id;
      function annBox() {
        const inGame = new Set(ppl.map((r) => r.id));
        const others = Object.entries(users).filter(([id]) => !inGame.has(String(id)) && !proxies.has(String(id))).map(([id, name]) => ({ id: String(id), name })).sort((a, b) => a.name.localeCompare(b.name));
        const sel = (v) => (String(adm.annTo) === String(v) ? ' selected' : '');
        const o = (r) => `<option value="${escHtml(r.id)}"${sel(r.id)}>${escHtml(r.name)}</option>`;
        const listed = adm.annTo === 'all' || ppl.some((r) => r.id === String(adm.annTo) && !proxies.has(r.id)) || others.some((r) => r.id === String(adm.annTo));
        const toOpts = `${listed ? '' : `<option value="${escHtml(adm.annTo)}" selected>${escHtml(nameOf(adm.annTo))}</option>`}<option value="all"${sel('all')}>📢 Everyone</option>${ppl.length ? `<optgroup label="In the game">${ppl.filter((r) => !proxies.has(r.id)).map(o).join('')}</optgroup>` : ''}${others.length ? `<optgroup label="Everyone else in Picqer">${others.map(o).join('')}</optgroup>` : ''}`;
        const hOpt = [['1', '1 hour'], ['4', '4 hours'], ['8', '8 hours'], ['24', '24 hours'], ['72', '3 days']].map(([v, t]) => `<option value="${v}"${String(adm.annH) === v ? ' selected' : ''}>${t}</option>`).join('');
        const when = (t) => new Date(t).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        const seenTxt = (x) => {
          const ids = Object.keys(x.seen || {});
          if (x.to === 'all') return `<span title="${escHtml(ids.map(nameOf).join(', ') || 'nobody yet')}">seen by ${ids.length}</span>`;
          return x.seen[x.to] ? `<span class="good">seen ✓ ${new Date(x.seen[x.to]).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}</span>` : '<span>not seen yet</span>';
        };
        const list = adm.anns == null ? '<div class="iv-empty">…</div>' : adm.anns.length ? adm.anns.map((x) => `<div class="ad-an${x.live ? '' : ' old'}"><span class="t">${when(x.at)}</span><b>${x.to === 'all' ? 'Everyone' : escHtml(nameOf(x.to))}</b><span class="tx" title="${escHtml(x.text)}">${escHtml(x.text)}</span>${x.live ? seenTxt(x) : '<span>ended</span>'}<button data-adun="${escHtml(x.id)}" title="${x.live ? 'Stop it: whoever didn\'t see it yet won\'t get it' : 'Remove'}">✕</button></div>`).join('') : '<div class="iv-empty">nothing sent yet</div>';
        return `<div class="ad-ann">
          <textarea id="ad-at" maxlength="500" rows="3" placeholder="Announcement… a card at the top of Picqer, once per person (also on another PC)">${escHtml(adm.annText)}</textarea>
          <div class="ad-r"><label>To</label><select id="ad-ato">${toOpts}</select><span class="ad-mut">for</span><select id="ad-ah">${hOpt}</select><button class="buy" data-adann>Send</button><small class="ad-cnt">${adm.annText.length}/500</small></div>
          <div class="ad-anns">${list}</div></div>`;
      }
      // where their coins came from: per kind in / out, then the last moves (newest first)
      const LED_NAME = { packing: '📦 packing (+ quests, streak, king, drops)', picking: '🛒 picking', 'crate open': '🎁 crates opened', item: '✨ items', 'skin crate': '🎰 skin crate', shop: '🛍️ shop', trade: '🤝 trades', pass: '🎟️ pass', admin: '🛠️ admin', 'daily login': '📅 daily login', 'shipment error': '⚠️ shipment errors', fx: '💫 name effects', 'shift report': '🗒️ shift report' };
      function ledgerHtml() {
        const L = adm.led;
        if (!L) return '<div class="iv-empty">…</div>';
        if (L.none) return '<div class="iv-empty">nothing traced yet · from now on every coin is written down</div>';
        const rows = Object.entries(L.tot || {}).sort((a, b) => (b[1].in - b[1].out) - (a[1].in - a[1].out));
        const sumIn = rows.reduce((x, [, t]) => x + t.in, 0), sumOut = rows.reduce((x, [, t]) => x + t.out, 0);
        const when = (t) => new Date(t).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
        return `<div class="ad-led"><table><tr><th>from</th><th class="n">in</th><th class="n">out</th><th class="n">net</th><th class="n">times</th></tr>
          ${L.open ? `<tr class="mut"><td>before tracking started</td><td class="n" colspan="3">${int(L.open)}</td><td></td></tr>` : ''}
          ${rows.map(([k, t]) => `<tr><td>${escHtml(LED_NAME[k] || k)}</td><td class="n good">${t.in ? '+' + int(t.in) : ''}</td><td class="n bad">${t.out ? '−' + int(t.out) : ''}</td><td class="n"><b>${int(t.in - t.out)}</b></td><td class="n mut">${t.n}</td></tr>`).join('')}
          <tr class="tot"><td>now</td><td class="n good">+${int(sumIn)}</td><td class="n bad">${sumOut ? '−' + int(sumOut) : ''}</td><td class="n"><b>${int((L.open || 0) + sumIn - sumOut)}</b></td><td></td></tr></table>
          <details><summary>last ${Math.min(60, (L.log || []).length)} moves</summary><div class="ad-ledlog">${(L.log || []).slice(-60).reverse().map(([t, k, d, bal, note]) => `<div><span class="mut">${when(t)}</span><span>${escHtml(LED_NAME[k] || k)}${note ? ` <i class="mut">${escHtml(note)}</i>` : ''}</span><b class="${d >= 0 ? 'good' : 'bad'}">${d >= 0 ? '+' : '−'}${int(Math.abs(d))}</b><span class="mut">= ${int(bal)}</span></div>`).join('')}</div></details></div>`;
      }
      // per person: what they have (skins + inventory, take with ✕ / −1), then give / take
      const skinCard = (id) => {
        const wear = p.mySkin === id || p.color === id, col = RARITY[id] || '#94a3b8';
        return `<div class="ad-sk${wear ? ' wear' : ''}" style="--r:${col}" title="${escHtml(nameOfSkin(id))}${wear ? ' · wearing' : ''}"><div class="sw" style="background:${swOf(id)}"></div><b>${escHtml(nameOfSkin(id))}</b>${wear ? '<i>wearing</i>' : ''}<button class="x" data-adtake="skin:${escHtml(id)}" title="take this skin">✕</button></div>`;
      };
      const invStacks = () => {
        const m = new Map();
        for (const x of p.inv || []) { const k = x.kind === 'crate' ? 'crate:' + x.tier : 'item:' + x.item; m.set(k, (m.get(k) || 0) + 1); }
        return [...m.entries()].map(([k, n]) => {
          const [kind, v] = k.split(':'), crate = kind === 'crate';
          const col = crate ? TIER_COL[v] || '#94a3b8' : ITEM_COL[v] || '#94a3b8';
          return `<div class="ad-iv" style="--r:${col}"><span class="ic">${crate ? TIER_ICON[v] || '📦' : ITEM_ICON[v] || '❔'}</span><b>${escHtml(crate ? tierName(v) : itemDef(v).name)}</b>${n > 1 ? `<i>×${n}</i>` : ''}<button class="x" data-adtake="${kind}:${escHtml(v)}" title="take 1">−1</button></div>`;
        }).join('');
      };
      const owned = ((p && p.owned) || []).slice().sort((x, y) => (RANK_OF(y) - RANK_OF(x)) || nameOfSkin(x).localeCompare(nameOfSkin(y)));
      // who has which skin: pick one (or search) → the people, who wears it first
      function ownBox() {
        if (!adm.owners) return '<div class="ad-ann"><div class="iv-empty">…</div></div>';
        const all = ((prof && prof.skins) || []).slice().sort((x, y) => (RANK_OF(y.id) - RANK_OF(x.id)) || x.name.localeCompare(y.name));
        const q = low(adm.ownQ || '');
        const ownersOf = (id) => (adm.owners[id] || []).filter(([u]) => u !== ME_ID);
        const rows = all.filter((x) => (!q || low(x.name).includes(q)) && (adm.ownAll || q || ownersOf(x.id).length)).sort((a, b) => ownersOf(b.id).length - ownersOf(a.id).length || (RANK_OF(b.id) - RANK_OF(a.id)));
        const list = rows.map((x) => {
          const o = ownersOf(x.id).sort((a, b) => b[1] - a[1] || nameOf(a[0]).localeCompare(nameOf(b[0])));
          return `<div class="ad-own${o.length ? '' : ' none'}" style="--r:${RARITY[x.id] || '#94a3b8'}"><div class="sw" style="background:${swOf(x.id)}"></div><b>${escHtml(x.name)}</b><small>${o.length}</small><div class="ppl">${o.length ? o.map(([id, w]) => `<button data-adw="${escHtml(id)}" class="${w ? 'w' : ''}" title="${w ? 'wearing it' : 'owns it'}">${escHtml(nameOf(id))}${w ? ' ●' : ''}</button>`).join('') : '<span class="ad-mut">nobody (besides you)</span>'}</div></div>`;
        }).join('');
        return `<div class="ad-ann ad-owners"><div class="ad-r"><label>Skin</label><input id="ad-oq" placeholder="search a skin…" value="${escHtml(adm.ownQ || '')}" style="flex:1"><label class="ad-mut" style="display:flex;align-items:center;gap:4px;white-space:nowrap"><input type="checkbox" id="ad-oall" ${adm.ownAll ? 'checked' : ''}>also skins nobody has</label></div><div class="ad-r"><label></label><span class="ad-mut">most owners first · ● = wearing it · click a name to open them · you own every skin so you are left out</span></div><div class="ad-ownl">${list || '<div class="iv-empty">nobody owns a skin yet</div>'}</div></div>`;
      }
      const right = !adm.who ? '<div class="iv-empty">pick someone on the left</div>' : !p ? '<div class="iv-empty">…</div>' : `
        <div class="ad-card">
          <div class="ad-who"><b>${escHtml(who ? who.name : '#' + adm.who)}</b><span>🪙 ${int(p.balance)}</span></div>
          <div class="ad-tags"><span>pass ${p.pass && p.pass.owned ? '✓' : '–'} · lv ${p.pass ? p.pass.lv : 0}</span><span>${(p.inv || []).length} in inventory</span><span>${owned.length} skins</span>${p.mySkin ? `<span>wearing ${escHtml(nameOfSkin(p.mySkin))}</span>` : ''}${p.noSkins ? '<span class="bad">skins off</span>' : ''}
            ${p.effects && p.effects.frozenUntil > Date.now() ? '<span class="bad">frozen</span>' : ''}${p.effects && p.effects.boostUntil > Date.now() ? `<span class="good">boost ${leftTxt(p.effects.boostUntil)}</span>` : ''}${p.effects && p.effects.shieldUntil > Date.now() ? '<span class="good">shield</span>' : ''}</div>
        </div>
        <div class="ad-sec"><h4>Skins <small>${owned.length}</small></h4>${owned.length ? `<div class="ad-skg">${owned.map(skinCard).join('')}</div>` : '<div class="iv-empty">no skins</div>'}</div>
        <div class="ad-sec"><h4>Inventory <small>${(p.inv || []).length}</small></h4>${(p.inv || []).length ? `<div class="ad-ivg">${invStacks()}</div>` : '<div class="iv-empty">empty</div>'}</div>
        <div class="ad-sec"><h4>Coin trace ${adm.led && !adm.led.none ? `<small>since ${new Date(adm.led.since).toLocaleDateString('nl-NL')}</small>` : ''}</h4>${ledgerHtml()}</div>
        <div class="ad-sec"><h4>Give / take</h4>
        <div class="ad-rows">
          <div class="ad-r"><label>Coins</label><input type="number" id="ad-coins" value="1000" min="1"><button class="buy" data-ad="coins">Give</button><button data-ad="coins-">Take</button></div>
          <div class="ad-r"><label>Crate</label><select id="ad-tier">${opt(tiers)}</select><input type="number" id="ad-cn" value="1" min="1"><button class="buy" data-ad="crate">Give</button><button data-ad="uncrate">Take</button></div>
          <div class="ad-r"><label>Item</label><select id="ad-item">${opt(admItems().map((k) => [k, itemDef(k).name]))}</select><input type="number" id="ad-in" value="1" min="1"><button class="buy" data-ad="item">Give</button><button data-ad="unitem">Take</button></div>
          <div class="ad-r"><label>Skin</label><select id="ad-skin">${opt(skins)}</select><button class="buy" data-ad="skin">Give</button><button data-ad="unskin">Take</button></div>
          <div class="ad-r"><label>Pass</label>${p.pass && p.pass.owned ? '<button data-ad="unpass">Take pass</button>' : '<button class="buy" data-ad="pass">Give pass</button>'}<input type="number" id="ad-xp" value="1000"><button data-ad="xp">+ XP</button></div>
          <div class="ad-r"><label>Skins</label>${p.noSkins ? '<button class="buy" data-ad="noskins-on">Turn skins on</button><span style="font-size:11.5px;color:#dc2626;margin-left:6px">off for this person</span>' : '<button data-ad="noskins-off">Turn skins off</button><span style="font-size:11.5px;color:#64748b;margin-left:6px">on</span>'}</div>
          <div class="ad-r"><label>Always skins</label>${p.skinsOn ? '<button class="buy" data-ad="skinson-off">Back to normal</button><span style="font-size:11.5px;color:#16a34a;margin-left:6px">skins on for them, also when off for everyone</span>' : '<button data-ad="skinson-on">Skins always on</button><span style="font-size:11.5px;color:#64748b;margin-left:6px">follows the everyone switch</span>'}</div>
          <div class="ad-r"><label>Trade PIN</label>${adm.pin ? '<button data-ad="pinreset">Remove PIN</button><span style="font-size:11.5px;color:#64748b;margin-left:6px">has one · remove = they make a new one</span>' : '<span style="font-size:11.5px;color:#64748b">none yet</span>'}</div>
          <div class="ad-r"><label>Effects</label><button data-ad="clear">Unfreeze</button><input type="number" id="ad-bm" value="30"><button data-ad="boost">Boost min</button></div>
          <div class="ad-r"><label>Message</label><button data-ad-msg>📩 Send them a message</button></div>
        </div></div>`;
      const fl = adm.flags || {};
      const flagSw = (k, t) => `<label class="ad-flag"><input type="checkbox" data-adf="${k}" ${fl[k] === false ? '' : 'checked'} ${adm.flags ? '' : 'disabled'}>${t}</label>`;
      ov.innerHTML = `<div class="lb-panel sh-panel ad-panel"><div class="sh-top"><h2>Admin</h2><div class="ad-flags"><span>everyone</span>${flagSw('cardColor', 'Product colors')}${flagSw('skins', 'Skins')}</div><span class="cb-auto-sp" style="flex:1"></span><button class="lb-gear" data-ad-ev title="Event: x coins / x drops / x pass XP for everyone">🎉</button><button class="lb-gear" data-ad-own title="Who has which skin">🎨</button><button class="lb-gear" data-ad-reset title="Great reset (coins, skins, crates, items, pass → 0 for everyone)">♻️</button><button class="lb-gear" data-ad-ann title="Announcement: a text for everyone or one person">📢</button><button class="lb-gear" data-ad-hook title="Discord: logs + end of shift report">🔔</button><button class="lb-gear" data-ad-log title="last 50 actions">📜</button><button class="sh-x" data-adx>✕</button></div>
        ${adm.needKey ? `<div class="ad-goal"><label>Admin key</label><input type="password" id="ad-key" placeholder="ADMIN_KEY from Cloudflare" style="width:260px" autocomplete="off"><button class="buy" data-adkey>Save on this PC</button></div>` : ''}
        ${adm.note ? `<div class="sh-note">${escHtml(adm.note)}</div>` : ''}
        <div class="ad-goal"><label>Shift goal</label><span>start</span><input type="time" id="ad-gf" value="${(adm.goal && adm.goal.from) || '18:00'}"><input type="number" id="ad-gs" min="0" placeholder="auto" title="open picklists at the start time (empty = counted by itself)" value="${adm.goal && adm.goal.start ? adm.goal.start : ''}"><span>→</span><input type="number" id="ad-gt" min="1" placeholder="goal" value="${adm.goal ? adm.goal.target : ''}" title="max open picklists at the end time"><span>at</span><input type="time" id="ad-gz" value="${(adm.goal && adm.goal.to) || '23:00'}"><button class="buy" data-adg="save">Set</button>${adm.goal ? '<button data-adg="off">Off</button>' : '<small>no goal = no bar</small>'}</div>
        ${adm.evOpen ? `<div class="ad-ann">
          ${adm.ev ? `<div class="ad-r"><label>Now</label><b>${escHtml(evTxt(adm.ev))}</b><span class="ad-mut">${leftTxt(adm.ev.until)} left</span><button data-adev="off">Stop it</button></div>` : '<div class="ad-r"><label>Now</label><span class="ad-mut">no event</span></div>'}
          <div class="ad-r"><label>Name</label><input id="ad-en" maxlength="40" placeholder="Triple coins (empty = made from the numbers)" style="flex:1"></div>
          <div class="ad-r"><label>Coins x</label><input type="number" id="ad-ex" value="3" min="1" max="10" step="0.5"><span class="ad-mut">drops x</span><input type="number" id="ad-el" value="1" min="1" max="20" step="0.5"><span class="ad-mut">pass XP x</span><input type="number" id="ad-ep" value="1" min="1" max="10" step="0.5"><span class="ad-mut">for</span><input type="number" id="ad-em" value="60" min="1" max="1440"><span class="ad-mut">min</span><button class="buy" data-adev="go">Start</button></div>
          <div class="ad-r"><label></label><span class="ad-mut">quick:</span><button data-adq="2,1,1">Double coins</button><button data-adq="3,1,1">Triple coins</button><button data-adq="1,5,1">Crate rain (x5 drops)</button><button data-adq="1,1,2">Double XP</button><button data-adq="2,2,2">Happy hour (x2 all)</button></div>
          <div class="ad-r"><label>Team quest</label><select id="ad-tw">${whsOf().map((w) => `<option value="${escHtml(w.id)}">${escHtml(w.name || w.id)}</option>`).join('')}</select><input type="number" id="ad-tt" placeholder="picklists" min="1" style="width:100px"><select id="ad-tr">${['common', 'uncommon', 'rare', 'epic'].map((t) => `<option value="${t}">${t} crate</option>`).join('')}</select><button class="buy" data-adtq="go">Start</button>${data && data.teamq ? `<span class="ad-mut">${escHtml(data.teamq.whName || '')} ${int(data.teamq.n)}/${int(data.teamq.target)}${data.teamq.done ? ' ✓' : ''}</span><button data-adtq="off">Stop</button>` : ''}</div>
          <div class="ad-r"><label></label><span class="ad-mut">team quest: one warehouse at a time, counts from now until midnight, everyone who closed 3+ there gets the crate</span></div>
          <div class="ad-r"><label></label><span class="ad-mut">a new event replaces the running one · everyone gets a card when it starts · boosts still count on top</span></div></div>` : ''}
        ${adm.hookOpen ? `<div class="ad-hooks">
          <div class="ad-r"><label>Logs</label><input id="ad-hlog" placeholder="Discord webhook URL" value="${escHtml((adm.hooks || {}).log || '')}"><button data-adh="test-log">Test</button></div>
          <div class="ad-r"><label>Report</label><input id="ad-hrep" placeholder="Discord webhook URL" value="${escHtml((adm.hooks || {}).report || '')}"><input id="ad-hat" type="time" value="${escHtml((adm.hooks || {}).reportAt || '22:30')}"><button data-adh="test-report">Send now</button></div>
          <div class="ad-r"><label>Admin</label><input id="ad-hadm" placeholder="Discord webhook URL for Shift+9 actions (empty = Logs)" value="${escHtml((adm.hooks || {}).admin || '')}"><button data-adh="test-admin">Test</button></div>
          <div class="ad-r"><label>Game</label><input id="ad-hgame" placeholder="Discord webhook URL for every trade + skin crate spin (empty = Admin, else Logs)" value="${escHtml((adm.hooks || {}).game || '')}"><button data-adh="test-game">Test</button></div>
          <div class="ad-r"><label></label><button class="buy" data-adh="save">Save</button></div></div>` : ''}
        ${adm.resetOpen ? `<div class="ad-reset"><div class="ad-r"><label><b class="h">Great reset</b></label><span class="ad-mut">coins, spent, skins, colors, crates, items, pass, effects, pity and the coin trace → 0 for <b>everyone</b>. Work stats, names, streaks, achievements, friends stay. A full copy is saved first (last 5 kept).</span></div>
          <div class="ad-r"><label>Type RESET</label><input id="ad-rst" placeholder="RESET" autocomplete="off" style="width:120px"><button data-adrst style="background:#dc2626;border-color:#dc2626;color:#fff">Reset everything</button></div>
          ${(adm.backups || []).length ? `<div class="ad-r"><label>Copies</label><span class="ad-mut">undo = put a copy back</span></div>${adm.backups.map((x) => `<div class="ad-r"><label></label><span>${new Date(x.at).toLocaleString('nl-NL')} · ${x.people} people</span><button data-adrestore="${escHtml(x.key)}">Put this copy back</button></div>`).join('')}` : ''}</div>` : ''}
        ${adm.ownOpen ? ownBox() : ''}
        ${adm.annOpen ? annBox() : ''}
        ${adm.log ? `<div class="ad-log">${adm.log.map((x) => `<div><span>${new Date(x.at).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>${escHtml(x.what.replace(/→ (\d+)$/, (m, id) => '→ ' + ((ppl.find((y) => y.id === id) || {}).name || '#' + id)))}${x.id && x.id !== '32247' && !/^admin/.test(x.what) ? ` · ${escHtml((ppl.find((y) => y.id === String(x.id)) || {}).name || '#' + x.id)}` : ''}</div>`).join('') || '–'}</div>` : ''}
        <div class="ad-body"><div class="ad-left"><input class="iv-q ad-q" placeholder="Search…" value="${escHtml(adm.q)}"><div class="iv-ppl">${ppl.map((r) => `<button data-adw="${escHtml(r.id)}" data-n="${escHtml(low(r.name))}" class="${ql && !low(r.name).includes(ql) ? 'hide' : ''}${r.id === adm.who ? ' on' : ''}">${escHtml(r.name)}<small>${int(r.balance)}</small></button>`).join('') || '<div class="iv-empty">…</div>'}</div></div>
        <div class="ad-right">${right}</div></div></div>`;
      ov.querySelector('[data-adx]').onclick = () => close('pq-adm-ov');
      ov.querySelectorAll('[data-adf]').forEach((b) => (b.onchange = async () => {
        b.disabled = true;
        const j = await adminPost('flags', '', { flags: { [b.dataset.adf]: b.checked } }).catch((e) => ({ err: e.message }));
        if (j.flags) { adm.flags = j.flags; lsSet(LS_FLAGS, j.flags); window.dispatchEvent(new Event('pq-flags')); }
        adm.note = j.err || `${b.parentNode.textContent.trim()} ${b.checked ? 'on' : 'OFF'} for everyone · every PC within ~30 s`;
        showAdmin();
      }));
      ov.querySelector('[data-adkey]')?.addEventListener('click', () => {
        const k = (ov.querySelector('#ad-key').value || '').trim();
        if (!k) return;
        lsSet('pqsuite_admin_key', k);
        adm.needKey = false; adm.note = 'key saved on this PC';
        showAdmin();
        adminPost('flags', '').then((j) => { if (j.flags) { adm.flags = j.flags; showAdmin(); } });
        adminPost('goal', '').then((j) => { if (!j.err) { adm.goal = j.goal; showAdmin(); } });
      });
      ov.querySelectorAll('[data-adg]').forEach((b) => (b.onclick = async () => {
        const goal = b.dataset.adg === 'off' ? { target: 0 } : { target: +ov.querySelector('#ad-gt').value || 0, from: ov.querySelector('#ad-gf').value, to: ov.querySelector('#ad-gz').value, start: +ov.querySelector('#ad-gs').value || 0 };
        b.disabled = true;
        const j = await adminPost('goal', '', { goal }).catch((e) => ({ err: e.message }));
        if (!j.err) adm.goal = j.goal;
        adm.note = j.err || (j.goal ? `shift goal: ${j.goal.start ? int(j.goal.start) : 'counted'} at ${j.goal.from} → ${int(j.goal.target)} at ${j.goal.to} · everyone sees it within ~3 min` : 'shift goal off · bar gone everywhere');
        showAdmin();
      }));
      ov.querySelector('[data-ad-hook]').onclick = async () => {
        adm.hookOpen = !adm.hookOpen;
        if (adm.hookOpen && !adm.hooks) { const j = await adminPost('hooks', ''); adm.hooks = j.hooks || {}; adm.note = j.err || ''; }
        showAdmin();
      };
      ov.querySelectorAll('[data-adh]').forEach((b) => (b.onclick = async () => {
        const hooks = { log: ov.querySelector('#ad-hlog').value, report: ov.querySelector('#ad-hrep').value, reportAt: ov.querySelector('#ad-hat').value || '22:30', admin: ov.querySelector('#ad-hadm').value, game: ov.querySelector('#ad-hgame').value };
        b.disabled = true;
        let j = await adminPost('hooks', '', { hooks }).catch((e) => ({ err: e.message }));
        if (!j.err && b.dataset.adh !== 'save') j = await adminPost('hooks', '', { test: b.dataset.adh === 'test-report' ? 'report' : b.dataset.adh === 'test-admin' ? 'admin' : b.dataset.adh === 'test-game' ? 'game' : 'log' }).catch((e) => ({ err: e.message }));
        if (j.hooks) adm.hooks = j.hooks;
        adm.note = j.err || (b.dataset.adh === 'save' ? 'saved ✓' : 'sent ✓ · check Discord');
        showAdmin();
      }));
      ov.querySelector('[data-ad-log]').onclick = async () => { if (adm.log) { adm.log = null; return showAdmin(); } const j = await adminPost('log', ''); adm.log = j.log || []; adm.note = j.err || ''; showAdmin(); };
      // events
      ov.querySelector('[data-ad-reset]').onclick = async () => {
        adm.resetOpen = !adm.resetOpen; showAdmin();
        if (adm.resetOpen) { const j = await adminPost('backups', '').catch((e) => ({ err: e.message })); adm.backups = j.backups || []; showAdmin(); }
      };
      ov.querySelector('[data-adrst]')?.addEventListener('click', async (e) => {
        const v = (ov.querySelector('#ad-rst') || {}).value || '';
        if (v !== 'RESET') { adm.note = 'type RESET (capitals) first'; showAdmin(); return; }
        if (!(e.currentTarget.dataset.sure && Date.now() - +e.currentTarget.dataset.sure < 4000)) { e.currentTarget.dataset.sure = Date.now(); e.currentTarget.textContent = 'Really? click again'; return; }
        e.currentTarget.disabled = true;
        const j = await adminPost('reset', '', { confirm: 'RESET' }).catch((er) => ({ err: er.message }));
        adm.note = j.err || j.note; adm.backups = j.backups || adm.backups; adm.p = null; adm.led = null;
        if (j.ok) { tot = null; loadTotals().then(() => showAdmin()); try { const pr = await (await fetch(`${URL_}/profile?id=${ME_ID}`, { credentials: 'omit', cache: 'no-store' })).json(); setProf(pr); } catch (_) {} }
        showAdmin();
      });
      ov.querySelectorAll('[data-adrestore]').forEach((b) => (b.onclick = async () => {
        if (!(b.dataset.sure && Date.now() - +b.dataset.sure < 4000)) { b.dataset.sure = Date.now(); b.textContent = 'Sure? click again'; return; }
        b.disabled = true;
        const j = await adminPost('restore', '', { key: b.dataset.adrestore }).catch((er) => ({ err: er.message }));
        adm.note = j.err || j.note; tot = null; loadTotals().then(() => showAdmin());
        showAdmin();
      }));
      ov.querySelector('[data-ad-own]').onclick = async () => {
        adm.ownOpen = !adm.ownOpen; showAdmin();
        if (adm.ownOpen) { const j = await adminPost('owners', '').catch((e) => ({ err: e.message })); adm.owners = j.owners || {}; if (j.err) adm.note = j.err; showAdmin(); }
      };
      ov.querySelector('#ad-oall')?.addEventListener('change', (e) => { adm.ownAll = e.target.checked; showAdmin(); });
      ov.querySelector('#ad-oq')?.addEventListener('input', (e) => { adm.ownQ = e.target.value; const pos = e.target.selectionStart; showAdmin(); const i = document.getElementById('ad-oq'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } });
      ov.querySelectorAll('[data-adtake]').forEach((b) => (b.onclick = async () => {
        const [kind, what] = b.dataset.adtake.split(':');
        if (kind === 'skin' && !(b.dataset.sure && Date.now() - +b.dataset.sure < 3000)) { b.dataset.sure = Date.now(); b.textContent = 'sure?'; b.classList.add('sure'); return; } // skins: click twice
        b.disabled = true;
        const op = kind === 'skin' ? 'unskin' : kind === 'crate' ? 'uncrate' : 'unitem';
        const j = await adminPost(op, adm.who, { what, n: 1 }).catch((e) => ({ err: e.message }));
        if (j.profile) adm.p = j.profile;
        if (adm.who === ME_ID && j.profile) setProf(j.profile);
        if (adm.owners && kind === 'skin') adm.owners[what] = (adm.owners[what] || []).filter(([id]) => id !== adm.who);
        adm.note = j.err || `took ${kind === 'skin' ? nameOfSkin(what) : kind === 'crate' ? tierName(what) + ' crate' : itemDef(what).name} from ${nameOf(adm.who)}`;
        showAdmin();
      }));
      ov.querySelector('[data-ad-ev]').onclick = async () => { adm.evOpen = !adm.evOpen; showAdmin(); if (adm.evOpen) { const j = await adminPost('event', '').catch((e) => ({ err: e.message })); adm.ev = j.event || null; if (j.err) adm.note = j.err; showAdmin(); } };
      ov.querySelectorAll('[data-adq]').forEach((b) => (b.onclick = () => { const [x, l, p] = b.dataset.adq.split(','); ov.querySelector('#ad-ex').value = x; ov.querySelector('#ad-el').value = l; ov.querySelector('#ad-ep').value = p; ov.querySelector('#ad-en').value = b.textContent.replace(/ \(.*/, ''); }));
      ov.querySelectorAll('[data-adev]').forEach((b) => (b.onclick = async () => {
        b.disabled = true;
        const v = (id) => ov.querySelector(id).value;
        const body = b.dataset.adev === 'off' ? { off: true } : { event: { name: v('#ad-en'), x: +v('#ad-ex'), luck: +v('#ad-el'), xp: +v('#ad-ep'), min: +v('#ad-em') } };
        const j = await adminPost('event', '', body).catch((e) => ({ err: e.message }));
        if (!j.err) adm.ev = j.event || null;
        adm.note = j.err || (adm.ev ? `event started ✓ · ${evTxt(adm.ev)} · ${leftTxt(adm.ev.until)}` : 'event stopped');
        showAdmin();
      }));
      ov.querySelectorAll('[data-adtq]').forEach((b) => (b.onclick = async () => {
        b.disabled = true;
        const body = b.dataset.adtq === 'off' ? { off: true } : { teamq: { wh: ov.querySelector('#ad-tw').value, target: +ov.querySelector('#ad-tt').value, tier: ov.querySelector('#ad-tr').value } };
        if (body.teamq && !(body.teamq.target > 0)) { adm.note = 'how many picklists?'; return showAdmin(); }
        const j = await adminPost('teamq', '', body).catch((e) => ({ err: e.message }));
        if (!j.err && data) data.teamq = j.teamq || null;
        adm.note = j.err || (j.teamq ? `team quest started ✓ · ${j.teamq.whName}: ${j.teamq.target} picklists` : 'team quest stopped');
        showAdmin();
      }));
      // announcements
      const loadAnns = async () => { const j = await adminPost('anns', '').catch((e) => ({ err: e.message })); adm.anns = j.anns || adm.anns || []; if (j.err) adm.note = j.err; showAdmin(); };
      ov.querySelector('[data-ad-ann]').onclick = () => { adm.annOpen = !adm.annOpen; showAdmin(); if (adm.annOpen) { names().then(() => document.getElementById('pq-adm-ov') && showAdmin()).catch(() => {}); loadAnns(); } };
      ov.querySelector('[data-ad-msg]')?.addEventListener('click', () => { adm.annOpen = true; adm.annTo = adm.who; showAdmin(); setTimeout(() => document.getElementById('ad-at')?.focus(), 30); if (!adm.anns) loadAnns(); });
      const annT = ov.querySelector('#ad-at');
      if (annT) annT.addEventListener('input', () => { adm.annText = annT.value; const c = ov.querySelector('.ad-cnt'); if (c) c.textContent = `${annT.value.length}/500`; });
      ov.querySelector('#ad-ato')?.addEventListener('change', (e) => { adm.annTo = e.target.value; });
      ov.querySelector('#ad-ah')?.addEventListener('change', (e) => { adm.annH = e.target.value; });
      ov.querySelector('[data-adann]')?.addEventListener('click', async (e) => {
        const text = (annT.value || '').trim();
        if (!text) { adm.note = 'write something first'; return showAdmin(); }
        e.currentTarget.disabled = true;
        const to = ov.querySelector('#ad-ato').value, hours = +ov.querySelector('#ad-ah').value || 8;
        const j = await adminPost('announce', '', { text, to, hours, byName: ME.name || '' }).catch((er) => ({ err: er.message }));
        if (j.anns) { adm.anns = j.anns; adm.annText = ''; }
        adm.note = j.err || `sent ✓ · ${to === 'all' ? 'everyone' : nameOf(to)} sees it when Picqer is open (within ~1 min) · for ${hours} h`;
        showAdmin();
      });
      ov.querySelectorAll('[data-adun]').forEach((b) => (b.onclick = async () => {
        b.disabled = true;
        const j = await adminPost('unannounce', '', { aid: b.dataset.adun }).catch((er) => ({ err: er.message }));
        if (j.anns) adm.anns = j.anns;
        adm.note = j.err || 'removed · nobody new gets it';
        showAdmin();
      }));
      const q = ov.querySelector('.ad-q');
      q.oninput = () => { adm.q = q.value; const v = low(q.value); ov.querySelectorAll('[data-adw]').forEach((b) => b.classList.toggle('hide', !!v && !b.dataset.n.includes(v))); };
      ov.querySelectorAll('[data-adw]').forEach((b) => (b.onclick = async () => {
        adm.who = b.dataset.adw; adm.p = null; adm.led = null; adm.note = '';
        showAdmin();
        const who0 = adm.who;
        const [pp, lg] = await Promise.all([
          fetch(`${URL_}/profile?id=${adm.who}`, { credentials: 'omit', cache: 'no-store' }).then((r) => r.json()).catch(() => null),
          adminPost('ledger', adm.who).catch(() => ({})),
        ]);
        if (adm.who !== who0) return;
        adm.p = pp; adm.led = (lg && lg.ledger) || { none: true }; adm.pin = !!(lg && lg.pin);
        showAdmin();
      }));
      const val = (id) => (ov.querySelector('#' + id) || {}).value;
      ov.querySelectorAll('[data-ad]').forEach((b) => (b.onclick = async () => {
        const k = b.dataset.ad;
        const body = k === 'coins' ? { n: +val('ad-coins') } : k === 'coins-' ? { n: -Math.abs(+val('ad-coins')) } : k === 'crate' || k === 'uncrate' ? { what: val('ad-tier'), n: +val('ad-cn') }
          : k === 'noskins-off' ? { on: true } : k === 'noskins-on' ? { on: false }
          : k === 'skinson-on' ? { on: true } : k === 'skinson-off' ? { on: false }
          : k === 'item' || k === 'unitem' ? { what: val('ad-item'), n: +val('ad-in') } : k === 'skin' || k === 'unskin' ? { what: val('ad-skin') } : k === 'xp' ? { n: +val('ad-xp') } : k === 'boost' ? { n: +val('ad-bm') } : {};
        b.disabled = true;
        const j = await adminPost(k === 'coins-' ? 'coins' : /^noskins/.test(k) ? 'noskins' : /^skinson/.test(k) ? 'skinson' : k, adm.who, body).catch((e) => ({ err: e.message }));
        if (k === 'pinreset' && j.ok) adm.pin = false;
        if (j.ok) adminPost('ledger', adm.who).then((lg) => { if (lg && lg.ledger) { adm.led = lg.ledger; showAdmin(); } }).catch(() => {});
        if (j.profile) adm.p = j.profile;
        adm.note = j.err || '✓';
        if (adm.who === ME_ID && j.profile) setProf(j.profile);
        showAdmin();
        if (!j.err) loadTotals();
      }));
      setTimeout(() => { const i = ov.querySelector('.ad-q'); if (i && !adm.who) i.focus(); }, 20);
    }
    function openAdmin() {
      if (document.getElementById('pq-adm-ov')) return close('pq-adm-ov');
      showAdmin();
      adminPost('flags', '').then((j) => { if (j.flags) { adm.flags = j.flags; if (document.getElementById('pq-adm-ov')) showAdmin(); } }).catch(() => {});
      adminPost('goal', '').then((j) => { if (!j.err) { adm.goal = j.goal; if (document.getElementById('pq-adm-ov')) showAdmin(); } }).catch(() => {});
      if (!tot || Date.now() - tot.at > 60000) loadTotals().then(() => { if (document.getElementById('pq-adm-ov')) showAdmin(); });
    }
    addStyle('pq-pin-style', `
      #pq-pin{position:fixed;inset:0;z-index:2147483006;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.5);backdrop-filter:blur(3px)}
      #pq-pin .pk{width:min(320px,calc(100vw - 32px));background:#fff;color:#0f172a;border-radius:14px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,.35);font:500 13px system-ui,sans-serif}
      html.pq-dark #pq-pin .pk{background:#111827;color:#f1f5f9}
      #pq-pin b{display:block;font-size:15px} #pq-pin p{margin:4px 0 10px;color:#64748b;font-size:12px}
      #pq-pin input{width:100%;box-sizing:border-box;padding:9px 11px;margin-bottom:6px;border-radius:9px;border:1px solid #cbd5e1;font:700 18px system-ui,sans-serif;letter-spacing:.3em;text-align:center;background:transparent;color:inherit;outline:none}
      #pq-pin .er{min-height:16px;color:#e11d48;font-size:12px}
      #pq-pin .bt{display:flex;justify-content:flex-end;gap:8px;margin-top:8px} #pq-pin button{font:700 12.5px system-ui,sans-serif;padding:7px 14px;border-radius:8px;border:1px solid #cbd5e1;background:transparent;color:inherit;cursor:pointer} #pq-pin .ok{background:#6366f1;border-color:#6366f1;color:#fff}
    `);
    addStyle('pq-adm-style', `
      .ad-panel{width:min(820px,100%) !important}
      .ad-flags{display:flex;align-items:center;gap:10px;margin-left:14px;padding:5px 12px;border-radius:999px;border:1px solid var(--line);background:var(--soft);font:600 12px system-ui,sans-serif}
      .ad-flags span{color:var(--mut)}
      .ad-flag{display:flex;align-items:center;gap:5px;cursor:pointer}
      .ad-goal{display:flex;align-items:center;gap:8px;margin-top:10px;font:600 12px system-ui,sans-serif;flex-wrap:wrap}
      .ad-goal label{color:var(--mut);width:72px}
      .ad-goal span,.ad-goal small{color:var(--mut)}
      .ad-goal input{padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:600 12.5px system-ui,sans-serif;width:100px}
      .ad-goal button{padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:700 12px system-ui,sans-serif;cursor:pointer}
      .ad-goal button.buy{background:#6366f1;border-color:#6366f1;color:#fff}
      .ad-hooks{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}
      .ad-hooks .ad-r input:not([type=time]){flex:1;width:auto}
      .ad-q{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:500 13px system-ui,sans-serif;margin-bottom:8px;outline:none}
      .ad-body{display:grid;grid-template-columns:240px 1fr;gap:18px;margin-top:14px}
      .ad-left .iv-ppl{max-height:420px}
      .ad-left .iv-ppl button.on{background:var(--hi)}
      .ad-who{display:flex;justify-content:space-between;align-items:baseline}
      .ad-who b{font:800 17px system-ui,sans-serif} .ad-who span{font:700 15px system-ui,sans-serif}
      .ad-tags{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 12px}
      .ad-tags span{padding:3px 9px;border-radius:999px;border:1px solid var(--line);background:var(--soft);font:600 11.5px system-ui,sans-serif;color:var(--mut)}
      .ad-tags .bad{color:#e11d48} .ad-tags .good{color:#059669}
      .ad-rows{display:flex;flex-direction:column;gap:8px}
      .ad-led table{width:100%;border-collapse:collapse;font-size:12px} .ad-led th{text-align:left;color:var(--mut);font-weight:600;padding:3px 6px;border-bottom:1px solid var(--line)} .ad-led td{padding:3px 6px;border-bottom:1px solid var(--line)}
      .ad-led .n{text-align:right;font-variant-numeric:tabular-nums} .ad-led .good{color:#16a34a} .ad-led .bad{color:#dc2626} .ad-led .mut{color:var(--mut)} .ad-led tr.tot td{border-bottom:0;font-weight:700}
      .ad-led details{margin-top:6px;font-size:12px} .ad-led summary{cursor:pointer;color:var(--mut)}
      .ad-ledlog{max-height:220px;overflow:auto;margin-top:4px} .ad-ledlog div{display:grid;grid-template-columns:92px 1fr 70px 80px;gap:6px;padding:2px 0;border-bottom:1px solid var(--line)} .ad-ledlog b{text-align:right} .ad-ledlog i{font-style:normal}
      .ad-reset{border:1px solid #fecaca;background:color-mix(in srgb,#ef4444 6%,transparent);border-radius:10px;padding:10px 12px;margin-bottom:10px}
      .ad-reset b.h{color:#dc2626}
      .ad-card{background:var(--soft);border-radius:10px;padding:10px 12px;margin-bottom:10px}
      .ad-sec{margin:0 0 12px} .ad-sec h4{margin:0 0 6px;font:800 11.5px system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:var(--mut)} .ad-sec h4 small{font-weight:600;margin-left:4px;color:var(--mut);opacity:.75}
      .ad-skg{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:6px;max-height:260px;overflow:auto;padding:2px}
      .ad-sk{position:relative;color:var(--fg);border:1px solid var(--line);border-left:3px solid var(--r);border-radius:8px;padding:5px 6px 6px;background:var(--bg);font-size:11.5px;display:flex;flex-direction:column;gap:3px}
      .ad-sk .sw{height:26px;border-radius:5px;border:1px solid rgba(0,0,0,.08)} .ad-sk b{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ad-sk i{font-style:normal;font-size:10px;color:#16a34a;font-weight:700} .ad-sk.wear{box-shadow:0 0 0 2px #22c55e55}
      .ad-sk .x,.ad-iv .x{position:absolute;top:3px;right:3px;border:0;border-radius:5px;background:rgba(15,23,42,.65);color:#fff;font:700 10px system-ui,sans-serif;padding:2px 5px;cursor:pointer;opacity:0;transition:opacity .12s}
      .ad-sk:hover .x,.ad-iv:hover .x,.ad-sk .x.sure{opacity:1} .ad-sk .x.sure{background:#dc2626}
      .ad-ivg{display:flex;flex-wrap:wrap;gap:6px}
      .ad-iv{position:relative;display:flex;align-items:center;gap:6px;color:var(--fg);border:1px solid var(--line);border-left:3px solid var(--r);border-radius:8px;padding:5px 34px 5px 7px;background:var(--bg);font-size:12px}
      .ad-iv .ic{font-size:16px} .ad-iv i{font-style:normal;font-weight:800;color:var(--r)} .ad-iv .x{opacity:1;top:50%;transform:translateY(-50%)}
      .ad-owners .ad-ownl{max-height:340px;overflow:auto;display:flex;flex-direction:column;gap:4px;margin-top:6px}
      .ad-own{display:grid;grid-template-columns:44px 150px 30px 1fr;align-items:center;gap:8px;padding:4px 6px;border-left:3px solid var(--r);border-radius:6px;background:var(--soft);color:var(--fg);font-size:12px}
      .ad-own.none{opacity:.5} .ad-own .sw{height:20px;border-radius:4px} .ad-own small{color:var(--mut);font-weight:700;text-align:right}
      .ad-own .ppl{display:flex;flex-wrap:wrap;gap:4px} .ad-own .ppl button{font-size:11px;padding:1px 7px;border-radius:999px;border:1px solid var(--line);background:var(--bg);color:var(--fg);cursor:pointer} .ad-own .ppl button.w{border-color:#22c55e;color:#22c55e;font-weight:700}
      html.pq-dark .ad-card,html.pq-dark .ad-sk,html.pq-dark .ad-iv,html.pq-dark .ad-own{background:rgba(255,255,255,.04);border-color:rgba(255,255,255,.1)}
      html.pq-dark .ad-own .ppl button{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.12);color:inherit}
      .ad-r{display:flex;align-items:center;gap:8px}
      .ad-r label{width:62px;color:var(--mut);font:600 12px system-ui,sans-serif}
      .ad-r input,.ad-r select{padding:6px 8px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:600 12.5px system-ui,sans-serif;min-width:0}
      .ad-r input{width:90px}
      .ad-r button{padding:6px 12px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--fg);font:700 12px system-ui,sans-serif;cursor:pointer}
      .ad-r button.buy{background:#6366f1;border-color:#6366f1;color:#fff}
      .ad-r button:disabled{opacity:.45}
      .ad-log{max-height:200px;overflow:auto;margin-top:10px;padding:8px 10px;border:1px solid var(--line);border-radius:10px;background:var(--soft);font:500 12px system-ui,sans-serif}
      .ad-log span{color:var(--mut);margin-right:8px;font-variant-numeric:tabular-nums}
      .ad-ann{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:12px;border:1px solid var(--line);border-radius:12px;background:var(--soft)}
      .ad-ann textarea{width:100%;box-sizing:border-box;resize:vertical;min-height:64px;padding:8px 10px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:500 13px/1.45 system-ui,sans-serif;outline:none}
      .ad-ann textarea:focus{border-color:#6366f1}
      .ad-ann .ad-r select{max-width:260px}
      .ad-mut,.ad-cnt{color:var(--mut);font:600 12px system-ui,sans-serif}
      .ad-cnt{margin-left:auto}
      .ad-anns{display:flex;flex-direction:column;gap:4px;max-height:190px;overflow:auto}
      .ad-an{display:grid;grid-template-columns:auto auto minmax(0,1fr) auto auto;align-items:center;gap:10px;padding:6px 8px;border-radius:8px;background:var(--bg);border:1px solid var(--line);font:500 12px system-ui,sans-serif}
      .ad-an.old{opacity:.55}
      .ad-an .t{color:var(--mut);font-variant-numeric:tabular-nums}
      .ad-an .tx{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .ad-an span:not(.t):not(.tx){color:var(--mut);white-space:nowrap}
      .ad-an .good{color:#059669 !important;font-weight:700}
      .ad-an button{border:0;background:none;color:var(--mut);cursor:pointer;font-size:13px;padding:2px 4px}
      .ad-an button:hover{color:#e11d48}
      @media (max-width:700px){.ad-body{grid-template-columns:1fr}}
    `);
    // names for trading / items: load them quietly in the background, so the list is there when you need it
    if (URL_) setTimeout(() => { if (document.hidden) return; names().catch(() => {}); if (!tot || Date.now() - tot.at > 10 * 60000) loadTotals(); }, 12000 + Math.random() * 15000);
    // 🪙 button in Picqer's header (Picqer can redraw the header: put it back when it's gone)
    if (URL_ && ME_ID) {
      const c = lsGet(LS_PROF, null);
      if (c && c.id === ME_ID && c.p) prof = c.p;
      headerBtn();
      setInterval(() => { if (!document.getElementById('pq-hb')) headerBtn(); if (data && data.goal && !document.getElementById('pq-goal')) goalBar(); }, 1500);
      // coins, skin (also bought / taken off on another PC), crates: every minute while you look at the page
      setTimeout(pollProf, 2500 + Math.random() * 2500);
      setInterval(() => { if (!document.hidden) pollProf(); }, 30000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) pollProf(); });
    }
    const tvHash = () => /^#pickers/.test(location.hash);
    if (use('pickStats')) {
      if (tvHash()) setTimeout(() => openPk(true), 500);
      window.addEventListener('hashchange', () => { if (tvHash()) openPk(true); });
    }
  }

  /* =========================================================================
   *  OWNER LOCK: Shift+9 and the teams editor ask a password (also on Ahmad's own account)
   * ========================================================================= */
  //  This file is public, so only a salted PBKDF2 hash is here, never the password. Unlocked = 15 min in this tab.
  //  It's a lock on the screen: the worker itself is guarded by ADMIN_KEY, GitHub by the token.
  const LOCK = { salt: '6d261ec36f14ec7924711cec4be62632', hash: 'ccbebf95387a573d933607341910b7106a57cb9aa7b6ea5289c1b94849f2a52b', iter: 250000, key: 'pqsuite_unlock_v3', min: 15 };
  async function lockCheck(pw) {
    const hexb = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: hexb(LOCK.salt), iterations: LOCK.iter }, k, 256);
    return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('') === LOCK.hash;
  }
  function unlocked() { try { const t = +sessionStorage.getItem(LOCK.key); return !!t && Date.now() - t < LOCK.min * 60000; } catch (_) { return false; } }
  function unlock(what, always) {
    if (!always && unlocked()) return Promise.resolve(true);
    if (document.getElementById('pq-lock')) return Promise.resolve(false);
    return new Promise((done) => {
      addStyle('pq-lock-style', `
        #pq-lock{position:fixed;inset:0;z-index:2147483005;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.45);backdrop-filter:blur(3px)}
        #pq-lock .lk{width:min(320px,calc(100vw - 32px));background:#fff;color:#0f172a;border-radius:14px;padding:18px;box-shadow:0 24px 60px rgba(0,0,0,.35);font:500 13px system-ui,sans-serif}
        html.pq-dark #pq-lock .lk{background:#111827;color:#f1f5f9}
        #pq-lock b{display:block;font-size:15px;margin-bottom:10px}
        #pq-lock input{width:100%;box-sizing:border-box;padding:9px 11px;border-radius:9px;border:1px solid #cbd5e1;font:600 14px system-ui,sans-serif;outline:none;background:transparent;color:inherit}
        #pq-lock input:focus{border-color:#6366f1}
        #pq-lock .er{min-height:16px;margin-top:6px;color:#e11d48;font-size:12px}
        #pq-lock .bt{display:flex;justify-content:flex-end;gap:8px;margin-top:6px}
        #pq-lock button{padding:7px 14px;border-radius:9px;border:0;font:700 12px system-ui,sans-serif;cursor:pointer;background:#e2e8f0;color:#0f172a}
        #pq-lock button.go{background:#6366f1;color:#fff}
        #pq-lock .lk.no{animation:pqLkNo .35s}
        @keyframes pqLkNo{25%{transform:translateX(-7px)}50%{transform:translateX(7px)}75%{transform:translateX(-4px)}}`);
      const ov = document.createElement('div');
      ov.id = 'pq-lock';
      ov.innerHTML = `<div class="lk"><b>🔒 Password for ${escHtml(what)}</b><input type="password" autocomplete="off" spellcheck="false"><div class="er"></div><div class="bt"><button data-l="no">Cancel</button><button class="go" data-l="go">Open</button></div></div>`;
      document.body.appendChild(ov);
      const inp = ov.querySelector('input'), er = ov.querySelector('.er'), card = ov.querySelector('.lk');
      const end = (ok) => { ov.remove(); done(ok); };
      const go = async () => {
        const left = +(sessionStorage.getItem('pqsuite_unlock_wait') || 0) - Date.now();
        if (left > 0) { er.textContent = `too many tries · wait ${Math.ceil(left / 1000)} s`; return; }
        er.textContent = '…';
        if (await lockCheck(inp.value)) { try { sessionStorage.setItem(LOCK.key, String(Date.now())); sessionStorage.removeItem('pqsuite_unlock_bad'); } catch (_) {} return end(true); }
        const bad = +(sessionStorage.getItem('pqsuite_unlock_bad') || 0) + 1;
        try { sessionStorage.setItem('pqsuite_unlock_bad', String(bad)); if (bad % 5 === 0) sessionStorage.setItem('pqsuite_unlock_wait', String(Date.now() + 60000)); } catch (_) {}
        er.textContent = bad % 5 === 0 ? 'wrong · wait 1 min' : 'wrong password';
        inp.value = ''; card.classList.remove('no'); void card.offsetWidth; card.classList.add('no');
      };
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') end(false); });
      ov.querySelector('[data-l="go"]').onclick = go;
      ov.querySelector('[data-l="no"]').onclick = () => end(false);
      ov.addEventListener('mousedown', (e) => { if (e.target === ov) end(false); });
      setTimeout(() => inp.focus(), 20);
    });
  }

  /* =========================================================================
   *  ANNOUNCEMENTS: a text from Ahmad (Shift+9) for everyone or for one person
   * ========================================================================= */
  //  For everyone with the suite (no team needed). Comes with the 🪙 profile (every 30 s) or, without the
  //  leaderboard, from GET /ann every minute (one tab per PC). OK = seen: never again, also not on another PC.
  //  A card at the top that never takes the focus, so a scanner keeps typing into Picqer.
  const ANN = { q: [], busy: false, at: 0, shown: new Set(), el: null };
  const LS_ANN = 'pqsuite_ann_seen_v1';
  const annUrl = () => norm(String((CFG.leaderboard && CFG.leaderboard.url) || '')).replace(/\/+$/, '');
  const annSeenHere = () => ((lsGet(LS_ANN, null) || {})[String(ME.id)] || {});
  function annFeed(list) {
    ANN.at = Date.now();
    if (!Array.isArray(list) || !list.length || !ME.id || ON_LOGIN) return;
    const seen = annSeenHere();
    for (const x of list) {
      if (!x || !x.id || seen[x.id] || ANN.shown.has(x.id)) continue;
      ANN.shown.add(x.id);
      ANN.q.push(x);
    }
    annShow();
  }
  // OK clicked in another tab: that card goes here too
  function annDrop() {
    const seen = annSeenHere();
    ANN.q = ANN.q.filter((x, i) => (i === 0 && ANN.busy) || !seen[x.id]);
    if (ANN.busy && ANN.q[0] && seen[ANN.q[0].id] && ANN.el) { ANN.el.remove(); ANN.el = null; ANN.q.shift(); ANN.busy = false; annShow(); }
  }
  function annShow() {
    if (ANN.busy || !ANN.q.length || !document.body) return;
    const x = ANN.q[0];
    ANN.busy = true;
    addStyle('pq-ann-style', `
      #pq-ann{--bg:#fff;--fg:#0f172a;--mut:#64748b;--line:#e2e8f0;--acc:#6366f1;position:fixed;top:64px;left:50%;transform:translateX(-50%);z-index:2147483003;width:min(480px,calc(100vw - 32px));box-sizing:border-box;
        background:var(--bg);color:var(--fg);border:1px solid var(--line);border-top:4px solid var(--acc);border-radius:14px;box-shadow:0 18px 50px rgba(15,23,42,.28);padding:14px 16px 12px;
        font:500 14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;animation:pqAnnIn .35s cubic-bezier(.2,.8,.2,1)}
      #pq-ann.you{--acc:#10b981}
      #pq-ann.dark{--bg:#111827;--fg:#f1f5f9;--mut:#94a3b8;--line:#1f2937}
      #pq-ann .pa-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:6px}
      #pq-ann .pa-top b{font:800 13px system-ui,sans-serif;letter-spacing:.02em;color:var(--acc)}
      #pq-ann .pa-top span{color:var(--mut);font-size:12px;font-variant-numeric:tabular-nums}
      #pq-ann .pa-text{white-space:pre-wrap;word-break:break-word;max-height:45vh;overflow:auto;font-size:15px}
      #pq-ann .pa-bot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px}
      #pq-ann .pa-bot span{color:var(--mut);font-size:12px}
      #pq-ann button{padding:7px 18px;border-radius:9px;border:0;background:var(--acc);color:#fff;font:800 13px system-ui,sans-serif;cursor:pointer}
      #pq-ann.out{animation:pqAnnOut .2s ease forwards}
      @keyframes pqAnnIn{from{opacity:0;transform:translate(-50%,-14px)}to{opacity:1;transform:translate(-50%,0)}}
      @keyframes pqAnnOut{to{opacity:0;transform:translate(-50%,-10px)}}
    `);
    const el = document.createElement('div');
    el.id = 'pq-ann';
    let dark = document.documentElement.classList.contains('pq-dark');
    try { dark = dark || matchMedia('(prefers-color-scheme: dark)').matches; } catch (_) {}
    el.className = `${x.to === 'you' ? 'you' : ''}${dark ? ' dark' : ''}`;
    el.setAttribute('role', 'status');
    const t = new Date(x.at).toLocaleString('nl-NL', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
    el.innerHTML = `<div class="pa-top"><b>${x.title ? escHtml(x.title) : x.to === 'you' ? '📩 MESSAGE FOR YOU' : '📢 ANNOUNCEMENT'}</b><span>${escHtml(t)}${ANN.q.length > 1 ? ` · 1 of ${ANN.q.length}` : ''}</span></div>
      <div class="pa-text">${escHtml(x.text)}</div>
      <div class="pa-bot"><span>${x.by ? '— ' + escHtml(x.by) : ''}</span><button type="button">OK</button></div>`;
    document.body.appendChild(el);
    ANN.el = el;
    beep(880, 0.05, 0.09); setTimeout(() => beep(1320, 0.05, 0.12), 140);
    el.querySelector('button').onclick = () => {
      const all = lsGet(LS_ANN, null) || {}, uid = String(ME.id), mine = all[uid] || {};
      mine[x.id] = Date.now();
      for (const k of Object.keys(mine)) if (Date.now() - mine[k] > 5 * 86400000) delete mine[k];
      all[uid] = mine;
      lsSet(LS_ANN, all); // the other tabs drop it too
      const u = annUrl();
      if (u && !x.local) fetch(`${u}/ann`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: uid, aid: x.id }) }).catch(() => {});
      el.classList.add('out');
      setTimeout(() => { el.remove(); if (ANN.el === el) ANN.el = null; ANN.q.shift(); ANN.busy = false; annShow(); }, 200);
    };
  }
  function announcements() {
    if (ON_LOGIN || !ME.id || !annUrl()) return;
    const LOCK = 'pqsuite_ann_lock_v1', LAST = 'pqsuite_ann_v1', TAB = Math.random().toString(36).slice(2);
    async function poll() {
      if (document.hidden || Date.now() - ANN.at < 55000) return; // the 🪙 profile brought them just now
      const l = lsGet(LOCK, null);
      if (l && l.tab !== TAB && Date.now() - l.ts < 50000) return; // another tab on this PC asked just now
      lsSet(LOCK, { tab: TAB, ts: Date.now() });
      try {
        const j = await (await fetch(`${annUrl()}/ann?id=${encodeURIComponent(ME.id)}`, { credentials: 'omit', cache: 'no-store' })).json();
        if (!j || !Array.isArray(j.ann)) return;
        lsSet(LAST, { id: String(ME.id), at: Date.now(), ann: j.ann }); // the other tabs show it too
        annFeed(j.ann);
      } catch (_) {}
    }
    window.addEventListener('storage', (e) => {
      if (e.key === LAST) { const d = lsGet(LAST, null); if (d && d.id === String(ME.id)) annFeed(d.ann); }
      if (e.key === LS_ANN) annDrop();
    });
    const d = lsGet(LAST, null);
    if (d && d.id === String(ME.id) && Date.now() - d.at < 5 * 60000) annFeed(d.ann);
    setTimeout(poll, 2500 + Math.random() * 3000);
    setInterval(poll, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(poll, 700); });
  }

  /* =========================================================================
   *  LOCKS: hide Picqer's own power buttons for teams that may not use them
   * ========================================================================= */
  function locksCss() {
    if (can('pickAll')) document.getElementById('pq-lock-css')?.remove();
    // singles: Picqer's own "Pick alles" stays for everyone (only on multi picklists it is a team thing)
    else addStyle('pq-lock-css', 'html:not(:has(#bundle-script-tag-picqer-picklists-batches-show-singles)) .pick-all-button-container:not(#singles-picklist-dialogue .pick-all-button-container){display:none!important}');
  }
  const SINGLES_PAGE = () => /singles/i.test(location.pathname) || !!document.getElementById('bundle-script-tag-picqer-picklists-batches-show-singles');
  function locks() {
    locksCss();
    const rules = [];
    // "Ik heb ze allemaal" (singles) is for everyone: only Picqer's "Pick alles" on picklists is a team thing
    if (!can('pickAll') && !SINGLES_PAGE()) rules.push(/^(pick alles|pick all)$/i);
    if (!can('bulkSingles')) rules.push(/^(verwerk in bulk|process in bulk)$/i);
    if (!rules.length) return;
    const sweep = () => {
      document.querySelectorAll('button, a.btn').forEach((b) => {
        if (b.dataset.pqLock || b.closest('#singles-picklist-dialogue')) return; // singles: always allowed
        const t = norm(b.textContent);
        if (!t || t.length > 30 || !rules.some((re) => re.test(t))) return;
        b.dataset.pqLock = '1';
        b.style.setProperty('display', 'none', 'important');
        if ('disabled' in b) b.disabled = true;
      });
    };
    sweep();
    let seenTick = DOM_TICK;
    setInterval(() => { if (!document.hidden && seenTick !== DOM_TICK) { seenTick = DOM_TICK; sweep(); } }, 600);
  }

  /* =========================================================================
   *  SETTINGS PANEL (Shift+8 / *) + TEAMS EDITOR
   * ========================================================================= */
  const MOD_ICON = { comboBatcher: '📦', comboAlert: '🔔', replenish: '🔄', shipErr: '🚚', addrFix: '🏠', banner: '🚩', batchOpt: '🏷️', zap: '⚡', dayson: '📋',
    zaplog: '🧾', unpick: '↩️', manco: '📉', autoNext: '⏭️', autoPrint: '🖨️', pickAllKey: '🅰️', pickStats: '📊', leaderboard: '🏆', cardColor: '🎨', shiftTools: '🧭' };
  // these have a ⚙ in their own window: Shift+8 only shows their on/off switch
  const OWN_GEAR = { comboBatcher: 'Ctrl+Shift+B → ⚙', leaderboard: 'Ctrl+Alt+L → ⚙', zap: 'Ctrl+Alt+Z → ⚙', zaplog: 'Ctrl+Alt+Z → ⚙' };
  function settingsPanel() {
    addStyle('pqs-style', `
      #pqs-ov{position:fixed;inset:0;z-index:2147483647;background:rgba(15,23,42,.4);display:flex;align-items:center;justify-content:center;padding:16px}
      #pqs-card{width:700px;max-width:100%;max-height:90vh;display:flex;flex-direction:column;background:#fff;border-radius:10px;box-shadow:0 14px 40px rgba(0,0,0,.25);
        font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;color:#1f2937;overflow:hidden}
      #pqs-card button,#pqs-card input,#pqs-card select,#pqs-card textarea{font-family:inherit}
      #pqs-card .hd{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e5e7eb}
      #pqs-card .hd > div > b{font-size:15px}
      #pqs-card .hd small{color:#6b7280;margin-left:8px}
      .pqs-who{color:#6b7280;font-size:12px;margin-top:3px}
      .pqs-who b{color:#111827}
      .pqs-tabs{display:flex;gap:4px;padding:0 18px;border-bottom:1px solid #e5e7eb}
      .pqs-tab{background:none;border:0;border-bottom:2px solid transparent;padding:8px 10px;font-weight:600;font-size:12px;color:#6b7280;cursor:pointer}
      .pqs-tab.on{color:#111827;border-color:#111827}
      #pqs-card .bd{overflow:auto;padding:6px 0;flex:1}
      .pqs-mod{border-bottom:1px solid #f1f5f9;padding:10px 18px}
      .pqs-mod:last-child{border-bottom:0}
      .pqs-top{display:flex;align-items:center;gap:10px;cursor:pointer;user-select:none}
      .pqs-top .t{font-weight:600;flex:1}
      .pqs-top .h{color:#6b7280;font-size:12px;max-width:300px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .pqs-top .car{color:#9ca3af;width:12px}
      .pqs-top .ic{width:22px;text-align:center;font-size:15px}
      .pqs-mod.gear .t{font-weight:500}
      .pqs-note{font-size:12px;line-height:1.5;color:#374151;background:#f3f4f6;border-radius:8px;padding:8px 10px;margin-bottom:4px}
      .pqs-sec{padding:14px 18px 4px;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#9ca3af}
      #pqs-card.mini{width:520px}
      #pqs-card.mini .pqs-fields{margin-left:32px}
      .pqs-fields{display:none;margin:10px 0 2px 32px;gap:8px;flex-direction:column}
      .pqs-mod.open .pqs-fields{display:flex}
      .pqs-f{display:flex;align-items:center;justify-content:space-between;gap:12px}
      .pqs-f label{color:#374151}
      .pqs-f input[type=text],.pqs-f input[type=number]{width:220px;padding:5px 8px;border:1px solid #d1d5db;border-radius:6px;font-size:13px}
      .pqs-f input[type=number]{width:110px}
      .pqs-sw{position:relative;width:34px;height:20px;flex:none}
      .pqs-sw input{opacity:0;width:0;height:0}
      .pqs-sw span{position:absolute;inset:0;background:#d1d5db;border-radius:999px;transition:.15s;cursor:pointer}
      .pqs-sw span:before{content:"";position:absolute;width:14px;height:14px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.15s}
      .pqs-sw input:checked+span{background:#2563eb}
      .pqs-sw input:checked+span:before{transform:translateX(14px)}
      #pqs-card .ft{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 18px;background:#f9fafb;border-top:1px solid #e5e7eb}
      #pqs-card .ft span{color:#6b7280;font-size:12px}
      #pqs-card .ft > div{display:flex;gap:6px;flex:none}
      .pqs-b{border:1px solid #d1d5db;background:#fff;border-radius:6px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;color:#1f2937}
      .pqs-b:disabled{opacity:.5;cursor:default}
      .pqs-b.p{background:#2563eb;border-color:#2563eb;color:#fff}
      .pqs-b.p:hover{background:#1d4ed8}
      .pqs-sec{padding:12px 18px}
      .pqs-sec h4{margin:16px 0 8px;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6b7280}
      .pqs-help{background:#eff6ff;border:1px solid #bfdbfe;color:#1e3a8a;border-radius:8px;padding:9px 11px;font-size:12px;line-height:1.6}
      .pqs-help code{background:#dbeafe;border-radius:4px;padding:0 4px;font-size:11px}
      .pqs-dirty{margin-top:6px;color:#b45309;font-weight:600}
      .pqs-src{margin-top:4px;color:#475569;font-size:11px}
      .pqs-gh{margin-top:8px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;font-size:12px;line-height:1.5}
      .pqs-gh .pqs-row{margin-top:6px}
      .pqs-gh input{flex:1}
      .pqs-gh small{color:#64748b}
      .pqs-gridwrap{overflow-x:auto;border:1px solid #e5e7eb;border-radius:8px}
      .pqs-grid{width:100%;border-collapse:collapse;font-size:12px}
      .pqs-grid th,.pqs-grid td{border-bottom:1px solid #f1f5f9;padding:6px 8px;text-align:center;white-space:nowrap}
      .pqs-grid th{background:#f9fafb;vertical-align:bottom}
      .pqs-grid th:first-child,.pqs-grid td:first-child{text-align:left;white-space:normal}
      .pqs-grid td small{display:block;color:#9ca3af;font-size:11px}
      .pqs-grid tr:last-child td{border-bottom:0}
      .pqs-grid input{cursor:pointer}
      .pqs-tname{font-weight:700;color:#111827}
      .pqs-tname span{cursor:pointer;border-bottom:1px dashed #9ca3af}
      .pqs-all{display:block;font-weight:400;color:#6b7280;margin-top:2px;cursor:pointer}
      .pqs-x{background:none;border:0;color:#9ca3af;cursor:pointer;font-size:12px;padding:0 2px}
      .pqs-x:hover{color:#dc2626}
      .pqs-row{display:flex;gap:8px;align-items:center;margin:8px 0}
      .pqs-row input[type=text]{flex:1;padding:6px 8px;border:1px solid #d1d5db;border-radius:6px;font-size:13px}
      .pqs-row select,.pqs-person select{padding:5px 6px;border:1px solid #d1d5db;border-radius:6px;font-size:12px;background:#fff}
      .pqs-people{max-height:260px;overflow:auto;border:1px solid #e5e7eb;border-radius:8px}
      .pqs-person{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid #f1f5f9}
      .pqs-person:last-child{border-bottom:0}
      .pqs-person .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .pqs-person small{color:#9ca3af}
      .pqs-empty{padding:14px;color:#6b7280;text-align:center}
      .pqs-clist{border:1px solid #e5e7eb;border-radius:8px;max-height:210px;overflow:auto}
      .pqs-crow{display:flex;align-items:center;gap:8px;padding:6px 10px;border-bottom:1px solid #f3f4f6}
      .pqs-crow:last-child{border-bottom:0}
      .pqs-crow .n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}
      .pqs-crow small{color:#9ca3af}
      .pqs-swatch{width:14px;height:14px;border-radius:4px;border:1px solid rgba(0,0,0,.15);flex:none}
      #pqs-card input[type=color]{width:40px;height:32px;padding:0 2px;border:1px solid #d1d5db;border-radius:6px;background:#fff;cursor:pointer;flex:none}
      .pqs-out{display:none;width:100%;height:170px;margin-top:10px;font:12px ui-monospace,Menlo,Consolas,monospace;border:1px solid #d1d5db;border-radius:8px;padding:8px;box-sizing:border-box;white-space:pre}
      html.pq-dark #pqs-card{--pb:hsl(var(--th),10%,9%);--ps:hsl(var(--th),10%,13%);--pl:hsl(var(--th),10%,20%);--pt:hsl(var(--th),10%,93%);--pm:hsl(var(--th),8%,64%);background:var(--pb);color:var(--pt);color-scheme:dark}
      html.pq-dark #pqs-card :is(label,td,th,p,li,b,h4,.t,.n,.pqs-tname,.pqs-who b,.pqs-f label,.hd > div > b){color:var(--pt)}
      html.pq-dark #pqs-card :is(small,.pqs-who,.pqs-tab,.pqs-top .h,.pqs-top .car,.pqs-sec,.pqs-sec h4,.pqs-all,.pqs-empty,.pqs-src,.ft span,.hd small){color:var(--pm)}
      html.pq-dark #pqs-card .pqs-tab.on{color:var(--pt);border-color:var(--pt)}
      html.pq-dark #pqs-card :not(h4){text-transform:none}
      html.pq-dark #pqs-card :is(.hd,.pqs-tabs,.pqs-mod,.ft,.pqs-grid th,.pqs-grid td,.pqs-person,.pqs-crow,.pqs-people,.pqs-clist,.pqs-gridwrap,.pqs-gh){border-color:var(--pl)}
      html.pq-dark #pqs-card :is(.ft,.pqs-note,.pqs-grid th,.pqs-gh){background:var(--ps);color:var(--pt)}
      html.pq-dark #pqs-card :is(input[type=text],input[type=number],input:not([type]),select,textarea,input[type=color],.pqs-b:not(.p)){background:var(--ps);border-color:var(--pl);color:var(--pt)}
      html.pq-dark #pqs-card .pqs-sw span{background:var(--pl)}
      html.pq-dark #pqs-card .pqs-sw input:checked+span{background:#2563eb}
      html.pq-dark #pqs-card .pqs-help{background:rgba(59,130,246,.12);border-color:rgba(59,130,246,.35);color:#bfdbfe}
      html.pq-dark #pqs-card .pqs-help code{background:rgba(59,130,246,.22);color:#dbeafe}
      html.pq-dark #pqs-card a{color:#93c5fd}
      html.pq-dark #pqs-card .pqs-dirty{color:#fbbf24}
      .pqs-toast{position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:2147483647;background:#111827;color:#fff;padding:9px 14px;border-radius:8px;
        font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25)}`);

    const sw = (checked, attrs) => `<label class="pqs-sw"><input type="checkbox" ${checked ? 'checked' : ''} ${attrs}><span></span></label>`;

    function toast(msg, ms = 3500) {
      document.getElementById('pqs-toast')?.remove();
      const t = document.createElement('div');
      t.id = 'pqs-toast';
      t.className = 'pqs-toast';
      t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), ms);
    }

    // ---------- tools tab (this PC) ----------
    const sec = (m) => m.cfgId || m.id;
    const fieldHtml = (m, f) => {
      const v = CFG[sec(m)][f.k];
      const a = `data-m="${sec(m)}" data-k="${f.k}" data-t="${f.type}"`;
      if (f.type === 'bool') return `<div class="pqs-f"><label>${escHtml(f.label)}${helpBtn(f.help)}</label>${sw(v, a)}</div>`;
      if (f.type === 'num') return `<div class="pqs-f"><label>${escHtml(f.label)}</label><input type="number" value="${escHtml(v)}" ${a}></div>`;
      if (f.type === 'sel') return `<div class="pqs-f"><label>${escHtml(f.label)}</label><select ${a} style="padding:5px 8px;border:1px solid #d1d5db;border-radius:6px;font-size:13px">${(f.opts || []).map(([val, txt]) => `<option value="${escHtml(val)}"${String(v) === String(val) ? ' selected' : ''}>${escHtml(txt)}</option>`).join('')}</select></div>`;
      const val = f.type === 'list' ? (v || []).join(', ') : v;
      return `<div class="pqs-f"><label>${escHtml(f.label)}</label><input type="text" value="${escHtml(val)}" ${a}></div>`;
    };
    const modHtml = (m, { keys, open, gear } = {}) => {
      // the card's on/off: its own feature switch, or one of its settings (Auto next / Auto print)
      const fields = gear ? [] : m.fields.filter((f) => (!keys || keys.includes(f.k)) && f.k !== m.switchKey);
      const note = typeof m.note === 'function' ? m.note() : m.note;
      const top = m.switchKey ? sw(CFG[sec(m)][m.switchKey], `data-m="${sec(m)}" data-k="${m.switchKey}" data-t="bool"`)
        : m.always || m.cfgId ? '' : sw(CFG[m.id].enabled, `data-en="${m.id}"`);
      return `
      <div class="pqs-mod${open ? ' open' : ''}${gear ? ' gear' : ''}" data-m="${m.id}">
        <div class="pqs-top">
          <span class="ic">${MOD_ICON[m.id] || '•'}</span>
          <span class="t">${escHtml(m.title)}${helpBtn(HELP[m.id] || HELP[m.cfgId])}</span><span class="h">${escHtml(gear || m.hint || '')}</span>
          ${(fields.length || note) && !open && !gear ? '<span class="car">▸</span>' : ''}
          ${top}
        </div>
        <div class="pqs-fields">${note && !gear ? `<div class="pqs-note">${escHtml(note).replace(/\n/g, '<br>')}</div>` : ''}${fields.map((f) => fieldHtml(m, f)).join('')}</div>
      </div>`;
    };
    // Shift+8 · Tools: everything without its own ⚙, then the ones with a ⚙ (only on/off)
    const toolsHtml = () => {
      const mine = SCHEMA.filter((m) => can(m.id) || (m.cfgId && can(m.cfgId))); // only what your team has
      const plain = mine.filter((m) => !OWN_GEAR[m.id]), own = mine.filter((m) => OWN_GEAR[m.id] && !m.always);
      if (!plain.length && !own.length) return `<div class="pqs-note" style="margin:14px 18px">Your team (${escHtml(teamName())}) has no tools with settings.</div>`;
      return plain.map((m) => modHtml(m)).join('') +
        (own.length ? `<div class="pqs-sec">Settings in the tool itself (⚙)</div>` + own.map((m) => modHtml(m, { gear: OWN_GEAR[m.id] })).join('') : '');
    };
    // read the inputs of a card into the saved settings (only the modules in it) and reload
    function saveFrom(root) {
      const out = JSON.parse(JSON.stringify(savedCfg(ME.id)));
      for (const m of SCHEMA) out[sec(m)] = { ...CFG[sec(m)], ...(out[sec(m)] || {}) };
      root.querySelectorAll('[data-en]').forEach((el) => { out[el.dataset.en].enabled = el.checked; });
      root.querySelectorAll('[data-k]').forEach((el) => {
        const { m, k, t: ty } = el.dataset;
        if (!out[m]) return;
        out[m][k] = ty === 'bool' ? el.checked : ty === 'num' ? Number(el.value) : ty === 'list' ? el.value.split(',').map((x) => x.trim()).filter(Boolean) : el.value.trim();
      });
      saveCfg(out).then(() => location.reload());
    }
    // ⚙ inside a tool: a small card with just its settings
    openToolSettings = (spec) => {
      document.getElementById('pqs-ov')?.remove();
      const ov = document.createElement('div');
      ov.id = 'pqs-ov';
      const mods = (spec.mods || []).map((x) => ({ m: SCHEMA.find((y) => y.id === x.id), keys: x.keys })).filter((x) => x.m);
      ov.innerHTML = `<div id="pqs-card" class="mini">
        <div class="hd"><div><b>⚙ ${escHtml(spec.title || 'Settings')}</b><small>your account · every PC</small></div><button class="pqs-b" data-x="close">✕</button></div>
        <div class="bd">${mods.map((x) => modHtml(x.m, { keys: x.keys, open: true })).join('')}</div>
        <div class="ft"><span>Everything else: Shift+8</span><div><button class="pqs-b" data-x="close">Cancel</button><button class="pqs-b p" data-x="msave">Save &amp; reload</button></div></div>
      </div>`;
      ov.addEventListener('click', (e) => {
        const x = e.target.closest('[data-x]')?.dataset.x;
        if (e.target === ov || x === 'close') ov.remove();
        if (x === 'msave') saveFrom(ov);
      });
      document.body.appendChild(ov);
    };

    // ---------- teams tab (builds the TEAMS block for GitHub) ----------
    const DRAFT_KEY = 'pqsuite_teams_draft_v1';
    const cleanAllow = (a) => (a === '*' ? '*' : (Array.isArray(a) ? a : []).filter((f) => FEATURES.includes(f)));
    const normTeams = (d) => ({
      teams: (d.teams || []).map((t) => ({ name: String(t.name || 'Team'), allow: cleanAllow(t.allow), users: (t.users || []).map(String) })),
      leftovers: { allow: cleanAllow((d.leftovers || {}).allow) },
    });
    const fromScript = () => normTeams({ teams: TEAMS, leftovers: LEFTOVERS });
    // a half-done edit only counts when it started from the teams.js this page has now
    // (else an old edit from this PC would throw away what was saved on GitHub since)
    const BASE_KEY = 'pqsuite_teams_draft_base_v1';
    let draft = lsGet(DRAFT_KEY, null);
    if (!draft || lsGet(BASE_KEY, null) !== JSON.stringify(fromScript())) draft = fromScript();
    const saveDraft = () => { lsSet(DRAFT_KEY, draft); lsSet(BASE_KEY, JSON.stringify(fromScript())); };
    let savedJson = null; // what we just saved to GitHub (this page still runs on the old teams until reload)
    const dirty = () => JSON.stringify(draft) !== (savedJson || JSON.stringify(fromScript()));
    let people = null, peopleErr = '', q = '', rows = [];

    async function loadPeople() {
      if (people) return;
      try {
        const out = [];
        for (let off = 0; off < 3000; off += 100) {
          const r = await fetch(`/api/v1/users?active=true&offset=${off}`, { credentials: 'same-origin', headers: { Accept: 'application/json' } });
          if (!r.ok) throw new Error('HTTP ' + r.status);
          const page = await r.json();
          out.push(...page);
          if (page.length < 100) break;
        }
        people = out.map((u) => ({
          id: String(u.iduser),
          name: normS([u.firstname || u.first_name, u.lastname || u.last_name].filter(Boolean).join(' ')) || u.username || ('#' + u.iduser),
        })).sort((a, b) => a.name.localeCompare(b.name));
      } catch (e) {
        people = [];
        peopleErr = e.message;
      }
    }

    const matchEntry = (u, p) => (isIdLike(u) ? !!p.id && String(u) === p.id : sameName(u, p.name));
    const teamOf = (p) => draft.teams.findIndex((t) => t.users.some((u) => matchEntry(u, p)));
    function entries() {
      const list = (people || []).map((p) => ({ ...p }));
      for (const t of draft.teams) {
        for (const u of t.users) {
          if (!list.some((p) => matchEntry(u, p))) list.unshift(isIdLike(u) ? { id: String(u), name: '', unknown: true } : { id: null, name: u, unknown: true });
        }
      }
      return list;
    }
    function setTeam(p, idx) {
      draft.teams.forEach((t) => (t.users = t.users.filter((u) => !matchEntry(u, p))));
      if (idx >= 0 && draft.teams[idx]) draft.teams[idx].users.push(p.id || p.name);
      saveDraft();
    }
    const colAllow = (i) => (i < 0 ? draft.leftovers.allow : draft.teams[i].allow);
    function setColAllow(i, a) {
      if (i < 0) draft.leftovers.allow = a; else draft.teams[i].allow = a;
      saveDraft();
    }

    // the whole teams.js file, ready to paste over the one on GitHub
    function genConfig() {
      const pName = (id) => ((people || []).find((p) => p.id === String(id)) || {}).name;
      const allowStr = (a) => (a === '*' ? '"*"' : `[${a.map((f) => JSON.stringify(f)).join(', ')}]`);
      const featLines = [];
      let cur = '';
      for (const f of FEATURES) { if (cur && (cur + ' ' + f).length > 62) { featLines.push(cur); cur = ''; } cur = cur ? cur + ' ' + f : f; }
      if (cur) featLines.push(cur);
      const out = [
        '// =====================================================================',
        '//  PICQER SUITE · TEAMS (who may use what)',
        '//  Edit here on GitHub and commit. Every PC has it within ~10 min.',
        '//  Easiest: Shift+8 -> Teams -> Copy config -> paste over this whole file.',
        '//',
        '//  users : Picqer user ids, or a full name in "quotes" (developers Picqer)',
        '//          someone in 2 teams -> the first team counts',
        '//  allow : "*" = everything, or a list of:',
        ...featLines.map((l) => `//          ${l}`),
        '//  leftovers: everyone who is in no team',
        '// =====================================================================',
        'window.PQ_TEAMS = {',
        '  "teams": [',
      ];
      draft.teams.forEach((t, ti) => {
        out.push('    {', `      "name": ${JSON.stringify(t.name)},`, `      "allow": ${allowStr(t.allow)},`, '      "users": [');
        t.users.forEach((u, ui) => {
          const comma = ui < t.users.length - 1 ? ',' : '';
          if (isIdLike(u)) { const nm = pName(u); out.push(`        ${u}${comma}${nm ? ' // ' + nm.replace(/[\r\n]+/g, ' ') : ''}`); }
          else out.push(`        ${JSON.stringify(u)}${comma}`);
        });
        out.push('      ]', `    }${ti < draft.teams.length - 1 ? ',' : ''}`);
      });
      out.push('  ],', `  "leftovers": { "allow": ${allowStr(draft.leftovers.allow)} }`, '};', '');
      return out.join('\n');
    }

    // ---------- save straight to GitHub (the token stays on this PC, never in the script or the repo) ----------
    const GH_REPO = 'Azanone/SABRBUNS', GH_KEY = 'pqsuite_gh_token_v1';
    const ghToken = () => String(lsGet(GH_KEY, '') || '').trim();
    const b64 = (str) => { let bin = ''; for (const x of new TextEncoder().encode(str)) bin += String.fromCharCode(x); return btoa(bin); };
    async function ghPut(file, text, msg, okToOverwrite) {
      const tok = ghToken();
      if (!tok) throw new Error('no GitHub token on this PC yet');
      const url = `https://api.github.com/repos/${GH_REPO}/contents/${file}`;
      const h = { Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' };
      for (let a = 0; a < 2; a++) {
        let g;
        try { g = await fetch(`${url}?ref=main&t=${Date.now()}`, { headers: h, credentials: 'omit', cache: 'no-store' }); }
        catch (_) { throw new Error('could not reach GitHub from this page (blocked?) · use Copy instead'); }
        if (g.status === 401) throw new Error('GitHub says the token is wrong or expired · make a new one');
        const cur = g.ok ? await g.json() : null;
        const sha = cur ? cur.sha : undefined;
        if (cur && okToOverwrite && a === 0) {
          let old = '';
          try { old = new TextDecoder().decode(Uint8Array.from(atob(String(cur.content || '').replace(/\s+/g, '')), (c) => c.charCodeAt(0))); } catch (_) {}
          if (old && !okToOverwrite(old)) throw new Error('stopped, nothing changed');
        }
        const p = await fetch(url, { method: 'PUT', headers: { ...h, 'Content-Type': 'application/json' }, credentials: 'omit',
          body: JSON.stringify({ message: msg, content: b64(text), branch: 'main', ...(sha ? { sha } : {}) }) });
        if (p.ok) return true;
        if ((p.status === 409 || p.status === 422) && a === 0) continue; // someone saved in between: take the new version and try again
        const t = await p.text().catch(() => '');
        if (p.status === 401) throw new Error('GitHub says the token is wrong or expired · make a new one');
        if (p.status === 403 || p.status === 404) throw new Error(`GitHub says no (HTTP ${p.status}) · the token needs Contents: Read and write on ${GH_REPO}`);
        throw new Error(`GitHub HTTP ${p.status} ${t.slice(0, 120)}`);
      }
      throw new Error('someone else keeps saving at the same time · try again');
    }
    // this PC uses the new file right away (and does not take the old one back from GitHub's 5 min cache)
    const ghKeep = (r, data) => { lsSet(r.ls, { ts: Date.now(), data }); lsSet(r.lsTry, { ts: Date.now() + REMOTE_EVERY, err: '' }); };
    function ghHtml() {
      if (ghToken()) return `<div class="pqs-gh">GitHub: token saved on this PC · <b>Save to GitHub</b> commits straight to ${GH_REPO}
        <button class="pqs-b" data-x="ghforget">Forget token</button></div>`;
      return `<div class="pqs-gh"><b>Save straight to GitHub</b> (once per PC): on GitHub · Settings · Developer settings · Fine-grained tokens · Generate ·
        Repository access <i>Only select</i> → SABRBUNS · Permissions <i>Contents: Read and write</i> · copy the token, paste it here.
        <div class="pqs-row"><input type="password" data-gh="tok" placeholder="github_pat_…" autocomplete="off"><button class="pqs-b" data-x="ghsave">Save token</button></div>
        <small>Only on your own PC: whoever has the token can change the script for every PC.</small></div>`;
    }

    const ago = (ts) => { const m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : `${Math.round(m / 60)} h ago`; };
    function teamsSource() {
      const src = TEAMS_SRC.from === 'github' ? `teams.js from GitHub, checked ${ago(TEAMS_SRC.ts)}`
        : TEAMS_SRC.from === 'require' ? 'teams.js that came with the script'
          : 'built-in fallback (no teams.js found)';
      const last = lsGet(REMOTE.teams.lsTry, null);
      return `Teams on this PC: ${src}${last && last.err ? ` · last check failed: ${escHtml(last.err)}` : ''}`;
    }

    // ---------- colors tab (shared colors.js + this PC) ----------
    function colorsSource() {
      const src = COLORS_SRC.from === 'github' ? `colors.js from GitHub, checked ${ago(COLORS_SRC.ts)}`
        : COLORS_SRC.from === 'require' ? 'colors.js that came with the script' : 'no colors.js found';
      const last = lsGet(REMOTE.colors.lsTry, null);
      return `Shared colors: ${src}${last && last.err ? ` · last check failed: ${escHtml(last.err)}` : ''}`;
    }
    // product code + name of every line on this page
    function pageProducts() {
      const found = new Map();
      document.querySelectorAll('.picklist-product-list__item').forEach((item) => {
        const code = lineCode(item);
        if (!code || found.has(codeKey(code))) return;
        let name = '';
        const grow = item.querySelector('.stack__item--grow');
        if (grow) {
          const clone = grow.cloneNode(true);
          clone.querySelectorAll('.stack, .picklist-product-locations, .label, picqer-product-lot').forEach((el) => el.remove());
          name = (clone.textContent || '').split('\n').map((p) => p.trim()).filter(Boolean)[0] || '';
        }
        found.set(codeKey(code), { code, name });
      });
      return [...found.values()];
    }
    function genColors(map) {
      const out = [
        '// =====================================================================',
        '//  PICQER SUITE · PRODUCT COLORS',
        '//  Picklist lines with exactly this PRODUCT CODE get that color',
        '//  ("GLW-MASKER-75" does not color "GLW-MASKER-750").',
        '//  Edit here on GitHub and commit. Every PC has it within ~10 min.',
        '//  A PC can add its own colors on top: Shift+8 -> Colors (those win on that PC).',
        '//  Colors like "#ff0034" (or red, orange, ...)',
        '// =====================================================================',
        'window.PQ_COLORS = {',
      ];
      const e = Object.entries(map);
      e.forEach(([k, v], i) => out.push(`  ${JSON.stringify(k)}: ${JSON.stringify(v)}${i < e.length - 1 ? ',' : ''}`));
      out.push('};', '');
      return out.join('\n');
    }
    function renderColors(pane) {
      const local = localColors(), shared = COLORS_SRC.data || {};
      const prods = pageProducts();
      const nameOf = new Map(prods.map((p) => [codeKey(p.code), p.name]));
      const swatch = (c) => `<span class="pqs-swatch" style="background:${okColor(c) ? escHtml(c) : 'transparent'}"></span>`;
      const row = (k, v, extra) => `<div class="pqs-crow">${swatch(v)}<span class="n">${escHtml(k)}${nameOf.get(codeKey(k)) ? ` <small>${escHtml(nameOf.get(codeKey(k)))}</small>` : ''}</span>` +
        `<small>${escHtml(v)}${okColor(v) ? '' : ' · not a color'}${extra || ''}</small>`;
      pane.innerHTML = `<div class="pqs-sec">
        <div class="pqs-help">Picklist lines with exactly this <b>product code</b> get the color (GLW-MASKER-75 does not color GLW-MASKER-750).
          Shared colors are in <code>colors.js</code> on GitHub (every PC). Colors added here are for <b>this PC only</b> and win over the shared ones.
          <div class="pqs-src">${colorsSource()}</div>${can('settings') ? ghHtml() : ''}</div>
        <h4>Add a color on this PC</h4>
        <div class="pqs-row"><select data-c="prod">${prods.length
          ? '<option value="">-- pick a product from this page --</option>' + prods.map((p) => `<option value="${escHtml(p.code)}">${escHtml(p.code)}${p.name ? ' · ' + escHtml(p.name) : ''}</option>`).join('')
          : '<option value="">(open a picklist to pick products from it)</option>'}</select><input type="color" data-c="col" value="#ff3fff" title="Color"></div>
        <div class="pqs-row"><input type="text" data-c="txt" placeholder="or type the exact product code…"><button class="pqs-b p" data-c="add">Add</button></div>
        <h4>This PC (${Object.keys(local).length})</h4>
        <div class="pqs-clist">${Object.keys(local).length
          ? Object.entries(local).map(([k, v]) => row(k, v) + `<button class="pqs-x" data-c="del" data-k="${escHtml(k)}" title="Remove">✕</button></div>`).join('')
          : '<div class="pqs-empty">none</div>'}</div>
        <h4>Shared · colors.js (${Object.keys(shared).length})</h4>
        <div class="pqs-clist">${Object.keys(shared).length
          ? Object.entries(shared).map(([k, v]) => row(k, v, Object.keys(local).some((l) => codeKey(l) === codeKey(k)) ? ' · this PC uses its own' : '') + '</div>').join('')
          : '<div class="pqs-empty">none</div>'}</div>
        <textarea class="pqs-out" readonly></textarea>
      </div>`;
    }

    function peopleHtml() {
      if (people === null) return '<div class="pqs-empty">Loading people…</div>';
      const ql = q.toLowerCase();
      rows = entries().filter((p) => !ql || (p.name || '').toLowerCase().includes(ql) || (p.id || '').includes(ql));
      const opts = (sel) => draft.teams.map((t, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${escHtml(t.name)}</option>`).join('')
        + `<option value="-1" ${sel < 0 ? 'selected' : ''}>Leftovers</option>`;
      const err = peopleErr ? `<div class="pqs-empty">Could not load the people list (${escHtml(peopleErr)}). Add people by id or name below.</div>` : '';
      if (!rows.length) return err + '<div class="pqs-empty">Nobody found</div>';
      return err + rows.map((p, k) => `<div class="pqs-person"><span class="n">${escHtml(p.name || '(unknown)')} <small>${p.id ? '#' + escHtml(p.id) : 'by name'}${p.unknown ? ' · not in this Picqer' : ''}</small></span>
        <select data-t="pt" data-k="${k}">${opts(teamOf(p))}</select></div>`).join('');
    }

    function renderTeams(pane) {
      const cols = draft.teams.map((t, i) => ({ i, name: t.name, allow: t.allow })).concat([{ i: -1, name: 'Leftovers', allow: draft.leftovers.allow }]);
      const has = (a, f) => a === '*' || a.includes(f);
      pane.innerHTML = `<div class="pqs-sec">
        <div class="pqs-help"><b>How:</b> put people in a team · tick what each team may use · <b>Save to GitHub</b>
          (or Copy config and paste it over <code>teams.js</code> on GitHub). Every PC has it within ~10 min. Everyone in no team is a leftover.
          <div class="pqs-src">${teamsSource()}</div>
          ${dirty() ? '<div class="pqs-dirty">Changes here are not on GitHub yet</div>' : ''}${ghHtml()}</div>
        <h4>What each team may use</h4>
        <div class="pqs-gridwrap"><table class="pqs-grid"><thead><tr><th></th>${cols.map((c) => `<th>
          <div class="pqs-tname">${c.i >= 0 ? `<span data-t="ren" data-i="${c.i}" title="Rename">${escHtml(c.name)}</span> <button class="pqs-x" data-t="del" data-i="${c.i}" title="Delete team">✕</button>` : 'Leftovers'}</div>
          <label class="pqs-all"><input type="checkbox" data-t="all" data-i="${c.i}" ${c.allow === '*' ? 'checked' : ''}> all</label></th>`).join('')}</tr></thead>
          <tbody>${FEATURES.map((f) => `<tr><td>${escHtml(FEATURE_INFO[f])}<small>${f}</small></td>${cols.map((c) =>
            `<td><input type="checkbox" data-t="f" data-i="${c.i}" data-f="${f}" ${has(c.allow, f) ? 'checked' : ''} ${c.allow === '*' ? 'disabled' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <div class="pqs-row"><button class="pqs-b" data-t="add">+ Team</button></div>
        <h4>People</h4>
        <div class="pqs-row"><input type="text" placeholder="Search name or id…" data-t="q" value="${escHtml(q)}"></div>
        <div class="pqs-people">${peopleHtml()}</div>
        <div class="pqs-row"><input type="text" placeholder="Not in the list? id or full name" data-t="addp">
          <select data-t="addt">${draft.teams.map((t, i) => `<option value="${i}">${escHtml(t.name)}</option>`).join('')}</select>
          <button class="pqs-b" data-t="addpb" ${draft.teams.length ? '' : 'disabled'}>Add</button></div>
        <textarea class="pqs-out" readonly></textarea>
      </div>`;
    }

    function open() {
      if (document.getElementById('pqs-ov')) return close();
      const ov = document.createElement('div');
      ov.id = 'pqs-ov';
      // settings = tools + teams + colors · colors only = just the colors tab
      // everyone opens it · Tools = only the tools your team has · Colors with the colors right · Teams = owner
      const full = true;
      const tabs = ['tools', ...(isOwner() ? ['teams'] : []), ...(can('settings') || can('colors') ? ['colors'] : [])];
      const first = tabs[0];
      const label = { tools: '🧰 Tools', teams: '👥 Teams', colors: '🎨 Colors' };
      const hide = (t) => (t === first ? '' : ' style="display:none"');
      ov.innerHTML = `<div id="pqs-card">
        <div class="hd"><div><b>Picqer Suite</b><small>${VERSION ? 'v' + escHtml(VERSION) + ' · ' : ''}Shift+8</small>
          <div class="pqs-who">You: <b>${escHtml(ME.name || 'unknown')}</b>${ME.id ? ' #' + escHtml(ME.id) : ''} · team <b>${escHtml(teamName())}</b></div></div>
          <button class="pqs-b" data-x="close">✕</button></div>
        <div class="pqs-tabs">${tabs.map((t) => `<button class="pqs-tab${t === first ? ' on' : ''}" data-tab="${t}">${label[t]}</button>`).join('')}</div>
        ${full ? `<div class="bd" data-pane="tools"${hide('tools')}>${toolsHtml()}</div>
        ${isOwner() ? `<div class="bd" data-pane="teams"${hide('teams')}></div>` : ''}` : ''}
        <div class="bd" data-pane="colors"${hide('colors')}></div>
        ${full ? `<div class="ft" data-foot="tools"${hide('tools')}><span>Your account · follows you to every PC · after reload</span>
          <div><button class="pqs-b" data-x="reset">Reset</button><button class="pqs-b p" data-x="save">Save &amp; reload</button></div></div>
        ${isOwner() ? `<div class="ft" data-foot="teams"${hide('teams')}><span>Teams come from teams.js on GitHub</span>
          <div><button class="pqs-b" data-x="tstart">Start over</button><button class="pqs-b" data-x="tcopy">Copy config</button><button class="pqs-b p" data-x="tgh">Save to GitHub</button></div></div>` : ''}` : ''}
        <div class="ft" data-foot="colors"${hide('colors')}><span>This PC's colors win over colors.js</span>
          <div><button class="pqs-b" data-x="cclear">Clear this PC</button>${can('settings') ? '<button class="pqs-b" data-x="ccopy">Copy colors.js</button><button class="pqs-b p" data-x="cgh">Save to GitHub</button>' : ''}</div></div>
      </div>`;
      const cPane = ov.querySelector('[data-pane="colors"]');
      if (first === 'colors') renderColors(cPane);
      const pane = ov.querySelector('[data-pane="teams"]') || document.createElement('div');
      const reRender = () => renderTeams(pane);
      const updateDirty = () => {
        const help = pane.querySelector('.pqs-help');
        if (!help) return;
        help.querySelector('.pqs-dirty')?.remove();
        if (dirty()) help.insertAdjacentHTML('beforeend', '<div class="pqs-dirty">Changes here are not on GitHub yet</div>');
      };

      ov.querySelectorAll('.pqs-tab').forEach((t) => t.addEventListener('click', () => {
        const name = t.dataset.tab;
        if (name === 'teams' && !unlocked()) { unlock('the teams').then((ok) => ok && t.click()); return; }
        ov.querySelectorAll('.pqs-tab').forEach((x) => x.classList.toggle('on', x === t));
        ov.querySelectorAll('[data-pane]').forEach((p) => (p.style.display = p.dataset.pane === name ? '' : 'none'));
        ov.querySelectorAll('[data-foot]').forEach((p) => (p.style.display = p.dataset.foot === name ? '' : 'none'));
        if (name === 'teams') {
          reRender();
          loadPeople().then(() => { const box = pane.querySelector('.pqs-people'); if (box) box.innerHTML = peopleHtml(); });
        }
        if (name === 'colors') renderColors(cPane);
      }));

      ov.querySelectorAll('.pqs-top').forEach((t) => t.addEventListener('click', (e) => {
        if (e.target.closest('.pqs-sw')) return;
        const mod = t.parentElement;
        if (!(mod.querySelector('.pqs-f') || mod.querySelector('.pqs-note')) || !t.querySelector('.car')) return;
        mod.classList.toggle('open');
        t.querySelector('.car').textContent = mod.classList.contains('open') ? '▾' : '▸';
      }));

      ov.addEventListener('change', (e) => {
        const el = e.target;
        const t = el.dataset && el.dataset.t;
        if (!t) return;
        const i = Number(el.dataset.i);
        if (t === 'all') { setColAllow(i, el.checked ? '*' : FEATURES.slice()); reRender(); }
        else if (t === 'f') {
          const a = colAllow(i);
          if (a === '*') return;
          const next = el.checked ? a.concat(el.dataset.f) : a.filter((x) => x !== el.dataset.f);
          setColAllow(i, FEATURES.filter((x) => next.includes(x)));
          updateDirty();
        } else if (t === 'pt') { const p = rows[Number(el.dataset.k)]; if (p) setTeam(p, Number(el.value)); updateDirty(); }
      });
      ov.addEventListener('input', (e) => {
        if (e.target.dataset && e.target.dataset.t === 'q') {
          q = e.target.value.trim();
          const box = pane.querySelector('.pqs-people');
          if (box) box.innerHTML = peopleHtml();
        }
      });

      ov.addEventListener('click', (e) => {
        if (e.target === ov) return close();
        // colors tab
        const cEl = e.target.closest('[data-c]');
        const cAct = cEl && cEl.dataset.c;
        if (cAct === 'add') {
          let key = normS(cPane.querySelector('[data-c="txt"]').value) || cPane.querySelector('[data-c="prod"]').value;
          const onPage = pageProducts().find((p) => codeKey(p.code) === codeKey(key));
          if (onPage) key = onPage.code; // typed glw-serum-30 -> stored as GLW-SERUM-30 like Picqer has it
          if (!key) { toast('Pick a product or type a name / SKU'); return; }
          const local = localColors();
          for (const k of Object.keys(local)) if (codeKey(k) === codeKey(key)) delete local[k]; // 1 entry per code
          local[key] = cPane.querySelector('[data-c="col"]').value;
          lsSet(LS_COLORS_LOCAL, local);
          colorsChanged();
          renderColors(cPane);
          toast(`Added on this PC: ${key}`);
          return;
        }
        if (cAct === 'del') {
          const local = localColors();
          delete local[cEl.dataset.k];
          lsSet(LS_COLORS_LOCAL, local);
          colorsChanged();
          renderColors(cPane);
          return;
        }
        const tEl = e.target.closest('[data-t]');
        const t = tEl && tEl.dataset.t;
        if (t === 'ren') {
          const i = Number(tEl.dataset.i);
          const n = prompt('Team name:', draft.teams[i].name);
          if (n && n.trim()) { draft.teams[i].name = n.trim(); saveDraft(); reRender(); }
          return;
        }
        if (t === 'del') {
          const i = Number(tEl.dataset.i);
          if (confirm(`Delete team "${draft.teams[i].name}"? Its people become leftovers.`)) { draft.teams.splice(i, 1); saveDraft(); reRender(); }
          return;
        }
        if (t === 'add') {
          const n = prompt('Name of the new team:');
          if (n && n.trim()) { draft.teams.push({ name: n.trim(), allow: [], users: [] }); saveDraft(); reRender(); }
          return;
        }
        if (t === 'addpb') {
          const v = normS(pane.querySelector('[data-t="addp"]').value);
          if (!v) return;
          setTeam(/^\d+$/.test(v) ? { id: v, name: '' } : { id: null, name: v }, Number(pane.querySelector('[data-t="addt"]').value));
          reRender();
          return;
        }
        const x = e.target.closest('[data-x]')?.dataset.x;
        if (x === 'close') close();
        if (x === 'reset' && confirm('Reset all your tool settings to default? (your account, every PC)')) { saveCfg({}).then(() => location.reload()); }
        if (x === 'save') saveFrom(ov.querySelector('[data-pane="tools"]'));
        if (x === 'tstart' && confirm('Throw away your changes and start from the teams.js this PC has now?')) {
          draft = fromScript();
          try { localStorage.removeItem(DRAFT_KEY); localStorage.removeItem(BASE_KEY); } catch (_) {}
          reRender();
        }
        if (x === 'ghsave') {
          const v = String((ov.querySelector('[data-gh="tok"]') || {}).value || '').trim();
          if (!/^(github_pat_|ghp_)\w{20,}$/.test(v)) { toast('That does not look like a GitHub token (github_pat_…)'); return; }
          lsSet(GH_KEY, v);
          reRender(); renderColors(cPane);
          toast('Token saved on this PC');
          return;
        }
        if (x === 'ghforget' && confirm('Remove the GitHub token from this PC?')) { try { localStorage.removeItem(GH_KEY); } catch (_) {} reRender(); renderColors(cPane); return; }
        if (x === 'tgh' || x === 'cgh') {
          if (!ghToken()) { toast('First paste a GitHub token (box at the top)'); return; }
          const btn = e.target.closest('[data-x]');
          const isT = x === 'tgh';
          if (isT && !unlocked()) { unlock('saving the teams').then((ok) => ok && btn.click()); return; }
          let text, data;
          if (isT) { text = genConfig(); data = parseCfgFile(text, 'PQ_TEAMS', 'teams.js'); }
          else {
            data = { ...(COLORS_SRC.data || {}) };
            for (const [k, v] of Object.entries(localColors())) { for (const s0 of Object.keys(data)) if (codeKey(s0) === codeKey(k)) delete data[s0]; data[k] = v; }
            text = genColors(data);
          }
          if (isT ? !validTeams(data) : !validColors(data)) { toast('Something is off in it, not saved'); return; }
          if (isT && !teamFor(ME, data.teams) && TEAMS_SRC && teamFor(ME, TEAMS)) {
            if (!confirm('You are not in any team in this version (you become a leftover and lose Shift+8 settings). Save anyway?')) return;
          }
          btn.disabled = true; btn.textContent = 'Saving…';
          // teams: if GitHub has a newer teams.js than this page started from, ask before overwriting it
          const guard = isT ? (old) => {
            let gh = null;
            try { gh = JSON.stringify(normTeams(parseCfgFile(old, 'PQ_TEAMS', 'teams.js'))); } catch (_) { return true; }
            if (gh === JSON.stringify(fromScript()) || gh === savedJson) return true;
            return confirm('teams.js on GitHub changed since this page loaded (saved from somewhere else).\n\nOK = overwrite it with what you see here\nCancel = stop (reload the page to start from the new one)');
          } : null;
          ghPut(isT ? 'teams.js' : 'colors.js', text, `${isT ? 'Teams' : 'Colors'} changed by ${ME.name || 'someone'} (Picqer Suite)`, guard)
            .then(() => {
              ghKeep(isT ? REMOTE.teams : REMOTE.colors, data);
              if (isT) { savedJson = JSON.stringify(draft); updateDirty(); }
              else { COLORS_SRC = remoteSrc(REMOTE.colors); lsSet(LS_COLORS_LOCAL, {}); colorsChanged(); renderColors(cPane); }
              toast(`Saved to GitHub · every PC has it within ~10 min${isT ? ' · reload to see it here' : ''}`);
            })
            .catch((err) => toast(`Not saved: ${err.message}`))
            .finally(() => { btn.disabled = false; btn.textContent = 'Save to GitHub'; });
          return;
        }
        if (x === 'tcopy') {
          const text = genConfig();
          const box = pane.querySelector('.pqs-out');
          box.value = text;
          box.style.display = 'block';
          const done = () => toast('Copied · on GitHub paste it over all of teams.js and commit');
          const fallback = () => { box.focus(); box.select(); try { document.execCommand('copy'); done(); } catch (_) { toast('Select the text below and copy it'); } };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
          else fallback();
        }
        if (x === 'cclear' && confirm('Remove all colors of this PC? The shared colors.js stays.')) {
          lsSet(LS_COLORS_LOCAL, {});
          colorsChanged();
          renderColors(cPane);
        }
        if (x === 'ccopy') {
          // shared + this PC (this PC wins) = the new colors.js for everyone
          const merged = { ...(COLORS_SRC.data || {}) };
          for (const [k, v] of Object.entries(localColors())) {
            for (const s of Object.keys(merged)) if (codeKey(s) === codeKey(k)) delete merged[s];
            merged[k] = v;
          }
          const text = genColors(merged);
          const box = cPane.querySelector('.pqs-out');
          box.value = text;
          box.style.display = 'block';
          const done = () => toast('Copied · on GitHub paste it over all of colors.js and commit');
          const fallback = () => { box.focus(); box.select(); try { document.execCommand('copy'); done(); } catch (_) { toast('Select the text below and copy it'); } };
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
          else fallback();
        }
      });
      document.body.appendChild(ov);
    }
    function close() { document.getElementById('pqs-ov')?.remove(); }

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && document.getElementById('pq-lock')) return; // the password box closes itself
      if (e.key === 'Escape' && document.getElementById('pqs-ov')) { close(); return; }
      if (isTyping(e) || e.ctrlKey || e.altKey || e.metaKey) return;
      if ((e.shiftKey && e.code === 'Digit8') || e.key === '*') {
        loneKey(e, () => {
          if (document.getElementById('pqs-ov')) return;
          open();
        });
      }
    }, true);
  }

  /* =========================================================================
   *  START
   * ========================================================================= */
  // how long each part takes to start (console: __pqSuiteTimes)
  const T0 = performance.now();
  window.__pqSuiteTimes = window.__pqSuiteTimes || {};
  const safe = (name, fn) => {
    const t = performance.now();
    try { return fn(); } catch (e) { console.warn(`[pq-suite] ${name} crashed`, e); diag('crash', `${name}: ${(e && e.message) || e}`); }
    finally { const ms = Math.round((performance.now() - t) * 10) / 10; window.__pqSuiteTimes[name] = ms; if (ms > 300) diag('init', `${name} took ${Math.round(ms)} ms to start`); }
  };
  const use = (id) => can(id) && on(id);

  // teams.js / colors.js from GitHub in the background (each max every 5 min per PC)
  function refreshRemote(r, onData) {
    const last = lsGet(r.lsTry, null);
    if (last && Date.now() - last.ts < REMOTE_EVERY) return;
    lsSet(r.lsTry, { ts: Date.now(), err: '' });
    fetch(`${RAW}${r.file}?t=${Math.floor(Date.now() / 60000)}`, { cache: 'no-store', credentials: 'omit' })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('HTTP ' + res.status))))
      .then((txt) => {
        const data = parseCfgFile(txt, r.varName, r.file);
        if (!r.valid(data)) throw new Error(`${r.file} has the wrong shape`);
        lsSet(r.ls, { ts: Date.now(), data });
        if (onData) onData(data);
      })
      .catch((e) => {
        lsSet(r.lsTry, { ts: Date.now(), err: String((e && e.message) || e) });
        console.warn(`[pq-suite] ${r.file} from GitHub not loaded:`, (e && e.message) || e);
      });
  }
  // new teams count from the next page: tell the person when their tools change
  function onTeams(data) {
    const mine = (teams, left) => { const t = teamFor(ME, teams); return JSON.stringify(t ? [t.name, t.allow] : ['Leftovers', left.allow]); };
    if (mine(TEAMS, LEFTOVERS) !== mine(data.teams, data.leftovers)) teamsToast('Your tools changed (teams.js) · click to reload');
  }
  // new colors count right away
  function onColors(data) {
    const changed = JSON.stringify(COLORS_SRC.data) !== JSON.stringify(data);
    COLORS_SRC = { data, from: 'github', ts: Date.now() };
    if (changed) colorsChanged();
  }
  const refreshTeams = () => refreshRemote(REMOTE.teams, onTeams);

  // ---------- Shift+R: hard update — teams + colors fresh from GitHub, caches gone, newest script ----------
  let hardBusy = false;
  async function hardUpdate() {
    if (hardBusy) return;
    hardBusy = true;
    const box = document.createElement('div');
    box.id = 'pq-hard';
    box.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483646;background:#111827;color:#fff;font:600 13.5px system-ui;padding:12px 18px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);max-width:90vw';
    const say = (t) => { box.textContent = t; };
    document.getElementById('pq-hard')?.remove();
    document.body.appendChild(box);
    say('⟳ Updating teams, colors and script…');
    const t = Date.now();
    const notes = [];
    for (const r of [REMOTE.teams, REMOTE.colors]) {
      try {
        const res = await fetch(`${RAW}${r.file}?t=${t}`, { cache: 'no-store', credentials: 'omit' });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = parseCfgFile(await res.text(), r.varName, r.file);
        if (!r.valid(data)) throw new Error('wrong shape');
        lsSet(r.ls, { ts: Date.now(), data });
        lsSet(r.lsTry, { ts: Date.now(), err: '' });
        notes.push(`${r.file} ✓`);
      } catch (e) { notes.push(`${r.file} ✗ (${e.message})`); }
    }
    // everything kept "for a while" on this PC: gone, so it is fetched new
    ['pqsuite_dark_css_v1', 'pqsuite_update_v1', 'pqsuite_warehouses_v1', 'pqsuite_lb_users_v1', 'pqsuite_batchscan_v1', 'pqsuite_lb_v3']
      .forEach((k) => { try { localStorage.removeItem(k); } catch (_) {} });
    let latest = null;
    try { latest = ((await (await fetch(`${RAW}${SCRIPT_FILE}?t=${t}`, { cache: 'no-store', credentials: 'omit', headers: { Range: 'bytes=0-600' } })).text()).match(/@version\s+([\d.]+)/) || [])[1]; } catch (_) {}
    if (latest && newer(latest, SUITE_VERSION)) {
      say(`${notes.join(' · ')} · script ${latest} is out (you have ${SUITE_VERSION}): install it in the new tab, then come back here and reload`);
      const w = window.open(`${RAW}${SCRIPT_FILE}?t=${t}`, '_blank');
      if (!w) { box.innerHTML = ''; const a = document.createElement('a'); a.href = `${RAW}${SCRIPT_FILE}?t=${t}`; a.target = '_blank'; a.style.color = '#a5b4fc'; a.textContent = `Click here to install script ${latest}`; box.append(`${notes.join(' · ')} · `, a, ', then reload'); }
      hardBusy = false;
      return;
    }
    say(`${notes.join(' · ')} · script ${SUITE_VERSION} is the newest · reloading…`);
    setTimeout(() => location.reload(), 900);
  }
  document.addEventListener('keydown', (e) => {
    if (!e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.code !== 'KeyR' || e.repeat) return;
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return; // typing a capital R
    loneKey(e, hardUpdate); // a scanner typing an R is not you pressing Shift+R
  }, true);
  // Ctrl+Alt+D: the log
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey && e.altKey && !e.shiftKey && e.code === 'KeyD')) return;
    e.preventDefault();
    diagPanel();
  }, true);
  function diagPanel() {
    const old = document.getElementById('pq-diag');
    if (old) { old.remove(); return; }
    const rows = (lsGet(DIAG_LS, []) || []).concat(diagBuf || []);
    const fmtT = (t) => new Date(t).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const head = `Picqer Suite ${SUITE_VERSION} · ${ME.name || '?'} #${ME.id || '?'} · team ${typeof teamName === 'function' ? teamName() : '?'} · ${navigator.userAgent.match(/Chrome\/[\d.]+/) || ''} · ${new Date().toLocaleString('nl-NL')}`;
    let pills = '';
    try { const src = lsGet('pq_presets_src', null), dg = lsGet('pq_presets_diag', null), c = lsGet('pq_presets', null); pills = `pills: data ${c ? fmtT(c.at) : 'none'} · source ${src ? (src.html ? 'html' : src.url.replace(location.origin, '')) + ' ' + src.nameKey + '/' + src.countKey : 'not learned'} · last try ${dg ? fmtT(dg.at) + ' ' + (dg.ok ? 'ok' : 'FAIL') + ' ' + dg.tried : '–'}`; } catch (_) {}
    const text = [head, pills, ...rows.map((r) => `${fmtT(r[0])}  ${r[1].padEnd(8)} ${r[2]}  [${r[3]}]`)].filter(Boolean).join('\n');
    const ov = document.createElement('div');
    ov.id = 'pq-diag';
    ov.style.cssText = 'position:fixed;inset:0;z-index:2147483646;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.innerHTML = `<div style="width:min(900px,100%);max-height:85vh;display:flex;flex-direction:column;gap:10px;background:#0f172a;color:#e2e8f0;border-radius:14px;padding:16px;font:500 12.5px system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.4)">
      <div style="display:flex;align-items:center;gap:8px"><b style="font-size:15px">Log</b><span style="color:#94a3b8">${rows.length} lines · slow loads, waits, errors · Copy and send it</span><span style="flex:1"></span>
      <button data-d="copy" style="padding:7px 14px;border-radius:8px;border:0;background:#6366f1;color:#fff;font-weight:700;cursor:pointer">Copy</button>
      <button data-d="clear" style="padding:7px 12px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;cursor:pointer">Clear</button>
      <button data-d="x" style="padding:7px 10px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#e2e8f0;cursor:pointer">✕</button></div>
      <textarea readonly style="flex:1;min-height:50vh;background:#020617;color:#cbd5e1;border:1px solid #1e293b;border-radius:10px;padding:10px;font:12px/1.5 ui-monospace,Consolas,monospace;white-space:pre;resize:none"></textarea></div>`;
    const ta = ov.querySelector('textarea');
    ta.value = text;
    ov.querySelector('[data-d="x"]').onclick = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    ov.querySelector('[data-d="clear"]').onclick = () => { diagBuf = []; lsSet(DIAG_LS, []); ta.value = head; };
    ov.querySelector('[data-d="copy"]').onclick = async (e) => {
      try { await navigator.clipboard.writeText(ta.value); } catch (_) { ta.select(); document.execCommand('copy'); }
      e.currentTarget.textContent = 'Copied ✓';
    };
    document.body.appendChild(ov);
    ta.scrollTop = ta.scrollHeight;
  }
  function teamsToast(msg) {
    const t = document.createElement('div');
    t.textContent = msg;
    t.title = 'Click to reload';
    t.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:2147483647;background:#111827;color:#fff;padding:9px 14px;' +
      'border-radius:8px;font:13px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.25);cursor:pointer';
    t.onclick = () => location.reload();
    document.body.appendChild(t);
    setTimeout(() => t.remove(), 10000);
  }
  let earlyDone = false, stopBanner = null, tagWatch = null;

  // runs as soon as Picqer's user tag is in the page (it sits in <head>)
  function early() {
    if (earlyDone) return;
    earlyDone = true;
    ME = readUser();
    if (ME.id && String(ME.id) !== String(lsGet(LS_CFG_LAST, ''))) { useCfgOf(ME.id); lsSet(LS_CFG_LAST, String(ME.id)); }
    TEAM = teamFor(ME);
    if (use('banner')) stopBanner = safe('banner-early', bannerEarly);
    if (on('zap') || on('dayson')) safe('zaplog-cache', ZL.installCommentsCache);
    safe('locks-early', locksCss);
  }
  if (document.getElementById('bundle-script-tag-picqer') || document.readyState !== 'loading') early();
  else {
    tagWatch = new MutationObserver(() => { if (document.getElementById('bundle-script-tag-picqer')) { tagWatch.disconnect(); early(); } });
    tagWatch.observe(document.documentElement, { childList: true, subtree: true });
  }

  function main() {
    if (tagWatch) tagWatch.disconnect();
    safe('help', helpInit);
    early();
    ME = readUser(); // now the header is there too, so names match as well
    TEAM = teamFor(ME);
    if (use('banner') && !stopBanner) stopBanner = safe('banner-early', bannerEarly);
    if (!use('banner') && stopBanner) { stopBanner(); stopBanner = null; }
    safe('locks', locks);
    safe('settings', settingsPanel);
    setTimeout(() => safe('cfg-sync', syncCfg), 1500);
    setTimeout(() => safe('update-check', updateCheck), 4000);
    setInterval(() => safe('update-check', updateCheck), 30 * 60000);
    if (use('banner')) safe('banner', bannerMain);
    if (use('shipErr')) safe('shipErr', shipErr);
    if (use('addrFix')) safe('addrFix', addrFix);
    if (use('unpick')) safe('unpick', unpickAll);
    if (use('manco')) safe('manco', manco);
    if (use('shiftTools')) safe('peopleReport', peopleReport);
    if (use('comboAlert')) safe('comboAlert', comboAlert);
    if (use('comboAlert')) safe('megaBarPicklist', megaBarPicklist);
    if (on('upsellHide')) safe('upsellHide', upsellHide); // for everyone, no team needed
    safe('patchNotes', patchNotes); // for everyone
    safe('batchWatch', batchWatch); // for everyone: who made / gave back a batch
    if (use('replenish')) safe('replenish', replenish);
    if (can('beCounter')) safe('tagPills', tagPills);
    if (use('shiftTools')) safe('shiftTools', shiftTools);
    if (use('batchOpt')) safe('batchOpt', batchOpt);
    if (use('zap') || use('dayson')) safe('zaplog-overview', ZL.installOverview);
    if (use('zap')) safe('zap', zap);
    if (use('dayson')) safe('dayson', dayson);
    if (use('dayson')) safe('daysonAll', daysonAll);
    if (use('comboBatcher')) safe('comboBatcher', comboBatcher);
    if (use('autoNext')) safe('autoNext', autoNext);
    if (use('cardColor')) safe('cardColor', cardColor);
    // a new version: skin off, then on again after a moment (the same as doing it by hand, which fixes a bugged look)
    safe('skin', () => {
      const m = ON_LOGIN ? {} : (skinOf(ME.id) || {}), id = m.id || null;
      const fresh = lsGet('pqsuite_skin_ver_v1', '') !== SUITE_VERSION;
      lsSet('pqsuite_skin_ver_v1', SUITE_VERSION);
      if (id && fresh) { applySkin(null); setTimeout(() => { skinBuilt = false; applySkin(id, m.color); }, 2500); }
      else applySkin(id, m.color);
    });
    if (use('leaderboard')) safe('leaderboard', leaderboard);
    safe('announce', announcements);
    safe('teams', refreshTeams);
    if (use('cardColor') || can('colors') || can('settings')) safe('colors', () => refreshRemote(REMOTE.colors, onColors));
    console.log(`[pq-suite] ${VERSION ? 'v' + VERSION + ' · ' : ''}${ME.name || '?'}${ME.id ? ' #' + ME.id : ''} · team ${teamName()} (teams: ${TEAMS_SRC.from})`);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', main);
  else main();
})();
