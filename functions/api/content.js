/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio, Islamabad
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
// GET /api/content: the site content the dashboard manages (contact details, packages, projects).
import { json, getContent } from './_lib.js';

export async function onRequestGet({ env, request }) {
  return json(await getContent(env, request));
}
