import { useEffect, useMemo, useRef, useState } from "react";
import { BadgePercent } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export type DiscountWelcomePlace = { photo: string; discountPct: number };

type Kind = "hotel" | "restaurant";

const COPY: Record<Kind, { ar: { title: string; partners: (n: number) => string }; en: { title: string; partners: (n: number) => string } }> = {
  hotel: {
    ar: { title: "إقامتك أرخص مع دلّني", partners: (n) => (n === 1 ? "فندق شريك" : n === 2 ? "فندقان شريكان" : `${n} فنادق شريكة`) },
    en: { title: "Stay for less with Delni", partners: (n) => `${n} partner ${n === 1 ? "hotel" : "hotels"}` },
  },
  restaurant: {
    ar: { title: "وجبتك أرخص مع دلّني", partners: (n) => (n === 1 ? "مطعم شريك" : n === 2 ? "مطعمان شريكان" : `${n} مطاعم ومقاهٍ شريكة`) },
    en: { title: "Eat for less with Delni", partners: (n) => `${n} partner ${n === 1 ? "place" : "places"}` },
  },
};

/** Counts from 0 up to `to` once the popup opens (instant when the visitor asks for less motion). */
function useCountUp(to: number, run: boolean) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setV(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 900);
      setV(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to, run]);
  return v;
}

/**
 * A small, quiet welcome on the hotels and restaurants pages: every partner gives Delni users a discount.
 * Just the biggest discount (counting up) and one short line. It shows each time the page opens, once the list has loaded,
 * and goes away with a click anywhere (on it or on the page), Escape, or by itself after a few seconds.
 */
const AUTO_CLOSE_MS = 6000;

export function DiscountWelcome({ kind, places, ready }: { kind: Kind; places: DiscountWelcomePlace[]; ready: boolean }) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const text = isAr ? COPY[kind].ar : COPY[kind].en;
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const withDiscount = useMemo(() => places.filter((p) => p.discountPct > 0), [places]);
  const best = withDiscount.reduce((m, p) => Math.max(m, p.discountPct), 0);
  const shown = useCountUp(best, open);

  useEffect(() => {
    if (!ready || best <= 0) return;
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [ready, best]);

  const close = useRef(() => {});
  close.current = () => {
    setLeaving(true);
    setTimeout(() => {
      setOpen(false);
      setLeaving(false);
    }, 220);
  };

  useEffect(() => {
    if (!open) return;
    const shut = () => close.current();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && shut();
    // Any click or tap anywhere closes it (added a moment later so the opening click does not count)
    const t = setTimeout(() => {
      window.addEventListener("pointerdown", shut, { once: true });
    }, 50);
    const auto = setTimeout(shut, AUTO_CLOSE_MS);
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      clearTimeout(auto);
      window.removeEventListener("pointerdown", shut);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[130] grid place-items-center p-4 bg-slate-950/30 backdrop-blur-[2px] cursor-pointer"
      style={{ animation: `${leaving ? "dw-fade .22s ease-in" : "overlay-in .25s ease-out"} both` }}
      dir={dir}
      role="status"
      aria-live="polite"
    >
      <div
        className="relative w-[290px] rounded-[26px] bg-white shadow-[0_30px_70px_-25px_rgba(15,23,42,0.6)] overflow-hidden text-center px-6 pt-7 pb-6"
        style={{ animation: leaving ? "dw-out .22s ease-in both" : "dw-pop .45s cubic-bezier(.2,1.2,.4,1) both" }}
      >
        <span className="absolute -top-16 left-1/2 -translate-x-1/2 w-52 h-52 rounded-full bg-[#D96B27]/10 blur-2xl" aria-hidden="true" />
        <div className="relative inline-flex items-center gap-1.5 text-[11px] font-black text-[#00736F] bg-[#00736F]/8 rounded-full px-3 py-1">
          <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
          {isAr ? "لرواد دلّني" : "For Delni users"}
        </div>
        <div className="relative mt-3 text-[13px] font-bold text-slate-500">{isAr ? "خصم يصل إلى" : "Save up to"}</div>
        <div className="relative text-6xl font-black text-[#D96B27] tabular-nums leading-none tracking-tight" dir="ltr">{shown}%</div>
        <h2 className="relative mt-3 text-[15px] font-black text-slate-900">{text.title}</h2>
        <p className="relative mt-1 text-[12px] text-slate-500">{isAr ? "اعرض حسابك عند الدفع" : "Show your account when you pay"}</p>
        <span className="absolute bottom-0 inset-x-0 h-1 bg-slate-100" aria-hidden="true">
          <span className="block h-full bg-gradient-to-l from-[#D96B27] to-[#00736F] offer-ad-progress" style={{ animationDuration: `${AUTO_CLOSE_MS}ms` }} />
        </span>
      </div>
      <p className="absolute bottom-8 inset-x-0 text-center text-[11px] font-bold text-white/85">{isAr ? "انقر في أي مكان للمتابعة" : "Tap anywhere to continue"}</p>
    </div>
  );
}
