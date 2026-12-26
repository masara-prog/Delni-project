import { useRef, useState, type ReactNode } from "react";
import { Castle, Columns3, Eye, ImagePlus, Landmark, MapPin, Mountain, Navigation, Palmtree, Plus, Sun, Trees, Waves, X } from "lucide-react";
import { focusFirstInvalid } from "@/lib/formKeys";
import { FieldError, FormDialog, FormField, FormStep, PhotoBoard, formInput as input } from "@/components/AdminFormKit";

/* The admin's add / edit form for a landmark (a tourist city with its sites), built like the restaurant and mall forms. */

type LandmarkRow = {
  id: string;
  place_id?: string;
  municipality_code?: string;
  city: string;
  region?: string;
  category: string;
  description: string;
  place_image: string;
  latitude?: number;
  longitude?: number;
  google_maps_url?: string;
  highlights?: string | string[];
};

export const LANDMARK_REGION_LIST = [
  { id: "المنطقة الغربية (ساحل البحر المتوسط)", label: "الغربية", desc: "ساحل البحر المتوسط", icon: Waves, tone: "from-sky-500 to-teal-600" },
  { id: "المنطقة الشرقية (الجبل الأخضر والساحل)", label: "الشرقية", desc: "الجبل الأخضر والساحل", icon: Trees, tone: "from-emerald-500 to-green-700" },
  { id: "المنطقة الجنوبية (الصحراء الكبرى والواحات)", label: "الجنوبية", desc: "الصحراء الكبرى والواحات", icon: Sun, tone: "from-amber-500 to-orange-600" },
] as const;

const CATEGORIES = [
  { id: "آثار تاريخية ورومانية", label: "آثار رومانية", icon: Columns3 },
  { id: "مدن قديمة وقلاع", label: "مدن قديمة وقلاع", icon: Castle },
  { id: "واحات صحراوية", label: "واحات وصحراء", icon: Palmtree },
  { id: "طبيعة وجبال", label: "طبيعة وجبال", icon: Mountain },
  { id: "متاحف ومعالم حضارية", label: "متاحف ومعالم", icon: Landmark },
];

const CITY_HINTS = ["طرابلس", "لبدة الكبرى (الخمس)", "صبراتة", "شحات", "غدامس", "أوباري", "غريان", "سوسة", "طلميثة", "جرمة"];
const ID_RE = /^[A-Za-z0-9][A-Za-z0-9\-_/]*$/;
const LETTERS = /\p{L}{2,}/u;
const NUM = /^-?\d{1,3}(\.\d+)?$/;

