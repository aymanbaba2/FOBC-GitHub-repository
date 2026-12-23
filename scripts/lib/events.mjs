// Everything the site says about an upcoming event, built from one entry in
// site/site.json → upcoming: the card and RSVP form on Events, the calendar link, the
// schema.org data, and the line in the Index. scripts/build-site.mjs stamps the results.
//
// Nothing here looks at today's date, so a stamped page is the same whenever it is built.
// The browser hides an event once its end time has passed (public/site.js, public/events.js).
export const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ICON = d => `<svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
export const ARROW = ICON("M4 12h16m-6-6 6 6-6 6");
export const OUT = ICON("M6 18 18 6M6 6h12v12");

// Dates are plain calendar days: format them in UTC so the machine's own zone never matters.
const day = (date, options) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", ...options });
const clock = t => { const [h, m] = t.split(":").map(Number); return [`${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")}`, h < 12 ? "AM" : "PM"]; };
export const time12 = t => clock(t).join(" ");
export function timeRange(start, end) {
  const [a, am] = clock(start), [b, pm] = clock(end);
  return am === pm ? `${a}–${b} ${pm}` : `${a} ${am}–${b} ${pm}`;
}
// Offset of a wall-clock time in an IANA zone, e.g. "-04:00" for an October evening in Boston.
export function offsetIn(tz, date, time) {
  const guess = new Date(`${date}T${time}:00Z`);
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(guess).map(x => [x.type, x.value]));
  const mins = Math.round((Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) - guess) / 60000);
  const a = Math.abs(mins);
  return `${mins < 0 ? "-" : "+"}${String(Math.floor(a / 60)).padStart(2, "0")}:${String(a % 60).padStart(2, "0")}`;
}

