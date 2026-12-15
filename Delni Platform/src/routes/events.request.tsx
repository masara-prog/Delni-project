import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { AlertCircle, BadgePercent, Building2, CalendarDays, Check, ImagePlus, Loader2, Megaphone, PhoneCall, Plus, ShieldCheck, Ticket, Trash2, Users } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { EventCard } from "@/components/EventsStrip";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { apiSubmitEventRequest, EVENT_TYPES, libyaToday, ORGANIZER_TYPES, type DelniEvent } from "@/lib/events";

export const Route = createFileRoute("/events/request")({
  head: () => ({
    meta: [
      { title: "اطلب عرض فعاليتك | منصة دلّني" },
      { name: "description", content: "أرسل بيانات معرضك أو مهرجانك أو حفلك لتعرضه منصة دلّني وتبيع تذاكره." },
    ],
  }),
  component: EventRequestPage,
});

const CITIES = ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "سبها", "البيضاء", "طبرق", "درنة", "الخمس", "زليتن", "صبراتة", "زوارة", "غريان", "سرت", "غدامس", "شحات"];
const DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
// Same rules as the server (EventController)
const RX = {
  letters: /\p{L}{2,}/u,
  person: /^[\p{L}\s.\-]+$/u,
  phone: /^(09\d{8}|0[1-8]\d{7,8})$/,
  email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  license: /^[\p{L}\p{N}\s/\-]+$/u,
  maps: /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i,
  price: /^\d+(\.\d{1,2})?$/,
};
const MAX_IMAGE_MB = 8;
const input = (bad?: string) =>
  `w-full h-12 px-4 rounded-2xl border bg-white text-sm font-semibold outline-none transition focus:ring-4 ${bad ? "border-rose-400 focus:ring-rose-100" : "border-slate-200 focus:border-[#00736F] focus:ring-[#00736F]/10"}`;

function Field({ label, hint, error, required, children, className = "" }: { label: string; hint?: string; error?: string; required?: boolean; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-[13px] font-black text-slate-800">{label}{required && <span className="text-rose-600"> *</span>}</span>
      {children}
      {error ? (
        <span role="alert" className="flex items-center gap-1 text-xs font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{error}</span>
      ) : hint ? (
        <span className="block text-[11px] text-slate-500 leading-relaxed">{hint}</span>
      ) : null}
    </label>
  );
}

