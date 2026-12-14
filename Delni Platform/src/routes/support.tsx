import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LogIn, MessageCircle, UserPlus } from "lucide-react";
import { Header } from "@/components/Header";
import { useLanguage } from "@/lib/i18n";
import { getStoredSession } from "@/lib/api";

export const Route = createFileRoute("/support")({
  head: () => ({
    meta: [
      { title: "الدعم المباشر | دلّني" },
      { name: "description", content: "تواصل مع إدارة دلّني من لوحة حسابك بعد تسجيل الدخول." },
    ],
  }),
  component: SupportPage,
});

// Where each signed-in account talks to the administration: its own dashboard (the floating support window opens
// with ?tab=support); the admin lands on the conversations he answers
const SUPPORT_TARGET: Record<string, { to: string; tab: string }> = {
  tourist: { to: "/dashboard/tourist", tab: "support" },
  guide: { to: "/dashboard/guide", tab: "support" },
  driver: { to: "/dashboard/driver", tab: "support" },
  transport: { to: "/dashboard/transport", tab: "support" },
  admin: { to: "/dashboard/admin", tab: "inquiries_chat" },
};

/**
 * Support is only for signed-in accounts: a visitor cannot write to the administration. This page sends a signed-in
 * account to the support window in its dashboard, and asks a visitor to sign in first.
 */
function SupportPage() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const navigate = useNavigate();
  // The session lives in the browser: until it is read (and on the server) nothing is shown
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const { token, role } = getStoredSession();
    const target = token && role ? SUPPORT_TARGET[role] : undefined;
    if (target) {
      navigate({ to: target.to as any, search: { tab: target.tab } as any, replace: true });
      return;
    }
    setChecked(true);
  }, [navigate]);

  return (
    <div className="min-h-screen bg-gradient-sand" dir={dir}>
      <Header active="support" />
      {checked && (
        <div className="max-w-lg mx-auto px-4 py-16">
          <div className="bg-white rounded-[28px] border border-border shadow-card p-8 text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-l from-[#EE8A45] to-[#D2621F] text-white grid place-items-center shadow-md">
              <MessageCircle className="w-8 h-8" strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-black text-foreground">
                {isAr ? "سجّل الدخول للتواصل مع إدارة دلّني" : "Sign in to contact the Delni team"}
              </h1>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {isAr
                  ? "الدعم المباشر متاح لأصحاب الحسابات فقط. بعد تسجيل الدخول تجد زر الدعم في لوحة حسابك، ويصلك إشعار عند رد الإدارة."
                  : "Live support is for account holders only. After signing in, the support button is in your dashboard, and you get a notification when the team replies."}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to="/auth/login"
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-gradient-to-l from-[#EE8A45] to-[#D2621F] text-white font-black text-sm shadow-sm hover:brightness-110 transition"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" /> {isAr ? "تسجيل الدخول" : "Sign in"}
              </Link>
              <Link
                to="/auth/signup"
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl border border-border bg-white text-foreground font-black text-sm hover:border-primary/40 transition"
              >
                <UserPlus className="w-4 h-4" aria-hidden="true" /> {isAr ? "إنشاء حساب" : "Create account"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
