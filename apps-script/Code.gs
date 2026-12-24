/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
/**
 * Ace Solar Energy: website form -> Google Sheets.
 * Deploy as a web app (Execute as: Me, Who has access: Anyone). The website server sends
 * { token, sheetUrl, tab, row } and this script writes the row under the matching headers.
 * An empty or new tab is laid out automatically as the full enquiries template (headers,
 * colours, filters, status drop-down, Summary and How to use tabs).
 * Set Script Properties > TOKEN to the same value as the site's SHEETS_TOKEN secret.
 */

var TAB = 'Website Leads';

// Columns, in order. "web" columns are filled by the website; "team" columns are for Ace's team.
var COLS = [
  { h: 'Submitted (PKT)', w: 170, g: 'web', text: true },
  { h: 'Source', w: 170, g: 'web', text: true },
  { h: 'Name', w: 170, g: 'web' },
  { h: 'WhatsApp', w: 130, g: 'web', text: true },
  { h: 'Area', w: 190, g: 'web' },
  { h: 'Monthly bill', w: 170, g: 'web' },
  { h: 'Solution', w: 100, g: 'web' },
  { h: 'System / package', w: 260, g: 'web', wrap: true },
  { h: 'Calculator used', w: 210, g: 'calc' },
  { h: 'Avg daytime load', w: 130, g: 'calc' },
  { h: 'Avg night-time load', w: 140, g: 'calc' },
  { h: 'Exact monthly bill', w: 140, g: 'calc' },
  { h: 'Plant size', w: 100, g: 'calc' },
  { h: 'Panels', w: 110, g: 'calc' },
  { h: 'Battery', w: 100, g: 'calc' },
  { h: 'Est. annual savings', w: 170, g: 'calc' },
  { h: 'Payback', w: 100, g: 'calc' },
  { h: 'Page', w: 220, g: 'web' },
  { h: 'Message', w: 320, g: 'web', wrap: true },
  { h: 'Added by', w: 150, g: 'web' },
  { h: 'Status', w: 130, g: 'team' },
  { h: 'Assigned to', w: 140, g: 'team' },
  { h: 'Notes', w: 280, g: 'team', wrap: true }
];
// Same follow-up stages as the website dashboard.
var STATUSES = ['New', 'Contacted', 'Survey booked', 'Quoted', 'Won', 'Lost'];
var STATUS_STYLE = {
  'New': ['#fde2e2', '#991919'], 'Contacted': ['#dbeafd', '#193f99'], 'Survey booked': ['#ede4fd', '#4c1d95'],
  'Quoted': ['#fff3c6', '#8c5900'], 'Won': ['#d1efd8', '#146633'], 'Lost': ['#e5e5e5', '#595959']
};
// Where an enquiry came from (+ Added 23 Dec 2026): name, background, text colour.
var SOURCES = [['Website', '#cfe3fb', '#174a85'], ['Facebook', '#1877f2', '#ffffff'], ['Instagram', '#fce7f3', '#be185d'], ['TikTok', '#ccfbf1', '#0f766e'],
  ['LinkedIn', '#e0e7ff', '#3730a3'], ['WhatsApp', '#dcfce7', '#15803d'], ['Phone call', '#fef3c7', '#92400e'], ['Walk-in', '#f3e8ff', '#7e22ce'],
  ['Referral', '#ffedd5', '#c2410c'], ['Other', '#e5e7eb', '#374151']];
var HEAD = { web: '#0b1325', calc: '#065f46', team: '#b91c1c' };

function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!token || data.token !== token) return out({ ok: false, error: 'Not allowed' });

    var book = SpreadsheetApp.openByUrl(data.sheetUrl);
    var tabName = String(data.tab || TAB).slice(0, 60);
    var keys = Object.keys(data.row || {});
    if (!keys.length) return out({ ok: false, error: 'Empty row' });

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sheet = book.getSheetByName(tabName);
      if (!sheet) sheet = book.insertSheet(tabName);
      if (sheet.getLastRow() === 0) setupLeadsTab(book, sheet);
      var header = headerOf(sheet);
      // A field the website sends that the header does not have yet becomes a new column before the team columns
      var missing = keys.filter(function (k) { return header.indexOf(k) === -1; });
      if (missing.length) header = addColumns(sheet, header, missing);
      var row = header.map(function (h) { return data.row[h] !== undefined ? data.row[h] : ''; });
      var st = header.indexOf('Status');
      if (st > -1 && !row[st]) row[st] = 'New';
      sheet.appendRow(row);
    } finally {
      lock.releaseLock();
    }
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

