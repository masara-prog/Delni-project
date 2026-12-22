import { useMemo, useState } from "react";
import { ChevronDown, Clock3, Loader2, LocateFixed, MapPin, Navigation, Phone, Store } from "lucide-react";
import { branchMapsHref, branchesByDistance, type Branch } from "@/lib/branches";
import { formatDistance, useNearby } from "@/lib/nearby";
import { useLanguage } from "@/lib/i18n";

/**
 * The restaurant's branches in its details window, kept short: one slim line for the nearest branch (distance,
 * directions, call) and the other branches folded behind a button, shown as small cards side by side.
 */
export function RestaurantBranches({ restaurantName, branches }: { restaurantName: string; branches: Branch[] }) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const nearby = useNearby(branches.length > 1);
  const origin = nearby.status === "ready" ? nearby.origin : null;
  const rows = useMemo(() => branchesByDistance(branches, origin), [branches, origin]);
  const [open, setOpen] = useState(false);
  if (branches.length < 2) return null;
  const [first, ...rest] = rows;

  const dist = (km: number | null, approx: boolean) => (km === null ? null : formatDistance(km, approx, isAr));
  const label = (b: Branch) => (b.main ? "الفرع الرئيسي" : b.name);
  const place = (b: Branch) => [b.city, b.address].filter(Boolean).join(" · ");

  return (
    <section className="px-4 sm:px-6 pb-4" aria-label="فروع المطعم">
      <div className="rounded-2xl ring-1 ring-slate-200 dark:ring-slate-700 bg-white dark:bg-slate-900 overflow-hidden">
        {/* The nearest branch, one line */}
        <div className="flex items-center gap-2.5 p-2.5">
          <span className="relative w-9 h-9 shrink-0 rounded-xl bg-[#00736F] text-white grid place-items-center">
            <Navigation className="w-4 h-4" aria-hidden="true" />
            {origin && <span className="absolute -top-0.5 -end-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900 animate-pulse" />}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[10.5px] font-black text-[#00736F]">
              {nearby.status === "locating" ? (
                <span className="inline-flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />نحدد موقعك…</span>
              ) : origin ? (
                nearby.source?.kind === "city" ? `الأقرب إلى ${nearby.source.name}` : "الأقرب إليك"
              ) : (
                <button type="button" onClick={nearby.locate} className="inline-flex items-center gap-1 underline underline-offset-2 cursor-pointer">
                  <LocateFixed className="w-3 h-3" aria-hidden="true" />اعرض الأقرب إليّ
                </button>
              )}
              {dist(first.km, first.approx) && <span className="text-slate-400 font-bold tabular-nums">· {dist(first.km, first.approx)}</span>}
            </div>
            <div className="text-[13px] font-black text-[#0F172A] dark:text-white truncate leading-tight">{label(first.branch)}</div>
            {place(first.branch) && <div className="text-[11px] text-slate-500 truncate">{place(first.branch)}</div>}
          </div>
          <a href={branchMapsHref(restaurantName, first.branch)} target="_blank" rel="noreferrer" className="press shrink-0 h-9 px-3 rounded-xl bg-[#00736F] hover:bg-[#005F5B] text-white text-[11.5px] font-black inline-flex items-center gap-1 transition">
            <Navigation className="w-3.5 h-3.5" aria-hidden="true" /> الاتجاهات
          </a>
          {first.branch.phone && (
            <a href={`tel:${first.branch.phone}`} aria-label={`اتصال بـ ${label(first.branch)}`} className="press shrink-0 w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 grid place-items-center transition">
              <Phone className="w-4 h-4" aria-hidden="true" />
            </a>
          )}
        </div>

        {/* The other branches, folded */}
        {rest.length > 0 && (
          <>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="w-full flex items-center gap-2 px-3 h-9 border-t border-slate-100 dark:border-slate-800 text-[11.5px] font-black text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer transition"
            >
              <Store className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
              {open ? "إخفاء الفروع" : `${rest.length === 1 ? "فرع آخر" : rest.length === 2 ? "فرعان آخران" : `${rest.length} فروع أخرى`}`}
              <span className="text-slate-400 font-bold truncate">{!open && `· ${rest.map((r) => r.branch.city || r.branch.name).filter((v, i, a) => a.indexOf(v) === i).join("، ")}`}</span>
              <ChevronDown className={`ms-auto w-4 h-4 shrink-0 transition-transform duration-300 ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
            <div className={`grid transition-[grid-template-rows] duration-300 ease-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
              <div className="overflow-hidden">
                <div className="ms-track flex gap-2 overflow-x-auto snap-x px-2.5 pb-2.5 pt-0.5">
                  {rest.map(({ branch, km, approx }) => (
                    <div key={branch.id} className="snap-start shrink-0 w-[200px] rounded-xl bg-slate-50 dark:bg-slate-800/70 ring-1 ring-slate-200/70 dark:ring-slate-700 p-2.5 flex flex-col gap-1.5">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 mt-0.5 text-slate-400 shrink-0" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12px] font-black text-[#0F172A] dark:text-white truncate">{label(branch)}</div>
                          <div className="text-[10.5px] text-slate-500 truncate">{place(branch) || "—"}</div>
                          {branch.hours && (
                            <div className="text-[10.5px] text-slate-500 truncate inline-flex items-center gap-1 max-w-full">
                              <Clock3 className="w-3 h-3 shrink-0" aria-hidden="true" />
                              <span className="truncate">{branch.hours}</span>
                            </div>
                          )}
                        </div>
                        {dist(km, approx) && <span className="shrink-0 text-[10px] font-black text-[#00736F] tabular-nums">{dist(km, approx)}</span>}
                      </div>
                      <div className="flex gap-1.5">
                        <a href={branchMapsHref(restaurantName, branch)} target="_blank" rel="noreferrer" className="flex-1 h-7 rounded-lg bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-[#00736F] text-[10.5px] font-black text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1 transition">
                          <Navigation className="w-3 h-3" aria-hidden="true" /> الاتجاهات
                        </a>
                        {branch.phone && (
                          <a href={`tel:${branch.phone}`} aria-label={`اتصال بـ ${label(branch)}`} className="w-7 h-7 rounded-lg bg-white dark:bg-slate-900 ring-1 ring-slate-200 dark:ring-slate-700 hover:ring-[#00736F] grid place-items-center transition">
                            <Phone className="w-3 h-3 text-slate-600 dark:text-slate-300" aria-hidden="true" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
