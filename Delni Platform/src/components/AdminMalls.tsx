import { BackClose } from "@/components/BackClose";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CoverPicker } from "@/components/AdminFormKit";
import { platformNotify } from "@/components/PlatformAlert";
import {
  AlertCircle,
  Camera,
  Check,
  CloudUpload,
  CornerDownLeft,
  Eye,
  EyeOff,
  Clock3,
  ImagePlus,
  Layers,
  Loader2,
  MapPin,
  Pencil,
  Mail,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  X,
  CheckCircle2,
} from "lucide-react";
import { SectionCard } from "@/components/DashboardShell";
import { ChipFiltered } from "@/components/ChipFilters";
import { CONTRACT_KNOWN, contractChip } from "@/lib/adminChips";
import { apiGetMalls, apiSaveMall } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { hoursLabel, mapMall, openState, MALL_SERVICES, type Mall } from "@/lib/malls";
import { enterToNextField, focusFirstInvalid } from "@/lib/formKeys";

const CITIES = ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "سبها", "البيضاء", "طبرق", "درنة", "الخمس", "زليتن", "صبراتة", "زوارة", "غريان", "سرت", "أجدابيا", "غدامس"];
const PHONE = /^(09\d{8}|0[1-8]\d{7,8})$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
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
      .then((rows) => setMalls(rows.map(mapMall).reverse())) // the server lists oldest first; the admin sees the newest on top
      .catch(() => setMalls([]));
  useEffect(() => {
    load();
  }, []);

  const shown = useMemo(() => {
    const q = query.trim();
    return (malls ?? []).filter((m) => !q || [m.name, m.city, m.id].some((v) => v.includes(q)));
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
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم المول أو المدينة أو رقم التعاقد" className="flex-1 text-sm outline-none bg-transparent" />
        </label>

        {malls === null ? (
          <div className="py-10 text-center text-sm text-slate-500 inline-flex w-full justify-center items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> جارٍ تحميل المولات…
          </div>
        ) : shown.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">{malls.length === 0 ? "لا توجد مولات مسجلة بعد. أضف أول مول من الزر أعلاه." : "لا توجد نتائج لهذا البحث."}</div>
        ) : (
          <ChipFiltered items={shown} groups={[{ key: "city", label: "المدينة", of: (m: Mall) => m.city }, { key: "status", label: "الحالة", of: (m: Mall) => (m.status === "موقوف" ? "موقوف" : "نشط"), known: ["نشط", "موقوف"] }, { key: "contract", label: "العقد", of: (m: Mall) => contractChip(m.contractEnd), known: CONTRACT_KNOWN }]}>{(chipped) => (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {chipped.map((m) => {
              const suspended = m.status === "موقوف";
              const state = openState(m, true);
              return (
                <article key={m.id} className={`rounded-2xl border bg-white overflow-hidden ${suspended ? "border-rose-200 opacity-75" : "border-slate-200"}`}>
                  <div className="relative h-32 bg-slate-100">
                    <img loading="lazy" decoding="async" src={m.photos[0]} alt="" className="w-full h-full object-cover" />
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
                      <p className="text-[11px] text-slate-500 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{m.city} · رقم التعاقد {m.id}</p>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-bold text-slate-600">
                      <span className="inline-flex items-center gap-1"><Clock3 className="w-3.5 h-3.5" aria-hidden="true" />{hoursLabel(m, true)}</span>
                      {m.storesCount ? <span className="inline-flex items-center gap-1"><Store className="w-3.5 h-3.5" aria-hidden="true" />{m.storesCount} محلاً</span> : null}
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
          )}</ChipFiltered>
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
            platformNotify(message);
            load();
          }}
        />
      )}
    </SectionCard>
  );
}

/** The add form alone, opened from the overview's «إضافة مول» quick action without leaving the overview */
export function MallAddDialog({
  renderMapPicker,
  onClose,
}: {
  renderMapPicker: (props: { city: string; currentUrl: string; onSelect: (url: string) => void; onClose: () => void }) => ReactNode;
  onClose: () => void;
}) {
  const [ids, setIds] = useState<string[]>([]);
  useEffect(() => {
    apiGetMalls(true).then((rows) => setIds(rows.map(mapMall).map((m) => m.id))).catch(() => {});
  }, []);
  return (
    <MallFormModal
      mall={null}
      existingIds={ids}
      renderMapPicker={renderMapPicker}
      onClose={onClose}
      onSaved={(message) => {
        platformNotify(message);
        onClose();
      }}
    />
  );
}

/* ===================== The add / edit form ===================== */

const input =
  "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none transition focus:border-[#00736F] focus:ring-4 focus:ring-[#00736F]/10";
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/]*$/;
const WORDS = /\p{L}{3,}/u;
const HOUR_PRESETS = [
  { label: "10 ص – 10 م", o: "10:00", c: "22:00" },
  { label: "9 ص – 11 م", o: "09:00", c: "23:00" },
  { label: "10 ص – 1 ص", o: "10:00", c: "01:00" },
  { label: "24 ساعة", o: "00:00", c: "23:59" },
];
const todayLibya = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tripoli" }).format(new Date());

