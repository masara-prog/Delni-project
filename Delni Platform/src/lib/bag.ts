import { useEffect, useSyncExternalStore } from "react";
import { getStoredSession, laravelRequest, type TripHighlightCategory } from "./api";

/*
 * «حقيبتي»: what the tourist put aside from «ماذا تأخذ معك» on each trip, and what they already checked.
 * A signed-in tourist's bag is on the server (tourist_bag_items), so it is the same on the website and in the app.
 * A visitor's bag stays in this browser and moves to the account when they sign in.
 */
export type BagTripType = "daily" | "weekly";
export type BagItem = { item_id: string; category: TripHighlightCategory; title: string; description?: string | null; place_name?: string | null; photo_url?: string | null; is_packed: boolean };
export type BagTrip = {
  trip_type: BagTripType; trip_id: string; trip_title: string; departure_city?: string | null; photo?: string | null;
  departure_date?: string | null; is_booked: boolean; is_past: boolean; items: BagItem[];
};
type LocalBag = { saved: string[]; done: string[] };
type State = { trips: BagTrip[] | null; failed: boolean; owner: string | null };

let state: State = { trips: null, failed: false, owner: null };
const EMPTY: State = { trips: null, failed: false, owner: null };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};

export function bagOwner(): string | null {
  const s = getStoredSession();
  return s.token && s.role === "tourist" ? String(s.user?.tourist_id || "") || null : null;
}

const localKey = (type: string, id: string) => `delni_bag_${type}_${id}`;
export function readLocalBag(type: string, id: string): LocalBag {
  try {
    const v = JSON.parse(localStorage.getItem(localKey(type, id)) || "{}");
    return { saved: Array.isArray(v.saved) ? v.saved.map(String) : [], done: Array.isArray(v.done) ? v.done.map(String) : [] };
  } catch {
    return { saved: [], done: [] };
  }
}
export function writeLocalBag(type: string, id: string, bag: LocalBag) {
  try {
    localStorage.setItem(localKey(type, id), JSON.stringify(bag));
  } catch {
    /* private mode: the bag lives only while the window is open */
  }
}

const post = (type: BagTripType, tripId: string, itemId: string, wanted: { in_bag?: boolean; is_packed?: boolean }) =>
  laravelRequest("POST", "/my/bag", { trip_type: type, trip_id: tripId, item_id: itemId, ...wanted });

/** What was put in the bag before signing in: sent to the account once, then forgotten here (kept when the server is away). */
async function moveLocalBags() {
  const keys = Object.keys(localStorage).filter((k) => /^delni_bag_(daily|weekly)_/.test(k));
  for (const k of keys) {
    const [, type, id] = k.match(/^delni_bag_(daily|weekly)_(.+)$/) as [string, BagTripType, string];
    const bag = readLocalBag(type, id);
    let sent = true;
    for (const item of bag.saved) {
      const r = await post(type, id, item, bag.done.includes(item) ? { in_bag: true, is_packed: true } : { in_bag: true });
      // body present: the server answered (for example the suggestion no longer exists), so there is nothing to retry
      if (!r.ok && !r.body) sent = false;
    }
    if (sent) localStorage.removeItem(k);
  }
}

let loading: Promise<void> | null = null;
export function loadBag(): Promise<void> {
  const owner = bagOwner();
  if (!owner) {
    if (state.owner) set(EMPTY);
    return Promise.resolve();
  }
  if (state.owner !== owner) set({ ...EMPTY, owner });
  loading ??= (async () => {
    await moveLocalBags();
    const r = await laravelRequest<BagTrip[]>("GET", "/my/bag");
    if (bagOwner() !== owner) return;
    if (r.ok && Array.isArray(r.data)) set({ trips: r.data, failed: false });
    else set({ failed: true });
  })().finally(() => {
    loading = null;
  });
  return loading;
}

const patchItem = (type: BagTripType, tripId: string, itemId: string, change: (i: BagItem) => BagItem | null) =>
  set({
    trips: (state.trips ?? [])
      .map((t) => (t.trip_type === type && t.trip_id === tripId
        ? { ...t, items: t.items.map((i) => (i.item_id === itemId ? change(i) : i)).filter((i): i is BagItem => i !== null) }
        : t))
      .filter((t) => t.items.length > 0),
  });

/** Shows the change at once, saves it, and goes back to what the server has when it was refused. Returns the error, or null. */
export async function saveBagItem(type: BagTripType, tripId: string, itemId: string, wanted: { in_bag?: boolean; is_packed?: boolean }): Promise<string | null> {
  if (wanted.in_bag === false) patchItem(type, tripId, itemId, () => null);
  else if (wanted.is_packed !== undefined) patchItem(type, tripId, itemId, (i) => ({ ...i, is_packed: wanted.is_packed! }));
  const r = await post(type, tripId, itemId, wanted);
  // A new item needs its trip and pictures from the server; after a refusal the list shows what is really saved
  if (!r.ok || wanted.in_bag) {
    if (loading) await loading;
    await loadBag();
  }
  return r.ok ? null : r.error;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** The signed-in tourist's bag. [remaining]: things of coming trips that are not checked yet. */
export function useBag() {
  const s = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(() => {
    void loadBag();
  }, []);
  const remaining = (s.trips ?? []).filter((t) => !t.is_past).reduce((n, t) => n + t.items.filter((i) => !i.is_packed).length, 0);
  return { trips: s.trips, failed: s.failed, remaining };
}