function Section({ id, n, title, sub, done, children }: { id: string; n: number; title: string; sub: string; done: boolean; children: ReactNode }) {
  return (
    <section id={id} className="bg-white rounded-[28px] p-5 sm:p-7 space-y-5 scroll-mt-28">
      <div className="flex items-start gap-3">
        <span className={`w-10 h-10 shrink-0 rounded-2xl grid place-items-center text-sm font-black transition ${done ? "bg-emerald-500 text-white" : "bg-[#0B1424] text-white"}`}>
          {done ? <Check className="w-5 h-5" aria-hidden="true" /> : n}
        </span>
        <div>
          <h2 className="font-black text-lg text-[#0F172A]">{title}</h2>
          <p className="text-xs text-slate-500">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

type TicketRow = { name: string; price: string; capacity_per_day: string };
type Errors = Record<string, string>;

function EventRequestPage() {
  const today = libyaToday();
  const [f, setF] = useState({
    title: "", event_type: "", description: "", city: "", venue_name: "", address: "", google_maps_url: "",
    start_date: today, end_date: today, opening_time: "", closing_time: "", closed_day: "",
    organizer_name: "", organizer_type: "", contact_person: "", contact_phone: "", contact_email: "", license_number: "",
    proposed_discount: 10, website_check: "",
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [sells, setSells] = useState(true);
  const [tickets, setTickets] = useState<TicketRow[]>([{ name: "بالغ", price: "", capacity_per_day: "" }]);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [sending, setSending] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const validate = (): Errors => {
    const e: Errors = {};
    if (f.title.trim().length < 3 || !RX.letters.test(f.title)) e.title = "اكتب اسماً واضحاً للفعالية (3 أحرف على الأقل)";
    if (!f.event_type) e.event_type = "اختر نوع الفعالية";
    if (f.description.trim().length < 20) e.description = `الوصف قصير؛ اكتب ${20 - f.description.trim().length} حرفاً على الأقل أيضاً`;
    if (!f.city) e.city = "اختر المدينة";
    if (f.venue_name.trim().length < 2 || !RX.letters.test(f.venue_name)) e.venue_name = "اكتب اسم المكان";
    if (f.google_maps_url.trim() && !RX.maps.test(f.google_maps_url.trim())) e.google_maps_url = "الرابط يجب أن يكون من خرائط Google";
    if (!f.start_date || f.start_date < today) e.start_date = "تاريخ البداية اليوم أو بعده";
    if (!f.end_date || f.end_date < f.start_date) e.end_date = "تاريخ النهاية لا يسبق البداية";
    else if ((Date.parse(f.end_date) - Date.parse(f.start_date)) / 86400000 > 366) e.end_date = "المدة لا تتجاوز سنة";
    if (!!f.opening_time !== !!f.closing_time) e[f.opening_time ? "closing_time" : "opening_time"] = "اكتب الوقتين معاً أو اتركهما فارغين";
    if (photos.length === 0) e.photos = "أضف صورة الغلاف على الأقل";
    if (sells) {
      const names = new Set<string>();
      tickets.forEach((t, i) => {
        const name = t.name.trim();
        if (name.length < 2 || !RX.letters.test(name)) e[`t${i}.name`] = "اسم النوع، مثل: بالغ";
        else if (names.has(name)) e[`t${i}.name`] = "الاسم مكرر";
        names.add(name);
        if (t.price === "" || !RX.price.test(t.price) || Number(t.price) > 10000) e[`t${i}.price`] = "سعر من 0 إلى 10000";
        const cap = Number(t.capacity_per_day);
        if (!Number.isInteger(cap) || cap < 1 || cap > 100000) e[`t${i}.capacity`] = "عدد صحيح من 1";
      });
    }
    if (f.organizer_name.trim().length < 2 || !RX.letters.test(f.organizer_name)) e.organizer_name = "اكتب اسم الجهة";
    if (!f.organizer_type) e.organizer_type = "اختر نوع الجهة";
    if (f.contact_person.trim().length < 3 || !RX.person.test(f.contact_person.trim())) e.contact_person = "الاسم بالحروف فقط";
    if (!RX.phone.test(f.contact_phone)) e.contact_phone = "مثال: 0912345678 أو 0213330044";
    if (f.contact_email.trim() && !RX.email.test(f.contact_email.trim())) e.contact_email = "بريد إلكتروني غير صحيح";
    if (f.license_number.trim() && !RX.license.test(f.license_number.trim())) e.license_number = "حروف وأرقام فقط";
    return e;
  };
  const live = useMemo(validate, [f, photos, sells, tickets]); // eslint-disable-line react-hooks/exhaustive-deps
  // An error shows once its field was left, or after a send attempt
  const err = (k: string) => (touched[k] || touched._all ? errors[k] ?? live[k] : undefined);
  const touch = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setF((p) => ({ ...p, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: "" }));
  };

  const sections = {
    s1: !live.title && !live.event_type && !live.description,
    s2: !live.city && !live.venue_name && !live.google_maps_url && !live.start_date && !live.end_date && !live.opening_time && !live.closing_time,
    s3: !live.photos,
    s4: !Object.keys(live).some((k) => k.startsWith("t")),
    s5: !live.organizer_name && !live.organizer_type && !live.contact_person && !live.contact_phone && !live.contact_email && !live.license_number,
  };
  const progress = Math.round((Object.values(sections).filter(Boolean).length / 5) * 100);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).slice(0, 4 - photos.length);
    const bad = picked.find((file) => !/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > MAX_IMAGE_MB * 1024 * 1024);
    if (bad) {
      setErrors((x) => ({ ...x, photos: `«${bad.name}»: الصور JPG أو PNG أو WEBP بحجم أقل من ${MAX_IMAGE_MB} ميغابايت` }));
      setTouched((t) => ({ ...t, photos: true }));
      return;
    }
    const data = await Promise.all(picked.map((file) => fileToCompressedDataUrl(file).catch(() => "")));
    setPhotos((p) => [...p, ...data.filter(Boolean)].slice(0, 4));
    setErrors((x) => ({ ...x, photos: "" }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const found = validate();
    setErrors(found);
    setTouched({ _all: true });
    const first = Object.keys(found)[0];
    if (first) {
      const target = document.querySelector(`[data-field="${first.startsWith("t") ? "tickets" : first}"]`);
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setSending(true);
    const r = await apiSubmitEventRequest({
      ...f,
      title: f.title.trim(),
      description: f.description.trim(),
      closed_day: f.closed_day || null,
      opening_time: f.opening_time || null,
      closing_time: f.closing_time || null,
      google_maps_url: f.google_maps_url.trim() || null,
      contact_email: f.contact_email.trim() || null,
      license_number: f.license_number.trim() || null,
      cover_image: photos[0],
      image_2: photos[1] ?? null,
      image_3: photos[2] ?? null,
      image_4: photos[3] ?? null,
      sells_tickets: sells,
      ticket_types: sells ? tickets.map((t) => ({ name: t.name.trim(), price: Number(t.price), capacity_per_day: Number(t.capacity_per_day) })) : [],
    });
    setSending(false);
    if (r.success) {
      setDone(r.message);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else setServerError(r.error);
  };

  // What the tourists will see, filled as the organiser types
  const preview: DelniEvent = {
    event_id: "preview", title: f.title || "اسم فعاليتك", event_type: f.event_type || "أخرى", description: f.description, city: f.city || "المدينة",
    venue_name: f.venue_name || "المكان", start_date: f.start_date, end_date: f.end_date, opening_time: f.opening_time, closing_time: f.closing_time,
    cover_image: photos[0] || "/assets/dest-tripoli-castle.jpg", organizer_name: f.organizer_name, organizer_type: f.organizer_type,
    contact_phone: f.contact_phone, discount_percentage: f.proposed_discount, sells_tickets: sells, status: "منشور", show_on_home: true, ended: false,
    ticket_types: [], min_price: sells && tickets.some((t) => t.price !== "") ? Math.min(...tickets.filter((t) => t.price !== "").map((t) => Number(t.price))) : null,
  };

  if (done) {
    return (
      <div className="min-h-screen bg-[#F6F4EF]" dir="rtl">
        <Header active="events" />
        <main className="max-w-xl mx-auto px-4 pt-32 pb-20">
          <div className="bg-white rounded-[32px] p-8 sm:p-10 text-center space-y-4" role="status">
            <span className="mx-auto w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center"><Check className="w-8 h-8" aria-hidden="true" /></span>
            <h1 className="text-2xl font-black text-[#0F172A]">وصل طلبكم</h1>
            <p className="text-slate-600 leading-relaxed">{done}</p>
            <ol className="text-start text-sm space-y-2 bg-[#F6F4EF] rounded-2xl p-4">
              <li className="flex gap-2"><PhoneCall className="w-4 h-4 text-[#00736F] shrink-0 mt-0.5" aria-hidden="true" />نتصل بكم على {f.contact_phone} لتأكيد التفاصيل ونسبة الخصم.</li>
              <li className="flex gap-2"><ShieldCheck className="w-4 h-4 text-[#00736F] shrink-0 mt-0.5" aria-hidden="true" />بعد الموافقة تُنشر الفعالية، ونرسل لكم رابط تأكيد دخول الزوار.</li>
            </ol>
            <div className="flex justify-center gap-2 pt-2">
              <Link to="/" className="h-11 px-5 rounded-full bg-[#F4F6F8] font-black text-sm inline-flex items-center">الصفحة الرئيسية</Link>
              <Link to="/events" className="h-11 px-5 rounded-full bg-[#00736F] text-white font-black text-sm inline-flex items-center">الفعاليات</Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F4EF]" dir="rtl">
      <Header active="events" />

      <div className="relative overflow-hidden bg-[#0B1424] text-white">
        <img src="/assets/dest-leptis-theater.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(217,107,39,0.5),transparent_55%)]" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-32 pb-20">
          <span className="inline-flex items-center gap-2 text-xs font-black bg-white/10 px-3 py-1.5 rounded-full"><Megaphone className="w-4 h-4" aria-hidden="true" />للجهات المنظِّمة</span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-black leading-tight">اعرض فعاليتك أمام زوار ليبيا</h1>
          <p className="mt-3 text-white/75 leading-relaxed max-w-2xl">معرض، مهرجان، حفل، متحف أو حديقة: أرسل البيانات وتراجعها إدارة دلّني. لا رسوم؛ المقابل الوحيد خصم تقدّمه لرواد المنصة.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            {[{ i: Users, t: "زوار من داخل ليبيا وخارجها" }, { i: Ticket, t: "بيع التذاكر برمز إلكتروني" }, { i: BadgePercent, t: "بدون رسوم" }].map((b) => (
              <span key={b.t} className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3.5 py-2 font-bold"><b.i className="w-4 h-4 text-amber-300" aria-hidden="true" />{b.t}</span>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 -mt-10 pb-16 grid lg:grid-cols-[1fr_340px] gap-6 items-start relative">
        <form onSubmit={submit} className="space-y-5 min-w-0" noValidate>
          <input type="text" tabIndex={-1} autoComplete="off" value={f.website_check} onChange={set("website_check")} className="hidden" aria-hidden="true" />

          <Section id="s1" n={1} title="الفعالية" sub="ما الذي تقدّمونه للزوار؟" done={sections.s1}>
            <Field label="اسم الفعالية" required error={err("title")}>
              <input data-field="title" className={input(err("title"))} value={f.title} onChange={set("title")} onBlur={touch("title")} placeholder="مثال: حفل المالوف في قصر الملك" maxLength={200} />
            </Field>
            <div className="space-y-2" data-field="event_type">
              <span className="text-[13px] font-black text-slate-800">نوع الفعالية <span className="text-rose-600">*</span></span>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {EVENT_TYPES.map((t) => (
                  <button key={t.ar} type="button" aria-pressed={f.event_type === t.ar} onClick={() => { setF((p) => ({ ...p, event_type: t.ar })); setTouched((x) => ({ ...x, event_type: true })); }}
                    className={`h-20 rounded-2xl text-xs font-black flex flex-col items-center justify-center gap-1.5 border-2 cursor-pointer transition ${f.event_type === t.ar ? "bg-[#00736F] border-[#00736F] text-white" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}>
                    <t.icon className="w-5 h-5" aria-hidden="true" />{t.ar}
                  </button>
                ))}
              </div>
              {err("event_type") && <span role="alert" className="flex items-center gap-1 text-xs font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />{err("event_type")}</span>}
            </div>
            <Field label="الوصف" required error={err("description")} hint="ماذا سيجد الزائر؟ البرنامج، الفئات المناسبة، تعليمات الحضور.">
              <div className="relative">
                <textarea data-field="description" className={`${input(err("description"))} h-32 py-3 resize-y`} value={f.description} onChange={set("description")} onBlur={touch("description")} maxLength={3000} />
                <span className={`absolute bottom-2 end-3 text-[11px] font-bold tabular-nums ${f.description.trim().length < 20 ? "text-rose-500" : "text-slate-400"}`}>{f.description.length}/3000</span>
              </div>
            </Field>
          </Section>

          <Section id="s2" n={2} title="المكان والموعد" sub="أين ومتى؟" done={sections.s2}>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="المدينة" required error={err("city")}>
                <select data-field="city" className={`${input(err("city"))} cursor-pointer`} value={f.city} onChange={set("city")} onBlur={touch("city")}>
                  <option value="">اختر المدينة</option>
                  {CITIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="المكان" required error={err("venue_name")}>
                <input data-field="venue_name" className={input(err("venue_name"))} value={f.venue_name} onChange={set("venue_name")} onBlur={touch("venue_name")} placeholder="مثال: قصر الملك" maxLength={200} />
              </Field>
              <Field label="العنوان"><input className={input()} value={f.address} onChange={set("address")} maxLength={300} /></Field>
              <Field label="رابط خرائط Google" error={err("google_maps_url")} hint="انسخ الرابط من زر «مشاركة» في خرائط Google.">
                <input data-field="google_maps_url" className={`${input(err("google_maps_url"))} font-mono text-xs`} dir="ltr" value={f.google_maps_url} onChange={set("google_maps_url")} onBlur={touch("google_maps_url")} placeholder="https://maps.app.goo.gl/…" maxLength={500} />
              </Field>
              <Field label="تاريخ البداية" required error={err("start_date")}><input data-field="start_date" type="date" className={input(err("start_date"))} min={today} value={f.start_date} onChange={set("start_date")} onBlur={touch("start_date")} /></Field>
              <Field label="تاريخ النهاية" required error={err("end_date")} hint="ليوم واحد اجعله مثل البداية."><input data-field="end_date" type="date" className={input(err("end_date"))} min={f.start_date} value={f.end_date} onChange={set("end_date")} onBlur={touch("end_date")} /></Field>
              <Field label="وقت البدء أو الفتح" error={err("opening_time")}><input data-field="opening_time" type="time" className={input(err("opening_time"))} dir="ltr" value={f.opening_time} onChange={set("opening_time")} onBlur={touch("opening_time")} /></Field>
              <Field label="وقت الانتهاء أو الإغلاق" error={err("closing_time")}><input data-field="closing_time" type="time" className={input(err("closing_time"))} dir="ltr" value={f.closing_time} onChange={set("closing_time")} onBlur={touch("closing_time")} /></Field>
              <Field label="يوم إغلاق أسبوعي" hint="للأماكن المفتوحة طوال الفترة، مثل المتاحف والحدائق." className="sm:col-span-2">
                <select className={`${input()} cursor-pointer`} value={f.closed_day} onChange={set("closed_day")}>
                  <option value="">لا يوجد</option>
                  {DAYS.map((d) => <option key={d}>{d}</option>)}
                </select>
              </Field>
            </div>
          </Section>

          <Section id="s3" n={3} title="الصور" sub={`حتى 4 صور، JPG أو PNG أو WEBP بحجم أقل من ${MAX_IMAGE_MB} ميغابايت. الأولى صورة الغلاف`} done={sections.s3}>
            <div data-field="photos" className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {photos.map((p, i) => (
                <div key={i} className="relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-200">
                  <img src={p} alt="" className="w-full h-full object-cover" />
                  {i === 0 && <span className="absolute bottom-1.5 start-1.5 text-[10px] font-black bg-[#00736F] text-white px-2 py-0.5 rounded-md">الغلاف</span>}
                  <button type="button" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} aria-label="حذف الصورة" className="absolute top-1.5 end-1.5 w-8 h-8 rounded-xl bg-white/95 text-rose-600 grid place-items-center cursor-pointer">
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
              {photos.length < 4 && (
                <button type="button" onClick={() => fileRef.current?.click()} className={`aspect-[4/3] rounded-2xl border-2 border-dashed grid place-items-center cursor-pointer transition ${err("photos") ? "border-rose-400 text-rose-500" : "border-slate-300 hover:border-[#00736F] text-slate-500 hover:text-[#00736F]"}`}>
                  <span className="text-center"><ImagePlus className="w-7 h-7 mx-auto" aria-hidden="true" /><span className="text-xs font-black">إضافة صور</span></span>
                </button>
              )}
            </div>
            {err("photos") && <span role="alert" className="flex items-center gap-1 text-xs font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />{err("photos")}</span>}
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </Section>

          <Section id="s4" n={4} title="التذاكر" sub="الدفع نقداً عند الدخول، ويُخصم منه خصم رواد دلّني" done={sections.s4}>
            <div className="grid grid-cols-2 gap-2">
              {[true, false].map((v) => (
                <button key={String(v)} type="button" aria-pressed={sells === v} onClick={() => setSells(v)}
                  className={`h-12 rounded-2xl text-sm font-black border-2 cursor-pointer transition ${sells === v ? "bg-[#00736F] border-[#00736F] text-white" : "bg-white border-slate-200 text-slate-600"}`}>
                  {v ? "نبيع تذاكر عبر دلّني" : "للتعريف فقط، بدون تذاكر"}
                </button>
              ))}
            </div>
            {sells && (
              <div data-field="tickets" className="space-y-3">
                {tickets.map((t, i) => (
                  <div key={i} className="rounded-2xl bg-[#F6F4EF] p-3 grid grid-cols-[1fr_96px_120px_auto] gap-2 items-start">
                    <Field label="نوع التذكرة" error={err(`t${i}.name`)}>
                      <input className={input(err(`t${i}.name`))} value={t.name} onBlur={touch(`t${i}.name`)} onChange={(e) => setTickets((x) => x.map((r, j) => (j === i ? { ...r, name: e.target.value } : r)))} placeholder="بالغ، طفل، VIP" maxLength={100} />
                    </Field>
                    <Field label="السعر د.ل" error={err(`t${i}.price`)}>
                      <input inputMode="decimal" className={input(err(`t${i}.price`))} value={t.price} onBlur={touch(`t${i}.price`)} onChange={(e) => setTickets((x) => x.map((r, j) => (j === i ? { ...r, price: e.target.value.replace(/[^\d.]/g, "") } : r)))} />
                    </Field>
                    <Field label="العدد في اليوم" error={err(`t${i}.capacity`)}>
                      <input inputMode="numeric" className={input(err(`t${i}.capacity`))} value={t.capacity_per_day} onBlur={touch(`t${i}.capacity`)} onChange={(e) => setTickets((x) => x.map((r, j) => (j === i ? { ...r, capacity_per_day: e.target.value.replace(/\D/g, "") } : r)))} />
                    </Field>
                    <button type="button" onClick={() => setTickets((x) => x.filter((_, j) => j !== i))} disabled={tickets.length === 1} aria-label="حذف نوع التذكرة" className="mt-7 h-12 w-12 rounded-2xl bg-white text-rose-600 grid place-items-center disabled:opacity-30 cursor-pointer">
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
                {tickets.length < 5 && (
                  <button type="button" onClick={() => setTickets((x) => [...x, { name: "", price: "", capacity_per_day: "" }])} className="h-10 px-4 rounded-full bg-[#00736F]/10 text-[#00736F] text-xs font-black inline-flex items-center gap-1 cursor-pointer">
                    <Plus className="w-4 h-4" aria-hidden="true" /> نوع تذكرة آخر
                  </button>
                )}
              </div>
            )}
          </Section>

          <Section id="s5" n={5} title="الجهة المنظِّمة" sub="لا يظهر للزوار إلا اسم الجهة ورقم الهاتف" done={sections.s5}>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="اسم الجهة" required error={err("organizer_name")}><input data-field="organizer_name" className={input(err("organizer_name"))} value={f.organizer_name} onChange={set("organizer_name")} onBlur={touch("organizer_name")} maxLength={200} /></Field>
              <Field label="نوع الجهة" required error={err("organizer_type")}>
                <select data-field="organizer_type" className={`${input(err("organizer_type"))} cursor-pointer`} value={f.organizer_type} onChange={set("organizer_type")} onBlur={touch("organizer_type")}>
                  <option value="">اختر</option>
                  {ORGANIZER_TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="اسم المسؤول" required error={err("contact_person")}><input data-field="contact_person" className={input(err("contact_person"))} value={f.contact_person} onChange={set("contact_person")} onBlur={touch("contact_person")} maxLength={150} /></Field>
              <Field label="رقم الهاتف" required error={err("contact_phone")} hint="نتصل بكم عليه بعد المراجعة.">
                <input data-field="contact_phone" className={input(err("contact_phone"))} dir="ltr" inputMode="tel" value={f.contact_phone} onBlur={touch("contact_phone")} onChange={(e) => setF((p) => ({ ...p, contact_phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))} placeholder="09xxxxxxxx" />
              </Field>
              <Field label="البريد الإلكتروني" error={err("contact_email")}><input data-field="contact_email" type="email" className={input(err("contact_email"))} dir="ltr" value={f.contact_email} onChange={set("contact_email")} onBlur={touch("contact_email")} maxLength={150} /></Field>
              <Field label="رقم الترخيص أو السجل التجاري" error={err("license_number")}><input data-field="license_number" className={input(err("license_number"))} value={f.license_number} onChange={set("license_number")} onBlur={touch("license_number")} maxLength={100} /></Field>
            </div>
          </Section>

          <section className="bg-white rounded-[28px] p-5 sm:p-7 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-2xl bg-[#D96B27] text-white grid place-items-center"><BadgePercent className="w-5 h-5" aria-hidden="true" /></span>
              <div>
                <h2 className="font-black text-lg text-[#0F172A]">خصم رواد دلّني</h2>
                <p className="text-xs text-slate-500">مقابل عرض فعاليتكم في المنصة؛ يُطبَّق تلقائياً على كل تذكرة</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <input type="range" min={5} max={50} step={5} value={f.proposed_discount} onChange={(e) => setF((p) => ({ ...p, proposed_discount: Number(e.target.value) }))} className="flex-1 accent-[#D96B27]" aria-label="نسبة الخصم" />
              <span className="w-20 h-14 rounded-2xl bg-[#FFF4EC] text-[#B4541A] grid place-items-center text-2xl font-black tabular-nums" dir="ltr">{f.proposed_discount}%</span>
            </div>
          </section>

          {serverError && <div role="alert" className="p-4 rounded-2xl bg-rose-50 text-rose-800 text-sm font-bold flex items-start gap-2"><AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />{serverError}</div>}
          {touched._all && Object.keys(live).length > 0 && (
            <div role="alert" className="p-4 rounded-2xl bg-amber-50 text-amber-900 text-sm font-bold">بقي {Object.keys(live).length} {Object.keys(live).length <= 10 ? "حقول تحتاج" : "حقلاً يحتاج"} تصحيحاً؛ هي مظللة بالأحمر أعلاه.</div>
          )}
          <button type="submit" disabled={sending} className="press w-full h-14 rounded-full bg-[#D96B27] hover:bg-[#C45C1C] disabled:opacity-60 text-white font-black inline-flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-[0_18px_40px_-18px_rgba(217,107,39,0.9)]">
            {sending && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
            إرسال الطلب للمراجعة
          </button>
        </form>

        {/* Live preview and progress */}
        <aside className="lg:sticky lg:top-24 space-y-4">
          <div className="bg-white rounded-[28px] p-5">
            <div className="flex items-center justify-between text-sm font-black text-[#0F172A]">
              <span>اكتمال الطلب</span>
              <span className="tabular-nums text-[#00736F]">{progress}%</span>
            </div>
            <div className="mt-2 h-2.5 rounded-full bg-slate-100 overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
              <div className="h-full rounded-full bg-gradient-to-l from-[#00736F] to-emerald-400 transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
            <ul className="mt-4 space-y-2 text-sm">
              {[["s1", "الفعالية", CalendarDays], ["s2", "المكان والموعد", Building2], ["s3", "الصور", ImagePlus], ["s4", "التذاكر", Ticket], ["s5", "الجهة المنظِّمة", Users]].map(([id, label, Icon]) => {
                const ok = sections[id as keyof typeof sections];
                const I = Icon as typeof Ticket;
                return (
                  <li key={id as string}>
                    <a href={`#${id}`} className="flex items-center gap-2 font-bold text-slate-700 hover:text-[#00736F]">
                      <span className={`w-6 h-6 rounded-full grid place-items-center ${ok ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-400"}`}>{ok ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <I className="w-3.5 h-3.5" aria-hidden="true" />}</span>
                      {label as string}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
          <div>
            <div className="text-xs font-black text-slate-500 mb-2 px-1">هكذا تظهر فعاليتكم للسياح</div>
            <div className="pointer-events-none"><EventCard event={preview} onOpen={() => undefined} /></div>
          </div>
        </aside>
      </main>
      <Footer />
    </div>
  );
}
