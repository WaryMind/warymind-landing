/**
 * Site header behaviour (src/components/Navbar.astro).
 *
 *  - scroll state: rAF-throttled; toggles [data-scrolled] (glass bar) and
 *    [data-hidden] (hide on a fast scroll down — ≥ FAST_DY px/frame sustained
 *    for HIDE_TRAVEL px — show again on any scroll up)
 *  - desktop dropdowns: disclosure pattern; hover (fine pointers, 120ms close
 *    delay), click, Enter/Space, ArrowUp/Down/Home/End, Escape, outside click,
 *    focus leaving; Motion enter/exit
 *  - mobile sheet: scroll lock, inert background, focus in/out, Escape,
 *    accordions, staggered Motion entrance
 *
 * With prefers-reduced-motion: no Motion calls, no auto-hide, instant toggles.
 */
import { animate, stagger } from "motion";
import { lockScroll, unlockScroll } from "./scroll-lock";

type Controls = ReturnType<typeof animate>;
type OpenedBy = "hover" | "click" | "key";

interface Dropdown {
  li: HTMLElement;
  btn: HTMLButtonElement;
  panel: HTMLElement;
  card: HTMLElement;
  links: HTMLAnchorElement[];
  openedBy: OpenedBy | null;
  anim: Controls | null;
}

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const EASE_IN = [0.4, 0, 1, 1] as const;
const SCROLLED_AT = 16;
const AUTO_HIDE_AFTER = 360; // never hide while the hero top is in view
const HIDE_TRAVEL = 72; // px of continuous *fast* downward travel before hiding
const FAST_DY = 6; // px per frame that counts as a fast scroll (slow reading never hides)
const SHOW_TRAVEL = 10; // px of upward travel before showing again
const JUMP = 600; // a per-frame delta this large is a jump, not a scroll gesture
const CLOSE_DELAY = 120;

const header = document.getElementById("site-header");
if (header) initNavbar(header);

