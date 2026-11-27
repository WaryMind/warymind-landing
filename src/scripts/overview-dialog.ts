/**
 * "Watch Overview" dialog behaviour (markup: src/components/OverviewDialog.astro).
 *
 *   [data-overview-open]    any element; click → showModal() (focus returns to it on close)
 *   [data-overview-close]   inside the dialog; click → animated close
 *   [data-overview-nav]     in-page link inside the dialog; closes, then scrolls to its hash
 *   data-video="<url>"      on the dialog; YouTube → youtube-nocookie iframe, else <video>.
 *                           Injected on open, removed on close (stops playback, no idle iframe).
 *
 * Escape and backdrop click close (animated). Page scroll is locked while open.
 */
import { animate } from "motion";
import { lockScroll, unlockScroll } from "./scroll-lock";

const EASE_OUT = [0.16, 1, 0.3, 1] as const;
const EASE_IN = [0.4, 0, 1, 1] as const;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const YOUTUBE_HOST = /(^|\.)(youtube\.com|youtube-nocookie\.com|youtu\.be)$/i;

/** Normalise any YouTube URL to a privacy-enhanced embed URL, or null if it isn't YouTube. */
function youtubeEmbed(raw: string): URL | null {
  let url: URL;
  try {
    url = new URL(raw, window.location.href);
  } catch {
    return null;
  }
  if (!YOUTUBE_HOST.test(url.hostname)) return null;

  let id = "";
  if (/youtu\.be$/i.test(url.hostname)) id = url.pathname.slice(1);
  else if (/^\/(embed|shorts|live)\//.test(url.pathname)) id = url.pathname.split("/")[2] ?? "";
  else id = url.searchParams.get("v") ?? "";
  id = id.split("/")[0] ?? "";
  if (!/^[\w-]{6,}$/.test(id)) return null;

  const embed = new URL(`https://www.youtube-nocookie.com/embed/${id}`);
  // keep caller params (e.g. start=), then force sensible defaults
  url.searchParams.forEach((value, key) => {
    if (key === "v" || key === "si") return;
    if (key === "t") {
      // share links use t=90 / t=1m30s; the embed player only understands start=<seconds>
      const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(value);
      const secs = m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
      if (secs > 0) embed.searchParams.set("start", String(secs));
      return;
    }
    embed.searchParams.set(key, value);
  });
  embed.searchParams.set("autoplay", "1");
  embed.searchParams.set("rel", "0");
  embed.searchParams.set("modestbranding", "1");
  return embed;
}

function createPlayer(src: string): HTMLElement {
  const embed = youtubeEmbed(src);
  if (embed) {
    const iframe = document.createElement("iframe");
    iframe.src = embed.href;
    iframe.title = "WaryMind overview video";
    iframe.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    return iframe;
  }
  const video = document.createElement("video");
  video.src = src;
  video.controls = true;
  video.autoplay = true;
  video.playsInline = true;
  video.preload = "metadata";
  video.setAttribute("aria-label", "WaryMind overview video");
  return video;
}

function init() {
  const dialog = document.querySelector<HTMLDialogElement>("[data-overview-dialog]");
  if (!dialog || typeof dialog.showModal !== "function") return;
  const dlg: HTMLDialogElement = dialog;

  const panel = dlg.querySelector<HTMLElement>("[data-overview-panel]");
  const frame = dlg.querySelector<HTMLElement>("[data-overview-frame]");
  const videoView = dlg.querySelector<HTMLElement>("[data-overview-video]");
  const soonView = dlg.querySelector<HTMLElement>("[data-overview-soon]");

  let trigger: HTMLElement | null = null;
  let active = false; // between open() and cleanup()
  let closing = false; // exit animation running
  let restoreFocus = true;
  let pointerDownOnBackdrop = false;

  /** Idempotent: runs after our animated close AND on the native `close` event. */
  function cleanup() {
    if (!active) return;
    active = false;
    closing = false;
    unlockScroll("dialog");
    frame?.replaceChildren();
    // Motion re-commits the final keyframe after its promise settles → clear a frame later
    requestAnimationFrame(() => {
      if (active) return;
      dlg.style.removeProperty("opacity");
      panel?.style.removeProperty("opacity");
      panel?.style.removeProperty("transform");
    });
    const back = trigger;
    trigger = null;
    if (restoreFocus && back?.isConnected) back.focus({ preventScroll: true });
  }

  function open(from: HTMLElement | null) {
    if (dlg.open || active) return;
    active = true;
    closing = false;
    restoreFocus = true;
    trigger = from;

    const src = dlg.dataset.video?.trim() ?? "";
    const hasVideo = src.length > 0;
    if (videoView) videoView.hidden = !hasVideo;
    if (soonView) soonView.hidden = hasVideo;
    if (panel) panel.dataset.state = hasVideo ? "video" : "soon";
    dlg.setAttribute("aria-labelledby", hasVideo ? "overview-video-title" : "overview-soon-title");
    if (hasVideo) dlg.removeAttribute("aria-describedby");
    else dlg.setAttribute("aria-describedby", "overview-soon-desc");

    // leftovers of a previous animated close (Motion's last frame: opacity 0) would
    // otherwise make a reduced-motion open show an invisible panel
    dlg.style.removeProperty("opacity");
    panel?.style.removeProperty("opacity");
    panel?.style.removeProperty("transform");
    lockScroll("dialog");
    dlg.showModal();
    if (hasVideo && frame) frame.replaceChildren(createPlayer(src));

    if (reducedMotion.matches) {
      animate(dlg, { opacity: [0, 1] }, { duration: 0.15, ease: "linear" });
      return;
    }
    animate(dlg, { opacity: [0, 1] }, { duration: 0.3, ease: "easeOut" });
    if (panel) {
      animate(
        panel,
        {
          opacity: [0, 1],
          transform: ["translate3d(0, 16px, 0) scale(0.965)", "translate3d(0, 0, 0) scale(1)"],
        },
        { duration: 0.6, ease: EASE_OUT },
      );
    }
  }

  async function hide(options: { restoreFocus?: boolean } = {}) {
    if (!dlg.open || closing) return;
    closing = true;
    restoreFocus = options.restoreFocus ?? true;

    const reduce = reducedMotion.matches;
    const duration = reduce ? 0.12 : 0.22;
    const runs = [animate(dlg, { opacity: 0 }, { duration, ease: EASE_IN })];
    if (panel && !reduce) {
      runs.push(
        animate(
          panel,
          { opacity: 0, transform: "translate3d(0, 10px, 0) scale(0.98)" },
          { duration, ease: EASE_IN },
        ),
      );
    }
    try {
      await Promise.all(runs);
    } catch {
      /* interrupted — close anyway */
    }
    if (dlg.open) dlg.close();
    cleanup();
  }

  /** After the dialog has closed, move to an in-page anchor (focus start point follows). */
  function goTo(hash: string) {
    const target = document.getElementById(decodeURIComponent(hash.slice(1)));
    const focused = document.activeElement;
    if (focused instanceof HTMLElement) focused.blur();
    if (!target) {
      window.location.hash = hash;
      return;
    }
    if (window.location.hash === hash) {
      target.scrollIntoView({
        behavior: reducedMotion.matches ? "auto" : "smooth",
        block: "start",
      });
    } else {
      window.location.hash = hash;
    }
  }

  // openers (delegated → works for any trigger on the page)
  document.addEventListener("click", (event) => {
    const el =
      event.target instanceof Element
        ? event.target.closest<HTMLElement>("[data-overview-open]")
        : null;
    if (!el) return;
    event.preventDefault();
    open(el);
  });

  dlg.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;

    // backdrop (the dialog box itself is the scrim; the panel is its child)
    if (target === dlg) {
      if (pointerDownOnBackdrop) void hide();
      pointerDownOnBackdrop = false;
      return;
    }
    pointerDownOnBackdrop = false;

    if (target.closest("[data-overview-close]")) {
      void hide();
      return;
    }

    const nav = target.closest<HTMLAnchorElement>("a[data-overview-nav]");
    const hash = nav?.getAttribute("href") ?? "";
    if (nav && hash.startsWith("#")) {
      event.preventDefault();
      void hide({ restoreFocus: false }).then(() => goTo(hash));
    }
  });

  // only treat it as a backdrop click if the press also started on the backdrop
  // (a text selection dragged out of the panel must not close the dialog)
  dlg.addEventListener("pointerdown", (event) => {
    pointerDownOnBackdrop = event.target === dlg;
  });

  // Escape → animate out instead of the instant native close
  dlg.addEventListener("cancel", (event) => {
    if (!event.cancelable) return; // browser insists; `close` handler cleans up
    event.preventDefault();
    void hide();
  });

  // any close path we didn't animate (form[method=dialog], forced cancel, …)
  dlg.addEventListener("close", cleanup);
}

init();
