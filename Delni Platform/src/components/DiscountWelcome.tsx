import { useEffect, useMemo, useRef, useState } from "react";
import { BadgePercent, Sparkles, X } from "lucide-react";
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
 * A small welcome card on the hotels and restaurants pages: every partner gives Delni users a discount.
 * One number (the biggest discount, counting up), three partner photos, one line, one button.
 * It shows each time the page opens, once the list has loaded, and closes with ✕, the button, the backdrop or Escape.
 */
export function DiscountWelcome({ kind, places, ready }: { kind: Kind; places: DiscountWelcomePlace[]; ready: boolean }) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const text = isAr ? COPY[kind].ar : COPY[kind].en;
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  const withDiscount = useMemo(() => places.filter((p) => p.discountPct > 0), [places]);
  const best = withDiscount.reduce((m, p) => Math.max(m, p.discountPct), 0);
  const photos = useMemo(
    () => [...withDiscount].sort((a, b) => b.discountPct - a.discountPct).map((p) => p.photo).filter(Boolean).slice(0, 3),
    [withDiscount],
  );
  const shown = useCountUp(best, open);

  useEffect(() => {
    if (!ready || best <= 0) return;
    const t = setTimeout(() => setOpen(true), 600);
    return () => clearTimeout(t);
  }, [ready, best]);

  useEffect(() => {
    if (!open) return;
    button.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[130] grid place-items-center p-4" dir={dir} role="dialog" aria-modal="true" aria-labelledby="dw-title">
      <button
        type="button"
        aria-label={isAr ? "إغلاق" : "Close"}
        className="absolute inset-0 bg-slate-950/45 backdrop-blur-[3px] cursor-default"
        style={{ animation: "overlay-in .25s ease-out both" }}
        onClick={() => setOpen(false)}
      />
      <div
        className="relative w-full max-w-[360px] rounded-[28px] bg-white shadow-2xl overflow-hidden text-center"
        style={{ animation: "dw-pop .45s cubic-bezier(.2,1.2,.4,1) both" }}
      >
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={isAr ? "إغلاق" : "Close"}
          className="absolute top-3 end-3 z-10 w-8 h-8 grid place-items-center rounded-full bg-white/85 text-slate-500 hover:bg-white hover:text-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        {/* The number */}
        <div className="relative pt-9 pb-6 bg-gradient-to-b from-[#FFF4EC] to-white">
          <div className="relative mx-auto w-36 h-36">
            <span
              className="absolute inset-0 rounded-full"
              style={{ background: "conic-gradient(from 0deg, #D96B27, #F4B183, #00736F, #D96B27)", animation: "dw-spin 6s linear infinite" }}
              aria-hidden="true"
            />
            <span className="absolute inset-[5px] rounded-full bg-white" aria-hidden="true" />
            <span className="absolute -inset-2 rounded-full bg-[#D96B27]/15" style={{ animation: "dw-ping 2.2s ease-out infinite" }} aria-hidden="true" />
            <div className="relative h-full grid place-items-center">
              <div>
                <div className="text-[11px] font-black text-[#B4541A]">{isAr ? "خصم يصل إلى" : "Up to"}</div>
                <div className="text-5xl font-black text-[#D96B27] tabular-nums leading-none" dir="ltr">{shown}%</div>
              </div>
            </div>
            <Sparkles className="absolute -top-1 end-1 w-5 h-5 text-amber-400" style={{ animation: "dw-twinkle 1.6s ease-in-out infinite" }} aria-hidden="true" />
          </div>

          {photos.length > 0 && (
            <div className="mt-4 flex justify-center items-center gap-2">
              <div className="flex -space-x-3 rtl:space-x-reverse">
                {photos.map((src, i) => (
                  <img
                    key={src + i}
                    src={src}
                    alt=""
                    className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow"
                    style={{ animation: `dw-rise .5s ${0.25 + i * 0.1}s ease-out both` }}
                  />
                ))}
              </div>
              <span className="text-xs font-black text-slate-600">{text.partners(withDiscount.length)}</span>
            </div>
          )}
        </div>

        <div className="px-7 pb-7">
          <h2 id="dw-title" className="text-xl font-black text-slate-900">{text.title}</h2>
          <p className="mt-2 text-sm text-slate-500 leading-relaxed">
            {isAr ? "لكل رواد دلّني خصم عند الشركاء؛ اعرض حسابك في دلّني عند الدفع." : "Every Delni user gets a partner discount; show your Delni account when you pay."}
          </p>
          <button
            ref={button}
            type="button"
            onClick={() => setOpen(false)}
            className="mt-5 w-full h-12 rounded-2xl bg-[#00736F] text-white font-black inline-flex items-center justify-center gap-2 hover:bg-[#005E5B] active:scale-[0.98] transition cursor-pointer"
          >
            <BadgePercent className="w-5 h-5" aria-hidden="true" />
            {isAr ? "تصفّح واستفد من الخصم" : "Browse and save"}
          </button>
        </div>
      </div>
    </div>
  );
}
