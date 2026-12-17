/**
 * Home Scorecard (personal-link version)
 *
 * One web app for every buyer household. Each person gets a private link
 * (?k=<token>) that opens their household's scorecard with no sign-in.
 * Each household's scores live in its own Google Sheet, in that client's
 * Drive folder. A registry Sheet maps links to households.
 *
 * Deploy: Execute as "Me", Who has access "Anyone".
 * Run setup() once from the editor before the first deploy.
 */

const PROPS = PropertiesService.getScriptProperties();
const HOME_COLS = ['id', 'address', 'community', 'city', 'price', 'mls', 'url', 'shown', 'type', 'added'];
const SCORE_COLS = ['home_id', 'slot', 'person', 'done', 'score', 'gut', 'likes', 'dislikes', 'dealbreakers', 'note', 'updated', 'items_json', 'tags_json'];
const SETUP_KEYS = ['title', 'people', 'type', 'weights', 'dealbreakers', 'insights', 'insights_updated', 'agent_first', 'sample'];

// ---------- one-time setup ----------
function setup() {
  let id = PROPS.getProperty('REGISTRY_ID');
  if (!id) {
    const ss = SpreadsheetApp.create('Home Scorecard Registry (private, do not share)');
    const h = ss.getSheets()[0];
    h.setName('Households');
    h.appendRow(['household', 'title', 'sheet_id', 'status', 'created']);
    ss.insertSheet('Links').appendRow(['token', 'household', 'slot', 'name', 'active', 'created']);
    [h, ss.getSheetByName('Links')].forEach(s => s.setFrozenRows(1));
    id = ss.getId();
    PROPS.setProperty('REGISTRY_ID', id);
  }
  if (!PROPS.getProperty('ADMIN_KEY')) PROPS.setProperty('ADMIN_KEY', newToken_() + newToken_());
  Logger.log('Registry sheet: https://docs.google.com/spreadsheets/d/' + id);
  Logger.log('Admin key (paste into the workspace .env as SCORECARD_ADMIN_KEY, then clear this log): ' + PROPS.getProperty('ADMIN_KEY'));
}

