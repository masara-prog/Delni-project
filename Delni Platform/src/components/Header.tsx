import { platformConfirm } from "@/components/PlatformAlert";
import { Link } from "@tanstack/react-router";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { useLanguage } from "@/lib/i18n";
import { LanguageToggle } from "@/components/LanguageToggle";
import { NotificationBell } from "@/components/NotificationBell";
import { getStoredSession, clearStoredSession } from "@/lib/api";
import {
  Home,
  Plane,
  Compass,
  Landmark,
  Building2,
  Bus,
  UtensilsCrossed,
  ShoppingBag,
  Megaphone,
  Waves,
  Gem,
  LogOut,
  LayoutDashboard,
  ChevronDown,
  Calculator,
  Wallet,
} from "lucide-react";

import { AppIcon } from "@/components/AppIcon";
interface HeaderProps {
  active?: "home" | "trips" | "guides" | "hotels" | "transport" | "restaurants" | "malls" | "beaches" | "crafts" | "events" | "attractions" | "offers" | "support" | "budget";
}

export const ROLE_DASHBOARDS: Record<string, { path: string; labelAr: string; labelEn: string; icon: ReactNode }> = {
  tourist: { path: "/dashboard/tourist", labelAr: "لوحة السائح", labelEn: "Tourist Panel", icon: <AppIcon name="user" /> },
  guide: { path: "/dashboard/guide", labelAr: "لوحة المرشد", labelEn: "Guide Panel", icon: <AppIcon name="map" /> },
  driver: { path: "/dashboard/driver", labelAr: "لوحة السائق", labelEn: "Driver Panel", icon: <AppIcon name="car" /> },
  transport: { path: "/dashboard/transport", labelAr: "لوحة النقل", labelEn: "Transport Co.", icon: <AppIcon name="bus" /> },
  admin: { path: "/dashboard/admin", labelAr: "لوحة الإدارة", labelEn: "Admin Panel", icon: <AppIcon name="crown" /> },
  advertiser: { path: "/dashboard/advertiser", labelAr: "لوحة الشريك الإعلاني", labelEn: "Advertiser Panel", icon: <Megaphone className="w-4 h-4" /> },
};

