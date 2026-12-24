/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// /api/admin: the dashboard's data API. Every request needs a signed-in session, and each part is checked against that person's permissions.
// GET returns what they may see. POST saves only the sections they may edit (contact, packages, projects) and the sheet settings.
import { json, getContent, getSettings, sendToSheet, currentUser, can, pktStamp } from './_lib.js';
import { withIds } from './leads.js';
import { getScript, scriptCode, checkScript, SCRIPT_URL_RE } from './_script.js';

// Brands: keep only entries with a name and a logo that lives on this site (bundled or uploaded from the dashboard).
const LOGO_RE = /^(img\/brands\/[a-z0-9._-]+|\/api\/img\/[a-f0-9]{20})$/i;
const cleanBrands = (arr) => Array.isArray(arr)
  ? arr.slice(0, 48).map((b) => ({ id: String((b && b.id) || '').replace(/[^\w-]/g, '').slice(0, 24) || crypto.randomUUID().slice(0, 8), name: String((b && b.name) || '').trim().slice(0, 60), logo: String((b && b.logo) || '').trim() })).filter((b) => b.name && LOGO_RE.test(b.logo))
  : null;

// Site photos: a fixed set of places on the page, each pointing at a picture on this site (bundled or uploaded).
const PHOTO_KEYS = ['sol_ongrid', 'sol_hybrid', 'sol_offgrid', 'sol_captive', 'sol_bess', 'offgrid_popup'];
const PHOTO_RE = /^(img\/[a-z0-9._\/-]+|\/api\/img\/[a-f0-9]{20})$/i;
const cleanPhotos = (o) => {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
  const out = {};
  for (const k of PHOTO_KEYS) { const v = String(o[k] || '').trim(); if (PHOTO_RE.test(v) && v.indexOf('..') < 0) out[k] = v; }
  return out;
};

const SHEET_RE = /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{20,}/;

export async function onRequestGet({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  return json({
    ok: true,
    user,
    content: await getContent(env, request),
    settings: can(user, 'sheet') ? await getSettings(env) : null,
    leads: can(user, 'leads') ? withIds((await env.ACE.get('leads', 'json')) || []) : null,
    sheetsConnected: !!((await getScript(env)).url || env.APPS_SCRIPT_URL),
    scriptUrl: can(user, 'sheet') ? (await getScript(env)).url || '' : '',
    canConnect: can(user, 'sheet') && user.role === 'admin'
  });
}

export async function onRequestPost({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }
  const denied = (what) => json({ ok: false, error: 'Your account does not have access to ' + what + '.' }, 403);

  if (body.settings || body.test || body.check || body.scriptCode || body.scriptUrl) {
    if (!can(user, 'sheet')) return denied('Google Sheets settings');
  }
  if (body.settings) {
    const s = { sheetUrl: String(body.settings.sheetUrl || '').trim(), sheetTab: String(body.settings.sheetTab || '').trim().slice(0, 60) || 'Website Leads' };
    if (!SHEET_RE.test(s.sheetUrl)) return json({ ok: false, error: 'Paste the full Google Sheet link (docs.google.com/spreadsheets/d/...)' }, 422);
    await env.ACE.put('settings', JSON.stringify(s));
    const sc = await getScript(env);
    return json({ ok: true, settings: s, check: sc.url ? await checkScript(sc.url, sc.key, s.sheetUrl, s.sheetTab) : null });
  }
  if (body.scriptCode || body.scriptUrl) {
    if (user.role !== 'admin') return denied('connecting the Google Sheet (admins only)');
    if (body.scriptCode) return json({ ok: true, code: await scriptCode(env) });
    const url = String(body.scriptUrl).trim();
    if (!SCRIPT_URL_RE.test(url)) return json({ ok: false, error: 'Paste the Web app link. It starts with script.google.com and ends in /exec.' }, 422);
    await scriptCode(env); // makes sure a key exists
    const sc = await getScript(env), s = await getSettings(env);
    const r = await checkScript(url, sc.key, s.sheetUrl, s.sheetTab);
    if (!r.ok) return json(r, 422);
    await env.ACE.put('script', JSON.stringify({ key: sc.key, url }));
    return json({ ok: true });
  }
  if (body.check) {
    const sc = await getScript(env), s = await getSettings(env);
    if (!sc.url) return json({ ok: true, check: { ok: false, error: 'Not connected from the dashboard yet.' } });
    return json({ ok: true, check: await checkScript(sc.url, sc.key, s.sheetUrl, s.sheetTab) });
  }
  if (body.content) {
    // Start from what is saved and copy over only the sections this person is allowed to edit.
    const current = await getContent(env, request), c = body.content, next = { ...current };
    const changed = (k) => JSON.stringify(c[k]) !== JSON.stringify(current[k]);
    const rules = { contact: 'contact', packages: 'packages', projects: 'projects', brands: 'brands', photos: 'photos' };
    for (const k of Object.keys(rules)) {
      if (c[k] === undefined || !changed(k)) continue;
      if (!can(user, rules[k])) continue; // sections they cannot edit always keep the saved version
      if (k === 'photos') { const p = cleanPhotos(c[k]); if (!p) continue; next[k] = { ...(current.photos || {}), ...p }; continue; }
      if (k === 'brands') { const b = cleanBrands(c[k]); if (!b) continue; next[k] = b; continue; }
      next[k] = c[k];
    }
    if (!next.contact || !Array.isArray(next.contact.phones) || !next.packages || !Array.isArray(next.projects)) return json({ ok: false, error: 'Content is incomplete' }, 422);
    await env.ACE.put('content', JSON.stringify(next));
  }
  if (body.reset) {
    if (user.role !== 'admin') return denied('resetting the website content');
    await env.ACE.delete('content');
  }
  if (body.test) {
    const settings = await getSettings(env);
    const r = await sendToSheet(env, settings, { 'Submitted (PKT)': pktStamp(), 'Name': 'Dashboard test row', 'WhatsApp': '-', 'Area': '-', 'Monthly bill': '-', 'Solution': '-', 'System / package': '-', 'Calculator used': '-', 'Avg daytime load': '-', 'Avg night-time load': '-', 'Exact monthly bill': '-', 'Plant size': '-', 'Panels': '-', 'Battery': '-', 'Est. annual savings': '-', 'Payback': '-', 'Page': 'admin (' + user.username + ')' });
    return json({ ok: !!r.ok, error: r.error });
  }
  return json({ ok: true, settings: can(user, 'sheet') ? await getSettings(env) : null });
}
