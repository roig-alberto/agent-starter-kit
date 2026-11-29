"use client";

import { useEffect } from "react";

/* Fix for the iOS-standalone bug where the bottom nav / workout dock strand mid-screen and
   only closing and reopening Aro puts them back. The visual viewport gets left parked below
   the layout viewport (vv.offsetTop > 0) - typically after the keyboard closes on a
   set-logging input - so every `bottom:*` fixed bar leaves the bottom edge.

   The 2026-09-12 version only listened for visibilitychange/pageshow. Five ?diag=1 readings on
   2026-09-23 caught the bug live: `off` 266-335, `act -`, `res (no resume yet)` - yet the user
   HAD app-switched. So the return is a RELOAD (iOS discarded the web view and restored it with
   the keyboard inset saved), which fires no visibilitychange and whose pageshow lands before
   this effect mounts. Hence: blur on the way out so nothing is saved, and check the visual
   viewport directly on mount and on its own events rather than on a resume that never comes.
   Not reproducible headless; verify on the iPhone with ?diag=1 (Settings -> Diagnostics). */
export default function ResumeReseat() {
  useEffect(() => {
    const vv = window.visualViewport;
    const typing = () => {
      const ae = document.activeElement as HTMLElement | null;
      return !!ae && (ae.tagName === "INPUT" || ae.tagName === "TEXTAREA" || ae.isContentEditable);
    };

    /* v3 (2026-09-25). The v2 kick rewrote `interactive-widget` in the viewport meta, but
       Safari has not shipped interactive-widget (WebKit bug 259770), so it was a no-op.
       The 2026-09-25 reading also showed the real signal: at resume `vv` was ALREADY
       793/458 with off 0; `off` only grows later as page scroll eats the 335px of slack.
       So detect the phantom inset by HEIGHT, not offsetTop, and heal with a display flip
       on <body> + a sync reflow, which forces WebKit to re-measure the viewport (the known
       standalone-PWA keyboard fix). Scroll position is restored after the flip. */
    let lastKick = 0;
    let kicks = 0;
    const reseat = () => {
      if (document.visibilityState !== "visible") return;
      if (typing()) return; // a real open keyboard shrinks the viewport on purpose
      if (!vv || window.innerHeight - vv.height < 100) return; // 100: well above toolbar jitter
      if (Date.now() - lastKick < 2000) return; // resize/scroll storms while it settles
      lastKick = Date.now();
      const y = window.scrollY;
      document.body.style.display = "none";
      void document.body.offsetHeight; // sync reflow
      document.body.style.display = "";
      window.scrollTo(0, y);
      // Read by the ?diag=1 probe, so the next reading proves whether a kick ran.
      document.documentElement.dataset.reseat = `${++kicks}@${Math.round(window.innerHeight - vv.height)}`;
    };

    /* v4 (2026-09-26). The 2026-09-26 reading showed `kick 2@335` with vv still 458: the
       display flip runs but WebKit keeps the phantom keyboard inset. WebKit only clears
       keyboard state when a text field loses focus, and a programmatic focus only reaches
       the keyboard inside a user gesture - so on the first touch while the inset is present,
       focus a hidden input and blur it in the same tick, then re-run the flip. 16px font so
       iOS does not zoom. Watch for a keyboard flash on device. */
    let taps = 0;
    const onTouch = () => {
      if (typing() || !vv || window.innerHeight - vv.height < 100) return;
      const input = document.createElement("input");
      input.setAttribute("aria-hidden", "true");
      input.tabIndex = -1;
      input.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;pointer-events:none;";
      document.body.appendChild(input);
      input.focus({ preventScroll: true });
      input.blur();
      input.remove();
      lastKick = 0; // let the flip run right after, whatever the rate limit says
      window.setTimeout(reseat, 50);
      document.documentElement.dataset.reseatTap = `${++taps}@${Math.round(window.innerHeight - vv.height)}`;
    };

    // The keyboard's close animation keeps firing resize/scroll - let it settle first.
    let t = 0;
    const schedule = () => {
      clearTimeout(t);
      t = window.setTimeout(reseat, 200);
    };

    /* PREVENTION, and the actual root cause. The user logs sets (keyboard up), switches
       app, comes back: iOS had discarded the web view WITH the keyboard inset in its saved
       state and restores it on the reload, so the page comes back already parked with no
       keyboard and nothing focused. Blurring on the way OUT means there is no keyboard
       state to save. Closing the app from the switcher works today for the same reason. */
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      const ae = document.activeElement as HTMLElement | null;
      if (typing()) ae?.blur();
    };

    const onResume = () => {
      const ae = document.activeElement as HTMLElement | null;
      if (typing()) ae?.blur();
      // iOS can restore the keyboard inset after a delay, with no resize event.
      [100, 400, 900, 2400].forEach((ms) => window.setTimeout(reseat, ms));
    };

    vv?.addEventListener("resize", schedule);
    vv?.addEventListener("scroll", schedule);
    document.addEventListener("visibilitychange", onHide);
    document.addEventListener("visibilitychange", onResume);
    window.addEventListener("pageshow", onResume);
    document.addEventListener("touchstart", onTouch, { passive: true, capture: true });
    // The confirmed path is a RELOAD, not a resume: the initial pageshow fires before this
    // effect mounts and no visibilitychange follows, so these mount checks are the only
    // trigger that runs. Spaced past the 2s rate limit so all three actually get a kick,
    // because the restore can settle after mount.
    const boot = [300, 2400, 4800].map((ms) => window.setTimeout(reseat, ms));

    return () => {
      clearTimeout(t);
      boot.forEach(clearTimeout);
      vv?.removeEventListener("resize", schedule);
      vv?.removeEventListener("scroll", schedule);
      document.removeEventListener("visibilitychange", onHide);
      document.removeEventListener("visibilitychange", onResume);
      window.removeEventListener("pageshow", onResume);
      document.removeEventListener("touchstart", onTouch, { capture: true });
    };
  }, []);
  return null;
}
