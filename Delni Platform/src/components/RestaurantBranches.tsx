import { useMemo } from "react";
import { Clock, Loader2, LocateFixed, MapPin, Navigation, Phone, Store } from "lucide-react";
import { branchMapsHref, branchesByDistance, type Branch } from "@/lib/branches";
import { formatDistance, useNearby } from "@/lib/nearby";
import { useLanguage } from "@/lib/i18n";

/**
 * The restaurant's branches in its details window, nearest to the tourist first. The nearest one is a highlighted
 * card with directions and a call button; the others are rows under it.
 */
export function RestaurantBranches({ restaurantName, branches }: { restaurantName: string; branches: Branch[] }) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const nearby = useNearby(branches.length > 1);
  const origin = nearby.status === "ready" ? nearby.origin : null;
  const rows = useMemo(() => branchesByDistance(branches, origin), [branches, origin]);
  if (branches.length < 2) return null;
  const [first, ...rest] = rows;

  const dist = (km: number | null, approx: boolean) => (km === null ? null : formatDistance(km, approx, isAr));

  return (
    <section className="px-4 sm:px-6 pb-4" aria-label="فروع المطعم">
      <div className="flex items-center gap-2 mb-2.5">
        <span className="w-8 h-8 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><Store className="w-4 h-4" aria-hidden="true" /></span>
        <h3 className="text-sm font-black text-[#0F172A] dark:text-white">فروع المطعم <span className="text-slate-400 font-bold">· {branches.length}</span></h3>
        <span className="ms-auto text-[11px] font-bold text-slate-500">
          {nearby.status === "locating" ? (
            <span className="inline-flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />نحدد موقعك…</span>
          ) : origin ? (
            nearby.source?.kind === "city" ? `مرتبة من الأقرب إلى ${nearby.source.name}` : "مرتبة من الأقرب إليك"
          ) : (
            <button type="button" onClick={nearby.locate} className="inline-flex items-center gap-1 text-[#00736F] underline underline-offset-2 cursor-pointer">
              <LocateFixed className="w-3 h-3" aria-hidden="true" />اعرض الأقرب إليّ
            </button>
          )}
        </span>
      </div>

      {/* The nearest branch */}
      <div className="relative overflow-hidden rounded-2xl p-4 text-white" style={{ background: "linear-gradient(125deg,#0B4F57 0%,#00736F 60%,#0E9F8F 100%)" }}>
        <span aria-hidden="true" className="absolute -top-10 -end-10 w-36 h-36 rounded-full bg-white/10" />
        <div className="relative flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 h-6 px-2.5 rounded-full bg-amber-300 text-[#0B1424] text-[11px] font-black">
              <Navigation className="w-3 h-3" aria-hidden="true" /> {origin ? "الأقرب إليك" : first.branch.main ? "الفرع الرئيسي" : "الفرع"}
            </span>
            <div className="mt-2 text-base font-black leading-tight">{first.branch.main ? "الفرع الرئيسي" : first.branch.name}</div>
            <div className="mt-1 text-xs text-white/80 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{[first.branch.city, first.branch.address].filter(Boolean).join(" · ")}</div>
            {first.branch.hours && <div className="mt-0.5 text-xs text-white/70 flex items-center gap-1"><Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{first.branch.hours}</div>}
          </div>
          {dist(first.km, first.approx) && (
            <div className="shrink-0 text-center">
              <div className="text-2xl font-black tabular-nums leading-none">{dist(first.km, first.approx)}</div>
              <div className="text-[10px] text-white/70 mt-1">{isAr ? "عنك" : "away"}</div>
            </div>
          )}
        </div>
        <div className="relative mt-3 flex gap-2">
          <a href={branchMapsHref(restaurantName, first.branch)} target="_blank" rel="noreferrer" className="flex-1 h-10 rounded-xl bg-white text-[#0B4F57] text-xs font-black inline-flex items-center justify-center gap-1.5 hover:bg-amber-50 transition">
            <Navigation className="w-4 h-4" aria-hidden="true" /> الاتجاهات
          </a>
          {first.branch.phone && (
            <a href={`tel:${first.branch.phone}`} className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-black inline-flex items-center gap-1.5 transition" dir="ltr">
              <Phone className="w-4 h-4" aria-hidden="true" /> {first.branch.phone}
            </a>
          )}
        </div>
      </div>

      {/* The other branches */}
      <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
        {rest.map(({ branch, km, approx }) => (
          <li key={branch.id} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-900">
            <span className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-500 grid place-items-center shrink-0"><MapPin className="w-4 h-4" aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-[#0F172A] dark:text-white truncate">{branch.main ? "الفرع الرئيسي" : branch.name}</div>
              <div className="text-[11px] text-slate-500 truncate">{[branch.city, branch.address].filter(Boolean).join(" · ")}</div>
            </div>
            {dist(km, approx) && <span className="shrink-0 h-6 px-2 rounded-full bg-[#00736F]/10 text-[#00736F] text-[11px] font-black grid place-items-center tabular-nums">{dist(km, approx)}</span>}
            <a href={branchMapsHref(restaurantName, branch)} target="_blank" rel="noreferrer" aria-label={`الاتجاهات إلى ${branch.name}`} className="shrink-0 w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 grid place-items-center transition"><Navigation className="w-4 h-4 text-slate-600 dark:text-slate-300" aria-hidden="true" /></a>
            {branch.phone && <a href={`tel:${branch.phone}`} aria-label={`اتصال بـ ${branch.name}`} className="shrink-0 w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 grid place-items-center transition"><Phone className="w-4 h-4 text-slate-600 dark:text-slate-300" aria-hidden="true" /></a>}
          </li>
        ))}
      </ul>
    </section>
  );
}
