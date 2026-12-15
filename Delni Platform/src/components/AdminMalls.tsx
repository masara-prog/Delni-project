import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BadgePercent,
  Camera,
  Check,
  Clock3,
  ImagePlus,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  X,
} from "lucide-react";
import { SectionCard } from "@/components/DashboardShell";
import { apiGetMalls, apiSaveMall } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { hoursLabel, mapMall, openState, MALL_SERVICES, WEEK_DAYS_AR, type Mall } from "@/lib/malls";

const CITIES = ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "سبها", "البيضاء", "طبرق", "درنة", "الخمس", "زليتن", "صبراتة", "زوارة", "غريان", "سرت", "أجدابيا", "غدامس"];
const PHONE = /^(09\d{8}|0[1-8]\d{7,8})$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
// Same rules as the server: a Google Maps link, and a name with letters
const MAPS = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
const LETTERS = /\p{L}{2,}/u;

/**
 * The admin's malls section: the list (search, status) and the add / edit form. Like hotels and restaurants, a mall
 * is never deleted: «موقوف» hides it from tourists and keeps its record.
 */
export function AdminMallsSection({
  renderMapPicker,
  newRequest = 0,
}: {
  /** Goes up when the overview's "إضافة مول" quick action is pressed: the add form opens */
  newRequest?: number;
  // The dashboard's own map picker, so the mall's location is picked the same way as a company's
  renderMapPicker: (props: { city: string; currentUrl: string; onSelect: (url: string) => void; onClose: () => void }) => ReactNode;
}) {
  const [malls, setMalls] = useState<Mall[] | null>(null);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Mall | "new" | null>(null);
  useEffect(() => {
    if (newRequest > 0) setEditing("new");
  }, [newRequest]);
  const [notice, setNotice] = useState<string | null>(null);

  const load = () =>
    apiGetMalls(true)
      .then((rows) => setMalls(rows.map(mapMall)))
      .catch(() => setMalls([]));
  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    const q = query.trim();
    return (malls ?? []).filter((m) => !q || [m.name, m.city, m.address, m.id].some((v) => v.includes(q)));
  }, [malls, query]);

  return (
    <SectionCard
      title={
        <span className="inline-flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#00736F]" aria-hidden="true" />
          <span>المولات والمراكز التجارية</span>
        </span>
      }
      action={
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black cursor-pointer transition"
        >
          <Plus className="w-4 h-4" aria-hidden="true" /> إضافة مول
        </button>
      }
    >
      <div className="space-y-4 text-right">
        {notice && (
          <div role="status" className="p-3 rounded-xl bg-emerald-50 text-emerald-900 text-xs font-bold flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5"><Check className="w-4 h-4" aria-hidden="true" />{notice}</span>
            <button type="button" onClick={() => setNotice(null)} aria-label="إغلاق" className="cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
          </div>
        )}

        <label className="flex items-center gap-2 h-11 px-3 rounded-xl border border-slate-200 bg-white focus-within:border-[#00736F]">
          <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم المول أو المدينة أو رقم القيد" className="flex-1 text-sm outline-none bg-transparent" />
        </label>

        {malls === null ? (
          <div className="py-10 text-center text-sm text-slate-500 inline-flex w-full justify-center items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> جارٍ تحميل المولات…
          </div>
        ) : shown.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">{malls.length === 0 ? "لا توجد مولات مسجلة بعد. أضف أول مول من الزر أعلاه." : "لا توجد نتائج لهذا البحث."}</div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {shown.map((m) => {
              const suspended = m.status === "موقوف";
              const state = openState(m, true);
              return (
                <article key={m.id} className={`rounded-2xl border bg-white overflow-hidden ${suspended ? "border-rose-200 opacity-75" : "border-slate-200"}`}>
                  <div className="relative h-32 bg-slate-100">
                    <img src={m.photos[0]} alt="" className="w-full h-full object-cover" />
                    <span className={`absolute top-2 start-2 text-[11px] font-black px-2 py-0.5 rounded-full ${suspended ? "bg-rose-600 text-white" : "bg-emerald-600 text-white"}`}>
                      {suspended ? "موقوف (مخفي)" : "نشط"}
                    </span>
                    {!suspended && (
                      <span className="absolute top-2 end-2 text-[11px] font-black px-2 py-0.5 rounded-full bg-white/95 text-slate-700">{state.label}</span>
                    )}
                  </div>
                  <div className="p-3.5 space-y-2">
                    <div>
                      <h4 className="font-black text-sm text-slate-900">{m.name}</h4>
                      <p className="text-[11px] text-slate-500 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{m.city} · رقم القيد {m.id}</p>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-slate-600">
                      <span className="inline-flex items-center gap-1"><Clock3 className="w-3.5 h-3.5" aria-hidden="true" />{hoursLabel(m, true)}</span>
                      {m.storesCount ? <span className="inline-flex items-center gap-1"><Store className="w-3.5 h-3.5" aria-hidden="true" />{m.storesCount} محلاً</span> : null}
                      <span className="inline-flex items-center gap-1"><BadgePercent className="w-3.5 h-3.5" aria-hidden="true" />{m.discountPct ? `خصم ${m.discountPct}%` : "بدون خصم"}</span>
                    </div>
                    <div className="text-[11px] text-slate-500">{m.services.length} خدمة · {m.photos.length} صور{m.contractEnd ? ` · العقد حتى ${m.contractEnd}` : ""}</div>
                    <button
                      type="button"
                      onClick={() => setEditing(m)}
                      className="w-full h-9 rounded-xl bg-[#F4F6F8] hover:bg-slate-200 text-slate-800 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" /> تعديل بيانات المول
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {editing && (
        <MallFormModal
          mall={editing === "new" ? null : editing}
          existingIds={(malls ?? []).map((m) => m.id)}
          renderMapPicker={renderMapPicker}
          onClose={() => setEditing(null)}
          onSaved={(message) => {
            setEditing(null);
            setNotice(message);
            load();
          }}
        />
      )}
    </SectionCard>
  );
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-black text-slate-800">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </span>
      {children}
      {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

const input = "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15";

function FormSection({ n, title, sub, children }: { n: number; title: string; sub: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-4">
      <div className="flex items-start gap-3">
        <span className="w-8 h-8 shrink-0 rounded-xl bg-[#00736F] text-white grid place-items-center text-sm font-black">{n}</span>
        <div>
          <h4 className="font-black text-sm text-slate-900">{title}</h4>
          <p className="text-[11px] text-slate-500">{sub}</p>
        </div>
      </div>
      {children}
    </section>
  );
}

function MallFormModal({
  mall,
  existingIds,
  renderMapPicker,
  onClose,
  onSaved,
}: {
  mall: Mall | null;
  existingIds: string[];
  renderMapPicker: (props: { city: string; currentUrl: string; onSelect: (url: string) => void; onClose: () => void }) => ReactNode;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const isNew = !mall;
  const [f, setF] = useState(() => ({
    mall_id: mall?.id ?? "",
    mall_name: mall?.name ?? "",
    city: mall?.city ?? "",
    address: mall?.address ?? "",
    phone_number: mall?.phone ?? "",
    description: mall?.description ?? "",
    opening_time: mall?.openingTime ?? "10:00",
    closing_time: mall?.closingTime ?? "22:00",
    closed_day: mall?.closedDay ?? "",
    hours_note: mall?.hoursNote ?? "",
    stores_count: mall?.storesCount ? String(mall.storesCount) : "",
    floors_count: mall?.floorsCount ? String(mall.floorsCount) : "",
    google_maps_url: mall?.mapsUrl ?? "",
    discount_percentage: mall ? String(mall.discountPct) : "",
    partnership_status: mall?.status === "موقوف" ? "موقوف" : "نشط",
    contract_end_date: mall?.contractEnd ?? "",
  }));
  const [services, setServices] = useState<string[]>(mall?.services ?? []);
  const [customService, setCustomService] = useState("");
  // The stored photo paths; a new picture replaces its slot with a data URL until it is saved
  const [photos, setPhotos] = useState<string[]>(() => {
    const p = mall && !(mall.photos.length === 1 && mall.photos[0] === "/assets/dest-tripoli.jpg") ? [...mall.photos] : [];
    return p;
  });
  const [mapOpen, setMapOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !mapOpen && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, mapOpen]);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const room = 5 - photos.length;
    const picked = Array.from(files).slice(0, room);
    const data = await Promise.all(picked.map((file) => fileToCompressedDataUrl(file).catch(() => "")));
    setPhotos((p) => [...p, ...data.filter(Boolean)].slice(0, 5));
  };

  const toggleService = (s: string) => setServices((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const id = f.mall_id.trim();
    const problems = [
      !id && "رقم القيد",
      (f.mall_name.trim().length < 3 || !LETTERS.test(f.mall_name)) && "اسم المول بالحروف (3 أحرف على الأقل)",
      !f.city && "المدينة",
      photos.length === 0 && "صورة واحدة على الأقل",
    ].filter(Boolean);
    if (problems.length) return setError(`أكمل الحقول التالية: ${problems.join("، ")}.`);
    if (isNew && existingIds.includes(id)) return setError(`رقم القيد ${id} مسجل لمول آخر.`);
    if (f.phone_number && !PHONE.test(f.phone_number)) return setError("رقم الهاتف غير صحيح. مثال: 0912345678 أو 0213330044.");
    if (f.google_maps_url.trim() && !MAPS.test(f.google_maps_url.trim())) return setError("رابط الموقع يجب أن يكون من خرائط Google، أو اختره بزر «من الخريطة».");
    if (f.description.length > 3000) return setError("النبذة أطول من 3000 حرف.");
    if (!TIME.test(f.opening_time) || !TIME.test(f.closing_time)) return setError("اكتب وقت الفتح والإغلاق بصيغة 10:00.");
    if (f.opening_time === f.closing_time) return setError("وقت الفتح ووقت الإغلاق متساويان. للعمل طوال اليوم اختر 00:00 إلى 23:59.");
    const discount = f.discount_percentage === "" ? 0 : Number(f.discount_percentage);
    if (!Number.isInteger(discount) || discount < 0 || discount > 100) return setError("نسبة الخصم بين 0 و100.");

    const body: Record<string, any> = {
      ...f,
      mall_id: id,
      mall_name: f.mall_name.trim(),
      closed_day: f.closed_day || "",
      stores_count: f.stores_count ? Number(f.stores_count) : null,
      floors_count: f.floors_count ? Number(f.floors_count) : null,
      discount_percentage: discount,
      contract_end_date: f.contract_end_date || null,
      services,
    };
    // Every slot is sent: a kept photo is its stored path (kept as it is), a removed one is sent empty and cleared
    for (let i = 0; i < 5; i++) body[`mall_image_${i + 1}`] = photos[i] ?? "";

    setSaving(true);
    const res = await apiSaveMall(body, isNew);
    setSaving(false);
    if (!res.success) return setError(res.error || "تعذّر حفظ المول. حاول مرة أخرى.");
    onSaved(isNew ? `تمت إضافة ${body.mall_name}، وظهر للسياح في صفحة المولات.` : `حُفظت تعديلات ${body.mall_name}.`);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-[#F4F6F8] rounded-3xl overflow-hidden my-6 animate-dialog-in"
        aria-label={isNew ? "إضافة مول" : `تعديل ${mall?.name}`}
      >
        <div className="p-5 bg-[#0B1424] text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center"><ShoppingBag className="w-5 h-5" aria-hidden="true" /></span>
            <div>
              <h3 className="text-lg font-black">{isNew ? "إضافة مول أو مركز تجاري" : `تعديل: ${mall?.name}`}</h3>
              <p className="text-xs text-white/70">يظهر للسياح في المنصة والتطبيق مرتّباً حسب قربه منهم.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[72vh] overflow-y-auto">
          <FormSection n={1} title="بيانات المول" sub="الاسم ورقم القيد والتواصل">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="اسم المول" required><input className={input} value={f.mall_name} onChange={set("mall_name")} placeholder="مثال: مركز الواحة التجاري" /></Field>
              <Field label="رقم القيد" required hint={isNew ? "رقم القيد البلدي أو السجل التجاري. لا يتغير بعد الحفظ." : "لا يمكن تغيير رقم القيد."}>
                <input className={`${input} font-mono ${!isNew ? "bg-slate-100 text-slate-500" : ""}`} value={f.mall_id} onChange={set("mall_id")} readOnly={!isNew} dir="ltr" placeholder="MALL-001" />
              </Field>
              <Field label="رقم الهاتف" hint="09xxxxxxxx أو رقم أرضي">
                <input className={input} value={f.phone_number} onChange={(e) => setF((p) => ({ ...p, phone_number: e.target.value.replace(/\D/g, "").slice(0, 10) }))} dir="ltr" inputMode="tel" autoComplete="off" />
              </Field>
              <Field label="حالة الظهور">
                <div className="grid grid-cols-2 gap-2">
                  {(["نشط", "موقوف"] as const).map((s) => (
                    <button key={s} type="button" aria-pressed={f.partnership_status === s} onClick={() => setF((p) => ({ ...p, partnership_status: s }))}
                      className={`h-11 rounded-xl text-sm font-black border cursor-pointer transition ${f.partnership_status === s ? (s === "نشط" ? "bg-emerald-600 border-emerald-600 text-white" : "bg-rose-600 border-rose-600 text-white") : "bg-white border-slate-200 text-slate-600"}`}>
                      {s === "نشط" ? "نشط (ظاهر)" : "موقوف (مخفي)"}
                    </button>
                  ))}
                </div>
              </Field>
              <div className="sm:col-span-2">
                <Field label="نبذة عن المول" hint="ما الذي يميزه؟ نوع المحلات، الطوابق، الإطلالة…">
                  <textarea className={`${input} h-24 py-2.5 resize-y`} value={f.description} onChange={set("description")} maxLength={3000} />
                </Field>
              </div>
            </div>
          </FormSection>

          <FormSection n={2} title="الموقع" sub="يُستخدم لترتيب المولات حسب قربها من السائح">
            <div className="grid sm:grid-cols-2 gap-3">
              <Field label="المدينة" required>
                <select className={`${input} cursor-pointer`} value={f.city} onChange={set("city")}>
                  <option value="">اختر المدينة</option>
                  {[...new Set([...(f.city && !CITIES.includes(f.city) ? [f.city] : []), ...CITIES])].map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="العنوان"><input className={input} value={f.address} onChange={set("address")} placeholder="مثال: طريق الشط، قرب برج طرابلس" /></Field>
              <div className="sm:col-span-2">
                <Field label="رابط الموقع على خرائط Google" hint="الأفضل اختيار الموقع من الخريطة، حتى تُحسب المسافة بدقة.">
                  <div className="flex gap-2">
                    <input className={`${input} flex-1 font-mono text-xs`} value={f.google_maps_url} onChange={set("google_maps_url")} dir="ltr" placeholder="https://maps.google.com/?q=…" />
                    <button type="button" onClick={() => setMapOpen(true)} className="shrink-0 h-11 px-3.5 rounded-xl bg-[#00736F]/10 text-[#00736F] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#00736F]/15">
                      <MapPin className="w-4 h-4" aria-hidden="true" /> من الخريطة
                    </button>
                  </div>
                </Field>
              </div>
            </div>
          </FormSection>

          <FormSection n={3} title="ساعات العمل" sub="تظهر للسائح عبارة «مفتوح الآن» أو «مغلق الآن» حسب توقيت ليبيا">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Field label="يفتح" required><input type="time" className={input} value={f.opening_time} onChange={set("opening_time")} dir="ltr" /></Field>
              <Field label="يغلق" required hint="بعد منتصف الليل؟ اكتب 01:00 مثلاً"><input type="time" className={input} value={f.closing_time} onChange={set("closing_time")} dir="ltr" /></Field>
              <div className="col-span-2">
                <Field label="يوم الإغلاق الأسبوعي">
                  <select className={`${input} cursor-pointer`} value={f.closed_day} onChange={set("closed_day")}>
                    <option value="">لا يوجد، يعمل كل الأيام</option>
                    {WEEK_DAYS_AR.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </Field>
              </div>
              <div className="col-span-2 sm:col-span-4">
                <Field label="ملاحظة على المواعيد" hint="اختياري، مثل: يوم الجمعة يفتح بعد صلاة العصر"><input className={input} value={f.hours_note} onChange={set("hours_note")} maxLength={200} /></Field>
              </div>
            </div>
            <button type="button" onClick={() => setF((p) => ({ ...p, opening_time: "00:00", closing_time: "23:59" }))} className="text-xs font-black text-[#00736F] underline underline-offset-2 cursor-pointer">
              يعمل 24 ساعة
            </button>
          </FormSection>

          <FormSection n={4} title="الخدمات والحجم" sub="اختر ما يتوفر داخل المول">
            <div className="flex flex-wrap gap-2">
              {[...MALL_SERVICES.map((s) => s.ar), ...services.filter((s) => !MALL_SERVICES.some((x) => x.ar === s))].map((s) => {
                const on = services.includes(s);
                const Icon = MALL_SERVICES.find((x) => x.ar === s)?.icon ?? Store;
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => toggleService(s)}
                    className={`h-9 px-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition ${on ? "bg-[#00736F] border-[#00736F] text-white" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}>
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />{s}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input className={`${input} flex-1`} value={customService} onChange={(e) => setCustomService(e.target.value)} placeholder="خدمة أخرى غير موجودة في القائمة" maxLength={100}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    const v = customService.trim();
                    if (v && !services.includes(v)) setServices((p) => [...p, v]);
                    setCustomService("");
                  }
                }} />
              <button type="button" onClick={() => { const v = customService.trim(); if (v && !services.includes(v)) setServices((p) => [...p, v]); setCustomService(""); }}
                className="shrink-0 h-11 px-4 rounded-xl bg-white border border-slate-200 text-xs font-black cursor-pointer hover:bg-slate-50">إضافة</button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <Field label="عدد المحلات"><span className="relative block"><Store className="w-4 h-4 absolute top-3.5 right-3 text-slate-400" aria-hidden="true" /><input type="number" min={1} max={2000} className={`${input} pr-9`} value={f.stores_count} onChange={set("stores_count")} /></span></Field>
              <Field label="عدد الطوابق"><span className="relative block"><Layers className="w-4 h-4 absolute top-3.5 right-3 text-slate-400" aria-hidden="true" /><input type="number" min={1} max={50} className={`${input} pr-9`} value={f.floors_count} onChange={set("floors_count")} /></span></Field>
              <Field label="خصم رواد دلّني %"><span className="relative block"><BadgePercent className="w-4 h-4 absolute top-3.5 right-3 text-slate-400" aria-hidden="true" /><input type="number" min={0} max={100} className={`${input} pr-9`} value={f.discount_percentage} onChange={set("discount_percentage")} placeholder="0" /></span></Field>
              <Field label="نهاية عقد الترويج"><input type="date" className={input} value={f.contract_end_date} onChange={set("contract_end_date")} /></Field>
            </div>
          </FormSection>

          <FormSection n={5} title="صور المول" sub="حتى 5 صور. الأولى هي الصورة الرئيسية في القائمة">
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
              {photos.map((p, i) => (
                <div key={i} className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 group">
                  <img src={p} alt="" className="w-full h-full object-cover" />
                  {i === 0 && <span className="absolute bottom-1 start-1 text-[10px] font-black bg-[#00736F] text-white px-1.5 py-0.5 rounded-md">الرئيسية</span>}
                  <div className="absolute top-1 end-1 flex gap-1">
                    {i > 0 && (
                      <button type="button" onClick={() => setPhotos((x) => [x[i], ...x.filter((_, j) => j !== i)])} title="اجعلها الرئيسية"
                        className="w-7 h-7 rounded-lg bg-white/95 text-slate-700 grid place-items-center cursor-pointer"><Camera className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">اجعلها الرئيسية</span></button>
                    )}
                    <button type="button" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} title="حذف الصورة"
                      className="w-7 h-7 rounded-lg bg-white/95 text-rose-600 grid place-items-center cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">حذف الصورة</span></button>
                  </div>
                </div>
              ))}
              {photos.length < 5 && (
                <button type="button" onClick={() => fileRef.current?.click()}
                  className="aspect-[4/3] rounded-xl border-2 border-dashed border-slate-300 hover:border-[#00736F] bg-white text-slate-500 hover:text-[#00736F] grid place-items-center cursor-pointer transition">
                  <span className="text-center"><ImagePlus className="w-6 h-6 mx-auto" aria-hidden="true" /><span className="text-[11px] font-black">إضافة صور</span></span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </FormSection>
        </div>

        <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-3">
          {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold">{error}</div>}
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <button type="button" onClick={onClose} className="h-11 px-6 rounded-xl bg-[#F4F6F8] hover:bg-slate-200 text-slate-700 text-sm font-black cursor-pointer">إلغاء</button>
            <button type="submit" disabled={saving} className={`h-11 px-8 rounded-xl text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 ${f.partnership_status === "موقوف" ? "bg-rose-600 hover:bg-rose-700" : "bg-[#00736F] hover:bg-teal-900"}`}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {isNew ? "إضافة المول" : f.partnership_status === "موقوف" ? "حفظ وإيقاف المول" : "حفظ التعديلات"}
            </button>
          </div>
        </div>
      </form>

      {mapOpen && renderMapPicker({ city: f.city || "طرابلس", currentUrl: f.google_maps_url, onSelect: (url) => setF((p) => ({ ...p, google_maps_url: url })), onClose: () => setMapOpen(false) })}
    </div>
  );
}
