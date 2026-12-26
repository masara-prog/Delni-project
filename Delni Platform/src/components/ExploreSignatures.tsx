import { useEffect, useMemo, useState } from "react";
import { Clock3, Droplets, Footprints, Gem, Hammer, Layers, Palette, Scissors, ShoppingBag, Sparkles, Waves, type LucideIcon } from "lucide-react";

/* -------------------------------------------------------------------------------------------------------------
 * The «signature» of the beaches, handicrafts and malls pages: one interactive piece each, in the platform's colours,
 * that also filters the list. They show something useful even before the admin adds the first record.
 * ----------------------------------------------------------------------------------------------------------- */

/* ------------------------------------------- Beaches: the Libyan coast ------------------------------------------- */

// West to east along the Mediterranean; the in-between points draw the Gulf of Sirte
// up: the name sits above the dot, in the sea, so the close western towns do not cover each other
const COAST: { name: string; lat: number; lng: number; city?: boolean; up?: boolean }[] = [
  { name: "زوارة", lat: 32.93, lng: 12.08, city: true, up: true },
  { name: "صبراتة", lat: 32.79, lng: 12.49, city: true },
  { name: "الزاوية", lat: 32.76, lng: 12.73, city: true, up: true },
  { name: "جنزور", lat: 32.82, lng: 13.02 },
  { name: "طرابلس", lat: 32.89, lng: 13.19, city: true },
  { name: "تاجوراء", lat: 32.88, lng: 13.35 },
  { name: "الخمس", lat: 32.65, lng: 14.26, city: true },
  { name: "زليتن", lat: 32.47, lng: 14.57 },
  { name: "مصراتة", lat: 32.38, lng: 15.09, city: true },
  { name: "", lat: 31.6, lng: 15.6 },
  { name: "سرت", lat: 31.21, lng: 16.59, city: true },
  { name: "", lat: 30.65, lng: 17.9 },
  { name: "راس لانوف", lat: 30.5, lng: 18.57 },
  { name: "البريقة", lat: 30.41, lng: 19.58 },
  { name: "", lat: 30.9, lng: 20.0 },
  { name: "بنغازي", lat: 32.12, lng: 20.07, city: true },
  { name: "طلميثة", lat: 32.7, lng: 20.95 },
  { name: "سوسة", lat: 32.9, lng: 21.96, city: true, up: true },
  { name: "درنة", lat: 32.77, lng: 22.64, city: true },
  { name: "", lat: 32.3, lng: 23.3 },
  { name: "طبرق", lat: 32.08, lng: 23.98, city: true },
];
// Lakes and oases of the desert south, under the coast map
const SOUTH = ["أوباري", "غات", "غدامس", "سبها", "مرزق", "جرمة", "الكفرة", "جالو"];
const W = 1000;
const H = 230;
const px = (lng: number) => ((lng - 11.6) / (24.4 - 11.6)) * W;
const py = (lat: number) => 26 + ((33.1 - lat) / (33.1 - 30.2)) * (H - 70);

