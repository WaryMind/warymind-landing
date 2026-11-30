/**
 * Hero product tour (src/components/HeroShowcase.astro) — the APG tabbed carousel pattern.
 *
 *   [data-showcase]                region, aria-roledescription="carousel"
 *     [data-sc-toggle]             rotation control (first in the tab sequence)
 *     [role=tablist] > [role=tab]  one per product, roving tabindex, ←/→/Home/End (no modifiers)
 *     [data-sc-live] > [role=tabpanel]  labelled by its tab (aria-labelledby); no
 *                                  aria-roledescription (APG tabbed carousel)
 *
 * State lives in data attributes (no style attributes, CSP-safe); the one exception is the glint
 * mask URL, a CSSOM custom property on .sc-glint (see setupGlint):
 *   data-auto="on|off"  autoplay wanted (off = stopped by the user, or reduced motion)
 *   data-hold           temporarily paused: hover, offscreen, hidden tab
 *   data-offscreen      out of view or hidden tab (CSS pauses halo, mist and glint too)
 *   data-glint          the band image is loaded and masks the rock glint
 *   data-ready          script running (the controls fade in)
 *
 * Timing is CSS: the active tab's progress fill animates over --sc-interval and the slide
 * advances on its `animationend`, so pausing is just `animation-play-state` and the bar and
 * the rotation can never drift apart. A run that still ends during a hold is kept (`pending`)
 * and advances once the hold ends. Picking a product, pressing pause, or keyboard focus
 * entering the carousel stops the tour; play resumes it from the current product.
 *
 * Slides 2..n ship with a blank src plus data-src / data-srcset so they never compete with the
 * LCP image: they are hydrated on window load, or just before the first slide change.
 */

type Hold = "hover" | "offscreen" | "hidden";

const isKeyboardFocus = (el: Element) => {
  try {
    return el.matches(":focus-visible");
  } catch {
    return false;
  }
};

