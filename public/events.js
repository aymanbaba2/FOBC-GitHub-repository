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
