import { useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Backpack, CalendarDays, Check, CircleCheckBig, Compass, ListTodo, MapPin, Search, Undo2, X } from "lucide-react";
import { HIGHLIGHT_CATEGORIES, PHASES, phaseOf } from "@/components/TripHighlights";
import { loadBag, saveBagItem, useBag, type BagItem, type BagTrip } from "@/lib/bag";
import { libyaToday } from "@/lib/events";

/** What the check button says, by the moment the thing belongs to */
const CHECK: Record<(typeof PHASES)[number]["id"], { todo: string; done: string }> = {
  pack: { todo: "أكّد أنه معك", done: "معك" },
  way: { todo: "أكّد بعد تجربته", done: "تم" },
  back: { todo: "أكّد بعد شرائه", done: "معك" },
};
const FALLBACK = { daily: "/assets/dest-leptis-arch.jpg", weekly: "/assets/dest-jabal-akhdar.jpg" };

function countdown(t: BagTrip): string {
  if (t.is_past) return "انتهت الرحلة";
  if (!t.departure_date) return "لم تحجزها بعد";
  const days = Math.round((Date.parse(t.departure_date) - Date.parse(libyaToday())) / 86400000);
  if (days < 0) return "الرحلة جارية الآن";
  if (days === 0) return "رحلتك اليوم";
  if (days === 1) return "رحلتك غداً";
  if (days === 2) return "بقي يومان";
  return days <= 10 ? `بقيت ${days} أيام` : `بقي ${days} يوماً`;
}

type Filter = "all" | "todo" | "done";

