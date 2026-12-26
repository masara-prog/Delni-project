import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BadgePercent, Check, Megaphone, PhoneCall, ShieldCheck, Ticket, Users } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { EventForm } from "@/components/EventForm";
import { platformNotify } from "@/components/PlatformAlert";
import { getStoredSession } from "@/lib/api";
import { AdRequestModal, ADD_AD_URL } from "@/components/AdRequestGate";

export const Route = createFileRoute("/events/request")({
  head: () => ({
    meta: [
      { title: "اطلب عرض فعاليتك | منصة دلّني" },
      { name: "description", content: "أرسل بيانات معرضك أو مهرجانك أو حفلك لتعرضه منصة دلّني وتبيع تذاكره." },
    ],
  }),
  component: EventRequestPage,
});

function EventRequestPage() {
  const [done, setDone] = useState<{ message: string; phone: string } | null>(null);
  // Only a signed-in advertiser (شريك إعلاني) sends ads; the organiser data come from the account.
  // Read after mounting (the server render has no session).
  const [advertiser, setAdvertiser] = useState<{ organizer_name: string; contact_phone: string } | null | undefined>(undefined);
  const navigate = useNavigate();
  const [gate, setGate] = useState(false);
  useEffect(() => {
    // Ads are added from the advertiser's dashboard now; this old address leads there
    const s = getStoredSession();
    if (s.token && s.role === "advertiser") {
      navigate({ href: ADD_AD_URL, replace: true });
      return;
    }
    setAdvertiser(null);
    setGate(true);
  }, [navigate]);

  if (done) {
    return (
      <div className="min-h-screen bg-[#F6F4EF]" dir="rtl">
        <Header active="events" />
        <main className="max-w-xl mx-auto px-4 pt-32 pb-20">
          <div className="bg-white rounded-[32px] p-8 sm:p-10 text-center space-y-4" role="status">
            <span className="mx-auto w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 grid place-items-center"><Check className="w-8 h-8" aria-hidden="true" /></span>
            <h1 className="text-2xl font-black text-[#0F172A]">وصل طلبكم</h1>
            <p className="text-slate-600 leading-relaxed">{done.message}</p>
            <ol className="text-start text-sm space-y-2 bg-[#F6F4EF] rounded-2xl p-4">
              <li className="flex gap-2"><PhoneCall className="w-4 h-4 text-[#00736F] shrink-0 mt-0.5" aria-hidden="true" />نتصل بكم على {done.phone} لتأكيد التفاصيل.</li>
              <li className="flex gap-2"><ShieldCheck className="w-4 h-4 text-[#00736F] shrink-0 mt-0.5" aria-hidden="true" />بعد الموافقة تُنشر الفعالية، ونرسل لكم رابط تأكيد دخول الزوار.</li>
            </ol>
            <div className="flex justify-center gap-2 pt-2">
              <Link to="/" className="h-11 px-5 rounded-full bg-[#F4F6F8] font-black text-sm inline-flex items-center">الصفحة الرئيسية</Link>
              <Link to="/events" className="h-11 px-5 rounded-full bg-[#00736F] text-white font-black text-sm inline-flex items-center">الفعاليات</Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F4EF]" dir="rtl">
      <Header active="events" />

      <div className="relative overflow-hidden bg-[#0B1424] text-white">
        <img loading="lazy" decoding="async" src="/assets/dest-leptis-theater.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(217,107,39,0.5),transparent_55%)]" />
        <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-32 pb-20">
          <span className="inline-flex items-center gap-2 text-xs font-black bg-white/10 px-3 py-1.5 rounded-full"><Megaphone className="w-4 h-4" aria-hidden="true" />للجهات المنظِّمة</span>
          <h1 className="mt-4 text-3xl sm:text-5xl font-black leading-tight">اعرض فعاليتك أمام زوار ليبيا</h1>
          <p className="mt-3 text-white/75 leading-relaxed max-w-2xl">معرض، مهرجان، حفل، متحف أو حديقة: أرسل البيانات وتراجعها إدارة دلّني. لا رسوم؛ وإن بعتم التذاكر عبرنا فالمقابل خصم تقدّمونه لرواد المنصة، والفعاليات المجانية تُعرض بلا خصم.</p>
          <div className="mt-6 flex flex-wrap gap-2 text-sm">
            {[{ i: Users, t: "زوار من داخل ليبيا وخارجها" }, { i: Ticket, t: "بيع التذاكر برمز إلكتروني" }, { i: BadgePercent, t: "بدون رسوم" }].map((b) => (
              <span key={b.t} className="inline-flex items-center gap-2 bg-white/10 rounded-full px-3.5 py-2 font-bold"><b.i className="w-4 h-4 text-amber-300" aria-hidden="true" />{b.t}</span>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 -mt-10 pb-16 relative">
        {advertiser === undefined ? (
          <div className="bg-white rounded-[32px] p-10 text-center text-slate-500">جارٍ التحميل…</div>
        ) : advertiser === null ? (
          <div className="bg-white rounded-[32px] p-8 sm:p-10 text-center space-y-4 max-w-2xl mx-auto shadow-sm">
            <span className="mx-auto w-16 h-16 rounded-2xl bg-[#D96B27]/10 text-[#D96B27] grid place-items-center"><Megaphone className="w-8 h-8" aria-hidden="true" /></span>
            <h2 className="text-2xl font-black text-[#0F172A]">الإعلانات الترويجية لشركاء دلّني</h2>
            <p className="text-slate-600 leading-relaxed">لإضافة إعلان ترويجي أنشئ حساب «شريك إعلاني» مرة واحدة ببيانات جهتكم، ثم أضف إعلاناتكم وتابع حالة مراجعتها من لوحتكم.</p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link to="/auth/signup" search={{ role: "advertiser", next: "add-ad" } as any} className="h-11 px-6 rounded-full bg-[#00736F] text-white font-black text-sm inline-flex items-center">إنشاء حساب شريك إعلاني</Link>
              <Link to="/auth/login" search={{ role: "advertiser", next: "add-ad" } as any} className="h-11 px-6 rounded-full bg-[#F4F6F8] font-black text-sm inline-flex items-center">لدي حساب، تسجيل الدخول</Link>
            </div>
          </div>
        ) : (
        <EventForm
          advertiser={advertiser}
          onDone={(message, phone) => {
            setDone({ message, phone });
            platformNotify(message || "تم إرسال طلبك بنجاح.");
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
        )}
      </main>
      <AdRequestModal open={gate} onClose={() => setGate(false)} />
      <Footer />
    </div>
  );
}
