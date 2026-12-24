/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// Shared helpers for the Ace Solar preview API (Cloudflare Pages Functions + KV binding ACE).
import { robot, appendRow } from './_gsheets.js';
import { getScript } from './_script.js';
export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export const DEFAULT_SETTINGS = {
  sheetUrl: 'https://docs.google.com/spreadsheets/d/1tQCPz2uZ3DigILyc_KSJk4vQ2513mlD9HxlUOLFqkao/edit',
  sheetTab: 'Website Leads'
};

export async function getContent(env, request) {
  const saved = env.ACE ? await env.ACE.get('content', 'json') : null;
  if (saved) return saved;
  const r = await env.ASSETS.fetch(new URL('/content.json', request.url));
  return r.json();
}

export async function getSettings(env) {
  const saved = env.ACE ? await env.ACE.get('settings', 'json') : null;
  return { ...DEFAULT_SETTINGS, ...(saved || {}) };
}

// Sends one row to the chosen sheet and tab. The website's own Google robot writes it when the sheet is
// shared with the robot; otherwise the older Apps Script connection is used, so a sheet connected before
// the robot existed keeps working.
export async function sendToSheet(env, settings, row) {
  const s = await getScript(env); // connected from the dashboard
  if (s.url) env = { ACE: env.ACE, APPS_SCRIPT_URL: s.url, SHEETS_TOKEN: s.key };
  if (!s.url && await robot(env)) {
    try { await appendRow(env, settings, row); return { ok: true, via: 'robot' }; }
    catch (e) { if (!env.APPS_SCRIPT_URL) return { ok: false, error: e.message }; } // any problem: use the earlier connection
  }
  if (!env.APPS_SCRIPT_URL) return { ok: false, error: 'Sheets connection not set up yet' };
  const r = await fetch(env.APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ token: env.SHEETS_TOKEN, sheetUrl: settings.sheetUrl, tab: settings.sheetTab, row }),
    redirect: 'follow'
  });
  const text = await r.text();
  try { const j = JSON.parse(text); j.via = 'script'; return j; } catch { return { ok: false, error: 'Unexpected reply from Google' }; }
}

/* ---------- Accounts and permissions ----------
   The owner signs in as "admin" with the ADMIN_PASSCODE secret and always has every permission.
   Other people are stored in KV "users" with a PBKDF2 password hash, a role (admin or staff) and a list of permissions.
   Sessions are random tokens in KV "sess:<token>" that expire after 7 days. */
export const PERMS = ['leads', 'packages', 'projects', 'brands', 'photos', 'contact', 'sheet', 'users'];
export const OWNER = { id: 'owner', name: 'Ace Solar', username: 'admin', role: 'admin', perms: PERMS, owner: true, active: true };
const SESSION_TTL = 60 * 60 * 24 * 7;
const ITER = 100000;

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function derive(password, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return b64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITER }, key, 256));
}
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64(salt), hash: await derive(password, salt) };
}
export async function checkPassword(password, user) {
  if (!user.salt || !user.hash) return false;
  const h = await derive(password, unb64(user.salt));
  if (h.length !== user.hash.length) return false;
  let diff = 0; for (let i = 0; i < h.length; i++) diff |= h.charCodeAt(i) ^ user.hash.charCodeAt(i);
  return diff === 0;
}
export function safeEqual(a, b) {
  a = String(a || ''); b = String(b || '');
  if (!a || a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function getUsers(env) { return (await env.ACE.get('users', 'json')) || []; }
export async function saveUsers(env, users) { await env.ACE.put('users', JSON.stringify(users)); }
export const publicUser = (u) => ({ id: u.id, name: u.name, username: u.username, role: u.role, perms: u.role === 'admin' ? PERMS : u.perms, active: u.active !== false, owner: !!u.owner, createdAt: u.createdAt, updatedAt: u.updatedAt });

export async function newSession(env, uid) {
  const token = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '');
  await env.ACE.put('sess:' + token, JSON.stringify({ uid, at: Date.now() }), { expirationTtl: SESSION_TTL });
  return token;
}
export async function endSession(env, token) { if (token) await env.ACE.delete('sess:' + token); }
// The owner's own password, once changed from the dashboard (KV "owner": { salt, hash, changedAt }).
// Until then the ADMIN_PASSCODE secret applies. Deleting this key in Cloudflare brings the secret back.
export async function getOwnerPassword(env) { return env.ACE.get('owner', 'json'); }
export async function checkOwnerPassword(env, password) {
  const rec = await getOwnerPassword(env);
  return rec ? checkPassword(password, rec) : safeEqual(password, env.ADMIN_PASSCODE);
}
// One-time recovery code for "Forgot password?". Shown once; only a salted SHA-256 is stored.
// The code is random (about 79 bits), so a fast hash is enough and keeps the request light.
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const plainCode = (code) => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const codeHash = async (code, salt) => b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + plainCode(code))));
export async function setOwnerPassword(env, password) {
  const code = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => CODE_CHARS[n % CODE_CHARS.length]).join('').replace(/.{4}(?=.)/g, '$&-');
  const rsalt = b64(crypto.getRandomValues(new Uint8Array(16)));
  await env.ACE.put('owner', JSON.stringify({ ...(await hashPassword(password)), rsalt, rhash: await codeHash(code, rsalt), changedAt: Date.now() }));
  return code;
}
export async function checkRecoveryCode(env, code) {
  const rec = await getOwnerPassword(env);
  return !!(rec && rec.rhash && safeEqual(await codeHash(code, rec.rsalt), rec.rhash));
}
export const bearer = (request) => (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '').trim();

// Returns the signed-in person (with their effective permissions) or null.
export async function currentUser(request, env) {
  const token = bearer(request);
  if (!token || !env.ACE) return null;
  const sess = await env.ACE.get('sess:' + token, 'json');
  if (!sess) return null;
  if (sess.uid === 'owner') {
    const rec = await getOwnerPassword(env); // a password change signs out every older owner session
    return rec && sess.at < rec.changedAt ? null : OWNER;
  }
  const u = (await getUsers(env)).find((x) => x.id === sess.uid);
  if (!u || u.active === false) return null; // deleted or disabled accounts lose access immediately
  return publicUser(u);
}
export const can = (user, perm) => !!user && user.perms.indexOf(perm) > -1;

// Pakistan time for the Sheet and the dashboard, 12-hour clock with AM or PM, e.g. 19/12/2026, 7:54:55 PM
export function pktStamp(d = new Date()) {
  return d.toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: '2-digit', month: '2-digit', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true }).replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}
