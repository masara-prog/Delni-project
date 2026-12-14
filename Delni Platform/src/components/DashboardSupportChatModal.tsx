import { useState, useEffect, useRef } from "react";
import { ArrowUp, Bot, Headphones, Shield, X } from "lucide-react";
import { getOrCreateUserSession, sendUserMessage, retryUserMessage, pullUserSession, type ChatSession } from "@/lib/supportChat";
import { useLanguage } from "@/lib/i18n";

// Fired when a floating chat window (support or the Delni assistant) opens
export const FLOATING_OPEN_EVENT = "dalni:floating-chat-open";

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
      style={{ transformOrigin: isAr ? "bottom right" : "bottom left", animation: "delni-support-in 220ms var(--ease-out) both" }}
      className={`fixed bottom-[88px] ${sideClass} z-[95] w-[92vw] max-w-[390px] h-[72vh] max-h-[560px] flex flex-col overflow-hidden rounded-[28px] bg-white text-[#0B1B2B] ring-1 ring-black/[0.08] shadow-[0_30px_70px_-25px_rgba(11,27,43,0.45)]`}
    >
      <style>{`@keyframes delni-support-in{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}`}</style>

      {/* Header */}
      <div className="px-5 pt-4 pb-3.5 bg-gradient-to-br from-[#0F172A] via-[#132A3E] to-[#1B3A4B] text-white flex items-center gap-3 shrink-0">
        <div className="relative shrink-0">
          <div className="grid place-items-center w-10 h-10 rounded-full bg-gradient-to-l from-[#EE8A45] to-[#D2621F] ring-2 ring-white/25 shadow-md">
            <Headphones className="w-5 h-5 text-white" strokeWidth={2.2} />
          </div>
          <span className="absolute -bottom-0.5 -end-0.5 w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-[#0F172A]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-extrabold text-[14.5px] leading-tight truncate">
            {isAr ? "الدعم المباشر — دلّني" : "Delni Live Support"}
          </div>
          <div className="text-[11.5px] text-amber-200/90 mt-0.5 truncate">
            {isAr ? `${userName} (${userRole}) · متاح للرد` : `${userName} (${userRole}) · Online`}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? "إغلاق" : "Close"}
          className="grid place-items-center w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" strokeWidth={2.5} />
        </button>
      </div>

      {/* Live Status Strip */}
      <div className="px-4 py-1.5 bg-[#FFF8F1] border-b border-amber-200/70 flex items-center justify-between text-[11px] shrink-0">
        <span className="inline-flex items-center gap-1.5 font-bold text-[#B45309]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          {isAr ? "فريق الإدارة متصل الآن" : "Support team online"}
        </span>
        <span className="text-[#9A6B4C] font-semibold">{isAr ? "يصلك إشعار عند رد الإدارة" : "You get a notification when we reply"}</span>
      </div>

      {/* Messages Body */}
      <div ref={scrollRef} className="flex-1 min-h-0 px-4 py-4 space-y-3 overflow-y-auto bg-[#F8F7F4]">
        {session?.messages.map((m) => {
          const isMe = m.from === "user";
          const isAdmin = m.from === "admin";
          return (
            <div key={m.id} className={`flex ${isMe ? "justify-start" : "justify-end"}`}>
              <div
                className={`max-w-[85%] text-[13px] leading-relaxed transition-transform duration-150 ${
                  isMe
                    ? "bg-gradient-to-l from-[#00736F] to-[#0E8F8A] text-white rounded-2xl rounded-ss-md px-3.5 py-2.5 shadow-sm"
                    : isAdmin
                    ? "bg-white border-r-4 border-r-[#D96B27] ring-1 ring-[#D96B27]/20 text-[#0F172A] rounded-2xl rounded-se-md px-3.5 py-2.5 shadow-sm"
                    : "bg-[#EEF6FF] ring-1 ring-blue-200/80 text-[#1E3A5F] rounded-2xl rounded-se-md px-3.5 py-2.5 shadow-2xs"
                }`}
              >
                {!isMe && (
                  <div className={`text-[10.5px] font-extrabold mb-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full ${
                    isAdmin ? "bg-[#FFF1E6] text-[#C25B1E]" : "bg-blue-100/80 text-blue-700"
                  }`}>
                    {isAdmin ? <Shield className="w-3 h-3" aria-hidden="true" /> : <Bot className="w-3 h-3" aria-hidden="true" />}
                    <span>
                      {isAdmin
                        ? (isAr ? "مشرف إدارة دلّني" : "Delni Admin")
                        : (isAr ? "مساعد الدعم الآلي" : "Support Bot")}
                    </span>
                  </div>
                )}
                <div className="whitespace-pre-line">{m.text}</div>
                <div
                  className={`text-[10px] mt-1 tabular-nums ${
                    isMe ? "text-white/75" : "text-slate-400"
                  }`}
                >
                  {m.time}
                  {m.status === "pending" && <span className="ms-1.5">{isAr ? "· جارٍ الإرسال" : "· sending"}</span>}
                </div>
                {m.status === "failed" && (
                  <button
                    type="button"
                    onClick={() => retryUserMessage(sessionId, m.id, userName, userRole)}
                    className="mt-1 text-[11px] font-bold text-amber-200 underline cursor-pointer"
                  >
                    {isAr ? "لم تُرسل الرسالة، اضغط لإعادة المحاولة" : "Not sent, tap to retry"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Interactive Quick Suggestion Pills */}
      <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto no-scrollbar shrink-0">
        {quickPrompts.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => handleSend(q)}
            className="px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200/80 text-[#0F172A] hover:border-[#D96B27] hover:bg-[#FFF4EB] hover:text-[#C25B1E] hover:-translate-y-0.5 active:scale-95 text-[11px] font-bold shrink-0 transition-all cursor-pointer shadow-2xs"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="p-3 bg-white border-t border-slate-100 shrink-0"
      >
        <div className="flex items-center gap-1.5 rounded-full bg-[#F4F3EF] ring-1 ring-black/[0.06] focus-within:ring-[#D96B27]/50 focus-within:bg-white transition-all p-1.5">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isAr ? "اكتب رسالتك للإدارة…" : "Message support…"}
            className="flex-1 min-w-0 h-9 px-3 bg-transparent outline-none text-[13px] placeholder:text-[#8A93A3]"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label={isAr ? "إرسال" : "Send"}
            className="grid place-items-center w-9 h-9 shrink-0 rounded-full bg-gradient-to-l from-[#EE8A45] to-[#D2621F] text-white shadow-sm transition-all hover:brightness-110 active:scale-[0.94] disabled:opacity-35 cursor-pointer"
          >
            <ArrowUp className="w-[18px] h-[18px]" strokeWidth={2.5} />
          </button>
        </div>
      </form>
    </div>
  );
}
