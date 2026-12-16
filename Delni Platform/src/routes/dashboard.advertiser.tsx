import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, Megaphone, Plus, XCircle, X, BadgePercent, Building2, Phone, Mail } from "lucide-react";
import { Badge, DashboardShell, SectionCard, StatCard, type NavItem } from "@/components/DashboardShell";
import { EventForm } from "@/components/EventForm";
import { platformNotify } from "@/components/PlatformAlert";
import { apiGetMyEvents, getStoredSession } from "@/lib/api";
import { eventDates, eventPhotos } from "@/lib/events";

export const Route = createFileRoute("/dashboard/advertiser")({
  head: () => ({
    meta: [
      { title: "لوحة الشريك الإعلاني | منصة دلّني" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdvertiserDashboard,
});

type MyAd = {
  event_id: string; title: string; event_type?: string; city?: string; start_date: string; end_date: string;
  cover_image: string; image_2?: string; image_3?: string; image_4?: string;
  status: string; rejection_reason?: string | null; created_at?: string; proposed_discount?: number; discount_percentage?: number;
};

const STATUS: Record<string, { tone: "sun" | "green" | "red" | "muted"; label: string; icon: typeof Clock3 }> = {
  "بانتظار المراجعة": { tone: "sun", label: "قيد المراجعة", icon: Clock3 },
  "منشور": { tone: "green", label: "منشور للسياح", icon: CheckCircle2 },
  "مرفوض": { tone: "red", label: "مرفوض", icon: XCircle },
  "موقوف": { tone: "muted", label: "موقوف", icon: XCircle },
};

function AdvertiserDashboard() {
  const [active, setActive] = useState("overview");
  const [ads, setAds] = useState<MyAd[] | null>(null);
  const [adding, setAdding] = useState(false);
  const user = (getStoredSession().user ?? {}) as Record<string, any>;
  const orgName = String(user.organizer_name || "الشريك الإعلاني");
  const phone = String(user.contact_phone || "");

  const load = () => apiGetMyEvents().then((list) => setAds(list as MyAd[]));
  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const all = ads ?? [];
    return {
      all: all.length,
      pending: all.filter((a) => a.status === "بانتظار المراجعة").length,
      published: all.filter((a) => a.status === "منشور").length,
      rejected: all.filter((a) => a.status === "مرفوض").length,
    };
  }, [ads]);

  const nav: NavItem[] = [
    { id: "overview", label: "نظرة عامة", icon: <Megaphone className="w-4 h-4" /> },
    { id: "offers", label: "إعلاناتي", icon: <Megaphone className="w-4 h-4" />, badge: counts.pending || undefined },
    { id: "profile", label: "بيانات الجهة", icon: <Building2 className="w-4 h-4" /> },
  ];

  const addButton = (
    <button
      type="button"
      onClick={() => setAdding(true)}
      className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#00736F] hover:bg-[#005f5b] text-white text-sm font-black transition cursor-pointer shadow-sm"
    >
      <Plus className="w-4 h-4" aria-hidden="true" /> إضافة إعلان ترويجي
    </button>
  );

  return (
    <DashboardShell role="advertiser" roleLabel="شريك إعلاني" userName={orgName} nav={nav} active={active} onNavigate={setActive}>
      {active === "overview" && (
        <div className="space-y-6">
          <div className="relative overflow-hidden rounded-3xl bg-[#0B1424] text-white p-6 sm:p-8">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(217,107,39,0.45),transparent_60%)]" aria-hidden="true" />
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 text-xs font-black bg-white/10 px-3 py-1.5 rounded-full"><Megaphone className="w-4 h-4" aria-hidden="true" />شريك إعلاني في دلّني</span>
                <h2 className="mt-3 text-2xl sm:text-3xl font-black">أهلاً، {orgName}</h2>
                <p className="mt-2 text-white/70 text-sm leading-relaxed max-w-xl">أضف إعلانك الترويجي (معرض، مهرجان، حفل، عرض خاص…). تراجعه إدارة دلّني ثم يُنشر للسياح في المنصة والتطبيق.</p>
              </div>
              {addButton}
            </div>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <StatCard label="كل الإعلانات" value={counts.all} icon={<Megaphone className="w-4 h-4" />} onClick={() => setActive("offers")} />
            <StatCard label="قيد المراجعة" value={counts.pending} icon={<Clock3 className="w-4 h-4" />} tone="sun" onClick={() => setActive("offers")} />
            <StatCard label="منشورة" value={counts.published} icon={<CheckCircle2 className="w-4 h-4" />} tone="green" onClick={() => setActive("offers")} />
            <StatCard label="مرفوضة" value={counts.rejected} icon={<XCircle className="w-4 h-4" />} tone="clay" onClick={() => setActive("offers")} />
          </div>
          <AdsList ads={ads} limit={3} onAdd={() => setAdding(true)} action={<button type="button" onClick={() => setActive("offers")} className="text-xs font-black text-[#00736F] cursor-pointer">عرض الكل</button>} />
        </div>
      )}

      {active === "offers" && <AdsList ads={ads} onAdd={() => setAdding(true)} action={addButton} />}

      {active === "profile" && (
        <SectionCard title="بيانات الجهة">
          <div className="p-5 grid sm:grid-cols-2 gap-3 text-sm">
            {[
              { i: Building2, l: "اسم الجهة", v: user.organizer_name },
              { i: Megaphone, l: "نوع الجهة", v: user.organizer_type },
              { i: Building2, l: "اسم المسؤول", v: user.contact_person },
              { i: Phone, l: "رقم الهاتف", v: user.contact_phone },
              { i: Mail, l: "البريد الإلكتروني", v: user.email },
              { i: BadgePercent, l: "رقم الترخيص", v: user.license_number },
            ].map((r) => (
              <div key={r.l} className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                <span className="w-9 h-9 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center shrink-0"><r.i className="w-4 h-4" aria-hidden="true" /></span>
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-slate-500">{r.l}</div>
                  <div className="font-black text-slate-800 truncate" dir="auto">{r.v || "—"}</div>
                </div>
              </div>
            ))}
            <p className="sm:col-span-2 text-xs text-slate-500">لتعديل بيانات الجهة تواصل مع إدارة المنصة.</p>
          </div>
        </SectionCard>
      )}

      {adding && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl" onClick={() => setAdding(false)}>
          <div className="w-full max-w-3xl bg-[#F4F6F8] rounded-3xl overflow-hidden my-6 animate-dialog-in text-right" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="إضافة إعلان ترويجي">
            <div className="p-5 bg-[#0B1424] text-white flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-white/10 grid place-items-center"><Megaphone className="w-5 h-5" aria-hidden="true" /></span>
                <div>
                  <h3 className="text-lg font-black">إضافة إعلان ترويجي</h3>
                  <p className="text-xs text-white/70">بيانات جهتكم تُرفق تلقائياً من حسابكم، ويُنشر الإعلان بعد مراجعة الإدارة.</p>
                </div>
              </div>
              <button type="button" onClick={() => setAdding(false)} aria-label="إغلاق" className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 grid place-items-center cursor-pointer">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
            <EventForm
              advertiser={{ organizer_name: orgName, contact_phone: phone }}
              onCancel={() => setAdding(false)}
              onDone={(message) => {
                setAdding(false);
                platformNotify(message || "تم إرسال إعلانك للمراجعة بنجاح.");
                setActive("offers");
                load();
              }}
            />
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

function AdsList({ ads, limit, onAdd, action }: { ads: MyAd[] | null; limit?: number; onAdd: () => void; action?: React.ReactNode }) {
  const list = limit ? (ads ?? []).slice(0, limit) : ads ?? [];
  return (
    <SectionCard title={limit ? "آخر إعلاناتي" : "إعلاناتي"} action={action}>
      {ads === null ? (
        <div className="p-8 text-center text-sm text-slate-500">جارٍ التحميل…</div>
      ) : list.length === 0 ? (
        <div className="p-10 text-center space-y-3">
          <span className="mx-auto w-14 h-14 rounded-2xl bg-[#00736F]/10 text-[#00736F] grid place-items-center"><Megaphone className="w-6 h-6" aria-hidden="true" /></span>
          <p className="font-black text-slate-800">لا توجد إعلانات بعد</p>
          <p className="text-sm text-slate-500">ابدأ بإضافة أول إعلان ترويجي لجهتكم.</p>
          <button type="button" onClick={onAdd} className="h-10 px-5 rounded-xl bg-[#00736F] text-white text-sm font-black cursor-pointer">إضافة إعلان</button>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100">
          {list.map((a) => {
            const st = STATUS[a.status] ?? { tone: "muted" as const, label: a.status, icon: Clock3 };
            const photo = eventPhotos(a)[0];
            const disc = a.discount_percentage ?? a.proposed_discount ?? 0;
            return (
              <li key={a.event_id} className="p-4 flex gap-4 items-start">
                <div className="w-24 h-20 sm:w-32 sm:h-24 rounded-2xl overflow-hidden bg-slate-100 shrink-0">
                  {photo ? <img src={photo} alt="" className="w-full h-full object-cover" loading="lazy" /> : <div className="w-full h-full grid place-items-center text-slate-400"><Megaphone className="w-6 h-6" /></div>}
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-black text-slate-900">{a.title}</h4>
                    <Badge tone={st.tone}><st.icon className="w-3.5 h-3.5 inline -mt-0.5 me-1" aria-hidden="true" />{st.label}</Badge>
                    {disc > 0 && <Badge tone="clay">خصم {disc}%</Badge>}
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                    {a.event_type && <span>{a.event_type}</span>}
                    {a.city && <span>{a.city}</span>}
                    <span className="inline-flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />{eventDates(a)}</span>
                  </div>
                  {a.status === "مرفوض" && a.rejection_reason && (
                    <p className="text-xs bg-red-50 text-red-700 border border-red-100 rounded-xl px-3 py-2"><b>سبب الرفض:</b> {a.rejection_reason}</p>
                  )}
                  {a.status === "بانتظار المراجعة" && <p className="text-xs text-amber-700">تراجعه إدارة دلّني، وتظهر النتيجة هنا.</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </SectionCard>
  );
}