/** «حقيبتي» in the tourist's dashboard: cards side by side like the favourites, grouped by trip, each with a button to confirm it. */
export function TravelBag() {
  const { trips, failed } = useBag();
  const [filter, setFilter] = useState<Filter>("all");
  const [undo, setUndo] = useState<{ trip: BagTrip; item: BagItem } | null>(null);
  const timer = useRef<number | null>(null);

  const [query, setQuery] = useState("");
  const counts = useMemo(() => {
    const items = (trips ?? []).flatMap((t) => t.items);
    const done = items.filter((i) => i.is_packed).length;
    return { all: items.length, todo: items.length - done, done };
  }, [trips]);

  const save = async (t: BagTrip, i: BagItem, wanted: { in_bag?: boolean; is_packed?: boolean }) => {
    const error = await saveBagItem(t.trip_type, t.trip_id, i.item_id, wanted);
    if (error) alert(error);
    return !error;
  };
  const remove = async (trip: BagTrip, item: BagItem) => {
    if (!(await save(trip, item, { in_bag: false }))) return;
    setUndo({ trip, item });
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setUndo(null), 5000);
  };
  const restore = () => {
    if (!undo) return;
    const { trip, item } = undo;
    setUndo(null);
    void save(trip, item, { in_bag: true, is_packed: item.is_packed });
  };

  const undoBar = undo && (
    <div role="status" className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-4 h-12 max-w-[92vw] rounded-2xl bg-slate-900/95 text-white shadow-2xl animate-in fade-in slide-in-from-bottom-3">
      <span className="text-sm font-bold truncate">أُخرج «{undo.item.title}» من حقيبتك</span>
      <button type="button" onClick={restore} className="shrink-0 inline-flex items-center gap-1 text-amber-300 font-black text-sm hover:text-amber-200 cursor-pointer">
        <Undo2 className="w-4 h-4" aria-hidden="true" /> تراجع
      </button>
    </div>
  );

  if (trips === null) {
    if (failed) {
      return (
        <div className="text-center py-14 px-4 rounded-2xl border border-dashed border-stone-300">
          <p className="text-sm font-bold text-stone-600">تعذر تحميل حقيبتك، تحقق من اتصالك ثم أعد المحاولة.</p>
          <button type="button" onClick={() => void loadBag()} className="mt-4 h-10 px-5 rounded-full bg-[#0B4F57] text-white text-sm font-bold cursor-pointer hover:bg-[#13445C] transition">أعد المحاولة</button>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="h-64 rounded-2xl bg-stone-100 animate-pulse" />)}
      </div>
    );
  }

  if (trips.length === 0) {
    return (
      <>
        <div className="text-center py-14 px-4 rounded-2xl border border-dashed border-teal-200 bg-gradient-to-b from-teal-50/70 to-white">
          <span className="w-20 h-20 mx-auto mb-4 rounded-full bg-white shadow-md grid place-items-center">
            <Backpack className="w-9 h-9 text-[#0F766E]" aria-hidden="true" />
          </span>
          <h3 className="text-base font-black text-foreground">حقيبتك فارغة</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto mt-1.5 mb-6 leading-relaxed">
            افتح أي رحلة واضغط «ماذا تأخذ معك في هذه الرحلة؟»، ثم ضع ما يناسبك في حقيبتك. ستجده هنا لتؤكده قبل أن تخرج.
          </p>
          <Link to="/trips" className="px-5 h-10 inline-flex items-center gap-2 rounded-full bg-[#0B4F57] text-white font-bold text-sm hover:bg-[#13445C] transition">
            <Compass className="w-4 h-4" aria-hidden="true" /> تصفّح الرحلات
          </Link>
        </div>
        {undoBar}
      </>
    );
  }

  const q = query.trim().toLowerCase();
  const visible = trips
    .map((t) => ({
      trip: t,
      items: t.items
        .filter((i) => filter === "all" || (filter === "done") === i.is_packed)
        .filter((i) => !q || `${i.title} ${i.place_name ?? ""} ${t.trip_title}`.toLowerCase().includes(q))
        // What is packed before leaving first, then the road, then the way back
        .sort((a, b) => PHASES.findIndex((p) => p.id === phaseOf(a.category)) - PHASES.findIndex((p) => p.id === phaseOf(b.category))),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex flex-wrap gap-2">
          {([["all", "الكل", Backpack], ["todo", "لم تؤكدها بعد", ListTodo], ["done", "مؤكدة", CircleCheckBig]] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`h-9 px-3.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition cursor-pointer ${filter === id ? "bg-[#0B4F57] text-white border-[#0B4F57] shadow-md" : "bg-white text-stone-700 border-stone-200 hover:border-[#0B4F57]/40 hover:bg-[#0B4F57]/5"}`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{label}</span>
              <span className={`min-w-5 h-5 px-1.5 rounded-full text-[11px] grid place-items-center ${filter === id ? "bg-white/20" : "bg-stone-100 text-stone-600"}`}>{counts[id]}</span>
            </button>
          ))}
        </div>
        <label className="relative w-full lg:w-72">
          <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-3 text-stone-400" aria-hidden="true" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="ابحث في حقيبتك"
            placeholder="ابحث في حقيبتك…"
            className="w-full h-10 rounded-full border border-stone-200 bg-white pr-9 pl-4 text-sm focus:outline-none focus:border-[#0B4F57] focus:ring-2 focus:ring-[#0B4F57]/15 transition"
          />
        </label>
      </div>

      {visible.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground py-10">
          {q ? "لا توجد عناصر تطابق البحث." : filter === "todo" ? "أكّدت كل ما في حقيبتك." : "لم تؤكد شيئاً بعد."}
        </p>
      ) : (
        visible.map(({ trip: t, items }) => (
          <section key={`${t.trip_type}:${t.trip_id}`} aria-label={t.trip_title} className="space-y-4">
            <TripHeader trip={t} />
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
              {items.map((i) => (
                <ItemCard key={i.item_id} item={i} onCheck={() => void save(t, i, { is_packed: !i.is_packed })} onRemove={() => void remove(t, i)} />
              ))}
            </div>
          </section>
        ))
      )}
      {undoBar}
    </div>
  );
}

