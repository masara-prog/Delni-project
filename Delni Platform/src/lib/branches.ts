import { distanceKm, placePosition, type LatLng } from "@/lib/nearby";

/** One place where a restaurant can be found: its main record, or a row of restaurant_branches. */
export type Branch = {
  id: string;
  name: string;
  city: string;
  address: string;
  mapsUrl: string;
  phone: string;
  hours: string;
  main: boolean;
};

/** The main branch (the restaurant's own city and map link) followed by its other branches, in the admin's order. */
export function restaurantBranches(r: { id: string; city: string; address?: string; mapsQuery?: string; phone?: string; hours?: string }, rows: any[] | undefined): Branch[] {
  const main: Branch = {
    id: `${r.id}-main`,
    name: "الفرع الرئيسي",
    city: r.city || "",
    address: r.address || "",
    mapsUrl: r.mapsQuery || "",
    phone: r.phone || "",
    hours: r.hours || "",
    main: true,
  };
  const others = (Array.isArray(rows) ? rows : []).map((b) => ({
    id: String(b.branch_id),
    name: String(b.branch_name || ""),
    city: String(b.city || ""),
    address: String(b.address || ""),
    mapsUrl: String(b.google_maps_url || ""),
    phone: String(b.phone_number || r.phone || ""),
    hours: String(b.working_hours || r.hours || ""),
    main: false,
  }));
  return [main, ...others];
}

export type BranchDistance = { branch: Branch; km: number | null; approx: boolean };

/** Every branch with its distance from the tourist, nearest first (no position: the admin's order, no distances). */
export function branchesByDistance(branches: Branch[], origin: LatLng | null): BranchDistance[] {
  const rows = branches.map((branch) => {
    const p = origin ? placePosition(branch.mapsUrl, branch.city) : null;
    return { branch, km: p && origin ? distanceKm(origin, p.at) : null, approx: p?.approx ?? false };
  });
  if (!origin) return rows;
  return [...rows].sort((a, b) => (a.km ?? Number.POSITIVE_INFINITY) - (b.km ?? Number.POSITIVE_INFINITY));
}

/** A Google Maps address for a branch: its own link, or a search by restaurant name and city. */
export function branchMapsHref(restaurantName: string, b: Branch): string {
  if (/^https?:\/\//i.test(b.mapsUrl)) return b.mapsUrl;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(b.mapsUrl || `${restaurantName} ${b.address} ${b.city}`)}`;
}