function setup(root: HTMLElement) {
  if (root.dataset.ready !== undefined) return;
  const tabs = [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const slides = [...root.querySelectorAll<HTMLElement>('[role="tabpanel"]')];
  const toggle = root.querySelector<HTMLButtonElement>("[data-sc-toggle]");
  const live = root.querySelector<HTMLElement>("[data-sc-live]");
  if (!tabs.length || tabs.length !== slides.length || !toggle || !live) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let index = Math.max(
    0,
    tabs.findIndex((t) => t.getAttribute("aria-selected") === "true"),
  );
  // explicit stop: user paused / picked a product / entered with the keyboard, or reduced motion
  let stopped = reduced.matches;
  const holds = new Set<Hold>();
  // a progress run ended while held: advance once every hold is released
  let pending = false;

  const sync = () => {
    const running = !stopped && holds.size === 0;
    root.dataset.auto = stopped ? "off" : "on";
    if (holds.size) root.dataset.hold = "";
    else delete root.dataset.hold;
    if (holds.has("offscreen") || holds.has("hidden")) root.dataset.offscreen = "";
    else delete root.dataset.offscreen;
    // announce slide changes only while nothing rotates on its own
    live.setAttribute("aria-live", running ? "off" : "polite");
    toggle.dataset.state = stopped ? "paused" : "playing";
    toggle.setAttribute("aria-label", stopped ? "Play product tour" : "Pause product tour");
  };

  // deferred slides: copy data-srcset / data-src into the real attributes (srcset first)
  const hydrate = () =>
    root.querySelectorAll<HTMLImageElement>("img[data-src]").forEach((img) => {
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src as string;
      delete img.dataset.srcset;
      delete img.dataset.src;
    });

  const show = (next: number, focus = false) => {
    const n = tabs.length;
    const to = ((next % n) + n) % n;
    // only a real change hydrates (the initial show() runs before load and must not)
    if (to !== index) hydrate();
    index = to;
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.tabIndex = on ? 0 : -1;
    });
    slides.forEach((slide, i) => {
      const on = i === index;
      slide.classList.toggle("is-active", on);
      slide.inert = !on;
      if (on) slide.removeAttribute("aria-hidden");
      else slide.setAttribute("aria-hidden", "true");
    });
    if (focus) tabs[index].focus();
  };

  const stop = () => {
    stopped = true;
    pending = false; // a user action replaces a queued auto-advance
  };

  const hold = (key: Hold, on: boolean) => {
    if (on) holds.add(key);
    else holds.delete(key);
    sync();
    if (pending && !stopped && holds.size === 0) {
      pending = false;
      show(index + 1);
    }
  };

  // ---- user actions
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => {
      stop();
      show(i);
      sync();
    });
  });
  root.querySelector('[role="tablist"]')?.addEventListener("keydown", (e) => {
    const ev = e as KeyboardEvent;
    // chords belong to the browser / AT (Alt+←/→ = Back/Forward, Ctrl+Home/End = scroll)
    if (ev.altKey || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    const keys: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: tabs.length - 1,
    };
    if (!(ev.key in keys)) return;
    ev.preventDefault();
    stop();
    show(keys[ev.key], true);
    sync();
  });
  toggle.addEventListener("click", () => {
    if (stopped) {
      stopped = false;
      pending = false;
      // pressing play means "rotate now", even with the pointer still on the controls
      holds.delete("hover");
    } else stop();
    sync();
  });

  // ---- automatic advance: the active progress fill finished its run
  root.addEventListener("animationend", (e) => {
    const t = e.target as HTMLElement | null;
    if (!t || !t.hasAttribute("data-sc-fill")) return;
    if (stopped) return;
    if (holds.size) {
      pending = true;
      return;
    }
    show(index + 1);
  });

  // ---- keyboard entry (APG): focus ENTERING the carousel from the keyboard stops the tour until
  // Play is pressed. Moving focus inside it, pointer focus and window refocus do not.
  let focusInside = false;
  root.addEventListener("focusin", (e) => {
    const entering = !focusInside;
    focusInside = true;
    if (entering && !stopped && isKeyboardFocus(e.target as Element)) {
      stop();
      sync(); // label -> "Play product tour", aria-live -> polite
    }
  });
  root.addEventListener("focusout", (e) => {
    const to = (e as FocusEvent).relatedTarget as Node | null;
    if (to) {
      if (!root.contains(to)) focusInside = false;
      return;
    }
    // null: focus dropped to <body>, or the window lost focus (activeElement stays here and
    // focusin fires again on return, which is not a new entry): decide once focus has settled
    setTimeout(() => {
      if (!root.contains(document.activeElement)) focusInside = false;
    });
  });

  // ---- temporary holds
  root.addEventListener("pointerenter", (e) => {
    if ((e as PointerEvent).pointerType === "mouse") hold("hover", true);
  });
  root.addEventListener("pointerleave", () => hold("hover", false));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      for (const entry of entries) hold("offscreen", !entry.isIntersecting);
    }).observe(root);
  }
  const onVis = () => hold("hidden", document.hidden);
  document.addEventListener("visibilitychange", onVis);
  onVis();

  reduced.addEventListener("change", (e) => {
    if (e.matches) stop();
    sync();
  });

  show(index);
  sync();
  if (document.readyState === "complete") hydrate();
  else window.addEventListener("load", hydrate, { once: true });
  setupGlint(root);
  root.dataset.ready = "";
}

/**
 * Rock glint (.sc-glint): mask the light sweep with exactly the band file the browser picked
 * (srcset / <source> media, so it follows width, DPR and the 40rem switch) once it has loaded:
 * the mask is then a cache hit, never a second competing download. Until data-glint is set the
 * glint is not displayed (an unmasked sweep would light the whole rectangle).
 */
function setupGlint(root: HTMLElement) {
  const band = root.querySelector<HTMLImageElement>(".sc-front img");
  const glint = root.querySelector<HTMLElement>(".sc-glint");
  if (!band || !glint) return;
  const apply = () => {
    const src = band.currentSrc;
    if (!src || !band.naturalWidth) return;
    // CSSOM custom property (not a style attribute): unaffected by CSP style-src
    glint.style.setProperty("--glint-mask", `url(${JSON.stringify(src)})`);
    root.dataset.glint = "";
  };
  band.addEventListener("load", apply);
  if (band.complete) apply();
}

function init() {
  document.querySelectorAll<HTMLElement>("[data-showcase]").forEach(setup);
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
else init();
