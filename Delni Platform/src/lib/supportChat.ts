// @ts-check
/**
 * Live Support Chat for Delni Platform.
 * DelniDB (support_conversations / support_messages) is the only source of truth: every message and every admin
 * reply goes through the server, which stores it and notifies the other side. The browser keeps a cache only, in a
 * separate key for the admin, so an admin and an account signed in on the same browser never see each other's copy.
 */

import { recipientIdFor, type NotificationItem } from "./notifications";
import { getStoredSession, laravelRequest } from "./api";

export type ChatMessage = {
  id: string;
  from: "user" | "bot" | "admin";
  text: string;
  time: string;
  // A message sent from this browser that the server has not confirmed yet, or that it refused
  status?: "pending" | "failed";
};

export type ChatSession = {
  id: string;
  user_name: string;
  user_type: string;
  last_message: string;
  time: string;
  unread: boolean;
  messages: ChatMessage[];
  // Who the admin's replies are sent to (the signed-in account that opened the chat)
  recipient_role?: NonNullable<NotificationItem["recipientRole"]>;
  recipient_id?: string;
  // The conversation is stored in DelniDB (support_messages)
  server?: boolean;
};

const USER_KEY = "dalni_chat_sessions";
const ADMIN_KEY = "dalni_admin_chat_sessions";
export const CHAT_STORAGE_KEYS = [USER_KEY, ADMIN_KEY];
const SYNC_EVENT = "dalni_chat_sync";

const isAdmin = () => getStoredSession().role === "admin";
// The admin has its own cache; every other account (and a visitor) has one keyed by its conversation id,
// so two accounts signed in on the same browser (in two tabs) never share or overwrite each other's copy
const storageKey = () => (isAdmin() ? ADMIN_KEY : `${USER_KEY}:${serverSessionId() || "guest"}`);
const nowClock = () => new Date().toLocaleTimeString("ar-LY", { hour: "2-digit", minute: "2-digit" });

// The signed-in account writing to support; visitors without an account cannot receive replies as notifications
function currentRecipient(): Pick<ChatSession, "recipient_role" | "recipient_id"> {
  const session = getStoredSession();
  const id = recipientIdFor(session);
  if (!session.role || !id) return {};
  const role = (session.role === "transport" ? "company" : session.role) as NonNullable<NotificationItem["recipientRole"]>;
  return { recipient_role: role, recipient_id: id };
}

export function getChatSessions(): ChatSession[] {
  if (typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey()) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveChatSessions(sessions: ChatSession[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey(), JSON.stringify(sessions));
    window.dispatchEvent(new CustomEvent(SYNC_EVENT, { detail: sessions }));
  } catch {}
}

const welcomeMessage = (userName: string): ChatMessage => ({
  id: `welcome-${Date.now()}`,
  from: "admin",
  text: `أهلاً بك يا ${userName} في مركز دعم منصة دَلِّني فريق الإدارة متاح لخدمتك والإجابة على أي استفسار أو مشكلة تواجهك.`,
  time: nowClock(),
});

export function getOrCreateUserSession(userId: string, userName: string, userRole: string): ChatSession {
  const sessions = getChatSessions();
  const existing = sessions.find((s) => s.id === userId);
  if (existing) return existing;

  const newSession: ChatSession = {
    ...currentRecipient(),
    id: userId || `user-${Date.now()}`,
    user_name: userName || "مستخدم دلّني",
    user_type: userRole || "سائح",
    last_message: "بدء محادثة دعم جديدة",
    time: nowClock(),
    unread: false,
    messages: [welcomeMessage(userName)],
  };
  saveChatSessions([newSession, ...sessions]);
  return newSession;
}

// Changes one message of a cached conversation (and drops it with remove)
function patchMessage(sessionId: string, messageId: string, patch: Partial<ChatMessage> | null): void {
  saveChatSessions(
    getChatSessions().map((s) =>
      s.id !== sessionId
        ? s
        : {
            ...s,
            messages: patch === null
              ? s.messages.filter((m) => m.id !== messageId)
              : s.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)),
          }
    )
  );
}

