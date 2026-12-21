import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle,
  BadgePercent,
  Camera,
  Car,
  Check,
  ChefHat,
  Clock3,
  CloudUpload,
  Coffee,
  CornerDownLeft,
  CreditCard,
  Eye,
  EyeOff,
  Fish,
  Globe,
  GripVertical,
  ImagePlus,
  Loader2,
  MapPin,
  Phone,
  Sandwich,
  Soup,
  Trash2,
  Trees,
  UtensilsCrossed,
  Wifi,
  X,
} from "lucide-react";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { restaurantCategory } from "@/lib/restaurantCategory";
import { enterToNextField, focusFirstInvalid } from "@/lib/formKeys";
import { platformNotify } from "@/components/PlatformAlert";
import { RestaurantBranchesField, syncBranchRows, useBranchRows, validateBranchRows } from "@/components/AdminRestaurantBranches";

/* The admin's add / edit form for a restaurant or café, built like the mall form: numbered sections that turn green,
   errors under each field, Enter to move on, a photo board with drag and drop, and a live preview of the card. */

type RestaurantRow = {
  id: string;
  facility_id?: string;
  name: string;
  type: string;
  category?: string;
  city: string;
  address: string;
  phone: string;
  description?: string;
  google_maps_url?: string;
  working_hours?: string;
  discount_percentage?: number;
  partnership_status?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  features?: string | string[];
  facility_image_1: string;
  facility_image_2: string;
  facility_image_3: string;
  facility_image_4: string;
  facility_image_5: string;
};

const CITIES = ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "سبها", "البيضاء", "طبرق", "درنة", "الخمس", "زليتن", "صبراتة", "زوارة", "غريان", "سرت", "أجدابيا", "غدامس", "أوباري", "شحات"];
const PHONE = /^(09\d{8}|0[1-8]\d{7,8})$/;
const MAPS = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/]*$/;
const LETTERS = /\p{L}{2,}/u;
const WORDS = /\p{L}{3,}/u;
const todayLibya = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tripoli" }).format(new Date());

const CATEGORIES = [
  { id: "traditional", label: "شعبي وتراثي", desc: "كسكسي، بازين، مبطن", type: "مأكولات شعبية وتراثية", icon: Soup, tone: "from-amber-500 to-orange-600" },
  { id: "seafood", label: "مأكولات بحرية", desc: "أسماك وجمبري صيد اليوم", type: "مأكولات بحرية وأسماك", icon: Fish, tone: "from-sky-500 to-teal-600" },
  { id: "cafe", label: "مقهى", desc: "قهوة وشاي وحلويات", type: "كافيه ومقهى عصري", icon: Coffee, tone: "from-emerald-500 to-teal-700" },
  { id: "fastfood", label: "وجبات سريعة", desc: "برجر، بيتزا، شاورما", type: "وجبات سريعة", icon: Sandwich, tone: "from-rose-500 to-orange-500" },
  { id: "international", label: "مطاعم عالمية", desc: "إيطالي، تركي، آسيوي…", type: "مطاعم عالمية", icon: Globe, tone: "from-violet-500 to-indigo-600" },
] as const;

const FEATURES = [
  { id: "واي فاي وإنترنت مجاني", short: "واي فاي", icon: Wifi },
  { id: "مواقف سيارات خاصة", short: "مواقف سيارات", icon: Car },
  { id: "خدمة دفع إلكتروني (بطاقات)", short: "دفع بالبطاقة", icon: CreditCard },
  { id: "جلسات خارجية بالهواء الطلق", short: "جلسات خارجية", icon: Trees },
];

const HOUR_PRESETS = ["8:00 ص – 11:00 م", "11:00 ص – 11:30 م", "12:00 م – 1:00 ص", "7:00 ص – 12:00 م", "24 ساعة"];

const input =
  "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none transition focus:border-[#00736F] focus:ring-4 focus:ring-[#00736F]/10";

