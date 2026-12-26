import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AlertCircle, Anchor, Bath, Camera, Check, CloudUpload, Compass, Droplet, Droplets, Eye, EyeOff, Fish, Gem, ImagePlus, Landmark, Loader2, MapPin, Mountain, Pencil, Plus,
  CornerDownLeft, Sailboat, Search, ShieldCheck, Sparkles, SquareParking, Sun, Tent, Ticket, Trash2, TreePalm, Umbrella, Users, UtensilsCrossed, Waves, X, type LucideIcon,
} from "lucide-react";
import { SectionCard } from "@/components/DashboardShell";
import { CoverPicker } from "@/components/AdminFormKit";
import { ChipFiltered } from "@/components/ChipFilters";
import { CONTRACT_KNOWN, contractChip } from "@/lib/adminChips";
import { platformNotify } from "@/components/PlatformAlert";
import { apiGetBeaches, apiGetHandicrafts, apiGetPlaces, apiSaveBeach, apiSaveHandicraft } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { enterToNextField, focusFirstInvalid } from "@/lib/formKeys";

type Kind = "beach" | "craft";
// Coast, desert south and mountains: beaches are on the coast, lakes and oases are mostly in the south (Ubari, Ghat, Ghadames…)
const CITY_GROUPS: { label: string; cities: string[] }[] = [
  { label: "الساحل", cities: ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "صبراتة", "زوارة", "الخمس", "زليتن", "سرت", "البيضاء", "شحات", "سوسة", "درنة", "طبرق", "أجدابيا", "رأس لانوف", "البريقة"] },
  { label: "الجنوب والصحراء", cities: ["أوباري", "غات", "غدامس", "سبها", "مرزق", "جرمة", "الكفرة", "هون", "ودان", "براك", "جالو", "أوجلة"] },
  { label: "الجبل", cities: ["نالوت", "غريان", "يفرن", "الجبل الأخضر"] },
];
const CITIES = CITY_GROUPS.flatMap((g) => g.cities);
const BEACH_TYPES = ["رملي", "صخري", "خليج", "جزيرة", "بحيرة", "بحيرة صحراوية", "واحة"];
const BEACH_FEATURES = ["مياه صافية", "مناسب للعائلات", "سباحة آمنة", "غوص", "صيد", "مظلات وكراسي", "مطاعم قريبة", "موقف سيارات", "دورات مياه", "إطلالة أثرية", "رياضات مائية", "تخييم", "كثبان رملية", "نخيل", "رحلات سفاري", "تزلج على الرمال"];
const MAPS = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
const input = "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none transition focus:border-[#00736F] focus:ring-4 focus:ring-[#00736F]/10";
// The same rules as the server: words with letters, and materials written as letters separated by commas
const LETTERS = /\p{L}{2,}/u;
const WORDS = /\p{L}{3,}/u;
const MATERIALS = /^[\p{L}\s،,\-]+$/u;
// «رقم التعاقد»: the key of the record, as written on the paper contract (same rule as the server)
const CONTRACT_NO = /^[A-Za-z0-9][A-Za-z0-9_/-]{1,49}$/;
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Tripoli" });
const addMonths = (from: string, months: number) => {
  const d = new Date(`${from}T12:00:00`);
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
};

const CONF = {
  beach: { title: "الشواطئ والبحيرات", add: "إضافة شاطئ أو بحيرة", icon: Waves, color: "#0E7490", idKey: "beach_id", nameKey: "beach_name", img: "beach_image_", page: "صفحة شواطئ ليبيا" },
  craft: { title: "الحرف اليدوية الليبية", add: "إضافة حرفة", icon: Gem, color: "#B45309", idKey: "craft_id", nameKey: "craft_name", img: "craft_image_", page: "صفحة الحرف اليدوية" },
} as const;

/**
 * The admin's «شواطئ ليبيا» and «الحرف اليدوية» sections: the list and the add / edit dialog (blurred background).
 * Nothing is deleted: «موقوف» hides the record from tourists and keeps it.
 */
