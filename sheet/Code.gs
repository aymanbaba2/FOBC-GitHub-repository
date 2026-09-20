/**
 * Paste this into the Apps Script attached to the FOBC Join spreadsheet.
 * After any edit: Deploy → Manage deployments → pencil → New version → Deploy.
 *
 * If rows still do not appear, paste the spreadsheet ID from the sheet URL:
 * https://docs.google.com/spreadsheets/d/THIS_PART/edit
 */
var SPREADSHEET_ID = "";
var CLUB_INBOX = "";
var KEVIN_JOHNSON_RSVP_SHEET = "Kevin Johnson RSVP";
var SOLANA_ACROSS_CAMPUSES_RSVP_SHEET = "Solana Across Campuses RSVP";
var DEFI_YIELD_STRATEGIES_RSVP_SHEET = "DeFi Yield Strategies RSVP";
var VISHAL_KARIR_RSVP_SHEET = "Vishal Karir RSVP";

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

function kevinJohnsonRsvpSheet_() {
  return eventRsvpSheet_(KEVIN_JOHNSON_RSVP_SHEET);
}

function solanaAcrossCampusesRsvpSheet_() {
  return eventRsvpSheet_(SOLANA_ACROSS_CAMPUSES_RSVP_SHEET);
}

function defiYieldStrategiesRsvpSheet_() {
  return eventRsvpSheet_(DEFI_YIELD_STRATEGIES_RSVP_SHEET);
}

function eventRsvpSheet_(sheetName) {
  const ss = spreadsheet_();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Timestamp", "Name", "Email", "Event"]);
    sheet.getRange(1, 1, 1, 4).setFontWeight("bold");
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
    const source = String(p.source || "");
    const isKevinRsvp = source.indexOf("Event RSVP — Kevin Johnson, Coinbase") === 0;
    const isSolanaRsvp = source.indexOf("Event RSVP — Solana Across Campuses") === 0;
    const isDefiYieldRsvp = source.indexOf("Event RSVP — DeFi Yield Strategies") === 0;
    const isVishalRsvp = source === "Event RSVP — Vishal Karir — September 24, 2026";
    const eventName = isKevinRsvp
      ? "Kevin Johnson, Coinbase — September 14, 2026"
      : isSolanaRsvp
        ? "Solana Across Campuses — September 17, 2026"
        : isDefiYieldRsvp
          ? "Putting Capital to Work: Yield Strategies in DeFi — September 21, 2026"
          : isVishalRsvp
            ? "From Wall Street to Digital Assets: Vishal Karir, CFA — September 24, 2026"
            : "";
    const isEventRsvp = Boolean(eventName);
    const row = isEventRsvp
      ? [new Date(), p.name || "", p.email || "", eventName]
      : [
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
    (isKevinRsvp
      ? kevinJohnsonRsvpSheet_()
      : isSolanaRsvp
        ? solanaAcrossCampusesRsvpSheet_()
        : isDefiYieldRsvp
          ? defiYieldStrategiesRsvpSheet_()
          : isVishalRsvp
            ? eventRsvpSheet_(VISHAL_KARIR_RSVP_SHEET)
            : joinSheet_()).appendRow(row);

    try {
      const to = inbox_();
      if (to) {
        MailApp.sendEmail({
          to: to,
          subject: isEventRsvp
            ? "FOBC event RSVP: " + (p.name || "submission")
            : "FOBC join: " + (p.name || "submission"),
          body: isEventRsvp
            ? "Name: " + row[1] + "\n" +
              "Email: " + row[2] + "\n" +
              "Event: " + row[3] + "\n"
            : "Name: " + row[1] + "\n" +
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
