import { useEffect, useState } from "react";

// Opens the floating support window from anywhere (a dashboard button, a notification link)
export const OPEN_SUPPORT_EVENT = "dalni:open-support";
export const openSupport = () => window.dispatchEvent(new Event(OPEN_SUPPORT_EVENT));

/**
 * True while a full-screen dialog (a booking form, a hotel's details...) covers the page. The round floating
 * launchers hide then, so they never sit on top of the dialog's own buttons.
 */
export function useBlockingOverlay(): boolean {
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const check = () => {
      const el = document.querySelector<HTMLElement>(".fixed.inset-0:not([data-floating])");
      // (a fixed element has no offsetParent, so its drawn boxes tell whether it is shown)
      const on = !!el && el.getClientRects().length > 0;
      setCovered((c) => (c === on ? c : on));
    };
    check();
    const t = window.setInterval(check, 600);
    return () => window.clearInterval(t);
  }, []);
  return covered;
}