/**
 * A message from an account or a visitor to the administration. It shows at once as "pending", is stored in DelniDB
 * (the server notifies the administration, once per conversation), and is marked "failed" when the server refuses it.
 */
export function sendUserMessage(sessionId: string, userName: string, userRole: string, text: string): ChatSession {
  const body = text.trim();
  const time = nowClock();
  const localId = `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const newMsg: ChatMessage = { id: localId, from: "user", text: body, time, status: "pending" };

  const sessions = getChatSessions();
  const existing = sessions.find((s) => s.id === sessionId);
  const session: ChatSession = existing
    ? { ...existing, ...currentRecipient(), last_message: body, time, messages: [...existing.messages, newMsg] }
    : {
        ...currentRecipient(),
        id: sessionId,
        user_name: userName,
        user_type: userRole,
        last_message: body,
        time,
        unread: false,
        messages: [welcomeMessage(userName), newMsg],
      };
  saveChatSessions([session, ...sessions.filter((s) => s.id !== sessionId)]);

  pushUserMessage(body).then((saved) => {
    if (!saved) {
      patchMessage(sessionId, localId, { status: "failed" });
      return;
    }
    // Confirmed: it takes its server id (and stays shown until a refresh brings it from the server)
    patchMessage(sessionId, localId, { id: `srv-${saved.id}`, time: clock(saved.created_at) || time });
    pullUserSession(sessionId, userName, userRole);
  });

  return session;
}

/** Sends a message that failed again. */
export function retryUserMessage(sessionId: string, messageId: string, userName: string, userRole: string): void {
  const msg = getChatSessions().find((s) => s.id === sessionId)?.messages.find((m) => m.id === messageId);
  if (!msg || msg.status !== "failed") return;
  patchMessage(sessionId, messageId, null);
  sendUserMessage(sessionId, userName, userRole, msg.text);
}

/**
 * The administration's reply: stored in DelniDB, which notifies the account that wrote.
 * Shown at once; when the server refuses it, the conversation is reloaded from the server and the error returned.
 */
export async function sendAdminReply(sessionId: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const body = text.trim();
  if (!body) return { ok: false, error: "نص الرد مطلوب" };
  const time = nowClock();
  const adminMsg: ChatMessage = { id: `pending-${Date.now()}`, from: "admin", text: body, time, status: "pending" };
  saveChatSessions(
    getChatSessions().map((s) =>
      s.id === sessionId ? { ...s, last_message: `مشرف: ${body}`, time, unread: false, messages: [...s.messages, adminMsg] } : s
    )
  );

  const res = await laravelRequest("POST", `/support/sessions/${encodeURIComponent(sessionId)}/reply`, { body });
  // Stored or refused, the server's copy replaces the one shown meanwhile
  patchMessage(sessionId, adminMsg.id, null);
  await pullAdminSessions();
  return res.ok ? { ok: true } : { ok: false, error: res.error || "تعذر حفظ الرد على الخادم" };
}


/* ---------------- DelniDB sync (support_messages) ---------------- */

type ServerMessage = { id: number; session_id: string; sender_role: string; body: string; created_at: string };

const VISITOR_KEY = "dalni_visitor_chat_id";

// The conversation id on the server: an account's own "{role}-{id}", or a random id kept by a visitor's browser
function serverSessionId(): string | null {
  const session = getStoredSession();
  const id = recipientIdFor(session);
  if (session.role === "admin") return null;
  if (session.role && id) return `${session.role}-${id}`;
  try {
    let v = localStorage.getItem(VISITOR_KEY);
    if (!v) {
      v = `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(VISITOR_KEY, v);
    }
    return v;
  } catch {
    return null;
  }
}

const clock = (at: string) => (at || "").slice(11, 16);

