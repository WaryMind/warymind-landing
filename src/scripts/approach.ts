/**
 * Approach step cards: pointer-following glow.
 * Writes the pointer position into `--mx` / `--my` on the hovered card
 * (CSSOM custom properties — allowed under a strict CSP); the radial glow
 * itself is pure CSS in Approach.astro. Fine pointers only, rAF-throttled.
 */
const approachFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)");

function bindStepCard(card: HTMLElement) {
  let frame = 0;
  let x = 0;
  let y = 0;

  const flush = () => {
    frame = 0;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${(x - r.left).toFixed(1)}px`);
    card.style.setProperty("--my", `${(y - r.top).toFixed(1)}px`);
  };

  card.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      x = e.clientX;
      y = e.clientY;
      if (!frame) frame = requestAnimationFrame(flush);
    },
    { passive: true },
  );
}

function initApproach() {
  if (!approachFinePointer.matches) return;
  document.querySelectorAll<HTMLElement>("[data-step-card]").forEach(bindStepCard);
}

initApproach();

// module scope (keeps these names out of the global script scope for tsc)
export {};
