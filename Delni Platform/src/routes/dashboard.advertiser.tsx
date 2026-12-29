import { BackClose } from "@/components/BackClose";
import { createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, Clock3, Megaphone, Plus, XCircle, X, BadgePercent, Building2, Phone, Mail, ShieldAlert, LifeBuoy } from "lucide-react";
import { Badge, DashboardShell, SectionCard, StatCard, type NavItem } from "@/components/DashboardShell";
import { EventForm } from "@/components/EventForm";
import { platformNotify } from "@/components/PlatformAlert";
import { apiGetMyEventsWithStatus, getStoredSession } from "@/lib/api";
import { openSupport } from "@/lib/floating";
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
  const [sent, setSent] = useState<string | null>(null);
  const [focusAd, setFocusAd] = useState<string | null>(null);
  const navigate = useNavigate();
  const searchStr = useRouterState({ select: (st) => st.location.searchStr });
  const user = (getStoredSession().user ?? {}) as Record<string, any>;
  const orgName = String(user.organizer_name || "الشريك الإعلاني");
  const phone = String(user.contact_phone || "");

  const [accountStatus, setAccountStatus] = useState("نشط");
  const restricted = accountStatus === "مقيّد";
  const load = () =>
    apiGetMyEventsWithStatus().then(({ ads: list, status }) => {
      setAds(list as MyAd[]);
      setAccountStatus(status);
    });
  useEffect(() => {
    load();
  }, []);
  // Runs on first load and whenever the address changes inside the dashboard (a notification clicked from the bell).
  useEffect(() => {
    const q = new URLSearchParams(searchStr);
    // «?ad=<id>» (a notification) lights up that ad; «?add=1» (the "add an ad" button on the site) opens the form.
    // The address then becomes «?tab=offers», which the dashboard shell turns into the ads section.
    const ad = q.get("ad");
    const add = q.get("add") === "1";
    if (ad) setFocusAd(ad);
    if (add) setAdding(true);
    if (ad || q.get("tab") === "offers") load();
    if (ad || add) navigate({ href: "/dashboard/advertiser?tab=offers", replace: true });
  }, [searchStr]);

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
      onClick={() => (restricted ? platformNotify("حسابك مقيّد حالياً، فلا يمكنك إرسال إعلان جديد. تواصل مع الدعم الفني.", "error") : setAdding(true))}
      aria-disabled={restricted}
      className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl text-white text-sm font-black transition shadow-sm ${restricted ? "bg-slate-400 cursor-not-allowed" : "bg-[#00736F] hover:bg-[#005f5b] cursor-pointer"}`}
    >
      <Plus className="w-4 h-4" aria-hidden="true" /> إضافة إعلان ترويجي
    </button>
  );

  return (
    <DashboardShell role="advertiser" roleLabel="شريك إعلاني" userName={orgName} nav={nav} active={active} onNavigate={setActive}>
      {restricted && (
        <div role="alert" className="mb-5 flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl bg-gradient-to-l from-amber-50 to-white ring-1 ring-amber-200">
          <span className="w-11 h-11 rounded-2xl bg-amber-500 text-white grid place-items-center shrink-0"><ShieldAlert className="w-5 h-5" aria-hidden="true" /></span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-black text-slate-900">حسابك مقيّد من إدارة المنصة</p>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">إعلاناتك مخفية عن السياح الآن ولا يمكنك إرسال إعلان جديد. تواصل مع الدعم الفني لمعرفة السبب ورفع التقييد.</p>
          </div>
          <button type="button" onClick={() => openSupport()} className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer transition active:scale-95">
            <LifeBuoy className="w-4 h-4" aria-hidden="true" /> تواصل مع الدعم
          </button>
        </div>
      )}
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
          <AdsList ads={ads} limit={3} onAdd={() => (restricted ? platformNotify("حسابك مقيّد حالياً، فلا يمكنك إرسال إعلان جديد.", "error") : setAdding(true))} action={<button type="button" onClick={() => setActive("offers")} className="text-xs font-black text-[#00736F] cursor-pointer">عرض الكل</button>} />
        </div>
      )}

      {active === "offers" && <AdsList ads={ads} focus={focusAd} onAdd={() => (restricted ? platformNotify("حسابك مقيّد حالياً، فلا يمكنك إرسال إعلان جديد.", "error") : setAdding(true))} action={addButton} />}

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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl">
          <BackClose onClose={() => setAdding(false)} />
          <div className="w-full max-w-5xl bg-[#F4F6F8] rounded-[28px] overflow-hidden my-4 animate-dialog-in text-right shadow-2xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="إضافة إعلان ترويجي">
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
                setSent(message || "وصل إعلانك إلى إدارة دلّني وهو الآن قيد المراجعة.");
                setActive("offers");
                load();
              }}
            />
          </div>
        </div>
      )}
      {sent && <SentModal message={sent} onClose={() => setSent(null)} />}
    </DashboardShell>
  );
}

function AdsList({ ads, limit, onAdd, action, focus }: { ads: MyAd[] | null; limit?: number; onAdd: () => void; action?: React.ReactNode; focus?: string | null }) {
  const list = limit ? (ads ?? []).slice(0, limit) : ads ?? [];
  useEffect(() => {
    if (!focus || !ads) return;
    document.getElementById(`ad-${focus}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [focus, ads]);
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
              <li key={a.event_id} id={`ad-${a.event_id}`} className={`p-4 flex gap-4 items-start transition-colors duration-700 ${focus === a.event_id ? "bg-amber-50 ring-2 ring-inset ring-[#D96B27]/40 rounded-2xl" : ""}`}>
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

