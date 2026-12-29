import { BackClose } from "@/components/BackClose";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BedDouble, Building2, Bus, CalendarDays, Compass, Landmark, MapPinned, Megaphone, Pencil, Plus, ShieldCheck, User, UtensilsCrossed, X, type LucideIcon } from "lucide-react";

type Theme = { from: string; via: string; to: string; color: string; icon: LucideIcon; page: string };

// Each kind of record gets its own colours and icon, picked from the window title
const THEMES: { match: RegExp; theme: Theme }[] = [
  { match: /فندق|إقامة|منتجع/, theme: { from: "#0B3B40", via: "#0B4F57", to: "#14868F", color: "#0B4F57", icon: BedDouble, page: "صفحة أماكن الإقامة" } },
  { match: /مطعم|مقهى/, theme: { from: "#5A2A0C", via: "#B4531A", to: "#E8893F", color: "#D96B27", icon: UtensilsCrossed, page: "صفحة المطاعم والمقاهي" } },
  { match: /معلم|وجهة/, theme: { from: "#3B2A12", via: "#8A6420", to: "#C9A24A", color: "#A87B24", icon: Landmark, page: "صفحة المعالم السياحية" } },
  { match: /شركة|النقل/, theme: { from: "#1E1B4B", via: "#3730A3", to: "#6366F1", color: "#4F46E5", icon: Bus, page: "قائمة شركات النقل" } },
  { match: /عرض/, theme: { from: "#4C0519", via: "#BE123C", to: "#FB7185", color: "#E11D48", icon: Megaphone, page: "صفحة العروض" } },
  { match: /خاصة/, theme: { from: "#2E1065", via: "#6D28D9", to: "#A78BFA", color: "#7C3AED", icon: Compass, page: "الرحلات الخاصة" } },
  { match: /رحلة|الرحلة/, theme: { from: "#0B3B52", via: "#0E7490", to: "#22B8CF", color: "#0E7490", icon: CalendarDays, page: "صفحة الرحلات" } },
  { match: /سائح/, theme: { from: "#0F172A", via: "#334155", to: "#64748B", color: "#334155", icon: User, page: "" } },
  { match: /مرشد|اعتماد/, theme: { from: "#064E3B", via: "#047857", to: "#34D399", color: "#047857", icon: ShieldCheck, page: "" } },
  { match: /خريطة|مقر/, theme: { from: "#0B3B52", via: "#0F766E", to: "#2DD4BF", color: "#0F766E", icon: MapPinned, page: "" } },
];
const DEFAULT_THEME: Theme = { from: "#0B3B40", via: "#00736F", to: "#14B8A6", color: "#00736F", icon: Building2, page: "" };

const FIELDS = "input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]):not([type=search]):not([disabled]), select:not([disabled]), textarea:not([disabled])";

/**
 * The admin's add / edit window, in the add-beach design: a coloured header with the record's icon and a moving wave,
 * a progress bar that fills while the fields are completed, the sections as white cards that come in one after
 * another, fields that turn green or red as they are filled, and the save buttons pinned at the bottom.
 */
export function AdminFormShell({ title, children, onClose, maxWidth = "max-w-lg" }: { title: string; children: ReactNode; onClose: () => void; maxWidth?: string }) {
  const theme = THEMES.find((t) => t.match.test(title))?.theme ?? DEFAULT_THEME;
  const Icon = theme.icon;
  const editing = /تعديل|مراجعة|دراسة|ملف|فحص/.test(title);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);

  // Live progress: the required fields (or all fields when none is marked required) that hold a value
  useEffect(() => {
    const root = bodyRef.current;
    if (!root) return;
    const measure = () => {
      const all = Array.from(root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(FIELDS)).filter((el) => el.offsetParent !== null);
      if (!root.querySelector("form") || all.length < 2) return setProgress(null);
      const required = all.filter((el) => el.required);
      const pool = required.length >= 2 ? required : all;
      const done = pool.filter((el) => String(el.value ?? "").trim() !== "" && el.checkValidity()).length;
      setProgress({ done, total: pool.length });
    };
    measure();
    root.addEventListener("input", measure);
    root.addEventListener("change", measure);
    const mo = new MutationObserver(() => requestAnimationFrame(measure));
    mo.observe(root, { childList: true, subtree: true });
    const t = setInterval(measure, 1200); // values set by code (pickers, maps) without an input event
    return () => {
      root.removeEventListener("input", measure);
      root.removeEventListener("change", measure);
      mo.disconnect();
      clearInterval(t);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  const pct = progress && progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 bg-[#0B1424]/70 backdrop-blur-md grid place-items-center p-3 sm:p-4 overflow-y-auto animate-overlay-in" dir="rtl">
      <BackClose onClose={onClose} />
      <div
        className={`w-full ${maxWidth} bg-[#F4F6F8] rounded-[28px] overflow-hidden my-6 animate-dialog-in text-right shadow-[0_40px_100px_-30px_rgba(0,0,0,.6)]`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{ ["--afs" as string]: theme.color }}
      >
        {/* Header */}
        <div className="relative overflow-hidden text-white" style={{ background: `linear-gradient(120deg, ${theme.from}, ${theme.via} 55%, ${theme.to})` }}>
          <svg aria-hidden className="ex-wave absolute -bottom-1 inset-x-0 w-[200%] h-10 opacity-25" viewBox="0 0 1200 40" preserveAspectRatio="none">
            <path d="M0 20 Q 75 0 150 20 T 300 20 T 450 20 T 600 20 T 750 20 T 900 20 T 1050 20 T 1200 20 V40 H0z" fill="#fff" />
          </svg>
          <span aria-hidden className="absolute -top-10 -left-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
          <div className="relative p-5 sm:p-6 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="relative w-12 h-12 shrink-0 rounded-2xl bg-white/15 ring-1 ring-white/25 grid place-items-center">
                <Icon className="w-6 h-6" aria-hidden="true" />
                <span className="absolute -bottom-1 -left-1 w-5 h-5 rounded-full bg-white grid place-items-center shadow" style={{ color: theme.color }}>
                  {editing ? <Pencil className="w-3 h-3" aria-hidden="true" /> : <Plus className="w-3.5 h-3.5" strokeWidth={3} aria-hidden="true" />}
                </span>
              </span>
              <div className="min-w-0">
                <h3 className="text-lg sm:text-xl font-black tracking-[-0.01em] leading-snug">{title}</h3>
                {theme.page && <p className="text-xs text-white/75 mt-0.5">يظهر للسياح في {theme.page} بالمنصة والتطبيق.</p>}
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="إغلاق" className="w-9 h-9 shrink-0 rounded-full bg-white/15 hover:bg-white/25 grid place-items-center cursor-pointer transition hover:rotate-90 duration-300">
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          {progress && (
            <div className="relative px-5 sm:px-6 pb-5">
              <div className="flex items-center justify-between text-[11px] font-bold text-white/85 mb-1.5">
                <span className="tabular-nums">اكتمل {progress.done} من {progress.total}</span>
                <span>{pct === 100 ? "جاهز للحفظ ✓" : "أكمل الحقول المطلوبة"}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
                <div className="h-full rounded-full bg-white transition-[width] duration-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
          )}
        </div>

        <div ref={bodyRef} className="afs-body p-5 max-h-[78vh] overflow-y-auto overflow-x-hidden">{children}</div>
      </div>
    </div>
  );
}
