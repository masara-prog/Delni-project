import { LARAVEL_API_URL } from "./api";

export interface TripReview {
  review_id: string;
  tourist_id?: string; // only in the admin's list: it is a passport / national number
  mine?: boolean; // written by the signed-in tourist
  tourist_name?: string;
  tourist_phone?: string;
  trip_id: string;
  stars_rating: number;
  comment_text?: string;
  guide_license_number?: string;
  created_at: string;
  trip_type?: 'daily' | 'weekly';
}

export type AnyReview = TripReview;

export async function fetchTripReviews(tripId: string, type: 'daily' | 'weekly' = 'daily'): Promise<TripReview[]> {
  if (!tripId) return [];
  try {
    const res = await fetch(`${LARAVEL_API_URL}/reviews?trip_id=${encodeURIComponent(tripId)}&type=${type}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.data && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn("Could not fetch trip reviews from DelniDB", e);
  }
  return [];
}

/** The tourist's own trip reviews (their history shows the stars they gave and lets them change them). */
export async function fetchMyTripReviews(touristId: string): Promise<TripReview[]> {
  if (!touristId) return [];
  try {
    const res = await fetch(`${LARAVEL_API_URL}/reviews?tourist_id=${encodeURIComponent(touristId)}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.data)) return data.data;
    }
  } catch {
    /* the history still shows, without the stars already given */
  }
  return [];
}

export async function submitTripReview(payload: {
  tourist_id: string;
  trip_id: string;
  type: 'daily' | 'weekly';
  stars_rating: number;
  comment_text?: string;
  guide_license_number?: string;
}): Promise<{ success: boolean; message: string; error?: string }> {
  try {
    const res = await fetch(`${LARAVEL_API_URL}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        message: data.error || "تعذر تسجيل التقييم، يرجى التأكد من الشروط.",
        error: data.error,
      };
    }

    return {
      success: true,
      message: data.message || "تم تسجيل تقييمك بنجاح! شكراً لمشاركتك.",
    };
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "حدث خطأ في الاتصال بالخادم، يرجى المحاولة لاحقاً.",
    };
  }
}

export async function fetchAllReviews(): Promise<AnyReview[]> {
  try {
    const res = await fetch(`${LARAVEL_API_URL}/reviews`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.data && Array.isArray(data.data)) {
        return data.data;
      }
    }
  } catch (e) {
    console.warn("Could not fetch all reviews from DelniDB", e);
  }
  return [];
}
