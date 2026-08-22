/**
 * Paste this into the Apps Script attached to the FOBC Join spreadsheet.
 * After any edit: Deploy → Manage deployments → pencil → New version → Deploy.
 *
 * If rows still do not appear, paste the spreadsheet ID from the sheet URL:
 * https://docs.google.com/spreadsheets/d/THIS_PART/edit
 */
var SPREADSHEET_ID = "";
var CLUB_INBOX = "";

function payload_(e) {
  if (e && e.postData && e.postData.contents) {
    try {
      return JSON.parse(e.postData.contents);
    } catch (err) {
      // fall through
    }
  }
  return (e && e.parameter) || {};
}

function spreadsheet_() {
  if (SPREADSHEET_ID) {
    return SpreadsheetApp.openById(SPREADSHEET_ID);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error("Set SPREADSHEET_ID in Code.gs to the ID from the Google Sheet URL.");
  }
  return active;
}

function joinSheet_() {
  const ss = spreadsheet_();
  let sheet = ss.getSheetByName("Join");
  if (!sheet) {
    sheet = ss.insertSheet("Join");
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Timestamp",
      "Name",
      "Email",
      "Year",
      "Major",
      "Heard about",
      "Full-time undergrad",
      "Investment Committee",
      "Mailing list",
    ]);
    sheet.getRange(1, 1, 1, 9).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function inbox_() {
  const override = String(CLUB_INBOX || "").trim();
  if (override) return override;
  return Session.getEffectiveUser().getEmail();
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const p = payload_(e);
    const row = [
      new Date(),
      p.name || "",
      p.email || "",
      p.year || "",
      p.major || "",
      p.source || "",
      p.full_time || "no",
      p.apply_ic || "no",
      p.mailing_list || "no",
    ];
    joinSheet_().appendRow(row);

    try {
      const to = inbox_();
      if (to) {
        MailApp.sendEmail({
          to: to,
          subject: "FOBC join: " + (p.name || "submission"),
          body:
            "Name: " + row[1] + "\n" +
            "Email: " + row[2] + "\n" +
            "Year: " + row[3] + "\n" +
            "Major: " + row[4] + "\n" +
            "Heard about: " + row[5] + "\n" +
            "Full-time: " + row[6] + "\n" +
            "Investment Committee: " + row[7] + "\n" +
            "Mailing list: " + row[8] + "\n",
        });
      }
    } catch (mailErr) {
      // Row is already saved; do not fail the submit if mail is blocked.
    }

    return ContentService
      .createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService
    .createTextOutput(JSON.stringify({ ok: false, error: "POST only" }))
    .setMimeType(ContentService.MimeType.JSON);
}
