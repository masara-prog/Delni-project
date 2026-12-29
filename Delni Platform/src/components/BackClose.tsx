import { useEffect, useRef } from "react";

/*
 * The browser's Back button closes the open window (details, form, photo...) instead of leaving the page.
 *
 * Put <BackClose onClose={...} /> inside a window: while it is mounted the browser history holds one extra entry for
 * it, with the same address. Back removes that entry and closes the top window; closing the window by its own button
 * removes the entry. The router is not told about these entries, since the page itself does not change.
 */
type Entry = { close: () => void };
const DEPTH = "__dlgDepth"; // in history.state: how many windows are open at this entry
const open: Entry[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;
let ownMoves = 0; // history moves made here, not by the visitor
let leaving = false; // a full page load has started: moving the history now would cancel it

const depthNow = () => Number(window.history.state?.[DEPTH]) || 0;

function move(steps: number) {
  ownMoves++;
  window.history.go(steps);
}

// Brings the history to the number of open windows. Slightly delayed: a window that replaces another reuses its entry,
// and a link inside a window finishes its own navigation first.
function sync(delay = 80) {
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (leaving || ownMoves > 0) return;
    const depth = depthNow();
    if (open.length > depth) {
      for (let d = depth + 1; d <= open.length; d++) {
        // The prototype's method: the router replaces window.history.pushState to follow page changes
        History.prototype.pushState.call(window.history, { ...window.history.state, [DEPTH]: d }, "", window.location.href);
      }
    } else if (open.length < depth) {
      move(open.length - depth);
    }
  }, delay);
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeunload", () => (leaving = true));
  window.addEventListener("pageshow", () => (leaving = false));
  window.addEventListener(
    "popstate",
    (e) => {
      if (ownMoves > 0) {
        ownMoves--;
        e.stopImmediatePropagation();
        sync();
        return;
      }
      const depth = Number(e.state?.[DEPTH]) || 0;
      if (open.length > depth) {
        // Back with a window open: close it and stay on the page. A window that asks to stay gets its entry again.
        e.stopImmediatePropagation();
        open.slice(depth).reverse().forEach((w) => w.close());
        sync(400);
      } else if (depth > open.length) {
        // An entry left by a window that is gone (a link was followed from inside it): step over it
        sync(0);
      }
    },
    true,
  );
  // Reloaded while a window was open: its entry is dropped
  if (depthNow() > 0) sync(600);
}

export function BackClose({ onClose, enabled = true }: { onClose: () => void; enabled?: boolean }) {
  const latest = useRef(onClose);
  latest.current = onClose;
  useEffect(() => {
    if (!enabled) return;
    const entry: Entry = { close: () => latest.current() };
    open.push(entry);
    sync(0);
    return () => {
      const i = open.indexOf(entry);
      if (i >= 0) open.splice(i, 1);
      sync();
    };
  }, [enabled]);
  return null;
}
