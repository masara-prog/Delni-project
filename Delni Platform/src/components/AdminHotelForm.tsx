import { useRef, useState, type ReactNode } from "react";
import { BadgePercent, BedDouble, Building2, Car, Check, Clock3, ConciergeBell, Dumbbell, Eye, ImagePlus, Landmark, Mail, MapPin, Phone, Star, Tent, Umbrella, UtensilsCrossed, Waves, Wifi } from "lucide-react";
import { focusFirstInvalid } from "@/lib/formKeys";
import { FieldError, FormDialog, FormField, FormStep, PhotoBoard, VisibilitySwitch, formInput as input } from "@/components/AdminFormKit";

/* The admin's add / edit form for a place to stay, built like the restaurant and mall forms. */

type HotelRow = {
  id: string;
  hotel_id?: string;
  name: string;
  city: string;
  address?: string;
  phone: string;
  email?: string;
  stars?: number;
  partnership_status?: string;
  property_type?: string;
  description?: string;
  google_maps_url?: string;
  working_hours?: string;
  discount_percentage?: number;
  amenities?: string[];
  contract_start_date?: string;
  contract_end_date?: string;
  hotel_photo_1?: string;
  hotel_photo_2?: string;
  hotel_photo_3?: string;
  hotel_photo_4?: string;
  hotel_photo_5?: string;
};

const CITIES = ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "سبها", "البيضاء", "طبرق", "درنة", "الخمس", "زليتن", "صبراتة", "زوارة", "غريان", "سرت", "أجدابيا", "غدامس", "أوباري", "شحات"];
const PHONE = /^(09\d{8}|0[1-8]\d{7,8})$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAPS = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/]*$/;
const LETTERS = /\p{L}{2,}/u;
const WORDS = /\p{L}{3,}/u;
const todayLibya = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tripoli" }).format(new Date());

const TYPES = [
  { id: "hotel", label: "فندق", desc: "فنادق مصنفة وضيافة كاملة", icon: Building2, tone: "from-teal-500 to-emerald-700" },
  { id: "resort", label: "منتجع", desc: "منتجعات ساحلية وشواطئ", icon: Umbrella, tone: "from-sky-500 to-cyan-700" },
  { id: "apartment", label: "شقق فندقية", desc: "أجنحة مفروشة للعائلات", icon: Landmark, tone: "from-indigo-500 to-violet-700" },
  { id: "heritage", label: "مخيم صحراوي", desc: "إقامة في الواحات والصحراء", icon: Tent, tone: "from-amber-500 to-orange-700" },
] as const;

const AMENITIES = [
  { id: "واي فاي", icon: Wifi },
  { id: "موقف", icon: Car },
  { id: "مسبح", icon: Waves },
  { id: "خدمة غرف", icon: ConciergeBell },
  { id: "صالة رياضية", icon: Dumbbell },
  { id: "مطعم فاخر", icon: UtensilsCrossed },
  { id: "إطلالة بحرية", icon: Waves },
  { id: "شاطئ خاص", icon: Umbrella },
];

const HOUR_PRESETS = ["استقبال 24 ساعة", "دخول 14:00 · مغادرة 12:00", "دخول 15:00 · مغادرة 11:00"];

