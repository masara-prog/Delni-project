import { useState, useEffect, useRef } from "react";
import { getOrCreateUserSession, sendUserMessage, retryUserMessage, pullUserSession, type ChatSession } from "@/lib/supportChat";
import { useLanguage } from "@/lib/i18n";
import { X } from "lucide-react";

// Fired when a floating chat window (support or the Delni assistant) opens
export const FLOATING_OPEN_EVENT = "dalni:floating-chat-open";

import { AppIcon } from "@/components/AppIcon";
export function DashboardSupportChatModal({
  open,
  onClose,
  userName,
  userRole,
  role,
  sideClass,
}: {
  open: boolean;
  onClose: () => void;
  userName: string;
  userRole: string;
  role: string;
  // Tailwind classes placing the window on its side of the screen (the same side as its launcher)
  sideClass: string;
}) {
  const { language, dir } = useLanguage();
  const isAr = language === "ar";
  const [session, setSession] = useState<ChatSession | null>(null);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const sessionId = `session-${role}-${userName.replace(/\s+/g, "_")}`;

  // Load and subscribe to chat updates
  useEffect(() => {
    if (!open) return;

    const currentSession = getOrCreateUserSession(sessionId, userName, userRole);
    setSession(currentSession);
    // Replies from the administration come from DelniDB
    pullUserSession(sessionId, userName, userRole);
    const poll = window.setInterval(() => pullUserSession(sessionId, userName, userRole), 6000);

    const handleSync = (e: any) => {
      const all: ChatSession[] = e?.detail || [];
      const updated = all.find((s) => s.id === sessionId || s.user_name === userName);
      if (updated) {
        setSession(updated);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key?.startsWith("dalni_chat_sessions") && e.newValue) {
        try {
          const all: ChatSession[] = JSON.parse(e.newValue);
          const updated = all.find((s) => s.id === sessionId || s.user_name === userName);
          if (updated) setSession(updated);
        } catch {}
      }
    };

    window.addEventListener("dalni_chat_sync", handleSync);
    window.addEventListener("storage", handleStorage);

    return () => {
      window.clearInterval(poll);
      window.removeEventListener("dalni_chat_sync", handleSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, [open, sessionId, userName, userRole]);

  // The support window and the Delni assistant float on opposite sides; on a narrow screen they would cover each
  // other, so opening one closes the other there
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    window.dispatchEvent(new CustomEvent(FLOATING_OPEN_EVENT, { detail: "support" }));
    const other = (e: Event) => {
      if ((e as CustomEvent).detail !== "support" && window.innerWidth < 900) closeRef.current();
    };
    window.addEventListener(FLOATING_OPEN_EVENT, other);
    return () => window.removeEventListener(FLOATING_OPEN_EVENT, other);
  }, [open]);

  // Auto scroll to bottom
  useEffect(() => {
    if (open) {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
      }, 100);
    }
  }, [session?.messages, open]);

  if (!open) return null;

  const handleSend = (text: string) => {
    const t = text.trim();
    if (!t) return;
    const updated = sendUserMessage(sessionId, userName, userRole, t);
    setSession({ ...updated });
    setInput("");
  };

  const quickPrompts = [
    "مشكلة عاجلة بحاجة لمساعدة الإدارة",
    "استفسار بخصوص الدفع أو المستحقات",
    "تعديل موعد رحلة أو بيانات حسابي",
    "اقتراح لتحسين خدمات المنصة",
  ];

  return (
    // A floating window at the screen edge (like the Delni assistant): no backdrop, so the dashboard behind it stays usable
    <div
      dir={dir}
      role="dialog"
      data-floating
      aria-label={isAr ? "محادثة الدعم مع إدارة دلّني" : "Support chat with Delni admin"}
      style={{ transformOrigin: isAr ? "bottom right" : "bottom left", animation: "delni-support-in 220ms ease-out both" }}
      className={`fixed bottom-[88px] ${sideClass} z-[95] w-[94vw] max-w-[400px] h-[72vh] max-h-[620px] overflow-hidden rounded-[28px] bg-white ring-1 ring-black/[0.06] shadow-[0_30px_70px_-25px_rgba(11,27,43,0.45)]`}
    >
      <style>{`@keyframes delni-support-in{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}`}</style>
      <div className="relative flex flex-col h-full">
        {/* Header */}
        <div className="bg-[#00736F] text-white p-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-sun text-gold-foreground grid place-items-center text-lg font-black shadow-soft">
              <AppIcon name="chat" />
            </div>
            <div>
              <div className="font-black text-sm flex items-center gap-1.5">
                <span>{isAr ? "الدعم المباشر من إدارة دلّني" : "Admin Support Chat"}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              </div>
              <div className="text-[11px] text-white/80 font-medium">
                {isAr
                  ? `أنت تتحدث بصفتك: ${userName} (${userRole})`
                  : `Chatting as: ${userName} (${userRole})`}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label={isAr ? "إغلاق" : "Close"}
            className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white grid place-items-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Live Admin Online Notice */}
        <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-100 flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>{isAr ? "مشرفو المنصة متاحون للرد المباشر" : "Admin team is online to assist"}</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold">{isAr ? "يصلك إشعار عند رد الإدارة" : "You get a notification when we reply"}</span>
        </div>

        {/* Messages Body */}
        <div ref={scrollRef} className="flex-1 p-4 bg-[#FAFAF8] overflow-y-auto space-y-3">
          {session?.messages.map((m) => {
            const isMe = m.from === "user";
            return (
              <div key={m.id} className={`flex ${isMe ? "justify-start" : "justify-end"}`}>
                <div
                  className={`max-w-[85%] p-3.5 text-xs sm:text-sm rounded-2xl shadow-xs ${
                    isMe
                      ? "bg-[#00736F] text-white font-semibold rounded-bl-xs"
                      : m.from === "admin"
                      ? "bg-emerald-700 text-white rounded-br-xs font-semibold"
                      : "bg-white border border-slate-200 text-slate-800 rounded-br-xs font-medium"
                  }`}
                >
                  {!isMe && (
                    <div className="text-[11px] font-black text-amber-300 mb-1 flex items-center gap-1">
                      <span><AppIcon name="user" /></span>
                      <span>{isAr ? "مشرف إدارة دلّني" : "Delni Admin Support"}</span>
                    </div>
                  )}
                  <div className="whitespace-pre-line leading-relaxed">{m.text}</div>
                  <div
                    className={`text-[11px] mt-1.5 font-mono ${
                      isMe ? "text-white/75" : "text-white/80"
                    }`}
                  >
                    {m.time}
                    {m.status === "pending" && <span className="ms-1.5">{isAr ? "· جارٍ الإرسال" : "· sending"}</span>}
                  </div>
                  {m.status === "failed" && (
                    <button
                      type="button"
                      onClick={() => retryUserMessage(sessionId, m.id, userName, userRole)}
                      className="mt-1.5 text-[11px] font-black text-amber-200 underline cursor-pointer"
                    >
                      {isAr ? "لم تُرسل الرسالة، اضغط لإعادة المحاولة" : "Not sent, tap to retry"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Quick Suggestion Pills */}
        <div className="px-3 py-2 bg-slate-50 border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar">
          {quickPrompts.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleSend(q)}
              className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-[#00736F] hover:text-[#00736F] text-[11px] font-bold shrink-0 transition cursor-pointer shadow-2xs"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend(input);
          }}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isAr ? "اكتب رسالتك للإدارة هنا..." : "Type your message to Admin here..."}
            className="flex-1 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 focus:bg-white focus:border-[#00736F] outline-none transition"
          />
          <button
            type="submit"
            className="h-11 px-5 rounded-xl bg-gradient-sea text-white font-black text-xs shadow-glow hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <span>{isAr ? "إرسال" : "Send"}</span>
            <span><AppIcon name="upload" /></span>
          </button>
        </form>
      </div>
    </div>
  );
}
