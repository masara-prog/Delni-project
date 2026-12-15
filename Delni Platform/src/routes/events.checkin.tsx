import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, ScanLine, Search, ShieldAlert, Ticket } from "lucide-react";
import { Logo } from "@/components/Logo";
import { EventTicket } from "@/components/EventDetailsModal";
import { apiCheckinEvent, apiCheckinEventTicket, apiFindEventTicket, formatDay, type EventOrder } from "@/lib/events";

/**
 * The venue's entry desk, opened from the private link the admin sends the organiser (?key=…).
 * Staff type the ticket code, check it, then confirm cash received and entry in one step.
 */
export const Route = createFileRoute("/events/checkin")({
  head: () => ({ meta: [{ title: "تأكيد دخول الزوار | دلّني" }, { name: "robots", content: "noindex" }] }),
  component: CheckinPage,
});

type Summary = { title: string; venue_name: string; city: string; today: string; tickets_today: number; entered_today: number };

function CheckinPage() {
  const key = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("key") ?? "" : "";
  const [summary, setSummary] = useState<Summary | null>(null);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [order, setOrder] = useState<EventOrder | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadSummary = () =>
    apiCheckinEvent(key).then((r) => (r.success ? setSummary(r.data) : setLinkError("هذا الرابط غير صحيح. اطلب الرابط الصحيح من إدارة دلّني.")));
  useEffect(() => {
    if (!key) setLinkError("افتح هذه الصفحة من الرابط الذي أرسلته إدارة دلّني.");
    else loadSummary();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const find = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return;
    setBusy(true);
    setMessage(null);
    const r = await apiFindEventTicket(c, key);
    setBusy(false);
    if (r.success) setOrder(r.data);
    else {
      setOrder(null);
      setMessage({ ok: false, text: "لا توجد تذكرة بهذا الرمز لهذه الفعالية." });
    }
  };

  const confirm = async () => {
    if (!order) return;
    setBusy(true);
    const r = await apiCheckinEventTicket(order.order_id, key);
    setBusy(false);
    if (r.success) {
      setOrder(r.data);
      setMessage({ ok: true, text: "تم تأكيد الدخول واستلام المبلغ." });
      loadSummary();
    } else setMessage({ ok: false, text: r.error });
  };

  const next = () => {
    setOrder(null);
    setCode("");
    setMessage(null);
    inputRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-[#F4F6F8]" dir="rtl">
      <header className="bg-[#0B1424] text-white">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Logo size="md" showText={false} />
          <div>
            <div className="text-xs text-white/60 font-bold">مكتب تأكيد الدخول</div>
            <div className="font-black">{summary?.title ?? "دلّني"}</div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {linkError ? (
          <div className="bg-white rounded-3xl p-8 text-center space-y-2" role="alert">
            <ShieldAlert className="w-10 h-10 mx-auto text-rose-600" aria-hidden="true" />
            <p className="font-black text-[#0F172A]">{linkError}</p>
          </div>
        ) : !summary ? (
          <div className="py-16 text-center text-slate-500"><Loader2 className="w-6 h-6 animate-spin mx-auto" aria-hidden="true" /></div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: "اليوم", value: formatDay(summary.today) },
                { label: "تذاكر اليوم", value: summary.tickets_today },
                { label: "دخلوا", value: summary.entered_today },
              ].map((s) => (
                <div key={s.label} className="bg-white rounded-2xl p-3.5 text-center">
                  <div className="text-[11px] font-bold text-slate-500">{s.label}</div>
                  <div className="text-xl font-black text-[#0F172A] tabular-nums">{s.value}</div>
                </div>
              ))}
            </div>

            <form onSubmit={find} className="bg-white rounded-3xl p-4 flex gap-2">
              <label className="flex-1 h-14 px-3 rounded-2xl bg-[#F4F6F8] flex items-center gap-2 focus-within:ring-2 focus-within:ring-[#00736F]/30">
                <ScanLine className="w-5 h-5 text-[#00736F]" aria-hidden="true" />
                <input ref={inputRef} autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder="رمز التذكرة، مثل EVT-…" dir="ltr" aria-label="رمز التذكرة"
                  className="flex-1 min-w-0 h-full bg-transparent outline-none font-mono font-bold text-sm text-left" />
              </label>
              <button type="submit" disabled={busy || !code.trim()} className="h-14 px-5 rounded-2xl bg-[#00736F] text-white font-black text-sm inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer">
                {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Search className="w-4 h-4" aria-hidden="true" />}
                تحقّق
              </button>
            </form>

            {message && (
              <div role="status" className={`p-3 rounded-2xl text-sm font-bold inline-flex items-center gap-2 w-full ${message.ok ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
                {message.ok ? <CheckCircle2 className="w-5 h-5" aria-hidden="true" /> : <ShieldAlert className="w-5 h-5" aria-hidden="true" />}
                {message.text}
              </div>
            )}

            {order ? (
              <EventTicket
                order={order}
                withChips
                actions={
                  <div className="flex gap-2">
                    {order.order_status === "مؤكدة" && !order.checked_in_at && (
                      <button type="button" onClick={confirm} disabled={busy} className="flex-1 h-12 rounded-full bg-[#D96B27] text-white text-sm font-black cursor-pointer disabled:opacity-60">
                        تأكيد استلام {order.total_price} د.ل والدخول
                      </button>
                    )}
                    <button type="button" onClick={next} className="flex-1 h-12 rounded-full bg-[#F4F6F8] text-sm font-black cursor-pointer">تذكرة أخرى</button>
                  </div>
                }
              />
            ) : (
              <div className="bg-white rounded-3xl p-6 text-sm text-slate-600 space-y-2">
                <div className="flex items-center gap-2 font-black text-[#0F172A]"><Ticket className="w-5 h-5 text-[#D96B27]" aria-hidden="true" />طريقة العمل</div>
                <ol className="list-decimal pr-5 space-y-1">
                  <li>اكتب رمز التذكرة الظاهر في هاتف الزائر أو ورقته.</li>
                  <li>تأكد أن يوم الزيارة اليوم وأن عدد الأشخاص صحيح.</li>
                  <li>استلم المبلغ المكتوب، ثم اضغط «تأكيد».</li>
                </ol>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
