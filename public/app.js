/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
/* Ace Solar Energy preview: content, loader, motion, calculator, packages dashboard, survey form. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PHONE = window.matchMedia('(max-width: 640px)').matches;
  var HAS_GSAP = !!(window.gsap && window.ScrollTrigger);
  var E = 'expo.out';
  var C = null; // site content (content.json, overridden by the dashboard through /api/content)
  var fmt = function (n) { return Math.round(n).toLocaleString('en-PK'); };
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
  var telHref = function (p) { return 'tel:' + String(p).replace(/[^\d+]/g, ''); };

  /* ---------- Content ---------- */
  function loadContent() {
    return fetch('/api/content', { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .catch(function () { return fetch('content.json').then(function (r) { return r.json(); }); });
  }

  function applyContact(c) {
    var map = { phone0: c.phones[0], email: c.email, address: c.address, hours: c.hours, company: c.company, addressShort: c.address.split(',').slice(-2).join(',').trim() };
    $$('[data-c]').forEach(function (el) { var k = el.getAttribute('data-c'); if (map[k]) el.textContent = map[k]; });
    $$('[data-tel]').forEach(function (a) { a.href = telHref(c.phones[0]); });
    $$('[data-mail]').forEach(function (a) { a.href = 'mailto:' + c.email; });
    $$('[data-wa]').forEach(function (a) { a.href = 'https://wa.me/' + c.whatsapp; a.target = '_blank'; a.rel = 'noopener'; });
    $('#phoneList').innerHTML = c.phones.map(function (p) { return '<a data-tel href="' + telHref(p) + '">' + esc(p) + '</a>'; }).join(' <span class="note">/</span> ');
    Object.keys(c.social || {}).forEach(function (k) { $$('[data-s="' + k + '"]').forEach(function (a) { a.href = c.social[k]; }); });
    if (c.mapQuery) $('#mapFrame').src = 'https://www.google.com/maps?q=' + encodeURIComponent(c.mapQuery) + '&z=17&output=embed';
  }

  function renderStats(stats) {
    if (!$('#stats')) return;
    $('#stats').innerHTML = stats.map(function (s) {
      return '<div class="stat rv"><b><span class="cnt" data-to="' + s.value + '" data-dec="' + (s.decimals || 0) + '">0</span><i>' + esc(s.suffix) + '</i></b><span>' + esc(s.label) + '</span><small>' + esc(s.sub) + '</small></div>';
    }).join('');
  }

  function renderReviews(list) {
    $('#revTrack').innerHTML = list.map(function (t) {
      var ini = t.name.split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('');
      return '<article class="rev"><div class="g-stars" aria-label="5 out of 5">&#9733;&#9733;&#9733;&#9733;&#9733;</div><blockquote>&ldquo;' + esc(t.quote) + '&rdquo;</blockquote><footer><span class="av">' + esc(ini) + '</span><div><b>' + esc(t.name) + '</b><span>' + esc(t.place) + '</span></div></footer></article>';
    }).join('');
  }

  /* ---------- Sliders: previous/next buttons, about 4 s autoplay, pause on hover or touch, loop, swipe ---------- */
  function slider(el) {
    if (el._sl) { el.scrollTo({ left: 0 }); el._dots(); return; }
    el._sl = true; el.classList.add('sl-track');
    var nav = document.createElement('div'); nav.className = 'sl-nav wrap';
    nav.innerHTML = '<button type="button" class="sl-b" data-d="-1" aria-label="Previous"><span class="ms">arrow_back</span></button><div class="sl-dots" role="group" aria-label="Choose a slide"></div><button type="button" class="sl-b" data-d="1" aria-label="Next"><span class="ms">arrow_forward</span></button>';
    el.parentNode.insertBefore(nav, el.nextSibling);
    var paused = false, inView = true, timer = null, beh = RM ? 'auto' : 'smooth';
    function step() { var k = el.firstElementChild; return k ? k.getBoundingClientRect().width + (parseFloat(getComputedStyle(el).columnGap) || 16) : el.clientWidth; }
    function go(d) {
      var max = el.scrollWidth - el.clientWidth, x = el.scrollLeft;
      if (max < 4) return;
      if (d > 0) el.scrollTo({ left: x >= max - 4 ? 0 : Math.min(max, x + step()), behavior: beh });
      else el.scrollTo({ left: x <= 4 ? max : Math.max(0, x - step()), behavior: beh });
    }
    var dotsEl = nav.querySelector('.sl-dots');
    /* One dot per place the row can actually stop (4 cards with 3 showing = 2 dots), recounted when the screen size changes. */
    var pos = [0];
    function calc() {
      var kids = el.children, max = Math.max(0, el.scrollWidth - el.clientWidth), base = kids.length ? kids[0].offsetLeft : 0, p = [];
      for (var i = 0; i < kids.length; i++) { var o = kids[i].offsetLeft - base; if (o <= max + 2) p.push(o); }
      if (!p.length) p.push(0);
      if (max > 4 && max - p[p.length - 1] > 4) p.push(max);
      if (max <= 4) p = [0];
      pos = p;
    }
    function cur() {
      var x = el.scrollLeft, best = 0, bd = 1e9;
      for (var i = 0; i < pos.length; i++) { var d = Math.abs(pos[i] - x); if (d < bd) { bd = d; best = i; } }
      return best;
    }
    function mark() { var c = cur(), ds = dotsEl.children; for (var i = 0; i < ds.length; i++) ds[i].classList.toggle('on', i === c); }
    el._dots = function () {
      calc(); var n = pos.length, h = '';
      if (n > 1 && !el.querySelector('.pr-empty')) for (var i = 0; i < n; i++) h += '<button type="button" class="sl-dot" data-i="' + i + '" aria-label="Go to slide ' + (i + 1) + ' of ' + n + '"></button>';
      dotsEl.innerHTML = h; nav.classList.toggle('one', n < 2); mark();
    };
    window.addEventListener('resize', function () { el._dots(); });
    el._dots();
    var raf = 0; el.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(mark); }, { passive: true });
    nav.addEventListener('click', function (e) {
      var d = e.target.closest('.sl-dot');
      if (d) { var q = pos[+d.dataset.i]; if (q != null) el.scrollTo({ left: q, behavior: beh }); return; }
      var b = e.target.closest('.sl-b'); if (b) go(+b.dataset.d);
    });
    function hold() { paused = true; } function free() { clearTimeout(timer); timer = setTimeout(function () { paused = false; }, 4000); }
    el.addEventListener('mouseenter', hold); el.addEventListener('mouseleave', function () { paused = false; });
    el.addEventListener('touchstart', hold, { passive: true }); el.addEventListener('touchend', free, { passive: true });
    nav.addEventListener('mouseenter', hold); nav.addEventListener('mouseleave', function () { paused = false; });
    el.addEventListener('focusin', hold); el.addEventListener('focusout', function () { paused = false; });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { inView = en[0].isIntersecting; }, { threshold: 0.3 }).observe(el);
    if (!RM) setInterval(function () { if (!paused && inView && !document.hidden) go(1); }, 4000);
  }

  // The brand logos come from the dashboard (Brands). If none are saved yet, the logos already in the page stay.
  function renderBrands(list) {
    var g = $('.brand-grid'); if (!g || !Array.isArray(list) || !list.length) return;
    g.innerHTML = list.map(function (b) { return '<span class="bl"><img src="' + esc(b.logo) + '" alt="' + esc(b.name) + '" loading="lazy"></span>'; }).join('');
  }

  // Pictures chosen in the dashboard (Photos). Anything not set keeps the picture already in the page.
  var PH = {};
  function applyPhotos(p) { PH = p || {}; $$('[data-ph]').forEach(function (im) { var u = PH[im.getAttribute('data-ph')]; if (u && im.getAttribute('src') !== u) im.src = u; }); }
  function ph(key, fallback) { return PH[key] || fallback; }

  var PROJ = [], PFILTER = 'All';
  function renderProjects(list) {
    if (list) PROJ = list;
    var shown = PFILTER === 'All' ? PROJ : PROJ.filter(function (p) { return p.category === PFILTER; });
    if (!shown.length) { $('#prRail').innerHTML = '<p class="pr-empty">New ' + esc(PFILTER.toLowerCase()) + ' projects are being added. Ask us for references.</p>'; slider($('#prRail')); return; }
    $('#prRail').innerHTML = shown.map(function (p) {
      var src = p.img && p.img.indexOf('/') === -1 && p.img.indexOf('.') === -1 ? 'img/' + p.img + '-800.webp' : p.img;
      return '<article class="pr"><div class="pr-img"><img src="' + esc(src) + '" alt="' + esc(p.size + ' solar installation at ' + p.title) + '" loading="lazy"></div>' +
        '<div class="pr-meta"><div class="pr-tags"><span class="pr-size">' + esc(p.size) + '</span><span class="pr-type">' + esc(p.type) + '</span></div>' +
        '<h3>' + esc(p.title) + '</h3>' + (p.place ? '<span class="pr-place"><span class="ms">location_on</span>' + esc(p.place) + '</span>' : '') +
        '<p>' + esc(p.detail) + '</p></div></article>';
    }).join('');
    slider($('#prRail'));
  }

  /* ---------- Packages dashboard ---------- */
  var TABS = {
    ongrid: { info: 'A grid-tied solar system. The panels make power during the day and the inverter feeds your home first. Extra units go to the grid under Net Billing and are credited against your bill. It has no battery, so it does not run during a power cut. Parts: solar panels, grid-tie inverter, mounting structure, and DC and AC cables with breakers.', title: 'On-Grid Net Billing', eyebrow: 'Fastest return', kpis: [['Best for', 'Homes with steady grid'], ['Typical payback', 'About 2 to 3 years'], ['Backup', 'None (grid-tied)']] },
    hybrid: { info: 'A solar system with a lithium battery. The panels power the home by day and charge the battery; at night or during load-shedding the battery takes over within milliseconds. Parts: solar panels, hybrid inverter, lithium battery, mounting structure, and cables with breakers.', title: 'Hybrid + Lithium Storage', eyebrow: 'Uninterrupted power', kpis: [['Best for', 'Load-shedding areas'], ['Switch-over', 'Milliseconds'], ['Battery', 'LiFePO4 lithium']] },
    offgrid: { info: 'A standalone solar system with batteries that needs no grid connection. The panels power your loads by day and charge the batteries for the night. It is designed around the exact load of the site, such as a farmhouse, remote estate or tubewell. Parts: solar panels, off-grid inverter, lithium or deep-cycle batteries, mounting structure, protection and cabling.', title: 'Off-Grid Standalone', eyebrow: '100% autonomy', kpis: [['Best for', 'Farmhouses and tubewells'], ['Grid needed', 'No'], ['Design', 'Custom engineered']] },
    captive: { info: 'A direct-use plant for factories, farms and cold rooms. It runs your machines straight from the sun during the day, with no battery and no wait for Net Billing. Parts: solar panels, industrial inverters, mounting structure, and protection and cabling.', title: 'Captive Industrial Plant', eyebrow: 'Direct sun power', kpis: [['Best for', 'ACs, motors, cold rooms'], ['Batteries', 'Not required'], ['Paperwork', 'No Net Billing wait']] },
    bess: { info: 'A battery energy storage system for businesses. Lithium battery cabinets with a power conversion system and energy management software store cheap daytime solar or off-peak grid power, then supply it during peak-tariff hours, load-shedding and outages. It can be added to an existing solar plant. Parts: LiFePO4 battery cabinets, power conversion system (inverter), energy management system, fire protection and cabling.', title: 'BESS Energy Storage', eyebrow: 'Commercial and industrial', kpis: [['Best for', 'Factories, hospitals, cold storages'], ['Works with', 'Existing solar, grid or generator'], ['Battery', 'LiFePO4, modular cabinets']] }
  };
  var DEFS = {};
  function setDef(k) {
    var wrap = $('#pmDefWrap'), box = $('#pmDef'), t = DEFS[k] || '';
    box.textContent = t; wrap.hidden = !t;
  }
  function closeTips(except) {
    $$('.pkg-info.on').forEach(function (t) {
      if (t === except) return;
      t.classList.remove('on');
      var b = t.parentNode.querySelector('.pkg-i'); if (b) { b.classList.remove('on'); b.setAttribute('aria-expanded', 'false'); }
    });
  }
  function pkgCard(p, kind) {
    return '<article class="pkg"><span class="pkg-tag">' + esc(p.tag) + '</span><div><h3>' + esc(p.name) + '</h3><p class="fit">' + esc(p.fit) + '</p></div>' +
      '<div class="pkg-price"><small>Complete turnkey package</small><b><i>Rs</i>' + fmt(p.price) + '</b><span>' + esc(p.note) + '</span></div>' +
      '<ul class="ticks">' + p.items.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
      '<a class="btn btn-red" href="#survey" data-close data-sol="' + kind + '" data-size="' + esc(p.name) + '">Order system consultation <span class="ms">arrow_forward</span></a></article>';
  }
  function storageGrid(list, filter) {
    return list.filter(function (s) { return !filter || s.battery === filter; }).map(function (s) {
      return '<div class="st"><div class="st-n"><span>Package</span><b>' + esc(s.n) + '</b></div><div class="st-specs"><div><b>' + s.panels + '</b><small>kW panels</small></div><div><b>' + s.inverter + '</b><small>kW inverter</small></div><div><b>' + s.battery + '</b><small>kWh lithium</small></div></div>' +
        '<div class="st-price"><i>PKR</i>' + fmt(s.price) + '</div><p>Runs ' + esc(s.runs.charAt(0).toLowerCase() + s.runs.slice(1)) + '</p><a href="#survey" data-close data-sol="hybrid" data-size="Lithium package ' + esc(s.n) + '">Choose this package <span class="ms">arrow_forward</span></a></div>';
    }).join('');
  }
  var SITE = {
    offgrid: { img: ['offgrid_popup', 'img/offgrid-site-1200.webp?v=1'], alt: 'Remote off-grid solar site at dusk', h: 'Every off-grid plant is engineered to the site.', p: 'Farmhouses, remote estates and tubewells need sizing for the exact load, run hours and generator. Our engineer surveys the site and designs the array and battery reserve for you.', ticks: ['Complete grid immunity', 'High-capacity lithium reserves', 'Dedicated generator integration'], size: 'Off-grid custom design', btn: 'Book an off-grid survey' },
    bess: { img: ['sol_bess', 'img/bess.svg'], alt: 'Battery energy storage cabinets beside a solar array', h: 'Every BESS is sized to your load profile.', p: 'Our engineer studies your electricity bills, peak demand and backup hours, then designs the battery capacity and power rating for your site. It can work with your existing solar plant, the grid and your generator.', ticks: ['Peak shaving on high-tariff hours', 'Backup power during outages', 'Stores daytime solar for later use', 'Remote monitoring of every cabinet'], size: 'BESS custom design', btn: 'Book a BESS site study' }
  };
  function sitePanel(k) {
    var x = SITE[k];
    return '<div class="og"><div class="og-img"><img src="' + esc(ph(x.img[0], x.img[1])) + '" alt="' + esc(x.alt) + '" loading="lazy"></div><div class="og-copy"><h3>' + esc(x.h) + '</h3><p>' + esc(x.p) + '</p><ul class="ticks">' + x.ticks.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><a class="btn btn-red" href="#survey" data-close data-sol="' + k + '" data-size="' + esc(x.size) + '">' + esc(x.btn) + ' <span class="ms">arrow_forward</span></a></div></div>';
  }
  function renderPackages(P) {
    var html = Object.keys(TABS).map(function (k) {
      var t = TABS[k], body = '';
      var kp = '<div class="pm-kpis">' + t.kpis.map(function (x) { return '<div class="pm-kpi"><small>' + x[0] + '</small><b>' + x[1] + '</b></div>'; }).join('') + '</div>';
      if (SITE[k] && !(P[k] || []).length) {
        body = sitePanel(k);
      } else {
        body = '<div class="pkg-grid">' + (P[k] || []).map(function (p) { return pkgCard(p, k); }).join('') + '</div>';
        if (k === 'hybrid' && P.storage && P.storage.length) {
          var caps = P.storage.map(function (s) { return s.battery; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
          body += '<div class="st-head"><div><p class="eyebrow">Turnkey lithium storage suites</p><h3>Pre-packaged hybrid + lithium systems</h3></div><div class="st-filter" role="group" aria-label="Filter by battery size"><button type="button" class="on" data-f="0">All</button>' + caps.map(function (c) { return '<button type="button" data-f="' + c + '">' + c + ' kWh</button>'; }).join('') + '</div></div><div class="st-grid" id="stGrid">' + storageGrid(P.storage) + '</div>';
        }
      }
      return '<section class="pm-panel" role="tabpanel" id="p-' + k + '" aria-labelledby="t-' + k + '" hidden>' + kp + body + '</section>';
    }).join('');
    $('#pmPanels').innerHTML = html;
    Object.keys(TABS).forEach(function (k) {
      var l = (P[k] || []).filter(function (p) { return p && p.info; });
      DEFS[k] = l.length ? l[0].info : (TABS[k].info || '');
    });
    ['ongrid', 'hybrid', 'captive'].forEach(function (k) {
      var list = (k === 'hybrid' ? (P.hybrid || []).concat(P.storage || []) : P[k]) || [];
      var min = list.reduce(function (m, p) { return Math.min(m, p.price); }, Infinity);
      $$('[data-from="' + k + '"]').forEach(function (el) { el.textContent = isFinite(min) ? 'Rs ' + fmt(min) : 'On request'; });
    });
    var f = $('.st-filter');
    if (f) f.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      $$('button', f).forEach(function (x) { x.classList.toggle('on', x === b); });
      var g = $('#stGrid'); g.innerHTML = storageGrid(P.storage, +b.dataset.f);
      if (HAS_GSAP && !RM) gsap.from(g.children, { opacity: 0, y: 12, duration: 0.6, stagger: 0.04, ease: E });
    });
  }

  var pm = $('#pm'), lastFocus = null, lenis = null;
  function selectTab(k, focus) {
    closeTips();
    $$('.pm-tabs [role=tab]').forEach(function (b) {
      var on = b.dataset.tab === k; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus();
    });
    $$('.pm-panel').forEach(function (p) { p.hidden = p.id !== 'p-' + k; });
    $('#pmTitle').textContent = TABS[k].title; $('#pmEyebrow').textContent = TABS[k].eyebrow; setDef(k);
    $('#pmPanels').scrollTop = 0;
    var panel = $('#p-' + k);
    if (HAS_GSAP && !RM && panel) gsap.fromTo(panel.children, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: E });
  }
  function openPm(k) {
    lastFocus = document.activeElement; pm.hidden = false; document.body.style.overflow = 'hidden'; if (lenis) lenis.stop();
    selectTab(k || 'ongrid');
    closeMnav();
    if (HAS_GSAP && !RM) {
      gsap.fromTo('.pm-backdrop', { opacity: 0 }, { opacity: 1, duration: 0.4 });
      gsap.fromTo('.pm-win', PHONE ? { yPercent: 100 } : { opacity: 0, y: 24, scale: 0.98 }, PHONE ? { yPercent: 0, duration: 0.6, ease: E } : { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: E });
    }
    setTimeout(function () { var t = $('.pm-tabs [aria-selected=true]'); if (t) t.focus(); }, 30);
  }
  function closePm(after) {
    closeTips();
    // after(): runs once the pop-up is fully closed and scrolling is back on (used to jump to the survey form)
    var done = function () {
      pm.hidden = true; document.body.style.overflow = ''; if (lenis) lenis.start();
      if (after) after(); else if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    };
    if (HAS_GSAP && !RM) { gsap.to('.pm-backdrop', { opacity: 0, duration: 0.3 }); gsap.to('.pm-win', PHONE ? { yPercent: 100, duration: 0.4, ease: 'power2.in', onComplete: done } : { opacity: 0, y: 16, duration: 0.3, ease: 'power2.in', onComplete: done }); } else done();
  }
  document.addEventListener('click', function (e) {
    var ib = e.target.closest('.pkg-i');
    if (ib) { var bx = ib.parentNode.querySelector('.pkg-info'); closeTips(bx); if (bx) { var on = !bx.classList.contains('on'); bx.classList.toggle('on', on); ib.classList.toggle('on', on); ib.setAttribute('aria-expanded', String(on)); } return; }
    if (!e.target.closest('.pkg-info')) closeTips();
    var o = e.target.closest('[data-pkg]'); if (o) { e.preventDefault(); openPm(o.dataset.pkg); return; }
    var solCard = e.target.closest('.sol'); if (solCard) { var sb = solCard.querySelector('[data-pkg]'); if (sb) { e.preventDefault(); openPm(sb.dataset.pkg); return; } }
    var c = e.target.closest('[data-close]');
    if (c && !pm.hidden) {
      if (c.dataset.sol) prefill(c.dataset.sol, c.dataset.size);
      var toSurvey = c.getAttribute('href') === '#survey';
      if (toSurvey) e.preventDefault();
      closePm(toSurvey ? function () {
        goTo('#survey');
        setTimeout(function () { var n = $('#fName'); if (n) n.focus({ preventScroll: true }); }, RM ? 0 : 900);
      } : null);
    }
  });
  $('.pm-tabs').addEventListener('click', function (e) { var b = e.target.closest('[role=tab]'); if (b) selectTab(b.dataset.tab); });
  $('.pm-tabs').addEventListener('keydown', function (e) {
    var tabs = $$('.pm-tabs [role=tab]'), i = tabs.indexOf(document.activeElement);
    var n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (n && i > -1) { e.preventDefault(); selectTab(tabs[(i + n + tabs.length) % tabs.length].dataset.tab, true); }
  });
  document.addEventListener('keydown', function (e) {
    if (pm.hidden) return;
    if (e.key === 'Escape') { if ($('.pkg-info.on')) { closeTips(); return; } closePm(); return; }
    if (e.key === 'Tab') { // keep focus inside the dialog
      var f = $$('button, a[href], input, select', pm).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  /* ---------- Navigation ---------- */
  var mnav = $('#mnav'), burger = $('#burger');
  function closeMnav() { mnav.hidden = true; setPk(false); document.documentElement.classList.remove('menu-open'); burger.setAttribute('aria-expanded', 'false'); }
  function placeMnav() { var h = $('#nav'); if (h) mnav.style.top = Math.max(0, Math.floor(h.getBoundingClientRect().bottom) - 1) + 'px'; }  // 1px tuck under the header edge: no sliver of page between header and menu
  var mnavRaf = 0; function mnavFollow() { if (mnav.hidden) { mnavRaf = 0; return; } placeMnav(); mnavRaf = requestAnimationFrame(mnavFollow); }
  burger.addEventListener('click', function () { var open = mnav.hidden; if (open) placeMnav(); mnav.hidden = !open; if (open && !mnavRaf) mnavRaf = requestAnimationFrame(mnavFollow); document.documentElement.classList.toggle('menu-open', open); burger.setAttribute('aria-expanded', String(open)); });
  window.addEventListener('resize', function () { if (!mnav.hidden) placeMnav(); });
  window.addEventListener('scroll', function () { if (!mnav.hidden) placeMnav(); }, { passive: true });
  function setPk(open) { var l = $('#mnavPkList'), b = $('#mnavPk'); if (!l || !b) return; l.hidden = !open; b.setAttribute('aria-expanded', String(open)); }
  mnav.addEventListener('click', function (e) {
    var t = e.target.closest('#mnavPk'); if (t) { setPk(t.getAttribute('aria-expanded') !== 'true'); return; }
    if (e.target.closest('a, button')) { closeMnav(); setPk(false); }
  });
  /* Solar Solutions dropdown: opens on hover; a click or Enter toggles it; it closes on mouse leave, outside click, Esc or picking an item */
  var dd = $('.dd'), ddBtn = $('.dd-btn');
  function ddSet(open) { dd.classList.toggle('open', open); dd.classList.toggle('shut', !open); ddBtn.setAttribute('aria-expanded', String(open)); }
  ddBtn.addEventListener('click', function () { ddSet(!dd.classList.contains('open')); });
  dd.addEventListener('mouseleave', function () { ddSet(false); });
  dd.addEventListener('mouseenter', function () { dd.classList.remove('shut'); });
  dd.addEventListener('click', function (e) { if (e.target.closest('.dd-panel button')) { ddSet(false); ddBtn.blur(); } });
  document.addEventListener('click', function (e) { if (!dd.contains(e.target) && dd.classList.contains('open')) ddSet(false); });
  dd.addEventListener('keydown', function (e) { if (e.key === 'Escape') { ddSet(false); ddBtn.focus(); } });
  dd.addEventListener('focusout', function (e) { if (!dd.contains(e.relatedTarget)) ddSet(false); });
  function goTo(h) { var t = $(h); if (!t) return; if (lenis) lenis.scrollTo(t, { offset: -80 }); else t.scrollIntoView({ behavior: RM ? 'auto' : 'smooth' }); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]'); if (!a || a.hasAttribute('data-close')) return;
    var h = a.getAttribute('href'); if (h.length < 2) return; e.preventDefault(); closeMnav(); goTo(h);
  });
  $('#yr').textContent = new Date().getFullYear();

  /* Phone action bar appears once 70% of the hero has scrolled past, and hides again above that point */
  var mbar = $('.mbar'), heroEl = $('.hero'), barTick = false;
  function barCheck() {
    barTick = false;
    var limit = heroEl.offsetTop + heroEl.offsetHeight * 0.7;
    var on = mbar.classList.contains('show');   // show past the hero, hide only well above it, so the bar never flickers at the edge
    if (!on && window.scrollY >= limit) mbar.classList.add('show');
    else if (on && window.scrollY < limit - 120) mbar.classList.remove('show');
    // Back-to-top appears once the savings calculator (financial feasibility tool) reaches mid-screen
    totop.classList.toggle('show', window.scrollY + window.innerHeight * 0.5 >= calcEl.offsetTop);
  }
  var totop = $('#totop'), calcEl = $('#calculator');
  setTimeout(barCheck, 0);
  totop.addEventListener('click', function () { if (lenis) lenis.scrollTo(0, { duration: 1.4 }); else window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' }); totop.blur(); });
  window.addEventListener('scroll', function () { if (!barTick) { barTick = true; requestAnimationFrame(barCheck); } }, { passive: true });
  window.addEventListener('resize', barCheck);

  /* ---------- System calculator: daytime load, night-time load and bill in; plant, panels, battery, savings and payback out ---------- */
  // Estimate settings (one place to change them). Figures are guidance only: the final design comes after the site survey.
  // Sizing follows Ace Solar's engineers: the panels give about 80% of their rating (derate), and that output must run the
  // daytime load and, at the same time, charge the battery at the night-time load's rate (it recharges over about
  // chargeHours of sun, the same hours it covers at night). The bill check makes sure the system also covers the units on the bill.
  // Example: 4 kW day + 2 kW night -> (4 + 2) / 0.8 = 7.5 kW -> 8 kW system -> 13 panels of 645 W (8.4 kWp).
  var CALC = { panelW: 645, derate: 0.8, chargeHours: 6, yearKwh: 1450, backupHours: 6, usable: 0.9, tariff: 60, plantPerKw: 172800, batPerKwh: 60000, panelM2: 2.7 };
  var bill = $('#bill'), dayL = $('#dayLoad'), nightL = $('#nightLoad'), calcOut = $('#calcOut'), last = null, calcMode = 'own', lastPreset = '10 Marla';
  var kwTxt = function (v) { return (Math.round(v * 10) / 10) + ' kW'; };
  function hint(v, steps) { for (var i = 0; i < steps.length; i++) if (v <= steps[i][0]) return steps[i][1]; return steps[steps.length - 1][1]; }
  function inputs() {
    var b = +bill.value, d = +dayL.value, n = +nightL.value;
    $('#billOut').textContent = 'PKR ' + fmt(b) + (b >= 250000 ? '+' : '');
    $('#dayOut').textContent = kwTxt(d); $('#nightOut').textContent = kwTxt(n);
    [bill, dayL, nightL].forEach(function (r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min) * 100) + '%'); });
    $('#dayHint').textContent = hint(d, [[1.5, 'Fans, lights, fridge and TV'], [3, 'Fans, lights, fridge and one AC'], [5, 'Two ACs, water pump and appliances'], [8, 'A large home with three or four ACs'], [14, 'A very large home or a small shop or office'], [99, 'A commercial or industrial daytime load']]);
    $('#nightHint').textContent = n === 0 ? 'No night-time load: a grid-tied system with no battery' : hint(n, [[1, 'Fans, lights, fridge and Wi-Fi'], [2, 'Fans, lights, fridge and one AC'], [3.5, 'Two ACs and appliances'], [6, 'A large home running several ACs overnight'], [99, 'A heavy night-time load']]);
    $$('.presets button').forEach(function (x) { x.classList.toggle('on', +x.dataset.bill === b && +x.dataset.day === d && +x.dataset.night === n); });
    if (calcOut.dataset.state === 'ready') calcOut.dataset.state = 'stale';
  }
  function compute() {
    var b = +bill.value, d = +dayL.value, n = +nightL.value, C = CALC;
    var units = b / C.tariff, annualUnits = units * 12;
    var bat = n > 0 ? Math.max(5, Math.ceil(n * C.backupHours / C.usable / 2.5) * 2.5) : 0;
    var chargeKw = n * C.backupHours / C.chargeHours;            // battery charging power while the sun is up
    var loadKw = (d + chargeKw) / C.derate, billKw = annualUnits / C.yearKwh;
    var systemKw = Math.ceil(Math.max(loadKw, billKw) - 1e-9);   // rounded up to the next whole kW, as Ace sizes systems
    var panels = Math.max(3, Math.ceil(systemKw * 1000 / C.panelW - 1e-9)), plant = panels * C.panelW / 1000;
    var offset = Math.min(plant * C.yearKwh, annualUnits), save = Math.round(offset * C.tariff / 1000) * 1000;
    var cost = plant * C.plantPerKw + bat * C.batPerKwh, pay = save > 0 ? cost / save : 0;
    return { b: b, d: d, n: n, bat: bat, panels: panels, plant: plant, save: save, pay: pay };
  }
  function calc(quiet) {
    var r = compute(); r.mode = modeText(); last = r;
    $('#oKw').textContent = (Math.round(r.plant * 100) / 100) + ' kWp';
    $('#oType').textContent = (r.bat ? 'Hybrid system with battery backup' : 'Grid-tied Net Billing system') + ', sized for your load and bill';
    $('#oPan').textContent = r.panels + ' panels';
    $('#oPanSub').textContent = C_panelText(r.panels);
    $('#oBat').textContent = r.bat ? r.bat + ' kWh' : 'No battery';
    $('#oBatSub').textContent = r.bat ? 'Lithium backup for about ' + CALC.backupHours + ' hours of your night-time load' : 'Not needed with no night-time load';
    $('#oSave').textContent = 'PKR ' + fmt(r.save);
    $('#oPay').textContent = r.pay.toFixed(1) + ' years';
    $('#oFree').textContent = 'Then free electricity for a lifetime';
    $('#fSize').value = (Math.round(r.plant * 10) / 10) + ' kWp, ' + r.panels + ' panels' + (r.bat ? ', ' + r.bat + ' kWh battery' : ', no battery') + ' (day ' + kwTxt(r.d) + ', night ' + kwTxt(r.n) + ')';
    calcOut.dataset.state = 'ready';
    calcOut.classList.remove('pop'); void calcOut.offsetWidth; calcOut.classList.add('pop');
    if (!quiet && window.innerWidth <= 1180) calcOut.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
  }
  function C_panelText(n) { return CALC.panelW + ' W Tier-1 modules, about ' + Math.round(n * CALC.panelM2) + ' m\u00b2 of roof'; }
  [bill, dayL, nightL].forEach(function (r) { r.addEventListener('input', inputs); });
  $('.presets').addEventListener('click', function (e) { var x = e.target.closest('button'); if (!x) return; lastPreset = $('b', x).textContent; bill.value = x.dataset.bill; dayL.value = x.dataset.day; nightL.value = x.dataset.night; inputs(); });
  $('#calcGo').addEventListener('click', function () { calc(); });
  inputs(); calcOut.dataset.state = 'empty';
  // Two calculators in tabs: "Use my own figures" (sliders) and "Start from a typical home" (home cards plus the same sliders to fine-tune)
  var tabs = $$('.calc-tabs [role=tab]'), panel = $('#calcPanel');
  function setTab(t, focus) {
    calcMode = t.dataset.mode; panel.dataset.mode = calcMode; panel.setAttribute('aria-labelledby', t.id);
    tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
    if (focus) t.focus();
    if (calcOut.dataset.state === 'ready') calcOut.dataset.state = 'stale';
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { setTab(t); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; e.preventDefault();
      setTab(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
    });
  });
  function modeText() {
    if (calcMode === 'own') return 'Own figures';
    var on = $('.presets button.on');
    return 'Typical home: ' + (on ? $('b', on).textContent : lastPreset + ', fine-tuned');
  }

  // "Lock in this size": the calculated system travels into the survey form (summary box, hidden fields, bill range and solution)
  var CF = { hcMode: 'mode', hcDay: 'day', hcNight: 'night', hcBill: 'bill', hcPlant: 'plant', hcPanels: 'panels', hcBat: 'bat', hcSave: 'save', hcPay: 'pay' };
  function calcFields(r) {
    return { mode: r.mode, day: kwTxt(r.d), night: kwTxt(r.n), bill: 'PKR ' + fmt(r.b) + (r.b >= 250000 ? '+' : ''),
      plant: (Math.round(r.plant * 100) / 100) + ' kWp', panels: r.panels + ' x ' + CALC.panelW + ' W', bat: r.bat ? r.bat + ' kWh' : 'No battery',
      save: 'PKR ' + fmt(r.save) + ' a year', pay: r.pay.toFixed(1) + ' years' };
  }
  function clearCalcBox() {
    $('#fCalc').hidden = true; $('#fcGrid').innerHTML = '';
    Object.keys(CF).forEach(function (id) { $('#' + id).value = ''; });
  }
  $('#calcCta').addEventListener('click', function () {
    if (calcOut.dataset.state !== 'ready' || !last) calc(true);
    var r = last, f = calcFields(r);
    var opt = $$('#fBill option').filter(function (o) { return o.value; });
    var idx = r.b < 40000 ? 0 : r.b < 70000 ? 1 : r.b < 120000 ? 2 : r.b < 200000 ? 3 : 4;
    $('#fBill').value = opt[idx].value; $('#fBill').dispatchEvent(new Event('change'));
    var sol = $('input[name=solution][value="' + (r.bat ? 'Hybrid' : 'On-Grid') + '"]', form); if (sol) sol.checked = true;
    Object.keys(CF).forEach(function (id) { $('#' + id).value = f[CF[id]]; });
    $('#fcMode').textContent = 'From the calculator: ' + f.mode;
    $('#fcGrid').innerHTML = [['Plant size', f.plant], ['Solar panels', f.panels], ['Battery', f.bat], ['Payback', f.pay],
      ['Average daytime load', f.day], ['Average night-time load', f.night], ['Monthly bill', f.bill], ['Annual savings', f.save]]
      .map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('');
    $('#fCalc').hidden = false;
  });
  $('#fcX').addEventListener('click', function () { clearCalcBox(); $('#fSize').value = ''; });

  /* ---------- City picker: province chips narrow a type-ahead list of Pakistan's cities ---------- */
  (function () {
    var inp = $('#fArea'), list = $('#cityList'), chips = $('#provChips'), data = null, prov = null, act = -1;
    function load() { if (data) return Promise.resolve(); return fetch('pk-cities.json').then(function (r) { return r.json(); }).then(function (j) { data = j; }, function () { data = {}; }); }
    function items() {
      var q = inp.value.trim().toLowerCase(), out = [];
      Object.keys(data).forEach(function (p) { if (prov && p !== prov) return; data[p].forEach(function (c) { var i = c.toLowerCase().indexOf(q); if (!q || i > -1) out.push({ c: c, p: p, r: i }); }); });
      out.sort(function (a, b) { return (a.r > 0) - (b.r > 0) || (b.c === b.p) - (a.c === a.p) || a.c.localeCompare(b.c, undefined, { numeric: true }); });
      return out.slice(0, 8);
    }
    function lab(o) { return o.p === 'Islamabad' ? (o.c === 'Islamabad' ? 'Islamabad (ICT)' : o.c + ', Islamabad') : o.c + ', ' + o.p; }
    function show() {
      if (inp._picked) { inp._picked = false; return; }
      load().then(function () {
        var it = items(); act = -1;
        list.innerHTML = it.length ? it.map(function (o, i) { return '<li role="option" id="ct' + i + '" data-v="' + esc(lab(o)) + '"><b>' + esc(o.c) + '</b><span>' + esc(o.p) + '</span></li>'; }).join('') : '<li class="none">No match. You can type your city and continue.</li>';
        list.hidden = false; inp.setAttribute('aria-expanded', 'true');
      });
    }
    function hide() { list.hidden = true; inp.setAttribute('aria-expanded', 'false'); }
    function pick(li) { if (!li || !li.dataset.v) return; inp.value = li.dataset.v; inp._picked = true; hide(); inp.dispatchEvent(new Event('input', { bubbles: true })); inp.dispatchEvent(new Event('change', { bubbles: true })); }
    inp.addEventListener('focus', show); inp.addEventListener('input', show);
    inp.addEventListener('keydown', function (e) {
      var li = $$('li[data-v]', list); if (list.hidden || !li.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + li.length) % li.length; li.forEach(function (x, i) { x.classList.toggle('on', i === act); }); inp.setAttribute('aria-activedescendant', li[act].id); }
      else if (e.key === 'Enter' && act > -1) { e.preventDefault(); pick(li[act]); }
      else if (e.key === 'Escape') hide();
    });
    list.addEventListener('mousedown', function (e) { var li = e.target.closest('li'); if (li) { e.preventDefault(); pick(li); } });
    inp.addEventListener('blur', function () { setTimeout(hide, 120); });
    chips.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; prov = prov === b.dataset.prov ? null : b.dataset.prov;
      $$('button', chips).forEach(function (x) { x.classList.toggle('on', x.dataset.prov === prov); }); inp.focus(); show();
    });
  })();

  /* ---------- Survey form: Bootstrap-style validation, spam trap, Turnstile, Sheets via /api/lead ---------- */
  var form = $('#leadForm');
  function prefill(sol, size) {
    var map = { ongrid: 'On-Grid', hybrid: 'Hybrid', offgrid: 'Off-Grid', captive: 'Captive', bess: 'BESS' };
    var r = $('input[name=solution][value="' + map[sol] + '"]', form); if (r) r.checked = true;
    if (size) { clearCalcBox(); $('#fSize').value = size; }
  }
  var rules = {
    fName: function (v) { return v.trim().length >= 2; },
    fPhone: function (v) { var d = v.replace(/\D/g, ''); return /^(03\d{9}|923\d{9})$/.test(d); },
    fArea: function (v) { return v.trim().length >= 2; },
    fBill: function (v) { return !!v; }
  };
  function check(id) {
    var el = $('#' + id), ok = rules[id](el.value), f = el.closest('.field');
    f.classList.toggle('is-invalid', !ok); f.classList.toggle('is-valid', ok); el.setAttribute('aria-invalid', String(!ok));
    var fb = $('.fb[data-for="' + id + '"]'); fb.id = 'fb-' + id; el.setAttribute('aria-describedby', fb.id);
    return ok;
  }
  Object.keys(rules).forEach(function (id) {
    var el = $('#' + id);
    el.addEventListener('blur', function () { if (el.value) check(id); });
    el.addEventListener('input', function () { if (el.closest('.field').classList.contains('is-invalid')) check(id); });
    el.addEventListener('change', function () { check(id); });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var bad = Object.keys(rules).filter(function (id) { return !check(id); });
    var err = $('#fErr'); err.hidden = true;
    if (bad.length) { $('#' + bad[0]).focus(); return; }
    var btn = $('#fSubmit'); btn.disabled = true; $('.lbl', btn).textContent = 'Sending...';
    // Give the security check up to 6 seconds to finish, then send either way (the server has the final say).
    var waitToken = function () {
      return new Promise(function (res) {
        var t0 = Date.now();
        (function poll() {
          var i = $('[name="cf-turnstile-response"]', form);
          if ((i && i.value) || !window.turnstile || Date.now() - t0 > 6000) return res();
          setTimeout(poll, 200);
        })();
      });
    };
    var data;
    waitToken().then(function () {
      data = Object.fromEntries(new FormData(form).entries());
      data.page = location.href; data.submittedAt = new Date().toISOString(); try { data.via = sessionStorage.getItem('ace-via') || ''; } catch (x) {}
      return fetch('/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || 'send'); return j; }); })
      .then(function () {
        $('#okName').textContent = data.name.trim().split(' ')[0]; $('#okPhone').textContent = data.phone;
        $('#fBody').hidden = true; $('#fOk').hidden = false;
        if (HAS_GSAP && !RM) gsap.from('#fOk > *', { opacity: 0, y: 12, duration: 0.8, stagger: 0.08, ease: E });
      })
      .catch(function (ex) {
        var why = ex && ex.message && ex.message !== 'send' && ex.message !== 'Failed to fetch' ? esc(ex.message) + ' ' : '';
        err.innerHTML = why + 'Sorry, we could not send your request just now. Please <a href="https://wa.me/' + (C ? C.contact.whatsapp : '923340555295') + '" target="_blank" rel="noopener">message us on WhatsApp</a> or call ' + esc(C ? C.contact.phones[0] : '0334-0555295') + '.';
        err.hidden = false;
      })
      .then(function () { btn.disabled = false; $('.lbl', btn).textContent = 'Book free engineer survey'; if (window.turnstile) try { window.turnstile.reset(); } catch (x) {} });
  });
  var msg = $('#fMsg'), msgCount = $('#fMsgCount');
  if (msg) msg.addEventListener('input', function () { msgCount.textContent = msg.value.length + ' / 600'; });
  $('#fAgain').addEventListener('click', function () { form.reset(); if (msgCount) msgCount.textContent = '0 / 600'; $$('.field', form).forEach(function (f) { f.classList.remove('is-valid', 'is-invalid'); }); $('#fOk').hidden = true; $('#fBody').hidden = false; clearCalcBox(); });

  /* ---------- Frame sequences: scroll-scrubbed films drawn to a canvas (smooth both ways, no video seeking) ---------- */
  // Frames load in passes (every 8th, then 4th, 2nd, rest) so the film is scrubbable early and sharpens as it fills in.
  function FrameSeq(canvas) {
    var base = canvas.dataset.seq + (PHONE ? '/m/' : '/d/'), n = +(PHONE ? canvas.dataset.nM : canvas.dataset.nD);
    var imgs = new Array(n), ok = new Array(n), ctx = canvas.getContext('2d'), self = this, drawn = -1, ready = false;
    this.n = n; this.cur = 0; this.target = 0;
    function url(i) { return base + String(i + 1).padStart(3, '0') + '.webp'; }
    function size() {
      var r = canvas.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, PHONE ? 2 : 1.5);
      canvas.width = Math.max(1, Math.round(r.width * d)); canvas.height = Math.max(1, Math.round(r.height * d)); drawn = -1; self.render(true);
    }
    function nearest(i) { for (var k = 0; k < n; k++) { if (ok[i - k]) return i - k; if (ok[i + k]) return i + k; } return -1; }
    this.render = function (force) {
      var i = nearest(Math.round(self.cur * (n - 1)));
      if (i < 0 || (i === drawn && !force)) return;
      var im = imgs[i], cw = canvas.width, ch = canvas.height, sc = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      var w = im.naturalWidth * sc, h = im.naturalHeight * sc;
      ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h); drawn = i;
      if (!ready) { ready = true; canvas.classList.add('on'); if (self.onReady) self.onReady(); }
    };
    function loadOne(i) {
      return new Promise(function (res) {
        var im = new Image(); im.decoding = 'async'; im.src = url(i);
        var done = function () { imgs[i] = im; ok[i] = true; self.render(); res(); };
        (im.decode ? im.decode() : new Promise(function (r, j) { im.onload = r; im.onerror = j; })).then(done, function () { res(); });
      });
    }
    function pass(idx, onEach) { // up to 6 requests at a time
      var q = idx.slice(), active = 0;
      return new Promise(function (res) {
        if (!q.length) return res();
        function next() { if (!q.length) { if (!active) res(); return; } active++; loadOne(q.shift()).then(function () { active--; if (onEach) onEach(); next(); }); }
        for (var k = 0; k < 6; k++) next();
      });
    }
    this.load = function (onFirstPass, onProgress) {
      var all = []; for (var i = 0; i < n; i++) all.push(i);
      var p1 = all.filter(function (i) { return i % 8 === 0; }), got = 0;
      return pass(p1, function () { got++; if (onProgress) onProgress(got / p1.length); }).then(function () {
        if (onFirstPass) onFirstPass();
        return pass(all.filter(function (i) { return i % 4 === 0 && i % 8; }));
      }).then(function () { return pass(all.filter(function (i) { return i % 2 === 0 && i % 4; })); })
        .then(function () { return pass(all.filter(function (i) { return i % 2; })); });
    };
    window.addEventListener('resize', size); size();
  }
  // One shared ticker eases each film toward its scroll position, so fast scrolling glides instead of jumping.
  var SEQS = [];
  function tickSeqs() { SEQS.forEach(function (q) { var d = q.target - q.cur; if (Math.abs(d) > 0.0004) { q.cur += d * 0.16; q.render(); } }); }

  /* ---------- Loader: the Ace sun ring charges with the real film download, then a zoom-through into the hero ---------- */
  function buildRing() {
    var svg = $('#ldRing'), n = 36, base = '', fill = '', cx = 100, cy = 100, r1 = 64, r2 = 99;
    var p = function (r, a) { var t = (a - 90) * Math.PI / 180; return (cx + r * Math.cos(t)).toFixed(2) + ',' + (cy + r * Math.sin(t)).toFixed(2); };
    for (var i = 0; i < n; i++) {
      var a0 = (i / n) * 309 + 114, a1 = a0 + 309 / n - 2.8; // 309 degree arc, open on the right like the Ace mark
      var pts = p(r1, a0) + ' ' + p(r2, a0) + ' ' + p(r2, a1) + ' ' + p(r1, a1);
      base += '<polygon class="seg" points="' + pts + '"/>'; fill += '<polygon class="seg-on" points="' + pts + '"/>';
    }
    svg.innerHTML = base + fill;
    return $$('.seg-on', svg);
  }
  function runLoader(hero, done) {
    var L = $('#loader'), seen = false, started = performance.now(), real = 0, shown = 0, loaded = false, out = false;
    try { seen = sessionStorage.getItem('ace-ld') === '1'; } catch (x) {}
    if (/[?&](skip|pkg)=/.test(location.search)) seen = true;
    var finish = function () { L.classList.add('gone'); document.body.classList.remove('is-loading'); done(); };
    var startFilm = function () { if (hero) hero.load(function () { loaded = true; }, function (f) { real = f; }); else loaded = true; };
    if (seen || RM || !HAS_GSAP) { startFilm(); finish(); return; }
    try { sessionStorage.setItem('ace-ld', '1'); } catch (x) {}
    var segs = buildRing(), pct = $('#ldPct'), n = segs.length;
    startFilm();
    function outro() {
      if (out) return; out = true; gsap.ticker.remove(charge);
      segs.forEach(function (sg) { sg.style.opacity = 1; }); pct.textContent = '100';
      gsap.timeline({ onComplete: finish })
        .to('.ld-logo', { clipPath: 'inset(0 0 0 0%)', duration: 0.9, ease: 'power3.inOut' }, 0)
        .to('.ld-meta', { opacity: 0, duration: 0.3 }, 0.5)
        .to('.ld-ring', { opacity: 0, duration: 0.4 }, 0.7)
        .to('.ld-core', { scale: 6, opacity: 0, duration: 0.9, ease: 'power3.in' }, 1.0)
        .to('#loader', { clipPath: 'circle(0% at 50% 46%)', duration: 0.9, ease: 'power3.inOut' }, 1.1);
    }
    function charge() {
      var t = (performance.now() - started) / 1000;
      // The charge follows the real download but never faster than a calm 1.4 s sweep; after 8 s it completes anyway.
      var target = Math.min(loaded ? 1 : real * 0.97, t / 1.4);
      if (t > 8) target = 1;
      shown += (target - shown) * 0.09;
      if (target === 1 && shown > 0.995) shown = 1;
      var f = shown * n;
      for (var i = 0; i < n; i++) segs[i].style.opacity = Math.max(0, Math.min(1, f - i));
      pct.textContent = Math.round(shown * 100);
      if (shown === 1) outro();
    }
    gsap.ticker.add(charge);
    $('#ldSkip').addEventListener('click', outro);
  }

  function motion() {
    if (!HAS_GSAP) { document.documentElement.classList.remove('js'); return; }
    gsap.registerPlugin(ScrollTrigger);
    if (!RM && window.Lenis) {
      lenis = new Lenis({ duration: 1.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0);
    }
    ScrollTrigger.create({ start: 80, onUpdate: function (s) { $('#nav').classList.toggle('solid', s.scroll() > 80); } });

    // Hero entrance
    var heroIn = gsap.timeline({ defaults: { ease: E } });
    heroIn.from('.hero-copy .kicker', { opacity: 0, y: 12, duration: 0.8 })
      .from('.hero .h-xl .ln>span', { yPercent: 110, duration: 1.1, stagger: 0.08 }, 0.05)
      .from('.hero .lead, .hero-ctas', { opacity: 0, y: 12, duration: 1, stagger: 0.1 }, 0.4)
      .from('.sys-card', { opacity: 0, y: 24, duration: 1.1 }, 0.5)
      .from('.cv-line', { strokeDasharray: 400, strokeDashoffset: 400, duration: 1.6, ease: 'power2.inOut' }, 0.7)
      .from('.cv-fill', { opacity: 0, duration: 1 }, 1.1);
    if (RM) heroIn.progress(1);

    // Example system card: drag the dot along the solar curve (or tap a point, or use the arrow keys) to see another time of day
    gsap.ticker.add(tickSeqs);
    (function () {
      var plot = $('#scPlot'); if (!plot) return;
      var path = $('.cv-line'), dot = $('#scDot'), len = path.getTotalLength(), N = 300, pts = [], t = 0.18, dragging = false;
      for (var i = 0; i <= N; i++) pts.push(path.getPointAtLength(len * i / N));
      var yAt = function (x) {
        var lo = 0, hi = N;
        while (hi - lo > 1) { var m = (lo + hi) >> 1; if (pts[m].x < x) lo = m; else hi = m; }
        var a = pts[lo], b = pts[hi], f = b.x === a.x ? 0 : (x - a.x) / (b.x - a.x);
        return a.y + (b.y - a.y) * f;
      };
      var clock = function (h) {
        var hh = Math.floor(h), mm = Math.round((h - hh) * 60); if (mm === 60) { hh++; mm = 0; }
        var ap = hh >= 12 ? 'PM' : 'AM', h12 = hh % 12 || 12;
        return h12 + ':' + (mm < 10 ? '0' : '') + mm + ' ' + ap;
      };
      var fmtKw = function (v) { return v >= 100 ? String(Math.round(v)) : v.toFixed(1); };
      var SEASON = { summer: { start: 6, end: 18, peak: 0.84, bill: 90 }, winter: { start: 7, end: 17, peak: 0.70, bill: 75 } };
      var SUB = { hybrid: 'Residential, battery backup, near-zero WAPDA bill', ongrid: 'Net Billing, no battery, extra units credited against your bill', offgrid: 'Standalone with batteries, no grid connection and no grid bill' };
      var kwIn = $('#scKw'), typeSel = $('#scType'), season = 'summer', kw = 15, type = 'hybrid';
      var seasonBtns = $$('.sc-season button');
      var timeBox = $('#scTime'), readEl = $('#scRead'), stFill = $('#stFill'), stMark = $('#stMark'), stTicks = $('#stTicks'), stLabels = $('#stLabels'), ticksFor = '';
      var set = function (v) {
        t = Math.min(0.98, Math.max(0.02, v));
        var S = SEASON[season], hour = S.start + (S.end - S.start) * t;
        var sun = Math.sin(Math.PI * t), peakKw = kw * S.peak, yieldKw = peakKw * sun;
        var x = 300 * t, y = yAt(x);
        dot.style.left = (x / 300 * 100) + '%'; dot.style.top = (y / 90 * 100) + '%';
        $('#yieldAt').textContent = 'at ' + clock(hour) + ', ' + (season === 'summer' ? 'summer' : 'winter');
        $('#yieldNow').textContent = fmtKw(yieldKw);
        $('#scSub').textContent = SUB[type];
        $('#axStart').textContent = clock(S.start); $('#axEnd').textContent = clock(S.end);
        $('#axPeak').textContent = 'Peak at midday, ' + fmtKw(peakKw) + ' kW';
        $('#scRead').textContent = clock(hour);
        // Time line under the curve: the green time rides along it with the dot
        var pct = t * 100, tw = timeBox.clientWidth, lw = readEl.offsetWidth, lx = tw * t;
        stFill.style.width = pct + '%'; stMark.style.left = pct + '%';
        readEl.style.transform = 'translateX(' + Math.max(0, Math.min(tw - lw, lx - lw / 2)) + 'px)';
        if (ticksFor !== season) {
          ticksFor = season; var hrs = S.end - S.start, h = '';
          for (var k = 0; k <= hrs; k++) h += '<i style="left:' + (k / hrs * 100) + '%"' + (k * 2 === hrs ? ' class="mid"' : '') + '></i>';
          stTicks.innerHTML = h;
          // Hour labels every 2 hours (6 AM, 8 AM ... 6 PM in summer; 7 AM ... 5 PM in winter)
          var lb = '';
          for (var q = 0; q <= hrs; q += 2) {
            var hr = S.start + q, cls = q === 0 ? ' class="first"' : (q + 2 > hrs && q === hrs ? ' class="last"' : '');
            lb += '<span style="left:' + (q / hrs * 100) + '%"' + cls + '>' + ((hr % 12) || 12) + ' ' + (hr >= 12 ? 'PM' : 'AM') + '</span>';
          }
          stLabels.innerHTML = lb;
        }
        dot.setAttribute('aria-valuemin', S.start * 60); dot.setAttribute('aria-valuemax', S.end * 60);
        dot.setAttribute('aria-valuenow', Math.round(hour * 60));
        dot.setAttribute('aria-valuetext', clock(hour) + ', output ' + fmtKw(yieldKw) + ' kW');
      };
      kwIn.addEventListener('input', function () {
        var v = parseFloat(kwIn.value);
        if (isFinite(v) && v > 0) { kw = Math.min(1000, v); set(t); }
      });
      kwIn.addEventListener('blur', function () { kwIn.value = String(kw); });
      typeSel.addEventListener('change', function () { type = typeSel.value; set(t); });
      seasonBtns.forEach(function (bn) {
        bn.addEventListener('click', function () {
          season = bn.getAttribute('data-season');
          seasonBtns.forEach(function (o) { var on = o === bn; o.classList.toggle('on', on); o.setAttribute('aria-pressed', on ? 'true' : 'false'); });
          set(t);
        });
      });
      var fromPointer = function (e) { var r = plot.getBoundingClientRect(); set((e.clientX - r.left) / r.width); };
      plot.addEventListener('pointerdown', function (e) { dragging = true; dot.classList.add('on'); try { plot.setPointerCapture(e.pointerId); } catch (x) {} fromPointer(e); e.preventDefault(); });
      plot.addEventListener('pointermove', function (e) { if (dragging) fromPointer(e); });
      var end = function () { dragging = false; dot.classList.remove('on'); };
      plot.addEventListener('pointerup', end); plot.addEventListener('pointercancel', end);
      var fromTime = function (e) { var r = timeBox.getBoundingClientRect(); set((e.clientX - r.left) / r.width); };
      timeBox.addEventListener('pointerdown', function (e) { dragging = true; dot.classList.add('on'); try { timeBox.setPointerCapture(e.pointerId); } catch (x) {} fromTime(e); e.preventDefault(); });
      timeBox.addEventListener('pointermove', function (e) { if (dragging) fromTime(e); });
      timeBox.addEventListener('pointerup', end); timeBox.addEventListener('pointercancel', end);
      window.addEventListener('resize', function () { set(t); });
      dot.addEventListener('keydown', function (e) {
        var step = { ArrowLeft: -0.025, ArrowDown: -0.025, ArrowRight: 0.025, ArrowUp: 0.025, PageDown: -0.1, PageUp: 0.1 }[e.key];
        if (e.key === 'Home') { set(0.02); e.preventDefault(); } else if (e.key === 'End') { set(0.98); e.preventDefault(); }
        else if (step) { set(t + step); e.preventDefault(); }
      });
      set(t);
    })();

    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: 0.6 } })
      .to('.scroll-cue', { opacity: 0, duration: 0.1 }, 0);

    // Line-masked headlines and calm reveals
    $$('.reveal-lines').forEach(function (h) { gsap.from($$('.ln>span', h), { yPercent: 110, duration: 1.1, stagger: 0.08, ease: E, scrollTrigger: { trigger: h, start: 'top 85%' } }); });
    var batch = function (sel, stag) { ScrollTrigger.batch(sel, { start: 'top 88%', once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 1, delay: 0.1, stagger: stag || 0.08, ease: E }); } }); };
    if (!RM) { gsap.set('.cred, .sol, .calc-in, .pk-tile, .why-card, .rev, .brand-grid .bl, .off-card, .map, .form, .sv-list li', { opacity: 0 }); batch('.cred'); batch('.sol', 0.1); batch('.calc-in'); batch('.pk-tile'); batch('.brand-grid .bl', 0.03); batch('.why-card'); batch('.rev'); batch('.off-card, .map'); batch('.form, .sv-list li'); }
    gsap.set('.rv', { opacity: 1, y: 0 });

    // Stats count up
    $$('.cnt').forEach(function (el) {
      var to = +el.dataset.to, dec = +el.dataset.dec, o = { v: 0 };
      ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: function () {
        gsap.to(o, { v: to, duration: RM ? 0 : 2, ease: 'power3.out', onUpdate: function () { el.textContent = dec ? o.v.toFixed(dec) : fmt(o.v); } });
      } });
    });

    // Image parallax inside solution cards
    if (!RM) $$('.sol-img img').forEach(function (img) { gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: img, scrub: true } }); });

    // Backup film: a normal section, the film plays by itself while it is on screen
    var ilc = $('.il-film');
    if (!RM && ilc) {
      var IL = new FrameSeq(ilc); IL.onReady = function () { $('.il-still').style.opacity = 0; }; SEQS.push(IL);
      ScrollTrigger.create({ trigger: '.interlude', start: 'top 250%', once: true, onEnter: function () { IL.load(); } });
      var ilT = gsap.to(IL, { target: 1, duration: 9, ease: 'none', repeat: -1, yoyo: true, paused: true });
      ScrollTrigger.create({ trigger: '.interlude', start: 'top bottom', end: 'bottom top', onToggle: function (st3) { if (st3.isActive) ilT.play(); else ilT.pause(); } });
    }

    if (!RM) $$('.pr').forEach(function (p, i) {
      gsap.fromTo(p, { clipPath: 'inset(50% 0% 50% 0% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1.2, ease: E, delay: i * 0.08, scrollTrigger: { trigger: '.projects', start: 'top 75%' } });
      gsap.fromTo($('img', p), { scale: 1.25 }, { scale: 1.06, duration: 1.6, ease: E, delay: i * 0.08, scrollTrigger: { trigger: '.projects', start: 'top 75%' } });
    });
    ScrollTrigger.refresh();
  }

  /* ---------- Theme: dark or light mode. The <head> script already picked one (saved choice, else the phone setting). ---------- */
  (function theme() {
    var root = document.documentElement, sw = $('#themeSw'), meta = $('meta[name=theme-color]'), t0 = 0;
    function apply(t, animate) {
      if (animate && !RM) { root.classList.add('theme-anim'); clearTimeout(t0); t0 = setTimeout(function () { root.classList.remove('theme-anim'); }, 450); }
      root.setAttribute('data-theme', t);
      var light = t === 'light';
      Array.prototype.forEach.call(document.querySelectorAll('img[data-logo]'), function (img) { img.src = light ? 'img/ace-logo.png' : 'img/ace-logo-light.png'; });
      if (meta) meta.setAttribute('content', light ? '#ffffff' : '#070d18');
      if (sw) { sw.setAttribute('aria-checked', String(light)); sw.title = light ? 'Switch to dark mode' : 'Switch to light mode'; }
    }
    apply(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);
    if (sw) sw.addEventListener('click', function () {
      var t = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      apply(t, true);
      try { localStorage.setItem('ace-theme', t); } catch (e) {}
    });
    // Follow the phone setting live until the visitor picks a mode themselves
    if (window.matchMedia) {
      var mq = matchMedia('(prefers-color-scheme: light)');
      var onChange = function (e) { var saved; try { saved = localStorage.getItem('ace-theme'); } catch (x) {} if (!saved) apply(e.matches ? 'light' : 'dark', true); };
      if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    }
  })();

  /* ---------- Boot ---------- */
  $('#prFilters').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; PFILTER = b.dataset.f;
    $$('#prFilters button').forEach(function (x) { x.classList.toggle('on', x === b); });
    renderProjects(); ScrollTrigger.refresh();
  });
  var ready = loadContent().then(function (c) {
    C = c; applyContact(c.contact); renderStats(c.stats); renderReviews(c.testimonials); slider($('#revTrack')); renderProjects(c.projects); applyPhotos(c.photos); renderPackages(c.packages); renderBrands(c.brands);
  });
  var HERO = null;
  runLoader(HERO, function () {
    ready.then(motion, motion).then(function () { // ?pkg=hybrid opens the packages dashboard on that tab (shareable link)
      var k = (location.search.match(/[?&]pkg=(\w+)/) || [])[1]; if (k && TABS[k]) openPm(k);
    });
  });
})();
