import { useEffect, useRef } from "react";
import { AppIcon } from "@/components/AppIcon";
import { licenceState, licenceBadgeClass } from "@/lib/licence";

// Drivers matching the search (name, phone, licence number, e-mail or vehicle plate); Arabic letters are compared loosely
export function filterDrivers<T extends { full_name?: string; phone_number?: string; driver_license_number?: string | number; email?: string; assigned_vehicle_plate?: string | null }>(list: T[], q: string): T[] {
  const norm = (v: unknown) => String(v ?? "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
  const term = norm(q);
  if (!term) return list;
  return list.filter((d) => [d.full_name, d.phone_number, d.driver_license_number, d.email, d.assigned_vehicle_plate].some((v) => norm(v).includes(term)));
}

// Search box above the drivers table, with a count of licences that need attention
export function DriverListToolbar({ drivers, search, onSearch }: { drivers: { license_date_valid?: string }[]; search: string; onSearch: (v: string) => void }) {
  const expired = drivers.filter((d) => licenceState(d.license_date_valid).kind === "expired").length;
  const soon = drivers.filter((d) => licenceState(d.license_date_valid).kind === "soon").length;
  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <div className="relative flex-1 min-w-[220px]">
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><AppIcon name="search" /></span>
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="ابحث بالاسم أو الهاتف أو رقم الرخصة أو لوحة المركبة..."
          autoComplete="off"
          className="w-full h-10 pr-9 pl-3 rounded-xl border border-border bg-white text-right text-xs font-semibold outline-none focus:border-primary"
        />
      </div>
      {expired > 0 && (
        <span className="inline-flex items-center gap-1 text-[11px] font-black px-3 py-1.5 rounded-xl border bg-red-50 text-red-700 border-red-200">
          <AppIcon name="alert" /> {expired} رخصة منتهية
        </span>
      )}
      {soon > 0 && (
        <span className="inline-flex items-center gap-1 text-[11px] font-black px-3 py-1.5 rounded-xl border bg-amber-50 text-amber-800 border-amber-200">
          <AppIcon name="clock" /> {soon} تنتهي خلال شهر
        </span>
      )}
    </div>
  );
}

// A licence status badge: red when expired, amber within 30 days, green otherwise
export function LicenceBadge({ date }: { date?: string | null }) {
  const lic = licenceState(date);
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-xl border whitespace-nowrap ${licenceBadgeClass(lic.kind)}`}>
      <AppIcon name={lic.kind === "expired" || lic.kind === "soon" ? "alert" : "check"} /> {lic.labelAr}
    </span>
  );
}

/** Row classes by licence state (red / amber tint), plus the pulsing ring for the row a notification opened */
export function licenceRowClass(date: string | null | undefined, focused: boolean): string {
  const kind = licenceState(date).kind;
  const tint = kind === "expired" ? "bg-red-50/60 hover:bg-red-50" : kind === "soon" ? "bg-amber-50/50 hover:bg-amber-50" : "hover:bg-slate-50/80";
  return `transition ${tint} ${focused ? "driver-row-focus" : ""}`;
}

/**
 * Brings the element with this id into view once it is on screen (once per id). Waits a moment so it runs after
 * the dashboard's own scroll to the top when a notification opens a section.
 */
export function useScrollToRow(elementId: string, enabled: boolean, dataKey: unknown) {
  const done = useRef("");
  useEffect(() => {
    if (!elementId || !enabled || done.current === elementId) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(elementId);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        done.current = elementId;
      }
    }, 450);
    return () => window.clearTimeout(t);
  }, [elementId, enabled, dataKey]);
}

// Loose Arabic/Latin comparison for searches: أ/إ/آ = ا, ة = ه, ى = ي, case-insensitive
export function normalizeSearch(v: unknown): string {
  return String(v ?? "").toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
}

/** Items whose given fields contain the search text */
export function filterBy<T>(list: T[], q: string, fields: (item: T) => unknown[]): T[] {
  const term = normalizeSearch(q);
  if (!term) return list;
  return list.filter((item) => fields(item).some((v) => normalizeSearch(v).includes(term)));
}

/** Search box with counters of expired / soon-to-expire licences or contracts (any list) */
export function EntityListToolbar({
  search,
  onSearch,
  placeholder,
  dates,
  expiredLabel,
  soonLabel,
}: {
  search: string;
  onSearch: (v: string) => void;
  placeholder: string;
  dates: (string | null | undefined)[];
  expiredLabel: string;
  soonLabel: string;
}) {
  const expired = dates.filter((d) => licenceState(d).kind === "expired").length;
  const soon = dates.filter((d) => licenceState(d).kind === "soon").length;
  return (
    <div className="flex flex-wrap items-center gap-2 mb-4">
      <div className="relative flex-1 min-w-[220px]">
        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"><AppIcon name="search" /></span>
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          className="w-full h-10 pr-9 pl-3 rounded-xl border border-border bg-white text-right text-xs font-semibold outline-none focus:border-primary"
        />
      </div>
      {expired > 0 && (
        <span className="inline-flex items-center gap-1 text-[11px] font-black px-3 py-1.5 rounded-xl border bg-red-50 text-red-700 border-red-200">
          <AppIcon name="alert" /> {expired} {expiredLabel}
        </span>
      )}
      {soon > 0 && (
        <span className="inline-flex items-center gap-1 text-[11px] font-black px-3 py-1.5 rounded-xl border bg-amber-50 text-amber-800 border-amber-200">
          <AppIcon name="clock" /> {soon} {soonLabel}
        </span>
      )}
    </div>
  );
}
