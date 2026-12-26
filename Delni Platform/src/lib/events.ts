import {
  Building2,
  Drama,
  Landmark,
  Medal,
  Music,
  PartyPopper,
  Shirt,
  Sparkles,
  TreePine,
  type LucideIcon,
} from "lucide-react";
import { laravelRequest } from "@/lib/api";

/* Promotions and events sent by organisers, and their tickets (cash at the entrance). */

export type TicketType = { ticket_type_id: number; name: string; price: number; capacity_per_day: number; remaining?: number };

export type DelniEvent = {
  event_id: string;
  title: string;
  event_type: string;
  description: string;
  city: string;
  venue_name: string;
  google_maps_url?: string | null;
  start_date: string;
  end_date: string;
  opening_time?: string | null;
  closing_time?: string | null;
  closed_day?: string | null;
  cover_image: string;
  image_2?: string | null;
  image_3?: string | null;
  image_4?: string | null;
  organizer_name: string;
  organizer_type: string;
  contact_phone: string;
  discount_percentage?: number | null;
  sells_tickets: boolean;
  status: string;
  show_on_home: boolean;
  ended: boolean;
  ticket_types: TicketType[];
  min_price: number | null;
  // Admin only
  /** The advertiser account's status: «مقيّد» / «موقوف» hide all its ads from tourists */
  organizer_status?: string | null;
  contact_person?: string;
  contact_email?: string | null;
  license_number?: string | null;
  proposed_discount?: number;
  rejection_reason?: string | null;
  admin_notes?: string | null;
  checkin_code?: string | null;
  created_at?: string;
  tickets_sold?: number;
  orders_count?: number;
  tickets_entered?: number;
};

export type EventOrder = {
  order_id: string;
  event_id: string;
  tourist_id: string;
  visit_date: string;
  tickets_count: number;
  total_before_discount: number;
  discount_percentage: number;
  total_price: number;
  payment_status: "paid" | "unpaid";
  order_status: string;
  checked_in_at: string | null;
  created_at: string;
  event_title: string;
  venue_name: string;
  city: string;
  cover_image: string;
  opening_time?: string | null;
  closing_time?: string | null;
  tourist_name?: string;
  tourist_phone?: string;
  items: { name: string; quantity: number; unit_price: number }[];
};

export const EVENT_TYPES: { ar: string; en: string; icon: LucideIcon }[] = [
  { ar: "معرض", en: "Exhibition", icon: Building2 },
  { ar: "مهرجان", en: "Festival", icon: PartyPopper },
  { ar: "حفل", en: "Concert", icon: Music },
  { ar: "عرض أزياء", en: "Fashion show", icon: Shirt },
  { ar: "متحف", en: "Museum", icon: Landmark },
  { ar: "حديقة", en: "Park", icon: TreePine },
  { ar: "فعالية ثقافية", en: "Cultural event", icon: Drama },
  { ar: "فعالية رياضية", en: "Sports event", icon: Medal },
  { ar: "أخرى", en: "Other", icon: Sparkles },
];
export const ORGANIZER_TYPES = ["جهة حكومية", "شركة خاصة", "جمعية أهلية", "فرد"];

export function eventTypeInfo(type: string) {
  return EVENT_TYPES.find((t) => t.ar === type) ?? EVENT_TYPES[EVENT_TYPES.length - 1];
}

export function eventPhotos(e: Pick<DelniEvent, "cover_image" | "image_2" | "image_3" | "image_4">): string[] {
  return [e.cover_image, e.image_2, e.image_3, e.image_4].filter((p): p is string => !!p && p.trim().length > 0);
}

const MONTHS = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-28" → «28 ديسمبر» (with the year when it is not this year). */
export function formatDay(iso: string, isAr = true): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  const thisYear = new Date().getFullYear() === y;
  return isAr ? `${d} ${MONTHS[m - 1]}${thisYear ? "" : ` ${y}`}` : `${MONTHS_EN[m - 1]} ${d}${thisYear ? "" : `, ${y}`}`;
}

export function eventDates(e: Pick<DelniEvent, "start_date" | "end_date">, isAr = true): string {
  if (e.start_date === e.end_date) return formatDay(e.start_date, isAr);
  return isAr ? `من ${formatDay(e.start_date)} إلى ${formatDay(e.end_date)}` : `${formatDay(e.start_date, false)} – ${formatDay(e.end_date, false)}`;
}

