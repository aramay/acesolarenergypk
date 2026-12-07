/*!
 * Ace Solar Energy website
 * Designed and built by Umer Masood Studio, Islamabad
 * https://umermasood.com | hello@umermasood.com
 * Copyright (c) 2026 Umer Masood Studio. Delivered to Ace Solar Energy (SMC-Pvt) Ltd;
 * use of the code is as set out in the Investment Plan. See NOTICE.md.
 */
/**
 * Ace Solar Energy: website form -> Google Sheets.
 * Deploy as a web app (Execute as: Me, Who has access: Anyone). The website server sends
 * { token, sheetUrl, tab, row } and this script appends the row to that sheet and tab,
 * creating the tab with a header row the first time. Changing the sheet link in the
 * website dashboard changes where the next enquiry lands; no code change needed.
 * Set Script Properties > TOKEN to the same value as the site's SHEETS_TOKEN secret.
 */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    var token = PropertiesService.getScriptProperties().getProperty('TOKEN');
    if (!token || data.token !== token) return out({ ok: false, error: 'Not allowed' });

    var book = SpreadsheetApp.openByUrl(data.sheetUrl);
    var tabName = String(data.tab || 'Website Leads').slice(0, 60);
    var sheet = book.getSheetByName(tabName) || book.insertSheet(tabName);
    var keys = Object.keys(data.row || {});
    if (!keys.length) return out({ ok: false, error: 'Empty row' });

    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      if (sheet.getLastRow() === 0) {
        sheet.appendRow(keys);
        sheet.getRange(1, 1, 1, keys.length).setFontWeight('bold').setBackground('#0b1325').setFontColor('#ffffff');
        sheet.setFrozenRows(1);
      }
      var header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      sheet.appendRow(header.map(function (h) { return data.row[h] !== undefined ? data.row[h] : ''; }));
    } finally {
      lock.releaseLock();
    }
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false, error: String(err && err.message || err) });
  }
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
