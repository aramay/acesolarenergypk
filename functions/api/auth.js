/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio, Islamabad
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// POST /api/auth  { action: 'login', username, password }  -> { ok, token, user }
//                 { action: 'logout' } with Bearer token     -> { ok }
// Failed sign-ins are limited to 10 per IP address every 15 minutes.
import { json, OWNER, getUsers, checkPassword, safeEqual, newSession, endSession, bearer, publicUser } from './_lib.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }

  if (b.action === 'logout') { await endSession(env, bearer(request)); return json({ ok: true }); }
  if (b.action !== 'login') return json({ ok: false, error: 'Unknown action' }, 400);

  const ip = request.headers.get('cf-connecting-ip') || 'unknown', failKey = 'fail:' + ip;
  const fails = +(await env.ACE.get(failKey)) || 0;
  if (fails >= 10) return json({ ok: false, error: 'Too many attempts. Please wait 15 minutes and try again.' }, 429);

  const username = String(b.username || '').trim().toLowerCase(), password = String(b.password || '');
  let user = null;
  if (username === 'admin' && safeEqual(password, env.ADMIN_PASSCODE)) user = OWNER;
  else if (username && password) {
    const u = (await getUsers(env)).find((x) => x.username === username);
    if (u && u.active !== false && await checkPassword(password, u)) user = publicUser(u);
  }
  if (!user) {
    await env.ACE.put(failKey, String(fails + 1), { expirationTtl: 900 });
    return json({ ok: false, error: 'That username or password did not work.' }, 401);
  }
  const token = await newSession(env, user.id);
  return json({ ok: true, token, user });
}
