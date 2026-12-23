/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// Google Sheets through the website's own Google robot account (a service account).
// Secret GOOGLE_SA = the robot's JSON key. Any Sheet shared with the robot's email as Editor
// can be connected from the dashboard; an empty Sheet is laid out as the enquiries template.

const API = 'https://sheets.googleapis.com/v4/spreadsheets/';
const SCOPE = 'https://www.googleapis.com/auth/spreadsheets';

export const COLS = [
  { h: 'Submitted (PKT)', w: 170, g: 'web', text: true },
  { h: 'Source', w: 170, g: 'web', text: true, bold: true },
  { h: 'Name', w: 170, g: 'web' },
  { h: 'WhatsApp', w: 130, g: 'web', text: true },
  { h: 'Area', w: 190, g: 'web' },
  { h: 'Monthly bill', w: 170, g: 'web' },
  { h: 'Solution', w: 100, g: 'web' },
  { h: 'System / package', w: 260, g: 'web', wrap: true },
  { h: 'Calculator used', w: 210, g: 'calc' },
  { h: 'Avg daytime load', w: 130, g: 'calc' },
  { h: 'Avg night-time load', w: 140, g: 'calc' },
  { h: 'Exact monthly bill', w: 140, g: 'calc' },
  { h: 'Plant size', w: 100, g: 'calc' },
  { h: 'Panels', w: 110, g: 'calc' },
  { h: 'Battery', w: 100, g: 'calc' },
  { h: 'Est. annual savings', w: 170, g: 'calc' },
  { h: 'Payback', w: 100, g: 'calc' },
  { h: 'Page', w: 220, g: 'web' },
  { h: 'Message', w: 320, g: 'web', wrap: true },
  { h: 'Added by', w: 150, g: 'web' },
  { h: 'Status', w: 130, g: 'team' },
  { h: 'Assigned to', w: 140, g: 'team' },
  { h: 'Notes', w: 280, g: 'team', wrap: true }
];
const STATUSES = [['New', '#fde2e2', '#991919'], ['Contacted', '#dbeafd', '#193f99'], ['Survey booked', '#ede4fd', '#4c1d95'],
  ['Quoted', '#fff3c6', '#8c5900'], ['Won', '#d1efd8', '#146633'], ['Lost', '#e5e5e5', '#595959']];
const SOURCES = [['Website', '#cfe3fb', '#174a85'], ['Facebook', '#1877f2', '#ffffff'], ['Instagram', '#fce7f3', '#be185d'], ['TikTok', '#ccfbf1', '#0f766e'],
  ['LinkedIn', '#e0e7ff', '#3730a3'], ['WhatsApp', '#dcfce7', '#15803d'], ['Phone call', '#fef3c7', '#92400e'], ['Walk-in', '#f3e8ff', '#7e22ce'],
  ['Referral', '#ffedd5', '#c2410c'], ['Other', '#e5e7eb', '#374151']];
const HEAD = { web: '#0b1325', calc: '#065f46', team: '#b91c1c' };
const HOW_TO = [
  'How this sheet works', '',
  '1. Every enquiry appears as a new row in the Website Leads tab within a few seconds: enquiries from the website form, and enquiries your team adds in the website dashboard. Please do not rename the header row or the tab.',
  '2. The Source column (B) shows where each enquiry came from, in its own colour. Enquiries from the website form are light blue across the whole row, so they stand out. Other sources: Facebook (solid blue), Instagram (pink), TikTok (teal), LinkedIn (indigo), WhatsApp (green), Phone call (amber), Walk-in (purple), Referral (orange), Other (grey). "Website \u00b7 via Facebook" means a visitor clicked through from Facebook and then filled the website form.',
  '3. To add an enquiry that came by phone, WhatsApp, social media or a visit, use "Add enquiry" on the Enquiries screen of the website dashboard. It fills this sheet for you, with the source, and keeps the dashboard and this sheet the same. Rows typed straight into this sheet do not appear in the dashboard.',
  '4. Dark blue columns are the enquiry details. "Added by" shows who added it: "Website form" for website enquiries, or the team member\u2019s name for enquiries added in the dashboard. Please do not edit these columns.',
  '5. Green columns are filled when the visitor built a system in the website savings calculator and pressed "Lock in this size": calculator used, average daytime and night-time load, exact monthly bill, plant size, panels, battery, estimated annual savings and payback. They stay empty for other enquiries.',
  '6. Red columns are for your team: choose a Status from the drop-down (New, Contacted, Survey booked, Quoted, Won, Lost), write who is handling it under Assigned to, and add notes. An empty Status counts as New.',
  '7. Use the filter arrows on the header row to see one source, status, city or solution, or only calculator enquiries.',
  '8. The Summary tab counts enquiries by status, how many came from the calculator, and how many came from each source.',
  '9. Rows marked TEST in the name are checks from the website team and can be deleted.',
  '10. The same enquiries are also kept in the website dashboard, so nothing is lost if a row is removed here.'
];

