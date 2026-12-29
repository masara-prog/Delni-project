import { BackClose } from "@/components/BackClose";
import { useEffect, useMemo, useState } from "react";
import { Calculator, Coffee, Gift, Hotel, Info, Loader2, Minus, Plus, ShoppingBag, Users, UtensilsCrossed, Wallet, X, CalendarDays, Car, ArrowLeft } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { apiGetTripSouvenirs, type Souvenir } from "@/lib/api";

/* ------------------------------------------------------------------ */
/* «ماذا تشتري أو تأخذ معك»: souvenirs of the landmarks the trip visits */
/* ------------------------------------------------------------------ */

export function SouvenirsButton({ tripType, tripId, className = "" }: { tripType: "daily" | "weekly"; tripId: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`h-11 px-4 rounded-xl border border-[#D96B27]/40 bg-[#D96B27]/5 hover:bg-[#D96B27]/10 text-[#C2410C] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition ${className}`}>
        <Gift className="w-4 h-4" aria-hidden="true" /> ماذا تأخذ معك من مدن الرحلة؟
      </button>
      {open && <SouvenirsModal tripType={tripType} tripId={tripId} onClose={() => setOpen(false)} />}
    </>
  );
}

function SouvenirsModal({ tripType, tripId, onClose }: { tripType: "daily" | "weekly"; tripId: string; onClose: () => void }) {
  const [items, setItems] = useState<Souvenir[] | null>(null);
  const [zoom, setZoom] = useState<Souvenir | null>(null);
  useEffect(() => {
    apiGetTripSouvenirs(tripType, tripId).then(setItems);
  }, [tripType, tripId]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (zoom ? setZoom(null) : onClose());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, zoom]);
  const groups = useMemo(() => {
    const map = new Map<string, Souvenir[]>();
    for (const s of items ?? []) map.set(s.place_name, [...(map.get(s.place_name) ?? []), s]);
    return [...map.entries()];
  }, [items]);

  return (
    <div className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto" dir="rtl" onClick={onClose}>
      <BackClose onClose={onClose} />
      <div className="w-full max-w-3xl my-auto bg-white rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="ماذا تأخذ معك">
        <div className="relative p-5 sm:p-6 bg-gradient-to-l from-[#D96B27] to-[#B45309] text-white overflow-hidden">
          <Gift className="absolute -left-4 -bottom-6 w-32 h-32 text-white/10" aria-hidden="true" />
          <button type="button" onClick={onClose} aria-label="إغلاق" className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>
          <h3 className="text-xl font-black">ماذا تأخذ معك من هذه الرحلة؟</h3>
          <p className="mt-1 text-sm text-white/85 max-w-lg">توصيات بما يميّز كل مدينة في الرحلة ولا تجده بسهولة في مكان آخر: هدايا ومنتجات محلية تأخذها معك ذكرى.</p>
        </div>
        <div className="p-4 sm:p-6 max-h-[70vh] overflow-y-auto space-y-6">
          {items === null ? (
            <div className="py-12 text-center"><Loader2 className="w-6 h-6 mx-auto animate-spin text-[#D96B27]" /></div>
          ) : groups.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">لم تُضف توصيات لمدن هذه الرحلة بعد.</p>
          ) : (
            groups.map(([place, list]) => (
              <section key={place}>
                <h4 className="text-sm font-black text-slate-900 mb-3 flex items-center gap-2"><span className="w-1.5 h-5 rounded-full bg-[#D96B27]" aria-hidden="true" />من {place}</h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {list.map((s) => (
                    <button key={s.souvenir_id} type="button" onClick={() => setZoom(s)} className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-slate-100 cursor-pointer text-right">
                      <img src={s.photo_url} alt={s.souvenir_name} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500" loading="lazy" />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                      <span className="absolute bottom-0 inset-x-0 p-3 text-white text-sm font-black leading-snug">{s.souvenir_name}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))
          )}
          <p className="text-[11px] text-slate-500 flex items-start gap-1.5"><Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />الصور للعرض والتوصية فقط، ولا تُباع عبر المنصة.</p>
        </div>
      </div>
      {zoom && (
        <div className="fixed inset-0 z-[160] bg-black/90 flex flex-col items-center justify-center p-4" onClick={(e) => { e.stopPropagation(); setZoom(null); }}>
          <BackClose onClose={() => setZoom(null)} />
          <img loading="lazy" decoding="async" src={zoom.photo_url} alt={zoom.souvenir_name} className="max-w-[92vw] max-h-[78vh] object-contain rounded-2xl" />
          <p className="mt-4 text-white text-lg font-black">{zoom.souvenir_name} <span className="text-white/60 text-sm font-bold">· {zoom.place_name}</span></p>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Trip budget calculator: an estimate of the money to carry            */
/* ------------------------------------------------------------------ */

// Typical prices in Libyan dinars (estimates, per the questions below)
const HOTEL = [
  { id: "none", label: "لا أحتاج / مشمولة", night: 0 },
  { id: "3", label: "3 نجوم", night: 180 },
  { id: "4", label: "4 نجوم", night: 300 },
  { id: "5", label: "5 نجوم", night: 480 },
];
const FOOD = [
  { id: "eco", label: "اقتصادي", day: 45 },
  { id: "mid", label: "متوسط", day: 90 },
  { id: "lux", label: "فاخر", day: 180 },
];
const CAFE = [
  { id: "low", label: "قليل", day: 10 },
  { id: "mid", label: "متوسط", day: 25 },
  { id: "high", label: "كثير", day: 50 },
];
const SHOP = [
  { id: "none", label: "لا شيء", total: 0 },
  { id: "low", label: "هدايا بسيطة", total: 60 },
  { id: "mid", label: "متوسط", total: 180 },
  { id: "high", label: "كثير", total: 450 },
];
const LOCAL_TRANSPORT_DAY = 35; // taxis inside a city, per group per day
const ENTRY_PER_PLACE = 10; // a landmark ticket, per person
const STEP = 0.1; // «زيدلي / نقصلي» change the estimate by 10%

/** Opens the budget planner (/budget) with this trip already chosen: its price, days and stops fill the questions. */
export function BudgetCalculatorButton(props: { seatPrice: number; days: number; places: number; className?: string; tripType?: "daily" | "weekly"; tripId?: string }) {
  if (props.tripId) {
    return (
      <Link
        to="/budget"
        search={{ type: props.tripType || "daily", trip: props.tripId }}
        className={`budget-cta group relative overflow-hidden h-14 ps-2 pe-4 rounded-2xl text-white inline-flex items-center gap-3 cursor-pointer transition active:scale-[0.98] hover:-translate-y-0.5 shadow-[0_16px_32px_-16px_rgba(0,115,111,.9)] ${props.className ?? ""}`}
        style={{ background: "linear-gradient(120deg,#005A57,#00736F 55%,#14A39D)" }}
      >
        <span aria-hidden className="budget-shine absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent" />
        <span className="relative w-10 h-10 rounded-xl bg-white/15 ring-1 ring-white/25 grid place-items-center">
          <Wallet className="w-5 h-5" aria-hidden="true" />
          <span aria-hidden className="budget-coin absolute -top-1.5 -end-1 w-4 h-4 rounded-full bg-[#F7C948] ring-2 ring-[#00736F] text-[9px] font-black text-[#7A4B00] grid place-items-center">د</span>
        </span>
        <span className="relative text-start leading-tight">
          <span className="block text-[14px] font-black">هل يكفي مصروفي لهذه الرحلة؟</span>
          <span className="block text-[11px] font-bold text-white/75">أجب عن أسئلة قصيرة واعرف المبلغ في دقيقة</span>
        </span>
        <span className="relative ms-auto w-8 h-8 rounded-full bg-white text-[#00736F] grid place-items-center transition-transform group-hover:-translate-x-1">
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        </span>
      </Link>
    );
  }
  return <BudgetCalculatorModalButton {...props} />;
}

function BudgetCalculatorModalButton(props: { seatPrice: number; days: number; places: number; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`h-11 px-4 rounded-xl border border-[#00736F]/40 bg-[#00736F]/5 hover:bg-[#00736F]/10 text-[#00736F] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition ${props.className ?? ""}`}>
        <Calculator className="w-4 h-4" aria-hidden="true" /> احسب مصاريفك التقديرية
      </button>
      {open && <BudgetCalculator {...props} onClose={() => setOpen(false)} />}
    </>
  );
}

function Choice<T extends { id: string; label: string }>({ options, value, onChange }: { options: T[]; value: string; onChange: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={value === o.id} onClick={() => onChange(o.id)}
          className={`h-9 px-3 rounded-full text-xs font-black border transition cursor-pointer ${value === o.id ? "bg-[#00736F] border-[#00736F] text-white" : "bg-white border-slate-200 text-slate-600 hover:border-[#00736F]/50"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Counter({ value, min, max, onChange }: { value: number; min: number; max: number; onChange: (n: number) => void }) {
  return (
    <div className="inline-flex items-center gap-2">
      <button type="button" aria-label="أقل" disabled={value <= min} onClick={() => onChange(value - 1)} className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 grid place-items-center cursor-pointer"><Minus className="w-4 h-4" /></button>
      <span className="w-8 text-center font-black text-lg tabular-nums">{value}</span>
      <button type="button" aria-label="أكثر" disabled={value >= max} onClick={() => onChange(value + 1)} className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-40 grid place-items-center cursor-pointer"><Plus className="w-4 h-4" /></button>
    </div>
  );
}

function BudgetCalculator({ seatPrice, days: tripDays, places, onClose }: { seatPrice: number; days: number; places: number; onClose: () => void }) {
  const [budget, setBudget] = useState("");
  const [people, setPeople] = useState(2);
  const [days, setDays] = useState(Math.max(1, tripDays));
  const [hotel, setHotel] = useState(tripDays > 1 ? "3" : "none");
  const [food, setFood] = useState("mid");
  const [cafe, setCafe] = useState("mid");
  const [shop, setShop] = useState("low");
  const [factor, setFactor] = useState(1);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const nights = Math.max(0, days - 1);
  const rooms = Math.ceil(people / 2);
  const lines = [
    { icon: CalendarDays, label: "تذاكر الرحلة", value: seatPrice * people },
    { icon: Hotel, label: `الإقامة (${nights} ليلة × ${rooms} غرفة)`, value: (HOTEL.find((h) => h.id === hotel)?.night ?? 0) * nights * rooms },
    { icon: UtensilsCrossed, label: "الأكل", value: (FOOD.find((f) => f.id === food)?.day ?? 0) * days * people },
    { icon: Coffee, label: "المقاهي والمشروبات", value: (CAFE.find((c) => c.id === cafe)?.day ?? 0) * days * people },
    { icon: ShoppingBag, label: "الهدايا والمشتريات", value: (SHOP.find((s) => s.id === shop)?.total ?? 0) * people },
    { icon: Car, label: "تنقلات داخل المدن", value: LOCAL_TRANSPORT_DAY * days },
    { icon: Gift, label: "تذاكر دخول المعالم", value: ENTRY_PER_PLACE * Math.max(1, places) * people },
  ].filter((l) => l.value > 0);
  const base = lines.reduce((s, l) => s + l.value, 0);
  const total = Math.round((base * factor) / 10) * 10;
  const low = Math.round((total * 0.9) / 10) * 10;
  const high = Math.round((total * 1.15) / 10) * 10;
  const budgetN = Number(budget.replace(/[^\d.]/g, "")) || 0;

  return (
    <div className="fixed inset-0 z-[150] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto" dir="rtl" onClick={onClose}>
      <BackClose onClose={onClose} />
      <div className="w-full max-w-lg my-auto bg-white rounded-3xl overflow-hidden shadow-2xl animate-in zoom-in-95" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="حاسبة المصاريف">
        <div className="relative p-5 bg-gradient-to-l from-[#00736F] to-[#0B4F57] text-white">
          <button type="button" onClick={onClose} aria-label="إغلاق" className="absolute top-4 left-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>
          <div className="flex items-center gap-2 text-[11px] font-black text-amber-200"><Calculator className="w-4 h-4" aria-hidden="true" />حاسبة المصاريف التقديرية</div>
          <h3 className="mt-1 text-lg font-black">كم تحتاج أن تأخذ معك؟</h3>
          <p className="text-xs text-white/75">أجب عن أسئلة قصيرة ونحسب لك تقديراً للمصاريف.</p>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[72vh] overflow-y-auto text-sm">
          <Q n={1} icon={Wallet} title="ميزانيتك (اختياري)">
            <div className="relative">
              <input value={budget} onChange={(e) => setBudget(e.target.value.replace(/[^\d]/g, "").slice(0, 7))} inputMode="numeric" placeholder="مثال: 1500" className="w-full h-11 rounded-xl border border-slate-200 px-3 pl-12 font-bold outline-none focus:border-[#00736F]" />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400">د.ل</span>
            </div>
          </Q>
          <div className="grid grid-cols-2 gap-3">
            <Q n={2} icon={Users} title="عدد المسافرين"><Counter value={people} min={1} max={20} onChange={setPeople} /></Q>
            <Q n={3} icon={CalendarDays} title="عدد الأيام"><Counter value={days} min={1} max={30} onChange={setDays} /></Q>
          </div>
          <Q n={4} icon={Hotel} title="نوع الفندق"><Choice options={HOTEL} value={hotel} onChange={setHotel} /></Q>
          <Q n={5} icon={UtensilsCrossed} title="مستوى الأكل"><Choice options={FOOD} value={food} onChange={setFood} /></Q>
          <Q n={6} icon={Coffee} title="المقاهي والمشروبات"><Choice options={CAFE} value={cafe} onChange={setCafe} /></Q>
          <Q n={7} icon={ShoppingBag} title="الهدايا والمشتريات من الرحلة"><Choice options={SHOP} value={shop} onChange={setShop} /></Q>

          {!shown ? (
            <button type="button" onClick={() => { setShown(true); setFactor(1); }} className="w-full h-12 rounded-2xl bg-[#D96B27] hover:bg-[#C25B1E] text-white font-black inline-flex items-center justify-center gap-2 cursor-pointer">
              <Calculator className="w-5 h-5" aria-hidden="true" /> احسب التكلفة
            </button>
          ) : (
            <div className="rounded-2xl border-2 border-[#00736F]/25 bg-gradient-to-b from-[#00736F]/5 to-white p-4 space-y-3 animate-in fade-in">
              <div className="text-center">
                <div className="text-xs font-bold text-slate-500">خذ معك تقريباً</div>
                <div className="text-4xl font-black text-[#00736F] tabular-nums">{total.toLocaleString("en")} <span className="text-base">د.ل</span></div>
                <div className="text-[11px] text-slate-500">بين {low.toLocaleString("en")} و{high.toLocaleString("en")} د.ل · لـ{people} {people === 1 ? "شخص" : "أشخاص"}، {days} {days === 1 ? "يوم" : "أيام"}</div>
              </div>
              {budgetN > 0 && (
                <div className={`text-xs font-black rounded-xl px-3 py-2 text-center ${budgetN >= total ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                  {budgetN >= total ? `ميزانيتك تكفي، ويبقى معك نحو ${(budgetN - total).toLocaleString("en")} د.ل` : `ميزانيتك أقل من التقدير بنحو ${(total - budgetN).toLocaleString("en")} د.ل، جرّب خيارات أوفر`}
                </div>
              )}
              <ul className="divide-y divide-slate-100 text-xs">
                {lines.map((l) => (
                  <li key={l.label} className="flex items-center justify-between py-1.5">
                    <span className="flex items-center gap-1.5 text-slate-600"><l.icon className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />{l.label}</span>
                    <span className="font-black tabular-nums">{Math.round(l.value * factor).toLocaleString("en")} د.ل</span>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => setFactor((f) => Math.max(0.5, +(f - STEP).toFixed(2)))} className="h-10 rounded-xl bg-white border border-slate-200 hover:border-[#00736F] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"><Minus className="w-4 h-4" />نقّصلي العيار</button>
                <button type="button" onClick={() => setFactor((f) => Math.min(2, +(f + STEP).toFixed(2)))} className="h-10 rounded-xl bg-white border border-slate-200 hover:border-[#00736F] text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer"><Plus className="w-4 h-4" />زيدلي العيار</button>
              </div>
              {factor !== 1 && <p className="text-[11px] text-center text-slate-500">عُدّل التقدير بنسبة {factor > 1 ? "+" : ""}{Math.round((factor - 1) * 100)}%</p>}
              <p className="text-[11px] text-slate-500 flex items-start gap-1.5 leading-relaxed"><Info className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />هذه حسبة تقديرية حسب الأسعار المعتادة في ليبيا، وقد تزيد أو تنقص حسب اختياراتك والموسم. خذ معك مبلغاً احتياطياً.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Q({ n, icon: Icon, title, children }: { n: number; icon: typeof Wallet; title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 text-xs font-black text-slate-800">
        <span className="w-5 h-5 rounded-full bg-[#00736F]/10 text-[#00736F] grid place-items-center text-[10px]">{n}</span>
        <Icon className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        {title}
      </div>
      {children}
    </div>
  );
}
