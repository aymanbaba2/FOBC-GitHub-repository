// One entry in site.json → upcoming becomes the card, form, calendar link and search data on Events.
//   node --test scripts/test/*.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import { eventCard, eventLd, navEvent, prepare, prepareAll, timeRange, upcomingHtml } from "../lib/events.mjs";

const site = JSON.parse(readFileSync(new URL("../../site/site.json", import.meta.url), "utf8"));
// The December 7, 2026 meeting, as it was published by hand before the build wrote these cards.
const last = {
  id: "last-meeting", title: "Last Meeting of the Semester", date: "2026-12-07", start: "17:30", end: "18:30", room: "Devlin 026",
  role: "FOBC general meeting · Chipotle catering · Markets",
  description: "Our last meeting of the semester, with $400 of Chipotle catering. We’ll talk through the markets and chill before finals. Open to every BC student.",
  calendar: { details: "FOBC's last meeting of the semester: $400 of Chipotle catering, a talk on the markets, and some time to chill before finals. Open to all BC students. RSVP: https://bcfintech.org/events", location: "Devlin Hall 026, Boston College" },
};
const published = readFileSync(new URL("./last-meeting-card.html", import.meta.url), "utf8");

test("the card matches the one published by hand, apart from the hooks for expiry and the button label", () => {
  const card = eventCard(prepare(last, site)).replace(/ data-ends="[^"]*"/, "").replace(/ data-rsvp-start="[^"]*"/, "").replace("RSVP for Monday", "RSVP for tonight");
  assert.equal(card.trim(), published.trim());
});
test("RSVPs keep the names the club Sheet files them under", () => {
  const card = eventCard(prepare({ ...last, title: "Can AI Break Cryptography?", sheet: "Can AI Break Cryptography", date: "2026-12-03" }, site));
  assert.match(card, /data-event="Can AI Break Cryptography — December 3, 2026"/);
  assert.match(card, /data-source="Event RSVP — Can AI Break Cryptography — December 3, 2026"/);
});
test("times carry Boston's offset, summer and winter", () => {
  assert.equal(prepare(last, site).ends, "2026-12-07T18:30:00-05:00");
  assert.equal(prepare({ ...last, date: "2027-04-12" }, site).starts, "2027-04-12T17:30:00-04:00");
  assert.equal(timeRange("11:30", "12:30"), "11:30 AM–12:30 PM");
});
test("an outside registration link replaces our form", () => {
  const e = prepare({ ...last, rsvp: "https://luma.com/example", rsvpLabel: "RSVP on Luma", rsvpOwner: "Solana" }, site);
  const card = eventCard(e);
  assert.doesNotMatch(card, /<form/);
  assert.match(card, /href="https:\/\/luma\.com\/example" target="_blank"/);
  assert.match(card, /managed by Solana/);
  assert.equal(navEvent(e).href, "https://luma.com/example");
});
test("a cancelled event keeps its card, loses its form, and tells search engines", () => {
  const e = prepare({ ...last, cancelled: "Snow day. We’ll reschedule." }, site);
  assert.match(eventCard(e), /<strong>Cancelled\.<\/strong> Snow day/);
  assert.doesNotMatch(eventCard(e), /<form|Add to Google Calendar/);
  assert.equal(eventLd(e, site).eventStatus, "https://schema.org/EventCancelled");
});
test("mistakes stop the build and name the field", () => {
  const bad = (change, message) => assert.throws(() => prepare({ ...last, ...change }, site), message);
  bad({ date: "12/7/2026" }, /date must be/);
  bad({ end: "17:00" }, /end must be after start/);
  bad({ room: "" }, /room is missing/);
  bad({ tilte: "x" }, /unknown field "tilte"/);
  bad({ visual: { src: "assets/events/x.webp" } }, /visual needs alt/);
  assert.throws(() => prepareAll({ ...site, upcoming: [last, { ...last, date: "2026-12-14" }] }), /share the id/);
});
test("events are listed in date order, and an empty list says so", () => {
  const two = prepareAll({ ...site, upcoming: [{ ...last, id: "b", date: "2027-02-08" }, { ...last, id: "a", date: "2027-02-01" }] });
  assert.deepEqual(two.map(e => e.id), ["a", "b"]);
  const none = upcomingHtml([], site);
  assert.match(none, /<ol class="program-list" hidden>[\s\S]*<div class="pending-events">/);
  assert.ok(none.includes(`<h3>${site.meetings.pending.title}</h3><p>${site.meetings.pending.text} <a href="/chat">`), "the words come from site.json");
  assert.match(upcomingHtml(two, site), /<div class="pending-events" hidden>/);
});
test("every entry now in site.json is complete", () => { prepareAll(site); });

test("in the browser, events end on time and the button says tonight or tomorrow in Boston", () => {
  const helpers = readFileSync(new URL("../../public/site.js", import.meta.url), "utf8").match(/window\.FOBCEvents = \(\(\) => \{[\s\S]*?\n\}\)\(\);/)[0];
  const at = now => {
    const RealDate = Date;
    class FakeDate extends RealDate { constructor(...a) { super(...(a.length ? a : [RealDate.parse(now)])); } static now() { return RealDate.parse(now); } }
    const window = {};
    vm.runInNewContext(helpers, { window, Date: FakeDate, Intl, Number });
    return window.FOBCEvents;
  };
  const e = prepare(last, site);
  assert.equal(at("2026-12-07T18:29:00-05:00").over(e.ends), false);
  assert.equal(at("2026-12-07T18:30:00-05:00").over(e.ends), true);
  assert.equal(at("2026-12-07T09:00:00-05:00").rsvp(e.starts, e.cta), "RSVP for tonight");
  // 11 PM the evening before in Boston is already Monday in UTC.
  assert.equal(at("2026-12-07T04:00:00Z").rsvp(e.starts, e.cta), "RSVP for tomorrow");
  assert.equal(at("2026-12-03T12:00:00-05:00").rsvp(e.starts, e.cta), "RSVP for Monday");
  assert.equal(at("2026-12-07T09:00:00-05:00").rsvp("2026-12-07T12:00:00-05:00", ""), "RSVP for today");
});
