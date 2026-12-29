import { BackClose } from "@/components/BackClose";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "@tanstack/react-router";
import { BadgePercent, CheckCircle2, LogIn, Megaphone, ShieldCheck, Sparkles, Ticket, UserPlus, X } from "lucide-react";
import { getStoredSession } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

/** Where the advertiser lands to write a new ad. */
export const ADD_AD_URL = "/dashboard/advertiser?add=1";

const ROLE_AR: Record<string, string> = { tourist: "سائح", guide: "مرشد سياحي", transport: "شركة نقل", driver: "سائق", admin: "الإدارة" };
const ROLE_EN: Record<string, string> = { tourist: "tourist", guide: "tour guide", transport: "transport company", driver: "driver", admin: "admin" };

/**
 * The window shown when someone who is not a signed-in advertiser asks to add a promotional ad.
 * A visitor is invited to sign in or to create an advertiser account; someone signed in with
 * another account is told that ads belong to advertiser accounts.
 */
export function AdRequestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const navigate = useNavigate();
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const s = getStoredSession();
    setRole(s.token ? String(s.role || "") : null);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  const signedOther = !!role && role !== "advertiser";
  const go = (href: string) => {
    onClose();
    navigate({ href });
  };
  const steps = isAr
    ? [
        { i: Megaphone, t: "أضف إعلانك من لوحتك", d: "معرض، مهرجان، حفل أو عرض خاص" },
        { i: ShieldCheck, t: "تراجعه إدارة دلّني", d: "ويصلك إشعار بالقبول أو الملاحظات" },
        { i: Ticket, t: "يُنشر للسياح", d: "في المنصة والتطبيق، مع بيع التذاكر" },
      ]
    : [
        { i: Megaphone, t: "Add your ad from your dashboard", d: "Exhibition, festival, concert or special offer" },
        { i: ShieldCheck, t: "Delni reviews it", d: "You are notified when it is approved" },
        { i: Ticket, t: "It goes live", d: "On the platform and the app, with tickets" },
      ];

  return createPortal(
    <div className="fixed inset-0 z-[140] grid place-items-center p-4" dir={isAr ? "rtl" : "ltr"} role="dialog" aria-modal="true" aria-labelledby="ad-gate-title">
      <BackClose onClose={onClose} />
      <button type="button" aria-label={isAr ? "إغلاق" : "Close"} onClick={onClose} className="absolute inset-0 bg-[#0B1424]/60 backdrop-blur-sm cursor-default" style={{ animation: "dw-rise .25s ease-out both" }} />
      <div className="relative w-full max-w-[440px] max-h-[calc(100dvh-2rem)] overflow-y-auto no-scrollbar rounded-[32px] bg-white shadow-[0_40px_80px_-30px_rgba(11,20,36,0.7)]" style={{ animation: "dw-pop .45s cubic-bezier(.2,.9,.3,1.2) both" }}>
        {/* Header with a Libyan photo and the megaphone */}
        <div className="relative z-10 h-36 bg-[#0B1424]">
          <div className="absolute inset-0 overflow-hidden">
            <img loading="lazy" decoding="async" src="/assets/libya/sabratha-theatre.jpg" alt="" className="absolute inset-0 w-full h-full object-cover opacity-55 ev-kenburns" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1424] via-[#0B1424]/40 to-transparent" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,rgba(217,107,39,0.55),transparent_60%)]" />
          </div>
          <button type="button" onClick={onClose} aria-label={isAr ? "إغلاق" : "Close"} className="absolute top-3 end-3 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur text-white grid place-items-center cursor-pointer transition-colors">
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
          <div className="absolute -bottom-0 inset-x-0 flex justify-center translate-y-1/2">
            <span className="relative w-20 h-20">
              <span className="absolute inset-0 rounded-full bg-[#D96B27]/40" style={{ animation: "dw-ping 1.8s ease-out infinite" }} />
              <span className="absolute inset-0 rounded-full bg-[#D96B27]/25" style={{ animation: "dw-ping 1.8s ease-out .6s infinite" }} />
              <span className="ev-float relative w-20 h-20 rounded-full bg-gradient-to-br from-[#F08A4B] to-[#C45C1C] text-white grid place-items-center ring-4 ring-white shadow-lg">
                <Megaphone className="w-9 h-9" aria-hidden="true" />
              </span>
              <Sparkles className="absolute -top-1 -end-2 w-5 h-5 text-amber-300" style={{ animation: "dw-twinkle 2s ease-in-out infinite" }} aria-hidden="true" />
            </span>
          </div>
        </div>

        <div className="px-6 sm:px-7 pt-14 pb-6 text-center">
          {signedOther && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-black text-[#0B4F57] bg-[#00736F]/10 px-3 py-1 rounded-full" style={{ animation: "dw-rise .4s ease-out .1s both" }}>
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {isAr ? `أنت مسجّل الآن بحساب ${ROLE_AR[role!] ?? role}` : `You are signed in as a ${ROLE_EN[role!] ?? role}`}
            </span>
          )}
          <h2 id="ad-gate-title" className="mt-3 text-[22px] font-black text-[#0F172A] leading-snug" style={{ animation: "dw-rise .4s ease-out .15s both" }}>
            {signedOther
              ? isAr ? "الإعلانات خاصة بحسابات الشركاء الإعلانيين" : "Ads are for advertiser accounts"
              : isAr ? "اعرض فعاليتك أمام زوار ليبيا" : "Show your event to Libya's visitors"}
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed" style={{ animation: "dw-rise .4s ease-out .2s both" }}>
            {signedOther
              ? isAr ? "لإضافة إعلان ترويجي سجّل الدخول بحساب شريك إعلاني، أو أنشئ حساباً لجهتك في دقيقة." : "To add a promotional ad, sign in with an advertiser account or create one for your organisation."
              : isAr ? "سجّل الدخول بحساب شريك إعلاني، أو أنشئ حساباً لجهتك، ثم أضف إعلانك من لوحتك." : "Sign in with an advertiser account, or create one, then add your ad from your dashboard."}
          </p>

          <ol className="mt-5 space-y-2 text-start">
            {steps.map((s, i) => (
              <li key={s.t} className="group flex items-center gap-3 p-2.5 rounded-2xl bg-[#F6F4EF] hover:bg-[#FFF4EC] transition-colors" style={{ animation: `dw-rise .45s ease-out ${0.28 + i * 0.1}s both` }}>
                <span className="relative w-10 h-10 shrink-0 rounded-xl bg-white text-[#D96B27] grid place-items-center shadow-sm group-hover:scale-110 transition-transform">
                  <s.i className="w-5 h-5" aria-hidden="true" />
                  <span className="absolute -top-1.5 -start-1.5 w-5 h-5 rounded-full bg-[#0B1424] text-white text-[10px] font-black grid place-items-center">{i + 1}</span>
                </span>
                <span className="min-w-0">
                  <span className="block text-[13px] font-black text-[#0F172A]">{s.t}</span>
                  <span className="block text-[12px] text-slate-500">{s.d}</span>
                </span>
              </li>
            ))}
          </ol>

          <p className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-bold text-emerald-700" style={{ animation: "dw-rise .45s ease-out .6s both" }}>
            <BadgePercent className="w-4 h-4" aria-hidden="true" />
            {isAr ? "بدون رسوم: المقابل خصم بسيط لرواد دلّني" : "No fees: only a small discount for Delni users"}
          </p>

          <div className="mt-5 grid gap-2" style={{ animation: "dw-rise .45s ease-out .7s both" }}>
            <button
              type="button"
              onClick={() => go("/auth/login?role=advertiser&next=add-ad")}
              className="press group h-12 rounded-2xl bg-[#D96B27] hover:bg-[#C45C1C] text-white font-black text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-[0_12px_24px_-12px_rgba(217,107,39,0.8)]"
            >
              <LogIn className="w-4 h-4" aria-hidden="true" />
              {isAr ? "تسجيل الدخول بحساب معلن" : "Sign in as an advertiser"}
            </button>
            <button
              type="button"
              onClick={() => go("/auth/signup?role=advertiser&next=add-ad")}
              className="press h-12 rounded-2xl bg-[#0B1424] hover:bg-[#16243b] text-white font-black text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4" aria-hidden="true" />
              {isAr ? "إنشاء حساب شريك إعلاني" : "Create an advertiser account"}
            </button>
            <button type="button" onClick={onClose} className="h-10 text-[13px] font-bold text-slate-500 hover:text-slate-700 cursor-pointer">
              {isAr ? "ليس الآن" : "Not now"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * A button or link that opens the "add an ad" path: a signed-in advertiser goes straight to the
 * add-ad form in their dashboard; anyone else sees the advertiser-account window.
 */
export function AdRequestButton({ className, children, ariaLabel, card }: { className?: string; children: ReactNode; ariaLabel?: string; card?: boolean }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const navigate = useNavigate();
  const click = (e: React.MouseEvent) => {
    e.preventDefault();
    const s = getStoredSession();
    if (s.token && s.role === "advertiser") navigate({ href: ADD_AD_URL });
    else setOpen(true);
  };
  return (
    <>
      <a href={ADD_AD_URL} onClick={click} className={className} aria-label={ariaLabel} data-card={card ? "" : undefined}>
        {children}
      </a>
      <AdRequestModal open={open} onClose={close} />
    </>
  );
}
