import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BusFront, CarFront, Check, Luggage, Map as MapIcon, Megaphone, Upload, X } from "lucide-react";
import heroImg from "@/assets/hero-leptis.jpg";
import destSabratah from "@/assets/dest-sabratah.png";
import destCyrene from "@/assets/dest-cyrene.jpg";
import destGhadames from "@/assets/dest-ghadames.jpg";
import destUbari from "@/assets/dest-ubari.jpg";
import destAcacus from "@/assets/dest-acacus.jpg";
import destTripoli from "@/assets/dest-tripoli.jpg";
import { BackHome } from "@/components/BackHome";
import { Logo } from "@/components/Logo";
import { useLanguage } from "@/lib/i18n";
import { MapPin } from "lucide-react";
import { apiLogin, apiResubmitGuide, laravelRequest } from "@/lib/api";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";

import { AppIcon } from "@/components/AppIcon";
export const Route = createFileRoute("/auth/login")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول | دَلِّني" },
      { name: "description", content: "سجّل دخولك إلى منصة دَلِّني لخدمات السياحة والسفر في ليبيا." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

type Role = "tourist" | "admin" | "guide" | "transport" | "driver" | "advertiser";

// Photos beside the login and signup forms; they change by themselves
const LANDMARK_SLIDES = [
  { img: "/assets/libya/sabratha-theatre.jpg", titleAr: "مسرح صبراتة الروماني على ساحل المتوسط", locationAr: "صبراتة" },
  { img: "/assets/libya/leptis-severus-arch.jpg", titleAr: "قوس سيبتيموس سيفيروس — لبدة الكبرى", locationAr: "الخمس" },
  { img: "/assets/libya/ubari-palm-lake.jpg", titleAr: "بحيرات أوباري — واحة وسط الرمال", locationAr: "أوباري" },
  { img: "/assets/libya/ghadames-mosque.jpg", titleAr: "غدامس — لؤلؤة الصحراء", locationAr: "غدامس" },
  { img: "/assets/libya/acacus-pillar.jpg", titleAr: "جبال أكاكوس وتكويناتها الصخرية", locationAr: "غات" },
  { img: "/assets/libya/sabratha-turquoise-sea.jpg", titleAr: "الساحل الليبي الفيروزي", locationAr: "صبراتة" },
];

function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState<Role>("tourist");
  // «?role=advertiser&next=add-ad»: opened from "add a promotional ad"; preselect the advertiser card
  const [next, setNext] = useState<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    if (q.get("role") === "advertiser") setRole("advertiser");
    setNext(q.get("next"));
  }, []);
  const [showPass, setShowPass] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [slideIdx, setSlideIdx] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSlideIdx((prev) => (prev + 1) % LANDMARK_SLIDES.length), 5000);
    return () => clearInterval(timer);
  }, []);
  const { dir } = useLanguage();

  const [errorMsg, setErrorMsg] = useState("");
  // A rejected guide can send a corrected licence document from here (the application goes back to review)
  const [canResubmit, setCanResubmit] = useState(false);
  const [resubmitFile, setResubmitFile] = useState<{ name: string; data: string } | null>(null);
  const [resubmitExpiry, setResubmitExpiry] = useState("");
  const [resubmitMsg, setResubmitMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [resubmitting, setResubmitting] = useState(false);
  // Forgotten password: the request goes to the Delni administration, which checks the owner's identity and sets a temporary password
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotStep, setForgotStep] = useState<"email" | "code">("email");
  const [forgotCode, setForgotCode] = useState("");
  const [forgotPass, setForgotPass] = useState("");
  const [forgotPass2, setForgotPass2] = useState("");
  const [forgotMsg, setForgotMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [forgotSending, setForgotSending] = useState(false);
  const tomorrow = new Date(Date.now() + 86400000).toLocaleDateString("en-CA");

  const handleResubmit = async () => {
    if (!resubmitFile) return setResubmitMsg({ ok: false, text: "يرجى إرفاق وثيقة الترخيص الجديدة." });
    if (!resubmitExpiry || resubmitExpiry < tomorrow) return setResubmitMsg({ ok: false, text: "تاريخ انتهاء الترخيص يجب أن يكون تاريخاً قادماً." });
    setResubmitting(true);
    const res = await apiResubmitGuide({ login: email, password, digital_certificate_file: resubmitFile.data,
      license_expiry_date: resubmitExpiry });
    setResubmitting(false);
    if (!res.success) return setResubmitMsg({ ok: false, text: res.error || "تعذر إرسال الطلب" });
    setCanResubmit(false);
    setErrorMsg("");
    setResubmitMsg({ ok: true, text: res.data || "تم إرسال طلبك من جديد وهو قيد المراجعة." });
  };


  const currentSlide = LANDMARK_SLIDES[slideIdx];

  const roles = [
    { id: "tourist" as const, label: "سائح", desc: "تصفح واحجز رحلاتك", icon: Luggage },
    { id: "guide" as const, label: "مرشد سياحي", desc: "أدر جولاتك ومواعيدك", icon: MapIcon },
    { id: "transport" as const, label: "شركة نقل", desc: "أدر أسطولك وسائقيك", icon: BusFront },
    { id: "driver" as const, label: "سائق", desc: "استقبل رحلاتك المسندة", icon: CarFront },
    // Organisers that only send promotional ads (reviewed by the admin before tourists see them)
    { id: "advertiser" as const, label: "شريك إعلاني", desc: "انشر عروضك وفعالياتك الترويجية للسياح", icon: Megaphone, wide: true },
  ];

  const handleRoleSelect = (rId: Role) => {
    setRole(rId);
    setErrorMsg("");
    setEmail("");
    setPassword("");
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setCanResubmit(false);
    setResubmitMsg(null);

    // Every account type, the admin included, is verified by the server with its email and password
    // Connect to live Laravel API
    try {
      const res = await apiLogin({ role, login: email, password });
      if (res && res.status === "success" && res.token) {
        // the server answers with the account's real type (the administration's email signs in as admin)
        const signedAs = (res.role as Role) || role;
        // replace: the login form is not kept in the history, so Back from the dashboard does not reopen it
        if (signedAs === "admin") {
          navigate({ to: "/dashboard/admin", replace: true });
        } else if (signedAs === "guide") {
          navigate({ to: "/dashboard/guide", replace: true });
        } else if (signedAs === "transport") {
          navigate({ to: "/dashboard/transport", replace: true });
        } else if (signedAs === "driver") {
          navigate({ to: "/dashboard/driver", replace: true });
        } else if (signedAs === "advertiser") {
          navigate({ href: next === "add-ad" ? "/dashboard/advertiser?add=1" : "/dashboard/advertiser", replace: true });
        } else if (signedAs === "tourist") {
          // Open Home page directly for tourists
          navigate({ to: "/", replace: true });
        } else {
          navigate({ to: "/", replace: true });
        }
        return;
      } else {
        setErrorMsg(res?.message || "بيانات تسجيل الدخول غير صحيحة، يرجى التأكد من صحة البريد وكلمة المرور");
        setCanResubmit(Boolean(res?.can_resubmit));
        return;
      }
    } catch {
      setErrorMsg("تعذر الاتصال بخادم المنصة. يرجى التأكد من تشغيل الخادم والمحاولة مجدداً.");
      return;
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden grid lg:grid-cols-2 bg-[#FAF7F2]" dir={dir}>
      {/* Visual side - Crisp Landmark Slideshow without blur */}
      <div className="relative hidden lg:block overflow-hidden h-screen">
        {LANDMARK_SLIDES.map((slide, idx) => (
          <div
            key={idx}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              idx === slideIdx ? "opacity-100 z-0" : "opacity-0 pointer-events-none"
            }`}
          >
            <img loading="lazy" decoding="async"
              src={slide.img}
              alt={slide.titleAr}
              className="w-full h-full object-cover"
            />
          </div>
        ))}

        {/* Crisp Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/90 via-[#0B4F57]/40 to-transparent z-1" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#D96B27]/20 via-transparent to-transparent z-1" />

        <div className="relative z-10 h-full flex flex-col justify-between p-10 xl:p-12 text-white">
          {/* The logo, then the place shown in the photo right under it (never covered by the logo) */}
          <div className="flex flex-col items-start gap-4">
            <Link to="/" className="w-fit" aria-label="الصفحة الرئيسية">
              <Logo size="lg" showText={false} />
            </Link>
            <span
              key={currentSlide.titleAr}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-black/30 backdrop-blur-sm border border-white/30 text-xs font-bold text-white shadow-sm animate-in fade-in slide-in-from-top-1 duration-500"
            >
              <MapPin className="w-4 h-4 text-[#D96B27]" />
              <span>{currentSlide.titleAr}</span>
            </span>
          </div>

          <div className="max-w-lg space-y-4">
            <div className="inline-block px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-[#D96B27] to-[#0B4F57] text-white text-xs font-black tracking-wide shadow-md">
              بوابة السياحة الذكية
            </div>
            <h2 className="text-3xl xl:text-4xl font-black leading-tight text-white drop-shadow-md">
              اكتشف روعة ليبيا بكل أمان وموثوقية
            </h2>
            <p className="text-white/95 text-sm xl:text-base leading-relaxed drop-shadow-sm font-medium">
              انضم إلى مجتمع دَلِّني — منصتك الشاملة لحجز الرحلات، الفنادق، النقل السياحي وخدمات المرشدين المعتمدين.
            </p>
            <div className="flex items-center gap-2 pt-1">
              {LANDMARK_SLIDES.map((slide, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSlideIdx(i)}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${i === slideIdx ? "w-8 bg-[#D96B27]" : "w-2 bg-white/40 hover:bg-white/70"}`}
                  title={slide.titleAr}
                  aria-label={`صورة ${i + 1}`}
                />
              ))}
            </div>



          </div>
        </div>
      </div>

      {/* Form side - All Text Right-Aligned & Icon-Only Logo */}
      <div className="flex items-start justify-center px-6 pt-6 pb-10 md:px-10 lg:px-12 lg:pt-10 min-h-screen lg:h-screen lg:min-h-0 bg-[#FAF7F2] overflow-y-auto">
        <div className="w-full max-w-lg text-right">
          {/* Back arrow only: the logo is on the photo side */}
          <div className="flex items-center justify-end mb-4">
            <BackHome />
          </div>

          {/* Right-aligned Headings */}
          <div className="mb-6 text-right">
            <h1 className="text-3xl sm:text-4xl font-black text-[#0F172A] flex items-center justify-start gap-2 tracking-tight">
              <span>أهلاً بعودتك</span>
            </h1>
            <p className="text-[#718096] text-xs sm:text-sm font-semibold mt-2 text-right">
              اختر نوع حسابك وسجّل دخولك للمتابعة.
            </p>
          </div>

          {/* Role Selector Cards */}
          {/* Two balanced columns; the chosen account type has a teal frame and a check mark */}
          <div className="grid grid-cols-2 gap-3 mb-6" role="radiogroup" aria-label="نوع الحساب">
            {roles.map((r) => {
              const isSelected = role === r.id;
              const RoleIcon = r.icon;
              return (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => handleRoleSelect(r.id)}
                  className={`relative p-3.5 rounded-2xl text-right cursor-pointer flex items-center gap-3 border transition-[border-color,background-color,box-shadow] duration-200 ${"wide" in r && r.wide ? "col-span-2" : ""} ${
                    isSelected
                      ? "border-[#00736F] bg-[#00736F]/[0.06] shadow-[0_0_0_3px_rgba(0,115,111,0.12)]"
                      : "border-[#E2E8F0] bg-white hover:border-[#00736F]/40"
                  }`}
                >
                  <span
                    className={`w-11 h-11 shrink-0 rounded-xl grid place-items-center transition-colors duration-200 ${
                      isSelected ? "bg-[#00736F] text-white" : "bg-[#00736F]/10 text-[#00736F]"
                    }`}
                  >
                    <RoleIcon className="w-5 h-5" strokeWidth={1.9} aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-black text-sm text-[#0F172A]">{r.label}</span>
                    <span className="block text-xs text-[#64748B] font-semibold mt-0.5 leading-snug">{r.desc}</span>
                  </span>
                  {isSelected && (
                    <span className="absolute top-2 end-2 w-5 h-5 rounded-full bg-[#00736F] text-white grid place-items-center">
                      <Check className="w-3 h-3" strokeWidth={3} aria-hidden />
                    </span>
                  )}
                </button>
              );
            })}
          </div>


          {/* Transport Info Notice */}
          {role === "transport" && (
            <div className="mb-4 p-3.5 rounded-2xl bg-teal-50 border border-teal-200 text-teal-900 text-xs font-bold leading-relaxed shadow-2xs text-right">
              <div className="flex items-center gap-1.5 font-black text-teal-950 mb-1">
                <span><AppIcon name="bus" /></span>
                <span>دخول شركات النقل السياحي المعتمدة:</span>
              </div>
              <div>يرجى إدخال البريد الإلكتروني وكلمة المرور المسجلين لشركتكم.</div>
            </div>
          )}

          {/* Driver Info Notice */}
          {role === "driver" && (
            <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold leading-relaxed shadow-2xs text-right">
              <div className="flex items-center gap-1.5 font-black text-emerald-950 mb-1">
                <span><AppIcon name="car" /></span>
                <span>دخول السائقين المعتمدين:</span>
              </div>
              <div>يرجى إدخال البريد الإلكتروني وكلمة المرور المسجلين لدى شركة النقل.</div>
            </div>
          )}

          {/* Advertiser notice: a new partner registers from here */}
          {role === "advertiser" && (
            <div className="mb-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold leading-relaxed text-right">
              <div className="flex items-center gap-1.5 font-black text-amber-950 mb-1">
                <Megaphone className="w-4 h-4 text-[#D96B27]" aria-hidden="true" />
                <span>دخول الشركاء الإعلانيين:</span>
              </div>
              <div>
                سجّل الدخول ببريد جهتك لإضافة إعلاناتك الترويجية ومتابعة حالة مراجعتها. ليس لديك حساب؟{" "}
                <Link to="/auth/signup" search={{ role: "advertiser" } as any} className="text-[#D96B27] font-black underline underline-offset-2">أنشئ حساب شريك إعلاني</Link>
              </div>
            </div>
          )}

          {/* Error Message Notice */}
          {errorMsg && (
            <div className="mb-4 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold leading-relaxed text-right animate-shake">
              {errorMsg}
            </div>
          )}

          {resubmitMsg && (
            <div className={`mb-4 p-3.5 rounded-2xl border text-xs font-bold leading-relaxed text-right ${resubmitMsg.ok ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-700"}`}>
              {resubmitMsg.text}
            </div>
          )}

          {canResubmit && (
            <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3 text-right">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-black text-amber-900">إعادة تقديم طلب الاعتماد</div>
                {/* The guide may not want to send a new document now */}
                <button
                  type="button"
                  aria-label="إغلاق"
                  title="إغلاق"
                  onClick={() => { setCanResubmit(false); setResubmitFile(null); setResubmitExpiry(""); setResubmitMsg(null); }}
                  className="w-7 h-7 rounded-full grid place-items-center text-amber-900/70 hover:bg-amber-100 hover:text-amber-900 cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <span className="text-xs font-bold text-[#0F172A] mb-1 block">وثيقة الترخيص الجديدة (صورة أو PDF) *</span>
                <label className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-amber-300 bg-white hover:border-[#0B4F57] hover:bg-[#0B4F57]/[0.03] cursor-pointer transition focus-within:ring-2 focus-within:ring-[#0B4F57]/30">
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      fileToCompressedDataUrl(file).then((data) => setResubmitFile({ name: file.name, data }));
                    }}
                  />
                  <span className="w-10 h-10 shrink-0 rounded-xl bg-[#0B4F57] text-white grid place-items-center">
                    <Upload className="w-5 h-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-black text-[#0B4F57]">{resubmitFile ? "تغيير الوثيقة" : "اضغط لرفع الوثيقة"}</span>
                    <span className="block text-[11px] text-slate-500 truncate" dir={resubmitFile ? "ltr" : undefined}>
                      {resubmitFile ? `✓ ${resubmitFile.name}` : "صورة (JPG / PNG) أو ملف PDF"}
                    </span>
                  </span>
                </label>
              </div>
              <div>
                <label className="text-xs font-bold text-[#0F172A] mb-1 block">تاريخ انتهاء الترخيص *</label>
                <input
                  type="date"
                  min={tomorrow}
                  value={resubmitExpiry}
                  onChange={(e) => setResubmitExpiry(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E8E2D6] bg-white text-xs font-semibold text-right"
                />
              </div>
              <button
                type="button"
                disabled={resubmitting}
                onClick={handleResubmit}
                className="w-full h-10 rounded-xl bg-[#0B4F57] hover:bg-[#13445C] text-white font-black text-xs disabled:opacity-60 cursor-pointer"
              >
                {resubmitting ? "جاري الإرسال..." : "إرسال الطلب للمراجعة من جديد"}
              </button>
            </div>
          )}

          {/* Form Controls - Right Aligned */}
          <form className="space-y-4 text-right" onSubmit={handleLoginSubmit}>
            <div>
              <label className="text-xs sm:text-sm font-bold text-[#0F172A] mb-1.5 block text-right">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@gmail.com"
                required
                className="w-full h-13 sm:h-14 px-5 rounded-2xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0F172A] placeholder:text-[#A0AEC0] outline-none focus:border-[#0B4F57] focus:ring-2 focus:ring-[#0B4F57]/15 transition shadow-2xs text-right"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs sm:text-sm font-bold text-[#0F172A]">كلمة المرور</label>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    setForgotEmail(email);
                    setForgotMsg(null);
                    setForgotStep("email");
                    setForgotOpen(true);
                  }}
                  className="text-xs sm:text-sm font-bold text-[#0B4F57] hover:underline"
                >
                  نسيت كلمة المرور؟
                </a>
              </div>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full h-13 sm:h-14 px-5 pl-20 rounded-2xl border border-[#E2E8F0] bg-white text-sm font-semibold text-[#0F172A] placeholder:text-[#A0AEC0] outline-none focus:border-[#0B4F57] focus:ring-2 focus:ring-[#0B4F57]/15 transition shadow-2xs text-right"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-xs sm:text-sm font-bold text-[#0B4F57] hover:underline transition cursor-pointer py-1"
                >
                  {showPass ? "إخفاء" : "إظهار"}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-start gap-2.5 pt-1">
              <label className="flex items-center gap-2.5 cursor-pointer select-none text-xs sm:text-sm text-[#718096] font-semibold">
                <input
                  type="checkbox"
                  defaultChecked
                  className="w-5 h-5 rounded-md border-2 border-[#CBD5E0] accent-[#0B4F57] cursor-pointer"
                />
                <span>تذكرني على هذا الجهاز</span>
              </label>
            </div>

            <button
              type="submit"
              className="w-full h-13 sm:h-14 rounded-2xl bg-[#0B4F57] hover:bg-[#13445C] text-white font-black text-base sm:text-lg shadow-md hover:shadow-lg hover:-translate-y-0.5 transition flex items-center justify-center mt-2 cursor-pointer border-none"
            >
              تسجيل الدخول
            </button>
          </form>

          {forgotOpen && (
            <div className="mt-5 rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-right space-y-3">
              <p className="text-sm font-black text-[#0F172A]">استعادة كلمة المرور</p>
              {role === "admin" ? (
                <p className="text-xs text-[#4A5568] leading-6">حساب الإدارة لا يُستعاد من هنا؛ يتواصل المسؤول مع فريق تطوير المنصة.</p>
              ) : forgotMsg?.ok && forgotStep === "email" ? null : (
                <>
                  <p className="text-xs text-[#4A5568] leading-6">
                    {forgotStep === "email"
                      ? "اكتب البريد المسجل في حسابك، فيصلك عليه رمز من 6 أرقام صالح لمدة 10 دقائق."
                      : `أرسلنا رمزًا إلى ${forgotEmail.trim()}. اكتبه مع كلمة المرور الجديدة (8 خانات على الأقل).`}
                  </p>
                  {forgotStep === "email" ? (
                    <input type="email" value={forgotEmail} onChange={(e) => setForgotEmail(e.target.value)} placeholder="البريد الإلكتروني المسجل" dir="ltr"
                      className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-white text-sm outline-none focus:border-[#0B4F57] text-right" />
                  ) : (
                    <>
                      <input inputMode="numeric" maxLength={6} value={forgotCode} onChange={(e) => setForgotCode(e.target.value.replace(/\D/g, ""))} placeholder="رمز التحقق (6 أرقام)" dir="ltr"
                        className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-white text-lg tracking-[0.4em] font-black outline-none focus:border-[#0B4F57] text-center" />
                      <input type="password" value={forgotPass} onChange={(e) => setForgotPass(e.target.value)} placeholder="كلمة المرور الجديدة"
                        className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-white text-sm outline-none focus:border-[#0B4F57] text-right" />
                      <input type="password" value={forgotPass2} onChange={(e) => setForgotPass2(e.target.value)} placeholder="تأكيد كلمة المرور الجديدة"
                        className="w-full h-11 px-4 rounded-xl border border-[#E2E8F0] bg-white text-sm outline-none focus:border-[#0B4F57] text-right" />
                    </>
                  )}
                  {forgotMsg && <p className={`text-xs font-bold ${forgotMsg.ok ? "text-emerald-700" : "text-red-600"}`}>{forgotMsg.text}</p>}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={forgotSending}
                      onClick={async () => {
                        const mail = forgotEmail.trim();
                        if (!/^\S+@\S+\.\S+$/.test(mail)) return setForgotMsg({ ok: false, text: "يرجى إدخال البريد الإلكتروني المسجل في حسابك." });
                        if (forgotStep === "email") {
                          setForgotSending(true);
                          const res = await laravelRequest("POST", "/auth/forgot-password", { role, email: mail });
                          setForgotSending(false);
                          if (!res.ok) return setForgotMsg({ ok: false, text: res.error || "تعذر إرسال الرمز، حاول مرة أخرى." });
                          setForgotMsg({ ok: true, text: res.body?.message || "أرسلنا الرمز إلى بريدك." });
                          setForgotCode(""); setForgotPass(""); setForgotPass2("");
                          return setForgotStep("code");
                        }
                        if (!/^\d{6}$/.test(forgotCode)) return setForgotMsg({ ok: false, text: "رمز التحقق يتكون من 6 أرقام." });
                        if (forgotPass.length < 8) return setForgotMsg({ ok: false, text: "كلمة المرور الجديدة يجب ألا تقل عن 8 خانات." });
                        if (forgotPass !== forgotPass2) return setForgotMsg({ ok: false, text: "كلمتا المرور غير متطابقتين." });
                        setForgotSending(true);
                        const res = await laravelRequest("POST", "/auth/reset-password", {
                          role, email: mail, code: forgotCode, password: forgotPass, password_confirmation: forgotPass2,
                        });
                        setForgotSending(false);
                        if (!res.ok) return setForgotMsg({ ok: false, text: res.error || "تعذر تغيير كلمة المرور." });
                        setForgotOpen(false);
                        setEmail(mail);
                        setPassword("");
                        setErrorMsg("");
                        alert("تم تغيير كلمة المرور بنجاح، يمكنك الآن تسجيل الدخول بها.");
                      }}
                      className="flex-1 h-11 rounded-xl bg-[#0B4F57] text-white text-sm font-bold disabled:opacity-50 border-none cursor-pointer"
                    >
                      {forgotSending ? "جارٍ الإرسال..." : forgotStep === "email" ? "إرسال الرمز إلى بريدي" : "تغيير كلمة المرور"}
                    </button>
                    {forgotStep === "code" && (
                      <button type="button" onClick={() => { setForgotStep("email"); setForgotMsg(null); }}
                        className="h-11 px-3 rounded-xl bg-white border border-[#E2E8F0] text-xs font-bold text-[#0B4F57] cursor-pointer">
                        إعادة إرسال الرمز
                      </button>
                    )}
                    <button type="button" onClick={() => setForgotOpen(false)}
                      className="h-11 px-4 rounded-xl bg-white border border-[#E2E8F0] text-sm font-bold text-[#4A5568] cursor-pointer">
                      إلغاء
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Right-aligned Signup Footer */}
          <div className="mt-6 text-right text-xs sm:text-sm text-[#718096] font-medium">
            ليس لديك حساب؟{" "}
            <Link to="/auth/signup" className="text-[#0B4F57] font-black hover:underline mr-1">
              أنشئ حساباً جديداً
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
