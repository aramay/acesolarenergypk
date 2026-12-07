/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio, Islamabad
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// /api/users: team accounts (needs the "users" permission).
// GET list · POST create · PUT update (password optional) · DELETE remove. The owner account is fixed and never listed here.
import { json, PERMS, currentUser, can, getUsers, saveUsers, hashPassword, publicUser } from './_lib.js';

const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;

function clean(body, existing) {
  const name = String(body.name ?? existing?.name ?? '').trim().slice(0, 60);
  const username = String(body.username ?? existing?.username ?? '').trim().toLowerCase();
  const role = (body.role ?? existing?.role) === 'admin' ? 'admin' : 'staff';
  const perms = role === 'admin' ? PERMS.slice() : [...new Set((body.perms ?? existing?.perms ?? []).filter((p) => PERMS.includes(p) && p !== 'users'))];
  const active = body.active === undefined ? existing?.active !== false : !!body.active;
  return { name, username, role, perms, active };
}

export async function onRequest({ request, env }) {
  const me = await currentUser(request, env);
  if (!me) return json({ ok: false, error: 'Please sign in again' }, 401);
  if (!can(me, 'users')) return json({ ok: false, error: 'Your account cannot manage the team.' }, 403);

  const users = await getUsers(env);
  if (request.method === 'GET') return json({ ok: true, users: users.map(publicUser) });

  let body = {};
  try { body = await request.json(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }

  if (request.method === 'POST') {
    const u = clean(body);
    if (!u.name) return json({ ok: false, error: 'Please enter a name.' }, 422);
    if (!USERNAME_RE.test(u.username) || u.username === 'admin') return json({ ok: false, error: 'Username must be 3 to 30 characters: letters, numbers, dot, dash or underscore (not "admin").' }, 422);
    if (users.some((x) => x.username === u.username)) return json({ ok: false, error: 'That username is already taken.' }, 409);
    if (String(body.password || '').length < 8) return json({ ok: false, error: 'Password must be at least 8 characters.' }, 422);
    const now = new Date().toISOString();
    const rec = { id: crypto.randomUUID(), ...u, ...(await hashPassword(String(body.password))), createdAt: now, updatedAt: now, createdBy: me.username };
    users.push(rec); await saveUsers(env, users);
    return json({ ok: true, user: publicUser(rec) }, 201);
  }

  const i = users.findIndex((x) => x.id === body.id);
  if (i < 0) return json({ ok: false, error: 'Account not found.' }, 404);

  if (request.method === 'PUT') {
    const u = clean(body, users[i]);
    if (!u.name) return json({ ok: false, error: 'Please enter a name.' }, 422);
    if (!USERNAME_RE.test(u.username) || u.username === 'admin') return json({ ok: false, error: 'Username must be 3 to 30 characters: letters, numbers, dot, dash or underscore (not "admin").' }, 422);
    if (users.some((x, n) => n !== i && x.username === u.username)) return json({ ok: false, error: 'That username is already taken.' }, 409);
    if (users[i].id === me.id && (u.role !== 'admin' || !u.active)) return json({ ok: false, error: 'You cannot remove your own admin access.' }, 422);
    let pw = {};
    if (body.password) {
      if (String(body.password).length < 8) return json({ ok: false, error: 'Password must be at least 8 characters.' }, 422);
      pw = await hashPassword(String(body.password));
    }
    users[i] = { ...users[i], ...u, ...pw, updatedAt: new Date().toISOString() };
    await saveUsers(env, users);
    return json({ ok: true, user: publicUser(users[i]) });
  }

  if (request.method === 'DELETE') {
    if (users[i].id === me.id) return json({ ok: false, error: 'You cannot delete your own account.' }, 422);
    users.splice(i, 1); await saveUsers(env, users);
    return json({ ok: true });
  }
  return json({ ok: false, error: 'Method not allowed' }, 405);
}
