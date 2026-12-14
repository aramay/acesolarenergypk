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
// DELETE { id } removes the enquiry (admins only). Every change is kept in the enquiry's activity history.
import { json, currentUser, can } from './_lib.js';

export const STATUSES = ['New', 'Contacted', 'Survey booked', 'Quoted', 'Won', 'Lost'];
const ACTIONS = { whatsapp: 'Opened WhatsApp', call: 'Called' };

// Older enquiries were saved without an id: give them a stable one from their time and number.
export function withIds(leads) {
  return leads.map((l) => (l.id ? l : { ...l, id: 'L' + String(l['Submitted (PKT)'] || '').replace(/\D/g, '') + String(l.WhatsApp || '').replace(/\D/g, '').slice(-4) }));
}

async function load(env) { return withIds((await env.ACE.get('leads', 'json')) || []); }

// GET: the current list of enquiries only, so the dashboard can show new ones without a page refresh.
export async function onRequestGet({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  if (!can(user, 'leads')) return json({ ok: false, error: 'Your account does not have access to enquiries.' }, 403);
  return json({ ok: true, leads: await load(env) });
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
