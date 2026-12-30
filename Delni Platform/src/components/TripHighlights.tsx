import { BackClose } from "@/components/BackClose";
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { Backpack, Camera, Check, ChevronLeft, ChevronRight, Gift, Landmark, MapPin, Shirt, ShoppingBag, Sparkles, UtensilsCrossed, X, type LucideIcon } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { bagOwner, readLocalBag, saveBagItem, useBag, writeLocalBag, type BagTripType } from "@/lib/bag";
import { apiGetTripHighlights, apiGetTripSouvenirs, type TripHighlightCategory } from "@/lib/api";

/* -------------------------------------------------------------------------------------------------------------
 * «ماذا تأخذ معك؟»: what to carry, taste, see and bring back on a trip.
 * The admin enters the items with the trip; the souvenirs of the trip's landmarks are added as things to bring back.
 * The tourist puts what they want in «حقيبتي», a checklist they tick while getting ready.
 * ----------------------------------------------------------------------------------------------------------- */

export const HIGHLIGHT_CATEGORIES: Record<TripHighlightCategory, { label: string; plural: string; hint: string; icon: LucideIcon; color: string; from: string; to: string }> = {
  "غرض": { label: "احمله معك", plural: "أغراض", hint: "قبعة، ماء، حذاء مريح…", icon: Backpack, color: "#0F766E", from: "#134E4A", to: "#14B8A6" },
  "لباس": { label: "لباس مناسب", plural: "لباس", hint: "لباس الرحلة أو زي تقليدي", icon: Shirt, color: "#BE123C", from: "#881337", to: "#FB7185" },
  "أكلة": { label: "أكلة تتذوّقها", plural: "أكلات", hint: "طبق المنطقة الذي لا يفوت", icon: UtensilsCrossed, color: "#C2410C", from: "#9A3412", to: "#FB923C" },
  "أثر": { label: "أثر لا تفوّته", plural: "آثار", hint: "قطعة أثرية أو معلم", icon: Landmark, color: "#B45309", from: "#92400E", to: "#F59E0B" },
  "تجربة": { label: "تجربة", plural: "تجارب", hint: "شيء تعيشه في المكان", icon: Sparkles, color: "#0E7490", from: "#164E63", to: "#22D3EE" },
  "منظر": { label: "منظر يستحق صورة", plural: "مناظر", hint: "أجمل لقطة على الطريق", icon: Camera, color: "#0369A1", from: "#0C4A6E", to: "#38BDF8" },
  "هدية": { label: "هدية تعود بها", plural: "هدايا", hint: "تذكار أو منتج محلي", icon: Gift, color: "#6D28D9", from: "#4C1D95", to: "#A78BFA" },
};
export const HIGHLIGHT_CATEGORY_KEYS = Object.keys(HIGHLIGHT_CATEGORIES) as TripHighlightCategory[];

/** The three moments of a trip the items belong to */
export const PHASES = [
  { id: "pack", label: "قبل أن تخرج", sub: "احمله معك", icon: Backpack, cats: ["غرض", "لباس"] },
  { id: "way", label: "في الطريق", sub: "جرّب وشاهد", icon: Sparkles, cats: ["أكلة", "أثر", "تجربة", "منظر"] },
  { id: "back", label: "عند العودة", sub: "خذه معك", icon: ShoppingBag, cats: ["هدية"] },
] as const;
export const phaseOf = (c: TripHighlightCategory) => PHASES.find((p) => (p.cats as readonly string[]).includes(c))?.id ?? "way";

export type TakeItem = { id: string; category: TripHighlightCategory; title: string; description?: string | null; location?: string | null; photo?: string | null };

type Bag = { saved: string[]; done: string[] };