export function CoastStrip({ counts, active, onPick }: { counts: Map<string, string[]>; active: string; onPick: (city: string) => void }) {
  const [hover, setHover] = useState<string | null>(null);
  const line = COAST.map((p, i) => `${i ? "L" : "M"}${px(p.lng).toFixed(1)},${py(p.lat).toFixed(1)}`).join(" ");
  const land = `${line} L${W},${H} L0,${H} Z`;
  const sea = `${line} L${W},0 L0,0 Z`;
  const total = [...counts.values()].reduce((s, v) => s + v.length, 0);
  const shown = hover ?? (active !== "all" ? active : null);
  return (
    <section className="relative overflow-hidden rounded-[30px] bg-[#0B2A3A] text-white shadow-[0_30px_60px_-35px_rgba(11,20,36,.8)]" aria-label="ساحل ليبيا">
      <div className="relative px-5 sm:px-7 pt-5 flex flex-wrap items-end gap-3">
        <div>
          <div className="text-xs font-black text-cyan-200 inline-flex items-center gap-1.5"><Waves className="w-4 h-4" /> قرابة 1,770 كم على المتوسط</div>
          <h2 className="text-xl sm:text-2xl font-black">اختر مدينة على الساحل أو في الجنوب</h2>
        </div>
        <div className="ms-auto text-xs font-bold text-white/70 min-h-[1.25rem]" aria-live="polite">
          {shown ? (counts.get(shown)?.length ? `${shown}: ${counts.get(shown)!.join("، ")}` : `${shown}: لا وجهات مضافة بعد`) : total ? `${total} وجهة على الخريطة` : "ستظهر الشواطئ والبحيرات هنا حين تُضاف"}
        </div>
      </div>
      <div className="relative" dir="ltr">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block" role="img" aria-label="خريطة الساحل الليبي من زوارة إلى طبرق">
          <defs>
            <linearGradient id="cs-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B2A3A" /><stop offset="1" stopColor="#0E7490" /></linearGradient>
            <linearGradient id="cs-land" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9C891" /><stop offset="1" stopColor="#C8945A" /></linearGradient>
          </defs>
          <path d={sea} fill="url(#cs-sea)" />
          {/* Moving waves */}
          {[40, 70, 100].map((y, i) => (
            <path key={y} d={`M-200,${y} q50,-8 100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0 t100,0`} fill="none" stroke="#67E8F9" strokeOpacity={0.18 - i * 0.04} strokeWidth="2" className="cs-wave" style={{ animationDelay: `${i * -2}s`, animationDuration: `${9 + i * 3}s` }} />
          ))}
          <path d={land} fill="url(#cs-land)" />
          <path d={line} fill="none" stroke="#F8FAFC" strokeOpacity=".9" strokeWidth="2.5" strokeLinejoin="round" className="cs-draw" />
          {COAST.filter((p) => p.name).map((p) => {
            const n = counts.get(p.name)?.length ?? 0;
            const on = active === p.name;
            const x = px(p.lng);
            const y = py(p.lat);
            const labelBelow = y > 120;
            return (
              <g key={p.name} className="cursor-pointer" role="button" tabIndex={0} aria-label={`${p.name}${n ? `، ${n} شاطئ` : ""}`}
                onClick={() => onPick(on ? "all" : p.name)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onPick(on ? "all" : p.name))}
                onMouseEnter={() => setHover(p.name)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p.name)} onBlur={() => setHover(null)}>
                <circle cx={x} cy={y} r="18" fill="transparent" />
                {n > 0 && <circle cx={x} cy={y} r="9" fill="#22D3EE" className="cs-pulse" />}
                <circle cx={x} cy={y} r={on ? 8 : n ? 6.5 : p.city ? 4.5 : 3.5} fill={on ? "#F59E0B" : n ? "#ffffff" : "#0B2A3A"} stroke={n || on ? "#0B2A3A" : "#F8FAFC"} strokeWidth="2" />
                {n > 0 && (
                  <g>
                    <rect x={x + 6} y={y - 22} rx="8" width={n > 9 ? 24 : 18} height="16" fill="#F59E0B" />
                    <text x={x + (n > 9 ? 18 : 15)} y={y - 10.5} textAnchor="middle" fontSize="11" fontWeight="900" fill="#0B1424">{n}</text>
                  </g>
                )}
                {(p.city || n > 0 || on || hover === p.name) && (
                  p.up ? (
                    <text x={x} y={y - 14} textAnchor="middle" fontSize="13" fontWeight="800" fill="#F8FAFC" style={{ paintOrder: "stroke" }} stroke="#0B2A3A" strokeWidth="3">{p.name}</text>
                  ) : (
                    <text x={x} y={labelBelow ? y + 24 : y + 22} textAnchor="middle" fontSize="13" fontWeight="800" fill="#3B2410" style={{ paintOrder: "stroke" }} stroke="#F2D7A6" strokeWidth="3">{p.name}</text>
                  )
                )}
              </g>
            );
          })}
        </svg>
      </div>
      {/* The desert south: lakes and oases (Ubari, Ghat, Ghadames…), same filter as the coast */}
      <div className="relative bg-[linear-gradient(180deg,#C8945A,#A8733F)] px-5 sm:px-7 py-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-black text-[#3B2410] inline-flex items-center gap-1.5 me-1"><Droplets className="w-4 h-4" aria-hidden="true" /> بحيرات وواحات الجنوب</span>
          {SOUTH.map((c) => {
            const n = counts.get(c)?.length ?? 0;
            const on = active === c;
            return (
              <button key={c} type="button" aria-pressed={on} onClick={() => onPick(on ? "all" : c)}
                onMouseEnter={() => setHover(c)} onMouseLeave={() => setHover(null)}
                className={`h-8 px-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition active:scale-95 ${on ? "bg-[#F59E0B] text-[#0B1424] shadow-md" : n ? "bg-white text-[#3B2410] hover:bg-amber-50" : "bg-white/25 text-[#3B2410] hover:bg-white/45"}`}>
                {c}
                {n > 0 && <span className="min-w-5 h-5 px-1 rounded-full bg-[#0E7490] text-white text-[10.5px] grid place-items-center tabular-nums">{n}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------- Handicrafts: the loom of crafts --------------------------------------- */

export const CRAFT_FAMILIES: { key: string; title: string; where: string; icon: LucideIcon; color: string; words: string[] }[] = [
  { key: "فخار", title: "الفخار والخزف", where: "غريان", icon: Palette, color: "#B45309", words: ["فخار", "خزف", "طين"] },
  { key: "نسيج", title: "النسيج والسجاد", where: "مصراتة ونالوت", icon: Layers, color: "#BE123C", words: ["نسيج", "سجاد", "صوف", "حولي", "كليم"] },
  { key: "فضة", title: "الفضة والحلي", where: "المدينة القديمة", icon: Gem, color: "#64748B", words: ["فضة", "حلي", "ذهب", "مصوغات"] },
  { key: "جلد", title: "الجلود والأحذية", where: "غدامس", icon: Footprints, color: "#92400E", words: ["جلد", "جلود", "حذاء", "شبشب"] },
  { key: "سعف", title: "السعف والخوص", where: "الواحات", icon: Scissors, color: "#4D7C0F", words: ["سعف", "خوص", "نخيل", "قفة"] },
  { key: "نحاس", title: "النحاس والنقش", where: "سوق النحاسين", icon: Hammer, color: "#C2410C", words: ["نحاس", "نقش", "معدن"] },
];

export function craftFamilyCount(texts: string[], family: (typeof CRAFT_FAMILIES)[number]) {
  return texts.filter((t) => family.words.some((w) => t.includes(w))).length;
}

export function CraftLoom({ texts, active, onPick }: { texts: string[]; active: string | null; onPick: (key: string | null, words: string[]) => void }) {
  return (
    <section className="relative overflow-hidden rounded-[30px] bg-[#2A1508] text-white shadow-[0_30px_60px_-35px_rgba(42,21,8,.8)]" aria-label="الحرف الليبية">
      {/* A woven band of Libyan-style triangles and diamonds */}
      <div aria-hidden="true" className="h-5 cl-band" />
      <div className="px-5 sm:px-7 py-5">
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <div className="text-xs font-black text-amber-200 inline-flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> صنعة أيدٍ ليبية</div>
            <h2 className="text-xl sm:text-2xl font-black">ماذا تبحث أن تقتني؟</h2>
          </div>
          {active && <button type="button" onClick={() => onPick(null, [])} className="ms-auto text-xs font-black text-amber-200 underline underline-offset-2 cursor-pointer">عرض كل الحرف</button>}
        </div>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {CRAFT_FAMILIES.map((f, i) => {
            const n = craftFamilyCount(texts, f);
            const on = active === f.key;
            return (
              <button key={f.key} type="button" onClick={() => onPick(on ? null : f.key, f.words)} aria-pressed={on}
                className={`group relative text-start rounded-2xl p-3.5 border transition cursor-pointer overflow-hidden ${on ? "bg-white text-[#2A1508] border-white shadow-xl -translate-y-0.5" : "bg-white/5 border-white/10 hover:bg-white/10 hover:-translate-y-0.5"}`}
                style={{ animation: `bp-in-next .45s ${i * 0.05}s both` }}>
                <span className="w-10 h-10 rounded-xl grid place-items-center mb-2.5 transition group-hover:rotate-[-6deg]" style={{ background: on ? f.color : `${f.color}33`, color: on ? "#fff" : "#FDE68A" }}><f.icon className="w-5 h-5" /></span>
                <span className="block font-black text-sm leading-tight">{f.title}</span>
                <span className={`block text-[11px] mt-0.5 ${on ? "text-slate-500" : "text-white/55"}`}>{f.where}</span>
                <span className={`absolute top-3 end-3 text-[11px] font-black tabular-nums ${on ? "text-[#B45309]" : n ? "text-amber-300" : "text-white/30"}`}>{n || "قريباً"}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div aria-hidden="true" className="h-3 cl-band opacity-70" />
    </section>
  );
}

/* ------------------------------------- Malls: the live clock and the city line ------------------------------------- */

function libyaClock() {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Tripoli", hour: "2-digit", minute: "2-digit", weekday: "long", hour12: false }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const days: Record<string, string> = { Saturday: "السبت", Sunday: "الأحد", Monday: "الاثنين", Tuesday: "الثلاثاء", Wednesday: "الأربعاء", Thursday: "الخميس", Friday: "الجمعة" };
  const h = Number(get("hour")) % 24;
  return { time: `${get("hour")}:${get("minute")}`, day: days[get("weekday")] ?? "", part: h < 5 ? "ليل" : h < 12 ? "صباح" : h < 17 ? "ظهيرة" : h < 20 ? "مساء" : "ليل" };
}

export function MallPulse(props: { total: number; open: number; cities: { name: string; count: number; open: number }[]; active: string; onPick: (city: string) => void; isAr: boolean }) {
  return <CityPulse {...props} />;
}

type PulseLabels = { unitAr: string; unitEn: string; markAr: string; markEn: string; emptyAr: string; emptyEn: string; icon: LucideIcon };
const MALL_LABELS: PulseLabels = { unitAr: "مول", unitEn: "malls", markAr: "مفتوح الآن", markEn: "open now", emptyAr: "ستظهر المولات المفتوحة هنا", emptyEn: "Open malls will show here", icon: ShoppingBag };

/**
 * Libya's live clock and the line of cities (first made for the malls page, now on the hotels and restaurants pages too).
 * `open` is the count the ring and the green dots show: the malls open now, or the places with a Delni discount.
 */
export function CityPulse({ total, open, cities, active, onPick, isAr, labels = MALL_LABELS }: { total: number; open: number; cities: { name: string; count: number; open: number }[]; active: string; onPick: (city: string) => void; isAr: boolean; labels?: PulseLabels }) {
  const LineIcon = labels.icon;
  const [clock, setClock] = useState(libyaClock);
  useEffect(() => {
    const t = setInterval(() => setClock(libyaClock()), 20_000);
    return () => clearInterval(t);
  }, []);
  const ring = total ? open / total : 0;
  const C = 2 * Math.PI * 34;
  const line = useMemo(() => (cities.length ? cities : ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "سبها"].map((name) => ({ name, count: 0, open: 0 }))), [cities]);
  return (
    <section className="rounded-[30px] bg-white ring-1 ring-slate-200/80 shadow-[0_20px_50px_-35px_rgba(11,20,36,.6)] overflow-hidden" aria-label={isAr ? `خط المدن · ${labels.unitAr}` : "Cities"}>
      <div className="grid md:grid-cols-[300px_1fr]">
        {/* Live clock */}
        <div className="relative p-5 text-white flex items-center gap-4" style={{ background: "linear-gradient(135deg,#0B1424,#0B4F57 60%,#00736F)" }}>
          <div className="relative w-20 h-20 shrink-0">
            <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.15)" strokeWidth="7" />
              <circle cx="40" cy="40" r="34" fill="none" stroke="#34D399" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${ring * C} ${C}`} style={{ transition: "stroke-dasharray 1s" }} />
            </svg>
            <Clock3 className="absolute inset-0 m-auto w-7 h-7 text-white/90" />
          </div>
          <div>
            <div className="text-[11px] font-black text-white/60">{isAr ? `${clock.day} · ${clock.part} في ليبيا` : "Libya time"}</div>
            <div className="text-4xl font-black tabular-nums tracking-tight" dir="ltr">{clock.time}</div>
            <div className="text-xs font-black text-emerald-200 mt-0.5">
              {total ? (isAr ? `${open} من ${total} ${labels.markAr}` : `${open} of ${total} ${labels.markEn}`) : isAr ? labels.emptyAr : labels.emptyEn}
            </div>
          </div>
        </div>
        {/* The city line */}
        <div className="p-5">
          <div className="text-xs font-black text-slate-500 inline-flex items-center gap-1.5"><LineIcon className="w-4 h-4 text-[#00736F]" /> {isAr ? "خط المدن: اختر محطتك" : "Pick your city"}</div>
          <div className="mt-4 relative overflow-x-auto no-scrollbar">
            <div className="relative flex items-start gap-0 min-w-max pb-1">
              <span aria-hidden="true" className="absolute top-[13px] inset-x-4 h-1 rounded-full bg-gradient-to-l from-[#00736F] via-[#D96B27] to-[#F59E0B] opacity-80" />
              <button type="button" onClick={() => onPick("all")} aria-pressed={active === "all"} className="relative w-24 flex flex-col items-center gap-2 cursor-pointer group">
                <span className={`w-7 h-7 rounded-full border-4 transition ${active === "all" ? "bg-[#0B4F57] border-white ring-2 ring-[#0B4F57] scale-110" : "bg-white border-[#0B4F57] group-hover:scale-110"}`} />
                <span className={`text-xs font-black ${active === "all" ? "text-[#0B4F57]" : "text-slate-600"}`}>{isAr ? "كل المدن" : "All"}</span>
              </button>
              {line.map((c) => {
                const on = active === c.name;
                return (
                  <button key={c.name} type="button" onClick={() => onPick(on ? "all" : c.name)} aria-pressed={on} disabled={!c.count} className="relative w-24 flex flex-col items-center gap-2 cursor-pointer group disabled:cursor-default">
                    <span className={`relative w-7 h-7 rounded-full border-4 grid place-items-center transition ${on ? "bg-[#D96B27] border-white ring-2 ring-[#D96B27] scale-110" : c.count ? "bg-white border-[#00736F] group-hover:scale-110" : "bg-slate-100 border-slate-300"}`}>
                      {c.open > 0 && <span className="absolute -top-1 -end-1 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />}
                    </span>
                    <span className={`text-xs font-black ${on ? "text-[#D96B27]" : c.count ? "text-slate-800" : "text-slate-400"}`}>{c.name}</span>
                    <span className="text-[10px] font-bold text-slate-400 tabular-nums -mt-1.5">{c.count ? (isAr ? `${c.count} ${labels.unitAr}` : `${c.count}`) : isAr ? "قريباً" : "soon"}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------- Empty page: a showcase, not a grey box ------------------------------------- */

export function SoonShowcase({ title, text, photos, accent, icon: Icon }: { title: string; text: string; photos: { src: string; label: string }[]; accent: string; icon: LucideIcon }) {
  return (
    <section className="relative overflow-hidden rounded-[32px] p-6 sm:p-10 text-white" style={{ background: `linear-gradient(135deg,#0B1424,${accent})` }}>
      <span aria-hidden="true" className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-white/10 blur-3xl" />
      <div className="relative grid lg:grid-cols-[1fr_1.1fr] gap-8 items-center">
        <div>
          <span className="inline-flex items-center gap-2 h-8 px-3.5 rounded-full bg-white/10 border border-white/20 text-xs font-black"><Icon className="w-4 h-4 text-amber-300" /> قريباً على دلّني</span>
          <h2 className="mt-4 text-3xl sm:text-4xl font-black leading-tight">{title}</h2>
          <p className="mt-3 text-white/80 leading-relaxed max-w-md">{text}</p>
        </div>
        <div className="relative h-64 sm:h-72" aria-hidden="true">
          {photos.slice(0, 3).map((p, i) => (
            <figure key={p.src} className="absolute w-[46%] sm:w-[40%] aspect-[3/4] rounded-3xl overflow-hidden shadow-2xl ring-4 ring-white/90 ss-card"
              style={{ left: `${i * 28}%`, top: `${[14, 0, 18][i]}%`, rotate: `${[-7, 2, 8][i]}deg`, zIndex: [1, 3, 2][i], animationDelay: `${i * 0.12}s` }}>
              <img src={p.src} alt="" className="w-full h-full object-cover" loading="lazy" />
              <figcaption className="absolute bottom-0 inset-x-0 p-2.5 bg-gradient-to-t from-black/80 to-transparent text-xs font-black">{p.label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