function initNavbar(header: HTMLElement): void {
  const reduceMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hoverMQ = window.matchMedia("(hover: hover) and (pointer: fine)");
  const desktopMQ = window.matchMedia("(min-width: 64rem)");
  const reduced = () => reduceMQ.matches;

  let menuOpen = false;
  let current: Dropdown | null = null;

  /* ------------------------------------------------------------------ */
  /* scroll state                                                         */
  /* ------------------------------------------------------------------ */
  let lastY = window.scrollY;
  let travel = 0;
  let ticking = false;
  let holdVisibleUntil = 0;

  const setHidden = (hidden: boolean) => {
    if ((header.dataset.hidden === "true") !== hidden) header.dataset.hidden = String(hidden);
  };

  const canAutoHide = () =>
    !reduced() &&
    !menuOpen &&
    current === null &&
    performance.now() > holdVisibleUntil &&
    !header.querySelector(":focus-visible");

  const update = () => {
    ticking = false;
    const y = Math.max(0, window.scrollY);
    const scrolled = y > SCROLLED_AT;
    if ((header.dataset.scrolled === "true") !== scrolled)
      header.dataset.scrolled = String(scrolled);

    const dy = y - lastY;
    lastY = y;
    if (dy === 0) return;
    if (Math.abs(dy) > JUMP) {
      // programmatic jump (scroll restoration, scrollTo, Home/End): not a gesture —
      // never hides; a jump up (or back into the hero) reveals the bar
      travel = 0;
      if (dy < 0 || y < AUTO_HIDE_AFTER) setHidden(false);
      return;
    }
    if (dy > 0) travel = dy >= FAST_DY ? Math.max(travel, 0) + dy : 0;
    else travel = Math.min(travel, 0) + dy;

    if (y < AUTO_HIDE_AFTER || !canAutoHide()) {
      setHidden(false);
      if (!canAutoHide()) travel = 0;
    } else if (travel > HIDE_TRAVEL) {
      setHidden(true);
    } else if (travel < -SHOW_TRAVEL) {
      setHidden(false);
    }
  };

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  update();

  // keep the bar visible while an in-page anchor jump is smooth-scrolling
  const holdVisible = (ms = 1200) => {
    holdVisibleUntil = performance.now() + ms;
    travel = 0;
    setHidden(false);
  };
  window.addEventListener("hashchange", () => holdVisible());
  header.addEventListener("focusin", () => setHidden(false));
  // arriving on /#section from another page: the initial fragment scroll is smooth too
  if (location.hash) holdVisible();
  // any same-page anchor link (header, hero CTA, overview dialog, footer …) keeps the
  // bar visible during the jump — a repeat click on the current hash fires no hashchange
  document.addEventListener("click", (e) => {
    const a = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (a && a.hash && a.origin === location.origin && a.pathname === location.pathname)
      holdVisible();
  });

  /* ------------------------------------------------------------------ */
  /* desktop dropdowns                                                    */
  /* ------------------------------------------------------------------ */
  const dropdowns: Dropdown[] = [];
  header.querySelectorAll<HTMLElement>("[data-dd]").forEach((li) => {
    const btn = li.querySelector<HTMLButtonElement>("[data-dd-trigger]");
    const panel = li.querySelector<HTMLElement>("[data-dd-panel]");
    const card = li.querySelector<HTMLElement>("[data-dd-card]");
    if (!btn || !panel || !card) return;
    const links = Array.from(li.querySelectorAll<HTMLAnchorElement>("[data-dd-link]"));
    dropdowns.push({ li, btn, panel, card, links, openedBy: null, anim: null });
  });

  let closeTimer = 0;
  const cancelClose = () => window.clearTimeout(closeTimer);

  const resetCard = (dd: Dropdown) => {
    dd.card.style.removeProperty("opacity");
    dd.card.style.removeProperty("transform");
  };

  function openDropdown(dd: Dropdown, by: OpenedBy): void {
    cancelClose();
    if (current === dd) {
      // already open (or closing) — upgrade how it was opened, keep it open
      if (by !== "hover") dd.openedBy = by;
      if (dd.panel.dataset.state === "open") return;
    }

    let switching = false;
    if (current && current !== dd) {
      closeDropdown(current, { instant: true });
      switching = true;
    }

    const wasClosed = dd.panel.dataset.state === "closed";
    current = dd;
    dd.openedBy = by;
    dd.btn.setAttribute("aria-expanded", "true");
    dd.panel.dataset.state = "open";
    setHidden(false);

    dd.anim?.stop();
    if (reduced()) {
      resetCard(dd);
      return;
    }
    if (wasClosed) {
      // switching between open menus: a quicker, flatter entrance reads as one surface
      dd.anim = switching
        ? animate(
            dd.card,
            { opacity: [0, 1], y: [2, 0], scale: [0.995, 1] },
            { duration: 0.16, ease: EASE_OUT },
          )
        : animate(
            dd.card,
            { opacity: [0, 1], y: [6, 0], scale: [0.98, 1] },
            { duration: 0.22, ease: EASE_OUT },
          );
    } else {
      // re-opened mid-exit: continue from where it is
      dd.anim = animate(dd.card, { opacity: 1, y: 0, scale: 1 }, { duration: 0.2, ease: EASE_OUT });
    }
  }

  function closeDropdown(
    dd: Dropdown,
    opts: { instant?: boolean; returnFocus?: boolean } = {},
  ): void {
    if (current === dd) current = null;
    dd.openedBy = null;
    dd.btn.setAttribute("aria-expanded", "false");
    if (opts.returnFocus) dd.btn.focus();
    if (dd.panel.dataset.state === "closed") return;

    dd.anim?.stop();
    if (opts.instant || reduced()) {
      dd.anim = null;
      dd.panel.dataset.state = "closed";
      resetCard(dd);
      return;
    }
    dd.panel.dataset.state = "closing";
    const a = animate(
      dd.card,
      { opacity: 0, y: 4, scale: 0.985 },
      { duration: 0.14, ease: EASE_IN },
    );
    dd.anim = a;
    a.then(() => {
      if (dd.anim === a && dd.panel.dataset.state === "closing") {
        dd.panel.dataset.state = "closed";
        dd.anim = null;
        // Motion re-commits the final keyframe after the promise settles → clear a frame later
        requestAnimationFrame(() => {
          if (dd.panel.dataset.state === "closed" && dd.anim === null) resetCard(dd);
        });
      }
    });
  }

  const closeCurrent = (opts?: { instant?: boolean; returnFocus?: boolean }) => {
    if (current) closeDropdown(current, opts);
  };

  const focusLink = (dd: Dropdown, index: number) => {
    const n = dd.links.length;
    if (!n) return;
    dd.links[((index % n) + n) % n]?.focus();
  };

  for (const dd of dropdowns) {
    // hover (real mouse on a hover-capable device only — never touch emulation)
    dd.li.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || !hoverMQ.matches) return;
      openDropdown(dd, "hover");
    });
    dd.li.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse" || !hoverMQ.matches) return;
      if (current !== dd || dd.openedBy === "key") return;
      cancelClose();
      closeTimer = window.setTimeout(() => {
        if (current === dd && dd.openedBy !== "key") closeDropdown(dd);
      }, CLOSE_DELAY);
    });

    // click / Enter / Space (keyboard activation reports detail === 0)
    dd.btn.addEventListener("click", (e) => {
      const by: OpenedBy = e.detail === 0 ? "key" : "click";
      if (current === dd && dd.panel.dataset.state === "open") {
        // a click on a menu that hover just opened keeps it open
        if (by === "click" && dd.openedBy === "hover") {
          dd.openedBy = "click";
          return;
        }
        closeDropdown(dd);
      } else {
        openDropdown(dd, by);
      }
    });

    dd.li.addEventListener("keydown", (e) => {
      const target = e.target as HTMLElement;
      const onTrigger = target === dd.btn;
      const idx = dd.links.indexOf(target as HTMLAnchorElement);

      switch (e.key) {
        case "ArrowDown":
          e.preventDefault();
          if (onTrigger) {
            openDropdown(dd, "key");
            focusLink(dd, 0);
          } else if (idx > -1) focusLink(dd, idx + 1);
          break;
        case "ArrowUp":
          e.preventDefault();
          if (onTrigger) {
            openDropdown(dd, "key");
            focusLink(dd, -1);
          } else if (idx > -1) focusLink(dd, idx - 1);
          break;
        case "Home":
          if (idx > -1) {
            e.preventDefault();
            focusLink(dd, 0);
          }
          break;
        case "End":
          if (idx > -1) {
            e.preventDefault();
            focusLink(dd, -1);
          }
          break;
      }
    });

    // focus leaving the dropdown closes it
    dd.li.addEventListener("focusout", (e) => {
      const next = e.relatedTarget as Node | null;
      if (current === dd && next && !dd.li.contains(next)) closeDropdown(dd);
    });

    for (const link of dd.links) {
      link.addEventListener("click", () => {
        closeDropdown(dd, { instant: true });
        holdVisible();
      });
    }
  }

  // outside click (a press on another trigger is left to its click handler, which
  // swaps the panels instantly instead of overlapping two animations)
  document.addEventListener("pointerdown", (e) => {
    const t = e.target as Element | null;
    if (!current || !t || current.li.contains(t)) return;
    if (t.closest("[data-dd-trigger]")) return;
    closeCurrent();
  });

  /* ------------------------------------------------------------------ */
  /* mobile sheet                                                         */
  /* ------------------------------------------------------------------ */
  const burger = header.querySelector<HTMLButtonElement>("[data-burger]");
  const sheet = header.querySelector<HTMLElement>("[data-sheet]");
  let sheetAnim: Controls | null = null;
  let inerted: HTMLElement[] = [];

  const lockPage = () => {
    lockScroll("menu");
    inerted = Array.from(document.body.children).filter(
      (el): el is HTMLElement =>
        el instanceof HTMLElement &&
        el !== header &&
        !el.contains(header) &&
        el.tagName !== "SCRIPT" &&
        !el.inert,
    );
    inerted.forEach((el) => (el.inert = true));
  };

  /** Undo everything the open menu changed outside the header. Safe to call twice. */
  const teardown = () => {
    unlockScroll("menu");
    inerted.forEach((el) => (el.inert = false));
    inerted = [];
    header.dataset.menuOpen = "false";
    burger?.setAttribute("aria-expanded", "false");
  };

  const accordions = sheet
    ? Array.from(sheet.querySelectorAll<HTMLButtonElement>("[data-acc-trigger]"))
    : [];
  const collapseAll = () => accordions.forEach((b) => b.setAttribute("aria-expanded", "false"));

  function openMenu(): void {
    if (!sheet || !burger || menuOpen) return;
    menuOpen = true;
    closeCurrent({ instant: true });
    setHidden(false);
    header.dataset.menuOpen = "true";
    burger.setAttribute("aria-expanded", "true");
    lockPage();

    sheetAnim?.stop();
    sheet.hidden = false;
    // a previous animated close can leave Motion's last frame (opacity 0) inline;
    // clear it so a reduced-motion open is never invisible
    sheet.style.removeProperty("opacity");
    sheet.style.removeProperty("transform");
    sheet.scrollTop = 0;

    if (!reduced()) {
      sheetAnim = animate(
        sheet,
        { opacity: [0, 1], y: [-6, 0] },
        { duration: 0.3, ease: EASE_OUT },
      );
      animate(
        sheet.querySelectorAll("[data-sheet-item]"),
        { opacity: [0, 1], y: [10, 0] },
        { duration: 0.5, ease: EASE_OUT, delay: stagger(0.045, { startDelay: 0.06 }) },
      );
    }

    const first = sheet.querySelector<HTMLElement>("[data-acc-trigger], [data-sheet-link]");
    first?.focus({ preventScroll: true });
  }

  function closeMenu(opts: { returnFocus?: boolean; instant?: boolean } = {}): void {
    if (!sheet || !burger || !menuOpen) return;
    menuOpen = false;
    teardown();
    if (opts.returnFocus) burger.focus({ preventScroll: true });

    sheetAnim?.stop();
    if (opts.instant || reduced()) {
      sheet.hidden = true;
      sheet.style.removeProperty("opacity");
      sheet.style.removeProperty("transform");
      collapseAll();
      return;
    }
    const a = animate(sheet, { opacity: 0, y: -4 }, { duration: 0.18, ease: EASE_IN });
    sheetAnim = a;
    a.then(() => {
      if (!menuOpen && sheetAnim === a) {
        sheet.hidden = true;
        collapseAll();
        // Motion re-commits the final keyframe after the promise settles → clear a frame later
        requestAnimationFrame(() => {
          if (!menuOpen && sheetAnim === a) {
            sheet.style.removeProperty("opacity");
            sheet.style.removeProperty("transform");
          }
        });
      }
    });
  }

  burger?.addEventListener("click", () =>
    menuOpen ? closeMenu({ returnFocus: true }) : openMenu(),
  );

  // accordions — one group open at a time
  for (const trigger of accordions) {
    trigger.addEventListener("click", () => {
      const open = trigger.getAttribute("aria-expanded") !== "true";
      accordions.forEach((b) => b.setAttribute("aria-expanded", String(open && b === trigger)));
    });
  }

  // any link in the sheet navigates and closes it (scroll is unlocked synchronously,
  // before the browser performs the anchor jump)
  sheet?.querySelectorAll<HTMLAnchorElement>("[data-sheet-link]").forEach((link) => {
    link.addEventListener("click", () => {
      closeMenu();
      holdVisible();
    });
  });

  // any header link (logo, Research, Contact, CTA …) keeps the bar visible during the jump
  header.querySelectorAll<HTMLAnchorElement>("a[href]").forEach((a) => {
    a.addEventListener("click", () => holdVisible());
  });

  /* ------------------------------------------------------------------ */
  /* global keys / environment changes                                    */
  /* ------------------------------------------------------------------ */
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (menuOpen) {
      e.preventDefault();
      closeMenu({ returnFocus: true });
      return;
    }
    if (current) {
      const focusInside = current.li.contains(document.activeElement);
      closeDropdown(current, { returnFocus: focusInside });
    }
  });

  desktopMQ.addEventListener("change", (e) => {
    if (e.matches) closeMenu({ instant: true });
    else closeCurrent({ instant: true });
  });

  // leaving via bfcache must not freeze the page (inert / scroll lock)
  window.addEventListener("pagehide", () => {
    closeMenu({ instant: true });
    closeCurrent({ instant: true });
    teardown();
  });
}
