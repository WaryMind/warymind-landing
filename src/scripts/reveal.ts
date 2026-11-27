/**
 * Scroll-reveal with Motion.
 *
 *   <div data-reveal>…</div>                    fade + rise when it enters view
 *   <div data-reveal="fade">…</div>             fade only
 *   <div data-reveal="scale">…</div>            fade + scale from .96
 *   <ul data-reveal-group>                      children with [data-reveal] are staggered
 *   data-reveal-delay="0.15"                    extra delay (seconds)
 *
 * Hidden initial state lives in global.css under
 * `@media (scripting: enabled) and (prefers-reduced-motion: no-preference)`,
 * so reduced-motion users and no-JS visitors always see content. A CSS
 * failsafe there shows everything after 2.5s unless this module has started
 * (it sets `html[data-reveal-ready]`), e.g. when the Motion chunk fails to load.
 */
import { animate, inView } from "motion";

const EASE = [0.16, 1, 0.3, 1] as const;
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function reveal(el: HTMLElement, delay = 0) {
  if (el.hasAttribute("data-revealed")) return;
  const kind = el.dataset.reveal;
  const extra = Number(el.dataset.revealDelay ?? 0) || 0;
  const y = getComputedStyle(el).getPropertyValue("--reveal-y").trim() || "18px";

  const keyframes: Record<string, (string | number)[]> = { opacity: [0, 1] };
  if (kind === "scale") keyframes.transform = ["scale(0.96)", "scale(1)"];
  else if (kind !== "fade")
    keyframes.transform = [`translate3d(0, ${y}, 0)`, "translate3d(0, 0, 0)"];

  // apply the first frame inline before releasing the CSS hidden state → no flash
  el.style.opacity = "0";
  if (keyframes.transform) el.style.transform = String(keyframes.transform[0]);
  el.setAttribute("data-revealed", "");
  animate(el, keyframes, { duration: 0.9, delay: delay + extra, ease: EASE }).then(() => {
    // Motion re-commits the final keyframe after the promise settles, so clear the
    // inline styles a frame later (otherwise every revealed element keeps a layer)
    requestAnimationFrame(() => {
      el.style.removeProperty("transform");
      el.style.removeProperty("opacity");
    });
  });
}

function init() {
  const all = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
  // The CSS failsafe already made the content visible (this module arrived > 2.5s
  // late): reveal everything at once — re-hiding it to animate it in would flash.
  const failsafeFired = all.length > 0 && getComputedStyle(all[0]!).opacity === "1";
  if (reduce || failsafeFired) {
    all.forEach((el) => el.setAttribute("data-revealed", ""));
    return;
  }

  // groups: stagger their [data-reveal] descendants together
  document.querySelectorAll<HTMLElement>("[data-reveal-group]").forEach((group) => {
    const items = Array.from(group.querySelectorAll<HTMLElement>("[data-reveal]"));
    const step = Number(group.dataset.revealGroup) || 0.08;
    inView(
      group,
      () => {
        items.forEach((el, i) => reveal(el, i * step));
      },
      { amount: 0.15, margin: "0px 0px -8% 0px" },
    );
  });

  all
    .filter((el) => !el.closest("[data-reveal-group]"))
    .forEach((el) => {
      inView(el, () => reveal(el), { amount: 0.2, margin: "0px 0px -6% 0px" });
    });
}

init();
// after init(): if it threw, the CSS failsafe stays in charge
document.documentElement.setAttribute("data-reveal-ready", "");
