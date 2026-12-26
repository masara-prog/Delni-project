import { useMemo, useRef, useState } from "react";
import { CalendarOff, CalendarX2, Info } from "lucide-react";
import { FieldError, FormDialog, FormField, FormStep, formInput } from "@/components/AdminFormKit";
import { laravelRequest } from "@/lib/api";

// Calling off one run of a daily trip (a holiday, bad weather, a broken bus) without cancelling the whole trip.
// The server cancels that day's bookings and tells the guide, driver, company and tourists.

const WEEK = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const norm = (s: string) => s.replace(/[إأآ]/g, "ا").trim();
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const HORIZON_DAYS = 60;

export type CancelDayTrip = {
  id: string;
  title: string;
  days: string[];
  cancelled: { date: string; reason?: string | null }[];
};

export function CancelDayDialog({ trip, onClose, onDone }: { trip: CancelDayTrip; onClose: () => void; onDone: () => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [shake, setShake] = useState(0);
  const [tried, setTried] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The trip's coming run days for the next two months, minus the ones already called off
  const runDates = useMemo(() => {
    const wanted = new Set(trip.days.map(norm));
    const off = new Set(trip.cancelled.map((c) => c.date));
    const out: { date: string; day: string; label: string }[] = [];
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    for (let i = 0; i < HORIZON_DAYS; i++, d.setDate(d.getDate() + 1)) {
      const day = WEEK[d.getDay()];
      if (!wanted.has(norm(day)) || off.has(iso(d))) continue;
      out.push({ date: iso(d), day, label: d.toLocaleDateString("ar-LY", { day: "numeric", month: "long" }) });
    }
    return out;
  }, [trip]);

  const steps = [!!date, reason.trim().length >= 3];
  const dateError = tried && !date ? "اختر اليوم الذي تريد إلغاءه" : undefined;
  const reasonError = tried && reason.trim().length < 3 ? "اكتب سبباً واضحاً، سيصل للسياح المحجوزين" : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError(null);
    if (!steps.every(Boolean)) {
      setShake((n) => n + 1);
      return;
    }
    setSaving(true);
    const res = await laravelRequest("POST", `/trips/daily/${encodeURIComponent(trip.id)}/cancel-date`, { date, reason: reason.trim() });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      setShake((n) => n + 1);
      return;
    }
    alert(" " + (res.body?.message || `تم إلغاء رحلة يوم ${date}`));
    onDone();
  };

  return (
    <FormDialog
      formRef={formRef}
      label="إلغاء يوم واحد"
      title={trip.title}
      sub="يُلغى هذا اليوم فقط، وتبقى الرحلة قائمة في باقي أيامها"
      icon={CalendarX2}
      decoIcon={CalendarOff}
      gradient="linear-gradient(135deg,#9F1239 0%,#B4541A 55%,#0B3442 100%)"
      steps={steps}
      readyText="جاهز للإلغاء"
      pendingText="اختر اليوم واكتب السبب"
      onClose={onClose}
      onSubmit={submit}
      liveError={error}
      shake={shake}
      saving={saving}
      submitText="إلغاء هذا اليوم"
      submitTone="bg-rose-600 hover:bg-rose-700"
    >
      <FormStep n={1} title="اليوم" sub={`أيام انطلاق الرحلة: ${trip.days.join("، ") || "غير محددة"}`} done={steps[0]} bad={!!dateError}>
        {runDates.length === 0 ? (
          <p className="text-sm font-bold text-slate-500">لا توجد أيام انطلاق قادمة خلال الشهرين القادمين.</p>
        ) : (
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {runDates.map((r) => (
              <button
                type="button"
                key={r.date}
                onClick={() => setDate(r.date)}
                aria-pressed={date === r.date}
                className={`rounded-xl border px-2 py-2 text-center transition active:scale-95 ${date === r.date ? "border-rose-500 bg-rose-50 text-rose-700 ring-4 ring-rose-500/10" : "border-slate-200 bg-white hover:border-rose-300"}`}
              >
                <span className="block text-[11px] font-bold text-slate-500">{r.day}</span>
                <span className="block text-sm font-black">{r.label}</span>
              </button>
            ))}
          </div>
        )}
        <FieldError text={dateError} />
      </FormStep>

      <FormStep n={2} title="السبب" sub="يظهر في الإشعار الذي يصل للسياح والمرشد والسائق" done={steps[1]} bad={!!reasonError}>
        <FormField label="سبب الإلغاء" required error={reasonError}>
          <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="مثال: سوء الأحوال الجوية" className={formInput} />
        </FormField>
        <p className="mt-2 flex items-start gap-1.5 text-[11px] font-bold text-slate-500">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
          تُلغى حجوزات هذا اليوم تلقائياً ويصل إشعار لأصحابها، ولا يمكن الحجز عليه بعد ذلك.
        </p>
      </FormStep>

      {trip.cancelled.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
          <p className="text-xs font-black text-slate-700 mb-2">أيام ملغاة سابقاً</p>
          <ul className="space-y-1">
            {trip.cancelled.map((c) => (
              <li key={c.date} className="flex items-center gap-2 text-xs font-bold text-slate-600">
                <CalendarOff className="w-3.5 h-3.5 text-rose-500" aria-hidden="true" />
                <span dir="ltr">{c.date}</span>
                {c.reason && <span className="text-slate-400">— {c.reason}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </FormDialog>
  );
}
