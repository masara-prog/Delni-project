import { BackClose } from "@/components/BackClose";
import { useEffect, useMemo, useState } from "react";
import { platformNotify } from "@/components/PlatformAlert";
import {
  BadgePercent,
  CalendarDays,
  Check,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  MapPin,
  Megaphone,
  Pause,
  Phone,
  Play,
  Plus,
  Search,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { SectionCard } from "@/components/DashboardShell";
import { ChipFiltered, type ChipGroup } from "@/components/ChipFilters";
import { EventForm } from "@/components/EventForm";
import {
  apiEventOrders,
  apiGetEvents,
  apiReviewEvent,
  eventDates,
  eventPhotos,
  eventTime,
  eventTypeInfo,
  formatDay,
  money,
  type DelniEvent,
  type EventOrder,
} from "@/lib/events";

type Tab = "pending" | "published" | "closed";

const hiddenByAdvertiser = (e: DelniEvent) => e.organizer_status === "مقيّد" || e.organizer_status === "موقوف";
// Days until the ad's last day (0 = today), from the Tripoli date
const daysLeft = (e: DelniEvent) => {
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Tripoli" }));
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, d] = String(e.end_date).slice(0, 10).split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - t) / 86_400_000);
};
const EVENT_CHIPS: ChipGroup<DelniEvent>[] = [
  { key: "type", label: "النوع", of: (e) => e.event_type },
  { key: "city", label: "المدينة", of: (e) => e.city },
  { key: "org", label: "الجهة", of: (e) => e.organizer_name },
  {
    key: "time",
    label: "المدة",
    of: (e) => (e.ended ? "منتهٍ" : daysLeft(e) <= 3 ? "ينتهي خلال 3 أيام" : "سارٍ"),
    known: ["ينتهي خلال 3 أيام", "سارٍ", "منتهٍ"],
  },
  { key: "home", label: "الظهور", of: (e) => (hiddenByAdvertiser(e) ? "مخفي (المعلن مقيّد)" : e.status === "منشور" && !e.show_on_home ? "مخفي من الرئيسية" : e.status === "منشور" ? "ظاهر" : ""), known: ["ظاهر", "مخفي من الرئيسية", "مخفي (المعلن مقيّد)"] },
];

const statusTone: Record<string, string> = {
  "بانتظار المراجعة": "bg-amber-100 text-amber-900",
  منشور: "bg-emerald-100 text-emerald-800",
  مرفوض: "bg-rose-100 text-rose-800",
  موقوف: "bg-slate-200 text-slate-700",
};

/**
 * The admin's events section: requests waiting for review first, then published events (sales, check-in link,
 * suspend / resume, home page on or off), then rejected, suspended and ended ones.
 */