// ---------- web page ----------
function doGet(e) {
  const t = HtmlService.createTemplateFromFile('Index');
  t.token = (e && e.parameter && e.parameter.k) || '';
  return t.evaluate()
    .setTitle('Home Scorecard')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// ---------- calls from the page ----------
function getState(token) {
  const me = lookup_(token);
  if (!me) throw new Error('This link is no longer active. Please contact your agent for a new one.');
  const d = readHousehold_(me.sheetId);
  const agent = me.slot === 'agent';
  const scores = {};
  Object.keys(d.scores).forEach(key => {
    const s = d.scores[key];
    if (agent || s.slot === me.slot) { scores[key] = s; return; }
    const mine = d.scores[s.homeId + '--' + me.slot];
    if (mine && mine.done) { scores[key] = s; return; }
    // Partner's scores stay on the server until this person finishes the home.
    scores[key] = { homeId: s.homeId, slot: s.slot, hidden: true, done: !!s.done, rated: Object.keys(s.c || {}).length };
  });
  return { role: agent ? 'agent' : 'buyer', slot: agent ? null : me.slot, cfg: d.cfg, homes: d.homes, scores: scores };
}

function saveScore(token, homeId, slot, rec) {
  const me = lookup_(token);
  if (!me) throw new Error('This link is no longer active.');
  if (me.slot !== 'agent' && me.slot !== slot) throw new Error('You can only change your own scores.');
  const ss = SpreadsheetApp.openById(me.sheetId);
  const cfg = readSetup_(ss);
  const person = ((cfg.people || []).find(p => p.slot === slot) || {}).name || slot;
  return withLock_(() => writeScore_(ss, homeId, slot, person, rec));
}

function addHome(token, h) {
  const me = lookup_(token);
  if (!me || me.slot !== 'agent') throw new Error('Only your agent can add homes.');
  return withLock_(() => upsertHome_(SpreadsheetApp.openById(me.sheetId), h));
}

function saveSetup(token, cfg) {
  const me = lookup_(token);
  if (!me || me.slot !== 'agent') throw new Error('Only your agent can change the setup.');
  return withLock_(() => { writeSetup_(SpreadsheetApp.openById(me.sheetId), cfg); return true; });
}

// ---------- admin API for Claude (POST JSON with the admin key) ----------
function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: 'bad json' }); }
  if (!body || body.key !== PROPS.getProperty('ADMIN_KEY')) return json_({ ok: false, error: 'not allowed' });
  try {
    const a = body.action;
    if (a === 'createHousehold') return json_(Object.assign({ ok: true }, createHousehold_(body)));
    if (a === 'addHome') { const hh = household_(body.household); return json_({ ok: true, id: withLock_(() => upsertHome_(SpreadsheetApp.openById(hh.sheetId), body.home)) }); }
    if (a === 'updateSetup') { const hh = household_(body.household); withLock_(() => writeSetup_(SpreadsheetApp.openById(hh.sheetId), body.setup)); return json_({ ok: true }); }
    if (a === 'getHousehold') { const hh = household_(body.household); return json_({ ok: true, data: readHousehold_(hh.sheetId) }); }
    if (a === 'listHouseholds') return json_({ ok: true, households: listHouseholds_() });
    if (a === 'resetLink') return json_(Object.assign({ ok: true }, resetLink_(body.household, body.slot)));
    if (a === 'setStatus') { setStatus_(body.household, body.status); return json_({ ok: true }); }
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function createHousehold_(b) {
  const id = String(b.household || '').toLowerCase();
  if (!/^[a-z0-9-]{2,40}$/.test(id)) throw new Error('household id: lowercase letters, numbers and dashes');
  const reg = registry_();
  const hhRows = reg.getSheetByName('Households').getDataRange().getValues();
  if (hhRows.some((r, i) => i > 0 && r[0] === id)) throw new Error('household already exists');
  const title = b.title || (id + ' - Home Scorecard');
  const ss = SpreadsheetApp.create(title);
  if (b.folderId) DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(b.folderId));
  initHouseholdSheet_(ss);
  writeSetup_(ss, b.setup || {});
  reg.getSheetByName('Households').appendRow([id, title, ss.getId(), 'active', new Date()]);
  const people = (b.setup && b.setup.people) || [];
  const links = {};
  people.concat([{ slot: 'agent', name: 'Agent' }]).forEach(p => {
    const tok = newToken_();
    reg.getSheetByName('Links').appendRow([tok, id, p.slot, p.name, true, new Date()]);
    links[p.slot] = ScriptApp.getService().getUrl() + '?k=' + tok;
  });
  return { sheetUrl: ss.getUrl(), links: links };
}

function resetLink_(household, slot) {
  household_(household);
  const sh = registry_().getSheetByName('Links');
  const rows = sh.getDataRange().getValues();
  let name = slot;
  rows.forEach((r, i) => {
    if (i > 0 && r[1] === household && r[2] === slot && r[4] !== false) {
      sh.getRange(i + 1, 5).setValue(false);
      CacheService.getScriptCache().remove('t_' + r[0]);
      name = r[3];
    }
  });
  const tok = newToken_();
  sh.appendRow([tok, household, slot, name, true, new Date()]);
  return { link: ScriptApp.getService().getUrl() + '?k=' + tok };
}

function setStatus_(household, status) {
  const sh = registry_().getSheetByName('Households');
  const rows = sh.getDataRange().getValues();
  rows.forEach((r, i) => { if (i > 0 && r[0] === household) sh.getRange(i + 1, 4).setValue(status); });
  const links = registry_().getSheetByName('Links').getDataRange().getValues();
  links.forEach((r, i) => { if (i > 0 && r[1] === household) CacheService.getScriptCache().remove('t_' + r[0]); });
}