function headerOf(sheet) {
  return sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0].map(String);
}

function addColumns(sheet, header, names) {
  var at = header.indexOf('Status');
  if (at === -1) {
    sheet.getRange(1, header.length + 1, 1, names.length).setValues([names]);
    styleHeader(sheet.getRange(1, header.length + 1, 1, names.length), HEAD.web);
    return header.concat(names);
  }
  sheet.insertColumnsBefore(at + 1, names.length);
  sheet.getRange(1, at + 1, 1, names.length).setValues([names]);
  styleHeader(sheet.getRange(1, at + 1, 1, names.length), HEAD.web);
  return header.slice(0, at).concat(names, header.slice(at));
}

function styleHeader(range, colour) {
  range.setBackground(colour).setFontColor('#ffffff').setFontWeight('bold').setFontSize(10)
    .setVerticalAlignment('middle').setWrap(true);
}

function colLetter(n) {
  var s = '';
  while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

/** Lays out the enquiries tab from scratch and refreshes the Summary and How to use tabs. */
function setupLeadsTab(book, sheet) {
  var n = COLS.length, rows = Math.max(sheet.getMaxRows(), 1000);
  sheet.clear();
  sheet.getBandings().forEach(function (b) { b.remove(); });
  if (sheet.getFilter()) sheet.getFilter().remove();
  sheet.setConditionalFormatRules([]);
  sheet.getProtections(SpreadsheetApp.ProtectionType.RANGE).forEach(function (p) { p.remove(); });
  if (sheet.getMaxColumns() < n) sheet.insertColumnsAfter(sheet.getMaxColumns(), n - sheet.getMaxColumns());
  if (sheet.getMaxColumns() > n) sheet.deleteColumns(n + 1, sheet.getMaxColumns() - n);
  if (sheet.getMaxRows() < rows) sheet.insertRowsAfter(sheet.getMaxRows(), rows - sheet.getMaxRows());
  sheet.getRange(1, 1, rows, n).clearDataValidations();

  sheet.getRange(1, 1, 1, n).setValues([COLS.map(function (c) { return c.h; })]);
  COLS.forEach(function (c, i) {
    styleHeader(sheet.getRange(1, i + 1), HEAD[c.g]);
    sheet.setColumnWidth(i + 1, c.w);
    var body = sheet.getRange(2, i + 1, rows - 1, 1);
    if (c.text) body.setNumberFormat('@');
    body.setWrap(!!c.wrap).setVerticalAlignment('top');
  });
  sheet.setRowHeight(1, 42);
  sheet.setFrozenRows(1);
  sheet.setFrozenColumns(3);
  sheet.setTabColor('#c61e1e');

  var all = sheet.getRange(1, 1, rows, n);
  var band = all.applyRowBanding(SpreadsheetApp.BandingTheme.LIGHT_GREY, false, false);
  band.setFirstRowColor('#ffffff').setSecondRowColor('#f4f6f8');
  all.createFilter();

  var st = COLS.map(function (c) { return c.h; }).indexOf('Status') + 1;
  var stRange = sheet.getRange(2, st, rows - 1, 1);
  stRange.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(true).build());
  var sc = COLS.map(function (c) { return c.h; }).indexOf('Source') + 1, scRange = sheet.getRange(2, sc, rows - 1, 1);
  scRange.setFontWeight('bold').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(SOURCES.map(function (x) { return x[0]; }), true).setAllowInvalid(true).build());
  sheet.setConditionalFormatRules(SOURCES.map(function (x) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextStartsWith(x[0]).setBackground(x[1]).setFontColor(x[2]).setBold(true).setRanges([scRange]).build();
  }).concat(STATUSES.map(function (s) {
    return SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(s)
      .setBackground(STATUS_STYLE[s][0]).setFontColor(STATUS_STYLE[s][1]).setBold(true).setRanges([stRange]).build();
  }), [SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=LEFT($' + colLetter(sc) + '2,7)="Website"')
      .setBackground('#eaf3ff').setFontColor('#1e293b').setRanges([sheet.getRange(2, 1, rows - 1, n)]).build()]));
  // Header row: a gentle warning if someone tries to edit it (the website matches columns by these names)
  sheet.getRange(1, 1, 1, n).protect().setDescription('Header row used by the website. Please do not rename.').setWarningOnly(true);

  setupSummary(book, colLetter(st));
  setupHowTo(book);
}

