/* FOBC pixel section transition. GSAP + ScrollTrigger 3.13.0 are self-hosted.
   Content and navigation do not depend on this enhancement. */
(() => {
  const hero = document.querySelector(".home .hero");
  const header = document.querySelector(".site-header");
  if (hero && header) {
    const sizeHeader = () => hero.style.setProperty("--home-header-height", header.getBoundingClientRect().height + "px");
    sizeHeader();
    if ("ResizeObserver" in window) new ResizeObserver(sizeHeader).observe(header);
    document.fonts?.ready.then(sizeHeader);
  }
  document.querySelector(".scroll-cue")?.addEventListener("click", event => {
    const target = document.getElementById("next-up");
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    try { history.replaceState(null, "", event.currentTarget.href); } catch { /* Native anchor remains the no-script fallback. */ }
  });
  if (!window.gsap || !window.ScrollTrigger) return;
  const { gsap, ScrollTrigger } = window;
  gsap.registerPlugin(ScrollTrigger);
  const mounted = new WeakMap();
  const defaults = {
    resolution: 20, spread: 3, fillDuration: 0.03, layerHeight: "64vh",
    mode: "cover", coverStart: "bottom bottom+=20%", revealStart: "top bottom",
    maxCells: 240, mobile: { breakpoint: 767 }
  };
  const positive = (value, fallback) => {
    const n = Number.parseFloat(value);
    return Number.isFinite(n) && n > 0 ? n : fallback;
  };
  const hash = index => {
    const n = Math.sin(index * 127.1 + 311.7) * 43758.5453;
    return n - Math.floor(n);
  };
  function background(sibling) {
    for (const el of [sibling, sibling.parentElement, document.body, document.documentElement]) {
      if (!el) continue;
      const color = getComputedStyle(el).backgroundColor;
      if (color !== "transparent" && !/rgba\([^)]*,\s*0\s*\)/.test(color)) return color;
    }
    return "#fffcf8";
  }
  function sectionTransition03(scopeOrConfig = document, maybeConfig = {}) {
    const isScope = scopeOrConfig instanceof Element || scopeOrConfig instanceof Document;
    const scope = isScope ? scopeOrConfig : document;
    const overrides = isScope ? maybeConfig : scopeOrConfig;
    const config = { ...defaults, ...overrides, mobile: { ...defaults.mobile, ...overrides?.mobile } };
    const cleanups = [];
    const sections = [...scope.querySelectorAll("[data-st-03]")];
    if (scope instanceof Element && scope.matches("[data-st-03]")) sections.unshift(scope);
    sections.forEach(section => {
      mounted.get(section)?.();
      const mode = section.dataset.stMode || config.mode;
      const sibling = mode === "reveal" ? section.previousElementSibling : section.nextElementSibling;
      if (!sibling) return;
      const eventContent = section === hero && mode === "cover" ? sibling.querySelector(".next-event-inner") : null;
      const original = { position: section.style.position, isolation: section.style.isolation };
      if (getComputedStyle(section).position === "static") section.style.position = "relative";
      section.style.isolation = "isolate";
      let layer, timeline, geometry = "", timer, disposed = false;
      function build() {
        if (disposed) return;
        const mobile = window.matchMedia("(max-width: " + config.mobile.breakpoint + "px)").matches;
        const layerHeight = mobile && config.mobile.layerHeight ? config.mobile.layerHeight : config.layerHeight;
        const probe = layer || document.createElement("div");
        if (!layer) {
          probe.setAttribute("data-st-03-pixels", "");
          probe.setAttribute("aria-hidden", "true");
          section.append(probe);
        }
        probe.style.height = typeof layerHeight === "number" ? layerHeight + "px" : layerHeight;
        const width = probe.offsetWidth;
        const height = probe.offsetHeight;
        let columns = Math.max(1, Math.floor(positive(
          mobile ? section.dataset.stMobileResolution || config.mobile.resolution : section.getAttribute("data-st-03"),
          positive(section.getAttribute("data-st-03"), config.resolution)
        )));
        let rows = Math.max(1, Math.ceil(height / Math.max(width / columns, 1)));
        const maxCells = Math.min(240, Math.floor(positive(config.maxCells, 240)));
        while (columns * rows > maxCells && columns > 1) {
          columns--;
          rows = Math.max(1, Math.ceil(height / Math.max(width / columns, 1)));
        }
        rows = Math.min(rows, maxCells);
        const key = [width, height, columns, rows, mode].join(":");
        if (key === geometry && timeline) return;
        geometry = key;
        timeline?.scrollTrigger?.kill();
        timeline?.kill();
        probe.replaceChildren();
        layer = probe;
        const color = section.dataset.stFillColor || background(sibling);
        const fragment = document.createDocumentFragment();
        const cells = Array.from({ length: columns * rows }, () => {
          const cell = document.createElement("span");
          cell.setAttribute("data-st-03-cell", "");
          cell.style.backgroundColor = color;
          fragment.append(cell);
          return cell;
        });
        layer.style.gridTemplateColumns = "repeat(" + columns + ", minmax(0, 1fr))";
        layer.style.gridTemplateRows = "repeat(" + rows + ", minmax(0, 1fr))";
        layer.append(fragment);
        const spread = positive(section.dataset.stSpread, config.spread);
        const duration = positive(section.dataset.stFillDuration, config.fillDuration);
        const maxDelay = Math.max(rows - 1 + spread, 1);
        gsap.set(cells, { opacity: mode === "reveal" ? 1 : 0 });
        const start = mode === "reveal" ? section.dataset.stRevealStart || config.revealStart : section.dataset.stCoverStart || config.coverStart;
        timeline = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            // Resolve this clamp numerically so a short hero's relative end
            // is measured from zero, not its negative pre-clamp position.
            start: start === "clamp(bottom bottom)"
              ? () => Math.max(0, section.getBoundingClientRect().bottom + window.scrollY - window.innerHeight)
              : start,
            end: () => "+=" + Math.max(layer.offsetHeight, 1),
            scrub: 1,
            invalidateOnRefresh: true
          }
        });
        timeline.to(cells, {
          opacity: mode === "reveal" ? 0 : 1,
          duration,
          // Mobile builds complete rows from the solid section upward. Each
          // row finishes before any cell above it starts, including in reverse.
          stagger: index => mobile && section === hero && mode === "cover"
            ? (rows - 1 - Math.floor(index / columns)) * (duration + 0.18)
              + hash(index) * 0.12
            : ((rows - 1 - Math.floor(index / columns)) + hash(index) * spread) / maxDelay
        }, 0);
        if (eventContent) timeline.fromTo(eventContent, { y: 0 }, {
          y: () => -layer.getBoundingClientRect().height / 2,
          duration: timeline.duration(), ease: "none"
        }, 0);
      }
      function schedule() {
        clearTimeout(timer);
        timer = setTimeout(() => { build(); ScrollTrigger.refresh(); }, 150);
      }
      const observer = "ResizeObserver" in window ? new ResizeObserver(schedule) : null;
      build();
      observer?.observe(section);
      window.addEventListener("resize", schedule, { passive: true });
      function destroy() {
        if (disposed) return;
        disposed = true;
        clearTimeout(timer);
        observer?.disconnect();
        window.removeEventListener("resize", schedule);
        timeline?.scrollTrigger?.kill();
        timeline?.kill();
        layer?.remove();
        if (eventContent) gsap.set(eventContent, { clearProps: "transform" });
        section.style.position = original.position;
        section.style.isolation = original.isolation;
        if (mounted.get(section) === destroy) mounted.delete(section);
      }
      mounted.set(section, destroy);
      cleanups.push(destroy);
    });
    return { refresh: () => ScrollTrigger.refresh(), destroy: () => cleanups.forEach(cleanup => cleanup()) };
  }
  window.FOBCMotion = { sectionTransition03 };
  const media = gsap.matchMedia();
  media.add({
    desktop: "(min-width: 768px)",
    mobile: "(max-width: 767px)",
    reduced: "(prefers-reduced-motion: reduce)"
  }, context => {
    if (context.conditions.reduced || context.conditions.mobile) return;
    hero?.classList.add("home-motion-ready");
    const controller = sectionTransition03(document, {
      layerHeight: "var(--home-handoff-height)",
      mobile: { breakpoint: 767, resolution: 10 }
    });
    if (context.conditions.desktop && window.scrollY < 100) {
      gsap.fromTo(".hero-art rect", { opacity: 0.25, y: 12 }, {
        opacity: 1, y: 0, duration: 0.37, stagger: { amount: 0.28, from: "start" }, ease: "power2.out"
      });
    }
    document.fonts?.ready.then(() => controller.refresh());
    return () => { controller.destroy(); hero?.classList.remove("home-motion-ready"); };
  });
  window.addEventListener("pageshow", () => ScrollTrigger.refresh());
})();