/** The trip's items: the admin's suggestions first, then the souvenirs of its landmarks. */
function useTakeItems(tripType: "daily" | "weekly", tripId: string) {
  const [items, setItems] = useState<TakeItem[] | null>(null);
  useEffect(() => {
    let alive = true;
    setItems(null);
    Promise.all([apiGetTripHighlights(tripType, tripId), apiGetTripSouvenirs(tripType, tripId)]).then(([hl, sv]) => {
      if (!alive) return;
      setItems([
        ...hl.map((h) => ({ id: `h${h.highlight_id}`, category: h.category, title: h.title, description: h.description, location: h.location_name, photo: h.photo_url })),
        ...sv.map((s) => ({ id: `s${s.souvenir_id}`, category: "هدية" as const, title: s.souvenir_name, description: null, location: s.place_name, photo: s.photo_url })),
      ]);
    });
    return () => {
      alive = false;
    };
  }, [tripType, tripId]);
  return items;
}

/** The button on the trip page (hidden when the trip has nothing to suggest). */
export function TripHighlightsButton({ tripType, tripId, className = "" }: { tripType: "daily" | "weekly"; tripId: string; className?: string }) {
  const items = useTakeItems(tripType, tripId);
  const [open, setOpen] = useState(false);
  if (!items || items.length === 0) return null;
  const fan = items.slice(0, 3);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`group relative overflow-hidden min-h-[64px] ps-3 pe-4 py-2.5 rounded-2xl text-white text-start inline-flex items-center gap-3 cursor-pointer shadow-lg shadow-[#0F766E]/25 hover:shadow-xl active:scale-[.98] transition ${className}`}
        style={{ background: "linear-gradient(120deg,#0B1424 0%,#123B3A 55%,#0F766E 100%)" }}
      >
        <span aria-hidden="true" className="absolute inset-0 opacity-0 group-hover:opacity-100 transition duration-500" style={{ background: "linear-gradient(120deg,transparent 30%,rgba(255,255,255,.14) 50%,transparent 70%)", animation: "hl-sheen 2.4s ease-in-out infinite" }} />
        <span className="relative flex -space-x-3 rtl:space-x-reverse shrink-0" aria-hidden="true">
          {fan.map((h, i) => {
            const meta = HIGHLIGHT_CATEGORIES[h.category] ?? HIGHLIGHT_CATEGORIES["تجربة"];
            return h.photo ? (
              <img loading="lazy" decoding="async" key={h.id} src={h.photo} alt="" className="w-10 h-10 rounded-xl object-cover ring-2 ring-[#0B1424] group-hover:-translate-y-0.5 transition" style={{ transitionDelay: `${i * 60}ms`, rotate: `${(i - 1) * 6}deg` }} />
            ) : (
              <span key={h.id} className="w-10 h-10 rounded-xl ring-2 ring-[#0B1424] grid place-items-center group-hover:-translate-y-0.5 transition" style={{ background: `linear-gradient(135deg,${meta.from},${meta.to})`, transitionDelay: `${i * 60}ms`, rotate: `${(i - 1) * 6}deg` }}>
                <meta.icon className="w-5 h-5" />
              </span>
            );
          })}
        </span>
        <span className="relative min-w-0">
          <span className="flex items-center gap-1.5 text-[11px] font-black text-teal-200">
            <Backpack className="w-3.5 h-3.5" aria-hidden="true" /> حقيبة رحلتك
          </span>
          <span className="block text-[15px] font-black leading-tight">ماذا تأخذ معك في هذه الرحلة؟</span>
        </span>
        <span className="relative ms-auto shrink-0 min-w-7 h-7 px-2 rounded-full bg-amber-400 text-[#0B1424] text-xs font-black grid place-items-center tabular-nums">{items.length}</span>
      </button>
      {open && <TakeAlongDeck tripType={tripType} tripId={tripId} items={items} onClose={() => setOpen(false)} />}
    </>
  );
}

