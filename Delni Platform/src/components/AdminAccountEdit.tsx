import { BackClose } from "@/components/BackClose";
import { useEffect, useMemo, useState } from "react";
import { Ban, Loader2, Lock, Megaphone, Pencil, Search, ShieldCheck, ShieldOff, X } from "lucide-react";
import { SectionCard } from "@/components/DashboardShell";
import { platformNotify } from "@/components/PlatformAlert";
import { apiAdminUpdateAccount, apiGetAdvertisers, apiSetAdvertiserStatus, type AdminAccountRole } from "@/lib/api";

type Field = {
  key: string;
  label: string;
  type?: "text" | "tel" | "date" | "number" | "textarea" | "select" | "check";
  /** A plain value, or [value, label] when the stored value differs from what is shown */
  options?: (string | [string, string])[];
  required?: boolean;
  hint?: string;
  dir?: "ltr";
};

export type AccountEdit = {
  role: AdminAccountRole;
  id: string;
  title: string;
  subtitle?: string;
  fields: Field[];
  initial: Record<string, any>;
  /** Private data shown read-only (password, sign-in e-mail, identity numbers) */
  locked: { label: string; value?: string | null }[];
};

const day = (v: unknown) => (v ? String(v).slice(0, 10) : "");
const input = "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15";

/* ---------- What the admin may change for each role ---------- */

export function touristEdit(t: any): AccountEdit {
  return {
    role: "tourist",
    id: String(t.tourist_id),
    title: "تعديل بيانات السائح",
    subtitle: t.full_name,
    fields: [
      { key: "full_name", label: "الاسم الكامل", required: true },
      { key: "phone_number", label: "رقم الهاتف", type: "tel", required: true, dir: "ltr", hint: "يبدأ بـ 09 ويتكون من 10 أرقام" },
      { key: "birth_date", label: "تاريخ الميلاد", type: "date", hint: "يُسمح بعمر 16 إلى 80 سنة" },
    ],
    initial: { full_name: t.full_name ?? "", phone_number: t.phone_number ?? "", birth_date: day(t.birth_date) },
    locked: [
      { label: "رقم الجواز / الرقم الوطني", value: t.tourist_id },
      { label: "البريد الإلكتروني (للدخول)", value: t.email },
      { label: "كلمة المرور", value: "••••••••" },
    ],
  };
}

export function guideEdit(g: any): AccountEdit {
  return {
    role: "guide",
    id: String(g.license_number),
    title: "تعديل بيانات المرشد",
    subtitle: g.full_name,
    fields: [
      { key: "full_name", label: "الاسم الكامل", required: true },
      { key: "gender", label: "الجنس", type: "select", options: [["male", "ذكر"], ["female", "أنثى"]] },
      { key: "phone_number", label: "رقم الهاتف", type: "tel", required: true, dir: "ltr" },
      { key: "birth_date", label: "تاريخ الميلاد", type: "date" },
      { key: "years_of_experience", label: "سنوات الخبرة", type: "number" },
      { key: "price_per_day", label: "الأجر اليومي (د.ل)", type: "number" },
      { key: "license_expiry_date", label: "تاريخ انتهاء الترخيص", type: "date", hint: "تجديده يرفع تقييد الترخيص تلقائياً" },
      { key: "availability_status", label: "حالة التوافر", type: "select", options: ["متاح", "إجازة"] },
      { key: "speaks_english", label: "يتحدث الإنجليزية", type: "check" },
      { key: "speaks_french", label: "يتحدث الفرنسية", type: "check" },
      { key: "speaks_italian", label: "يتحدث الإيطالية", type: "check" },
      { key: "bio", label: "النبذة", type: "textarea" },
    ],
    initial: {
      full_name: g.full_name ?? "",
      // stored as male / female; a few older rows hold the Arabic word
      gender: g.gender === "ذكر" ? "male" : g.gender === "أنثى" ? "female" : g.gender ?? "",
      phone_number: g.phone_number ?? "",
      birth_date: day(g.birth_date),
      years_of_experience: g.years_of_experience ?? "",
      price_per_day: g.price_per_day ?? "",
      license_expiry_date: day(g.license_expiry_date),
      availability_status: g.availability_status ?? "",
      speaks_english: !!Number(g.speaks_english ?? 0) || g.speaks_english === true,
      speaks_french: !!Number(g.speaks_french ?? 0) || g.speaks_french === true,
      speaks_italian: !!Number(g.speaks_italian ?? 0) || g.speaks_italian === true,
      bio: g.bio ?? "",
    },
    locked: [
      { label: "رقم الترخيص", value: g.license_number },
      { label: "البريد الإلكتروني (للدخول)", value: g.email },
      { label: "كلمة المرور", value: "••••••••" },
    ],
  };
}