export function Header({ active }: HeaderProps) {
  const { language, dir } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [session, setSession] = useState<{ token: string | null; role: string | null; user: any } | null>(null);

  useEffect(() => {
    const checkAuth = () => {
      const s = getStoredSession();
      if (s.token && s.user) {
        setSession(s);
      } else {
        setSession(null);
      }
    };
    checkAuth();
    window.addEventListener("storage", checkAuth);
    return () => window.removeEventListener("storage", checkAuth);
  }, []);

  const handleLogout = async () => {
    if (await platformConfirm(language === "ar" ? "هل أنت متأكد من رغبتك في تسجيل الخروج من حسابك؟" : "Are you sure you want to log out?")) {
      clearStoredSession();
      setSession(null);
      window.location.href = "/";
    }
  };

  const currentRole = session?.role && ROLE_DASHBOARDS[session.role] ? ROLE_DASHBOARDS[session.role] : null;
  const accountName = session?.user?.company_name || session?.user?.organizer_name || session?.user?.name || session?.user?.full_name || (language === 'ar' ? 'حسابي' : 'My Account');

  // Short, one-word labels. The first eight sit in the bar; the last three go under «المزيد» on desktop
  // so the bar never runs into the account controls. The phone menu lists all of them.
  const navItems = [
    { key: "home", label: language === 'ar' ? 'الرئيسية' : 'Home', to: "/", icon: Home },
    { key: "attractions", label: language === 'ar' ? 'المعالم' : 'Landmarks', to: "/attractions", icon: Landmark },
    { key: "trips", label: language === 'ar' ? 'الرحلات' : 'Trips', to: "/trips", icon: Plane },
    { key: "hotels", label: language === 'ar' ? 'الفنادق' : 'Hotels', to: "/hotels", icon: Building2 },
    { key: "restaurants", label: language === 'ar' ? 'المطاعم' : 'Dining', to: "/restaurants", icon: UtensilsCrossed },
    { key: "malls", label: language === 'ar' ? 'المولات' : 'Malls', to: "/malls", icon: ShoppingBag },
    { key: "events", label: language === 'ar' ? 'الفعاليات' : 'Events', to: "/events", icon: Megaphone },
    { key: "guides", label: language === 'ar' ? 'المرشدون' : 'Guides', to: "/guides", icon: Compass },
    { key: "beaches", label: language === 'ar' ? 'شواطئ وبحيرات' : 'Beaches & lakes', to: "/beaches", icon: Waves },
    { key: "crafts", label: language === 'ar' ? 'الحرف اليدوية' : 'Handicrafts', to: "/handicrafts", icon: Gem },
    { key: "transport", label: language === 'ar' ? 'شركات النقل' : 'Transport', to: "/transport", icon: Bus },
    { key: "budget", label: language === 'ar' ? 'هل يكفي مصروفك؟' : 'Is my money enough?', to: "/budget", icon: Wallet },
  ];
  const mainItems = navItems.slice(0, 8);
  const moreItems = navItems.slice(8);
  const moreActive = moreItems.find((i) => i.key === active);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: PointerEvent) => { if (!moreRef.current?.contains(e.target as Node)) setMoreOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onDown); document.removeEventListener("keydown", onKey); };
  }, [moreOpen]);

  return (
    <header className="absolute top-0 left-0 right-0 z-40 bg-gradient-to-b from-black/80 via-black/30 to-transparent border-b border-white/10 text-white" dir={dir}>
      <div className="max-w-[1440px] mx-auto flex items-center justify-between px-4 sm:px-6 lg:px-8 h-20 gap-3 sm:gap-4">
        {/* Left/Right Logo Emblem Only */}
        <div className="flex items-center gap-3 shrink-0">
          {/* Mobile Hamburger Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 transition"
            aria-label={language === 'ar' ? 'القائمة الرئيسية' : 'Main menu'}
          >
            {mobileMenuOpen ? (
              <span className="text-xl leading-none">✕</span>
            ) : (
              <span className="text-xl leading-none">☰</span>
            )}
          </button>

          {/* Logo Emblem ONLY (showText=false) */}
          <Link to="/" className="flex items-center gap-2 shrink-0 hover:scale-105 transition-transform">
            <Logo size="lg" showText={false} />
          </Link>
        </div>

        {/* Desktop navigation: one glass bar, eight sections plus «المزيد» */}
        <nav aria-label={language === 'ar' ? 'أقسام المنصة' : 'Site sections'} className="hidden xl:flex flex-1 min-w-0 justify-center">
          <div className="flex items-center gap-0.5 p-1 rounded-full bg-black/30 backdrop-blur-xl border border-white/15 shadow-lg text-[13.5px] font-bold whitespace-nowrap">
            {mainItems.map((item) => {
              const isActive = active === item.key;
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-1.5 px-3 2xl:px-3.5 py-1.5 rounded-full transition duration-200 ${
                    isActive ? "bg-white text-[#0B4F57] shadow-sm font-black" : "text-white/85 hover:text-white hover:bg-white/15"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? "text-[#D96B27]" : ""}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
            <div ref={moreRef} className="relative">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className={`flex items-center gap-1.5 px-3 2xl:px-3.5 py-1.5 rounded-full transition duration-200 ${
                  moreActive ? "bg-white text-[#0B4F57] shadow-sm font-black" : "text-white/85 hover:text-white hover:bg-white/15"
                }`}
              >
                <span>{moreActive ? moreActive.label : language === 'ar' ? 'المزيد' : 'More'}</span>
                <ChevronDown className={`w-4 h-4 shrink-0 transition-transform duration-200 ${moreOpen ? "rotate-180" : ""}`} aria-hidden="true" />
              </button>
              {moreOpen && (
                <div
                  role="menu"
                  className="absolute top-full mt-2 end-0 min-w-[200px] p-1.5 rounded-2xl bg-white text-[#0F172A] shadow-2xl border border-black/5 origin-top"
                  style={{ animation: "dw-pop .18s ease-out both" }}
                >
                  {moreItems.map((item) => {
                    const isActive = active === item.key;
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.key}
                        to={item.to}
                        role="menuitem"
                        onClick={() => setMoreOpen(false)}
                        className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-bold transition ${
                          isActive ? "bg-[#0B4F57]/10 text-[#0B4F57]" : "hover:bg-slate-100"
                        }`}
                      >
                        <span className="w-8 h-8 rounded-lg bg-[#0B4F57]/10 text-[#0B4F57] grid place-items-center shrink-0">
                          <Icon className="w-4 h-4" aria-hidden="true" />
                        </span>
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </nav>

        {/* Auth State Control */}
        <div className="flex items-center gap-2 shrink-0">
          <LanguageToggle />
          {session && <NotificationBell />}
          {session ? (
            <div className="flex items-center gap-1.5 p-1 bg-black/35 hover:bg-black/45 backdrop-blur-xl rounded-full border border-white/20 shadow-md">
              <Link
                to={currentRole ? currentRole.path : "/trips"}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#D96B27] hover:brightness-110 text-white text-xs sm:text-sm font-bold font-['Cairo',sans-serif] shadow-sm hover:scale-105 transition border border-white/20 antialiased whitespace-nowrap"
                title={`${accountName} · ${language === 'ar' ? "الانتقال إلى لوحة التحكم" : "Go to dashboard"}`}
                aria-label={`${accountName} · ${language === 'ar' ? "لوحة التحكم" : "Dashboard"}`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse shadow-lg" />
                {currentRole && <span className="2xl:hidden w-4 h-4 grid place-items-center [&_svg]:w-4 [&_svg]:h-4" aria-hidden="true">{currentRole.icon}</span>}
                <span className={`leading-tight drop-shadow-sm max-w-[170px] truncate ${currentRole ? "hidden 2xl:inline" : ""}`}>{accountName}</span>
              </Link>
              <button
                onClick={handleLogout}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-red-500 text-white/90 hover:text-white grid place-items-center transition border border-white/15 hover:border-red-400 cursor-pointer"
                title={language === 'ar' ? 'تسجيل الخروج من المنصة' : 'Logout'}
                aria-label={language === 'ar' ? 'تسجيل الخروج' : 'Log out'}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                </svg>
              </button>
            </div>
          ) : (
            <Link
              to="/auth/login"
              className="h-9 px-4 inline-flex items-center justify-center rounded-full bg-[#D96B27] hover:bg-[#C25B1E] text-white text-xs sm:text-sm font-bold font-['Cairo',sans-serif] shadow-soft hover:scale-105 transition whitespace-nowrap shrink-0"
            >
              {language === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
            </Link>
          )}
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="xl:hidden bg-[#0B4F57] border-b border-white/15 animate-in slide-in-from-top-4 duration-300">
          <div className="max-w-7xl mx-auto px-4 py-4 space-y-1.5">
            <div className="flex items-center justify-between px-2 pb-2 mb-2 border-b border-white/15">
              <span className="text-[11px] font-black text-white/70 tracking-wider uppercase">
                {language === 'ar' ? 'أقسام المنصة' : 'Platform Navigation'}
              </span>
              <LanguageToggle />
            </div>

            {/* Mobile Auth Status Card */}
            {session && currentRole ? (
              <div className="p-3 mb-2 rounded-xl bg-black/25 border border-white/15 flex items-center justify-between">
                <Link
                  to={currentRole.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 text-white font-bold text-sm"
                >
                  <span className="text-lg">{currentRole.icon}</span>
                  <div>
                    <div className="text-white font-black">{accountName}</div>
                    <div className="text-[11px] text-teal-200">{language === 'ar' ? currentRole.labelAr : currentRole.labelEn}</div>
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-3 py-1.5 rounded-lg bg-red-500/30 hover:bg-red-500/50 text-red-100 text-xs font-bold transition"
                >
                  {language === 'ar' ? 'خروج' : 'Logout'}
                </button>
              </div>
            ) : (
              <Link
                to="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full mb-2 h-11 flex items-center justify-center rounded-xl bg-[#D96B27] text-white font-black text-sm shadow-soft"
              >
                {language === 'ar' ? 'تسجيل الدخول للمنصة' : 'Sign In'}
              </Link>
            )}

            {navItems.map((item) => {
              const isActive = active === item.key;
              const Icon = item.icon;
              return (
                <Link
                  key={item.key}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-bold transition ${
                    isActive
                      ? "bg-white/20 text-white border border-white/30"
                      : "text-white/80 hover:bg-white/10"
                  }`}
                >
                  <Icon className="w-4 h-4 text-white shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}

