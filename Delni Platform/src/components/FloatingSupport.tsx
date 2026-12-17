import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, X } from "lucide-react";
import { DashboardSupportChatModal } from "@/components/DashboardSupportChatModal";
import { getStoredSession } from "@/lib/api";
import { OPEN_SUPPORT_EVENT, useBlockingOverlay } from "@/lib/floating";
import { useLanguage } from "@/lib/i18n";

const ROLE_LABEL: Record<string, string> = {
  tourist: "سائح",
  guide: "مرشد سياحي",
  transport: "شركة نقل",
  driver: "سائق",
  advertiser: "شريك إعلاني",
};

type Who = { role: string; name: string; label: string };

function currentWho(): Who | null {
  const { token, role, user } = getStoredSession();
  // Only a signed-in account can write to the administration; the admin answers from the dashboard
  if (!token || !role || !ROLE_LABEL[role]) return null;
  const u = (user || {}) as Record<string, any>;
  const name = u.full_name || u.company_name || u.organizer_name || u.name || u.fullName || ROLE_LABEL[role];
  return { role, name: String(name), label: ROLE_LABEL[role] };
}

/**
 * "الدعم المباشر": one round button inside the dashboards only, on the side opposite the Delni assistant. Each
 * signed-in account writes in its own conversation. Public pages show no support button, so nobody can write to the
 * administration without signing in. Hidden for the administrator, who answers from the dashboard.
 */
export function FloatingSupport() {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const path = useRouterState({ select: (s) => s.location.pathname });
  const search = useRouterState({ select: (s) => s.location.searchStr });
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState<Who | null>(null);
  const covered = useBlockingOverlay();

  useEffect(() => {
    const read = () => setWho(currentWho());
    read();
    window.addEventListener("storage", read);
    window.addEventListener("focus", read);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("focus", read);
    };
  }, [path]);

  // A support notification opens the dashboard with ?tab=support
  useEffect(() => {
    if (path.startsWith("/dashboard/") && new URLSearchParams(search).get("tab") === "support") setOpen(true);
  }, [path, search]);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(OPEN_SUPPORT_EVENT, show);
    return () => window.removeEventListener(OPEN_SUPPORT_EVENT, show);
  }, []);

  if (!who || !path.startsWith("/dashboard/") || path.startsWith("/dashboard/admin")) return null;

  // Bottom corner away from the dashboard menu (left in Arabic, right in English), just above the Delni assistant
  const side = isAr ? "left-6" : "right-6";
  const windowPlace = `${side} bottom-[164px] max-h-[min(560px,calc(100vh-180px))]`;

  return (
    <>
      {!(covered && !open) && (
        <button
          type="button"
          data-floating
          onClick={() => setOpen((o) => !o)}
          aria-label={isAr ? "الدعم المباشر" : "Live support"}
          title={isAr ? "الدعم المباشر" : "Live support"}
          aria-expanded={open}
          className={`fixed bottom-[96px] ${side} z-[90] grid place-items-center w-14 h-14 sm:w-[60px] sm:h-[60px] rounded-full text-white bg-gradient-to-l from-[#EE8A45] to-[#D2621F] shadow-[0_12px_30px_-10px_rgba(210,98,31,0.8)] ring-1 ring-white/25 transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_36px_-10px_rgba(210,98,31,0.9)] active:translate-y-0 active:scale-[0.95] cursor-pointer`}
        >
          {open ? <X className="w-6 h-6" strokeWidth={2.5} /> : <MessageCircle className="w-7 h-7" strokeWidth={2} />}
        </button>
      )}
      <DashboardSupportChatModal
        open={open}
        onClose={() => setOpen(false)}
        userName={who.name}
        userRole={who.label}
        role={who.role}
        sideClass={windowPlace}
      />
    </>
  );
}
