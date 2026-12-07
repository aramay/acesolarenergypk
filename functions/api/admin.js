/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio, Islamabad
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// /api/admin: the dashboard's data API. Every request needs a signed-in session, and each part is checked against that person's permissions.
// GET returns what they may see. POST saves only the sections they may edit (contact, packages, projects) and the sheet settings.
import { json, getContent, getSettings, sendToSheet, currentUser, can } from './_lib.js';
import { withIds } from './leads.js';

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
    sheetsConnected: !!env.APPS_SCRIPT_URL
  });
}

export async function onRequestPost({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }
  const denied = (what) => json({ ok: false, error: 'Your account does not have access to ' + what + '.' }, 403);

  if (body.settings || body.test) {
    if (!can(user, 'sheet')) return denied('Google Sheets settings');
  }
  if (body.settings) {
    const s = { sheetUrl: String(body.settings.sheetUrl || '').trim(), sheetTab: String(body.settings.sheetTab || '').trim().slice(0, 60) || 'Website Leads' };
    if (!SHEET_RE.test(s.sheetUrl)) return json({ ok: false, error: 'Paste the full Google Sheet link (docs.google.com/spreadsheets/d/...)' }, 422);
    await env.ACE.put('settings', JSON.stringify(s));
  }
  if (body.content) {
    // Start from what is saved and copy over only the sections this person is allowed to edit.
    const current = await getContent(env, request), c = body.content, next = { ...current };
    const changed = (k) => JSON.stringify(c[k]) !== JSON.stringify(current[k]);
    const rules = { contact: 'contact', packages: 'packages', projects: 'projects' };
    for (const k of Object.keys(rules)) {
      if (c[k] === undefined || !changed(k)) continue;
      if (!can(user, rules[k])) continue; // sections they cannot edit always keep the saved version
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
    const r = await sendToSheet(env, settings, { 'Submitted (PKT)': new Date().toLocaleString('en-GB', { timeZone: 'Asia/Karachi' }), 'Name': 'Dashboard test row', 'WhatsApp': '-', 'Area': '-', 'Monthly bill': '-', 'Solution': '-', 'System / package': '-', 'Page': 'admin (' + user.username + ')' });
    return json({ ok: !!r.ok, error: r.error });
  }
  return json({ ok: true, settings: can(user, 'sheet') ? await getSettings(env) : null });
}
