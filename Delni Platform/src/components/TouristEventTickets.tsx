import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Loader2, Megaphone, Printer, Ticket } from "lucide-react";
import { platformConfirm } from "@/components/PlatformAlert";
import { SectionCard } from "@/components/DashboardShell";
import { EventTicket } from "@/components/EventDetailsModal";
import { printTicket } from "@/components/ETicket";
import { apiCancelEventTicket, apiMyEventTickets, formatDay, libyaToday, money, type EventOrder } from "@/lib/events";

/** The tourist's event tickets: upcoming first, each one openable as the printable ticket, cancellable before use. */
export function TouristEventTickets({ onCount }: { onCount?: (n: number) => void }) {
  const [orders, setOrders] = useState<EventOrder[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const ticketRef = useRef<HTMLDivElement>(null);
  const today = libyaToday();

  useEffect(() => {
    apiMyEventTickets().then((list) => {
      setOrders(list ?? []);
      onCount?.((list ?? []).filter((o) => o.order_status === "مؤكدة" && o.visit_date >= today && !o.checked_in_at).length);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const cancel = async (o: EventOrder) => {
    if (!(await platformConfirm(`إلغاء ${o.tickets_count === 1 ? "تذكرة" : "تذاكر"} ${o.event_title} ليوم ${formatDay(o.visit_date)}؟`))) return;
    const r = await apiCancelEventTicket(o.order_id);
    if (r.success) {
      setOrders((list) => (list ?? []).map((x) => (x.order_id === o.order_id ? { ...x, ...r.data } : x)));
      setMessage("أُلغيت التذكرة.");
    } else setMessage(r.error);
  };

  const upcoming = (orders ?? []).filter((o) => o.order_status === "مؤكدة" && o.visit_date >= today && !o.checked_in_at);
  const past = (orders ?? []).filter((o) => !upcoming.includes(o));

  const card = (o: EventOrder) => (
    <li key={o.order_id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
      <button type="button" onClick={() => setOpen(open === o.order_id ? null : o.order_id)} aria-expanded={open === o.order_id} className="w-full flex items-center gap-3 p-3 text-right cursor-pointer hover:bg-slate-50">
        <img loading="lazy" decoding="async" src={o.cover_image} alt="" className="w-16 h-16 rounded-xl object-cover bg-slate-100 shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block font-black text-sm text-slate-900 truncate">{o.event_title}</span>
          <span className="block text-xs text-slate-600">{formatDay(o.visit_date)} · {o.venue_name}</span>
          <span className="block text-xs font-bold text-slate-500">{o.tickets_count} {o.tickets_count === 1 ? "تذكرة" : "تذاكر"} · {money(o.total_price)}</span>
        </span>
        <span className={`shrink-0 text-[11px] font-black px-2 py-1 rounded-full ${o.order_status !== "مؤكدة" ? "bg-rose-50 text-rose-700" : o.checked_in_at ? "bg-teal-50 text-teal-800" : o.visit_date < today ? "bg-slate-100 text-slate-600" : "bg-emerald-50 text-emerald-700"}`}>
          {o.order_status !== "مؤكدة" ? "ملغاة" : o.checked_in_at ? "تم الدخول" : o.visit_date < today ? "انتهى موعدها" : "مؤكدة"}
        </span>
      </button>
      {open === o.order_id && (
        <div className="p-3 sm:p-5 bg-[#F3ECE1]">
          <EventTicket
            ref={ticketRef}
            order={o}
            actions={
              <>
                <button type="button" onClick={() => printTicket(ticketRef.current, `تذكرة ${o.order_id}`)} className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-sm font-black text-[#0F172A] ring-1 ring-[#E8E2D6]">
                  <Printer className="w-4 h-4" aria-hidden="true" /> طباعة التذكرة
                </button>
                {upcoming.includes(o) && (
                  <button type="button" onClick={() => cancel(o)} className="h-11 cursor-pointer rounded-full px-5 text-sm font-black text-rose-700 hover:bg-white/70">
                    إلغاء التذكرة
                  </button>
                )}
              </>
            }
          />
        </div>
      )}
    </li>
  );

  return (
    <SectionCard
      title={<span className="inline-flex items-center gap-2"><Ticket className="w-5 h-5 text-[#D96B27]" aria-hidden="true" /><span>تذاكر الفعاليات</span></span>}
      action={<Link to="/events" className="px-4 py-2 bg-[#00736F] text-white rounded-xl text-xs font-black">تصفّح الفعاليات</Link>}
    >
      <div className="space-y-4 text-right">
        {message && <div role="status" className="p-3 rounded-xl bg-teal-50 text-teal-900 text-xs font-bold">{message}</div>}
        {orders === null ? (
          <div className="py-10 text-center text-slate-500"><Loader2 className="w-5 h-5 animate-spin mx-auto" aria-hidden="true" /></div>
        ) : orders.length === 0 ? (
          <div className="py-10 text-center space-y-3">
            <Megaphone className="w-10 h-10 mx-auto text-slate-300" aria-hidden="true" />
            <p className="text-sm text-slate-600">لم تحجز تذاكر فعاليات بعد. تجد المعارض والمهرجانات والحفلات في صفحة الفعاليات.</p>
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-black text-slate-500">القادمة</h4>
                <ul className="space-y-2">{upcoming.map(card)}</ul>
              </div>
            )}
            {past.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-black text-slate-500">السابقة والملغاة</h4>
                <ul className="space-y-2">{past.map(card)}</ul>
              </div>
            )}
            <p className="text-[11px] text-slate-500">الدفع نقداً عند الدخول. اعرض رمز التذكرة على موظف البوابة.</p>
          </>
        )}
      </div>
    </SectionCard>
  );
}
