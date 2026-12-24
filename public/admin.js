/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
/* Ace Solar website dashboard: overview, enquiries, packages, projects, contact details and the Google Sheet link. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var fmt = function (n) { return (+n || 0).toLocaleString('en-PK'); };
  var token = null, D = null, saved = '', dirty = false, pkgKind = 'ongrid', leadFilter = '', open = {}, USERS = [], editing = null;
  /* Theme: dark or light mode, shared with the website (the <head> script already picked one) */
  (function theme() {
    var root = document.documentElement, t0 = 0, rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function apply(t, animate) {
      if (animate && !rm) { root.classList.add('theme-anim'); clearTimeout(t0); t0 = setTimeout(function () { root.classList.remove('theme-anim'); }, 450); }
      root.setAttribute('data-theme', t);
      var light = t === 'light';
      $$('img[data-logo]').forEach(function (img) { img.src = light ? 'img/ace-logo.png' : 'img/ace-logo-light.png'; });
      $$('.theme-sw').forEach(function (sw) { sw.setAttribute('aria-checked', String(light)); sw.title = light ? 'Switch to dark mode' : 'Switch to light mode'; });
    }
    apply(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
    $$('.theme-sw').forEach(function (sw) {
      sw.addEventListener('click', function () {
        var t = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        apply(t, true);
        try { localStorage.setItem('ace-theme', t); } catch (e) {}
      });
    });
  })();
  try { token = sessionStorage.getItem('ace-tok'); } catch (x) {}
  var autoPass = /^#k=/.test(location.hash) ? decodeURIComponent(location.hash.slice(3)) : null; // owner shortcut used for screenshots
  if (autoPass) history.replaceState(null, '', location.pathname);

  // Which screen each permission unlocks. Overview is always available.
  var PERM_INFO = [
    { p: 'leads', view: 'leads', name: 'Enquiries', desc: 'See survey requests and contact customers' },
    { p: 'packages', view: 'packages', name: 'Packages and prices', desc: 'Edit packages, prices and lithium suites' },
    { p: 'projects', view: 'projects', name: 'Projects', desc: 'Add, edit and reorder projects' },
    { p: 'photos', view: 'photos', name: 'Site photos', desc: 'Change the pictures on the Solar Solutions cards' },
    { p: 'brands', view: 'brands', name: 'Brands', desc: 'Add, rename, reorder and replace brand logos' },
    { p: 'contact', view: 'contact', name: 'Contact details', desc: 'Phones, email, address and hours' },
    { p: 'sheet', view: 'sheet', name: 'Google Sheets', desc: 'Change where enquiries are saved' },
    { p: 'users', view: 'team', name: 'Team', desc: 'Manage staff accounts (admins only)' }
  ];
  var can = function (perm) { return !!(D && D.user && D.user.perms.indexOf(perm) > -1); };
  var allowed = function (view) { if (view === 'home') return true; var m = PERM_INFO.filter(function (x) { return x.view === view; })[0]; return !!m && can(m.p); };

  var KINDS = { ongrid: 'On-Grid', hybrid: 'Hybrid', storage: 'Lithium suite', offgrid: 'Off-Grid', captive: 'Captive', bess: 'BESS' };

  function call(url, method, body) {
    return fetch(url, { method: method, headers: { 'authorization': 'Bearer ' + (token || ''), 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401) { signedOut(); throw new Error('auth'); } j.status = r.status; return j; }); });
  }
  function api(method, body) { return call('/api/admin', method, body); }
  function signedOut() { token = null; try { sessionStorage.removeItem('ace-tok'); } catch (x) {} $('#app').hidden = true; $('#login').hidden = false; }
  var toastT = null;
  function toast(msg, bad) {
    var t = $('#toast'); t.innerHTML = '<span class="ms">' + (bad ? 'error' : 'check_circle') + '</span>' + esc(msg);
    t.classList.toggle('bad', !!bad); t.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { t.hidden = true; }, 3200);
  }

  /* ---------- Sign in ---------- */
  function signIn(username, password) {
    var e = $('#loginErr'); e.hidden = true;
    return fetch('/api/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'login', username: username, password: password }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) { e.textContent = j.error || 'That username or password did not work.'; e.hidden = false; return; }
        token = j.token; try { sessionStorage.setItem('ace-tok', token); } catch (x) {}
        $('#pass').value = ''; load();
      }).catch(function () { e.textContent = 'Could not reach the server. Check your connection.'; e.hidden = false; });
  }
  $('#loginForm').addEventListener('submit', function (e) { e.preventDefault(); signIn($('#user').value.trim(), $('#pass').value); });
  $('#eye').addEventListener('click', function () { var i = $('#pass'); i.type = i.type === 'password' ? 'text' : 'password'; this.firstChild.textContent = i.type === 'password' ? 'visibility' : 'visibility_off'; });
  /* ---------- Recovery code and forgotten password ---------- */
  var afterCode = null;
  function loginCard(id) { ['loginForm', 'resetForm', 'codeCard'].forEach(function (c) { document.getElementById(c).hidden = c !== id; }); }
  function showCode(code, done) {
    afterCode = done; $('#codeText').textContent = code;
    $('#app').hidden = true; $('#login').hidden = false; loginCard('codeCard'); window.scrollTo(0, 0);
  }
  $('#codeDone').addEventListener('click', function () { var done = afterCode; afterCode = null; $('#codeText').textContent = ''; loginCard('loginForm'); if (done) done(); });
  $('#codeCopy').addEventListener('click', function () {
    var b = this;
    navigator.clipboard.writeText($('#codeText').textContent).then(function () { b.lastChild.textContent = 'Copied'; }, function () { b.lastChild.textContent = 'Select the code and copy it'; });
  });
  $('#forgot').addEventListener('click', function () { $('#rcErr').hidden = true; $('#rcCode').value = $('#rcNew').value = $('#rcAgain').value = ''; loginCard('resetForm'); $('#rcCode').focus(); });
  $('#rcBack').addEventListener('click', function () { loginCard('loginForm'); });
  $('#resetForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('#rcErr'), next = $('#rcNew').value, btn = $('#rcSave');
    function say(m) { err.textContent = m; err.hidden = false; }
    err.hidden = true;
    if (next.length < 10) return say('Use at least 10 characters.');
    if (next !== $('#rcAgain').value) return say('The two new passwords do not match.');
    btn.disabled = true;
    fetch('/api/auth', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ action: 'reset', code: $('#rcCode').value, password: next }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        if (!j.ok) return say(j.error || 'Could not reset the password.');
        token = j.token; try { sessionStorage.setItem('ace-tok', token); } catch (x) {}
        $('#rcCode').value = $('#rcNew').value = $('#rcAgain').value = '';
        showCode(j.recoveryCode, load);
      }).catch(function () { say('Could not reach the server. Check your connection.'); }).then(function () { btn.disabled = false; });
  });
  function logout() {
    if (dirty && !confirm('You have unsaved changes. Sign out anyway?')) return;
    var t = token; dirty = false;
    fetch('/api/auth', { method: 'POST', headers: { 'authorization': 'Bearer ' + t, 'content-type': 'application/json' }, body: '{"action":"logout"}' }).catch(function () {}).then(function () { signedOut(); location.hash = ''; location.reload(); });
  }
  $('#logout').addEventListener('click', logout); $('#logout2').addEventListener('click', logout);
  function load() {
    api('GET').then(function (j) {
      if (!j.ok) { signedOut(); return; }
      D = j; saved = JSON.stringify(D.content); setDirty(false);
      $('#login').hidden = true; $('#app').hidden = false;
      // Hide every screen this person has no permission for
      $$('.tabs button').forEach(function (b) { b.hidden = !allowed(b.dataset.v); });
      $$('[data-go]').forEach(function (b) { b.hidden = !allowed(b.dataset.go); });
      var u = D.user, ini = u.name.split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase();
      $('#me').innerHTML = '<span class="av">' + esc(ini) + '</span><div><b>' + esc(u.name) + '</b><span>' + (u.owner ? 'Owner' : u.role === 'admin' ? 'Admin' : 'Staff') + '</span></div>';
      renderAll(); if (can('users')) loadUsers();
      show(location.hash.slice(1) || 'home');
      startLive(); setupBackup();
    }).catch(function () {});
  }


  /* ---------- New enquiries appear on their own (checked every 30 seconds while this page is open) ---------- */
  var liveT = null, liveBusy = false, tick = 0, unseen = 0, baseTitle = document.title;
  function soundOn() { try { return localStorage.getItem('ace-alert') !== 'off'; } catch (e) { return true; } }
  function paintAlert() { var b = $('#alertBtn'), on = soundOn(); if (!b) return; b.setAttribute('aria-pressed', String(on)); var t = 'Alert sound for new enquiries: ' + (on ? 'on' : 'off'); b.setAttribute('aria-label', t); b.title = t; b.firstChild.textContent = on ? 'notifications_active' : 'notifications_off'; }
  function beep() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      var c = new AC(), t = c.currentTime;
      [880, 1175].forEach(function (f, i) { var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(c.destination); g.gain.setValueAtTime(0.0001, t + i * 0.16); g.gain.exponentialRampToValueAtTime(0.18, t + i * 0.16 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.15); o.start(t + i * 0.16); o.stop(t + i * 0.16 + 0.16); });
      setTimeout(function () { try { c.close(); } catch (e) {} }, 700);
    } catch (e) {}
  }
  function clearUnseen() { if (!unseen) return; unseen = 0; document.title = baseTitle; }
  function alertNew(n) {
    if (soundOn()) beep();
    if (document.hidden || !document.hasFocus()) { unseen += n; document.title = '(' + unseen + ') New enquiry | ' + baseTitle; }
  }
  function pollLeads() {
    if (liveBusy || !token || !can('leads') || $('#app').hidden) return;
    liveBusy = true;
    call('/api/leads', 'GET').then(function (j) {
      liveBusy = false;
      if (!j.ok || !j.leads) return;
      var had = leads().map(function (l) { return l.id; }), fresh = j.leads.filter(function (l) { return had.indexOf(l.id) < 0; });
      if (JSON.stringify(j.leads) === JSON.stringify(leads())) return;
      D.leads = j.leads; renderLeads(); renderHome();
      if (fresh.length) { toast(fresh.length === 1 ? 'New enquiry from ' + (fresh[0].Name || 'a visitor') + (fresh[0].Area ? ' in ' + fresh[0].Area : '') + '.' : fresh.length + ' new enquiries have arrived.'); alertNew(fresh.length); }
    }).catch(function () { liveBusy = false; });
  }
  function startLive() {
    if (liveT) return;
    paintAlert();
    liveT = setInterval(function () { tick++; if (document.hidden && tick % 2) return; pollLeads(); }, 30000); // a hidden tab is checked every minute
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { pollLeads(); clearUnseen(); } });
    window.addEventListener('focus', clearUnseen);
    var ab = $('#alertBtn'); if (ab) ab.addEventListener('click', function () { var on = !soundOn(); try { localStorage.setItem('ace-alert', on ? 'on' : 'off'); } catch (e) {} paintAlert(); if (on) beep(); toast(on ? 'Alert sound is on.' : 'Alert sound is off.'); });
  }

  /* ---------- Save a copy of the website content (admins and the owner) ---------- */
  function setupBackup() {
    var b = $('#qBackup'); if (!b || !D || !D.user) return;
    b.hidden = !(D.user.owner || D.user.role === 'admin');
    if (b._on) return; b._on = true;
    b.addEventListener('click', function () {
      var d = new Date(), pad = function (n) { return String(n).padStart(2, '0'); }, stamp = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
      var out = { copyOf: 'Ace Solar Energy website content', savedOn: d.toISOString(), note: 'Packages, projects, brands, contact details and testimonials as saved in the dashboard. Photos stay on the website and are linked here by address; enquiries are kept in the Enquiries screen and your Google Sheet.', content: D.content };
      var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }), a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'ace-solar-website-content-' + stamp + '.json'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      toast('A copy of your website content was downloaded.');
    });
  }

  /* ---------- Navigation ---------- */
  function show(v) {
    if (!$('[data-view="' + v + '"]') || !allowed(v)) v = 'home';
    $$('.tabs button').forEach(function (b) { if (b.dataset.v === v) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $$('.view').forEach(function (s) { s.hidden = s.dataset.view !== v; });
    history.replaceState(null, '', '#' + v); window.scrollTo(0, 0);
  }
  $('.tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) show(b.dataset.v); });
  document.addEventListener('click', function (e) { var g = e.target.closest('[data-go]'); if (g) show(g.dataset.go); });

  function renderAll() { renderHome(); if (can('leads')) renderLeads(); if (can('sheet')) renderSheet(); if (can('contact')) renderContact(); if (can('packages')) renderPkgs(); if (can('projects')) renderProjects(); if (can('brands')) renderBrands(); if (can('photos')) renderPhotos(); }

  /* ---------- Overview ---------- */
  function leads() { return (D && D.leads) || []; }
  function isToday(l) { return String(l['Submitted (PKT)']).indexOf(new Date().toLocaleDateString('en-GB', { timeZone: 'Asia/Karachi' })) === 0; }
  function renderHome() {
    var L = leads(), today = L.filter(isToday).length, h = new Date().getHours();
    $('#hello').textContent = (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening') + ', Ace Solar';
    var P = D.content.packages, nPk = ['ongrid', 'hybrid', 'storage', 'offgrid', 'captive', 'bess'].reduce(function (a, k) { return a + (P[k] || []).length; }, 0);
    $('#homeStats').innerHTML =
      (can('leads') ? '<div class="stat"><small><span class="ms">today</span>Enquiries today</small><b>' + today + '</b></div><div class="stat"><small><span class="ms">inbox</span>All enquiries</small><b>' + L.length + '</b></div>' : '') +
      '<div class="stat"><small><span class="ms">sell</span>Packages live</small><b>' + nPk + '</b></div>' +
      '<div class="stat"><small><span class="ms">photo_library</span>Projects shown</small><b>' + D.content.projects.length + '</b></div>' +
      (can('sheet') ? '<div class="stat ' + (D.sheetsConnected ? 'ok' : 'warn') + '"><small><span class="ms">table_view</span>Google Sheet</small><b>' + (D.sheetsConnected ? 'Connected' : 'Not connected') + '</b></div>' : '');
    $('#homeLeads').closest('.card').hidden = !can('leads');
    $('#homeLeads').innerHTML = L.length ? '<div class="mini">' + L.slice(0, 5).map(function (l) {
      return '<div class="mini-row" data-lead="' + esc(l.id) + '" role="button" tabindex="0"><div><b>' + esc(l.Name) + '</b><span>' + [esc(srcOf(l))].concat(l.Area ? [esc(l.Area)] : [], l.Solution ? [esc(l.Solution)] : []).join(' &middot; ') + '</span></div><div class="r"><b>' + esc(l.WhatsApp) + '</b><span>' + esc(String(l['Submitted (PKT)']).split(',')[0]) + '</span></div></div>';
    }).join('') + '</div>' : '<div class="empty"><span class="ms">inbox</span>No enquiries yet. New survey requests will appear here.</div>';
    if (D.settings) $('#quickSheet').textContent = D.sheetsConnected ? 'Connected: ' + D.settings.sheetTab : 'Not connected yet';
    var b = $('#navLeads'); b.textContent = today; b.hidden = !today;
  }

  /* ---------- Enquiries ---------- */
  function waLink(phone) { var d = String(phone).replace(/\D/g, ''); if (d.indexOf('0') === 0) d = '92' + d.slice(1); return 'https://wa.me/' + d; }
  var STATUSES = ['New', 'Contacted', 'Survey booked', 'Quoted', 'Won', 'Lost'], statusFilter = '', cardId = null, cardList = [];
  function stOf(l) { return l.status || 'New'; }
  function stCls(s) { return 's-' + s.toLowerCase().replace(/\s+/g, '-'); }
  function stPill(s) { return '<span class="st ' + stCls(s) + '">' + esc(s) + '</span>'; }
  // Where an enquiry came from. Website enquiries say "Website" or "Website \u00b7 via Facebook"; older ones have no Source and count as Website.
  var SOURCES = [['Website', 'language'], ['Facebook', 'thumb_up'], ['Instagram', 'photo_camera'], ['TikTok', 'music_note'], ['LinkedIn', 'work'], ['WhatsApp', 'chat'], ['Phone call', 'call'], ['Walk-in', 'storefront'], ['Referral', 'group'], ['Other', 'more_horiz']];
  var MANUAL = SOURCES.slice(1), srcFilter = '';
  function srcOf(l) { return String((l && l.Source) || 'Website'); }
  function srcBase(l) { return srcOf(l).split(' \u00b7 ')[0]; }
  function srcVia(l) { var m = srcOf(l).match(/ \u00b7 via (.+)$/); return m ? m[1] : ''; }
  function srcSlug(s) { return 'src-' + String(s).toLowerCase().replace(/[^a-z]+/g, ''); }
  function srcIcon(s) { var x = SOURCES.filter(function (p) { return p[0] === s; })[0]; return x ? x[1] : 'more_horiz'; }
  function srcBadge(l) {
    var b = srcBase(l), v = srcVia(l), note = b === 'Other' ? srcOf(l).split(' \u00b7 ')[1] : '';
    return '<span class="src ' + srcSlug(b) + '" title="Came from: ' + esc(srcOf(l)) + '"><span class="ms">' + srcIcon(b) + '</span>' + esc(note ? 'Other: ' + note : b) + (v ? '<span class="src-v">&middot; via ' + esc(v) + '</span>' : '') + '</span>';
  }
  // A platform filter (e.g. Facebook) also shows website visitors who came from that platform.
  function srcMatch(l, f) { return !f || srcBase(l) === f || srcVia(l) === f; }
  function telOf(phone) { return 'tel:' + String(phone).replace(/[^\d+]/g, ''); }
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0]; }
  // A ready-to-send WhatsApp greeting, so the team can reply in one tap and edit it before sending.
  // Fields the website savings calculator adds to an enquiry (empty on older or non-calculator enquiries)
  var CALC_F = [['Calculator used', 'calculate'], ['Plant size', 'solar_power'], ['Panels', 'grid_view'], ['Battery', 'battery_charging_full'], ['Avg daytime load', 'wb_sunny'], ['Avg night-time load', 'dark_mode'], ['Exact monthly bill', 'receipt_long'], ['Est. annual savings', 'savings'], ['Payback', 'hourglass_bottom']];
  function hasCalc(l) { return !!(l && l['Plant size']); }
  function waGreeting(l) {
    var what = hasCalc(l) ? ' for your ' + l['Plant size'] + (l.Solution ? ' ' + l.Solution : '') + ' system' : l.Solution ? ' for a ' + l.Solution + ' system' : '';
    return 'Assalam o Alaikum ' + firstName(l.Name) + ', this is Ace Solar Energy. Thank you for requesting a free engineer survey' + what + (l.Area ? ' in ' + l.Area : '') + '. When would be a good time for our engineer to visit?';
  }
  function filteredLeads() {
    var q = ($('#leadSearch').value || '').toLowerCase();
    return leads().filter(function (l) {
      if (leadFilter === 'calc' ? !hasCalc(l) : leadFilter && l.Solution !== leadFilter) return false;
      if (statusFilter && stOf(l) !== statusFilter) return false;
      if (!srcMatch(l, srcFilter)) return false;
      return !q || [l.Name, l.WhatsApp, l.Area, srcOf(l), l['Added by'], l.Message, l['System / package']].concat(CALC_F.map(function (f) { return l[f[0]]; })).join(' ').toLowerCase().indexOf(q) > -1;
    });
  }
  function renderLeads() {
    var all = leads(), L = filteredLeads();
    $('#statusFilter').innerHTML = ['All'].concat(STATUSES).map(function (s) {
      var v = s === 'All' ? '' : s, n = v ? all.filter(function (l) { return stOf(l) === v; }).length : all.length;
      return '<button type="button" data-s="' + esc(v) + '" class="' + (v === statusFilter ? 'on' : '') + '">' + esc(s) + '<i>' + n + '</i></button>';
    }).join('');
    $('#srcFilter').innerHTML = '<span class="chips-l">Came from</span>' + [['', 'All sources']].concat(SOURCES).map(function (p) {
      var v = p[1] && p[0] !== '' ? p[0] : '', n = all.filter(function (l) { return srcMatch(l, v); }).length;
      if (v && !n && v !== srcFilter) return '';
      var tip = v && v !== 'Website' && v !== 'Phone call' && v !== 'Walk-in' && v !== 'Referral' && v !== 'Other' ? ' title="Messages from ' + esc(v) + ' and website visitors who came from ' + esc(v) + '"' : '';
      return '<button type="button" data-src="' + esc(v) + '"' + tip + ' class="' + (v === srcFilter ? 'on' : '') + '">' + (v ? '<span class="dot ' + srcSlug(v) + '"></span>' : '') + esc(v || 'All sources') + '<i>' + n + '</i></button>';
    }).join('');
    $('#leadList').innerHTML = L.length ? L.map(function (l) {
      return '<div class="lead" data-lead="' + esc(l.id) + '" role="button" tabindex="0" aria-label="Open enquiry from ' + esc(l.Name) + '"><div><div class="who-l"><b>' + esc(l.Name) + '</b>' + stPill(stOf(l)) + '</div><div class="src-l">' + srcBadge(l) + '</div><span>' + esc(l['Submitted (PKT)']) + '</span>' + (l.Message ? '<p class="lead-msg"><span class="ms">chat_bubble</span>' + esc(l.Message) + '</p>' : '') + '</div>' +
        '<div class="hide-s"><b>' + esc(l.Area) + '</b><span>' + esc(l['Monthly bill']) + '</span></div>' +
        '<div class="hide-s"><span class="pill">' + esc(l.Solution) + '</span>' + (hasCalc(l) ? ' <span class="pill calc">Calculator</span>' : '') + '<br><span>' + esc(l['System / package']) + '</span></div>' +
        '<div class="lead-acts"><a class="icon-btn wa" data-act="whatsapp" href="' + waLink(l.WhatsApp) + '?text=' + encodeURIComponent(waGreeting(l)) + '" target="_blank" rel="noopener" aria-label="WhatsApp ' + esc(l.Name) + '"><span class="ms">chat</span></a><a class="icon-btn" data-act="call" href="' + telOf(l.WhatsApp) + '" aria-label="Call ' + esc(l.Name) + '"><span class="ms">call</span></a></div></div>';
    }).join('') : '<div class="empty"><span class="ms">' + (all.length ? 'search_off' : 'inbox') + '</span>' + (all.length ? 'No enquiries match your search.' : 'No enquiries yet. When someone books a survey, it appears here and in your Google Sheet.') + '</div>';
  }
  $('#leadSearch').addEventListener('input', renderLeads);
  $('#statusFilter').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; statusFilter = b.dataset.s; renderLeads(); });

  /* ---------- Enquiry card: every detail, follow-up status, contact actions and team notes ---------- */
  function leadById(id) { return leads().filter(function (l) { return l.id === id; })[0]; }
  function when(iso) { var d = new Date(iso); return d.toLocaleString('en-GB', { timeZone: 'Asia/Karachi', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true }); }
  function cell(icon, label, val, cls) { return '<div class="lc-cell ' + (cls || '') + '"><small><span class="ms">' + icon + '</span>' + label + '</small>' + (val || '<b>Not given</b>') + '</div>'; }
  function detailsText(l) {
    return ['Name: ' + l.Name, 'Came from: ' + srcOf(l), 'WhatsApp: ' + l.WhatsApp, 'City: ' + l.Area, 'Monthly bill: ' + l['Monthly bill'], 'Solution: ' + (l.Solution || '-'),
      'System / package: ' + (l['System / package'] || '-')].concat(hasCalc(l) ? CALC_F.map(function (f) { return f[0] + ': ' + (l[f[0]] || '-'); }) : [])
      .concat(['Received: ' + l['Submitted (PKT)'], 'Status: ' + stOf(l)], l['Added by'] && l['Added by'] !== 'Website form' ? ['Added by: ' + l['Added by']] : []).concat(l.Message ? ['Message: ' + l.Message] : []).join('\n');
  }
  function openLead(id, list) {
    var l = leadById(id); if (!l) return;
    cardId = id; if (list) cardList = list;
    var i = cardList.indexOf(id);
    $('#lcAv').textContent = initials(l.Name || '?');
    $('#lcName').textContent = l.Name;
    $('#lcWhen').textContent = 'Received ' + l['Submitted (PKT)'] + ' (PKT)';
    $('#lcPrev').disabled = i <= 0; $('#lcNext').disabled = i < 0 || i >= cardList.length - 1;
    $('#lcStatus').innerHTML = STATUSES.map(function (s) { var on = stOf(l) === s; return '<button type="button" role="radio" aria-checked="' + on + '" data-st="' + esc(s) + '" class="' + (on ? 'st ' + stCls(s) : '') + '">' + esc(s) + '</button>'; }).join('');
    $('#lcWa').href = waLink(l.WhatsApp) + '?text=' + encodeURIComponent(waGreeting(l));
    $('#lcCall').href = telOf(l.WhatsApp);
    $('#lcMap').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(l.Area || '');
    $('#lcMap').hidden = !l.Area;
    var page = String(l.Page || ''), path = page.replace(/^https?:\/\/[^/]+/, '').split('#')[0].split('?')[0] || '/', sec = (page.split('#')[1] || '').replace(/[-_]/g, ' ');
    var pageShort = (path === '/' ? 'Home page' : path.replace(/^\/|\.html$/g, '').replace(/[-_/]/g, ' ')) + (sec ? ', ' + sec + ' section' : '');
    $('#lcInfo').innerHTML =
      cell(srcIcon(srcBase(l)), 'Came from', '<div class="src-l">' + srcBadge(l) + '</div>' + (l['Added by'] && l['Added by'] !== 'Website form' ? '<span class="lc-by">Added by ' + esc(l['Added by']) + '</span>' : ''), 'lc-full') +
      cell('call', 'WhatsApp / phone', '<b>' + esc(l.WhatsApp) + '</b>') +
      cell('location_on', 'City', l.Area ? '<b>' + esc(l.Area) + '</b>' : '') +
      cell('solar_power', 'Solution', l.Solution ? '<b>' + esc(l.Solution) + '</b>' : '') +
      cell('bolt', 'System / package', l['System / package'] ? '<b>' + esc(l['System / package']) + '</b>' : '') +
      cell('receipt_long', 'Monthly electricity bill', l['Monthly bill'] ? '<b>' + esc(l['Monthly bill']) + '</b>' : '') +
      (l.manual ? '' : cell('language', 'Sent from page', /^https?:\/\//.test(page) ? '<a href="' + esc(page) + '" target="_blank" rel="noopener">' + esc(pageShort) + '</a>' : (page ? '<b>' + esc(page) + '</b>' : ''))) +
      (hasCalc(l) ? '<div class="lc-sub"><span class="ms">calculate</span>System the visitor built in the website calculator</div>' +
        CALC_F.map(function (f) { return cell(f[1], f[0] === 'Calculator used' ? 'Calculator' : f[0], l[f[0]] ? '<b>' + esc(l[f[0]]) + '</b>' : '', f[0] === 'Calculator used' ? 'lc-full' : ''); }).join('') : '');
    $('#lcMsgWrap').hidden = !l.Message; $('#lcMsg').textContent = l.Message || '';
    var A = (l.activity || []).filter(function (a) { return a.kind !== 'added'; }), added = (l.activity || []).filter(function (a) { return a.kind === 'added'; })[0], ICON = { note: 'sticky_note_2', status: 'flag', whatsapp: 'chat', call: 'call' };
    $('#lcAct').innerHTML = A.map(function (a) { return '<li class="k-' + esc(a.kind) + '"><span class="ic"><span class="ms">' + (ICON[a.kind] || 'history') + '</span></span><div><p>' + esc(a.text) + '</p><span>' + esc(a.by) + ' &middot; ' + esc(when(a.at)) + '</span></div></li>'; }).join('') +
      (l.manual ? '<li><span class="ic"><span class="ms">person_add</span></span><div><p>Added by hand from ' + esc(srcOf(l)) + '</p><span>' + esc(l['Added by'] || (added && added.by) || '') + (added ? ' &middot; ' + esc(when(added.at)) : '') + '</span></div></li>'
        : '<li><span class="ic"><span class="ms">inbox</span></span><div><p>Survey request received from the website' + (srcVia(l) ? ' (visitor came from ' + esc(srcVia(l)) + ')' : '') + '</p><span>' + esc(l['Submitted (PKT)']) + '</span></div></li>');
    $('#lcDel').hidden = D.user.role !== 'admin';
    var back = $('#leadCard'); if (back.hidden) { back.hidden = false; document.body.style.overflow = 'hidden'; $('#lcClose').focus(); }
    $('.lc-body').scrollTop = 0;
  }
  function closeLead() { $('#leadCard').hidden = true; document.body.style.overflow = ''; cardId = null; $('#lcNote').value = ''; }
  function updateLead(body, okMsg) {
    body.id = cardId;
    return call('/api/leads', 'PUT', body).then(function (j) {
      if (!j.ok) { toast(j.error || 'Could not save.', true); return false; }
      var L = leads(), i = L.map(function (x) { return x.id; }).indexOf(j.lead.id); if (i > -1) L[i] = j.lead;
      renderLeads(); renderHome(); if (cardId === j.lead.id) openLead(j.lead.id);
      if (okMsg) toast(okMsg); return true;
    }).catch(function () { toast('Could not save. Check your connection.', true); return false; });
  }
  function rowOpen(e) {
    var r = e.target.closest('[data-lead]'); if (!r) return;
    var act = e.target.closest('[data-act]');
    if (act) { var id = r.dataset.lead, prev = cardId; cardId = id; updateLead({ action: act.dataset.act }); cardId = prev; return; }
    if (e.type === 'keydown' && e.key !== 'Enter' && e.key !== ' ') return;
    if (e.type === 'keydown') e.preventDefault();
    var list = r.closest('#homeLeads') ? leads().slice(0, 5) : filteredLeads();
    openLead(r.dataset.lead, list.map(function (l) { return l.id; }));
  }
  ['#leadList', '#homeLeads'].forEach(function (s) { $(s).addEventListener('click', rowOpen); $(s).addEventListener('keydown', rowOpen); });
  $('#lcClose').addEventListener('click', closeLead); $('#lcDone').addEventListener('click', closeLead);
  $('#leadCard').addEventListener('click', function (e) { if (e.target === this) closeLead(); });
  document.addEventListener('keydown', function (e) {
    if ($('#leadCard').hidden) return;
    if (e.key === 'Escape') closeLead();
    if (e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft' && !$('#lcPrev').disabled) $('#lcPrev').click();
    if (e.key === 'ArrowRight' && !$('#lcNext').disabled) $('#lcNext').click();
  });
  $('#lcPrev').addEventListener('click', function () { openLead(cardList[cardList.indexOf(cardId) - 1]); });
  $('#lcNext').addEventListener('click', function () { openLead(cardList[cardList.indexOf(cardId) + 1]); });
  $('#lcStatus').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (b && b.getAttribute('aria-checked') !== 'true') updateLead({ status: b.dataset.st }, 'Status set to ' + b.dataset.st + '.'); });
  $('#lcWa').addEventListener('click', function () { updateLead({ action: 'whatsapp' }); });
  $('#lcCall').addEventListener('click', function () { updateLead({ action: 'call' }); });
  function copy(text, msg) {
    var done = function () { toast(msg); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, function () { prompt('Copy this:', text); });
    else prompt('Copy this:', text);
  }
  $('#lcCopyNum').addEventListener('click', function () { copy(leadById(cardId).WhatsApp, 'Number copied.'); });
  $('#lcCopyAll').addEventListener('click', function () { copy(detailsText(leadById(cardId)), 'Enquiry details copied.'); });
  $('#lcAddNote').addEventListener('click', function () {
    var t = $('#lcNote'), b = this; if (!t.value.trim()) { t.focus(); return; }
    b.disabled = true; updateLead({ note: t.value }, 'Note added.').then(function (ok) { if (ok) t.value = ''; b.disabled = false; });
  });
  $('#lcDel').addEventListener('click', function () {
    var l = leadById(cardId); if (!l || !confirm('Delete the enquiry from ' + l.Name + '? It stays in your Google Sheet, but is removed from this dashboard.')) return;
    call('/api/leads', 'DELETE', { id: l.id }).then(function (j) {
      if (!j.ok) return toast(j.error || 'Could not delete.', true);
      D.leads = leads().filter(function (x) { return x.id !== l.id; }); closeLead(); renderLeads(); renderHome(); toast('Enquiry deleted.');
    }).catch(function () {});
  });
  $('#srcFilter').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; srcFilter = b.dataset.src; renderLeads(); });

  /* ---------- Add an enquiry by hand (phone, WhatsApp, social media, walk-in) ---------- */
  var alSrc = '', alSolV = '', alBusy = false;
  function alErr(errors) {
    $$('#addLeadEd .al-err').forEach(function (p) { var m = errors && errors[p.dataset.for]; p.hidden = !m; p.textContent = m || ''; var f = p.closest('.field'); if (f) f.classList.toggle('bad', !!m); });
  }
  function paintSrc() {
    $('#alSource').innerHTML = MANUAL.map(function (p) { var on = p[0] === alSrc; return '<button type="button" role="radio" aria-checked="' + on + '" data-v="' + esc(p[0]) + '" class="src-opt ' + srcSlug(p[0]) + (on ? ' on' : '') + '"><span class="ms">' + p[1] + '</span>' + esc(p[0]) + '</button>'; }).join('');
    $('#alWhereWrap').hidden = alSrc !== 'Other';
  }
  function openAddLead() {
    alSrc = ''; alSolV = ''; alErr(null); paintSrc();
    ['#alName', '#alPhone', '#alArea', '#alSize', '#alMsg', '#alWhere'].forEach(function (s) { $(s).value = ''; });
    $('#alBill').value = '';
    var now = new Date(Date.now() + 5 * 3600000); $('#alDate').value = now.toISOString().slice(0, 10); $('#alDate').max = $('#alDate').value;
    $$('#alSol button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === ''); b.setAttribute('aria-checked', String(b.dataset.v === '')); });
    $('#addLeadEd').hidden = false; document.body.style.overflow = 'hidden'; $('#addLeadEd .lc-body').scrollTop = 0;
    var first = $('#alSource button'); if (first) first.focus();
  }
  function closeAddLead() { $('#addLeadEd').hidden = true; document.body.style.overflow = ''; var b = $('#addLead'); if (b) b.focus(); }
  $('#addLead').addEventListener('click', openAddLead);
  $('#alClose').addEventListener('click', closeAddLead); $('#alCancel').addEventListener('click', closeAddLead);
  $('#addLeadEd').addEventListener('click', function (e) { if (e.target === this) closeAddLead(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#addLeadEd').hidden) closeAddLead(); });
  $('#alSource').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; alSrc = b.dataset.v; paintSrc(); var p = $('#addLeadEd .al-err[data-for=source]'); p.hidden = true; if (alSrc === 'Other') $('#alWhere').focus(); });
  $('#alSol').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; alSolV = b.dataset.v; $$('#alSol button').forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', String(x === b)); }); });
  $('#alSave').addEventListener('click', function () {
    if (alBusy) return;
    var body = { source: alSrc, sourceNote: $('#alWhere').value, name: $('#alName').value, phone: $('#alPhone').value, area: $('#alArea').value, bill: $('#alBill').value, solution: alSolV, size: $('#alSize').value, date: $('#alDate').value, message: $('#alMsg').value };
    var errs = {};
    if (!body.source) errs.source = 'Choose where the enquiry came from.';
    if (body.name.trim().length < 2) errs.name = 'Enter the customer\u2019s name.';
    var dg = body.phone.replace(/\D/g, ''); if (dg.length < 7 || dg.length > 15) errs.phone = 'Enter a phone or WhatsApp number.';
    if (Object.keys(errs).length) { alErr(errs); var k = errs.source ? '#alSource button' : errs.name ? '#alName' : '#alPhone'; $(k).focus(); return; }
    alBusy = true; var btn = this; btn.disabled = true;
    call('/api/leads', 'POST', body).then(function (j) {
      alBusy = false; btn.disabled = false;
      if (!j.ok) { alErr(j.errors || null); toast(j.error || 'Could not save.', true); return; }
      D.leads = [j.lead].concat(leads()); closeAddLead(); renderLeads(); renderHome();
      toast('Enquiry from ' + j.lead.Name + ' added. It is also on its way to your Google Sheet.');
    }).catch(function () { alBusy = false; btn.disabled = false; toast('Could not save. Check your connection.', true); });
  });
  $('#leadFilter').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; leadFilter = b.dataset.f; $$('#leadFilter button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderLeads(); });

  /* ---------- Google Sheet ---------- */
  function renderSheet() {
    $('#sheetUrl').value = D.settings.sheetUrl; $('#sheetTab').value = D.settings.sheetTab; $('#openSheet').href = D.settings.sheetUrl;
    var s = $('#sheetStatus'); s.textContent = D.sheetsConnected ? 'Connected' : 'Not connected'; s.classList.toggle('off', !D.sheetsConnected);
    $('#checkSheet').hidden = !D.scriptUrl;
    $('#connectGuide').hidden = !D.canConnect; $('#connectAdminOnly').hidden = !!D.canConnect;
    $('#connectGuide').open = !D.sheetsConnected;
    $('#connectSummary').textContent = D.sheetsConnected ? 'Connect again (only if the Google account changes)' : 'Setup steps';
    showCheck(null);
  }
  function showCheck(c) {
    var p = $('#sheetState'), ok = c ? c.ok : D.sheetsConnected;
    p.className = 'robot-state ' + (ok ? 'ok' : 'bad');
    p.innerHTML = c && !c.ok ? '<span class="ms">error</span>' + esc(c.error) : ok ? '<span class="ms">check_circle</span>Enquiries are sent to this sheet.' : '<span class="ms">info</span>Not connected yet. Follow the steps below once.';
  }
  $('#copyScript').addEventListener('click', function () {
    var b = this; b.disabled = true;
    api('POST', { scriptCode: true }).then(function (j) { if (!j.ok) return toast(j.error, true); var box = $('#scriptBox');
      return (navigator.clipboard ? navigator.clipboard.writeText(j.code) : Promise.reject()).then(function () { box.hidden = true; toast('Script copied. Paste it into Apps Script.'); },
        function () { box.value = j.code; box.hidden = false; box.focus(); box.select(); toast('Press Ctrl+C to copy the selected script.'); }); })
      .catch(function () { toast('Could not reach the server.', true); }).then(function () { b.disabled = false; });
  });
  $('#connectScript').addEventListener('click', function () {
    var b = this, err = $('#scriptErr'); err.hidden = true; b.disabled = true;
    api('POST', { scriptUrl: $('#scriptUrl').value.trim() }).then(function (j) {
      if (!j.ok) { err.textContent = j.error || 'Could not connect.'; err.hidden = false; return; }
      $('#scriptUrl').value = ''; D.sheetsConnected = true; D.scriptUrl = 'set'; renderSheet(); renderHome(); toast('Google Sheet connected.');
    }).catch(function () { toast('Could not reach the server.', true); }).then(function () { b.disabled = false; });
  });
  $('#checkSheet').addEventListener('click', function () {
    var b = this; b.disabled = true;
    api('POST', { check: true }).then(function (j) { showCheck(j.check); }).catch(function () { toast('Could not reach the server.', true); }).then(function () { b.disabled = false; });
  });
  $('#saveSheet').addEventListener('click', function () {
    var b = this; b.disabled = true;
    api('POST', { settings: { sheetUrl: $('#sheetUrl').value, sheetTab: $('#sheetTab').value } }).then(function (j) {
      if (!j.ok) return toast(j.error, true);
      D.settings = j.settings; renderSheet(); renderHome(); if (j.check) showCheck(j.check);
      var warn = j.check && !j.check.ok; toast(warn ? 'Saved, but the sheet cannot be opened yet. See the note.' : 'Saved. New enquiries go to "' + j.settings.sheetTab + '".', warn);
    }).catch(function () { toast('Could not save. Check your connection.', true); }).then(function () { b.disabled = false; });
  });
  $('#testSheet').addEventListener('click', function () {
    var b = this; b.disabled = true;
    api('POST', { test: true }).then(function (j) { j.ok ? toast('Test row added to your sheet.') : toast(j.error || 'The sheet did not accept the row. Press Check connection.', true); })
      .catch(function () { toast('Could not reach the sheet.', true); }).then(function () { b.disabled = false; });
  });

  /* ---------- Contact ---------- */
  function renderContact() {
    var c = D.content.contact;
    $$('[data-k]').forEach(function (i) { i.value = c[i.dataset.k] || ''; });
    $$('[data-phone]').forEach(function (i) { i.value = c.phones[+i.dataset.phone] || ''; });
  }
  $('[data-view=contact]').addEventListener('input', function (e) {
    var i = e.target, c = D.content.contact;
    if (i.dataset.k) c[i.dataset.k] = i.value.trim();
    if (i.dataset.phone) { var ph = [$('#cPhone1').value.trim(), $('#cPhone2').value.trim()]; c.phones = ph.filter(function (p, n) { return p || n === 0; }); }
    check();
  });

  /* ---------- Packages ---------- */
  function f(label, key, val, type, cls) { return '<div class="field ' + (cls || '') + '"><label>' + label + '</label><input data-f="' + key + '" type="' + (type || 'text') + '" value="' + esc(val) + '"' + (type === 'number' ? ' min="0" inputmode="numeric"' : '') + '></div>'; }
  function pkgTitle(p) { return pkgKind === 'storage' ? 'Lithium package ' + p.n + ': ' + p.panels + ' kW panels, ' + p.battery + ' kWh battery' : (p.name || 'New package'); }
  function pkgSub(p) { return pkgKind === 'storage' ? (p.inverter + ' kW inverter') : (p.tag || p.fit || ''); }
  function renderPkgs() {
    var P = D.content.packages, list = P[pkgKind] || (P[pkgKind] = []), storage = pkgKind === 'storage';
    $('#addPkg').innerHTML = '<span class="ms">add</span>Add ' + (storage ? 'lithium suite' : KINDS[pkgKind] + ' package');
    if (!list.length) {
      $('#pkgList').innerHTML = '<div class="card note-card"><span class="ms">info</span><div>No fixed ' + KINDS[pkgKind] + ' packages. The website shows "custom engineered, book a survey" for this solution. Add a package if you want to show a price.</div></div>';
      return;
    }
    $('#pkgList').innerHTML = list.map(function (p, i) {
      var key = pkgKind + i, isOpen = !!open[key];
      var body = storage
        ? '<div class="grid3">' + f('Package number', 'n', p.n) + f('Price (PKR)', 'price', p.price, 'number') + f('Solar panels (kW)', 'panels', p.panels, 'number') + f('Hybrid inverter (kW)', 'inverter', p.inverter, 'number') + f('Lithium battery (kWh)', 'battery', p.battery, 'number') + '</div><div class="grid2">' + f('What it runs', 'runs', p.runs, 'text', 'span2') + '</div>'
        : '<div class="grid2">' + f('Package name', 'name', p.name) + f('Price (PKR)', 'price', p.price, 'number') + f('Label', 'tag', p.tag) + f('Best for', 'fit', p.fit) + f('Note under the price', 'note', p.note, 'text', 'span2') +
          '<div class="field span2"><label>What is included</label><textarea data-f="items" placeholder="One item per line">' + esc((p.items || []).join('\n')) + '</textarea><p class="hint">One item per line. Each line becomes a tick on the website.</p></div></div>';
      if (!storage) body += '<div class="field span2"><label>What this package type is (shown in the i button at the top of the pop-up)</label><textarea data-f="info" style="min-height:96px">' + esc(p.info || '') + '</textarea><p class="hint">One short plain-English definition and the main parts for this whole package type. The website shows the text of the first package in the list.</p></div>';
      return '<div class="pk' + (isOpen ? ' open' : '') + '" data-i="' + i + '"><button type="button" class="pk-h" aria-expanded="' + isOpen + '"><div class="t"><b>' + esc(pkgTitle(p)) + '</b><span>' + esc(pkgSub(p)) + '</span></div><span class="price">Rs ' + fmt(p.price) + '</span><span class="ms chev">expand_more</span></button>' +
        '<div class="pk-b"' + (isOpen ? '' : ' hidden') + '>' + body + '<div class="pk-foot"><button class="del" data-del="' + i + '" type="button"><span class="ms">delete</span>Remove package</button></div></div></div>';
    }).join('');
  }
  $('#pkgSeg').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; pkgKind = b.dataset.p; $$('#pkgSeg button').forEach(function (x) { x.classList.toggle('on', x === b); }); renderPkgs(); });
  $('#pkgList').addEventListener('click', function (e) {
    var h = e.target.closest('.pk-h'), d = e.target.closest('[data-del]');
    if (h) { var box = h.parentNode, key = pkgKind + box.dataset.i; open[key] = !open[key]; box.classList.toggle('open', open[key]); h.setAttribute('aria-expanded', open[key]); $('.pk-b', box).hidden = !open[key]; return; }
    if (d) { if (!confirm('Remove this package from the website? You can still discard before saving.')) return; D.content.packages[pkgKind].splice(+d.dataset.del, 1); open = {}; renderPkgs(); check(); }
  });
  $('#pkgList').addEventListener('input', function (e) {
    var el = e.target, box = el.closest('[data-i]'); if (!box || !el.dataset.f) return;
    var p = D.content.packages[pkgKind][+box.dataset.i], k = el.dataset.f;
    p[k] = k === 'items' ? el.value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean) : (el.type === 'number' ? +el.value : el.value);
    $('.t b', box).textContent = pkgTitle(p); $('.t span', box).textContent = pkgSub(p); $('.price', box).textContent = 'Rs ' + fmt(p.price);
    check();
  });
  $('#addPkg').addEventListener('click', function () {
    var list = D.content.packages[pkgKind] || (D.content.packages[pkgKind] = []);
    list.push(pkgKind === 'storage' ? { n: String(list.length + 1).padStart(2, '0'), panels: 5, inverter: 6, battery: 5, price: 0, runs: '' } : { name: 'New package', tag: '', fit: '', price: 0, note: '', items: [] });
    open = {}; open[pkgKind + (list.length - 1)] = true; renderPkgs(); check();
    var last = $('#pkgList .pk:last-child'); if (last) last.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ---------- Projects: cards like the website, with Edit and Delete ---------- */
  function imgSrc(p) { return p.img && p.img.indexOf('/') < 0 && p.img.indexOf('.') < 0 ? 'img/' + p.img + '-800.webp' : p.img; }
  var CATS = ['Industrial', 'Commercial', 'Residential'];
  function renderProjects() {
    var L = D.content.projects;
    $('#projList').innerHTML = L.length ? L.map(function (p, i) {
      return '<article class="pc" data-i="' + i + '"><div class="pc-img"><img src="' + esc(imgSrc(p)) + '" alt="" onerror="this.style.opacity=0">' + (p.size ? '<span class="pc-size">' + esc(p.size) + '</span>' : '') + '</div>' +
        '<div class="pc-meta"><div class="pc-tags">' + (p.type ? '<span class="pc-type">' + esc(p.type) + '</span>' : '') + '<span class="pc-cat">' + esc(p.category || 'Commercial') + '</span></div>' +
        '<h3>' + esc(p.title) + '</h3>' + (p.place ? '<span class="pc-place"><span class="ms">location_on</span>' + esc(p.place) + '</span>' : '') + '<p>' + esc(p.detail) + '</p></div>' +
        '<div class="pc-act"><button class="btn ghost" data-edit="' + i + '" type="button"><span class="ms">edit</span>Edit</button><button class="del" data-del="' + i + '" type="button"><span class="ms">delete</span>Delete</button>' +
        '<div class="order"><button class="icon-btn" data-mv="-1" type="button" aria-label="Move earlier"' + (i ? '' : ' disabled') + '><span class="ms">arrow_back</span></button><button class="icon-btn" data-mv="1" type="button" aria-label="Move later"' + (i < L.length - 1 ? '' : ' disabled') + '><span class="ms">arrow_forward</span></button></div></div></article>';
    }).join('') : '<p class="muted">No projects yet. Use Add project.</p>';
  }

  // The editing panel works on a copy; nothing changes on the website until "Save project".
  var EP = null;
  function openProjEd(i) {
    var isNew = i < 0;
    EP = { i: i, isNew: isNew, d: isNew ? { size: '', type: '', category: 'Commercial', title: '', place: '', detail: '', img: '' } : JSON.parse(JSON.stringify(D.content.projects[i])) };
    drawProjEd(); $('#projEd').hidden = false; document.body.style.overflow = 'hidden';
    $('#peTitle').textContent = isNew ? 'Add a project' : 'Edit project'; $('#peDel').hidden = isNew;
    setTimeout(function () { var t = $('#peBody [data-f=title]'); if (t) t.focus(); }, 60);
  }
  function drawProjEd() {
    var d = EP.d;
    $('#peBody').innerHTML =
      '<div class="pe-photo"><div class="ph"><img src="' + esc(imgSrc(d)) + '" alt="" onerror="this.style.opacity=0"' + (d.img ? '' : ' style="opacity:0"') + '>' + (d.img ? '' : '<span class="pe-none"><span class="ms">image</span>No photo yet</span>') + '</div>' +
      '<label class="btn ghost up"><span class="ms">add_photo_alternate</span><span class="t">' + (d.img ? 'Replace photo' : 'Upload photo') + '</span><input type="file" accept="image/png,image/jpeg,image/webp" data-pup></label></div>' +
      f('Project name', 'title', d.title) + '<div class="grid2">' + f('System size (e.g. 15 kW)', 'size', d.size) + f('Type (e.g. Hybrid)', 'type', d.type) + '</div>' + f('Location', 'place', d.place) +
      '<div class="field"><label>Category (used by the website filter)</label><select data-f="category">' + CATS.map(function (k) { return '<option' + (d.category === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label>Short description</label><textarea data-f="detail" style="min-height:110px">' + esc(d.detail) + '</textarea></div>';
  }
  function closeProjEd() { $('#projEd').hidden = true; document.body.style.overflow = ''; EP = null; }
  function publishNow() { var b = $('#saveBtn'); if (b && !b.disabled) b.click(); }
  $('#peBody').addEventListener('input', function (e) { var el = e.target; if (EP && el.dataset.f) EP.d[el.dataset.f] = el.value; });
  $('#peBody').addEventListener('change', function (e) {
    var inp = e.target.closest('[data-pup]'); if (!inp || !inp.files[0] || !EP) return;
    var lab = inp.closest('.up'), t = $('.t', lab); lab.classList.add('busy'); t.textContent = 'Uploading...';
    uploadImage(inp.files[0], 1200, 800).then(function (url) { if (!EP) return; EP.d.img = url; var keep = ['title', 'size', 'type', 'place', 'category', 'detail']; drawProjEd(); toast('Photo ready. Press Save project to publish.'); })
      .catch(function (err) { lab.classList.remove('busy'); t.textContent = EP && EP.d.img ? 'Replace photo' : 'Upload photo'; toast(err.message, true); });
  });
  $('#peSave').addEventListener('click', function () {
    if (!EP) return;
    if (!String(EP.d.title).trim()) { toast('Please give the project a name.', true); var t = $('#peBody [data-f=title]'); if (t) t.focus(); return; }
    if (!EP.d.img) { toast('Please upload a photo for this project.', true); return; }
    EP.d.title = String(EP.d.title).trim();
    if (EP.isNew) D.content.projects.unshift(EP.d); else D.content.projects[EP.i] = EP.d;
    closeProjEd(); renderProjects(); check(); publishNow();
  });
  $('#peDel').addEventListener('click', function () { if (EP && !EP.isNew) deleteProject(EP.i); });
  $('#peCancel').addEventListener('click', closeProjEd); $('#peClose').addEventListener('click', closeProjEd);
  $('#projEd').addEventListener('click', function (e) { if (e.target === this) closeProjEd(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#projEd').hidden) closeProjEd(); });
  function deleteProject(i) {
    var p = D.content.projects[i];
    if (!confirm('Delete "' + (p.title || 'this project') + '" from the website? It is removed as soon as you confirm.')) return;
    D.content.projects.splice(i, 1); closeProjEd(); renderProjects(); check(); publishNow();
  }
  $('#projList').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-edit]'), d = e.target.closest('[data-del]'), m = e.target.closest('[data-mv]'), L = D.content.projects;
    if (ed) openProjEd(+ed.dataset.edit);
    if (d) deleteProject(+d.dataset.del);
    if (m) { var i = +m.closest('[data-i]').dataset.i, j = i + +m.dataset.mv; if (j < 0 || j >= L.length) return; var t = L[i]; L[i] = L[j]; L[j] = t; renderProjects(); check(); }
  });
  $('#addProj').addEventListener('click', function () { openProjEd(-1); });

  /* ---------- Pictures: resize in the browser, then upload ---------- */
  function toWebp(file, maxW, maxH) {
    return new Promise(function (res, rej) {
      var url = URL.createObjectURL(file), im = new Image();
      im.onload = function () {
        var k = Math.min(1, maxW / im.width, maxH / im.height), w = Math.max(1, Math.round(im.width * k)), h = Math.max(1, Math.round(im.height * k));
        var c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(im, 0, 0, w, h); URL.revokeObjectURL(url);
        c.toBlob(function (b) { b ? res(b) : rej(new Error('Could not prepare that image.')); }, 'image/webp', 0.9);
      };
      im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('That file could not be read as an image.')); };
      im.src = url;
    });
  }
  function uploadImage(file, maxW, maxH) {
    return toWebp(file, maxW, maxH).then(function (blob) {
      return fetch('/api/upload', { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'image/webp' }, body: blob })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (r.status === 401) { signedOut(); throw new Error('Please sign in again.'); } if (!j.ok) throw new Error(j.error || 'Upload failed.'); return j.url; }); });
    });
  }

  /* ---------- Brands ---------- */
  function renderBrands() {
    var L = D.content.brands || (D.content.brands = []);
    $('#brandList').innerHTML = L.length ? L.map(function (b, i) {
      return '<div class="proj brand-card" data-i="' + i + '"><div class="ph"><img src="' + esc(b.logo) + '" alt="" onerror="this.style.opacity=0"></div><div class="in">' +
        f('Brand name', 'name', b.name) +
        '<label class="btn ghost up"><span class="ms">add_photo_alternate</span><span class="t">Replace logo</span><input type="file" accept="image/png,image/jpeg,image/webp" data-up></label>' +
        '<div class="proj-foot"><button class="del" data-del="' + i + '" type="button"><span class="ms">delete</span>Remove</button><div class="order"><button class="icon-btn" data-mv="-1" type="button" aria-label="Move earlier"' + (i ? '' : ' disabled') + '><span class="ms">arrow_back</span></button><button class="icon-btn" data-mv="1" type="button" aria-label="Move later"' + (i < L.length - 1 ? '' : ' disabled') + '><span class="ms">arrow_forward</span></button></div></div></div></div>';
    }).join('') : '<p class="muted">No brands yet. Use Add brand and choose a logo.</p>';
  }
  $('#brandList').addEventListener('input', function (e) {
    var el = e.target, box = el.closest('[data-i]'); if (!box || el.dataset.f !== 'name') return;
    D.content.brands[+box.dataset.i].name = el.value; check();
  });
  $('#brandList').addEventListener('click', function (e) {
    var d = e.target.closest('[data-del]'), m = e.target.closest('[data-mv]'), L = D.content.brands;
    if (d) { if (!confirm('Remove this brand from the website?')) return; L.splice(+d.dataset.del, 1); renderBrands(); check(); }
    if (m) { var i = +m.closest('[data-i]').dataset.i, j = i + +m.dataset.mv; if (j < 0 || j >= L.length) return; var t = L[i]; L[i] = L[j]; L[j] = t; renderBrands(); check(); }
  });
  $('#brandList').addEventListener('change', function (e) {
    var inp = e.target.closest('[data-up]'); if (!inp || !inp.files[0]) return;
    var box = inp.closest('[data-i]'), lab = inp.closest('.up'), t = $('.t', lab), file = inp.files[0];
    lab.classList.add('busy'); t.textContent = 'Uploading...';
    uploadImage(file, 480, 270).then(function (url) { D.content.brands[+box.dataset.i].logo = url; renderBrands(); check(); toast('Logo replaced. Press Save to publish.'); })
      .catch(function (err) { lab.classList.remove('busy'); t.textContent = 'Replace logo'; toast(err.message, true); });
  });
  $('#addBrand').addEventListener('change', function (e) {
    var inp = e.target, file = inp.files[0]; if (!file) return; var L = $('#addBrandL');
    L.classList.add('busy');
    var nm = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\b\w/g, function (c) { return c.toUpperCase(); }).slice(0, 60) || 'New brand';
    uploadImage(file, 480, 270).then(function (url) {
      D.content.brands.push({ id: Math.random().toString(36).slice(2, 10), name: nm, logo: url }); renderBrands(); check();
      toast('Brand added. Check its name, then press Save to publish.');
      var last = $('#brandList .brand-card:last-child'); if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); var n = $('[data-f=name]', last); if (n) { n.focus(); n.select(); } }
    }).catch(function (err) { toast(err.message, true); }).then(function () { L.classList.remove('busy'); inp.value = ''; });
  });

  /* ---------- Site photos ---------- */
  var PHOTO_SLOTS = [
    { k: 'sol_ongrid', t: 'Solar Solutions card: On-Grid', d: 'Shown on the first card in Engineered for reliability.', def: 'img/hero-day-800.webp' },
    { k: 'sol_hybrid', t: 'Solar Solutions card: Hybrid', d: 'Shown on the second card.', def: 'img/inverter-wall-800.webp' },
    { k: 'sol_offgrid', t: 'Solar Solutions card: Off-Grid', d: 'Shown on the third card.', def: 'img/offgrid-site-1200.webp?v=1' },
    { k: 'sol_captive', t: 'Solar Solutions card: Captive', d: 'Shown on the fourth card.', def: 'img/commercial-roof-800.webp' },
    { k: 'sol_bess', t: 'Solar Solutions card: BESS', d: 'Shown on the fifth card, and inside the BESS packages window.', def: 'img/bess.svg' },
    { k: 'offgrid_popup', t: 'Off-Grid package window', d: 'The picture inside the Off-Grid packages window.', def: 'img/offgrid-site-1200.webp?v=1' }
  ];
  function renderPhotos() {
    var P = D.content.photos || (D.content.photos = {});
    $('#photoList').innerHTML = PHOTO_SLOTS.map(function (s) {
      return '<div class="proj photo-card" data-k="' + s.k + '"><div class="ph"><img src="' + esc(P[s.k] || s.def) + '" alt="" onerror="this.style.opacity=0"></div><div class="in"><h3>' + esc(s.t) + '</h3><p class="hint">' + esc(s.d) + '</p>' +
        '<label class="btn ghost up"><span class="ms">add_photo_alternate</span><span class="t">Replace photo</span><input type="file" accept="image/png,image/jpeg,image/webp" data-sup></label></div></div>';
    }).join('');
  }
  $('#photoList').addEventListener('change', function (e) {
    var inp = e.target.closest('[data-sup]'); if (!inp || !inp.files[0]) return;
    var box = inp.closest('[data-k]'), lab = inp.closest('.up'), t = $('.t', lab);
    lab.classList.add('busy'); t.textContent = 'Uploading...';
    uploadImage(inp.files[0], 1200, 800).then(function (url) { (D.content.photos || (D.content.photos = {}))[box.dataset.k] = url; renderPhotos(); check(); toast('Photo replaced. Press Save to publish.'); })
      .catch(function (err) { lab.classList.remove('busy'); t.textContent = 'Replace photo'; toast(err.message, true); });
  });

  /* ---------- Team (role-based access) ---------- */
  function loadUsers() { call('/api/users', 'GET').then(function (j) { if (j.ok) { USERS = j.users; renderUsers(); } }).catch(function () {}); }
  function permTags(perms) { return PERM_INFO.filter(function (m) { return perms.indexOf(m.p) > -1; }).map(function (m) { return '<span class="ptag">' + m.name + '</span>'; }).join(''); }
  function initials(n) { return String(n).split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('').toUpperCase(); }
  function renderUsers() {
    var ownerRow = '<div class="user owner-row"><div class="who"><span class="av">' + 'AS' + '</span><div><b>Ace Solar<span class="role admin">Owner</span></b><span>Username: admin</span></div></div><div class="ptags"><span class="ptag">Full access to everything</span></div><div class="user-acts">' + (D.user.owner ? '<button class="btn ghost" data-pw type="button"><span class="ms">lock_reset</span>Change password</button>' : '') + '</div></div>';
    $('#userList').innerHTML = ownerRow + (USERS.length ? USERS.map(function (u) {
      var badge = !u.active ? '<span class="role off">Disabled</span>' : '<span class="role ' + u.role + '">' + (u.role === 'admin' ? 'Admin' : 'Staff') + '</span>';
      var self = D.user.id === u.id;
      return '<div class="user" data-id="' + esc(u.id) + '"><div class="who"><span class="av">' + esc(initials(u.name)) + '</span><div><b>' + esc(u.name) + badge + '</b><span>Username: ' + esc(u.username) + '</span></div></div>' +
        '<div class="ptags">' + (u.role === 'admin' ? '<span class="ptag">Full access, including Team</span>' : (permTags(u.perms) || '<span class="ptag">No access yet</span>')) + '</div>' +
        '<div class="user-acts"><button class="icon-btn" data-edit="' + esc(u.id) + '" type="button" aria-label="Edit ' + esc(u.name) + '"><span class="ms">edit</span></button>' +
        (self ? '' : '<button class="icon-btn danger" data-remove="' + esc(u.id) + '" type="button" aria-label="Delete ' + esc(u.name) + '"><span class="ms">delete</span></button>') + '</div></div>';
    }).join('') : '<div class="empty"><span class="ms">group_add</span>No team members yet. Add staff to give them their own sign-in.</div>');
  }
  function roleSet(r) {
    $$('#ufRole button').forEach(function (b) { b.setAttribute('aria-checked', String(b.dataset.r === r)); });
    $$('#ufPerms .perm').forEach(function (l) {
      var i = $('input', l), isTeam = i.value === 'users';
      if (r === 'admin') { i.checked = true; i.disabled = true; l.classList.add('locked'); }
      else { i.disabled = isTeam; if (isTeam) i.checked = false; l.classList.toggle('locked', isTeam); }
    });
  }
  function openForm(u) {
    editing = u || null;
    $('#ufTitle').textContent = u ? 'Edit ' + u.name : 'Add team member';
    $('#ufName').value = u ? u.name : ''; $('#ufUser').value = u ? u.username : ''; $('#ufPass').value = '';
    $('#ufPassHint').textContent = u ? 'Leave empty to keep their current password.' : 'At least 8 characters. Share it with them privately.';
    $('#ufActive').checked = u ? u.active : true;
    $('#ufPerms').innerHTML = PERM_INFO.map(function (m) {
      var on = u ? u.perms.indexOf(m.p) > -1 : (m.p === 'leads');
      return '<label class="perm"><input type="checkbox" value="' + m.p + '"' + (on ? ' checked' : '') + '><span class="box"><span class="ms">check</span></span><span><b>' + m.name + '</b><small>' + m.desc + '</small></span></label>';
    }).join('');
    roleSet(u ? u.role : 'staff');
    $('#ufErr').hidden = true; $('#userForm').hidden = false; $('#ufName').focus();
    $('#userForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function closeForm() { $('#userForm').hidden = true; editing = null; }
  $('#addUser').addEventListener('click', function () { openForm(null); });
  $('#ufClose').addEventListener('click', closeForm); $('#ufCancel').addEventListener('click', closeForm);
  $('#ufRole').addEventListener('click', function (e) { var b = e.target.closest('[data-r]'); if (b) roleSet(b.dataset.r); });
  $('#ufSave').addEventListener('click', function () {
    var btn = this, err = $('#ufErr'), role = $('#ufRole [aria-checked=true]').dataset.r;
    var body = { name: $('#ufName').value.trim(), username: $('#ufUser').value.trim().toLowerCase(), role: role, active: $('#ufActive').checked,
      perms: $$('#ufPerms input:checked').map(function (i) { return i.value; }) };
    if ($('#ufPass').value) body.password = $('#ufPass').value;
    if (editing) body.id = editing.id;
    err.hidden = true; btn.disabled = true;
    call('/api/users', editing ? 'PUT' : 'POST', body).then(function (j) {
      if (!j.ok) { err.textContent = j.error || 'Could not save.'; err.hidden = false; return; }
      toast(editing ? 'Saved changes for ' + j.user.name + '.' : j.user.name + ' can now sign in as "' + j.user.username + '".');
      closeForm(); loadUsers();
    }).catch(function () {}).then(function () { btn.disabled = false; });
  });
  function pwToggle(open) {
    $('#pwForm').hidden = !open; $('#pwErr').hidden = true; $('#pwShow').checked = false;
    ['#pwNow', '#pwNew', '#pwAgain'].forEach(function (s) { $(s).value = ''; $(s).type = 'password'; });
    if (open) { closeForm(); $('#pwNow').focus(); $('#pwForm').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  }
  $('#pwClose').addEventListener('click', function () { pwToggle(false); }); $('#pwCancel').addEventListener('click', function () { pwToggle(false); });
  $('#pwShow').addEventListener('change', function () { var t = this.checked ? 'text' : 'password'; ['#pwNow', '#pwNew', '#pwAgain'].forEach(function (s) { $(s).type = t; }); });
  $('#pwSave').addEventListener('click', function () {
    var btn = this, err = $('#pwErr'), next = $('#pwNew').value;
    function say(m) { err.textContent = m; err.hidden = false; }
    err.hidden = true;
    if (!$('#pwNow').value) return say('Enter your current password.');
    if (next.length < 10) return say('Use at least 10 characters.');
    if (next !== $('#pwAgain').value) return say('The two new passwords do not match.');
    btn.disabled = true;
    call('/api/auth', 'POST', { action: 'password', current: $('#pwNow').value, password: next }).then(function (j) {
      if (!j.ok) return say(j.error || 'Could not change the password.');
      token = j.token; try { sessionStorage.setItem('ace-tok', token); } catch (x) {}
      pwToggle(false);
      showCode(j.recoveryCode, function () { $('#login').hidden = true; $('#app').hidden = false; toast('Your password has been changed.'); });
    }).catch(function () {}).then(function () { btn.disabled = false; });
  });
  $('#userList').addEventListener('click', function (e) {
    if (e.target.closest('[data-pw]')) return pwToggle(true);
    var ed = e.target.closest('[data-edit]'), rm = e.target.closest('[data-remove]');
    if (ed) openForm(USERS.filter(function (u) { return u.id === ed.dataset.edit; })[0]);
    if (rm) {
      var u = USERS.filter(function (x) { return x.id === rm.dataset.remove; })[0];
      if (!u || !confirm('Delete ' + u.name + '? They will be signed out and lose access straight away.')) return;
      call('/api/users', 'DELETE', { id: u.id }).then(function (j) { if (!j.ok) return toast(j.error || 'Could not delete.', true); toast(u.name + ' was removed.'); if (editing && editing.id === u.id) closeForm(); loadUsers(); }).catch(function () {});
    }
  });

  /* ---------- Save, discard and the unsaved-changes bar ---------- */
  function setDirty(v) { dirty = v; $('#savebar').hidden = !v; }
  function check() { setDirty(JSON.stringify(D.content) !== saved); }
  $('#discard').addEventListener('click', function () { D.content = JSON.parse(saved); open = {}; renderAll(); setDirty(false); toast('Changes discarded.'); });
  $('#saveBtn').addEventListener('click', function () {
    var b = this; b.disabled = true;
    api('POST', { content: D.content }).then(function (j) {
      if (!j.ok) { toast(j.error || 'Could not save.', true); return; }
      saved = JSON.stringify(D.content); setDirty(false); renderHome(); toast('Saved. Your website is updated.');
    }).catch(function () { toast('Could not save. Check your connection.', true); }).then(function () { b.disabled = false; });
  });
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });

  if (autoPass) signIn('admin', autoPass);
  else if (token) load();
  else $('#login').hidden = false;
})();
