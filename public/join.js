const SHEETS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbxGDPcKHdnr8zchUXPf8QtY_NnwtELqb4JcNU0O_Otg6kLGCTR4_29LvpshoPmSh152/exec";

const form = document.querySelector("#join-form");
const statusEl = document.querySelector("#form-status");
const icToggle = document.querySelector("#apply-ic");
const mailToggle = document.querySelector("#mailing-list");

function showStatus(message, state) {
  if (!statusEl) return;
  statusEl.hidden = false;
  statusEl.dataset.state = state;
  statusEl.textContent = message;
}

function yn(el) {
  return el && el.checked ? "yes" : "no";
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    if (!SHEETS_WEBAPP_URL) {
      showStatus(
        "The form is ready, but the Google Sheet is not connected yet. Paste the Apps Script web app URL into join.js (SHEETS_WEBAPP_URL).",
        "error"
      );
      return;
    }

    const data = new FormData(form);
    const payload = {
      name: data.get("name") || "",
      email: data.get("email") || "",
      year: data.get("year") || "",
      major: data.get("major") || "",
      source: data.get("source") || "",
      // Eligibility is assumed; preserve the Sheet's existing yes/no field.
      full_time: "yes",
      apply_ic: yn(icToggle),
      mailing_list: yn(mailToggle),
    };

    const submitBtn = form.querySelector('[type="submit"]');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.querySelector(".link-label").textContent = "Submitting…"; }
    form.setAttribute("aria-busy", "true");
    showStatus("Saving your details…", "loading");

    try {
      // Apps Script can hang; give up after 20 s so the button never stays on "Submitting…".
      const response = await fetch(SHEETS_WEBAPP_URL, {
        method: "POST",
        signal: AbortSignal.timeout ? AbortSignal.timeout(20000) : undefined,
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

      if (parsed && parsed.ok === false) {
        throw new Error(parsed.error || "Submit failed");
      }

      if (!response.ok && response.type !== "opaque") {
        throw new Error("Submit failed");
      }

      form.reset();
      window.location.assign("/thank-you");
    } catch (err) {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.querySelector(".link-label").textContent = "Submit interest"; }
      form.removeAttribute("aria-busy");
      showStatus("We could not save that just now. Try again in a moment, or message the club in Telegram.", "error");
    }
  });
}