export function HotelFormModal({
  hotel,
  existingHotels = [],
  renderMapPicker,
  onClose,
  onSave,
}: {
  hotel?: HotelRow;
  existingHotels?: HotelRow[];
  renderMapPicker: (props: { city: string; currentUrl: string; onSelect: (url: string) => void; onClose: () => void }) => ReactNode;
  onClose: () => void;
  onSave: (h: any) => Promise<string | null>;
}) {
  const isNew = !hotel;
  const [f, setF] = useState(() => ({
    hotel_id: hotel?.hotel_id || hotel?.id || "",
    name: hotel?.name || "",
    city: hotel?.city || "",
    phone: hotel?.phone || "",
    email: hotel?.email || "",
    description: hotel?.description || "",
    google_maps_url: hotel?.google_maps_url || "",
    working_hours: hotel?.working_hours || "",
    discount: hotel?.discount_percentage ? String(hotel.discount_percentage) : "",
    partnership_status: (hotel?.partnership_status === "موقوف" ? "موقوف" : "نشط") as "نشط" | "موقوف",
    contract_end_date: hotel?.contract_end_date ? String(hotel.contract_end_date).slice(0, 10) : "",
  }));
  const [type, setType] = useState<string>(hotel?.property_type && TYPES.some((t) => t.id === hotel.property_type) ? hotel.property_type : "hotel");
  const [stars, setStars] = useState<number>(hotel?.stars ? Number(hotel.stars) : 0);
  const [amenities, setAmenities] = useState<string[]>(hotel?.amenities || []);
  const [photos, setPhotos] = useState<string[]>(() =>
    [hotel?.hotel_photo_1, hotel?.hotel_photo_2, hotel?.hotel_photo_3, hotel?.hotel_photo_4, hotel?.hotel_photo_5]
      .filter((p): p is string => !!p && p.trim() !== "")
      // The old form copied the main photo into the empty slots: show each picture once
      .filter((p, i, all) => all.indexOf(p) === i),
  );
  const contractStart = hotel?.contract_start_date ? String(hotel.contract_start_date).slice(0, 10) : todayLibya();

  const [mapOpen, setMapOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [shake, setShake] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const leave = (k: string) => () => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));
  const toggleAmenity = (id: string) => setAmenities((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const id = f.hotel_id.trim();
  const name = f.name.trim();
  const discount = f.discount === "" ? 0 : Number(f.discount);
  const errs: Record<string, string> = {
    name: !name ? "اكتب اسم مكان الإقامة" : name.length < 3 ? "الاسم قصير، 3 أحرف على الأقل" : !LETTERS.test(name) ? "اكتب الاسم بالحروف، لا بالأرقام فقط" : "",
    hotel_id: !isNew
      ? ""
      : !id
        ? "اكتب رقم التعاقد"
        : !ID_RE.test(id)
          ? "أحرف إنجليزية وأرقام وشرطة فقط، مثل HTL-001"
          : existingHotels.some((h) => String(h.hotel_id || h.id).trim() === id)
            ? `رقم التعاقد ${id} مسجل لمكان إقامة آخر`
            : "",
    stars: !stars ? "اختر التصنيف بالنجوم" : "",
    phone: !f.phone ? "اكتب رقم الهاتف" : !PHONE.test(f.phone) ? "رقم غير صحيح. مثال: 0912345678 أو 0213330044" : "",
    email: f.email.trim() && !EMAIL.test(f.email.trim()) ? "بريد غير صحيح. مثال: info@hotel.ly" : "",
    description: !f.description.trim() ? "اكتب نبذة عن مكان الإقامة" : !WORDS.test(f.description) ? "اكتب النبذة بكلمات مفهومة" : "",
    city: !f.city ? "اختر المدينة" : "",
    google_maps_url: f.google_maps_url.trim() && !MAPS.test(f.google_maps_url.trim()) ? "الرابط يجب أن يكون من خرائط Google، أو اختر الموقع من الخريطة" : "",
    working_hours: !f.working_hours.trim() ? "اختر أوقات الاستقبال أو اكتبها" : "",
    discount: discount > 100 ? "الخصم من 0 إلى 100%" : "",
    contract_end_date: !f.contract_end_date
      ? "حدد تاريخ نهاية العقد"
      : f.contract_end_date < contractStart
        ? "نهاية العقد قبل بدايته"
        : f.contract_end_date !== (hotel?.contract_end_date ? String(hotel.contract_end_date).slice(0, 10) : "") && f.contract_end_date < todayLibya()
          ? "تاريخ نهاية العقد لا يكون في الماضي"
          : "",
    photos: photos.length === 0 ? "أضف صورة واحدة على الأقل" : "",
  };
  const show = (k: string) => ((tried || touched[k]) && errs[k] ? errs[k] : "");
  const bad = (k: string) => !!show(k);
  const ring = (k: string) => (bad(k) ? "!border-rose-400 !ring-4 !ring-rose-100" : "");
  const inv = (k: string) => ({ "aria-invalid": bad(k) || undefined, onBlur: leave(k) });

  const groups = {
    info: ["name", "hotel_id", "stars", "phone", "description"],
    place: ["city", "google_maps_url"],
    hours: ["working_hours", "discount"],
    contract: ["contract_end_date", "email"],
    photos: ["photos"],
  };
  const ok = (keys: string[]) => keys.every((k) => !errs[k]);
  const steps = [ok(groups.info), ok(groups.place), ok(groups.hours), ok(groups.contract), ok(groups.photos)];
  const groupBad = (keys: string[]) => keys.some(bad);
  const kind = TYPES.find((t) => t.id === type) ?? TYPES[0];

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
      hotel_id: id,
      name,
      property_type: type,
      city: f.city,
      address: hotel?.address || "",
      phone: f.phone,
      whatsapp: f.phone,
      email: f.email.trim(),
      stars,
      partnership_status: f.partnership_status,
      contract_start_date: contractStart,
      contract_end_date: f.contract_end_date,
      discount_percentage: discount,
      description: f.description.trim(),
      google_maps_url: f.google_maps_url.trim(),
      working_hours: f.working_hours.trim(),
      amenities,
      isNew,
    };
    // Every slot is sent: a kept photo is its stored path, a removed one is sent empty and cleared
    for (let i = 0; i < 5; i++) body[`hotel_photo_${i + 1}`] = photos[i] ?? "";
    setSaving(true);
    const saveError = await onSave(body);
    setSaving(false);
    if (saveError) {
      setShake((s) => s + 1);
      setError("لم يتم الحفظ: " + saveError);
    }
  };

  const wrong = Object.values(errs).filter(Boolean).length;
  const liveError = tried && wrong ? (wrong === 1 ? "بقي حقل واحد يحتاج تصحيحاً، وهو محدد باللون الأحمر." : `بقيت ${wrong} حقول تحتاج تصحيحاً، وهي محددة باللون الأحمر.`) : error;

  const preview = (
    <>
      <p className="text-[11px] font-black text-slate-500 inline-flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" aria-hidden="true" /> هكذا يراه السائح</p>
      <article className="rounded-3xl bg-white overflow-hidden ring-1 ring-slate-200 shadow-[0_24px_50px_-30px_rgba(11,20,36,.55)]">
        <div className="relative h-44 bg-gradient-to-br from-teal-100 to-slate-100">
          {photos[0] ? <img loading="lazy" decoding="async" key={photos[0].slice(-40)} src={photos[0]} alt="" className="ex-pop w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center text-slate-400"><ImagePlus className="w-8 h-8" aria-hidden="true" /></div>}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <span className={`absolute top-2.5 start-2.5 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full text-white bg-gradient-to-br ${kind.tone}`}>
            <kind.icon className="w-3 h-3" aria-hidden="true" />{kind.label}
          </span>
          {discount > 0 && discount <= 100 && <span className="ex-pop absolute top-2.5 end-2.5 text-[11px] font-black px-2 py-1 rounded-full bg-white text-[#C2410C]">خصم {discount}%</span>}
          <div className="absolute bottom-2.5 inset-x-3 text-white">
            {stars > 0 && <span className="flex gap-0.5 mb-0.5" aria-label={`${stars} نجوم`}>{Array.from({ length: stars }).map((_, i) => <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" aria-hidden="true" />)}</span>}
            <h5 className="font-black text-[17px] leading-tight truncate">{name || "اسم مكان الإقامة"}</h5>
            <p className="text-[11px] font-bold text-white/85 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{f.city || "المدينة"}</p>
          </div>
        </div>
        <div className="p-3.5 space-y-2.5">
          {f.working_hours.trim() && <p className="text-[11px] font-black text-emerald-800 bg-emerald-50 inline-flex items-center gap-1 px-2 py-1 rounded-full"><Clock3 className="w-3 h-3" aria-hidden="true" />{f.working_hours}</p>}
          <p className="text-[12px] leading-6 text-slate-600 line-clamp-3 min-h-[3rem]">{f.description.trim() || "ستظهر النبذة هنا."}</p>
          {amenities.length > 0 && <div className="flex flex-wrap gap-1.5">{amenities.slice(0, 5).map((x) => <span key={x} className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-teal-50 text-[#00736F]">{x}</span>)}</div>}
          {photos.length > 1 && <div className="flex gap-1">{photos.slice(1).map((p, i) => <img loading="lazy" decoding="async" key={i} src={p} alt="" className="w-10 h-8 rounded-md object-cover ring-1 ring-black/5" />)}</div>}
        </div>
      </article>
      <VisibilitySwitch value={f.partnership_status} onChange={(v) => setF((p) => ({ ...p, partnership_status: v }))} />
    </>
  );

  return (
    <>
      <FormDialog
        formRef={formRef}
        label={isNew ? "إضافة مكان إقامة" : `تعديل ${hotel?.name}`}
        title={isNew ? "إضافة فندق أو مكان إقامة" : `تعديل: ${hotel?.name}`}
        sub="يظهر للسياح في صفحة الإقامة، مرتّباً حسب قربه منهم."
        icon={BedDouble}
        decoIcon={Building2}
        gradient="linear-gradient(120deg,#062B2A,#0B4F4C 40%,#00736F 72%,#2BB3A3)"
        steps={steps}
        pendingText="أكمل الأقسام لتظهر بطاقة مكان الإقامة كاملة"
        onClose={onClose}
        onSubmit={submit}
        aside={preview}
        liveError={liveError}
        shake={shake}
        saving={saving}
        submitText={isNew ? "إضافة مكان الإقامة" : f.partnership_status === "موقوف" ? "حفظ وإيقاف الظهور" : "حفظ التعديلات"}
        submitTone={f.partnership_status === "موقوف" ? "bg-rose-600 hover:bg-rose-700" : "bg-[#00736F] hover:bg-teal-900"}
      >
        <FormStep n={1} title="بيانات مكان الإقامة" sub="النوع والاسم والتصنيف ووسيلة التواصل" done={steps[0]} bad={groupBad(groups.info)}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2" role="radiogroup" aria-label="نوع مكان الإقامة">
            {TYPES.map((t) => {
              const on = type === t.id;
              return (
                <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => setType(t.id)}
                  className={`relative p-3 rounded-2xl text-start cursor-pointer transition active:scale-[0.97] ring-1 ${on ? "ring-2 ring-[#00736F] bg-teal-50/70 shadow-[0_10px_24px_-16px_rgba(0,115,111,.8)]" : "ring-slate-200 bg-white hover:ring-slate-300"}`}>
                  <span className={`w-9 h-9 rounded-xl grid place-items-center text-white bg-gradient-to-br ${t.tone} mb-2`}><t.icon className="w-4.5 h-4.5" aria-hidden="true" /></span>
                  <span className="block text-[13px] font-black text-slate-900">{t.label}</span>
                  <span className="block text-[11px] text-slate-500 leading-tight">{t.desc}</span>
                  {on && <Check className="ex-pop absolute top-2.5 end-2.5 w-4 h-4 text-[#00736F]" strokeWidth={3} aria-hidden="true" />}
                </button>
              );
            })}
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <FormField label="اسم مكان الإقامة" required error={show("name")}>
              <input className={`${input} ${ring("name")}`} value={f.name} onChange={set("name")} {...inv("name")} maxLength={200} placeholder="مثال: فندق المهاري" autoFocus={isNew} />
            </FormField>
            <FormField label="رقم التعاقد" required error={show("hotel_id")} hint={isNew ? "كما في العقد الورقي، وهو رقم السجل. لا يتغير بعد الحفظ." : "لا يمكن تغيير رقم التعاقد."}>
              <input className={`${input} font-mono ${ring("hotel_id")} ${!isNew ? "bg-slate-100 text-slate-500" : ""}`} value={f.hotel_id}
                onChange={(e) => setF((p) => ({ ...p, hotel_id: e.target.value.replace(/\s/g, "").slice(0, 50) }))} {...inv("hotel_id")} readOnly={!isNew} dir="ltr" placeholder="HTL-001" />
            </FormField>
            <div className="space-y-1.5">
              <span className="text-xs font-black text-slate-800">التصنيف <span className="text-rose-600">*</span></span>
              <div role="radiogroup" aria-label="التصنيف بالنجوم" aria-invalid={bad("stars") || undefined} onBlur={leave("stars")}
                className={`h-11 px-2 rounded-xl border bg-white flex items-center justify-between ${bad("stars") ? "border-rose-400 ring-4 ring-rose-100" : "border-slate-200"}`}>
                <span className="flex gap-1" dir="ltr">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} type="button" role="radio" aria-checked={stars === n} aria-label={`${n} نجوم`} onClick={() => { setStars(n); setTouched((t) => ({ ...t, stars: true })); }}
                      className="w-7 h-7 grid place-items-center cursor-pointer transition active:scale-90 hover:scale-110">
                      <Star className={`w-5 h-5 transition ${n <= stars ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} aria-hidden="true" />
                    </button>
                  ))}
                </span>
                <span className="text-[11px] font-black text-slate-500 px-1">{stars ? `${stars} ${stars === 1 ? "نجمة" : stars === 2 ? "نجمتان" : "نجوم"}` : "اختر"}</span>
              </div>
              <FieldError text={show("stars")} />
            </div>
            <FormField label="رقم الهاتف والواتساب" required error={show("phone")} hint="09xxxxxxxx أو رقم أرضي مثل 0213330044">
              <span className="relative block">
                <Phone className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 text-slate-400" aria-hidden="true" />
                <input className={`${input} !pl-9 ${ring("phone")}`} value={f.phone} onChange={(e) => setF((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))} {...inv("phone")} dir="ltr" inputMode="tel" autoComplete="off" placeholder="0912345678" />
              </span>
            </FormField>
            <FormField label="نبذة عن مكان الإقامة" required error={show("description")} hint={`${f.description.length} / 3000 · الغرف، الإطلالة، ما يميّز المكان…`} className="sm:col-span-2">
              <textarea className={`${input} h-24 py-2.5 resize-y leading-7 ${ring("description")}`} value={f.description} onChange={set("description")} {...inv("description")} maxLength={3000} placeholder="مثال: فندق على الكورنيش بإطلالة بحرية، غرف عائلية وأجنحة، وقريب من المدينة القديمة." />
            </FormField>
          </div>
        </FormStep>

        <FormStep n={2} title="الموقع" sub="يُستخدم لترتيب أماكن الإقامة حسب قربها من السائح" done={steps[1]} bad={groupBad(groups.place)}>
          <div className="grid sm:grid-cols-[200px_1fr] gap-3">
            <FormField label="المدينة" required error={show("city")}>
              <select className={`${input} cursor-pointer ${ring("city")}`} value={f.city} onChange={set("city")} {...inv("city")}>
                <option value="">اختر المدينة</option>
                {[...new Set([...(f.city && !CITIES.includes(f.city) ? [f.city] : []), ...CITIES])].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </FormField>
            <FormField label="الموقع على خرائط Google" error={show("google_maps_url")} hint="الأفضل اختيار الموقع من الخريطة، حتى تُحسب المسافة بدقة.">
              <div className="flex gap-2">
                <input className={`${input} flex-1 font-mono text-xs ${ring("google_maps_url")}`} value={f.google_maps_url} onChange={set("google_maps_url")} {...inv("google_maps_url")} dir="ltr" placeholder="https://maps.google.com/?q=…" />
                <button type="button" onClick={() => setMapOpen(true)} className="shrink-0 h-11 px-3.5 rounded-xl bg-[#00736F]/10 text-[#00736F] text-xs font-black inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#00736F]/15 active:scale-[0.97] transition">
                  <MapPin className="w-4 h-4" aria-hidden="true" /> من الخريطة
                </button>
              </div>
            </FormField>
          </div>
        </FormStep>

        <FormStep n={3} title="الاستقبال والمرافق والخصم" sub="ما يحتاج السائح معرفته قبل أن يحجز" done={steps[2]} bad={groupBad(groups.hours)}>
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
            <FormField label="أوقات الاستقبال والدخول والمغادرة" required error={show("working_hours")} hint="اختر من الأعلى أو اكتبها بنفسك.">
              <input className={`${input} ${ring("working_hours")}`} value={f.working_hours} onChange={set("working_hours")} {...inv("working_hours")} maxLength={150} placeholder="مثال: استقبال 24 ساعة، الدخول 14:00" />
            </FormField>
            <FormField label="خصم رواد دلّني" error={show("discount")} hint="اتركه فارغاً إن لم يوجد">
              <span className="relative block">
                <BadgePercent className="w-4 h-4 absolute top-1/2 -translate-y-1/2 right-3 text-[#C2410C]" aria-hidden="true" />
                <input className={`${input} pr-9 font-mono ${ring("discount")}`} value={f.discount} onChange={(e) => setF((p) => ({ ...p, discount: e.target.value.replace(/\D/g, "").slice(0, 3) }))} {...inv("discount")} inputMode="numeric" placeholder="مثال: 15" />
                <span className="absolute top-1/2 -translate-y-1/2 left-3 text-xs font-black text-slate-400 pointer-events-none">%</span>
              </span>
            </FormField>
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[12.5px] font-black text-slate-700">المرافق والخدمات</span>
              <span className="text-[11px] font-bold text-slate-500">{amenities.length ? `${amenities.length} مختارة` : "اختر ما ينطبق"}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {[...AMENITIES.map((a) => a.id), ...amenities.filter((x) => !AMENITIES.some((a) => a.id === x))].map((x) => {
                const on = amenities.includes(x);
                const Icon = AMENITIES.find((a) => a.id === x)?.icon ?? Check;
                return (
                  <button key={x} type="button" aria-pressed={on} onClick={() => toggleAmenity(x)}
                    className={`h-9 ps-2 pe-3 rounded-full text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition active:scale-[0.96] ${on ? "bg-[#00736F] border-transparent text-white shadow-[0_8px_18px_-10px_rgba(0,115,111,.9)]" : "bg-white border-slate-200 text-slate-700 hover:border-[#00736F]/50"}`}>
                    <span className={`w-6 h-6 rounded-full grid place-items-center ${on ? "bg-white/20" : "bg-slate-100 text-[#00736F]"}`}>
                      {on ? <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" /> : <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                    </span>
                    {x}
                  </button>
                );
              })}
            </div>
          </div>
        </FormStep>

        <FormStep n={4} title="عقد الشراكة" sub="يبدأ العقد من يوم التسجيل، ويتوقف ظهور المكان تلقائياً قبل انتهائه بأسبوعين إن لم يُجدَّد" done={steps[3]} bad={groupBad(groups.contract)}>
          <div className="grid grid-cols-2 gap-3 max-w-md">
            <FormField label="بداية العقد">
              <input className={`${input} bg-slate-100 text-slate-500 font-mono`} value={contractStart} readOnly tabIndex={-1} dir="ltr" />
            </FormField>
            <FormField label="نهاية العقد" required error={show("contract_end_date")}>
              <input type="date" className={`${input} ${ring("contract_end_date")}`} value={f.contract_end_date} onChange={set("contract_end_date")} {...inv("contract_end_date")} min={todayLibya()} />
            </FormField>
            <FormField label="بريد إدارة الفندق لتذكيرات العقد" error={show("email")} hint="اختياري · تصلهم عليه تذكيرات العقد: قبل شهرين، وقبل شهر، والإيقاف قبل أسبوعين. لا يظهر للسياح" className="col-span-2">
              <span className="relative block">
                <Mail className="w-4 h-4 absolute top-1/2 -translate-y-1/2 left-3 text-slate-400" aria-hidden="true" />
                <input type="email" className={`${input} !pl-9 ${ring("email")}`} value={f.email} onChange={set("email")} {...inv("email")} dir="ltr" autoComplete="off" placeholder="info@hotel.ly" maxLength={100} />
              </span>
            </FormField>
          </div>
        </FormStep>

        <FormStep n={5} title="صور مكان الإقامة" sub="حتى 5 صور. الأولى هي الصورة الرئيسية، واسحب الصور لترتيبها" done={steps[4]} bad={bad("photos")}>
          <PhotoBoard photos={photos} onChange={setPhotos} bad={bad("photos")} onTouched={() => setTouched((t) => ({ ...t, photos: true }))} />
          <FieldError text={show("photos")} />
        </FormStep>
      </FormDialog>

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
    </>
  );
}