function toChatMessages(rows: ServerMessage[]): ChatMessage[] {
  return rows.map((m) => ({ id: `srv-${m.id}`, from: m.sender_role === "admin" ? "admin" : "user", text: m.body, time: clock(m.created_at) }));
}

async function pushUserMessage(text: string): Promise<ServerMessage | null> {
  const sid = serverSessionId();
  if (!sid) return null;
  const res = await laravelRequest<ServerMessage>("POST", "/support/messages", { session_id: sid, body: text });
  return res.ok && res.data?.id ? res.data : null;
}

// Server messages, then this browser's messages the server does not have yet (pending / failed), in order.
// A "failed" message the server did store after all (the answer was lost on the way) is not shown twice.
function mergeMessages(server: ChatMessage[], local: ChatMessage[]): ChatMessage[] {
  const ids = new Set(server.map((m) => m.id));
  const texts = new Set(server.map((m) => `${m.from}|${m.text}`));
  const unsent = local.filter((m) => m.status && !ids.has(m.id) && !(m.status === "failed" && texts.has(`${m.from}|${m.text}`)));
  return [...server, ...unsent];
}

/** Replaces the local copy of the user's conversation with the one stored on the server (keeps the welcome line). */
export async function pullUserSession(localId: string, userName: string, userRole: string): Promise<void> {
  const sid = serverSessionId();
  if (!sid) return;
  const res = await laravelRequest<ServerMessage[]>("GET", `/support/messages?session_id=${encodeURIComponent(sid)}`);
  if (!res.ok || !Array.isArray(res.data)) return;
  const sessions = getChatSessions();
  const local = sessions.find((s) => s.id === localId);
  const welcome = (local?.messages || []).filter((m) => m.id.startsWith("welcome-"));
  const messages = [...welcome, ...mergeMessages(toChatMessages(res.data), local?.messages || [])];
  const last = res.data[res.data.length - 1];
  const merged: ChatSession = {
    ...(local || { id: localId, user_name: userName, user_type: userRole, unread: false }),
    ...currentRecipient(),
    last_message: last ? last.body : local?.last_message || "",
    time: last ? clock(last.created_at) : local?.time || "",
    messages,
    server: true,
  } as ChatSession;
  // Nothing changed: no rewrite (and no re-render) on every poll
  if (local && JSON.stringify(local.messages) === JSON.stringify(messages)) return;
  saveChatSessions([merged, ...sessions.filter((s) => s !== local)]);
}

const ROLE_LABELS: Record<string, string> = { tourist: "سائح", guide: "مرشد سياحي", transport: "شركة نقل", driver: "سائق", advertiser: "شريك إعلاني", visitor: "زائر" };

/** Admin: every conversation, from the server only (one entry per conversation, no browser-only copies). */
export async function pullAdminSessions(): Promise<void> {
  const res = await laravelRequest<any[]>("GET", "/support/sessions");
  if (!res.ok || !Array.isArray(res.data)) return;
  const cached = new Map(getChatSessions().map((s) => [s.id, s]));
  const fromServer: ChatSession[] = res.data.map((c: any) => {
    const messages = toChatMessages(c.messages || []);
    return {
      id: c.session_id,
      user_name: c.owner_name || "زائر",
      user_type: ROLE_LABELS[c.owner_role] || c.owner_role,
      last_message: c.last_message,
      time: clock(c.last_at),
      unread: Number(c.unread) > 0,
      // a reply still on its way to the server stays shown
      messages: mergeMessages(messages, cached.get(c.session_id)?.messages || []),
      recipient_role: (c.owner_role === "transport" ? "company" : c.owner_role) as ChatSession["recipient_role"],
      recipient_id: c.owner_id || undefined,
      server: true,
    };
  });
  saveChatSessions(fromServer);
}

/** Admin opened a conversation: its messages (and its notification) are marked read on the server. */
export function markAdminSessionRead(sessionId: string): void {
  laravelRequest("POST", `/support/sessions/${encodeURIComponent(sessionId)}/read`, {}).catch(() => {});
}
