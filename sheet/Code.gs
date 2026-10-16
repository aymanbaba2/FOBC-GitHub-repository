/**
 * Paste this into the Apps Script attached to the FOBC Join spreadsheet.
 * After any edit: Deploy → Manage deployments → pencil → New version → Deploy.
 *
 * If rows still do not appear, paste the spreadsheet ID from the sheet URL:
 * https://docs.google.com/spreadsheets/d/THIS_PART/edit
 */
var SPREADSHEET_ID = "";
var CLUB_INBOX = "";
// Bump when this file changes, so a browser visit to the web app URL shows which version is live.
var VERSION = "2026-10-16 generic RSVP routing";
var PARTNERS_SHEET = "Partners";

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

function partnersSheet_() {
  const ss = spreadsheet_();
  let sheet = ss.getSheetByName(PARTNERS_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(PARTNERS_SHEET);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Timestamp", "Name", "Email", "Organization", "Role", "Interest", "Message", "Status"]);
    sheet.getRange(1, 1, 1, 8).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

// Partner inquiries from partners.html: their own sheet and a notification the board can act on.
function recordPartner_(p) {
  const clip = (v, n) => String(v || "").slice(0, n);
  partnersSheet_().appendRow([new Date(), clip(p.name, 120), clip(p.email, 160), clip(p.organization, 160), clip(p.role, 120), clip(p.interest, 60), clip(p.message, 2000), "New"]);
  try {
    const to = inbox_();
    if (to) {
      MailApp.sendEmail({
        to: to,
        replyTo: clip(p.email, 160),
        subject: "FOBC partner inquiry: " + (clip(p.organization, 160) || clip(p.name, 120) || "new"),
        body: "Name: " + clip(p.name, 120) + "\nEmail: " + clip(p.email, 160) + "\nOrganization: " + clip(p.organization, 160) +
          "\nRole: " + clip(p.role, 120) + "\nInterest: " + clip(p.interest, 60) + "\n\n" + clip(p.message, 2000) + "\n",
      });
    }
  } catch (mailErr) {
    // Row is saved; a blocked notification must not fail the submit.
  }
}

// Every event RSVP lands in a tab named after its event, so a new meeting needs no change here:
// the website form sends `event` ("Event title — Month Day, Year") and a `source` starting with
// "Event RSVP". Forms published before `event` existed send only `source`; LEGACY_EVENTS keeps
// their rows going to the tabs they always used. Sheet names cannot contain [ ] * ? : / \.
var LEGACY_EVENTS = [
  // [source prefix, tab, event name]
  ["Event RSVP — Kevin Johnson, Coinbase", "Kevin Johnson RSVP", "Kevin Johnson, Coinbase — September 14, 2026"],
  ["Event RSVP — Solana Across Campuses", "Solana Across Campuses RSVP", "Solana Across Campuses — September 17, 2026"],
  ["Event RSVP — DeFi Yield Strategies", "DeFi Yield Strategies RSVP", "Putting Capital to Work: Yield Strategies in DeFi — September 21, 2026"],
  ["Event RSVP — Vishal Karir — September 24, 2026", "Vishal Karir RSVP", "From Wall Street to Digital Assets: Vishal Karir, CFA — September 24, 2026"],
];

function tabFor_(eventName) {
  return eventName.replace(/[\[\]*?:\/\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 90) || "Event RSVPs";
}

// Returns true when `p` was an event RSVP and has been recorded.
function recordEventRsvp_(p) {
  const clip = (v, n) => String(v || "").slice(0, n);
  const source = String(p.source || "");
  // Join's free-text "How did you hear" field is also sent as `source`; Join always sends a class year, RSVPs never do.
  if (source.indexOf("Event RSVP") !== 0 || p.year) return false;
  let eventName = clip(p.event, 120).trim();
  let tab = eventName ? tabFor_(eventName) : "";
  if (!eventName) {
    const legacy = LEGACY_EVENTS.filter(function (r) { return source.indexOf(r[0]) === 0; })[0];
    // An RSVP for an event this script has never heard of still gets its own tab, never the Join sheet.
    eventName = legacy ? legacy[2] : clip(source.replace(/^Event RSVP\s*—?\s*/, ""), 120) || "Unnamed event";
    tab = legacy ? legacy[1] : tabFor_(eventName);
  }
  eventRsvpSheet_(tab).appendRow([new Date(), clip(p.name, 120), clip(p.email, 160), eventName]);
  try {
    const to = inbox_();
    if (to) {
      MailApp.sendEmail({
        to: to,
        subject: "FOBC event RSVP: " + (clip(p.name, 120) || "submission"),
        body: "Name: " + clip(p.name, 120) + "\nEmail: " + clip(p.email, 160) + "\nEvent: " + eventName + "\n",
      });
    }
  } catch (mailErr) {
    // Row is saved; a blocked notification must not fail the submit.
  }
  return true;
}

function recordJoin_(p) {
  const row = [new Date(), p.name || "", p.email || "", p.year || "", p.major || "", p.source || "", p.full_time || "no", p.apply_ic || "no", p.mailing_list || "no"];
  joinSheet_().appendRow(row);
  try {
    const to = inbox_();
    if (to) {
      MailApp.sendEmail({
        to: to,
        subject: "FOBC join: " + (p.name || "submission"),
        body: "Name: " + row[1] + "\nEmail: " + row[2] + "\nYear: " + row[3] + "\nMajor: " + row[4] + "\nHeard about: " + row[5] +
          "\nFull-time: " + row[6] + "\nInvestment Committee: " + row[7] + "\nMailing list: " + row[8] + "\n",
      });
    }
  } catch (mailErr) {
    // Row is already saved; do not fail the submit if mail is blocked.
  }
}

function inbox_() {
  const override = String(CLUB_INBOX || "").trim();
  if (override) return override;
  return Session.getEffectiveUser().getEmail();
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const p = payload_(e);
    if (p.kind === "partner") recordPartner_(p);
    else if (!recordEventRsvp_(p)) recordJoin_(p);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Open the web app URL in a browser to see which version is deployed.
function doGet() {
  return json_({ ok: false, error: "POST only", version: VERSION });
}
