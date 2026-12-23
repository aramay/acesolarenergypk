/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// POST /api/lead: validates a survey request, checks Turnstile, keeps a copy and appends it to the Google Sheet.
import { json, getSettings, sendToSheet, pktStamp } from './_lib.js';

const clean = (v, max = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export async function onRequestPost({ request, env, waitUntil }) {
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }
  // Honeypot: browsers never autofill this field (no meaningful name or label); only bots fill it.
  if (d.ace_hp_x7) return json({ ok: true });

  const name = clean(d.name, 80), phone = clean(d.phone, 20), area = clean(d.area, 80), bill = clean(d.bill, 60);
  const digits = phone.replace(/\D/g, '');
  const errors = {};
  if (name.length < 2) errors.name = 'Please enter your full name.';
  if (!/^(03\d{9}|923\d{9})$/.test(digits)) errors.phone = 'Enter a Pakistani mobile number.';
  if (!area) errors.area = 'Please choose your city.';
  if (!bill) errors.bill = 'Please choose your bill range.';
  if (Object.keys(errors).length) return json({ ok: false, error: 'Please check the form', errors }, 422);

  // Turnstile: with a real TURNSTILE_SECRET (launch) the check is required. On the preview (test keys) an enquiry is never
  // lost because the check could not load on a visitor's device (ad blockers, privacy settings); the honeypot still applies.
  const token = d['cf-turnstile-response'];
  if (env.TURNSTILE_SECRET) {
    if (!token) return json({ ok: false, error: 'Please wait a moment for the security check, then send again.' }, 400);
    const v = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token, remoteip: request.headers.get('cf-connecting-ip') || '' })
    }).then((r) => r.json()).catch(() => ({ success: false }));
    if (!v.success) return json({ ok: false, error: 'Security check failed, please try again' }, 400);
  }

  // Where the visitor came from (detected on the website, e.g. Facebook): a short name or a bare domain only.
  const via = clean(d.via, 40).replace(/[^A-Za-z0-9.\- ]/g, '');
  const row = {
    'Submitted (PKT)': pktStamp(),
    'Source': 'Website' + (via ? ' \u00b7 via ' + via : ''),
    'Name': name, 'WhatsApp': phone, 'Area': area, 'Monthly bill': bill,
    'Solution': clean(d.solution, 30), 'System / package': clean(d.size, 120),
    // Filled only when the visitor used the savings calculator and pressed "Lock in this size"
    'Calculator used': clean(d.calc_mode, 60), 'Avg daytime load': clean(d.day_load, 20), 'Avg night-time load': clean(d.night_load, 20),
    'Exact monthly bill': clean(d.bill_exact, 30), 'Plant size': clean(d.plant_kw, 20), 'Panels': clean(d.panels, 30), 'Battery': clean(d.battery, 20),
    'Est. annual savings': clean(d.savings, 40), 'Payback': clean(d.payback, 20),
    'Page': clean(d.page, 200),
    'Message': String(d.message == null ? '' : d.message).replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, 600)
,
    'Added by': 'Website form'
  };

  if (env.ACE) {
    const leads = (await env.ACE.get('leads', 'json')) || [];
    // The dashboard copy also gets an id and a follow-up status; the Sheet row stays the same.
    leads.unshift({ ...row, id: 'L' + Date.now().toString(36) + crypto.randomUUID().slice(0, 6), status: 'New', activity: [] });
    await env.ACE.put('leads', JSON.stringify(leads.slice(0, 300)));
  }
  const settings = await getSettings(env);
  // The enquiry is already safe in the dashboard copy above; Google can take a few seconds, so the row is sent in the
  // background and the visitor gets their confirmation straight away.
  // A leading apostrophe keeps the phone number as text in Google Sheets, so the first 0 is not dropped.
  const toSheet = sendToSheet(env, settings, { ...row, 'WhatsApp': "'" + phone }).catch(() => ({ ok: false }));
  if (waitUntil) { waitUntil(toSheet); return json({ ok: true }); }
  const sheet = await toSheet;
  return json({ ok: true, sheet: !!sheet.ok });
}
