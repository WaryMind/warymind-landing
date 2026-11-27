/**
 * Page scroll lock shared by the mobile menu (navbar.ts) and the overview
 * dialog (overview-dialog.ts).
 *
 * With classic (non-overlay) scrollbars, hiding the root scrollbar widens the
 * viewport, so both the page and the fixed header get the scrollbar width as
 * right padding — otherwise the header's logo / CTA jump sideways on every
 * open and close.
 *
 * Locks are keyed by owner, so one owner's unlock never releases another's
 * lock, and locking / unlocking twice is harmless.
 */
const owners = new Set<string>();

export function lockScroll(owner: string): void {
  if (owners.has(owner)) return;
  owners.add(owner);
  if (owners.size > 1) return; // already locked by someone else
  const root = document.documentElement;
  const sbw = window.innerWidth - root.clientWidth; // measure BEFORE overflow:hidden
  root.style.overflow = "hidden";
  if (sbw > 0) {
    root.style.paddingRight = `${sbw}px`;
    document.getElementById("site-header")?.style.setProperty("padding-right", `${sbw}px`);
  }
}

export function unlockScroll(owner: string): void {
  if (!owners.delete(owner) || owners.size > 0) return;
  const root = document.documentElement;
  root.style.removeProperty("overflow");
  root.style.removeProperty("padding-right");
  document.getElementById("site-header")?.style.removeProperty("padding-right");
}
