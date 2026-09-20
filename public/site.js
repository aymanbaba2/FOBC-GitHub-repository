(() => {
  const header = document.querySelector(".site-header");
  const button = document.querySelector(".menu-toggle");
  const nav = document.querySelector("#primary-nav");
  if (!header || !button || !nav) return;
  const mobile = window.matchMedia("(max-width: 767px)");
  header.classList.add("nav-enhanced");
  function setOpen(open, returnFocus = false) {
    button.setAttribute("aria-expanded", String(open));
    nav.hidden = mobile.matches && !open;
    if (returnFocus) button.focus();
  }
  function sync() {
    button.hidden = !mobile.matches;
    setOpen(false);
  }
  button.addEventListener("click", () => setOpen(button.getAttribute("aria-expanded") !== "true"));
  header.addEventListener("keydown", event => {
    if (event.key === "Escape" && mobile.matches && button.getAttribute("aria-expanded") === "true") {
      setOpen(false, true);
    }
  });
  header.addEventListener("focusout", event => {
    if (mobile.matches && event.relatedTarget && !header.contains(event.relatedTarget)) setOpen(false);
  });
  nav.addEventListener("click", event => {
    if (event.target.closest("a") && mobile.matches) setOpen(false);
  });
  document.addEventListener("click", event => {
    if (mobile.matches && !header.contains(event.target)) setOpen(false);
  });
  mobile.addEventListener("change", sync);
  sync();
})();