/* ---------- The robot's key ----------
   Ace creates the robot in their own Google account and uploads its key file in the dashboard.
   The key is stored encrypted in KV "robot" (never sent back to the browser). A GOOGLE_SA secret, if set, wins. */
let cached = { token: '', exp: 0, email: '' }, robotCache;
const te = new TextEncoder();
async function aesKey(env) {
  const seed = env.SHEETS_TOKEN || env.ADMIN_PASSCODE || '';
  if (!seed) throw new Error('Server secret missing');
  const raw = await crypto.subtle.digest('SHA-256', te.encode('ace-robot:' + seed));
  return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
const toB64 = (u8) => btoa(String.fromCharCode(...u8));
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function parseKey(text) {
  let k; try { k = typeof text === 'string' ? JSON.parse(text) : text; } catch { return null; }
  return k && k.client_email && k.private_key && /-----BEGIN PRIVATE KEY-----/.test(k.private_key)
    ? { type: k.type, client_email: String(k.client_email), private_key: String(k.private_key), project_id: String(k.project_id || '') } : null;
}
export async function getRobot(env) {
  if (env.GOOGLE_SA) return parseKey(env.GOOGLE_SA);
  // Read from KV each time (a key added or removed on another server shows at once); decrypt only when it changed.
  const box = env.ACE ? await env.ACE.get('robot', 'json') : null;
  if (!box || !box.iv || !box.data) return null;
  if (robotCache && robotCache.data === box.data) return robotCache.key;
  try {
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(box.iv) }, await aesKey(env), fromB64(box.data));
    robotCache = { data: box.data, key: parseKey(new TextDecoder().decode(plain)) };
    return robotCache.key;
  } catch { return null; }
}
export async function robotEmail(env) { return ((await getRobot(env)) || {}).client_email || ''; }

// Checks the uploaded key with Google before keeping it. Returns { ok, email } or { ok:false, error }.
export async function saveRobot(env, text) {
  const k = parseKey(text);
  if (!k || k.type !== 'service_account') return { ok: false, error: 'That is not a robot key file. Choose the .json file Google downloaded when you created the key.' };
  try { await tokenFor(k); } catch { return { ok: false, error: 'Google did not accept this key. Make sure it is the newest key file and that the key was not deleted in Google Cloud.' }; }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(env), te.encode(JSON.stringify(k))));
  await env.ACE.put('robot', JSON.stringify({ iv: toB64(iv), data: toB64(data), email: k.client_email, at: new Date().toISOString() }));
  robotCache = null; cached = { token: '', exp: 0, email: '' };
  return { ok: true, email: k.client_email };
}
export async function removeRobot(env) {
  await env.ACE.delete('robot'); robotCache = null; cached = { token: '', exp: 0, email: '' };
  return { ok: true };
}
export async function robot(env) { return getRobot(env); }