export function AdminEventsSection({ onPendingCount }: { onPendingCount?: (n: number) => void }) {
  const [events, setEvents] = useState<DelniEvent[] | null>(null);
  const [tab, setTab] = useState<Tab>("pending");
  const [open, setOpen] = useState<DelniEvent | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState("");

  const load = () =>
    apiGetEvents(true).then((list) => {
      setEvents(list ?? []);
      onPendingCount?.((list ?? []).filter((e) => e.status === "بانتظار المراجعة").length);
      // «&event=<id>» from a clicked notification: open that ad straight away
      const wanted = new URLSearchParams(window.location.search).get("event");
      const hit = wanted ? (list ?? []).find((e) => e.event_id === wanted) : undefined;
      if (hit) {
        setTab(hit.status === "بانتظار المراجعة" && !hit.ended ? "pending" : hit.status === "منشور" && !hit.ended ? "published" : "closed");
        setOpen(hit);
        const q = new URLSearchParams(window.location.search);
        q.delete("event");
        window.history.replaceState(null, "", `${window.location.pathname}?${q.toString()}`);
      }
    });
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useMemo(() => {
    const all = events ?? [];
    return {
      pending: all.filter((e) => e.status === "بانتظار المراجعة" && !e.ended),
      published: all.filter((e) => e.status === "منشور" && !e.ended),
      closed: all.filter((e) => e.status === "مرفوض" || e.status === "موقوف" || e.ended),
    };
  }, [events]);
  // Search by title, organiser, type, city and place; Arabic letter forms are matched loosely
  const fold = (v: string) => v.toLowerCase().replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
  const q = fold(query);
  const list = q ? groups[tab].filter((e) => fold(`${e.title} ${e.organizer_name ?? ""} ${e.event_type} ${e.city} ${e.venue_name} ${e.event_id}`).includes(q)) : groups[tab];

  const replace = (e: DelniEvent) => {
    setEvents((prev) => (prev ?? []).map((x) => (x.event_id === e.event_id ? { ...x, ...e } : x)));
    setOpen((o) => (o && o.event_id === e.event_id ? { ...o, ...e } : o));
  };

  return (
    <SectionCard
      title={
        <span className="inline-flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#00736F]" aria-hidden="true" />
          <span>العروض والفعاليات</span>
        </span>
      }
      action={
        <div className="flex flex-wrap gap-2">
          <a href="/events/request" target="_blank" rel="noreferrer" className="px-4 py-2 bg-[#F4F6F8] hover:bg-slate-200 rounded-xl text-xs font-black transition">
            نموذج الطلب للجهات
          </a>
          <button type="button" onClick={() => setAdding(true)} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black cursor-pointer transition">
            <Plus className="w-4 h-4" aria-hidden="true" /> إضافة عرض
          </button>
        </div>
      }
    >
      <div className="space-y-4 text-right">
        {notice && (
          <div role="status" className="p-3 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4" aria-hidden="true" />{notice}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="إغلاق" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
          </div>
        )}
        <div className="flex flex-wrap gap-2" role="tablist">
          {([
            ["pending", "بانتظار المراجعة"],
            ["published", "منشورة"],
            ["closed", "مرفوضة وموقوفة ومنتهية"],
          ] as [Tab, string][]).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
              className={`h-9 px-4 rounded-full text-xs font-black inline-flex items-center gap-2 cursor-pointer transition-colors ${tab === id ? "bg-[#00736F] text-white" : "bg-[#F4F6F8] text-slate-700 hover:bg-slate-200"}`}>
              {label}
              <span className={`text-[11px] px-1.5 rounded-full tabular-nums ${tab === id ? "bg-white/20" : "bg-white"}`}>{groups[id].length}</span>
            </button>
          ))}
        </div>

        {(events?.length ?? 0) > 0 && (
          <label className="relative block">
            <span className="sr-only">ابحث في العروض</span>
            <Search className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-3 text-slate-400 pointer-events-none" aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              onKeyDown={(ev) => { if (ev.key === "Escape") setQuery(""); }}
              placeholder="ابحث باسم العرض أو الجهة أو المدينة…"
              className="w-full h-10 pr-9 pl-9 rounded-xl border border-slate-200 bg-white text-xs font-bold outline-none transition focus:border-[#00736F] focus:ring-4 focus:ring-[#00736F]/10"
            />
            {query && (
              <button type="button" onClick={() => setQuery("")} aria-label="مسح البحث" className="absolute top-1/2 -translate-y-1/2 left-2 w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 grid place-items-center cursor-pointer">
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </label>
        )}

        {events === null ? (
          <div className="py-10 text-center text-sm text-slate-500 inline-flex w-full justify-center items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />جارٍ التحميل…</div>
        ) : list.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {q ? "لا توجد نتائج مطابقة للبحث في هذا القسم." : tab === "pending" ? "لا توجد طلبات جديدة. تصل الطلبات من نموذج «اطلب عرضاً لجهتك»." : "لا يوجد شيء هنا."}
          </div>
        ) : (
          <ChipFiltered key={tab} items={list} groups={EVENT_CHIPS}>{(chipped) => chipped.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">لا يوجد ما يطابق التصنيف المختار.</div>
          ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {chipped.map((e) => {
              const type = eventTypeInfo(e.event_type);
              return (
                <article key={e.event_id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                  <div className="relative h-32 bg-slate-100">
                    <img loading="lazy" decoding="async" src={e.cover_image} alt="" className="w-full h-full object-cover" />
                    <span className={`absolute top-2 start-2 text-[11px] font-black px-2 py-0.5 rounded-full ${e.ended ? "bg-slate-200 text-slate-700" : statusTone[e.status] ?? ""}`}>
                      {e.ended ? "انتهى" : e.status}
                    </span>
                    {hiddenByAdvertiser(e) ? (
                      <span className="absolute top-2 end-2 text-[11px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-white">مخفي · المعلن {e.organizer_status}</span>
                    ) : e.status === "منشور" && !e.show_on_home ? (
                      <span className="absolute top-2 end-2 text-[11px] font-black px-2 py-0.5 rounded-full bg-white/95">مخفي من الرئيسية</span>
                    ) : e.status === "منشور" && !e.ended && daysLeft(e) <= 3 ? (
                      <span className="absolute top-2 end-2 text-[11px] font-black px-2 py-0.5 rounded-full bg-rose-500 text-white animate-pulse">{daysLeft(e) === 0 ? "آخر يوم اليوم" : daysLeft(e) === 1 ? "ينتهي غداً" : daysLeft(e) === 2 ? "ينتهي بعد يومين" : `ينتهي بعد ${daysLeft(e)} أيام`}</span>
                    ) : null}
                  </div>
                  <div className="p-3.5 space-y-1.5 flex-1 flex flex-col">
                    <div className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1"><type.icon className="w-3.5 h-3.5" aria-hidden="true" />{e.event_type} · {e.organizer_name}</div>
                    <h4 className="font-black text-sm text-slate-900 leading-snug">{e.title}</h4>
                    <div className="text-[11px] text-slate-600 inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />{eventDates(e)}</div>
                    <div className="text-[11px] text-slate-600 inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" aria-hidden="true" />{e.venue_name} · {e.city}</div>
                    <div className="text-[11px] font-bold text-slate-700 inline-flex items-center gap-3 flex-wrap">
                      <span className="inline-flex items-center gap-1"><BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />{discountLabel(e)}</span>
                      {e.sells_tickets && <span className="inline-flex items-center gap-1"><Ticket className="w-3.5 h-3.5" aria-hidden="true" />{e.tickets_sold ?? 0} تذكرة</span>}
                    </div>
                    <button type="button" onClick={() => setOpen(e)} className="mt-auto w-full h-9 rounded-xl bg-[#F4F6F8] hover:bg-slate-200 text-slate-800 text-xs font-black cursor-pointer transition">
                      {e.status === "بانتظار المراجعة" ? "مراجعة الطلب" : "التفاصيل والإدارة"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          )}</ChipFiltered>
        )}
      </div>

      {adding && (
        <AddEventModal
          onClose={() => setAdding(false)}
          onAdded={(e, message) => {
            setEvents((prev) => [e, ...(prev ?? [])]);
            setAdding(false);
            setTab("published");
            platformNotify(message);
            setOpen(e);
          }}
        />
      )}
      {open && (
        <EventReviewModal
          event={open}
          onClose={() => setOpen(null)}
          onChanged={(e, message) => {
            replace(e);
            platformNotify(message);
            onPendingCount?.((events ?? []).map((x) => (x.event_id === e.event_id ? e : x)).filter((x) => x.status === "بانتظار المراجعة").length);
          }}
        />
      )}
    </SectionCard>
  );
}

/** The organiser's discount on each ticket, or free entry when the event sells no tickets */
function discountLabel(e: DelniEvent) {
  if (!e.sells_tickets) return "دخول مجاني بلا تذاكر";
  const d = e.discount_percentage ?? e.proposed_discount ?? 0;
  return d > 0 ? `خصم ${d}% على كل تذكرة` : "بدون خصم";
}

/** The admin adds an event with the organisers' form; it is published at once */
export function AddEventModal({ onClose, onAdded }: { onClose: () => void; onAdded: (e: DelniEvent, message: string) => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl">
      <BackClose onClose={onClose} />
      <div className="w-full max-w-3xl bg-[#F4F6F8] rounded-3xl overflow-hidden my-6 animate-dialog-in text-right" role="dialog" aria-modal="true" aria-label="إضافة عرض أو فعالية">
        <div className="relative overflow-hidden p-5 sm:p-6 text-white flex items-start justify-between gap-3" style={{ background: "linear-gradient(120deg,#1A0B2E,#4C1D95 45%,#9D174D 75%,#F97316)" }}>
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center"><Megaphone className="w-5 h-5" aria-hidden="true" /></span>
            <div>
              <h3 className="text-lg font-black">إضافة عرض أو فعالية</h3>
              <p className="text-xs text-white/70">يُنشر للسياح مباشرة في المنصة والتطبيق، دون انتظار المراجعة.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <EventForm admin onCancel={onClose} onDone={(message, _phone, e) => e && onAdded(e, message)} />
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex gap-3 py-1.5 border-b border-slate-100 last:border-0 text-sm">
      <span className="w-32 shrink-0 text-xs font-bold text-slate-500">{label}</span>
      <span className="font-bold text-slate-800 min-w-0 break-words">{value}</span>
    </div>
  );
}

function EventReviewModal({ event, onClose, onChanged }: { event: DelniEvent; onClose: () => void; onChanged: (e: DelniEvent, message: string) => void }) {
  const [photo, setPhoto] = useState(event.cover_image);
  const [home, setHome] = useState(event.show_on_home);
  const [notes, setNotes] = useState(event.admin_notes ?? "");
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<EventOrder[] | null>(null);
  const [copied, setCopied] = useState(false);
  const pending = event.status === "بانتظار المراجعة";
  const checkinLink = event.checkin_code ? `${window.location.origin}/events/checkin?key=${event.checkin_code}` : "";

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    if (event.sells_tickets && !pending) apiEventOrders(event.event_id).then(setOrders);
  }, [event.event_id, event.sells_tickets, pending]);

  const act = async (action: string, extra: Record<string, unknown> = {}) => {
    setError(null);
    setBusy(true);
    const r = await apiReviewEvent(event.event_id, { action, admin_notes: notes || null, ...extra });
    setBusy(false);
    if (r.success) {
      onChanged(r.data, r.message);
      if (action === "reject") onClose();
    } else setError(r.error);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(checkinLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl" onClick={onClose}>
      <BackClose onClose={onClose} />
      <div className="w-full max-w-3xl bg-[#F4F6F8] rounded-3xl overflow-hidden my-3 flex flex-col max-h-[calc(100dvh-1.5rem)] animate-dialog-in" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={event.title}>
        {/* The photo fills the whole header box */}
        <div className="relative shrink-0 h-[min(18rem,34dvh)] bg-slate-900 overflow-hidden">
          <img loading="lazy" decoding="async" src={photo} alt={event.title} className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/85 to-transparent" />
          <button type="button" onClick={onClose} aria-label="إغلاق" className="absolute top-3 end-3 w-9 h-9 rounded-full bg-white/90 grid place-items-center cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
          <div className="absolute bottom-3 inset-x-4 text-white">
            <div className="text-xs font-bold opacity-80">{event.event_type} · {event.status}</div>
            <h3 className="text-xl font-black">{event.title}</h3>
          </div>
        </div>

        <div className="p-4 sm:p-5 space-y-4 flex-1 min-h-0 overflow-y-auto">
          <section className="bg-white rounded-2xl p-4">
            <h4 className="font-black text-sm mb-2">الفعالية</h4>
            <Row label="الموعد" value={`${eventDates(event)}${eventTime(event) ? ` · ${eventTime(event)}` : ""}`} />
            <Row label="يوم الإغلاق" value={event.closed_day} />
            <Row label="المكان" value={`${event.venue_name} · ${event.city}`} />
            <Row label="الخريطة" value={event.google_maps_url ? <a href={event.google_maps_url} target="_blank" rel="noreferrer" className="text-[#00736F] underline">فتح الرابط</a> : undefined} />
            <Row label="الوصف" value={<span className="font-normal whitespace-pre-line">{event.description}</span>} />
            {eventPhotos(event).length > 1 && (
              <div className="flex gap-2 pt-2">
                {eventPhotos(event).map((p) => (
                  <button key={p} type="button" onClick={() => setPhoto(p)} aria-label="عرض الصورة في الأعلى" aria-pressed={p === photo}
                    className={`rounded-lg overflow-hidden cursor-pointer ring-2 transition ${p === photo ? "ring-[#00736F]" : "ring-transparent hover:ring-slate-300"}`}>
                    <img loading="lazy" decoding="async" src={p} alt="" className="w-20 h-14 object-cover" />
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-2xl p-4">
            <h4 className="font-black text-sm mb-2">الجهة المنظِّمة</h4>
            <Row label="الجهة" value={`${event.organizer_name} (${event.organizer_type})`} />
            <Row label="المسؤول" value={event.contact_person} />
            <Row label="الهاتف" value={<a href={`tel:${event.contact_phone}`} className="inline-flex items-center gap-1 text-[#00736F]" dir="ltr"><Phone className="w-3.5 h-3.5" aria-hidden="true" />{event.contact_phone}</a>} />
            <Row label="البريد" value={event.contact_email} />
            <Row label="الترخيص" value={event.license_number} />
          </section>

          {event.sells_tickets && (
            <section className="bg-white rounded-2xl p-4">
              <h4 className="font-black text-sm mb-2">التذاكر</h4>
              <ul className="space-y-1 text-sm">
                {event.ticket_types.map((t) => (
                  <li key={t.ticket_type_id} className="flex justify-between"><span className="font-bold">{t.name}</span><span className="text-slate-600">{money(t.price)} · {t.capacity_per_day} في اليوم</span></li>
                ))}
              </ul>
            </section>
          )}

          <section className="bg-white rounded-2xl p-4 space-y-3">
            <h4 className="font-black text-sm">الإعدادات</h4>
            <div className="flex items-center gap-3">
              <span className="text-xs font-black w-40">خصم رواد دلّني</span>
              <span className="h-10 px-3 rounded-xl bg-[#FFF4EC] text-[#B4541A] text-sm font-black inline-flex items-center gap-1.5">
                <BadgePercent className="w-4 h-4" aria-hidden="true" />{discountLabel(event)}
              </span>
              <span className="text-[11px] text-slate-500">تحدّده الجهة المنظِّمة في طلبها، ولا يُعدَّل هنا.</span>
            </div>
            <button type="button" aria-pressed={home} onClick={() => setHome(!home)} className={`h-9 px-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer ${home ? "bg-[#00736F] border-[#00736F] text-white" : "bg-white border-slate-200 text-slate-700"}`}>
              {home ? <Eye className="w-3.5 h-3.5" aria-hidden="true" /> : <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />}
              {home ? "يظهر في الصفحة الرئيسية" : "لا يظهر في الصفحة الرئيسية"}
            </button>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="ملاحظات للإدارة (لا تظهر للزوار)" maxLength={500} className="w-full h-16 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
          </section>

          {event.status === "منشور" && event.sells_tickets && checkinLink && (
            <section className="bg-white rounded-2xl p-4 space-y-2">
              <h4 className="font-black text-sm">رابط تأكيد الدخول للجهة</h4>
              <p className="text-xs text-slate-600">رابط خاص بهذه الفعالية تُرسله لموظفي الجهة المنظِّمة عند باب المكان (دون حساب في المنصة). يكتبون فيه رمز تذكرة السائح، فيتأكدون أنها صحيحة، ويسجّلون دخوله واستلام المبلغ نقداً حتى لا تُستعمل التذكرة مرتين.</p>
              <div className="flex gap-2">
                <input readOnly value={checkinLink} dir="ltr" className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#F4F6F8] text-xs font-mono" onFocus={(e) => e.currentTarget.select()} />
                <button type="button" onClick={copy} className="h-10 px-3 rounded-xl bg-[#00736F] text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer">
                  {copied ? <Check className="w-4 h-4" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}{copied ? "نُسخ" : "نسخ"}
                </button>
              </div>
            </section>
          )}

          {orders && (
            <section className="bg-white rounded-2xl p-4">
              <h4 className="font-black text-sm mb-2 inline-flex items-center gap-1.5"><Users className="w-4 h-4" aria-hidden="true" />الحجوزات ({orders.filter((o) => o.order_status === "مؤكدة").length})</h4>
              {orders.length === 0 ? <p className="text-xs text-slate-500">لا حجوزات بعد.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="text-slate-500"><th className="text-right py-1">الرمز</th><th className="text-right">السائح</th><th className="text-right">اليوم</th><th className="text-right">التذاكر</th><th className="text-right">المبلغ</th><th className="text-right">الحالة</th></tr></thead>
                    <tbody>
                      {orders.map((o) => (
                        <tr key={o.order_id} className="border-t border-slate-100">
                          <td className="py-1.5 font-mono" dir="ltr">{o.order_id}</td>
                          <td>{o.tourist_name}</td>
                          <td>{formatDay(o.visit_date)}</td>
                          <td>{o.tickets_count}</td>
                          <td>{money(o.total_price)}</td>
                          <td>{o.order_status !== "مؤكدة" ? "ملغاة" : o.checked_in_at ? "دخل" : "لم يدخل"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {rejecting && (
            <section className="bg-white rounded-2xl p-4 space-y-2">
              <h4 className="font-black text-sm">سبب الرفض</h4>
              <textarea autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="مثال: الصور غير واضحة، أو التاريخ يتعارض مع…" maxLength={500} className="w-full h-20 px-3 py-2 rounded-xl border border-slate-200 text-sm" />
              <p className="text-[11px] text-slate-500">أبلغ الجهة بالسبب على رقم هاتفها؛ لا يملك المنظم حساباً في المنصة.</p>
            </section>
          )}
          {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold">{error}</div>}
        </div>

        <div className="shrink-0 p-4 bg-white border-t border-slate-200 flex flex-wrap gap-2 justify-end">
          {pending && !rejecting && (
            <>
              <button type="button" onClick={() => setRejecting(true)} className="h-11 px-5 rounded-xl bg-rose-50 text-rose-700 text-sm font-black cursor-pointer">رفض</button>
              <button type="button" disabled={busy} onClick={() => act("approve", { show_on_home: home })} className="h-11 px-6 rounded-xl bg-[#00736F] text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">
                {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}موافقة ونشر
              </button>
            </>
          )}
          {pending && rejecting && (
            <>
              <button type="button" onClick={() => setRejecting(false)} className="h-11 px-5 rounded-xl bg-[#F4F6F8] text-sm font-black cursor-pointer">تراجع</button>
              <button type="button" disabled={busy || reason.trim().length < 5} onClick={() => act("reject", { rejection_reason: reason })} className="h-11 px-6 rounded-xl bg-rose-600 text-white text-sm font-black cursor-pointer disabled:opacity-50">تأكيد الرفض</button>
            </>
          )}
          {!pending && (
            <>
              {event.status === "منشور" && (
                <button type="button" disabled={busy} onClick={() => act("suspend")} className="h-11 px-5 rounded-xl bg-[#F4F6F8] text-slate-700 text-sm font-black inline-flex items-center gap-1.5 cursor-pointer"><Pause className="w-4 h-4" aria-hidden="true" />إيقاف</button>
              )}
              {event.status === "موقوف" && (
                <button type="button" disabled={busy} onClick={() => act("resume")} className="h-11 px-5 rounded-xl bg-[#F4F6F8] text-slate-700 text-sm font-black inline-flex items-center gap-1.5 cursor-pointer"><Play className="w-4 h-4" aria-hidden="true" />إعادة النشر</button>
              )}
              {event.status !== "مرفوض" && (
                <button type="button" disabled={busy} onClick={() => act("update", { show_on_home: home })} className="h-11 px-6 rounded-xl bg-[#00736F] text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">
                  {busy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}حفظ الإعدادات
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