/** Shown after an ad is sent: a short celebration and what happens next. */
function SentModal({ message, onClose }: { message: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center p-4" dir="rtl" role="dialog" aria-modal="true" aria-labelledby="ad-sent-title">
      <BackClose onClose={onClose} />
      <button type="button" aria-label="إغلاق" onClick={onClose} className="absolute inset-0 bg-[#0B1424]/55 backdrop-blur-sm cursor-default" />
      <div className="relative w-full max-w-[380px] bg-white rounded-[32px] p-7 text-center shadow-2xl" style={{ animation: "dw-pop .45s cubic-bezier(.2,.9,.3,1.2) both" }}>
        <span className="relative mx-auto block w-20 h-20">
          <span className="absolute inset-0 rounded-full bg-emerald-400/40" style={{ animation: "dw-ping 1.6s ease-out infinite" }} />
          <span className="relative w-20 h-20 rounded-full bg-gradient-to-br from-emerald-400 to-[#00736F] text-white grid place-items-center shadow-lg">
            <CheckCircle2 className="w-10 h-10" aria-hidden="true" />
          </span>
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <span
              key={k}
              aria-hidden="true"
              className="absolute w-2 h-2 rounded-full"
              style={{
                background: k % 2 ? "#D96B27" : "#F5B841",
                top: `${50 + 58 * Math.sin((k * Math.PI) / 3)}%`,
                left: `${50 + 58 * Math.cos((k * Math.PI) / 3)}%`,
                animation: `dw-twinkle 1.8s ease-in-out ${k * 0.15}s infinite`,
              }}
            />
          ))}
        </span>
        <h3 id="ad-sent-title" className="mt-5 text-xl font-black text-[#0F172A]" style={{ animation: "dw-rise .4s ease-out .15s both" }}>تم إرسال إعلانك</h3>
        <p className="mt-1.5 text-sm text-slate-600 leading-relaxed" style={{ animation: "dw-rise .4s ease-out .2s both" }}>{message}</p>
        <ol className="mt-5 space-y-2 text-start text-[13px]">
          {[
            { i: Clock3, t: "قيد المراجعة الآن", c: "text-amber-600 bg-amber-50" },
            { i: CheckCircle2, t: "يصلك إشعار عند القبول أو إن كانت هناك ملاحظات", c: "text-[#00736F] bg-[#00736F]/10" },
            { i: Megaphone, t: "بعد القبول يظهر للسياح في المنصة والتطبيق", c: "text-[#D96B27] bg-[#FFF4EC]" },
          ].map((r, k) => (
            <li key={r.t} className="flex items-center gap-2.5 p-2 rounded-2xl bg-slate-50" style={{ animation: `dw-rise .4s ease-out ${0.3 + k * 0.1}s both` }}>
              <span className={`w-8 h-8 rounded-xl grid place-items-center shrink-0 ${r.c}`}><r.i className="w-4 h-4" aria-hidden="true" /></span>
              <span className="font-bold text-slate-700">{r.t}</span>
            </li>
          ))}
        </ol>
        <button type="button" onClick={onClose} className="press mt-5 w-full h-12 rounded-2xl bg-[#00736F] hover:bg-[#005f5b] text-white font-black text-sm cursor-pointer transition-colors">
          متابعة إعلاناتي
        </button>
      </div>
    </div>
  );
}
