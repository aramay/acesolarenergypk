/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// POST /api/auth  { action: 'login', username, password }  -> { ok, token, user }
//                 { action: 'logout' } with Bearer token     -> { ok }
//                 { action: 'password', current, password } with the owner's Bearer token -> { ok, token, recoveryCode }
//                 { action: 'reset', code, password }          -> { ok, token, recoveryCode }  (owner forgot the password)
// Failed sign-ins are limited to 10 per IP address every 15 minutes.
import { json, OWNER, getUsers, checkPassword, checkOwnerPassword, setOwnerPassword, checkRecoveryCode, currentUser, newSession, endSession, bearer, publicUser } from './_lib.js';

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }

  if (b.action === 'logout') { await endSession(env, bearer(request)); return json({ ok: true }); }
  if (b.action !== 'login' && b.action !== 'password' && b.action !== 'reset') return json({ ok: false, error: 'Unknown action' }, 400);

  const ip = request.headers.get('cf-connecting-ip') || 'unknown', failKey = 'fail:' + ip;
  const fails = +(await env.ACE.get(failKey)) || 0;
  if (fails >= 10) return json({ ok: false, error: 'Too many attempts. Please wait 15 minutes and try again.' }, 429);

  const count = () => env.ACE.put(failKey, String(fails + 1), { expirationTtl: 900 });

  if (b.action === 'password') {
    const me = await currentUser(request, env);
    if (!me) return json({ ok: false, error: 'Please sign in again.' }, 401);
    if (!me.owner) return json({ ok: false, error: 'Only the owner account can do this.' }, 403);
    const current = String(b.current || ''), next = String(b.password || '');
    // 422, not 401: a mistyped current password must not sign the owner out
    if (!(await checkOwnerPassword(env, current))) { await count(); return json({ ok: false, error: 'Your current password is not right.' }, 422); }
    if (next.length < 10 || next.length > 100) return json({ ok: false, error: 'Use at least 10 characters.' }, 422);
    if (next === current) return json({ ok: false, error: 'Choose a password you are not using now.' }, 422);
    const recoveryCode = await setOwnerPassword(env, next);
    await endSession(env, bearer(request));
    return json({ ok: true, token: await newSession(env, 'owner'), recoveryCode });
  }

  if (b.action === 'reset') {
    const next = String(b.password || '');
    if (next.length < 10 || next.length > 100) return json({ ok: false, error: 'Use at least 10 characters.' }, 422);
    if (!(await checkRecoveryCode(env, b.code))) { await count(); return json({ ok: false, error: 'That recovery code is not right.' }, 422); }
    const recoveryCode = await setOwnerPassword(env, next); // the used code stops working
    return json({ ok: true, token: await newSession(env, 'owner'), recoveryCode });
  }

  const username = String(b.username || '').trim().toLowerCase(), password = String(b.password || '');
  let user = null;
  if (username === 'admin') { if (await checkOwnerPassword(env, password)) user = OWNER; }
  else if (username && password) {
    const u = (await getUsers(env)).find((x) => x.username === username);
    if (u && u.active !== false && await checkPassword(password, u)) user = publicUser(u);
  }
  if (!user) {
    await count();
    return json({ ok: false, error: 'That username or password did not work.' }, 401);
  }
  const token = await newSession(env, user.id);
  return json({ ok: true, token, user });
}
