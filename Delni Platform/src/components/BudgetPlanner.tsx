import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, BedDouble, Banknote, Bus, CalendarDays, Car, Check, Coffee, Compass, Cookie, CreditCard, Crown, Flame, Gauge, Gem, Gift, Globe2, Hotel, Landmark, Leaf, Lightbulb,
  Loader2, MapPinned, Minus, Mountain, Palette, Plane, Plus, RotateCcw, Scale, Shirt, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Tent, Ticket, TrendingDown, TrendingUp, Users, UtensilsCrossed, Wallet, type LucideIcon,
} from "lucide-react";
import { apiGetDailyTrips, apiGetWeeklyTrips } from "@/lib/api";
import {
  DEFAULT_ANSWERS, PRICES, SHOP_LABELS, STYLE_PRESETS, dailyPlan, estimate, planAdvice, roomsFor, vehiclesFor, savingTips, upgradeIdeas,
  type Arrival, type BudgetAnswers, type LocalTransport, type MealLevel, type Payment, type Priority, type RoomType, type ShopKey, type Spend, type TravelStyle,
} from "@/lib/budget";

type TripOption = { key: string; id: string; type: "daily" | "weekly"; title: string; photo: string; price: number; oldPrice: number; days: number; stations: number; city: string; hotelIncluded: boolean; lunchIncluded: boolean };

/*
 * «هل يكفي مصروفك؟»: eight short steps, one subject each, in the order a tourist plans a trip in Libya: the money and
 * the people, the trip, how they like to travel, getting there and around, where they sleep, what they eat, what they
 * want to see and do, and what they will buy. The wallet on the side follows every answer.
 */
const STEPS: { key: string; title: string; icon: LucideIcon }[] = [
  { key: "money", title: "المصروف", icon: Wallet },
  { key: "trip", title: "الرحلة", icon: Compass },
  { key: "style", title: "الأسلوب", icon: Gauge },
  { key: "move", title: "التنقل", icon: Bus },
  { key: "stay", title: "الإقامة", icon: BedDouble },
  { key: "food", title: "الأكل", icon: UtensilsCrossed },
  { key: "see", title: "التجارب", icon: Landmark },
  { key: "shop", title: "التسوق", icon: ShoppingBag },
];

const fmt = (n: number) => Math.round(n).toLocaleString("en");

/** A number that counts smoothly to its new value (instant when reduced motion is on). */
function useCountUp(target: number, ms = 700) {
  const [shown, setShown] = useState(target);
  const from = useRef(target);
  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setShown(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms);
      setShown(a + (target - a) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = target;
    };
  }, [target, ms]);
  return shown;
}

function readTrips(daily: any[], weekly: any[]): TripOption[] {
  const price = (base: number, offer: any) => {
    const pct = Number(offer?.discount) || 0;
    return { price: Math.round(base * (1 - pct / 100)), oldPrice: pct ? base : 0 };
  };
  const d = daily.map((t) => {
    const p = price(Number(t.price_per_seat) || 0, t.active_offer);
    return { key: `daily-${t.daily_trip_id}`, id: String(t.daily_trip_id), type: "daily" as const, title: String(t.trip_title || t.title || ""), photo: String(t.photo || t.cover_photo || "/assets/dest-tripoli-medina.jpg"), ...p, days: 1, stations: Math.max(1, (t.places || []).length || (t.stations || []).length || 1), city: String(t.departure_city || ""), hotelIncluded: false, lunchIncluded: !!t.restaurant_id };
  });
  const w = weekly.map((t) => {
    const p = price(Number(t.seat_per_price) || 0, t.active_offer);
    const days = Math.max(2, Math.round((new Date(t.end_date).getTime() - new Date(t.start_date).getTime()) / 86400000) + 1 || 2);
    return { key: `weekly-${t.weekly_trip_id}`, id: String(t.weekly_trip_id), type: "weekly" as const, title: String(t.trip_title || t.title || ""), photo: String(t.photo || t.cover_photo || "/assets/dest-ubari.jpg"), ...p, days, stations: Math.max(1, (t.places || []).length || (t.stations || []).length || 1), city: String(t.departure_city || ""), hotelIncluded: (t.hotels || []).length > 0, lunchIncluded: (t.restaurants || []).length > 0 };
  });
  return [...d, ...w].filter((t) => t.title && t.price > 0);
}

type Verdict = "enough" | "tight" | "short";
function verdictOf(budget: number, total: number, reserve: number): Verdict {
  if (budget >= total + reserve) return "enough";
  if (budget >= total) return "tight";
  return "short";
}

