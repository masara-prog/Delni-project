import { BackClose } from "@/components/BackClose";
import { forwardRef, useEffect, useMemo, useRef, useState } from "react";
import { ExperiencesButton } from "@/components/TouristExperiences";
import { DiscountPassButton } from "@/components/DiscountPass";
import { Link } from "@tanstack/react-router";
import {
  BadgePercent,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  Loader2,
  MapPin,
  Minus,
  Phone,
  Plus,
  Printer,
  Ticket,
  X,
} from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { getStoredSession } from "@/lib/api";
import { ETicket, printTicket } from "@/components/ETicket";
import {
  apiBookEventTickets,
  apiEventAvailability,
  eventDates,
  eventPhotos,
  eventTime,
  eventTypeInfo,
  formatDay,
  libyaToday,
  money,
  type DelniEvent,
  type EventOrder,
  type TicketType,
} from "@/lib/events";

const ticketUnit = (n: number) => (n === 1 ? "تذكرة" : n === 2 ? "تذكرتان" : n <= 10 ? "تذاكر" : "تذكرة");

/** The printable ticket of an event order (same design as the trip tickets). */
export const EventTicket = forwardRef<HTMLDivElement, { order: EventOrder; actions?: React.ReactNode; withChips?: boolean }>(function EventTicket(
  { order, actions, withChips },
  ref,
) {
  const cancelled = order.order_status !== "مؤكدة";
  const entered = !!order.checked_in_at;
  const visitPassed = order.visit_date < libyaToday();
  return (
    <ETicket
      ref={ref}
      code={order.order_id}
      tripName={order.event_title}
      kindLabel="تذكرة فعالية"
      status={cancelled ? "cancelled" : entered || visitPassed ? "completed" : "confirmed"}
      statusLabel={cancelled ? "ملغاة" : entered ? "تم الدخول" : visitPassed ? "انتهى موعدها" : "مؤكدة"}
      passenger={order.tourist_name}
      facts={[
        { icon: "calendar", label: "يوم الزيارة", value: formatDay(order.visit_date) },
        { icon: "pin", label: "المكان", value: order.venue_name, sub: order.city },
        { icon: "ticket", label: "التذاكر", value: order.items.map((i) => `${i.quantity} ${i.name}`).join(" · ") },
        ...(order.opening_time ? [{ icon: "clock" as const, label: "الوقت", value: eventTime(order) }] : []),
      ]}
      seats={order.tickets_count}
      countLabel={{ title: "عدد التذاكر", unit: ticketUnit }}
      codeHint="اعرض هذا الرمز على موظف البوابة لتأكيد دخولك."
      total={money(order.total_price)}
      chips={withChips ? [{ label: order.payment_status === "paid" ? "المبلغ مستلم" : "لم يُستلم المبلغ", on: order.payment_status === "paid" }, { label: entered ? "تم الدخول" : "لم يدخل بعد", on: entered }] : undefined}
      note={
        order.discount_percentage > 0
          ? `يشمل خصم ${order.discount_percentage}% لرواد دلّني (السعر قبل الخصم ${money(order.total_before_discount)}). الدفع نقداً عند الدخول.`
          : "الدفع نقداً عند الدخول. اعرض رمز التذكرة عند البوابة."
      }
      actions={actions}
    />
  );
});