/** The trip a group of cards belongs to: when it leaves and how much of the bag is confirmed. */
function TripHeader({ trip: t }: { trip: BagTrip }) {
  const packed = t.items.filter((i) => i.is_packed).length;
  const ready = packed === t.items.length;
  const forgotten = t.is_past ? 0 : t.items.filter((i) => !i.is_packed && phaseOf(i.category) === "pack").length;
  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl bg-stone-50 border border-stone-200/70 p-3">
      <img
        src={t.photo || FALLBACK[t.trip_type]}
        onError={(e) => { const el = e.currentTarget; if (!el.src.endsWith(FALLBACK[t.trip_type])) el.src = FALLBACK[t.trip_type]; }}
        alt=""
        loading="lazy"
        className="w-14 h-14 rounded-xl object-cover shrink-0"
      />
      <div className="min-w-0 flex-1 basis-48">
        <h4 className="text-[15px] font-black text-stone-800 leading-snug">{t.trip_title}</h4>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
          <span className="font-bold text-[#B4531A]">{countdown(t)}</span>
          {t.departure_date && <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" aria-hidden="true" /><bdi>{t.departure_date}</bdi></span>}
          {t.departure_city && <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{t.departure_city}</span>}
        </p>
      </div>
      <div className="w-full sm:w-56">
        <div className="flex items-center justify-between gap-2 text-xs font-bold">
          <span className={ready ? "text-emerald-700" : "text-stone-600"}>{ready ? "حقيبتك جاهزة" : forgotten ? `لا تنسَ قبل خروجك: ${forgotten}` : "ما تم تأكيده"}</span>
          <span className="tabular-nums text-stone-500" dir="ltr">{packed} / {t.items.length}</span>
        </div>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={t.items.length} aria-valuenow={packed} aria-label="ما تم تأكيده" className="mt-1.5 h-1.5 rounded-full bg-stone-200 overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-500 ${ready ? "bg-emerald-500" : "bg-[#0F766E]"}`} style={{ width: `${(packed / t.items.length) * 100}%` }} />
        </div>
      </div>
      <Link to="/trips" search={{ tripId: t.trip_id } as never} className="shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-stone-200 bg-white text-[#0B4F57] text-xs font-bold hover:border-[#0B4F57]/40 transition">
        عرض الرحلة <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
      </Link>
    </header>
  );
}

function ItemCard({ item: i, onCheck, onRemove }: { item: BagItem; onCheck: () => void; onRemove: () => void }) {
  const meta = HIGHLIGHT_CATEGORIES[i.category] ?? HIGHLIGHT_CATEGORIES["تجربة"];
  const phase = PHASES.find((p) => p.id === phaseOf(i.category)) ?? PHASES[0];
  return (
    <article className={`group flex flex-col rounded-2xl overflow-hidden bg-white border shadow-sm hover:shadow-lg transition-all duration-300 ${i.is_packed ? "border-emerald-300" : "border-stone-200"}`}>
      <div className="relative aspect-[4/3] overflow-hidden bg-stone-100">
        {i.photo_url ? (
          <img src={i.photo_url} alt="" loading="lazy" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
        ) : (
          <div className="w-full h-full grid place-items-center pt-8 sm:pt-0" style={{ background: `${meta.color}14` }}>
            <meta.icon className="w-10 h-10 sm:w-14 sm:h-14" style={{ color: meta.color }} strokeWidth={1.4} aria-hidden="true" />
          </div>
        )}
        <span className="absolute top-2.5 right-2.5 h-7 px-2.5 rounded-full bg-white/95 text-[11px] font-bold inline-flex items-center gap-1 shadow-sm" style={{ color: meta.color }}>
          <meta.icon className="w-3.5 h-3.5" aria-hidden="true" /> {phase.label}
        </span>
        <button
          type="button"
          onClick={onRemove}
          title="إخراج من الحقيبة"
          aria-label={`إخراج ${i.title} من الحقيبة`}
          className="absolute top-2 left-2 w-8 h-8 rounded-full bg-white/95 text-stone-500 grid place-items-center shadow-sm hover:text-red-600 active:scale-90 transition cursor-pointer"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <h5 className="text-sm font-black text-stone-800 leading-snug line-clamp-2">{i.title}</h5>
        <p className="mt-1 mb-3 text-xs text-stone-500 truncate">{i.place_name || meta.label}</p>
        <button
          type="button"
          role="checkbox"
          aria-checked={i.is_packed}
          aria-label={`${CHECK[phase.id].todo}: ${i.title}`}
          onClick={onCheck}
          className={`mt-auto w-full h-10 px-2 rounded-xl text-xs font-black inline-flex items-center justify-center gap-2 cursor-pointer active:scale-[.98] transition ${i.is_packed ? "bg-emerald-50 text-emerald-700" : "bg-[#0B4F57]/[.07] text-[#0B4F57] hover:bg-[#0B4F57]/[.13]"}`}
        >
          <span className={`w-[18px] h-[18px] shrink-0 border-2 grid place-items-center ${i.is_packed ? "bg-emerald-600 border-emerald-600" : "bg-white border-[#0B4F57]/40"}`} style={{ borderRadius: 5 }}>
            {i.is_packed && <Check className="w-3 h-3 text-white" strokeWidth={4} aria-hidden="true" />}
          </span>
          {i.is_packed ? CHECK[phase.id].done : CHECK[phase.id].todo}
        </button>
      </div>
    </article>
  );
}
