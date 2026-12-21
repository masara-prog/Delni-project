import type { KeyboardEvent } from "react";

// The fields Enter walks through, in the order they appear in the form
const FIELDS =
  'input:not([type=hidden]):not([type=file]):not([type=checkbox]):not([type=radio]):not([disabled]):not([readonly]), select:not([disabled]), textarea:not([disabled])';
const SELECTABLE = ["text", "search", "tel", "url", "email", "number"];

/**
 * Put on a form's onKeyDown: Enter moves to the next field instead of sending the form, and on the last field it sends
 * it. In a text area Enter still starts a new line; Ctrl+Enter moves on. Buttons keep their own Enter.
 */
export function enterToNextField(e: KeyboardEvent<HTMLElement>) {
  if (e.key !== "Enter" || e.shiftKey || e.altKey || e.nativeEvent.isComposing) return;
  const t = e.target as HTMLElement;
  const tag = t.tagName;
  if (tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") return;
  if (tag === "TEXTAREA" && !(e.ctrlKey || e.metaKey)) return;
  if (tag === "INPUT" && !SELECTABLE.concat(["date", "time", "password"]).includes((t as HTMLInputElement).type)) return;

  e.preventDefault();
  // Only fields that are on screen (a closed section or a hidden fee box is skipped)
  const fields = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FIELDS)).filter((el) => el === t || el.offsetParent !== null);
  const next = fields[fields.indexOf(t) + 1];
  if (!next) {
    t.closest("form")?.requestSubmit();
    return;
  }
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: "center", behavior: "smooth" });
  if (next instanceof HTMLInputElement && SELECTABLE.includes(next.type)) {
    try {
      next.select();
    } catch {
      /* some input types cannot be selected */
    }
  }
}

/** Focuses the first field marked invalid in the form and brings it into view (after a failed save). */
export function focusFirstInvalid(root: HTMLElement | null) {
  const el = root?.querySelector<HTMLElement>('[aria-invalid="true"]');
  if (!el) return;
  el.scrollIntoView({ block: "center", behavior: "smooth" });
  el.focus({ preventScroll: true });
}
