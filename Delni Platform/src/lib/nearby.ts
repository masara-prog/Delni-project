/**
 * "Near me" for the hotels and restaurants pages.
 *
 * A place's position comes from its map link when the link carries coordinates (Google ?q=lat,lng / @lat,lng /
 * !3d..!4d.., Bing cp=lat~lng), otherwise from the centre of its city (the distance is then approximate).
 * The tourist's position comes from the browser (GPS), or from the city they pick when the browser cannot locate them
 * (permission refused, or the page opened over plain http on the network, where browsers block location).
 */
import { useCallback, useEffect, useRef, useState } from "react";

export type LatLng = { lat: number; lng: number };

type City = { ar: string; en: string; aliases?: string[]; at: LatLng };

// City centres (approximate), Arabic first: the names stored with hotels and restaurants
export const LIBYA_CITIES: City[] = [
  { ar: "طرابلس", en: "Tripoli", at: { lat: 32.8872, lng: 13.1913 } },
  { ar: "تاجوراء", en: "Tajoura", at: { lat: 32.8817, lng: 13.35 } },
  { ar: "جنزور", en: "Janzour", at: { lat: 32.817, lng: 13.02 } },
  { ar: "بنغازي", en: "Benghazi", at: { lat: 32.1167, lng: 20.0667 } },
  { ar: "مصراتة", en: "Misrata", aliases: ["مصراته"], at: { lat: 32.3754, lng: 15.0925 } },
  { ar: "الزاوية", en: "Zawiya", aliases: ["الزاويه"], at: { lat: 32.7571, lng: 12.7276 } },
  { ar: "صبراتة", en: "Sabratha", aliases: ["صبراته"], at: { lat: 32.7933, lng: 12.4885 } },
  { ar: "زوارة", en: "Zuwara", aliases: ["زواره"], at: { lat: 32.9312, lng: 12.082 } },
  { ar: "الخمس", en: "Al-Khoms", aliases: ["Khoms", "لبدة", "Leptis"], at: { lat: 32.6486, lng: 14.2619 } },
  { ar: "زليتن", en: "Zliten", at: { lat: 32.4674, lng: 14.5687 } },
  { ar: "ترهونة", en: "Tarhuna", aliases: ["ترهونه"], at: { lat: 32.435, lng: 13.6332 } },
  { ar: "بني وليد", en: "Bani Walid", at: { lat: 31.7566, lng: 13.9942 } },
  { ar: "غريان", en: "Gharyan", at: { lat: 32.1722, lng: 13.0203 } },
  { ar: "يفرن", en: "Yefren", at: { lat: 32.0628, lng: 12.5267 } },
  { ar: "نالوت", en: "Nalut", at: { lat: 31.8685, lng: 10.9812 } },
  { ar: "غدامس", en: "Ghadames", at: { lat: 30.1337, lng: 9.5007 } },
  { ar: "سرت", en: "Sirte", at: { lat: 31.2089, lng: 16.5887 } },
  { ar: "هون", en: "Hun", at: { lat: 29.1268, lng: 15.9477 } },
  { ar: "سبها", en: "Sabha", at: { lat: 27.0377, lng: 14.4283 } },
  { ar: "براك", en: "Brak", at: { lat: 27.5496, lng: 14.2776 } },
  { ar: "أوباري", en: "Ubari", aliases: ["اوباري"], at: { lat: 26.5903, lng: 12.7751 } },
  { ar: "مرزق", en: "Murzuq", at: { lat: 25.9155, lng: 13.9184 } },
  { ar: "غات", en: "Ghat", at: { lat: 24.9647, lng: 10.1728 } },
  { ar: "الكفرة", en: "Kufra", at: { lat: 24.1997, lng: 23.2905 } },
  { ar: "أجدابيا", en: "Ajdabiya", aliases: ["اجدابيا"], at: { lat: 30.7554, lng: 20.2263 } },
  { ar: "جالو", en: "Jalo", at: { lat: 29.0331, lng: 21.5482 } },
  { ar: "المرج", en: "Al Marj", aliases: ["Marj"], at: { lat: 32.4925, lng: 20.8312 } },
  { ar: "البيضاء", en: "Al Bayda", aliases: ["البيضا"], at: { lat: 32.7627, lng: 21.7551 } },
  { ar: "شحات", en: "Shahhat", aliases: ["Cyrene", "قورينا", "الجبل الأخضر"], at: { lat: 32.8281, lng: 21.8622 } },
  { ar: "درنة", en: "Derna", aliases: ["درنه"], at: { lat: 32.7648, lng: 22.6367 } },
  { ar: "طبرق", en: "Tobruk", at: { lat: 32.0836, lng: 23.9764 } },
];