const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64urlText = (s) => b64url(new TextEncoder().encode(s));
async function tokenFor(k) {
  const now = Math.floor(Date.now() / 1000);
  const pem = k.private_key.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const unsigned = b64urlText(JSON.stringify({ alg: 'RS256', typ: 'JWT' })) + '.' +
    b64urlText(JSON.stringify({ iss: k.client_email, scope: SCOPE, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') + '&assertion=' + unsigned + '.' + b64url(sig)
  });
  const j = await r.json().catch(() => ({}));
  if (!j.access_token) throw new Error('Google did not accept the website robot.');
  return { token: j.access_token, exp: now + (j.expires_in || 3600) };
}
async function accessToken(env) {
  const k = await getRobot(env);
  if (!k) throw new Error('The website robot is not set up yet.');
  const now = Math.floor(Date.now() / 1000);
  if (cached.token && cached.email === k.client_email && cached.exp - 60 > now) return cached.token;
  const t = await tokenFor(k);
  cached = { token: t.token, exp: t.exp, email: k.client_email };
  return cached.token;
}

class SheetError extends Error { constructor(msg, code) { super(msg); this.code = code; } }
async function g(env, path, method = 'GET', body) {
  const r = await fetch(API + path, {
    method, headers: { authorization: 'Bearer ' + await accessToken(env), 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 403 || r.status === 404) throw new SheetError('The website robot cannot open this sheet. Share it with ' + (await robotEmail(env)) + ' as Editor.', 'no-access');
    throw new SheetError((j.error && j.error.message) || 'Google Sheets error ' + r.status, 'google');
  }
  return j;
}

export const sheetIdOf = (url) => ((String(url || '').match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,})/) || [])[1] || '');
const q = (tab) => "'" + String(tab).replace(/'/g, "''") + "'";
const enc = encodeURIComponent;
const colLetter = (n) => { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return { red: (n >> 16 & 255) / 255, green: (n >> 8 & 255) / 255, blue: (n & 255) / 255 }; };

/* ---------- Reading ---------- */
async function meta(env, id) {
  return g(env, id + '?fields=properties.title,sheets(properties(sheetId,title,index,gridProperties))');
}
async function headerOf(env, id, tab) {
  const v = await g(env, id + '/values/' + enc(q(tab) + '!1:1'));
  return ((v.values || [])[0] || []).map(String);
}
async function hasData(env, id, tab) {
  const v = await g(env, id + '/values/' + enc(q(tab) + '!A1:Z3'));
  return (v.values || []).some((r) => r.some((c) => String(c).trim()));
}

// Can the robot open this sheet? Returns { ok, title, tabExists, ready } or { ok:false, error, code }.
export async function checkSheet(env, settings) {
  if (!(await getRobot(env))) return { ok: false, code: 'no-robot', error: 'The website robot is not set up yet.' };
  const id = sheetIdOf(settings.sheetUrl);
  if (!id) return { ok: false, code: 'bad-link', error: 'That is not a Google Sheet link.' };
  try {
    const m = await meta(env, id);
    const tab = (m.sheets || []).find((s) => s.properties.title === settings.sheetTab);
    const header = tab ? await headerOf(env, id, settings.sheetTab) : [];
    return { ok: true, title: m.properties.title, tabExists: !!tab, ready: header.indexOf('Name') > -1 };
  } catch (e) { return { ok: false, code: e.code || 'error', error: e.message }; }
}

/* ---------- Writing one enquiry ---------- */
// Stops a visitor's text being read as a formula; phone numbers already start with an apostrophe.
const safe = (v) => { const s = v === undefined || v === null ? '' : String(v); return /^[=+\-@]/.test(s) ? "'" + s : s; };

export async function appendRow(env, settings, row) {
  const id = sheetIdOf(settings.sheetUrl), tab = settings.sheetTab || 'Website Leads';
  if (!id) throw new SheetError('That is not a Google Sheet link.', 'bad-link');
  let header = [];
  const m = await meta(env, id);
  const t = (m.sheets || []).find((s) => s.properties.title === tab);
  if (t) header = await headerOf(env, id, tab);
  if (!t || !header.some((h) => h.trim())) { await setupSheet(env, settings, { force: true }); header = COLS.map((c) => c.h); }
  const missing = Object.keys(row).filter((k) => header.indexOf(k) === -1);
  if (missing.length) header = await addColumns(env, id, tab, header, missing);
  const values = header.map((h) => safe(row[h]));
  await g(env, id + '/values/' + enc(q(tab) + '!A1') + ':append?valueInputOption=USER_ENTERED&insertDataOption=OVERWRITE', 'POST', { values: [values] });
  return { ok: true };
}

// A field the website sends that the header does not have yet becomes a new column before Status.
async function addColumns(env, id, tab, header, names) {
  const m = await meta(env, id), sid = m.sheets.find((s) => s.properties.title === tab).properties.sheetId;
  let at = header.indexOf('Status'); if (at === -1) at = header.length;
  const reqs = [{ insertDimension: { range: { sheetId: sid, dimension: 'COLUMNS', startIndex: at, endIndex: at + names.length }, inheritFromBefore: at > 0 } }];
  reqs.push(headerCells(sid, at, names.map((h) => ({ h, g: 'web' }))));
  await g(env, id + ':batchUpdate', 'POST', { requests: reqs });
  return header.slice(0, at).concat(names, header.slice(at));
}

function headerCells(sid, from, cols) {
  return { updateCells: {
    range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1, startColumnIndex: from, endColumnIndex: from + cols.length },
    rows: [{ values: cols.map((c) => ({ userEnteredValue: { stringValue: c.h }, userEnteredFormat: {
      backgroundColor: rgb(HEAD[c.g]), textFormat: { foregroundColor: rgb('#ffffff'), bold: true, fontSize: 10 },
      verticalAlignment: 'MIDDLE', wrapStrategy: 'WRAP' } })) }],
    fields: 'userEnteredValue,userEnteredFormat(backgroundColor,textFormat,verticalAlignment,wrapStrategy)' } };
}

