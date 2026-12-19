/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
/* Cookie and privacy choice. Shown once, on a visitor's first visit, then remembered on that device.
   Google Analytics (when it is switched on) loads only after the visitor agrees: window.aceConsent.analytics. */
(function () {
  'use strict';
  var KEY = 'ace-consent';
  var doc = document;
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { saved = null; }
  if (saved && saved.v !== 1) saved = null;

  var api = window.aceConsent = {
    analytics: !!(saved && saved.analytics),
    decided: !!saved,
    onChange: function (fn) { doc.addEventListener('ace-consent', fn); }
  };

  function store(analytics) {
    api.analytics = !!analytics; api.decided = true;
    try { localStorage.setItem(KEY, JSON.stringify({ v: 1, analytics: api.analytics, at: new Date().toISOString() })); } catch (e) {}
    doc.dispatchEvent(new CustomEvent('ace-consent', { detail: { analytics: api.analytics } }));
  }

  /* ---- the one-time pop-up ---- */
  function build() {
    var el = doc.createElement('div');
    el.className = 'cc';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-labelledby', 'ccT');
    el.setAttribute('aria-describedby', 'ccD');
    el.innerHTML =
      '<div class="cc-in">' +
      '<h2 id="ccT">Cookies and privacy</h2>' +
      '<p id="ccD">This website uses only the cookies and storage it needs to work. With your OK it will also count visits anonymously (Google Analytics, once it is switched on). Your choice is saved on this device and we will not ask again.</p>' +
      '<div class="cc-pick" hidden>' +
      '<label class="cc-row"><span><b>Essential</b><small>Theme choice and the survey form. Always on.</small></span><input type="checkbox" checked disabled aria-label="Essential, always on"></label>' +
      '<label class="cc-row"><span><b>Visit counts</b><small>Anonymous Google Analytics, only once it is switched on.</small></span><input type="checkbox" id="ccAn"></label>' +
      '</div>' +
      '<div class="cc-btns">' +
      '<button type="button" class="cc-btn cc-primary" data-a="all">Accept all</button>' +
      '<button type="button" class="cc-btn cc-sec" data-a="none">Reject non-essential</button>' +
      '<button type="button" class="cc-btn cc-ghost" data-a="choose" aria-expanded="false">Choose</button>' +
      '</div>' +
      '<p class="cc-more"><a href="privacy.html#s10">Read about cookies in our privacy policy</a></p>' +
      '</div>';
    doc.body.appendChild(el);
    var pick = el.querySelector('.cc-pick');
    var choose = el.querySelector('[data-a=choose]');
    function close() {
      el.classList.remove('cc-on');
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 400);
    }
    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-a]');
      if (!b) return;
      var a = b.getAttribute('data-a');
      if (a === 'all') { store(true); close(); }
      else if (a === 'none') { store(false); close(); }
      else if (a === 'save') { store(el.querySelector('#ccAn').checked); close(); }
      else if (a === 'choose') {
        var open = pick.hidden;
        pick.hidden = !open;
        choose.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open) {
          choose.textContent = 'Save my choices';
          choose.setAttribute('data-a', 'save');
          choose.className = 'cc-btn cc-sec';
          el.querySelector('#ccAn').focus();
        }
      }
    });
    el.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') { store(false); close(); }
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('cc-on'); }); });
  }

  function whenReady(fn) {
    var tries = 0;
    (function wait() {
      /* wait for the Ace loader to finish so the pop-up does not sit on top of it */
      if (doc.body && !doc.body.classList.contains('is-loading') || tries++ > 60) fn();
      else setTimeout(wait, 250);
    })();
  }

  function start() {
    if (!api.decided) whenReady(build);
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start); else start();

  /* ---- Google Analytics: stays off until Ace's measurement ID is set below, and then runs only after the visitor agrees ---- */
  var GA_ID = '';   /* e.g. 'G-XXXXXXXXXX', filled in on the Analytics day */
  var gaOn = false;
  function loadAnalytics() {
    if (gaOn || !GA_ID || !api.analytics) return;
    gaOn = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, { anonymize_ip: true });
    var s = doc.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    doc.head.appendChild(s);
  }
  api.onChange(loadAnalytics);
  loadAnalytics();
  /* calls and WhatsApp taps count as enquiries (only sent once analytics is on) */
  doc.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a[href]');
    if (!a || !window.gtag || !gaOn) return;
    var h = a.getAttribute('href') || '';
    if (/^tel:/i.test(h)) window.gtag('event', 'generate_lead', { method: 'call' });
    else if (/wa\.me|api\.whatsapp\.com/i.test(h)) window.gtag('event', 'generate_lead', { method: 'whatsapp' });
  });
})();