export function driverEdit(d: any): AccountEdit {
  return {
    role: "driver",
    id: String(d.driver_license_number),
    title: "تعديل بيانات السائق",
    subtitle: d.full_name,
    fields: [
      { key: "full_name", label: "اسم السائق", required: true },
      { key: "phone_number", label: "رقم الهاتف", type: "tel", required: true, dir: "ltr" },
      { key: "license_date_valid", label: "صلاحية رخصة القيادة", type: "date", required: true, hint: "تجديدها يرفع تقييد الرخصة تلقائياً" },
    ],
    initial: { full_name: d.full_name ?? "", phone_number: d.phone_number ?? "", license_date_valid: day(d.license_date_valid) },
    locked: [
      { label: "رقم رخصة القيادة", value: d.driver_license_number },
      { label: "الرقم الوطني", value: d.national_id_or_passport },
      { label: "البريد الإلكتروني (للدخول)", value: d.email },
      { label: "شركة النقل", value: d.contract_number },
      { label: "كلمة المرور", value: "••••••••" },
    ],
  };
}

export function advertiserEdit(o: any): AccountEdit {
  return {
    role: "advertiser",
    id: String(o.organizer_id),
    title: "تعديل بيانات الشريك الإعلاني",
    subtitle: o.organizer_name,
    fields: [
      { key: "organizer_name", label: "اسم الجهة", required: true },
      { key: "organizer_type", label: "نوع الجهة", type: "select", options: ["جهة حكومية", "شركة خاصة", "جمعية أهلية", "فرد"], required: true },
      { key: "contact_person", label: "اسم المسؤول", required: true },
      { key: "contact_phone", label: "رقم الهاتف", type: "tel", required: true, dir: "ltr" },
      { key: "license_number", label: "رقم الترخيص أو السجل التجاري" },
      { key: "account_status", label: "حالة الحساب", type: "select", options: ["نشط", "مقيّد", "موقوف"], required: true, hint: "المقيّد يدخل حسابه لكن لا يرسل إعلانات وتُخفى إعلاناته؛ الموقوف لا يدخل أصلاً" },
    ],
    initial: {
      organizer_name: o.organizer_name ?? "",
      organizer_type: o.organizer_type ?? "شركة خاصة",
      contact_person: o.contact_person ?? "",
      contact_phone: o.contact_phone ?? "",
      license_number: o.license_number ?? "",
      account_status: o.account_status ?? "نشط",
    },
    locked: [
      { label: "البريد الإلكتروني (للدخول)", value: o.email },
      { label: "كلمة المرور", value: "••••••••" },
    ],
  };
}

/* ---------- The window ---------- */