export function BudgetPlanner({ initialTrip }: { initialTrip?: { type: string; id: string } | null }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState<BudgetAnswers>(DEFAULT_ANSWERS);
  const [trips, setTrips] = useState<TripOption[] | null>(null);
  const [done, setDone] = useState(false);
  const [dir, setDir] = useState<1 | -1>(1);
  const topRef = useRef<HTMLDivElement>(null);
  const set = (patch: Partial<BudgetAnswers>) => setA((x) => ({ ...x, ...patch }));

  useEffect(() => {
    Promise.all([apiGetDailyTrips(), apiGetWeeklyTrips()]).then(([d, w]) => {
      const list = readTrips(d, w);
      setTrips(list);
      if (initialTrip) {
        const t = list.find((x) => x.id === initialTrip.id && (initialTrip.type === "weekly" || initialTrip.type === "multi_day" ? x.type === "weekly" : x.type === "daily"));
        if (t) chooseTrip(t);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseTrip = (t: TripOption | null) => {
    if (!t) {
      set({ tripId: null, tripTitle: "", seatPrice: 0, tripPaid: false });
      return;
    }
    set({
      tripId: t.key, tripTitle: t.title, seatPrice: t.price, days: t.days, stations: t.stations,
      hotel: t.hotelIncluded ? "included" : t.days > 1 ? "yes" : "no", nights: Math.max(0, t.days - 1),
      meals: { breakfast: t.days > 1, lunch: !t.lunchIncluded, dinner: t.days > 1 },
      guideDays: Math.min(a.guideDays, t.days),
    });
  };

  const est = useMemo(() => estimate(a), [a]);
  const chosen = trips?.find((t) => t.key === a.tripId) || null;

  const go = (d: 1 | -1) => {
    setDir(d);
    if (d === 1 && step === STEPS.length - 1) setDone(true);
    else setStep((s) => Math.min(STEPS.length - 1, Math.max(0, s + d)));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const jump = (i: number) => {
    setDir(i > step ? 1 : -1);
    setStep(i);
  };
  const restart = () => {
    setA(DEFAULT_ANSWERS);
    setStep(0);
    setDone(false);
  };
  const left = a.budget - est.total;

  return (
    <div ref={topRef} className="scroll-mt-24 grid lg:grid-cols-[1fr_340px] gap-5 items-start" dir="rtl">
      <div className="bg-white rounded-[32px] shadow-[0_30px_70px_-35px_rgba(11,20,36,.45)] ring-1 ring-slate-200/70 overflow-hidden">
        {done ? (
          <Result a={a} est={est} chosen={chosen} onEdit={() => { setDone(false); setStep(0); }} onRestart={restart} />
        ) : (
          <>
            {/* The journey line: eight stops, the current one named */}
            <div className="px-5 sm:px-8 pt-6">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-black text-[#D96B27] tabular-nums">الخطوة {step + 1} من {STEPS.length}</div>
                  <div className="text-sm font-black text-slate-900">{STEPS[step].title}</div>
                </div>
                <div className="hidden sm:block text-[11px] font-bold text-slate-400">يمكنك الرجوع لأي خطوة</div>
              </div>
              <ol className="mt-4 flex items-center" aria-label="خطوات الحساب">
                {STEPS.map((s, i) => {
                  const state = i === step ? "now" : i < step ? "done" : "next";
                  return (
                    <li key={s.key} className="flex items-center flex-1 min-w-0 last:flex-none">
                      <button type="button" onClick={() => jump(i)} aria-current={state === "now" ? "step" : undefined} aria-label={s.title} title={s.title}
                        className={`relative w-7 h-7 sm:w-9 sm:h-9 shrink-0 rounded-full grid place-items-center transition-all duration-300 cursor-pointer ${state === "now" ? "bg-[#0B4F57] text-white scale-110 shadow-[0_8px_20px_-8px_rgba(11,79,87,.9)]" : state === "done" ? "bg-[#00736F]/12 text-[#00736F] hover:bg-[#00736F]/20" : "bg-slate-100 text-slate-400 hover:text-slate-600"}`}>
                        {state === "done" ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={3} aria-hidden="true" /> : <s.icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" aria-hidden="true" />}
                        {state === "now" && <span aria-hidden="true" className="absolute inset-0 rounded-full ring-4 ring-[#0B4F57]/15" />}
                      </button>
                      {i < STEPS.length - 1 && (
                        <span className="flex-1 min-w-1 h-[3px] mx-0.5 sm:mx-1 rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
                          <span className="block h-full bg-[#00736F] transition-[width] duration-500" style={{ width: i < step ? "100%" : "0%" }} />
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>

            <div key={step} className="px-5 sm:px-8 py-7 min-h-[440px]" style={{ animation: `${dir === 1 ? "bp-in-next" : "bp-in-prev"} .35s cubic-bezier(.2,.8,.2,1) both` }}>
              {step === 0 && <MoneyStep a={a} set={set} />}
              {step === 1 && <TripStep a={a} set={set} trips={trips} chooseTrip={chooseTrip} chosen={chosen} />}
              {step === 2 && <StyleStep a={a} set={set} />}
              {step === 3 && <MoveStep a={a} set={set} />}
              {step === 4 && <StayStep a={a} set={set} chosen={chosen} />}
              {step === 5 && <FoodStep a={a} set={set} />}
              {step === 6 && <SeeStep a={a} set={set} />}
              {step === 7 && <ShopStep a={a} set={set} />}
            </div>

            {/* Bottom bar: back, the money left (on a phone, where the wallet is below), next */}
            <div className="sticky bottom-0 z-10 px-5 sm:px-8 py-4 bg-white/90 backdrop-blur border-t border-slate-100 flex items-center gap-2">
              {step > 0 && (
                <button type="button" onClick={() => go(-1)} className="h-12 px-4 sm:px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-sm font-black inline-flex items-center gap-2 cursor-pointer transition active:scale-[.98]">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" /> <span className="hidden sm:inline">السابق</span>
                </button>
              )}
              {a.budget > 0 && (
                <span className={`lg:hidden text-xs font-black tabular-nums px-3 py-2 rounded-xl ${left < 0 ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
                  {left < 0 ? "ينقص" : "يتبقى"} {fmt(Math.abs(left))} د.ل
                </span>
              )}
              <button type="button" onClick={() => go(1)} disabled={step === 0 && a.budget <= 0}
                className="ms-auto h-12 px-6 sm:px-7 rounded-2xl text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-[#D96B27]/25 hover:shadow-xl active:scale-[.98] transition disabled:opacity-50"
                style={{ background: "linear-gradient(120deg,#C2410C,#D96B27 50%,#F59E0B)" }}>
                {step === STEPS.length - 1 ? "هل يكفي مصروفي؟" : "التالي"} <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>

      <WalletCard a={a} est={est} final={done} />
    </div>
  );
}

/* ------------------------------ the wallet: follows every answer ------------------------------ */

function WalletCard({ a, est, final }: { a: BudgetAnswers; est: ReturnType<typeof estimate>; final: boolean }) {
  const budget = useCountUp(a.budget);
  const spent = useCountUp(est.total);
  const left = a.budget - est.total;
  const leftShown = useCountUp(Math.abs(left));
  const pct = a.budget > 0 ? Math.min(100, (est.total / a.budget) * 100) : 0;
  const over = left < 0;
  return (
    <aside className="lg:sticky lg:top-24 rounded-[28px] overflow-hidden bg-white ring-1 ring-slate-200/70 shadow-[0_30px_60px_-30px_rgba(11,20,36,.5)]">
      <div className="relative overflow-hidden p-5 text-white" style={{ background: over ? "linear-gradient(135deg,#3B0A0A,#7F1D1D 55%,#C2410C)" : "linear-gradient(135deg,#0B1424,#0B4F57 60%,#00736F)", transition: "background .6s" }}>
        <span aria-hidden="true" className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-black text-white/65 inline-flex items-center gap-1.5"><Wallet className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />محفظة رحلتك · {a.adults + a.children} {a.adults + a.children === 1 ? "شخص" : "أشخاص"}</div>
            <div className="mt-1 text-[32px] font-black tabular-nums tracking-tight leading-tight">{fmt(budget)} <span className="text-sm text-white/60">د.ل</span></div>
          </div>
          <svg viewBox="0 0 64 64" className="w-[66px] h-[66px] shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="7" />
            <circle cx="32" cy="32" r="27" fill="none" stroke={over ? "#FCA5A5" : pct > 85 ? "#FCD34D" : "#6EE7B7"} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={`${(Math.min(100, pct) / 100) * 169.6} 169.6`} style={{ transition: "stroke-dasharray .7s cubic-bezier(.2,.8,.2,1), stroke .4s" }} />
            <text x="32" y="36" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="900" transform="rotate(90 32 32)">{Math.round(pct)}%</text>
          </svg>
        </div>
        <div className="relative mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="text-[10.5px] font-bold text-white/60">المصاريف المتوقعة</div>
            <div className="text-lg font-black tabular-nums">{fmt(spent)} <span className="text-[11px] text-white/60">د.ل</span></div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="text-[10.5px] font-bold text-white/60">{over ? "ينقصك" : "يتبقى معك"}</div>
            <div className={`text-lg font-black tabular-nums ${over ? "text-amber-200" : "text-emerald-200"}`}>{over ? "−" : "+"}{fmt(leftShown)} <span className="text-[11px]">د.ل</span></div>
          </div>
        </div>
      </div>
      {est.lines.length > 0 ? (
        <ul className="p-4 space-y-2.5">
          {est.lines.map((l) => (
            <li key={l.key} className="text-xs font-bold">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: l.color }} />
                <span className="text-slate-600 flex-1">{l.label}</span>
                <span className="tabular-nums text-slate-900 font-black">{fmt(l.value)}</span>
              </div>
              <span className="mt-1 ms-4 block h-1 rounded-full bg-slate-100 overflow-hidden">
                <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${(l.value / Math.max(1, est.total)) * 100}%`, background: l.color }} />
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="p-4 text-xs font-bold text-slate-400">ستظهر هنا المصاريف مع كل إجابة.</p>
      )}
      {!final && <p className="px-4 pb-4 -mt-1 text-[10.5px] font-bold text-slate-400">الأرقام تتغيّر مع كل إجابة.</p>}
    </aside>
  );
}

/* ------------------------------------------------------------- steps ------------------------------------------------------------- */

type StepProps = { a: BudgetAnswers; set: (p: Partial<BudgetAnswers>) => void };

function Ask({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="text-2xl sm:text-[28px] font-black text-[#0F172A] tracking-[-0.02em] leading-tight">{title}</h2>
      {sub && <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">{sub}</p>}
      <div className="mt-6 space-y-6">{children}</div>
    </div>
  );
}

/** A labelled group inside a step */
function Q({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-2.5">
        <span className="text-sm font-black text-slate-800">{label}</span>
        {hint && <span className="text-[11px] font-bold text-slate-400">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const QUICK_AMOUNTS = [500, 1000, 2000, 3500, 5000, 8000];

function MoneyStep({ a, set }: StepProps) {
  const people = a.adults + a.children;
  return (
    <Ask title="كم ستأخذ معك لهذه الرحلة؟" sub="اكتب المبلغ كله الذي ستحمله، ولكم شخص هو. نقارنه بما ستصرفونه فعلاً.">
      <div className="rounded-[26px] p-5 sm:p-6 bg-gradient-to-br from-[#F0FDFA] to-white ring-1 ring-teal-100">
        <div className="flex items-baseline gap-2">
          <input
            type="text"
            inputMode="numeric"
            value={a.budget ? a.budget.toLocaleString("en") : ""}
            onChange={(e) => set({ budget: Math.min(200000, Number(e.target.value.replace(/[^\d]/g, "")) || 0) })}
            placeholder="0"
            aria-label="المبلغ بالدينار الليبي"
            className="w-full bg-transparent text-5xl sm:text-6xl font-black tabular-nums text-[#0B4F57] outline-none tracking-tight placeholder:text-slate-300"
          />
          <span className="text-xl font-black text-slate-400 shrink-0">د.ل</span>
        </div>
        <input type="range" min={100} max={15000} step={50} value={Math.min(15000, Math.max(100, a.budget || 100))} onChange={(e) => set({ budget: Number(e.target.value) })} aria-label="حرّك لتغيير المبلغ" className="mt-4 w-full accent-[#00736F] cursor-pointer" />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {QUICK_AMOUNTS.map((v) => (
            <Chip key={v} on={a.budget === v} onClick={() => set({ budget: v })}>{v.toLocaleString("en")} د.ل</Chip>
          ))}
        </div>
        {a.budget > 0 && <p className="mt-3 text-[12.5px] font-bold text-slate-500">أي نحو <b className="text-[#0B4F57] tabular-nums">{fmt(a.budget / Math.max(1, people))} د.ل</b> لكل شخص.</p>}
      </div>
      <Q label="من يسافر؟">
        <div className="grid sm:grid-cols-2 gap-3">
          <CounterRow icon={Users} label="بالغون" value={a.adults} min={1} max={30} onChange={(n) => set({ adults: n })} />
          <CounterRow icon={Users} label="أطفال" hint="تحت 12 سنة" value={a.children} min={0} max={20} onChange={(n) => set({ children: n })} />
        </div>
      </Q>
      <Q label="الجنسية" hint="سعر التذاكر يختلف">
        <div className="grid grid-cols-2 gap-3">
          <Pick on={!a.foreign} onClick={() => set({ foreign: false })} icon={Landmark} title="ليبيون" sub={`تذكرة المتحف نحو ${PRICES.ticket.local} د.ل`} />
          <Pick on={a.foreign} onClick={() => set({ foreign: true })} icon={Globe2} title="أجانب" sub={`تذكرة المتحف نحو ${PRICES.ticket.foreign} د.ل`} />
        </div>
      </Q>
    </Ask>
  );
}

function TripStep({ a, set, trips, chooseTrip, chosen }: StepProps & { trips: TripOption[] | null; chooseTrip: (t: TripOption | null) => void; chosen: TripOption | null }) {
  return (
    <Ask title="أي رحلة ستخرج فيها؟" sub="اختر رحلة من دلّني فنأخذ سعرها ومدتها ومحطاتها، أو خطّط رحلتك بنفسك.">
      <div className="grid sm:grid-cols-2 gap-3">
        <button type="button" onClick={() => chooseTrip(null)} aria-pressed={!a.tripId}
          className={`relative min-h-[92px] rounded-2xl border-2 p-4 text-start cursor-pointer transition flex items-center gap-3 ${!a.tripId ? "border-[#00736F] bg-[#00736F]/5" : "border-dashed border-slate-300 hover:border-slate-400"}`}>
          <span className="w-12 h-12 rounded-2xl bg-teal-50 text-[#00736F] grid place-items-center shrink-0"><Sparkles className="w-6 h-6" aria-hidden="true" /></span>
          <span><span className="block font-black">رحلتي الخاصة</span><span className="block text-xs text-slate-500">أحدد الأيام والأماكن بنفسي</span></span>
          {!a.tripId && <Tick />}
        </button>
        {trips === null ? (
          <div className="min-h-[92px] rounded-2xl border border-slate-200 grid place-items-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /></div>
        ) : (
          trips.slice(0, 7).map((t) => {
            const on = a.tripId === t.key;
            return (
              <button key={t.key} type="button" onClick={() => chooseTrip(t)} aria-pressed={on}
                className={`relative min-h-[92px] rounded-2xl border-2 overflow-hidden text-start cursor-pointer transition flex items-stretch ${on ? "border-[#00736F] shadow-md" : "border-slate-200 hover:border-slate-300"}`}>
                <img src={t.photo} alt="" className="w-24 object-cover shrink-0" loading="lazy" />
                <span className="p-3 min-w-0">
                  <span className="block font-black text-sm leading-snug line-clamp-2">{t.title}</span>
                  <span className="block text-[11px] text-slate-500 mt-0.5">{t.type === "daily" ? "رحلة يومية" : `${t.days} أيام`} · {t.city}</span>
                  <span className="block text-xs font-black text-[#00736F] mt-0.5 tabular-nums">{fmt(t.price)} د.ل للمقعد {t.oldPrice > 0 && <s className="text-slate-400 font-bold">{fmt(t.oldPrice)}</s>}</span>
                </span>
                {on && <Tick />}
              </button>
            );
          })
        )}
      </div>
      {chosen ? (
        <Q label="هل سعر الرحلة من هذا المبلغ؟">
          <div className="grid sm:grid-cols-2 gap-3">
            <Pick on={!a.tripPaid} onClick={() => set({ tripPaid: false })} icon={Wallet} title="نعم، سأدفع المقاعد منه" sub={`${fmt(chosen.price * (a.adults + a.children))} د.ل لـ ${a.adults + a.children} مقاعد`} />
            <Pick on={a.tripPaid} onClick={() => set({ tripPaid: true })} icon={ShieldCheck} title="لا، دفعت الرحلة" sub="المبلغ للمصاريف فقط" />
          </div>
        </Q>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          <CounterRow icon={CalendarDays} label="كم يوماً؟" value={a.days} min={1} max={30} onChange={(n) => set({ days: n, nights: a.hotel === "yes" ? Math.max(1, n - 1) : a.nights, guideDays: Math.min(a.guideDays, n) })} />
          <CounterRow icon={Landmark} label="كم مكاناً ستزور؟" value={a.stations} min={0} max={30} onChange={(n) => set({ stations: n })} />
        </div>
      )}
    </Ask>
  );
}

const STYLES: { id: TravelStyle; title: string; sub: string; icon: LucideIcon; tone: string }[] = [
  { id: "saver", title: "اقتصادي", sub: "أصرف على المهم فقط", icon: Leaf, tone: "#059669" },
  { id: "balanced", title: "متوازن", sub: "راحة بسعر معقول", icon: Scale, tone: "#0B4F57" },
  { id: "comfort", title: "مرفّه", sub: "الأفضل في كل شيء", icon: Gem, tone: "#B45309" },
];
const PRIORITIES: { id: Priority; title: string; icon: LucideIcon }[] = [
  { id: "stay", title: "نوم مريح", icon: BedDouble },
  { id: "food", title: "أكل طيب", icon: UtensilsCrossed },
  { id: "experiences", title: "تجارب وأماكن", icon: Compass },
  { id: "gifts", title: "هدايا", icon: Gift },
];
const RESERVES = [0, 0.05, 0.1, 0.15];
const PAYMENTS: { id: Payment; title: string; sub: string; icon: LucideIcon }[] = [
  { id: "cash", title: "نقداً", sub: "الأشيع في ليبيا", icon: Banknote },
  { id: "mixed", title: "نقد وبطاقة", sub: "الاثنان معاً", icon: Wallet },
  { id: "card", title: "بطاقة", sub: "أغلب المصاريف", icon: CreditCard },
];

function StyleStep({ a, set }: StepProps) {
  return (
    <Ask title="كيف تحب أن تسافر؟" sub="اختيار الأسلوب يضبط لك باقي الخطوات، ويمكنك تعديل أي شيء بعده.">
      <div className="grid grid-cols-3 gap-2.5">
        {STYLES.map((st) => {
          const on = a.style === st.id;
          return (
            <button key={st.id} type="button" aria-pressed={on} onClick={() => set({ style: st.id, ...STYLE_PRESETS[st.id] })}
              className={`relative rounded-2xl p-3.5 text-start cursor-pointer transition active:scale-[.97] border-2 ${on ? "shadow-lg -translate-y-0.5" : "border-slate-200 bg-white hover:border-slate-300"}`}
              style={on ? { borderColor: st.tone, background: `${st.tone}0F` } : undefined}>
              <span className="w-10 h-10 rounded-xl grid place-items-center mb-2 transition" style={on ? { background: st.tone, color: "#fff" } : { background: `${st.tone}14`, color: st.tone }}><st.icon className="w-5 h-5" aria-hidden="true" /></span>
              <span className="block font-black text-sm">{st.title}</span>
              <span className="block text-[11px] text-slate-500 mt-0.5">{st.sub}</span>
              {on && <Tick />}
            </button>
          );
        })}
      </div>
      <Q label="لو ضاق المبلغ، على ماذا تصرف أولاً؟">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRIORITIES.map((pr) => (
            <Chip key={pr.id} big on={a.priority === pr.id} onClick={() => set({ priority: pr.id })}><pr.icon className="w-4 h-4" aria-hidden="true" />{pr.title}</Chip>
          ))}
        </div>
      </Q>
      <Q label="احتياط للطوارئ" hint="نوصي بـ 10%">
        <Segmented options={RESERVES.map((r) => ({ id: String(r), label: r === 0 ? "بدون" : `${Math.round(r * 100)}%` }))} value={String(a.reserveShare)} onChange={(v) => set({ reserveShare: Number(v) })} />
      </Q>
      <Q label="كيف ستدفع غالباً؟">
        <div className="grid grid-cols-3 gap-2.5">
          {PAYMENTS.map((pm) => <Pick key={pm.id} on={a.payment === pm.id} onClick={() => set({ payment: pm.id })} icon={pm.icon} title={pm.title} sub={pm.sub} />)}
        </div>
      </Q>
    </Ask>
  );
}

const ARRIVALS: { id: Arrival; title: string; sub: string; icon: LucideIcon }[] = [
  { id: "here", title: "أنا فيها", sub: "أسكن في مدينة الانطلاق", icon: MapPinned },
  { id: "road", title: "براً", sub: `حافلة أو سيارة · نحو ${PRICES.arrival.road} د.ل للشخص`, icon: Bus },
  { id: "air", title: "جواً", sub: `طيران داخلي · نحو ${PRICES.arrival.air} د.ل للشخص`, icon: Plane },
];
const MOVES: { id: LocalTransport; title: string; sub: string; icon: LucideIcon }[] = [
  { id: "none", title: "لا أحتاج", sub: "حافلة الرحلة تكفيني", icon: ShieldCheck },
  { id: "taxi", title: "سيارة أجرة", sub: `نحو ${PRICES.transport.taxi} د.ل في اليوم`, icon: Car },
  { id: "car", title: "إيجار سيارة", sub: `نحو ${PRICES.transport.car} د.ل في اليوم مع الوقود`, icon: Car },
];

function MoveStep({ a, set }: StepProps) {
  return (
    <Ask title="كيف تصل وتتنقل؟" sub="الوصول إلى مدينة الانطلاق والعودة منها، والتنقل داخل المدن خارج حافلة الرحلة.">
      <Q label="كيف تصل إلى مدينة الانطلاق؟" hint="ذهاباً وعودة">
        <div className="grid sm:grid-cols-3 gap-2.5">
          {ARRIVALS.map((x) => <Pick key={x.id} on={a.arrival === x.id} onClick={() => set({ arrival: x.id })} icon={x.icon} title={x.title} sub={x.sub} />)}
        </div>
      </Q>
      <Q label="كيف ستتنقل داخل المدن؟" hint={a.transport !== "none" && vehiclesFor(a.transport, a.adults + a.children) > 1 ? `مجموعتك تحتاج ${vehiclesFor(a.transport, a.adults + a.children)} سيارات معاً` : undefined}>
        <div className="grid sm:grid-cols-3 gap-2.5">
          {MOVES.map((x) => <Pick key={x.id} on={a.transport === x.id} onClick={() => set({ transport: x.id })} icon={x.icon} title={x.title} sub={x.sub} />)}
        </div>
      </Q>
      <Q label="شريحة اتصال وإنترنت">
        <div className="flex flex-wrap gap-2">
          <Chip on={a.sim} onClick={() => set({ sim: true })}><Smartphone className="w-3.5 h-3.5" aria-hidden="true" />أحتاج شريحة · نحو {PRICES.sim} د.ل للشخص</Chip>
          <Chip on={!a.sim} onClick={() => set({ sim: false })}>لدي شريحة</Chip>
        </div>
      </Q>
    </Ask>
  );
}

const ROOMS: { id: RoomType; title: string; icon: LucideIcon; gold?: boolean }[] = [
  { id: "economy", title: "فندق اقتصادي", icon: BedDouble },
  { id: "standard", title: "فندق عادي", icon: Hotel },
  { id: "vip", title: "فندق فاخر", icon: Crown, gold: true },
  { id: "camp", title: "مخيم صحراوي", icon: Tent },
];

function StayStep({ a, set, chosen }: StepProps & { chosen: TripOption | null }) {
  return (
    <Ask title="أين ستنام؟" sub={`نحسب لـ ${a.adults + a.children} ${a.adults + a.children === 1 ? "شخص" : "أشخاص"} ${roomsFor(a.adults, a.children)} ${roomsFor(a.adults, a.children) === 1 ? "غرفة" : "غرف"}: غرفة لكل بالغَين، وثلاثة على الأكثر في الغرفة مع الأطفال. المخيم الصحراوي مناسب لرحلات الجنوب.`}>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        <Pick on={a.hotel === "no"} onClick={() => set({ hotel: "no", nights: 0 })} icon={Car} title="لا أحتاج" sub="أعود في يومي" />
        {chosen?.hotelIncluded && <Pick on={a.hotel === "included"} onClick={() => set({ hotel: "included" })} icon={ShieldCheck} title="مع الرحلة" sub="الإقامة مشمولة" />}
        {ROOMS.map((r) => (
          <Pick key={r.id} on={a.hotel === "yes" && a.room === r.id} onClick={() => set({ hotel: "yes", room: r.id, nights: Math.max(1, a.nights || a.days - 1 || 1) })} icon={r.icon} title={r.title} sub={`نحو ${PRICES.room[r.id]} د.ل لليلة`} gold={r.gold} />
        ))}
      </div>
      {a.hotel === "yes" && <CounterRow icon={BedDouble} label="كم ليلة؟" value={a.nights} min={1} max={30} onChange={(n) => set({ nights: n })} />}
    </Ask>
  );
}

const FOOD: { id: MealLevel; title: string; sub: string }[] = [
  { id: "popular", title: "شعبي", sub: "بازين، كسكسي، شاورما" },
  { id: "mid", title: "متوسط", sub: "مطاعم عائلية" },
  { id: "fine", title: "راقٍ", sub: "مطاعم فاخرة" },
];
const CAFE: { id: Spend; title: string }[] = [
  { id: "none", title: "لا" },
  { id: "low", title: "مرة في اليوم" },
  { id: "mid", title: "مرتين" },
  { id: "high", title: "كثيراً" },
];

function FoodStep({ a, set }: StepProps) {
  const meals = [
    { id: "breakfast" as const, title: "فطور" },
    { id: "lunch" as const, title: "غداء" },
    { id: "dinner" as const, title: "عشاء" },
  ];
  return (
    <Ask title="كيف تحب أن تأكل؟" sub="الأسعار للبالغ، والطفل نحو نصف الوجبة. لا نحسب الوجبات المشمولة في الرحلة.">
      <div className="grid grid-cols-3 gap-2.5">
        {FOOD.map((f) => {
          const day = (["breakfast", "lunch", "dinner"] as const).filter((m) => a.meals[m]).reduce((s, m) => s + PRICES.meal[m][f.id], 0);
          return <Pick key={f.id} on={a.mealLevel === f.id} onClick={() => set({ mealLevel: f.id })} icon={UtensilsCrossed} title={f.title} sub={`${f.sub} · نحو ${day} د.ل لليوم`} gold={f.id === "fine"} />;
        })}
      </div>
      <Q label="أي الوجبات ستأكلها خارج الرحلة كل يوم؟">
        <div className="flex flex-wrap gap-2">
          {meals.map((m) => <Chip key={m.id} on={a.meals[m.id]} onClick={() => set({ meals: { ...a.meals, [m.id]: !a.meals[m.id] } })}>{m.title}</Chip>)}
        </div>
      </Q>
      <Q label="المقاهي والمشروبات">
        <Segmented options={CAFE.map((c) => ({ id: c.id, label: c.title }))} value={a.cafe} onChange={(v) => set({ cafe: v as Spend })} icon={Coffee} />
      </Q>
    </Ask>
  );
}

const TICKETS: { id: BudgetAnswers["tickets"]; label: string }[] = [
  { id: "all", label: "كل الأماكن" },
  { id: "some", label: "بعضها" },
  { id: "none", label: "لا أدخل" },
];
const ACTIVITIES: { id: Spend; title: string; sub: string }[] = [
  { id: "none", title: "لا", sub: "أكتفي بالمشاهدة" },
  { id: "low", title: "قليلة", sub: "جولة قارب، تصوير" },
  { id: "mid", title: "متوسطة", sub: "سفاري، دراجات رباعية" },
  { id: "high", title: "كثيرة", sub: "تخييم، رحلات بحرية" },
];

function SeeStep({ a, set }: StepProps) {
  return (
    <Ask title="ماذا تحب أن ترى وتجرّب؟" sub="تذاكر الأماكن الأثرية والمتاحف، والأنشطة المدفوعة، ومرشد خاص يرافقكم.">
      <Q label="تذاكر الآثار والمتاحف" hint={`${a.stations} ${a.stations === 1 ? "مكان" : "أماكن"} في رحلتك`}>
        <Segmented options={TICKETS.map((t) => ({ id: t.id, label: t.label }))} value={a.tickets} onChange={(v) => set({ tickets: v as BudgetAnswers["tickets"] })} icon={Ticket} />
      </Q>
      <Q label="الأنشطة والتجارب" hint="للشخص في اليوم">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {ACTIVITIES.map((x) => <Pick key={x.id} on={a.activities === x.id} onClick={() => set({ activities: x.id })} icon={Mountain} title={x.title} sub={`${x.sub}${PRICES.activities[x.id] ? ` · ${PRICES.activities[x.id]} د.ل` : ""}`} />)}
        </div>
      </Q>
      <Q label="مرشد سياحي خاص من دلّني" hint={`نحو ${PRICES.guide} د.ل لليوم للمجموعة`}>
        <CounterRow icon={Compass} label="كم يوماً مع مرشد؟" hint={a.guideDays ? "يشرح التاريخ ويختصر الطريق" : "صفر يعني بدون مرشد"} value={Math.min(a.guideDays, a.days)} min={0} max={a.days} onChange={(n) => set({ guideDays: n })} />
      </Q>
    </Ask>
  );
}

const SHOPS: { id: ShopKey; icon: LucideIcon; sub: string }[] = [
  { id: "crafts", icon: Palette, sub: "فخار، سجاد، جلود" },
  { id: "clothes", icon: Shirt, sub: "جرد، فرملة، بدلة عربية" },
  { id: "sweets", icon: Cookie, sub: "تمر، مقروض، غريبة" },
  { id: "perfume", icon: Flame, sub: "بخور، عود، عطور" },
  { id: "silver", icon: Gem, sub: "حلي فضة تقليدية" },
];
const AMOUNTS: { id: Spend; label: string }[] = [
  { id: "low", label: "قليلاً" },
  { id: "mid", label: "متوسط" },
  { id: "high", label: "كثيراً" },
];

function ShopStep({ a, set }: StepProps) {
  const picked = SHOPS.filter((x) => a.shop[x.id]);
  const level = a.gifts === "none" ? "mid" : a.gifts;
  return (
    <Ask title="ماذا ستشتري من ليبيا؟" sub="اختر ما تنوي شراءه، ثم كم. ما لا تختاره لا نحسبه.">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {SHOPS.map((x) => {
          const on = !!a.shop[x.id];
          return (
            <button key={x.id} type="button" aria-pressed={on}
              onClick={() => set({ shop: { ...a.shop, [x.id]: !on }, gifts: a.gifts === "none" ? "mid" : a.gifts })}
              className={`relative rounded-2xl border-2 p-3.5 text-start cursor-pointer transition active:scale-[.98] ${on ? "border-[#7C3AED] bg-violet-50/70 shadow-md" : "border-slate-200 bg-white hover:border-slate-300"}`}>
              <span className={`w-10 h-10 rounded-xl grid place-items-center mb-2 transition ${on ? "bg-[#7C3AED] text-white" : "bg-violet-50 text-[#7C3AED]"}`}><x.icon className="w-5 h-5" aria-hidden="true" /></span>
              <span className="block font-black text-sm">{SHOP_LABELS[x.id]}</span>
              <span className="block text-[11px] text-slate-500 mt-0.5">{x.sub}</span>
              {on && <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-[#7C3AED] text-white grid place-items-center shadow"><Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" /></span>}
            </button>
          );
        })}
      </div>
      {picked.length > 0 ? (
        <Q label="كم ستشتري؟" hint={`للبالغ، نحو ${fmt(picked.reduce((s, x) => s + PRICES.shop[x.id], 0) * PRICES.shopLevel[level])} د.ل`}>
          <Segmented options={AMOUNTS.map((x) => ({ id: x.id, label: x.label }))} value={level} onChange={(v) => set({ gifts: v as Spend })} icon={ShoppingBag} />
        </Q>
      ) : (
        <p className="text-[12.5px] font-bold text-slate-500 bg-slate-50 rounded-2xl px-4 py-3">لن نحسب شيئاً للتسوق. اختر صنفاً إن كنت تنوي الشراء.</p>
      )}
    </Ask>
  );
}

/* ------------------------------------------------------------- result ------------------------------------------------------------- */

function Result({ a, est, chosen, onEdit, onRestart }: { a: BudgetAnswers; est: ReturnType<typeof estimate>; chosen: TripOption | null; onEdit: () => void; onRestart: () => void }) {
  const need = est.total + est.reserve;
  const v = verdictOf(a.budget, est.total, est.reserve);
  const people = Math.max(1, est.people);
  const missing = Math.max(0, need - a.budget);
  const left = Math.max(0, a.budget - need);
  const tips = useMemo(() => savingTips(a), [a]);
  const ideas = useMemo(() => upgradeIdeas(a, left), [a, left]);
  const scale = Math.max(a.budget, need, 1);
  const theme = {
    enough: { bg: "linear-gradient(135deg,#064E3B,#047857 55%,#10B981)", icon: TrendingUp, kicker: "مصروفك يكفي", title: `ويفضل معك نحو ${fmt(left)} د.ل`, sub: `بعد كل المصاريف (${fmt(est.total)} د.ل) واحتياط ${fmt(est.reserve)} د.ل للطوارئ.` },
    tight: { bg: "linear-gradient(135deg,#78350F,#B45309 55%,#F59E0B)", icon: ShieldCheck, kicker: "يكفي بالكاد", title: `زِد نحو ${fmt(missing)} د.ل لتكون مرتاحاً`, sub: `يغطي المصاريف (${fmt(est.total)} د.ل) لكن لا يترك احتياطاً كافياً للطوارئ.` },
    short: { bg: "linear-gradient(135deg,#7F1D1D,#B91C1C 55%,#F97316)", icon: TrendingDown, kicker: "مصروفك لا يكفي", title: `تحتاج نحو ${fmt(missing)} د.ل إضافية`, sub: `المبلغ المناسب لرحلتك نحو ${fmt(need)} د.ل، منها ${fmt(est.reserve)} د.ل احتياطاً.` },
  }[v];
  const shownNeed = useCountUp(need, 1100);
  const shownBudget = useCountUp(a.budget, 1100);

  return (
    <div className="p-5 sm:p-7" style={{ animation: "bp-in-next .4s cubic-bezier(.2,.8,.2,1) both" }}>
      <div className="relative overflow-hidden rounded-[26px] p-6 text-white" style={{ background: theme.bg, animation: "dw-pop .5s both" }}>
        <span aria-hidden="true" className="absolute -top-20 -left-10 w-60 h-60 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-start gap-4">
          <span className="w-14 h-14 rounded-2xl bg-white/15 grid place-items-center shrink-0"><theme.icon className="w-7 h-7" /></span>
          <div className="min-w-0">
            <div className="text-sm font-black text-white/80">{theme.kicker}</div>
            <h2 className="text-2xl sm:text-3xl font-black leading-tight">{theme.title}</h2>
            <p className="mt-1.5 text-sm text-white/80">{theme.sub}</p>
          </div>
        </div>

        {/* Your money against what the trip needs */}
        <div className="relative mt-6 space-y-3">
          {[
            { label: "مصروفك", value: shownBudget, real: a.budget, color: "#FFFFFF" },
            { label: "ما تحتاجه", value: shownNeed, real: need, color: "#FDE68A" },
          ].map((b) => (
            <div key={b.label}>
              <div className="flex justify-between text-xs font-black"><span className="text-white/80">{b.label}</span><span className="tabular-nums">{fmt(b.value)} د.ل · {fmt(b.real / people)} للشخص</span></div>
              <div className="mt-1.5 h-3.5 rounded-full bg-black/20 overflow-hidden">
                <div className="h-full rounded-full" style={{ width: `${(b.real / scale) * 100}%`, background: b.color, animation: "bt-bar 1.1s cubic-bezier(.2,.8,.2,1) both" }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Where the money goes */}
      <h3 className="mt-7 text-lg font-black">أين يذهب مصروفك؟</h3>
      <div className="mt-3 grid sm:grid-cols-2 gap-2.5">
        {est.lines.map((l, i) => (
          <div key={l.key} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 flex items-center gap-3" style={{ animation: `bp-in-next .4s ${0.05 * i}s both` }}>
            <span className="w-1.5 self-stretch rounded-full" style={{ background: l.color }} />
            <div className="min-w-0 flex-1">
              <div className="font-black text-sm">{l.label}</div>
              {l.detail && <div className="text-[11px] text-slate-500 truncate">{l.detail}</div>}
            </div>
            <div className="text-end">
              <div className="font-black tabular-nums">{fmt(l.value)} <span className="text-[11px] text-slate-400">د.ل</span></div>
              <div className="text-[10px] font-bold text-slate-400 tabular-nums">{Math.round((l.value / Math.max(1, est.total)) * 100)}%</div>
            </div>
          </div>
        ))}
      </div>

      {/* «جدول مصروفك»: the money spread over the days */}
      <DailySchedule a={a} budget={a.budget} reserve={est.reserve} />

      {/* Advice that follows the answers (priority, payment, reserve) */}
      <div className="mt-6 grid sm:grid-cols-2 gap-2.5">
        {planAdvice(a, left).map((t, i) => (
          <div key={t} className="rounded-2xl bg-[#F0FDFA] ring-1 ring-teal-100 p-3.5 flex items-start gap-2.5 text-[13px] font-bold text-slate-700 leading-relaxed" style={{ animation: `bp-in-next .4s ${0.06 * i}s both` }}>
            <span className="w-7 h-7 shrink-0 rounded-lg bg-white text-[#00736F] grid place-items-center ring-1 ring-teal-100"><Lightbulb className="w-4 h-4" aria-hidden="true" /></span>
            {t}
          </div>
        ))}
      </div>

      {/* What to do: save, or enjoy what is left */}
      {v !== "enough" && tips.length > 0 && (
        <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="font-black text-[#9A3412] inline-flex items-center gap-2"><Lightbulb className="w-5 h-5" /> لتقلّل المصروف</div>
          <ul className="mt-3 space-y-2">
            {tips.map((t) => (
              <li key={t.text} className="flex items-center justify-between gap-3 text-sm font-bold text-slate-700">
                <span>{t.text}</span><span className="shrink-0 font-black text-emerald-700 tabular-nums">توفّر {fmt(t.saves)} د.ل</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {v === "enough" && ideas.length > 0 && (
        <div className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="font-black text-emerald-800 inline-flex items-center gap-2"><Sparkles className="w-5 h-5" /> بما يفضل معك تستطيع</div>
          <ul className="mt-3 space-y-2">
            {ideas.map((t) => (
              <li key={t.text} className="flex items-center justify-between gap-3 text-sm font-bold text-slate-700">
                <span>{t.text}</span><span className="shrink-0 font-black text-[#0B4F57] tabular-nums">+{fmt(t.costs)} د.ل</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-5 text-[11px] text-slate-400 font-bold">الأرقام تقديرية حسب الأسعار المعتادة في ليبيا، وتتغيّر حسب الموسم والمدينة واختياراتك.</p>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {chosen && (
          <Link to="/trips" search={{ trip: chosen.id } as never} className="h-12 px-6 rounded-2xl text-white text-sm font-black inline-flex items-center gap-2 shadow-lg shadow-[#D96B27]/30" style={{ background: "linear-gradient(120deg,#C2410C,#D96B27 50%,#F59E0B)" }}>
            احجز «{chosen.title.length > 22 ? chosen.title.slice(0, 22) + "…" : chosen.title}» <ArrowLeft className="w-4 h-4" />
          </Link>
        )}
        <button type="button" onClick={onEdit} className="h-12 px-5 rounded-2xl bg-[#0B4F57] text-white text-sm font-black cursor-pointer hover:bg-[#093E44]">عدّل إجاباتك</button>
        <button type="button" onClick={onRestart} className="h-12 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-sm font-black inline-flex items-center gap-2 cursor-pointer"><RotateCcw className="w-4 h-4" /> من جديد</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- daily schedule ------------------------------------------------------------- */

function DailySchedule({ a, budget, reserve }: { a: BudgetAnswers; budget: number; reserve: number }) {
  const plan = useMemo(() => dailyPlan(a), [a]);
  const [open, setOpen] = useState(0);
  const max = Math.max(1, ...plan.map((d) => d.total));
  const cap = budget > 0 ? Math.max(0, Math.round((budget - reserve) / plan.length / 10) * 10) : 0;
  if (!plan.length || plan.every((d) => d.total === 0)) return null;
  const day = plan[Math.min(open, plan.length - 1)];
  return (
    <div className="mt-7">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h3 className="text-lg font-black inline-flex items-center gap-2"><CalendarDays className="w-5 h-5 text-[#00736F]" aria-hidden="true" /> {plan.length > 1 ? "جدول مصروفك يوماً بيوم" : "مصروف يوم الرحلة"}</h3>
        {cap > 0 && plan.length > 1 && <span className="text-xs font-black text-slate-500">متوسط ما يمكنك صرفه في اليوم: <b className="text-[#0B4F57] tabular-nums">{fmt(cap)} د.ل</b></span>}
      </div>
      {/* One bar per day: tap a day to see its lines */}
      {plan.length > 1 && (
      <div className="mt-3 flex items-end gap-1.5 h-28 overflow-x-auto no-scrollbar pb-1" role="tablist" aria-label="أيام الرحلة">
        {plan.map((d, i) => {
          const on = i === open;
          return (
            <button key={d.day} type="button" role="tab" aria-selected={on} onClick={() => setOpen(i)}
              className="group shrink-0 min-w-[44px] flex-1 h-full flex flex-col items-center justify-end gap-1 cursor-pointer">
              <span className={`text-[10px] font-black tabular-nums transition ${on ? "text-[#0B4F57]" : "text-slate-400"}`}>{fmt(d.total)}</span>
              <span className={`w-full rounded-xl overflow-hidden flex flex-col-reverse transition ${on ? "ring-2 ring-[#0B4F57] ring-offset-2" : "opacity-75 group-hover:opacity-100"}`} style={{ height: `${Math.max(8, (d.total / max) * 72)}px`, animation: `bt-bar .8s ${0.04 * i}s cubic-bezier(.2,.8,.2,1) both` }}>
                {d.items.map((it) => <span key={it.key} style={{ height: `${(it.value / Math.max(1, d.total)) * 100}%`, background: it.color }} />)}
              </span>
              <span className={`text-[11px] font-black ${on ? "text-slate-900" : "text-slate-500"}`}>يوم {d.day}</span>
            </button>
          );
        })}
      </div>
      )}
      <div key={open} className="mt-3 rounded-2xl ring-1 ring-slate-200 bg-white p-4" style={{ animation: "bp-in-next .3s both" }}>
        <div className="flex items-center justify-between">
          <span className="font-black text-sm">اليوم {day.day}</span>
          <span className={`text-xs font-black tabular-nums px-2.5 py-1 rounded-full ${cap > 0 && day.total > cap ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700"}`}>
            {fmt(day.total)} د.ل{cap > 0 && plan.length > 1 ? (day.total > cap ? " · يوم أعلى من المتوسط" : " · ضمن المتوسط") : ""}
          </span>
        </div>
        <ul className="mt-3 space-y-2">
          {day.items.map((it) => (
            <li key={it.key} className="flex items-center gap-2.5 text-[13px] font-bold">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: it.color }} />
              <span className="flex-1 text-slate-600">{it.label}</span>
              <span className="h-1.5 w-24 rounded-full bg-slate-100 overflow-hidden hidden sm:block"><span className="block h-full rounded-full" style={{ width: `${(it.value / Math.max(1, day.total)) * 100}%`, background: it.color }} /></span>
              <span className="w-16 text-end tabular-nums font-black text-slate-900">{fmt(it.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- pieces ------------------------------------------------------------- */

function Tick() {
  return <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-[#00736F] text-white grid place-items-center shadow"><Check className="w-3.5 h-3.5" strokeWidth={3} /></span>;
}

function Pick({ on, onClick, icon: Icon, title, sub, gold }: { on: boolean; onClick: () => void; icon: LucideIcon; title: string; sub?: string; gold?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`relative rounded-2xl border-2 p-3.5 text-start cursor-pointer transition active:scale-[.98] ${on ? (gold ? "border-amber-400 bg-amber-50 shadow-md" : "border-[#00736F] bg-[#00736F]/5 shadow-md") : "border-slate-200 hover:border-slate-300 bg-white"}`}>
      <span className={`w-10 h-10 rounded-xl grid place-items-center mb-2 transition ${on ? (gold ? "bg-amber-400 text-white" : "bg-[#00736F] text-white") : "bg-slate-100 text-slate-600"}`}><Icon className="w-5 h-5" /></span>
      <span className="block font-black text-sm">{title}</span>
      {sub && <span className="block text-[11px] text-slate-500 mt-0.5 leading-snug">{sub}</span>}
      {on && <Tick />}
    </button>
  );
}

function Toggle({ on, onClick, children, small }: { on: boolean; onClick: () => void; children: ReactNode; small?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`${small ? "h-8 px-3 text-[11px]" : "h-10 px-4 text-xs"} rounded-full font-black border cursor-pointer transition inline-flex items-center gap-1.5 ${on ? "bg-[#0B4F57] text-white border-[#0B4F57]" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}>
      {on && <Check className="w-3.5 h-3.5" />} {children}
    </button>
  );
}

function CounterRow({ icon: Icon, label, hint, value, min, max, onChange }: { icon: LucideIcon; label: string; hint?: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="rounded-2xl border-2 border-slate-200 p-3 flex items-center gap-3">
      <span className="w-10 h-10 rounded-xl bg-teal-50 text-[#00736F] grid place-items-center shrink-0"><Icon className="w-5 h-5" /></span>
      <span className="min-w-0 flex-1"><span className="block font-black text-sm">{label}</span>{hint && <span className="block text-[11px] text-slate-500">{hint}</span>}</span>
      <button type="button" aria-label={`إنقاص ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))} className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 grid place-items-center cursor-pointer disabled:opacity-40"><Minus className="w-4 h-4" /></button>
      <span className="w-8 text-center text-xl font-black tabular-nums">{value}</span>
      <button type="button" aria-label={`زيادة ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))} className="w-9 h-9 rounded-full bg-[#00736F] text-white hover:bg-[#005F5B] grid place-items-center cursor-pointer disabled:opacity-40"><Plus className="w-4 h-4" /></button>
    </div>
  );
}

function Chip({ on, onClick, children, big }: { on: boolean; onClick: () => void; children: ReactNode; big?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`${big ? "h-12 justify-center rounded-2xl" : "h-9 rounded-full"} px-3.5 text-[12.5px] font-black inline-flex items-center gap-1.5 cursor-pointer transition active:scale-[.97] ${on ? "bg-[#0B4F57] text-white shadow-[0_8px_18px_-10px_rgba(11,79,87,.9)]" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300 hover:text-slate-900"}`}>
      {on && !big && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
      {children}
    </button>
  );
}

/** One choice out of a few, as a sliding segmented control */
function Segmented({ options, value, onChange, icon: Icon }: { options: { id: string; label: string }[]; value: string; onChange: (id: string) => void; icon?: LucideIcon }) {
  const i = Math.max(0, options.findIndex((o) => o.id === value));
  return (
    <div className="relative grid p-1 rounded-2xl bg-slate-100" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }} role="radiogroup">
      <span aria-hidden="true" className="absolute top-1 bottom-1 rounded-xl bg-white shadow-sm transition-all duration-300" style={{ width: `calc((100% - 8px) / ${options.length})`, insetInlineStart: `calc(4px + (100% - 8px) / ${options.length} * ${i})`, transitionTimingFunction: "cubic-bezier(.2,.8,.2,1)" }} />
      {options.map((o) => (
        <button key={o.id} type="button" role="radio" aria-checked={o.id === value} onClick={() => onChange(o.id)}
          className={`relative h-10 rounded-xl text-[12.5px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${o.id === value ? "text-[#0B4F57]" : "text-slate-500 hover:text-slate-800"}`}>
          {Icon && o.id === value && <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
          {o.label}
        </button>
      ))}
    </div>
  );
}

