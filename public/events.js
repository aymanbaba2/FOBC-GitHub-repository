const SHEETS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbxGDPcKHdnr8zchUXPf8QtY_NnwtELqb4JcNU0O_Otg6kLGCTR4_29LvpshoPmSh152/exec";

// Finished events leave on their own; when none is left, the "coming soon" panel takes their place.
(() => {
  const list = document.querySelector(".program-list");
  list?.querySelectorAll("[data-ends]").forEach(entry => { if (FOBCEvents.over(entry.dataset.ends)) entry.remove(); });
  if (list && !list.children.length) {
    list.hidden = true;
    document.querySelector(".pending-events").hidden = false;
  }
  document.querySelectorAll("[data-rsvp-start]").forEach(button => { button.textContent = FOBCEvents.rsvp(button.dataset.rsvpStart, button.textContent); });
})();

const eventTabs = Array.from(document.querySelectorAll(".events-view-tab"));
const eventPanels = Array.from(document.querySelectorAll(".events-view-panel"));
const tabList = document.querySelector(".events-view-switch");

// A Google Slides embed costs megabytes, so each deck starts as a picture of its first slide and
// becomes the live deck when asked for: a click here, or "Preview slides" on a phone.
// Without JS the picture links to the deck.
function openDeck(cover) {
  const frame = document.createElement("iframe");
  frame.title = `${cover.dataset.deck} slides`;
  frame.allowFullscreen = true;
  frame.src = cover.dataset.embed;
  cover.replaceWith(frame);
  return frame;
}
document.addEventListener("click", event => {
  const cover = event.target.closest?.("a[data-embed]");
  if (!cover || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  openDeck(cover).focus();
});
document.addEventListener("fobc:disclosure", event => {
  if (event.detail.expanded) event.target.querySelectorAll("a[data-embed]").forEach(openDeck);
});

function selectEventsView(selectedTab, updateHash = false) {
  if (!selectedTab) return;
  eventTabs.forEach(tab => {
    const selected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
  });
  eventPanels.forEach(panel => {
    const selected = panel.id === selectedTab.getAttribute("aria-controls");
    panel.hidden = !selected;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", panel.id.replace("-panel", "-tab"));
    panel.tabIndex = 0;
  });
  if (updateHash) {
    const hash = selectedTab.id === "materials-tab" ? "#materials" : "#upcoming";
    // file: previews may disallow pushState; native hash links remain the fallback.
    try { history.pushState(null, "", hash); } catch { location.hash = hash; }
  }
}
function viewFromHash() {
  selectEventsView(document.getElementById(location.hash === "#materials" ? "materials-tab" : "upcoming-tab"));
}
if (tabList && eventTabs.length) {
  tabList.hidden = false;
  document.querySelector(".events-program")?.classList.add("tabs-ready");
  eventTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => selectEventsView(tab, true));
    tab.addEventListener("keydown", event => {
      const moves = { ArrowLeft: (index + eventTabs.length - 1) % eventTabs.length, ArrowRight: (index + 1) % eventTabs.length, Home: 0, End: eventTabs.length - 1 };
      if (!(event.key in moves)) return;
      event.preventDefault();
      const next = eventTabs[moves[event.key]];
      next.focus();
      selectEventsView(next, true);
    });
  });
  window.addEventListener("hashchange", viewFromHash);
  window.addEventListener("popstate", viewFromHash);
  viewFromHash();
}
// RSVP links (e.g. /events#privacy-session-rsvp) target the form, which sits at the bottom of
// its event card, so the browser would land past the title and details. Show the whole card
// from the top instead; the form is just below the details.
function showEventFromHash() {
  let target = null;
  try { target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return; }
  const entry = target?.closest?.(".program-entry");
  if (!entry || entry === target) return;
  entry.scrollIntoView({ block: "start", behavior: "auto" });
}
showEventFromHash();
if (document.readyState !== "complete") window.addEventListener("load", showEventFromHash, { once: true });
window.addEventListener("hashchange", showEventFromHash);
// Recent: the last three meetings with materials, under Upcoming, so the page is never just one card.
// Built from the Materials list, so there is nothing extra to keep in step. Without JS, the line
// pointing to Materials stays as it is.
(function recent() {
  const upcoming = document.getElementById("upcoming-panel");
  const entries = [...document.querySelectorAll("#materials-panel .material-entry")].slice(0, 3);
  const materialsTab = document.getElementById("materials-tab");
  if (!upcoming || !entries.length || !materialsTab) return;
  const wrap = document.createElement("section");
  wrap.className = "recent";
  wrap.setAttribute("aria-labelledby", "recent-heading");
  wrap.innerHTML = '<h3 class="label" id="recent-heading">Recent</h3><ul class="recent-list"></ul>';
  const list = wrap.querySelector("ul");
  entries.forEach((entry, i) => {
    const title = entry.querySelector("h3")?.textContent.trim();
    const time = entry.querySelector("time");
    if (!title || !time) return;
    entry.id ||= `material-${time.dateTime}-${i}`;
    const date = new Date(time.dateTime + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const li = document.createElement("li");
    li.innerHTML = `<a class="recent-item" href="#materials"><span class="recent-date"></span><span class="recent-title"></span><span class="material-format"></span></a>`;
    li.querySelector(".recent-date").textContent = date;
    li.querySelector(".recent-title").textContent = title;
    li.querySelector(".material-format").textContent = entry.querySelector(".material-format")?.textContent || "";
    li.querySelector("a").addEventListener("click", event => {
      event.preventDefault();
      selectEventsView(materialsTab, true);
      entry.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      const heading = entry.querySelector("h3");
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    });
    list.append(li);
  });
  if (list.children.length) upcoming.querySelector(".materials-intro")?.before(wrap);
})();

function showRsvpStatus(status, message, state) {
  const rsvpStatus = status;
  if (!rsvpStatus) return;
  rsvpStatus.hidden = false;
  rsvpStatus.dataset.state = state;
  rsvpStatus.textContent = message;
}

// ---------- RSVP confirmation and calendar file ----------
// The form's Google Calendar URL is the one source for the event's title, time, place, and details;
// the .ics download is built from it, so a new event needs no extra markup.
function eventFromCalendarUrl(url) {
  try {
    const q = new URL(url).searchParams;
    const [start, end] = (q.get("dates") || "").split("/");
    if (!/^\d{8}T\d{6}$/.test(start || "") || !/^\d{8}T\d{6}$/.test(end || "")) return null;
    return { title: q.get("text") || "", start, end, tz: q.get("ctz") || "America/New_York", details: q.get("details") || "", location: q.get("location") || "" };
  } catch { return null; }
}
// "20261019T173000" wall-clock time in `tz` → "20261019T213000Z".
function toUtc(stamp, tz) {
  const [y, mo, d, h, mi, s] = [0, 4, 6, 9, 11, 13].map((i, k) => Number(stamp.slice(i, i + (k ? 2 : 4))));
  const guess = Date.UTC(y, mo - 1, d, h, mi, s);
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(guess).map(p => [p.type, p.value]));
  const seen = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return new Date(guess - (seen - guess)).toISOString().replace(/[-:]|\.\d{3}/g, "");
}
function icsFor(ev, uid) {
  const text = s => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  // Lines over 75 octets fold onto continuation lines that start with a space (RFC 5545).
  const fold = line => { const out = []; let rest = line; while (new TextEncoder().encode(rest).length > 74) { let n = 74; while (new TextEncoder().encode(rest.slice(0, n)).length > 74) n--; out.push(rest.slice(0, n)); rest = " " + rest.slice(n); } out.push(rest); return out.join("\r\n"); };
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Fintech of Boston College//Events//EN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${uid}@bcfintech.org`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")}`,
    `DTSTART:${toUtc(ev.start, ev.tz)}`, `DTEND:${toUtc(ev.end, ev.tz)}`,
    `SUMMARY:${text(ev.title)}`, `LOCATION:${text(ev.location)}`, `DESCRIPTION:${text(ev.details)}`, "URL:https://www.bcfintech.org/events",
    "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:-PT1H", `DESCRIPTION:${text(ev.title)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
const ICON = '<svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h16m-6-6 6 6-6 6"/></svg>';
const OUT = '<svg class="link-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 18 18 6M6 6h12v12"/></svg>';
// Swap the form for a confirmation: what you signed up for, a calendar file, Google Calendar, and the chat.
function showRsvpDone(rsvpForm, name) {
  const ev = eventFromCalendarUrl(rsvpForm.dataset.calendarUrl || "");
  const panel = document.createElement("div");
  panel.className = "rsvp-done";
  const first = String(name || "").trim().split(/\s+/)[0];
  const h = document.createElement("p");
  h.className = "rsvp-done-title";
  h.tabIndex = -1;
  h.textContent = first ? `You’re on the list, ${first}.` : "You’re on the list.";
  const what = document.createElement("p");
  what.textContent = ev ? `${ev.title}. Save it so you get a reminder an hour before.` : "Save the event so you get a reminder.";
  const actions = document.createElement("div");
  actions.className = "rsvp-done-actions";
  if (ev) {
    const slug = (rsvpForm.id || "fobc-event").replace(/-rsvp$/, "");
    const ics = document.createElement("a");
    ics.className = "btn btn-primary";
    ics.href = URL.createObjectURL(new Blob([icsFor(ev, `${slug}-${ev.start}`)], { type: "text/calendar;charset=utf-8" }));
    ics.download = `${slug}.ics`;
    ics.innerHTML = `<span class="link-label">Add to calendar (.ics)</span>${ICON}`;
    actions.append(ics);
    const g = document.createElement("a");
    g.className = "text-link";
    g.href = rsvpForm.dataset.calendarUrl; g.target = "_blank"; g.rel = "noopener noreferrer";
    g.innerHTML = `<span class="link-label">Google Calendar</span>${OUT}`;
    actions.append(g);
  }
  const chat = document.createElement("a");
  chat.className = "text-link";
  chat.href = "/chat";
  chat.innerHTML = `<span class="link-label">Join the chat for updates</span>${ICON}`;
  actions.append(chat);
  panel.append(h, what, actions);
  rsvpForm.replaceWith(panel);
  h.focus();
}

document.querySelectorAll(".event-rsvp-form").forEach((rsvpForm) => {
  rsvpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!rsvpForm.reportValidity()) return;

    if (!SHEETS_WEBAPP_URL) {
      showRsvpStatus(rsvpForm.querySelector(".form-status"), "RSVPs are not connected to the club Sheet yet.", "error");
      return;
    }

    const submitButton = rsvpForm.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    showRsvpStatus(rsvpForm.querySelector(".form-status"), "Saving your RSVP…", "loading");

    const data = new FormData(rsvpForm);
    const payload = {
      name: data.get("name") || "",
      email: data.get("email") || "",
      year: "",
      major: "",
      source: rsvpForm.dataset.source || "",
      // The event name rides along so the backend can file each meeting in its own tab.
      event: rsvpForm.dataset.event || "",
      full_time: "not requested",
      apply_ic: "no",
      mailing_list: "no",
    };

    try {
      const response = await fetch(SHEETS_WEBAPP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined,
      });
      const text = await response.text();
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch (err) {
        parsed = null;
      }

      if ((parsed && parsed.ok === false) || (!response.ok && response.type !== "opaque")) {
        throw new Error("RSVP failed");
      }

      showRsvpDone(rsvpForm, payload.name);
    } catch (err) {
      if (submitButton) submitButton.disabled = false;
      showRsvpStatus(rsvpForm.querySelector(".form-status"), "We could not record your RSVP. Please try again in a moment.", "error");
    }
  });
});

// Semester calendar: one square per day, meetings in maroon. The <ol> stays as the
// accessible list and legend; the grid is a visual summary built from it.
document.querySelectorAll(".semester").forEach(fig => {
  const from = new Date(fig.dataset.from + "T12:00:00"), to = new Date(fig.dataset.to + "T12:00:00");
  const meetings = new Map([...fig.querySelectorAll(".semester-log time")].map(t => [t.dateTime, t.parentElement.textContent.replace(t.textContent, "").trim()]));
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const iso = d => d.toISOString().slice(0, 10);
  const grid = document.createElement("div");
  grid.className = "semester-grid";
  grid.setAttribute("aria-hidden", "true");
  for (let m = new Date(from.getFullYear(), from.getMonth(), 1, 12); m <= to; m.setMonth(m.getMonth() + 1)) {
    const month = document.createElement("div");
    month.className = "semester-month";
    month.innerHTML = `<span>${m.toLocaleDateString("en-US", { month: "short" })}</span>`;
    const days = document.createElement("div");
    days.className = "semester-days";
    const first = new Date(m), lead = (first.getDay() + 6) % 7; // Monday-first weeks
    for (let i = 0; i < lead; i++) days.append(document.createElement("i"));
    for (let d = new Date(first); d.getMonth() === first.getMonth(); d.setDate(d.getDate() + 1)) {
      const cell = document.createElement("i");
      cell.className = "day";
      const key = iso(d);
      if (d < from || d > to) cell.classList.add("off");
      else if (meetings.has(key)) { cell.classList.add("meet"); cell.title = `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${meetings.get(key)}`; }
      else if (d < today) cell.classList.add("past");
      if (key === iso(today)) cell.classList.add("today");
      days.append(cell);
    }
    month.append(days);
    grid.append(month);
  }
  fig.querySelector("figcaption").after(grid);
});
