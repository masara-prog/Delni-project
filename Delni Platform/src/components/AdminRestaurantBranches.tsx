import { useEffect, useState } from "react";
import { Clock3, Loader2, MapPin, Navigation, Pencil, Phone, Plus, Store, Trash2, X } from "lucide-react";
import { apiDeleteRestaurantBranch, apiGetRestaurantBranches, apiSaveRestaurantBranch, type RestaurantBranch } from "@/lib/api";
import { platformConfirm, platformNotify } from "@/components/PlatformAlert";
import { LIBYA_CITIES } from "@/lib/nearby";

type Draft = { branch_id?: number; branch_name: string; city: string; address: string; google_maps_url: string; phone_number: string; working_hours: string };
const EMPTY: Draft = { branch_name: "", city: "", address: "", google_maps_url: "", phone_number: "", working_hours: "" };
const PHONE = /^(09\d{8}|0[1-8]\d{7,8})$/;

/** Admin, inside a restaurant's details: its other branches (the restaurant's own city and map link are the main one). */
export function AdminRestaurantBranches({ facilityId, mainCity }: { facilityId: string; mainCity?: string }) {
  const [items, setItems] = useState<RestaurantBranch[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const load = () => apiGetRestaurantBranches(facilityId).then(setItems);
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [facilityId]);

  const validate = (d: Draft) => {
    const e: Record<string, string> = {};
    if (d.branch_name.trim().length < 2 || !/\p{L}{2,}/u.test(d.branch_name)) e.branch_name = "اكتب اسم الفرع بالحروف، مثل: فرع حي الأندلس";
    else if (items?.some((b) => b.branch_name.trim() === d.branch_name.trim() && b.branch_id !== d.branch_id)) e.branch_name = "يوجد فرع بهذا الاسم";
    if (!d.city) e.city = "اختر مدينة الفرع";
    if (d.google_maps_url && !/^https?:\/\//i.test(d.google_maps_url.trim())) e.google_maps_url = "الرابط يجب أن يبدأ بـ https://";
    if (d.phone_number && !PHONE.test(d.phone_number.trim())) e.phone_number = "رقم غير صحيح. مثال: 0912345678";
    return e;
  };

  const save = async () => {
    if (!draft) return;
    const e = validate(draft);
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    const res = await apiSaveRestaurantBranch(facilityId, { ...draft, branch_name: draft.branch_name.trim(), google_maps_url: draft.google_maps_url.trim(), phone_number: draft.phone_number.trim() });
    setSaving(false);
    if (!res.ok) {
      const server: Record<string, string> = {};
      Object.entries(res.errors || {}).forEach(([k, v]) => (server[k] = v[0]));
      setErrors(server);
      platformNotify(res.error || "تعذر الحفظ", "error");
      return;
    }
    platformNotify(res.message || "تم الحفظ", "success");
    setDraft(null);
    load();
  };

  const remove = async (b: RestaurantBranch) => {
    if (!(await platformConfirm(`حذف «${b.branch_name}»؟`))) return;
    const res = await apiDeleteRestaurantBranch(b.branch_id);
    res.ok ? platformNotify("حُذف الفرع", "success") : platformNotify(res.error || "تعذر الحذف", "error");
    load();
  };

  const input = (k: keyof Draft) => `w-full h-10 rounded-xl border px-3 text-xs font-bold outline-none transition ${errors[k] ? "border-red-400 bg-red-50/40" : "border-slate-200 focus:border-[#00736F]"}`;
  const err = (k: string) => errors[k] && <span className="mt-1 block text-[11px] font-bold text-red-600">{errors[k]}</span>;

  return (
    <div className="rounded-2xl border border-slate-200 p-3.5 space-y-3">
      <div className="flex items-center gap-2">
        <span className="w-8 h-8 rounded-xl bg-[#0B4F57]/10 text-[#0B4F57] grid place-items-center"><Store className="w-4 h-4" /></span>
        <div className="min-w-0">
          <div className="text-sm font-black">الفروع</div>
          <div className="text-[11px] text-slate-500">الفرع الرئيسي هو مدينة المطعم ورابطه{mainCity ? ` (${mainCity})` : ""}. يرى السائح الفرع الأقرب إليه.</div>
        </div>
        {!draft && (
          <button type="button" onClick={() => { setDraft({ ...EMPTY }); setErrors({}); }} className="ms-auto h-9 px-3.5 rounded-xl bg-[#0B4F57] hover:bg-[#083B41] text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer">
            <Plus className="w-4 h-4" /> إضافة فرع
          </button>
        )}
      </div>

      {items === null ? (
        <div className="py-3 grid place-items-center text-slate-400"><Loader2 className="w-4 h-4 animate-spin" /></div>
      ) : items.length > 0 && (
        <ul className="space-y-1.5">
          {items.map((b) => (
            <li key={b.branch_id} className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-100">
              <MapPin className="w-4 h-4 text-[#00736F] shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-black truncate">{b.branch_name}</div>
                <div className="text-[11px] text-slate-500 truncate">{[b.city, b.address, b.phone_number].filter(Boolean).join(" · ")}{!b.google_maps_url && " · بلا رابط خريطة (المسافة تقريبية)"}</div>
              </div>
              <button type="button" aria-label="تعديل" onClick={() => { setDraft({ branch_id: b.branch_id, branch_name: b.branch_name, city: b.city, address: b.address || "", google_maps_url: b.google_maps_url || "", phone_number: b.phone_number || "", working_hours: b.working_hours || "" }); setErrors({}); }} className="w-8 h-8 rounded-lg hover:bg-white grid place-items-center cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
              <button type="button" aria-label="حذف" onClick={() => remove(b)} className="w-8 h-8 rounded-lg hover:bg-red-50 text-red-600 grid place-items-center cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
            </li>
          ))}
        </ul>
      )}

      {draft && (
        <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5">
          <div className="flex items-center">
            <span className="text-xs font-black">{draft.branch_id ? "تعديل الفرع" : "فرع جديد"}</span>
            <button type="button" aria-label="إلغاء" onClick={() => setDraft(null)} className="ms-auto w-7 h-7 rounded-lg hover:bg-white grid place-items-center cursor-pointer"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid sm:grid-cols-2 gap-2.5">
            <label className="block"><span className="text-[11px] font-black">اسم الفرع *</span><input value={draft.branch_name} maxLength={150} onChange={(e) => setDraft({ ...draft, branch_name: e.target.value })} placeholder="فرع حي الأندلس" className={input("branch_name")} />{err("branch_name")}</label>
            <label className="block"><span className="text-[11px] font-black">المدينة *</span>
              <select value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className={input("city")}>
                <option value="">اختر المدينة</option>
                {LIBYA_CITIES.map((c) => <option key={c.ar} value={c.ar}>{c.ar}</option>)}
              </select>{err("city")}</label>
            <label className="block sm:col-span-2"><span className="text-[11px] font-black">رابط الموقع على خرائط Google</span><input value={draft.google_maps_url} maxLength={500} dir="ltr" onChange={(e) => setDraft({ ...draft, google_maps_url: e.target.value })} placeholder="https://maps.google.com/?q=32.88,13.18" className={input("google_maps_url")} /><span className="mt-1 block text-[11px] text-slate-500">رابط فيه الإحداثيات يجعل المسافة للسائح دقيقة.</span>{err("google_maps_url")}</label>
            <label className="block"><span className="text-[11px] font-black">العنوان</span><input value={draft.address} maxLength={255} onChange={(e) => setDraft({ ...draft, address: e.target.value })} placeholder="شارع عمر المختار" className={input("address")} />{err("address")}</label>
            <label className="block"><span className="text-[11px] font-black">هاتف الفرع</span><input value={draft.phone_number} maxLength={10} inputMode="tel" dir="ltr" onChange={(e) => setDraft({ ...draft, phone_number: e.target.value.replace(/\D/g, "") })} placeholder="0912345678" className={input("phone_number")} />{err("phone_number")}</label>
            <label className="block sm:col-span-2"><span className="text-[11px] font-black">أوقات العمل</span><input value={draft.working_hours} maxLength={100} onChange={(e) => setDraft({ ...draft, working_hours: e.target.value })} placeholder="من 12 ظهراً إلى 12 ليلاً" className={input("working_hours")} />{err("working_hours")}</label>
          </div>
          <button type="button" onClick={save} disabled={saving} className="h-10 px-5 rounded-xl bg-[#00736F] hover:bg-[#005F5B] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60">
            {saving && <Loader2 className="w-4 h-4 animate-spin" />} {draft.branch_id ? "حفظ الفرع" : "إضافة الفرع"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------------------------------------------------------
 * Inside the add / edit restaurant form: «فروع أخرى للمطعم», one row per branch with its own Google Maps link.
 * The rows are kept in the form and saved after the restaurant itself is saved (a new restaurant needs its id first).
 * ------------------------------------------------------------------------------------------------------------- */
export type BranchRow = {
  key: string;
  branch_id?: number;
  branch_name: string;
  city: string;
  google_maps_url: string;
  // Optional: when empty the tourist sees the restaurant's own phone and hours
  address: string;
  phone_number: string;
  working_hours: string;
};

let rowSeq = 0;
export const newBranchRow = (city = ""): BranchRow => ({ key: `n${++rowSeq}`, branch_name: "", city, google_maps_url: "", address: "", phone_number: "", working_hours: "" });

/** Loads the branches of a restaurant being edited, as form rows. */
export function useBranchRows(facilityId?: string) {
  const [rows, setRows] = useState<BranchRow[]>([]);
  const [original, setOriginal] = useState<RestaurantBranch[]>([]);
  useEffect(() => {
    if (!facilityId) return;
    apiGetRestaurantBranches(facilityId).then((list) => {
      setOriginal(list);
      setRows(list.map((b) => ({ key: `b${b.branch_id}`, branch_id: b.branch_id, branch_name: b.branch_name, city: b.city, google_maps_url: b.google_maps_url || "", address: b.address || "", phone_number: b.phone_number || "", working_hours: b.working_hours || "" })));
    });
  }, [facilityId]);
  return { rows, setRows, original };
}

/** First error of the rows, or null. Empty rows are ignored. */
export function validateBranchRows(rows: BranchRow[]): string | null {
  const used = new Set<string>();
  for (const [i, r] of rows.entries()) {
    if (!r.branch_name.trim() && !r.google_maps_url.trim()) continue;
    const n = `الفرع ${i + 1}`;
    if (r.branch_name.trim().length < 2 || !/\p{L}{2,}/u.test(r.branch_name)) return `${n}: اكتب اسم الفرع بالحروف، مثل «فرع حي الأندلس»`;
    if (used.has(r.branch_name.trim())) return `${n}: اسم الفرع مكرر`;
    used.add(r.branch_name.trim());
    if (!r.city) return `${n}: اختر مدينة الفرع`;
    if (!/^https?:\/\/\S+$/i.test(r.google_maps_url.trim())) return `${n}: ضع رابط الفرع على خرائط Google (يبدأ بـ https://)`;
    if (r.phone_number.trim() && !PHONE.test(r.phone_number.trim())) return `${n}: رقم هاتف الفرع غير صحيح. مثال: 0912345678 أو 0213330044`;
  }
  return null;
}

/** Saves new / changed rows and deletes removed ones. Returns the errors, if any. */
export async function syncBranchRows(facilityId: string, rows: BranchRow[], original: RestaurantBranch[]): Promise<string[]> {
  const errors: string[] = [];
  const kept = rows.filter((r) => r.branch_name.trim() && r.google_maps_url.trim());
  for (const old of original) {
    if (!kept.some((r) => r.branch_id === old.branch_id)) {
      const res = await apiDeleteRestaurantBranch(old.branch_id);
      if (!res.ok) errors.push(`${old.branch_name}: ${res.error}`);
    }
  }
  for (const [i, r] of kept.entries()) {
    const old = original.find((o) => o.branch_id === r.branch_id);
    const body = {
      branch_id: r.branch_id,
      branch_name: r.branch_name.trim(),
      city: r.city,
      google_maps_url: r.google_maps_url.trim(),
      address: r.address.trim(),
      phone_number: r.phone_number.trim(),
      working_hours: r.working_hours.trim(),
      branch_order: i + 1,
    };
    const same =
      old &&
      old.branch_name === body.branch_name &&
      old.city === body.city &&
      (old.google_maps_url || "") === body.google_maps_url &&
      (old.address || "") === body.address &&
      (old.phone_number || "") === body.phone_number &&
      (old.working_hours || "") === body.working_hours &&
      old.branch_order === i + 1;
    if (same) continue;
    const res = await apiSaveRestaurantBranch(facilityId, body);
    if (!res.ok) errors.push(`${body.branch_name}: ${res.error}`);
  }
  return errors;
}

export function RestaurantBranchesField({ rows, onChange, mainCity }: { rows: BranchRow[]; onChange: (rows: BranchRow[]) => void; mainCity: string }) {
  const set = (key: string, patch: Partial<BranchRow>) => onChange(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  return (
    <div className="rounded-2xl border border-teal-100 bg-gradient-to-b from-teal-50/60 to-white p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black text-slate-800 flex items-center gap-1.5"><Store className="w-4 h-4 text-[#00736F]" /> فروع أخرى للمطعم <span className="text-slate-400 font-bold">(اختياري)</span></p>
          <p className="text-[11px] text-slate-500 font-bold mt-0.5">الرابط أعلاه هو الفرع الرئيسي في {mainCity || "مدينته"}. أضف رابط خرائط Google لكل فرع آخر، ليرى السائح أقرب فرع إليه.</p>
        </div>
        <button type="button" disabled={rows.length >= 30} onClick={() => onChange([...rows, newBranchRow(mainCity)])} className="shrink-0 h-9 px-3 rounded-xl bg-[#00736F] text-white text-xs font-black inline-flex items-center gap-1 hover:bg-[#005f5b] disabled:opacity-40 cursor-pointer">
          <Plus className="w-4 h-4" /> إضافة فرع
        </button>
      </div>
      {rows.map((r, i) => (
        <div key={r.key} className="bg-white rounded-xl border border-slate-200 p-2 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-[1.1fr_0.8fr_1.6fr_auto] gap-2 items-center">
          <div className="relative">
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-teal-50 text-[#00736F] text-[10px] font-black grid place-items-center">{i + 2}</span>
            <input value={r.branch_name} onChange={(e) => set(r.key, { branch_name: e.target.value })} placeholder="اسم الفرع، مثل: فرع حي الأندلس" maxLength={150} className="w-full h-9 pr-9 pl-2 rounded-lg border border-slate-200 text-xs font-bold outline-none focus:border-[#00736F]" />
          </div>
          <select value={r.city} onChange={(e) => set(r.key, { city: e.target.value })} className="h-9 px-2 rounded-lg border border-slate-200 text-xs font-bold outline-none focus:border-[#00736F] bg-white">
            <option value="">المدينة</option>
            {LIBYA_CITIES.map((c) => <option key={c.ar} value={c.ar}>{c.ar}</option>)}
          </select>
          <div className="relative">
            <MapPin className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
            <input value={r.google_maps_url} onChange={(e) => set(r.key, { google_maps_url: e.target.value })} placeholder="https://maps.google.com/?q=..." dir="ltr" className="w-full h-9 pr-8 pl-2 rounded-lg border border-slate-200 text-[11px] font-mono outline-none focus:border-[#00736F] text-right" />
          </div>
          <button type="button" aria-label="حذف الفرع" onClick={() => onChange(rows.filter((x) => x.key !== r.key))} className="h-9 w-9 rounded-lg grid place-items-center text-red-500 hover:bg-red-50 cursor-pointer justify-self-end">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
        {/* Optional details of this branch; empty means the restaurant's own phone and hours are shown */}
        <div className="grid grid-cols-1 sm:grid-cols-[1.3fr_0.9fr_1.2fr] gap-2">
          <div className="relative">
            <Navigation className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <input value={r.address} onChange={(e) => set(r.key, { address: e.target.value })} placeholder="العنوان، مثل: شارع عمر المختار (اختياري)" maxLength={255} aria-label={`عنوان الفرع ${i + 2}`} className="w-full h-9 pr-8 pl-2 rounded-lg border border-slate-200 bg-slate-50/60 text-xs font-semibold outline-none focus:border-[#00736F] focus:bg-white" />
          </div>
          <div className="relative">
            <Phone className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <input value={r.phone_number} onChange={(e) => set(r.key, { phone_number: e.target.value.replace(/\D/g, "").slice(0, 10) })} placeholder="هاتف الفرع (اختياري)" inputMode="tel" dir="ltr" aria-label={`هاتف الفرع ${i + 2}`}
              className={`w-full h-9 pr-8 pl-2 rounded-lg border bg-slate-50/60 text-xs font-semibold outline-none focus:bg-white text-right ${r.phone_number && !PHONE.test(r.phone_number) ? "border-rose-300 focus:border-rose-400" : "border-slate-200 focus:border-[#00736F]"}`} />
          </div>
          <div className="relative">
            <Clock3 className="absolute right-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <input value={r.working_hours} onChange={(e) => set(r.key, { working_hours: e.target.value })} placeholder="أوقات العمل (اختياري)" maxLength={100} aria-label={`أوقات عمل الفرع ${i + 2}`} className="w-full h-9 pr-8 pl-2 rounded-lg border border-slate-200 bg-slate-50/60 text-xs font-semibold outline-none focus:border-[#00736F] focus:bg-white" />
          </div>
        </div>
        </div>
      ))}
      {rows.length > 0 && <p className="text-[11px] text-slate-500 font-bold">العنوان والهاتف وأوقات العمل اختيارية: إن تُركت فارغة يظهر للسائح هاتف المطعم وأوقات عمله.</p>}
    </div>
  );
}