const NEAR_RADIUS_KM = 50;

const valid = (lat: number, lng: number) =>
  Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0);

/** The coordinates written in a map link, or null (search links and short links such as maps.app.goo.gl carry none). */
export function coordsFromMapsUrl(url?: string | null): LatLng | null {
  if (!url) return null;
  let s = String(url);
  try {
    s = decodeURIComponent(s);
  } catch {}
  const num = "(-?\\d{1,3}(?:\\.\\d+)?)";
  const patterns = [
    new RegExp(`!3d${num}!4d${num}`), // Google place data
    new RegExp(`@${num},${num}`), // Google /@lat,lng,zoom
    new RegExp(`[?&](?:q|query|ll|sll|daddr|destination|center)=${num}\\s*,\\s*${num}`), // Google ?q=lat,lng
    new RegExp(`[?&]cp=${num}[~,]${num}`), // Bing cp=lat~lng
    new RegExp(`ppois=${num}_${num}`), // Bing pinned place
  ];
  for (const re of patterns) {
    const m = s.match(re);
    if (m) {
      const lat = parseFloat(m[1]);
      const lng = parseFloat(m[2]);
      if (valid(lat, lng)) return { lat, lng };
    }
  }
  return null;
}

const norm = (s: string) => s.toLowerCase().replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();

/** The city entry a stored city name refers to (Arabic or English, "طرابلس - قرجي" still finds طرابلس). */
export function findCity(name?: string | null): City | undefined {
  if (!name) return undefined;
  const n = norm(name);
  const names = (c: City) => [c.ar, c.en, ...(c.aliases || [])].map(norm);
  // An exact name first, so "هون" is not taken for "ترهونة" (which contains it)
  return LIBYA_CITIES.find((c) => names(c).includes(n)) || LIBYA_CITIES.find((c) => names(c).some((a) => n.includes(a)));
}

/** Where a place is: its map link's coordinates, else its city's centre (approx = true). */
export function placePosition(mapsUrl?: string | null, city?: string | null): { at: LatLng; approx: boolean } | null {
  const exact = coordsFromMapsUrl(mapsUrl);
  if (exact) return { at: exact, approx: false };
  const c = findCity(city);
  return c ? { at: c.at, approx: true } : null;
}

/**
 * How far a whole city's group of places is: the middle (median) distance of its places, not the nearest one, so a
 * place entered with the wrong city (e.g. a Tripoli address under «بنغازي») does not pull the whole city to the top.
 */
export function cityDistance(kms: number[]): number {
  const known = kms.filter(Number.isFinite).sort((a, b) => a - b);
  if (!known.length) return Number.POSITIVE_INFINITY;
  const mid = Math.floor(known.length / 2);
  return known.length % 2 ? known[mid] : (known[mid - 1] + known[mid]) / 2;
}

/** Great-circle distance in kilometres. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const R = 6371;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function formatDistance(km: number, approx: boolean, isAr: boolean): string {
  // An approximate distance comes from city centres: under 2 km it only means "the same city", not "0 m away"
  if (approx && km < 2) return isAr ? "في مدينتك" : "In your city";
  const value = km < 1 ? (isAr ? `${Math.round(km * 1000)} م` : `${Math.round(km * 1000)} m`) : `${km < 10 ? km.toFixed(1) : Math.round(km)} ${isAr ? "كم" : "km"}`;
  return `${approx ? "≈ " : ""}${value}`;
}

export type Distance = { km: number; approx: boolean };

/**
 * Orders places nearest first. With `limitToRadius` only places within 50 km are kept; when none is that close, every
 * place is kept (still nearest first) and `widened` says so. Places whose position is unknown come last.
 */