function listHouseholds_() {
  return registry_().getSheetByName('Households').getDataRange().getValues().slice(1)
    .map(r => ({ household: r[0], title: r[1], sheetUrl: 'https://docs.google.com/spreadsheets/d/' + r[2], status: r[3] }));
}

// ---------- sheet helpers ----------
function registry_() { return SpreadsheetApp.openById(PROPS.getProperty('REGISTRY_ID')); }

function household_(id) {
  const r = registry_().getSheetByName('Households').getDataRange().getValues().find((x, i) => i > 0 && x[0] === id);
  if (!r) throw new Error('unknown household');
  return { id: r[0], sheetId: r[2], status: r[3] };
}

function lookup_(token) {
  if (!token || !/^[A-Za-z0-9]{20,80}$/.test(token)) return null;
  const cache = CacheService.getScriptCache();
  const hit = cache.get('t_' + token);
  if (hit) return JSON.parse(hit);
  const reg = registry_();
  const link = reg.getSheetByName('Links').getDataRange().getValues().find((r, i) => i > 0 && r[0] === token && r[4] !== false && String(r[4]).toUpperCase() !== 'FALSE');
  if (!link) return null;
  const hh = reg.getSheetByName('Households').getDataRange().getValues().find((r, i) => i > 0 && r[0] === link[1]);
  if (!hh || hh[3] !== 'active') return null;
  const info = { household: link[1], slot: link[2], name: link[3], sheetId: hh[2] };
  cache.put('t_' + token, JSON.stringify(info), 600);
  return info;
}

function initHouseholdSheet_(ss) {
  const first = ss.getSheets()[0];
  first.setName('Scores');
  first.appendRow(SCORE_COLS);
  ss.insertSheet('Homes').appendRow(HOME_COLS);
  const setup = ss.insertSheet('Setup');
  setup.appendRow(['key', 'value']);
  SETUP_KEYS.forEach(k => setup.appendRow([k, '']));
  ['Scores', 'Homes', 'Setup'].forEach(n => { const s = ss.getSheetByName(n); s.setFrozenRows(1); s.getRange(1, 1, 1, s.getLastColumn()).setFontWeight('bold'); });
  ss.setActiveSheet(ss.getSheetByName('Scores'));
}