function Field({ label, hint, required, error, children, className = "" }: { label: string; hint?: string; required?: boolean; error?: string; children: ReactNode; className?: string }) {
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

export function RestaurantFormModal({
  restaurant,
  existingRestaurants = [],
  renderMapPicker,
  onClose,
  onSave,
}: {
  restaurant?: RestaurantRow;
  existingRestaurants?: RestaurantRow[];
  renderMapPicker: (props: { city: string; currentUrl: string; onSelect: (url: string) => void; onClose: () => void }) => ReactNode;
  onClose: () => void;
  onSave: (r: any) => Promise<string | null>;
}) {
  const isNew = !restaurant;
  // The kind is read from the stored type, as the public page does
  const initialCategory: string = restaurant ? restaurantCategory(restaurant.type || "", restaurant.name) : "traditional";
  const [f, setF] = useState(() => ({
    facility_id: restaurant?.facility_id || restaurant?.id || "",
    name: restaurant?.name || "",
    city: restaurant?.city || "",
    phone: restaurant?.phone || "",
    description: restaurant?.description || "",
    google_maps_url: restaurant?.google_maps_url || "",
    working_hours: restaurant?.working_hours || "",
    discount: restaurant?.discount_percentage ? String(restaurant.discount_percentage) : "",
    partnership_status: restaurant?.partnership_status === "موقوف" ? "موقوف" : "نشط",
    contract_end_date: restaurant?.contract_end_date || "",
  }));
  const [category, setCategory] = useState<string>(initialCategory);
  const [features, setFeatures] = useState<string[]>(() =>
    Array.isArray(restaurant?.features)
      ? restaurant.features
      : typeof restaurant?.features === "string" && restaurant.features.trim()
        ? restaurant.features.split("،").map((s) => s.trim()).filter(Boolean)
        : [],
  );
  const [photos, setPhotos] = useState<string[]>(() =>
    [restaurant?.facility_image_1, restaurant?.facility_image_2, restaurant?.facility_image_3, restaurant?.facility_image_4, restaurant?.facility_image_5]
      .filter((p): p is string => !!p && p.trim() !== "")
      // The old form copied the main photo into the empty slots: show each picture once
      .filter((p, i, all) => all.indexOf(p) === i),
  );
  const branches = useBranchRows(restaurant?.facility_id || restaurant?.id);
  const contractStart = restaurant?.contract_start_date || todayLibya();

  const [mapOpen, setMapOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [shake, setShake] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const leave = (k: string) => () => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));


  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).filter((x) => x.type.startsWith("image/")).slice(0, 5 - photos.length);
    const data = await Promise.all(picked.map((file) => fileToCompressedDataUrl(file).catch(() => "")));
    setPhotos((p) => [...p, ...data.filter(Boolean)].slice(0, 5));
    setTouched((t) => ({ ...t, photos: true }));
  };
  const movePhoto = (from: number, to: number) =>
    setPhotos((list) => {
      if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
      const next = [...list];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  const toggleFeature = (id: string) => setFeatures((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  // The same rules as the server, each with its message under the field
  const id = f.facility_id.trim();
  const name = f.name.trim();
  const discount = f.discount === "" ? 0 : Number(f.discount);
  const branchError = validateBranchRows(branches.rows);
  const errs: Record<string, string> = {
    name: !name ? "اكتب اسم المطعم أو المقهى" : name.length < 3 ? "الاسم قصير، 3 أحرف على الأقل" : !LETTERS.test(name) ? "اكتب الاسم بالحروف، لا بالأرقام فقط" : "",
    facility_id: !isNew
      ? ""
      : !id
        ? "اكتب رقم القيد البلدي"
        : !ID_RE.test(id)
          ? "أحرف إنجليزية وأرقام وشرطة فقط، مثل REST-001"
          : existingRestaurants.some((r) => String(r.facility_id || r.id).trim() === id)
            ? `رقم القيد ${id} مسجل لمطعم آخر`
            : "",
    phone: !f.phone ? "اكتب رقم الهاتف" : !PHONE.test(f.phone) ? "رقم غير صحيح. مثال: 0912345678 أو 0213330044" : "",
    description: !f.description.trim() ? "اكتب نبذة قصيرة عن المكان وأطباقه" : !WORDS.test(f.description) ? "اكتب النبذة بكلمات مفهومة" : "",
    city: !f.city ? "اختر المدينة" : "",
    google_maps_url: f.google_maps_url.trim() && !MAPS.test(f.google_maps_url.trim()) ? "الرابط يجب أن يكون من خرائط Google، أو اختر الموقع من الخريطة" : "",
    branches: branchError || "",
    working_hours: !f.working_hours.trim() ? "اختر ساعات العمل أو اكتبها" : "",
    discount: discount > 100 ? "الخصم من 0 إلى 100%" : "",
    contract_end_date: !f.contract_end_date
      ? "حدد تاريخ نهاية العقد"
      : f.contract_end_date < contractStart
        ? "نهاية العقد قبل بدايته"
        : f.contract_end_date !== (restaurant?.contract_end_date ?? "") && f.contract_end_date < todayLibya()
          ? "تاريخ نهاية العقد لا يكون في الماضي"
          : "",
    photos: photos.length === 0 ? "أضف صورة واحدة على الأقل" : "",
  };
  const show = (k: string) => ((tried || touched[k]) && errs[k] ? errs[k] : "");
  const bad = (k: string) => !!show(k);
  const ring = (k: string) => (bad(k) ? "!border-rose-400 !ring-4 !ring-rose-100" : "");
  const inv = (k: string) => ({ "aria-invalid": bad(k) || undefined, onBlur: leave(k) });

  const groups = {
    info: ["name", "facility_id", "phone", "description"],
    place: ["city", "google_maps_url", "branches"],
    hours: ["working_hours", "discount"],
    contract: ["contract_end_date"],
    photos: ["photos"],
  };
  const ok = (keys: string[]) => keys.every((k) => !errs[k]);
  const steps = [ok(groups.info), ok(groups.place), ok(groups.hours), ok(groups.contract), ok(groups.photos)];
  const doneCount = steps.filter(Boolean).length;
  const groupBad = (keys: string[]) => keys.some(bad);
  const cat = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    setError(null);
    if (Object.values(errs).some(Boolean)) {
      setShake((s) => s + 1);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    const body: Record<string, any> = {
      id,
      facility_id: id,
      name,
      category,
      // The type tourists read on the card follows the chosen category (an old free-text type is kept until it changes)
      type: category !== initialCategory || !restaurant?.type ? cat.type : restaurant.type,
      city: f.city,
      address: restaurant?.address || "",
      phone: f.phone,
      whatsapp: f.phone,
      discount_percentage: discount,
      working_hours: f.working_hours.trim(),
      features,
      partnership_status: f.partnership_status,
      contract_start_date: contractStart,
      contract_end_date: f.contract_end_date,
      google_maps_url: f.google_maps_url.trim(),
      description: f.description.trim(),
      isNew,
    };
    // Every slot is sent: a kept photo is its stored path, a removed one is sent empty and cleared
    for (let i = 0; i < 5; i++) body[`facility_image_${i + 1}`] = photos[i] ?? "";

    setSaving(true);
    const saveError = await onSave(body);
    setSaving(false);
    if (saveError) {
      setShake((s) => s + 1);
      setError("لم يتم الحفظ: " + saveError);
      return;
    }
    const branchErrors = await syncBranchRows(id, branches.rows, branches.original);
    if (branchErrors.length) platformNotify("حُفظ المطعم، لكن لم تُحفظ بعض الفروع:\n" + branchErrors.join("\n"), "error");
  };

  const wrong = Object.values(errs).filter(Boolean).length;
  const liveError = tried && wrong ? (wrong === 1 ? "بقي حقل واحد يحتاج تصحيحاً، وهو محدد باللون الأحمر." : `بقيت ${wrong} حقول تحتاج تصحيحاً، وهي محددة باللون الأحمر.`) : error;
  const featureShort = (x: string) => FEATURES.find((y) => y.id === x)?.short ?? x;

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1424]/70 backdrop-blur-md grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl">
      <form
        ref={formRef}
        onSubmit={submit}
        onKeyDown={enterToNextField}
        noValidate
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl bg-[#F4F6F8] rounded-[28px] overflow-hidden my-6 animate-dialog-in text-right shadow-[0_40px_100px_-30px_rgba(0,0,0,.6)]"
        aria-label={isNew ? "إضافة مطعم أو مقهى" : `تعديل ${restaurant?.name}`}
      >
        {/* Header in warm food colours, with the progress in five steps */}
        <div className="relative overflow-hidden text-white" style={{ background: "linear-gradient(120deg,#2A1408,#7C2D12 45%,#C2410C 75%,#F59E0B)" }}>
          <UtensilsCrossed aria-hidden className="mf-float absolute -left-6 -top-6 w-40 h-40 text-white/[0.07]" />
          <ChefHat aria-hidden className="mf-float absolute left-44 -bottom-8 w-28 h-28 text-white/[0.06]" style={{ animationDelay: "1.5s" }} />
          <div className="relative p-5 sm:p-6 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/25 grid place-items-center"><UtensilsCrossed className="w-6 h-6" aria-hidden="true" /></span>
              <div>
                <h3 className="text-xl font-black tracking-[-0.01em]">{isNew ? "إضافة مطعم أو مقهى" : `تعديل: ${restaurant?.name}`}</h3>
                <p className="text-xs text-white/80 mt-0.5">يظهر للسياح في صفحة المطاعم، مرتّباً حسب قرب أقرب فروعه منهم.</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer transition"><X className="w-4 h-4" aria-hidden="true" /></button>
          </div>
          <div className="relative px-5 sm:px-6 pb-5">
            <div className="flex items-center justify-between text-[11px] font-bold text-white/85 mb-1.5">
              <span>اكتمل {doneCount} من 5</span>
              <span>{doneCount === 5 ? "جاهز للحفظ" : "أكمل الأقسام لتظهر بطاقة المطعم كاملة"}</span>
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
            <FormSection n={1} title="بيانات المكان" sub="النوع والاسم ورقم القيد ووسيلة التواصل" done={steps[0]} bad={groupBad(groups.info)}>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2" role="radiogroup" aria-label="نوع المكان">
                {CATEGORIES.map((c) => {
                  const on = category === c.id;
                  const Icon = c.icon;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setCategory(c.id)}
                      className={`relative p-3 rounded-2xl text-start cursor-pointer transition active:scale-[0.97] ring-1 ${on ? "ring-2 ring-[#C2410C] bg-orange-50/70 shadow-[0_10px_24px_-16px_rgba(194,65,12,.8)]" : "ring-slate-200 bg-white hover:ring-slate-300"}`}
                    >
                      <span className={`w-9 h-9 rounded-xl grid place-items-center text-white bg-gradient-to-br ${c.tone} mb-2`}><Icon className="w-4.5 h-4.5" aria-hidden="true" /></span>
                      <span className="block text-[13px] font-black text-slate-900">{c.label}</span>
                      <span className="block text-[11px] text-slate-500 leading-tight">{c.desc}</span>
                      {on && <Check className="ex-pop absolute top-2.5 end-2.5 w-4 h-4 text-[#C2410C]" strokeWidth={3} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="اسم المطعم أو المقهى" required error={show("name")}>
                  <input className={`${input} ${ring("name")}`} value={f.name} onChange={set("name")} {...inv("name")} maxLength={200} placeholder="مثال: مطعم السرايا" autoFocus={isNew} />
                </Field>
                <Field label="رقم القيد البلدي" required error={show("facility_id")} hint={isNew ? "لا يتغير بعد الحفظ." : "لا يمكن تغيير رقم القيد."}>
                  <input
                    className={`${input} font-mono ${ring("facility_id")} ${!isNew ? "bg-slate-100 text-slate-500" : ""}`}
                    value={f.facility_id}
                    onChange={(e) => setF((p) => ({ ...p, facility_id: e.target.value.replace(/\s/g, "").slice(0, 50) }))}
                    {...inv("facility_id")}
                    readOnly={!isNew}
                    dir="ltr"
                    placeholder="REST-001"
                  />
                </Field>
                <Field label="رقم الهاتف والواتساب" required error={show("phone")} hint="09xxxxxxxx أو رقم أرضي مثل 0213330044">
                  <span className="relative block">
                    <Phone className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 text-slate-400" aria-hidden="true" />
                    <input className={`${input} !pl-9 ${ring("phone")}`} value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))} {...inv("phone")} dir="ltr" inputMode="tel" autoComplete="off" placeholder="0912345678" />
                  </span>
                </Field>
                <Field label="نبذة عن المكان وأطباقه" required error={show("description")} hint={`${f.description.length} / 3000 · الأطباق المشهورة، الأجواء، الجلسات…`} className="sm:col-span-2">
                  <textarea className={`${input} h-24 py-2.5 resize-y leading-7 ${ring("description")}`} value={f.description} onChange={set("description")} {...inv("description")} maxLength={3000} placeholder="مثال: مطعم عائلي في المدينة القديمة، مشهور بالكسكسي بالبصلة والمبطن، وفيه جلسات تراثية." />
                </Field>
              </div>
            </FormSection>

            <FormSection n={2} title="الموقع والفروع" sub="يُستخدم لترتيب المطاعم حسب قربها من السائح" done={steps[1]} bad={groupBad(groups.place)}>
              <div className="grid sm:grid-cols-[200px_1fr] gap-3">
                <Field label="المدينة" required error={show("city")}>
                  <select className={`${input} cursor-pointer ${ring("city")}`} value={f.city} onChange={set("city")} {...inv("city")}>
                    <option value="">اختر المدينة</option>
                    {[...new Set([...(f.city && !CITIES.includes(f.city) ? [f.city] : []), ...CITIES])].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </Field>
                <Field label="موقع الفرع الرئيسي على خرائط Google" error={show("google_maps_url")} hint="الأفضل اختيار الموقع من الخريطة، حتى تُحسب المسافة بدقة.">
                  <div className="flex gap-2">
                    <input className={`${input} flex-1 font-mono text-xs ${ring("google_maps_url")}`} value={f.google_maps_url} onChange={set("google_maps_url")} {...inv("google_maps_url")} dir="ltr" placeholder="https://maps.google.com/?q=…" />
                    <button type="button" onClick={() => setMapOpen(true)} className="shrink-0 h-11 px-3.5 rounded-xl bg-[#00736F]/10 text-[#00736F] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#00736F]/15 active:scale-[0.97] transition">
                      <MapPin className="w-4 h-4" aria-hidden="true" /> من الخريطة
                    </button>
                  </div>
                </Field>
              </div>
              <div onBlur={leave("branches")}>
                <RestaurantBranchesField rows={branches.rows} onChange={branches.setRows} mainCity={f.city} />
              </div>
              {show("branches") && <p role="alert" className="ex-pop flex items-center gap-1 text-[11px] font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />{show("branches")}</p>}
            </FormSection>

            <FormSection n={3} title="المواعيد والخدمات والخصم" sub="ما يحتاج السائح معرفته قبل أن يأتي" done={steps[2]} bad={groupBad(groups.hours)}>
              <div className="flex flex-wrap gap-2">
                {HOUR_PRESETS.map((h) => {
                  const on = f.working_hours === h;
                  return (
                    <button key={h} type="button" aria-pressed={on} onClick={() => { setF((p) => ({ ...p, working_hours: h })); setTouched((t) => ({ ...t, working_hours: true })); }}
                      className={`h-9 px-3.5 rounded-full text-xs font-black border cursor-pointer transition active:scale-[0.96] inline-flex items-center gap-1.5 ${on ? "bg-[#00736F] border-[#00736F] text-white shadow-[0_8px_18px_-10px_rgba(0,115,111,.9)]" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}>
                      <Clock3 className="w-3.5 h-3.5" aria-hidden="true" />{h}
                    </button>
                  );
                })}
              </div>
              <div className="grid sm:grid-cols-[1fr_180px] gap-3">
                <Field label="ساعات العمل" required error={show("working_hours")} hint="اختر من الأعلى أو اكتبها بنفسك، مثل: 9:00 ص – 12:00 م، والجمعة من 2 م">
                  <input className={`${input} ${ring("working_hours")}`} value={f.working_hours} onChange={set("working_hours")} {...inv("working_hours")} maxLength={100} placeholder="مثال: 11:00 ص – 11:30 م" />
                </Field>
                <Field label="خصم رواد دلّني" error={show("discount")} hint="اتركه فارغاً إن لم يوجد">
                  <span className="relative block">
                    <BadgePercent className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-3 text-[#C2410C]" aria-hidden="true" />
                    <input className={`${input} pr-9 font-mono ${ring("discount")}`} value={f.discount} onChange={(e) => setF((p) => ({ ...p, discount: e.target.value.replace(/\D/g, "").slice(0, 3) }))} {...inv("discount")} inputMode="numeric" placeholder="مثال: 10" />
                    <span className="absolute top-1/2 -translate-y-1/2 left-3 text-xs font-black text-slate-400 pointer-events-none">%</span>
                  </span>
                </Field>
              </div>
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[12.5px] font-black text-slate-700">الخدمات المتوفرة</span>
                  <span className="text-[11px] font-bold text-slate-500">{features.length ? `${features.length} مختارة` : "اختر ما ينطبق"}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {[...FEATURES.map((x) => x.id), ...features.filter((x) => !FEATURES.some((y) => y.id === x))].map((x) => {
                    const on = features.includes(x);
                    const Icon = FEATURES.find((y) => y.id === x)?.icon ?? Check;
                    return (
                      <button key={x} type="button" aria-pressed={on} onClick={() => toggleFeature(x)}
                        className={`h-9 ps-2 pe-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition active:scale-[0.96] ${on ? "bg-[#00736F] border-transparent text-white shadow-[0_8px_18px_-10px_rgba(0,115,111,.9)]" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}>
                        <span className={`w-6 h-6 rounded-full grid place-items-center ${on ? "bg-white/20" : "bg-slate-100 text-[#00736F]"}`}>
                          {on ? <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" /> : <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        {featureShort(x)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </FormSection>

            <FormSection n={4} title="عقد الشراكة" sub="يبدأ العقد من يوم التسجيل، ويتوقف ظهور المطعم تلقائياً عند انتهائه" done={steps[3]} bad={groupBad(groups.contract)}>
              <div className="grid grid-cols-2 gap-3 max-w-md">
                <Field label="بداية العقد">
                  <input className={`${input} bg-slate-100 text-slate-500 font-mono`} value={contractStart} readOnly tabIndex={-1} dir="ltr" />
                </Field>
                <Field label="نهاية العقد" required error={show("contract_end_date")}>
                  <input type="date" className={`${input} ${ring("contract_end_date")}`} value={f.contract_end_date} onChange={set("contract_end_date")} {...inv("contract_end_date")} min={todayLibya()} />
                </Field>
              </div>
            </FormSection>

            <FormSection n={5} title="صور المكان" sub="حتى 5 صور. الأولى هي الصورة الرئيسية، واسحب الصور لترتيبها" done={steps[4]} bad={bad("photos")}>
              <div
                onDragOver={(e) => { if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragOver(true); } }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { if (e.dataTransfer.files.length) { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); } }}
                className={`rounded-2xl transition ${dragOver ? "ring-2 ring-offset-2 ring-[#00736F] bg-teal-50/60" : ""}`}
              >
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {photos.map((p, i) => (
                    <div
                      key={p.slice(-48) + i}
                      draggable
                      onDragStart={(e) => { setDragFrom(i); e.dataTransfer.effectAllowed = "move"; }}
                      onDragOver={(e) => { if (dragFrom !== null) e.preventDefault(); }}
                      onDrop={(e) => { if (dragFrom !== null) { e.preventDefault(); e.stopPropagation(); movePhoto(dragFrom, i); setDragFrom(null); } }}
                      onDragEnd={() => setDragFrom(null)}
                      className={`ex-pop group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 ring-1 ring-black/5 cursor-grab active:cursor-grabbing transition ${dragFrom === i ? "opacity-40 scale-95" : ""} ${i === 0 ? "ring-2 ring-[#C2410C]" : ""}`}
                    >
                      <img src={p} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none" />
                      <span className="absolute top-1 start-1 w-6 h-6 rounded-md bg-black/45 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition"><GripVertical className="w-3.5 h-3.5" aria-hidden="true" /></span>
                      {i === 0 && <span className="absolute bottom-1 start-1 text-[10px] font-black bg-[#C2410C] text-white px-1.5 py-0.5 rounded-md">الرئيسية</span>}
                      <div className="absolute top-1 end-1 flex gap-1">
                        {i > 0 && (
                          <button type="button" onClick={() => movePhoto(i, 0)} title="اجعلها الرئيسية"
                            className="w-7 h-7 rounded-lg bg-white/95 text-slate-700 grid place-items-center cursor-pointer hover:text-[#C2410C]"><Camera className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">اجعلها الرئيسية</span></button>
                        )}
                        <button type="button" onClick={() => { setPhotos((x) => x.filter((_, j) => j !== i)); setTouched((t) => ({ ...t, photos: true })); }} title="حذف الصورة"
                          className="w-7 h-7 rounded-lg bg-white/95 text-rose-600 grid place-items-center cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /><span className="sr-only">حذف الصورة</span></button>
                      </div>
                    </div>
                  ))}
                  {photos.length < 5 && (
                    <button type="button" onClick={() => fileRef.current?.click()} aria-invalid={bad("photos") || undefined}
                      className={`rounded-xl border-2 border-dashed grid place-items-center cursor-pointer transition ${bad("photos") ? "border-rose-300 bg-rose-50 text-rose-500" : "border-slate-300 hover:border-[#00736F] bg-white text-slate-500 hover:text-[#00736F]"} ${photos.length === 0 ? "col-span-3 sm:col-span-5 h-32" : "aspect-[4/3]"}`}>
                      <span className="text-center px-2">
                        {photos.length === 0 ? <CloudUpload className="w-7 h-7 mx-auto" aria-hidden="true" /> : <ImagePlus className="w-6 h-6 mx-auto" aria-hidden="true" />}
                        <span className="block text-[12px] font-black mt-1">{photos.length === 0 ? "اسحب الصور إلى هنا أو اضغط للاختيار" : `إضافة صور (${5 - photos.length} متبقية)`}</span>
                        {photos.length === 0 && <span className="block text-[11px] font-bold opacity-70">JPG أو PNG أو WEBP، حتى 5 صور</span>}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              {show("photos") && <p role="alert" className="ex-pop flex items-center gap-1 text-[11px] font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />{show("photos")}</p>}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </FormSection>
          </div>

          {/* Live preview: the card tourists will see */}
          <aside className="lg:sticky lg:top-0 self-start space-y-3">
            <p className="text-[11px] font-black text-slate-500 inline-flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" aria-hidden="true" /> هكذا يراه السائح</p>
            <article className="rounded-3xl bg-white overflow-hidden ring-1 ring-slate-200 shadow-[0_24px_50px_-30px_rgba(11,20,36,.55)]">
              <div className="relative h-44 bg-gradient-to-br from-orange-100 to-slate-100">
                {photos[0] ? (
                  <img key={photos[0].slice(-40)} src={photos[0]} alt="" className="ex-pop w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-slate-400"><ImagePlus className="w-8 h-8" aria-hidden="true" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <span className={`absolute top-2.5 start-2.5 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full text-white bg-gradient-to-br ${cat.tone}`}>
                  <cat.icon className="w-3 h-3" aria-hidden="true" />{cat.label}
                </span>
                {discount > 0 && discount <= 100 && (
                  <span className="ex-pop absolute top-2.5 end-2.5 text-[11px] font-black px-2 py-1 rounded-full bg-white text-[#C2410C]">خصم {discount}%</span>
                )}
                <div className="absolute bottom-2.5 inset-x-3 text-white">
                  <h5 className="font-black text-[17px] leading-tight truncate">{name || "اسم المطعم"}</h5>
                  <p className="text-[11px] font-bold text-white/85 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{f.city || "المدينة"}{branches.rows.length > 0 && ` · ${branches.rows.length + 1} فروع`}</p>
                </div>
              </div>
              <div className="p-3.5 space-y-2.5">
                {f.working_hours.trim() && (
                  <p className="text-[11px] font-black text-emerald-800 bg-emerald-50 inline-flex items-center gap-1 px-2 py-1 rounded-full"><Clock3 className="w-3 h-3" aria-hidden="true" />{f.working_hours}</p>
                )}
                <p className="text-[12px] leading-6 text-slate-600 line-clamp-3 min-h-[3rem]">{f.description.trim() || "ستظهر النبذة هنا."}</p>
                {features.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {features.slice(0, 4).map((x) => <span key={x} className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-teal-50 text-[#00736F]">{featureShort(x)}</span>)}
                  </div>
                )}
                {photos.length > 1 && (
                  <div className="flex gap-1">
                    {photos.slice(1).map((p, i) => <img key={i} src={p} alt="" className="w-10 h-8 rounded-md object-cover ring-1 ring-black/5" />)}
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
                    {s === "نشط" ? "ظاهر للسياح" : "موقوف"}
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
                {isNew ? "إضافة المطعم" : f.partnership_status === "موقوف" ? "حفظ وإيقاف المطعم" : "حفظ التعديلات"}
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
