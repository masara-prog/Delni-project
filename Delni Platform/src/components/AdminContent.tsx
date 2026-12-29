import { BackClose } from "@/components/BackClose";
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Eye, EyeOff, Gift, ImagePlus, Loader2, Pencil, Plus, Search, X } from "lucide-react";
import { SectionCard } from "@/components/DashboardShell";
import { platformNotify } from "@/components/PlatformAlert";
import { apiGetAllExperiences, apiGetAllSouvenirs, apiGetPlaces, apiSaveSouvenir, apiSetExperienceStatus, type Souvenir, type TouristExperience } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";

const TYPE_LABEL: Record<string, string> = { daily: "رحلة يومية", weekly: "رحلة متعددة الأيام", hotel: "فندق", restaurant: "مطعم", mall: "مول", event: "إعلان ترويجي" };
const input = "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15";

/** Admin: every tourist experience (photos and comments); one can be hidden from visitors and shown again, never deleted. */
export function AdminExperiencesSection() {
  const [rows, setRows] = useState<TouristExperience[] | null>(null);
  const [type, setType] = useState("");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [zoom, setZoom] = useState<string | null>(null);
  const load = () => apiGetAllExperiences().then(setRows);
  useEffect(() => {
    load();
  }, []);
  const shown = useMemo(() => {
    const q = query.trim();
    return (rows ?? []).filter((r) => (!type || r.item_type === type) && (!q || `${r.tourist_name} ${r.item_name ?? ""} ${r.comment_text ?? ""}`.includes(q)));
  }, [rows, type, query]);

  const toggle = async (r: TouristExperience) => {
    setBusy(r.experience_id);
    const next = r.status === "مخفي" ? "منشور" : "مخفي";
    const res = await apiSetExperienceStatus(r.experience_id, next);
    setBusy(null);
    if (!res.ok) return platformNotify(res.error || "تعذر التغيير");
    platformNotify(res.message || "تم");
    setRows((list) => (list ?? []).map((x) => (x.experience_id === r.experience_id ? { ...x, status: next } : x)));
  };

  return (
    <SectionCard title={<span className="inline-flex items-center gap-2"><Camera className="w-5 h-5 text-[#00736F]" aria-hidden="true" />تجارب السياح</span>}>
      <div className="space-y-4 text-right">
        <div className="flex flex-col sm:flex-row gap-2">
          <label className="flex-1 flex items-center gap-2 h-11 px-3 rounded-xl border border-slate-200 bg-white">
            <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم السائح أو المكان أو التعليق" className="flex-1 text-sm outline-none bg-transparent" />
          </label>
          <select value={type} onChange={(e) => setType(e.target.value)} className={`${input} sm:w-48 cursor-pointer`}>
            <option value="">كل الأنواع</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        {rows === null ? (
          <div className="py-10 text-center"><Loader2 className="w-5 h-5 mx-auto animate-spin" /></div>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">لا توجد تجارب.</p>
        ) : (
          <ul className="grid md:grid-cols-2 gap-3">
            {shown.map((r) => {
              const hidden = r.status === "مخفي";
              return (
                <li key={r.experience_id} className={`rounded-2xl border bg-white p-3.5 space-y-2.5 ${hidden ? "border-rose-200 opacity-70" : "border-slate-200"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate">{r.tourist_name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{TYPE_LABEL[r.item_type]} · {r.item_name || r.item_id} · {r.created_at.slice(0, 10)}</div>
                    </div>
                    <span className={`shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full ${hidden ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"}`}>{hidden ? "مخفية" : "منشورة"}</span>
                  </div>
                  {r.comment_text && <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">{r.comment_text}</p>}
                  {r.photos.length > 0 && (
                    <div className="flex gap-1.5 overflow-x-auto">
                      {r.photos.map((p, i) => (
                        <button key={p + i} type="button" onClick={() => setZoom(p)} className="shrink-0 w-16 h-16 rounded-lg overflow-hidden bg-slate-100 cursor-pointer"><img loading="lazy" decoding="async" src={p} alt="" className="w-full h-full object-cover" /></button>
                      ))}
                    </div>
                  )}
                  <button type="button" disabled={busy === r.experience_id} onClick={() => toggle(r)} className={`w-full h-9 rounded-xl text-xs font-black inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${hidden ? "bg-emerald-600 text-white" : "bg-[#F4F6F8] hover:bg-rose-50 hover:text-rose-700 text-slate-700"}`}>
                    {hidden ? <><Eye className="w-3.5 h-3.5" />إظهار للزوار</> : <><EyeOff className="w-3.5 h-3.5" />إخفاء عن الزوار</>}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {zoom && (
        <div className="fixed inset-0 z-[120] bg-black/90 grid place-items-center p-4" onClick={() => setZoom(null)}>
          <BackClose onClose={() => setZoom(null)} />
          <img loading="lazy" decoding="async" src={zoom} alt="" className="max-w-[92vw] max-h-[88vh] object-contain rounded-xl" />
        </div>
      )}
    </SectionCard>
  );
}

/** Admin: souvenirs of the landmarks («ماذا تأخذ معك»), shown on the trips that visit each landmark. */
export function AdminSouvenirsSection() {
  const [rows, setRows] = useState<Souvenir[] | null>(null);
  const [places, setPlaces] = useState<{ id: string; name: string }[]>([]);
  const [editing, setEditing] = useState<Souvenir | "new" | null>(null);
  const [place, setPlace] = useState("");
  const load = () => apiGetAllSouvenirs().then(setRows);
  useEffect(() => {
    load();
    apiGetPlaces().then((list) => setPlaces(list.map((p) => ({ id: String(p.place_id), name: String(p.place_name || p.city || p.place_id) })).sort((a, b) => a.name.localeCompare(b.name, "ar"))));
  }, []);
  const shown = (rows ?? []).filter((r) => !place || r.place_id === place);

  return (
    <SectionCard
      title={<span className="inline-flex items-center gap-2"><Gift className="w-5 h-5 text-[#D96B27]" aria-hidden="true" />ماذا تأخذ معك من المعالم</span>}
      action={<button type="button" onClick={() => setEditing("new")} className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#D96B27] hover:opacity-90 text-white rounded-xl text-xs font-black cursor-pointer"><Plus className="w-4 h-4" /> إضافة منتج</button>}
    >
      <div className="space-y-4 text-right">
        <select value={place} onChange={(e) => setPlace(e.target.value)} className={`${input} sm:w-64 cursor-pointer`}>
          <option value="">كل المعالم</option>
          {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {rows === null ? (
          <div className="py-10 text-center"><Loader2 className="w-5 h-5 mx-auto animate-spin" /></div>
        ) : shown.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">لا توجد منتجات بعد. اضغط «إضافة منتج».</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
            {shown.map((s) => (
              <article key={s.souvenir_id} className={`rounded-2xl border bg-white overflow-hidden ${s.status === "موقوف" ? "border-rose-200 opacity-70" : "border-slate-200"}`}>
                <div className="relative aspect-[4/3] bg-slate-100">
                  <img loading="lazy" decoding="async" src={s.photo_url} alt="" className="w-full h-full object-cover" />
                  {s.status === "موقوف" && <span className="absolute top-2 start-2 text-[10px] font-black bg-rose-600 text-white px-2 py-0.5 rounded-full">موقوف</span>}
                </div>
                <div className="p-3 space-y-1.5">
                  <div className="text-sm font-black text-slate-900 truncate">{s.souvenir_name}</div>
                  <div className="text-[11px] text-slate-500">{s.place_name}</div>
                  <button type="button" onClick={() => setEditing(s)} className="w-full h-8 rounded-lg bg-[#F4F6F8] hover:bg-slate-200 text-xs font-black inline-flex items-center justify-center gap-1 cursor-pointer"><Pencil className="w-3.5 h-3.5" />تعديل</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
      {editing && <SouvenirForm row={editing === "new" ? null : editing} places={places} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); platformNotify(m); load(); }} />}
    </SectionCard>
  );
}

function SouvenirForm({ row, places, onClose, onSaved }: { row: Souvenir | null; places: { id: string; name: string }[]; onClose: () => void; onSaved: (m: string) => void }) {
  const [name, setName] = useState(row?.souvenir_name ?? "");
  const [placeId, setPlaceId] = useState(row?.place_id ?? "");
  const [photo, setPhoto] = useState(row?.photo_url ?? "");
  const [status, setStatus] = useState(row?.status ?? "نشط");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2 || !placeId || !photo) return setError("أكمل الاسم والمعلم والصورة");
    setSaving(true);
    const r = await apiSaveSouvenir({ souvenir_id: row?.souvenir_id, souvenir_name: name.trim(), place_id: placeId, photo_url: photo, status });
    setSaving(false);
    if (!r.ok) return setError(r.error || "تعذر الحفظ");
    onSaved(r.message || "تم الحفظ بنجاح");
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-3 overflow-y-auto" dir="rtl">
      <BackClose onClose={onClose} />
      <form onSubmit={submit} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[#F4F6F8] rounded-3xl overflow-hidden my-6 text-right">
        <div className="relative overflow-hidden p-5 pb-7 text-white flex items-center justify-between" style={{ background: "linear-gradient(120deg,#5A2A0C,#B45309 60%,#F0A045)" }}><svg aria-hidden className="ex-wave absolute -bottom-1 inset-x-0 w-[200%] h-10 opacity-25 pointer-events-none" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0 20 Q 75 0 150 20 T 300 20 T 450 20 T 600 20 T 750 20 T 900 20 T 1050 20 T 1200 20 V40 H0z" fill="#fff" /></svg>
          <h3 className="font-black">{row ? "تعديل المنتج" : "إضافة منتج من معلم"}</h3>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/10 grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-3">
          <label className="block space-y-1.5"><span className="text-xs font-black">الاسم *</span><input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={150} placeholder="مثال: تمر غدامس، زيت زيتون ترهونة" /></label>
          <label className="block space-y-1.5"><span className="text-xs font-black">المعلم السياحي *</span>
            <select className={`${input} cursor-pointer`} value={placeId} onChange={(e) => setPlaceId(e.target.value)}>
              <option value="">اختر المعلم</option>
              {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </label>
          <div className="space-y-1.5">
            <span className="text-xs font-black">الصورة *</span>
            <button type="button" onClick={() => fileRef.current?.click()} className="w-full aspect-[4/3] rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#00736F] bg-white overflow-hidden grid place-items-center cursor-pointer">
              {photo ? <img loading="lazy" decoding="async" src={photo} alt="" className="w-full h-full object-cover" /> : <span className="text-center text-slate-500"><ImagePlus className="w-7 h-7 mx-auto" /><span className="text-xs font-black">اختر صورة</span></span>}
            </button>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setPhoto(await fileToCompressedDataUrl(f)); e.target.value = ""; }} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {(["نشط", "موقوف"] as const).map((s) => (
              <button key={s} type="button" onClick={() => setStatus(s)} className={`h-10 rounded-xl text-sm font-black border cursor-pointer ${status === s ? (s === "نشط" ? "bg-emerald-600 border-emerald-600 text-white" : "bg-rose-600 border-rose-600 text-white") : "bg-white border-slate-200 text-slate-600"}`}>{s === "نشط" ? "ظاهر" : "موقوف (مخفي)"}</button>
            ))}
          </div>
          {error && <p role="alert" className="text-xs font-bold text-rose-700">{error}</p>}
          <div className="flex gap-2 justify-end pt-1">
            <button type="button" onClick={onClose} className="h-11 px-5 rounded-xl bg-white text-sm font-black cursor-pointer">إلغاء</button>
            <button type="submit" disabled={saving} className="h-11 px-6 rounded-xl bg-[#D96B27] text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">{saving && <Loader2 className="w-4 h-4 animate-spin" />}حفظ</button>
          </div>
        </div>
      </form>
    </div>
  );
}