function readSetup_(ss) {
  const rows = ss.getSheetByName('Setup').getDataRange().getValues().slice(1);
  const m = {};
  rows.forEach(r => { m[String(r[0])] = r[1]; });
  const lines = v => String(v || '').split('\n').map(x => x.trim()).filter(Boolean);
  const parse = (v, d) => { try { return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  return {
    title: m.title || '',
    people: parse(m.people, []),
    type: m.type || 'detached',
    weights: parse(m.weights, null),
    dealbreakers: m.dealbreakers ? lines(m.dealbreakers) : null,
    insights: lines(m.insights),
    insightsUpdated: m.insights_updated ? String(m.insights_updated).slice(0, 10) : '',
    agentFirst: m.agent_first || 'Your agent',
    sample: String(m.sample).toUpperCase() === 'TRUE'
  };
}

function writeSetup_(ss, cfg) {
  const sh = ss.getSheetByName('Setup');
  const rows = sh.getDataRange().getValues();
  const vals = {
    title: cfg.title, people: cfg.people && JSON.stringify(cfg.people), type: cfg.type,
    weights: cfg.weights && JSON.stringify(cfg.weights), dealbreakers: cfg.dealbreakers && cfg.dealbreakers.join('\n'),
    insights: cfg.insights && cfg.insights.join('\n'), insights_updated: cfg.insightsUpdated, agent_first: cfg.agentFirst,
    sample: cfg.sample === undefined ? undefined : !!cfg.sample
  };
  Object.keys(vals).forEach(k => {
    if (vals[k] === undefined || vals[k] === null) return;
    let i = rows.findIndex((r, j) => j > 0 && r[0] === k);
    if (i < 0) { sh.appendRow([k, '']); i = sh.getLastRow() - 1; }
    sh.getRange(i + 1, 2).setValue(vals[k]);
  });
}

function readHousehold_(sheetId) {
  const ss = SpreadsheetApp.openById(sheetId);
  const cfg = readSetup_(ss);
  const homes = {};
  const hv = ss.getSheetByName('Homes').getDataRange().getValues();
  hv.slice(1).forEach(r => {
    if (!r[0]) return;
    const h = {};
    HOME_COLS.forEach((c, i) => { h[c] = r[i]; });
    h.shown = h.shown instanceof Date ? Utilities.formatDate(h.shown, 'America/Edmonton', 'yyyy-MM-dd') : String(h.shown || '');
    h.price = Number(h.price) || null;
    h.added = String(h.added || '');
    homes[String(r[0])] = h;
  });
  const scores = {};
  const sv = ss.getSheetByName('Scores').getDataRange().getValues();
  sv.slice(1).forEach(r => {
    if (!r[0]) return;
    const get = c => r[SCORE_COLS.indexOf(c)];
    const parse = v => { try { return v ? JSON.parse(v) : {}; } catch (e) { return {}; } };
    const rec = {
      homeId: String(get('home_id')), slot: String(get('slot')), done: get('done') === true || String(get('done')).toUpperCase() === 'TRUE',
      gut: get('gut') || null, note: String(get('note') || ''), c: parse(get('items_json')), tags: parse(get('tags_json')),
      db: String(get('dealbreakers') || '').split('\n').map(x => x.trim()).filter(Boolean), updatedAt: String(get('updated') || '')
    };
    scores[rec.homeId + '--' + rec.slot] = rec;
  });
  return { cfg: cfg, homes: homes, scores: scores };
}

function writeScore_(ss, homeId, slot, person, rec) {
  const sh = ss.getSheetByName('Scores');
  const vals = sh.getDataRange().getValues();
  let row = vals.findIndex((r, i) => i > 0 && String(r[0]) === String(homeId) && String(r[1]) === String(slot));
  const tags = rec.tags || {};
  const now = new Date();
  const out = [
    homeId, slot, person, !!rec.done, (typeof rec.score === 'number' ? rec.score : ''), rec.gut || '',
    Object.keys(tags).filter(t => tags[t] === 1).join(', '), Object.keys(tags).filter(t => tags[t] === -1).join(', '),
    (rec.db || []).join('\n'), String(rec.note || '').slice(0, 2000),
    Utilities.formatDate(now, 'America/Edmonton', "yyyy-MM-dd'T'HH:mm:ss"),
    JSON.stringify(rec.c || {}), JSON.stringify(tags)
  ];
  if (row < 0) sh.appendRow(out); else sh.getRange(row + 1, 1, 1, out.length).setValues([out]);
  return { ok: true, updatedAt: out[10] };
}

function upsertHome_(ss, h) {
  if (!h || !h.address) throw new Error('address is required');
  const slug = s => String(s || '').toLowerCase().replace(/#/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const id = String(h.id || (h.mls ? h.mls.toLowerCase() : slug(h.address))).slice(0, 60);
  const sh = ss.getSheetByName('Homes');
  const vals = sh.getDataRange().getValues();
  const row = vals.findIndex((r, i) => i > 0 && String(r[0]) === id);
  const out = HOME_COLS.map(c => c === 'id' ? id : c === 'added' ? (h.added || new Date().toISOString()) : (h[c] == null ? '' : h[c]));
  if (row < 0) sh.appendRow(out); else sh.getRange(row + 1, 1, 1, out.length).setValues([out]);
  // Keep the shown date as text so Sheets doesn't reformat it.
  const r = row < 0 ? sh.getLastRow() : row + 1;
  sh.getRange(r, HOME_COLS.indexOf('shown') + 1).setNumberFormat('@').setValue(String(h.shown || ''));
  return id;
}

function withLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function newToken_() { return Utilities.getUuid().replace(/-/g, '') ; }

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
