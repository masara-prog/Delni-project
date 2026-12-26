import { useMemo, useRef, useState } from "react";
import { BadgePercent, CalendarDays, Check, Clock3, MapPin, Search, Sparkles, Tag, Wand2 } from "lucide-react";
import { FieldError, FormDialog, FormField, FormStep, PhotoBoard, formInput } from "@/components/AdminFormKit";
import { focusFirstInvalid } from "@/lib/formKeys";

/* One form for the offers on day trips and multi-day trips: pick the trip from cards, set the discount with a slider
   and quick values, the title and description (with a suggestion), the period with quick ranges, and see the offer
   card as the tourist will see it. The rules match the server (TripOfferController): discount 1–90, end not before
   start, a new offer cannot end in the past. */

export type OfferTrip = { id: string; title: string; price: number; photo?: string; city?: string; where?: string; active: boolean };

const MAX_DISCOUNT = 90;
const QUICK_DISCOUNTS = [10, 15, 20, 25, 30];
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
};
const daysBetween = (a: string, b: string) => Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86400000);
const fold = (s: string) => s.toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();

export function TripOfferFormModal({
  kind,
  offer,
  trips,
  onClose,
  onSave,
}: {
  kind: "daily" | "weekly";
  offer?: any;
  trips: OfferTrip[];
  onClose: () => void;
  onSave: (o: any) => Promise<string | null>;
}) {
  const isEdit = !!offer;
  const daily = kind === "daily";
  const label = daily ? "رحلة يومية" : "رحلة متعددة الأيام";
  const tripKey = daily ? "daily_trip_id" : "weekly_trip_id";
  const formRef = useRef<HTMLFormElement>(null);

  const [tripId, setTripId] = useState<string>(offer?.[tripKey] || "");
  const trip = trips.find((t) => t.id === tripId);
  const [query, setQuery] = useState("");
  const [title, setTitle] = useState<string>(offer?.offer_title || offer?.title_offer || "");
  const [desc, setDesc] = useState<string>(offer?.description || "");
  const [disc, setDisc] = useState<number>(Number(offer?.percent_discount ?? offer?.discount_percentage ?? 15) || 15);
  const [img, setImg] = useState<string>(offer?.offer_image_url || offer?.url_image_offer || "");
  const [ds, setDs] = useState<string>(String(offer?.start_date || offer?.date_start || today()).slice(0, 10));
  const [de, setDe] = useState<string>(String(offer?.end_date || offer?.date_end || addDays(today(), 30)).slice(0, 10));
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [saving, setSaving] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);

  const suggestTitle = (t?: OfferTrip) => (t ? `خصم ${disc}% على ${t.title}` : "");
  const suggestDesc = (t?: OfferTrip) =>
    t ? `احجز رحلة ${t.title}${t.city ? ` من ${t.city}` : ""} بخصم ${disc}% لرواد دلّني، لفترة محدودة.` : "";

  const pickTrip = (t: OfferTrip) => {
    setTripId(t.id);
    // Fill the empty (or still suggested) fields from the chosen trip
    if (!title.trim() || title.startsWith("خصم ")) setTitle(suggestTitle(t));
    if (!desc.trim() || desc.startsWith("احجز ")) setDesc(suggestDesc(t));
    if (!img || trips.some((x) => x.photo === img)) setImg(t.photo || "");
    setTouched((x) => ({ ...x, trip: true }));
  };

  const errors = useMemo(() => {
    const e: Record<string, string> = {};
    if (!tripId) e.trip = `اختر ${label} لربط العرض بها`;
    else if (trip && !trip.active) e.trip = "هذه الرحلة ملغاة، لا يمكن إضافة عرض عليها";
    if (!title.trim()) e.title = "اكتب عنوان العرض";
    else if (title.trim().length < 5) e.title = "العنوان قصير جداً (5 أحرف على الأقل)";
    else if (title.trim().length > 250) e.title = "العنوان أطول من 250 حرفاً";
    if (desc.trim() && desc.trim().length < 10) e.desc = "الوصف قصير جداً (10 أحرف على الأقل)";
    if (!Number.isFinite(disc) || disc < 1 || disc > MAX_DISCOUNT) e.disc = `نسبة الخصم بين 1 و ${MAX_DISCOUNT}`;
    if (!ds) e.ds = "حدد تاريخ البداية";
    if (!de) e.de = "حدد تاريخ النهاية";
    else if (ds && de < ds) e.de = "النهاية قبل البداية";
    else if (!isEdit && de < today()) e.de = "لا يمكن إنشاء عرض انتهت مدته";
    return e;
  }, [tripId, trip, title, desc, disc, ds, de, isEdit, label]);

  const show = (k: string) => (tried || touched[k] ? errors[k] : undefined);
  const touch = (k: string) => setTouched((x) => ({ ...x, [k]: true }));
  const steps = [!errors.trip, !errors.disc, !errors.title && !errors.desc, !errors.ds && !errors.de];
  const errorCount = Object.keys(errors).length;

  const visible = useMemo(() => {
    const q = fold(query);
    const list = q ? trips.filter((t) => fold(`${t.title} ${t.city || ""} ${t.where || ""}`).includes(q)) : trips;
    return [...list].sort((a, b) => Number(b.id === tripId) - Number(a.id === tripId) || Number(b.active) - Number(a.active));
  }, [trips, query, tripId]);

  const price = trip?.price || 0;
  const after = Math.round(price * (1 - (Number(disc) || 0) / 100));
  const length = ds && de && de >= ds ? daysBetween(ds, de) + 1 : 0;
  const left = de ? daysBetween(today(), de) : 0;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setServerError(null);
    if (errorCount) {
      setShake((n) => n + 1);
      focusFirstInvalid(formRef.current);
      return;
    }
    setSaving(true);
    const id = daily ? { offer_daily_id: offer?.offer_daily_id } : { offer_weekly_id: offer?.offer_weekly_id };
    const res = await onSave({
      ...(offer ? { id: offer.id, ...id } : {}),
      [tripKey]: tripId,
      offer_title: title.trim(),
      title_offer: title.trim(),
      description: desc.trim(),
      percent_discount: disc,
      discount_percentage: disc,
      offer_image_url: img,
      url_image_offer: img,
      start_date: ds,
      end_date: de,
      date_start: ds,
      date_end: de,
    });
    setSaving(false);
    if (res) {
      setServerError(res);
      setShake((n) => n + 1);
    }
  };

  const liveError = serverError || (tried && errorCount ? `بقي ${errorCount} ${errorCount === 1 ? "حقل يحتاج" : "حقول تحتاج"} إلى تصحيح` : null);

  return (
    <FormDialog
      formRef={formRef}
      label={isEdit ? "تعديل العرض" : "إضافة عرض"}
      title={isEdit ? `تعديل عرض ${label}` : `عرض جديد على ${label}`}
      sub="خصم لفترة محددة يظهر للسياح على بطاقة الرحلة وفي الإعلانات"
      icon={BadgePercent}
      decoIcon={daily ? Tag : CalendarDays}
      gradient={daily ? "linear-gradient(135deg,#00736F 0%,#0B4F57 60%,#0B3442 100%)" : "linear-gradient(135deg,#B4541A 0%,#D96B27 45%,#0B4F57 100%)"}
      steps={steps}
      pendingText="أكمل الأقسام الأربعة"
      onClose={onClose}
      onSubmit={submit}
      liveError={liveError}
      shake={shake}
      saving={saving}
      submitText={isEdit ? "حفظ التعديلات" : "نشر العرض"}
      aside={<OfferPreview trip={trip} img={img} title={title} disc={disc} price={price} after={after} left={left} de={de} label={label} />}
    >
      {/* 1. The trip */}
      <FormStep n={1} title="الرحلة" sub={`اختر ${label} التي يُطبَّق عليها الخصم`} done={steps[0]} bad={!!show("trip")}>
        <div className="relative">
          <Search className="absolute top-1/2 -translate-y-1/2 start-3 w-4 h-4 text-slate-400" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم الرحلة أو المدينة" className={`${formInput} ps-9`} />
        </div>
        {trips.length === 0 ? (
          <p className="rounded-2xl bg-amber-50 text-amber-800 text-xs font-bold p-4">لا توجد {daily ? "رحلات يومية" : "رحلات متعددة الأيام"} منشأة بعد. أنشئ الرحلة أولاً ثم أضف العرض.</p>
        ) : visible.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 text-slate-500 text-xs font-bold p-4 text-center">لا توجد رحلة بهذا الاسم</p>
        ) : (
          <div role="radiogroup" aria-label="الرحلة" className="grid sm:grid-cols-2 gap-2.5 max-h-[264px] overflow-y-auto p-0.5">
            {visible.map((t) => {
              const on = t.id === tripId;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  disabled={!t.active && !on}
                  onClick={() => pickTrip(t)}
                  className={`group relative flex items-center gap-3 p-2 rounded-2xl text-start transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${on ? "bg-[#00736F]/[0.06] ring-2 ring-[#00736F]" : "bg-white ring-1 ring-slate-200 hover:ring-[#00736F]/40 hover:shadow-[0_10px_24px_-18px_rgba(0,115,111,.7)]"}`}
                >
                  <span className="w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-slate-100">
                    {t.photo && <img loading="lazy" decoding="async" src={t.photo} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-black text-slate-900 truncate">{t.title}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 truncate">
                      <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                      {[t.city, t.where].filter(Boolean).join(" · ") || "ليبيا"}
                    </span>
                    <span className="mt-0.5 block text-[11.5px] font-black text-[#00736F] tabular-nums">{t.price} د.ل {!t.active && <span className="text-rose-600">· ملغاة</span>}</span>
                  </span>
                  <span className={`w-5 h-5 shrink-0 rounded-full grid place-items-center transition ${on ? "bg-[#00736F] text-white scale-100" : "bg-slate-100 text-transparent scale-90"}`}>
                    <Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" />
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <FieldError text={show("trip")} />
      </FormStep>

      {/* 2. The discount */}
      <FormStep n={2} title="نسبة الخصم" sub={`من 1% إلى ${MAX_DISCOUNT}%، ويظهر السعر بعد الخصم مباشرة`} done={steps[1]} bad={!!show("disc")}>
        <div className="flex flex-wrap items-center gap-2">
          {QUICK_DISCOUNTS.map((v) => (
            <button key={v} type="button" aria-pressed={disc === v} onClick={() => { setDisc(v); touch("disc"); }}
              className={`h-9 px-3.5 rounded-full text-xs font-black tabular-nums transition cursor-pointer active:scale-95 ${disc === v ? "bg-[#D96B27] text-white shadow-[0_8px_18px_-10px_rgba(217,107,39,.9)]" : "bg-slate-100 text-slate-600 hover:bg-orange-50 hover:text-[#D96B27]"}`}>
              {v}%
            </button>
          ))}
          <label className="ms-auto flex items-center gap-1.5">
            <span className="text-[11px] font-bold text-slate-500">نسبة أخرى</span>
            <input type="number" inputMode="numeric" min={1} max={MAX_DISCOUNT} value={Number.isFinite(disc) ? disc : ""}
              aria-invalid={!!show("disc") || undefined}
              onChange={(e) => setDisc(e.target.value === "" ? NaN : Math.round(Number(e.target.value)))} onBlur={() => touch("disc")}
              className={`${formInput} !w-20 text-center tabular-nums ${show("disc") ? "!border-rose-300" : ""}`} />
          </label>
        </div>
        <input type="range" min={1} max={MAX_DISCOUNT} value={Number.isFinite(disc) ? disc : 1} onChange={(e) => setDisc(Number(e.target.value))}
          aria-label="نسبة الخصم" className="w-full accent-[#D96B27] cursor-pointer" />
        {trip && (
          <div className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-l from-orange-50 to-emerald-50 p-3.5">
            <div>
              <p className="text-[11px] font-bold text-slate-500">سعر المقعد بعد الخصم</p>
              <p className="text-xl font-black text-[#00736F] tabular-nums">{after} <span className="text-xs">د.ل</span> <span className="text-xs font-bold text-slate-400 line-through">{price}</span></p>
            </div>
            <span className="text-[11px] font-black text-[#B4541A] bg-white rounded-full px-3 py-1.5 tabular-nums">يوفّر السائح {price - after} د.ل</span>
          </div>
        )}
        <FieldError text={show("disc")} />
      </FormStep>

      {/* 3. Title, description and photo */}
      <FormStep n={3} title="عنوان العرض ووصفه" sub="عنوان قصير يجذب السائح، ووصف اختياري" done={steps[2]} bad={!!(show("title") || show("desc"))}>
        <FormField label="عنوان العرض" required error={show("title")} hint={`${title.trim().length}/250`}>
          <div className="flex gap-2">
            <input value={title} maxLength={250} onChange={(e) => setTitle(e.target.value)} onBlur={() => touch("title")} aria-invalid={!!show("title") || undefined}
              placeholder="مثال: خصم 20% على رحلة لبدة الكبرى" className={`${formInput} ${show("title") ? "!border-rose-300" : ""}`} />
            <button type="button" disabled={!trip} onClick={() => { setTitle(suggestTitle(trip)); setDesc(suggestDesc(trip)); touch("title"); }}
              title="اقتراح عنوان ووصف" className="h-11 px-3 shrink-0 rounded-xl bg-violet-50 text-violet-700 text-xs font-black inline-flex items-center gap-1.5 hover:bg-violet-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
              <Wand2 className="w-4 h-4" aria-hidden="true" /> اقتراح
            </button>
          </div>
        </FormField>
        <FormField label="الوصف" error={show("desc")} hint="اختياري: ما الذي يميّز العرض؟">
          <textarea value={desc} rows={2} onChange={(e) => setDesc(e.target.value)} onBlur={() => touch("desc")} aria-invalid={!!show("desc") || undefined}
            placeholder="مثال: خصم لرواد دلّني على المقاعد المتبقية في شهر ديسمبر"
            className={`${formInput} !h-auto py-2.5 leading-6 resize-none ${show("desc") ? "!border-rose-300" : ""}`} />
        </FormField>
        <div>
          <p className="text-xs font-black text-slate-800 mb-1.5">صورة العرض <span className="font-bold text-slate-400">(صورة الرحلة إن لم تختر غيرها)</span></p>
          <PhotoBoard photos={img ? [img] : []} onChange={(next) => { const list = typeof next === "function" ? next(img ? [img] : []) : next; setImg(list[0] || trip?.photo || ""); }} max={1} />
        </div>
      </FormStep>

      {/* 4. The period */}
      <FormStep n={4} title="مدة العرض" sub="يظهر العرض للسياح من تاريخ البداية حتى نهاية يوم الانتهاء" done={steps[3]} bad={!!(show("ds") || show("de"))}>
        <div className="flex flex-wrap gap-2">
          {[{ t: "أسبوع", n: 7 }, { t: "أسبوعان", n: 14 }, { t: "شهر", n: 30 }, { t: "3 أشهر", n: 90 }].map((p) => {
            const on = ds && de === addDays(ds, p.n - 1);
            return (
              <button key={p.n} type="button" onClick={() => { const s = ds || today(); setDs(s); setDe(addDays(s, p.n - 1)); touch("de"); }}
                className={`h-9 px-3.5 rounded-full text-xs font-black transition cursor-pointer active:scale-95 ${on ? "bg-[#00736F] text-white" : "bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-[#00736F]"}`}>
                {p.t}
              </button>
            );
          })}
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          <FormField label="يبدأ في" required error={show("ds")}>
            <input type="date" value={ds} onChange={(e) => setDs(e.target.value)} onBlur={() => touch("ds")} aria-invalid={!!show("ds") || undefined} className={`${formInput} ${show("ds") ? "!border-rose-300" : ""}`} />
          </FormField>
          <FormField label="ينتهي في" required error={show("de")}>
            <input type="date" value={de} min={ds || undefined} onChange={(e) => setDe(e.target.value)} onBlur={() => touch("de")} aria-invalid={!!show("de") || undefined} className={`${formInput} ${show("de") ? "!border-rose-300" : ""}`} />
          </FormField>
        </div>
        {length > 0 && (
          <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-600">
            <Clock3 className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
            مدة العرض {length} {length === 1 ? "يوم" : length === 2 ? "يومان" : length <= 10 ? "أيام" : "يوماً"}
            {ds > today() && <span className="text-slate-400">· يبدأ بعد {daysBetween(today(), ds)} يوم</span>}
          </p>
        )}
      </FormStep>
    </FormDialog>
  );
}

/** The offer card as the tourist sees it, updated while typing */
function OfferPreview({ trip, img, title, disc, price, after, left, de, label }: { trip?: OfferTrip; img: string; title: string; disc: number; price: number; after: number; left: number; de: string; label: string }) {
  return (
    <>
      <p className="text-[11px] font-black text-slate-500 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" /> هكذا يراه السائح</p>
      <div className="rounded-3xl bg-white overflow-hidden ring-1 ring-slate-200 shadow-[0_20px_40px_-28px_rgba(15,23,42,.6)]">
        <div className="relative h-40 bg-slate-200">
          {(img || trip?.photo) && <img loading="lazy" decoding="async" src={img || trip?.photo} alt="" className="w-full h-full object-cover" />}
          <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <span className="absolute top-3 start-3 text-[10.5px] font-black bg-white/95 text-[#00736F] rounded-full px-2.5 py-1">{label}</span>
          {Number.isFinite(disc) && disc > 0 && (
            <span key={disc} className="ex-pop absolute top-3 end-3 rounded-2xl bg-[#D96B27] text-white px-2.5 py-1.5 leading-none text-center shadow-lg">
              <span className="block text-lg font-black tabular-nums">{disc}%</span>
              <span className="block text-[9px] font-bold opacity-90">خصم</span>
            </span>
          )}
          <p className="absolute bottom-3 inset-x-3 text-white text-sm font-black leading-snug line-clamp-2">{title || "عنوان العرض"}</p>
        </div>
        <div className="p-3.5 flex items-end justify-between gap-2">
          <div>
            <p className="text-[10.5px] font-bold text-slate-400">للمقعد</p>
            <p className="text-lg font-black text-[#00736F] tabular-nums leading-none">{trip ? after : "—"} <span className="text-[11px]">د.ل</span>{trip && <span className="ms-1 text-[11px] font-bold text-slate-400 line-through">{price}</span>}</p>
          </div>
          {de && left >= 0 && <span className="text-[10.5px] font-black text-rose-600 bg-rose-50 rounded-full px-2.5 py-1">{left === 0 ? "ينتهي اليوم" : `ينتهي بعد ${left} يوم`}</span>}
        </div>
      </div>
      {!trip && <p className="text-[11px] text-slate-500 leading-5">اختر رحلة لتظهر صورتها وسعرها هنا.</p>}
    </>
  );
}
