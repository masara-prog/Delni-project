import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Camera, Gem, ImagePlus, Loader2, MapPin, Pencil, Plus, Search, Trash2, Waves, X } from "lucide-react";
import { SectionCard } from "@/components/DashboardShell";
import { platformNotify } from "@/components/PlatformAlert";
import { apiGetBeaches, apiGetHandicrafts, apiGetPlaces, apiSaveBeach, apiSaveHandicraft } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";

type Kind = "beach" | "craft";
const CITIES = ["طرابلس", "بنغازي", "مصراتة", "الزاوية", "صبراتة", "زوارة", "الخمس", "زليتن", "سرت", "البيضاء", "شحات", "سوسة", "درنة", "طبرق", "أجدابيا", "رأس لانوف", "البريقة"];
const BEACH_TYPES = ["رملي", "صخري", "خليج", "جزيرة", "بحيرة"];
const BEACH_FEATURES = ["مياه صافية", "مناسب للعائلات", "سباحة آمنة", "غوص", "صيد", "مظلات وكراسي", "مطاعم قريبة", "موقف سيارات", "دورات مياه", "إطلالة أثرية", "رياضات مائية", "تخييم"];
const MAPS = /^https?:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;
const input = "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15";

const CONF = {
  beach: { title: "شواطئ ليبيا", add: "إضافة شاطئ", icon: Waves, color: "#0E7490", idKey: "beach_id", nameKey: "beach_name", img: "beach_image_", page: "صفحة شواطئ ليبيا" },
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

  const load = () => (kind === "beach" ? apiGetBeaches(true) : apiGetHandicrafts(true)).then(setRows).catch(() => setRows([]));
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

  const shown = useMemo(() => {
    const q = query.trim();
    return (rows ?? []).filter((r) => !q || `${r[c.nameKey]} ${r.city ?? ""} ${r.place_name ?? ""}`.includes(q));
  }, [rows, query, c.nameKey]);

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
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={kind === "beach" ? "ابحث باسم الشاطئ أو المدينة" : "ابحث باسم الحرفة أو المعلم"} className="flex-1 text-sm outline-none bg-transparent" />
        </label>
        {rows === null ? (
          <div className="py-10 text-center text-sm text-slate-500"><Loader2 className="w-5 h-5 mx-auto animate-spin" aria-hidden="true" /></div>
        ) : shown.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">{rows.length === 0 ? `لا توجد سجلات بعد. اضغط «${c.add}».` : "لا توجد نتائج لهذا البحث."}</div>
        ) : (
          <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {shown.map((r) => {
              const stopped = r.status === "موقوف";
              return (
                <article key={r[c.idKey]} className={`rounded-2xl border bg-white overflow-hidden ${stopped ? "border-rose-200 opacity-75" : "border-slate-200"}`}>
                  <div className="relative h-32 bg-slate-100">
                    {r.photos?.[0] && <img src={r.photos[0]} alt="" className="w-full h-full object-cover" />}
                    <span className={`absolute top-2 start-2 text-[11px] font-black px-2 py-0.5 rounded-full text-white ${stopped ? "bg-rose-600" : "bg-emerald-600"}`}>{stopped ? "موقوف (مخفي)" : "نشط"}</span>
                    {(r.beach_type || r.place_name) && <span className="absolute top-2 end-2 text-[11px] font-black px-2 py-0.5 rounded-full bg-white/95 text-slate-700">{r.beach_type || r.place_name}</span>}
                  </div>
                  <div className="p-3.5 space-y-2">
                    <h4 className="font-black text-sm text-slate-900">{r[c.nameKey]}</h4>
                    <p className="text-[11px] text-slate-500 inline-flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />{r.city || r.place_name} · {r.photos?.length ?? 0} صور</p>
                    <button type="button" onClick={() => setEditing(r)} className="w-full h-9 rounded-xl bg-[#F4F6F8] hover:bg-slate-200 text-slate-800 text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition">
                      <Pencil className="w-3.5 h-3.5" aria-hidden="true" /> تعديل
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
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

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-black text-slate-700">{label}{required && <span className="text-rose-600"> *</span>}</span>
      {children}
      {hint && <span className="block text-[11px] text-slate-500">{hint}</span>}
    </label>
  );
}

function ExploreFormModal({ kind, row, places, onClose, onSaved }: { kind: Kind; row: any | null; places: { id: string; name: string }[]; onClose: () => void; onSaved: (message: string) => void }) {
  const c = CONF[kind];
  const isNew = !row;
  const [f, setF] = useState<Record<string, string>>(() => ({
    name: row?.[c.nameKey] ?? "",
    city: row?.city ?? "",
    beach_type: row?.beach_type ?? "",
    best_season: row?.best_season ?? "",
    place_id: row?.place_id ?? "",
    materials: row?.materials ?? "",
    market_name: row?.market_name ?? "",
    description: row?.description ?? "",
    google_maps_url: row?.google_maps_url ?? "",
    status: row?.status ?? "نشط",
  }));
  const [features, setFeatures] = useState<string[]>(row?.features ?? []);
  const [photos, setPhotos] = useState<string[]>(row?.photos ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = Array.from(files).slice(0, 5 - photos.length);
    const data = await Promise.all(picked.map((file) => fileToCompressedDataUrl(file).catch(() => "")));
    setPhotos((p) => [...p, ...data.filter(Boolean)].slice(0, 5));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = [
      f.name.trim().length < 3 && (kind === "beach" ? "اسم الشاطئ" : "اسم الحرفة"),
      kind === "beach" && !f.city && "المدينة",
      kind === "craft" && !f.place_id && "المعلم السياحي",
      photos.length === 0 && "صورة واحدة على الأقل",
    ].filter(Boolean);
    if (missing.length) return setError(`أكمل: ${missing.join("، ")}`);
    if (f.google_maps_url.trim() && !MAPS.test(f.google_maps_url.trim())) return setError("رابط الموقع يجب أن يكون رابطاً من خرائط Google");
    setError("");
    setSaving(true);
    const body: Record<string, unknown> = {
      [c.nameKey]: f.name.trim(),
      description: f.description.trim(),
      google_maps_url: f.google_maps_url.trim(),
      status: f.status,
    };
    if (!isNew) body[c.idKey] = row[c.idKey];
    if (kind === "beach") Object.assign(body, { city: f.city, beach_type: f.beach_type || null, best_season: f.best_season.trim(), features });
    else Object.assign(body, { place_id: f.place_id, materials: f.materials.trim(), market_name: f.market_name.trim() });
    for (let i = 0; i < 5; i++) body[`${c.img}${i + 1}`] = photos[i] ?? "";
    const res = kind === "beach" ? await apiSaveBeach(body) : await apiSaveHandicraft(body);
    setSaving(false);
    if (!res.ok) return setError(res.error || "تعذّر الحفظ");
    onSaved(res.message || "تم الحفظ بنجاح");
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl" onClick={onClose}>
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-3xl bg-[#F4F6F8] rounded-3xl overflow-hidden my-6 animate-dialog-in text-right" aria-label={isNew ? c.add : "تعديل"}>
        <div className="p-5 bg-[#0B1424] text-white flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center"><c.icon className="w-5 h-5" aria-hidden="true" /></span>
            <div>
              <h3 className="text-lg font-black">{isNew ? c.add : `تعديل: ${row[c.nameKey]}`}</h3>
              <p className="text-xs text-white/70">يظهر للسياح في {c.page} بالمنصة.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 max-h-[72vh] overflow-y-auto">
          <div className="bg-white rounded-2xl p-4 grid sm:grid-cols-2 gap-3">
            <Field label={kind === "beach" ? "اسم الشاطئ" : "اسم الحرفة"} required>
              <input className={input} value={f.name} onChange={set("name")} maxLength={200} placeholder={kind === "beach" ? "مثال: شاطئ صبراتة الأثري" : "مثال: صناعة الفخار"} />
            </Field>
            {kind === "beach" ? (
              <Field label="المدينة" required>
                <select className={`${input} cursor-pointer`} value={f.city} onChange={set("city")}>
                  <option value="">اختر المدينة</option>
                  {[...new Set([...(f.city && !CITIES.includes(f.city) ? [f.city] : []), ...CITIES])].map((x) => <option key={x}>{x}</option>)}
                </select>
              </Field>
            ) : (
              <Field label="المعلم السياحي" required hint="الحرفة مرتبطة بأحد المعالم المسجلة في المنصة">
                <select className={`${input} cursor-pointer`} value={f.place_id} onChange={set("place_id")}>
                  <option value="">اختر المعلم</option>
                  {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
            )}
            {kind === "beach" ? (
              <>
                <Field label="نوع الشاطئ">
                  <select className={`${input} cursor-pointer`} value={f.beach_type} onChange={set("beach_type")}>
                    <option value="">غير محدد</option>
                    {BEACH_TYPES.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </Field>
                <Field label="أفضل موسم للزيارة"><input className={input} value={f.best_season} onChange={set("best_season")} maxLength={100} placeholder="مثال: من يونيو إلى سبتمبر" /></Field>
              </>
            ) : (
              <>
                <Field label="المواد المستخدمة" hint="افصل بينها بفاصلة"><input className={input} value={f.materials} onChange={set("materials")} maxLength={300} placeholder="طين، جلد، صوف، فضة…" /></Field>
                <Field label="مكان المشاهدة أو الشراء"><input className={input} value={f.market_name} onChange={set("market_name")} maxLength={200} placeholder="مثال: سوق المشير بالمدينة القديمة" /></Field>
              </>
            )}
            <Field label="حالة الظهور">
              <div className="grid grid-cols-2 gap-2">
                {(["نشط", "موقوف"] as const).map((s) => (
                  <button key={s} type="button" aria-pressed={f.status === s} onClick={() => setF((p) => ({ ...p, status: s }))}
                    className={`h-11 rounded-xl text-sm font-black border cursor-pointer transition ${f.status === s ? (s === "نشط" ? "bg-emerald-600 border-emerald-600 text-white" : "bg-rose-600 border-rose-600 text-white") : "bg-white border-slate-200 text-slate-600"}`}>
                    {s === "نشط" ? "نشط (ظاهر)" : "موقوف (مخفي)"}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="رابط الموقع على خرائط Google"><input className={`${input} font-mono text-xs`} dir="ltr" value={f.google_maps_url} onChange={set("google_maps_url")} placeholder="https://maps.google.com/?q=…" /></Field>
            <div className="sm:col-span-2">
              <Field label="الوصف"><textarea className={`${input} h-24 py-2.5 resize-y`} value={f.description} onChange={set("description")} maxLength={3000} /></Field>
            </div>
          </div>

          {kind === "beach" && (
            <div className="bg-white rounded-2xl p-4 space-y-2">
              <div className="text-xs font-black text-slate-700">مميزات الشاطئ</div>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...BEACH_FEATURES, ...features])].map((x) => {
                  const on = features.includes(x);
                  return (
                    <button key={x} type="button" aria-pressed={on} onClick={() => setFeatures((p) => (on ? p.filter((y) => y !== x) : [...p, x]))}
                      className={`h-9 px-3 rounded-full text-xs font-black border cursor-pointer transition ${on ? "text-white border-transparent" : "bg-white border-slate-200 text-slate-700"}`} style={on ? { background: c.color } : undefined}>
                      {x}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl p-4 space-y-2">
            <div className="text-xs font-black text-slate-700">الصور <span className="text-rose-600">*</span> <span className="font-bold text-slate-500">(حتى 5، الأولى هي الرئيسية)</span></div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
              {photos.map((p, i) => (
                <div key={i} className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-200">
                  <img src={p} alt="" className="w-full h-full object-cover" />
                  {i === 0 && <span className="absolute bottom-1 start-1 text-[10px] font-black text-white px-1.5 py-0.5 rounded-md" style={{ background: c.color }}>الرئيسية</span>}
                  <div className="absolute top-1 end-1 flex gap-1">
                    {i > 0 && (
                      <button type="button" onClick={() => setPhotos((x) => [x[i], ...x.filter((_, j) => j !== i)])} title="اجعلها الرئيسية" className="w-7 h-7 rounded-lg bg-white/95 text-slate-700 grid place-items-center cursor-pointer"><Camera className="w-3.5 h-3.5" aria-hidden="true" /></button>
                    )}
                    <button type="button" onClick={() => setPhotos((x) => x.filter((_, j) => j !== i))} title="حذف الصورة" className="w-7 h-7 rounded-lg bg-white/95 text-rose-600 grid place-items-center cursor-pointer"><Trash2 className="w-3.5 h-3.5" aria-hidden="true" /></button>
                  </div>
                </div>
              ))}
              {photos.length < 5 && (
                <button type="button" onClick={() => fileRef.current?.click()} className="aspect-[4/3] rounded-xl border-2 border-dashed border-slate-300 hover:border-[#00736F] bg-white text-slate-500 grid place-items-center cursor-pointer transition">
                  <span className="text-center"><ImagePlus className="w-6 h-6 mx-auto" aria-hidden="true" /><span className="text-[11px] font-black">إضافة صور</span></span>
                </button>
              )}
            </div>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { addFiles(e.target.files); e.target.value = ""; }} />
          </div>
        </div>

        <div className="p-4 sm:p-5 bg-white border-t border-slate-200 space-y-3">
          {error && <div role="alert" className="p-3 rounded-xl bg-rose-50 text-rose-800 text-xs font-bold">{error}</div>}
          <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
            <button type="button" onClick={onClose} className="h-11 px-6 rounded-xl bg-[#F4F6F8] hover:bg-slate-200 text-slate-700 text-sm font-black cursor-pointer">إلغاء</button>
            <button type="submit" disabled={saving} className="h-11 px-8 rounded-xl text-white text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 hover:opacity-90" style={{ background: c.color }}>
              {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {isNew ? c.add : "حفظ التعديلات"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
