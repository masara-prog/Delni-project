import { licenceState } from "@/lib/licence";

/**
 * Filter groups shared by the admin lists (hotels, restaurants, malls, beaches, handicrafts):
 * the contract state and the Delni discount, so the admin finds what needs work in one click.
 */
export const CONTRACT_KNOWN = ["ينتهي خلال شهر", "منتهٍ", "ساري", "بلا تاريخ"];

export function contractChip(end?: string | null): string {
  const s = licenceState(end ?? "");
  if (s.kind === "none") return "بلا تاريخ";
  if (s.kind === "expired") return "منتهٍ";
  if (s.kind === "soon") return "ينتهي خلال شهر";
  return "ساري";
}

export const DISCOUNT_KNOWN = ["بخصم دلّني", "بدون خصم"];

export function discountChip(percent?: number | string | null): string {
  return Number(percent) > 0 ? "بخصم دلّني" : "بدون خصم";
}
