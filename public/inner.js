/* Ace Solar Energy inner pages. Designed and built by Umer Masood Studio. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var telHref = function (p) { return 'tel:' + String(p).replace(/[^\d+]/g, ''); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  /* ---------- Where this visit came from (kept for the survey form's Source, e.g. "Website \u00b7 via Facebook") ---------- */
  (function () {
    try {
      if (sessionStorage.getItem('ace-via-set')) return;
      sessionStorage.setItem('ace-via-set', '1');
      var q = new URLSearchParams(location.search), u = (q.get('utm_source') || '').toLowerCase(), host = '';
      try { host = document.referrer ? new URL(document.referrer).hostname.toLowerCase() : ''; } catch (x) {}
      if (host === location.hostname) host = '';
      var s = u || host || (q.get('fbclid') ? 'facebook' : q.get('gclid') ? 'google' : q.get('ttclid') ? 'tiktok' : q.get('li_fat_id') ? 'linkedin' : '');
      if (!s) return;
      var M = [[/facebook|(^|\.)fb(\.|$)|^fb_/, 'Facebook'], [/instagram|^ig$/, 'Instagram'], [/tiktok/, 'TikTok'], [/linkedin|lnkd\.in/, 'LinkedIn'], [/youtube|youtu\.be/, 'YouTube'], [/whatsapp|wa\.me/, 'WhatsApp'], [/google/, 'Google'], [/bing/, 'Bing']];
      var via = '';
      M.some(function (m) { if (m[0].test(s)) { via = m[1]; return true; } return false; });
      if (!via) via = s.replace(/^www\./, '').replace(/[^a-z0-9.\-]/g, '').slice(0, 40);
      sessionStorage.setItem('ace-via', via);
    } catch (x) {}
  })();

  function loadContent() {
    return fetch('/api/content', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return fetch('content.json').then(function (r) { return r.json(); }); });
  }
  function applyContact(c) {
    var map = { phone0: c.phones[0], email: c.email, address: c.address, hours: c.hours, company: c.company };
    $$('[data-c]').forEach(function (el) { var k = el.getAttribute('data-c'); if (map[k]) el.textContent = map[k]; });
    $$('[data-tel]').forEach(function (a) { a.href = telHref(c.phones[0]); });
    $$('[data-mail]').forEach(function (a) { a.href = 'mailto:' + c.email; });
    $$('[data-wa]').forEach(function (a) { a.href = 'https://wa.me/' + c.whatsapp; a.target = '_blank'; a.rel = 'noopener'; });
    var pl = $('#phoneList');
    if (pl) pl.innerHTML = c.phones.map(function (p) { return '<a data-tel href="' + telHref(p) + '">' + esc(p) + '</a>'; }).join(' <span class="note">/</span> ');
    Object.keys(c.social || {}).forEach(function (k) { $$('[data-s="' + k + '"]').forEach(function (a) { a.href = c.social[k]; }); });
    if (c.mapQuery) {
      var f = $('#mapFrame'); if (f) f.src = 'https://www.google.com/maps?q=' + encodeURIComponent(c.mapQuery) + '&z=17&output=embed';
      $$('[data-dir]').forEach(function (a) { a.href = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(c.mapQuery); });
    }
  }
  loadContent().then(function (c) { if (c && c.contact) applyContact(c.contact); }).catch(function () {});

  var yr = $('#yr'); if (yr) yr.textContent = new Date().getFullYear();

  /* theme: same behaviour as the home page */
  (function theme() {
    var root = document.documentElement, sw = $('#themeSw'), meta = $('meta[name=theme-color]');
    function apply(t) {
      root.setAttribute('data-theme', t);
      var light = t === 'light';
      $$('img[data-logo]').forEach(function (img) { img.src = light ? 'img/ace-logo.png' : 'img/ace-logo-light.png'; });
      if (meta) meta.setAttribute('content', light ? '#ffffff' : '#070d18');
      if (sw) { sw.setAttribute('aria-checked', String(light)); sw.title = light ? 'Switch to dark mode' : 'Switch to light mode'; }
    }
    apply(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');
    if (sw) sw.addEventListener('click', function () {
      var t = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      apply(t);
      try { localStorage.setItem('ace-theme', t); } catch (e) {}
    });
  })();

  /* mobile menu */
  var mnav = $('#mnav'), burger = $('#burger');
  if (mnav && burger) {
    burger.addEventListener('click', function () { var open = mnav.hidden; mnav.hidden = !open; document.documentElement.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', String(open)); });
    mnav.addEventListener('click', function (e) {
      var pk = e.target.closest('#mnavPk'); if (pk) { var l = $('#mnavPkList'), o = pk.getAttribute('aria-expanded') !== 'true'; l.hidden = !o; pk.setAttribute('aria-expanded', String(o)); return; }
      if (e.target.closest('a')) { mnav.hidden = true; document.documentElement.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); } });
  }

  /* net billing diagram */
  var dg = $('.nb-diagram');
  if (dg) {
    var cap = $('.nb-cap', dg);
    $$('.nb-tab', dg).forEach(function (b) {
      b.addEventListener('click', function () {
        var st = b.getAttribute('data-st');
        dg.setAttribute('data-state', st);
        $$('.nb-tab', dg).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        cap.textContent = cap.getAttribute('data-' + st);
      });
    });
  }
  /* reveal on scroll */
  var rv = $$('.rv');
  if (!('IntersectionObserver' in window) || RM) { rv.forEach(function (el) { el.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
    rv.forEach(function (el, i) { el.style.transitionDelay = (i % 4) * 70 + 'ms'; io.observe(el); });
  }
})();