export function eventTime(e: Pick<DelniEvent, "opening_time" | "closing_time">, isAr = true): string {
  const t = (hhmm?: string | null) => {
    if (!hhmm) return "";
    const [h, m] = hhmm.split(":").map(Number);
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? (isAr ? "ص" : "am") : isAr ? "م" : "pm"}`;
  };
  if (!e.opening_time) return "";
  return e.closing_time ? `${t(e.opening_time)} – ${t(e.closing_time)}` : t(e.opening_time);
}

export const money = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(2)} د.ل`;

/** Today's date in Libya (YYYY-MM-DD), the first day a ticket can be booked for. */
export function libyaToday(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tripoli" }).format(new Date());
}

/* ---------------- API ---------------- */

const fail = (r: { ok: boolean; error?: string }) => ({ success: false as const, error: ("error" in r && r.error) || "لم يُحفظ الطلب، حاول مرة أخرى" });

export async function apiGetEvents(all = false): Promise<DelniEvent[] | null> {
  const res = await laravelRequest<DelniEvent[]>("GET", all ? "/events?all=1" : "/events");
  return res.ok && Array.isArray(res.data) ? res.data : null;
}

export async function apiEventAvailability(eventId: string, date: string) {
  const res = await laravelRequest<{ date: string; types: TicketType[] }>("GET", `/events/${encodeURIComponent(eventId)}/availability?date=${date}`);
  return res.ok && res.data ? { success: true as const, data: res.data } : fail(res);
}

export async function apiSubmitEventRequest(body: Record<string, unknown>) {
  const res = await laravelRequest<{ event_id: string }>("POST", "/events/requests", body, 60000);
  return res.ok ? { success: true as const, message: String(res.body?.message || ""), data: res.data } : fail(res);
}

/** An advertiser (شريك إعلاني) sends an ad; the organiser data come from their account, and it waits for review */
export async function apiAdvertiserCreateEvent(body: Record<string, unknown>) {
  const res = await laravelRequest<{ event_id: string }>("POST", "/my/events", body, 60000);
  return res.ok ? { success: true as const, message: String(res.body?.message || ""), data: res.data } : fail(res);
}

/** The admin adds an event; it is published at once */
export async function apiCreateEvent(body: Record<string, unknown>) {
  const res = await laravelRequest<DelniEvent>("POST", "/events", body, 60000);
  return res.ok && res.data ? { success: true as const, message: String(res.body?.message || ""), data: res.data } : fail(res);
}

export async function apiBookEventTickets(eventId: string, visitDate: string, items: { ticket_type_id: number; quantity: number }[]) {
  const res = await laravelRequest<EventOrder>("POST", `/events/${encodeURIComponent(eventId)}/tickets`, { visit_date: visitDate, items });
  return res.ok && res.data ? { success: true as const, data: res.data } : fail(res);
}

export async function apiMyEventTickets(): Promise<EventOrder[] | null> {
  const res = await laravelRequest<EventOrder[]>("GET", "/my/event-tickets");
  return res.ok && Array.isArray(res.data) ? res.data : null;
}

export async function apiCancelEventTicket(orderId: string) {
  const res = await laravelRequest<EventOrder>("POST", `/my/event-tickets/${encodeURIComponent(orderId)}/cancel`, {});
  return res.ok && res.data ? { success: true as const, data: res.data } : fail(res);
}

export async function apiReviewEvent(eventId: string, body: Record<string, unknown>) {
  const res = await laravelRequest<DelniEvent>("POST", `/events/${encodeURIComponent(eventId)}/review`, body);
  return res.ok && res.data ? { success: true as const, data: res.data, message: String(res.body?.message || "") } : fail(res);
}

export async function apiEventOrders(eventId: string): Promise<EventOrder[] | null> {
  const res = await laravelRequest<EventOrder[]>("GET", `/events/${encodeURIComponent(eventId)}/orders`);
  return res.ok && Array.isArray(res.data) ? res.data : null;
}

export async function apiCheckinEvent(key: string) {
  const res = await laravelRequest<{ event_id: string; title: string; venue_name: string; city: string; cover_image: string; today: string; tickets_today: number; entered_today: number }>(
    "GET", `/event-checkin/${encodeURIComponent(key)}`);
  return res.ok && res.data ? { success: true as const, data: res.data } : fail(res);
}

export async function apiFindEventTicket(code: string, key?: string) {
  const res = await laravelRequest<EventOrder>("GET", `/event-tickets/${encodeURIComponent(code)}${key ? `?key=${encodeURIComponent(key)}` : ""}`);
  return res.ok && res.data ? { success: true as const, data: res.data } : fail(res);
}

export async function apiCheckinEventTicket(code: string, key?: string) {
  const res = await laravelRequest<EventOrder>("POST", `/event-tickets/${encodeURIComponent(code)}/checkin`, key ? { key } : {});
  return res.ok && res.data ? { success: true as const, data: res.data, message: String(res.body?.message || "") } : fail(res);
}