const FIELDS = new Set(["id", "title", "sheet", "date", "start", "end", "room", "attendance", "role", "description", "note", "calendar", "rsvp", "rsvpLabel", "rsvpOwner", "visual", "cancelled"]);
// Check one entry and work out everything the page needs from it. Throws with the entry's id
// and the field to fix, so a typo stops the build instead of reaching the site.
export function prepare(entry, site) {
  const at = `site.json → upcoming "${entry.id || entry.title || "?"}"`;
  const need = (ok, what) => { if (!ok) throw new Error(`${at}: ${what}`); };
  for (const key of Object.keys(entry)) need(FIELDS.has(key), `unknown field "${key}"`);
  need(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(entry.id || ""), "id must be lowercase words joined by hyphens, like \"pitch-teams\"");
  for (const key of ["title", "role", "description"]) need(entry[key]?.length, `${key} is missing`);
  need(/^\d{4}-\d{2}-\d{2}$/.test(entry.date || "") && !Number.isNaN(Date.parse(entry.date)), "date must be YYYY-MM-DD");
  for (const key of ["start", "end"]) need(/^([01]\d|2[0-3]):[0-5]\d$/.test(entry[key] || ""), `${key} must be HH:MM, 24-hour`);
  need(entry.start < entry.end, "end must be after start, on the same day");
  need(entry.room || /virtual|online/i.test(entry.attendance || ""), "room is missing; write \"Room to be announced\" if it isn't set");
  const { src, alt, width, height } = entry.visual || {};
  need(!src || (alt && width && height), "visual needs alt, width and height with src");
  need(entry.rsvp == null || typeof entry.rsvp === "boolean" || /^https:\/\//.test(entry.rsvp), "rsvp is true (our form), false, or an https link");

  const tz = site.meetings.timezone;
  const name = entry.sheet || entry.title;
  const long = day(entry.date, { month: "long", day: "numeric", year: "numeric" });
  const external = typeof entry.rsvp === "string" ? entry.rsvp : null;
  const form = !external && entry.rsvp !== false;
  const weekday = day(entry.date, { weekday: "long" });
  const e = {
    ...entry, external, form, name, long, weekday, email: site.email,
    anchor: `event-${entry.id}-${entry.date}`,
    formId: `${entry.id}-rsvp`,
    starts: `${entry.date}T${entry.start}:00${offsetIn(tz, entry.date, entry.start)}`,
    ends: `${entry.date}T${entry.end}:00${offsetIn(tz, entry.date, entry.end)}`,
    paragraphs: [].concat(entry.description),
    where: [`${timeRange(entry.start, entry.end)} ET`, entry.room, entry.attendance || "In person"].filter(Boolean).join(" · "),
    // The name the RSVP tab in the club Sheet is filed under; the backend creates it on first use.
    record: `${name} — ${long}`,
    cta: entry.rsvpLabel || (external ? "RSVP" : `RSVP for ${weekday}`),
  };
  const stamp = t => `${entry.date.replace(/-/g, "")}T${t.replace(":", "")}00`;
  e.calendarUrl = "https://calendar.google.com/calendar/render?" + new URLSearchParams({
    action: "TEMPLATE", text: entry.title, dates: `${stamp(entry.start)}/${stamp(entry.end)}`, ctz: tz,
    details: entry.calendar?.details || `${e.paragraphs.join(" ")} RSVP: ${external || `${site.origin}/events`}`,
    location: entry.calendar?.location || (entry.room ? `${entry.room}, Boston College` : "Online"),
  });
  e.href = external || `/events#${form ? e.formId : e.anchor}`;
  return e;
}

function visual({ visual: v = {}, title }) {
  if (!v.src) return `<figure class="program-visual is-type" aria-hidden="true"><span>${[].concat(v.text || "FOBC").map(esc).join("<br>")}</span></figure>`;
  return `<figure class="program-visual${v.portrait ? " is-portrait" : ""}"><img src="${esc(v.src)}" alt="${esc(v.alt || title)}" width="${v.width}" height="${v.height}" loading="lazy" decoding="async"></figure>`;
}

// data-ends lets the page drop the card when the event is over. data-rsvp-start lets it say
// "tonight" or "tomorrow" at the right moment; a label written by hand is left alone.
const when = e => (e.rsvpLabel ? "" : ` data-rsvp-start="${e.starts}"`);
export function eventCard(e) {
  const calendar = esc(e.calendarUrl);
  const primary = e.external
    ? `<a class="btn btn-primary" href="${esc(e.external)}" target="_blank" rel="noopener noreferrer"><span class="link-label">${esc(e.cta)}</span>${OUT}</a>` : "";
  const form = `
        <form class="event-rsvp-form" id="${e.formId}" data-source="${esc(`Event RSVP — ${e.record}`)}" data-event="${esc(e.record)}" data-calendar-url="${calendar}"><div class="form-panel"><label>Full name<input name="name" autocomplete="name" required></label><label>Email<input name="email" type="email" autocomplete="email" inputmode="email" required></label><button class="btn btn-primary span-2" type="submit"${when(e)}>${esc(e.cta)}</button><p class="form-status span-2" role="status" aria-live="polite" hidden></p></div></form>
        <noscript><p class="event-note">JavaScript is required for the RSVP form. You can also <a href="mailto:${e.email}?subject=${encodeURIComponent(`RSVP — ${e.name} ${day(e.date, { month: "long", day: "numeric" })}`).replace(/'/g, "%27")}">email the club to RSVP</a>.</p></noscript>`;
  const note = [e.form ? "After you RSVP you can add the event to your calendar." : e.external && e.rsvpOwner ? `Registration and updates are managed by ${e.rsvpOwner}.` : "", e.note].filter(Boolean).join(" ");
  const body = e.cancelled
    ? `
        <p class="event-cancellation"><strong>Cancelled.</strong> ${esc(e.cancelled)}</p>`
    : `
        <div class="program-actions">${primary}<a class="text-link" href="${calendar}" target="_blank" rel="noopener noreferrer"><span class="link-label">Add to Google Calendar</span>${OUT}</a></div>${e.form ? form : ""}${note ? `
        <p class="event-note">${esc(note)}</p>` : ""}`;
  return `    <li class="program-entry" id="${e.anchor}" data-ends="${e.ends}">
      <time class="program-date" datetime="${e.date}"><span>${day(e.date, { month: "long" })}</span><strong>${day(e.date, { day: "numeric" })}</strong><span>${e.weekday}</span></time>
      <article class="program-details">
        <div class="program-title"><h3>${esc(e.title)}</h3>${visual(e)}</div>
        <p class="program-role">${esc(e.role)}</p>
        ${e.paragraphs.map(p => `<p>${esc(p)}</p>`).join("\n        ")}
        <p class="program-location">${esc(e.where)}</p>${body}
      </article>
    </li>`;
}

// "Soon", in the brand kit's block letters, stands where the date of a meeting would. It stretches to
// fill its box, as the letters do in the posts (fobc-brand-kit/v5/design/templates/block.mjs).
const SOON = `<svg class="soon" viewBox="0 0 480 200" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="M17.14 0H94.29V8.7H17.14ZM137.14 0H222.86V8.7H137.14ZM265.71 0H342.86V8.7H265.71ZM8.57 8.7H102.86V17.39H8.57ZM128.57 8.7H231.43V17.39H128.57ZM257.14 8.7H351.43V17.39H257.14ZM368.57 0H411.43V26.09H368.57ZM0 17.39H111.43V34.78H0ZM120 17.39H240V34.78H120ZM248.57 17.39H360V34.78H248.57ZM368.57 26.09H420V43.48H368.57ZM0 34.78H42.86V43.48H0ZM77.14 34.78H111.43V43.48H77.14ZM120 34.78H162.86V43.48H120ZM197.14 34.78H240V43.48H197.14ZM248.57 34.78H291.43V43.48H248.57ZM317.14 34.78H360V43.48H317.14ZM0 43.48H34.29V69.57H0ZM368.57 43.48H428.57V69.57H368.57ZM0 69.57H42.86V78.26H0ZM0 78.26H94.29V86.96H0ZM445.71 0H480V95.65H445.71ZM368.57 69.57H437.14V95.65H368.57ZM0 86.96H102.86V95.65H0ZM8.57 95.65H111.43V104.35H8.57ZM368.57 95.65H480V104.35H368.57ZM17.14 104.35H111.43V113.04H17.14ZM68.57 113.04H111.43V121.74H68.57ZM411.43 104.35H480V130.43H411.43ZM120 43.48H154.29V156.52H120ZM205.71 43.48H240V156.52H205.71ZM248.57 43.48H282.86V156.52H248.57ZM325.71 43.48H360V156.52H325.71ZM77.14 121.74H111.43V156.52H77.14ZM420 130.43H480V156.52H420ZM0 156.52H34.29V165.22H0ZM68.57 156.52H111.43V165.22H68.57ZM120 156.52H162.86V165.22H120ZM197.14 156.52H240V165.22H197.14ZM248.57 156.52H291.43V165.22H248.57ZM317.14 156.52H360V165.22H317.14ZM428.57 156.52H480V173.91H428.57ZM0 165.22H111.43V182.61H0ZM120 165.22H240V182.61H120ZM248.57 165.22H360V182.61H248.57ZM8.57 182.61H102.86V191.3H8.57ZM128.57 182.61H231.43V191.3H128.57ZM257.14 182.61H351.43V191.3H257.14ZM368.57 104.35H402.86V200H368.57ZM437.14 173.91H480V200H437.14ZM17.14 191.3H94.29V200H17.14ZM137.14 191.3H222.86V200H137.14ZM265.71 191.3H342.86V200H265.71Z"/></svg>`;

// The whole Upcoming block. Both states are always present: when the last event in the list has
// finished, the page itself shows what site.json → meetings.pending says instead.
export function upcomingHtml(events, site) {
  const { title, text } = site.meetings.pending;
  return `  <ol class="program-list"${events.length ? "" : " hidden"}>
${events.map(eventCard).join("\n")}${events.length ? "\n" : ""}  </ol>
  <div class="pending-events"${events.length ? " hidden" : ""}><div class="pending-word">${SOON}</div><div class="pending-text"><h3>${esc(title)}</h3><p>${esc(text)} <a href="/chat">Join the chat</a> to hear first.</p></div></div>`;
}

export function eventLd(e, site) {
  return {
    "@type": "Event", name: e.title, url: `${site.origin}/events`, startDate: e.starts, endDate: e.ends,
    eventStatus: `https://schema.org/Event${e.cancelled ? "Cancelled" : "Scheduled"}`,
    eventAttendanceMode: `https://schema.org/${/virtual|online/i.test(e.attendance || "") ? "Online" : "Offline"}EventAttendanceMode`,
    isAccessibleForFree: true,
    location: { "@type": "Place", name: !e.room || /announced|pending|TBA/i.test(e.room) ? "Boston College" : `${e.room}, Boston College`, address: { "@type": "PostalAddress", streetAddress: "140 Commonwealth Avenue", addressLocality: "Chestnut Hill", addressRegion: "MA", postalCode: "02467", addressCountry: "US" } },
    organizer: { "@id": `${site.origin}/#org` }, image: site.origin + site.ogImage,
    description: e.paragraphs.join(" "),
  };
}

// One event as the Index shows it; site.js picks the first that hasn't ended.
export const navEvent = e => ({
  title: e.title, ends: e.ends, ...(e.rsvpLabel ? {} : { starts: e.starts }),
  label: ["Next", day(e.date, { weekday: "short", month: "short", day: "numeric" }), time12(e.start), e.room].filter(Boolean).join(" · "),
  cta: e.form || e.external ? e.cta : "See the details", href: e.href,
});

export function prepareAll(site) {
  const events = (site.upcoming || []).map(entry => prepare(entry, site)).sort((a, b) => a.starts.localeCompare(b.starts));
  const seen = new Set();
  for (const e of events) { if (seen.has(e.id)) throw new Error(`site.json → upcoming: two events share the id "${e.id}"`); seen.add(e.id); }
  return events;
}