/** A field with its label, and under it either the error (red) or the hint (grey). */
function Field({ label, hint, required, error, children, className = "" }: { label: string; hint?: ReactNode; required?: boolean; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <span className="text-xs font-black text-slate-800">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </span>
      {children}
      {error ? (
        <span role="alert" className="ex-pop flex items-center gap-1 text-[11px] font-bold text-rose-600">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {error}
        </span>
      ) : hint ? (
        <span className="block text-[11px] text-slate-500">{hint}</span>
      ) : null}
    </label>
  );
}

/** A numbered section that turns green with a tick once it is complete, and pink while one of its fields is wrong. */
function FormSection({ n, title, sub, done, bad, children }: { n: number; title: string; sub: string; done: boolean; bad?: boolean; children: ReactNode }) {
  return (
    <section
      className={`ex-sec rounded-3xl bg-white p-4 sm:p-5 space-y-4 ring-1 transition-shadow ${bad ? "ring-rose-200 shadow-[0_12px_30px_-22px_rgba(225,29,72,.6)]" : "ring-slate-200/70"}`}
      style={{ animationDelay: `${n * 60}ms` }}
    >
      <div className="flex items-start gap-3">
        <span className={`w-8 h-8 shrink-0 rounded-full grid place-items-center text-xs font-black transition-colors duration-300 ${done ? "bg-emerald-500 text-white" : bad ? "bg-rose-100 text-rose-600" : "bg-slate-100 text-slate-500"}`}>
          {done ? <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" /> : n}
        </span>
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
    phone_number: mall?.phone ?? "",
    email: mall?.email ?? "",
    description: mall?.description ?? "",
    opening_time: mall?.openingTime ?? "10:00",
    closing_time: mall?.closingTime ?? "22:00",
    stores_count: mall?.storesCount ? String(mall.storesCount) : "",
    floors_count: mall?.floorsCount ? String(mall.floorsCount) : "",
    google_maps_url: mall?.mapsUrl ?? "",
    partnership_status: mall?.status === "موقوف" ? "موقوف" : "نشط",
    contract_end_date: mall?.contractEnd ?? "",
  }));
  const [services, setServices] = useState<string[]>(mall?.services ?? []);
  // The stored photo paths; a new picture replaces its slot with a data URL until it is saved
  const [photos, setPhotos] = useState<string[]>(() => (mall && !(mall.photos.length === 1 && mall.photos[0] === "/assets/dest-tripoli.jpg") ? [...mall.photos] : []));
  const [mapOpen, setMapOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Numbers the server said are taken (a mall the list did not load, or one added meanwhile)
  const [takenIds, setTakenIds] = useState<string[]>([]);
  // A field shows its error once the admin has left it, or after a save was tried
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [shake, setShake] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const digits = (k: keyof typeof f, max: number) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value.replace(/\D/g, "").slice(0, max) }));
  const leave = (k: string) => () => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));


  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).filter((x) => x.type.startsWith("image/")).slice(0, 5 - photos.length);
    const data = await Promise.all(picked.map((file) => fileToCompressedDataUrl(file).catch(() => "")));
    setPhotos((p) => [...p, ...data.filter(Boolean)].slice(0, 5));
    setTouched((t) => ({ ...t, photos: true }));
  };
  const toggleService = (s: string) => setServices((p) => (p.includes(s) ? p.filter((x) => x !== s) : [...p, s]));

  // Every rule, the same as the server's, with the message shown under the field
  const id = f.mall_id.trim();
  const name = f.mall_name.trim();
  const stores = Number(f.stores_count);
  const floors = Number(f.floors_count);
  const errs: Record<string, string> = {
    mall_name: !name ? "اكتب اسم المول" : name.length < 3 ? "الاسم قصير، 3 أحرف على الأقل" : !LETTERS.test(name) ? "اكتب الاسم بالحروف، لا بالأرقام فقط" : "",
    mall_id: !isNew
      ? ""
      : !id
        ? "اكتب رقم التعاقد"
        : id.length < 2
          ? "رقم التعاقد قصير"
          : !ID_RE.test(id)
            ? "أحرف إنجليزية وأرقام وشرطة فقط، مثل MALL-001"
            : [...existingIds, ...takenIds].some((x) => x.trim().toLowerCase() === id.toLowerCase())
              ? `رقم التعاقد ${id} مسجل لمول آخر. لكل مول رقم واحد لا يتكرر`
              : "",
    phone_number: f.phone_number && !PHONE.test(f.phone_number) ? "رقم غير صحيح. مثال: 0912345678 أو 0213330044" : "",
    email: f.email.trim() && !EMAIL.test(f.email.trim()) ? "بريد غير صحيح. مثال: info@mall.ly" : "",
    description: f.description.trim() && !WORDS.test(f.description) ? "اكتب النبذة بكلمات مفهومة" : "",
    city: !f.city ? "اختر المدينة" : "",
    google_maps_url: f.google_maps_url.trim() && !MAPS.test(f.google_maps_url.trim()) ? "الرابط يجب أن يكون من خرائط Google، أو اختر الموقع من الخريطة" : "",
    opening_time: !TIME.test(f.opening_time) ? "اختر وقت الفتح" : "",
    closing_time: !TIME.test(f.closing_time) ? "اختر وقت الإغلاق" : f.opening_time === f.closing_time ? "يساوي وقت الفتح. للعمل طوال اليوم اختر «24 ساعة»" : "",
    stores_count: f.stores_count && !(stores >= 1 && stores <= 2000) ? "من 1 إلى 2000 محل" : "",
    floors_count: f.floors_count && !(floors >= 1 && floors <= 50) ? "من 1 إلى 50 طابقاً" : "",
    contract_end_date:
      f.contract_end_date && f.contract_end_date !== (mall?.contractEnd ?? "") && f.contract_end_date < todayLibya() ? "تاريخ نهاية العقد لا يكون في الماضي" : "",
    photos: photos.length === 0 ? "أضف صورة واحدة على الأقل للمول" : "",
  };
  const show = (k: string) => ((tried || touched[k]) && errs[k] ? errs[k] : "");
  const bad = (k: string) => !!show(k);
  const ring = (k: string) => (bad(k) ? "!border-rose-400 !ring-4 !ring-rose-100" : "");
  const inv = (k: string) => ({ "aria-invalid": bad(k) || undefined, onBlur: leave(k) });

  const groups = {
    info: ["mall_name", "mall_id", "phone_number", "description"],
    place: ["city", "google_maps_url"],
    hours: ["opening_time", "closing_time"],
    size: ["stores_count", "floors_count", "contract_end_date", "email"],
    photos: ["photos"],
  };
  const ok = (keys: string[]) => keys.every((k) => !errs[k]);
  const steps = [ok(groups.info), ok(groups.place), ok(groups.hours), ok(groups.size) && (services.length > 0 || !!f.stores_count), ok(groups.photos)];
  const doneCount = steps.filter(Boolean).length;
  const groupBad = (keys: string[]) => keys.some(bad);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError(null);
    const count = Object.values(errs).filter(Boolean).length;
    if (count) {
      // The message itself is worked out live from the fields (it shrinks as they are fixed)
      setShake((s) => s + 1);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    const body: Record<string, any> = {
      ...f,
      mall_id: id,
      mall_name: name,
      description: f.description.trim(),
      google_maps_url: f.google_maps_url.trim(),
      stores_count: f.stores_count ? stores : null,
      floors_count: f.floors_count ? floors : null,
      contract_end_date: f.contract_end_date || null,
      email: f.email.trim(),
      services,
    };
    // Every slot is sent: a kept photo is its stored path (kept as it is), a removed one is sent empty and cleared
    for (let i = 0; i < 5; i++) body[`mall_image_${i + 1}`] = photos[i] ?? "";

    setSaving(true);
    const res = await apiSaveMall(body, isNew);
    setSaving(false);
    if (!res.success) {
      setShake((s) => s + 1);
      // The number is already used: mark the field itself, not only the message at the bottom
      if (isNew && /رقم التعاقد/.test(res.error || "")) {
        setTakenIds((t) => [...t, id]);
        setTouched((t) => ({ ...t, mall_id: true }));
        return setError(`رقم التعاقد ${id} مسجل لمول آخر. اكتب رقماً غيره.`);
      }
      return setError(res.error || "تعذّر حفظ المول. حاول مرة أخرى.");
    }
    onSaved(isNew ? `تمت إضافة ${body.mall_name}، وظهر للسياح في صفحة المولات.` : `حُفظت تعديلات ${body.mall_name}.`);
  };

  const timesOk = TIME.test(f.opening_time) && TIME.test(f.closing_time);
  const preview = { openingTime: f.opening_time, closingTime: f.closing_time } as Mall;

  const wrong = Object.values(errs).filter(Boolean).length;
  const liveError = tried && wrong ? (wrong === 1 ? "بقي حقل واحد يحتاج تصحيحاً، وهو محدد باللون الأحمر." : `بقيت ${wrong} حقول تحتاج تصحيحاً، وهي محددة باللون الأحمر.`) : error;
  return (
    <div className="fixed inset-0 z-50 bg-[#0B1424]/70 backdrop-blur-md grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl">
      <BackClose onClose={onClose} />
      <form
        ref={formRef}
        onSubmit={submit}
        onKeyDown={enterToNextField}
        noValidate
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-[#F4F6F8] rounded-[28px] overflow-hidden my-6 animate-dialog-in text-right shadow-[0_40px_100px_-30px_rgba(0,0,0,.6)]"
        aria-label={isNew ? "إضافة مول" : `تعديل ${mall?.name}`}
      >
        {/* Header: the mall's colours, with the form's progress in five steps */}
        <div className="relative overflow-hidden text-white" style={{ background: "linear-gradient(120deg,#0B1424,#0B4F4C 50%,#00736F 80%,#14B8A6)" }}>
          <ShoppingBag aria-hidden className="mf-float absolute -left-6 -top-6 w-40 h-40 text-white/[0.06]" />
          <Store aria-hidden className="mf-float absolute left-40 -bottom-8 w-28 h-28 text-white/[0.05]" style={{ animationDelay: "1.5s" }} />
          <div className="relative p-5 sm:p-6 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/25 grid place-items-center"><ShoppingBag className="w-6 h-6" aria-hidden="true" /></span>
              <div>
                <h3 className="text-xl font-black tracking-[-0.01em]">{isNew ? "إضافة مول أو مركز تجاري" : `تعديل: ${mall?.name}`}</h3>
                <p className="text-xs text-white/75 mt-0.5">يظهر للسياح في المنصة والتطبيق، مرتّباً حسب قربه منهم.</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer transition"><X className="w-4 h-4" aria-hidden="true" /></button>
          </div>
          <div className="relative px-5 sm:px-6 pb-5">
            <div className="flex items-center justify-between text-[11px] font-bold text-white/80 mb-1.5">
              <span>اكتمل {doneCount} من 5</span>
              <span>{doneCount === 5 ? "جاهز للحفظ" : "أكمل الأقسام لتظهر بطاقة المول كاملة"}</span>
            </div>
            <div className="flex gap-1.5">
              {steps.map((s, i) => (
                <span key={i} className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden">
                  <span className="block h-full rounded-full bg-white transition-[width] duration-500" style={{ width: s ? "100%" : "0%" }} />
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_300px] gap-4 p-4 sm:p-5 max-h-[68vh] overflow-y-auto">
          <div className="space-y-4 min-w-0">
            <FormSection n={1} title="بيانات المول" sub="الاسم ورقم التعاقد ووسيلة التواصل" done={steps[0]} bad={groupBad(groups.info)}>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="اسم المول" required error={show("mall_name")}>
                  <input className={`${input} ${ring("mall_name")}`} value={f.mall_name} onChange={set("mall_name")} {...inv("mall_name")} maxLength={200} placeholder="مثال: مركز الواحة التجاري" autoFocus={isNew} />
                </Field>
                <Field label="رقم التعاقد" required error={show("mall_id")} hint={!isNew ? "لا يمكن تغيير رقم التعاقد." : id && !errs.mall_id ? <span className="inline-flex items-center gap-1 text-emerald-700 font-bold"><CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />الرقم متاح، ولا يتكرر لمول آخر. لا يتغير بعد الحفظ.</span> : "كما في العقد الورقي، وهو رقم السجل. لا يتكرر ولا يتغير بعد الحفظ."}>
                  <input
                    className={`${input} font-mono ${ring("mall_id")} ${!isNew ? "bg-slate-100 text-slate-500" : ""}`}
                    value={f.mall_id}
                    onChange={(e) => setF((p) => ({ ...p, mall_id: e.target.value.replace(/\s/g, "").slice(0, 50) }))}
                    {...inv("mall_id")}
                    readOnly={!isNew}
                    dir="ltr"
                    placeholder="MALL-001"
                  />
                </Field>
                <Field label="رقم الهاتف" error={show("phone_number")} hint="09xxxxxxxx أو رقم أرضي مثل 0213330044">
                  <span className="relative block">
                    <Phone className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 text-slate-400" aria-hidden="true" />
                    <input className={`${input} !pl-9 ${ring("phone_number")}`} value={f.phone_number} onChange={digits("phone_number", 10)} {...inv("phone_number")} dir="ltr" inputMode="tel" autoComplete="off" placeholder="0912345678" />
                  </span>
                </Field>
                <Field label="نبذة عن المول" error={show("description")} hint={`${f.description.length} / 3000 · ما الذي يميزه؟ نوع المحلات، الإطلالة…`} className="sm:col-span-2">
                  <textarea className={`${input} h-24 py-2.5 resize-y leading-7 ${ring("description")}`} value={f.description} onChange={set("description")} {...inv("description")} maxLength={3000} placeholder="مثال: مركز تسوّق عائلي في قلب المدينة، فيه ماركات عالمية وقاعة طعام وألعاب للأطفال." />
                </Field>
              </div>
            </FormSection>

            <FormSection n={2} title="الموقع" sub="يُستخدم لترتيب المولات حسب قربها من السائح" done={steps[1]} bad={groupBad(groups.place)}>
              <div className="grid sm:grid-cols-[200px_1fr] gap-3">
                <Field label="المدينة" required error={show("city")}>
                  <select className={`${input} cursor-pointer ${ring("city")}`} value={f.city} onChange={set("city")} {...inv("city")}>
                    <option value="">اختر المدينة</option>
                    {[...new Set([...(f.city && !CITIES.includes(f.city) ? [f.city] : []), ...CITIES])].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="رابط الموقع على خرائط Google" error={show("google_maps_url")} hint="الأفضل اختيار الموقع من الخريطة، حتى تُحسب المسافة بدقة.">
                  <div className="flex gap-2">
                    <input className={`${input} flex-1 font-mono text-xs ${ring("google_maps_url")}`} value={f.google_maps_url} onChange={set("google_maps_url")} {...inv("google_maps_url")} dir="ltr" placeholder="https://maps.google.com/?q=…" />
                    <button type="button" onClick={() => setMapOpen(true)} className="shrink-0 h-11 px-3.5 rounded-xl bg-[#00736F]/10 text-[#00736F] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#00736F]/15 active:scale-[0.97] transition">
                      <MapPin className="w-4 h-4" aria-hidden="true" /> من الخريطة
                    </button>
                  </div>
                </Field>
              </div>
            </FormSection>

            <FormSection n={3} title="ساعات العمل" sub="يرى السائح «مفتوح الآن» أو «مغلق الآن» حسب توقيت ليبيا" done={steps[2]} bad={groupBad(groups.hours)}>
              <div className="flex flex-wrap gap-2">
                {HOUR_PRESETS.map((h) => {
                  const on = f.opening_time === h.o && f.closing_time === h.c;
                  return (
                    <button key={h.label} type="button" aria-pressed={on} onClick={() => setF((p) => ({ ...p, opening_time: h.o, closing_time: h.c }))}
                      className={`h-9 px-3.5 rounded-full text-xs font-black border cursor-pointer transition active:scale-[0.96] inline-flex items-center gap-1.5 ${on ? "bg-[#00736F] border-[#00736F] text-white shadow-[0_8px_18px_-10px_rgba(0,115,111,.9)]" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}>
                      <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />{h.label}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <Field label="يفتح" required error={show("opening_time")}><input type="time" className={`${input} ${ring("opening_time")}`} value={f.opening_time} onChange={set("opening_time")} {...inv("opening_time")} dir="ltr" /></Field>
                <Field label="يغلق" required error={show("closing_time")} hint="بعد منتصف الليل؟ اختر 01:00 مثلاً"><input type="time" className={`${input} ${ring("closing_time")}`} value={f.closing_time} onChange={set("closing_time")} {...inv("closing_time")} dir="ltr" /></Field>
              </div>
            </FormSection>

            <FormSection n={4} title="الخدمات والحجم" sub="اختر ما يتوفر داخل المول" done={steps[3]} bad={groupBad(groups.size)}>
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-black text-slate-700">الخدمات</span>
                <span className="text-[11px] font-bold text-slate-500">{services.length ? `${services.length} مختارة` : "اختر ما ينطبق"}</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {[...MALL_SERVICES.map((s) => s.ar), ...services.filter((s) => !MALL_SERVICES.some((x) => x.ar === s))].map((s) => {
                  const on = services.includes(s);
                  const Icon = MALL_SERVICES.find((x) => x.ar === s)?.icon ?? Store;
                  return (
                    <button key={s} type="button" aria-pressed={on} onClick={() => toggleService(s)}
                      className={`h-9 ps-2 pe-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition active:scale-[0.96] ${on ? "bg-[#00736F] border-transparent text-white shadow-[0_8px_18px_-10px_rgba(0,115,111,.9)]" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}>
                      <span className={`w-6 h-6 rounded-full grid place-items-center ${on ? "bg-white/20" : "bg-slate-100 text-[#00736F]"}`}>
                        {on ? <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" /> : <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                      </span>
                      {s}
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <Field label="عدد المحلات" error={show("stores_count")}>
                  <span className="relative block"><Store className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-3 text-slate-400" aria-hidden="true" /><input className={`${input} pr-9 ${ring("stores_count")}`} value={f.stores_count} onChange={digits("stores_count", 4)} {...inv("stores_count")} inputMode="numeric" placeholder="مثال: 120" /></span>
                </Field>
                <Field label="عدد الطوابق" error={show("floors_count")}>
                  <span className="relative block"><Layers className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-3 text-slate-400" aria-hidden="true" /><input className={`${input} pr-9 ${ring("floors_count")}`} value={f.floors_count} onChange={digits("floors_count", 2)} {...inv("floors_count")} inputMode="numeric" placeholder="مثال: 3" /></span>
                </Field>
                <Field label="نهاية عقد الترويج" error={show("contract_end_date")} className="col-span-2 sm:col-span-1">
                  <input type="date" className={`${input} ${ring("contract_end_date")}`} value={f.contract_end_date} onChange={set("contract_end_date")} {...inv("contract_end_date")} min={isNew ? todayLibya() : undefined} />
                </Field>
                <Field label="بريد إدارة المول لتذكيرات العقد" error={show("email")} hint="اختياري · تصلهم عليه تذكيرات العقد: قبل شهرين، وقبل شهر، والإيقاف قبل أسبوعين. لا يظهر للسياح" className="col-span-2 sm:col-span-3">
                  <span className="relative block">
                    <Mail className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 text-slate-400" aria-hidden="true" />
                    <input type="email" className={`${input} !pl-9 ${ring("email")}`} value={f.email} onChange={set("email")} {...inv("email")} dir="ltr" autoComplete="off" placeholder="info@mall.ly" maxLength={100} />
                  </span>
                </Field>
              </div>
            </FormSection>

            <FormSection n={5} title="صور المول" sub="حتى 5 صور. واختر صورة الغلاف التي تظهر أولاً" done={steps[4]} bad={bad("photos")}>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
                className={`rounded-2xl transition ${dragOver ? "ring-2 ring-offset-2 ring-[#00736F] bg-teal-50/60" : ""}`}
              >
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {photos.map((p, i) => (
                    <div key={i} className="ex-pop group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 ring-1 ring-black/5">
                      <img loading="lazy" decoding="async" src={p} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      {i === 0 && <span className="absolute bottom-1 start-1 text-[10px] font-black bg-[#00736F] text-white px-1.5 py-0.5 rounded-md">الغلاف</span>}
                      <div className="absolute top-1 end-1 flex gap-1">
                        {i > 0 && (
                          <button type="button" onClick={() => setPhotos((x) => [x[i], ...x.filter((_, j) => j !== i)])} title="اجعلها الغلاف"
                            className="w-7 h-7 rounded-lg bg-white/95 text-slate-700 grid place-items-center cursor-pointer"><Camera className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">اجعلها الغلاف</span></button>
                        )}
                        <button type="button" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} title="حذف الصورة"
                          className="w-7 h-7 rounded-lg bg-white/95 text-rose-600 grid place-items-center cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">حذف الصورة</span></button>
                      </div>
                    </div>
                  ))}
                  {photos.length < 5 && (
                    <button type="button" onClick={() => fileRef.current?.click()} aria-invalid={bad("photos") || undefined}
                      className={`rounded-xl border-2 border-dashed grid place-items-center cursor-pointer transition ${bad("photos") ? "border-rose-300 bg-rose-50 text-rose-500" : "border-slate-300 hover:border-[#00736F] bg-white text-slate-500 hover:text-[#00736F]"} ${photos.length === 0 ? "col-span-3 sm:col-span-5 h-32" : "aspect-[4/3]"}`}>
                      <span className="text-center px-2">
                        {photos.length === 0 ? <CloudUpload className="w-7 h-7 mx-auto" aria-hidden="true" /> : <ImagePlus className="w-6 h-6 mx-auto" aria-hidden="true" />}
                        <span className="block text-[12px] font-black mt-1">{photos.length === 0 ? "اسحب الصور إلى هنا أو اضغط للاختيار" : "إضافة صور"}</span>
                        {photos.length === 0 && <span className="block text-[11px] font-bold opacity-70">JPG أو PNG أو WEBP، حتى 5 صور</span>}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              {show("photos") && <p role="alert" className="ex-pop flex items-center gap-1 text-[11px] font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />{show("photos")}</p>}
              <CoverPicker photos={photos} onPick={(i) => setPhotos((x) => [x[i], ...x.filter((_, j) => j !== i)])} accent="#00736F" />
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </FormSection>
          </div>

          {/* Live preview: the card tourists will see, and whether it is shown */}
          <aside className="lg:sticky lg:top-0 self-start space-y-3">
            <p className="text-[11px] font-black text-slate-500 inline-flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" aria-hidden="true" /> هكذا يراه السائح</p>
            <article className="rounded-3xl bg-white overflow-hidden ring-1 ring-slate-200 shadow-[0_24px_50px_-30px_rgba(11,20,36,.55)]">
              <div className="relative h-40 bg-gradient-to-br from-teal-100 to-slate-100">
                {photos[0] ? (
                  <img loading="lazy" decoding="async" key={photos[0].slice(-40)} src={photos[0]} alt="" className="ex-pop w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-slate-400"><ImagePlus className="w-8 h-8" aria-hidden="true" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                {timesOk && f.opening_time !== f.closing_time && (
                  <span className="absolute top-2.5 start-2.5 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full bg-white/95 text-slate-800">
                    <Clock3 className="w-3 h-3 text-[#00736F]" aria-hidden="true" />
                    {hoursLabel(preview, true)}
                  </span>
                )}
                <div className="absolute bottom-2.5 inset-x-3 text-white">
                  <h5 className="font-black text-[17px] leading-tight truncate">{name || "اسم المول"}</h5>
                  <p className="text-[11px] font-bold text-white/85 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{f.city || "المدينة"}</p>
                </div>
              </div>
              <div className="p-3.5 space-y-2.5">
                <p className="text-[12px] leading-6 text-slate-600 line-clamp-3 min-h-[3rem]">{f.description.trim() || "ستظهر النبذة هنا."}</p>
                {(f.stores_count || f.floors_count) && (
                  <div className="flex gap-2 text-[11px] font-black">
                    {f.stores_count && <span className="px-2 py-1 rounded-lg bg-violet-50 text-violet-700">{f.stores_count} محلاً</span>}
                    {f.floors_count && <span className="px-2 py-1 rounded-lg bg-sky-50 text-sky-700">{f.floors_count} طوابق</span>}
                  </div>
                )}
                {services.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {services.slice(0, 4).map((x) => <span key={x} className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-teal-50 text-[#00736F]">{x}</span>)}
                    {services.length > 4 && <span className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">+{services.length - 4}</span>}
                  </div>
                )}
              </div>
            </article>

            <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
              <p className="text-[12px] font-black text-slate-700 mb-2">حالة الظهور</p>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                {(["نشط", "موقوف"] as const).map((s) => (
                  <button key={s} type="button" aria-pressed={f.partnership_status === s} onClick={() => setF((p) => ({ ...p, partnership_status: s }))}
                    className={`h-9 rounded-lg text-xs font-black cursor-pointer transition inline-flex items-center justify-center gap-1.5 ${f.partnership_status === s ? (s === "نشط" ? "bg-white text-emerald-700 shadow-sm" : "bg-white text-rose-700 shadow-sm") : "text-slate-500"}`}>
                    {s === "نشط" ? <Eye className="w-3.5 h-3.5" aria-hidden="true" /> : <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />}
                    {s === "نشط" ? "ظاهر للسياح" : "مخفي"}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>

        <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-3">
          {liveError && (
            <div key={shake} role="alert" className="ef-shake p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              {liveError}
            </div>
          )}
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:items-center sm:justify-between">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-500">
              <CornerDownLeft className="w-3.5 h-3.5" aria-hidden="true" /> Enter للحقل التالي · يُغلق النموذج من زر الإغلاق أو «إلغاء»
            </span>
            <div className="flex flex-col-reverse sm:flex-row gap-2">
              <button type="button" onClick={onClose} className="h-11 px-6 rounded-xl bg-[#F4F6F8] hover:bg-slate-200 text-slate-700 text-sm font-black cursor-pointer">إلغاء</button>
              <button type="submit" disabled={saving} className={`h-11 px-8 rounded-xl text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 active:scale-[0.98] transition ${f.partnership_status === "موقوف" ? "bg-rose-600 hover:bg-rose-700" : "bg-[#00736F] hover:bg-teal-900"}`}>
                {saving ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" />}
                {isNew ? "إضافة المول" : f.partnership_status === "موقوف" ? "حفظ وإيقاف المول" : "حفظ التعديلات"}
              </button>
            </div>
          </div>
        </div>
      </form>

      {mapOpen &&
        renderMapPicker({
          city: f.city || "طرابلس",
          currentUrl: f.google_maps_url,
          onSelect: (url) => {
            setF((p) => ({ ...p, google_maps_url: url }));
            setTouched((t) => ({ ...t, google_maps_url: true }));
          },
          onClose: () => setMapOpen(false),
        })}
    </div>
  );
}
