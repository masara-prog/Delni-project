/**
 * Status of a licence or contract end date, by the same rule as the server's expiry alerts
 * (ContractExpiryAlerts.php, LicenceRules.php): from 60 days (two months) before it is "soon", and on the date itself it counts as expired.
 */
export type LicenceState = {
  kind: "expired" | "soon" | "ok" | "none";
  /** Days left (0 or less once expired) */
  days: number;
  /** yyyy-mm-dd, or "" */
  date: string;
  /** Short Arabic label for a badge */
  labelAr: string;
  labelEn: string;
};

export const LICENCE_WARN_DAYS = 60;

function daysWordAr(n: number): string {
  if (n === 1) return "يوم واحد";
  if (n === 2) return "يومين";
  if (n >= 3 && n <= 10) return `${n} أيام`;
  return `${n} يوماً`;
}

export function licenceState(value?: string | null, now: Date = new Date()): LicenceState {
  const date = value ? String(value).slice(0, 10) : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { kind: "none", days: 0, date: "", labelAr: "غير محدد", labelEn: "Not set" };
  const [y, m, d] = date.split("-").map(Number);
  const end = Date.UTC(y, m - 1, d);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = Math.round((end - today) / 86_400_000);
  if (days <= 0) {
    return { kind: "expired", days, date, labelAr: `منتهية منذ ${date}`, labelEn: `Expired ${date}` };
  }
  if (days <= LICENCE_WARN_DAYS) {
    return { kind: "soon", days, date, labelAr: `تنتهي بعد ${daysWordAr(days)}`, labelEn: `Ends in ${days} day${days === 1 ? "" : "s"}` };
  }
  return { kind: "ok", days, date, labelAr: `سارية حتى ${date}`, labelEn: `Valid until ${date}` };
}

/** Tailwind classes for a badge of that state */
export function licenceBadgeClass(kind: LicenceState["kind"]): string {
  switch (kind) {
    case "expired":
      return "bg-red-50 text-red-700 border-red-200";
    case "soon":
      return "bg-amber-50 text-amber-800 border-amber-200";
    case "ok":
      return "bg-emerald-50 text-emerald-800 border-emerald-200";
    default:
      return "bg-slate-50 text-slate-500 border-slate-200";
  }
}
