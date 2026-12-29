/**
 * The signed-in account (token, role, user) belongs to the browser tab.
 *
 * It used to live only in localStorage, which every tab of the same browser shares: signing in as a guide in one
 * tab silently replaced the tourist signed in on another tab, and both tabs then acted as the last account.
 * Now each tab keeps its own copy in sessionStorage, so two tabs can stay signed in as two different accounts.
 * localStorage still holds the last account signed in on this computer, so a new tab (or a link opened in one)
 * starts signed in as that account, and a reload keeps the tab's own account.
 */
export const SESSION_KEYS = ["dalni_token", "dalni_role", "dalni_user"] as const;
const SIGNED_OUT = "dalni_tab_signed_out";

function isSessionKey(key: string) {
  return (SESSION_KEYS as readonly string[]).includes(key);
}

/*
 * Tabs that share one token. A duplicated tab (or a new tab that started from the last account) carries the same
 * token as the tab it came from; revoking it on sign-out would sign the other tab out too. Every tab tells the
 * others which token it holds, over a BroadcastChannel, so sign-out revokes the token only in the last tab using it.
 */
const TAB_ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
const otherTabs = new Map<string, string>(); // tab id -> its token ("" when signed out)
let channel: BroadcastChannel | null = null;

function ownToken(): string {
  try {
    return sessionStorage.getItem("dalni_token") || "";
  } catch {
    return "";
  }
}

function announce(kind: "hello" | "token" | "bye" = "token") {
  try {
    channel?.postMessage({ kind, tab: TAB_ID, token: kind === "bye" ? "" : ownToken() });
  } catch {}
}

if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
  try {
    channel = new BroadcastChannel("dalni-session");
    channel.onmessage = (e: MessageEvent) => {
      const m = e.data as { kind?: string; tab?: string; token?: string } | null;
      if (!m || !m.tab || m.tab === TAB_ID) return;
      if (m.kind === "bye") otherTabs.delete(m.tab);
      else otherTabs.set(m.tab, m.token || "");
      if (m.kind === "hello") announce(); // a new tab asks who is open: answer with this tab's token
    };
    announce("hello");
    window.addEventListener("pagehide", () => announce("bye"));
    window.addEventListener("pageshow", (e) => (e as PageTransitionEvent).persisted && announce("hello"));
  } catch {
    channel = null;
  }
}

/** True when another open tab of this browser is signed in with the same token */
export function tokenUsedByAnotherTab(token: string | null): boolean {
  if (!token) return false;
  for (const t of otherTabs.values()) if (t === token) return true;
  return false;
}

export function sessionGet(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const own = sessionStorage.getItem(key);
    if (own !== null || !isSessionKey(key)) return own;
    // A tab that never signed in or out by itself starts from the last account on this computer
    if (sessionStorage.getItem(SIGNED_OUT)) return null;
    const shared = localStorage.getItem(key);
    if (shared !== null) {
      sessionStorage.setItem(key, shared);
      if (key === "dalni_token") announce();
    }
    return shared;
  } catch {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }
}

export function sessionSet(key: string, value: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, value);
    sessionStorage.removeItem(SIGNED_OUT);
  } catch {}
  if (key === "dalni_token") announce();
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function sessionRemove(key: string) {
  if (typeof window === "undefined") return;
  let own: string | null = null;
  try {
    own = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    sessionStorage.setItem(SIGNED_OUT, "1");
  } catch {}
  if (key === "dalni_token") announce();
  try {
    // Signing out here must not sign out another tab's account: clear the shared copy only when it is this tab's
    if (own === null || localStorage.getItem(key) === own) localStorage.removeItem(key);
  } catch {}
}
