import { BackClose } from "@/components/BackClose";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowDown, ArrowUp, Backpack, Eye, ImagePlus, Loader2, Pencil, Plus, Star, Trash2, X } from "lucide-react";
import { apiDeleteTripHighlight, apiGetTripHighlights, apiSaveTripHighlight, type TripHighlight, type TripHighlightCategory } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { platformConfirm, platformNotify } from "@/components/PlatformAlert";
import { HIGHLIGHT_CATEGORIES, HIGHLIGHT_CATEGORY_KEYS } from "@/components/TripHighlights";

type Draft = { highlight_id?: number; category: TripHighlightCategory | ""; title: string; description: string; location_name: string; photo: string };
const EMPTY: Draft = { category: "", title: "", description: "", location_name: "", photo: "" };

/** Admin: the «ماذا تأخذ معك» items of one trip — list, add, edit, reorder, delete. */
export function AdminTripHighlights({ tripType, tripId, tripTitle, onClose }: { tripType: "daily" | "weekly"; tripId: string; tripTitle: string; onClose: () => void }) {
  const [items, setItems] = useState<TripHighlight[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = () => apiGetTripHighlights(tripType, tripId).then(setItems);
  useEffect(() => {
    load();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && (draft ? setDraft(null) : onClose());
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, draft === null]);

  const validate = (d: Draft) => {
    const e: Record<string, string> = {};
    if (!d.category) e.category = "اختر تصنيف الاقتراح";
    if (d.title.trim().length < 3) e.title = "اكتب عنواناً من 3 أحرف على الأقل";
    else if (!/\p{L}{2,}/u.test(d.title)) e.title = "اكتب العنوان بالحروف";
    else if (d.title.trim().length > 150) e.title = "العنوان طويل (150 حرفاً على الأكثر)";
    if (d.description.length > 600) e.description = "الوصف طويل (600 حرف على الأكثر)";
    if (d.location_name.length > 150) e.location_name = "اسم المكان طويل";
    return e;
  };

  const save = async () => {
    if (!draft) return;
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const body: Record<string, unknown> = {
      highlight_id: draft.highlight_id,
      category: draft.category,
      title: draft.title.trim(),
      description: draft.description.trim(),
      location_name: draft.location_name.trim(),
    };
    // A new picture is sent as data; an emptied one is sent empty; an unchanged one is not sent
    const old = items?.find((h) => h.highlight_id === draft.highlight_id)?.photo_url || "";
    if (draft.photo !== old) body.photo_url = draft.photo;
    const res = await apiSaveTripHighlight(tripType, tripId, body);
    setSaving(false);
    if (!res.ok) {
      const server: Record<string, string> = {};
      Object.entries(res.errors || {}).forEach(([k, v]) => (server[k === "photo_url" ? "photo" : k] = v[0]));
      setErrors(server);
      platformNotify(res.error || "تعذر الحفظ", "error");
      return;
    }
    platformNotify(res.message || "تم الحفظ", "success");
    setDraft(null);
    load();
  };

  const remove = async (h: TripHighlight) => {
    if (!(await platformConfirm(`حذف «${h.title}» من اقتراحات الرحلة؟`))) return;
    const res = await apiDeleteTripHighlight(h.highlight_id);
    res.ok ? platformNotify("حُذف الاقتراح", "success") : platformNotify(res.error || "تعذر الحذف", "error");
    load();
  };

  const move = async (i: number, d: -1 | 1) => {
    if (!items) return;
    const a = items[i];
    const b = items[i + d];
    if (!a || !b) return;
    // Swap the two orders (each row keeps a distinct order number)
    const ao = a.highlight_order === b.highlight_order ? i + 1 : a.highlight_order;
    const bo = a.highlight_order === b.highlight_order ? i + 1 + d : b.highlight_order;
    await apiSaveTripHighlight(tripType, tripId, { highlight_id: a.highlight_id, category: a.category, title: a.title, description: a.description || "", location_name: a.location_name || "", highlight_order: bo });
    await apiSaveTripHighlight(tripType, tripId, { highlight_id: b.highlight_id, category: b.category, title: b.title, description: b.description || "", location_name: b.location_name || "", highlight_order: ao });
    load();
  };

  const field = "w-full h-11 rounded-xl border px-3 text-sm font-bold outline-none transition focus:ring-2 focus:ring-[#00736F]/20";
  const ok = (k: string) => (errors[k] ? "border-red-400 bg-red-50/40" : "border-slate-200 focus:border-[#00736F]");

  return createPortal(
    <div className="fixed inset-0 z-[150] grid place-items-center p-3 sm:p-6" dir="rtl" role="dialog" aria-modal="true" aria-label="ماذا يأخذ السائح معه؟">
      <BackClose onClose={onClose} />
      <button type="button" aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-[#0B1424]/60 backdrop-blur-sm cursor-default" />
      <div className="relative w-full max-w-3xl max-h-[calc(100dvh-2rem)] flex flex-col bg-white rounded-[28px] shadow-2xl overflow-hidden" style={{ animation: "dw-pop .3s ease-out both" }}>
        <div className="p-5 text-white flex items-start gap-3" style={{ background: "linear-gradient(120deg,#0B1424,#1E293B 55%,#9A3412)" }}>
          <span className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center shrink-0"><Star className="w-5 h-5 text-amber-300 fill-amber-300" /></span>
          <div className="min-w-0">
            <h2 className="text-lg font-black">ماذا يأخذ السائح معه؟</h2>
            <p className="text-xs text-white/70 truncate">{tripTitle} · أغراض يحملها، وما يجرّبه في الطريق، وهدايا يعود بها</p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="ms-auto w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {draft ? (
            <div className="space-y-4">
              <div>
                <div className="text-sm font-black mb-2">التصنيف <span className="text-red-500">*</span></div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {HIGHLIGHT_CATEGORY_KEYS.map((c) => {
                    const m = HIGHLIGHT_CATEGORIES[c];
                    const on = draft.category === c;
                    return (
                      <button key={c} type="button" onClick={() => setDraft({ ...draft, category: c })} aria-pressed={on}
                        className={`h-12 rounded-2xl border-2 text-sm font-black inline-flex items-center gap-2 px-3 cursor-pointer transition ${on ? "text-white border-transparent shadow-md" : "bg-white border-slate-200 hover:border-slate-300"}`}
                        style={on ? { background: `linear-gradient(120deg,${m.from},${m.to})` } : { color: m.color }}>
                        <m.icon className="w-4 h-4 shrink-0" aria-hidden="true" /> {m.label}
                      </button>
                    );
                  })}
                </div>
                {errors.category && <p className="mt-1.5 text-xs font-bold text-red-600">{errors.category}</p>}
              </div>

              <div className="grid sm:grid-cols-[1fr_180px] gap-4">
                <div className="space-y-4">
                  <label className="block">
                    <span className="text-sm font-black">العنوان <span className="text-red-500">*</span></span>
                    <input value={draft.title} maxLength={150} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="مثال: البازين في الخمس" className={`${field} ${ok("title")} mt-1.5`} />
                    {errors.title && <span className="mt-1 block text-xs font-bold text-red-600">{errors.title}</span>}
                  </label>
                  <label className="block">
                    <span className="text-sm font-black">أين يجده السائح؟</span>
                    <input value={draft.location_name} maxLength={150} onChange={(e) => setDraft({ ...draft, location_name: e.target.value })} placeholder="مثال: سوق الخمس القديم" className={`${field} ${ok("location_name")} mt-1.5`} />
                    {errors.location_name && <span className="mt-1 block text-xs font-bold text-red-600">{errors.location_name}</span>}
                  </label>
                </div>
                <div>
                  <span className="text-sm font-black">الصورة</span>
                  <button type="button" onClick={() => fileRef.current?.click()} className="mt-1.5 relative w-full aspect-square rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#00736F] overflow-hidden grid place-items-center text-slate-500 cursor-pointer transition">
                    {draft.photo ? <img loading="lazy" decoding="async" src={draft.photo} alt="" className="absolute inset-0 w-full h-full object-cover" /> : (
                      <span className="text-center text-xs font-bold"><ImagePlus className="w-7 h-7 mx-auto mb-1" />اختر صورة</span>
                    )}
                  </button>
                  {draft.photo && <button type="button" onClick={() => setDraft({ ...draft, photo: "" })} className="mt-1.5 text-xs font-bold text-red-600 cursor-pointer">إزالة الصورة</button>}
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const url = await fileToCompressedDataUrl(f); setDraft((d) => d && { ...d, photo: url }); } e.target.value = ""; }} />
                  {errors.photo && <span className="mt-1 block text-xs font-bold text-red-600">{errors.photo}</span>}
                </div>
              </div>

              <label className="block">
                <span className="text-sm font-black">لماذا لا يفوّتها؟</span>
                <textarea value={draft.description} maxLength={600} rows={3} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="سطران يشرحان ما يميّزها ومتى أو كيف يجرّبها" className={`w-full rounded-xl border px-3 py-2.5 text-sm font-bold outline-none transition focus:ring-2 focus:ring-[#00736F]/20 ${ok("description")} mt-1.5 resize-none`} />
                <span className="mt-1 flex justify-between text-[11px] font-bold"><span className="text-red-600">{errors.description}</span><span className="text-slate-400 tabular-nums">{draft.description.length} / 600</span></span>
              </label>

              <div className="flex gap-2 pt-1">
                <button type="button" onClick={save} disabled={saving} className="h-11 px-6 rounded-xl bg-[#00736F] hover:bg-[#005F5B] text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer disabled:opacity-60">
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />} {draft.highlight_id ? "حفظ التعديلات" : "إضافة الاقتراح"}
                </button>
                <button type="button" onClick={() => { setDraft(null); setErrors({}); }} className="h-11 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-black cursor-pointer">رجوع</button>
              </div>
            </div>
          ) : items === null ? (
            <div className="py-16 grid place-items-center text-slate-400"><Loader2 className="w-6 h-6 animate-spin" /></div>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-4">
                <p className="text-sm text-slate-500">{items.length ? `${items.length} اقتراحات، تظهر للسائح بهذا الترتيب.` : "لم تُضف اقتراحات لهذه الرحلة بعد."}</p>
                <button type="button" onClick={() => { setDraft({ ...EMPTY }); setErrors({}); }} disabled={items.length >= 12}
                  className="ms-auto h-10 px-4 rounded-xl bg-[#D96B27] hover:bg-[#C25B1E] text-white text-sm font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50">
                  <Plus className="w-4 h-4" /> إضافة اقتراح
                </button>
              </div>
              {items.length === 0 ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                  مثال: «تمثال سبتيموس سيفيروس» في لبدة، أو «البازين» في الخمس، أو «الرداء الغدامسي» في غدامس.
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {items.map((h, i) => {
                    const m = HIGHLIGHT_CATEGORIES[h.category] ?? HIGHLIGHT_CATEGORIES["تجربة"];
                    return (
                      <li key={h.highlight_id} className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200 bg-white">
                        {h.photo_url ? <img loading="lazy" decoding="async" src={h.photo_url} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" /> : (
                          <span className="w-16 h-16 rounded-xl grid place-items-center shrink-0 text-white" style={{ background: `linear-gradient(135deg,${m.from},${m.to})` }}><m.icon className="w-6 h-6" /></span>
                        )}
                        <div className="min-w-0 flex-1">
                          <span className="inline-flex items-center gap-1 text-[11px] font-black" style={{ color: m.color }}><m.icon className="w-3.5 h-3.5" />{m.label}</span>
                          <div className="font-black text-sm truncate">{h.title}</div>
                          {h.location_name && <div className="text-xs text-slate-500 truncate">{h.location_name}</div>}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <IconBtn label="أعلى" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></IconBtn>
                          <IconBtn label="أسفل" disabled={i === items.length - 1} onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></IconBtn>
                          <IconBtn label="تعديل" onClick={() => { setDraft({ highlight_id: h.highlight_id, category: h.category, title: h.title, description: h.description || "", location_name: h.location_name || "", photo: h.photo_url || "" }); setErrors({}); }}><Pencil className="w-4 h-4" /></IconBtn>
                          <IconBtn label="حذف" danger onClick={() => remove(h)}><Trash2 className="w-4 h-4" /></IconBtn>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
              {items.length > 0 && (
                <p className="mt-4 text-xs text-slate-500 inline-flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> يراها السائح في صفحة الرحلة تحت زر «ماذا تأخذ معك في هذه الرحلة؟».</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function IconBtn({ label, onClick, disabled, danger, children }: { label: string; onClick: () => void; disabled?: boolean; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}
      className={`w-9 h-9 rounded-xl grid place-items-center cursor-pointer transition disabled:opacity-30 ${danger ? "text-red-600 hover:bg-red-50" : "text-slate-600 hover:bg-slate-100"}`}>
      {children}
    </button>
  );
}

/* ---------------------------------------------------------------------------------------------------------------
 * Inside the create / edit trip forms: «ماذا يأخذ السائح معه؟». The rows stay in the form and are saved after the
 * trip itself (a new trip needs its id first) with syncTakeAlong().
 * ------------------------------------------------------------------------------------------------------------- */
export type TakeRow = { key: string; highlight_id?: number; category: TripHighlightCategory; title: string; location_name: string; description: string; photo: string };
let takeSeq = 0;

/** Loads the items of a trip being edited, as form rows. */
export function useTakeRows(tripType: "daily" | "weekly", tripId?: string) {
  const [rows, setRows] = useState<TakeRow[]>([]);
  const [original, setOriginal] = useState<TripHighlight[]>([]);
  useEffect(() => {
    if (!tripId) return;
    apiGetTripHighlights(tripType, tripId).then((list) => {
      setOriginal(list);
      setRows(list.map((h) => ({ key: `h${h.highlight_id}`, highlight_id: h.highlight_id, category: h.category, title: h.title, location_name: h.location_name || "", description: h.description || "", photo: h.photo_url || "" })));
    });
  }, [tripType, tripId]);
  return { rows, setRows, original };
}

export function validateTakeRows(rows: TakeRow[]): string | null {
  for (const [i, r] of rows.entries()) {
    const n = `«ماذا تأخذ معك» ${i + 1}`;
    if (r.title.trim().length < 3 || !/\p{L}{2,}/u.test(r.title)) return `${n}: اكتب اسماً واضحاً بالحروف (3 أحرف على الأقل)`;
    if (r.title.length > 150 || r.location_name.length > 150) return `${n}: النص طويل`;
    if (r.description.length > 600) return `${n}: الوصف أطول من 600 حرف`;
  }
  return null;
}

/** Saves new / changed rows in their order and deletes the removed ones. Returns the errors. */
export async function syncTakeAlong(tripType: "daily" | "weekly", tripId: string, rows: TakeRow[], original: TripHighlight[]): Promise<string[]> {
  const errors: string[] = [];
  for (const old of original) {
    if (!rows.some((r) => r.highlight_id === old.highlight_id)) {
      const res = await apiDeleteTripHighlight(old.highlight_id);
      if (!res.ok) errors.push(`${old.title}: ${res.error}`);
    }
  }
  for (const [i, r] of rows.entries()) {
    const old = original.find((o) => o.highlight_id === r.highlight_id);
    const body: Record<string, unknown> = { highlight_id: r.highlight_id, category: r.category, title: r.title.trim(), location_name: r.location_name.trim(), description: r.description.trim(), highlight_order: i + 1 };
    if ((old?.photo_url || "") !== r.photo) body.photo_url = r.photo;
    const same = old && old.category === r.category && old.title === body.title && (old.location_name || "") === body.location_name && (old.description || "") === body.description && old.highlight_order === i + 1 && body.photo_url === undefined;
    if (same) continue;
    const res = await apiSaveTripHighlight(tripType, tripId, body);
    if (!res.ok) errors.push(`${body.title}: ${res.error}`);
  }
  return errors;
}

const QUICK: { category: TripHighlightCategory; title: string }[] = [
  { category: "غرض", title: "قبعة وواقي شمس" },
  { category: "غرض", title: "ماء يكفي اليوم" },
  { category: "غرض", title: "حذاء مريح للمشي" },
  { category: "لباس", title: "سترة خفيفة للمساء" },
];

export function TakeAlongField({ rows, onChange }: { rows: TakeRow[]; onChange: (rows: TakeRow[]) => void }) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const photoFor = useRef<string | null>(null);
  const set = (key: string, patch: Partial<TakeRow>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const add = (category: TripHighlightCategory, title = "") => {
    if (rows.length >= 12) return;
    const row: TakeRow = { key: `t${++takeSeq}`, category, title, location_name: "", description: "", photo: "" };
    onChange([...rows, row]);
    if (!title) setOpenKey(row.key);
  };
  const move = (i: number, d: -1 | 1) => {
    const next = [...rows];
    const [x] = next.splice(i, 1);
    next.splice(i + d, 0, x);
    onChange(next);
  };

  return (
    <div className="pt-3 border-t border-slate-200">
      <div className="rounded-3xl overflow-hidden border border-teal-100 bg-white">
        <div className="p-4 text-white flex items-start gap-3" style={{ background: "linear-gradient(120deg,#0B1424,#123B3A 55%,#0F766E)" }}>
          <span className="w-10 h-10 rounded-2xl bg-white/12 grid place-items-center shrink-0"><Backpack className="w-5 h-5 text-teal-200" /></span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-black">ماذا يأخذ السائح معه؟ <span className="text-white/50 font-bold text-xs">(اختياري · حتى 12)</span></p>
            <p className="text-[11px] text-white/70 mt-0.5">أغراض يحملها، وأكلات وآثار لا يفوّتها في الطريق، وهدايا يعود بها. تظهر له في صفحة الرحلة تحت «ماذا تأخذ معك في هذه الرحلة؟».</p>
          </div>
          <span className="shrink-0 h-7 min-w-7 px-2 rounded-full bg-amber-400 text-[#0B1424] text-xs font-black grid place-items-center tabular-nums">{rows.length}</span>
        </div>

        <div className="p-3.5 space-y-3">
          {/* Add by category */}
          <div className="flex flex-wrap gap-1.5">
            {HIGHLIGHT_CATEGORY_KEYS.map((c) => {
              const m = HIGHLIGHT_CATEGORIES[c];
              return (
                <button key={c} type="button" disabled={rows.length >= 12} onClick={() => add(c)} title={m.hint}
                  className="h-9 ps-2.5 pe-3 rounded-full border border-slate-200 bg-white hover:border-transparent hover:text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition disabled:opacity-40 group"
                  style={{ ["--c" as string]: m.color }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = `linear-gradient(120deg,${m.from},${m.to})`)}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "")}
                >
                  <Plus className="w-3.5 h-3.5" /> <m.icon className="w-3.5 h-3.5" style={{ color: "inherit" }} /> {m.label}
                </button>
              );
            })}
          </div>
          {rows.length === 0 && (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 p-3 text-xs text-slate-500 font-bold">
              أضف بنقرة واحدة:
              <span className="mt-2 flex flex-wrap gap-1.5">
                {QUICK.map((q) => (
                  <button key={q.title} type="button" onClick={() => add(q.category, q.title)} className="h-8 px-3 rounded-full bg-teal-50 text-[#0F766E] text-xs font-black hover:bg-teal-100 cursor-pointer">+ {q.title}</button>
                ))}
              </span>
            </div>
          )}

          {rows.map((r, i) => {
            const m = HIGHLIGHT_CATEGORIES[r.category];
            const open = openKey === r.key;
            return (
              <div key={r.key} className={`rounded-2xl border transition ${open ? "border-teal-300 shadow-md" : "border-slate-200"}`}>
                <div className="flex items-center gap-2.5 p-2">
                  {r.photo ? <img loading="lazy" decoding="async" src={r.photo} alt="" className="w-11 h-11 rounded-xl object-cover shrink-0" /> : (
                    <span className="w-11 h-11 rounded-xl grid place-items-center shrink-0 text-white" style={{ background: `linear-gradient(135deg,${m.from},${m.to})` }}><m.icon className="w-5 h-5" /></span>
                  )}
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-black" style={{ color: m.color }}>{m.label}</span>
                    <input value={r.title} maxLength={150} onChange={(e) => set(r.key, { title: e.target.value })} placeholder={`مثال: ${m.hint}`} className="block w-full h-7 text-sm font-black outline-none bg-transparent placeholder:text-slate-300 placeholder:font-bold" />
                  </div>
                  <div className="flex items-center shrink-0">
                    <IconBtn label="أعلى" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp className="w-4 h-4" /></IconBtn>
                    <IconBtn label="أسفل" disabled={i === rows.length - 1} onClick={() => move(i, 1)}><ArrowDown className="w-4 h-4" /></IconBtn>
                    <IconBtn label={open ? "إخفاء التفاصيل" : "التفاصيل والصورة"} onClick={() => setOpenKey(open ? null : r.key)}><Pencil className="w-4 h-4" /></IconBtn>
                    <IconBtn label="حذف" danger onClick={() => onChange(rows.filter((x) => x.key !== r.key))}><Trash2 className="w-4 h-4" /></IconBtn>
                  </div>
                </div>
                {open && (
                  <div className="px-3 pb-3 grid sm:grid-cols-[1fr_120px] gap-3">
                    <div className="space-y-2">
                      <div className="flex flex-wrap gap-1">
                        {HIGHLIGHT_CATEGORY_KEYS.map((c) => {
                          const cm = HIGHLIGHT_CATEGORIES[c];
                          const on = r.category === c;
                          return (
                            <button key={c} type="button" onClick={() => set(r.key, { category: c })} aria-pressed={on} className={`h-7 px-2.5 rounded-full text-[11px] font-black inline-flex items-center gap-1 cursor-pointer border transition ${on ? "text-white border-transparent" : "bg-white border-slate-200"}`} style={on ? { background: `linear-gradient(120deg,${cm.from},${cm.to})` } : { color: cm.color }}>
                              <cm.icon className="w-3 h-3" /> {cm.label}
                            </button>
                          );
                        })}
                      </div>
                      <input value={r.location_name} maxLength={150} onChange={(e) => set(r.key, { location_name: e.target.value })} placeholder="أين يجده؟ مثال: سوق غريان للفخار" className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-[#0F766E]" />
                      <textarea value={r.description} maxLength={600} rows={2} onChange={(e) => set(r.key, { description: e.target.value })} placeholder="سطر يشرح لماذا ننصحه به" className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold outline-none focus:border-[#0F766E] resize-none" />
                    </div>
                    <div>
                      <button type="button" onClick={() => { photoFor.current = r.key; fileRef.current?.click(); }} className="relative w-full aspect-square rounded-xl border-2 border-dashed border-slate-300 hover:border-[#0F766E] overflow-hidden grid place-items-center text-slate-500 cursor-pointer">
                        {r.photo ? <img loading="lazy" decoding="async" src={r.photo} alt="" className="absolute inset-0 w-full h-full object-cover" /> : <span className="text-center text-[11px] font-bold"><ImagePlus className="w-6 h-6 mx-auto mb-1" />صورة</span>}
                      </button>
                      {r.photo && <button type="button" onClick={() => set(r.key, { photo: "" })} className="mt-1 text-[11px] font-bold text-red-600 cursor-pointer">إزالة الصورة</button>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={async (e) => {
            const f = e.target.files?.[0];
            const key = photoFor.current;
            if (f && key) {
              const url = await fileToCompressedDataUrl(f);
              onChange(rows.map((r) => (r.key === key ? { ...r, photo: url } : r)));
            }
            e.target.value = "";
          }} />
        </div>
      </div>
    </div>
  );
}
