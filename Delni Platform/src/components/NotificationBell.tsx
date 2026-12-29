import React, { useState, useEffect, useRef } from "react";
import {
  Bell,
  Check,
  ExternalLink,
  Ticket,
  Compass,
  MessageSquare,
  Tag,
  ShieldAlert,
  Sparkles,
  Bus,
  AlarmClock,
  CalendarClock,
  FileSignature,
  Megaphone,
} from "lucide-react";
import { openSupport } from "@/lib/floating";
import {
  getUserNotifications,
  fetchUserNotifications,
  fetchOlderNotifications,
  notificationTarget,
  markNotificationRead,
  markAllNotificationsRead,
  NOTIF_EVENT,
  type NotificationItem,
} from "@/lib/notifications";
import { useNavigate } from "@tanstack/react-router";
import { useLanguage } from "@/lib/i18n";

import { AppIcon } from "@/components/AppIcon";
// Same cleanup as the mobile app: no leading emoji / code in the title; codes keep their left-to-right order in the body
const CODE_RE = /(?:BK[DW]|PRV)-[0-9-]+/;
const notifCode = (n: { title?: string; body?: string }) => (`${n.title || ""} ${n.body || ""}`.match(CODE_RE) || [])[0] || null;
const cleanNotifTitle = (t: string) =>
  String(t || "").replace(/^[^\p{L}\p{N}(]+/u, "").replace(/\s*\(#?(?:BK[DW]|PRV)-[0-9-]+\)/g, "").trim();
// Contract reminders (type «contract»): pinned at the top as a card with the days left, «جدّد العقد» and «ذكّرني غداً».
// «ذكّرني غداً» hides the card on this device for a day; it then comes back marked as a reminder.
const SNOOZE_KEY = "dalni_contract_snooze";
const DAY_MS = 24 * 60 * 60 * 1000;
// A contract or ad alert that was opened stays at the top, marked as read, for three days. It used to fall at once to
// its place by date, under dozens of newer notifications, and looked as if it had been deleted.
const OPENED_KEY = "dalni_opened_alerts";
const KEEP_OPENED_MS = 3 * DAY_MS;
const readOpened = (): Record<string, number> => {
  try {
    const all = JSON.parse(localStorage.getItem(OPENED_KEY) || "{}") || {};
    return Object.fromEntries(Object.entries(all).filter(([, at]) => Date.now() - Number(at) < KEEP_OPENED_MS)) as Record<string, number>;
  } catch {
    return {};
  }
};
// Ads near their end (type «event») get the same pinned card, with «افتح الإعلان»
const isAdAlert = (n: NotificationItem) => (n.type as string) === "event" && /ينتهي|انتهى/.test(n.title || "");
const isContract = (n: NotificationItem) => (n.type as string) === "contract" || isAdAlert(n);
const readSnoozes = (): Record<string, number> => {
  try {
    return JSON.parse(localStorage.getItem(SNOOZE_KEY) || "{}") || {};
  } catch {
    return {};
  }
};
// «بعد 20 يوماً» / «بعد يومين» from the title, or «انتهى»
const contractLeft = (n: NotificationItem) => {
  const t = `${n.title || ""}`;
  if (isAdAlert(n)) {
    if (t.includes("انتهى")) return { text: "انتهى الإعلان", ended: true };
    const w = t.match(/ينتهي\s+([^:]+?)(?:\s*:|$)/);
    return { text: w ? `ينتهي ${w[1].trim()}` : "ينتهي قريباً", ended: false };
  }
  if (t.includes("انتهى")) return { text: "انتهى العقد", ended: true };
  const m = t.match(/بعد\s+([^:،]+?)(?:\s*:|$)/);
  return { text: m ? `باقي ${m[1].trim()}` : "قريباً", ended: false };
};
const cleanNotifBody = (b: string) =>
  String(b || "").replace(/\(#?((?:BK[DW]|PRV)-[0-9-]+)\)/g, "⁦$1⁩").replace(/#/g, "").replace(/\s+/g, " ").trim();

export function NotificationBell() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isAr = language === "ar";

  const refreshNotifications = async () => {
    try {
      // First, immediately show local cached notifications
      const local = getUserNotifications();
      setNotifications(local);

      // Then fetch fresh data from the server bridge
      const fresh = await fetchUserNotifications();
      if (Array.isArray(fresh)) {
        setNotifications(fresh);
      }
    } catch {
      // Graceful fallback
    }
  };

  useEffect(() => {
    refreshNotifications();

    // Another tab refreshed the cache: show it only if it is this tab's account (each account has its own key)
    const handleEvent = () => {
      setNotifications(getUserNotifications());
    };

    window.addEventListener(NOTIF_EVENT, handleEvent);
    window.addEventListener("storage", handleEvent);

    // Checked every 15 seconds while the tab is in view, and at once when the user comes back to it.
    // A hidden tab does not poll: several open tabs used to keep the one-request-at-a-time local server busy.
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refreshNotifications();
    }, 15000);
    const onVisible = () => {
      if (document.visibilityState === "visible") refreshNotifications();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.removeEventListener(NOTIF_EVENT, handleEvent);
      window.removeEventListener("storage", handleEvent);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, []);

  // Click outside to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const [snoozes, setSnoozes] = useState<Record<string, number>>(() => (typeof window === "undefined" ? {} : readSnoozes()));
  const now = Date.now();
  // Snoozed reminders are hidden until their time; once it passes they count again as unread
  const remindedIds = new Set(Object.entries(snoozes).filter(([, until]) => until <= now).map(([id]) => id));
  // The latest 50 come with every refresh; older pages are added under them on request
  const [older, setOlder] = useState<NotificationItem[]>([]);
  const [olderPage, setOlderPage] = useState(1);
  const [hasOlder, setHasOlder] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const loadOlder = async () => {
    setLoadingOlder(true);
    const res = await fetchOlderNotifications(olderPage + 1);
    setLoadingOlder(false);
    if (!res) return;
    setOlder((prev) => [...prev, ...res.items]);
    setOlderPage((p) => p + 1);
    setHasOlder(res.more);
  };
  const latestIds = new Set(notifications.map((n) => n.id));
  const all = [...notifications, ...older.filter((n, i) => !latestIds.has(n.id) && older.findIndex((x) => x.id === n.id) === i)];
  const markReadHere = (id: string) => {
    const read = (list: NotificationItem[]) => list.map((n) => (n.id === id ? { ...n, read: true } : n));
    setNotifications(read);
    setOlder(read);
  };
  const [opened, setOpened] = useState<Record<string, number>>(() => (typeof window === "undefined" ? {} : readOpened()));
  const visible = all.filter((n) => !(snoozes[n.id] > now));
  // Unread contract and ad alerts come first. The pinned set is taken when the list opens, so a notification
  // that is clicked (and turns read) keeps its place instead of dropping out of sight
  const isPinnedNow = (n: NotificationItem) => isContract(n) && (!n.read || remindedIds.has(n.id) || n.id in opened);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    if (isOpen) setPinnedIds(new Set(visible.filter(isPinnedNow).map((n) => n.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);
  const pinned = (n: NotificationItem) => pinnedIds.has(n.id) || isPinnedNow(n);
  const ordered = [...visible.filter(pinned), ...visible.filter((n) => !pinned(n))];
  const unreadCount = visible.filter((n) => !n.read || remindedIds.has(n.id)).length;

  const snooze = (e: React.MouseEvent, notif: NotificationItem) => {
    e.stopPropagation();
    const next = { ...readSnoozes(), [notif.id]: Date.now() + DAY_MS };
    localStorage.setItem(SNOOZE_KEY, JSON.stringify(next));
    setSnoozes(next);
    markNotificationRead(notif.id);
    markReadHere(notif.id);
  };
  const clearSnooze = (id: string) => {
    if (!(id in snoozes)) return;
    const next = { ...readSnoozes() };
    delete next[id];
    localStorage.setItem(SNOOZE_KEY, JSON.stringify(next));
    setSnoozes(next);
  };

  const handleItemClick = (notif: NotificationItem) => {
    if (isContract(notif) && (!notif.read || remindedIds.has(notif.id))) {
      const next = { ...readOpened(), [notif.id]: Date.now() };
      try {
        localStorage.setItem(OPENED_KEY, JSON.stringify(next));
      } catch {}
      setOpened(next);
    }
    clearSnooze(notif.id);
    markNotificationRead(notif.id);
    markReadHere(notif.id);
    const target = notificationTarget(notif);
    if (target) {
      setIsOpen(false);
      navigate({ to: target.to as any, search: target.search as any });
      if (target.search?.tab === "support") {
        openSupport();
      }
    }
  };

  const handleMarkAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    setOlder((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const getIcon = (type: NotificationItem["type"]) => {
    switch (type) {
      case "booking":
        return <Ticket className="w-4 h-4 text-emerald-600" />;
      case "trip":
        return <Compass className="w-4 h-4 text-amber-600" />;
      case "private_trip":
        return <Sparkles className="w-4 h-4 text-orange-600" />;
      case "assignment":
        return <Bus className="w-4 h-4 text-teal-600" />;
      case "chat":
        return <MessageSquare className="w-4 h-4 text-teal-600" />;
      case "offer":
        return <Tag className="w-4 h-4 text-purple-600" />;
      case "event":
        return <Megaphone className="w-4 h-4 text-orange-600" />;
      default:
        return <ShieldAlert className="w-4 h-4 text-slate-600" />;
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => {
          setIsOpen(!isOpen);
          if (!isOpen) refreshNotifications();
        }}
        className="relative p-2 sm:p-2.5 rounded-xl border border-border bg-white hover:bg-slate-50 transition cursor-pointer shadow-2xs group flex items-center justify-center"
        aria-label={isAr ? "الإشعارات والتنبيهات" : "Notifications"}
        title={isAr ? "الإشعارات والتنبيهات الحية" : "Notifications"}
      >
        <Bell className="w-4.5 h-4.5 text-slate-700 group-hover:text-primary transition" />

        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 min-w-[19px] h-[19px] px-1 rounded-full bg-red-500 text-white text-[11px] font-black flex items-center justify-center ring-2 ring-white shadow-xs animate-pulse">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        ) : (
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
        )}
      </button>

      {/* Notifications Dropdown Drawer */}
      {isOpen && (
        <div
          className={`absolute ${isAr ? "left-0" : "right-0"} mt-2 w-80 sm:w-[390px] max-w-[calc(100vw-1.5rem)] bg-white rounded-2xl shadow-md border border-slate-200 z-[120] overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 font-['Cairo',sans-serif]`}
          dir={isAr ? "rtl" : "ltr"}
        >
          {/* Header */}
          <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between gap-2 shadow-sm">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base shrink-0"><AppIcon name="bell" /></span>
              <div className="min-w-0">
                <h4 className="font-black text-xs sm:text-sm text-white truncate">
                  {isAr ? "التنبيهات والإشعارات الحية" : "Live Notifications"}
                </h4>
                <p className="text-[11px] text-teal-200/90 font-medium truncate">
                  {isAr ? "متابعة الحجوزات والتكليفات والتحديثات" : "Bookings, assignments & alerts"}
                </p>
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-[11px] font-black bg-white/20 hover:bg-white/30 text-white px-2.5 py-1.5 rounded-lg transition flex items-center gap-1 shrink-0 cursor-pointer shadow-2xs"
                title={isAr ? "تحديد كافة الإشعارات كمقروءة" : "Mark all as read"}
              >
                <Check className="w-3 h-3" />
                <span className="whitespace-nowrap">{isAr ? "تحديد الكل كمقروء" : "Mark read"}</span>
              </button>
            )}
          </div>

          {/* List of items */}
          <div className="max-h-88 overflow-y-auto divide-y divide-slate-100">
            {notifications.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2 px-4">
                <div className="w-12 h-12 mx-auto rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
                  <Bell className="w-6 h-6 text-slate-300" strokeWidth={1.5} />
                </div>
                <p className="text-xs font-bold text-slate-600">{isAr ? "لا توجد إشعارات جديدة حالياً" : "No notifications right now"}</p>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isAr
                    ? "ستظهر هنا التنبيهات المتعلقة بحجوزاتك وتكليفات الرحلات فور صدورها"
                    : "You're all caught up! Updates will appear here automatically."}
                </p>
              </div>
            ) : (
              ordered.map((item) =>
                isContract(item) && (!item.read || remindedIds.has(item.id)) ? (
                  (() => {
                    const left = contractLeft(item);
                    return (
                      <div key={item.id} className="p-3">
                        <div
                          role="button"
                          tabIndex={0}
                          onClick={() => handleItemClick(item)}
                          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), handleItemClick(item))}
                          className={`relative overflow-hidden rounded-2xl p-3.5 cursor-pointer transition hover:-translate-y-0.5 ring-1 ${left.ended ? "bg-gradient-to-l from-rose-50 to-white ring-rose-200" : "bg-gradient-to-l from-amber-50 to-white ring-amber-200"}`}
                        >
                          <div className="flex items-start gap-3">
                            <span className={`relative w-10 h-10 shrink-0 rounded-xl grid place-items-center text-white ${left.ended ? "bg-rose-500" : "bg-amber-500"}`}>
                              {isAdAlert(item) ? <Megaphone className="w-5 h-5" aria-hidden="true" /> : <FileSignature className="w-5 h-5" aria-hidden="true" />}
                              {!left.ended && <span className="absolute inset-0 rounded-xl ring-2 ring-amber-400 animate-ping opacity-40" aria-hidden="true" />}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`inline-flex items-center gap-1 text-[10.5px] font-black px-2 py-0.5 rounded-full ${left.ended ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-800"}`}>
                                  <CalendarClock className="w-3 h-3" aria-hidden="true" />
                                  {remindedIds.has(item.id) ? `تذكير · ${left.text}` : left.text}
                                </span>
                                <span className="text-[10.5px] text-slate-400 font-semibold whitespace-nowrap">{item.time}</span>
                              </div>
                              <h5 className="mt-1.5 text-[12.5px] font-black text-slate-900 leading-snug">{cleanNotifTitle(item.title)}</h5>
                              <p className="mt-0.5 text-[11.5px] text-slate-600 leading-relaxed line-clamp-2">{cleanNotifBody(item.body)}</p>
                            </div>
                          </div>
                          <div className="mt-3 flex gap-2">
                            <button type="button" onClick={(e) => { e.stopPropagation(); handleItemClick(item); }}
                              className={`flex-1 h-9 rounded-xl text-white text-[12px] font-black inline-flex items-center justify-center gap-1.5 cursor-pointer transition active:scale-95 ${left.ended ? "bg-rose-600 hover:bg-rose-700" : "bg-amber-500 hover:bg-amber-600"}`}>
                              {isAdAlert(item) ? (
                                <><Megaphone className="w-3.5 h-3.5" aria-hidden="true" /> {isAr ? "افتح الإعلان" : "Open ad"}</>
                              ) : (
                                <><FileSignature className="w-3.5 h-3.5" aria-hidden="true" /> {isAr ? "جدّد العقد" : "Renew"}</>
                              )}
                            </button>
                            <button type="button" onClick={(e) => snooze(e, item)}
                              className="h-9 px-3 rounded-xl bg-white ring-1 ring-slate-200 hover:bg-slate-50 text-slate-700 text-[12px] font-black inline-flex items-center gap-1.5 cursor-pointer transition active:scale-95">
                              <AlarmClock className="w-3.5 h-3.5" aria-hidden="true" /> {isAr ? "ذكّرني غداً" : "Tomorrow"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()
                ) : (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`p-3.5 flex items-start gap-3 transition cursor-pointer hover:bg-slate-50 ${
                    !item.read ? "bg-amber-50/50 border-s-3 border-s-[#D96B27]" : "bg-white"
                  }`}
                >
                  <div className="w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 mt-0.5 border border-slate-200/70 shadow-2xs">
                    {getIcon(item.type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2 mb-1">
                      <h5
                        className={`text-xs leading-tight ${
                          !item.read ? "text-[#0F172A] font-black" : "text-slate-700 font-bold"
                        }`}
                      >
                        {cleanNotifTitle(item.title)}
                      </h5>
                      <span className="text-[11px] text-slate-400 font-semibold shrink-0 whitespace-nowrap">
                        {item.time}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {cleanNotifBody(item.body)}
                    </p>
                    {notifCode(item) && (
                      <span dir="ltr" className="mt-1.5 inline-block rounded-md bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-black text-[#00736F]">
                        {notifCode(item)}
                      </span>
                    )}

                    {item.link && (
                      <div className="mt-1.5 flex items-center gap-1 text-[11px] text-primary font-bold">
                        <span>{isAr ? "انقر للمتابعة والتفاصيل" : "Click to view details"}</span>
                        <ExternalLink className="w-2.5 h-2.5" />
                      </div>
                    )}
                  </div>

                  {!item.read && (
                    <span className="w-2 h-2 rounded-full bg-[#D96B27] shrink-0 mt-2" />
                  )}
                </div>
              ))
            )}
            {notifications.length >= 50 && hasOlder && (
              <button type="button" onClick={loadOlder} disabled={loadingOlder}
                className="w-full py-3 text-xs font-black text-[#00736F] hover:bg-teal-50 transition cursor-pointer disabled:opacity-60">
                {loadingOlder ? (isAr ? "جارٍ التحميل…" : "Loading…") : (isAr ? "عرض الإشعارات الأقدم" : "Show older notifications")}
              </button>
            )}
          </div>

          {/* Footer: unread count */}
          <div className="p-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end text-[11px] text-slate-600 font-medium">
            {unreadCount > 0 ? (
              <span className="font-bold text-amber-700 text-[11px] bg-amber-100/80 px-2 py-0.5 rounded-full">
                {isAr ? `${unreadCount} غير مقروء` : `${unreadCount} unread`}
              </span>
            ) : (
              <span className="text-[11px] text-slate-400">{isAr ? "محدث بالكامل" : "Up to date"}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
