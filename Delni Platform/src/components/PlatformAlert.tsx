import { useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, HelpCircle, Info, LogOut, Trash2, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

type Dialog =
  | { kind: "alert"; message: string }
  | { kind: "confirm"; message: string; resolve: (ok: boolean) => void }
  | { kind: "prompt"; message: string; label?: string; placeholder?: string; resolve: (value: string | null) => void };

let pushDialog: ((d: Dialog) => void) | null = null;

type ToastKind = "success" | "info" | "error";
type Toast = { id: number; kind: ToastKind; message: string };
let pushToast: ((t: Omit<Toast, "id">) => void) | null = null;
let toastSeq = 0;

/**
 * Shows a short message at the top of the page that hides itself after a few seconds
 * (no OK button to press). Use it to confirm that an action worked: saved, sent, deleted, approved ...
 * Errors that need the user's attention should keep using alert().
 */
export function platformNotify(message: string, kind: ToastKind = "success"): void {
  if (pushToast) pushToast({ kind, message });
  else window.alert(message);
}

/**
 * Asks a yes/no question in the platform's own dialog (the browser's confirm() shows the server address,
 * e.g. "192.168.1.180:8081 says"). Resolves true when the user confirms.
 */
export function platformConfirm(message: string): Promise<boolean> {
  if (!pushDialog) return Promise.resolve(window.confirm(message));
  return new Promise((resolve) => pushDialog!({ kind: "confirm", message, resolve }));
}

/**
 * Prompts the user for optional text input in the platform's own dialog.
 * Resolves with the trimmed string on confirm, or null if cancelled.
 */
export function platformPrompt(
  message: string,
  options?: { label?: string; placeholder?: string },
): Promise<string | null> {
  if (!pushDialog) {
    const v = window.prompt(message);
    return Promise.resolve(v === null ? null : v.trim());
  }
  return new Promise((resolve) =>
    pushDialog!({ kind: "prompt", message, label: options?.label, placeholder: options?.placeholder, resolve }),
  );
}

type Look = { icon: LucideIcon; ring: string; chip: string; button: string; titleAr: string; titleEn: string };

const LOOKS: Record<"info" | "success" | "error" | "confirm" | "danger" | "signout", Look> = {
  info: {
    icon: Info, ring: "from-primary/25 to-primary-glow/10", chip: "bg-primary/10 text-primary",
    button: "bg-gradient-to-l from-primary to-primary-glow shadow-[0_10px_22px_-12px_rgba(0,154,148,0.9)]",
    titleAr: "تنبيه", titleEn: "Notice",
  },
  success: {
    icon: CheckCircle2, ring: "from-emerald-400/30 to-emerald-200/10", chip: "bg-emerald-50 text-emerald-600",
    button: "bg-gradient-to-l from-emerald-600 to-emerald-500 shadow-[0_10px_22px_-12px_rgba(5,150,105,0.9)]",
    titleAr: "تمت العملية بنجاح", titleEn: "Done",
  },
  error: {
    icon: AlertTriangle, ring: "from-amber-400/30 to-amber-200/10", chip: "bg-amber-50 text-amber-600",
    button: "bg-gradient-to-l from-[#0E1B30] to-[#1E2B45] shadow-[0_10px_22px_-12px_rgba(14,27,48,0.9)]",
    titleAr: "تعذّر إتمام العملية", titleEn: "Something went wrong",
  },
  confirm: {
    icon: HelpCircle, ring: "from-primary/25 to-primary-glow/10", chip: "bg-primary/10 text-primary",
    button: "bg-gradient-to-l from-primary to-primary-glow shadow-[0_10px_22px_-12px_rgba(0,154,148,0.9)]",
    titleAr: "تأكيد الإجراء", titleEn: "Please confirm",
  },
  danger: {
    icon: Trash2, ring: "from-red-400/30 to-red-200/10", chip: "bg-red-50 text-red-600",
    button: "bg-gradient-to-l from-red-600 to-red-500 shadow-[0_10px_22px_-12px_rgba(220,38,38,0.9)]",
    titleAr: "إجراء لا يمكن التراجع عنه", titleEn: "This can't be undone",
  },
  signout: {
    icon: LogOut, ring: "from-[#F2C46D]/35 to-[#F2C46D]/10", chip: "bg-amber-50 text-[#B7791F]",
    button: "bg-gradient-to-l from-[#0E1B30] to-[#1E2B45] shadow-[0_10px_22px_-12px_rgba(14,27,48,0.9)]",
    titleAr: "تسجيل الخروج", titleEn: "Sign out",
  },
};

function lookOf(d: Dialog): keyof typeof LOOKS {
  if (d.kind === "confirm" || d.kind === "prompt") {
    if (/تسجيل الخروج/.test(d.message)) return "signout";
    if (/حذف|إلغاء|الغاء|رفض|تقييد|إيقاف|ايقاف|إزالة|اعتذار/.test(d.message)) return "danger";
    return "confirm";
  }
  // Messages no longer start with an emoji, so their first words tell the kind (the emoji test stays for older server texts)
  if (/^\s*(❌|⚠️)/.test(d.message) || /^\s*(خطأ|تعذر|تعذّر|فشل|لا يمكن|لا يوجد|عذراً|عذرا|تنبيه|يرجى|الرجاء|يجب|غير مسموح)/.test(d.message)) return "error";
  if (/^\s*(✅|🎉)/.test(d.message) || /✓\s*$/.test(d.message) || /^\s*(تم|تمت|شكراً)\s/.test(d.message) || /بنجاح/.test(d.message)) return "success";
  return "info";
}

/**
 * Replaces the browser's alert() with an in-platform message box, and shows platformConfirm() questions.
 * Dialogs are queued and shown one at a time; Enter confirms, Escape cancels, a click outside cancels.
 */
export function PlatformAlert() {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [queue, setQueue] = useState<Dialog[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [leaving, setLeaving] = useState(false);
  const [promptValue, setPromptValue] = useState("");
  const promptValueRef = useRef("");
  const closing = useRef(false);

  useEffect(() => {
    const original = window.alert;
    pushDialog = (d) => setQueue((q) => [...q, d]);
    window.alert = (message?: unknown) => {
      const text = message === undefined ? "" : String(message);
      // A success message only confirms what happened: show it as a toast that hides itself, not a box to close
      if (pushToast && lookOf({ kind: "alert", message: text }) === "success") pushToast({ kind: "success", message: text });
      else pushDialog!({ kind: "alert", message: text });
    };
    pushToast = (t) => {
      const id = ++toastSeq;
      setToasts((list) => [...list.filter((x) => x.message !== t.message).slice(-3), { ...t, id }]);
      window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), t.kind === "error" ? 7000 : 4500);
    };
    return () => {
      window.alert = original;
      pushDialog = null;
      pushToast = null;
    };
  }, []);

  const current = queue[0];

  useEffect(() => {
    setPromptValue("");
    promptValueRef.current = "";
  }, [current]);

  // Answers once (a key press and the focused button can both ask to close), then plays a short exit
  const close = (ok: boolean) => {
    if (!current || closing.current) return;
    closing.current = true;
    if (current.kind === "confirm") current.resolve(ok);
    if (current.kind === "prompt") current.resolve(ok ? promptValueRef.current.trim() : null);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    window.setTimeout(() => {
      setQueue((q) => q.slice(1));
      setLeaving(false);
      closing.current = false;
    }, reduce ? 0 : 140);
  };

  useEffect(() => {
    if (!current) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        close(true);
      }
      if (e.key === "Escape") {
        e.preventDefault();
        close(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const toastStack = toasts.length > 0 && (
    <div className="fixed top-4 inset-x-0 z-[450] flex flex-col items-center gap-2 px-4 pointer-events-none" dir={dir} aria-live="polite" role="status">
      {toasts.map((t) => {
        const ToastIcon = t.kind === "success" ? CheckCircle2 : t.kind === "error" ? AlertTriangle : Info;
        const tone =
          t.kind === "success" ? "bg-emerald-600 text-white" : t.kind === "error" ? "bg-[#0E1B30] text-white" : "bg-white text-slate-800 border border-slate-200";
        return (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 max-w-[560px] w-fit rounded-2xl px-4 py-3 shadow-[0_18px_40px_-18px_rgba(11,20,36,0.6)] text-sm font-bold animate-in fade-in slide-in-from-top-2 duration-200 ${tone}`}
          >
            <ToastIcon className="w-5 h-5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            <span className="leading-relaxed">{t.message.replace(/^\s*(❌|⚠️|✅|🎉)\s*/, "").replace(/\s*✓\s*$/, "")}</span>
            <button
              type="button"
              onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}
              className="ms-1 opacity-70 hover:opacity-100 cursor-pointer text-base leading-none"
              aria-label={isAr ? "إغلاق" : "Close"}
              data-no-translate
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );

  if (!current) return toastStack || null;

  const isConfirm = current.kind === "confirm" || current.kind === "prompt";
  const isPrompt = current.kind === "prompt";
  const look = LOOKS[lookOf(current)];
  const Icon = look.icon;
  const text = current.message.replace(/^\s*(❌|⚠️|✅|🎉)\s*/, "").replace(/\s*✓\s*$/, "");

  return (
    <>
    {toastStack}
    <div
      className={`fixed inset-0 z-[200] bg-[#0B1424]/50 backdrop-blur-[3px] grid place-items-center p-4 ${leaving ? "alert-overlay-out" : "animate-overlay-in"}`}
      dir={dir}
      onClick={() => close(false)}
      role="presentation"
    >
      <div
        role={isConfirm ? "alertdialog" : "dialog"}
        aria-modal="true"
        aria-labelledby="platform-alert-title"
        aria-describedby="platform-alert-text"
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[420px] bg-white rounded-[28px] shadow-[0_30px_70px_-25px_rgba(11,20,36,0.55)] border border-white/60 overflow-hidden text-start ${leaving ? "alert-dialog-out" : "animate-dialog-in"}`}
      >
        <div className={`pointer-events-none absolute -top-20 inset-x-0 mx-auto w-72 h-40 rounded-full bg-gradient-to-b ${look.ring} blur-2xl`} aria-hidden="true" />

        <div className="relative px-6 pt-6 pb-5 flex items-start gap-4">
          <span className={`w-12 h-12 shrink-0 rounded-2xl grid place-items-center ${look.chip} ring-4 ring-white shadow-sm`}>
            <Icon className="w-6 h-6" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0 pt-0.5">
            <div className="flex items-center gap-2 text-[11px] font-bold text-slate-400 tracking-wide" data-no-translate>
              <img src="/logo.svg" alt="" className="w-3.5 h-3.5 object-contain" onError={(e) => (e.currentTarget.style.display = "none")} />
              {isAr ? "منصة دَلِّني" : "Delni Platform"}
            </div>
            <h2 id="platform-alert-title" className="mt-0.5 text-[17px] font-black text-slate-900 leading-snug" data-no-translate>
              {isAr ? look.titleAr : look.titleEn}
            </h2>
            <p id="platform-alert-text" className="mt-1.5 text-sm font-medium text-slate-600 leading-relaxed whitespace-pre-line">
              {text}
            </p>
            {isPrompt && (
              <div className="mt-3">
                {current.label && (
                  <label className="block text-xs font-bold text-slate-700 mb-1">{current.label}</label>
                )}
                <input
                  type="text"
                  autoFocus
                  maxLength={500}
                  value={promptValue}
                  onChange={(e) => {
                    promptValueRef.current = e.target.value;
                    setPromptValue(e.target.value);
                  }}
                  placeholder={current.placeholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white"
                />
              </div>
            )}
          </div>
        </div>

        <div className="relative px-6 pb-6 pt-1 flex justify-end gap-2.5" data-no-translate>
          {isConfirm && (
            <button
              type="button"
              onClick={() => close(false)}
              className="press px-5 h-11 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-black text-[13px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
            >
              {isAr ? "إلغاء" : "Cancel"}
            </button>
          )}
          <button
            type="button"
            autoFocus={!isPrompt}
            onClick={() => close(true)}
            className={`press px-6 h-11 rounded-2xl text-white font-black text-[13px] cursor-pointer hover:brightness-110 transition-[filter,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary/50 ${look.button}`}
          >
            {isConfirm ? (lookOf(current) === "signout" ? (isAr ? "نعم، خروج" : "Yes, sign out") : isAr ? "نعم، متأكد" : "Yes, continue") : isAr ? "حسناً" : "OK"}
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