function TakeAlongDeck({ tripType, tripId, items, onClose }: { tripType: BagTripType; tripId: string; items: TakeItem[]; onClose: () => void }) {
  const [phase, setPhase] = useState<"all" | (typeof PHASES)[number]["id"]>("all");
  const list = useMemo(() => (phase === "all" ? items : items.filter((h) => phaseOf(h.category) === phase)), [items, phase]);
  const [index, setIndex] = useState(0);
  // Signed in: the bag of the account (also in the dashboard and the app). A visitor: a bag kept in this browser
  const [signedIn] = useState(() => bagOwner() !== null);
  const { trips } = useBag();
  const [local, setLocal] = useState<Bag>(() => readLocalBag(tripType, tripId));
  const [pending, setPending] = useState<string[]>([]);
  const bag = useMemo<Bag>(() => {
    if (!signedIn) return local;
    const mine = trips?.find((t) => t.trip_type === tripType && t.trip_id === tripId)?.items ?? [];
    return { saved: [...new Set([...mine.map((i) => i.item_id), ...pending])], done: mine.filter((i) => i.is_packed).map((i) => i.item_id) };
  }, [signedIn, local, trips, pending, tripType, tripId]);
  const [bagOpen, setBagOpen] = useState(false);
  const [bump, setBump] = useState(0);
  const [drag, setDrag] = useState(0);
  const start = useRef<{ x: number } | null>(null);

  useEffect(() => setIndex(0), [phase]);
  const go = useCallback((d: number) => setIndex((i) => Math.min(list.length - 1, Math.max(0, i + d))), [list.length]);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") (bagOpen ? setBagOpen(false) : onClose());
      // Right-to-left: the right arrow goes back, the left arrow goes forward
      if (e.key === "ArrowLeft") go(1);
      if (e.key === "ArrowRight") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [go, onClose, bagOpen]);

  const store = (next: Bag) => {
    setLocal(next);
    writeLocalBag(tripType, tripId, next);
  };
  const save = async (id: string, wanted: { in_bag?: boolean; is_packed?: boolean }) => {
    const error = await saveBagItem(tripType, tripId, id, wanted);
    if (error) alert(error);
  };
  const toggleSaved = (id: string) => {
    if (pending.includes(id)) return; // still being saved
    const has = bag.saved.includes(id);
    if (!has) setBump((b) => b + 1);
    if (!signedIn) {
      store({ saved: has ? bag.saved.filter((x) => x !== id) : [...bag.saved, id], done: has ? bag.done.filter((x) => x !== id) : bag.done });
    } else if (has) {
      void save(id, { in_bag: false });
    } else {
      setPending((p) => [...p, id]);
      void save(id, { in_bag: true }).finally(() => setPending((p) => p.filter((x) => x !== id)));
    }
  };
  const toggleDone = (id: string) => {
    const done = bag.done.includes(id);
    if (signedIn) void save(id, { is_packed: !done });
    else store({ ...bag, done: done ? bag.done.filter((x) => x !== id) : [...bag.done, id] });
  };

  const onDown = (e: ReactPointerEvent) => {
    start.current = { x: e.clientX };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: ReactPointerEvent) => start.current && setDrag(e.clientX - start.current.x);
  const onUp = () => {
    if (!start.current) return;
    if (drag < -60) go(1);
    else if (drag > 60) go(-1);
    start.current = null;
    setDrag(0);
  };

  const current = list[index];
  const inBag = items.filter((h) => bag.saved.includes(h.id));
  const ready = inBag.filter((h) => bag.done.includes(h.id)).length;

  return createPortal(
    <div className="fixed inset-0 z-[160] text-white overflow-hidden" dir="rtl" role="dialog" aria-modal="true" aria-label="ماذا تأخذ معك في هذه الرحلة؟">
      <BackClose onClose={onClose} />
      <div className="absolute inset-0 bg-[#06131A]" />
      {current?.photo && <img loading="lazy" decoding="async" key={current.photo} src={current.photo} alt="" aria-hidden="true" className="absolute inset-0 w-full h-full object-cover scale-110 blur-3xl opacity-40 hl-fade" />}
      <div className="absolute inset-0 bg-gradient-to-b from-[#06131A]/70 via-[#06131A]/40 to-[#06131A]/90" />

      <div className="relative h-full flex flex-col max-w-6xl mx-auto px-4 sm:px-6">
        {/* Top: title, the bag, close */}
        <div className="pt-5 sm:pt-7 flex items-start gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-black text-teal-200">
              <Backpack className="w-3.5 h-3.5" aria-hidden="true" /> حقيبة رحلتك
            </div>
            <h2 className="mt-1 text-2xl sm:text-4xl font-black tracking-tight">ماذا تأخذ معك؟</h2>
            <p className="mt-1 text-xs sm:text-sm text-white/65">ما تحمله قبل أن تخرج، وما تجرّبه في الطريق، وما تعود به. ضع ما يناسبك في حقيبتك.</p>
          </div>
          <div className="ms-auto flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="relative h-11 ps-3 pe-4 rounded-full bg-white text-[#0B1424] text-sm font-black inline-flex items-center gap-2 cursor-pointer shadow-lg hover:bg-teal-50 transition"
            >
              <span key={bump} className="relative grid place-items-center" style={bump ? { animation: "bag-bump .5s cubic-bezier(.3,1.6,.5,1)" } : undefined}>
                <Backpack className="w-5 h-5 text-[#0F766E]" aria-hidden="true" />
              </span>
              <span className="hidden sm:inline">حقيبتي</span>
              <span className="min-w-6 h-6 px-1.5 rounded-full bg-[#0F766E] text-white text-xs grid place-items-center tabular-nums">{inBag.length}</span>
            </button>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 grid place-items-center cursor-pointer transition">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* The three moments */}
        <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-1">
          <Chip active={phase === "all"} onClick={() => setPhase("all")} label={`الكل · ${items.length}`} />
          {PHASES.map((p) => {
            const n = items.filter((h) => phaseOf(h.category) === p.id).length;
            if (!n) return null;
            return <Chip key={p.id} active={phase === p.id} onClick={() => setPhase(p.id)} label={`${p.label}: ${p.sub} · ${n}`} icon={p.icon} />;
          })}
        </div>

        {/* The deck */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center select-none touch-pan-y" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          {list.map((h, i) => {
            const offset = i - index;
            if (Math.abs(offset) > 2) return null;
            const meta = HIGHLIGHT_CATEGORIES[h.category] ?? HIGHLIGHT_CATEGORIES["تجربة"];
            const isCurrent = offset === 0;
            const saved = bag.saved.includes(h.id);
            const x = -offset * 70 + (isCurrent ? drag / 4 : 0);
            return (
              <article
                key={h.id}
                aria-hidden={!isCurrent}
                onClick={() => !isCurrent && setIndex(i)}
                className={`absolute w-[min(86vw,380px)] sm:w-[400px] rounded-[28px] overflow-hidden bg-white text-[#0F172A] shadow-[0_30px_80px_-20px_rgba(0,0,0,.7)] hl-card ${isCurrent ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"}`}
                style={{
                  transform: `translateX(${x}%) scale(${isCurrent ? 1 : 0.86 - Math.abs(offset) * 0.04}) rotate(${isCurrent ? drag / 40 : -offset * 3}deg)`,
                  opacity: Math.abs(offset) > 1 ? 0 : 1,
                  pointerEvents: Math.abs(offset) > 1 ? "none" : undefined,
                  zIndex: 10 - Math.abs(offset),
                  filter: isCurrent ? "none" : "saturate(.55) brightness(.5)",
                }}
              >
                <div className="relative aspect-[4/3.3] overflow-hidden">
                  {h.photo ? (
                    <img loading="lazy" decoding="async" src={h.photo} alt={h.title} draggable={false} className={`w-full h-full object-cover ${isCurrent ? "hl-zoom" : ""}`} />
                  ) : (
                    <div className="w-full h-full grid place-items-center" style={{ background: `linear-gradient(135deg,${meta.from},${meta.to})` }}>
                      <meta.icon className="w-20 h-20 text-white/85" strokeWidth={1.4} aria-hidden="true" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/10" />
                  <span className="absolute top-3.5 start-3.5 inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/95 text-xs font-black shadow" style={{ color: meta.color }}>
                    <meta.icon className="w-4 h-4" aria-hidden="true" /> {meta.label}
                  </span>
                  <span className="absolute top-3.5 end-3.5 h-8 px-3 rounded-full bg-black/45 backdrop-blur text-white text-xs font-black grid place-items-center tabular-nums">
                    {String(i + 1).padStart(2, "0")} / {String(list.length).padStart(2, "0")}
                  </span>
                  {h.location && (
                    <span className="absolute bottom-3 start-3.5 inline-flex items-center gap-1 text-white text-sm font-bold drop-shadow">
                      <MapPin className="w-4 h-4" aria-hidden="true" /> {h.location}
                    </span>
                  )}
                </div>
                <div className="p-5 sm:p-6">
                  <h3 className="text-xl sm:text-2xl font-black leading-snug">{h.title}</h3>
                  {h.description && <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">{h.description}</p>}
                  <button
                    type="button"
                    tabIndex={isCurrent ? 0 : -1}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleSaved(h.id);
                    }}
                    onPointerDown={(e) => e.stopPropagation()}
                    aria-pressed={saved}
                    className={`mt-4 w-full h-11 rounded-2xl text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition active:scale-[.98] ${saved ? "bg-emerald-50 text-emerald-700 border border-emerald-200" : "text-white shadow-md"}`}
                    style={saved ? undefined : { background: `linear-gradient(120deg,${meta.from},${meta.to})` }}
                  >
                    {saved ? (
                      <>
                        <Check className="w-4 h-4" aria-hidden="true" /> في حقيبتك
                      </>
                    ) : (
                      <>
                        <Backpack className="w-4 h-4" aria-hidden="true" /> ضعها في حقيبتي
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="pb-6 sm:pb-8 flex items-center justify-center gap-4">
          <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="السابق" className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 disabled:opacity-30 grid place-items-center cursor-pointer transition">
            <ChevronRight className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-1.5">
            {list.map((h, i) => (
              <button key={h.id} type="button" onClick={() => setIndex(i)} aria-label={`العنصر ${i + 1}`} className={`h-2 rounded-full transition-all cursor-pointer ${i === index ? "w-7 bg-teal-300" : "w-2 bg-white/35 hover:bg-white/60"}`} />
            ))}
          </div>
          <button type="button" onClick={() => go(1)} disabled={index >= list.length - 1} aria-label="التالي" className="w-12 h-12 rounded-full bg-white text-[#0B1424] hover:bg-teal-50 disabled:opacity-30 grid place-items-center cursor-pointer transition">
            <ChevronLeft className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* «حقيبتي»: the checklist */}
      {bagOpen && (
        <div className="absolute inset-0 z-10 flex justify-start" onClick={() => setBagOpen(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-[2px]" />
          <aside onClick={(e) => e.stopPropagation()} className="relative h-full w-full sm:w-[420px] bg-white text-[#0F172A] flex flex-col shadow-2xl" style={{ animation: "bag-in .35s cubic-bezier(.2,.9,.3,1) both" }}>
            <div className="p-5 text-white" style={{ background: "linear-gradient(120deg,#0B1424,#0F766E)" }}>
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-white/15 grid place-items-center"><Backpack className="w-5 h-5" /></span>
                <div>
                  <h3 className="text-lg font-black">حقيبتي</h3>
                  <p className="text-xs text-white/70">{inBag.length ? `جهّزت ${ready} من ${inBag.length}` : "لم تضع شيئاً في حقيبتك بعد"}</p>
                </div>
                <button type="button" onClick={() => setBagOpen(false)} aria-label="إغلاق الحقيبة" className="ms-auto w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              {inBag.length > 0 && (
                <div className="mt-4 h-2 rounded-full bg-white/15 overflow-hidden">
                  <div className="h-full rounded-full bg-amber-300 transition-all duration-500" style={{ width: `${(ready / inBag.length) * 100}%` }} />
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {inBag.length === 0 ? (
                <div className="mt-10 text-center text-sm text-slate-500 px-6">
                  <Backpack className="w-12 h-12 mx-auto text-slate-300 mb-3" strokeWidth={1.4} />
                  اضغط «ضعها في حقيبتي» على أي بطاقة، وستجدها هنا قائمة تؤشّر عليها وأنت تجهّز رحلتك.
                </div>
              ) : (
                PHASES.map((p) => {
                  const rows = inBag.filter((h) => phaseOf(h.category) === p.id);
                  if (!rows.length) return null;
                  return (
                    <section key={p.id}>
                      <h4 className="text-xs font-black text-slate-500 flex items-center gap-1.5 mb-2"><p.icon className="w-4 h-4 text-[#0F766E]" /> {p.label}: {p.sub}</h4>
                      <ul className="space-y-2">
                        {rows.map((h) => {
                          const done = bag.done.includes(h.id);
                          const meta = HIGHLIGHT_CATEGORIES[h.category];
                          return (
                            <li key={h.id}>
                              <label className={`flex items-center gap-3 p-2.5 rounded-2xl border cursor-pointer transition ${done ? "bg-emerald-50/60 border-emerald-200" : "bg-white border-slate-200 hover:border-slate-300"}`}>
                                <input type="checkbox" checked={done} onChange={() => toggleDone(h.id)} className="sr-only" />
                                <span className={`w-6 h-6 rounded-lg border-2 grid place-items-center shrink-0 transition ${done ? "bg-emerald-500 border-emerald-500" : "border-slate-300"}`}>
                                  {done && <Check className="w-4 h-4 text-white" strokeWidth={3} />}
                                </span>
                                {h.photo ? <img loading="lazy" decoding="async" src={h.photo} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" /> : (
                                  <span className="w-11 h-11 rounded-xl grid place-items-center shrink-0 text-white" style={{ background: `linear-gradient(135deg,${meta.from},${meta.to})` }}><meta.icon className="w-5 h-5" /></span>
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className={`block text-sm font-black truncate ${done ? "line-through text-slate-400" : ""}`}>{h.title}</span>
                                  <span className="block text-[11px] font-bold truncate" style={{ color: meta.color }}>{meta.label}{h.location ? ` · ${h.location}` : ""}</span>
                                </span>
                                <button type="button" onClick={(e) => { e.preventDefault(); toggleSaved(h.id); }} aria-label={`إخراج ${h.title} من الحقيبة`} className="w-8 h-8 rounded-lg grid place-items-center text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0">
                                  <X className="w-4 h-4" />
                                </button>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  );
                })
              )}
            </div>
            {inBag.length > 0 && ready === inBag.length && (
              <div className="p-4 border-t bg-emerald-50 text-emerald-800 text-sm font-black text-center">حقيبتك جاهزة، رحلة سعيدة!</div>
            )}
            {inBag.length > 0 && (
              <div className="p-4 border-t text-center">
                {signedIn ? (
                  <Link to="/dashboard/tourist" search={{ tab: "bag" } as never} className="w-full h-11 rounded-2xl bg-[#0F766E] hover:bg-[#115E59] text-white text-sm font-black inline-flex items-center justify-center gap-2 transition">
                    <Backpack className="w-4 h-4" aria-hidden="true" /> افتح حقيبتي في حسابي
                  </Link>
                ) : (
                  <p className="text-xs text-slate-500 leading-relaxed">حقيبتك محفوظة في هذا المتصفح فقط. سجّل الدخول كسائح لتجدها في حسابك وفي التطبيق.</p>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>,
    document.body,
  );
}

function Chip({ active, onClick, label, icon: Icon }: { active: boolean; onClick: () => void; label: string; icon?: LucideIcon }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 h-9 px-3.5 rounded-full text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition ${active ? "bg-white text-[#0B1424] border-white" : "bg-white/5 text-white/80 border-white/15 hover:bg-white/15"}`}
    >
      {Icon && <Icon className={`w-3.5 h-3.5 ${active ? "text-[#0F766E]" : ""}`} aria-hidden="true" />}
      {label}
    </button>
  );
}
