const SHEETS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbxGDPcKHdnr8zchUXPf8QtY_NnwtELqb4JcNU0O_Otg6kLGCTR4_29LvpshoPmSh152/exec";

const eventTabs = Array.from(document.querySelectorAll(".events-view-tab"));
const eventPanels = Array.from(document.querySelectorAll(".events-view-panel"));
const tabList = document.querySelector(".events-view-switch");
const materialsMobile = matchMedia('(max-width: 767px)');

function loadVisiblePreviews() {
  document.querySelectorAll('.events-view-panel:not([hidden]) iframe[data-src]').forEach(frame => {
    if (!materialsMobile.matches || !frame.closest('.material-preview').hidden) {
      if (!frame.hasAttribute('src')) frame.src = frame.dataset.src;
    }
  });
}
document.addEventListener('fobc:disclosure', loadVisiblePreviews);
materialsMobile.addEventListener('change', loadVisiblePreviews);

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
  loadVisiblePreviews();
  if (updateHash) {
    const hash = selectedTab.id === "materials-tab" ? "#materials" : "#upcoming";
    // file: previews may disallow pushState; native hash links remain the fallback.
    try { history.pushState(null, "", hash); } catch { location.hash = hash; }
  }
  window.dispatchEvent(new Event('fobc:viewchange'));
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
function showRsvpStatus(status, message, state) {
  const rsvpStatus = status;
  if (!rsvpStatus) return;
  rsvpStatus.hidden = false;
  rsvpStatus.dataset.state = state;
  rsvpStatus.textContent = message;
}

document.querySelectorAll(".event-rsvp-form").forEach((rsvpForm) => {
  rsvpForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!rsvpForm.reportValidity()) return;

    if (!SHEETS_WEBAPP_URL) {
      showRsvpStatus(rsvpForm.querySelector(".form-status"), "RSVPs are not connected to the club Sheet yet.", "error");
      return;
    }

    // Open during the click event so browsers do not block the calendar after the network request.
    const calendarUrl = rsvpForm.dataset.calendarUrl;
    const calendarWindow = calendarUrl ? window.open(calendarUrl, "_blank") : null;
    const submitButton = rsvpForm.querySelector('[type="submit"]');
    if (submitButton) submitButton.disabled = true;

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

      rsvpForm.reset();
      showRsvpStatus(
        rsvpForm.querySelector(".form-status"),
        calendarWindow
          ? "You’re on the list. Google Calendar is open in a new tab—save the event to keep its reminder."
          : "You’re on the list. Use the Google Calendar link above to save the event.",
        "ok"
      );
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
