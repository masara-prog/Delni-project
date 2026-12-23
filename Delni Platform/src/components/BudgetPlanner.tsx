import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, BedDouble, Banknote, CalendarDays, Car, Check, Coffee, Compass, CreditCard, Crown, Gauge, Gem, Gift, Globe2, Hotel, Landmark, Leaf, Lightbulb,
  Loader2, Minus, Plus, RotateCcw, Scale, ShieldCheck, Smartphone, Sparkles, TrendingDown, TrendingUp, Users, UtensilsCrossed, Wallet, Waves, type LucideIcon,
} from "lucide-react";
import { apiGetDailyTrips, apiGetWeeklyTrips } from "@/lib/api";
import { DEFAULT_ANSWERS, PRICES, STYLE_PRESETS, dailyPlan, estimate, planAdvice, savingTips, upgradeIdeas, type BudgetAnswers, type MealLevel, type Payment, type Priority, type RoomType, type Spend, type TravelStyle } from "@/lib/budget";

type TripOption = { key: string; id: string; type: "daily" | "weekly"; title: string; photo: string; price: number; oldPrice: number; days: number; stations: number; city: string; hotelIncluded: boolean; lunchIncluded: boolean };

const STEPS: { key: string; title: string; icon: LucideIcon }[] = [
  { key: "money", title: "مصروفك", icon: Wallet },
  { key: "trip", title: "رحلتك", icon: Compass },
  { key: "style", title: "أسلوبك", icon: Gauge },
  { key: "stay", title: "النوم", icon: BedDouble },
  { key: "food", title: "الأكل", icon: UtensilsCrossed },
  { key: "likes", title: "اهتماماتك", icon: Sparkles },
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
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(a + (target - a) * eased);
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
  // Interests switched on (step «اهتماماتك»); each one opens its own small choice
  const [likes, setLikes] = useState<Record<string, boolean>>({ museums: true, shopping: true, activities: false, transport: false, sim: false });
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
    });
  };

  // The interests decide some answers: a switched-off interest costs nothing
  const answers: BudgetAnswers = useMemo(() => ({
    ...a,
    tickets: likes.museums ? a.tickets === "none" ? "all" : a.tickets : "none",
    gifts: likes.shopping ? (a.gifts === "none" ? "low" : a.gifts) : "none",
    activities: likes.activities ? (a.activities === "none" ? "low" : a.activities) : "none",
    transport: likes.transport ? (a.transport === "none" ? "taxi" : a.transport) : "none",
    sim: !!likes.sim,
  }), [a, likes]);

  const est = useMemo(() => estimate(answers), [answers]);
  const chosen = trips?.find((t) => t.key === a.tripId) || null;

  const go = (d: 1 | -1) => {
    setDir(d);
    if (d === 1 && step === STEPS.length - 1) setDone(true);
    else setStep((s) => Math.min(STEPS.length - 1, Math.max(0, s + d)));
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const restart = () => {
    setA(DEFAULT_ANSWERS);
    setStep(0);
    setDone(false);
  };

  return (
    <div ref={topRef} className="scroll-mt-24 grid lg:grid-cols-[1fr_360px] gap-5 items-start" dir="rtl">
      <div className="bg-white rounded-[30px] shadow-[0_20px_60px_-25px_rgba(15,23,42,.35)] border border-slate-100 overflow-hidden">
        {done ? (
          <Result a={answers} est={est} chosen={chosen} onEdit={() => { setDone(false); setStep(0); }} onRestart={restart} />
        ) : (
          <>
            {/* Stepper */}
            <div className="px-5 sm:px-7 pt-5 sm:pt-6">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {STEPS.map((s, i) => (
                  <button key={s.key} type="button" onClick={() => { setDir(i > step ? 1 : -1); setStep(i); }} aria-current={i === step ? "step" : undefined}
                    className={`shrink-0 sm:flex-1 justify-center h-10 px-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 border transition cursor-pointer ${i === step ? "bg-[#0B4F57] text-white border-[#0B4F57] shadow-md" : i < step ? "bg-[#00736F]/10 text-[#00736F] border-transparent" : "bg-white text-slate-500 border-slate-200 hover:border-slate-300"}`}>
                    {i < step ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <s.icon className="w-3.5 h-3.5" aria-hidden="true" />}
                    {s.title}
                  </button>
                ))}
              </div>
              <div className="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-l from-[#D96B27] to-[#00736F] transition-all duration-500" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
              </div>
            </div>

            <div key={step} className="px-5 sm:px-7 py-6 min-h-[420px]" style={{ animation: `${dir === 1 ? "bp-in-next" : "bp-in-prev"} .35s cubic-bezier(.2,.8,.2,1) both` }}>
              {step === 0 && <MoneyStep a={a} set={set} />}
              {step === 1 && <TripStep a={a} set={set} trips={trips} chooseTrip={chooseTrip} chosen={chosen} />}
              {step === 2 && <StyleStep a={a} set={set} setLikes={setLikes} />}
              {step === 3 && <StayStep a={a} set={set} chosen={chosen} />}
              {step === 4 && <FoodStep a={a} set={set} />}
              {step === 5 && <LikesStep a={a} set={set} likes={likes} setLikes={setLikes} />}
            </div>

            <div className="px-5 sm:px-7 pb-6 flex items-center gap-2">
              {step > 0 && (
                <button type="button" onClick={() => go(-1)} className="h-12 px-5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-sm font-black inline-flex items-center gap-2 cursor-pointer transition">
                  <ArrowRight className="w-4 h-4" aria-hidden="true" /> السابق
                </button>
              )}
              <button type="button" onClick={() => go(1)} disabled={step === 0 && a.budget <= 0}
                className="ms-auto h-12 px-7 rounded-2xl text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-[#D96B27]/30 hover:shadow-xl active:scale-[.98] transition disabled:opacity-50"
                style={{ background: "linear-gradient(120deg,#C2410C,#D96B27 50%,#F59E0B)" }}>
                {step === STEPS.length - 1 ? "هل يكفي مصروفي؟" : "التالي"} <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </div>

      <WalletCard a={answers} est={est} final={done} />
    </div>
  );
}

/* ------------------------------ the wallet: the page's signature, follows every answer ------------------------------ */

function WalletCard({ a, est, final }: { a: BudgetAnswers; est: ReturnType<typeof estimate>; final: boolean }) {
  const budget = useCountUp(a.budget);
  const spent = useCountUp(est.total);
  const left = a.budget - est.total;
  const leftShown = useCountUp(Math.abs(left));
  const pct = a.budget > 0 ? Math.min(100, (est.total / a.budget) * 100) : 0;
  const over = left < 0;
  return (
    <aside className="lg:sticky lg:top-24 space-y-3">
      <div className="relative overflow-hidden rounded-[28px] p-5 text-white shadow-[0_30px_60px_-25px_rgba(11,20,36,.8)]" style={{ background: over ? "linear-gradient(135deg,#3B0A0A,#7F1D1D 55%,#C2410C)" : "linear-gradient(135deg,#0B1424,#0B4F57 55%,#00736F)", transition: "background .6s" }}>
        <span aria-hidden="true" className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
        <span aria-hidden="true" className="absolute -bottom-20 right-0 w-56 h-56 rounded-full bg-amber-300/10 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <span className="text-xs font-black text-white/70 inline-flex items-center gap-1.5"><Wallet className="w-4 h-4 text-amber-300" /> محفظة رحلتك</span>
          <span aria-hidden="true" className="w-10 h-7 rounded-md bg-gradient-to-br from-amber-200 to-amber-500 opacity-90" />
        </div>
        <div className="relative mt-4 flex items-center gap-4">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-bold text-white/60">المبلغ الذي معك · {a.adults + a.children} {a.adults + a.children === 1 ? "شخص" : "أشخاص"}</div>
            <div className="text-[34px] font-black tabular-nums tracking-tight leading-tight">{fmt(budget)} <span className="text-base text-white/60">د.ل</span></div>
          </div>
          {/* How much of the money the trip uses */}
          <svg viewBox="0 0 64 64" className="w-[72px] h-[72px] shrink-0 -rotate-90" aria-hidden="true">
            <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="7" />
            <circle cx="32" cy="32" r="27" fill="none" stroke={over ? "#FCA5A5" : pct > 85 ? "#FCD34D" : "#6EE7B7"} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={`${(Math.min(100, pct) / 100) * 169.6} 169.6`} style={{ transition: "stroke-dasharray .7s cubic-bezier(.2,.8,.2,1), stroke .4s" }} />
            <text x="32" y="36" textAnchor="middle" fill="#fff" fontSize="13" fontWeight="900" transform="rotate(90 32 32)">{Math.round(pct)}%</text>
          </svg>
        </div>

        <div className="relative mt-5">
          <div className="flex justify-between text-[11px] font-bold text-white/70"><span>المصاريف المتوقعة</span><span className="tabular-nums">{fmt(spent)} د.ل</span></div>
          <div className="mt-1.5 h-3 rounded-full bg-white/15 overflow-hidden flex">
            {est.lines.map((l) => (
              <span key={l.key} title={l.label} className="h-full transition-all duration-700" style={{ width: `${a.budget > 0 ? Math.min(100, (l.value / Math.max(a.budget, est.total)) * 100) : 0}%`, background: l.color === "#0B4F57" ? "#5EEAD4" : l.color }} />
            ))}
          </div>
          <div className="mt-1 text-[10px] font-bold text-white/50 tabular-nums">{Math.round(pct)}% من مصروفك</div>
        </div>

        <div className={`relative mt-4 rounded-2xl p-3.5 ${over ? "bg-white/10" : "bg-white/10"}`}>
          <div className="text-[11px] font-bold text-white/70">{over ? "ينقصك" : "يتبقى معك"}</div>
          <div className={`text-2xl font-black tabular-nums ${over ? "text-amber-200" : "text-emerald-200"}`}>{over ? "−" : "+"}{fmt(leftShown)} <span className="text-sm">د.ل</span></div>
          {!final && <div className="text-[10px] font-bold text-white/50 mt-0.5">يتغيّر مع كل إجابة</div>}
        </div>
      </div>

      {est.lines.length > 0 && (
        <div className="rounded-3xl bg-white border border-slate-100 p-4 shadow-sm">
          <ul className="space-y-2">
            {est.lines.map((l) => (
              <li key={l.key} className="flex items-center gap-2 text-xs font-bold">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: l.color }} />
                <span className="text-slate-600 flex-1">{l.label}</span>
                <span className="tabular-nums text-slate-900 font-black">{fmt(l.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </aside>
  );
}

/* ------------------------------------------------------------- steps ------------------------------------------------------------- */

type StepProps = { a: BudgetAnswers; set: (p: Partial<BudgetAnswers>) => void };

function Ask({ n, title, sub, children }: { n: number; title: string; sub?: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-black text-[#D96B27]">السؤال {n} من {STEPS.length}</div>
      <h2 className="mt-1 text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">{title}</h2>
      {sub && <p className="mt-1.5 text-sm text-slate-500">{sub}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </div>
  );
}

const QUICK_AMOUNTS = [500, 1000, 2000, 3500, 5000, 8000];

function MoneyStep({ a, set }: StepProps) {
  const people = a.adults + a.children;
  return (
    <Ask n={1} title="كم ستأخذ معك لهذه الرحلة؟" sub="اكتب المبلغ كله الذي ستحمله، وقل لنا لكم شخص هو. سنقارنه بما ستصرفونه فعلاً.">
      <div className="rounded-[26px] p-5 sm:p-6 bg-gradient-to-br from-[#F0FDFA] to-white border border-teal-100">
        <label className="block">
          <span className="sr-only">المبلغ بالدينار الليبي</span>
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
        </label>
        <input type="range" min={100} max={15000} step={50} value={Math.min(15000, Math.max(100, a.budget || 100))} onChange={(e) => set({ budget: Number(e.target.value) })} aria-label="حرّك لتغيير المبلغ" className="mt-4 w-full accent-[#00736F] cursor-pointer" />
        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_AMOUNTS.map((v) => (
            <button key={v} type="button" onClick={() => set({ budget: v })} aria-pressed={a.budget === v}
              className={`h-9 px-3.5 rounded-full text-xs font-black tabular-nums border cursor-pointer transition ${a.budget === v ? "bg-[#0B4F57] text-white border-[#0B4F57]" : "bg-white border-slate-200 text-slate-600 hover:border-[#00736F]"}`}>
              {v.toLocaleString("en")} د.ل
            </button>
          ))}
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-3">
        <CounterRow icon={Users} label="بالغون" value={a.adults} min={1} max={30} onChange={(n) => set({ adults: n })} />
        <CounterRow icon={Users} label="أطفال" hint="تحت 12 سنة" value={a.children} min={0} max={20} onChange={(n) => set({ children: n })} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Pick on={!a.foreign} onClick={() => set({ foreign: false })} icon={Landmark} title="ليبيون" sub="تذاكر بسعر المواطن" />
        <Pick on={a.foreign} onClick={() => set({ foreign: true })} icon={Globe2} title="أجانب" sub="تذاكر بسعر الزائر" />
      </div>
      {a.budget > 0 && (
        <p className="text-sm font-bold text-slate-600 bg-slate-50 rounded-2xl px-4 py-3">
          أي نحو <b className="text-[#0B4F57] tabular-nums">{fmt(a.budget / Math.max(1, people))} د.ل</b> لكل شخص.
        </p>
      )}
    </Ask>
  );
}

function TripStep({ a, set, trips, chooseTrip, chosen }: StepProps & { trips: TripOption[] | null; chooseTrip: (t: TripOption | null) => void; chosen: TripOption | null }) {
  return (
    <Ask n={2} title="أي رحلة ستخرج فيها؟" sub="اختر رحلة من دلّني فنأخذ سعرها ومدتها ومحطاتها، أو خطّط رحلتك بنفسك.">
      <div className="grid sm:grid-cols-2 gap-3">
        <button type="button" onClick={() => chooseTrip(null)} aria-pressed={!a.tripId}
          className={`relative min-h-[92px] rounded-2xl border-2 p-4 text-start cursor-pointer transition flex items-center gap-3 ${!a.tripId ? "border-[#00736F] bg-[#00736F]/5" : "border-dashed border-slate-300 hover:border-slate-400"}`}>
          <span className="w-12 h-12 rounded-2xl bg-teal-50 text-[#00736F] grid place-items-center shrink-0"><Sparkles className="w-6 h-6" /></span>
          <span><span className="block font-black">رحلتي الخاصة</span><span className="block text-xs text-slate-500">أحدد الأيام والمحطات بنفسي</span></span>
          {!a.tripId && <Tick />}
        </button>
        {trips === null ? (
          <div className="min-h-[92px] rounded-2xl border border-slate-200 grid place-items-center text-slate-400"><Loader2 className="w-5 h-5 animate-spin" /></div>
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
        <div>
          <div className="text-sm font-black mb-2">هل سعر الرحلة من هذا المبلغ؟</div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Pick on={!a.tripPaid} onClick={() => set({ tripPaid: false })} icon={Wallet} title="نعم، سأدفع المقاعد منه" sub={`${fmt(chosen.price * (a.adults + a.children))} د.ل لـ ${a.adults + a.children} مقاعد`} />
            <Pick on={a.tripPaid} onClick={() => set({ tripPaid: true })} icon={ShieldCheck} title="لا، دفعت الرحلة" sub="المبلغ للمصاريف فقط" />
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          <CounterRow icon={Compass} label="كم يوماً؟" value={a.days} min={1} max={30} onChange={(n) => set({ days: n, nights: a.hotel === "yes" ? Math.max(1, n - 1) : a.nights })} />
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

/** Analytic questions: how they travel, what matters most, how much to keep aside, and how they pay. */
function StyleStep({ a, set, setLikes }: StepProps & { setLikes: (fn: (l: Record<string, boolean>) => Record<string, boolean>) => void }) {
  return (
    <Ask n={3} title="كيف تحب أن تسافر؟" sub="أربعة أسئلة قصيرة نرتّب بها مصروفك حسب ما يهمك أنت.">
      <div>
        <div className="text-sm font-black mb-2">أسلوب السفر</div>
        <div className="grid grid-cols-3 gap-2.5">
          {STYLES.map((st) => {
            const on = a.style === st.id;
            return (
              <button key={st.id} type="button" aria-pressed={on}
                onClick={() => {
                  set({ style: st.id, ...STYLE_PRESETS[st.id] });
                  if (st.id !== "saver") setLikes((l) => ({ ...l, activities: true }));
                }}
                className={`relative rounded-2xl p-3.5 text-start cursor-pointer transition active:scale-[.97] border-2 ${on ? "shadow-lg -translate-y-0.5" : "border-slate-200 bg-white hover:border-slate-300"}`}
                style={on ? { borderColor: st.tone, background: `${st.tone}0F` } : undefined}>
                <span className="w-10 h-10 rounded-xl grid place-items-center mb-2 transition" style={on ? { background: st.tone, color: "#fff" } : { background: `${st.tone}14`, color: st.tone }}><st.icon className="w-5 h-5" /></span>
                <span className="block font-black text-sm">{st.title}</span>
                <span className="block text-[11px] text-slate-500 mt-0.5">{st.sub}</span>
                {on && <Tick />}
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] font-bold text-slate-400">يضبط لك الغرفة والأكل والمقاهي والهدايا، ويمكنك تعديلها في الخطوات التالية.</p>
      </div>

      <div>
        <div className="text-sm font-black mb-2">لو ضاق المبلغ، على ماذا تحب أن تصرف أولاً؟</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {PRIORITIES.map((pr) => {
            const on = a.priority === pr.id;
            return (
              <button key={pr.id} type="button" aria-pressed={on} onClick={() => set({ priority: pr.id })}
                className={`h-12 rounded-2xl text-[12.5px] font-black inline-flex items-center justify-center gap-2 border-2 cursor-pointer transition active:scale-[.97] ${on ? "bg-[#0B4F57] text-white border-[#0B4F57] shadow-md" : "bg-white text-slate-600 border-slate-200 hover:border-slate-300"}`}>
                <pr.icon className="w-4 h-4" aria-hidden="true" /> {pr.title}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-black">احتياط للطوارئ</span>
          <span className="text-[11px] font-bold text-slate-500">نوصي بـ 10%</span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-slate-100">
          {RESERVES.map((r) => {
            const on = a.reserveShare === r;
            return (
              <button key={r} type="button" aria-pressed={on} onClick={() => set({ reserveShare: r })}
                className={`h-10 rounded-xl text-xs font-black tabular-nums cursor-pointer transition ${on ? "bg-white text-[#0B4F57] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
                {r === 0 ? "بدون" : `${Math.round(r * 100)}%`}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="text-sm font-black mb-2">كيف ستدفع غالباً؟</div>
        <div className="grid grid-cols-3 gap-2.5">
          {PAYMENTS.map((pm) => <Pick key={pm.id} on={a.payment === pm.id} onClick={() => set({ payment: pm.id })} icon={pm.icon} title={pm.title} sub={pm.sub} />)}
        </div>
      </div>
    </Ask>
  );
}

const ROOMS: { id: RoomType; title: string; icon: LucideIcon }[] = [
  { id: "economy", title: "اقتصادية", icon: BedDouble },
  { id: "standard", title: "عادية", icon: Hotel },
  { id: "vip", title: "فاخرة VIP", icon: Crown },
];

function StayStep({ a, set, chosen }: StepProps & { chosen: TripOption | null }) {
  return (
    <Ask n={4} title="أين ستنام؟" sub="غرفة لكل شخصين بالغين، والأطفال مع أهلهم.">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Pick on={a.hotel === "no"} onClick={() => set({ hotel: "no", nights: 0 })} icon={Car} title="لا أحتاج" sub="أعود في يومي" />
        {chosen?.hotelIncluded && <Pick on={a.hotel === "included"} onClick={() => set({ hotel: "included" })} icon={ShieldCheck} title="مع الرحلة" sub="الفندق مشمول" />}
        {ROOMS.map((r) => (
          <Pick key={r.id} on={a.hotel === "yes" && a.room === r.id} onClick={() => set({ hotel: "yes", room: r.id, nights: Math.max(1, a.nights || a.days - 1 || 1) })} icon={r.icon} title={r.title} sub={`${PRICES.room[r.id]} د.ل لليلة`} gold={r.id === "vip"} />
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
  { id: "low", title: "قهوة في اليوم" },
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
    <Ask n={5} title="كيف تحب أن تأكل؟" sub="الأسعار للبالغ؛ الطفل نحو نصف الوجبة.">
      <div className="grid grid-cols-3 gap-3">
        {FOOD.map((f) => {
          const day = (["breakfast", "lunch", "dinner"] as const).filter((m) => a.meals[m]).reduce((s, m) => s + PRICES.meal[m][f.id], 0);
          return <Pick key={f.id} on={a.mealLevel === f.id} onClick={() => set({ mealLevel: f.id })} icon={UtensilsCrossed} title={f.title} sub={`${f.sub} · نحو ${day} د.ل لليوم`} gold={f.id === "fine"} />;
        })}
      </div>
      <div>
        <div className="text-sm font-black mb-2">كم وجبة ستأكل خارج الرحلة كل يوم؟</div>
        <div className="flex flex-wrap gap-2">
          {meals.map((m) => (
            <Toggle key={m.id} on={a.meals[m.id]} onClick={() => set({ meals: { ...a.meals, [m.id]: !a.meals[m.id] } })}>{m.title}</Toggle>
          ))}
        </div>
      </div>
      <div>
        <div className="text-sm font-black mb-2 inline-flex items-center gap-1.5"><Coffee className="w-4 h-4 text-[#9A3412]" /> المقاهي</div>
        <div className="flex flex-wrap gap-2">
          {CAFE.map((c) => <Toggle key={c.id} on={a.cafe === c.id} onClick={() => set({ cafe: c.id })}>{c.title}</Toggle>)}
        </div>
      </div>
    </Ask>
  );
}

const LEVELS: { id: Spend; title: string }[] = [
  { id: "low", title: "قليلاً" },
  { id: "mid", title: "متوسط" },
  { id: "high", title: "كثيراً" },
];

function LikesStep({ a, set, likes, setLikes }: StepProps & { likes: Record<string, boolean>; setLikes: (fn: (l: Record<string, boolean>) => Record<string, boolean>) => void }) {
  const tiles: { id: string; title: string; sub: string; icon: LucideIcon; color: string; extra?: ReactNode }[] = [
    {
      id: "museums", title: "الآثار والمتاحف", sub: "تذاكر الدخول", icon: Landmark, color: "#B45309",
      extra: (
        <div className="flex flex-wrap gap-1.5">
          <Toggle small on={a.tickets !== "some"} onClick={() => set({ tickets: "all" })}>كل الأماكن</Toggle>
          <Toggle small on={a.tickets === "some"} onClick={() => set({ tickets: "some" })}>بعضها</Toggle>
        </div>
      ),
    },
    {
      id: "shopping", title: "التسوّق والهدايا", sub: "تذكارات لمن تحب", icon: Gift, color: "#7C3AED",
      extra: <div className="flex flex-wrap gap-1.5">{LEVELS.map((l) => <Toggle small key={l.id} on={a.gifts === l.id} onClick={() => set({ gifts: l.id })}>{l.title}</Toggle>)}</div>,
    },
    {
      id: "activities", title: "أنشطة وتجارب", sub: "قارب، تخييم، جولة", icon: Waves, color: "#0E7490",
      extra: <div className="flex flex-wrap gap-1.5">{LEVELS.map((l) => <Toggle small key={l.id} on={a.activities === l.id} onClick={() => set({ activities: l.id })}>{l.title}</Toggle>)}</div>,
    },
    {
      id: "transport", title: "التنقّل في المدينة", sub: "خارج حافلة الرحلة", icon: Car, color: "#0369A1",
      extra: (
        <div className="flex flex-wrap gap-1.5">
          <Toggle small on={a.transport !== "car"} onClick={() => set({ transport: "taxi" })}>سيارة أجرة</Toggle>
          <Toggle small on={a.transport === "car"} onClick={() => set({ transport: "car" })}>إيجار سيارة</Toggle>
        </div>
      ),
    },
    { id: "sim", title: "إنترنت وشريحة", sub: `نحو ${PRICES.sim} د.ل للشخص`, icon: Smartphone, color: "#64748B" },
  ];
  return (
    <Ask n={6} title="بماذا تهتم في رحلتك؟" sub="اختر ما يهمك؛ ما لا تختاره لا نحسبه.">
      <div className="grid sm:grid-cols-2 gap-3">
        {tiles.map((t) => {
          const on = !!likes[t.id];
          return (
            <div key={t.id} className={`rounded-2xl border-2 transition ${on ? "shadow-md" : "border-slate-200"}`} style={on ? { borderColor: t.color, background: `${t.color}0D` } : undefined}>
              <button type="button" onClick={() => setLikes((l) => ({ ...l, [t.id]: !l[t.id] }))} aria-pressed={on} className="w-full p-3.5 flex items-center gap-3 text-start cursor-pointer">
                <span className="w-11 h-11 rounded-2xl grid place-items-center shrink-0 transition" style={on ? { background: t.color, color: "#fff" } : { background: `${t.color}14`, color: t.color }}><t.icon className="w-5 h-5" /></span>
                <span className="min-w-0 flex-1"><span className="block font-black text-sm">{t.title}</span><span className="block text-[11px] text-slate-500">{t.sub}</span></span>
                <span className={`w-6 h-6 rounded-full border-2 grid place-items-center shrink-0 transition ${on ? "border-transparent" : "border-slate-300"}`} style={on ? { background: t.color } : undefined}>{on && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}</span>
              </button>
              {on && t.extra && <div className="px-3.5 pb-3.5 -mt-1">{t.extra}</div>}
            </div>
          );
        })}
      </div>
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
        <h3 className="text-lg font-black inline-flex items-center gap-2"><CalendarDays className="w-5 h-5 text-[#00736F]" aria-hidden="true" /> جدول مصروفك يوماً بيوم</h3>
        {cap > 0 && plan.length > 1 && <span className="text-xs font-black text-slate-500">متوسط ما يمكنك صرفه في اليوم: <b className="text-[#0B4F57] tabular-nums">{fmt(cap)} د.ل</b></span>}
      </div>
      {/* One bar per day: tap a day to see its lines */}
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