export function AccountEditModal({ edit, onClose, onSaved }: { edit: AccountEdit; onClose: () => void; onSaved: (row: any) => void }) {
  const [f, setF] = useState<Record<string, any>>(edit.initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const changed = useMemo(() => Object.keys(f).some((k) => String(f[k] ?? "") !== String(edit.initial[k] ?? "")), [f, edit.initial]);

  useEffect(() => {
    // The form closes only from its close and cancel buttons
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const save = async () => {
    const missing = edit.fields.find((x) => x.required && !String(f[x.key] ?? "").trim());
    if (missing) return setError(`يرجى إدخال: ${missing.label}`);
    setSaving(true);
    setError("");
    const payload: Record<string, unknown> = {};
    for (const x of edit.fields) {
      const v = f[x.key];
      payload[x.key] = x.type === "check" ? !!v : x.type === "number" ? (String(v ?? "").trim() === "" ? null : Number(v)) : String(v ?? "").trim() || null;
    }
    const res = await apiAdminUpdateAccount(edit.role, edit.id, payload);
    setSaving(false);
    if (!res.ok) return setError(res.error);
    platformNotify(res.message);
    onSaved(res.data);
  };

  return (
    <div className="fixed inset-0 z-[130] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto" dir="rtl">
      <BackClose onClose={onClose} />
      <div className="w-full max-w-2xl my-auto bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label={edit.title}>
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#00736F]/10 text-[#00736F] grid place-items-center shrink-0"><Pencil className="w-5 h-5" aria-hidden="true" /></span>
            <div className="min-w-0">
              <h3 className="font-black text-slate-900">{edit.title}</h3>
              {edit.subtitle && <p className="text-xs font-bold text-slate-500 truncate">{edit.subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 rounded-full hover:bg-slate-100 grid place-items-center cursor-pointer"><X className="w-5 h-5" /></button>
        </div>

        <div className="p-5 space-y-5 max-h-[70vh] overflow-y-auto">
          <div className="grid sm:grid-cols-2 gap-3.5">
            {edit.fields.filter((x) => x.type !== "check").map((x) => (
              <label key={x.key} className={`block space-y-1.5 ${x.type === "textarea" ? "sm:col-span-2" : ""}`}>
                <span className="text-xs font-black text-slate-700">{x.label}{x.required && <span className="text-rose-600"> *</span>}</span>
                {x.type === "textarea" ? (
                  <textarea value={f[x.key] ?? ""} onChange={(e) => setF((p) => ({ ...p, [x.key]: e.target.value }))} rows={3} className={`${input} h-auto py-2.5`} />
                ) : x.type === "select" ? (
                  <select value={f[x.key] ?? ""} onChange={(e) => setF((p) => ({ ...p, [x.key]: e.target.value }))} className={`${input} cursor-pointer`}>
                    {!x.required && <option value="">—</option>}
                    {x.options?.map((o) => {
                      const [value, label] = Array.isArray(o) ? o : [o, o];
                      return <option key={value} value={value}>{label}</option>;
                    })}
                  </select>
                ) : (
                  <input
                    type={x.type === "tel" ? "tel" : x.type ?? "text"}
                    dir={x.dir}
                    value={f[x.key] ?? ""}
                    onChange={(e) => setF((p) => ({ ...p, [x.key]: e.target.value }))}
                    className={`${input} ${x.dir === "ltr" ? "text-right" : ""}`}
                  />
                )}
                {x.hint && <span className="block text-[11px] text-slate-500">{x.hint}</span>}
              </label>
            ))}
          </div>

          {edit.fields.some((x) => x.type === "check") && (
            <div className="flex flex-wrap gap-2">
              {edit.fields.filter((x) => x.type === "check").map((x) => (
                <label key={x.key} className={`h-10 px-3.5 rounded-xl border text-xs font-black inline-flex items-center gap-2 cursor-pointer transition ${f[x.key] ? "bg-[#00736F]/10 border-[#00736F]/40 text-[#00736F]" : "bg-white border-slate-200 text-slate-600"}`}>
                  <input type="checkbox" checked={!!f[x.key]} onChange={(e) => setF((p) => ({ ...p, [x.key]: e.target.checked }))} className="accent-[#00736F]" />
                  {x.label}
                </label>
              ))}
            </div>
          )}

          {/* Private data: shown, never edited here */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="flex items-center gap-1.5 text-xs font-black text-slate-700 mb-3">
              <ShieldCheck className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
              بيانات خاصة لا تُعدَّل
            </p>
            <div className="grid sm:grid-cols-2 gap-2">
              {edit.locked.map((l) => (
                <div key={l.label} className="flex items-center gap-2 rounded-xl bg-white border border-slate-200 px-3 py-2 min-w-0">
                  <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold text-slate-500">{l.label}</div>
                    <div className="text-xs font-black text-slate-800 truncate" dir="auto">{l.value || "—"}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {error && <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-4 border-t border-slate-100 bg-slate-50/60">
          <button type="button" onClick={onClose} className="h-11 px-5 rounded-xl border border-slate-200 bg-white text-sm font-black text-slate-700 cursor-pointer hover:bg-slate-50">إلغاء</button>
          <button type="button" onClick={save} disabled={saving || !changed} className="h-11 px-6 rounded-xl bg-[#00736F] hover:bg-[#005B57] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-black inline-flex items-center gap-2 cursor-pointer">
            {saving && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            حفظ التعديلات
          </button>
        </div>
      </div>
    </div>
  );
}

/** Small «تعديل» button for a table row */
export function EditAccountButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} title="تعديل البيانات" className="px-2.5 py-1.5 rounded-lg bg-[#00736F]/10 hover:bg-[#00736F]/20 text-[#00736F] text-xs font-black inline-flex items-center gap-1 cursor-pointer transition">
      <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
      تعديل
    </button>
  );
}

/* ---------- «الشركاء الإعلانيون»: the advertiser accounts ---------- */

type AdvStatus = "نشط" | "مقيّد" | "موقوف";
const ADV_TONE: Record<AdvStatus, string> = {
  "نشط": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "مقيّد": "bg-amber-50 text-amber-800 ring-amber-200",
  "موقوف": "bg-rose-50 text-rose-700 ring-rose-200",
};
const advStatus = (r: any): AdvStatus => (r.account_status === "مقيّد" || r.account_status === "موقوف" ? r.account_status : "نشط");

export function AdminAdvertisersSection() {
  const [rows, setRows] = useState<any[] | null>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | AdvStatus>("all");
  const [editing, setEditing] = useState<any | null>(null);
  const [restricting, setRestricting] = useState<any | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const load = () => apiGetAdvertisers().then(setRows);
  useEffect(() => {
    load();
  }, []);
  const counts = useMemo(() => {
    const all = rows ?? [];
    return { all: all.length, "نشط": all.filter((r) => advStatus(r) === "نشط").length, "مقيّد": all.filter((r) => advStatus(r) === "مقيّد").length, "موقوف": all.filter((r) => advStatus(r) === "موقوف").length };
  }, [rows]);
  const shown = (rows ?? []).filter(
    (r) => (status === "all" || advStatus(r) === status) && (!query.trim() || `${r.organizer_name} ${r.contact_person} ${r.contact_phone} ${r.email}`.includes(query.trim())),
  );

  const setAccount = async (r: any, next: AdvStatus, reason = "") => {
    setBusy(String(r.organizer_id));
    const res = await apiSetAdvertiserStatus(r.organizer_id, next, reason);
    setBusy(null);
    if (!res.ok) {
      platformNotify(res.error || "تعذّر الحفظ", "error");
      return;
    }
    platformNotify(res.message, "success");
    setRestricting(null);
    setRows((list) => (list ?? []).map((x) => (x.organizer_id === r.organizer_id ? { ...x, account_status: next } : x)));
  };

  return (
    <SectionCard
      title={
        <span className="inline-flex items-center gap-2">
          <Megaphone className="w-5 h-5 text-[#D96B27]" aria-hidden="true" />
          <span>الشركاء الإعلانيون</span>
        </span>
      }
    >
      <div className="space-y-4 text-right">
        <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
          <label className="flex-1 flex items-center gap-2 h-11 px-3 rounded-xl border border-slate-200 bg-white focus-within:border-[#00736F]">
            <Search className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث باسم الجهة أو المسؤول أو الهاتف أو البريد" className="flex-1 text-sm outline-none bg-transparent" />
          </label>
          <div className="flex gap-1 p-1 rounded-xl bg-slate-100 overflow-x-auto shrink-0" role="radiogroup" aria-label="تصفية حسب حالة الحساب">
            {(["all", "نشط", "مقيّد", "موقوف"] as const).map((id) => (
              <button key={id} type="button" role="radio" aria-checked={status === id} onClick={() => setStatus(id)}
                className={`h-9 px-3 rounded-lg text-[11px] font-black whitespace-nowrap cursor-pointer transition ${status === id ? "bg-white text-[#00736F] shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
                {id === "all" ? "الكل" : id} <span className="tabular-nums opacity-70">{counts[id]}</span>
              </button>
            ))}
          </div>
        </div>
        {rows === null ? (
          <div className="py-10 text-center"><Loader2 className="w-5 h-5 mx-auto animate-spin text-slate-400" aria-hidden="true" /></div>
        ) : shown.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">{rows.length === 0 ? "لا توجد حسابات شركاء إعلانيين بعد." : "لا توجد نتائج لهذا البحث."}</div>
        ) : (
          <div className="text-right overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-right text-xs text-muted-foreground border-b border-border bg-slate-50/60">
                  <th className="py-3 px-3 font-bold">الجهة</th>
                  <th className="py-3 px-3 font-bold">المسؤول</th>
                  <th className="py-3 px-3 font-bold">الهاتف والبريد</th>
                  <th className="py-3 px-3 font-bold">الإعلانات</th>
                  <th className="py-3 px-3 font-bold">الحالة</th>
                  <th className="py-3 px-3 font-bold">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((r) => {
                  const st = advStatus(r);
                  const id = String(r.organizer_id);
                  return (
                    <tr key={id} className={st === "نشط" ? "" : "bg-amber-50/30"}>
                      <td className="py-3 px-3">
                        <div className="font-black text-slate-900">{r.organizer_name}</div>
                        <div className="text-[11px] text-slate-500">{r.organizer_type}{r.license_number ? ` · ${r.license_number}` : ""}</div>
                      </td>
                      <td className="py-3 px-3 font-bold">{r.contact_person}</td>
                      <td className="py-3 px-3">
                        <div dir="ltr" className="text-right">{r.contact_phone}</div>
                        <div className="text-[11px] text-slate-500">{r.email}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-black tabular-nums">{r.ads_count}</div>
                        <div className="text-[11px] text-slate-500">
                          {st === "نشط" ? `${r.live_ads_count ?? 0} ظاهر الآن` : "كلها مخفية"}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ring-1 ${ADV_TONE[st]}`}>{st}</span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {st === "نشط" ? (
                            <button type="button" onClick={() => setRestricting(r)} disabled={busy === id}
                              className="h-8 px-3 rounded-lg bg-amber-50 text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition active:scale-95">
                              <Ban className="w-3.5 h-3.5" aria-hidden="true" /> تقييد
                            </button>
                          ) : (
                            <button type="button" onClick={() => setAccount(r, "نشط")} disabled={busy === id}
                              className="h-8 px-3 rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition active:scale-95">
                              {busy === id ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />} رفع التقييد
                            </button>
                          )}
                          <EditAccountButton onClick={() => setEditing(r)} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {restricting && <RestrictDialog row={restricting} busy={busy === String(restricting.organizer_id)} onClose={() => setRestricting(null)} onConfirm={(next, reason) => setAccount(restricting, next, reason)} />}
      {editing && (
        <AccountEditModal
          edit={advertiserEdit(editing)}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}
    </SectionCard>
  );
}

/** Confirms restricting an advertiser: «مقيّد» (default) or «موقوف», with an optional reason sent to them. */
function RestrictDialog({ row, busy, onClose, onConfirm }: { row: any; busy: boolean; onClose: () => void; onConfirm: (next: AdvStatus, reason: string) => void }) {
  const [next, setNext] = useState<AdvStatus>("مقيّد");
  const [reason, setReason] = useState("");
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-4 bg-slate-900/40 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="restrict-title">
      <BackClose onClose={onClose} />
      <div className="w-full max-w-md rounded-3xl bg-white shadow-2xl p-5 text-right animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 grid place-items-center shrink-0"><ShieldOff className="w-5 h-5" aria-hidden="true" /></span>
          <div className="flex-1 min-w-0">
            <h3 id="restrict-title" className="text-base font-black text-slate-900">تقييد {row.organizer_name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">تُخفى كل إعلاناته من المنصة والتطبيق فوراً، وتبقى محفوظة حتى ترفع التقييد.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="إغلاق" className="w-8 h-8 rounded-full hover:bg-slate-100 grid place-items-center cursor-pointer"><X className="w-4 h-4" aria-hidden="true" /></button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2" role="radiogroup" aria-label="نوع التقييد">
          {([
            ["مقيّد", "تقييد", "يدخل حسابه ويرى إعلاناته، ولا يرسل جديداً"],
            ["موقوف", "إيقاف كامل", "لا يستطيع تسجيل الدخول"],
          ] as [AdvStatus, string, string][]).map(([v, label, hint]) => (
            <button key={v} type="button" role="radio" aria-checked={next === v} onClick={() => setNext(v)}
              className={`p-3 rounded-2xl text-right ring-1 cursor-pointer transition ${next === v ? (v === "موقوف" ? "bg-rose-50 ring-rose-300" : "bg-amber-50 ring-amber-300") : "bg-white ring-slate-200 hover:bg-slate-50"}`}>
              <div className="text-sm font-black text-slate-900">{label}</div>
              <div className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{hint}</div>
            </button>
          ))}
        </div>
        <label className="block mt-3">
          <span className="text-xs font-black text-slate-700">السبب <span className="font-semibold text-slate-400">(اختياري، يصل للمعلن في إشعار)</span></span>
          <textarea value={reason} onChange={(e) => setReason(e.target.value.slice(0, 300))} rows={2} placeholder="مثال: محتوى إعلان مخالف لسياسة المنصة"
            className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15 resize-none" />
        </label>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={() => onConfirm(next, reason.trim())} disabled={busy}
            className={`flex-1 h-11 rounded-xl text-white text-sm font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-[0.98] disabled:opacity-60 ${next === "موقوف" ? "bg-rose-600 hover:bg-rose-700" : "bg-amber-500 hover:bg-amber-600"}`}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Ban className="w-4 h-4" aria-hidden="true" />}
            {next === "موقوف" ? "أوقف الحساب" : "قيّد الحساب"}
          </button>
          <button type="button" onClick={onClose} className="h-11 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-sm font-black cursor-pointer transition">إلغاء</button>
        </div>
      </div>
    </div>
  );
}