export function AdminExploreSection({ kind, openNew, onOpened }: { kind: Kind; openNew?: boolean; onOpened?: () => void }) {
  const c = CONF[kind];
  const [rows, setRows] = useState<any[] | null>(null);
  const [places, setPlaces] = useState<{ id: string; name: string }[]>([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<any | "new" | null>(null);

  const load = () => (kind === "beach" ? apiGetBeaches(true) : apiGetHandicrafts(true)).then((list) => setRows([...list].reverse())) /* newest on top in the admin */.catch(() => setRows([]));
  useEffect(() => {
    setRows(null);
    load();
    if (kind === "craft")
      apiGetPlaces().then((list) =>
        setPlaces(list.map((p) => ({ id: String(p.place_id), name: String(p.place_name || p.city || p.place_id) })).sort((a, b) => a.name.localeCompare(b.name, "ar"))),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  // The dashboard's quick action («إضافة شاطئ» / «إضافة حرفة») opens the add dialog at once
  useEffect(() => {
    if (openNew) {
      setEditing("new");
      onOpened?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openNew]);

  // ?focus=<contract number> from a contract notification: that card is outlined and scrolled to
  const focusId = typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get("focus") ?? "";
  useEffect(() => {
    if (!focusId || !rows?.length) return;
    const t = setTimeout(() => document.getElementById(`explore-${kind}-${focusId}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 250);
    return () => clearTimeout(t);
  }, [focusId, rows, kind]);

  const shown = useMemo(() => {
    const q = query.trim();
    return (rows ?? []).filter((r) => !q || `${r[c.nameKey]} ${r[c.idKey]} ${r.city ?? ""} ${r.place_name ?? ""}`.includes(q));
  }, [rows, query, c.nameKey]);

  // Records saved before contract dates existed: without an end date no expiry reminder can reach the admin
  const undated = useMemo(() => (rows ?? []).filter((r) => !r.contract_end_date), [rows]);

  return (
    <SectionCard
      title={
        <span className="inline-flex items-center gap-2">
          <c.icon className="w-5 h-5" style={{ color: c.color }} aria-hidden="true" />
          <span>{c.title}</span>
        </span>
      }
      action={
        <button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-1.5 px-4 py-2 text-white rounded-xl text-xs font-black cursor-pointer transition hover:opacity-90" style={{ background: c.color }}>
          <Plus className="w-4 h-4" aria-hidden="true" /> {c.add}
        </button>
      }
    >
      <div className="space-y-4 text-right">
        <label className="flex items-center gap-2 h-11 px-3 rounded-xl border border-slate-200 bg-white focus-within:border-[#00736F]">
          <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={kind === "beach" ? "ابحث باسم الشاطئ أو البحيرة أو المدينة" : "ابحث باسم الحرفة أو المعلم"} className="flex-1 text-sm outline-none bg-transparent" />
        </label>
        {undated.length > 0 && (
          <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
            <p className="flex-1 min-w-[220px] text-xs font-bold text-amber-900 leading-relaxed">
              {undated.length} {kind === "beach" ? "من الشواطئ والبحيرات" : "من الحرف"} بدون تاريخ عقد، فلا يصلك تذكير قبل انتهاء عقدها. افتح كل سجل وأدخل تاريخي العقد من العقد الورقي.
            </p>
            <button type="button" onClick={() => setEditing(undated[0])} className="h-9 px-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition">
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" /> ابدأ بـ«{undated[0][c.nameKey]}»
            </button>
          </div>
        )}
        {rows === null ? (
          <div className="py-10 text-center text-sm text-slate-500"><Loader2 className="w-5 h-5 mx-auto animate-spin" aria-hidden="true" /></div>
        ) : shown.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">{rows.length === 0 ? `لا توجد سجلات بعد. اضغط «${c.add}».` : "لا توجد نتائج لهذا البحث."}</div>
        ) : (
          <ChipFiltered items={shown} groups={[
            ...(kind === "beach" ? [{ key: "type", label: "النوع", of: (r: any) => r.beach_type || "", known: BEACH_TYPES }, { key: "fee", label: "الدخول", of: (r: any) => (Number(r.entry_fee) > 0 ? "برسوم" : "مجاني"), known: ["مجاني", "برسوم"] }] : []),
            { key: "city", label: kind === "beach" ? "المدينة" : "المعلم", of: (r: any) => (kind === "beach" ? r.city : r.place_name || r.city) },
            { key: "status", label: "الحالة", of: (r: any) => (r.status === "موقوف" ? "موقوف" : "نشط"), known: ["نشط", "موقوف"] },
            { key: "contract", label: "العقد", of: (r: any) => contractChip(r.contract_end_date), known: CONTRACT_KNOWN },
          ]}>{(chipped) => (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {chipped.map((r) => {
              const stopped = r.status === "موقوف";
              const end = String(r.contract_end_date ?? "").slice(0, 10);
              const daysLeft = end ? Math.round((new Date(`${end}T00:00:00`).getTime() - new Date(`${today()}T00:00:00`).getTime()) / 86400000) : null;
              const focused = focusId !== "" && String(r[c.idKey]) === focusId;
              return (
                <article key={r[c.idKey]} id={`explore-${kind}-${r[c.idKey]}`} className={`rounded-2xl border bg-white overflow-hidden transition ${focused ? "ring-4 ring-amber-300 border-amber-400" : stopped ? "border-rose-200 opacity-75" : "border-slate-200"}`}>
                  <div className="relative h-32 bg-slate-100">
                    {r.photos?.[0] && <img loading="lazy" decoding="async" src={r.photos[0]} alt="" className="w-full h-full object-cover" />}
                    <span className={`absolute top-2 start-2 text-[11px] font-black px-2 py-0.5 rounded-full text-white ${stopped ? "bg-rose-600" : "bg-emerald-600"}`}>{stopped ? "موقوف (مخفي)" : "نشط"}</span>
                    {(r.beach_type || r.place_name) && <span className="absolute top-2 end-2 text-[11px] font-black px-2 py-0.5 rounded-full bg-white/95 text-slate-700">{r.beach_type || r.place_name}</span>}
                  </div>
                  <div className="p-3.5 space-y-2">
                    <h4 className="font-black text-sm text-slate-900">{r[c.nameKey]}</h4>
                    <p className="text-[11px] text-slate-500 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{r.city || r.place_name} · {r.photos?.length ?? 0} صور</p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-black">
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono" dir="ltr">{r[c.idKey]}</span>
                      {daysLeft === null ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 inline-flex items-center gap-1"><AlertCircle className="w-3 h-3" aria-hidden="true" />أدخل تاريخ العقد</span>
                      ) : daysLeft <= 0 ? (
                        <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700">انتهى العقد {end}</span>
                      ) : daysLeft <= 30 ? (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800">ينتهي بعد {daysLeft} يوماً</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">العقد حتى {end}</span>
                      )}
                    </div>
                    <button type="button" onClick={() => setEditing(r)} className={`w-full h-9 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition ${daysLeft === null || daysLeft <= 30 ? "bg-amber-500 hover:bg-amber-600 text-white" : "bg-[#F4F6F8] hover:bg-slate-200 text-slate-800"}`}>
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" /> {daysLeft === null ? "أدخل تاريخ العقد" : daysLeft <= 30 ? "جدّد العقد" : "تعديل"}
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
        <ExploreFormModal
          kind={kind}
          row={editing === "new" ? null : editing}
          places={places}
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

/** The add dialog alone, opened from the overview's quick actions without leaving the overview */
export function ExploreAddDialog({ kind, onClose }: { kind: Kind; onClose: () => void }) {
  const [places, setPlaces] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    if (kind === "craft")
      apiGetPlaces().then((list) =>
        setPlaces(list.map((p) => ({ id: String(p.place_id), name: String(p.place_name || p.city || p.place_id) })).sort((a, b) => a.name.localeCompare(b.name, "ar"))),
      );
  }, [kind]);
  return (
    <ExploreFormModal
      kind={kind}
      row={null}
      places={places}
      onClose={onClose}
      onSaved={(message) => {
        platformNotify(message);
        onClose();
      }}
    />
  );
}

function Field({ label, hint, required, error, children }: { label: string; hint?: string; required?: boolean; error?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-[12.5px] font-black text-slate-700">{label}{required && <span className="text-rose-600"> *</span>}</span>
      {children}
      {error ? (
        <span role="alert" className="ex-pop flex items-center gap-1 text-[11px] font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />{error}</span>
      ) : hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

// Each beach type and feature with its own icon, so the admin picks by sight
const TYPE_ICONS: Record<string, LucideIcon> = { رملي: Sun, صخري: Mountain, خليج: Anchor, جزيرة: TreePalm, بحيرة: Droplets, "بحيرة صحراوية": Droplets, واحة: TreePalm };
const FEATURE_ICONS: Record<string, LucideIcon> = {
  "مياه صافية": Droplet, "مناسب للعائلات": Users, "سباحة آمنة": ShieldCheck, غوص: Waves, صيد: Fish, "مظلات وكراسي": Umbrella,
  "مطاعم قريبة": UtensilsCrossed, "موقف سيارات": SquareParking, "دورات مياه": Bath, "إطلالة أثرية": Landmark, "رياضات مائية": Sailboat, تخييم: Tent, "كثبان رملية": Mountain, نخيل: TreePalm, "رحلات سفاري": Compass, "تزلج على الرمال": Mountain,
};

function Section({ n, title, done, children }: { n: number; title: string; done: boolean; children: ReactNode }) {
  return (
    <section className="ex-sec bg-white rounded-3xl p-4 sm:p-5 ring-1 ring-slate-200/70" style={{ animationDelay: `${n * 60}ms` }}>
      <div className="flex items-center gap-2.5 mb-4">
        <span className={`w-7 h-7 rounded-full grid place-items-center text-xs font-black transition-colors ${done ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500"}`}>
          {done ? <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" /> : n}
        </span>
        <h4 className="text-sm font-black text-slate-900">{title}</h4>
      </div>
      {children}
    </section>
  );
}

function ExploreFormModal({ kind, row, places, onClose, onSaved }: { kind: Kind; row: any | null; places: { id: string; name: string }[]; onClose: () => void; onSaved: (message: string) => void }) {
  const c = CONF[kind];
  const isNew = !row;
  const beach = kind === "beach";
  const [f, setF] = useState<Record<string, string>>(() => ({
    name: row?.[c.nameKey] ?? "",
    city: row?.city ?? "",
    beach_type: row?.beach_type ?? "",
    place_id: row?.place_id ?? "",
    materials: row?.materials ?? "",
    market_name: row?.market_name ?? "",
    description: row?.description ?? "",
    google_maps_url: row?.google_maps_url ?? "",
    status: row?.status ?? "نشط",
    entry_fee: Number(row?.entry_fee) > 0 ? String(Number(row.entry_fee)) : "",
    contract_no: row?.[CONF[kind].idKey] ?? "",
    contract_start_date: String(row?.contract_start_date ?? "").slice(0, 10) || today(),
    contract_end_date: String(row?.contract_end_date ?? "").slice(0, 10),
  }));
  const savedEnd = String(row?.contract_end_date ?? "").slice(0, 10);
  const [paid, setPaid] = useState<boolean>(Number(row?.entry_fee) > 0);
  const [features, setFeatures] = useState<string[]>(row?.features ?? []);
  const [photos, setPhotos] = useState<string[]>(row?.photos ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tried, setTried] = useState(false);
  // A field shows its error once the admin has left it, or after a save was tried
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));


  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).filter((x) => x.type.startsWith("image/")).slice(0, 5 - photos.length);
    const data = await Promise.all(picked.map((file) => fileToCompressedDataUrl(file).catch(() => "")));
    setPhotos((p) => [...p, ...data.filter(Boolean)].slice(0, 5));
    setTouched((t) => ({ ...t, photos: true }));
  };

  // Field errors, shown under each field once the admin has left it (or tried to save)
  const name = f.name.trim();
  const fee = Number(f.entry_fee);
  const errs: Record<string, string> = {
    name: !name
      ? beach ? "اكتب اسم الشاطئ أو البحيرة" : "اكتب اسم الحرفة"
      : name.length < 3 ? "الاسم قصير، 3 أحرف على الأقل" : !LETTERS.test(name) ? "اكتب الاسم بالحروف، لا بالأرقام فقط" : "",
    where: beach ? (!f.city ? "اختر المدينة" : "") : !f.place_id ? "اختر المعلم السياحي" : "",
    fee: beach && paid ? (!f.entry_fee ? "اكتب رسوم الدخول، أو اختر «مجاني»" : !(fee >= 1 && fee <= 1000) ? "الرسوم من 1 إلى 1000 دينار" : "") : "",
    materials: !beach && f.materials.trim() && !MATERIALS.test(f.materials.trim()) ? "حروف فقط، وافصل بين المواد بفاصلة: طين، صوف" : "",
    market: !beach && f.market_name.trim() && (f.market_name.trim().length < 3 || !LETTERS.test(f.market_name)) ? "اكتب اسم المكان بالحروف (3 أحرف على الأقل)" : "",
    contract_no: !isNew ? "" : !f.contract_no.trim() ? "اكتب رقم التعاقد كما في العقد الورقي" : !CONTRACT_NO.test(f.contract_no.trim()) ? "أحرف إنجليزية وأرقام فقط (ويجوز - و _ و /)، من 2 إلى 50" : "",
    contract_end: !f.contract_end_date
      ? "حدد تاريخ نهاية العقد"
      : f.contract_start_date && f.contract_end_date < f.contract_start_date
        ? "نهاية العقد لا تكون قبل بدايته"
        : f.contract_end_date !== savedEnd && f.contract_end_date <= today() ? "اختر تاريخاً قادماً (بعد اليوم)" : "",
    photos: photos.length === 0 ? "أضف صورة واحدة على الأقل" : "",
    description: f.description.trim() && !WORDS.test(f.description) ? "اكتب الوصف بكلمات مفهومة" : "",
    maps: f.google_maps_url.trim() && !MAPS.test(f.google_maps_url.trim()) ? "يجب أن يكون رابطاً من خرائط Google" : "",
  };
  const mapsBad = !!errs.maps;
  const show = (k: string) => ((tried || touched[k]) && errs[k] ? errs[k] : "");
  const leave = (k: string) => () => setTouched((t) => (t[k] ? t : { ...t, [k]: true }));
  const inv = (k: string) => ({ "aria-invalid": !!show(k) || undefined, onBlur: leave(k) });
  const steps = [!errs.name && !errs.where, !errs.contract_no && !errs.contract_end, beach ? (!!f.beach_type || features.length > 0) && !errs.fee : (!!f.materials.trim() || !!f.market_name.trim()) && !errs.materials && !errs.market, photos.length > 0, !!f.description.trim() && !errs.description && !mapsBad];
  const doneCount = steps.filter(Boolean).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    const count = Object.values(errs).filter(Boolean).length;
    if (count) {
      // The message itself is worked out live from the fields (it shrinks as they are fixed)
      setShake((x) => x + 1);
      requestAnimationFrame(() => focusFirstInvalid(formRef.current));
      return;
    }
    setError("");
    setSaving(true);
    const body: Record<string, unknown> = {
      [c.nameKey]: name,
      description: f.description.trim(),
      google_maps_url: f.google_maps_url.trim(),
      status: f.status,
    };
    if (isNew) Object.assign(body, { is_new: true, [c.idKey]: f.contract_no.trim() });
    else body[c.idKey] = row[c.idKey];
    Object.assign(body, { contract_start_date: f.contract_start_date || null, contract_end_date: f.contract_end_date });
    if (beach) Object.assign(body, { city: f.city, beach_type: f.beach_type || null, features, entry_fee: paid ? Number(f.entry_fee) : 0 });
    else Object.assign(body, { place_id: f.place_id, materials: f.materials.trim(), market_name: f.market_name.trim() });
    for (let i = 0; i < 5; i++) body[`${c.img}${i + 1}`] = photos[i] ?? "";
    const res = beach ? await apiSaveBeach(body) : await apiSaveHandicraft(body);
    setSaving(false);
    if (!res.ok) {
      setShake((x) => x + 1);
      return setError(res.error || "تعذّر الحفظ");
    }
    onSaved(res.message || "تم الحفظ بنجاح");
  };

  const placeName = places.find((p) => p.id === f.place_id)?.name;
  const ring = (k: string) => (show(k) ? "!border-rose-400 !ring-4 !ring-rose-100" : "");

  const wrong = Object.values(errs).filter(Boolean).length;
  const liveError = tried && wrong ? (wrong === 1 ? "بقي حقل واحد يحتاج تصحيحاً، وهو محدد باللون الأحمر." : `بقيت ${wrong} حقول تحتاج تصحيحاً، وهي محددة باللون الأحمر.`) : error;
  return (
    <div className="fixed inset-0 z-50 bg-[#0B1424]/70 backdrop-blur-md grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl">
      <form ref={formRef} onSubmit={submit} onKeyDown={enterToNextField} noValidate onClick={(e) => e.stopPropagation()} className="w-full max-w-5xl bg-[#F4F6F8] rounded-[28px] overflow-hidden my-6 animate-dialog-in text-right shadow-[0_40px_100px_-30px_rgba(0,0,0,.6)]" aria-label={isNew ? c.add : "تعديل"}>
        {/* Header: the sea (or the clay) with the progress of the form */}
        <div className="relative overflow-hidden text-white" style={{ background: beach ? "linear-gradient(120deg,#0B3B52,#0E7490 55%,#22B8CF)" : "linear-gradient(120deg,#3B1F0B,#B45309 60%,#E59A3C)" }}>
          {beach && (
            <svg aria-hidden className="ex-wave absolute -bottom-1 inset-x-0 w-[200%] h-10 opacity-30" viewBox="0 0 1200 40" preserveAspectRatio="none">
              <path d="M0 20 Q 75 0 150 20 T 300 20 T 450 20 T 600 20 T 750 20 T 900 20 T 1050 20 T 1200 20 V40 H0z" fill="#fff" />
            </svg>
          )}
          <div className="relative p-5 sm:p-6 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <span className="w-12 h-12 rounded-2xl bg-white/15 ring-1 ring-white/25 grid place-items-center"><c.icon className="w-6 h-6" aria-hidden="true" /></span>
              <div>
                <h3 className="text-xl font-black tracking-[-0.01em]">{isNew ? c.add : `تعديل: ${row[c.nameKey]}`}</h3>
                <p className="text-xs text-white/75 mt-0.5">يظهر للسياح في {c.page} بالمنصة والتطبيق.</p>
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer transition"><X className="w-4 h-4" aria-hidden="true" /></button>
          </div>
          <div className="relative px-5 sm:px-6 pb-5">
            <div className="flex items-center justify-between text-[11px] font-bold text-white/80 mb-1.5">
              <span>اكتمل {doneCount} من 5</span>
              <span>{doneCount === 5 ? "جاهز للحفظ" : "أكمل الأقسام لتظهر البطاقة كاملة"}</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
              <div className="h-full rounded-full bg-white transition-[width] duration-500" style={{ width: `${(doneCount / 5) * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr_300px] gap-4 p-4 sm:p-5 max-h-[68vh] overflow-y-auto">
          <div className="space-y-4 min-w-0">
            <Section n={1} title={beach ? "الاسم والمكان" : "اسم الحرفة ومكانها"} done={steps[0]}>
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label={beach ? "اسم الشاطئ أو البحيرة" : "اسم الحرفة"} required error={show("name")}>
                  <input className={`${input} ${ring("name")}`} value={f.name} onChange={set("name")} {...inv("name")} maxLength={200} autoFocus={isNew} placeholder={beach ? "مثال: شاطئ صبراتة الأثري، أو بحيرة قبر عون" : "مثال: صناعة الفخار"} />
                </Field>
                {beach ? (
                  <Field label="المدينة" required error={show("where")}>
                    <select className={`${input} cursor-pointer ${ring("where")}`} value={f.city} onChange={set("city")} {...inv("where")}>
                      <option value="">اختر المدينة</option>
                      {f.city && !CITIES.includes(f.city) && <option>{f.city}</option>}
                      {CITY_GROUPS.map((g) => (
                        <optgroup key={g.label} label={g.label}>
                          {g.cities.map((x) => <option key={x}>{x}</option>)}
                        </optgroup>
                      ))}
                    </select>
                  </Field>
                ) : (
                  <Field label="المعلم السياحي" required error={show("where")} hint="الحرفة مرتبطة بأحد المعالم المسجلة في المنصة">
                    <select className={`${input} cursor-pointer ${ring("where")}`} value={f.place_id} onChange={set("place_id")} {...inv("where")}>
                      <option value="">اختر المعلم</option>
                      {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </Field>
                )}
              </div>
            </Section>


            <Section n={2} title="العقد" done={steps[1]}>
              <div className="grid sm:grid-cols-3 gap-3">
                <Field label="رقم التعاقد" required={isNew} error={show("contract_no")} hint={isNew ? "هو رقم السجل، ولا يتغير بعد الحفظ" : "لا يمكن تغيير رقم التعاقد"}>
                  <input className={`${input} font-mono tracking-wide ${ring("contract_no")} ${!isNew ? "bg-slate-100 text-slate-500" : ""}`} dir="ltr" value={f.contract_no}
                    onChange={(e) => setF((p) => ({ ...p, contract_no: e.target.value.replace(/\s/g, "").slice(0, 50) }))} {...inv("contract_no")} readOnly={!isNew}
                    placeholder={beach ? "BCH-2027-001" : "CRF-2027-001"} />
                </Field>
                <Field label="بداية العقد">
                  <input type="date" className={input} value={f.contract_start_date} onChange={set("contract_start_date")} />
                </Field>
                <Field label="نهاية العقد" required error={show("contract_end")} hint={show("contract_end") ? undefined : "نذكّرك قبل انتهائه بشهر"}>
                  <input type="date" className={`${input} ${ring("contract_end")}`} value={f.contract_end_date} min={f.contract_start_date || undefined} onChange={set("contract_end_date")} {...inv("contract_end")} />
                </Field>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-500 me-1">مدة العقد:</span>
                {[{ t: "6 أشهر", m: 6 }, { t: "سنة", m: 12 }, { t: "سنتان", m: 24 }, { t: "3 سنوات", m: 36 }].map((o) => {
                  const end = addMonths(f.contract_start_date || today(), o.m);
                  const on = f.contract_end_date === end;
                  return (
                    <button key={o.t} type="button" aria-pressed={on} onClick={() => { setF((p) => ({ ...p, contract_end_date: end })); setTouched((t) => ({ ...t, contract_end: true })); }}
                      className={`h-8 px-3 rounded-full text-xs font-black border cursor-pointer transition active:scale-95 ${on ? "text-white border-transparent" : "bg-white border-slate-200 text-slate-600 hover:border-slate-400"}`} style={on ? { background: c.color } : undefined}>
                      {o.t}
                    </button>
                  );
                })}
              </div>
            </Section>

            {beach ? (
              <Section n={3} title="النوع والمميزات" done={steps[2]}>
                <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {BEACH_TYPES.map((t) => {
                    const on = f.beach_type === t;
                    const Icon = TYPE_ICONS[t] ?? Waves;
                    return (
                      <button key={t} type="button" aria-pressed={on} onClick={() => setF((p) => ({ ...p, beach_type: on ? "" : t }))}
                        className={`group relative h-[76px] rounded-2xl border-2 cursor-pointer transition active:scale-[0.97] flex flex-col items-center justify-center gap-1.5 ${on ? "border-[#0E7490] bg-[#ECFEFF] text-[#0E7490] shadow-[0_10px_24px_-14px_rgba(14,116,144,.8)]" : "border-slate-200 bg-white text-slate-600 hover:border-[#0E7490]/40"}`}>
                        <Icon className={`w-6 h-6 transition-transform ${on ? "scale-110" : "group-hover:-translate-y-0.5"}`} aria-hidden="true" />
                        <span className="text-xs font-black">{t}</span>
                        {on && <span className="absolute top-1.5 start-1.5 w-4 h-4 rounded-full bg-[#0E7490] text-white grid place-items-center"><Check className="w-3 h-3" strokeWidth={3} aria-hidden="true" /></span>}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-[12.5px] font-black text-slate-700">المميزات</span>
                  <span className="text-[11px] font-bold text-slate-500">{features.length ? `${features.length} مختارة` : "اختر ما ينطبق"}</span>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[...new Set([...BEACH_FEATURES, ...features])].map((x) => {
                    const on = features.includes(x);
                    const Icon = FEATURE_ICONS[x] ?? Sparkles;
                    return (
                      <button key={x} type="button" aria-pressed={on} onClick={() => setFeatures((p) => (on ? p.filter((y) => y !== x) : [...p, x]))}
                        className={`h-9 ps-2 pe-3 rounded-full text-xs font-black border cursor-pointer transition active:scale-[0.96] inline-flex items-center gap-1.5 ${on ? "text-white border-transparent bg-[#0E7490] shadow-[0_8px_18px_-10px_rgba(14,116,144,.9)]" : "bg-white border-slate-200 text-slate-700 hover:border-[#0E7490]/40"}`}>
                        <span className={`w-6 h-6 rounded-full grid place-items-center ${on ? "bg-white/20" : "bg-slate-100 text-[#0E7490]"}`}>
                          {on ? <Check className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" /> : <Icon className="w-3.5 h-3.5" aria-hidden="true" />}
                        </span>
                        {x}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 rounded-2xl bg-slate-50 p-3 ring-1 ring-slate-200/70">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[12.5px] font-black text-slate-700 inline-flex items-center gap-1.5"><Ticket className="w-4 h-4 text-[#0E7490]" aria-hidden="true" /> الدخول</span>
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-white ring-1 ring-slate-200">
                      {[{ v: false, t: "مجاني" }, { v: true, t: "برسوم" }].map((o) => (
                        <button key={o.t} type="button" aria-pressed={paid === o.v} onClick={() => setPaid(o.v)}
                          className={`h-8 px-4 rounded-lg text-xs font-black cursor-pointer transition ${paid === o.v ? (o.v ? "bg-amber-500 text-white" : "bg-emerald-500 text-white") : "text-slate-500 hover:text-slate-800"}`}>
                          {o.t}
                        </button>
                      ))}
                    </div>
                  </div>
                  {paid && (
                    <div className="ex-pop mt-3">
                      <div className="relative max-w-[220px]">
                        <input inputMode="decimal" className={`${input} pe-12 ${ring("fee")}`} value={f.entry_fee} onChange={(e) => setF((p) => ({ ...p, entry_fee: e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1").slice(0, 7) }))} {...inv("fee")} placeholder="مثال: 5" aria-label="رسوم الدخول" />
                        <span className="absolute top-1/2 -translate-y-1/2 end-3 text-xs font-black text-slate-400">د.ل</span>
                      </div>
                      <p role={show("fee") ? "alert" : undefined} className={`mt-1.5 text-[11px] font-bold ${show("fee") ? "text-rose-600" : "text-slate-500"}`}>{show("fee") || "سعر دخول الشخص الواحد."}</p>
                    </div>
                  )}
                </div>
              </Section>
            ) : (
              <Section n={3} title="المواد ومكان الشراء" done={steps[2]}>
                <div className="grid sm:grid-cols-2 gap-3">
                  <Field label="المواد المستخدمة" error={show("materials")} hint="افصل بينها بفاصلة، مثل: طين، صوف"><input className={`${input} ${ring("materials")}`} value={f.materials} onChange={set("materials")} {...inv("materials")} maxLength={300} placeholder="طين، جلد، صوف، فضة…" /></Field>
                  <Field label="مكان المشاهدة أو الشراء" error={show("market")}><input className={`${input} ${ring("market")}`} value={f.market_name} onChange={set("market_name")} {...inv("market")} maxLength={200} placeholder="مثال: سوق المشير بالمدينة القديمة" /></Field>
                </div>
              </Section>
            )}

            <Section n={4} title="الصور" done={steps[3]}>
              <div
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
                className={`rounded-2xl transition ${dragOver ? "ring-2 ring-offset-2 ring-[#0E7490] bg-cyan-50/60" : ""}`}
              >
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {photos.map((p, i) => (
                    <div key={i} className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200 ring-1 ring-black/5">
                      <img loading="lazy" decoding="async" src={p} alt="" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                      {i === 0 && <span className="absolute bottom-1 start-1 text-[10px] font-black text-white px-1.5 py-0.5 rounded-md" style={{ background: c.color }}>الغلاف</span>}
                      <div className="absolute top-1 end-1 flex gap-1">
                        {i > 0 && (
                          <button type="button" onClick={() => setPhotos((x) => [x[i], ...x.filter((_, j) => j !== i)])} title="اجعلها الغلاف" className="w-7 h-7 rounded-lg bg-white/95 text-slate-700 grid place-items-center cursor-pointer"><Camera className="w-3.5 h-3.5" aria-hidden="true" /></button>
                        )}
                        <button type="button" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} title="حذف الصورة" className="w-7 h-7 rounded-lg bg-white/95 text-rose-600 grid place-items-center cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                      </div>
                    </div>
                  ))}
                  {photos.length < 5 && (
                    <button type="button" onClick={() => fileRef.current?.click()} aria-invalid={!!show("photos") || undefined}
                      className={`aspect-[4/3] rounded-xl border-2 border-dashed grid place-items-center cursor-pointer transition ${show("photos") ? "border-rose-300 bg-rose-50 text-rose-500" : "border-slate-300 hover:border-[#0E7490] bg-white text-slate-500 hover:text-[#0E7490]"} ${photos.length === 0 ? "col-span-3 sm:col-span-5 aspect-auto h-32" : ""}`}>
                      <span className="text-center px-2">
                        <CloudUpload className="w-7 h-7 mx-auto" aria-hidden="true" />
                        <span className="block text-[12px] font-black mt-1">{photos.length === 0 ? "اسحب الصور إلى هنا أو اضغط للاختيار" : "إضافة صور"}</span>
                        {photos.length === 0 && <span className="block text-[11px] font-bold opacity-70">حتى 5 صور، واختر صورة الغلاف بعد الرفع</span>}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              <CoverPicker photos={photos} onPick={(i) => setPhotos((x) => [x[i], ...x.filter((_, j) => j !== i)])} accent={c.color} />
              {show("photos") && <p role="alert" className="ex-pop mt-2 flex items-center gap-1 text-[11px] font-bold text-rose-600"><AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />{show("photos")}</p>}
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
            </Section>

            <Section n={5} title="الوصف والموقع" done={steps[4]}>
              <div className="space-y-3">
                <Field label="الوصف" error={show("description")} hint={`${f.description.length} / 3000`}>
                  <textarea className={`${input} h-28 py-2.5 resize-y leading-7 ${ring("description")}`} value={f.description} onChange={set("description")} {...inv("description")} maxLength={3000}
                    placeholder={beach ? "صفه للسائح: الرمال أو المياه، ما يميّزه، وكيف يصل إليه." : "صف الحرفة: تاريخها، طريقة صنعها، وما يميّزها."} />
                </Field>
                <Field label="رابط الموقع على خرائط Google" error={show("maps")}>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 left-3" aria-hidden="true" />
                    <input className={`${input} font-mono text-xs !pl-9 ${ring("maps")}`} dir="ltr" value={f.google_maps_url} onChange={set("google_maps_url")} {...inv("maps")} placeholder="https://maps.google.com/?q=…" />
                  </div>
                </Field>
              </div>
            </Section>
          </div>

          {/* Live preview: the card tourists will see, and whether it is shown */}
          <aside className="lg:sticky lg:top-0 self-start space-y-3">
            <p className="text-[11px] font-black text-slate-500 inline-flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" aria-hidden="true" /> هكذا يراه السائح</p>
            <article className="rounded-3xl bg-white overflow-hidden ring-1 ring-slate-200 shadow-[0_24px_50px_-30px_rgba(11,20,36,.55)]">
              <div className="relative h-40 bg-gradient-to-br from-cyan-100 to-slate-100">
                {photos[0] ? (
                  <img loading="lazy" decoding="async" key={photos[0].slice(-40)} src={photos[0]} alt="" className="ex-pop w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full grid place-items-center text-slate-400"><ImagePlus className="w-8 h-8" aria-hidden="true" /></div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                {beach && f.beach_type && (
                  <span className="absolute top-2.5 start-2.5 inline-flex items-center gap-1 text-[11px] font-black px-2 py-1 rounded-full bg-white/95 text-[#0E7490]">
                    {(() => { const I = TYPE_ICONS[f.beach_type] ?? Waves; return <I className="w-3 h-3" aria-hidden="true" />; })()}
                    {f.beach_type}
                  </span>
                )}
                {beach && (
                  <span className={`absolute top-2.5 end-2.5 text-[11px] font-black px-2 py-1 rounded-full text-white ${paid ? "bg-amber-500" : "bg-emerald-500"}`}>
                    {paid ? (Number(f.entry_fee) > 0 ? `دخول ${Number(f.entry_fee)} د.ل` : "دخول برسوم") : "دخول مجاني"}
                  </span>
                )}
                <div className="absolute bottom-2.5 inset-x-3 text-white">
                  <h5 className="font-black text-[17px] leading-tight truncate">{f.name.trim() || (beach ? "الاسم" : "اسم الحرفة")}</h5>
                  <p className="text-[11px] font-bold text-white/85 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{(beach ? f.city : placeName) || "المكان"}</p>
                </div>
              </div>
              <div className="p-3.5 space-y-2.5">
                <p className="text-[12px] leading-6 text-slate-600 line-clamp-3 min-h-[3rem]">{f.description.trim() || "سيظهر الوصف هنا."}</p>
                {beach && features.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {features.slice(0, 4).map((x) => <span key={x} className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-cyan-50 text-[#0E7490]">{x}</span>)}
                    {features.length > 4 && <span className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">+{features.length - 4}</span>}
                  </div>
                )}
                {!beach && f.materials.trim() && <p className="text-[11px] font-bold text-amber-700">{f.materials}</p>}
              </div>
            </article>

            <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
              <p className="text-[12px] font-black text-slate-700 mb-2">حالة الظهور</p>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100">
                {(["نشط", "موقوف"] as const).map((s) => (
                  <button key={s} type="button" aria-pressed={f.status === s} onClick={() => setF((p) => ({ ...p, status: s }))}
                    className={`h-9 rounded-lg text-xs font-black cursor-pointer transition inline-flex items-center justify-center gap-1.5 ${f.status === s ? (s === "نشط" ? "bg-white text-emerald-700 shadow-sm" : "bg-white text-rose-700 shadow-sm") : "text-slate-500"}`}>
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
            <button type="submit" disabled={saving} className="h-11 px-8 rounded-xl text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 hover:opacity-90 active:scale-[0.98] transition" style={{ background: c.color }}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Check className="w-4 h-4" strokeWidth={3} aria-hidden="true" />}
              {isNew ? c.add : "حفظ التعديلات"}
            </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
