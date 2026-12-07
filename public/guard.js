/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio, Islamabad
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
/* Copy guard for the private preview (Umer, 9 Nov 2026). Public pages only; the dashboard does not load it.
   Deters casual copying: right-click, selection, copy/cut, image drag, save/print/source/inspect shortcuts.
   Form fields stay fully usable. It cannot stop screenshots or a determined developer. */
(function () {
  var editable = function (el) {
    return !!(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
  };
  var block = function (e) { if (!editable(e.target)) { e.preventDefault(); return false; } };

  document.addEventListener('contextmenu', block);
  document.addEventListener('copy', block);
  document.addEventListener('cut', block);
  document.addEventListener('dragstart', block);
  document.addEventListener('selectstart', block);

  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase();
    var mod = e.ctrlKey || e.metaKey;
    var inField = editable(e.target);
    var blocked =
      k === 'f12' ||
      (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k')) ||   // inspect, console
      (mod && e.altKey && (k === 'i' || k === 'j' || k === 'c' || k === 'u')) ||     // Mac devtools / source
      (mod && (k === 'u' || k === 's' || k === 'p')) ||                              // view source, save, print
      (mod && !inField && (k === 'c' || k === 'x' || k === 'a'));                    // copy, cut, select all outside fields
    if (blocked) { e.preventDefault(); e.stopPropagation(); return false; }
  }, true);

  var addMark = function () {
    if (document.querySelector('.pv-wm')) return;
    var wm = document.createElement('div');
    wm.className = 'pv-wm';
    wm.setAttribute('aria-hidden', 'true');
    document.body.appendChild(wm);
  };
  if (document.body) addMark(); else document.addEventListener('DOMContentLoaded', addMark);

  window.addEventListener('beforeprint', function () { document.documentElement.classList.add('no-print'); });
  window.addEventListener('afterprint', function () { document.documentElement.classList.remove('no-print'); });
})();
