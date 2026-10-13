// Partner inquiries post to the same Apps Script as Join; `kind: "partner"` routes them to the Partners sheet.
const SHEETS_WEBAPP_URL = "https://script.google.com/macros/s/AKfycbxGDPcKHdnr8zchUXPf8QtY_NnwtELqb4JcNU0O_Otg6kLGCTR4_29LvpshoPmSh152/exec";

const form = document.querySelector("#partner-form");
const statusEl = document.querySelector("#form-status");

function showStatus(message, state) {
  if (!statusEl) return;
  statusEl.hidden = false;
  statusEl.dataset.state = state;
  statusEl.textContent = message;
}

if (form) {
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const payload = {
      kind: "partner",
      name: data.get("name") || "",
      email: data.get("email") || "",
      organization: data.get("organization") || "",
      role: data.get("role") || "",
      interest: data.get("interest") || "",
      message: data.get("message") || "",
    };

    const submitBtn = form.querySelector('[type="submit"]');
    const label = submitBtn && submitBtn.querySelector(".link-label");
    if (submitBtn) { submitBtn.disabled = true; label.textContent = "Sending…"; }
    form.setAttribute("aria-busy", "true");
    showStatus("Sending your inquiry…", "loading");

    try {
      const response = await fetch(SHEETS_WEBAPP_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });
      let parsed = null;
      try { parsed = JSON.parse(await response.text()); } catch (err) { parsed = null; }
      if (parsed && parsed.ok === false) throw new Error(parsed.error || "Submit failed");
      if (!response.ok && response.type !== "opaque") throw new Error("Submit failed");

      form.reset();
      form.removeAttribute("aria-busy");
      if (submitBtn) { submitBtn.disabled = false; label.textContent = "Send inquiry"; }
      showStatus("Thank you. An officer will reply within two business days.", "ok");
    } catch (err) {
      if (submitBtn) { submitBtn.disabled = false; label.textContent = "Send inquiry"; }
      form.removeAttribute("aria-busy");
      showStatus("We could not send that just now. Email contact@bcfintech.org and we will reply directly.", "error");
    }
  });
}
