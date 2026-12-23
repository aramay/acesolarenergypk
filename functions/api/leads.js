/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// /api/leads: follow-up on a single enquiry from the dashboard. Needs the "leads" permission.
// GET returns the current enquiries (used to show new ones as they arrive).
// PUT { id, status?, note?, action? } changes the status, adds a team note or records a contact action (WhatsApp, call).
// POST { name, phone, source, ... } adds an enquiry by hand (a call, WhatsApp, social media message, walk-in) and sends it to the Sheet.
// DELETE { id } removes the enquiry (admins only). Every change is kept in the enquiry's activity history.
import { json, currentUser, can, getSettings, sendToSheet, pktStamp } from './_lib.js';

export const STATUSES = ['New', 'Contacted', 'Survey booked', 'Quoted', 'Won', 'Lost'];
const ACTIONS = { whatsapp: 'Opened WhatsApp', call: 'Called' };

// Older enquiries were saved without an id: give them a stable one from their time and number.
export function withIds(leads) {
  return leads.map((l) => (l.id ? l : { ...l, id: 'L' + String(l['Submitted (PKT)'] || '').replace(/\D/g, '') + String(l.WhatsApp || '').replace(/\D/g, '').slice(-4) }));
}

// Where an enquiry added by hand came from. Website enquiries get "Website" (plus "via Facebook" etc.) automatically.
export const MANUAL_SOURCES = ['Facebook', 'Instagram', 'TikTok', 'LinkedIn', 'WhatsApp', 'Phone call', 'Walk-in', 'Referral', 'Other'];
const SOLUTIONS = ['On-Grid', 'Hybrid', 'Off-Grid', 'Captive', 'BESS'];
const clean = (v, max = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

async function load(env) { return withIds((await env.ACE.get('leads', 'json')) || []); }

// GET: the current list of enquiries only, so the dashboard can show new ones without a page refresh.
export async function onRequestGet({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  if (!can(user, 'leads')) return json({ ok: false, error: 'Your account does not have access to enquiries.' }, 403);
  return json({ ok: true, leads: await load(env) });
}

// POST: add an enquiry by hand. Name, phone and source are required; everything else is optional.
export async function onRequestPost({ request, env, waitUntil }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  if (!can(user, 'leads')) return json({ ok: false, error: 'Your account does not have access to enquiries.' }, 403);
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }

  const name = clean(d.name, 80), phone = clean(d.phone, 24), digits = phone.replace(/\D/g, '');
  const src = clean(d.source, 20), where = clean(d.sourceNote, 40), sol = clean(d.solution, 20);
  const errors = {};
  if (name.length < 2) errors.name = 'Enter the customer\u2019s name.';
  if (digits.length < 7 || digits.length > 15) errors.phone = 'Enter a phone or WhatsApp number.';
  if (!MANUAL_SOURCES.includes(src)) errors.source = 'Choose where the enquiry came from.';
  if (sol && !SOLUTIONS.includes(sol)) errors.solution = 'Unknown solution';
  if (Object.keys(errors).length) return json({ ok: false, error: 'Please check the highlighted fields', errors }, 422);

  // Optional enquiry date (YYYY-MM-DD) for one that came in earlier; shown in the same Pakistan-time format as website enquiries.
  let stamp = pktStamp();
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''))) {
    const [y, m, dd] = d.date.split('-').map(Number), today = pktStamp().split(',')[0];
    const ds = String(dd).padStart(2, '0') + '/' + String(m).padStart(2, '0') + '/' + y;
    if (ds !== today && y > 2000 && m >= 1 && m <= 12 && dd >= 1 && dd <= 31) stamp = ds;
  }
  const row = {
    'Submitted (PKT)': stamp,
    'Source': src === 'Other' && where ? 'Other \u00b7 ' + where : src,
    'Name': name, 'WhatsApp': phone, 'Area': clean(d.area, 80), 'Monthly bill': clean(d.bill, 60),
    'Solution': sol, 'System / package': clean(d.size, 120),
    'Page': 'Added in dashboard',
    'Message': String(d.message == null ? '' : d.message).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 600),
    'Added by': clean(user.name || user.username, 60)
  };
  const lead = { ...row, id: 'L' + Date.now().toString(36) + crypto.randomUUID().slice(0, 6), status: 'New', manual: true,
    activity: [{ at: new Date().toISOString(), by: user.name, text: 'Enquiry added by hand (' + row.Source + ')', kind: 'added' }] };
  const leads = await load(env);
  leads.unshift(lead);
  await env.ACE.put('leads', JSON.stringify(leads.slice(0, 300)));

  const settings = await getSettings(env);
  const toSheet = sendToSheet(env, settings, { ...row, 'WhatsApp': "'" + phone }).catch(() => ({ ok: false }));
  if (waitUntil) waitUntil(toSheet); else await toSheet;
  return json({ ok: true, lead });
}

export async function onRequestPut({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  if (!can(user, 'leads')) return json({ ok: false, error: 'Your account does not have access to enquiries.' }, 403);
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }

  const leads = await load(env), lead = leads.find((l) => l.id === b.id);
  if (!lead) return json({ ok: false, error: 'This enquiry no longer exists. Refresh the page.' }, 404);
  const log = (text, kind) => { lead.activity = [{ at: new Date().toISOString(), by: user.name, text, kind }, ...(lead.activity || [])].slice(0, 50); };

  if (b.status !== undefined) {
    if (!STATUSES.includes(b.status)) return json({ ok: false, error: 'Unknown status' }, 422);
    if (b.status !== (lead.status || 'New')) { lead.status = b.status; log('Status changed to ' + b.status, 'status'); }
  }
  if (b.action) {
    if (!ACTIONS[b.action]) return json({ ok: false, error: 'Unknown action' }, 422);
    log(ACTIONS[b.action], b.action);
    // Reaching out to a new enquiry moves it to Contacted automatically.
    if ((lead.status || 'New') === 'New') { lead.status = 'Contacted'; log('Status changed to Contacted', 'status'); }
  }
  if (b.note !== undefined) {
    const note = String(b.note).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 1000);
    if (!note) return json({ ok: false, error: 'Write a note first.' }, 422);
    log(note, 'note');
  }
  await env.ACE.put('leads', JSON.stringify(leads));
  return json({ ok: true, lead });
}

export async function onRequestDelete({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  if (!can(user, 'leads') || user.role !== 'admin') return json({ ok: false, error: 'Only admins can delete enquiries.' }, 403);
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }
  const leads = await load(env), next = leads.filter((l) => l.id !== b.id);
  if (next.length === leads.length) return json({ ok: false, error: 'This enquiry no longer exists.' }, 404);
  await env.ACE.put('leads', JSON.stringify(next));
  return json({ ok: true });
}