export function EventDetailsModal({ event, onClose }: { event: DelniEvent | null; onClose: () => void }) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [photo, setPhoto] = useState(0);
  const today = libyaToday();
  const firstDay = event ? (event.start_date > today ? event.start_date : today) : today;
  const [date, setDate] = useState(firstDay);
  const [types, setTypes] = useState<TicketType[] | null>(null);
  const [dateError, setDateError] = useState<string | null>(null);
  const [qty, setQty] = useState<Record<number, number>>({});
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<EventOrder | null>(null);
  const ticketRef = useRef<HTMLDivElement>(null);
  const session = getStoredSession();
  const isTourist = session.role === "tourist" && !!session.token;

  useEffect(() => {
    setPhoto(0);
    setQty({});
    setOrder(null);
    setError(null);
    setDate(firstDay);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event?.event_id]);

  // Tickets left for the chosen day
  useEffect(() => {
    if (!event?.sells_tickets) return;
    let alive = true;
    setTypes(null);
    setDateError(null);
    apiEventAvailability(event.event_id, date).then((r) => {
      if (!alive) return;
      if (r.success) setTypes(r.data.types);
      else {
        setTypes([]);
        setDateError(r.error);
      }
    });
    return () => {
      alive = false;
    };
  }, [event?.event_id, event?.sells_tickets, date]);

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [event, onClose]);

  const photos = event ? eventPhotos(event) : [];
  const count = Object.values(qty).reduce((a, b) => a + b, 0);
  const before = useMemo(() => (types ?? []).reduce((sum, t) => sum + t.price * (qty[t.ticket_type_id] ?? 0), 0), [types, qty]);
  if (!event) return null;
  const discount = event.discount_percentage ?? 0;
  const after = Math.round(before * (1 - discount / 100) * 100) / 100;
  const type = eventTypeInfo(event.event_type);
  const mapLink = event.google_maps_url && /^https?:\/\//i.test(event.google_maps_url)
    ? event.google_maps_url
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${event.venue_name} ${event.city}`)}`;
  const change = (t: TicketType, d: number) =>
    setQty((q) => {
      const n = Math.max(0, Math.min((q[t.ticket_type_id] ?? 0) + d, t.remaining ?? 10));
      return count + (n - (q[t.ticket_type_id] ?? 0)) > 10 ? q : { ...q, [t.ticket_type_id]: n };
    });

  const book = async () => {
    setError(null);
    setBooking(true);
    const r = await apiBookEventTickets(event.event_id, date, Object.entries(qty).map(([id, quantity]) => ({ ticket_type_id: Number(id), quantity })));
    setBooking(false);
    if (r.success) setOrder(r.data);
    else setError(r.error);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center sm:p-4 bg-[#0B1424]/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
      dir={dir}
      role="dialog"
      aria-modal="true"
      aria-label={event.title}
    >
        <BackClose onClose={onClose} />
      <div
        className="relative w-full sm:max-w-4xl max-h-[94vh] sm:max-h-[90vh] overflow-y-auto overflow-x-hidden bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_30px_80px_-30px_rgba(0,0,0,0.6)] animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-56 sm:h-72 bg-slate-900 overflow-hidden">
          {photos.map((src, i) => (
            <img loading="lazy" decoding="async" key={src + i} src={src} alt={i === photo ? event.title : ""} className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${i === photo ? "opacity-100" : "opacity-0"}`} />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30 pointer-events-none" />
          <button type="button" onClick={onClose} aria-label={isAr ? "إغلاق" : "Close"} className="absolute top-3 end-3 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-slate-800 grid place-items-center shadow-md cursor-pointer">
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
          {photos.length > 1 && (
            <>
              <button type="button" onClick={() => setPhoto((p) => (p - 1 + photos.length) % photos.length)} aria-label={isAr ? "الصورة السابقة" : "Previous photo"} className="absolute top-1/2 -translate-y-1/2 right-3 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white grid place-items-center cursor-pointer">
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
              <button type="button" onClick={() => setPhoto((p) => (p + 1) % photos.length)} aria-label={isAr ? "الصورة التالية" : "Next photo"} className="absolute top-1/2 -translate-y-1/2 left-3 w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 text-white grid place-items-center cursor-pointer">
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            </>
          )}
          <div className="absolute bottom-0 inset-x-0 p-4 sm:p-6 text-white">
            <div className="flex flex-wrap gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black px-3 py-1 rounded-full bg-white/95 text-slate-800">
                <type.icon className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
                {isAr ? type.ar : type.en}
              </span>
              {discount > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-black px-3 py-1 rounded-full bg-[#D96B27]">
                  <BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />
                  {isAr ? `خصم ${discount}% لرواد دلّني` : `${discount}% off for Delni users`}
                </span>
              )}
            </div>
            <h2 className="text-2xl sm:text-4xl font-black leading-tight drop-shadow">{event.title}</h2>
            <p className="mt-1 text-sm text-white/90">{isAr ? `تنظيم: ${event.organizer_name}` : `By ${event.organizer_name}`}</p>
          </div>
        </div>

        {order ? (
          <div className="p-4 sm:p-6 bg-[#F3ECE1] space-y-3">
            <div className="text-sm font-black text-emerald-800 text-center">{isAr ? "تم الحجز. احتفظ بالتذكرة واعرضها عند الدخول." : "Booked. Show this ticket at the entrance."}</div>
            <div className="max-w-xl mx-auto">
              <EventTicket
                ref={ticketRef}
                order={order}
                actions={
                  <>
                    <button type="button" onClick={() => printTicket(ticketRef.current, "تذكرة فعالية - دلّني")} className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-sm font-black text-[#0F172A] ring-1 ring-[#E8E2D6]">
                      <Printer className="w-4 h-4" aria-hidden="true" /> {isAr ? "طباعة التذكرة" : "Print"}
                    </button>
                    <Link to="/dashboard/tourist" search={{ tab: "event_tickets" } as never} className="h-11 inline-flex items-center rounded-full bg-[#00736F] px-5 text-sm font-black text-white">
                      {isAr ? "تذاكري" : "My tickets"}
                    </Link>
                  </>
                }
              />
            </div>
          </div>
        ) : (
        <div className="p-4 sm:p-6 grid lg:grid-cols-[1fr_340px] gap-6">
          <div className="space-y-5 min-w-0">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { icon: CalendarDays, label: isAr ? "الموعد" : "Dates", value: eventDates(event, isAr) },
                { icon: Clock3, label: isAr ? "الوقت" : "Time", value: eventTime(event, isAr) || (isAr ? "حسب البرنامج" : "See programme") },
                { icon: MapPin, label: isAr ? "المكان" : "Venue", value: `${event.venue_name} · ${event.city}` },
              ].map((f, i) => (
                <div key={f.label} className={`rounded-2xl bg-[#F4F6F8] p-3.5 ${i === 2 ? "col-span-2 sm:col-span-1" : ""}`}>
                  <f.icon className="w-5 h-5 text-[#00736F]" aria-hidden="true" />
                  <div className="mt-2 text-[11px] font-bold text-slate-500">{f.label}</div>
                  <div className="text-sm font-black text-[#0F172A] leading-snug">{f.value}</div>
                </div>
              ))}
            </div>
            {event.closed_day && <p className="-mt-2 text-xs font-bold text-slate-600">{isAr ? `مغلق يوم ${event.closed_day}.` : `Closed on ${event.closed_day}.`}</p>}
            <section>
              <h3 className="text-base font-black text-[#0F172A] mb-1.5">{isAr ? "عن الفعالية" : "About"}</h3>
              <p className="text-[15px] leading-relaxed text-slate-700 whitespace-pre-line">{event.description}</p>
            </section>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <a href={mapLink} target="_blank" rel="noreferrer" className="w-full sm:w-auto sm:flex-1 shrink-0 h-11 rounded-full bg-[#F4F6F8] hover:bg-slate-200 text-[#0F172A] font-black text-sm inline-flex items-center justify-center gap-2 transition-colors">
                <MapPin className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
                {isAr ? "الموقع على الخريطة" : "View on map"}
                <ExternalLink className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
              </a>
              <a href={`tel:${event.contact_phone}`} className="w-full sm:w-52 shrink-0 h-11 rounded-full bg-[#F4F6F8] hover:bg-slate-200 text-[#0F172A] font-black text-sm inline-flex items-center justify-center gap-2 transition-colors">
                <Phone className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
                <span dir="ltr">{event.contact_phone}</span>
              </a>
            </div>
          </div>

          {/* Tickets */}
          <aside className="rounded-3xl border border-slate-200 p-4 sm:p-5 h-fit lg:sticky lg:top-4 space-y-4">
            <ExperiencesButton type="event" id={event.event_id} title={event.title} />
            {!event.sells_tickets ? (
              <div className="space-y-2">
                <Building2 className="w-6 h-6 text-[#00736F]" aria-hidden="true" />
                <h3 className="font-black text-[#0F172A]">{isAr ? "الحضور" : "Attending"}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isAr
                    ? `لا تُباع تذاكر هذه الفعالية عبر دلّني. للاستفسار اتصل بالجهة المنظمة${discount > 0 ? `، واعرض بطاقة خصم دلّني عند الدخول للحصول على خصم ${discount}%` : ""}.`
                    : `Tickets are not sold through Delni. Call the organiser${discount > 0 ? ` and show your Delni pass for ${discount}% off` : ""}.`}
                </p>
                <DiscountPassButton kind="event" id={event.event_id} discount={discount} />
              </div>
            ) : (
              <>
                <div className="flex items-center gap-2">
                  <Ticket className="w-5 h-5 text-[#D96B27]" aria-hidden="true" />
                  <h3 className="font-black text-[#0F172A]">{isAr ? "احجز تذكرتك" : "Book tickets"}</h3>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-black text-slate-700">{isAr ? "يوم الزيارة" : "Visit date"}</span>
                  <input
                    type="date"
                    value={date}
                    min={firstDay}
                    max={event.end_date}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setQty({});
                    }}
                    className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-bold outline-none focus:border-[#00736F]"
                  />
                </label>
                {dateError && <p role="alert" className="text-xs font-bold text-rose-700">{dateError}</p>}
                {types === null ? (
                  <p className="text-xs text-slate-500 inline-flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />{isAr ? "نتحقق من التذاكر المتاحة…" : "Checking availability…"}</p>
                ) : (
                  <ul className="space-y-2">
                    {types.map((t) => {
                      const n = qty[t.ticket_type_id] ?? 0;
                      const out = (t.remaining ?? 0) === 0;
                      return (
                        <li key={t.ticket_type_id} className="flex items-center gap-3 rounded-2xl bg-[#F4F6F8] p-3">
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-black text-[#0F172A]">{t.name}</div>
                            <div className="text-xs font-bold text-slate-500">
                              {money(t.price)} · {out ? (isAr ? "نفدت" : "Sold out") : isAr ? `بقي ${t.remaining}` : `${t.remaining} left`}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button type="button" onClick={() => change(t, -1)} disabled={n === 0} aria-label={isAr ? `إنقاص ${t.name}` : `Fewer ${t.name}`} className="w-8 h-8 rounded-full bg-white grid place-items-center disabled:opacity-40 cursor-pointer">
                              <Minus className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <span className="w-6 text-center text-sm font-black tabular-nums" aria-live="polite">{n}</span>
                            <button type="button" onClick={() => change(t, 1)} disabled={out || n >= (t.remaining ?? 0) || count >= 10} aria-label={isAr ? `زيادة ${t.name}` : `More ${t.name}`} className="w-8 h-8 rounded-full bg-[#00736F] text-white grid place-items-center disabled:opacity-40 cursor-pointer">
                              <Plus className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <div className="rounded-2xl bg-[#FAF8F5] p-3 space-y-1 text-sm">
                  {discount > 0 && before > 0 && (
                    <div className="flex justify-between text-slate-500 font-bold">
                      <span>{isAr ? "قبل الخصم" : "Before discount"}</span>
                      <span className="line-through">{money(before)}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-black text-[#0F172A]">
                    <span>{isAr ? "الإجمالي" : "Total"}</span>
                    <span className="text-[#00736F]">{money(after)}</span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">{isAr ? "الدفع نقداً عند الدخول." : "Pay in cash at the entrance."}</div>
                </div>
                {error && <p role="alert" className="text-xs font-bold text-rose-700">{error}</p>}
                {isTourist ? (
                  <button type="button" onClick={book} disabled={count === 0 || booking || !!dateError} className="press w-full h-12 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] disabled:opacity-50 text-white font-black text-sm inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                    {booking && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    {count === 0 ? (isAr ? "اختر عدد التذاكر" : "Choose tickets") : isAr ? `احجز ${count} ${ticketUnit(count)}` : `Book ${count} ticket${count === 1 ? "" : "s"}`}
                  </button>
                ) : (
                  <Link to="/auth/login" className="w-full h-12 rounded-full bg-[#00736F] text-white font-black text-sm inline-flex items-center justify-center">
                    {isAr ? "سجّل الدخول كسائح لتحجز" : "Sign in as a tourist to book"}
                  </Link>
                )}
              </>
            )}
          </aside>
        </div>
        )}
      </div>
    </div>
  );
}