export function LandmarkFormModal({
  attraction,
  existingAttractions = [],
  renderMapPicker,
  onClose,
  onSave,
}: {
  attraction?: LandmarkRow;
  existingAttractions?: LandmarkRow[];
  renderMapPicker: (props: { city: string; currentUrl: string; onSelect: (url: string) => void; onClose: () => void }) => ReactNode;
  onClose: () => void;
  onSave: (a: any) => Promise<string | null>;
}) {
  const isNew = !attraction;
  const [f, setF] = useState(() => ({
    place_id: attraction?.place_id || attraction?.municipality_code || attraction?.id || "",
    city: attraction?.city || "",
    description: attraction?.description || "",
    lat: attraction?.latitude != null ? String(attraction.latitude) : "",
    lng: attraction?.longitude != null ? String(attraction.longitude) : "",
  }));
  const [region, setRegion] = useState<string>(LANDMARK_REGION_LIST.some((r) => r.id === attraction?.region) ? attraction!.region! : "");
  const [category, setCategory] = useState<string>(attraction?.category || "");
  const [highlights, setHighlights] = useState<string[]>(() =>
    Array.isArray(attraction?.highlights)
      ? attraction.highlights
      : typeof attraction?.highlights === "string" && attraction.highlights.trim()
        ? attraction.highlights.split(/[،,\n]+/).map((s) => s.trim()).filter(Boolean)
        : [],
  );
  const [draft, setDraft] = useState("");
  const [photos, setPhotos] = useState<string[]>(attraction?.place_image ? [attraction.place_image] : []);
  const [mapOpen, setMapOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [tried, setTried] = useState(false);
  const [shake, setShake] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const leave = (k: string) => () => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));
  const addHighlight = () => {
    const parts = draft.split(/[،,\n]+/).map((s) => s.trim()).filter((s) => s.length >= 2);
    if (!parts.length) return;
    setHighlights((h) => [...h, ...parts.filter((p) => !h.includes(p))].slice(0, 15));
    setDraft("");
    setTouched((t) => ({ ...t, highlights: true }));
  };

  const id = f.place_id.trim();
  const lat = Number(f.lat);
  const lng = Number(f.lng);
  const errs: Record<string, string> = {
    place_id: !isNew
      ? ""
      : !id
        ? "اكتب رمز المعلم"
        : !ID_RE.test(id)
          ? "أحرف إنجليزية وأرقام وشرطة فقط، مثل LEP-001"
          : existingAttractions.some((a) => String(a.place_id || a.id).trim().toLowerCase() === id.toLowerCase())
            ? `الرمز ${id} مستخدم لمعلم آخر`
            : "",
    city: !f.city.trim() ? "اكتب اسم المدينة أو الموقع السياحي" : !LETTERS.test(f.city) ? "اكتب الاسم بالحروف" : "",
    region: !region ? "اختر المنطقة" : "",
    category: !category ? "اختر التصنيف" : "",
    highlights: highlights.length === 0 ? "أضف محطة واحدة على الأقل، ثم اضغط «إضافة»" : "",
    description: f.description.trim().length < 20 ? `الوصف قصير؛ اكتب ${20 - f.description.trim().length} حرفاً على الأقل أيضاً` : "",
    lat: !f.lat.trim() ? "اكتب خط العرض أو اختر من الخريطة" : !NUM.test(f.lat.trim()) || Math.abs(lat) > 90 ? "رقم بين -90 و 90، مثل 32.6381" : "",
    lng: !f.lng.trim() ? "اكتب خط الطول أو اختر من الخريطة" : !NUM.test(f.lng.trim()) || Math.abs(lng) > 180 ? "رقم بين -180 و 180، مثل 14.2936" : "",
    photos: photos.length === 0 ? "اختر صورة المعلم" : "",
  };
  const show = (k: string) => ((tried || touched[k]) && errs[k] ? errs[k] : "");
  const bad = (k: string) => !!show(k);
  const ring = (k: string) => (bad(k) ? "!border-rose-400 !ring-4 !ring-rose-100" : "");
  const inv = (k: string) => ({ "aria-invalid": bad(k) || undefined, onBlur: leave(k) });

  const groups = {
    info: ["place_id", "city", "region", "category"],
    about: ["highlights", "description"],
    place: ["lat", "lng"],
    photos: ["photos"],
  };
  const ok = (keys: string[]) => keys.every((k) => !errs[k]);
  const steps = [ok(groups.info), ok(groups.about), ok(groups.place), ok(groups.photos)];
  const groupBad = (keys: string[]) => keys.some(bad);
  const reg = LANDMARK_REGION_LIST.find((r) => r.id === region);
  const cat = CATEGORIES.find((c) => c.id === category);
  const mapsUrl = !errs.lat && !errs.lng ? `https://maps.google.com/?q=${lat},${lng}` : "";

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // A site typed but not yet added counts too
    const typed = draft.split(/[،,\n]+/).map((s) => s.trim()).filter((s) => s.length >= 2 && !highlights.includes(s));
    const list = [...highlights, ...typed].slice(0, 15);
    if (typed.length) { setHighlights(list); setDraft(""); }
    setTried(true);
    setError(null);
    if (Object.entries(errs).some(([k, v]) => v && !(k === "highlights" && list.length > 0))) {
      setShake((s) => s + 1);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    setSaving(true);
    const saveError = await onSave({
      id,
      place_id: id,
      city: f.city.trim(),
      region,
      category,
      description: f.description.trim(),
      highlights: list,
      place_image: photos[0],
      latitude: lat,
      longitude: lng,
      google_maps_url: mapsUrl,
    });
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
        <div className="relative h-48 bg-gradient-to-br from-amber-100 to-slate-100">
          {photos[0] ? <img loading="lazy" decoding="async" key={photos[0].slice(-40)} src={photos[0]} alt="" className="ex-pop w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center text-slate-400"><ImagePlus className="w-8 h-8" aria-hidden="true" /></div>}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
          {reg && (
            <span className={`absolute top-2.5 start-2.5 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full text-white bg-gradient-to-br ${reg.tone}`}>
              <reg.icon className="w-3 h-3" aria-hidden="true" />{reg.label}
            </span>
          )}
          <div className="absolute bottom-2.5 inset-x-3 text-white">
            {cat && <span className="text-[10.5px] font-black text-amber-200 inline-flex items-center gap-1"><cat.icon className="w-3 h-3" aria-hidden="true" />{cat.label}</span>}
            <h5 className="font-black text-[18px] leading-tight truncate">{f.city.trim() || "اسم المعلم"}</h5>
          </div>
        </div>
        <div className="p-3.5 space-y-2.5">
          <p className="text-[12px] leading-6 text-slate-600 line-clamp-3 min-h-[3rem]">{f.description.trim() || "سيظهر الوصف هنا."}</p>
          {highlights.length > 0 && (
            <ol className="space-y-1">
              {highlights.slice(0, 4).map((h, i) => (
                <li key={h} className="flex items-center gap-2 text-[11.5px] font-bold text-slate-700">
                  <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 grid place-items-center text-[10px] font-black">{i + 1}</span>{h}
                </li>
              ))}
              {highlights.length > 4 && <li className="text-[11px] font-bold text-slate-400 ps-7">و{highlights.length - 4} محطات أخرى</li>}
            </ol>
          )}
          {mapsUrl && <a href={mapsUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] font-black text-[#00736F] hover:underline"><Navigation className="w-3 h-3" aria-hidden="true" />معاينة الموقع على الخريطة</a>}
        </div>
      </article>
    </>
  );

  return (
    <>
      <FormDialog
        formRef={formRef}
        label={isNew ? "إضافة معلم سياحي" : `تعديل ${attraction?.city}`}
        title={isNew ? "إضافة معلم سياحي" : `تعديل المعلم: ${attraction?.city}`}
        sub="يظهر في صفحة المعالم والخريطة، وتُبنى عليه الرحلات."
        icon={Landmark}
        decoIcon={Columns3}
        gradient="linear-gradient(120deg,#2B1A05,#6B4410 40%,#A86A12 72%,#E0A43A)"
        steps={steps}
        pendingText="أكمل الأقسام ليظهر المعلم كاملاً"
        onClose={onClose}
        onSubmit={submit}
        aside={preview}
        liveError={liveError}
        shake={shake}
        saving={saving}
        submitText={isNew ? "إضافة المعلم" : "حفظ التعديلات"}
      >
        <FormStep n={1} title="تعريف المعلم" sub="الرمز والاسم والمنطقة والتصنيف" done={steps[0]} bad={groupBad(groups.info)}>
          <div className="grid sm:grid-cols-2 gap-3">
            <FormField label="اسم المدينة أو الموقع السياحي" required error={show("city")} hint="هذا هو الاسم الذي يظهر للسياح.">
              <input className={`${input} ${ring("city")}`} value={f.city} onChange={set("city")} {...inv("city")} list="landmark-cities" maxLength={100} placeholder="مثال: لبدة الكبرى (الخمس)" autoFocus={isNew} />
              <datalist id="landmark-cities">{CITY_HINTS.map((c) => <option key={c} value={c} />)}</datalist>
            </FormField>
            <FormField label="رمز المعلم" required error={show("place_id")} hint={isNew ? "لا يتغير بعد الحفظ." : "لا يمكن تغيير الرمز."}>
              <input className={`${input} font-mono ${ring("place_id")} ${!isNew ? "bg-slate-100 text-slate-500" : ""}`} value={f.place_id}
                onChange={(e) => setF((p) => ({ ...p, place_id: e.target.value.replace(/\s/g, "").slice(0, 50) }))} {...inv("place_id")} readOnly={!isNew} dir="ltr" placeholder="LEP-001" />
            </FormField>
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-black text-slate-800">المنطقة <span className="text-rose-600">*</span></span>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="المنطقة" aria-invalid={bad("region") || undefined}>
              {LANDMARK_REGION_LIST.map((r) => {
                const on = region === r.id;
                return (
                  <button key={r.id} type="button" role="radio" aria-checked={on} onClick={() => { setRegion(r.id); setTouched((t) => ({ ...t, region: true })); }}
                    className={`relative p-3 rounded-2xl text-start cursor-pointer transition active:scale-[0.97] ring-1 ${on ? "ring-2 ring-[#A86A12] bg-amber-50/70 shadow-[0_10px_24px_-16px_rgba(168,106,18,.8)]" : bad("region") ? "ring-rose-300 bg-white" : "ring-slate-200 bg-white hover:ring-slate-300"}`}>
                    <span className={`w-9 h-9 rounded-xl grid place-items-center text-white bg-gradient-to-br ${r.tone} mb-2`}><r.icon className="w-4.5 h-4.5" aria-hidden="true" /></span>
                    <span className="block text-[13px] font-black text-slate-900">{r.label}</span>
                    <span className="block text-[11px] text-slate-500 leading-tight">{r.desc}</span>
                  </button>
                );
              })}
            </div>
            <FieldError text={show("region")} />
          </div>
          <div className="space-y-1.5">
            <span className="text-xs font-black text-slate-800">التصنيف <span className="text-rose-600">*</span></span>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="التصنيف">
              {CATEGORIES.map((c) => {
                const on = category === c.id;
                return (
                  <button key={c.id} type="button" role="radio" aria-checked={on} onClick={() => { setCategory(c.id); setTouched((t) => ({ ...t, category: true })); }}
                    className={`h-10 ps-2 pe-3.5 rounded-full text-xs font-black inline-flex items-center gap-1.5 border cursor-pointer transition active:scale-[0.96] ${on ? "bg-[#A86A12] border-transparent text-white shadow-[0_8px_18px_-10px_rgba(168,106,18,.9)]" : bad("category") ? "bg-white border-rose-300 text-slate-700" : "bg-white border-slate-200 text-slate-700 hover:border-[#A86A12]/50"}`}>
                    <span className={`w-7 h-7 rounded-full grid place-items-center ${on ? "bg-white/20" : "bg-amber-50 text-[#A86A12]"}`}><c.icon className="w-3.5 h-3.5" aria-hidden="true" /></span>
                    {c.label}
                  </button>
                );
              })}
              {category && !CATEGORIES.some((c) => c.id === category) && <span className="h-10 px-3.5 rounded-full bg-[#A86A12] text-white text-xs font-black inline-flex items-center">{category}</span>}
            </div>
            <FieldError text={show("category")} />
          </div>
        </FormStep>

        <FormStep n={2} title="ماذا سيرى السائح؟" sub="المحطات التي يزورها، ووصف يعرّف بالمكان" done={steps[1]} bad={groupBad(groups.about)}>
          <div className="space-y-2">
            <span className="text-xs font-black text-slate-800">أبرز المحطات <span className="text-rose-600">*</span></span>
            <div className={`rounded-2xl border bg-white p-2 ${bad("highlights") ? "border-rose-400 ring-4 ring-rose-100" : "border-slate-200 focus-within:border-[#00736F] focus-within:ring-4 focus-within:ring-[#00736F]/10"}`}>
              {highlights.length > 0 && (
                <ol className="flex flex-wrap gap-1.5 mb-2">
                  {highlights.map((h, i) => (
                    <li key={h} className="ex-pop h-8 ps-1 pe-2 rounded-full bg-amber-50 text-amber-900 text-xs font-black inline-flex items-center gap-1.5 ring-1 ring-amber-200">
                      <span className="w-6 h-6 rounded-full bg-white grid place-items-center text-[10px]">{i + 1}</span>
                      {h}
                      <button type="button" onClick={() => setHighlights((x) => x.filter((y) => y !== h))} aria-label={`حذف ${h}`} className="w-5 h-5 rounded-full hover:bg-amber-200 grid place-items-center cursor-pointer"><X className="w-3 h-3" aria-hidden="true" /></button>
                    </li>
                  ))}
                </ol>
              )}
              <div className="flex gap-2">
                <input
                  className="flex-1 h-10 px-2 bg-transparent text-sm font-semibold outline-none"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && draft.trim()) { e.preventDefault(); e.stopPropagation(); addHighlight(); } }}
                  onBlur={leave("highlights")}
                  aria-invalid={bad("highlights") || undefined}
                  maxLength={500}
                  placeholder={highlights.length ? "محطة أخرى…" : "مثال: المسرح الروماني، ثم اضغط Enter"}
                />
                <button type="button" onClick={addHighlight} disabled={!draft.trim()} className="h-10 px-3.5 rounded-xl bg-[#00736F]/10 text-[#00736F] text-xs font-black inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-default">
                  <Plus className="w-4 h-4" aria-hidden="true" /> إضافة
                </button>
              </div>
            </div>
            {show("highlights") ? <FieldError text={show("highlights")} /> : <p className="text-[11px] text-slate-500">اكتب المحطة واضغط Enter، أو الصق عدة محطات بينها فاصلة.</p>}
          </div>
          <FormField label="وصف المعلم" required error={show("description")} hint={`${f.description.trim().length} / 20 حرفاً على الأقل · التاريخ، ما يميّزه، أفضل طريقة لزيارته`}>
            <textarea className={`${input} h-28 py-2.5 resize-y leading-7 ${ring("description")}`} value={f.description} onChange={set("description")} {...inv("description")} maxLength={3000} placeholder="مثال: مدينة رومانية على الساحل، من أكمل المدن الأثرية في البحر المتوسط، فيها المسرح والسوق القديم وقوس سيبتيموس سيفيروس." />
          </FormField>
        </FormStep>

        <FormStep n={3} title="الموقع على الخريطة" sub="يظهر به المعلم على الخريطة التفاعلية، ويُولّد رابط خرائط Google تلقائياً" done={steps[2]} bad={groupBad(groups.place)}>
          <div className="grid sm:grid-cols-[1fr_1fr_auto] gap-3 items-start">
            <FormField label="خط العرض" required error={show("lat")}>
              <input className={`${input} font-mono ${ring("lat")}`} value={f.lat} onChange={(e) => setF((p) => ({ ...p, lat: e.target.value.replace(/[^\d.\-]/g, "").slice(0, 12) }))} {...inv("lat")} dir="ltr" inputMode="decimal" placeholder="32.6381" />
            </FormField>
            <FormField label="خط الطول" required error={show("lng")}>
              <input className={`${input} font-mono ${ring("lng")}`} value={f.lng} onChange={(e) => setF((p) => ({ ...p, lng: e.target.value.replace(/[^\d.\-]/g, "").slice(0, 12) }))} {...inv("lng")} dir="ltr" inputMode="decimal" placeholder="14.2936" />
            </FormField>
            <button type="button" onClick={() => setMapOpen(true)} className="sm:mt-[22px] h-11 px-4 rounded-xl bg-[#00736F] text-white text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer hover:bg-teal-900 active:scale-[0.97] transition">
              <MapPin className="w-4 h-4" aria-hidden="true" /> اختر من الخريطة
            </button>
          </div>
          {mapsUrl && (
            <p className="ex-pop text-[11px] font-bold text-emerald-700 bg-emerald-50 rounded-xl px-3 py-2 inline-flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5" aria-hidden="true" /> الرابط جاهز: <span dir="ltr" className="font-mono">{mapsUrl.replace("https://", "")}</span>
            </p>
          )}
        </FormStep>

        <FormStep n={4} title="صورة المعلم" sub="صورة أفقية واضحة، تظهر في البطاقة وصفحة المعلم" done={steps[3]} bad={bad("photos")}>
          <PhotoBoard photos={photos} onChange={setPhotos} max={1} bad={bad("photos")} onTouched={() => setTouched((t) => ({ ...t, photos: true }))} />
          <FieldError text={show("photos")} />
        </FormStep>
      </FormDialog>

      {mapOpen &&
        renderMapPicker({
          city: f.city.trim() || "طرابلس",
          currentUrl: mapsUrl,
          onSelect: (url) => {
            const m = url.match(/[?&]q=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/) || url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
            if (m) setF((p) => ({ ...p, lat: m[1], lng: m[2] }));
            setTouched((t) => ({ ...t, lat: true, lng: true }));
          },
          onClose: () => setMapOpen(false),
        })}
    </>
  );
}
