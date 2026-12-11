/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// POST /api/upload: saves one image (already resized to web size by the dashboard) and returns its address.
// The picture is stored in the site's KV storage under "img:<id>" and served by /api/img/<id>.
// Needs a signed-in person who may edit brands, projects or packages.
import { json, currentUser, can } from './_lib.js';

const MAX = 1500 * 1024; // the dashboard resizes first; anything larger is refused
const TYPES = { 'image/webp': 'webp', 'image/png': 'png', 'image/jpeg': 'jpg' };

// Check the first bytes so only real images are stored, whatever the label says.
function sniff(b) {
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  return null;
}

export async function onRequestPost({ request, env }) {
  const user = await currentUser(request, env);
  if (!user) return json({ ok: false, error: 'Please sign in again' }, 401);
  if (!(can(user, 'brands') || can(user, 'photos') || can(user, 'projects') || can(user, 'packages'))) return json({ ok: false, error: 'Your account does not have access to uploads.' }, 403);
  const buf = await request.arrayBuffer();
  if (!buf.byteLength) return json({ ok: false, error: 'No image received' }, 400);
  if (buf.byteLength > MAX) return json({ ok: false, error: 'That image is too large. Try a smaller one.' }, 413);
  const type = sniff(new Uint8Array(buf));
  if (!type || !TYPES[type]) return json({ ok: false, error: 'Please choose a PNG, JPG or WebP image.' }, 415);
  const id = crypto.randomUUID().replace(/-/g, '').slice(0, 20);
  await env.ACE.put('img:' + id, buf, { metadata: { type, by: user.username, at: Date.now() } });
  return json({ ok: true, url: '/api/img/' + id });
}