function setupSummary(book, stCol) {
  var s = book.getSheetByName('Summary') || book.insertSheet('Summary');
  s.clear();
  var src = "'" + TAB + "'!", H = COLS.map(function (c) { return c.h; });
  var nameCol = colLetter(H.indexOf('Name') + 1), plantCol = colLetter(H.indexOf('Plant size') + 1), srcCol = colLetter(H.indexOf('Source') + 1);
  var rows = [['Ace Solar Energy: enquiry summary', ''], ['Updates by itself from the Website Leads tab.', ''], ['', ''],
    ['Total enquiries', '=COUNTA(' + src + nameCol + '2:' + nameCol + ')'],
    ['From the website calculator', '=COUNTIF(' + src + plantCol + '2:' + plantCol + ',"?*")']];
  STATUSES.forEach(function (x) { rows.push([x, '=COUNTIF(' + src + stCol + '2:' + stCol + ',"' + x + '")']); });
  rows.push(['', ''], ['Enquiries by source', '']);
  SOURCES.forEach(function (x) { rows.push([x[0], '=COUNTIF(' + src + srcCol + '2:' + srcCol + ',"' + x[0] + '*")']); });
  s.getRange(1, 1, rows.length, 2).setValues(rows);
  s.getRange('A1').setFontSize(14).setFontWeight('bold');
  s.getRange('A2').setFontColor('#666666');
  s.getRange(4, 1, rows.length - 3, 1).setFontWeight('bold');
  s.getRange(4, 2, rows.length - 3, 1).setHorizontalAlignment('right').setFontWeight('bold');
  s.setColumnWidth(1, 260); s.setColumnWidth(2, 90);
  s.setTabColor('#0b1325');
}

function setupHowTo(book) {
  var s = book.getSheetByName('How to use') || book.insertSheet('How to use');
  s.clear();
  var lines = [
    'How this sheet works', '',
    '1. Every enquiry from the website appears as a new row in the Website Leads tab within a few seconds. Please do not rename the header row or the tab.',
    '2. Dark blue columns are the visitor\u2019s details from the website form. Please do not edit them.',
    '3. Green columns are filled when the visitor built a system in the website savings calculator and pressed "Lock in this size": calculator used, average daytime and night-time load, exact monthly bill, plant size, panels, battery, estimated annual savings and payback. They stay empty for other enquiries.',
    '4. Red columns are for your team: choose a Status from the drop-down (New, Contacted, Survey booked, Quoted, Won, Lost), write who is handling it under Assigned to, and add notes. New enquiries start as New.',
    '5. Use the filter arrows on the header row to see one status, city, solution or calculator enquiries only.',
    '6. The Summary tab counts enquiries by status, and how many came from the calculator.',
    '7. Rows marked TEST in the name are checks from the website team and can be deleted.',
    '8. The same enquiries are also kept in the website dashboard, so nothing is lost if a row is removed here.'
  ];
  s.getRange(1, 1, lines.length, 1).setValues(lines.map(function (l) { return [l]; }));
  s.getRange('A1').setFontSize(14).setFontWeight('bold');
  s.setColumnWidth(1, 900);
  s.getRange(3, 1, lines.length - 2, 1).setWrap(true).setVerticalAlignment('top');
  s.setTabColor('#999999');
}