export function orderByDistance<T>(
  items: T[],
  idOf: (t: T) => string,
  whereIs: (t: T) => { mapsUrl?: string | null; city?: string | null },
  origin: LatLng | null,
  limitToRadius: boolean,
): { items: T[]; distances: Map<string, Distance>; widened: boolean; radiusKm: number } {
  const distances = new Map<string, Distance>();
  if (!origin) return { items, distances, widened: false, radiusKm: NEAR_RADIUS_KM };
  for (const t of items) {
    const w = whereIs(t);
    const p = placePosition(w.mapsUrl, w.city);
    if (p) distances.set(idOf(t), { km: distanceKm(origin, p.at), approx: p.approx });
  }
  const km = (t: T) => distances.get(idOf(t))?.km ?? Number.POSITIVE_INFINITY;
  const sorted = [...items].sort((a, b) => km(a) - km(b));
  if (!limitToRadius) return { items: sorted, distances, widened: false, radiusKm: NEAR_RADIUS_KM };
  const near = sorted.filter((t) => km(t) <= NEAR_RADIUS_KM);
  return near.length > 0
    ? { items: near, distances, widened: false, radiusKm: NEAR_RADIUS_KM }
    : { items: sorted, distances, widened: sorted.length > 0, radiusKm: NEAR_RADIUS_KM };
}

export type NearbyStatus = "idle" | "locating" | "ready" | "denied" | "unsupported";
export type NearbyState = {
  status: NearbyStatus;
  origin: LatLng | null;
  source: { kind: "gps" } | { kind: "city"; name: string } | null;
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  locate: () => void;
  chooseCity: (ar: string) => void;
};

const STORE_KEY = "dalni_my_location";

/**
 * The tourist's position for this browsing session. `active` turns true once a category is chosen: the position is
 * asked for then (once), so the list that appears is already the nearest places.
 */
export function useNearby(active: boolean): NearbyState {
  const [status, setStatus] = useState<NearbyStatus>("idle");
  const [origin, setOrigin] = useState<LatLng | null>(null);
  const [source, setSource] = useState<NearbyState["source"]>(null);
  const [enabled, setEnabled] = useState(true);
  const asked = useRef(false);

  // A position chosen earlier in this session (GPS or city) is reused on the other page
  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
      if (saved && valid(saved.lat, saved.lng)) {
        setOrigin({ lat: saved.lat, lng: saved.lng });
        setSource(saved.city ? { kind: "city", name: saved.city } : { kind: "gps" });
        setStatus("ready");
        asked.current = true;
      }
    } catch {}
  }, []);

  const remember = (at: LatLng, city?: string) => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({ ...at, city: city || null }));
    } catch {}
  };

  const locate = useCallback(() => {
    asked.current = true;
    if (typeof window === "undefined" || !("geolocation" in navigator) || !window.isSecureContext) {
      setStatus("unsupported");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const at = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setOrigin(at);
        setSource({ kind: "gps" });
        setStatus("ready");
        setEnabled(true);
        remember(at);
      },
      (err) => setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "unsupported"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  }, []);

  const chooseCity = useCallback((ar: string) => {
    const c = LIBYA_CITIES.find((x) => x.ar === ar);
    if (!c) return;
    asked.current = true;
    setOrigin(c.at);
    setSource({ kind: "city", name: c.ar });
    setStatus("ready");
    setEnabled(true);
    remember(c.at, c.ar);
  }, []);

  useEffect(() => {
    if (active && !asked.current) locate();
  }, [active, locate]);

  return { status, origin, source, enabled, setEnabled, locate, chooseCity };
}