/* ---------- Laying out a new sheet ---------- */
// Builds the enquiries tab (headers, colours, drop-downs, filter, frozen columns) plus Summary and How to use.
// Only on a new or empty tab: a tab that already has rows is never changed (unless called for an empty tab).
export async function setupSheet(env, settings, opts = {}) {
  const id = sheetIdOf(settings.sheetUrl), tab = settings.sheetTab || 'Website Leads';
  if (!id) throw new SheetError('That is not a Google Sheet link.', 'bad-link');
  let m = await meta(env, id);
  let t = (m.sheets || []).find((s) => s.properties.title === tab);
  if (t && !opts.force && await hasData(env, id, tab)) throw new SheetError('The tab "' + tab + '" already has enquiries, so it was left as it is. Set-up only lays out a new or empty tab.', 'has-data');
  const n = COLS.length, ROWS = 1000, H = COLS.map((c) => c.h);
  const pre = [];
  if (!t) pre.push({ addSheet: { properties: { title: tab, index: 0, gridProperties: { rowCount: ROWS, columnCount: n } } } });
  ['Summary', 'How to use'].forEach((name) => { if (!(m.sheets || []).some((s) => s.properties.title === name)) pre.push({ addSheet: { properties: { title: name } } }); });
  if (pre.length) await g(env, id + ':batchUpdate', 'POST', { requests: pre });
  m = await meta(env, id);
  const byName = (x) => m.sheets.find((s) => s.properties.title === x).properties;
  t = byName(tab); const sid = t.sheetId, sum = byName('Summary'), how = byName('How to use');
  // An untouched "Sheet1" from a brand new spreadsheet is removed so the team lands on the enquiries tab.
  const blank = m.sheets.find((s) => /^(Sheet1|Sheet 1)$/.test(s.properties.title) && s.properties.title !== tab);
  if (blank && m.sheets.length > 1 && !(await hasData(env, id, blank.properties.title))) await g(env, id + ':batchUpdate', 'POST', { requests: [{ deleteSheet: { sheetId: blank.properties.sheetId } }] });

  const gp = t.gridProperties || {}, reqs = [];
  if ((gp.columnCount || 0) < n) reqs.push({ appendDimension: { sheetId: sid, dimension: 'COLUMNS', length: n - (gp.columnCount || 0) } });
  if ((gp.rowCount || 0) < ROWS) reqs.push({ appendDimension: { sheetId: sid, dimension: 'ROWS', length: ROWS - (gp.rowCount || 0) } });
  reqs.push({ updateSheetProperties: { properties: { sheetId: sid, index: 0, tabColor: rgb('#c61e1e'), gridProperties: { frozenRowCount: 1, frozenColumnCount: 3 } }, fields: 'index,tabColor,gridProperties.frozenRowCount,gridProperties.frozenColumnCount' } });
  reqs.push(headerCells(sid, 0, COLS));
  reqs.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: 'ROWS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 42 }, fields: 'pixelSize' } });
  COLS.forEach((c, i) => {
    reqs.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: 'COLUMNS', startIndex: i, endIndex: i + 1 }, properties: { pixelSize: c.w }, fields: 'pixelSize' } });
    const f = { verticalAlignment: 'TOP', wrapStrategy: c.wrap ? 'WRAP' : 'OVERFLOW_CELL', textFormat: { fontSize: 10, bold: !!c.bold } };
    if (c.text) f.numberFormat = { type: 'TEXT' };
    reqs.push({ repeatCell: { range: { sheetId: sid, startRowIndex: 1, endRowIndex: ROWS, startColumnIndex: i, endColumnIndex: i + 1 }, cell: { userEnteredFormat: f },
      fields: 'userEnteredFormat(verticalAlignment,wrapStrategy,textFormat,numberFormat)' } });
  });
  const body = (col) => ({ sheetId: sid, startRowIndex: 1, endRowIndex: ROWS, startColumnIndex: col, endColumnIndex: col + 1 });
  const st = H.indexOf('Status'), sc = H.indexOf('Source'), nm = H.indexOf('Name');
  reqs.push({ addBanding: { bandedRange: { range: { sheetId: sid, startRowIndex: 1, endRowIndex: ROWS, startColumnIndex: 0, endColumnIndex: n },
    rowProperties: { firstBandColor: rgb('#ffffff'), secondBandColor: rgb('#f4f6f8') } } } });
  reqs.push({ setBasicFilter: { filter: { range: { sheetId: sid, startRowIndex: 0, endRowIndex: ROWS, startColumnIndex: 0, endColumnIndex: n } } } });
  const list = (vals) => ({ condition: { type: 'ONE_OF_LIST', values: vals.map((v) => ({ userEnteredValue: v })) }, strict: false, showCustomUi: true });
  reqs.push({ setDataValidation: { range: body(st), rule: list(STATUSES.map((s) => s[0])) } });
  reqs.push({ setDataValidation: { range: body(sc), rule: list(SOURCES.map((s) => s[0])) } });
  // Colour rules, in order: the first rule that matches a cell wins, so the whole-row blue comes last.
  let idx = 0; const rule = (range, condition, format) => reqs.push({ addConditionalFormatRule: { index: idx++, rule: { ranges: [range], booleanRule: { condition, format } } } });
  SOURCES.forEach(([v, bg, fg]) => rule(body(sc), { type: 'TEXT_STARTS_WITH', values: [{ userEnteredValue: v }] }, { backgroundColor: rgb(bg), textFormat: { foregroundColor: rgb(fg), bold: true } }));
  STATUSES.forEach(([v, bg, fg]) => rule(body(st), { type: 'TEXT_EQ', values: [{ userEnteredValue: v }] }, { backgroundColor: rgb(bg), textFormat: { foregroundColor: rgb(fg), bold: true } }));
  rule(body(st), { type: 'CUSTOM_FORMULA', values: [{ userEnteredValue: '=AND($' + colLetter(nm + 1) + '2<>"",$' + colLetter(st + 1) + '2="")' }] }, { backgroundColor: rgb('#fce1e1') });
  rule({ sheetId: sid, startRowIndex: 1, endRowIndex: ROWS, startColumnIndex: 0, endColumnIndex: n },
    { type: 'CUSTOM_FORMULA', values: [{ userEnteredValue: '=LEFT($' + colLetter(sc + 1) + '2,7)="Website"' }] }, { backgroundColor: rgb('#eaf3ff'), textFormat: { foregroundColor: rgb('#1e293b') } });
  reqs.push({ addProtectedRange: { protectedRange: { range: { sheetId: sid, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: n },
    description: 'Header row used by the website. Please do not rename.', warningOnly: true } } });

  // Summary tab
  const src = q(tab) + '!', L = (h) => colLetter(H.indexOf(h) + 1), col = (h) => src + L(h) + '2:' + L(h);
  const sumRows = [['Ace Solar Energy: enquiry summary', ''], ['Updates by itself from the ' + tab + ' tab.', ''], ['', ''],
    ['Total enquiries', '=COUNTA(' + col('Name') + ')'], ['From the website calculator', '=COUNTIF(' + col('Plant size') + ',"?*")']];
  STATUSES.forEach(([v]) => sumRows.push([v, v === 'New' ? '=COUNTIF(' + col('Status') + ',"New")+COUNTIFS(' + col('Name') + ',"<>",' + col('Status') + ',"")' : '=COUNTIF(' + col('Status') + ',"' + v + '")']));
  sumRows.push(['', ''], ['Enquiries by source', '']);
  SOURCES.forEach(([v]) => {
    sumRows.push([v, '=COUNTIF(' + col('Source') + ',"' + v + '*")']);
    if (v === 'Website') sumRows.push(['   of which came from social media', '=COUNTIF(' + col('Source') + ',"Website \u00b7 via*")']);
  });
  sumRows.push(['Source not filled in', '=COUNTIFS(' + col('Name') + ',"<>",' + col('Source') + ',"")']);
  const cellsOf = (rows) => rows.map((r) => ({ values: r.map((v) => (String(v).startsWith('=') ? { userEnteredValue: { formulaValue: v } } : { userEnteredValue: { stringValue: String(v) } })) }));
  reqs.push({ updateCells: { range: { sheetId: sum.sheetId, startRowIndex: 0, startColumnIndex: 0, endRowIndex: sumRows.length, endColumnIndex: 2 }, rows: cellsOf(sumRows), fields: 'userEnteredValue' } });
  reqs.push({ repeatCell: { range: { sheetId: sum.sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true, fontSize: 14 } } }, fields: 'userEnteredFormat.textFormat' } });
  reqs.push({ repeatCell: { range: { sheetId: sum.sheetId, startRowIndex: 1, endRowIndex: 2, startColumnIndex: 0, endColumnIndex: 1 }, cell: { userEnteredFormat: { textFormat: { foregroundColor: rgb('#666666') } } }, fields: 'userEnteredFormat.textFormat' } });
  reqs.push({ repeatCell: { range: { sheetId: sum.sheetId, startRowIndex: 3, endRowIndex: sumRows.length, startColumnIndex: 0, endColumnIndex: 2 }, cell: { userEnteredFormat: { textFormat: { bold: true } } }, fields: 'userEnteredFormat.textFormat' } });
  reqs.push({ repeatCell: { range: { sheetId: sum.sheetId, startRowIndex: 3, endRowIndex: sumRows.length, startColumnIndex: 1, endColumnIndex: 2 }, cell: { userEnteredFormat: { horizontalAlignment: 'RIGHT' } }, fields: 'userEnteredFormat.horizontalAlignment' } });
  reqs.push({ updateDimensionProperties: { range: { sheetId: sum.sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 260 }, fields: 'pixelSize' } });
  reqs.push({ updateDimensionProperties: { range: { sheetId: sum.sheetId, dimension: 'COLUMNS', startIndex: 1, endIndex: 2 }, properties: { pixelSize: 90 }, fields: 'pixelSize' } });
  reqs.push({ updateSheetProperties: { properties: { sheetId: sum.sheetId, tabColor: rgb('#0b1325') }, fields: 'tabColor' } });
  // How to use tab
  reqs.push({ updateCells: { range: { sheetId: how.sheetId, startRowIndex: 0, startColumnIndex: 0, endRowIndex: HOW_TO.length, endColumnIndex: 1 }, rows: cellsOf(HOW_TO.map((l) => [l])), fields: 'userEnteredValue' } });
  reqs.push({ repeatCell: { range: { sheetId: how.sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: 1 }, cell: { userEnteredFormat: { textFormat: { bold: true, fontSize: 14 } } }, fields: 'userEnteredFormat.textFormat' } });
  reqs.push({ repeatCell: { range: { sheetId: how.sheetId, startRowIndex: 2, endRowIndex: HOW_TO.length, startColumnIndex: 0, endColumnIndex: 1 }, cell: { userEnteredFormat: { wrapStrategy: 'WRAP', verticalAlignment: 'TOP' } }, fields: 'userEnteredFormat(wrapStrategy,verticalAlignment)' } });
  reqs.push({ updateDimensionProperties: { range: { sheetId: how.sheetId, dimension: 'COLUMNS', startIndex: 0, endIndex: 1 }, properties: { pixelSize: 900 }, fields: 'pixelSize' } });
  reqs.push({ updateSheetProperties: { properties: { sheetId: how.sheetId, tabColor: rgb('#999999') }, fields: 'tabColor' } });
  await g(env, id + ':batchUpdate', 'POST', { requests: reqs });
  return { ok: true };
}
