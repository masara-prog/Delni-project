import { platformConfirm, platformNotify } from "@/components/PlatformAlert";
import { AccountEditModal, AdminAdvertisersSection, EditAccountButton, driverEdit, guideEdit, touristEdit, type AccountEdit } from "@/components/AdminAccountEdit";
import { searchParam } from "@/lib/searchParam";
import { registrationRank, dateFromId, newestFirst } from "@/lib/registrationRank";
import { ChipFiltered, type ChipGroup } from "@/components/ChipFilters";
import { RowNo } from "@/components/RowNo";
import { RouteChangeNoteField, RouteCitiesField, readRouteCities } from "@/components/RouteCities";
import { DriverListToolbar, EntityListToolbar, LicenceBadge, filterBy, filterDrivers, licenceRowClass, useScrollToRow } from "@/components/DriverListTools";
import { licenceState } from "@/lib/licence";
import { TimeGreeting } from "@/components/TimeGreeting";
import { createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { useState, useMemo, useEffect, useRef, type ReactNode } from "react";
import { Backpack, Camera as CameraIcon, Gem, Gift, Printer, Megaphone, ShoppingBag, Building2, Camera, CarFront, Check, ConciergeBell, Dumbbell, FileText, Landmark, MapPin, Sparkles, Star, Tent, Umbrella, UtensilsCrossed, Waves, Wifi } from "lucide-react";
import { Badge, DashboardShell, SectionCard, StatCard, type NavItem } from "@/components/DashboardShell";
import { AdminMallsSection } from "@/components/AdminMalls";
import { AdminExploreSection } from "@/components/AdminExplore";
import { AdminExperiencesSection, AdminSouvenirsSection } from "@/components/AdminContent";
import { AdminTripHighlights, TakeAlongField, syncTakeAlong, useTakeRows, validateTakeRows } from "@/components/AdminTripHighlights";
import { AdminRestaurantBranches, RestaurantBranchesField, syncBranchRows, useBranchRows, validateBranchRows } from "@/components/AdminRestaurantBranches";
import { AddEventModal, AdminEventsSection } from "@/components/AdminEvents";
import { BusTrackerModal } from "@/components/BusTrackerModal";
import { EventTicket } from "@/components/EventDetailsModal";
import { apiCheckinEventTicket, apiFindEventTicket, apiGetEvents, type EventOrder } from "@/lib/events";
import { useLanguage } from "@/lib/i18n";
import { 
  getStoredSession, 
  apiGetAdminDashboard,
  apiGetPrivateTrips, 
  apiVerifyGuide, 
  apiCreateDailyTrip,
  apiUpdateDailyTrip,
  apiCancelDailyTrip,
  apiGetDailyTrips,
  apiCreateWeeklyTrip,
  apiUpdateWeeklyTrip,
  apiCancelWeeklyTrip,
  apiGetWeeklyTrips,
  apiCreateDailyOffer,
  apiEndDailyOffer,
  apiCreateWeeklyOffer,
  apiEndWeeklyOffer,
  apiGetDailyOffers,
  apiGetWeeklyOffers,
  apiReviewPrivateTrip,
  apiGetPrivateTripGuideOptions,
  apiGetPrivateTripVehicleOptions,
  type BlockingGuideTrip,
  getAllGuides, 
  getTransportCompanies,
  saveTransportCompanies,
  addTransportCompany,
  updateTransportCompany,
  getDrivers,
  getVehicles,
  apiSetBookingPayment,
  apiSetBookingAttendance,
  apiCheckInBooking,
  apiFindTicket,
  laravelRequest,
  apiGetHotels,
  apiGetPlaces,
  apiGetRestaurants,
  apiSaveHotel,
  apiSaveRestaurant,
  apiGetAdmins,
  apiCreateAdmin,
  apiUpdateAdminPermissions,
  apiDeleteAdmin,
  type AdminAccount,
} from "@/lib/api";
import { TOUR_GUIDES_DATA, formatWorkingDays, REGIONS_MAP, formatOperatingRegions } from "@/lib/guidesData";
import { getChatSessions as getAllChatSessions, saveChatSessions, sendAdminReply, pullAdminSessions, markAdminSessionRead } from "@/lib/supportChat";

import { AppIcon } from "@/components/AppIcon";
import { ETicket, printTicket } from "@/components/ETicket";
// Conversations opened by platform users (the admin's own test conversations are not shown)
const getChatSessions = () => getAllChatSessions().filter((s) => !s.id.startsWith("session-admin-") && s.recipient_role !== "admin");
import type {
  TransportationCompany,
  Driver as DbDriver,
  TourGuide as DbTourGuide,
  Vehicle as DbVehicle,
  DailyTrip as DbDailyTrip,
  WeeklyTrip as DbWeeklyTrip,
  PrivateTrip as DbPrivateTrip,
  Hotel as DbHotel,
  RestaurantCafe as DbRestaurantCafe,
  PlaceTourist as DbPlaceTourist,
  OfferDailyTrip,
  OfferWeeklyTrip,
  BookingDaily,
  BookingWeekly,
} from "@/lib/dbSchema";
import { VehicleDetailsModal, type VehicleDetailsData } from "@/components/VehicleDetailsModal";
import { fileToCompressedDataUrl } from "@/lib/imageCompress";
import { splitTripNotes } from "@/lib/privateTripNotes";

export const formatTripDate = (rawDate?: string | null): string => {
  if (!rawDate) return "غير محدد";
  try {
    const cleanStr = String(rawDate).split("T")[0];
    const parts = cleanStr.split("-");
    if (parts.length === 3) {
      const [y, m, d] = parts.map(Number);
      const dateObj = new Date(y, m - 1, d);
      if (!isNaN(dateObj.getTime())) {
        return dateObj.toLocaleDateString("ar-LY", {
          year: "numeric",
          month: "long",
          day: "numeric",
        });
      }
    }
    return cleanStr;
  } catch {
    return String(rawDate);
  }
};

// A landmark's name, with its city only when the city differs (landmarks are often named after their city)
// The tourist's needs and the admin's notes as two tidy lists (never the raw stored text)
function TripNotesBox({ raw }: { raw: unknown }) {
  const { customerNeeds, adminNotes } = splitTripNotes(raw);
  if (customerNeeds.length === 0 && adminNotes.length === 0) return null;
  const Group = ({ title, icon, items, tone }: { title: string; icon: ReactNode; items: string[]; tone: "amber" | "blue" }) => (
    <div className={tone === "amber" ? "rounded-xl border border-amber-200/70 bg-amber-50/60 p-3" : "rounded-xl border border-teal-200/70 bg-teal-50/50 p-3"}>
      <div className={`flex items-center gap-1.5 text-[11px] font-black mb-2 ${tone === "amber" ? "text-amber-900" : "text-teal-900"}`}>
        <span aria-hidden="true">{icon}</span>
        <span>{title}</span>
        <span className="mr-auto rounded-full bg-white/80 px-2 py-0.5 text-[11px] font-bold text-slate-500">{items.length}</span>
      </div>
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={i} className="flex items-start gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold leading-relaxed text-slate-800 shadow-2xs">
            <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone === "amber" ? "bg-amber-500" : "bg-teal-500"}`} aria-hidden="true" />
            <span className="min-w-0 break-words">{it}</span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className={`grid gap-2 ${customerNeeds.length > 0 && adminNotes.length > 0 ? "sm:grid-cols-2" : ""}`}>
      {customerNeeds.length > 0 && <Group title="متطلبات السائح" icon={<AppIcon name="pen" />} items={customerNeeds} tone="amber" />}
      {adminNotes.length > 0 && <Group title="ملاحظات الإدارة" icon={<AppIcon name="folder" />} items={adminNotes} tone="blue" />}
    </div>
  );
}

function placeLabel(pl: any): string {
  const name = String(pl?.place_name || pl?.name || pl?.city || "").trim();
  const city = String(pl?.city || "").trim();
  return city && city !== name ? `${name} (${city})` : name;
}

export const Route = createFileRoute("/dashboard/admin")({
  head: () => ({
    meta: [
      { title: "لوحة الإدارة الشاملة | منصة دلّني" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminDashboard,
});

/* ============ TYPES ============ */
type Company = { 
  id?: string | null; 
  contract_number: string; 
  name: string; 
  company_name?: string;
  phone: string; 
  phone_number?: string;
  address: string; 
  city?: string | null;
  email?: string | null; 
  pass?: string | null; 
  password?: string | null; 
  total_vehicles?: number | null; 
  available_cars?: number | null;
contract_start_date?: string | null; 
  contract_end_date?: string | null; 
  status?: "موثق" | "بانتظار" | "مرفوض" | string;
  verification_status?: "موثق" | "بانتظار التوثيق" | "بانتظار" | "مرفوض" | string | null;
  google_maps_url?: string | null;
};

type Driver = { 
  current_trip_stage?: string | null; // drivers.current_trip_stage, reported by the driver
  driver_license_number: string; 
  full_name: string; 
  phone_number: string; 
  national_id_or_passport?: string; 
  license_date_valid?: string; 
  contract_number?: string; 
  assigned_vehicle_plate?: string | null; 
  email?: string; 
  company_name?: string | null; 
  account_status?: "نشط" | "معلق" | "موقوف" | string | null;
  operational_status?: string | null;
};

type Guide = {
  gender?: string;
  birth_date?: string; 
  license_number: string; 
  full_name: string; 
  title?: string;
  avatar?: string;
  phone_number: string; 
  years_of_experience: number; 
  certificate: string; 
  certificate_name?: string;
  digital_certificate_file?: string; 
  bio?: string; 
  speaks_english?: boolean; 
  speaks_french?: boolean; 
  speaks_italian?: boolean; 
  verification_status?: "موثق" | "بانتظار التوثيق" | "مرفوض" | string; 
  email?: string; 
  daily_rate?: number; 
  price_per_day?: number;
  primaryRegion?: string;
  operating_regions?: string | string[];
  working_days?: string | string[];
  places?: any[];
  place_ids?: string[];
  total_tours_completed?: number;
  city?: string | null;
  license_expiry_date?: string | null;
  availability_status?: string | null;
};

type Vehicle = { 
  plate_number: string; 
  company_id?: string | null; 
  contract_number?: string | null;
  company_name?: string | null; 
  city?: string | null;
  company_city?: string | null;
  vehicle_type: string; 
  capacity?: number | null; 
  seating_capacity?: number | null;
  daily_rate?: number | null; 
  status?: "جاهزة" | "في رحلة" | "صيانة" | string | null; 
  vehicle_status?: string | null;
};

type DailyTrip = {
  guide_approval_status?: string | null; // daily_trips.guide_approval_status 
  guide_reply_expired?: boolean; // the guide did not answer within 24 hours
  id: string; 
  daily_trip_id?: string;
  title: string; 
  trip_title?: string;
  description: string; 
  price_per_seat: number; 
  max_capacity: number; 
  available_seats: number; 
  bookings_count: number; 
  rating_avg: number; 
  guide_license?: string; 
  guide_license_number?: string;
  vehicle_plates?: string[]; 
  is_active: boolean; 
  photo?: string; 
  recurring_days?: string[] | string; 
  bus_capacity?: 15 | 25 | 50; 
  destination?: string; 
  destination_city?: string;
  destinations?: string[];
  place_ids?: string[];
  places?: any[];
  departure_city?: string; 
  gallery?: string;
  images?: string[];
  vehicle_plate?: string | null;
  restaurant_id?: string | null;
  itinerary_steps?: any;
};

type WeeklyTrip = { 
  guide_approval_status?: string | null; // weekly_trips.guide_approval_status
  guide_reply_expired?: boolean; // the guide did not answer within 24 hours
  id: string; 
  weekly_trip_id?: string;
  title: string; 
  trip_title?: string;
  start_date?: string; 
  end_date?: string; 
  seat_per_price: number; 
  max_capacity: number; 
  available_seats?: number; 
  bookings_count: number; 
  rating_avg: number; 
  guide_license?: string; 
  guide_license_number?: string;
  vehicle_plates?: string[]; 
  is_active: boolean; 
  photo?: string; 
  weekly_day?: string; 
  bus_capacity?: 15 | 25 | 50; 
  destinations?: string[]; 
  destination_region?: string;
  departure_city?: string; 
  destination?: string; 
  hotel_id?: string | null; 
  hotel_ids?: string[];
  gallery?: string;
  images?: string[];
  vehicle_plate?: string | null;
  restaurant_id?: string | null;
  restaurant_ids?: string[];
  itinerary_steps?: any;
};

type PrivateTripRequest = { 
  private_trip_id: string; 
  customer_name?: string; 
  customer_phone?: string; 
  customer_email?: string;
  customer_description?: string; 
  preferred_start_date: string; 
  departure_city?: string | null; // طرابلس | بنغازي
  duration_days: number; 
  number_of_companions: number; 
  quoted_price?: number; 
  additional_expenses?: number;
  admin_itinerary_plan?: string; 
  assigned_guide?: string; 
  assigned_guide_license?: string;
  guide_license_number?: string;
  guide_name?: string;
  guide_phone?: string;
  guide_daily_rate?: number;
  assigned_vehicle?: string; 
  assigned_vehicle_plate?: string;
  vehicle_plate?: string;
  vehicle_model?: string;
  vehicle_capacity?: number;
  vehicle_daily_rate?: number;
  vehicle_image?: string;
  vehicle_status?: string;
  transport_company_name?: string;
  transport_company_phone?: string;
  customer_requirements?: string;
  status_order: "قيد الدراسة" | "بانتظار رد المرشد" | "اعتذر المرشد" | "بانتظار تأكيد السائح" | "مؤكدة" | "مرفوضة من الأدمن" | "مرفوضة من السائح" | "ملغية" | "ملغاة من السائح" | string; 
  tourist_id?: string;
  places?: any[];
  place_ids?: string[];
  hotels?: any[];
  hotel_ids?: string[];
  stations?: any[];
};

// DelniDB rows (from Laravel) -> the admin view models; every stored field is kept so edit forms see real values
function mapCompanyRow(c: any) {
  return {
    ...c,
    id: c.contract_number,
    name: c.company_name,
    phone: c.phone_number,
    // The company location is stored in google_maps_url
    address: c.google_maps_url || "",
    city: c.city || "طرابلس",
    email: c.email || "",
    status: c.verification_status || "موثق",
    verification_status: c.verification_status || "موثق",
  };
}

function mapDriverRow(d: any) {
  return {
    ...d,
    assigned_vehicle_plate: d.assigned_vehicle_plate || "",
    email: d.email || "",
    account_status: d.account_status || "نشط",
    operational_status: d.operational_status || "متاح",
    company_name: d.company_name || "",
  };
}

function mapVehicleRow(v: any) {
  return {
    ...v,
    company_id: v.contract_number,
    company_name: v.company_name || "",
    vehicle_type: v.vehicle_type || "حافلة سياحية",
    capacity: v.seating_capacity,
    daily_rate: Number(v.daily_rate) || 0,
    vehicle_status: v.vehicle_status || "جاهزة",
    status: v.vehicle_status || "جاهزة",
  };
}

function mapHotelRow(h: any): Hotel {
  return {
    id: h.hotel_id,
    hotel_id: h.hotel_id,
    created_at: h.created_at,
    name: h.hotel_name,
    city: h.city,
    address: "",
    phone: h.phone_number || "",
    whatsapp: h.phone_number || "",
    stars: Number(h.star_rating) || 4,
    bookings_count: 0,
    rating_avg: Number(h.rating_avg) || 0,
    partnership_status: h.partnership_status || "نشط",
    property_type: h.property_type || "hotel",
    discount_percentage: Number(h.discount_percentage) || 0,
    description: h.description || "",
    working_hours: h.working_hours || "",
    google_maps_url: h.google_maps_url || "",
    amenities: Array.isArray(h.amenities) ? h.amenities : [],
    contract_start_date: h.contract_start_date || "",
    contract_end_date: h.contract_end_date || "",
    hotel_photo_1: h.hotel_photo_1 || "",
    hotel_photo_2: h.hotel_photo_2 || "",
    hotel_photo_3: h.hotel_photo_3 || "",
    hotel_photo_4: h.hotel_photo_4 || "",
    hotel_photo_5: h.hotel_photo_5 || "",
  };
}

function mapRestaurantRow(r: any): Restaurant {
  return {
    id: r.facility_id,
    facility_id: r.facility_id,
    created_at: r.created_at,
    name: r.facility_name,
    type: r.facility_type || "مطعم",
    city: r.city,
    address: "",
    phone: r.phone_number || "",
    whatsapp: r.phone_number || "",
    rating_avg: Number(r.rating_avg) || 0,
    partnership_status: r.partnership_status || "نشط",
    discount_percentage: Number(r.discount_percentage) || 0,
    description: r.description || "",
    working_hours: r.working_hours || "",
    google_maps_url: r.google_maps_url || "",
    features: Array.isArray(r.features) ? r.features : [],
    contract_start_date: r.contract_start_date || "",
    contract_end_date: r.contract_end_date || "",
    facility_image_1: r.facility_image_1 || "",
    facility_image_2: r.facility_image_2 || "",
    facility_image_3: r.facility_image_3 || "",
    facility_image_4: r.facility_image_4 || "",
    facility_image_5: r.facility_image_5 || "",
  };
}

function mapGuideRow(g: any): Guide {
  return {
    license_number: g.license_number,
    full_name: g.full_name,
    title: g.title || "",
    avatar: g.avatar || "",
    phone_number: g.phone_number,
    years_of_experience: Number(g.years_of_experience) || 2,
    certificate: g.certificate || "ترخيص رسمي صادر من وزارة السياحة والآثار",
    certificate_name: g.certificate_name,
    digital_certificate_file: g.digital_certificate_file,
    bio: g.bio || "",
    speaks_english: Boolean(g.speaks_english),
    speaks_french: Boolean(g.speaks_french),
    speaks_italian: Boolean(g.speaks_italian),
    verification_status: g.verification_status || "قيد المراجعة",
    email: g.email,
    daily_rate: Number(g.price_per_day) || 0,
    price_per_day: Number(g.price_per_day) || 0,
    primaryRegion: Array.isArray(g.operating_regions) ? (g.operating_regions[0] || "") : (g.operating_regions || ""),
    operating_regions: g.operating_regions || [],
    working_days: g.working_days || [],
    places: g.places || [],
    place_ids: g.place_ids || [],
    total_tours_completed: Number(g.total_tours_completed) || 0,
    license_expiry_date: g.license_expiry_date ? String(g.license_expiry_date).slice(0, 10) : null,
    availability_status: g.availability_status || "متاح",
    gender: g.gender || "",
    birth_date: g.birth_date ? String(g.birth_date).slice(0, 10) : "",
    // From /guides: a guide on a daily or weekly trip is not offered for private trips
    available_for_private: g.available_for_private !== false,
    created_at: g.created_at ? String(g.created_at) : "",
  } as Guide;
}

function mapPlaceRow(p: any): Attraction {
  return {
    id: p.place_id,
    place_id: p.place_id,
    created_at: p.created_at,
    municipality_code: p.place_id,
    name: p.place_name,
    place_name: p.place_name,
    city: p.city,
    region: p.region || "المنطقة الغربية",
    category: p.category || "آثار تاريخية",
    description: p.description || "",
    place_image: p.place_image || "",
    visitors_count: 0,
    latitude: p.latitude,
    longitude: p.longitude,
    google_maps_url: p.google_maps_url || "",
    highlights: Array.isArray(p.highlights) ? p.highlights : [],
  } as Attraction;
}

function toPlacePayload(a: any) {
  return {
    place_id: String(a.place_id || a.municipality_code || a.id || "").trim(),
    place_name: a.place_name || a.name,
    description: a.description,
    city: a.city,
    region: a.region,
    category: a.category,
    latitude: a.latitude,
    longitude: a.longitude,
    place_image: a.place_image,
    google_maps_url: a.google_maps_url,
    highlights: a.highlights,
  };
}

// DelniDB trip/offer rows (from Laravel) -> admin view models; photos and days are kept so editing never resets them
function mapDailyTripRow(d: any): any {
  return {
    id: d.daily_trip_id,
    daily_trip_id: d.daily_trip_id,
    created_at: d.created_at,
    title: d.trip_title,
    trip_title: d.trip_title,
    price_per_seat: Number(d.price_per_seat) || 0,
    departure_city: d.departure_city || "طرابلس",
    destination: d.destination || d.destination_city || "",
    destination_city: d.destination_city || d.destination || "",
    destinations: d.destinations || (d.destination ? d.destination.split(' + ') : []),
    place_ids: d.place_ids || [],
    places: d.places || [],
    max_capacity: d.max_capacity || 25,
    available_seats: d.available_seats || d.max_capacity || 25,
    bus_capacity: d.max_capacity || 25,
    bookings_count: Number(d.bookings_count) || 0,
    rating_avg: Number(d.rating_avg) || 0,
    recurring_days: d.recurring_days || "السبت,الثلاثاء",
    guide_license: d.guide_license_number || "",
    guide_license_number: d.guide_license_number || "",
    guide_approval_status: d.guide_approval_status || "",
    guide_reply_expired: !!d.guide_reply_expired,
    photo: d.photo || "/assets/ai_ruins.jpg",
    activities: d.activities || "",
    is_active: d.is_active !== false,
    vehicle_plate: d.vehicle_plate || "",
    vehicle_model: d.vehicle_model || "",
    vehicle_capacity: d.vehicle_capacity || d.max_capacity || 25,
    transport_company_name: d.transport_company_name || "",
    driver_name: d.driver_name || "",
    driver_phone: d.driver_phone || "",
    driver_license_number: d.driver_license_number || "",
    restaurant_id: d.restaurant_id || "",
    restaurant_name: d.restaurant_name || "",
    restaurant_type: d.restaurant_type || "",
    restaurant_city: d.restaurant_city || "",
    restaurant_address: d.restaurant_address || "",
    restaurant_phone: d.restaurant_phone || "",
    itinerary_steps: d.itinerary_steps || null,
    route_cities: readRouteCities(d.route_cities),
    images: Array.isArray(d.images) ? d.images : [],
  gallery: d.gallery || "",
  photo_1: d.photo_1, photo_2: d.photo_2, photo_3: d.photo_3, photo_4: d.photo_4, photo_5: d.photo_5,
  days: Array.isArray(d.days) ? d.days : [],
  hotel_ids: d.hotel_ids || [],
  restaurant_ids: d.restaurant_ids || [],
};
}

// Arabic weekday name of a "YYYY-MM-DD" date ("" when the date is missing or invalid)
const weekdayOf = (date?: string): string => {
  const d = date ? new Date(`${String(date).slice(0, 10)}T12:00:00`) : null;
  if (!d || Number.isNaN(d.getTime())) return "";
  return ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"][d.getDay()];
};

function mapWeeklyTripRow(w: any): any {
  return {
    id: w.weekly_trip_id,
    weekly_trip_id: w.weekly_trip_id,
    created_at: w.created_at,
    title: w.trip_title,
    trip_title: w.trip_title,
    seat_per_price: Number(w.seat_per_price) || 0,
    departure_city: w.departure_city || "طرابلس",
    destination: w.destination || w.destination_region || "",
    destination_region: w.destination_region || w.destination || "",
    destinations: w.destinations || (w.destination ? w.destination.split(' + ') : []),
    place_ids: w.place_ids || [],
    places: w.places || [],
    max_capacity: w.max_capacity || 25,
    available_seats: w.available_seats || w.max_capacity || 25,
    bus_capacity: w.max_capacity || 25,
    bookings_count: Number(w.bookings_count) || 0,
    rating_avg: Number(w.rating_avg) || 0,
    start_date: w.start_date || "",
    end_date: w.end_date || "",
    // The weekday the trip starts on, from its start date (weekly trips have no fixed weekday of their own)
    weekly_day: weekdayOf(w.start_date),
    guide_license: w.guide_license_number || "",
    guide_license_number: w.guide_license_number || "",
    guide_approval_status: w.guide_approval_status || "",
    guide_reply_expired: !!w.guide_reply_expired,
    photo: w.photo || "/assets/ai_ghadames.jpg",
    is_active: w.is_active !== false,
    vehicle_plate: w.vehicle_plate || "",
    vehicle_model: w.vehicle_model || "",
    vehicle_capacity: w.vehicle_capacity || w.max_capacity || 25,
    transport_company_name: w.transport_company_name || "",
    driver_name: w.driver_name || "",
    driver_phone: w.driver_phone || "",
    driver_license_number: w.driver_license_number || "",
    restaurant_id: w.restaurant_id || "",
    restaurant_name: w.restaurant_name || "",
    restaurant_type: w.restaurant_type || "",
    restaurant_city: w.restaurant_city || "",
    restaurant_address: w.restaurant_address || "",
    restaurant_phone: w.restaurant_phone || "",
    route_cities: readRouteCities(w.route_cities),
    itinerary_steps: w.itinerary_steps || null,
    images: Array.isArray(w.images) ? w.images : [],
  gallery: w.gallery || "",
  photo_1: w.photo_1, photo_2: w.photo_2, photo_3: w.photo_3, photo_4: w.photo_4, photo_5: w.photo_5,
  days: Array.isArray(w.days) ? w.days : [],
  hotel_ids: w.hotel_ids || [],
  restaurant_ids: w.restaurant_ids || [],
};
}

function mapDailyOfferRow(o: any): any {
  return {
  ...o,
  id: o.offer_daily_id,
  date_start: o.start_date,
  date_end: o.end_date,
  title_offer: o.offer_title,
  url_image_offer: o.offer_image_url,
  percent_discount: Number(o.percent_discount) || 0,
};
}

function mapWeeklyOfferRow(o: any): any {
  return {
  ...o,
  id: o.offer_weekly_id,
  date_start: o.start_date,
  date_end: o.end_date,
  title_offer: o.offer_title,
  offer_title: o.offer_title,
  percent_discount: Number(o.discount_percentage) || 0,
  discount_percentage: Number(o.discount_percentage) || 0,
};
}

// Admin view models -> the DelniDB column names Laravel validates
function toHotelPayload(h: any) {
  return {
    hotel_id: String(h.hotel_id || h.id || "").trim(),
    hotel_name: h.name,
    city: h.city,
    phone_number: h.phone,
    star_rating: Number(h.stars),
    partnership_status: h.partnership_status || "نشط",
    property_type: h.property_type || "hotel",
    amenities: Array.isArray(h.amenities) ? h.amenities : [],
    discount_percentage: Number(h.discount_percentage) || 0,
    working_hours: h.working_hours,
    description: h.description,
    google_maps_url: h.google_maps_url,
    contract_start_date: h.contract_start_date,
    contract_end_date: h.contract_end_date,
    hotel_photo_1: h.hotel_photo_1,
    hotel_photo_2: h.hotel_photo_2,
    hotel_photo_3: h.hotel_photo_3,
    hotel_photo_4: h.hotel_photo_4,
    hotel_photo_5: h.hotel_photo_5,
  };
}

function toRestaurantPayload(r: any) {
  return {
    facility_id: String(r.facility_id || r.id || "").trim(),
    facility_name: r.name,
    facility_type: r.type,
    city: r.city,
    phone_number: r.phone,
    description: r.description,
    working_hours: r.working_hours,
    features: Array.isArray(r.features) ? r.features : [],
    google_maps_url: r.google_maps_url,
    discount_percentage: Number(r.discount_percentage) || 0,
    partnership_status: r.partnership_status || "نشط",
    contract_start_date: r.contract_start_date,
    contract_end_date: r.contract_end_date,
    facility_image_1: r.facility_image_1,
    facility_image_2: r.facility_image_2,
    facility_image_3: r.facility_image_3,
    facility_image_4: r.facility_image_4,
    facility_image_5: r.facility_image_5,
  };
}

type Hotel = { id: string; created_at?: string; hotel_id?: string; name: string; city: string; address: string; phone: string; stars: number; bookings_count: number; rating_avg: number; partnership_status: "نشط" | "معلق" | "موقوف" | string; hotel_photo_1: string; hotel_photo_2: string; hotel_photo_3: string; hotel_photo_4: string; hotel_photo_5: string; description?: string; google_maps_url?: string; working_hours?: string; property_type?: "hotel" | "resort" | "apartment" | "heritage" | string; discount_percentage?: number; whatsapp?: string; amenities?: string[]; contract_start_date?: string; contract_end_date?: string };
type Restaurant = { id: string; created_at?: string; facility_id?: string; name: string; type: string; category?: "seafood" | "traditional" | "fastfood" | "cafe" | string; city: string; address: string; phone: string; rating_avg: number; facility_image_1: string; facility_image_2: string; facility_image_3: string; facility_image_4: string; facility_image_5: string; description?: string; google_maps_url?: string; working_hours?: string; discount_percentage?: number; whatsapp?: string; partnership_status?: "نشط" | "معلق" | "موقوف" | string; contract_start_date?: string; contract_end_date?: string; features?: string | string[] };
// Names joined by the Laravel bookings list (tourist and trip)
type BookingNames = { tourist_name?: string; tourist_phone?: string; trip_title?: string };

type Attraction = { created_at?: string; 
  id: string; 
  place_id?: string; // رقم البلدية / المفتاح الرئيسي Primary Key
  municipality_code?: string;
  name: string; 
  place_name?: string;
  city: string; 
  region?: string;
  category: string; 
  description: string; 
  place_image: string; 
  visitors_count: number; 
  latitude?: number; 
  longitude?: number; 
  google_maps_url?: string; 
  highlights?: string | string[];
};
/* ---------- Overview card: the newest tourist reviews (rating summary, star filter, show more) ---------- */
const REVIEW_AVATAR_COLORS = ["bg-teal-600", "bg-amber-500", "bg-rose-500", "bg-indigo-500", "bg-emerald-600", "bg-orange-500"];

function reviewAgo(createdAt: string): string {
  const t = new Date(createdAt.replace(" ", "T")).getTime();
  if (!Number.isFinite(t)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (minutes < 60) return minutes <= 1 ? "الآن" : `منذ ${minutes} دقيقة`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "منذ ساعة" : `منذ ${hours} ساعة`;
  const days = Math.round(hours / 24);
  if (days < 30) return days === 1 ? "أمس" : days === 2 ? "منذ يومين" : `منذ ${days} يوم`;
  const months = Math.round(days / 30);
  return months === 1 ? "منذ شهر" : `منذ ${months} أشهر`;
}

function ReviewStars({ value, size = "w-3.5 h-3.5" }: { value: number; size?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} من 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`${size} ${n <= value ? "text-amber-400 fill-amber-400" : "text-slate-200 fill-slate-200"}`} aria-hidden="true" />
      ))}
    </span>
  );
}

function OverviewReviews({ reviews, onOpen }: { reviews: ItemReview[]; onOpen: () => void }) {
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  if (reviews.length === 0) {
    return <p className="p-4 rounded-xl bg-muted/40 text-center text-xs font-bold text-muted-foreground">لا توجد تقييمات من السياح بعد.</p>;
  }
  const avg = reviews.reduce((sum, r) => sum + r.stars_rating, 0) / reviews.length;
  const perStar = [5, 4, 3, 2, 1].map((n) => ({ n, count: reviews.filter((r) => r.stars_rating === n).length }));
  const filtered = starFilter ? reviews.filter((r) => r.stars_rating === starFilter) : reviews;
  const shown = filtered.slice(0, expanded ? 6 : 3);

  return (
    <div className="space-y-4">
      {/* Summary: the average and one bar per star (a bar filters the list below) */}
      <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-gradient-to-l from-amber-50 to-white border border-amber-100">
        <div className="flex sm:flex-col items-center justify-center gap-2 sm:min-w-[110px]">
          <span className="text-4xl font-black text-foreground leading-none">{avg.toFixed(1)}</span>
          <div className="flex flex-col items-center gap-1">
            <ReviewStars value={Math.round(avg)} size="w-4 h-4" />
            <span className="text-[11px] font-bold text-muted-foreground">من {reviews.length} تقييم</span>
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          {perStar.map(({ n, count }) => {
            const selected = starFilter === n;
            return (
              <button
                key={n}
                type="button"
                disabled={count === 0}
                onClick={() => { setStarFilter(selected ? null : n); setExpanded(false); }}
                className={`w-full flex items-center gap-2 text-[11px] font-black rounded-lg px-1.5 py-0.5 transition ${count === 0 ? "opacity-40 cursor-default" : "cursor-pointer hover:bg-amber-100/70"} ${selected ? "bg-amber-100 ring-1 ring-amber-300" : ""}`}
                aria-pressed={selected}
                title={count ? `عرض تقييمات ${n} نجوم` : undefined}
              >
                <span className="w-6 text-foreground">{n}★</span>
                <span className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden">
                  <span className="block h-full rounded-full bg-amber-400 transition-all duration-500" style={{ width: `${(count / reviews.length) * 100}%` }} />
                </span>
                <span className="w-5 text-muted-foreground">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {starFilter && (
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="text-muted-foreground">تقييمات {starFilter} نجوم ({filtered.length})</span>
          <button type="button" onClick={() => setStarFilter(null)} className="text-primary hover:underline cursor-pointer">عرض الكل</button>
        </div>
      )}

      <div className="space-y-2.5">
        {shown.map((r, i) => {
          const tags = r.comment_text.split(/\s*[•،,]\s*/).map((x) => x.trim()).filter(Boolean);
          const short = tags.length > 1 && tags.every((x) => x.length <= 24);
          return (
            <button
              key={r.id}
              type="button"
              onClick={onOpen}
              style={{ animationDelay: `${i * 70}ms` }}
              className="group w-full text-right p-3.5 rounded-xl border border-border bg-white hover:border-primary/40 hover:shadow-md hover:-translate-y-0.5 transition duration-200 cursor-pointer animate-in fade-in slide-in-from-bottom-1 fill-mode-both"
            >
              <div className="flex items-start gap-3">
                <span className={`shrink-0 w-9 h-9 rounded-full ${REVIEW_AVATAR_COLORS[[...r.tourist_name].reduce((h, ch) => h + ch.charCodeAt(0), 0) % REVIEW_AVATAR_COLORS.length]} text-white font-black text-sm flex items-center justify-center shadow-sm`}>
                  {r.tourist_name.trim().charAt(0) || "س"}
                </span>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-foreground text-xs truncate">{r.tourist_name}</span>
                    <ReviewStars value={r.stars_rating} />
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-muted-foreground">
                    <span className="truncate">عن {r.target_type}: <span className="text-primary group-hover:underline">{r.target_name}</span></span>
                    {reviewAgo(r.created_at) && <span className="shrink-0">· {reviewAgo(r.created_at)}</span>}
                  </div>
                  {r.comment_text.trim() && (short ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {tags.map((tag) => (
                        <span key={tag} className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[11px] font-black">{tag}</span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 pt-0.5">“{r.comment_text}”</p>
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {filtered.length > 3 && (
        <button
          type="button"
          onClick={() => setExpanded((x) => !x)}
          className="w-full py-2 rounded-xl border border-dashed border-border text-xs font-black text-muted-foreground hover:text-primary hover:border-primary/40 transition cursor-pointer"
        >
          {expanded ? "عرض أقل" : `عرض المزيد (${Math.min(filtered.length, 6) - 3})`}
        </button>
      )}
    </div>
  );
}

// a row of GET /reviews (trip reviews: target_type daily | weekly)
function mapReviewRow(r: any): ItemReview {
  return {
    id: String(r.review_id),
    target_type: r.target_type === "weekly" ? "رحلة متعددة الأيام" : "رحلة يومية",
    target_name: String(r.target_name || r.target_id || ""),
    tourist_name: String(r.tourist_name || "سائح"),
    stars_rating: Number(r.stars_rating) || 0,
    comment_text: String(r.comment_text || ""),
    created_at: String(r.created_at || ""),
  };
}

type ItemReview = { id: string; target_type: "رحلة يومية" | "رحلة متعددة الأيام" | "فندق" | "مطعم/مقهى" | "مرشد سياحي" | "شركة نقل"; target_name: string; tourist_name: string; stars_rating: number; comment_text: string; created_at: string };
type SupportTicket = { id: string; user_name: string; user_role: "سائح" | "مرشد" | "سائق" | "شركة نقل"; subject: string; message: string; status: "جديد" | "تم الرد" | "مغلق"; reply?: string; created_at: string };
type ChatMessage = { id: string; from: "user" | "bot" | "admin"; text: string; time: string };
type ChatSession = { id: string; user_name: string; user_type: "سائح" | "زائر" | string; last_message: string; time: string; unread: boolean; messages: ChatMessage[] };

type DailyOffer = OfferDailyTrip & {
  id?: string;
  title_offer?: string;
  url_image_offer?: string;
  date_start?: string;
  date_end?: string;
};

type WeeklyOffer = OfferWeeklyTrip & {
  id?: string;
  date_start?: string;
  date_end?: string;
  percent_discount?: number;
};

const handleEnterKeyNext = (e: React.KeyboardEvent<HTMLElement>) => {
  if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
    e.preventDefault();
    const form = (e.target as HTMLElement).closest("form");
    if (!form) return;
    const focusables = Array.from(
      form.querySelectorAll<HTMLElement>("input:not([type='hidden']):not([type='file']), select, textarea, button[type='submit']")
    ).filter(el => !el.hasAttribute("disabled") && el.offsetParent !== null);
    const currentIndex = focusables.indexOf(e.target as HTMLElement);
    if (currentIndex > -1 && currentIndex + 1 < focusables.length) {
      focusables[currentIndex + 1].focus();
    }
  }
};

/* ============ MAIN COMPONENT ============ */
function AdminDashboard() {
  const navigate = useNavigate();
  const [active, setActive] = useState("overview");
  const [mallNewRequest, setMallNewRequest] = useState(0);
  // The quick action opens the ad form in a dialog over the dashboard (blurred background), like adding a hotel
  const [showAddEvent, setShowAddEvent] = useState(false);
  // Quick actions «إضافة شاطئ» / «إضافة حرفة»: open that section with its add dialog
  const [exploreNew, setExploreNew] = useState<"beach" | "craft" | null>(null);

  useEffect(() => {
    const session = getStoredSession();
    if (!session.token || session.role !== "admin") {
      navigate({ to: "/auth/login" });
    }
  }, [navigate]);

  // Live synchronization is handled directly by fetchAdminData from Laravel API (DelniDB)


  /* ---- STATE DATA (1:1 with DelniDB schema) ---- */
  const [companies, setCompanies] = useState<Company[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  // Drivers tab: search, and the driver a clicked notification points at (?driver=<licence number>)
  const [driverSearch, setDriverSearch] = useState("");
  const driverSearchStr = useRouterState({ select: (s) => s.location.searchStr });
  const focusDriverId = searchParam(driverSearchStr, "driver");
  // ?focus=<id>: the hotel, restaurant, company or guide a clicked notification is about (opened, scrolled to and outlined)
  const focusId = searchParam(driverSearchStr, "focus");
  const [guideSearch, setGuideSearch] = useState("");
  useScrollToRow(focusDriverId ? `admin-driver-row-${focusDriverId}` : "", active === "drivers", drivers);
  const [guides, setGuides] = useState<Guide[]>([]);
  // Guide verification table: newest applications first; each click on the status header brings the next group
  // to the top (verified → under review → rejected → restricted), a fifth click goes back to newest; 20 per page
  const GUIDES_PER_PAGE = 20;
  const GUIDE_STATUS_ORDERS: { label: string; order: ("verified" | "review" | "rejected" | "restricted")[] }[] = [
    { label: "الموثقون أولاً، ثم قيد المراجعة، ثم المرفوضون، ثم المقيدون", order: ["verified", "review", "rejected", "restricted"] },
    { label: "قيد المراجعة أولاً، ثم الموثقون، ثم المرفوضون، ثم المقيدون", order: ["review", "verified", "rejected", "restricted"] },
    { label: "المرفوضون أولاً، ثم قيد المراجعة، ثم الموثقون، ثم المقيدون", order: ["rejected", "review", "verified", "restricted"] },
    { label: "المقيدون أولاً، ثم المرفوضون، ثم قيد المراجعة، ثم الموثقون", order: ["restricted", "rejected", "review", "verified"] },
  ];
  const [guideSort, setGuideSort] = useState<"newest" | 0 | 1 | 2 | 3>("newest");
  const [guidePage, setGuidePage] = useState(1);
  const sortedGuides = useMemo(() => {
    const newest = (a: Guide, b: Guide) => {
      const ta = (a as any).created_at || "", tb = (b as any).created_at || "";
      if (ta !== tb) return ta && tb ? tb.localeCompare(ta) : ta ? -1 : 1; // undated (registered before dates were kept) last
      return String(b.license_number).localeCompare(String(a.license_number));
    };
    const group = (g: Guide) => {
      const st = g.verification_status || "";
      return st === "موثق" ? "verified" : st === "مرفوض" ? "rejected" : st === "موقوف" ? "restricted" : "review";
    };
    const order = guideSort === "newest" ? null : GUIDE_STATUS_ORDERS[guideSort].order;
    const rank = (g: Guide) => (order ? order.indexOf(group(g)) : 0);
    const found = filterBy(guides, guideSearch, (g) => [g.full_name, g.license_number, g.phone_number, g.email]);
    return [...found].sort((a, b) => rank(a) - rank(b) || newest(a, b));
  }, [guides, guideSort, guideSearch]);
  const guidePages = Math.max(1, Math.ceil(sortedGuides.length / GUIDES_PER_PAGE));
  useEffect(() => { if (guidePage > guidePages) setGuidePage(guidePages); }, [guidePage, guidePages]);
  const guidesFrom = (Math.min(guidePage, guidePages) - 1) * GUIDES_PER_PAGE;
  const guidesPage = sortedGuides.slice(guidesFrom, guidesFrom + GUIDES_PER_PAGE);
  // A notification about one guide opens the page of the table that holds that guide
  useEffect(() => {
    if (!focusId || active !== "guides") return;
    const idx = sortedGuides.findIndex((g) => String(g.license_number) === focusId);
    if (idx >= 0) setGuidePage(Math.floor(idx / GUIDES_PER_PAGE) + 1);
  }, [focusId, active, sortedGuides]);
  useScrollToRow(focusId && active === "guides" ? `admin-guide-row-${focusId}` : "", active === "guides", guidesPage);
  useScrollToRow(focusId && active === "companies" ? `admin-company-row-${focusId}` : "", active === "companies", companies);

  /* ALL PLATFORM VEHICLES ACROSS ALL TRANSPORT COMPANIES (DelniDB vehicles) */
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  /* DelniDB daily_trips */
  const [dailyTrips, setDailyTrips] = useState<DailyTrip[]>([]);

  /* DelniDB weekly_trips */
  const [weeklyTrips, setWeeklyTrips] = useState<WeeklyTrip[]>([]);

  /* DelniDB private_trips */
  const [privateTrips, setPrivateTrips] = useState<PrivateTripRequest[]>([]);

  /* DelniDB tourists */
  const [tourists, setTourists] = useState<any[]>([]);
  const [touristSearch, setTouristSearch] = useState("");
  const [touristStatusFilter, setTouristStatusFilter] = useState<"all" | "active" | "restricted">("all");
  const [selectedTouristDetail, setSelectedTouristDetail] = useState<any | null>(null);
  const [loadingTouristDetail, setLoadingTouristDetail] = useState(false);

  /* DelniDB bookings_daily & bookings_weekly */
  const [dailyBookings, setDailyBookings] = useState<(BookingDaily & BookingNames)[]>([]);

  const [weeklyBookings, setWeeklyBookings] = useState<(BookingWeekly & BookingNames)[]>([]);

  /* DelniDB hotels */
  const [hotels, setHotels] = useState<Hotel[]>([]);

  /* DelniDB restaurants_cafes */
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);

  /* DelniDB places_tourist */
  const [attractions, setAttractions] = useState<Attraction[]>([]);

  const [reviews, setReviews] = useState<ItemReview[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);

  /* The trips that block suspending a guide or a company, shown in the trips section so the admin can reassign them */
  const [tripsFocus, setTripsFocus] = useState<TripsFocus | null>(null);
  // Finding a trip in the trips section: by its name (or landmark, guide, plate), its city and its state
  const [tripSearch, setTripSearch] = useState("");
  const [tripCity, setTripCity] = useState("all");
  const [tripState, setTripState] = useState<"all" | "active" | "waiting" | "declined" | "stopped">("all");
  const tripCities = (t: any): string[] =>
    [t.departure_city, t.destination, t.destination_city, t.destination_region, ...(Array.isArray(t.destinations) ? t.destinations : [])]
      .map((x) => String(x || "").trim())
      .filter(Boolean);
  const tripMatches = (t: any): boolean => {
    const q = tripSearch.trim().toLowerCase();
    if (q) {
      const hay = [t.title, t.description, t.guide_license, ...(t.vehicle_plates || []), ...tripCities(t)].map((x) => String(x || "").toLowerCase());
      if (!hay.some((x) => x.includes(q))) return false;
    }
    if (tripCity !== "all" && !tripCities(t).some((c) => c.includes(tripCity))) return false;
    if (tripState === "active" && !(t.is_active !== false && t.guide_approval_status === "وافق المرشد")) return false;
    if (tripState === "waiting" && t.guide_approval_status !== "بانتظار رد المرشد") return false;
    if (tripState === "declined" && t.guide_approval_status !== "اعتذر المرشد") return false;
    if (tripState === "stopped" && t.is_active !== false) return false;
    return true;
  };

  /* ---- CHATBOT STATE ---- */
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [botInput, setBotInput] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [chatFilter, setChatFilter] = useState<"all" | "unread" | "سائح" | "مرشد سياحي" | "سائق" | "شركة نقل">("all");
  const chatMessagesRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<HTMLInputElement>(null);

  const activeChatMsgCount = chatSessions.find((s) => s.id === activeChatId)?.messages.length ?? 0;
  useEffect(() => {
    if (active === "inquiries_chat" && chatMessagesRef.current) {
      chatMessagesRef.current.scrollTop = chatMessagesRef.current.scrollHeight;
    }
  }, [active, activeChatId, activeChatMsgCount]);

  // Match a chat session to its real actor record (Tourist, Guide, Driver, or Transport Company)
  const resolveChatActor = (s: ChatSession) => {
    const id = String(s.id || "");
    const rawId = id.replace(/^(tourist|guide|driver|transport|company)-/, "");
    const t = tourists.find((x) => String(x.tourist_id) === rawId || x.full_name === s.user_name);
    if (t && (id.startsWith("tourist-") || s.user_type === "سائح")) {
      return {
        kind: "tourist" as const,
        phone: t.phone_number || "",
        avatar: "",
        openProfile: () => {
          setSelectedTouristDetail(t);
        },
      };
    }
    const g = guides.find((x) => String(x.license_number) === rawId || x.full_name === s.user_name);
    if (g && (id.startsWith("guide-") || s.user_type?.includes("مرشد"))) {
      return {
        kind: "guide" as const,
        phone: g.phone_number || "",
        avatar: g.avatar || "",
        openProfile: () => {
          setViewingGuide(g);
        },
      };
    }
    const c = companies.find((x) => String(x.contract_number) === rawId || x.name === s.user_name || (x as any).company_name === s.user_name);
    if (c && (id.startsWith("transport-") || id.startsWith("company-") || s.user_type?.includes("شركة"))) {
      return {
        kind: "transport" as const,
        phone: c.phone || (c as any).phone_number || "",
        avatar: "",
        openProfile: () => {
          setEditingCompany(c);
        },
      };
    }
    const d = drivers.find((x) => String(x.driver_license_number) === rawId || x.full_name === s.user_name);
    if (d && (id.startsWith("driver-") || s.user_type?.includes("سائق"))) {
      return {
        kind: "driver" as const,
        phone: d.phone_number || "",
        avatar: "",
        openProfile: () => {
          setActive("drivers");
        },
      };
    }
    return null;
  };

  /* ---- DelniDB OFFERS STATE (offers_daily_trips, offers_weekly_trips) ---- */
  const [dailyOffers, setDailyOffers] = useState<DailyOffer[]>([]);
  const [weeklyOffers, setWeeklyOffers] = useState<WeeklyOffer[]>([]);

  /* ---- MODAL STATES ---- */
  const [showAddCompany, setShowAddCompany] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  // Admin edit of a tourist / guide / driver (private data stays locked)
  const [editingAccount, setEditingAccount] = useState<AccountEdit | null>(null);
  const [viewingGuide, setViewingGuide] = useState<Guide | null>(null);
  // ?review=1 with ?focus=<licence> (new guide registered / documents resubmitted): open that guide's review window once
  // per clicked notification (?n=<notification id>), as soon as the guides are loaded
  const reviewOpenedFor = useRef("");
  useEffect(() => {
    if (searchParam(driverSearchStr, "review") !== "1" || !focusId || active !== "guides") return;
    const key = `${focusId}:${searchParam(driverSearchStr, "n")}`;
    if (reviewOpenedFor.current === key) return;
    const g = guides.find((x) => String(x.license_number) === focusId);
    if (!g) return;
    reviewOpenedFor.current = key;
    const t = window.setTimeout(() => setViewingGuide(g), 700); // after the row is scrolled into view
    return () => window.clearTimeout(t);
  }, [driverSearchStr, focusId, active, guides]);
  const [showAddTrip, setShowAddTrip] = useState<"daily" | "weekly" | null>(null);
  const [editingDailyTrip, setEditingDailyTrip] = useState<DailyTrip | null>(null);
  const [highlightsTrip, setHighlightsTrip] = useState<{ type: "daily" | "weekly"; id: string; title: string } | null>(null);
  const [editingWeeklyTrip, setEditingWeeklyTrip] = useState<WeeklyTrip | null>(null);
  const [evaluatingPrivateTrip, setEvaluatingPrivateTrip] = useState<PrivateTripRequest | null>(null);
  // Private-trip cards are compact; the full details open on demand
  const [openPrivateTripId, setOpenPrivateTripId] = useState<string | null>(null);
  const [selectedVehicleForModal, setSelectedVehicleForModal] = useState<VehicleDetailsData | null>(null);
  const [showAddHotel, setShowAddHotel] = useState(false);
  const [editingHotel, setEditingHotel] = useState<Hotel | null>(null);
  const [showAddRestaurant, setShowAddRestaurant] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<Restaurant | null>(null);
  const [showAddAttraction, setShowAddAttraction] = useState(false);
  const [editingAttraction, setEditingAttraction] = useState<Attraction | null>(null);
  const [showAddDailyOffer, setShowAddDailyOffer] = useState(false);
  const [editingDailyOffer, setEditingDailyOffer] = useState<DailyOffer | null>(null);
  const [showAddWeeklyOffer, setShowAddWeeklyOffer] = useState(false);
  const [editingWeeklyOffer, setEditingWeeklyOffer] = useState<WeeklyOffer | null>(null);

  /* ---- HANDLERS ---- */
  // Company handlers return an error message (or null) so the modal can stay open and show it when the save fails
  const handleAddCompany = async (c: any): Promise<string | null> => {
    const result = await addTransportCompany(c);
    if (!result.ok) return result.error;
    const saved = result.record;
    const mapped: Company = {
      ...saved,
      name: saved.company_name || saved.name || "شركة نقل",
      phone: saved.phone_number || saved.phone || "",
      status: saved.verification_status || saved.status || "موثق",
    };
    setCompanies((prev) => [mapped, ...prev]);
    setShowAddCompany(false);
    platformNotify(`تمت إضافة شركة النقل (${mapped.name}) بنجاح.`);
    return null;
  };
  const handleUpdateCompany = async (updated: Company): Promise<{ message: string; blockingTrips?: BlockingGuideTrip[] } | null> => {
    const result = await updateTransportCompany(updated.contract_number, updated);
    if (!result.ok) return { message: result.error, blockingTrips: result.blocking_trips };
    setCompanies((prev) => prev.map(c => c.contract_number === updated.contract_number ? updated : c));
    setEditingCompany(null);
    platformNotify(`تم حفظ تعديلات شركة النقل (${updated.name || updated.contract_number}) بنجاح.`);
    return null;
  };
  // Returns null when saved, or the error + any blocking trips when not
  const handleVerifyGuide = async (
    lic: string,
    status: "موثق" | "مرفوض" | "قيد المراجعة" | "موقوف",
    inline = false,
  ): Promise<{ message: string; blockingTrips?: BlockingGuideTrip[] } | null> => {
    const targetGuide = guides.find(g => g.license_number === lic);
    const res = await apiVerifyGuide(lic, status);
    if (res.status !== "success") {
      const reason = res.message || "لم يتم تحديث حالة المرشد.";
      if (!inline) alert(" " + reason);
      return { message: reason, blockingTrips: res.blocking_trips };
    }
    setGuides(prev => prev.map(g => g.license_number === lic ? { ...g, verification_status: status } : g));
    setViewingGuide(null);
    const name = targetGuide?.full_name || lic;
    alert(status === "موثق"
      ? `تم اعتماد وتفعيل حساب المرشد (${name}) بنجاح، ويمكنه الآن تسجيل الدخول ببريده الإلكتروني.`
      : status === "موقوف"
        ? `تم تقييد حساب المرشد (${name})، ولا يمكنه الدخول إلى المنصة أو التطبيق حتى تعيدي تفعيله.`
        : `تم رفض طلب المرشد (${name}).`);
    return null;
  };

  // Opens the trips section on the trips that block suspending this guide / company, each with its full details
  const showBlockingTrips = (focus: TripsFocus) => {
    setViewingGuide(null);
    setEditingCompany(null);
    setTripsFocus(focus);
    setActive("trips");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // From the trips panel back to the guide / company, to suspend it again once its trips are reassigned
  const backToFocusOwner = () => {
    if (!tripsFocus) return;
    if (tripsFocus.kind === "guide") {
      const g = guides.find((x) => x.license_number === tripsFocus.id);
      setActive("guides");
      if (g) setViewingGuide(g);
    } else {
      const c = companies.find((x) => x.contract_number === tripsFocus.id);
      setActive("companies");
      if (c) setEditingCompany(c);
    }
    setTripsFocus(null);
  };

  const handleOpenBlockingGuideTrip = (bt: BlockingGuideTrip) => {
    setViewingGuide(null);
    setEditingCompany(null);
    if (bt.kind === "daily") {
      const found = dailyTrips.find((t) => t.daily_trip_id === bt.id);
      setActive("trips");
      if (found) setEditingDailyTrip(found);
      return;
    }
    if (bt.kind === "weekly") {
      const found = weeklyTrips.find((t) => t.weekly_trip_id === bt.id);
      setActive("trips");
      if (found) setEditingWeeklyTrip(found);
      return;
    }
    const foundPrivate = privateTrips.find((t) => t.private_trip_id === bt.id);
    setActive("private_trips");
    if (foundPrivate) setEvaluatingPrivateTrip(foundPrivate);
  };

  // Transport directory, hotels and restaurants are read from DelniDB through Laravel only
  const reloadDirectory = async () => {
    const [comp, veh, drv, hotelRows, restaurantRows, guideRows, touristRows, placeRows, reviewRows] = await Promise.all([
      laravelRequest<any[]>("GET", "/transport/companies"),
      laravelRequest<any[]>("GET", "/transport/vehicles"),
      laravelRequest<any[]>("GET", "/transport/drivers"),
      apiGetHotels(true),
      apiGetRestaurants(true),
      laravelRequest<any[]>("GET", "/guides"),
      laravelRequest<any[]>("GET", "/tourists"),
      apiGetPlaces(),
      // tourists' trip reviews, newest first (the overview card «أحدث التقييمات» and the reviews section)
      laravelRequest<any[]>("GET", "/reviews"),
    ]);
    if (comp.ok && Array.isArray(comp.data)) setCompanies(comp.data.map(mapCompanyRow));
    if (reviewRows.ok && Array.isArray(reviewRows.data)) setReviews(reviewRows.data.map(mapReviewRow));
    if (veh.ok && Array.isArray(veh.data)) setVehicles(veh.data.map(mapVehicleRow));
    if (drv.ok && Array.isArray(drv.data)) setDrivers(drv.data.map(mapDriverRow));
    // these helpers answer [] when the server could not be reached: an empty answer does not wipe what is shown
    if (hotelRows.length) setHotels(hotelRows.map(mapHotelRow));
    if (restaurantRows.length) setRestaurants(restaurantRows.map(mapRestaurantRow));
    if (guideRows.ok && Array.isArray(guideRows.data)) setGuides(guideRows.data.map(mapGuideRow));
    if (touristRows.ok && Array.isArray(touristRows.data)) setTourists(touristRows.data);
    if (placeRows.length) setAttractions(placeRows.map(mapPlaceRow));
  };

  // Re-reads all trips (active and cancelled) from DelniDB after a confirmed change
  const reloadTrips = async () => {
    const [daily, weekly] = await Promise.all([apiGetDailyTrips(true), apiGetWeeklyTrips(true)]);
    if (daily.length) setDailyTrips(daily.map(mapDailyTripRow));
    if (weekly.length) setWeeklyTrips(weekly.map(mapWeeklyTripRow));
  };

  // Fetch live guides and admin data from DelniDB
  useEffect(() => {
    async function fetchAdminData() {
      reloadDirectory();
      let res = await apiGetAdminDashboard();
      // The server did not answer at all (restarting, or still starting): try once more a few seconds later
      if (res && Object.values(res).every((v) => v === undefined)) {
        await new Promise((r) => setTimeout(r, 4000));
        res = await apiGetAdminDashboard();
      }
      if (!res) return;

      if (Array.isArray(res.daily_trips)) setDailyTrips(res.daily_trips.map(mapDailyTripRow));
      if (Array.isArray(res.weekly_trips)) setWeeklyTrips(res.weekly_trips.map(mapWeeklyTripRow));

      if (res.private_trips && Array.isArray(res.private_trips)) {
        setPrivateTrips(res.private_trips);
      }

      if (res.daily_bookings && Array.isArray(res.daily_bookings)) {
        setDailyBookings(res.daily_bookings);
      }

      if (res.weekly_bookings && Array.isArray(res.weekly_bookings)) {
        setWeeklyBookings(res.weekly_bookings);
      }

      if (Array.isArray(res.daily_offers)) setDailyOffers(res.daily_offers.map(mapDailyOfferRow));
      if (Array.isArray(res.weekly_offers)) setWeeklyOffers(res.weekly_offers.map(mapWeeklyOfferRow));

    }
    fetchAdminData();
  }, []);

  // New private-trip requests and bookings arrive while the dashboard is open: re-read them every 30 seconds
  // and whenever the tab comes back into view, so the admin never has to reload the page to see them.
  useEffect(() => {
    let busy = false;
    const refresh = async () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      try {
        const [privateRes, bookings] = await Promise.all([
          laravelRequest<any[]>("GET", "/private-trips"),
          Promise.all([laravelRequest<any[]>("GET", "/bookings/daily"), laravelRequest<any[]>("GET", "/bookings/weekly")]),
        ]);
        // only answers that arrived replace what is shown (a failed request never empties a list)
        if (privateRes.ok && Array.isArray(privateRes.data)) setPrivateTrips(privateRes.data);
        if (bookings[0].ok && Array.isArray(bookings[0].data)) setDailyBookings(bookings[0].data);
        if (bookings[1].ok && Array.isArray(bookings[1].data)) setWeeklyBookings(bookings[1].data);
      } finally {
        busy = false;
      }
    };
    const timer = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);



  // «ماذا يأخذ السائح معه؟»: saved after the trip (a new trip needs its id first)
  const saveTakeAlong = async (kind: "daily" | "weekly", tripId: string | undefined, rows: any, original: any = []) => {
    if (!tripId || !Array.isArray(rows) || (rows.length === 0 && (!Array.isArray(original) || original.length === 0))) return;
    const errors = await syncTakeAlong(kind, tripId, rows, Array.isArray(original) ? original : []);
    if (errors.length) platformNotify("حُفظت الرحلة، لكن لم تُحفظ بعض عناصر «ماذا تأخذ معك»:\n" + errors.join("\n"), "error");
  };

  const handleCreateTrip = async (type: "daily" | "weekly", data: any) => {
    try {
      const cleanGuideLic = data.guide_license_number?.trim() || data.guide_license?.trim() || null;
      if (type === "daily") {
        const imgList = (data.images && data.images.length > 0)
          ? data.images
          : (data.gallery ? (typeof data.gallery === 'string' ? data.gallery.split(',') : data.gallery) : [data.photo]);
        const primary = imgList[0] || data.photo || "/assets/dest-leptis-theater.jpg";
        const galleryStr = imgList.filter(Boolean).join(",");

        const payload = {
          trip_title: data.trip_title || data.title,
          description: data.description || "",
          price_per_seat: Number(data.price_per_seat) || 100,
          departure_city: data.departure_city || "طرابلس",
          destination_city: data.destination || data.destination_city || "المعلم الأثري",
          destination: data.destination || data.destination_city || "",
          destinations: data.destinations || [],
          place_ids: data.place_ids || [],
          places: data.places || [],
          max_capacity: Number(data.max_capacity) || 25,
          recurring_days: data.recurring_days || "السبت,الثلاثاء",
          guide_license_number: cleanGuideLic,
          photo: primary,
          gallery: galleryStr,
          images: imgList,
          activities: data.activities || null,
          vehicle_plate: data.vehicle_plate || (Array.isArray(data.vehicle_plates) ? data.vehicle_plates[0] : null),
          restaurant_id: data.restaurant_id || null,
          itinerary_steps: data.itinerary_steps ? (typeof data.itinerary_steps === 'string' ? data.itinerary_steps : JSON.stringify(data.itinerary_steps)) : null,
          route_cities: readRouteCities(data.route_cities),
        };
        const res = await apiCreateDailyTrip(payload);
        if (res.status === "error") {
          alert("لم يتم حفظ الرحلة.\n" + res.message);
          return;
        }
        await saveTakeAlong("daily", (res as any).trip?.daily_trip_id, data.take_along);
        await reloadTrips();
        alert(" " + (res.message || "تم حفظ الرحلة اليومية بنجاح"));
      } else {
        const imgList = (data.images && data.images.length > 0)
          ? data.images
          : (data.gallery ? (typeof data.gallery === 'string' ? data.gallery.split(',') : data.gallery) : [data.photo]);
        const primary = imgList[0] || data.photo || "/assets/dest-ubari-gaberoun.jpg";
        const galleryStr = imgList.filter(Boolean).join(",");

        const payload = {
          trip_title: data.trip_title || data.title,
          seat_per_price: Number(data.seat_per_price) || 1200,
          departure_city: data.departure_city || "طرابلس",
          destination_region: data.destination || data.destination_region || "الصحراء",
          max_capacity: Number(data.max_capacity) || 25,
          start_date: data.start_date || undefined,
          end_date: data.end_date || undefined,
          guide_license_number: cleanGuideLic,
          photo: primary,
          gallery: galleryStr,
          images: imgList,
          vehicle_plate: data.vehicle_plate || (Array.isArray(data.vehicle_plates) ? data.vehicle_plates[0] : null),
          restaurant_id: data.restaurant_id || null,
          itinerary_steps: data.itinerary_steps ? (typeof data.itinerary_steps === 'string' ? data.itinerary_steps : JSON.stringify(data.itinerary_steps)) : null,
          route_cities: readRouteCities(data.route_cities),
          place_ids: data.place_ids || [],
          destinations: data.destinations || [],
          is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
        };
        const res = await apiCreateWeeklyTrip(payload);
        if (res.status === "error") {
          alert("لم يتم حفظ الرحلة.\n" + res.message);
          return;
        }
        await saveTakeAlong("weekly", (res as any).trip?.weekly_trip_id, data.take_along);
        await reloadTrips();
        alert(" " + (res.message || "تم حفظ الرحلة متعددة الأيام بنجاح"));
      }
      setShowAddTrip(null);
    } catch (err: any) {
      alert("حدث خطأ أثناء حفظ الرحلة: " + (err.message || "فشل الاتصال"));
    }
  };

  const handleUpdateDailyTrip = async (updated: DailyTrip) => {
    const tripId = updated.daily_trip_id || updated.id;
    try {
      const imgList = (updated as any).images && (updated as any).images.length > 0
        ? (updated as any).images
        : (updated.gallery ? (typeof updated.gallery === 'string' ? updated.gallery.split(',') : updated.gallery) : [updated.photo]);
      const primary = imgList[0] || updated.photo || "/assets/dest-leptis-theater.jpg";
      const galleryStr = imgList.filter(Boolean).join(",");

      const payload = {
        trip_title: updated.trip_title || updated.title,
        description: updated.description || "",
        price_per_seat: Number(updated.price_per_seat) || 100,
        departure_city: updated.departure_city || "طرابلس",
        destination_city: updated.destination || updated.destination_city || "المعلم الأثري",
        max_capacity: Number(updated.max_capacity) || 25,
        recurring_days: Array.isArray(updated.recurring_days) ? updated.recurring_days.join(",") : (updated.recurring_days || "السبت,الثلاثاء"),
        guide_license_number: updated.guide_license_number || updated.guide_license || undefined,
        photo: primary,
        gallery: galleryStr,
        images: imgList,
        activities: Array.isArray((updated as any).activities) ? (updated as any).activities.join(" • ") : ((updated as any).activities || null),
        vehicle_plate: (updated as any).vehicle_plate || (Array.isArray((updated as any).vehicle_plates) ? (updated as any).vehicle_plates[0] : null),
        restaurant_id: (updated as any).restaurant_id || null,
        itinerary_steps: (updated as any).itinerary_steps ? (typeof (updated as any).itinerary_steps === 'string' ? (updated as any).itinerary_steps : JSON.stringify((updated as any).itinerary_steps)) : null,
        route_cities: readRouteCities((updated as any).route_cities),
        route_change_note: (updated as any).route_change_note || undefined,
      };
      const res = await apiUpdateDailyTrip(tripId, payload);
      if (res.status === "error") {
        alert("لم يتم حفظ التعديل.\n" + res.message);
        return;
      }
      await saveTakeAlong("daily", tripId, (updated as any).take_along, (updated as any).take_original);
      await reloadTrips();
      alert(" " + (res.message || "تم تحديث الرحلة اليومية بنجاح"));
    } catch (err: any) {
      alert("حدث خطأ أثناء تعديل الرحلة: " + (err.message || "فشل الاتصال"));
      return;
    }
    setEditingDailyTrip(null);
  };

  const handleCancelDailyTrip = async (id: string) => {
    if (!await platformConfirm("سيتم إلغاء هذه الرحلة وإيقاف الحجز عليها وإشعار المرشد والسائق والشركة والسياح المحجوزين.\nلن يُحذف أي شيء. هل تريد المتابعة؟")) return;
    const res = await apiCancelDailyTrip(id);
    alert((res.ok ? " " : " ") + res.message);
    if (res.ok) await reloadTrips();
  };

  const handleUpdateWeeklyTrip = async (updated: WeeklyTrip) => {
    const tripId = updated.weekly_trip_id || updated.id;
    try {
      const imgList = (updated as any).images && (updated as any).images.length > 0
        ? (updated as any).images
        : (updated.gallery ? (typeof updated.gallery === 'string' ? updated.gallery.split(',') : updated.gallery) : [updated.photo]);
      const primary = imgList[0] || updated.photo || "/assets/dest-ubari-gaberoun.jpg";
      const galleryStr = imgList.filter(Boolean).join(",");

      const payload = {
        trip_title: updated.trip_title || updated.title,
        seat_per_price: Number(updated.seat_per_price) || 1200,
        departure_city: updated.departure_city || "طرابلس",
        destination_region: updated.destination || updated.destination_region || "الصحراء",
        max_capacity: Number(updated.max_capacity) || 25,
        start_date: updated.start_date || undefined,
        end_date: updated.end_date || undefined,
        guide_license_number: updated.guide_license_number || updated.guide_license || undefined,
        photo: primary,
        gallery: galleryStr,
        images: imgList,
        vehicle_plate: (updated as any).vehicle_plate || (Array.isArray((updated as any).vehicle_plates) ? (updated as any).vehicle_plates[0] : null),
        restaurant_id: (updated as any).restaurant_id || null,
        itinerary_steps: (updated as any).itinerary_steps ? (typeof (updated as any).itinerary_steps === 'string' ? (updated as any).itinerary_steps : JSON.stringify((updated as any).itinerary_steps)) : null,
        route_cities: readRouteCities((updated as any).route_cities),
        route_change_note: (updated as any).route_change_note || undefined,
        place_ids: (updated as any).place_ids || [],
        destinations: (updated as any).destinations || [],
        is_active: (updated as any).is_active !== undefined ? Boolean((updated as any).is_active) : true,
      };
      const res = await apiUpdateWeeklyTrip(tripId, payload);
      if (res.status === "error") {
        alert("لم يتم حفظ التعديل.\n" + res.message);
        return;
      }
      await saveTakeAlong("weekly", tripId, (updated as any).take_along, (updated as any).take_original);
      await reloadTrips();
      alert(" " + (res.message || "تم تعديل الرحلة متعددة الأيام بنجاح"));
    } catch (err: any) {
      alert("حدث خطأ أثناء تعديل الرحلة: " + (err.message || "فشل الاتصال"));
      return;
    }
    setEditingWeeklyTrip(null);
  };

  const handleCancelWeeklyTrip = async (id: string) => {
    if (!await platformConfirm("سيتم إلغاء هذه الرحلة وإيقاف الحجز عليها وإشعار المرشد والسائق والشركة والسياح المحجوزين.\nلن يُحذف أي شيء. هل تريد المتابعة؟")) return;
    const res = await apiCancelWeeklyTrip(id);
    alert((res.ok ? " " : " ") + res.message);
    if (res.ok) await reloadTrips();
  };
  const handleSavePrivate = async (
    id: string,
    status: string,
    price?: number,
    plan?: string,
    guide?: string,
    vehicle?: string,
    selectedHotelIds?: string[],
    structuredStations?: any[],
    additionalExpenses?: number
  ) => {
    const existing = privateTrips.find(p => p.private_trip_id === id);
    const updatedTrip = {
      ...(existing || {}),
      private_trip_id: id,
      status_order: status,
      quoted_price: price !== undefined ? price : existing?.quoted_price,
      additional_expenses: additionalExpenses !== undefined ? additionalExpenses : (existing?.additional_expenses || 0),
      admin_itinerary_plan: plan !== undefined ? plan : existing?.admin_itinerary_plan,
      guide_license_number: guide || existing?.guide_license_number,
      assigned_guide: guide || existing?.assigned_guide,
      assigned_vehicle: vehicle || existing?.assigned_vehicle,
      vehicle_plate: vehicle || existing?.vehicle_plate || existing?.assigned_vehicle,
      hotel_ids: selectedHotelIds || existing?.hotel_ids || [],
      stations: structuredStations || existing?.stations || [],
    };

    const res = await apiReviewPrivateTrip(id, {
      status_order: status,
      quoted_price: updatedTrip.quoted_price,
      additional_expenses: updatedTrip.additional_expenses,
      guide_license_number: updatedTrip.guide_license_number || undefined,
      vehicle_plate: updatedTrip.vehicle_plate || undefined,
      hotel_ids: updatedTrip.hotel_ids,
      stations: updatedTrip.stations,
      // The stations travel in their own field; the plan is not a note for the tourist
    });
    if (!res.success) {
      alert("لم يتم حفظ مراجعة الرحلة الخاصة.\n" + res.error);
      return;
    }
    setPrivateTrips((prev: any) => prev.map((p: any) => p.private_trip_id === id ? res.data : p));
    setEvaluatingPrivateTrip(null);

    if (res.data?.status_order === "بانتظار رد المرشد") {
      // One idea per line: what happened, what comes next, then each warning as its own point
      const notes = String(res.warning || "")
        .split(/\s*تنبيه:\s*/)
        .map((x) => x.trim())
        .filter(Boolean);
      alert(
        [
          `أُرسلت الرحلة للمرشد للموافقة عليها`,
          `التسعيرة المعتمدة: ${price} د.ل`,
          ``,
          `• بعد موافقة المرشد يصل العرض للسائح تلقائياً.`,
          `• إذا اعتذر المرشد أو لم يرد خلال 24 ساعة يصلك إشعار لتعيين مرشد آخر.`,
          ...(notes.length ? [``, `للعلم:`, ...notes.map((n) => `• ${n}`)] : []),
        ].join("\n"),
      );
    } else if (status === "مرفوضة من الأدمن") {
      alert(`تم تسجيل رفض طلب الرحلة الخاصة (#${id}).`);
    }
  };

  useEffect(() => {
    try {
      const storedTickets = JSON.parse(localStorage.getItem("dalni_support_tickets") || "[]");
      if (Array.isArray(storedTickets) && storedTickets.length > 0) {
        setTickets((prev) => {
          const ids = new Set(prev.map((t) => t.id));
          return [...storedTickets.filter((t: any) => !ids.has(t.id)), ...prev];
        });
      }

      // Live Support Chat Sessions
      const sessions = getChatSessions();
      setChatSessions(sessions);
      if (sessions.length > 0) {
        setActiveChatId(sessions[0].id);
      }
    } catch {}

    const handleChatSync = (e: any) => {
      const all = e?.detail || getChatSessions();
      setChatSessions(all.filter((s: ChatSession) => !s.id.startsWith("session-admin-") && (s as any).recipient_role !== "admin"));
    };
    const handleStorageSync = (e: StorageEvent) => {
      if (e.key === "dalni_admin_chat_sessions") {
        setChatSessions(getChatSessions());
      }
      if (e.key === "dalni_support_tickets" && e.newValue) {
        try {
          setTickets(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener("dalni_chat_sync", handleChatSync);
    window.addEventListener("storage", handleStorageSync);
    // Conversations are stored in DelniDB (support_messages): load them and keep them fresh
    // Only while the tab is in view, and never a second request before the first came back: the local server answers
    // one request at a time, and hidden tabs or piled-up polls kept it busy so that saves timed out
    let chatBusy = false;
    const pullChats = async () => {
      if (chatBusy || document.visibilityState !== "visible") return;
      chatBusy = true;
      try {
        await pullAdminSessions();
      } finally {
        chatBusy = false;
      }
    };
    pullChats();
    const chatPoll = window.setInterval(pullChats, 10000);

    return () => {
      window.clearInterval(chatPoll);
      window.removeEventListener("dalni_chat_sync", handleChatSync);
      window.removeEventListener("storage", handleStorageSync);
    };
  }, []);

  // A support notification's link names its conversation (?chat=<session>): open it and mark it read
  const chatParam = useRouterState({ select: (s) => searchParam(s.location.searchStr, "chat") || null });
  useEffect(() => {
    if (!chatParam) return;
    setActiveChatId(chatParam);
    markAdminSessionRead(chatParam);
    setChatSessions((prev) => prev.map((x) => (x.id === chatParam ? { ...x, unread: false } : x)));
  }, [chatParam]);

  // Returns an error message for the form, or null once DelniDB confirmed the save
  const handleSaveHotel =async (h: any, isNew: boolean): Promise<string | null> => {
    const res = await apiSaveHotel(toHotelPayload(h), isNew);
    if (!res.success) return res.error;
    const row = mapHotelRow(res.data);
    setHotels((prev) => isNew ? [row, ...prev] : prev.map(x => x.id === row.id ? row : x));
    if (isNew) setShowAddHotel(false);
    else setEditingHotel(null);
    alert(isNew ? "تمت إضافة مكان الإقامة بنجاح" : "تم تعديل بيانات مكان الإقامة بنجاح");
    return null;
  };
  const handleSaveRestaurant = async (r: any, isNew: boolean): Promise<string | null> => {
    const res = await apiSaveRestaurant(toRestaurantPayload(r), isNew);
    if (!res.success) return res.error;
    const row = mapRestaurantRow(res.data);
    setRestaurants((prev) => isNew ? [row, ...prev] : prev.map(x => x.id === row.id ? row : x));
    if (isNew) setShowAddRestaurant(false);
    else setEditingRestaurant(null);
    platformNotify(isNew ? "تمت إضافة المطعم/المقهى بنجاح." : "تم تعديل بيانات المطعم/المقهى بنجاح.");
    return null;
  };

  const handleToggleTouristStatus = async (touristId: string, currentStatus: string) => {
    const newStatus = currentStatus === "مقيّد" ? "نشط" : "مقيّد";
    const actionText = newStatus === "مقيّد"
      ? "تقييد حساب هذا السائح ومنعه من حجز أي رحلات جديدة على المنصة"
      : "إلغاء التقييد وتنشيط حساب السائح للسماح له بالحجز مجدداً";

    if (!await platformConfirm(`هل أنت متأكد من ${actionText}؟\n(رقم الجواز / المعرف: ${touristId})`)) return;

    const res = await laravelRequest("PUT", `/tourists/${encodeURIComponent(touristId)}/status`, { account_status: newStatus });
    if (!res.ok) {
      alert("لم يتم تحديث حالة السائح.\n" + res.error);
      return;
    }
    setTourists(prev => prev.map(t => t.tourist_id === touristId ? { ...t, account_status: newStatus } : t));
    if (selectedTouristDetail && selectedTouristDetail.tourist_id === touristId) {
      setSelectedTouristDetail((prev: any) => ({ ...prev, account_status: newStatus }));
    }
    alert(res.body?.message || `تم تغيير حالة الحساب إلى: ${newStatus}`);
  };

  const handleViewTourist = async (t: any) => {
    setSelectedTouristDetail(t);
    setLoadingTouristDetail(true);
    const res = await laravelRequest("GET", `/tourists/${encodeURIComponent(t.tourist_id)}`);
    if (res.ok && res.data) setSelectedTouristDetail(res.data);
    setLoadingTouristDetail(false);
  };

  const handleSaveAttraction = async (a: any, isNew: boolean) => {
    const res = await laravelRequest("POST", "/places", { ...toPlacePayload(a), isNew });
    if (!res.ok) {
      alert(" " + (isNew ? "لم تتم إضافة المعلم السياحي." : "لم يتم تعديل بيانات المعلم السياحي.") + "\n" + res.error);
      return;
    }
    const row = mapPlaceRow(res.data);
    setAttractions((prev) => isNew ? [...prev, row] : prev.map(x => x.place_id === row.place_id ? row : x));
    if (isNew) setShowAddAttraction(false);
    else setEditingAttraction(null);
    alert(isNew ? `تمت إضافة المعلم السياحي (${row.place_name}) بنجاح.` : `تم تعديل بيانات المعلم السياحي (${row.place_name}) بنجاح.`);
  };
  const handleReplyTicket = (ticketId: string, reply: string) => {
    const updated = tickets.map(t => t.id === ticketId ? { ...t, reply, status: "تم الرد" as const } : t);
    setTickets(updated);
    try {
      localStorage.setItem("dalni_support_tickets", JSON.stringify(updated));
    } catch {}
  };
  // Daily Trip Offers (DelniDB offers_daily_trips)
  const saveOffer = async (kind: "daily" | "weekly", o: any, isNew: boolean) => {
    const res = kind === "daily" ? await apiCreateDailyOffer(o) : await apiCreateWeeklyOffer(o);
    if (!res.success) {
      alert("لم يتم حفظ العرض.\n" + res.error);
      return;
    }
    if (kind === "daily") {
      const row = mapDailyOfferRow(res.offer);
      setDailyOffers(prev => isNew ? [row, ...prev] : prev.map(x => (x.offer_daily_id || x.id) === row.offer_daily_id ? row : x));
      if (isNew) setShowAddDailyOffer(false); else setEditingDailyOffer(null);
      platformNotify(isNew ? "تمت إضافة عرض الرحلة اليومية بنجاح." : "تم حفظ تعديلات العرض اليومي بنجاح.");
    } else {
      const row = mapWeeklyOfferRow(res.offer);
      setWeeklyOffers(prev => isNew ? [row, ...prev] : prev.map(x => (x.offer_weekly_id || x.id) === row.offer_weekly_id ? row : x));
      if (isNew) setShowAddWeeklyOffer(false); else setEditingWeeklyOffer(null);
      platformNotify(isNew ? "تمت إضافة عرض الرحلة متعددة الأيام بنجاح." : "تم حفظ تعديلات عرض الرحلة متعددة الأيام بنجاح.");
    }
  };
  const endOffer = async (kind: "daily" | "weekly", id: string) => {
    if (!await platformConfirm("سيتم إنهاء هذا العرض ولن يظهر للسياح بعد الآن، دون حذفه. هل تريد المتابعة؟")) return;
    const res = kind === "daily" ? await apiEndDailyOffer(id) : await apiEndWeeklyOffer(id);
    alert((res.ok ? " " : " ") + res.message);
    if (!res.ok) return;
    const all = kind === "daily" ? await apiGetDailyOffers(true) : await apiGetWeeklyOffers(true);
    if (kind === "daily") setDailyOffers(all.map(mapDailyOfferRow));
    else setWeeklyOffers(all.map(mapWeeklyOfferRow));
  };
  // Bot & Live Support Chat Override
  const handleBotSend = async () => {
    const text = botInput.trim();
    if (!text || !activeChatId) return;
    setBotInput("");
    const res = await sendAdminReply(activeChatId, text);
    if (!res.ok) {
      setBotInput(text);
      alert("لم يُحفظ الرد ولم يصل للمستخدم.\n" + (res.error || ""));
    }
  };

  /* ---- BOOKINGS HANDLERS (DelniDB bookings_daily & bookings_weekly) ---- */
  // Payment and attendance are saved in DelniDB; the list changes only after the server confirms
  const replaceBooking = (kind: "daily" | "weekly", row: any) => {
    if (kind === "daily") setDailyBookings(prev => prev.map(b => (b.booking_daily_id === row.booking_daily_id ? { ...b, ...row } : b)));
    else setWeeklyBookings(prev => prev.map(b => (b.booking_weekly_id === row.booking_weekly_id ? { ...b, ...row } : b)));
  };
  const updateBooking = async (kind: "daily" | "weekly", id: string, field: "payment" | "attendance") => {
    const list: any[] = kind === "daily" ? dailyBookings : weeklyBookings;
    const current = list.find(b => (kind === "daily" ? b.booking_daily_id : b.booking_weekly_id) === id);
    if (!current) return;
    const res = field === "payment"
      ? await apiSetBookingPayment(kind, id, current.payment_status !== "paid")
      : await apiSetBookingAttendance(kind, id, !current.attended);
    if (!res.success) {
      alert("لم يتم حفظ التعديل.\n" + res.error);
      return;
    }
    replaceBooking(kind, res.data);
  };
  const handleTogglePaymentDaily = (id: string) => updateBooking("daily", id, "payment");
  const handleToggleAttendedDaily = (id: string) => updateBooking("daily", id, "attendance");

  // Bookings log filters: one trip's bookings, payment, attendance, status and a quick search
  const [bkTrip, setBkTrip] = useState("");
  const [bkPay, setBkPay] = useState<"all" | "paid" | "unpaid">("all");
  const [bkAttend, setBkAttend] = useState<"all" | "yes" | "no">("all");
  const [bkStatus, setBkStatus] = useState<"all" | "active" | "cancelled">("all");
  const [bkQuery, setBkQuery] = useState("");
  const bookingMatches = (b: any, kind: "daily" | "weekly") => {
    const tripId = kind === "daily" ? b.daily_trip_id : b.weekly_trip_id;
    if (bkTrip && bkTrip !== `${kind}:${tripId}`) return false;
    const paid = b.payment_status === "paid";
    if (bkPay === "paid" && !paid) return false;
    if (bkPay === "unpaid" && paid) return false;
    if (bkAttend === "yes" && !b.attended) return false;
    if (bkAttend === "no" && b.attended) return false;
    const cancelled = String(b.booking_status || "").startsWith("ملغ");
    if (bkStatus === "active" && cancelled) return false;
    if (bkStatus === "cancelled" && !cancelled) return false;
    const q = bkQuery.trim();
    if (q) {
      const id = String(kind === "daily" ? b.booking_daily_id : b.booking_weekly_id);
      if (!id.includes(q) && !String(b.tourist_name || "").includes(q) && !String(b.tourist_id || "").includes(q)) return false;
    }
    return true;
  };
  const filteredDaily = dailyBookings.filter((b) => bookingMatches(b, "daily"));
  const filteredWeekly = weeklyBookings.filter((b) => bookingMatches(b, "weekly"));

  // "#" column = registration order (first registered = 1), fixed per record whatever the search, filter or sort
  // Same order as the guides table's default "newest first" (undated guides last, by licence number), so the numbers run neatly
  const guideNo = useMemo(() => registrationRank(guides, (g) => (g as any).created_at, (g) => String(g.license_number), (a, b) => String(a.license_number).localeCompare(String(b.license_number))), [guides]);
  const dailyTripNo = useMemo(() => registrationRank(dailyTrips, (d) => (d as any).created_at || dateFromId(d.id), (d) => String(d.id)), [dailyTrips]);
  const weeklyTripNo = useMemo(() => registrationRank(weeklyTrips, (w) => (w as any).created_at || dateFromId(w.id), (w) => String(w.id)), [weeklyTrips]);
  const privateTripNo = useMemo(() => registrationRank(privateTrips, (pt) => (pt as any).created_at, (pt) => String(pt.private_trip_id)), [privateTrips]);
  const reviewNo = useMemo(() => registrationRank(reviews, (r) => r.created_at, (r) => String(r.id)), [reviews]);
  const vehicleNo = useMemo(() => registrationRank(vehicles, (v) => (v as any).created_at || dateFromId((v as any).vehicle_image || (v as any).photo || ""), (v) => String(v.plate_number)), [vehicles]);
  const touristNo = useMemo(() => registrationRank(tourists, (t) => t.created_at, (t) => String(t.tourist_id)), [tourists]);
  const companyNo = useMemo(() => registrationRank(companies, (c) => (c as any).created_at || (c as any).contract_start_date, (c) => String(c.contract_number)), [companies]);
  const dailyNo = useMemo(() => registrationRank(dailyBookings, (b) => b.booking_date, (b) => String(b.booking_daily_id)), [dailyBookings]);
  const weeklyNo = useMemo(() => registrationRank(weeklyBookings, (b) => b.booking_date, (b) => String(b.booking_weekly_id)), [weeklyBookings]);
  const bkFiltersOn = !!bkTrip || bkPay !== "all" || bkAttend !== "all" || bkStatus !== "all" || !!bkQuery.trim();
  const handleTogglePaymentWeekly = (id: string) => updateBooking("weekly", id, "payment");
  const handleToggleAttendedWeekly = (id: string) => updateBooking("weekly", id, "attendance");

  // The bus of a trip, followed live from the trips list
  const [trackingTrip, setTrackingTrip] = useState<{ kind: string; id: string } | null>(null);

  // New event requests waiting for review (badge on «العروض والفعاليات»)
  const [pendingEvents, setPendingEvents] = useState(0);
  useEffect(() => {
    apiGetEvents(true).then((list) => setPendingEvents((list ?? []).filter((e) => e.status === "بانتظار المراجعة").length));
  }, []);

  /* ---- TICKET SCANNER & VERIFICATION (DelniDB e-ticket validation) ---- */
  const [scanCode, setScanCode] = useState("");
  const [scannedTicket, setScannedTicket] = useState<any | null>(null);
  const scanTicketRef = useRef<HTMLDivElement>(null);
  const [scanStatusMsg, setScanStatusMsg] = useState<{ type: "success" | "error" | "info"; msg: string } | null>(null);
  // Event tickets (EVT-…) are checked at the same desk
  const [scannedEventOrder, setScannedEventOrder] = useState<EventOrder | null>(null);

  const handleVerifyTicketCode = async (codeToSearch: string) => {
    const raw = codeToSearch.trim();
    if (!raw) {
      setScanStatusMsg({ type: "error", msg: "يرجى كتابة رقم التذكرة أولاً." });
      return;
    }
    setScannedEventOrder(null);
    if (raw.toUpperCase().startsWith("EVT-")) {
      const ev = await apiFindEventTicket(raw.toUpperCase());
      setScannedTicket(null);
      if (!ev.success) {
        setScanStatusMsg({ type: "error", msg: `${ev.error} (${raw})` });
        return;
      }
      setScannedEventOrder(ev.data);
      setScanStatusMsg({ type: "success", msg: "وُجدت تذكرة الفعالية. راجع بياناتها قبل التأكيد." });
      return;
    }
    const res = await apiFindTicket(raw);
    if (!res.success) {
      setScannedTicket(null);
      setScanStatusMsg({ type: "error", msg: `${res.error} (${raw})` });
      return;
    }
    const b = res.data;
    const isDaily = res.kind === "daily";
    setScannedTicket({
      code: isDaily ? b.booking_daily_id : b.booking_weekly_id,
      isDaily,
      touristName: b.tourist_name || b.tourist_id,
      touristId: b.tourist_id,
      tripTitle: b.trip_title || (isDaily ? "رحلة يومية" : "رحلة متعددة الأيام"),
      seats: Number(b.number_of_seats) || 1,
      totalPrice: Number(b.total_price) || 0,
      paymentStatus: b.payment_status || "unpaid",
      attended: b.attended === true || b.attended === 1 || b.attended === "1",
      bookingStatus: b.booking_status || "",
      // A daily ticket is for one run date; otherwise show when it was booked
      date: isDaily && b.trip_date ? String(b.trip_date).slice(0, 10) : (b.booking_date ? new Date(b.booking_date).toLocaleDateString("ar-LY") : ""),
      guideName: b.guide_name || "—",
      rawBooking: b,
    });
    setScanStatusMsg({ type: "success", msg: "وُجدت التذكرة. راجع بياناتها قبل التأكيد." });
  };

  // Cash received and tourist checked in, saved in DelniDB (the server notifies the tourist)
  const handleConfirmAndPayTicket = async () => {
    if (!scannedTicket) return;
    const kind = scannedTicket.isDaily ? "daily" : "weekly";
    const res = await apiCheckInBooking(kind, scannedTicket.code);
    if (!res.success) {
      setScanStatusMsg({ type: "error", msg: "لم يتم تأكيد التذكرة: " + res.error });
      return;
    }
    replaceBooking(kind, res.data);
    setScannedTicket((prev: any) => ({ ...prev, paymentStatus: "paid", attended: true, bookingStatus: res.data.booking_status }));
    setScanStatusMsg({
      type: "success",
      msg: `سُجّل استلام المبلغ وحضور ${scannedTicket.touristName}، ووصله إشعار بذلك.`
    });
  };

  const { language } = useLanguage();
  const isAr = language === 'ar';

  const storedUser = getStoredSession()?.user as { name?: string; email?: string; is_super_admin?: boolean; permissions?: string[] | null } | null;
  const rawAdminName = storedUser?.name?.trim();
  const adminEmail = (storedUser?.email || "").toLowerCase();
  const isSuperAdmin = Boolean(storedUser?.is_super_admin) || adminEmail === "masara2002@gmail.com";
  const adminPermissions = Array.isArray(storedUser?.permissions) ? storedUser.permissions : null;
  const adminName =
    rawAdminName && rawAdminName.toLowerCase() !== "admin"
      ? rawAdminName
      : adminEmail === "masara2002@gmail.com"
        ? (isAr ? "مسرة" : "Masara")
        : adminEmail === "khansaa239@gmail.com"
          ? (isAr ? "خنساء" : "Khansa")
          : (isAr ? "فريق إدارة دلّني" : "Delni Admin");

  const PERMISSION_OPTIONS: { id: string; label: string }[] = [
    { id: "scanner", label: isAr ? "تأكيد التذاكر" : "Ticket Check-in" },
    { id: "companies", label: isAr ? "شركات النقل" : "Transport Companies" },
    { id: "drivers", label: isAr ? "السائقون" : "Drivers" },
    { id: "guides", label: isAr ? "اعتماد المرشدين" : "Guide Verification" },
    { id: "tourists", label: isAr ? "إدارة السياح" : "Tourists Management" },
    { id: "trips", label: isAr ? "الرحلات وتعيينها" : "Manage Trips" },
    { id: "vehicles", label: isAr ? "أسطول المركبات" : "Vehicles" },
    { id: "bookings", label: isAr ? "الحجوزات والدفع" : "Bookings & Payments" },
    { id: "offers", label: isAr ? "العروض الترويجية" : "Promotions" },
    { id: "private_trips", label: isAr ? "الرحلات الخاصة" : "Private Trips" },
    { id: "hotels", label: isAr ? "الفنادق" : "Hotels" },
    { id: "restaurants", label: isAr ? "المطاعم والمقاهي" : "Restaurants" },
    { id: "landmarks", label: isAr ? "المعالم السياحية" : "Landmarks" },
    { id: "reviews", label: isAr ? "التقييمات" : "Reviews" },
    { id: "analytics", label: isAr ? "الإحصائيات" : "Analytics" },
    { id: "inquiries_chat", label: isAr ? "الاستفسارات والشات" : "Inquiries & Chat" },
  ];

  const [adminAccounts, setAdminAccounts] = useState<AdminAccount[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminName, setNewAdminName] = useState("");
  const [newAdminEmail, setNewAdminEmail] = useState("");
  const [newAdminPassword, setNewAdminPassword] = useState("");
  const [newAdminPerms, setNewAdminPerms] = useState<string[]>([]);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [adminFeedback, setAdminFeedback] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [editingPermAdminId, setEditingPermAdminId] = useState<number | null>(null);
  const [editingPermsDraft, setEditingPermsDraft] = useState<string[]>([]);

  const loadAdmins = async () => {
    if (!isSuperAdmin) return;
    setLoadingAdmins(true);
    const list = await apiGetAdmins();
    setAdminAccounts(list);
    setLoadingAdmins(false);
  };

  useEffect(() => {
    if (isSuperAdmin && active === "admins") {
      loadAdmins();
    }
  }, [isSuperAdmin, active]);

  const allNav: NavItem[] = [
    { id: "overview", label: isAr ? "نظرة عامة" : "Overview", icon: <AppIcon name="chart" /> },
    // Badges count only items waiting for the admin (hidden at zero)
    { id: "scanner", label: isAr ? "تأكيد التذاكر برقم التذكرة" : "Ticket check-in", icon: <AppIcon name="ticket" /> },
    { id: "companies", label: isAr ? "شركات النقل" : "Transport Companies", icon: <AppIcon name="bus" /> },
    { id: "drivers", label: isAr ? "السائقون المسجلون" : "Registered Drivers", icon: <AppIcon name="car" /> },
    { id: "guides", label: isAr ? "اعتماد وثائق المرشدين" : "Guide Verification", icon: <AppIcon name="map" />, badge: guides.filter(g => g.verification_status?.includes("بانتظار") || g.verification_status?.includes("انتظار") || g.verification_status?.includes("مراجعة")).length || undefined },
    { id: "tourists", label: isAr ? "إدارة وتقييد السياح" : "Tourists Management", icon: <AppIcon name="users" /> },
    { id: "trips", label: isAr ? "إدارة وتعيين الرحلات" : "Manage & Assign Tours", icon: <AppIcon name="compass" />, badge: [...weeklyTrips, ...dailyTrips].filter(t => t.guide_approval_status === "اعتذر المرشد").length || undefined },
    { id: "vehicles", label: isAr ? "أسطول المركبات" : "Vehicles", icon: <AppIcon name="bus" /> },
    { id: "bookings", label: isAr ? "سجل الحجوزات والدفع" : "Bookings & Payments", icon: <AppIcon name="ticket" />, badge: [...dailyBookings, ...weeklyBookings].filter(b => b.payment_status !== "paid").length || undefined },
    { id: "offers", label: isAr ? "العروض الترويجية" : "Promotions & Offers", icon: <AppIcon name="target" /> },
    { id: "private_trips", label: isAr ? "الرحلات الخاصة" : "Private Custom Trips", icon: <AppIcon name="crown" />, badge: privateTrips.filter(p => p.status_order === "قيد الدراسة" || p.status_order === "اعتذر المرشد").length || undefined },
    { id: "hotels", label: isAr ? "أماكن الإقامة والفنادق" : "Hotels & Stays", icon: "" },
    { id: "restaurants", label: isAr ? "المطاعم والمقاهي" : "Restaurants & Cafés", icon: <AppIcon name="food" /> },
    { id: "malls", label: isAr ? "المولات والمراكز التجارية" : "Malls", icon: <ShoppingBag className="w-[18px] h-[18px]" aria-hidden="true" /> },
    { id: "events", label: isAr ? "العروض والفعاليات" : "Events", icon: <Megaphone className="w-[18px] h-[18px]" aria-hidden="true" />, badge: pendingEvents || undefined },
    { id: "landmarks", label: isAr ? "المعالم السياحية" : "Landmarks", icon: <AppIcon name="landmark" /> },
    { id: "advertisers", label: isAr ? "الشركاء الإعلانيون" : "Ad partners", icon: <Megaphone className="w-[18px] h-[18px]" aria-hidden="true" /> },
    { id: "beaches", label: isAr ? "شواطئ ليبيا" : "Beaches", icon: <Waves className="w-[18px] h-[18px]" aria-hidden="true" /> },
    { id: "crafts", label: isAr ? "الحرف اليدوية" : "Handicrafts", icon: <Gem className="w-[18px] h-[18px]" aria-hidden="true" /> },
    { id: "souvenirs", label: isAr ? "ماذا تأخذ من المعالم" : "Souvenirs", icon: <Gift className="w-[18px] h-[18px]" aria-hidden="true" /> },
    { id: "experiences", label: isAr ? "تجارب السياح" : "Tourist experiences", icon: <CameraIcon className="w-[18px] h-[18px]" aria-hidden="true" /> },
    { id: "reviews", label: isAr ? "التقييمات والمراجعات" : "Reviews & Ratings", icon: <AppIcon name="star" /> },
    { id: "analytics", label: isAr ? "إحصائيات الأكثر حجزاً وتقييماً" : "Analytics & Stats", icon: <AppIcon name="chart" /> },
    { id: "inquiries_chat", label: isAr ? "الاستفسارات والشات بوت" : "Inquiries & AI Chat", icon: <AppIcon name="chat" />, badge: chatSessions.filter(s => s.unread).length || undefined },
    ...(isSuperAdmin ? [{ id: "admins", label: isAr ? "إدارة المشرفين والصلاحيات" : "Admins & Permissions", icon: <AppIcon name="shield" /> }] : []),
  ];

  const hasSectionAccess = (sectionId: string) =>
    isSuperAdmin || !adminPermissions || sectionId === "overview" || adminPermissions.includes(sectionId);

  const nav = allNav.map((item) =>
    hasSectionAccess(item.id)
      ? item
      : { ...item, label: `${item.label} 🔒` }
  );

  const currentTabAllowed = hasSectionAccess(active);

  /* ============ RENDER ============ */
  return (
    <DashboardShell role="admin" roleLabel={isSuperAdmin ? (isAr ? "مدير النظام الرئيسي" : "Super Admin") : (isAr ? "مشرف بصلاحيات مخصصة" : "Sub-Admin")} userName={adminName} nav={nav} active={active} onNavigate={setActive}>
      {active !== "inquiries_chat" && (
        <>
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold mb-2">
              <TimeGreeting name={adminName} />
              <span>·</span>
              <span>{isAr ? "مدير النظام النشط حالياً" : "Currently active admin"}</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-black text-foreground">
              {isAr ? `لوحة الإدارة الشاملة — أهلاً ${adminName}` : `Admin Dashboard — Welcome ${adminName}`}
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {isAr
                ? "الرقابة الكلية ومتابعة السيارات المتاحة بالمنصة من مختلف الشركات وتعيينها على الرحلات."
                : "Complete oversight, fleet tracking, guide approvals, and trip assignment management."}
            </p>
          </div>

          {/* KPI Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <StatCard label={isAr ? "شركات النقل" : "Transport Cos."} value={companies.length} hint={(() => {
              // Companies are «نشطة» or «موقوفة» (suspended by the admin); there is no «موثق» status for them
              const suspended = companies.filter((c) => c.status === "موقوفة").length;
              const active = companies.length - suspended;
              return isAr ? `${active} نشطة${suspended ? ` · ${suspended} موقوفة` : ""}` : `${active} active${suspended ? ` · ${suspended} suspended` : ""}`;
            })()} icon={<AppIcon name="bus" />} tone="clay" />
            <StatCard label={isAr ? "السائقون المسجلون" : "Registered Drivers"} value={drivers.length} hint={isAr ? "مسجلون عبر شركات النقل" : "Registered via Transport Cos"} icon={<AppIcon name="car" />} tone="sea" />
            <StatCard label={isAr ? "طلبات اعتماد المرشدين" : "Guide Verification Requests"} value={guides.filter(g => g.verification_status?.includes("بانتظار") || g.verification_status?.includes("انتظار") || g.verification_status?.includes("مراجعة")).length} hint={isAr ? "وثائق بانتظار المراجعة" : "Pending documents review"} icon={<AppIcon name="map" />} tone="sun" />
            <StatCard label={isAr ? "الرحلات الخاصة VIP" : "VIP Custom Trips"} value={privateTrips.length} hint={isAr ? `${privateTrips.filter(p => p.status_order === "قيد الدراسة").length} طلبات جديدة` : `${privateTrips.filter(p => p.status_order === "قيد الدراسة").length} New Requests`} icon={<AppIcon name="crown" />} tone="green" />
          </div>
        </>
      )}

      {/* ACCESS DENIED VIEW FOR RESTRICTED SECTIONS */}
      {!currentTabAllowed && (
        <div className="bg-white border border-red-200 rounded-2xl p-8 md:p-12 text-center shadow-card space-y-4 my-6">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-red-50 border border-red-200 grid place-items-center text-3xl">
            🔒
          </div>
          <h2 className="text-xl font-black text-foreground">
            {isAr ? "ليست لديك صلاحية للوصول إلى هذا القسم" : "You do not have permission to access this section"}
          </h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            {isAr
              ? `عذراً ${adminName}، هذا القسم غير مفعّل ضمن صلاحيات حسابك الحالية. يمكنك التواصل مع مدير النظام الرئيسي (مسرة) لتفعيل الصلاحية.`
              : `Sorry ${adminName}, this section is not enabled for your account permissions. Please contact the Super Admin (Masara).`}
          </p>
          <div>
            <button
              type="button"
              onClick={() => setActive("overview")}
              className="px-6 h-10 rounded-xl bg-gradient-sea text-white text-xs font-black shadow-soft hover:opacity-95"
            >
              {isAr ? "العودة إلى نظرة عامة" : "Back to Overview"}
            </button>
          </div>
        </div>
      )}

      {currentTabAllowed && (
        <>
      {/* OVERVIEW TAB */}
      {active === "overview" && (
        <div className="grid lg:grid-cols-3 gap-6 text-right">
          <div className="lg:col-span-2 space-y-6">
            <SectionCard title="أحدث طلبات توثيق المرشدين السياحيين الواردة" action={<button onClick={() => setActive("guides")} className="text-primary text-sm font-black hover:underline cursor-pointer">عرض الكل ({guides.length})</button>}>
              {guides.filter(g => g.verification_status?.includes("بانتظار") || g.verification_status?.includes("انتظار") || g.verification_status?.includes("مراجعة") || g.verification_status === "معلق").length === 0 ? (
                <div className="p-6 text-center text-xs font-bold text-muted-foreground bg-slate-50 rounded-xl border border-slate-200">
                  لا توجد طلبات توثيق مرشدين معلقة حالياً. {guides.length > 0 && <button onClick={() => setActive("guides")} className="text-primary underline mr-1 cursor-pointer">عرض سجل المرشدين المعتمدين ({guides.length})</button>}
                </div>
              ) : (
                <div className="space-y-3">
                  {guides.filter(g => g.verification_status?.includes("بانتظار") || g.verification_status?.includes("انتظار") || g.verification_status?.includes("مراجعة") || g.verification_status === "معلق").map((g) => (
                    <div key={g.license_number} className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 flex flex-wrap justify-between items-center gap-3">
                      <div className="flex items-center gap-3">
                        {g.avatar ? (
                          <img src={g.avatar} alt={g.full_name} className="w-11 h-11 rounded-full object-cover border border-amber-300" />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-800 grid place-items-center text-lg font-black">
                            <AppIcon name="map" />
                          </div>
                        )}
                        <div>
                          <div className="font-black text-foreground text-sm flex items-center gap-2">
                            <span>{g.full_name}</span>
                            <span className="font-mono text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-200 font-bold">{g.license_number}</span>
                          </div>
                          {g.email && <div className="text-xs text-primary font-bold mt-0.5"><AppIcon name="mail" /> {g.email} • <AppIcon name="phone" /> {g.phone_number}</div>}
                          <div className="text-xs text-muted-foreground mt-0.5"><AppIcon name="file" /> {g.certificate_name || g.certificate || "ترخيص سياحي رسمي"}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button onClick={() => setViewingGuide(g)} className="px-4 py-2 bg-gradient-sea text-white rounded-xl text-xs font-black shadow-xs hover:opacity-95 transition cursor-pointer">
                          معاينة الوثائق والاعتماد <AppIcon name="file" />
                        </button>
                        <button onClick={() => handleVerifyGuide(g.license_number, "موثق")} className="px-3 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black shadow-xs transition cursor-pointer">
                          قبول فوري ✓
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
            <SectionCard
              title="أحدث التقييمات الواردة من السياح"
              action={reviews.length > 0 ? <button onClick={() => setActive("reviews")} className="text-primary text-sm font-black hover:underline cursor-pointer">عرض الكل ({reviews.length})</button> : undefined}
            >
              <OverviewReviews reviews={reviews} onOpen={() => setActive("reviews")} />
            </SectionCard>
          </div>
          <div className="space-y-6">
            <SectionCard title="إجراءات سريعة للأدمن">
              <div className="grid grid-cols-2 gap-2">
                <QuickAction icon={<AppIcon name="bus" />} label="إضافة شركة نقل" onClick={() => setShowAddCompany(true)} />
                <QuickAction icon={<AppIcon name="compass" />} label="رحلة يومية" onClick={() => setShowAddTrip("daily")} />
                <QuickAction icon={<AppIcon name="calendar" />} label="رحلة متعددة الأيام" onClick={() => setShowAddTrip("weekly")} />
                <QuickAction icon={<Building2 className="w-5 h-5 text-[#00736F]" aria-hidden="true" />} label="إضافة فندق" onClick={() => setShowAddHotel(true)} />
                <QuickAction icon={<AppIcon name="food" />} label="إضافة مطعم" onClick={() => setShowAddRestaurant(true)} />
                <QuickAction icon={<AppIcon name="landmark" />} label="معلم سياحي" onClick={() => setShowAddAttraction(true)} />
                <QuickAction
                  icon={<Megaphone className="w-5 h-5 text-[#00736F]" aria-hidden="true" />}
                  label="إضافة إعلان ترويجي"
                  onClick={() => setShowAddEvent(true)}
                />
                <QuickAction
                  icon={<ShoppingBag className="w-5 h-5 text-[#00736F]" aria-hidden="true" />}
                  label="إضافة مول"
                  onClick={() => { setActive("malls"); setMallNewRequest((n) => n + 1); }}
                />
                <QuickAction
                  icon={<Waves className="w-5 h-5 text-[#0E7490]" aria-hidden="true" />}
                  label="إضافة شاطئ"
                  onClick={() => { setActive("beaches"); setExploreNew("beach"); }}
                />
                <QuickAction
                  icon={<Gem className="w-5 h-5 text-[#B45309]" aria-hidden="true" />}
                  label="إضافة حرفة يدوية"
                  onClick={() => { setActive("crafts"); setExploreNew("craft"); }}
                />
                <QuickAction icon={<AppIcon name="target" />} label="عرض يومي" onClick={() => setShowAddDailyOffer(true)} />
                <QuickAction icon={<AppIcon name="gift" />} label="عرض رحلة متعددة الأيام" onClick={() => setShowAddWeeklyOffer(true)} />
              </div>
            </SectionCard>
          </div>
        </div>
      )}

      {/* SCANNER & VERIFICATION TAB: look up a ticket by its number, check it, then confirm payment and attendance */}
      {active === "scanner" && (() => {
        const allBookings = [...dailyBookings, ...weeklyBookings];
        const paidCount = allBookings.filter((b: any) => b.payment_status === "paid").length;
        const attendedCount = allBookings.filter((b: any) => b.attended === true || b.attended === 1 || b.attended === "1").length;
        const t = scannedTicket;
        const tCancelled = !!t && /ملغ/.test(String(t.bookingStatus || ""));
        const tDone = !!t && t.paymentStatus === "paid" && t.attended;
        return (
        <div className="space-y-6 text-right animate-in fade-in duration-200">
          {/* Search hero */}
          <div className="relative overflow-hidden rounded-[28px] bg-[#0B3B4A] text-white px-5 py-7 sm:px-9 sm:py-9">
            <div aria-hidden="true" className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#00736F] opacity-60 blur-3xl" />
            <div aria-hidden="true" className="absolute -bottom-32 right-1/4 h-64 w-64 rounded-full bg-[#2DBFB3] opacity-20 blur-3xl" />
            <div className="relative grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold text-[#B7E8E2] ring-1 ring-white/15">
                  <AppIcon name="ticket" /> مكتب تأكيد التذاكر
                </div>
                <h2 className="mt-3 text-2xl sm:text-[30px] font-black leading-tight tracking-tight">تحقّق من التذكرة وأكّد الحضور</h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/75">
                  اكتب رقم التذكرة كما يظهر عند السائح. تظهر لك تذكرته كاملة، ثم تؤكد استلام المبلغ وحضوره بضغطة واحدة.
                </p>
                <form
                  onSubmit={(e) => { e.preventDefault(); handleVerifyTicketCode(scanCode); }}
                  className="mt-6 flex max-w-2xl flex-col gap-2 rounded-[20px] bg-white p-2 shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] sm:flex-row"
                >
                  <label className="relative flex-1">
                    <span className="sr-only">رقم التذكرة</span>
                    <span className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-lg text-[#00736F]"><AppIcon name="ticket" /></span>
                    <input
                      type="text"
                      value={scanCode}
                      onChange={(e) => setScanCode(e.target.value)}
                      placeholder="مثال: BKW-261107183218-4814"
                      dir="ltr"
                      className="h-12 w-full rounded-2xl bg-transparent pr-12 pl-4 text-right font-mono text-base font-black text-[#0F172A] outline-none placeholder:font-sans placeholder:font-semibold placeholder:text-slate-400"
                      autoFocus
                    />
                  </label>
                  <button
                    type="submit"
                    className="flex h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#00736F] px-7 text-sm font-black text-white transition hover:bg-[#0F172A] active:scale-[0.98]"
                  >
                    <AppIcon name="search" /> تحقّق
                  </button>
                </form>
              </div>
              <div className="grid grid-cols-3 gap-2 lg:w-[340px]">
                {[
                  { label: "حجوزات نشطة", value: allBookings.length },
                  { label: "مدفوعة", value: paidCount },
                  { label: "حضرت", value: attendedCount },
                ].map((k) => (
                  <div key={k.label} className="rounded-2xl bg-white/[0.07] px-3 py-3 text-center ring-1 ring-white/10">
                    <div className="text-2xl font-black tabular-nums">{k.value}</div>
                    <div className="mt-0.5 text-[11px] font-bold text-[#B7E8E2]">{k.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Result message */}
          {scanStatusMsg && (
            <div
              role="status"
              className={`flex items-start gap-3 rounded-2xl px-4 py-3.5 text-sm font-bold ring-1 animate-in fade-in duration-200 ${
                scanStatusMsg.type === "success"
                  ? "bg-emerald-50 text-emerald-900 ring-emerald-200"
                  : scanStatusMsg.type === "error"
                  ? "bg-red-50 text-red-900 ring-red-200"
                  : "bg-teal-50 text-teal-900 ring-teal-200"
              }`}
            >
              <span className="mt-0.5 text-base">
                {scanStatusMsg.type === "success" ? <AppIcon name="check" /> : scanStatusMsg.type === "error" ? <AppIcon name="alert" /> : <AppIcon name="info" />}
              </span>
              <span className="leading-relaxed">{scanStatusMsg.msg}</span>
            </div>
          )}

          {/* The ticket found, or how the desk works when nothing is searched yet */}
          {scannedEventOrder ? (
            <div className="rounded-[28px] bg-[#F3ECE1] p-3 sm:p-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <EventTicket
                ref={scanTicketRef}
                order={scannedEventOrder}
                withChips
                actions={
                  <>
                    <button type="button" onClick={() => { setScannedEventOrder(null); setScanStatusMsg(null); setScanCode(""); }} className="h-11 cursor-pointer rounded-full px-5 text-sm font-black text-[#0F172A] transition hover:bg-white/70">
                      تذكرة أخرى
                    </button>
                    <button type="button" onClick={() => printTicket(scanTicketRef.current, `تذكرة ${scannedEventOrder.order_id}`)} className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-sm font-black text-[#0F172A] ring-1 ring-[#E8E2D6] transition hover:bg-[#FAF8F5]">
                      <Printer className="w-4 h-4" /> طباعة التذكرة
                    </button>
                    {scannedEventOrder.order_status === "مؤكدة" && !scannedEventOrder.checked_in_at && (
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await apiCheckinEventTicket(scannedEventOrder.order_id);
                          if (r.success) {
                            setScannedEventOrder(r.data);
                            setScanStatusMsg({ type: "success", msg: `سُجّل الدخول واستلام ${r.data.total_price} د.ل.` });
                          } else setScanStatusMsg({ type: "error", msg: "لم يتم التأكيد: " + r.error });
                        }}
                        className="h-11 cursor-pointer rounded-full bg-[#D96B27] px-6 text-sm font-black text-white transition hover:bg-[#C45C1C]"
                      >
                        تأكيد استلام المبلغ والدخول
                      </button>
                    )}
                  </>
                }
              />
            </div>
          ) : t ? (
            <div className="rounded-[28px] bg-[#F3ECE1] p-3 sm:p-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
              <ETicket
                ref={scanTicketRef}
                code={t.code}
                tripName={t.tripTitle}
                kindLabel={t.isDaily ? "رحلة يومية" : "رحلة متعددة الأيام"}
                status={tCancelled ? "cancelled" : tDone ? "completed" : t.paymentStatus === "paid" ? "confirmed" : "pending"}
                statusLabel={tCancelled ? "ملغاة" : tDone ? "تم الحضور" : t.paymentStatus === "paid" ? "مدفوعة" : "بانتظار السداد"}
                passenger={t.touristName}
                facts={[
                  { icon: "calendar", label: t.isDaily ? "تاريخ الرحلة" : "تاريخ الحجز", value: t.date || "—" },
                  { icon: "compass", label: "المرشد السياحي", value: t.guideName },
                  { icon: "id", label: "رقم السائح", value: String(t.touristId || "—") },
                  { icon: "clipboard", label: "حالة الحجز", value: t.bookingStatus || "—" },
                ]}
                seats={t.seats}
                total={`${t.totalPrice} د.ل`}
                chips={[
                  { label: t.paymentStatus === "paid" ? "المبلغ مستلم" : "المبلغ لم يُستلم بعد", on: t.paymentStatus === "paid" },
                  { label: t.attended ? "الحضور مسجّل" : "الحضور لم يُسجّل بعد", on: !!t.attended },
                ]}
                actions={
                  <>
                    <button
                      type="button"
                      onClick={() => { setScannedTicket(null); setScanStatusMsg(null); setScanCode(""); }}
                      className="h-11 cursor-pointer rounded-full px-5 text-sm font-black text-[#0F172A] transition hover:bg-white/70"
                    >
                      تذكرة أخرى
                    </button>
                    <button
                      type="button"
                      onClick={() => printTicket(scanTicketRef.current, `تذكرة ${t.code}`)}
                      className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-sm font-black text-[#0F172A] ring-1 ring-[#E8E2D6] transition hover:bg-[#FAF8F5]"
                    >
                      <Printer className="w-4 h-4" /> طباعة التذكرة
                    </button>
                    {!tCancelled && (tDone ? (
                      <span className="flex h-11 items-center gap-2 rounded-full bg-emerald-50 px-5 text-sm font-black text-emerald-800 ring-1 ring-emerald-200">
                        <AppIcon name="check" /> مؤكدة ومسجّلة
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleConfirmAndPayTicket}
                        className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-[#00736F] px-6 text-sm font-black text-white shadow-[0_10px_24px_-12px_rgba(0,115,111,0.9)] transition hover:bg-[#0B3B4A] active:scale-[0.98]"
                      >
                        <AppIcon name="check" /> تأكيد استلام المبلغ والحضور
                      </button>
                    ))}
                  </>
                }
              />
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { icon: "ticket" as const, title: "اكتب رقم التذكرة", text: "الرقم مكتوب في تذكرة السائح على الهاتف أو الورق." },
                { icon: "eye" as const, title: "راجع البيانات", text: "تأكد من اسم السائح والرحلة وعدد المقاعد والمبلغ." },
                { icon: "check" as const, title: "أكّد الحضور", text: "يُسجّل المبلغ والحضور في النظام، ويصل للسائح إشعار." },
              ].map((s, i) => (
                <div key={s.title} className="rounded-2xl bg-white p-5 ring-1 ring-[#E8E2D6]">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#00736F]/10 text-lg text-[#00736F]"><AppIcon name={s.icon} /></span>
                    <span className="text-xs font-black text-slate-400 tabular-nums">0{i + 1}</span>
                  </div>
                  <div className="mt-3 text-[15px] font-black text-[#0F172A]">{s.title}</div>
                  <p className="mt-1 text-[13px] leading-relaxed text-slate-500">{s.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        );
      })()}

      {/* COMPANIES TAB */}
      {active === "companies" && (
        <SectionCard title="إدارة شركات النقل السياحي المتعاقد معها بالمنصة" action={<button onClick={() => setShowAddCompany(true)} className="px-4 py-2 bg-gradient-sea text-white rounded-xl text-xs font-black">+ إضافة شركة جديدة</button>}>
          <ChipFiltered items={companies} groups={COMPANY_CHIPS}>{(shownCompanies) => (
          <div className="overflow-x-auto text-right">
            <table className="w-full text-sm">
              <thead><tr className="text-right text-xs text-muted-foreground border-b border-border">
                <th className="pb-3 font-bold">رقم العقد</th>
                <th className="pb-3 font-bold">اسم الشركة</th>
                <th className="pb-3 font-bold">المدينة ونقطة الانطلاق</th>
                <th className="pb-3 font-bold">الموقع (Google Maps)</th>
                <th className="pb-3 font-bold">الهاتف</th>
                <th className="pb-3 font-bold">الأسطول</th>
                <th className="pb-3 font-bold">الحالة</th>
                <th className="pb-3 font-bold">إجراءات</th>
              </tr></thead>
              <tbody className="divide-y divide-border">
                {newestFirst(shownCompanies, companyNo, (c) => String(c.contract_number)).map((c) => (
                  <tr
                    key={c.id || c.contract_number}
                    data-row-no={companyNo.get(String(c.contract_number))}
                    id={`admin-company-row-${c.contract_number}`}
                    className={licenceRowClass((c as any).contract_end_date, focusId !== "" && String(c.contract_number) === focusId)}
                  >
                    <td className="py-3 font-mono text-xs font-bold">{c.contract_number}</td>
                    <td className="py-3 font-bold text-foreground">{c.name || c.company_name}</td>
                    <td className="py-3">
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${c.city === "بنغازي" ? "bg-amber-50 text-amber-800 border border-amber-200" : "bg-teal-50 text-teal-800 border border-teal-200"}`}>
                        <AppIcon name="pin" /> {c.city || "طرابلس"}
                      </span>
                    </td>
                    <td className="py-3">
                      {c.address && (c.address.startsWith("http") || c.address.includes("maps")) ? (
                        <a
                          href={c.address.startsWith("http") ? c.address : `https://${c.address}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 bg-teal-50 hover:bg-teal-100 text-teal-700 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition"
                        >
                          <AppIcon name="map" /> الخريطة ↗
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground">{c.address || "غير محدد"}</span>
                      )}
                    </td>
                    <td className="py-3 text-muted-foreground">{c.phone || c.phone_number}</td>
                    <td className="py-3 font-bold">{c.total_vehicles} مركبة</td>
                    <td className="py-3"><Badge tone={(c.verification_status || c.status) === "موقوفة" ? "red" : "green"}>{(c.verification_status || c.status) === "موقوفة" ? "موقوفة" : "نشطة"}</Badge></td>
                    <td className="py-3 flex gap-2">
                      <button onClick={() => setEditingCompany(c)} className="px-3 py-1 bg-primary/10 text-primary text-xs font-black rounded-lg">تعديل</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}</ChipFiltered>
        </SectionCard>
      )}

      {/* DRIVERS TAB */}
      {active === "drivers" && (
        <SectionCard title="السائقون المسجلون في المنصة عبر الشركات">
          <DriverListToolbar drivers={drivers} search={driverSearch} onSearch={setDriverSearch} />
          <ChipFiltered
            items={filterDrivers(drivers, driverSearch)}
            groups={[
              { key: "company", label: "الشركة", of: (d: Driver) => companies.find((c) => String(c.contract_number) === String(d.contract_number))?.name || (companies.find((c) => String(c.contract_number) === String(d.contract_number)) as any)?.company_name || String(d.contract_number || "") },
              { key: "status", label: "الحالة", of: (d: Driver) => d.account_status || "" },
            ]}
          >{(shownDrivers) => (
          <div className="overflow-x-auto text-right">
            <table className="w-full text-sm">
              <thead><tr className="text-right text-xs text-muted-foreground border-b border-border">
                <th className="pb-3 font-bold">اسم السائق</th><th className="pb-3 font-bold">رقم الرخصة</th><th className="pb-3 font-bold">صلاحية الرخصة</th><th className="pb-3 font-bold">الهاتف</th><th className="pb-3 font-bold">شركة النقل</th><th className="pb-3 font-bold">المركبة</th><th className="pb-3 font-bold">الحالة</th><th className="pb-3 font-bold">الإجراءات</th>
              </tr></thead>
              <tbody className="divide-y divide-border">
                {shownDrivers.length === 0 && (
                  <tr><td colSpan={8} className="py-8 text-center text-xs font-bold text-slate-400">{driverSearch ? "لا يوجد سائق يطابق البحث." : "لا يوجد سائقون مسجلون."}</td></tr>
                )}
                {shownDrivers.map((d) => (
                  <tr
                    key={d.driver_license_number}
                    id={`admin-driver-row-${d.driver_license_number}`}
                    className={licenceRowClass(d.license_date_valid, focusDriverId !== "" && String(d.driver_license_number) === focusDriverId)}
                  >
                    <td className="py-3 px-1 font-bold text-foreground">{d.full_name}</td>
                    <td className="py-3 font-mono text-xs font-bold">{d.driver_license_number}</td>
                    <td className="py-3"><LicenceBadge date={d.license_date_valid} /></td>
                    <td className="py-3 text-muted-foreground">{d.phone_number}</td>
                    <td className="py-3 font-bold text-primary text-xs">{d.contract_number}</td>
                    <td className="py-3 text-muted-foreground font-bold">
                      {d.assigned_vehicle_plate}
                      {d.current_trip_stage && <div className="text-[11px] font-bold text-primary mt-0.5"><AppIcon name="compass" /> {d.current_trip_stage}</div>}
                    </td>
                    <td className="py-3"><Badge tone={d.account_status === "نشط" ? "green" : "red"}>{d.account_status}</Badge></td>
                    <td className="py-3"><EditAccountButton onClick={() => setEditingAccount(driverEdit(d))} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}</ChipFiltered>
        </SectionCard>
      )}

      {/* GUIDES TAB */}
      {active === "guides" && (
        <SectionCard 
          title="سجل وجدول المرشدين السياحيين المسجلين في المنصة"
          action={
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-muted-foreground">
                إجمالي المرشدين: <span className="font-mono text-primary font-black">{guides.length}</span> (
                <span className="text-emerald-600">{guides.filter(g => g.verification_status === "موثق").length} معتمد</span> — 
                <span className="text-amber-600 mr-1">{guides.filter(g => g.verification_status?.includes("بانتظار") || g.verification_status?.includes("انتظار") || g.verification_status?.includes("مراجعة")).length} بانتظار الاعتماد</span>
                )
              </span>
            </div>
          }
        >
          <EntityListToolbar
            search={guideSearch}
            onSearch={(v) => { setGuideSearch(v); setGuidePage(1); }}
            placeholder="ابحث باسم المرشد أو رقم الترخيص أو الهاتف أو البريد..."
            dates={guides.filter((g) => g.verification_status === "موثق").map((g) => g.license_expiry_date)}
            expiredLabel="ترخيص منتهٍ"
            soonLabel="ينتهي خلال شهر"
          />
          {sortedGuides.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-2xl border border-border text-muted-foreground text-xs font-bold">
              {guideSearch ? "لا يوجد مرشد يطابق البحث." : "لا يوجد مرشدين مسجلين حالياً."}
            </div>
          ) : (
            <div className="text-right">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-right text-xs text-muted-foreground border-b border-border bg-slate-50/60">
                    <th className="py-3 px-3 font-bold">المرشد السياحي</th>
                    <th className="py-3 px-3 font-bold">رقم الرخصة</th>
                    <th className="py-3 px-3 font-bold">صلاحية الترخيص</th>
                    <th className="py-3 px-3 font-bold">المعالم المعتمدة والأيام</th>
                    <th className="py-3 px-3 font-bold">الهاتف والبريد</th>
                    <th className="py-3 px-3 font-bold">الخبرة والأجر</th>
                    <th className="py-3 px-3 font-bold">وثيقة الترخيص المرفقة</th>
                    <th className="py-3 px-3 font-bold" aria-sort={guideSort === "newest" ? "none" : "other"}>
                      <button
                        type="button"
                        onClick={() => { setGuideSort((v) => (v === "newest" ? 0 : v === 3 ? "newest" : ((v + 1) as 1 | 2 | 3))); setGuidePage(1); }}
                        title={`الترتيب الآن: ${guideSort === "newest" ? "بترتيب التسجيل (الأحدث آخراً)" : GUIDE_STATUS_ORDERS[guideSort].label} — اضغط للترتيب التالي`}
                        className={`inline-flex items-center gap-1 font-bold cursor-pointer rounded-md px-1.5 py-0.5 -mx-1.5 transition hover:bg-primary/10 hover:text-primary ${guideSort !== "newest" ? "text-primary" : ""}`}
                      >
                        حالة الحساب
                        <span aria-hidden="true" className="text-[10px] tabular-nums">{guideSort === "newest" ? "⇅" : `${guideSort + 1}/4`}</span>
                      </button>
                    </th>
                    <th className="py-3 px-3 font-bold text-center">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {guidesPage.map((g) => (
                    <tr
                      key={g.license_number}
                      data-row-no={guideNo.get(String(g.license_number))}
                      id={`admin-guide-row-${g.license_number}`}
                      className={licenceRowClass(g.verification_status === "موثق" ? g.license_expiry_date : null, focusId !== "" && String(g.license_number) === focusId)}
                    >
                      {/* Name & Avatar */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          {g.avatar ? (
                            <img src={g.avatar} alt={g.full_name} className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0" />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-100 text-slate-600 grid place-items-center text-base shrink-0 border border-slate-200">
                              <AppIcon name="user" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="font-black text-foreground text-sm flex items-center gap-1.5 flex-wrap">
                              {g.full_name}
                              {isRecentlyRegistered((g as any).created_at) && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#F2C46D]/25 text-[#8A5A00] border border-[#F2C46D]/60">جديد</span>
                              )}
                            </div>
                            {g.title && <div className="text-[11px] text-primary font-bold">{g.title}</div>}
                          </div>
                        </div>
                      </td>

                      {/* License Number */}
                      <td className="py-3 px-3 font-mono text-xs font-bold text-slate-800 whitespace-nowrap">
                        <span className="bg-slate-100 px-2 py-1 rounded border border-slate-200" dir="ltr">
                          {g.license_number}
                        </span>
                      </td>

                      {/* Licence validity (red once expired, amber within 30 days) */}
                      <td className="py-3 px-3"><LicenceBadge date={g.license_expiry_date} /></td>

                      {/* Normalized Landmarks & Days */}
                      <td className="py-3 px-3 max-w-[220px]">
                        <div className="flex flex-col gap-1">
                          {g.places && g.places.length > 0 ? (
                            <span className="text-xs font-bold text-[#EA580C] bg-orange-50/80 px-2.5 py-0.5 rounded-lg border border-orange-200/60 block truncate" title={g.places.map((p: any) => p.place_name).join('، ')}>
                              <AppIcon name="landmark" /> {g.places.length} معالم: {g.places.map((p: any) => p.place_name).slice(0, 2).join('، ')}{g.places.length > 2 ? '...' : ''}
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-slate-500 bg-slate-50 px-2 py-0.5 rounded-lg border border-slate-200 block truncate">
                              <AppIcon name="landmark" /> غير محدد
                            </span>
                          )}
                          {Array.isArray(g.working_days) && g.working_days.length > 0 ? (
                            <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200/60 block truncate">
                              <AppIcon name="calendar" /> {g.working_days.slice(0, 3).join('، ')}{g.working_days.length > 3 ? '...' : ''}
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* Contact Info */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-xs font-semibold text-slate-700">{g.phone_number || "—"}</div>
                        {g.email && <div className="text-[11px] text-muted-foreground">{g.email}</div>}
                      </td>

                      {/* Experience & Daily Rate */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="text-xs font-bold text-foreground">
                          {g.years_of_experience ? `${g.years_of_experience} سنوات خبرة` : "—"}
                        </div>
                        <div className="text-[11px] font-black text-emerald-700">
                          {(g.daily_rate || g.price_per_day) ? `${g.daily_rate || g.price_per_day} د.ل / اليوم` : "السعر غير محدد"}
                        </div>
                      </td>

                      {/* Certificate Document */}
                      <td className="py-3 px-3">
                        {g.digital_certificate_file || g.certificate_name ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-xs font-semibold text-slate-800 truncate max-w-[170px]" title={g.certificate_name || g.certificate}>
                              <AppIcon name="file" /> {g.certificate_name || "مستند ترخيص"}
                            </span>
                            <span className="text-[11px] text-emerald-600 font-bold">✓ وثيقة مرفوعة</span>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">لا يوجد ملف مرفق</span>
                        )}
                      </td>

                      {/* Verification Status Badge */}
                      <td className="py-3 px-3">
                        <Badge tone={g.verification_status === "موثق" ? "green" : g.verification_status === "مرفوض" ? "red" : "sun"}>
                          {g.verification_status || "بانتظار التوثيق"}
                        </Badge>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setViewingGuide(g)}
                            className="px-3 py-1.5 bg-gradient-sea text-white rounded-lg text-xs font-black shadow-xs hover:opacity-95 transition cursor-pointer flex items-center gap-1"
                            title="معاينة الوثائق واعتماد الحساب"
                          >
                            <span>فحص واعتماد</span>
                            <span><AppIcon name="file" /></span>
                          </button>
                          <EditAccountButton onClick={() => setEditingAccount(guideEdit(g))} />
                          {g.verification_status !== "موثق" && (
                            <button
                              onClick={() => handleVerifyGuide(g.license_number, "موثق")}
                              className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-black transition cursor-pointer"
                              title="اعتماد فوري"
                            >
                              قبول ✓
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-xs font-bold text-muted-foreground">
                <span>
                  الترتيب: {guideSort === "newest" ? "بترتيب التسجيل (الأحدث آخراً)" : GUIDE_STATUS_ORDERS[guideSort].label} — عرض {guidesFrom + 1}–{Math.min(guidesFrom + GUIDES_PER_PAGE, sortedGuides.length)} من {sortedGuides.length}
                </span>
                {guidePages > 1 && (
                  <nav aria-label="صفحات جدول المرشدين" className="flex items-center gap-1">
                    <button type="button" disabled={guidePage <= 1} onClick={() => setGuidePage((p) => p - 1)}
                      className="h-8 px-3 rounded-lg border border-border bg-white cursor-pointer disabled:opacity-40 disabled:cursor-default hover:border-primary/40">السابق</button>
                    {Array.from({ length: guidePages }, (_, i) => i + 1).map((n) => (
                      <button key={n} type="button" onClick={() => setGuidePage(n)} aria-current={n === guidePage ? "page" : undefined}
                        className={`h-8 min-w-8 px-2 rounded-lg border cursor-pointer tabular-nums ${n === guidePage ? "bg-primary text-white border-primary" : "bg-white border-border hover:border-primary/40"}`}>{n}</button>
                    ))}
                    <button type="button" disabled={guidePage >= guidePages} onClick={() => setGuidePage((p) => p + 1)}
                      className="h-8 px-3 rounded-lg border border-border bg-white cursor-pointer disabled:opacity-40 disabled:cursor-default hover:border-primary/40">التالي</button>
                  </nav>
                )}
              </div>
            </div>
          )}
        </SectionCard>
      )}

      {/* TOURISTS TAB (إدارة وتقييد حسابات السياح) */}
      {active === "tourists" && (
        <div className="space-y-6 text-right">
          {/* Quick Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-border bg-white shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-muted-foreground font-bold">إجمالي حسابات السياح</div>
                <div className="text-2xl font-black text-foreground mt-1">{tourists.length} سائح</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center text-xl font-black">
                <AppIcon name="users" />
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-emerald-800 font-bold">إجمالي حجوزات السياح المسجلة</div>
                <div className="text-2xl font-black text-emerald-700 mt-1">
                  {tourists.reduce((acc, t) => acc + (Number(t.daily_bookings_count) || 0) + (Number(t.weekly_bookings_count) || 0), 0)} حجز
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center text-xl font-black">
                <AppIcon name="ticket" />
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <SectionCard
            title="قائمة حسابات السياح وتفاصيل الحجوزات والملفات"
            action={
              <div className="flex items-center gap-3 flex-wrap">
                <div className="relative">
                  <input
                    type="text"
                    value={touristSearch}
                    onChange={(e) => setTouristSearch(e.target.value)}
                    placeholder="ابحث بالاسم أو برقم الجواز..."
                    className="w-64 h-10 px-3.5 pr-8 rounded-xl border border-border text-xs font-bold text-right outline-none focus:border-primary bg-white shadow-2xs"
                  />
                  {touristSearch && (
                    <button
                      onClick={() => setTouristSearch("")}
                      className="absolute left-2.5 top-2.5 text-xs text-slate-400 hover:text-slate-700"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            }
          >
            {/* Filtered Tourists Table */}
            {tourists.filter(t => {
              const q = touristSearch.trim().toLowerCase();
              return !q ||
                (t.full_name && t.full_name.toLowerCase().includes(q)) ||
                (t.tourist_id && t.tourist_id.toLowerCase().includes(q)) ||
                (t.email && t.email.toLowerCase().includes(q)) ||
                (t.phone_number && t.phone_number.includes(q));
            }).length === 0 ? (
              <div className="p-12 text-center text-muted-foreground space-y-2">
                <div className="text-4xl"><AppIcon name="search" /></div>
                <div className="font-bold text-sm">لم يتم العثور على أي سائح يطابق معايير البحث</div>
                <p className="text-xs">تأكد من كتابة الاسم أو رقم الجواز بشكل صحيح أو قم بمسح حقل البحث.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/30 text-muted-foreground font-black">
                      <th className="p-3">السائح</th>
                      <th className="p-3">رقم الجواز / المعرف</th>
                      <th className="p-3">البريد الإلكتروني</th>
                      <th className="p-3">رقم الهاتف</th>
                      <th className="p-3 text-center">إجمالي الحجوزات</th>
                      <th className="p-3 text-center">حالة الحساب</th>
                      <th className="p-3 text-center">الإجراءات والتحكم</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {newestFirst(tourists, touristNo, (t) => String(t.tourist_id))
                      .filter(t => {
                        const q = touristSearch.trim().toLowerCase();
                        return !q ||
                          (t.full_name && t.full_name.toLowerCase().includes(q)) ||
                          (t.tourist_id && t.tourist_id.toLowerCase().includes(q)) ||
                          (t.email && t.email.toLowerCase().includes(q)) ||
                          (t.phone_number && t.phone_number.includes(q));
                      })
                      .map((t) => {
                        const totalBookings = (Number(t.daily_bookings_count) || 0) + (Number(t.weekly_bookings_count) || 0);
                        return (
                          <tr key={t.tourist_id} data-row-no={touristNo.get(String(t.tourist_id))} className="hover:bg-slate-50/80 transition-colors">
                            <td className="p-3 font-bold text-foreground">
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-full bg-primary/10 text-primary font-black flex items-center justify-center text-xs">
                                  {t.full_name ? t.full_name[0] : "س"}
                                </div>
                                <div className="font-black text-slate-900">{t.full_name}</div>
                              </div>
                            </td>
                            <td className="p-3">
                              <span className="font-mono font-bold px-2 py-0.5 rounded-lg bg-teal-50 text-teal-900 border border-teal-200">
                                {t.tourist_id}
                              </span>
                            </td>
                            <td className="p-3 text-muted-foreground font-semibold">{t.email}</td>
                            <td className="p-3 text-muted-foreground font-mono font-semibold" dir="ltr">{t.phone_number}</td>
                            <td className="p-3 text-center">
                              <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-black text-xs">
                                <AppIcon name="ticket" /> {totalBookings} حجز
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              {/* معطّل = deactivated for inactivity (comes back when the tourist signs in); محذوف = personal data wiped */}
                              <Badge tone={t.account_status === "مقيّد" || t.account_status === "محذوف" ? "red" : t.account_status === "معطّل" ? "sun" : "green"}>
                                {["مقيّد", "معطّل", "محذوف"].includes(String(t.account_status)) ? t.account_status : "نشط"}
                              </Badge>
                            </td>
                            <td className="p-3 text-center">
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => handleViewTourist(t)}
                                  className="px-3 py-1.5 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white font-black text-xs transition cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                >
                                  <span><AppIcon name="eye" /></span>
                                  <span>عرض الحجوزات والملف</span>
                                </button>
                                <EditAccountButton onClick={() => setEditingAccount(touristEdit(t))} />
                                {t.account_status !== "محذوف" && <button
                                  onClick={() => handleToggleTouristStatus(t.tourist_id, t.account_status || "نشط")}
                                  className={`px-3 py-1.5 rounded-xl border font-black text-xs transition cursor-pointer ${
                                    t.account_status === "مقيّد"
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                      : "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
                                  }`}
                                >
                                  {t.account_status === "مقيّد" ? "إلغاء التقييد" : "تقييد الحساب"}
                                </button>}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </SectionCard>
        </div>
      )}

      {/* TRIPS TAB */}
      {active === "trips" && tripsFocus && (
        <AssignedTripsPanel
          focus={tripsFocus}
          dailyTrips={dailyTrips}
          weeklyTrips={weeklyTrips}
          privateTrips={privateTrips}
          guides={guides}
          vehicles={vehicles}
          drivers={drivers}
          companies={companies}
          onOpenTrip={handleOpenBlockingGuideTrip}
          onBack={backToFocusOwner}
          onShowAll={() => setTripsFocus(null)}
        />
      )}

      {active === "trips" && !tripsFocus && (() => {
        const allTrips = [...dailyTrips, ...weeklyTrips];
        const cityOptions = [...new Set(allTrips.map((t: any) => String(t.departure_city || "").trim()).concat(allTrips.map((t: any) => String(t.destination || t.destination_city || "").trim())).filter(Boolean))].sort((a, b) => a.localeCompare(b, "ar"));
        const shownDaily = dailyTrips.filter(tripMatches);
        const shownWeekly = weeklyTrips.filter(tripMatches);
        const filtering = !!tripSearch.trim() || tripCity !== "all" || tripState !== "all";
        const emptyNote = (n: number) => n === 0 && (
          <p className="text-center text-sm font-bold text-muted-foreground py-6">{filtering ? "لا توجد رحلات تطابق البحث أو الفلاتر." : "لا توجد رحلات بعد."}</p>
        );
        return (
        <div className="space-y-6 text-right">
          {/* Find a trip */}
          <div className="bg-white rounded-2xl border border-border p-3 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center sticky top-16 z-10 shadow-soft">
            <label className="md:col-span-6 flex items-center gap-2 h-11 px-3 rounded-xl bg-muted/60 focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/30">
              <AppIcon name="search" />
              <input
                type="search"
                value={tripSearch}
                onChange={(e) => setTripSearch(e.target.value)}
                placeholder="ابحث باسم الرحلة، أو معلم، أو رقم ترخيص المرشد، أو لوحة الحافلة..."
                className="flex-1 bg-transparent outline-none text-sm font-bold"
              />
            </label>
            <select value={tripCity} onChange={(e) => setTripCity(e.target.value)} className="md:col-span-3 h-11 px-3 rounded-xl bg-muted/60 text-sm font-bold cursor-pointer" aria-label="المدينة">
              <option value="all">كل المدن</option>
              {cityOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={tripState} onChange={(e) => setTripState(e.target.value as typeof tripState)} className="md:col-span-3 h-11 px-3 rounded-xl bg-muted/60 text-sm font-bold cursor-pointer" aria-label="حالة الرحلة">
              <option value="all">كل الحالات</option>
              <option value="active">منشورة (وافق المرشد)</option>
              <option value="waiting">بانتظار رد المرشد</option>
              <option value="declined">اعتذر المرشد</option>
              <option value="stopped">موقوفة أو ملغاة</option>
            </select>
            {filtering && (
              <div className="md:col-span-12 flex items-center justify-between text-xs font-bold text-muted-foreground">
                <span>النتائج: {shownDaily.length} رحلة يومية و{shownWeekly.length} رحلة متعددة الأيام</span>
                <button type="button" onClick={() => { setTripSearch(""); setTripCity("all"); setTripState("all"); }} className="text-primary underline cursor-pointer">مسح الفلاتر</button>
              </div>
            )}
          </div>
          {/* Daily Trips */}
          <SectionCard title="إدارة الرحلات اليومية" action={<button onClick={() => setShowAddTrip("daily")} className="px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition">+ رحلة يومية جديدة</button>}>
            <div className="space-y-4">
              {emptyNote(shownDaily.length)}
              {newestFirst(shownDaily, dailyTripNo, (d) => String(d.id)).map((d) => (
                <div key={d.id} className="p-4 rounded-2xl border border-border bg-white flex flex-wrap gap-4 hover:shadow-soft transition-shadow text-right">
                  {d.photo && <img src={d.photo} alt={d.title} className="w-24 h-20 rounded-xl object-cover border flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <RowNo n={dailyTripNo.get(String(d.id))} />
                      <h4 className="font-black text-foreground text-sm">{d.title}</h4>
                      <Badge tone={d.is_active ? "green" : "muted"}>{d.is_active ? "نشطة" : "موقوفة"}</Badge>
                      {d.guide_approval_status === "بانتظار رد المرشد" && <Badge tone="sun"><AppIcon name="hourglass" /> بانتظار موافقة المرشد (غير منشورة)</Badge>}
                      {d.guide_approval_status === "اعتذر المرشد" && <Badge tone="red">{d.guide_reply_expired ? "لم يرد المرشد خلال 24 ساعة — عيّن مرشداً آخر" : "اعتذر المرشد — عيّن مرشداً آخر"}</Badge>}
                      {d.guide_approval_status === "وافق المرشد" && <Badge tone="green">✓ وافق المرشد</Badge>}
                      <span className="px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-black">
                        <AppIcon name="calendar" /> أيام الانطلاق: {Array.isArray(d.recurring_days) ? d.recurring_days.join(" و ") : (d.recurring_days || "غير محددة")}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-black">
                        <AppIcon name="bus" /> حافلة {d.bus_capacity || 50} راكب
                      </span>
                      {d.destination && (
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-[11px] font-black">
                          <AppIcon name="pin" /> {d.destination}
                        </span>
                      )}
                      {(d as any).activities && (
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-black">
                          <AppIcon name="target" /> {(d as any).activities}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{d.description}</p>
                    <div className="flex flex-wrap gap-3 text-xs font-bold text-foreground mt-2">
                      <span><AppIcon name="banknote" /> د.ل {d.price_per_seat}</span>
                      <span><AppIcon name="users" /> {d.bookings_count} حجز</span>
                      <span><AppIcon name="star" /> {d.rating_avg}</span>
                      <span><AppIcon name="armchair" /> {d.available_seats} مقعد متاح من أصل {d.max_capacity}</span>
                      {d.guide_license && <span><AppIcon name="car" /> مرشد: {d.guide_license}</span>}
                    </div>
                    {d.vehicle_plates && d.vehicle_plates.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                        <span className="text-[11px] font-black text-muted-foreground"><AppIcon name="bus" /> الحافلة المعينة:</span>
                        {d.vehicle_plates.map(plate => (
                          <span key={plate} className="inline-flex items-center gap-1 px-2 py-0.5 bg-teal-50 text-teal-700 rounded-full text-[11px] font-black border border-teal-100">{plate}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {(d as any).vehicle_plate && d.is_active !== false && <button onClick={() => setTrackingTrip({ kind: "daily", id: d.daily_trip_id || d.id || "" })} className="px-3 py-1.5 bg-[#FFF4EC] text-[#B4541A] rounded-xl text-xs font-black">تتبّع الحافلة</button>}
                    <button onClick={() => setHighlightsTrip({ type: "daily", id: d.daily_trip_id || d.id || "", title: d.trip_title || (d as any).title || "" })} className="px-3 py-1.5 bg-teal-50 text-teal-700 rounded-xl text-xs font-black inline-flex items-center gap-1"><Backpack className="w-3.5 h-3.5" aria-hidden="true" />ماذا يأخذ معه</button>
                    <button onClick={() => setEditingDailyTrip(d)} className="px-3 py-1.5 bg-primary/10 text-primary rounded-xl text-xs font-black">تعديل الرحلة</button>
                    {d.is_active !== false ? <button onClick={() => handleCancelDailyTrip(d.daily_trip_id || d.id || "")} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl text-xs font-black">إلغاء الرحلة</button> : <span className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-xl text-xs font-black">ملغاة</span>}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Multi-day Trips */}
          <SectionCard title="إدارة الرحلات متعددة الأيام (رحلات متعددة الأيام)" action={<button onClick={() => setShowAddTrip("weekly")} className="px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition">+ رحلة متعددة الأيام جديدة</button>}>
            <div className="space-y-4">
              {emptyNote(shownWeekly.length)}
              {newestFirst(shownWeekly, weeklyTripNo, (w) => String(w.id)).map((w) => (
                <div key={w.id} className="p-4 rounded-2xl border border-border bg-white flex flex-wrap gap-4 hover:shadow-soft transition-shadow text-right">
                  {w.photo && <img src={w.photo} alt={w.title} className="w-28 h-20 rounded-xl object-cover border flex-shrink-0" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <RowNo n={weeklyTripNo.get(String(w.id))} />
                      <h4 className="font-black text-foreground text-sm">{w.title}</h4>
                      <Badge tone={w.is_active ? "green" : "muted"}>{w.is_active ? "نشطة" : "موقوفة"}</Badge>
                      {w.guide_approval_status === "بانتظار رد المرشد" && <Badge tone="sun"><AppIcon name="hourglass" /> بانتظار موافقة المرشد (غير منشورة)</Badge>}
                      {w.guide_approval_status === "اعتذر المرشد" && <Badge tone="red">{w.guide_reply_expired ? "لم يرد المرشد خلال 24 ساعة — عيّن مرشداً آخر" : "اعتذر المرشد — عيّن مرشداً آخر"}</Badge>}
                      {w.guide_approval_status === "وافق المرشد" && <Badge tone="green">✓ وافق المرشد</Badge>}
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-black">
                        <AppIcon name="calendar" /> تبدأ يوم {w.weekly_day || weekdayOf(w.start_date) || "—"}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-black">
                        <AppIcon name="bus" /> حافلة {w.bus_capacity || 25} راكب
                      </span>
                      {w.destination && (
                        <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-800 border border-purple-200 text-[11px] font-black">
                          <AppIcon name="pin" /> {w.destination}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs font-bold text-foreground mt-2">
                      <span><AppIcon name="calendar" /> {w.start_date} ← {w.end_date}</span>
                      <span><AppIcon name="banknote" /> د.ل {w.seat_per_price}</span>
                      <span><AppIcon name="users" /> {w.bookings_count} حجز</span>
                      <span><AppIcon name="star" /> {w.rating_avg}</span>
                      <span><AppIcon name="armchair" /> {w.available_seats || w.max_capacity} مقعد متاح من أصل {w.max_capacity}</span>
                      {w.guide_license && <span><AppIcon name="car" /> مرشد: {w.guide_license}</span>}
                    </div>
                    {w.vehicle_plates && w.vehicle_plates.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5 items-center">
                        <span className="text-[11px] font-black text-muted-foreground"><AppIcon name="bus" /> الحافلة المعينة:</span>
                        {w.vehicle_plates.map(plate => (
                          <span key={plate} className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 rounded-full text-[11px] font-black border border-amber-100">{plate}</span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {(w as any).vehicle_plate && w.is_active !== false && <button onClick={() => setTrackingTrip({ kind: "weekly", id: w.weekly_trip_id || w.id || "" })} className="px-3 py-1.5 bg-[#FFF4EC] text-[#B4541A] rounded-xl text-xs font-black">تتبّع الحافلة</button>}
                    <button onClick={() => setHighlightsTrip({ type: "weekly", id: w.weekly_trip_id || w.id || "", title: w.trip_title || (w as any).title || "" })} className="px-3 py-1.5 bg-teal-50 text-teal-700 rounded-xl text-xs font-black inline-flex items-center gap-1"><Backpack className="w-3.5 h-3.5" aria-hidden="true" />ماذا يأخذ معه</button>
                    <button onClick={() => setEditingWeeklyTrip(w)} className="px-3 py-1.5 bg-primary/10 text-primary rounded-xl text-xs font-black">تعديل الرحلة</button>
                    {w.is_active !== false ? <button onClick={() => handleCancelWeeklyTrip(w.weekly_trip_id || w.id || "")} className="px-3 py-1.5 bg-red-50 text-red-600 rounded-xl text-xs font-black">إلغاء الرحلة</button> : <span className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-xl text-xs font-black">ملغاة</span>}
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

        </div>
        );
      })()}

      {/* VEHICLES (own section) */}
      {active === "vehicles" && (
        <div className="space-y-6 text-right">
          {/* All Platform Vehicles Overview */}
          <SectionCard title="أسطول المركبات المتاحة بالمنصة (من كل الشركات المشتركة)">
            <ChipFiltered
              items={vehicles}
              groups={[
                { key: "category", label: "الفئة", of: (v: any) => v.category || "" },
                { key: "company", label: "الشركة", of: (v: any) => companies.find((c) => String(c.contract_number) === String(v.contract_number))?.name || v.company_name || String(v.contract_number || "") },
                { key: "status", label: "الحالة", of: (v: any) => v.vehicle_status || "" },
              ]}
            >{(shownVehicles) => (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 text-right">
              {newestFirst(shownVehicles, vehicleNo, (v) => String(v.plate_number)).map((v) => (
                <div key={v.plate_number} className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-start gap-2">
                      <RowNo n={vehicleNo.get(String(v.plate_number))} />
                      <div>
                      <div className="font-black text-foreground text-sm">{v.plate_number}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">{v.vehicle_type}</div>
                      </div>
                    </div>
                    <Badge tone={v.status === "جاهزة" ? "green" : v.status === "في رحلة" ? "sun" : "red"}>{v.status}</Badge>
                  </div>
                  <div className="text-xs font-bold text-primary"><AppIcon name="building2" /> {v.company_name} · <AppIcon name="users" /> {v.capacity} مقعد</div>
                  <div className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-200 flex items-center justify-between">
                    <span><AppIcon name="banknote" /> سعر التأجير اليومي:</span>
                    <span>{v.daily_rate} د.ل / اليوم</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedVehicleForModal({
                        plate_number: v.plate_number,
                        vehicle_type: v.vehicle_type,
                        capacity: v.capacity || v.seating_capacity || undefined,
                        daily_rate: v.daily_rate || undefined,
                        vehicle_status: v.status || undefined,
                        company_name: v.company_name || undefined,
                        vehicle_image: (v as any).vehicle_image || undefined,
                        category: (v as any).category || undefined,
                      })
                    }
                    className="w-full h-9 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <AppIcon name="eye" /> تفاصيل المركبة
                  </button>
                </div>
              ))}
            </div>
            )}</ChipFiltered>
          </SectionCard>
        </div>
      )}

      {/* BOOKINGS TAB (DelniDB bookings_daily & bookings_weekly) */}
      {active === "bookings" && (
        <div className="space-y-6 text-right">

          {/* Filters: pick one trip to see only its bookings, then narrow by payment / attendance / status */}
          <div className="p-4 rounded-2xl border border-border bg-white space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-3">
              <label className="space-y-1">
                <span className="text-[11px] font-black text-slate-600"><AppIcon name="compass" /> الرحلة</span>
                <select
                  value={bkTrip}
                  onChange={(e) => setBkTrip(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:bg-white"
                >
                  <option value="">كل الرحلات ({dailyBookings.length + weeklyBookings.length} حجز)</option>
                  <optgroup label="الرحلات اليومية">
                    {dailyTrips
                      .map((t) => ({ t, n: dailyBookings.filter((b) => b.daily_trip_id === (t.daily_trip_id || t.id)).length }))
                      .filter((x) => x.n > 0)
                      .map(({ t, n }) => (
                        <option key={`d-${t.daily_trip_id || t.id}`} value={`daily:${t.daily_trip_id || t.id}`}>
                          {t.trip_title || t.title} ({n} حجز)
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="الرحلات متعددة الأيام">
                    {weeklyTrips
                      .map((t) => ({ t, n: weeklyBookings.filter((b) => b.weekly_trip_id === (t.weekly_trip_id || t.id)).length }))
                      .filter((x) => x.n > 0)
                      .map(({ t, n }) => (
                        <option key={`w-${t.weekly_trip_id || t.id}`} value={`weekly:${t.weekly_trip_id || t.id}`}>
                          {t.trip_title || t.title} ({n} حجز)
                        </option>
                      ))}
                  </optgroup>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[11px] font-black text-slate-600"><AppIcon name="search" /> بحث</span>
                <input
                  value={bkQuery}
                  onChange={(e) => setBkQuery(e.target.value)}
                  placeholder="رقم الحجز أو اسم السائح"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:bg-white"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs">
              {([
                ["الدفع", bkPay, setBkPay, [["all", "الكل"], ["unpaid", "غير مدفوع"], ["paid", "مدفوع"]]],
                ["الحضور", bkAttend, setBkAttend, [["all", "الكل"], ["no", "لم يحضر"], ["yes", "حضر"]]],
                ["الحالة", bkStatus, setBkStatus, [["all", "الكل"], ["active", "سارية"], ["cancelled", "ملغاة"]]],
              ] as const).map(([label, value, setter, options]) => (
                <div key={label} className="flex items-center gap-1.5">
                  <span className="font-black text-slate-600">{label}:</span>
                  <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
                    {options.map(([v, l]) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => (setter as (x: any) => void)(v)}
                        className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${value === v ? "bg-[#00736F] text-white shadow-xs" : "text-slate-600 hover:bg-white"}`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
              {bkFiltersOn && (
                <button
                  type="button"
                  onClick={() => { setBkTrip(""); setBkPay("all"); setBkAttend("all"); setBkStatus("all"); setBkQuery(""); }}
                  className="mr-auto px-3 py-1 rounded-lg border border-red-200 bg-red-50 text-red-700 font-black cursor-pointer"
                >
                  ✕ مسح الفلاتر
                </button>
              )}
            </div>
            <div className="text-[11px] font-bold text-slate-500">
              النتيجة: {filteredDaily.length + filteredWeekly.length} حجز ·{" "}
              {[...filteredDaily, ...filteredWeekly].filter((b) => !String(b.booking_status || "").startsWith("ملغ")).reduce((n, b: any) => n + Number(b.number_of_seats || b.seats || 0), 0)} مقعد ساري ·{" "}
              {[...filteredDaily, ...filteredWeekly].filter((b) => b.payment_status !== "paid" && !String(b.booking_status || "").startsWith("ملغ")).length} بانتظار الدفع
            </div>
          </div>

          {/* Daily Trips Bookings */}
          {!bkTrip.startsWith("weekly:") && (
          <SectionCard title={`حجوزات الرحلات اليومية (${filteredDaily.length})`}>
            <div className="overflow-x-auto text-right rounded-2xl border border-border">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="text-right text-xs text-slate-600 bg-slate-50 border-b border-border">
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">رقم الحجز</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">السائح</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">الرحلة اليومية</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">المقاعد</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">المبلغ الإجمالي</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">حالة الدفع</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">حالة الحضور</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredDaily.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-xs font-bold text-slate-400">لا توجد حجوزات مطابقة للفلاتر</td></tr>
                  )}
                  {newestFirst(filteredDaily, dailyNo, (b) => String(b.booking_daily_id)).map((b) => {
                    const trip = dailyTrips.find((t) => (t.daily_trip_id || t.id) === b.daily_trip_id);
                    // A cancelled booking stays listed, crossed out and faded, so it is never mistaken for a live one
                    const cancelled = String(b.booking_status || "").startsWith("ملغ");
                    return (
                      <tr
                        key={b.booking_daily_id}
                        data-row-no={dailyNo.get(String(b.booking_daily_id))}
                        className={cancelled
                          ? "bg-red-50/60 text-slate-400 line-through decoration-red-400/80 opacity-70"
                          : "odd:bg-white even:bg-slate-50/60 hover:bg-teal-50/50 transition-colors"}
                        title={cancelled ? `حجز ملغى (${b.booking_status})` : undefined}
                      >
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-mono text-xs font-bold text-primary">{b.booking_daily_id}</td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-bold text-foreground">
                          <div>{b.tourist_name || b.tourist_id}</div>
                        </td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 text-xs font-bold text-slate-700">
                          <div>{trip?.trip_title || trip?.title || b.daily_trip_id}</div>
                          {(b as any).trip_date && <div className="text-[11px] font-medium text-slate-500"><AppIcon name="calendar" /> {String((b as any).trip_date).slice(0, 10)}</div>}
                          {String(b.booking_status || "").startsWith("ملغ") && <Badge tone="red">{b.booking_status}</Badge>}
                        </td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-bold">{b.number_of_seats} مقاعد</td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-black text-emerald-600">{b.total_price} د.ل</td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0">
                          <button
                            type="button"
                            onClick={() => handleTogglePaymentDaily(b.booking_daily_id)}
                            className="cursor-pointer"
                          >
                            <Badge tone={b.payment_status === "paid" ? "green" : "red"}>
                              {b.payment_status === "paid" ? "✓ مدفوع" : "غير مدفوع (اضغط للدفع)"}
                            </Badge>
                          </button>
                        </td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0">
                          <button
                            type="button"
                            onClick={() => handleToggleAttendedDaily(b.booking_daily_id)}
                            className="cursor-pointer"
                          >
                            <Badge tone={b.attended ? "green" : "muted"}>
                              {b.attended ? "✓ حضر" : "لم يحضر بعد"}
                            </Badge>
                          </button>
                        </td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0">
                          <button
                            type="button"
                            disabled={cancelled}
                            onClick={() => {
                              setScanCode(b.booking_daily_id);
                              handleVerifyTicketCode(b.booking_daily_id);
                              setActive("scanner");
                            }}
                            className={cancelled
                              ? "px-2.5 py-1 bg-red-100 text-red-600 rounded-lg text-xs font-black no-underline cursor-not-allowed"
                              : "px-2.5 py-1 bg-[#00736F]/10 hover:bg-[#00736F]/20 text-[#00736F] rounded-lg text-xs font-black transition cursor-pointer"}
                          >
                            {cancelled ? "✕ حجز ملغى" : "تأكيد الدفع"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>
          )}

          {/* Multi-day Trips Bookings */}
          {!bkTrip.startsWith("daily:") && (
          <SectionCard title={`حجوزات الرحلات متعددة الأيام (${filteredWeekly.length})`}>
            <div className="overflow-x-auto text-right rounded-2xl border border-border">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="text-right text-xs text-slate-600 bg-slate-50 border-b border-border">
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">رقم الحجز</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">السائح</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">الرحلة متعددة الأيام</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">المقاعد</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">المبلغ الإجمالي</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">حالة الدفع</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">حالة الحضور</th>
                    <th className="px-4 py-3 font-black whitespace-nowrap border-l border-border/60 last:border-l-0">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredWeekly.length === 0 && (
                    <tr><td colSpan={8} className="px-4 py-8 text-center text-xs font-bold text-slate-400">لا توجد حجوزات مطابقة للفلاتر</td></tr>
                  )}
                  {newestFirst(filteredWeekly, weeklyNo, (b) => String(b.booking_weekly_id)).map((b) => {
                    const trip = weeklyTrips.find((t) => (t.weekly_trip_id || t.id) === b.weekly_trip_id);
                    // A cancelled booking stays listed, crossed out and faded, so it is never mistaken for a live one
                    const cancelled = String(b.booking_status || "").startsWith("ملغ");
                    return (
                      <tr
                        key={b.booking_weekly_id}
                        data-row-no={weeklyNo.get(String(b.booking_weekly_id))}
                        className={cancelled
                          ? "bg-red-50/60 text-slate-400 line-through decoration-red-400/80 opacity-70"
                          : "odd:bg-white even:bg-slate-50/60 hover:bg-teal-50/50 transition-colors"}
                        title={cancelled ? `حجز ملغى (${b.booking_status})` : undefined}
                      >
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-mono text-xs font-bold text-primary">{b.booking_weekly_id}</td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-bold text-foreground">
                          <div>{b.tourist_name || b.tourist_id}</div>
                        </td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 text-xs font-bold text-slate-700">{trip?.trip_title || trip?.title || b.weekly_trip_id}</td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-bold">{b.number_of_seats} مقاعد</td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0 font-black text-emerald-600">{b.total_price} د.ل</td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0">
                          <button
                            type="button"
                            onClick={() => handleTogglePaymentWeekly(b.booking_weekly_id)}
                            className="cursor-pointer"
                          >
                            <Badge tone={b.payment_status === "paid" ? "green" : "red"}>
                              {b.payment_status === "paid" ? "✓ مدفوع" : "غير مدفوع (اضغط للدفع)"}
                            </Badge>
                          </button>
                        </td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0">
                          <button
                            type="button"
                            onClick={() => handleToggleAttendedWeekly(b.booking_weekly_id)}
                            className="cursor-pointer"
                          >
                            <Badge tone={b.attended ? "green" : "muted"}>
                              {b.attended ? "✓ حضر" : "لم يحضر بعد"}
                            </Badge>
                          </button>
                        </td>
                        <td className="px-4 py-3 align-middle border-l border-border/60 last:border-l-0">
                          <button
                            type="button"
                            disabled={cancelled}
                            onClick={() => {
                              setScanCode(b.booking_weekly_id);
                              handleVerifyTicketCode(b.booking_weekly_id);
                              setActive("scanner");
                            }}
                            className={cancelled
                              ? "px-2.5 py-1 bg-red-100 text-red-600 rounded-lg text-xs font-black no-underline cursor-not-allowed"
                              : "px-2.5 py-1 bg-[#00736F]/10 hover:bg-[#00736F]/20 text-[#00736F] rounded-lg text-xs font-black transition cursor-pointer"}
                          >
                            {cancelled ? "✕ حجز ملغى" : "تأكيد الدفع"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </SectionCard>
          )}
        </div>
      )}

      {/* OFFERS TAB */}
      {active === "offers" && (
        <div className="space-y-6 text-right">

          {/* Daily Offers */}
          <SectionCard title="عروض الرحلات اليومية" action={<button onClick={() => setShowAddDailyOffer(true)} className="px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition">+ إضافة عرض يومي</button>}>
            <CompactEntityList
              items={dailyOffers}
              emptyText="لا توجد عروض رحلات يومية منشأة حالياً. يمكنك إنشاء عرض جديد وربطه برحلة يومية الآن."
              summary={(o) => {
                const trip = dailyTrips.find((t) => t.id === o.daily_trip_id);
                const discount = Number(o.percent_discount || (o as any).discount_percentage || 0);
                return {
                  key: String(o.offer_daily_id || o.id),
                  registeredAt: (o as any).created_at || dateFromId(o.offer_daily_id || o.id) || (o as any).start_date || (o as any).date_start,
                  name: o.offer_title || o.title_offer || "عرض",
                  sub: [discount ? `خصم ${discount}%` : "", trip?.title || (o as any).trip_title || "", (o.end_date || o.date_end) ? `حتى ${o.end_date || o.date_end}` : ""].filter(Boolean).join(" · "),
                  image: trip?.photo || o.offer_image_url || (o as any).url_image_offer,
                  icon: <AppIcon name="target" />,
                };
              }}
              details={(o) => {
                  const trip = dailyTrips.find(t => t.id === o.daily_trip_id);
                  const img = trip?.photo || o.offer_image_url || o.url_image_offer;
                  const discount = Number(o.percent_discount || (o as any).discount_percentage || 0);
                  const originalPrice = trip?.price_per_seat || (o as any).price_per_seat;
                  const discountedPrice = originalPrice ? Math.round(originalPrice * (1 - discount / 100)) : null;

                  return (
                    <div key={o.offer_daily_id || o.id} className="rounded-2xl border border-border bg-white overflow-hidden shadow-soft flex flex-col justify-between">
                      {img && <img src={img} alt="" className="w-full h-40 object-cover" />}
                      <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-black text-foreground text-sm flex-1">{o.offer_title || o.title_offer}</h4>
                            <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-xs font-black rounded-lg shrink-0">
                              -{discount}%
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">{o.description}</p>
                          <div className="text-xs font-bold text-primary"><AppIcon name="compass" /> الرحلة: {trip?.title || (o as any).trip_title || o.daily_trip_id}</div>
                          {originalPrice && (
                            <div className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100 inline-block">
                              السعر بعد الخصم: {discountedPrice} د.ل (بدلاً من {originalPrice} د.ل)
                            </div>
                          )}
                          <div className="text-xs text-muted-foreground font-bold"><AppIcon name="calendar" /> الصلاحية: {o.start_date || o.date_start || "—"} ← {o.end_date || o.date_end || "—"}</div>
                        </div>
                        <div className="flex gap-2 pt-3 border-t border-slate-100">
                          <button onClick={() => setEditingDailyOffer(o)} className="flex-1 px-3 py-1.5 bg-primary/10 text-primary text-xs font-black rounded-lg hover:bg-primary/20 transition">تعديل</button>
                          <button onClick={() => endOffer("daily", o.offer_daily_id || o.id || "")} className="px-3 py-1.5 bg-red-50 text-red-600 text-xs font-black rounded-lg hover:bg-red-100 transition">إنهاء العرض</button>
                        </div>
                      </div>
                    </div>
                  );
              }}
            />
          </SectionCard>

          {/* Weekly Offers */}
          <SectionCard title="عروض الرحلات متعددة الأيام" action={<button onClick={() => setShowAddWeeklyOffer(true)} className="px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition">+ إضافة عرض رحلة متعددة الأيام</button>}>
            <CompactEntityList
              items={weeklyOffers}
              emptyText="لا توجد عروض رحلات متعددة الأيام منشأة حالياً. يمكنك إنشاء عرض جديد وربطه برحلة متعددة الأيام الآن."
              summary={(o) => {
                const trip = weeklyTrips.find((t) => t.id === o.weekly_trip_id);
                const discount = Number(o.discount_percentage || o.percent_discount || 0);
                return {
                  key: String(o.offer_weekly_id || o.id),
                  registeredAt: (o as any).created_at || dateFromId(o.offer_weekly_id || o.id) || (o as any).start_date || (o as any).date_start,
                  name: o.offer_title || "عرض",
                  sub: [discount ? `خصم ${discount}%` : "", trip?.title || (o as any).trip_title || "", (o.end_date || o.date_end) ? `حتى ${o.end_date || o.date_end}` : ""].filter(Boolean).join(" · "),
                  image: trip?.photo || o.offer_image_url || (o as any).url_image_offer,
                  icon: <AppIcon name="gift" />,
                };
              }}
              details={(o) => {
                  const trip = weeklyTrips.find(t => t.id === o.weekly_trip_id);
                  const img = trip?.photo || o.offer_image_url;
                  const discount = Number(o.discount_percentage || o.percent_discount || 0);
                  const originalPrice = trip?.seat_per_price || (o as any).seat_per_price;
                  const discountedPrice = originalPrice ? Math.round(originalPrice * (1 - discount / 100)) : null;

                  return (
                    <div key={o.offer_weekly_id || o.id} className="rounded-2xl border border-border bg-white overflow-hidden shadow-soft flex flex-col justify-between">
                      {img && <img src={img} alt="" className="w-full h-40 object-cover" />}
                      <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-start gap-2">
                            <h4 className="font-black text-foreground text-sm flex-1">{o.offer_title}</h4>
                            <span className="px-2.5 py-1 bg-amber-100 text-amber-900 text-xs font-black rounded-lg shrink-0">
                              -{discount}%
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground line-clamp-2">{o.description}</p>
                          <div className="text-xs font-bold text-amber-800"><AppIcon name="calendar" /> الرحلة: {trip?.title || (o as any).trip_title || o.weekly_trip_id}</div>
                          {originalPrice && (
                            <div className="text-xs font-black text-amber-800 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200 inline-block">
                              السعر بعد الخصم: {discountedPrice} د.ل (بدلاً من {originalPrice} د.ل)
                            </div>
                          )}
                           <div className="text-xs text-muted-foreground font-bold"><AppIcon name="calendar" /> الصلاحية: {o.start_date || o.date_start || "—"} ← {o.end_date || o.date_end || "—"}</div>
                        </div>
                        <div className="flex gap-2 pt-3 border-t border-slate-100">
                          <button onClick={() => setEditingWeeklyOffer(o)} className="flex-1 px-3 py-1.5 bg-primary/10 text-primary text-xs font-black rounded-lg hover:bg-primary/20 transition">تعديل</button>
                          <button onClick={() => endOffer("weekly", o.offer_weekly_id || o.id || "")} className="px-3 py-1.5 bg-red-50 text-red-600 text-xs font-black rounded-lg hover:bg-red-100 transition">إنهاء العرض</button>
                        </div>
                      </div>
                    </div>
                  );
              }}
            />
          </SectionCard>
        </div>
      )}

      {/* PRIVATE TRIPS */}
      {active === "private_trips" && (
        <SectionCard title="إدارة ومراجعة طلبات الرحلات الخاصة (دراسة المسار، تعيين المركبة، جدولة المحطات، واعتماد التسعيرة)">
          <div className="space-y-4 text-right">
            {privateTrips.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground text-xs font-bold bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                لا توجد طلبات رحلات خاصة VIP حالياً. الطلبات المقدمة من السياح ستظهر هنا لمراجعتها وجدولتها.
              </div>
            ) : (
              <ChipFiltered items={privateTrips} groups={PRIVATE_TRIP_CHIPS}>{(shownPrivate) => (<div className="space-y-4">{
              newestFirst(shownPrivate, privateTripNo, (pt) => String(pt.private_trip_id)).map((pt) => {
                let parsedSteps: ItineraryStepItem[] | null = null;
                if (pt.admin_itinerary_plan) {
                  try {
                    const p = JSON.parse(pt.admin_itinerary_plan);
                    if (Array.isArray(p) && p.length > 0 && p[0].title) parsedSteps = p;
                  } catch {}
                }

                const isConfirmed = pt.status_order === "مؤكدة" || pt.status_order === "مؤكدة ومسددة";
                const isPendingTourist = pt.status_order === "بانتظار تأكيد السائح" || pt.status_order?.includes("موافقة");
                const isCancelled = pt.status_order?.includes("ملغاة") || pt.status_order?.includes("مرفوضة");

                const isOpen = openPrivateTripId === pt.private_trip_id;
                const placesCount = Array.isArray(pt.places) ? pt.places.length : 0;
                return (
                  <div key={pt.private_trip_id} className={`rounded-2xl border bg-white shadow-xs transition ${isOpen ? "border-[#00736F]/30 p-5 space-y-3.5" : "border-border p-4 space-y-2.5"} ${isCancelled ? "opacity-70" : ""}`}>
                    <div className="flex justify-between items-start flex-wrap gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <RowNo n={privateTripNo.get(String(pt.private_trip_id))} />
                          <h3 className="font-black text-foreground text-base">{pt.customer_name || "سائح دلّني"}</h3>
                          {pt.customer_phone && (
                            <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                              <AppIcon name="phone" /> {pt.customer_phone}
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 font-mono text-[11px] font-black text-amber-900">
                            #{pt.private_trip_id}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-1.5 flex flex-wrap gap-x-3 gap-y-1 font-bold">
                          {pt.departure_city && <span><AppIcon name="pin" /> من {pt.departure_city}</span>}
                          <span><AppIcon name="calendar" /> {formatTripDate(pt.preferred_start_date)}</span>
                          <span><AppIcon name="timer" /> {pt.duration_days} {pt.duration_days > 1 ? "أيام" : "يوم"}</span>
                          <span><AppIcon name="users" /> {pt.number_of_companions}</span>
                          {placesCount > 0 && <span><AppIcon name="landmark" /> {placesCount} {placesCount > 1 ? "معالم" : "معلم"}</span>}
                          {pt.quoted_price && <span className="text-emerald-700 font-black"><AppIcon name="banknote" /> {pt.quoted_price} د.ل</span>}
                          <span>
                            <AppIcon name="car" />{" "}
                            <span className="text-primary font-black">
                              {pt.guide_name ? `${pt.guide_name} (${pt.guide_license_number || ""})` : (pt.guide_license_number || "غير محدد (بمعرفة الإدارة)")}
                            </span>
                          </span>
                        </div>
                      </div>
                      <Badge
                        tone={
                          isConfirmed
                            ? "green"
                            : isPendingTourist
                            ? "sea"
                            : isCancelled
                            ? "red"
                            : "sun"
                        }
                      >
                        {pt.status_order || "بانتظار تسعير الإدارة"}
                      </Badge>
                    </div>

                    {isOpen && (<>
                    {/* Clean Destination Landmarks Tags */}
                    <div className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl font-medium border border-slate-100 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-slate-900 flex items-center gap-1">
                          <span><AppIcon name="pin" /></span>
                          <span>المعالم السياحية المستهدفة:</span>
                        </span>
                        {pt.places && pt.places.length > 0 ? (
                          pt.places.map((pl: any, pidx: number) => (
                            <span key={pidx} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold text-xs flex items-center gap-1 shadow-2xs">
                              <span><AppIcon name="landmark" /></span>
                              <span>{placeLabel(pl)}</span>
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-800 font-bold">{pt.customer_description || "برنامج رحلة خاصة مخصص"}</span>
                        )}
                      </div>
                    </div>

                    {/* Tourist Requirements and Notes (Deduplicated) */}
                    <TripNotesBox raw={pt.customer_requirements} />

                    {/* Assigned Vehicle Rich Card with View Specs Modal Button */}
                    {pt.assigned_vehicle && (
                      <div className="flex items-center justify-between gap-3 flex-wrap p-3 rounded-xl bg-teal-50/60 border border-teal-200/80 text-xs">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          {pt.vehicle_image ? (
                            <img
                              src={pt.vehicle_image}
                              alt={pt.vehicle_model || "المركبة"}
                              loading="lazy"
                              className="w-16 h-12 rounded-lg object-cover border border-teal-200 bg-white"
                            />
                          ) : (
                            <span className="p-1.5 rounded-lg bg-teal-100 text-teal-900 text-base"><AppIcon name="bus" /></span>
                          )}
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-black text-teal-950">
                                {pt.vehicle_model || "مركبة نقل سياحي معتمدة"}
                              </span>
                              <span className="font-mono font-bold text-teal-800 bg-white px-2 py-0.5 rounded border border-teal-200 text-[11px]">
                                لوحة: {pt.assigned_vehicle}
                              </span>
                              {pt.vehicle_capacity && (
                                <span className="bg-white px-2 py-0.5 rounded border border-teal-200 text-slate-700 font-bold text-[11px]">
                                  <AppIcon name="users" /> سعة {pt.vehicle_capacity} راكب
                                </span>
                              )}
                            </div>
                            {pt.transport_company_name && (
                              <div className="text-[11px] text-teal-700 font-medium mt-0.5">
                                <AppIcon name="building2" /> التابعة لـ: <span className="font-bold">{pt.transport_company_name}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            const foundVeh = vehicles.find(v => v.plate_number === pt.assigned_vehicle);
                            setSelectedVehicleForModal({
                              plate_number: pt.assigned_vehicle,
                              vehicle_type: pt.vehicle_model || foundVeh?.vehicle_type || "مركبة نقل سياحي",
                              capacity: pt.vehicle_capacity || foundVeh?.capacity || 25,
                              daily_rate: pt.vehicle_daily_rate || foundVeh?.daily_rate || 500,
                              company_name: pt.transport_company_name || foundVeh?.company_name || "شركة نقل سياحي معتمدة",
                              phone_number: pt.transport_company_phone,
                              vehicle_image: pt.vehicle_image,
                              vehicle_status: pt.vehicle_status || "جاهزة",
                            });
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-[#00736F] hover:bg-[#00224f] text-white font-black text-xs transition cursor-pointer flex items-center gap-1.5 shadow-xs"
                        >
                          <span><AppIcon name="eye" /></span>
                          <span>عرض تفاصيل المركبة</span>
                        </button>
                      </div>
                    )}

                    {/* Trip Parameters & Quoted Pricing */}
                    <div className="flex flex-wrap gap-4 text-xs font-bold text-muted-foreground items-center pt-1">
                      <span className="text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                        <AppIcon name="calendar" /> تاريخ الانطلاق: <b className="text-foreground">{formatTripDate(pt.preferred_start_date)}</b>
                      </span>
                      {pt.departure_city && (
                        <span className="text-slate-800 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <AppIcon name="pin" /> مدينة الانطلاق: <b className="text-foreground">{pt.departure_city}</b>
                        </span>
                      )}
                      <span><AppIcon name="timer" /> مدة الرحلة: {pt.duration_days} {pt.duration_days > 1 ? "أيام" : "يوم واحد"}</span>
                      <span><AppIcon name="users" /> عدد المرافقين: {pt.number_of_companions} أفراد</span>
                      {pt.quoted_price && (
                        <span className="text-emerald-700 font-black bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200">
                          <AppIcon name="banknote" /> السعر الإجمالي المعتمد: {pt.quoted_price} د.ل
                        </span>
                      )}
                      {Number(pt.additional_expenses) > 0 && (
                        <span className="text-teal-800 font-black bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200">
                          <AppIcon name="wrench" /> مصروفات الخدمات: {pt.additional_expenses} د.ل
                        </span>
                      )}
                    </div>

                    {/* Step-by-Step Stations Itinerary Preview */}
                    {parsedSteps && parsedSteps.length > 0 && (
                      <div className="bg-[#FAF7F2] border border-[#E8E2D6] rounded-xl p-3 text-xs space-y-2">
                        <div className="font-black text-slate-800 flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-[#00736F]">
                            <span><AppIcon name="compass" /></span>
                            <span>
                              جدول محطات الرحلة المقترح ({parsedSteps.length} محطات - {pt.duration_days > 1 ? "نظام الأيام" : "نظام الساعات"}):
                            </span>
                          </span>
                          <span className="text-[11px] text-slate-500 font-bold">جاهز ومعتمد للعرض على السائح</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {parsedSteps.map((st, sidx) => (
                            <div key={sidx} className="bg-white p-2 rounded-lg border border-slate-200 flex items-start gap-2 shadow-2xs">
                              <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-900 font-mono font-black text-[11px] shrink-0">
                                {st.time}
                              </span>
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 truncate">{st.title}</div>
                                <div className="text-[11px] text-slate-500 line-clamp-1">{st.desc}</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {!parsedSteps && pt.admin_itinerary_plan && !/^\s*[[{]/.test(pt.admin_itinerary_plan) && (
                      <div className="text-xs bg-emerald-50/70 border border-emerald-200 p-2.5 rounded-xl text-emerald-950 font-semibold">
                        <b>خطة البرنامج:</b> {pt.admin_itinerary_plan}
                      </div>
                    )}
                    </>)}

                    {/* Actions and Cancellation Notice */}
                    <div className="flex justify-between items-center gap-2 pt-2 border-t border-slate-100 flex-wrap">
                      <div>
                        {isCancelled ? (
                          <div className="flex items-center gap-2 text-xs font-bold text-red-700 bg-red-50 border border-red-200 px-3.5 py-1.5 rounded-xl">
                            <span><AppIcon name="ban" /></span>
                            <span>هذه الرحلة ملغاة من قبل السائح — تم إغلاق الطلب ولا يمكن جدولتها أو تعديل تسعيرتها.</span>
                          </div>
                        ) : pt.status_order === "اعتذر المرشد" ? (
                          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 px-3.5 py-1.5 rounded-xl">
                            <span><AppIcon name="alert" /></span>
                            <span>{(pt as any).guide_reply_expired ? "لم يرد المرشد على هذه الرحلة خلال 24 ساعة — يرجى تعيين مرشد آخر وإعادة الإرسال." : "اعتذر المرشد عن هذه الرحلة — يرجى تعيين مرشد آخر وإعادة الإرسال."}</span>
                          </div>
                        ) : pt.status_order === "بانتظار رد المرشد" ? (
                          <span className="text-[11px] text-slate-500 font-bold"><AppIcon name="hourglass" /> أُرسلت الرحلة للمرشد وبانتظار رده (مهلة الرد 24 ساعة)، وبعد موافقته تصل للسائح.</span>
                        ) : (
                          <span className="text-[11px] text-slate-400">يمكنك إعداد جدول المحطات واحتساب التسعيرة ثم إرسالها للمرشد للموافقة، وبعد موافقته تصل للسائح</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mr-auto">
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() => setOpenPrivateTripId(isOpen ? null : pt.private_trip_id)}
                          className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-black cursor-pointer flex items-center gap-1 transition"
                        >
                          <span>{isOpen ? "إخفاء التفاصيل" : "التفاصيل"}</span>
                          <span aria-hidden="true" className={`transition-transform ${isOpen ? "rotate-180" : ""}`}>▾</span>
                        </button>
                        {!isCancelled && (
                          <button
                            type="button"
                            onClick={() => setEvaluatingPrivateTrip(pt)}
                            className="px-4 py-1.5 bg-gradient-sea text-white rounded-xl text-xs font-black shadow-glow hover:opacity-95 cursor-pointer flex items-center gap-1.5"
                          >
                            <span><AppIcon name="compass" /></span>
                            <span>{pt.quoted_price ? "مراجعة وتعديل جدول المحطات والتسعيرة" : "إعداد جدول المحطات واحتساب التسعيرة ↗"}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
              }</div>)}</ChipFiltered>
            )}
          </div>
        </SectionCard>
      )}

      {active === "events" && <AdminEventsSection onPendingCount={setPendingEvents} />}
      {active === "advertisers" && <AdminAdvertisersSection />}
      {editingAccount && (
        <AccountEditModal
          edit={editingAccount}
          onClose={() => setEditingAccount(null)}
          onSaved={() => {
            setEditingAccount(null);
            reloadDirectory();
          }}
        />
      )}
      {active === "beaches" && <AdminExploreSection key="beach" kind="beach" openNew={exploreNew === "beach"} onOpened={() => setExploreNew(null)} />}
      {active === "crafts" && <AdminExploreSection key="craft" kind="craft" openNew={exploreNew === "craft"} onOpened={() => setExploreNew(null)} />}
      {active === "souvenirs" && <AdminSouvenirsSection />}
      {active === "experiences" && <AdminExperiencesSection />}
      {showAddEvent && (
        <AddEventModal
          onClose={() => setShowAddEvent(false)}
          onAdded={(_e, message) => {
            setShowAddEvent(false);
            platformNotify(message || "تم نشر الإعلان الترويجي بنجاح.");
            setActive("events");
          }}
        />
      )}
      {trackingTrip && <BusTrackerModal kind={trackingTrip.kind} tripId={trackingTrip.id} onClose={() => setTrackingTrip(null)} />}

      {active === "malls" && (
        <AdminMallsSection
          newRequest={mallNewRequest}
          renderMapPicker={({ city, currentUrl, onSelect, onClose }) => (
            <LocationMapPickerModal initialCity={city} currentUrl={currentUrl} onSelect={onSelect} onClose={onClose} />
          )}
        />
      )}

      {/* ENTITIES */}
      {(active === "hotels" || active === "restaurants" || active === "landmarks") && (
        <div className="space-y-6 text-right">

          {active === "hotels" && (
          <SectionCard
            title={<span className="inline-flex items-center gap-2"><Building2 className="w-5 h-5 text-[#00736F]" aria-hidden="true" /><span>دليل أماكن الإقامة والفنادق في ليبيا (فنادق فاخرة — منتجعات — شقق فندقية — مخيمات صحراوية)</span></span>}
            action={
              <button
                onClick={() => setShowAddHotel(true)}
                className="px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition"
              >
                + إضافة مكان إقامة جديد
              </button>
            }
          >
            <CompactEntityList
              items={hotels}
              filters={HOTEL_CHIPS}
              focusKey={focusId}
              emptyText="لا توجد أماكن إقامة مسجلة بعد"
              summary={(h) => ({
                key: h.id,
                name: h.name,
                sub: `${h.city} · ${"★".repeat(h.stars)} · خصم ${h.discount_percentage ?? 0}%`,
                image: h.hotel_photo_1,
                icon: <Building2 className="w-5 h-5 text-[#00736F]" aria-hidden="true" />,
                suspended: h.partnership_status === "موقوف",
                contractEnd: h.contract_end_date,
                registeredAt: h.created_at || h.contract_start_date,
              })}
              details={(h) => (
                <FacilityDetails
                  photos={[h.hotel_photo_1, h.hotel_photo_2, h.hotel_photo_3, h.hotel_photo_4, h.hotel_photo_5]}
                  description={h.description}
                  facts={[
                    { label: "النوع", value: h.property_type === "resort" ? "منتجع سياحي" : h.property_type === "apartment" ? "شقق فندقية" : h.property_type === "heritage" ? "مخيم صحراوي" : "فندق" },
                    { label: "التصنيف", value: `${"★".repeat(h.stars)} (${h.stars} نجوم)` },
                    { label: "المدينة", value: h.city },
                    { label: "الهاتف", value: h.phone },
                    { label: "الخصم لرواد دلّني", value: h.discount_percentage ? `${h.discount_percentage}%` : "لا يوجد" },
                    { label: "أوقات الاستقبال", value: h.working_hours || "" },
                    { label: "فترة العقد", value: h.contract_start_date || h.contract_end_date ? `${h.contract_start_date || "—"} ← ${h.contract_end_date || "مستمر"}` : "" },
                    { label: "الحالة", value: h.partnership_status === "موقوف" ? "موقوف (مخفي من المنصة)" : "نشط (معروض بالمنصة)" },
                  ]}
                  mapUrl={h.google_maps_url}
                  onEdit={() => setEditingHotel(h)}
                />
              )}
            />
          </SectionCard>
          )}

          {active === "restaurants" && (
          <SectionCard title="دليل المطاعم والمقاهي (دليل تعريفي — نبذة وساعات عمل وخرائط و5 صور)" action={<button onClick={() => setShowAddRestaurant(true)} className="px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition">+ إضافة مطعم/مقهى بالدليل</button>}>
            <CompactEntityList
              items={restaurants}
              filters={RESTAURANT_CHIPS}
              focusKey={focusId}
              emptyText="لا توجد مطاعم أو مقاهٍ مسجلة بعد"
              summary={(r) => ({
                key: r.id,
                name: r.name,
                sub: `${r.city} · ${r.type}`,
                image: r.facility_image_1,
                icon: <AppIcon name="food" />,
                suspended: r.partnership_status === "موقوف",
                contractEnd: r.contract_end_date,
                registeredAt: r.created_at || r.contract_start_date,
              })}
              details={(r) => (
                <FacilityDetails
                  photos={[r.facility_image_1, r.facility_image_2, r.facility_image_3, r.facility_image_4, r.facility_image_5]}
                  description={r.description}
                  facts={[
                    { label: "النوع", value: r.type },
                    { label: "المدينة", value: r.city },
                    { label: "الهاتف", value: r.phone },
                    { label: "ساعات العمل", value: r.working_hours || "" },
                    { label: "الخصم لرواد دلّني", value: r.discount_percentage ? `${r.discount_percentage}%` : "لا يوجد" },
                    { label: "فترة العقد", value: r.contract_start_date || r.contract_end_date ? `${r.contract_start_date || "—"} ← ${r.contract_end_date || "مستمر"}` : "" },
                    { label: "الحالة", value: r.partnership_status === "موقوف" ? "موقوف (مخفي من المنصة)" : "نشط (معروض بالمنصة)" },
                  ]}
                  mapUrl={r.google_maps_url}
                  extra={<AdminRestaurantBranches facilityId={String((r as any).facility_id || r.id)} mainCity={r.city} />}
                  onEdit={() => setEditingRestaurant(r)}
                />
              )}
            />
          </SectionCard>
          )}

          {active === "landmarks" && (
          <SectionCard title="المعالم والوجهات السياحية المعتمدة (برقم البلدية ID + خريطة Google Maps)" action={<button onClick={() => setShowAddAttraction(true)} className="px-4 py-2 bg-[#00736F] hover:bg-teal-900 text-white rounded-xl text-xs font-black shadow-xs cursor-pointer transition">+ إضافة وتوثيق معلم</button>}>
            <CompactEntityList
              items={attractions}
              filters={LANDMARK_CHIPS}
              emptyText="لا توجد معالم سياحية مسجلة بعد"
              summary={(a) => ({
                key: a.id,
                name: a.name,
                sub: [a.city, a.category].filter(Boolean).join(" · "),
                image: a.place_image || (a as any).photo,
                icon: <AppIcon name="landmark" />,
                registeredAt: a.created_at || dateFromId(a.id),
              })}
              details={(a) => {
                const munId = a.place_id || a.municipality_code || a.id;
                return (
                  <div key={a.id} className="p-4 rounded-2xl border border-border bg-white space-y-3 shadow-2xs hover:shadow-xs transition">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-lg bg-teal-100/80 text-teal-900 font-mono text-xs font-black border border-teal-200">
                          <AppIcon name="landmark" /> رقم البلدية: {munId}
                        </span>
                      </div>
                      <Badge tone="sea">{a.category || "مدينة سياحية"}</Badge>
                    </div>

                    <div className="flex gap-3">
                      <img src={a.place_image || (a as any).photo || "/assets/dest-leptis-theater.jpg"} alt="" className="w-24 h-24 rounded-xl object-cover flex-shrink-0 border border-slate-200 shadow-2xs" />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-black text-foreground text-sm truncate">{a.name}</h4>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          <AppIcon name="pin" /> {a.city} {a.region ? `· ${a.region}` : ""}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1.5 line-clamp-2 leading-relaxed">{a.description}</p>
                      </div>
                    </div>

                    {/* Historical snippet or Highlights */}
                    {Array.isArray(a.highlights) && a.highlights.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-[11px] text-slate-700 leading-snug space-y-1.5">
                        {a.highlights && (
                          <div>
                            <strong className="text-[#00736F] font-bold"><AppIcon name="sparkles" /> أبرز المحطات: </strong>
                            <span>{Array.isArray(a.highlights) ? a.highlights.join("، ") : a.highlights}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {(a.latitude || a.google_maps_url) && (
                      <div className="p-2.5 rounded-xl flex items-center justify-between gap-2" style={{ background: "rgba(37,99,235,0.06)", border: "1px solid rgba(37,99,235,0.15)" }}>
                        <div className="text-xs font-bold text-teal-700">
                          <AppIcon name="pin" /> {a.latitude && a.longitude ? `${a.latitude}°N, ${a.longitude}°E` : "موقع مضاف"}
                        </div>
                        {a.google_maps_url && (
                          <a href={a.google_maps_url} target="_blank" rel="noreferrer" className="flex-shrink-0 px-3 py-1 bg-teal-600 text-white rounded-lg text-[11px] font-black hover:bg-teal-700 transition">
                            <AppIcon name="map" /> فتح الخريطة
                          </a>
                        )}
                      </div>
                    )}

                    <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                      <span className="text-[11px] text-slate-400 font-medium"><AppIcon name="users" /> {a.visitors_count || 0} استعلام وزيارة</span>
                      <div className="flex gap-2">
                        <button onClick={() => setEditingAttraction(a)} className="px-3 py-1 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-black rounded-lg transition cursor-pointer">تعديل</button>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
          </SectionCard>
          )}
        </div>
      )}

      {/* REVIEWS */}
      {active === "reviews" && (
        <SectionCard title="إدارة تقييمات السياح (الرحلات، الفنادق، المطاعم، المرشدون، الشركات)">
          <div className="space-y-4 text-right">
            {newestFirst(reviews, reviewNo, (r) => String(r.id)).map((rev) => (
              <div key={rev.id} className="p-4 rounded-2xl border border-border bg-white space-y-2">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <RowNo n={reviewNo.get(String(rev.id))} />
                    <Badge tone="sea">{rev.target_type}</Badge>
                    <span className="font-black text-foreground text-sm">{rev.target_name}</span>
                  </div>
                  <div className="text-gold-foreground font-black text-sm">{"★".repeat(rev.stars_rating)} ({rev.stars_rating}/5)</div>
                </div>
                <div className="text-xs text-muted-foreground"><AppIcon name="user" /> {rev.tourist_name} · <AppIcon name="calendar" /> {rev.created_at}</div>
                <p className="p-3 rounded-xl bg-muted/30 text-xs font-semibold text-foreground">" {rev.comment_text} "</p>
              </div>
            ))}
          </div>
        </SectionCard>
      )}

      {/* ANALYTICS */}
      {active === "analytics" && (
        <div className="space-y-6 text-right">
          <div className="grid md:grid-cols-2 gap-6">
            <SectionCard title="الرحلات الأكثر حجزاً">
              <div className="space-y-3">
                {[...dailyTrips, ...weeklyTrips].sort((a, b) => (b.bookings_count ?? 0) - (a.bookings_count ?? 0)).map((t, idx) => (
                  <div key={t.id} className="flex justify-between items-center p-3 rounded-xl bg-muted/40">
                    <div>
                      <div className="font-black text-sm text-foreground">#{idx + 1} - {t.title}</div>
                      <div className="text-xs text-muted-foreground"><AppIcon name="banknote" /> د.ل {('price_per_seat' in t) ? t.price_per_seat : t.seat_per_price}</div>
                    </div>
                    <Badge tone="green">{t.bookings_count} حجز</Badge>
                  </div>
                ))}
              </div>
            </SectionCard>
            <SectionCard title="الأعلى تقييماً">
              {(() => {
                // Tourists' real ratings (average of their reviews) of trips and guides
                const rated = [
                  ...dailyTrips.map((t) => ({ name: t.title, rate: Number(t.rating_avg) || 0, count: Number((t as any).reviews_count) || 0, type: "رحلة يومية" })),
                  ...weeklyTrips.map((t) => ({ name: t.title, rate: Number(t.rating_avg) || 0, count: Number((t as any).reviews_count) || 0, type: "رحلة متعددة الأيام" })),
                  ...guides.map((g) => ({ name: g.full_name, rate: Number((g as any).rating_avg) || 0, count: Number((g as any).reviews_count) || 0, type: "مرشد سياحي" })),
                ]
                  .filter((x) => x.rate > 0)
                  .sort((a, b) => b.rate - a.rate || b.count - a.count)
                  .slice(0, 5);
                if (rated.length === 0) {
                  return (
                    <div className="p-6 text-center text-xs font-bold text-muted-foreground rounded-2xl border border-dashed border-border">
                      لا توجد تقييمات من السياح بعد. ستظهر هنا الرحلات والمرشدون الأعلى تقييماً فور تقييمهم.
                    </div>
                  );
                }
                return (
                  <div className="space-y-3">
                    {rated.map((item, idx) => (
                      <div key={`${item.type}-${item.name}-${idx}`} className="flex justify-between items-center p-3 rounded-xl bg-muted/40">
                        <div>
                          <div className="font-black text-sm text-foreground">#{idx + 1} - {item.name}</div>
                          <div className="text-xs text-muted-foreground">{item.type} · {item.count} تقييم</div>
                        </div>
                        <div className="text-gold-foreground font-black text-xs"><AppIcon name="star" /> {item.rate.toFixed(1)}/5</div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </SectionCard>
          </div>
        </div>
      )}

      {/* CHATBOT TAB */}
      {active === "inquiries_chat" && (
        <div className="grid lg:grid-cols-5 gap-5 text-right items-stretch lg:h-[calc(100vh-132px)] lg:min-h-[480px]">
          {/* Conversations & Inquiries list (scrolls independently, never pushes the chat box down) */}
          <div className="lg:col-span-2 space-y-4 lg:h-full lg:overflow-y-auto custom-scrollbar pl-1">
            <SectionCard
              title={
                <div className="flex items-center justify-between w-full gap-2">
                  <span>المحادثات والاستفسارات الواردة <AppIcon name="chat" /></span>
                  <div className="flex items-center gap-1.5">
                    {chatSessions.filter(s => s.unread).length > 0 && (
                      <span className="px-2.5 py-0.5 rounded-full bg-red-500 text-white text-[11px] font-black shadow-xs animate-pulse">
                        {chatSessions.filter(s => s.unread).length} غير مقروءة
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => pullAdminSessions().then((list) => { if (Array.isArray(list)) setChatSessions(list.filter((s) => !s.id.startsWith("session-admin-") && s.recipient_role !== "admin")); })}
                      className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-primary/10 text-slate-600 hover:text-primary text-[11px] font-bold transition cursor-pointer"
                      title="تحديث المحادثات"
                    >
                      <AppIcon name="refresh" /> تحديث
                    </button>
                  </div>
                </div>
              }
            >
              {/* Interactive Search & Filter Bar */}
              <div className="space-y-2.5 mb-3 pb-3 border-b border-slate-100">
                <input
                  type="text"
                  value={chatSearch}
                  onChange={(e) => setChatSearch(e.target.value)}
                  placeholder="ابحث باسم المرسل أو نص الرسالة..."
                  className="w-full h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold outline-none focus:bg-white focus:border-[#D96B27] transition"
                />
                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: "all", label: `الكل (${chatSessions.length})` },
                    { id: "unread", label: `غير مقروء (${chatSessions.filter((s) => s.unread).length})` },
                    { id: "سائح", label: "سائح" },
                    { id: "مرشد سياحي", label: "مرشد" },
                    { id: "سائق", label: "سائق" },
                    { id: "شركة نقل", label: "شركة نقل" },
                  ] as const).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setChatFilter(f.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                        chatFilter === f.id
                          ? "bg-[#0F172A] text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-[#C25B1E]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                {(() => {
                  const q = chatSearch.trim().toLowerCase();
                  const filtered = chatSessions.filter((s) => {
                    if (chatFilter === "unread" && !s.unread) return false;
                    if (chatFilter !== "all" && chatFilter !== "unread" && !s.user_type?.includes(chatFilter)) return false;
                    if (q && !`${s.user_name} ${s.last_message} ${s.user_type}`.toLowerCase().includes(q)) return false;
                    return true;
                  });
                  if (filtered.length === 0) {
                    return (
                      <div className="py-8 text-center text-xs font-bold text-muted-foreground bg-slate-50 rounded-xl border border-dashed border-slate-200">
                        لا توجد محادثات مطابقة للبحث الحالي
                      </div>
                    );
                  }
                  return filtered.map(s => {
                    const actor = resolveChatActor(s);
                    return (
                    <button
                      key={s.id}
                      onClick={() => {
                        setActiveChatId(s.id);
                        markAdminSessionRead(s.id);
                        const updated = chatSessions.map(x => x.id === s.id ? { ...x, unread: false } : x);
                        setChatSessions(updated);
                        saveChatSessions(updated);
                        setTimeout(() => chatInputRef.current?.focus(), 50);
                      }}
                      className={`w-full text-right p-3.5 rounded-xl border transition-all duration-150 cursor-pointer hover:-translate-y-0.5 ${
                        activeChatId === s.id
                          ? "border-[#D96B27] bg-gradient-to-l from-[#FFF5EC] to-white shadow-sm ring-1 ring-[#D96B27]/25"
                          : s.unread
                          ? "border-red-300 bg-red-50/40 border-r-4 border-r-red-500 hover:bg-red-50/70"
                          : "border-border bg-white hover:border-primary/40 hover:shadow-2xs"
                      }`}
                    >
                      <div className="flex justify-between items-center mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          {actor?.avatar ? (
                            <img src={actor.avatar} alt={s.user_name} className="w-8 h-8 rounded-full object-cover shrink-0 ring-1 ring-slate-200" />
                          ) : (
                            <span className={`w-8 h-8 rounded-full grid place-items-center text-[11px] font-black shrink-0 ${
                              activeChatId === s.id ? "bg-[#D96B27] text-white" : "bg-slate-100 text-slate-700"
                            }`}>
                              {s.user_name.charAt(0)}
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className={`text-xs truncate ${s.unread ? "font-black text-[#0F172A]" : "font-bold text-foreground"}`}>
                              {s.user_name}
                            </div>
                            {actor?.phone && (
                              <div className="text-[10.5px] text-slate-500 font-mono truncate" dir="ltr">
                                📞 {actor.phone}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {s.unread && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-500 text-white text-[11px] font-black shadow-xs animate-pulse">
                              <span className="w-1.5 h-1.5 rounded-full bg-white" />
                              <span>جديد</span>
                            </span>
                          )}
                          <span className="text-[11px] text-muted-foreground font-semibold">{s.time}</span>
                        </div>
                      </div>
                      <div className={`text-xs mt-1 truncate ${s.unread ? "font-black text-slate-900" : "text-muted-foreground"}`}>
                        {s.last_message}
                      </div>
                      <div className="mt-2 flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <Badge tone={s.user_type === "سائح" ? "sea" : "sun"}>{s.user_type}</Badge>
                          <span className="text-[10.5px] text-slate-400 font-semibold">{s.messages.length} رسالة</span>
                        </div>
                        {s.unread && (
                          <span className="text-[11px] font-black text-red-600 bg-red-100/60 px-2 py-0.5 rounded-md">
                            بانتظار رد الإدارة ⏳
                          </span>
                        )}
                      </div>
                    </button>
                  );
                  });
                })()}
              </div>
            </SectionCard>

            {tickets.length > 0 && (
              <SectionCard title="تذاكر استفسارات قديمة">
                <div className="space-y-3">
                  {tickets.map((tk) => (
                    <div key={tk.id} className="p-3 rounded-xl border border-border bg-white space-y-2">
                      <div className="flex justify-between items-center">
                        <span className="font-black text-foreground text-xs">{tk.user_name} ({tk.user_role})</span>
                        <Badge tone={tk.status === "جديد" ? "sun" : "green"}>{tk.status}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground bg-muted/30 p-2 rounded-lg">{tk.message}</p>
                      {tk.reply ? (
                        <div className="p-2 rounded-lg bg-primary/10 text-primary text-xs font-bold"><AppIcon name="chat" /> {tk.reply}</div>
                      ) : (
                        <div className="flex gap-2">
                          <input id={`reply-${tk.id}`} type="text" placeholder="اكتب رداً..." className="flex-1 h-8 px-2 text-xs rounded-lg border outline-none text-right" />
                          <button onClick={() => { const el = document.getElementById(`reply-${tk.id}`) as HTMLInputElement; if (el?.value) handleReplyTicket(tk.id, el.value); }} className="px-3 h-8 bg-primary text-white rounded-lg text-xs font-black">إرسال</button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </SectionCard>
            )}
          </div>

          {/* Chat window (fixed/pinned in place, internal scroll only) */}
          <div className="lg:col-span-3 lg:h-full min-h-0">
            {activeChatId ? (() => {
              const session = chatSessions.find(s => s.id === activeChatId);
              if (!session) return null;
              const actor = resolveChatActor(session);
              return (
                <div className="bg-white border border-border rounded-2xl flex flex-col shadow-card overflow-hidden h-[560px] lg:h-full">
                  {/* Header */}
                  <div className="p-4 bg-gradient-to-l from-[#0F172A] via-[#132A3E] to-[#00736F] text-white flex items-center gap-3 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => actor?.openProfile()}
                      disabled={!actor}
                      title={actor ? "اضغط لفتح الملف الشخصي وتعديله" : undefined}
                      className={`flex items-center gap-3 text-right min-w-0 ${actor ? "cursor-pointer group" : "cursor-default"}`}
                    >
                      {actor?.avatar ? (
                        <img
                          src={actor.avatar}
                          alt={session.user_name}
                          className="w-11 h-11 rounded-full object-cover ring-2 ring-[#EE8A45] shadow-sm group-hover:scale-105 transition-transform shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-gradient-to-l from-[#EE8A45] to-[#D2621F] ring-2 ring-white/30 grid place-items-center font-black text-sm shadow-sm group-hover:scale-105 transition-transform shrink-0">
                          {session.user_name.charAt(0)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className={`font-black text-sm truncate ${actor ? "group-hover:text-amber-300 group-hover:underline transition-colors" : ""}`}>
                          {session.user_name}
                        </div>
                        <div className="text-xs text-amber-200/95 font-semibold flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                          <span>{session.user_type}</span>
                          {actor?.phone && (
                            <span dir="ltr" className="font-mono text-white/90">· 📞 {actor.phone}</span>
                          )}
                          <span className="text-white/70">· {session.messages.length} رسالة</span>
                        </div>
                      </div>
                    </button>
                    <div className="mr-auto flex items-center gap-2 shrink-0">
                      {actor && (
                        <button
                          type="button"
                          onClick={() => actor.openProfile()}
                          className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-[#D96B27] text-white text-[11px] font-black transition cursor-pointer"
                        >
                          ملف الحساب ↗
                        </button>
                      )}
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-bold text-white/90">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span>متصل</span>
                      </span>
                    </div>
                  </div>

                  {/* Status strip */}
                  <div className="px-4 py-1.5 bg-[#FFF8F1] border-b border-amber-200/70 flex items-center justify-between text-[11px] flex-shrink-0">
                    <span className="font-bold text-[#B45309]">ردودك تصل للمستخدم فورياً مع إشعار مباشر</span>
                    <span className="text-[#9A6B4C] font-semibold">مساعد البوت مفعّل للمساعدة الأولية</span>
                  </div>

                  {/* Messages */}
                  <div ref={chatMessagesRef} className="flex-1 min-h-0 p-4 space-y-3 overflow-y-auto custom-scrollbar bg-[#F8F7F4]">
                    {session.messages.map(msg => (
                      <div key={msg.id} className={`flex ${msg.from === "user" ? "justify-start" : "justify-end"} animate-in fade-in slide-in-from-bottom-1 duration-150`}>
                        <div className={`max-w-[78%] px-4 py-2.5 rounded-2xl text-xs font-semibold shadow-2xs ${
                          msg.from === "user"
                            ? "bg-white border border-slate-200 text-[#0F172A] rounded-br-sm"
                            : msg.from === "admin"
                            ? "bg-gradient-to-l from-[#00736F] to-[#0E8F8A] text-white rounded-bl-sm shadow-sm"
                            : "bg-[#FFF4EB] border border-[#D96B27]/25 text-[#7A3B12] rounded-bl-sm"
                        }`}>
                          {msg.from !== "user" && (
                            <div className={`text-[10.5px] font-black mb-1 ${msg.from === "admin" ? "text-amber-200" : "text-[#C25B1E]"}`}>
                              {msg.from === "admin" ? <><AppIcon name="shield" /> مشرف الإدارة</> : <><AppIcon name="bot" /> مساعد دلّني</>}
                            </div>
                          )}
                          <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>
                          <div className={`text-[10px] mt-1 tabular-nums ${msg.from === "admin" ? "text-white/75" : "text-slate-400"}`}>{msg.time}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Interactive Input */}
                  <div className="p-3.5 bg-white border-t border-slate-100 flex-shrink-0 space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        "أهلاً وسهلاً! كيف يمكنني مساعدتك؟",
                        "سيتواصل معك أحد المشرفين قريباً",
                        "تمت مراجعة طلبك بنجاح ✅",
                        "يمكنك الحجز من صفحة الرحلات",
                      ].map(q => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => {
                            setBotInput(q);
                            chatInputRef.current?.focus();
                          }}
                          className="px-2.5 py-1 bg-slate-50 border border-slate-200 text-[#0F172A] hover:border-[#D96B27] hover:bg-[#FFF4EB] hover:text-[#C25B1E] hover:-translate-y-0.5 active:scale-95 rounded-full text-[11px] font-bold transition-all cursor-pointer"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 rounded-full bg-[#F4F3EF] ring-1 ring-black/[0.06] focus-within:ring-[#D96B27]/50 focus-within:bg-white transition-all p-1.5">
                      <input
                        ref={chatInputRef}
                        type="text"
                        value={botInput}
                        onChange={e => setBotInput(e.target.value)}
                        onKeyDown={e => { if (e.key === "Enter") handleBotSend(); }}
                        placeholder="اكتب ردك الفوري للمستخدم..."
                        className="flex-1 h-9 px-3 bg-transparent text-xs font-semibold outline-none text-right placeholder:text-slate-400"
                      />
                      <button
                        type="button"
                        onClick={handleBotSend}
                        disabled={!botInput.trim()}
                        className="px-5 h-9 bg-gradient-to-l from-[#EE8A45] to-[#D2621F] text-white rounded-full text-xs font-black shadow-sm hover:brightness-110 active:scale-95 disabled:opacity-40 transition-all cursor-pointer"
                      >
                        إرسال <AppIcon name="upload" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })() : (
              <div className="bg-white border border-border rounded-2xl h-full min-h-80 grid place-items-center text-muted-foreground text-sm">
                اختر محادثة لعرضها
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== TAB: ADMINS & PERMISSIONS (SUPER ADMIN MASARA ONLY) ===== */}
      {isSuperAdmin && active === "admins" && (
        <div className="space-y-6">
          <SectionCard title="إضافة مشرف جديد وتحديد صلاحياته">
            <p className="text-xs text-muted-foreground mb-4">
              هذه الميزة متاحة في لوحة مسرة الرئيسية فقط — يمكنكِ إضافة مشرف جديد واختيار الأقسام المسموح له بإدارتها.
            </p>
            {adminFeedback && (
              <div className={`mb-4 p-3 rounded-xl text-xs font-bold border ${adminFeedback.type === "success" ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-red-50 text-red-700 border-red-200"}`}>
                {adminFeedback.msg}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAdminFeedback(null);
                if (!newAdminName.trim() || !newAdminEmail.trim() || newAdminPassword.length < 8) {
                  setAdminFeedback({ type: "error", msg: "يرجى إدخال الاسم والبريد الإلكتروني وكلمة مرور لا تقل عن 8 خانات." });
                  return;
                }
                if (newAdminPerms.length === 0) {
                  setAdminFeedback({ type: "error", msg: "يرجى تحديد صلاحية واحدة على الأقل للمشرف الجديد." });
                  return;
                }
                setSavingAdmin(true);
                const res = await apiCreateAdmin({
                  name: newAdminName.trim(),
                  email: newAdminEmail.trim(),
                  password: newAdminPassword,
                  permissions: newAdminPerms,
                });
                setSavingAdmin(false);
                if (res.success) {
                  setAdminFeedback({ type: "success", msg: `تمت إضافة المشرف (${res.data.name}) وتحديد صلاحياته بنجاح.` });
                  setNewAdminName("");
                  setNewAdminEmail("");
                  setNewAdminPassword("");
                  setNewAdminPerms([]);
                  loadAdmins();
                } else {
                  setAdminFeedback({ type: "error", msg: res.error || "تعذر إضافة المشرف." });
                }
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-black text-foreground mb-1">اسم المشرف</label>
                  <input
                    type="text"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="مثال: سارة محمد"
                    className="w-full h-10 px-3 rounded-xl border border-border bg-white text-sm font-semibold outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-foreground mb-1">البريد الإلكتروني للدخول</label>
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder="admin3@delni.ly"
                    dir="ltr"
                    className="w-full h-10 px-3 rounded-xl border border-border bg-white text-sm font-semibold outline-none focus:border-primary text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-foreground mb-1">كلمة المرور (8 خانات فأكثر)</label>
                  <input
                    type="password"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    dir="ltr"
                    className="w-full h-10 px-3 rounded-xl border border-border bg-white text-sm font-semibold outline-none focus:border-primary text-left"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-black text-foreground">صلاحيات الأقسام المسموح للمشرف برؤيتها وإدارتها:</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setNewAdminPerms(PERMISSION_OPTIONS.map((p) => p.id))}
                      className="px-2.5 py-1 rounded-lg bg-primary/10 text-primary text-[11px] font-black hover:bg-primary/20"
                    >
                      تحديد الكل
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewAdminPerms([])}
                      className="px-2.5 py-1 rounded-lg bg-muted text-muted-foreground text-[11px] font-black hover:bg-muted/80"
                    >
                      إلغاء الكل
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                  {PERMISSION_OPTIONS.map((opt) => {
                    const checked = newAdminPerms.includes(opt.id);
                    return (
                      <label
                        key={opt.id}
                        className={`flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition ${checked ? "border-primary bg-primary/5 text-primary" : "border-border bg-white text-foreground hover:bg-muted/30"}`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNewAdminPerms((prev) =>
                              prev.includes(opt.id) ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]
                            )
                          }
                          className="accent-primary w-4 h-4"
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingAdmin}
                  className="px-6 h-10 rounded-xl bg-gradient-sea text-white text-xs font-black shadow-soft hover:opacity-95 disabled:opacity-60"
                >
                  {savingAdmin ? "جاري الحفظ..." : "➕ إضافة المشرف بالصلاحيات المحددة"}
                </button>
              </div>
            </form>
          </SectionCard>

          <SectionCard title="قائمة المشرفين الحاليين">
            <p className="text-xs text-muted-foreground mb-4">
              يمكنكِ تعديل صلاحيات أي مشرف أو حذف المشرفين المضافين في أي وقت.
            </p>
            {loadingAdmins ? (
              <div className="py-8 text-center text-xs text-muted-foreground font-bold">جاري تحميل قائمة المشرفين...</div>
            ) : (
              <div className="space-y-3">
                {adminAccounts.map((adm) => {
                  const isEditingThis = editingPermAdminId === adm.id;
                  return (
                    <div key={adm.id} className="p-4 rounded-2xl border border-border bg-white space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-foreground">{adm.name}</span>
                            <Badge tone={adm.is_super_admin ? "green" : "sun"}>
                              {adm.is_super_admin ? "مدير النظام الرئيسي" : "مشرف بصلاحيات محددة"}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground mt-0.5" dir="ltr">{adm.email}</div>
                        </div>

                        {!adm.is_super_admin && (
                          <div className="flex items-center gap-2">
                            {isEditingThis ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    if (editingPermsDraft.length === 0) {
                                      setAdminFeedback({ type: "error", msg: "يرجى اختيار صلاحية واحدة على الأقل." });
                                      return;
                                    }
                                    const res = await apiUpdateAdminPermissions(adm.id, editingPermsDraft);
                                    if (res.success) {
                                      setEditingPermAdminId(null);
                                      setAdminFeedback({ type: "success", msg: `تم تحديث صلاحيات (${adm.name}) بنجاح.` });
                                      loadAdmins();
                                    } else {
                                      setAdminFeedback({ type: "error", msg: res.error || "فشل التحديث." });
                                    }
                                  }}
                                  className="px-3 h-8 rounded-lg bg-emerald-600 text-white text-xs font-black"
                                >
                                  حفظ الصلاحيات
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingPermAdminId(null)}
                                  className="px-3 h-8 rounded-lg bg-muted text-foreground text-xs font-bold"
                                >
                                  إلغاء
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPermAdminId(adm.id);
                                    setEditingPermsDraft(
                                      Array.isArray(adm.permissions)
                                        ? adm.permissions
                                        : PERMISSION_OPTIONS.map((p) => p.id)
                                    );
                                  }}
                                  className="px-3 h-8 rounded-lg bg-primary/10 text-primary text-xs font-black hover:bg-primary/20"
                                >
                                  تعديل الصلاحيات
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await platformConfirm(`هل أنتِ متأكدة من حذف حساب المشرف (${adm.name})؟`);
                                    if (!ok) return;
                                    const res = await apiDeleteAdmin(adm.id);
                                    if (res.success) {
                                      setAdminFeedback({ type: "success", msg: `تم حذف حساب المشرف (${adm.name}) بنجاح.` });
                                      loadAdmins();
                                    } else {
                                      setAdminFeedback({ type: "error", msg: res.error || "تعذر الحذف." });
                                    }
                                  }}
                                  className="px-3 h-8 rounded-lg bg-red-50 text-red-700 text-xs font-black hover:bg-red-100"
                                >
                                  حذف
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {isEditingThis ? (
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border">
                          {PERMISSION_OPTIONS.map((opt) => {
                            const checked = editingPermsDraft.includes(opt.id);
                            return (
                              <label key={opt.id} className="flex items-center gap-2 text-xs font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setEditingPermsDraft((prev) =>
                                      prev.includes(opt.id) ? prev.filter((x) => x !== opt.id) : [...prev, opt.id]
                                    )
                                  }
                                  className="accent-primary w-4 h-4"
                                />
                                <span>{opt.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {adm.is_super_admin || !Array.isArray(adm.permissions) ? (
                            <Badge tone="green">كامل الصلاحيات (جميع أقسام المنصة)</Badge>
                          ) : (
                            adm.permissions.map((pid) => (
                              <span key={pid} className="px-2 py-0.5 rounded-lg bg-muted text-foreground text-[11px] font-bold">
                                {PERMISSION_OPTIONS.find((p) => p.id === pid)?.label || pid}
                              </span>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      )}
        </>
      )}

      {/* ===== MODALS ===== */}
      {showAddCompany && <AddCompanyModal companies={companies} onClose={() => setShowAddCompany(false)} onAdd={handleAddCompany} />}
      {editingCompany && (
        <EditCompanyModal
          company={editingCompany}
          onClose={() => setEditingCompany(null)}
          onUpdate={handleUpdateCompany}
          onOpenBlockingTrip={handleOpenBlockingGuideTrip}
          onShowBlockingTrips={(trips) => showBlockingTrips({
            kind: "company",
            id: editingCompany.contract_number,
            name: editingCompany.company_name || editingCompany.name || editingCompany.contract_number,
            trips,
          })}
        />
      )}
      {viewingGuide && (
        <GuideVerificationModal
          guide={viewingGuide}
          onClose={() => setViewingGuide(null)}
          onVerify={(lic, st) => handleVerifyGuide(lic, st, true)}
          onOpenBlockingTrip={handleOpenBlockingGuideTrip}
          onShowBlockingTrips={(trips) => showBlockingTrips({
            kind: "guide",
            id: viewingGuide.license_number,
            name: viewingGuide.full_name || viewingGuide.license_number,
            trips,
          })}
        />
      )}
      {showAddTrip && <CreateTripModal type={showAddTrip} guides={guides} vehicles={vehicles} hotels={hotels} restaurants={restaurants} drivers={drivers} attractions={attractions} dailyTrips={dailyTrips} weeklyTrips={weeklyTrips} onClose={() => setShowAddTrip(null)} onCreate={handleCreateTrip} />}
      {highlightsTrip && <AdminTripHighlights tripType={highlightsTrip.type} tripId={highlightsTrip.id} tripTitle={highlightsTrip.title} onClose={() => setHighlightsTrip(null)} />}
      {editingDailyTrip && <DailyTripEditModal trip={editingDailyTrip} guides={guides} vehicles={vehicles} hotels={hotels} restaurants={restaurants} drivers={drivers} attractions={attractions} dailyTrips={dailyTrips} weeklyTrips={weeklyTrips} onClose={() => setEditingDailyTrip(null)} onSave={handleUpdateDailyTrip} />}
      {editingWeeklyTrip && <WeeklyTripEditModal trip={editingWeeklyTrip} guides={guides} vehicles={vehicles} hotels={hotels} restaurants={restaurants} drivers={drivers} attractions={attractions} dailyTrips={dailyTrips} weeklyTrips={weeklyTrips} onClose={() => setEditingWeeklyTrip(null)} onSave={handleUpdateWeeklyTrip} />}
      {evaluatingPrivateTrip && <EvaluatePrivateTripModal trip={evaluatingPrivateTrip} guides={guides} vehicles={vehicles} hotels={hotels} onClose={() => setEvaluatingPrivateTrip(null)} onSave={handleSavePrivate} />}
      {selectedVehicleForModal && <VehicleDetailsModal vehicle={selectedVehicleForModal} onClose={() => setSelectedVehicleForModal(null)} />}
      {showAddHotel && <HotelModal title="إضافة فندق جديد" existingHotels={hotels} onClose={() => setShowAddHotel(false)} onSave={(h) => handleSaveHotel(h, true)} />}
      {editingHotel && <HotelModal title={`تعديل: ${editingHotel.name}`} hotel={editingHotel} existingHotels={hotels} onClose={() => setEditingHotel(null)} onSave={(h) => handleSaveHotel(h, false)} />}
      {showAddRestaurant && <RestaurantModal title="إضافة مطعم/مقهى جديد" existingRestaurants={restaurants} onClose={() => setShowAddRestaurant(false)} onSave={(r) => handleSaveRestaurant(r, true)} />}
      {editingRestaurant && <RestaurantModal title={`تعديل: ${editingRestaurant.name}`} restaurant={editingRestaurant} existingRestaurants={restaurants} onClose={() => setEditingRestaurant(null)} onSave={(r) => handleSaveRestaurant(r, false)} />}
      {showAddAttraction && <AttractionModal title="إضافة معلم سياحي جديد" existingAttractions={attractions} onClose={() => setShowAddAttraction(false)} onSave={(a: any) => handleSaveAttraction(a, true)} />}
      {editingAttraction && <AttractionModal title={`تعديل المعلم: ${editingAttraction.name}`} attraction={editingAttraction} existingAttractions={attractions} onClose={() => setEditingAttraction(null)} onSave={(a: any) => handleSaveAttraction(a, false)} />}
      {showAddDailyOffer && <DailyOfferModal title="إضافة عرض رحلة يومية" dailyTrips={dailyTrips} onClose={() => setShowAddDailyOffer(false)} onSave={(o: any) => saveOffer("daily", o, true)} />}
      {editingDailyOffer && <DailyOfferModal title="تعديل العرض اليومي" offer={editingDailyOffer} dailyTrips={dailyTrips} onClose={() => setEditingDailyOffer(null)} onSave={(o: any) => saveOffer("daily", o, false)} />}
      {showAddWeeklyOffer && <WeeklyOfferModal title="إضافة عرض رحلة متعددة الأيام" weeklyTrips={weeklyTrips} onClose={() => setShowAddWeeklyOffer(false)} onSave={(o: any) => saveOffer("weekly", o, true)} />}
      {editingWeeklyOffer && <WeeklyOfferModal title="تعديل عرض الرحلة متعددة الأيام" offer={editingWeeklyOffer} weeklyTrips={weeklyTrips} onClose={() => setEditingWeeklyOffer(null)} onSave={(o: any) => saveOffer("weekly", o, false)} />}
      {selectedTouristDetail && (
        <TouristDetailsModal
          tourist={selectedTouristDetail}
          isLoading={loadingTouristDetail}
          onClose={() => setSelectedTouristDetail(null)}
          onToggleStatus={(tid, status) => handleToggleTouristStatus(tid, status)}
        />
      )}
    </DashboardShell>
  );
}

/* ============ QUICK ACTION ============ */
/* Details of a hotel / restaurant inside the compact list: photo strip, fact tiles, description, actions */
function FacilityDetails({
  photos,
  description,
  facts,
  mapUrl,
  onEdit,
  extra,
}: {
  photos: (string | undefined)[];
  description?: string;
  facts: { label: string; value: string }[];
  mapUrl?: string;
  onEdit: () => void;
  extra?: React.ReactNode;
}) {
  const shown = photos.filter((p): p is string => Boolean(p));
  return (
    <div className="pt-1 space-y-4 border-t border-slate-100">
      {shown.length > 0 && (
        <div className="grid grid-cols-5 gap-2 pt-3">
          {shown.map((src, i) => (
            <a key={i} href={src} target="_blank" rel="noreferrer" className="block aspect-[4/3] rounded-xl overflow-hidden ring-1 ring-slate-200 hover:ring-[#00736F]/40 transition">
              <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
            </a>
          ))}
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {facts.filter((f) => f.value).map((f) => (
          <div key={f.label} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 min-w-0">
            <div className="text-[11px] font-bold text-slate-500">{f.label}</div>
            <div className="text-xs font-black text-[#0F172A] mt-0.5 truncate" title={f.value}>{f.value}</div>
          </div>
        ))}
      </div>
      {description && <p className="text-xs text-slate-600 leading-relaxed">{description}</p>}
      {extra}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {mapUrl && (
          <a href={mapUrl} target="_blank" rel="noreferrer" className="px-3.5 h-9 rounded-xl bg-white border border-slate-200 text-[#00736F] text-xs font-black hover:bg-slate-50 transition inline-flex items-center gap-1.5">
            <AppIcon name="map" /> الموقع على الخريطة
          </a>
        )}
        <button type="button" onClick={onEdit} className="px-4 h-9 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white text-xs font-black transition cursor-pointer">
          <AppIcon name="pen" /> تعديل البيانات
        </button>
      </div>
    </div>
  );
}

/* Compact admin list (hotels, restaurants, landmarks): one short row per item; the full card opens on click.
   Only the first rows show until "show more" is pressed. */
// Registered within the last 3 days (created_at "yyyy-mm-dd hh:mm:ss"): shown with a "جديد" badge
function isRecentlyRegistered(createdAt?: string | null): boolean {
  if (!createdAt) return false;
  const t = new Date(String(createdAt).replace(" ", "T")).getTime();
  return Number.isFinite(t) && Date.now() - t < 3 * 86_400_000;
}

/* Classification chips of the admin lists (components/ChipFilters.tsx) */
const PROPERTY_TYPE_AR: Record<string, string> = { hotel: "فندق", resort: "منتجع سياحي", apartment: "شقق فندقية", heritage: "مخيم صحراوي" };
const activeOrStopped = (status?: string) => (status === "موقوف" || status === "موقوفة" ? "موقوف" : "نشط");
const HOTEL_CHIPS: ChipGroup<Hotel>[] = [
  { key: "type", label: "النوع", of: (h) => PROPERTY_TYPE_AR[h.property_type || "hotel"] || String(h.property_type), known: Object.values(PROPERTY_TYPE_AR) },
  { key: "city", label: "المدينة", of: (h) => h.city },
  { key: "stars", label: "التصنيف", of: (h) => (h.stars ? `${h.stars} نجوم` : ""), known: ["5 نجوم", "4 نجوم", "3 نجوم", "2 نجوم", "1 نجوم"] },
  { key: "status", label: "الحالة", of: (h) => activeOrStopped(h.partnership_status), known: ["نشط", "موقوف"] },
];
const RESTAURANT_CHIPS: ChipGroup<Restaurant>[] = [
  { key: "type", label: "النوع", of: (r) => r.type },
  { key: "city", label: "المدينة", of: (r) => r.city },
  { key: "status", label: "الحالة", of: (r) => activeOrStopped(r.partnership_status), known: ["نشط", "موقوف"] },
];
const LANDMARK_CHIPS: ChipGroup<Attraction>[] = [
  { key: "category", label: "التصنيف", of: (a) => a.category || "مدينة سياحية" },
  { key: "region", label: "المنطقة", of: (a) => (a as any).region },
];
const COMPANY_CHIPS: ChipGroup<any>[] = [
  { key: "city", label: "المدينة", of: (c) => c.city || "طرابلس" },
  { key: "status", label: "الحالة", of: (c) => ((c.verification_status || c.status) === "موقوفة" ? "موقوفة" : "نشطة"), known: ["نشطة", "موقوفة"] },
];
const PRIVATE_TRIP_CHIPS: ChipGroup<any>[] = [{ key: "status", label: "حالة الطلب", of: (pt) => pt.status_order }];

function CompactEntityList<T>({
  items: rawItems,
  summary,
  details,
  emptyText,
  limit = 2,
  focusKey = "",
  filters,
}: {
  items: T[];
  /** Classification chips above the list (type, city, status ...) */
  filters?: ChipGroup<T>[];
  summary: (item: T) => { key: string; name: string; sub: string; image?: string; icon: ReactNode; suspended?: boolean; contractEnd?: string | null; registeredAt?: string | null };
  details: (item: T) => ReactNode;
  emptyText: string;
  limit?: number;
  /** Key of the item a clicked notification is about: it is shown, opened, scrolled to and outlined */
  focusKey?: string;
}) {
  if (filters && filters.length > 0) {
    return (
      <ChipFiltered items={rawItems} groups={filters}>
        {(shown) => (
          <CompactEntityRows items={shown} allItems={rawItems} summary={summary} details={details} emptyText={rawItems.length ? "لا يوجد ما يطابق التصنيف المختار" : emptyText} limit={limit} focusKey={focusKey} />
        )}
      </ChipFiltered>
    );
  }
  return <CompactEntityRows items={rawItems} allItems={rawItems} summary={summary} details={details} emptyText={emptyText} limit={limit} focusKey={focusKey} />;
}

function CompactEntityRows<T>({
  items: rawItems,
  allItems,
  summary,
  details,
  emptyText,
  limit,
  focusKey,
}: {
  items: T[];
  /** The whole list: the "#" numbers follow it, so they stay the same while a classification is picked */
  allItems: T[];
  summary: (item: T) => { key: string; name: string; sub: string; image?: string; icon: ReactNode; suspended?: boolean; contractEnd?: string | null; registeredAt?: string | null };
  details: (item: T) => ReactNode;
  emptyText: string;
  limit: number;
  focusKey: string;
}) {
  const [showAll, setShowAll] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  // "#" of each item in registration order (first registered = 1), like the tables
  const rowNo = registrationRank(allItems, (item) => summary(item).registeredAt, (item) => String(summary(item).key));
  const items = newestFirst(rawItems, rowNo, (item) => String(summary(item).key));
  const focusIndex = focusKey ? items.findIndex((item) => String(summary(item).key) === focusKey) : -1;
  useEffect(() => {
    if (focusIndex < 0) return;
    setOpenKey(focusKey);
    if (focusIndex >= limit) setShowAll(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusKey, focusIndex >= 0]);
  useScrollToRow(focusIndex >= 0 ? `entity-row-${focusKey}` : "", focusIndex >= 0, items.length);

  if (items.length === 0) {
    return <div className="p-6 text-center text-xs font-bold text-muted-foreground rounded-2xl border border-dashed border-border">{emptyText}</div>;
  }
  const visible = showAll ? items : items.slice(0, limit);
  return (
    <div className="space-y-2.5">
      {visible.map((item) => {
        const s = summary(item);
        const open = openKey === s.key;
        const contract = s.contractEnd !== undefined ? licenceState(s.contractEnd) : null;
        const warn = contract && (contract.kind === "expired" || contract.kind === "soon") ? contract : null;
        return (
          <div
            key={s.key}
            id={`entity-row-${s.key}`}
            className={`rounded-2xl border transition ${warn?.kind === "expired" ? "bg-red-50/50" : warn ? "bg-amber-50/40" : "bg-white"} ${open ? "border-[#00736F]/40 shadow-sm" : "border-border hover:border-[#00736F]/30 hover:shadow-2xs"} ${focusKey && String(s.key) === focusKey ? "driver-row-focus" : ""}`}
          >
            <button
              type="button"
              onClick={() => setOpenKey(open ? null : s.key)}
              aria-expanded={open}
              className="w-full flex items-center gap-3 p-3 text-right cursor-pointer"
            >
              <RowNo n={rowNo.get(String(s.key))} />
              {s.image ? (
                <img src={s.image} alt="" loading="lazy" className="w-12 h-12 rounded-xl object-cover border border-slate-200 flex-shrink-0" />
              ) : (
                <span className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-xl flex-shrink-0">{s.icon}</span>
              )}
              <span className="flex-1 min-w-0">
                <span className="block font-black text-sm text-[#0F172A] truncate">{s.name}</span>
                <span className="block text-[11px] text-muted-foreground font-semibold truncate mt-0.5">{s.sub}</span>
              </span>
              {warn && (
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border flex-shrink-0 ${warn.kind === "expired" ? "bg-red-50 text-red-700 border-red-200" : "bg-amber-50 text-amber-800 border-amber-200"}`}>
                  <AppIcon name="alert" /> {warn.kind === "expired" ? "العقد منتهٍ" : `العقد ${warn.labelAr}`}
                </span>
              )}
              {s.suspended !== undefined && (
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black border flex-shrink-0 ${s.suspended ? "bg-red-50 text-red-700 border-red-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}`}>
                  {s.suspended ? "موقوف" : "نشط"}
                </span>
              )}
              <span className={`text-xs font-black text-[#00736F] flex-shrink-0 transition-transform ${open ? "rotate-180" : ""}`}>▼</span>
            </button>
            {open && <div className="px-3 pb-3">{details(item)}</div>}
          </div>
        );
      })}
      {items.length > limit && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          className="w-full py-2.5 rounded-xl border border-dashed border-[#00736F]/30 text-[#00736F] text-xs font-black hover:bg-[#00736F]/5 transition cursor-pointer"
        >
          {showAll ? "عرض أقل ▲" : `عرض المزيد (${items.length - limit}) ▼`}
        </button>
      )}
    </div>
  );
}

function QuickAction({ icon, label, onClick }: { icon: ReactNode; label: string; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="p-3 rounded-xl border border-border hover:border-primary hover:bg-primary/5 transition text-right w-full group">
      <div className="text-xl group-hover:scale-110 transition-transform" aria-hidden="true">{icon}</div>
      <div className="text-xs font-bold text-foreground mt-2 leading-tight">{label}</div>
    </button>
  );
}

/* ============ VEHICLE MULTI-SELECT FOR ALL PLATFORM COMPANIES ============ */
function VehiclesMultiSelect({ vehicles, selected, onChange }: { vehicles: Vehicle[]; selected: string[]; onChange: (v: string[]) => void }) {
  const toggle = (plate: string) =>
    selected.includes(plate) ? onChange(selected.filter(p => p !== plate)) : onChange([...selected, plate]);

  return (
    <div className="text-right">
      <label className="text-xs font-black text-foreground mb-1 block"><AppIcon name="bus" /> تعيين السيارات للرحلة (اختر واحدة أو أكثر من شركات المنصة)</label>
      <p className="text-[11px] text-muted-foreground mb-2">تظهر هنا جميع السيارات والحافلات المسجلة بالمنصة من مختلف الشركات المتعاقدة:</p>
      <div className="space-y-1.5 max-h-52 overflow-y-auto p-1">
        {vehicles.map(v => (
          <button
            key={v.plate_number}
            type="button"
            onClick={() => toggle(v.plate_number)}
            className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-xl border text-right transition ${
              selected.includes(v.plate_number) ? "border-primary bg-primary/5 shadow-xs" : "border-border hover:bg-muted/30"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-4 h-4 rounded border-2 flex-shrink-0 grid place-items-center text-[11px] font-black transition ${
                selected.includes(v.plate_number) ? "bg-primary border-primary text-white" : "border-muted-foreground/30"
              }`}>
                {selected.includes(v.plate_number) && "✓"}
              </div>
              <div className="min-w-0">
                <div className="font-black text-foreground text-xs flex items-center gap-1.5">
                  <span>{v.plate_number}</span>
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[11px] font-bold"><AppIcon name="building2" /> {v.company_name}</span>
                </div>
                <div className="text-[11px] text-muted-foreground truncate mt-0.5">{v.vehicle_type} · <AppIcon name="users" /> سعة {v.capacity} مقعد</div>
              </div>
            </div>
            <span className={`flex-shrink-0 text-[11px] font-black px-2 py-0.5 rounded-full ${
              v.status === "جاهزة" ? "bg-emerald-100 text-emerald-700" : v.status === "في رحلة" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"
            }`}>{v.status}</span>
          </button>
        ))}
      </div>
      {selected.length > 0 && (
        <div className="mt-2 p-2 bg-primary/8 rounded-xl text-xs font-bold text-primary">
          <AppIcon name="check" /> السيارات المختارة: {selected.join(" · ")}
        </div>
      )}
    </div>
  );
}

/* ============ MODALS ============ */

function AddPrivateTripModal({ onClose, onAdd, guides, tourists = [] }: { onClose: () => void; onAdd: (p: any) => void; guides: Guide[]; tourists?: any[] }) {
  const { language } = useLanguage();
  const isAr = language === 'ar';

  // Database fields for private_trips
  const [tripId] = useState(() => `${Math.floor(1000 + Math.random() * 9000)}`);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerDescription, setCustomerDescription] = useState("");
  const [preferredStartDate, setPreferredStartDate] = useState("");
  const [durationDays, setDurationDays] = useState("1");
  const [numberOfCompanions, setNumberOfCompanions] = useState("0");
  const [quotedPrice, setQuotedPrice] = useState("");
  const [adminItineraryPlan, setAdminItineraryPlan] = useState("");
  const [guideLicenseNumber, setGuideLicenseNumber] = useState("");
  const [touristId, setTouristId] = useState("");
  const [customerRequirements, setCustomerRequirements] = useState("");
  const [statusOrder, setStatusOrder] = useState<string>("قيد الدراسة");

  // Selection from existing registered tourists
  const handleSelectTourist = (selectedId: string) => {
    if (!selectedId) {
      setTouristId("");
      return;
    }
    const found = tourists.find((t: any) => t.tourist_id === selectedId);
    if (found) {
      setTouristId(found.tourist_id);
      setCustomerName(found.full_name);
      if (found.phone_number) {
        setCustomerPhone(found.phone_number);
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      return alert(isAr ? "يرجى إدخال اسم العميل ورقم الهاتف" : "Please enter customer name and phone");
    }

    const fullId = `PT-${tripId}`;

    const newTrip = {
      private_trip_id: fullId,
      status_order: statusOrder,
      customer_description: customerDescription || (isAr ? "طلب رحلة خاصة جديدة" : "New private trip request"),
      preferred_start_date: preferredStartDate || new Date().toISOString().split("T")[0],
      duration_days: Math.max(1, parseInt(durationDays, 10) || 1),
      number_of_companions: Math.max(0, parseInt(numberOfCompanions, 10) || 0),
      quoted_price: quotedPrice ? parseFloat(quotedPrice) : null,
      admin_itinerary_plan: adminItineraryPlan || null,
      guide_license_number: guideLicenseNumber || null,
      assigned_guide: guideLicenseNumber || null,
      assigned_guide_license: guideLicenseNumber || null,
      tourist_id: touristId || null,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      customer_requirements: customerRequirements || null,
    };

    onAdd(newTrip);
  };

  return (
    <ModalShell title={isAr ? "إضافة طلب رحلة خاصة" : "Add Private Trip"} onClose={onClose}>
      <form className="space-y-3.5 text-right" onSubmit={handleSubmit}>

        {/* معرف الرحلة والحالة */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-muted/30 rounded-xl border border-border/60">
          <div>
            <label className="text-[11px] font-bold text-muted-foreground block mb-1">
              {isAr ? "معرّف الرحلة" : "Trip ID"}
            </label>
            <input
              type="text"
              readOnly
              value={tripId}
              className="w-full h-9 px-3 rounded-xl border border-border bg-muted/60 text-xs font-mono font-bold text-foreground text-center"
            />
          </div>
          <div>
            <label className="text-[11px] font-bold text-muted-foreground block mb-1">
              {isAr ? "حالة الطلب" : "Order Status"}
            </label>
            <select
              value={statusOrder}
              onChange={e => setStatusOrder(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-border bg-white text-xs font-bold text-right"
            >
              <option value="قيد الدراسة">{isAr ? "قيد الدراسة" : "Under Review"}</option>
              <option value="مؤكدة">{isAr ? "مؤكدة" : "Confirmed"}</option>
              <option value="مرفوضة من الأدمن">{isAr ? "مرفوضة من الأدمن" : "Rejected by Admin"}</option>
              <option value="ملغية">{isAr ? "ملغية" : "Cancelled"}</option>
            </select>
          </div>
        </div>

        {/* اختيار سريع للسائح المسجل بالبحث أو القائمة */}
        {tourists.length > 0 && (
          <div className="p-3 bg-primary/5 rounded-xl border border-primary/20">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-bold text-primary flex items-center gap-1.5">
                <span><AppIcon name="search" /></span>
                {isAr ? "اختيار سائح مسجل (تعبئة الـ ID والبيانات تلقائياً):" : "Select Registered Tourist (Auto-fills ID & Info):"}
              </span>
              {touristId && (
                <span className="text-[11px] font-black bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  ID: {touristId}
                </span>
              )}
            </div>
            <select
              value={touristId}
              onChange={e => handleSelectTourist(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-border bg-white text-xs font-bold text-right"
            >
              <option value="">{isAr ? "— اختر سائحاً من المسجلين في النظام أو املأ البيانات يدوياً —" : "— Select tourist or enter manually —"}</option>
              {tourists.map((t: any) => (
                <option key={t.tourist_id} value={t.tourist_id}>
                  {t.full_name} {t.phone_number ? `(${t.phone_number})` : ""} — [ID: {t.tourist_id}]
                </option>
              ))}
            </select>
          </div>
        )}

        {/* بيانات العميل والتواصل */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field
            label={isAr ? "اسم العميل / السائح *" : "Customer Name *"}
            placeholder={isAr ? "مثال: عبد الرحمن الطرابلسي" : "e.g. John Doe"}
            value={customerName}
            onChange={setCustomerName}
          />
          <LibyanPhoneField
            label={isAr ? "هاتف التواصل *" : "Customer Phone *"}
            value={customerPhone}
            onChange={setCustomerPhone}
          />
          <Field
            label={isAr ? "معرّف السائح (Tourists ID)" : "Tourist ID"}
            placeholder={isAr ? "اختياري أو يملأ تلقائياً" : "Optional or Auto"}
            value={touristId}
            onChange={setTouristId}
          />
        </div>

        {/* التواريخ والمدة والمرافقين */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field
            label={isAr ? "تاريخ البدء المفضل" : "Preferred Start Date"}
            type="date"
            value={preferredStartDate}
            onChange={setPreferredStartDate}
          />
          <Field
            label={isAr ? "مدة الرحلة (بالأيام)" : "Duration (days)"}
            type="number"
            min="1"
            value={durationDays}
            onChange={v => setDurationDays(v)}
          />
          <Field
            label={isAr ? "عدد المرافقين" : "Companions Count"}
            type="number"
            min="0"
            value={numberOfCompanions}
            onChange={v => setNumberOfCompanions(v)}
          />
        </div>

        {/* وصف العميل للرحلة */}
        <div>
          <label className="text-xs font-bold text-foreground mb-1 block">
            {isAr ? "وصف العميل للرحلة" : "Trip Description"}
          </label>
          <textarea
            value={customerDescription}
            onChange={e => setCustomerDescription(e.target.value)}
            rows={2}
            placeholder={isAr ? "تفاصيل الوجهات المرغوبة، المدن، طبيعة الجولة..." : "Trip details..."}
            className="w-full p-2.5 rounded-xl border border-border text-xs font-semibold text-right focus:border-primary focus:outline-none"
          />
        </div>

        {/* المتطلبات الخاصة */}
        <div>
          <label className="text-xs font-bold text-foreground mb-1 block">
            {isAr ? "المتطلبات والاشتراطات الخاصة" : "Special Requirements"}
          </label>
          <textarea
            value={customerRequirements}
            onChange={e => setCustomerRequirements(e.target.value)}
            rows={2}
            placeholder={isAr ? "نوع السيارة (4x4)، لغة المرشد المطلوبة، وجبات معينة..." : "Special requirements..."}
            className="w-full p-2.5 rounded-xl border border-border text-xs font-semibold text-right focus:border-primary focus:outline-none"
          />
        </div>

        {/* بيانات الإدارة: المرشد والسعر وخطة السير */}
        <div className="p-3 bg-primary/5 rounded-xl border border-primary/20 space-y-3">
          <div className="text-xs font-black text-primary"><AppIcon name="settings" /> تخصيص الإدارة وتعيين المرشد والسعر:</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold text-foreground block mb-1">
                {isAr ? "تعيين المرشد السياحي المعتمد للرحلة" : "Assigned Tour Guide"}
              </label>
              <select
                value={guideLicenseNumber}
                onChange={e => setGuideLicenseNumber(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-border bg-white text-xs font-bold text-right shadow-2xs focus:border-primary"
              >
                <option value="">{isAr ? "بدون تعيين مرشد حالياً (يحدد لاحقاً)" : "None (Assign Later)"}</option>
                {guides.map(g => (
                  <option key={g.license_number} value={g.license_number}>
                    {g.full_name} ({g.license_number}) {g.daily_rate ? `— ${g.daily_rate} د.ل/يوم` : ""}
                  </option>
                ))}
              </select>
            </div>
            <Field
              label={isAr ? "السعر الإجمالي المعتمد (د.ل)" : "Quoted Price (LYD)"}
              type="number"
              placeholder={isAr ? "يحدد بعد دراسة التكاليف" : "Quoted price"}
              value={quotedPrice}
              onChange={v => setQuotedPrice(v)}
            />
          </div>

          <div>
            <label className="text-[11px] font-bold text-foreground block mb-1">
              {isAr ? "خطة سير الرحلة وبرنامج الإدارة" : "Admin Itinerary Plan"}
            </label>
            <textarea
              value={adminItineraryPlan}
              onChange={e => setAdminItineraryPlan(e.target.value)}
              rows={2}
              placeholder={isAr ? "البرنامج المعتمد، توقيت التحرك، نقاط التجمع..." : "Detailed itinerary plan..."}
              className="w-full p-2.5 rounded-xl border border-border bg-white text-xs font-semibold text-right focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* أزرار الإجراء */}
        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border border-border hover:bg-muted font-black text-xs transition-colors">
            {isAr ? "إلغاء" : "Cancel"}
          </button>
          <button type="submit" className="px-6 h-10 rounded-xl bg-gradient-sea text-white font-black text-xs shadow-glow hover:opacity-95 transition-opacity">
            {isAr ? "حفظ طلب الرحلة الخاصة" : "Save Private Trip"}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function LocationMapPickerModal({
  initialCity = "طرابلس",
  currentUrl = "",
  onSelect,
  onClose,
}: {
  initialCity?: string;
  currentUrl?: string;
  onSelect: (url: string) => void;
  onClose: () => void;
}) {
  const defaultCoords = initialCity === "بنغازي" 
    ? { lat: 32.1194, lng: 20.0868 } 
    : { lat: 32.8872, lng: 13.1913 };
    
  let initLat = defaultCoords.lat;
  let initLng = defaultCoords.lng;
  if (currentUrl) {
    const match = currentUrl.match(/q=([0-9.-]+),([0-9.-]+)/) || currentUrl.match(/@([0-9.-]+),([0-9.-]+)/);
    if (match) {
      initLat = parseFloat(match[1]);
      initLng = parseFloat(match[2]);
    }
  }

  const [selectedCoords, setSelectedCoords] = useState<{ lat: number; lng: number }>({ lat: initLat, lng: initLng });
  const [manualInput, setManualInput] = useState(currentUrl);

  useEffect(() => {
    const handleMsg = (e: MessageEvent) => {
      if (e.data && e.data.type === "DELNI_MAP_PICK") {
        const lat = Number(e.data.lat);
        const lng = Number(e.data.lng);
        if (!isNaN(lat) && !isNaN(lng)) {
          setSelectedCoords({ lat, lng });
          setManualInput(`https://maps.google.com/?q=${lat.toFixed(6)},${lng.toFixed(6)}`);
        }
      }
    };
    window.addEventListener("message", handleMsg);
    return () => window.removeEventListener("message", handleMsg);
  }, []);

  const generatedUrl = `https://maps.google.com/?q=${selectedCoords.lat.toFixed(6)},${selectedCoords.lng.toFixed(6)}`;

  const mapHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>html, body, #map { height: 100%; margin: 0; padding: 0; font-family: "Cairo", sans-serif; }</style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map').setView([${initLat}, ${initLng}], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
    var marker = L.marker([${initLat}, ${initLng}], { draggable: true }).addTo(map);
    marker.bindPopup("مقر شركة النقل").openPopup();
    function send(lat, lng) {
      window.parent.postMessage({ type: 'DELNI_MAP_PICK', lat: lat, lng: lng }, '*');
    }
    map.on('click', function(e) {
      marker.setLatLng(e.latlng);
      send(e.latlng.lat, e.latlng.lng);
    });
    marker.on('dragend', function(e) {
      var p = e.target.getLatLng();
      send(p.lat, p.lng);
    });
  </script>
</body>
</html>`;

  return (
    <ModalShell title={`تحديد مقر الشركة على الخريطة (${initialCity})`} onClose={onClose}>
      <div className="space-y-3 text-right">
        <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 leading-relaxed font-semibold">
          <AppIcon name="pin" /> انقر في أي مكان داخل الخريطة أو اسحب العلامة لتحديد المقر بدقة، وسيتولد الرابط تلقائياً.
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap">
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(initialCity + ' ليبيا')}`}
            target="_blank"
            rel="noreferrer"
            className="px-3 py-1.5 bg-teal-600 text-white rounded-lg text-xs font-bold hover:bg-teal-700 transition flex items-center gap-1 cursor-pointer"
          >
            فتح خرائط Google ↗ في نافذة جديدة
          </a>
          <span className="text-[11px] font-mono text-muted-foreground font-bold">
            الإحداثيات: {selectedCoords.lat.toFixed(5)}, {selectedCoords.lng.toFixed(5)}
          </span>
        </div>

        <div className="w-full h-72 rounded-xl overflow-hidden border border-border shadow-inner relative bg-slate-100">
          <iframe
            title="Interactive Map Picker"
            srcDoc={mapHtml}
            className="w-full h-full border-0"
          />
        </div>

        <div>
          <label className="text-xs font-bold block mb-1">رابط خرائط Google المعتمد:</label>
          <input
            type="text"
            value={manualInput || generatedUrl}
            onChange={(e) => setManualInput(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border text-xs font-mono text-left bg-slate-50 focus:bg-white outline-none"
            placeholder="https://maps.google.com/?q=..."
          />
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-10 rounded-xl border font-black text-xs hover:bg-slate-50 transition cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => {
              onSelect(manualInput.trim() || generatedUrl);
              onClose();
            }}
            className="px-5 h-10 rounded-xl bg-gradient-sea text-white font-black text-xs shadow-glow hover:opacity-95 transition cursor-pointer"
          >
            ✓ اعتماد وتثبيت هذا الموقع
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

function AddCompanyModal({ companies = [], onClose, onAdd }: { companies?: Company[]; onClose: () => void; onAdd: (c: any) => Promise<string | null> }) {
  const [contractNo, setContractNo] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [vehiclesCount, setVehiclesCount] = useState<number | string>("");
  const contractStartDate = new Date().toLocaleDateString("en-CA");
  const [contractEndDate, setContractEndDate] = useState("");
  const [companyStatus, setCompanyStatus] = useState("نشطة");
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanContract = contractNo.trim();
    if (!cleanContract) {
      setErrorMsg("يرجى إدخال رقم العقد المطابق للعقد الورقي (حقل إلزامي).");
      return;
    }
    if (!/^\d+$/.test(cleanContract)) {
      setErrorMsg("رقم عقد شركة النقل يجب أن يتكون من أرقام فقط.");
      return;
    }
    if (companies.some(c => c.contract_number === cleanContract)) {
      setErrorMsg("رقم عقد شركة النقل هذا مسجل مسبقاً لشركة أخرى في المنصة.");
      return;
    }

    if (!name.trim()) {
      setErrorMsg("يرجى إدخال اسم شركة النقل السياحي (حقل إلزامي).");
      return;
    }
    if (!phone.trim()) {
      setErrorMsg("يرجى إدخال رقم هاتف الشركة (حقل إلزامي).");
      return;
    }
    const cleanPhone = phone.replace(/[\s-]/g, "");
    if (!/^\d{9,10}$/.test(cleanPhone)) {
      setErrorMsg("رقم هاتف الشركة يجب أن يتكون من 9 أو 10 أرقام فقط.");
      return;
    }
    if (!city) {
      setErrorMsg("يرجى اختيار المدينة المعتمدة للشركة (حقل إلزامي).");
      return;
    }
    if (!address.trim()) {
      setErrorMsg("يرجى تحديد موقع مقر شركة النقل على خرائط Google Maps (حقل إلزامي).");
      return;
    }
    const cleanAddress = address.trim();
    if (!cleanAddress.startsWith("http://") && !cleanAddress.startsWith("https://") && !cleanAddress.includes("maps.app.goo.gl") && !cleanAddress.includes("google.com/maps") && !cleanAddress.includes("maps.google.com")) {
      setErrorMsg("يرجى إدخال أو تحديد رابط خرائط Google Maps صحيح لمقر الشركة.");
      return;
    }
    if (!email.trim() || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setErrorMsg("يرجى إدخال بريد إلكتروني رسمي وصحيح للشركة (مثال: info@company.ly).");
      return;
    }
    if (!pass.trim() || pass.trim().length < 8) {
      setErrorMsg("كلمة المرور مطلوبة ويجب ألا تقل عن 8 خانات لتأمين حساب الشركة.");
      return;
    }
    const totalV = Number(vehiclesCount);
    if (isNaN(totalV) || totalV <= 0) {
      setErrorMsg("إجمالي عدد مركبات الأسطول يجب أن يكون رقماً صحيحاً أكبر من الصفر.");
      return;
    }
    if (!contractEndDate) {
      setErrorMsg("يرجى تحديد تاريخ انتهاء التعاقد.");
      return;
    }
    if (contractEndDate <= contractStartDate) {
      setErrorMsg("تاريخ انتهاء التعاقد يجب أن يكون بعد تاريخ بداية التعاقد (اليوم).");
      return;
    }
    if (isNewPastDate(contractEndDate, null)) {
      setErrorMsg("تاريخ انتهاء التعاقد يجب أن يكون تاريخاً قادماً.");
      return;
    }

    setSaving(true);
    const saveError = await onAdd({
      contract_number: cleanContract,
      contract_start_date: contractStartDate,
      contract_end_date: contractEndDate,
      name: name.trim(),
      company_name: name.trim(),
      phone: phone.trim(),
      phone_number: phone.trim(),
      city: city.trim(),
      address: cleanAddress,
      google_maps_url: cleanAddress,
      email: email.trim(),
      pass: pass.trim(),
      password: pass.trim(),
      total_vehicles: totalV,
      available_cars: totalV,
      status: companyStatus,
      verification_status: companyStatus,
    });
    setSaving(false);
    if (saveError) setErrorMsg("لم يتم حفظ الشركة: " + saveError);
  };

  return (
    <>
      <ModalShell title="إضافة شركة نقل سياحي جديدة (كافة الحقول إلزامية)" onClose={onClose} maxWidth="max-w-3xl">
        <form className="space-y-4 text-right" onSubmit={handleSubmit} autoComplete="off">
          {errorMsg && (
            <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-bold text-red-600 flex items-center gap-2.5 animate-in fade-in">
              <span className="text-base"><AppIcon name="alert" /></span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. البيانات الأساسية والعقد */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-black text-[#00736F] border-b border-slate-200/80 pb-2">
              <span><AppIcon name="building2" /></span>
              <span>بيانات الشركة والتعاقد الرسمي</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-bold text-slate-800 mb-1.5 block">
                  رقم العقد الورقي (أرقام فقط) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={contractNo}
                  onChange={(e) => setContractNo(e.target.value.replace(/\D/g, ""))}
                  placeholder="أرقام فقط (مثال: 123445)"
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-right focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15 outline-none text-xs font-semibold shadow-xs"
                />
              </div>

              <Field label="اسم شركة النقل السياحي *" value={name} onChange={setName} placeholder="شركة السهم الذهبي للنقل" required />

              <LibyanPhoneField label="رقم هاتف الشركة *" value={phone} onChange={setPhone} />

              <div>
                <label className="text-xs font-bold text-slate-800 mb-1.5 block">المدينة المعتمدة *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-right bg-white focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15 outline-none shadow-xs"
                >
                  <option value="" disabled>اختر المدينة</option>
                  <option value="طرابلس">طرابلس</option>
                  <option value="بنغازي">بنغازي</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. الموقع الجغرافي وحساب الدخول */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-black text-[#00736F] border-b border-slate-200/80 pb-2">
              <span><AppIcon name="pin" /></span>
              <span>الموقع الجغرافي وبيانات الحساب</span>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5">
                <label className="text-xs font-bold text-slate-800">موقع مقر الشركة (خرائط Google Maps) *</label>
                <button
                  type="button"
                  onClick={() => setShowMapPicker(true)}
                  className="text-xs font-bold text-[#00736F] hover:bg-teal-100 flex items-center gap-1.5 cursor-pointer bg-teal-50 px-2.5 py-1 rounded-lg border border-teal-200 transition shadow-xs"
                >
                  <AppIcon name="map" /> تحديد دقيق من الخريطة
                </button>
              </div>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="https://maps.google.com/?q=... أو اختر من الخريطة مباشرة"
                required
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-right focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15 outline-none text-xs font-semibold shadow-xs"
              />
              <div className="flex justify-between items-center mt-1.5">
                {address && (address.startsWith("http") || address.includes("maps")) ? (
                  <a
                    href={address.startsWith("http") ? address : `https://${address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[11px] text-teal-700 hover:text-teal-900 font-bold flex items-center gap-1"
                  >
                    <AppIcon name="pin" /> معاينة رابط المقر في Google Maps ↗
                  </a>
                ) : (
                  <span className="text-[11px] text-slate-500 font-medium">
                    انقر "تحديد دقيق من الخريطة" لتحديد مقر الشركة بدقة
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
              {/* The browser must not fill in the admin's own saved login here: the company gets its own account */}
              <Field label="البريد الإلكتروني للشركة *" type="email" name="new-company-email" autoComplete="off" value={email} onChange={setEmail} placeholder="transport@company.ly" required />
              <Field label="كلمة المرور للدخول *" type="password" name="new-company-password" autoComplete="new-password" value={pass} onChange={setPass} placeholder="8 خانات على الأقل" required />
            </div>
          </div>

          {/* 3. سعة الأسطول وفترة التعاقد والحالة */}
          <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/90 space-y-3.5">
            <div className="flex items-center gap-2 text-xs font-black text-[#00736F] border-b border-slate-200/80 pb-2">
              <span><AppIcon name="chart" /></span>
              <span>الأسطول والتعاقد</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3.5 gap-y-3">
              <Field label="عدد مركبات الأسطول *" type="number" min={1} value={String(vehiclesCount)} onChange={v => setVehiclesCount(v)} placeholder="مثال: 5" required />
              <div>
                <label className="text-xs font-bold text-foreground mb-1 block">حالة الشركة *</label>
                <select
                  value={companyStatus}
                  onChange={e => setCompanyStatus(e.target.value as any)}
                  className="w-full h-10 px-3 rounded-xl border border-border bg-white text-right focus:border-primary outline-none text-xs font-semibold"
                >
                  <option value="نشطة">نشطة</option>
                  <option value="موقوفة">موقوفة</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-bold text-foreground mb-1 block">تاريخ بداية التعاقد</label>
                <input
                  type="text"
                  value={contractStartDate}
                  readOnly
                  className="w-full h-10 px-3 rounded-xl border border-border bg-slate-100 text-slate-600 text-right outline-none text-xs font-semibold font-mono cursor-not-allowed"
                />
              </div>
              <Field label="تاريخ انتهاء التعاقد *" type="date" min={minFutureDate(null)} value={contractEndDate} onChange={setContractEndDate} required />
            </div>
          </div>

          <div className="flex items-center gap-3 justify-end pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-5 h-11 rounded-xl border border-slate-200 font-black text-xs text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 h-11 rounded-xl bg-[#00736F] hover:bg-[#00224f] disabled:opacity-60 disabled:cursor-wait text-white font-black text-xs shadow-md transition cursor-pointer flex items-center gap-2"
            >
              <span>{saving ? "جاري الحفظ..." : "حفظ واعتماد الشركة في المنظومة"}</span>
              <span>✓</span>
            </button>
          </div>
        </form>
      </ModalShell>

      {showMapPicker && (
        <LocationMapPickerModal
          initialCity={city}
          currentUrl={address}
          onSelect={(url) => setAddress(url)}
          onClose={() => setShowMapPicker(false)}
        />
      )}
    </>
  );
}

function EditCompanyModal({
  company,
  onClose,
  onUpdate,
  onOpenBlockingTrip,
  onShowBlockingTrips,
}: {
  company: Company;
  onClose: () => void;
  onUpdate: (c: Company) => Promise<{ message: string; blockingTrips?: BlockingGuideTrip[] } | null>;
  onOpenBlockingTrip: (trip: BlockingGuideTrip) => void;
  onShowBlockingTrips: (trips: BlockingGuideTrip[]) => void;
}) {
  const [blockingTrips, setBlockingTrips] = useState<BlockingGuideTrip[]>([]);
  const [contractNo, setContractNo] = useState(company.contract_number || "");
  const [name, setName] = useState(company.company_name || company.name || "");
  const [phone, setPhone] = useState(company.phone_number || company.phone || "");
  const [city, setCity] = useState(company.city === "بنغازي" ? "بنغازي" : "طرابلس");
  const [address, setAddress] = useState(company.google_maps_url || company.address || "");
  const [email, setEmail] = useState(company.email || "");
  const [vehiclesCount, setVehiclesCount] = useState<number | string>(company.total_vehicles ?? 5);
  const [contractStartDate] = useState(
    company.contract_start_date ? String(company.contract_start_date).split("T")[0] : new Date().toLocaleDateString("en-CA")
  );
  const [contractEndDate, setContractEndDate] = useState(
    company.contract_end_date ? String(company.contract_end_date).split("T")[0] : ""
  );
  const [status, setStatus] = useState(company.status === "موقوفة" || company.verification_status === "موقوفة" || company.status === "مرفوض" ? "موقوفة" : "نشطة");
  const [showMapPicker, setShowMapPicker] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    // Suspending is always possible, even with an expired or incomplete contract: only the contract checks are skipped
    const suspending = status === "موقوفة";
    if (!name.trim()) {
      setErrorMsg("يرجى إدخال اسم شركة النقل.");
      return;
    }
    const cleanPhone = phone.replace(/[\s-]/g, "");
    if (!cleanPhone) {
      setErrorMsg("يرجى إدخال رقم هاتف الشركة.");
      return;
    }
    if (cleanPhone !== (company.phone_number || company.phone || "") && !/^\d{9,10}$/.test(cleanPhone)) {
      setErrorMsg("رقم هاتف الشركة يجب أن يتكون من 9 أو 10 أرقام فقط.");
      return;
    }
    const cleanAddress = address.trim();
    if (!suspending) {
      if (!cleanAddress) {
        setErrorMsg("يرجى تحديد رابط موقع مقر شركة النقل على خرائط Google Maps.");
        return;
      }
      if (!cleanAddress.startsWith("http://") && !cleanAddress.startsWith("https://") && !cleanAddress.includes("maps.app.goo.gl") && !cleanAddress.includes("google.com/maps") && !cleanAddress.includes("maps.google.com")) {
        setErrorMsg("يرجى إدخال رابط Google Maps صالح لمقر الشركة.");
        return;
      }
    }
    const totalV = Number(vehiclesCount);
    if (isNaN(totalV) || totalV <= 0) {
      setErrorMsg("إجمالي عدد مركبات الأسطول يجب أن يكون رقماً صحيحاً أكبر من الصفر.");
      return;
    }
    if (!suspending) {
      if (!contractEndDate) {
        setErrorMsg("يرجى تحديد تاريخ انتهاء التعاقد.");
        return;
      }
      if (contractEndDate <= contractStartDate) {
        setErrorMsg("تاريخ انتهاء التعاقد يجب أن يكون بعد تاريخ بداية التعاقد.");
        return;
      }
    }
    if (contractEndDate && isNewPastDate(contractEndDate, company.contract_end_date)) {
      setErrorMsg("تاريخ انتهاء التعاقد الجديد يجب أن يكون تاريخاً قادماً.");
      return;
    }

    setSaving(true);
    const saveError = await onUpdate({
      ...company,
      contract_number: contractNo.trim(),
      contract_start_date: contractStartDate,
      contract_end_date: contractEndDate || (company.contract_end_date ?? undefined),
      company_name: name.trim(),
      name: name.trim(),
      phone_number: phone.trim(),
      phone: phone.trim(),
      city: city.trim(),
      address: cleanAddress || company.address,
      google_maps_url: cleanAddress || company.google_maps_url,
      email: email.trim(),
      total_vehicles: totalV,
      available_cars: totalV,
      verification_status: status,
      status: status,
    });
    setSaving(false);
    setBlockingTrips(saveError?.blockingTrips || []);
    if (saveError) setErrorMsg("لم يتم حفظ التعديلات: " + saveError.message);
  };

  const contractExpired = !!contractEndDate && contractEndDate < new Date().toLocaleDateString("en-CA");
  const contractState = !contractEndDate ? "بلا تاريخ انتهاء" : contractExpired
    ? <>العقد منتهٍ منذ <bdi dir="ltr">{contractEndDate}</bdi></>
    : <>العقد ساري حتى <bdi dir="ltr">{contractEndDate}</bdi></>;
  const inputCls = "w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-right text-xs font-semibold outline-none transition focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15";
  const labelCls = "text-[11px] font-bold text-slate-600 mb-1.5 block";
  const sectionHead = (Icon: typeof Building2, title: string, hint: string) => (
    <div className="flex items-center gap-3 mb-4">
      <span className="w-9 h-9 rounded-xl bg-[#00736F]/10 text-[#00736F] grid place-items-center shrink-0">
        <Icon className="w-[18px] h-[18px]" />
      </span>
      <div>
        <div className="text-sm font-black text-slate-800">{title}</div>
        <div className="text-[11px] text-slate-500 font-medium">{hint}</div>
      </div>
    </div>
  );

  return (
    <>
      <ModalShell title="تعديل بيانات شركة النقل" onClose={onClose} maxWidth="max-w-3xl">
        <form className="space-y-4 text-right" onSubmit={handleSubmit}>
          {/* Summary of the company being edited */}
          <div className="rounded-2xl border border-[#00736F]/15 bg-gradient-to-l from-[#00736F]/[0.07] to-white p-4 flex flex-wrap items-center gap-4">
            <span className="w-12 h-12 rounded-2xl bg-[#00736F] text-white grid place-items-center shadow-md shrink-0">
              <Building2 className="w-6 h-6" />
            </span>
            <div className="flex-1 min-w-[180px]">
              <div className="text-base font-black text-slate-900">{name || company.company_name || company.name}</div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600" title="رقم العقد ثابت ولا يُعدّل">عقد رقم <bdi className="font-mono">{contractNo}</bdi></span>
                <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-600 inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{city}</span>
                <span className={`px-2 py-0.5 rounded-md border ${contractExpired || !contractEndDate ? "bg-amber-50 border-amber-200 text-amber-800" : "bg-emerald-50 border-emerald-200 text-emerald-800"}`}>{contractState}</span>
              </div>
            </div>
            <span className={`px-3 py-1 rounded-full text-xs font-black ${status === "موقوفة" ? "bg-red-50 text-red-700 border border-red-200" : "bg-emerald-50 text-emerald-700 border border-emerald-200"}`}>
              {status === "موقوفة" ? "موقوفة" : "نشطة"}
            </span>
          </div>

          {errorMsg && (
            <div role="alert" className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-700 space-y-2.5 animate-in fade-in">
              <div className="font-bold flex items-center gap-2.5">
                <span className="text-base"><AppIcon name="alert" /></span>
                <span>{errorMsg}</span>
              </div>
              <BlockingTripsLinks
                trips={blockingTrips}
                heading="الرحلات المسندة لمركبات هذه الشركة (اضغط لفتح الرحلة وتغيير المركبة):"
                openLabel="فتح الرحلة وتغيير المركبة ←"
                onOpenTrip={onOpenBlockingTrip}
                onShowAll={onShowBlockingTrips}
              />
            </div>
          )}

          {/* Account status: suspending works whatever the contract's state */}
          <div className="rounded-2xl border border-slate-200 p-4">
            {sectionHead(Check, "حالة حساب الشركة", "يمكن إيقاف الشركة في أي وقت، حتى لو كان عقدها منتهياً أو غير مكتمل")}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
              {(["نشطة", "موقوفة"] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatus(opt)}
                  className={`h-10 rounded-lg text-xs font-black transition cursor-pointer ${status === opt
                    ? opt === "موقوفة" ? "bg-white text-red-700 shadow-sm ring-1 ring-red-200" : "bg-white text-[#00736F] shadow-sm ring-1 ring-[#00736F]/25"
                    : "text-slate-500 hover:text-slate-700"}`}
                >
                  {opt === "نشطة" ? "نشطة" : "موقوفة"}
                </button>
              ))}
            </div>
            {status === "موقوفة" && (
              <p className="mt-3 text-[11px] leading-relaxed font-semibold text-red-700 bg-red-50 border border-red-100 rounded-xl p-2.5">
                عند الإيقاف لا تستطيع الشركة ولا سائقوها الدخول إلى المنصة أو التطبيق، ولا تُسند مركباتها لأي رحلة. ولا يُشترط للإيقاف عقد ساري أو تاريخ انتهاء.
              </p>
            )}
          </div>

          {/* Company and contact details */}
          <div className="rounded-2xl border border-slate-200 p-4">
            {sectionHead(FileText, "بيانات الشركة والتواصل", "الاسم ووسائل التواصل التي تظهر للإدارة")}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>اسم شركة النقل السياحي *</label>
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required />
              </div>
              <div>
                <label className={labelCls}>رقم العقد الورقي</label>
                <input className={`${inputCls} bg-slate-50 text-slate-500 font-mono cursor-not-allowed`} value={contractNo} disabled readOnly />
              </div>
              <LibyanPhoneField label="رقم هاتف الشركة *" value={phone} onChange={setPhone} />
              <div>
                <label className={labelCls}>البريد الإلكتروني للشركة</label>
                <input className={inputCls} type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="company@dalni.ly" />
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="rounded-2xl border border-slate-200 p-4">
            {sectionHead(MapPin, "المقر الجغرافي", "المدينة وموقع المقر على خرائط Google")}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_2fr] gap-4">
              <div>
                <label className={labelCls}>المدينة المعتمدة *</label>
                <select value={city} onChange={(e) => setCity(e.target.value)} className={`${inputCls} font-bold`}>
                  <option value="طرابلس">طرابلس</option>
                  <option value="بنغازي">بنغازي</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>رابط موقع المقر {status === "موقوفة" ? "" : "*"}</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="https://maps.google.com/?q=..."
                    dir="ltr"
                    className={`${inputCls} flex-1 text-left font-mono`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMapPicker(true)}
                    className="h-11 px-3.5 rounded-xl border border-[#00736F]/25 bg-[#00736F]/5 hover:bg-[#00736F]/10 text-[#00736F] text-xs font-black inline-flex items-center gap-1.5 transition cursor-pointer shrink-0"
                  >
                    <MapPin className="w-4 h-4" />
                    من الخريطة
                  </button>
                </div>
                {address && (address.startsWith("http") || address.includes("maps")) && (
                  <a
                    href={address.startsWith("http") ? address : `https://${address}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1.5 inline-block text-[11px] text-[#00736F] hover:underline font-bold"
                  >
                    معاينة الموقع في خرائط Google ↗
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Fleet and contract */}
          <div className="rounded-2xl border border-slate-200 p-4">
            {sectionHead(CarFront, "الأسطول والتعاقد", "عدد مركبات العقد وفترة التعاقد")}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>عدد مركبات الأسطول *</label>
                <input className={inputCls} type="number" min={1} value={String(vehiclesCount)} onChange={(e) => setVehiclesCount(e.target.value)} required />
              </div>
              <div>
                <label className={labelCls}>بداية التعاقد</label>
                <input className={`${inputCls} bg-slate-50 text-slate-500 font-mono cursor-not-allowed`} value={contractStartDate} readOnly />
              </div>
              <div>
                <label className={labelCls}>انتهاء التعاقد {status === "موقوفة" ? "" : "*"}</label>
                <input
                  className={`${inputCls} font-mono`}
                  type="date"
                  min={minFutureDate(company.contract_end_date)}
                  value={contractEndDate}
                  onChange={(e) => setContractEndDate(e.target.value)}
                  required={status !== "موقوفة"}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 justify-end pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-5 h-11 rounded-xl border border-slate-200 font-black text-xs text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`px-6 h-11 rounded-xl disabled:opacity-60 disabled:cursor-wait text-white font-black text-xs shadow-md transition cursor-pointer flex items-center gap-2 ${status === "موقوفة" && company.verification_status !== "موقوفة" && company.status !== "موقوفة" ? "bg-red-600 hover:bg-red-700" : "bg-[#00736F] hover:bg-[#005a57]"}`}
            >
              <Check className="w-4 h-4" />
              <span>{saving ? "جارٍ الحفظ..." : status === "موقوفة" && company.verification_status !== "موقوفة" && company.status !== "موقوفة" ? "حفظ وإيقاف الشركة" : "حفظ التعديلات"}</span>
            </button>
          </div>
        </form>
      </ModalShell>

      {showMapPicker && (
        <LocationMapPickerModal
          initialCity={city}
          currentUrl={address}
          onSelect={(url) => setAddress(url)}
          onClose={() => setShowMapPicker(false)}
        />
      )}
    </>
  );
}

/* ---------------- Trips that block suspending a guide or a transport company ---------------- */

type TripsFocus = { kind: "guide" | "company"; id: string; name: string; trips: BlockingGuideTrip[] };

const TRIP_KIND_LABEL: Record<BlockingGuideTrip["kind"], string> = { daily: "يومية", weekly: "متعددة الأيام", private: "خاصة" };

// Shown under the refusal message: a link per trip, and one link to all of them with their full details
function BlockingTripsLinks({
  trips,
  heading,
  openLabel,
  onOpenTrip,
  onShowAll,
}: {
  trips: BlockingGuideTrip[];
  heading: string;
  openLabel: string;
  onOpenTrip: (trip: BlockingGuideTrip) => void;
  onShowAll: (trips: BlockingGuideTrip[]) => void;
}) {
  if (trips.length === 0) return null;
  return (
    <div className="space-y-1.5 pt-1 border-t border-red-200/70">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-black text-red-800">{heading}</div>
        <button
          type="button"
          onClick={() => onShowAll(trips)}
          className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-700 text-white text-[11px] font-black transition cursor-pointer"
        >
          عرض كل الرحلات المسندة بتفاصيلها ({trips.length}) ←
        </button>
      </div>
      {trips.map((bt) => (
        <div
          key={`${bt.kind}-${bt.id}`}
          className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-red-200/80"
        >
          <div className="min-w-0">
            <div className="font-black text-slate-900 text-xs truncate">
              {bt.title}{" "}
              <span className="inline-block px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                {TRIP_KIND_LABEL[bt.kind]}
              </span>
            </div>
            <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
              {bt.schedule} · الحالة: {bt.status}
              {bt.vehicle_plate ? ` · المركبة: ${bt.vehicle_plate}` : ""}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenTrip(bt)}
            className="px-3 py-1.5 rounded-lg bg-[#00736F] hover:bg-teal-900 text-white text-[11px] font-black transition cursor-pointer shrink-0"
          >
            {openLabel}
          </button>
        </div>
      ))}
    </div>
  );
}

// One labelled value in a trip's details
function TripFact({ label, value }: { label: string; value?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-bold text-muted-foreground">{label}</div>
      <div className="text-xs font-black text-foreground break-words">{value || "—"}</div>
    </div>
  );
}

/**
 * The trips section focused on one guide's or one company's upcoming trips: every trip with its guide, vehicle, driver,
 * company, dates and bookings. A trip is marked as reassigned as soon as its guide (or its vehicle) is no longer the
 * one being suspended, read live from the trip lists, so the admin sees what is left before suspending again.
 */
function AssignedTripsPanel({
  focus,
  dailyTrips,
  weeklyTrips,
  privateTrips,
  guides,
  vehicles,
  drivers,
  companies,
  onOpenTrip,
  onBack,
  onShowAll,
}: {
  focus: TripsFocus;
  dailyTrips: DailyTrip[];
  weeklyTrips: WeeklyTrip[];
  privateTrips: PrivateTripRequest[];
  guides: Guide[];
  vehicles: Vehicle[];
  drivers: Driver[];
  companies: Company[];
  onOpenTrip: (trip: BlockingGuideTrip) => void;
  onBack: () => void;
  onShowAll: () => void;
}) {
  const companyPlates = new Set(
    focus.kind === "company"
      ? vehicles.filter((v) => (v.contract_number || v.company_id) === focus.id).map((v) => v.plate_number)
      : [],
  );

  const details = focus.trips.map((bt) => {
    const daily = bt.kind === "daily" ? dailyTrips.find((t) => (t.daily_trip_id || t.id) === bt.id) : undefined;
    const weekly = bt.kind === "weekly" ? weeklyTrips.find((t) => (t.weekly_trip_id || t.id) === bt.id) : undefined;
    const priv = bt.kind === "private" ? privateTrips.find((t) => t.private_trip_id === bt.id) : undefined;
    const trip = daily || weekly;
    const guideLicense = trip
      ? trip.guide_license || trip.guide_license_number
      : priv?.guide_license_number || priv?.assigned_guide_license;
    const plate = trip
      ? trip.vehicle_plate || trip.vehicle_plates?.[0]
      : priv?.vehicle_plate || priv?.assigned_vehicle_plate || bt.vehicle_plate;
    const guide = guides.find((g) => g.license_number === guideLicense);
    const vehicle = vehicles.find((v) => v.plate_number === plate);
    const driver = drivers.find((d) => d.assigned_vehicle_plate && d.assigned_vehicle_plate === plate);
    const company = companies.find((c) => c.contract_number === (vehicle?.contract_number || vehicle?.company_id));
    const cancelled = trip ? trip.is_active === false : /ملغ|مرفوضة/.test(priv?.status_order || "");
    const reassigned =
      cancelled ||
      (focus.kind === "guide" ? !!guideLicense && guideLicense !== focus.id : !!plate && !companyPlates.has(plate));
    return { bt, daily, weekly, priv, guideLicense, plate, guide, vehicle, driver, company, cancelled, reassigned };
  });
  const remaining = details.filter((d) => !d.reassigned).length;
  const what = focus.kind === "guide" ? "المرشد" : "المركبة";

  return (
    <div className="space-y-5 text-right">
      <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50/80 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="font-black text-sm text-amber-950">
            {focus.kind === "guide" ? `الرحلات المسندة للمرشد (${focus.name})` : `الرحلات المسندة لمركبات شركة (${focus.name})`}
          </div>
          <div className="text-xs font-semibold text-amber-900 mt-1">
            {remaining > 0
              ? `غيّر ${what} في ${remaining === 1 ? "الرحلة المتبقية" : `الرحلات المتبقية (${remaining})`}، ثم ارجع لإكمال ${focus.kind === "guide" ? "تقييد المرشد" : "إيقاف الشركة"}.`
              : `تم استبدال ${what} في كل الرحلات، ويمكنك الآن ${focus.kind === "guide" ? "تقييد المرشد" : "إيقاف الشركة"}.`}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onBack}
            className={`px-3.5 py-2 rounded-xl text-xs font-black transition cursor-pointer ${remaining === 0 ? "bg-[#00736F] hover:bg-teal-900 text-white" : "bg-white border border-amber-300 text-amber-900 hover:bg-amber-100"}`}
          >
            {focus.kind === "guide" ? "العودة إلى المرشد" : "العودة إلى الشركة"} ←
          </button>
          <button
            type="button"
            onClick={onShowAll}
            className="px-3.5 py-2 rounded-xl bg-white border border-border text-xs font-black text-foreground hover:bg-muted/40 transition cursor-pointer"
          >
            عرض جميع الرحلات
          </button>
        </div>
      </div>

      {details.map(({ bt, daily, weekly, priv, guideLicense, plate, guide, vehicle, driver, company, cancelled, reassigned }) => {
        const trip = daily || weekly;
        const photo = trip?.photo;
        return (
          <div
            key={`${bt.kind}-${bt.id}`}
            className={`p-4 rounded-2xl border bg-white space-y-3 ${reassigned ? "border-emerald-200" : "border-red-200"}`}
          >
            <div className="flex flex-wrap items-start gap-3">
              {photo && <img src={photo} alt={bt.title} className="w-24 h-20 rounded-xl object-cover border flex-shrink-0" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-black text-foreground text-sm">{trip?.title || bt.title}</h4>
                  <Badge tone="muted">{TRIP_KIND_LABEL[bt.kind]}</Badge>
                  {cancelled ? (
                    <Badge tone="muted">ملغاة</Badge>
                  ) : reassigned ? (
                    <Badge tone="green">✓ تم استبدال {what}</Badge>
                  ) : (
                    <Badge tone="red">بانتظار استبدال {what}</Badge>
                  )}
                </div>
                <div className="text-[11px] font-semibold text-muted-foreground mt-1">
                  {bt.id} · {bt.schedule} · الحالة: {trip?.guide_approval_status || priv?.status_order || bt.status}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenTrip(bt)}
                className="px-3.5 py-2 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white text-xs font-black transition cursor-pointer shrink-0"
              >
                {bt.kind === "private" ? "فتح الرحلة الخاصة" : `تعديل الرحلة وتغيير ${what}`} ←
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-muted/20 border border-border">
              <TripFact
                label="المواعيد"
                value={
                  weekly
                    ? `${weekly.start_date || "—"} ← ${weekly.end_date || "—"}`
                    : daily
                      ? `أيام الانطلاق: ${Array.isArray(daily.recurring_days) ? daily.recurring_days.join(" و ") : daily.recurring_days || "—"}`
                      : priv
                        ? `${priv.preferred_start_date} (${priv.duration_days} أيام)`
                        : bt.schedule
                }
              />
              <TripFact label="الانطلاق والوجهة" value={[trip?.departure_city || priv?.departure_city, trip?.destination].filter(Boolean).join(" ← ")} />
              <TripFact
                label={priv ? "السائح والمرافقون" : "الحجوزات والمقاعد"}
                value={
                  priv
                    ? `${priv.customer_name || priv.tourist_id || "—"} · ${priv.number_of_companions} مرافق`
                    : daily
                      ? `${daily.bookings_count} حجز · ${daily.max_capacity} مقعداً لكل موعد انطلاق`
                      : trip
                        ? `${trip.bookings_count} حجز · ${trip.available_seats ?? trip.max_capacity} متاح من ${trip.max_capacity}`
                        : undefined
                }
              />
              <TripFact
                label="السعر"
                value={daily ? `${daily.price_per_seat} د.ل للمقعد` : weekly ? `${weekly.seat_per_price} د.ل للمقعد` : priv?.quoted_price ? `${priv.quoted_price} د.ل` : undefined}
              />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className={`p-3 rounded-xl border space-y-2 ${focus.kind === "guide" && !reassigned ? "border-red-200 bg-red-50/50" : "border-border"}`}>
                <div className="text-[11px] font-black text-primary"><AppIcon name="compass" /> المرشد</div>
                <TripFact label="الاسم" value={guide?.full_name || priv?.guide_name} />
                <TripFact label="رقم الترخيص" value={guideLicense} />
                <TripFact label="الهاتف" value={guide?.phone_number || priv?.guide_phone} />
              </div>
              <div className={`p-3 rounded-xl border space-y-2 ${focus.kind === "company" && !reassigned ? "border-red-200 bg-red-50/50" : "border-border"}`}>
                <div className="text-[11px] font-black text-primary"><AppIcon name="bus" /> المركبة</div>
                <TripFact label="رقم اللوحة" value={plate} />
                <TripFact label="النوع والسعة" value={vehicle ? `${vehicle.vehicle_type} · ${vehicle.capacity || vehicle.seating_capacity || "—"} مقعد` : priv?.vehicle_model} />
                <TripFact label="الحالة" value={vehicle?.status || vehicle?.vehicle_status || priv?.vehicle_status} />
              </div>
              <div className="p-3 rounded-xl border border-border space-y-2">
                <div className="text-[11px] font-black text-primary"><AppIcon name="id" /> السائق</div>
                <TripFact label="الاسم" value={driver?.full_name} />
                <TripFact label="الهاتف" value={driver?.phone_number} />
                <TripFact label="الرخصة سارية حتى" value={driver?.license_date_valid} />
              </div>
              <div className="p-3 rounded-xl border border-border space-y-2">
                <div className="text-[11px] font-black text-primary"><AppIcon name="building2" /> شركة النقل</div>
                <TripFact label="الاسم" value={company?.company_name || company?.name || vehicle?.company_name || priv?.transport_company_name} />
                <TripFact label="رقم العقد" value={company?.contract_number || vehicle?.contract_number} />
                <TripFact label="الهاتف" value={company?.phone_number || company?.phone || priv?.transport_company_phone} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function GuideVerificationModal({
  guide,
  onClose,
  onVerify,
  onOpenBlockingTrip,
  onShowBlockingTrips,
}: {
  guide: Guide;
  onClose: () => void;
  onVerify: (lic: string, status: "موثق" | "مرفوض" | "موقوف") => Promise<{ message: string; blockingTrips?: BlockingGuideTrip[] } | null>;
  onOpenBlockingTrip: (trip: BlockingGuideTrip) => void;
  onShowBlockingTrips: (trips: BlockingGuideTrip[]) => void;
}) {
  const [busy, setBusy] = useState<"موثق" | "مرفوض" | "موقوف" | null>(null);
  const [problem, setProblem] = useState<{ message: string; blockingTrips?: BlockingGuideTrip[] } | null>(null);
  const act = async (status: "موثق" | "مرفوض" | "موقوف") => {
    if (busy) return;
    setBusy(status);
    setProblem(null);
    const err = await onVerify(guide.license_number, status);
    setBusy(null);
    if (err) setProblem(err);
  };
  const working = (status: "موثق" | "مرفوض" | "موقوف", label: string, doing: string) => (busy === status ? `${doing}` : label);
  // Lists carry only a marker for the licence document (the file is several MB): the real file is loaded here
  const [certFile, setCertFile] = useState<string | undefined>(
    guide.digital_certificate_file === "[db_stored]" ? undefined : guide.digital_certificate_file,
  );
  const [certLoading, setCertLoading] = useState(guide.digital_certificate_file === "[db_stored]");
  useEffect(() => {
    if (guide.digital_certificate_file !== "[db_stored]") return;
    let alive = true;
    laravelRequest<{ file: string | null }>("GET", `/guides/${encodeURIComponent(guide.license_number)}/certificate`, undefined, 30000)
      .then((r) => { if (alive) setCertFile(r.ok ? r.data?.file || undefined : undefined); })
      .finally(() => { if (alive) setCertLoading(false); });
    return () => { alive = false; };
  }, [guide.license_number, guide.digital_certificate_file]);
  const isImage =
    certFile?.startsWith("data:image/") ||
    /\.(jpg|jpeg|png|webp|gif|svg)$/i.test(certFile || "");
  const isPdf =
    certFile?.startsWith("data:application/pdf") ||
    /\.pdf$/i.test(certFile || "");

  const handleOpenInNewTab = () => {
    if (!certFile) return;
    try {
      if (certFile.startsWith("data:")) {
        const parts = certFile.split(",");
        const mime = parts[0].match(/:(.*?);/)?.[1] || (isPdf ? "application/pdf" : "image/jpeg");
        const byteCharacters = atob(parts[1]);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        const blob = new Blob([byteArray], { type: mime });
        const blobUrl = URL.createObjectURL(blob);
        window.open(blobUrl, "_blank");
      } else {
        window.open(certFile, "_blank");
      }
    } catch {
      window.open(certFile, "_blank");
    }
  };

  return (
    <ModalShell
      title={`فحص ومراجعة وثائق المرشد: ${guide.full_name}`}
      onClose={onClose}
      maxWidth="max-w-2xl sm:max-w-3xl"
    >
      <div className="space-y-4 text-right">
        {/* Guide summary */}
        <div className="rounded-2xl border border-border bg-white overflow-hidden">
          <div className="p-4 bg-gradient-to-l from-slate-50 to-white flex flex-wrap items-center gap-3 border-b border-border/70">
            {guide.avatar ? (
              <img
                src={guide.avatar}
                alt={guide.full_name}
                className="w-14 h-14 rounded-2xl object-cover border border-slate-200 shadow-2xs"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
            ) : (
              <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-black text-xl">
                {guide.full_name ? guide.full_name.charAt(0) : "م"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="font-black text-[#0F172A] text-base truncate">{guide.full_name}</div>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                <span className="font-mono text-[11px] font-black text-[#00736F] bg-teal-50 border border-teal-200 px-2 py-0.5 rounded-lg">
                  <AppIcon name="id" /> {guide.license_number}
                </span>
                <Badge tone={guide.verification_status === "موثق" ? "green" : guide.verification_status === "مرفوض" ? "red" : "sun"}>
                  {guide.verification_status || "بانتظار التوثيق"}
                </Badge>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                { label: "الهاتف", value: guide.phone_number },
                { label: "البريد الإلكتروني", value: guide.email },
                { label: "سنوات الخبرة", value: guide.years_of_experience ? `${guide.years_of_experience} سنوات` : null },
                { label: "السعر اليومي", value: (guide.daily_rate || guide.price_per_day) ? `${guide.daily_rate || guide.price_per_day} د.ل` : null },
                { label: "حالة التوافر", value: guide.availability_status || "متاح" },
              ].map((row) => (
                <div key={row.label} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100 min-w-0">
                  <div className="text-[11px] font-bold text-muted-foreground">{row.label}</div>
                  <div className="text-[13px] font-black text-[#0F172A] mt-0.5 truncate" title={row.value || ""}>{row.value || "—"}</div>
                </div>
              ))}
              {(() => {
                const expired = !!guide.license_expiry_date && guide.license_expiry_date <= new Date().toLocaleDateString("en-CA");
                return (
                  <div className={`p-2.5 rounded-xl border min-w-0 ${!guide.license_expiry_date ? "bg-amber-50 border-amber-200" : expired ? "bg-red-50 border-red-200" : "bg-slate-50 border-slate-100"}`}>
                    <div className="text-[11px] font-bold text-muted-foreground"><AppIcon name="calendar" /> انتهاء الترخيص</div>
                    <div className={`text-[13px] font-black mt-0.5 ${!guide.license_expiry_date ? "text-amber-700" : expired ? "text-red-700" : "text-[#0F172A]"}`}>
                      {guide.license_expiry_date ? `${guide.license_expiry_date}${expired ? " (منتهٍ)" : ""}` : "غير مسجل"}
                    </div>
                  </div>
                );
              })()}
            </div>

            <div>
              <div className="text-[11px] font-black text-slate-500 mb-1.5"><AppIcon name="landmark" /> المعالم المعتمدة لخبرته</div>
              <div className="flex flex-wrap gap-1.5">
                {guide.places && guide.places.length > 0 ? (
                  guide.places.map((p: any) => (
                    <span key={p.place_id || p.id} className="text-[11px] font-bold text-[#B45309] bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                      {p.place_name || p.name}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground">لم يتم تحديد معالم</span>
                )}
              </div>
            </div>

            <div>
              <div className="text-[11px] font-black text-slate-500 mb-1.5"><AppIcon name="calendar" /> أيام العمل</div>
              <div className="flex flex-wrap gap-1.5">
                {Array.isArray(guide.working_days) && guide.working_days.length > 0 ? (
                  guide.working_days.map((day: string, idx: number) => (
                    <span key={idx} className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                      {day}
                    </span>
                  ))
                ) : (
                  <span className="text-muted-foreground">طوال أيام الأسبوع</span>
                )}
              </div>
            </div>

            {guide.bio && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 leading-relaxed text-slate-700">
                <div className="text-[11px] font-black text-slate-500 mb-1"><AppIcon name="pen" /> نبذة عن المرشد</div>
                {guide.bio}
              </div>
            )}
          </div>
        </div>

        {/* Uploaded licence document: a small row; the file opens full size on demand */}
        {certLoading ? (
          <div className="p-3 rounded-2xl border border-border bg-white flex items-center gap-3 text-xs font-bold text-muted-foreground">
            <span className="w-12 h-12 rounded-xl bg-muted animate-pulse" /> جارٍ تحميل وثيقة الترخيص
          </div>
        ) : certFile ? (
          <div className="p-3 rounded-2xl border border-border bg-white flex items-center gap-3">
            {isImage ? (
              <img src={certFile} alt="" className="w-12 h-12 rounded-xl object-cover border border-slate-200" />
            ) : (
              <span className="w-12 h-12 rounded-xl bg-red-50 border border-red-100 text-red-600 flex items-center justify-center text-[11px] font-black">
                {isPdf ? "PDF" : <AppIcon name="clip" />}
              </span>
            )}
            <div className="flex-1 min-w-0">
              <div className="font-black text-sm text-[#0F172A]">وثيقة الترخيص المرفوعة</div>
              <div className="text-[11px] text-muted-foreground font-semibold">{isPdf ? "ملف PDF" : isImage ? "صورة" : "مستند مرفق"}</div>
            </div>
            <button
              type="button"
              onClick={handleOpenInNewTab}
              className="px-3.5 py-2 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white font-black text-xs transition cursor-pointer flex items-center gap-1.5"
            >
              <AppIcon name="search" /> تكبير وعرض
            </button>
          </div>
        ) : (
          <div className="p-3 rounded-2xl border-2 border-dashed border-amber-300 bg-amber-50/60 text-xs font-bold text-amber-900">
            <AppIcon name="alert" /> لم يرفع هذا المرشد وثيقة الترخيص (سجل برقم الرخصة {guide.license_number} فقط)
          </div>
        )}

        {problem && (
          <div role="alert" className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-900 text-xs space-y-2.5">
            <div className="font-bold leading-relaxed flex items-start gap-2">
              <span aria-hidden="true"><AppIcon name="alert" /></span>
              <span>{problem.message}</span>
            </div>
            <BlockingTripsLinks
              trips={problem.blockingTrips || []}
              heading="الرحلات المسندة لهذا المرشد (اضغط لفتح الرحلة وتغيير المرشد):"
              openLabel="فتح الرحلة وتغيير المرشد ←"
              onOpenTrip={onOpenBlockingTrip}
              onShowAll={onShowBlockingTrips}
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2.5 justify-end pt-2 border-t border-border">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-10 border border-border bg-white text-muted-foreground hover:bg-muted rounded-xl font-bold text-xs transition cursor-pointer"
          >
            إلغاء وإغلاق
          </button>
          {/* An approved guide can only be restricted; a restricted one reactivated; a new request accepted or rejected */}
          {guide.verification_status === "موثق" ? (
            <button
              type="button"
              disabled={!!busy}
              onClick={() => act("موقوف")}
              className="px-5 h-10 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-black text-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {working("موقوف", "تقييد حساب المرشد", "جارٍ التقييد...")}
            </button>
          ) : guide.verification_status === "موقوف" ? (
            <button
              type="button"
              disabled={!!busy}
              onClick={() => act("موثق")}
              className="px-6 h-10 bg-gradient-sea text-white hover:opacity-95 rounded-xl font-black text-xs shadow-glow transition cursor-pointer disabled:opacity-60 disabled:cursor-wait"
            >
              {working("موثق", "إعادة تفعيل الحساب", "جارٍ التفعيل...")}
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => act("مرفوض")}
                className="px-5 h-10 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl font-black text-xs transition cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                {working("مرفوض", "رفض الطلب", "جارٍ الرفض...")}
              </button>
              <button
                type="button"
                disabled={!!busy}
                onClick={() => act("موثق")}
                className="px-6 h-10 bg-gradient-sea text-white hover:opacity-95 rounded-xl font-black text-xs shadow-glow transition cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                {working("موثق", "قبول واعتماد المرشد", "جارٍ الاعتماد...")}
              </button>
            </>
          )}
        </div>
      </div>
    </ModalShell>
  );
}

/* =========================================================================
   TRIP COMPONENTS: ITINERARY, VEHICLE FLEET & RESTAURANT SELECTORS
   ========================================================================= */

interface ItineraryStepItem {
  time: string;
  title: string;
  desc: string;
}

const DEFAULT_DAILY_ITINERARY_STEPS: ItineraryStepItem[] = [];

function TripItineraryTimelineEditor({
  steps,
  onChange,
  selectedRestaurant,
  mode = "time",
  dayCount = 0,
}: {
  steps: ItineraryStepItem[];
  onChange: (steps: ItineraryStepItem[]) => void;
  selectedRestaurant?: Restaurant | null;
  mode?: "time" | "days";
  // Multi-day trips: number of days between start and end date; the stations follow it (one per day)
  dayCount?: number;
}) {
  const [isEditing, setIsEditing] = useState(false);
  // A weekly trip of more than 60 days is a date still being typed or a typo, so no stations are built for it
  const fixedDays = mode === "days" && dayCount > 0 && dayCount <= 60;

  // One station per trip day: extra days are added, days past the end date are dropped
  useEffect(() => {
    if (!fixedDays || steps.length === dayCount) return;
    const next = Array.from({ length: dayCount }, (_, i) =>
      steps[i] ? { ...steps[i], time: `اليوم ${i + 1}` } : {
        title: `محطة اليوم ${i + 1}`,
        time: `اليوم ${i + 1}`,
        desc: "",
      });
    onChange(next);
  }, [fixedDays, dayCount, steps, onChange]);

  const handleStepChange = (index: number, field: keyof ItineraryStepItem, val: string) => {
    const next = [...steps];
    next[index] = { ...next[index], [field]: val };
    onChange(next);
  };

  const handleAddStep = () => {
    const nextNum = steps.length + 1;
    const newStep: ItineraryStepItem = {
      title: mode === "days" ? `محطة اليوم ${nextNum} - وجهة استكشاف جديدة` : `المحطة ${nextNum} - وجهة استكشاف جديدة`,
      time: mode === "days" ? `اليوم ${nextNum}` : "09:00 ص",
      desc: mode === "days" ? `تفاصيل ومسار اليوم ${nextNum}...` : "تفاصيل وبرنامج الزيارة لهذه المحطة السياحية...",
    };
    onChange([...steps, newStep]);
    setIsEditing(true);
  };

  const handleDeleteStep = (index: number) => {
    const next = steps.filter((_, idx) => idx !== index);
    onChange(next);
  };

  return (
    <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#E8E2D6] shadow-sm space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-base sm:text-lg font-black text-[#00736F] flex items-center gap-2">
            <span>{mode === "days" ? <AppIcon name="calendar" /> : <AppIcon name="timer" />}</span>
            <span>{mode === "days" ? "محطات وجدول الأيام خطوة بخطوة" : "محطات وخط سير الرحلة خطوة بخطوة"}</span>
          </h3>
          <p className="text-xs text-slate-500 font-bold mt-0.5">
            {fixedDays
              ? `محطة لكل يوم من أيام الرحلة: ${dayCount} أيام = ${dayCount} محطات (يتغير العدد تلقائياً مع تاريخي البداية والنهاية)`
              : mode === "days"
              ? "حدد تاريخ بداية ونهاية الرحلة، وتُنشأ محطة لكل يوم تلقائياً"
              : `إمكانية إضافة محطات أو حذف محطات وتعديل المواعيد والشرح بدقة (${steps.length} محطات حالية)`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {mode === "time" && (
            <button
              type="button"
              onClick={handleAddStep}
              className="px-3 py-1.5 text-xs font-black rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer flex items-center gap-1 shadow-xs"
            >
              <span><AppIcon name="plus" /></span>
              <span>إضافة محطة</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsEditing(!isEditing)}
            className={`px-3 py-1.5 text-xs font-black rounded-xl border transition cursor-pointer flex items-center gap-1.5 ${
              isEditing ? "bg-teal-600 text-white border-teal-700" : "bg-white text-[#00736F] border-teal-200 hover:bg-teal-50"
            }`}
          >
            <span>{isEditing ? "✓ تم التعديل" : "تخصيص وتعديل المحطات"}</span>
          </button>
        </div>
      </div>

      {/* Steps List */}
      {steps.length === 0 ? (
        <div className="text-center py-7 px-4 bg-amber-50/70 border-2 border-dashed border-amber-300 rounded-2xl space-y-2">
          <span className="text-3xl block"><AppIcon name="pin" /></span>
          <p className="text-sm font-black text-amber-900">
            النموذج فارغ: لم تتم إضافة أي محطات لخط سير الرحلة بعد
          </p>
          <p className="text-xs text-amber-700 font-bold">
            يرجى النقر على زر &quot;{mode === "days" ? "إضافة محطة يوم" : "إضافة محطة"}&quot; أعلاه لإدخال محطات المسار وتفاصيلها.
          </p>
        </div>
      ) : (
      <div className="space-y-3.5 relative before:absolute before:inset-0 before:left-auto before:right-3.5 before:w-0.5 before:bg-[#E8E2D6] pt-1">
        {steps.map((step, idx) => {
          const isLunchStep = idx === 2;
          const displayDesc = isLunchStep && selectedRestaurant
            ? `تناول وجبة غداء ليبية تقليدية كاملة في (${selectedRestaurant.name} - ${selectedRestaurant.type || 'مطعم معتمد'}) بمدينة ${selectedRestaurant.city || 'طرابلس'} مشمول بالرحلة.`
            : step.desc;

          return (
            <div key={idx} className="relative flex items-start gap-3.5 pr-8">
              <div className="absolute right-1 top-2 w-5 h-5 rounded-full bg-[#00736F] text-white flex items-center justify-center text-[11px] font-black shadow-xs ring-4 ring-white">
                {idx + 1}
              </div>

              <div className="bg-[#FAF7F2] p-3.5 rounded-2xl border border-[#E8E2D6] flex-1">
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-black text-slate-700">{mode === "days" ? `اليوم ${idx + 1}` : `المحطة رقم ${idx + 1}`}</span>
                      {mode === "time" && <button
                        type="button"
                        onClick={() => handleDeleteStep(idx)}
                        className="px-2 py-0.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 text-[11px] font-black transition cursor-pointer flex items-center gap-1"
                        title="حذف هذه المحطة من خط السير"
                      >
                        <span><AppIcon name="trash" /></span>
                        <span>حذف المحطة</span>
                      </button>}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="col-span-2">
                        <label className="text-[11px] font-bold text-slate-500 block mb-0.5">
                          {mode === "days" ? `عنوان محطة اليوم ${idx + 1}` : `عنوان المحطة ${idx + 1}`}
                        </label>
                        <input
                          type="text"
                          value={step.title}
                          onChange={(e) => handleStepChange(idx, "title", e.target.value)}
                          placeholder={mode === "days" ? `مثال: استكشاف الآثار والمبيت` : "عنوان المحطة..."}
                          className="w-full h-8 px-2.5 rounded-lg border border-slate-300 text-xs font-bold text-right bg-white"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-slate-500 block mb-0.5">
                          {mode === "days" ? "اليوم" : "التوقيت"}
                        </label>
                        <input
                          type="text"
                          value={step.time}
                          onChange={(e) => handleStepChange(idx, "time", e.target.value)}
                          className="w-full h-8 px-2 rounded-lg border border-slate-300 text-xs font-bold text-right bg-white"
                          placeholder={mode === "days" ? `اليوم ${idx + 1}` : "09:00 ص"}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 block mb-0.5">شرح وتفاصيل المحطة</label>
                      <textarea
                        value={step.desc}
                        onChange={(e) => handleStepChange(idx, "desc", e.target.value)}
                        rows={2}
                        className="w-full p-2 rounded-lg border border-slate-300 text-xs text-right bg-white"
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-xs sm:text-sm text-[#0F172A]">{step.title}</h4>
                        {mode === "time" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteStep(idx)}
                            className="text-red-400 hover:text-red-600 text-xs px-1"
                            title="حذف المحطة"
                          >
                            ✕
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] font-black text-[#00736F] bg-white px-2 py-0.5 rounded-md border border-teal-100 shadow-xs">
                        {step.time}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 font-medium leading-relaxed">
                      {displayDesc}
                    </p>
                    {isLunchStep && selectedRestaurant && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-100/70 border border-amber-300 text-amber-900 rounded-lg text-[11px] font-black">
                        <span><AppIcon name="food" /> المطعم المعتمد:</span>
                        <span>{selectedRestaurant.name} ({selectedRestaurant.city})</span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
}

function TripVehicleAndDriverSelector({
  vehicles,
  drivers,
  busCapacity,
  onCapacityChange,
  selectedPlate,
  onSelectPlate,
  departureCity,
  startDate,
  endDate,
  existingTrips,
  currentTripId,
  tripDays,
}: {
  vehicles: Vehicle[];
  drivers: Driver[];
  busCapacity: 15 | 25 | 50;
  onCapacityChange: (cap: 15 | 25 | 50) => void;
  selectedPlate: string;
  onSelectPlate: (plate: string) => void;
  departureCity?: string;
  startDate?: string;
  endDate?: string;
  existingTrips?: {
    dailyTrips?: any[];
    weeklyTrips?: any[];
  };
  currentTripId?: string;
  /** A daily trip's weekdays (the vehicle is then checked against those days, not dates) */
  tripDays?: string[];
}) {
  // The same checks as the server: the vehicle's state, its company (suspended, contract ending before the trip),
  // and every other trip on the same days. A daily trip occupies its weekdays, a weekly trip its dates.
  const vehicleAvailability = useMemo(() => {
    const map = new Map<string, { isAvailable: boolean; reason?: string; warning?: string }>();
    const today = new Date().toLocaleDateString("en-CA");
    const daily = Array.isArray(tripDays);
    const days = daily ? dayCodesOf(tripDays) : startDate && endDate ? weekdayCodesBetween(startDate, endDate) : [];
    const lastDay = !daily && endDate && endDate > today ? endDate : today;
    const live = (t: any) => t.is_active !== false && t.guide_approval_status !== "اعتذر المرشد";
    const isCurrent = (t: any) => !!currentTripId && [t.daily_trip_id, t.weekly_trip_id, t.id].includes(currentTripId);

    vehicles.forEach((v) => {
      const status = String(v.vehicle_status || v.status || "");
      const no = (reason: string) => map.set(v.plate_number, { isAvailable: false, reason });
      if (["صيانة", "خارج الخدمة", "معطلة"].includes(status)) return no(`حالتها «${status}»`);
      if ((v as any).company_status === "موقوفة") return no(`شركة النقل (${v.company_name}) موقوفة`);
      const contractEnd = (v as any).company_contract_end as string | undefined;
      if (contractEnd && contractEnd < lastDay) return no(`عقد الشركة ينتهي ${contractEnd} قبل انتهاء الرحلة`);

      // weekly trips: same dates (weekly trip being made) or same weekdays (daily trip being made)
      const weekly = (existingTrips?.weeklyTrips || []).find((wt: any) => {
        if (isCurrent(wt) || !live(wt) || wt.vehicle_plate !== v.plate_number || !wt.start_date || !wt.end_date) return false;
        const ws = String(wt.start_date).slice(0, 10);
        const we = String(wt.end_date).slice(0, 10);
        if (we < today) return false;
        if (daily) return weekdayCodesBetween(ws, we).some((d) => days.includes(d));
        return !!startDate && !(we < startDate.slice(0, 10) || ws > (endDate || startDate).slice(0, 10));
      });
      if (weekly) return no(`مسندة لرحلة متعددة الأيام (${weekly.trip_title || weekly.title}) ${String(weekly.start_date).slice(0, 10)} → ${String(weekly.end_date).slice(0, 10)}`);

      // daily trips: any shared weekday
      if (days.length > 0) {
        const busy = (existingTrips?.dailyTrips || []).find((dt: any) =>
          !isCurrent(dt) && live(dt) && dt.vehicle_plate === v.plate_number &&
          (dayCodesOf(dt.recurring_days).length === 0 || dayCodesOf(dt.recurring_days).some((d) => days.includes(d))));
        if (busy) {
          const shared = dayCodesOf(busy.recurring_days).filter((d) => days.includes(d)).map((d) => codeToArabicMap[d] || d);
          return no(`مسندة لرحلة يومية (${busy.trip_title || busy.title})${shared.length ? " يوم " + shared.join(" و") : ""}`);
        }
      }

      // the driver only warns (the server lets the admin go on)
      const d = drivers.find((x) => x.assigned_vehicle_plate === v.plate_number);
      const licence = (d as any)?.license_date_valid ? String((d as any).license_date_valid).slice(0, 10) : "";
      const warning = !d ? "لا يوجد سائق مخصص لها بعد"
        : d.account_status === "موقوف" ? `حساب السائق (${d.full_name}) موقوف`
        : d.operational_status === "إجازة" ? `السائق (${d.full_name}) في إجازة`
        : licence && licence < lastDay ? `رخصة السائق تنتهي ${licence}`
        : undefined;
      map.set(v.plate_number, { isAvailable: true, warning });
    });

    return map;
  }, [vehicles, drivers, existingTrips, startDate, endDate, currentTripId, tripDays]);

  const matchingVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      // 1. Filter by departure city if provided (e.g. طرابلس vs بنغازي)
      if (departureCity) {
        const vCity = String(v.city || (v as any).company_city || (v as any).location || "").trim();
        if (vCity && !departureCity.includes(vCity) && !vCity.includes(departureCity)) {
          return false;
        }
      }

      // 2. Filter by capacity
      const cap = Number(v.seating_capacity || (v as any).capacity || 0);
      if (busCapacity === 15) return cap <= 18;
      if (busCapacity === 25) return cap > 18 && cap <= 32;
      if (busCapacity === 50) return cap > 32;
      return false;
    });
  }, [vehicles, busCapacity, departureCity]);

  // Show vacant/available vehicles first
  const vacantVehicles = useMemo(() => {
    return matchingVehicles.filter((v) => {
      const info = vehicleAvailability.get(v.plate_number);
      return info?.isAvailable || v.plate_number === selectedPlate;
    });
  }, [matchingVehicles, vehicleAvailability, selectedPlate]);

  const unavailableVehicles = useMemo(() => {
    return matchingVehicles.filter((v) => {
      const info = vehicleAvailability.get(v.plate_number);
      return !info?.isAvailable && v.plate_number !== selectedPlate;
    });
  }, [matchingVehicles, vehicleAvailability, selectedPlate]);

  const [showUnavailable, setShowUnavailable] = useState(false);

  return (
    <div className="p-4 bg-emerald-50/70 rounded-2xl border border-emerald-200 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-black text-emerald-950 text-sm flex items-center gap-1.5">
          <span><AppIcon name="bus" /></span>
          <span>تحديد سعة الحافلة وفلترة المركبات الشاغرة فقط</span>
        </div>
        <div className="flex items-center gap-2">
          {startDate && (
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 text-[11px] font-black border border-teal-200">
              <AppIcon name="calendar" /> تاريخ الانطلاق: {startDate}
            </span>
          )}
          <span className="px-3 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-xs font-black">
            السعة المختارة: {busCapacity} راكب
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => onCapacityChange(15)}
          className={`p-3 rounded-2xl border-2 cursor-pointer transition text-right flex items-center gap-2.5 ${
            busCapacity === 15
              ? "bg-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20"
              : "bg-white/60 border-slate-200 hover:border-emerald-300"
          }`}
        >
          <div className="text-2xl"><AppIcon name="bus" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-black text-xs text-slate-900">15 راكب</div>
            <div className="text-[11px] text-slate-500 font-bold truncate">فان سياحي مجهز (تويوتا/مرسيدس)</div>
          </div>
          {busCapacity === 15 && <span className="text-emerald-600 text-sm font-black">✓</span>}
        </button>

        <button
          type="button"
          onClick={() => onCapacityChange(25)}
          className={`p-3 rounded-2xl border-2 cursor-pointer transition text-right flex items-center gap-2.5 ${
            busCapacity === 25
              ? "bg-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20"
              : "bg-white/60 border-slate-200 hover:border-emerald-300"
          }`}
        >
          <div className="text-2xl"><AppIcon name="bus" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-black text-xs text-slate-900">25 راكب</div>
            <div className="text-[11px] text-slate-500 font-bold truncate">ميني باص سياحي (كوستر فاخر)</div>
          </div>
          {busCapacity === 25 && <span className="text-emerald-600 text-sm font-black">✓</span>}
        </button>

        <button
          type="button"
          onClick={() => onCapacityChange(50)}
          className={`p-3 rounded-2xl border-2 cursor-pointer transition text-right flex items-center gap-2.5 ${
            busCapacity === 50
              ? "bg-white border-emerald-600 shadow-md ring-2 ring-emerald-500/20"
              : "bg-white/60 border-slate-200 hover:border-emerald-300"
          }`}
        >
          <div className="text-2xl"><AppIcon name="bus" /></div>
          <div className="min-w-0 flex-1">
            <div className="font-black text-xs text-slate-900">50 راكب</div>
            <div className="text-[11px] text-slate-500 font-bold truncate">حافلة سياحية كبرى VIP</div>
          </div>
          {busCapacity === 50 && <span className="text-emerald-600 text-sm font-black">✓</span>}
        </button>
      </div>

      <div className="p-2.5 bg-teal-50/80 rounded-xl border border-teal-200 text-[11px] text-teal-900 font-bold flex items-center gap-2">
        <span><AppIcon name="lock" /></span>
        <span>
          نظام حجز الأسطول: تظهر المركبات الشاغرة فقط في موعد الانطلاق، وبمجرد اختيار الحافلة تصبح محجوزة وغير متاحة لأي رحلة أخرى طوال مدة الرحلة.
        </span>
      </div>

      <div className="space-y-2 pt-2 border-t border-emerald-100">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-slate-700 block">
            المركبات الشاغرة المتاحة للحجز بسعة {busCapacity} راكب ({vacantVehicles.length} شاغرة):
          </label>
          {unavailableVehicles.length > 0 && (
            <button
              type="button"
              onClick={() => setShowUnavailable(!showUnavailable)}
              className="text-[11px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
            >
              {showUnavailable ? "إخفاء المركبات غير الشاغرة" : `عرض المركبات المشغولة (${unavailableVehicles.length})`}
            </button>
          )}
        </div>

        {vacantVehicles.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
            {vacantVehicles.map((v) => {
              const isSelected = selectedPlate === v.plate_number;
              const assignedDriver = drivers.find((d) => d.assigned_vehicle_plate === v.plate_number);
              const cap = v.seating_capacity || (v as any).capacity || busCapacity;

              return (
                <div
                  key={v.plate_number}
                  onClick={() => onSelectPlate(v.plate_number)}
                  className={`p-3 rounded-xl border-2 cursor-pointer transition text-right flex items-start gap-2.5 ${
                    isSelected
                      ? "bg-emerald-50/90 border-emerald-600 shadow-sm ring-2 ring-emerald-500/30"
                      : "bg-white border-slate-200 hover:border-emerald-300"
                  }`}
                >
                  <div className="text-xl mt-0.5">
                    {cap > 30 ? <AppIcon name="bus" /> : cap > 18 ? <AppIcon name="bus" /> : <AppIcon name="bus" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="font-black text-xs text-slate-900 truncate">
                        {v.vehicle_type || "مركبة سياحية"}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] font-black text-emerald-800 bg-emerald-100 px-1.5 py-0.5 rounded">
                          {cap} راكب
                        </span>
                        {isSelected ? (
                          <span className="text-[11px] font-black text-white bg-emerald-700 px-1.5 py-0.5 rounded">
                            مختارة ومحجوزة ✓
                          </span>
                        ) : (
                          <span className="text-[11px] font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            شاغرة ومتاحة
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-500 font-bold">
                      لوحة: <span className="text-slate-800 font-black">{v.plate_number}</span> | {v.company_name || "شركة النقل"}
                    </div>
                    <div className="mt-1 pt-1 border-t border-slate-100 text-[11px] flex items-center justify-between">
                      <span className="text-emerald-900 font-black truncate">
                        <AppIcon name="car" /> {assignedDriver ? assignedDriver.full_name : "سائق معتمد من الشركة"}
                      </span>
                      {assignedDriver?.phone_number && (
                        <span className="text-slate-600 font-bold text-[11px] mr-1">
                          <AppIcon name="phone" /> {assignedDriver.phone_number}
                        </span>
                      )}
                    </div>
                    {vehicleAvailability.get(v.plate_number)?.warning && (
                      <div className="mt-1 text-[11px] text-amber-800 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                        <AppIcon name="alert" /> {vehicleAvailability.get(v.plate_number)?.warning}
                      </div>
                    )}
                    {isSelected && (
                      <div className="mt-1 text-[11px] text-emerald-800 font-bold bg-emerald-100/60 px-2 py-0.5 rounded">
                        <AppIcon name="lock" /> تصبح غير متاحة طوال فترة الرحلة لضمان التفرغ الكامل.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs text-center font-bold">
            <AppIcon name="alert" /> لا توجد مركبات شاغرة بسعة {busCapacity} راكب في أيام هذه الرحلة. يمكنك عرض المركبات المشغولة لمعرفة السبب.
          </div>
        )}

        {/* Unavailable Vehicles list (collapsible) */}
        {showUnavailable && unavailableVehicles.length > 0 && (
          <div className="pt-2 border-t border-slate-200 space-y-1.5">
            <span className="text-[11px] font-bold text-red-700 block">
              <AppIcon name="alert" /> مركبات مشغولة في رحلات أخرى أو في الصيانة:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 opacity-65">
              {unavailableVehicles.map((v) => {
                const info = vehicleAvailability.get(v.plate_number);
                return (
                  <div key={v.plate_number} className="p-2.5 rounded-xl border border-red-200 bg-red-50/50 text-[11px]">
                    <div className="flex justify-between font-bold text-slate-800">
                      <span>{v.vehicle_type} ({v.plate_number})</span>
                      <span className="text-red-700 font-black">غير شاغرة</span>
                    </div>
                    <div className="text-red-600 mt-0.5">{info?.reason || "مشغولة في رحلة أخرى"}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function resolveCitiesFromDestinations(destinations: string[], attractionsList: Attraction[] = []): string[] {
  const result = new Set<string>();
  destinations.forEach(dest => {
    if (!dest) return;
    const clean = dest.trim();
    if (!clean) return;
    result.add(clean);
    
    // Look up in attractions
    const matched = attractionsList.find(a => 
      (a.name && (a.name === clean || clean.includes(a.name) || a.name.includes(clean))) ||
      (a.place_name && (a.place_name === clean || clean.includes(a.place_name) || a.place_name.includes(clean)))
    );
    if (matched && matched.city) {
      result.add(matched.city.trim());
    }

    // Common Libyan landmark-to-city aliases
    if (clean.includes("لبدة")) result.add("الخمس");
    if (clean.includes("صبراتة")) result.add("صبراتة");
    if (clean.includes("أوباري") || clean.includes("قبر عون") || clean.includes("الصحراء")) {
      result.add("أوباري");
      result.add("سبها");
      result.add("فزان");
    }
    if (clean.includes("شحات") || clean.includes("قورينا") || clean.includes("أبولونيا") || clean.includes("الجبل الأخضر")) {
      result.add("شحات");
      result.add("البيضاء");
    }
    if (clean.includes("غدامس")) result.add("غدامس");
    if (clean.includes("غريان")) result.add("غريان");
    if (clean.includes("طرابلس") || clean.includes("السرايا") || clean.includes("المدينة القديمة")) result.add("طرابلس");
    if (clean.includes("بنغازي")) result.add("بنغازي");
    if (clean.includes("طبرق")) result.add("طبرق");
  });
  return Array.from(result);
}

function TripRestaurantSelector({
  restaurants,
  selectedId,
  selectedIds = [],
  targetCity,
  targetCities = [],
  attractions = [],
  onSelect,
  onToggleSelect,
}: {
  restaurants: Restaurant[];
  selectedId?: string;
  selectedIds?: string[];
  targetCity?: string;
  targetCities?: string[];
  attractions?: Attraction[];
  onSelect?: (id: string) => void;
  onToggleSelect?: (id: string) => void;
}) {
  const [categoryFilter, setCategoryFilter] = useState<"all" | "restaurant" | "cafe">("all");
  const [cityFilterOverride, setCityFilterOverride] = useState<string>("auto");

  // Effective target cities resolved to parent municipality/city names
  const effectiveTargetCities = useMemo(() => {
    const list: string[] = [];
    if (targetCity) list.push(targetCity);
    if (targetCities && targetCities.length > 0) {
      targetCities.forEach(c => { if (!list.includes(c)) list.push(c); });
    }
    return resolveCitiesFromDestinations(list, attractions);
  }, [targetCity, targetCities, attractions]);

  // Combined active selected IDs
  const activeSelectedIds = useMemo(() => {
    const set = new Set<string>();
    if (selectedId) set.add(selectedId);
    if (selectedIds && selectedIds.length > 0) {
      selectedIds.forEach(id => set.add(id));
    }
    return Array.from(set);
  }, [selectedId, selectedIds]);

  const handleToggle = (id: string) => {
    if (onToggleSelect) {
      onToggleSelect(id);
    } else if (onSelect) {
      onSelect(activeSelectedIds.includes(id) ? "" : id);
    }
  };

  // Filter restaurants by category and city
  const filteredRestaurants = useMemo(() => {
    return restaurants.filter(r => {
      // 1. Category Filter (Restaurant vs Cafe)
      if (categoryFilter === "restaurant") {
        if (r.category === "cafe" || (r.type && r.type.includes("مقهى"))) return false;
      } else if (categoryFilter === "cafe") {
        if (r.category !== "cafe" && !(r.type && (r.type.includes("مقهى") || r.type.includes("كافيه")))) return false;
      }

      // 2. City Filter
      if (cityFilterOverride === "all") return true;
      if (cityFilterOverride !== "auto" && cityFilterOverride !== "") {
        return r.city === cityFilterOverride;
      }
      if (effectiveTargetCities.length > 0) {
        return effectiveTargetCities.some(dest => 
          r.city.toLowerCase().includes(dest.toLowerCase()) || 
          dest.toLowerCase().includes(r.city.toLowerCase()) || 
          (r.address && r.address.toLowerCase().includes(dest.toLowerCase()))
        );
      }
      return true;
    });
  }, [restaurants, categoryFilter, cityFilterOverride, effectiveTargetCities]);

  return (
    <div className="p-4 bg-orange-50/70 rounded-2xl border border-orange-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-black text-orange-950 text-sm flex items-center gap-1.5">
          <span><AppIcon name="food" /></span>
          <span>مطاعم ومقاهي الرحلة (اختيار متعدد وتصفية ذكية حسب المدينة)</span>
        </div>
        <div className="flex items-center gap-2">
          {activeSelectedIds.length > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-orange-600 text-white text-[11px] font-black">
              تم تحديد ({activeSelectedIds.length}) منشأة
            </span>
          )}
          {activeSelectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (onSelect) onSelect("");
                if (onToggleSelect && selectedIds) {
                  selectedIds.forEach(id => onToggleSelect(id));
                }
              }}
              className="text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
            >
              إلغاء التحديد بالكامل
            </button>
          )}
        </div>
      </div>

      <p className="text-[11px] text-orange-900/90 font-medium">
        يمكنك تصفية المطاعم والمقاهي حسب مدينة الرحلة المختارة وتحديد أكثر من مطعم أو مقهى لبرنامج الرحلة.
      </p>

      {/* Filter Tabs: Category & City */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-orange-100">
        {/* Category Tabs */}
        <div className="flex items-center gap-1 bg-white/80 p-1 rounded-xl border border-orange-200">
          <button
            type="button"
            onClick={() => setCategoryFilter("all")}
            className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer ${
              categoryFilter === "all" ? "bg-orange-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            الكل ({restaurants.length})
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter("restaurant")}
            className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1 ${
              categoryFilter === "restaurant" ? "bg-orange-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span><AppIcon name="food" /></span>
            <span>مطاعم</span>
          </button>
          <button
            type="button"
            onClick={() => setCategoryFilter("cafe")}
            className={`px-3 py-1 rounded-lg text-xs font-black transition cursor-pointer flex items-center gap-1 ${
              categoryFilter === "cafe" ? "bg-orange-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <span><AppIcon name="coffee" /></span>
            <span>مقاهي وكافيهات</span>
          </button>
        </div>

        {/* City Filter Override */}
        <div className="flex items-center gap-1.5 text-xs font-bold text-orange-950">
          <span><AppIcon name="pin" /> تصفية المدينة:</span>
          <select
            value={cityFilterOverride}
            onChange={(e) => setCityFilterOverride(e.target.value)}
            className="h-8 px-2.5 rounded-lg border border-orange-200 bg-white text-xs font-bold text-right"
          >
            <option value="auto">تلقائي (حسب وجهة الرحلة: {effectiveTargetCities.join("، ") || "الكل"})</option>
            <option value="all">عرض كافة المدن</option>
            {["طرابلس", "بنغازي", "مصراتة", "الخمس", "غدامس", "أوباري", "سبها", "شحات", "صبراتة", "درنة", "طبرق"].map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Facilities Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
        {filteredRestaurants.length === 0 && (
          <div className="col-span-full text-center text-xs text-orange-800 py-4 font-bold bg-orange-100/60 rounded-xl space-y-1">
            <p>لا توجد منشآت مطابقة في مدينة الوجهة المحددة ({effectiveTargetCities.join("، ")}).</p>
            <button
              type="button"
              onClick={() => setCityFilterOverride("all")}
              className="text-orange-700 underline font-black text-xs hover:text-orange-950"
            >
              انقر هنا لعرض منشآت كافة المدن
            </button>
          </div>
        )}
        {filteredRestaurants.map((r) => {
          const isSelected = activeSelectedIds.includes(r.id);
          const isCafe = r.category === "cafe" || (r.type && (r.type.includes("مقهى") || r.type.includes("كافيه")));
          return (
            <div
              key={r.id}
              onClick={() => handleToggle(r.id)}
              className={`p-3 rounded-xl border-2 cursor-pointer transition flex items-start gap-3 ${
                isSelected
                  ? "bg-orange-50 border-orange-600 shadow-sm ring-2 ring-orange-500/20"
                  : "bg-white border-slate-200 hover:border-orange-300"
              }`}
            >
              <img
                src={r.facility_image_1 || (isCafe ? "/assets/cafe-libya.jpg" : "/assets/restaurant-libya.jpg")}
                alt={r.name}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 bg-slate-100"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <div className="flex items-center gap-1.5 truncate">
                    <span>{isCafe ? <AppIcon name="coffee" /> : <AppIcon name="food" />}</span>
                    <span className="font-black text-xs text-slate-900 truncate">{r.name}</span>
                  </div>
                  {isSelected ? (
                    <span className="px-1.5 py-0.5 bg-orange-600 text-white text-[11px] font-black rounded-md">مختار ✓</span>
                  ) : (
                    <span className="text-[11px] text-slate-400 font-bold">+ تحديد</span>
                  )}
                </div>
                <div className="text-[11px] text-orange-900 font-bold mb-0.5">
                  {r.type || (isCafe ? "كافيه ومقهى" : "مطعم مأكولات")} · <span className="text-orange-700 font-black">مدينة {r.city}</span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium truncate">
                  <AppIcon name="pin" /> {r.address || "ليبيا"} | خصم {r.discount_percentage ?? 0}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TripHotelSelector({
  hotels,
  selectedHotelIds = [],
  onToggleHotel,
  targetCities = [],
  attractions = [],
}: {
  hotels: Hotel[];
  selectedHotelIds: string[];
  onToggleHotel: (id: string) => void;
  targetCities?: string[];
  attractions?: Attraction[];
}) {
  const [showAllCities, setShowAllCities] = useState(false);

  const effectiveTargetCities = useMemo(() => {
    return resolveCitiesFromDestinations(targetCities, attractions);
  }, [targetCities, attractions]);

  const filteredHotels = useMemo(() => {
    if (showAllCities || effectiveTargetCities.length === 0) return hotels;
    return hotels.filter(h => 
      effectiveTargetCities.some(dest => 
        h.city.toLowerCase().includes(dest.toLowerCase()) || 
        dest.toLowerCase().includes(h.city.toLowerCase()) || 
        (h.address && h.address.toLowerCase().includes(dest.toLowerCase()))
      )
    );
  }, [hotels, showAllCities, effectiveTargetCities]);

  return (
    <div className="p-4 bg-teal-50/70 rounded-2xl border border-teal-200 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-black text-teal-950 text-sm flex items-center gap-1.5">
          <Building2 className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
          <span>فنادق ومخيمات الإقامة (إمكانية اختيار أكثر من فندق وتصفية بالمدينة)</span>
        </div>
        <div className="flex items-center gap-2">
          {selectedHotelIds.length > 0 && (
            <span className="px-2.5 py-0.5 rounded-full bg-teal-700 text-white text-[11px] font-black">
              تم تحديد ({selectedHotelIds.length}) أماكن إقامة
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAllCities(!showAllCities)}
            className="text-[11px] font-bold text-teal-700 hover:underline cursor-pointer"
          >
            {showAllCities ? "تصفية بمدن الرحلة فقط" : "عرض كافة المدن"}
          </button>
        </div>
      </div>

      <p className="text-[11px] text-teal-900/90 font-medium">
        اختر مكان إقامة أو أكثر (فنادق، منتجعات، مخيمات صحراوية) للمبيت وتوزيع النزلاء أثناء الرحلة متعددة الأيام.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
        {filteredHotels.length === 0 && (
          <div className="col-span-full text-center text-xs text-teal-800 py-4 font-bold bg-teal-100/60 rounded-xl space-y-1">
            <p>لا توجد فنادق مسجلة في مدينة الوجهة المحددة ({targetCities.join("، ")}).</p>
            <button
              type="button"
              onClick={() => setShowAllCities(true)}
              className="text-teal-700 underline font-black text-xs hover:text-teal-950"
            >
              عرض فنادق كافة المدن
            </button>
          </div>
        )}
        {filteredHotels.map((h) => {
          const isSelected = selectedHotelIds.includes(h.id);
          return (
            <div
              key={h.id}
              onClick={() => onToggleHotel(h.id)}
              className={`p-3 rounded-xl border-2 cursor-pointer transition flex items-start gap-3 ${
                isSelected
                  ? "bg-teal-50 border-teal-600 shadow-sm ring-2 ring-teal-500/20"
                  : "bg-white border-slate-200 hover:border-teal-300"
              }`}
            >
              <img
                src={h.hotel_photo_1 || "/assets/ai_hotel.jpg"}
                alt={h.name}
                className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200 bg-slate-100"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-0.5">
                  <span className="font-black text-xs text-slate-900 truncate">{h.name}</span>
                  {isSelected ? (
                    <span className="px-1.5 py-0.5 bg-teal-700 text-white text-[11px] font-black rounded-md">مختار ✓</span>
                  ) : (
                    <span className="text-[11px] text-slate-400 font-bold">+ تحديد</span>
                  )}
                </div>
                <div className="text-[11px] text-teal-900 font-bold mb-0.5">
                  <AppIcon name="star" /> {h.stars || 4} نجوم · <span className="text-teal-700 font-black">مدينة {h.city}</span>
                </div>
                <div className="text-[11px] text-slate-500 font-medium truncate">
                  <AppIcon name="pin" /> {h.address} | خصم {h.discount_percentage || 15}%
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Guide working-day names <-> codes, shared by the trip create and edit modals
/* Multi-day trips: one station per trip day, and a guide must work every weekday the trip covers */
const WEEKDAY_CODES = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]; // Date.getDay() order

// A trip date the admin can mean: a real date from 2020 to 2099. While the year is being typed the date input gives
// 0002, 0020, 0202 ... and those must not be counted as trips of hundreds of thousands of days.
function isSaneTripDate(d: string): boolean {
  const v = String(d || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || isNaN(new Date(`${v}T00:00:00`).getTime())) return false;
  const year = Number(v.slice(0, 4));
  return year >= 2020 && year <= 2099;
}

function tripDayCount(start: string, end: string): number {
  const s = new Date(`${String(start).slice(0, 10)}T00:00:00`);
  const e = new Date(`${String(end).slice(0, 10)}T00:00:00`);
  if (!start || !end || !isSaneTripDate(start) || !isSaneTripDate(end) || isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 0;
  return Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
}

function weekdayCodesBetween(start: string, end: string): string[] {
  const days = tripDayCount(start, end);
  const first = new Date(`${String(start).slice(0, 10)}T00:00:00`).getDay();
  return Array.from(new Set(Array.from({ length: Math.min(days, 7) }, (_, i) => WEEKDAY_CODES[(first + i) % 7])));
}

// The trip's landmarks (by name) that are not among the guide's expertise landmarks; empty = the guide knows them all.
// The server applies the same rule to daily and multi-day trips.
function guideMissingPlaces(g: { places?: any[] }, names: string[]): string[] {
  const known = new Set((g.places || []).map((p: any) => String(p.place_name || p.name || "").trim()));
  return Array.from(new Set(names.map((n) => String(n).trim()).filter(Boolean))).filter((n) => !known.has(n));
}

// The guide's working days as codes (sun, mon, ...); null = every day
function guideDayCodes(g: { working_days?: any }): string[] | null {
  let days: any = g.working_days;
  if (typeof days === "string") {
    try {
      days = JSON.parse(days);
    } catch {
      days = days.split(",");
    }
  }
  // No working days recorded = the guide works no day yet, so no trip day fits; only "all" means every day
  if (!Array.isArray(days) || days.length === 0) return [];
  const list = days.map((d: any) => String(d).trim().toLowerCase());
  if (list.includes("all") || list.includes("جميع الأيام")) return null;
  return list.map((d: string) => arabicToCodeMap[d.replace("الاثنين", "الإثنين")] || d);
}

const arabicToCodeMap: Record<string, string> = {
  "السبت": "sat",
  "الأحد": "sun",
  "الإثنين": "mon",
  "الثلاثاء": "tue",
  "الأربعاء": "wed",
  "الخميس": "thu",
  "الجمعة": "fri",
};
const codeToArabicMap: Record<string, string> = {
  "sat": "السبت",
  "sun": "الأحد",
  "mon": "الإثنين",
  "tue": "الثلاثاء",
  "wed": "الأربعاء",
  "thu": "الخميس",
  "fri": "الجمعة",
};

// Day names (Arabic, any spelling of Monday) or codes as codes: sat, sun, mon, ...
function dayCodesOf(days: any): string[] {
  let list: any = days;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = list.split(",");
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((d: any) => String(d).trim().toLowerCase().replace("الاثنين", "الإثنين"))
    .map((d: string) => arabicToCodeMap[d] || d)
    .filter(Boolean);
}

/**
 * Why a guide cannot take a daily trip running on these weekdays (null = the guide fits). Mirrors the server's
 * checks: approved, not on leave, works every trip day, licence valid, and not already on another trip those days.
 */
function dailyGuideProblem(
  g: Guide,
  tripDays: string[],
  dailyTrips: DailyTrip[],
  weeklyTrips: WeeklyTrip[],
  excludeTripId?: string,
): string | null {
  if (g.verification_status !== "موثق") return "غير معتمد";
  if ((g as any).availability_status === "إجازة") return "في إجازة";
  const days = dayCodesOf(tripDays);
  if (days.length === 0) return null;
  const today = new Date().toLocaleDateString("en-CA");
  const expiry = (g as any).license_expiry_date as string | null | undefined;
  if (expiry && expiry < today) return "ترخيصه منتهٍ";
  const works = guideDayCodes(g);
  if (works && !days.every((d) => works.includes(d))) {
    return "لا يعمل يوم " + days.filter((d) => !works.includes(d)).map((d) => codeToArabicMap[d] || d).join(" و");
  }
  const mine = (t: { guide_license_number?: string; guide_license?: string }) =>
    (t.guide_license_number || t.guide_license) === g.license_number;
  const busyDaily = dailyTrips.find(
    (t) => t.id !== excludeTripId && t.is_active && mine(t) && t.guide_approval_status !== "اعتذر المرشد" &&
      dayCodesOf(t.recurring_days).some((d) => days.includes(d)),
  );
  if (busyDaily) return `مسند لرحلة يومية أخرى (${busyDaily.title}) في نفس اليوم`;
  const busyWeekly = weeklyTrips.find(
    (t) => t.is_active && mine(t) && t.guide_approval_status !== "اعتذر المرشد" && !!t.start_date && !!t.end_date &&
      String(t.end_date).slice(0, 10) >= today &&
      weekdayCodesBetween(String(t.start_date), String(t.end_date)).some((d) => days.includes(d)),
  );
  if (busyWeekly) return `مسند لرحلة متعددة الأيام (${busyWeekly.title}) في نفس الأيام`;
  return null;
}

function CreateTripModal({
  type,
  guides,
  vehicles,
  hotels,
  restaurants = [],
  drivers = [],
  attractions = [],
  dailyTrips = [],
  weeklyTrips = [],
  onClose,
  onCreate,
}: {
  type: "daily" | "weekly";
  guides: Guide[];
  vehicles: Vehicle[];
  hotels: Hotel[];
  restaurants?: Restaurant[];
  drivers?: Driver[];
  attractions?: Attraction[];
  dailyTrips?: DailyTrip[];
  weeklyTrips?: WeeklyTrip[];
  onClose: () => void;
  onCreate: (t: "daily" | "weekly", d: any) => void;
}) {
  const isDaily = type === "daily";
  // «ماذا يأخذ السائح معه؟» rows, saved after the trip is created
  const take = useTakeRows(type);
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [multiDestinations, setMultiDestinations] = useState<string[]>([]);
  const [routeCities, setRouteCities] = useState<string[]>([]);
  const [departureCity, setDepartureCity] = useState("طرابلس");
  const [price, setPrice] = useState("");
  const [busCapacity, setBusCapacity] = useState<15 | 25 | 50>(25);
  // No guide is picked in advance: the admin chooses one from the guides that fit the trip
  const [guideLic, setGuideLic] = useState("");
  const [selectedPlate, setSelectedPlate] = useState<string>("");
  
  // Multi-select restaurants & cafes
  const [selectedRestaurantIds, setSelectedRestaurantIds] = useState<string[]>([]);
  const handleToggleRestaurant = (id: string) => {
    setSelectedRestaurantIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  // Multi-select hotels
  const [selectedHotelIds, setSelectedHotelIds] = useState<string[]>([]);
  const handleToggleHotel = (id: string) => {
    setSelectedHotelIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const [itinerarySteps, setItinerarySteps] = useState<ItineraryStepItem[]>([]);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);

  // Daily Trips schedule: ALLOWS 1 day OR 2 days in a week!
  const [recurringDays, setRecurringDays] = useState<string[]>(["الأحد", "الأربعاء"]);

  // Multi-day Trips schedule: 1 day in a week
  const [weeklyDay, setWeeklyDay] = useState<string>("الجمعة");

  const handleStartDateChange = (date: string) => {
    setStartDate(date);
    if (!isDaily && date) {
      const d = new Date(date);
      if (!isNaN(d.getTime())) {
        const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
        setWeeklyDay(days[d.getDay()]);
      }
    }
  };

  const handleMultiDestToggle = (attractionName: string) => {
    setMultiDestinations(prev => {
      const next = prev.includes(attractionName)
        ? prev.filter(c => c !== attractionName)
        : [...prev, attractionName];
      if (next.length > 0) {
        setDestination(next[0]);
      } else {
        setDestination("");
      }
      return next;
    });
  };

  const allWeekDays = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

  const toggleDailyDay = (day: string) => {
    if (recurringDays.includes(day)) {
      if (recurringDays.length === 1) return; // Keep at least 1
      setRecurringDays(recurringDays.filter((d) => d !== day));
    } else {
      if (recurringDays.length >= 2) {
        setRecurringDays([recurringDays[1], day]);
      } else {
        setRecurringDays([...recurringDays, day]);
      }
    }
  };

  // The guide list is always filtered by working days (no bypass); the server applies the same rule
  const showAllGuides = false;


  const filteredGuidesList = useMemo(() => {
    return guides.filter((g) => {
      // Only guides the admin approved can be given a trip
      if (g.verification_status !== "موثق") return false;

      // Every landmark of the trip must be among the guide's expertise landmarks
      if (guideMissingPlaces(g, multiDestinations).length > 0) return false;

      // City filter for weekly trips / daily trips if guide has city specified
      if (g.city) {
        const destCities = isDaily ? [destination, departureCity] : [departureCity, ...multiDestinations];
        const match = destCities.some((c) => c && (g.city!.includes(c) || c.includes(g.city!)));
        if (!match && g.city !== departureCity) return false;
      }

      // Daily trips: the same checks as the server (working days in any spelling, leave, licence, other trips those days)
      if (isDaily && !showAllGuides && dailyGuideProblem(g, recurringDays, dailyTrips, weeklyTrips)) return false;

      // Multi-day trips: the guide works on every weekday the trip covers (7+ days = the whole week)
      if (!isDaily && !showAllGuides && startDate && endDate) {
        const codes = guideDayCodes(g);
        if (codes && !weekdayCodesBetween(startDate, endDate).every((c) => codes.includes(c))) return false;
      }

      // Multi-day trips schedule filter: ensure guide is not already booked during this trip's dates
      if (!isDaily && startDate) {
        const targetStart = new Date(startDate);
        const targetEnd = endDate ? new Date(endDate) : targetStart;
        if (!isNaN(targetStart.getTime())) {
          const s = targetStart.getTime();
          const e = targetEnd.getTime();
          const conflict = weeklyTrips.find((wt: any) => {
            const assigned = wt.guide_license_number === g.license_number || wt.guide_license === g.license_number;
            if (!assigned || !wt.start_date) return false;
            const wtStart = new Date(wt.start_date);
            const wtEnd = wt.end_date ? new Date(wt.end_date) : wtStart;
            if (isNaN(wtStart.getTime()) || isNaN(wtEnd.getTime())) return false;
            return !(wtEnd.getTime() < s || wtStart.getTime() > e);
          });
          if (conflict) return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (multiDestinations.length > 0) {
        const aMatches = (a.places || []).filter((p: any) => multiDestinations.includes(p.place_name || p.name)).length;
        const bMatches = (b.places || []).filter((p: any) => multiDestinations.includes(p.place_name || p.name)).length;
        if (aMatches !== bMatches) return bMatches - aMatches;
      }
      return 0;
    });
  }, [guides, isDaily, destination, departureCity, multiDestinations, recurringDays, showAllGuides, startDate, endDate, weeklyTrips, dailyTrips]);

  const selectedPrimaryRestaurant = useMemo(() => {
    return restaurants.find(r => selectedRestaurantIds.includes(r.id)) || null;
  }, [restaurants, selectedRestaurantIds]);

  const handleEnterKeyNext = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault();
      const form = (e.target as HTMLElement).closest("form");
      if (!form) return;
      const elements = Array.from(
        form.querySelectorAll<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button[type="button"]'
        )
      );
      const currentIndex = elements.indexOf(e.target as HTMLElement);
      if (currentIndex > -1 && currentIndex < elements.length - 1) {
        elements[currentIndex + 1].focus();
      }
    }
  };

  // The form is a full-screen page in steps; a problem opens the step it belongs to with the message on top
  const [step, setStep] = useState(0);
  const [formError, setFormError] = useState("");
  const fail = (at: number, msg: string) => {
    setStep(at);
    setFormError(msg.replace(/^تنبيه:\s*/, ""));
    document.getElementById("ct-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
  };
  const goTo = (n: number) => {
    setFormError("");
    setStep(n);
    document.getElementById("ct-scroll")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Enter in a field before the last step moves on instead of saving
    if (step < 5) {
      goTo(step + 1);
      return;
    }
    const takeError = validateTakeRows(take.rows);
    if (takeError) {
      fail(5, takeError);
      return;
    }

    if (!title.trim()) {
      fail(0, "اكتب عنوان الرحلة.");
      return;
    }

    const effectiveDestinations = multiDestinations.length > 0
      ? multiDestinations
      : (destination ? [destination] : []);

    if (effectiveDestinations.length === 0) {
      fail(0, "اختر معلماً سياحياً واحداً على الأقل من المعالم المسجلة في المنصة.");
      return;
    }

    if (isDaily && (recurringDays.length < 1 || recurringDays.length > 2)) {
      fail(1, "اختر يوماً واحداً أو يومين في الأسبوع للرحلة اليومية.");
      return;
    }

    if (!isDaily && (!startDate || !endDate)) {
      fail(1, "أدخل تاريخ الانطلاق وتاريخ العودة إلى مدينة الانطلاق.");
      return;
    }

    if (!price) {
      fail(0, "أدخل سعر المقعد.");
      return;
    }

    if (!itinerarySteps || itinerarySteps.length === 0) {
      fail(3, "أضف محطة واحدة على الأقل إلى خط سير الرحلة.");
      return;
    }

    const hasIncompleteStep = itinerarySteps.some(s => !s.title || !s.title.trim());
    if (hasIncompleteStep) {
      fail(3, "اكتب عنواناً لكل محطة في خط سير الرحلة.");
      return;
    }

    if (!isDaily && (!isSaneTripDate(startDate) || !isSaneTripDate(endDate))) {
      fail(1, "تاريخ الانطلاق أو العودة غير صحيح. اكتب السنة كاملة من أربعة أرقام، مثل 2027.");
      return;
    }

    // The guide must be one of the listed guides: approved, free on the trip days and expert in all its landmarks
    if (!guideLic || !filteredGuidesList.some((g) => g.license_number === guideLic)) {
      fail(4, "اختر مرشداً من القائمة. تظهر فقط أسماء المرشدين الذين تشمل خبرتهم كل معالم الرحلة ويعملون في أيامها.");
      return;
    }

    const selectedAttractionObjects = (attractions || []).filter(a => effectiveDestinations.includes(a.name || a.place_name || ""));
    const placeIds = selectedAttractionObjects.map(a => a.place_id || a.id);

    const payload: any = {
      trip_title: title.trim(),
      title: title.trim(),
      description: title.trim(),
      destination: effectiveDestinations.join(" + "),
      destination_city: selectedAttractionObjects[0]?.city || effectiveDestinations[0] || departureCity,
      destinations: effectiveDestinations,
      place_ids: placeIds,
      places: selectedAttractionObjects,
      departure_city: departureCity,
      price_per_seat: +price,
      seat_per_price: +price,
      bus_capacity: busCapacity,
      max_capacity: busCapacity,
      available_seats: busCapacity,
      recurring_days: recurringDays.join(","),
      weekly_day: weeklyDay,
      start_date: startDate || new Date().toISOString().split("T")[0],
      end_date: endDate || new Date(Date.now() + 5 * 86400000).toISOString().split("T")[0],
      guide_license_number: guideLic,
      vehicle_plate: selectedPlate || null,
      vehicle_plates: selectedPlate ? [selectedPlate] : [],
      restaurant_id: selectedRestaurantIds[0] || null,
      restaurant_ids: selectedRestaurantIds,
      hotel_id: selectedHotelIds[0] || null,
      hotel_ids: selectedHotelIds,
      itinerary_steps: itinerarySteps,
      route_cities: routeCities,
      photo: images[0] || (isDaily ? "/assets/dest-leptis-theater.jpg" : "/assets/dest-ubari-gaberoun.jpg"),
      gallery: images.filter(Boolean).join(","),
      images: images,
      activities: null,
      is_active: isActive,
      take_along: take.rows,
    };

    onCreate(type, payload);
  };

  const steps = [
    { t: "الأساسيات", d: "العنوان والمعالم والسعر", icon: "tag" as const, done: !!title.trim() && multiDestinations.length > 0 && !!price },
    { t: "الموعد والحافلة", d: isDaily ? "أيام الانطلاق والمركبة" : "التواريخ والمركبة", icon: "calendar" as const, done: isDaily ? recurringDays.length > 0 : !!startDate && !!endDate },
    { t: isDaily ? "المطاعم" : "المطاعم والفنادق", d: "أماكن الوجبات والإقامة", icon: "food" as const, done: selectedRestaurantIds.length > 0 || selectedHotelIds.length > 0 },
    { t: "خط السير", d: "محطات الرحلة بالترتيب", icon: "map" as const, done: itinerarySteps.length > 0 && itinerarySteps.every((x) => x.title && x.title.trim()) },
    { t: "المرشد", d: "من المرشدين المتاحين", icon: "compass" as const, done: !!guideLic },
    { t: "الصور والحقيبة", d: "الصور وما يأخذه السائح", icon: "camera" as const, done: images.filter(Boolean).length > 0 },
  ];
  const doneCount = steps.filter((x) => x.done).length;
  const last = steps.length - 1;
  const guideName = guides.find((g) => g.license_number === guideLic)?.full_name;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 bg-[#F3F5F7] flex flex-col animate-overlay-in text-right" dir="rtl">
      {/* Top bar: what is being created, progress, close */}
      <header className="shrink-0 text-white" style={{ background: isDaily ? "linear-gradient(110deg,#003B39,#00736F 60%,#139E97)" : "linear-gradient(110deg,#3A1D05,#B45309 60%,#E08A2E)" }}>
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-3.5 flex items-center gap-3">
          <button type="button" onClick={onClose} className="h-10 ps-2 pe-4 rounded-full bg-white/15 hover:bg-white/25 ring-1 ring-white/25 text-xs font-black inline-flex items-center gap-2 cursor-pointer transition active:scale-95">
            <span className="w-7 h-7 rounded-full bg-white text-slate-800 grid place-items-center">✕</span>
            إلغاء
          </button>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-black truncate">{isDaily ? "رحلة يومية جديدة" : "رحلة متعددة الأيام جديدة"}</h2>
            <p className="text-[11px] text-white/75 font-bold truncate">{title.trim() || "أكمل الخطوات بالترتيب، وتستطيع الرجوع لأي خطوة"}</p>
          </div>
          <div className="ms-auto hidden sm:flex items-center gap-3 min-w-[220px]">
            <span className="text-[11px] font-black text-white/85 whitespace-nowrap">{doneCount} من {steps.length}</span>
            <div className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden"><div className="h-full rounded-full bg-white transition-[width] duration-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
          </div>
        </div>
        {/* Steps as tabs on small screens */}
        <div className="lg:hidden flex gap-1.5 overflow-x-auto px-4 pb-3 no-scrollbar">
          {steps.map((x, n) => (
            <button key={x.t} type="button" onClick={() => goTo(n)} className={`shrink-0 h-8 px-3 rounded-full text-[11px] font-black cursor-pointer transition ${n === step ? "bg-white text-slate-900" : x.done ? "bg-white/25 text-white" : "bg-white/10 text-white/80"}`}>
              {x.done && n !== step ? "✓ " : `${n + 1}. `}{x.t}
            </button>
          ))}
        </div>
      </header>

      <form className="flex-1 min-h-0 text-xs" onSubmit={handleSubmit} noValidate>
        <div className="h-full max-w-[1400px] mx-auto grid lg:grid-cols-[250px_1fr_300px] gap-5 px-4 sm:px-6 py-5">
          {/* Stepper */}
          <nav className="hidden lg:block space-y-1.5 overflow-y-auto" aria-label="خطوات إنشاء الرحلة">
            {steps.map((x, n) => {
              const on = n === step;
              return (
                <button key={x.t} type="button" onClick={() => goTo(n)} aria-current={on ? "step" : undefined}
                  className={`w-full text-start p-3 rounded-2xl flex items-center gap-3 cursor-pointer transition ${on ? "bg-white shadow-[0_12px_30px_-18px_rgba(15,23,42,.5)] ring-1 ring-slate-200" : "hover:bg-white/70"}`}>
                  <span className={`w-9 h-9 shrink-0 rounded-xl grid place-items-center text-sm font-black transition ${x.done ? "bg-emerald-500 text-white" : on ? (isDaily ? "bg-[#00736F] text-white" : "bg-[#B45309] text-white") : "bg-slate-200 text-slate-500"}`}>
                    {x.done ? "✓" : n + 1}
                  </span>
                  <span className="min-w-0">
                    <span className={`block text-[13px] font-black ${on ? "text-slate-900" : "text-slate-700"}`}>{x.t}</span>
                    <span className="block text-[11px] font-bold text-slate-500 truncate">{x.d}</span>
                  </span>
                </button>
              );
            })}
          </nav>

          {/* The current step */}
          <div className="min-h-0 flex flex-col bg-white rounded-3xl ring-1 ring-slate-200 shadow-[0_20px_50px_-35px_rgba(15,23,42,.6)] overflow-hidden">
            <div className="shrink-0 px-5 sm:px-6 pt-5 pb-3 border-b border-slate-100 flex items-center gap-3">
              <span className={`w-10 h-10 rounded-2xl grid place-items-center text-lg ${isDaily ? "bg-teal-50 text-[#00736F]" : "bg-amber-50 text-[#B45309]"}`}><AppIcon name={steps[step].icon} /></span>
              <div>
                <p className="text-[11px] font-black text-slate-400">الخطوة {step + 1} من {steps.length}</p>
                <h3 className="text-lg font-black text-slate-900">{steps[step].t}</h3>
              </div>
            </div>
            <div id="ct-scroll" className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5">
              {formError && (
                <div role="alert" className="ct-shake mb-4 p-3.5 rounded-2xl bg-rose-50 ring-1 ring-rose-200 text-rose-800 text-[13px] font-black flex items-start gap-2">
                  <span className="w-6 h-6 shrink-0 rounded-full bg-rose-500 text-white grid place-items-center text-xs">!</span>
                  <span className="pt-0.5">{formError}</span>
                </div>
              )}
              <div key={step} className="ct-step space-y-5">
                {step === 0 && (
                  <>
                  {/* 1. Basic Info */}
                  <div className="space-y-3.5 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                    <div className="font-black text-slate-800 text-sm flex items-center gap-1.5">
                      <span><AppIcon name="tag" /></span>
                      <span>البيانات الأساسية للرحلة</span>
                    </div>

                    <Field
                      label="عنوان الرحلة السياحية *"
                      placeholder={isDaily ? "مثال: جولة استكشاف آثار لبدة الكبرى والمسرح الروماني" : "مثال: مغامرة الصحراء الكبرى وبحيرات أوباري"}
                      value={title}
                      onChange={setTitle}
                      onKeyDown={handleEnterKeyNext}
                      required
                    />

                    <RouteCitiesField value={routeCities} onChange={setRouteCities} />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold mb-1 block">
                          {isDaily ? "مدينة الانطلاق" : "مدينة الانطلاق والعودة إليها *"}
                        </label>
                        <select
                          value={departureCity}
                          onChange={(e) => setDepartureCity(e.target.value)}
                          onKeyDown={handleEnterKeyNext}
                          className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-bold text-right mb-2 bg-white"
                        >
                          <option value="طرابلس">طرابلس</option>
                          <option value="بنغازي">بنغازي</option>
                        </select>
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-bold text-slate-800">
                            {isDaily
                              ? "معالم ووجهات الرحلة اليومية (يمكنك اختيار معلَم أو أكثر) *"
                              : "معالم ووجهات الرحلة متعددة الأيام (يمكنك اختيار معلَم أو أكثر) *"}
                          </label>
                          <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-200">
                            {multiDestinations.length} {multiDestinations.length === 1 ? "معلم مختار" : "معالم مختارة"}
                          </span>
                        </div>
                        <div className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-right mb-2 bg-white flex flex-wrap gap-1.5 items-center">
                          {multiDestinations.length === 0 && (
                            <span className="text-slate-400 font-normal">اضغط على المعالم المسجلة بالأسفل لاختيارها (يمكنك اختيار معلَم واحد أو عدة معالم)...</span>
                          )}
                          {multiDestinations.map(d => (
                            <span key={d} className="bg-teal-100 text-teal-900 px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1.5 border border-teal-200 shadow-2xs">
                              <span><AppIcon name="landmark" /> {d}</span>
                              <button type="button" onClick={() => handleMultiDestToggle(d)} className="text-teal-500 hover:text-red-600 font-black cursor-pointer">×</button>
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-600 block">
                          اضغط لاختيار أو إلغاء المعالم السياحية المسجلة في المنصة:
                        </label>
                        <span className="text-[11px] text-slate-400">يمكن تحديد أكثر من معلَم سياحي</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2.5 bg-white rounded-xl border border-slate-200">
                        {(attractions || []).length === 0 ? (
                          <span className="text-xs text-slate-400 font-bold">لا توجد معالم مسجلة بعد. يمكنك إضافتها من قسم المعالم السياحية.</span>
                        ) : (
                          (attractions || []).map((a) => {
                            const aName = a.name || a.place_name || "";
                            const isSelected = multiDestinations.includes(aName);
                            return (
                              <button
                                key={a.id || a.place_id || aName}
                                type="button"
                                onClick={() => handleMultiDestToggle(aName)}
                                className={`px-3 py-1.5 rounded-xl border text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                                  isSelected ? "bg-[#00736F] text-white border-[#00736F] shadow-xs" : "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200"
                                }`}
                              >
                                <span><AppIcon name="pin" /> {aName}</span>
                                {a.city && a.city !== aName && <span className={`text-[11px] ${isSelected ? "text-teal-200" : "text-slate-400"}`}>({a.city})</span>}
                                {isSelected && <span className="mr-1 text-emerald-300 font-black">✓</span>}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <Field
                        label="سعر المقعد الواحد (د.ل) *"
                        type="number"
                        placeholder={isDaily ? "مثال: 120" : "مثال: 1650"}
                        value={price}
                        onChange={setPrice}
                        onKeyDown={handleEnterKeyNext}
                        required
                      />
                      <div>
                        <label className="text-xs font-bold mb-1 block">حالة تفعيل الرحلة</label>
                        <div className="grid grid-cols-2 gap-1 h-10 p-1 bg-slate-200/80 rounded-xl">
                          <button
                            type="button"
                            onClick={() => setIsActive(true)}
                            className={`h-full rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1 ${
                              isActive ? "bg-emerald-600 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <span><AppIcon name="dot" /></span>
                            <span>نشطة ومتاحة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsActive(false)}
                            className={`h-full rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1 ${
                              !isActive ? "bg-slate-700 text-white shadow-xs" : "text-slate-600 hover:text-slate-900"
                            }`}
                          >
                            <span><AppIcon name="circle" /></span>
                            <span>مسودة</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                  </>
                )}
                {step === 1 && (
                  <>
                  {/* 2. Schedule Selector */}
                  {isDaily ? (
                    <div className="p-4 bg-teal-50/80 rounded-2xl border border-teal-200 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <label className="font-black text-teal-900 text-xs flex items-center gap-1.5">
                          <span><AppIcon name="calendar" /></span>
                          <span>جدول أيام الانطلاق الأسبوعية (اختر يوماً واحداً أو يومين):</span>
                        </label>
                        <span className="px-2.5 py-0.5 rounded-full bg-teal-200 text-teal-900 text-[11px] font-black">
                          {recurringDays.length} يوم مختار ({recurringDays.join(" و ")})
                        </span>
                      </div>

                      <div className="grid grid-cols-7 gap-1.5">
                        {allWeekDays.map((d) => {
                          const isSelected = recurringDays.includes(d);
                          return (
                            <button
                              key={d}
                              type="button"
                              onClick={() => toggleDailyDay(d)}
                              className={`py-2 rounded-xl text-xs font-black border transition cursor-pointer flex flex-col items-center justify-center gap-1 ${
                                isSelected
                                  ? "bg-teal-600 text-white border-teal-700 shadow-sm ring-2 ring-teal-500/20"
                                  : "bg-white text-slate-700 border-slate-200 hover:border-teal-300"
                              }`}
                            >
                              <span>{d}</span>
                              {isSelected && <span className="text-[11px]">✓</span>}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[11px] text-teal-700 font-bold">
                        * النظام يتيح للرحلة اليومية أن تنطلق في يوم واحد أو يومين ثابتين كل أسبوع (مثال: الأحد والأربعاء).
                      </p>
                    </div>
                  ) : (
                    <div className="p-4 bg-amber-50/80 rounded-2xl border border-amber-200 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="font-black text-amber-950 text-xs flex items-center gap-1.5">
                          <span><AppIcon name="calendar" /></span>
                          <span>فترة وموعد الرحلة متعددة الأيام:</span>
                        </label>
                        {weeklyDay && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[11px] font-black">
                            تنطلق الرحلة كل يوم {weeklyDay}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="text-[11px] font-bold text-amber-900 block mb-1">
                            <AppIcon name="calendar" /> تاريخ الانطلاق من مدينة الانطلاق *:
                          </label>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => handleStartDateChange(e.target.value)}
                            required
                            className="w-full h-10 px-3 rounded-xl border border-amber-300 bg-white text-xs font-bold text-slate-900 text-right outline-none focus:border-amber-600"
                          />
                        </div>
                        <div>
                          <label className="text-[11px] font-bold text-amber-900 block mb-1">
                            <AppIcon name="flag" /> تاريخ العودة إلى مدينة الانطلاق *:
                          </label>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            min={startDate}
                            required
                            className="w-full h-10 px-3 rounded-xl border border-amber-300 bg-white text-xs font-bold text-slate-900 text-right outline-none focus:border-amber-600"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 3. Vehicles & Drivers Filtered by Capacity & Date Vacancy */}
                  <TripVehicleAndDriverSelector
                    vehicles={vehicles}
                    drivers={drivers}
                    busCapacity={busCapacity}
                    onCapacityChange={(cap) => setBusCapacity(cap)}
                    selectedPlate={selectedPlate}
                    onSelectPlate={setSelectedPlate}
                    departureCity={departureCity}
                    startDate={startDate}
                    endDate={endDate}
                    existingTrips={{ dailyTrips, weeklyTrips }}
                    tripDays={isDaily ? recurringDays : undefined}
                  />
                  </>
                )}
                {step === 2 && (
                  <>
                  {/* 4. Multi-Select Restaurants & Cafes Filtered by Landmark / Destination */}
                  <TripRestaurantSelector
                    restaurants={restaurants}
                    selectedIds={selectedRestaurantIds}
                    onToggleSelect={handleToggleRestaurant}
                    targetCity={multiDestinations[0] || destination || undefined}
                    targetCities={multiDestinations.length > 0 ? multiDestinations : (destination ? [destination] : [])}
                    attractions={attractions}
                  />

                  {/* 5. Multi-Select Hotels (for Multi-day Trips) */}
                  {!isDaily && (
                    <TripHotelSelector
                      hotels={hotels}
                      selectedHotelIds={selectedHotelIds}
                      onToggleHotel={handleToggleHotel}
                      targetCities={multiDestinations}
                      attractions={attractions}
                    />
                  )}
                  </>
                )}
                {step === 3 && (
                  <>
                  {/* 6. Step-by-Step Itinerary Editor with Add / Delete Stops */}
                  <TripItineraryTimelineEditor
                    steps={itinerarySteps}
                    onChange={setItinerarySteps}
                    selectedRestaurant={selectedPrimaryRestaurant}
                    mode={isDaily ? "time" : "days"}
                    dayCount={isDaily ? 0 : tripDayCount(startDate, endDate)}
                  />
                  </>
                )}
                {step === 4 && (
                  <>
                  {/* 7. Tour Guide Selector Filtered by Working Days */}
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-1 mb-0.5">
                      <label className="text-xs font-bold text-slate-800 block">
                        <AppIcon name="compass" /> المرشد السياحي المعين للرحلة {isDaily && !showAllGuides && (
                          <span className="text-teal-700 font-black">
                            (مفلتر تلقائياً وفقاً لأيام عمل المرشد لتناسب أيام الرحلة: {recurringDays.join(" و ")})
                          </span>
                        )}:
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                      {filteredGuidesList.length === 0 && (
                        <div className="col-span-full text-center text-xs text-amber-800 py-3 font-bold bg-amber-50 rounded-xl border border-amber-200 space-y-1">
                          <div>لا يوجد مرشد متاح تشمل خبرته كل معالم الرحلة ويعمل في أيامها.</div>
                          <div className="text-[11px] font-bold text-slate-600">غيّر معالم الرحلة أو أيامها، أو أضف هذه المعالم إلى خبرة المرشد من صفحة المرشدين.</div>
                        </div>
                      )}
                      {filteredGuidesList.map((g) => {
                        const isSelected = guideLic === g.license_number;
                        let gDaysArr: string[] = [];
                        try {
                          gDaysArr = typeof g.working_days === "string" ? JSON.parse(g.working_days) : (g.working_days || []);
                        } catch {
                          gDaysArr = String(g.working_days || "").split(",").map(s => s.trim());
                        }
                        const arabicDays = gDaysArr.map(d => codeToArabicMap[d.toLowerCase()] || d);
                        const daysLabel = arabicDays.length > 0 && !arabicDays.includes("all") ? arabicDays.join("، ") : "طوال أيام الأسبوع";

                        return (
                          <div
                            key={g.license_number}
                            onClick={() => setGuideLic(g.license_number)}
                            className={`p-2.5 rounded-xl border-2 cursor-pointer transition flex items-start gap-2.5 ${
                              isSelected
                                ? "bg-amber-50/70 border-amber-600 shadow-sm ring-1 ring-amber-500"
                                : "bg-white border-slate-200 hover:border-amber-300"
                            }`}
                          >
                            <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg overflow-hidden shrink-0 border border-slate-200">
                              {g.avatar ? <img src={g.avatar} alt={g.full_name} className="w-full h-full object-cover" /> : <AppIcon name="user" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex justify-between items-start mb-0.5">
                                <div className="font-black text-xs text-slate-900 truncate">{g.full_name}</div>
                                {isSelected && <span className="text-amber-600 text-xs font-black"><AppIcon name="check" /></span>}
                              </div>
                              {g.title && <div className="text-[11px] text-teal-700 font-bold truncate">{g.title}</div>}
                              <div className="text-[11px] text-slate-500 font-bold">
                                رخصة: {g.license_number} | خبرة {g.years_of_experience} سنوات
                              </div>
                              <div className="text-[11px] text-slate-600 font-bold mt-0.5 flex items-center gap-1">
                                <span><AppIcon name="calendar" /> أيام العمل:</span>
                                <span className="text-slate-800 font-black">{daysLabel}</span>
                              </div>
                              <div className="text-[11px] text-emerald-700 font-black mt-0.5">
                                {(g.daily_rate || g.price_per_day) ? `${g.daily_rate || g.price_per_day} د.ل / اليوم` : "السعر غير محدد"}
                              </div>
                              {g.places && g.places.length > 0 && (
                                <div className="text-[11px] text-amber-900 font-bold mt-1 bg-amber-50 p-1 rounded-lg border border-amber-200">
                                  <span><AppIcon name="landmark" /> المعالم المعتمدة: </span>
                                  <span>{g.places.map((p: any) => p.place_name || p.name).join("، ")}</span>
                                </div>
                              )}
                              {multiDestinations.length > 0 && (g.places || []).some((p: any) => multiDestinations.includes(p.place_name || p.name)) && (
                                <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-black">
                                  <span><AppIcon name="star" /></span>
                                  <span>خبير بمعالم هذه الرحلة</span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  </>
                )}
                {step === 5 && (
                  <>
                  <TakeAlongField rows={take.rows} onChange={take.setRows} />

                  {/* 8. 5-Image Manager */}
                  <div className="pt-2 border-t border-slate-200">
                    <TripImagesFiveManager images={images} onChange={setImages} />
                  </div>
                  </>
                )}
              </div>
            </div>
            <div className="shrink-0 px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center gap-2">
              <button type="button" disabled={step === 0} onClick={() => goTo(step - 1)} className="h-11 px-5 rounded-xl bg-white ring-1 ring-slate-200 hover:ring-slate-300 font-black text-xs text-slate-700 cursor-pointer disabled:opacity-40 disabled:cursor-default transition">
                → السابق
              </button>
              <span className="mx-auto hidden sm:block text-[11px] font-bold text-slate-400">تُحفظ الرحلة مرة واحدة في النهاية</span>
              {step < last ? (
                <button key="next" type="button" onClick={() => goTo(step + 1)} className={`ms-auto sm:ms-0 h-11 px-6 rounded-xl text-white font-black text-xs cursor-pointer transition active:scale-[0.98] ${isDaily ? "bg-[#00736F] hover:bg-[#005E5A]" : "bg-[#B45309] hover:bg-[#92400E]"}`}>
                  التالي: {steps[step + 1].t} ←
                </button>
              ) : (
                <button key="save" type="submit" className="ms-auto sm:ms-0 h-11 px-7 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs cursor-pointer transition active:scale-[0.98] shadow-[0_12px_26px_-14px_rgba(5,150,105,.9)]">
                  ✓ إنشاء الرحلة وحفظها
                </button>
              )}
            </div>
          </div>

          {/* Live summary */}
          <aside className="hidden lg:flex flex-col gap-3 overflow-y-auto">
            <div className="rounded-3xl bg-white ring-1 ring-slate-200 overflow-hidden">
              <div className="relative h-36 bg-slate-200">
                {images[0] ? <img src={images[0]} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full grid place-items-center text-slate-400 text-3xl"><AppIcon name="camera" /></div>}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                <span className={`absolute top-2.5 start-2.5 text-[10.5px] font-black px-2 py-0.5 rounded-full text-white ${isActive ? "bg-emerald-500" : "bg-slate-600"}`}>{isActive ? "نشطة" : "مسودة"}</span>
                <p className="absolute bottom-2.5 inset-x-3 text-white font-black text-sm leading-tight line-clamp-2">{title.trim() || "عنوان الرحلة"}</p>
              </div>
              <dl className="p-4 space-y-2.5 text-[12px]">
                {[
                  ["الانطلاق", departureCity],
                  ["المعالم", multiDestinations.length ? multiDestinations.join("، ") : "—"],
                  [isDaily ? "الأيام" : "التواريخ", isDaily ? recurringDays.join(" و ") : startDate && endDate ? `${startDate} ← ${endDate}` : "—"],
                  ["الحافلة", `${busCapacity} راكب${selectedPlate ? ` · ${selectedPlate}` : ""}`],
                  ["سعر المقعد", price ? `${price} د.ل` : "—"],
                  ["المحطات", itinerarySteps.length ? `${itinerarySteps.length}` : "—"],
                  ["المرشد", guideName || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex items-start justify-between gap-3">
                    <dt className="text-slate-500 font-bold shrink-0">{k}</dt>
                    <dd className="font-black text-slate-800 text-left line-clamp-2">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <p className="text-[11px] font-bold text-slate-500 px-1 leading-5">اضغط على أي خطوة في القائمة للرجوع إليها. لن يضيع ما كتبته.</p>
          </aside>
        </div>
      </form>
    </div>
  );
}

function DailyTripEditModal({
  trip,
  guides,
  vehicles,
  hotels: _hotels,
  restaurants = [],
  drivers = [],
  attractions = [],
  dailyTrips = [],
  weeklyTrips = [],
  onClose,
  onSave,
}: {
  trip: DailyTrip;
  guides: Guide[];
  vehicles: Vehicle[];
  hotels?: Hotel[];
  restaurants?: Restaurant[];
  drivers?: Driver[];
  attractions?: Attraction[];
  dailyTrips?: DailyTrip[];
  weeklyTrips?: WeeklyTrip[];
  onClose: () => void;
  onSave: (t: DailyTrip) => void;
}) {
  const take = useTakeRows("daily", trip.daily_trip_id || trip.id);
  const [title, setTitle] = useState(trip.trip_title || trip.title || "");
  const [routeCities, setRouteCities] = useState<string[]>(readRouteCities((trip as any).route_cities));
  // A changed route needs the admin's reason; it is sent in the notice to the guide, driver and booked tourists
  const originalRoute = useMemo(() => readRouteCities((trip as any).route_cities), [trip]);
  const [routeNote, setRouteNote] = useState("");
  const routeChanged = originalRoute.length > 0 && originalRoute.join("|") !== routeCities.join("|");
  const [multiDestinations, setMultiDestinations] = useState<string[]>(() => {
    if (Array.isArray(trip.destinations) && trip.destinations.length > 0) return trip.destinations;
    if (Array.isArray((trip as any).places) && (trip as any).places.length > 0) {
      return (trip as any).places.map((p: any) => p.place_name || p.name).filter(Boolean);
    }
    if (trip.destination) return trip.destination.split(" + ").map(s => s.trim()).filter(Boolean);
    return [];
  });
  const handleMultiDestToggle = (name: string) => {
    setMultiDestinations(prev => {
      if (prev.includes(name)) return prev.filter(c => c !== name);
      return [...prev, name];
    });
  };
  const [departureCity, setDepartureCity] = useState(trip.departure_city || "طرابلس");
  const [price, setPrice] = useState(String(trip.price_per_seat));
  const [busCapacity, setBusCapacity] = useState<15 | 25 | 50>(
    trip.bus_capacity === 50 || trip.max_capacity === 50 ? 50 : trip.bus_capacity === 15 || trip.max_capacity === 15 ? 15 : 25
  );
  const [selectedPlate, setSelectedPlate] = useState<string>(
    (trip as any).vehicle_plate || trip.vehicle_plates?.[0] || vehicles[0]?.plate_number || ""
  );

  // Multi-select restaurants & cafes
  const [selectedRestaurantIds, setSelectedRestaurantIds] = useState<string[]>(() => {
    if ((trip as any).restaurant_ids && Array.isArray((trip as any).restaurant_ids) && (trip as any).restaurant_ids.length > 0) {
      return (trip as any).restaurant_ids;
    }
    if ((trip as any).restaurant_id) return [(trip as any).restaurant_id];
    return [];
  });
  const handleToggleRestaurant = (id: string) => {
    setSelectedRestaurantIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const [itinerarySteps, setItinerarySteps] = useState<ItineraryStepItem[]>(() => {
    if ((trip as any).itinerary_steps) {
      try {
        const parsed = typeof (trip as any).itinerary_steps === "string" ? JSON.parse((trip as any).itinerary_steps) : (trip as any).itinerary_steps;
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return [];
  });

  const [guide, setGuide] = useState(trip.guide_license_number || trip.guide_license || "");
  const [recurringDays, setRecurringDays] = useState<string[]>(
    Array.isArray(trip.recurring_days)
      ? trip.recurring_days
      : typeof trip.recurring_days === "string"
      ? trip.recurring_days.split(",")
      : ["الأحد", "الأربعاء"]
  );
  const [images, setImages] = useState<string[]>(() => {
    if ((trip as any).images && Array.isArray((trip as any).images) && (trip as any).images.length > 0) {
      return (trip as any).images;
    }
    if (trip.gallery) {
      const parts = (typeof trip.gallery === "string" ? trip.gallery.split(",") : trip.gallery).map((s: string) => s.trim()).filter(Boolean);
      if (parts.length >= 5) return parts.slice(0, 5);
      while (parts.length < 5) parts.push(parts[0] || trip.photo || "/assets/dest-leptis-theater.jpg");
      return parts;
    }
    const p = trip.photo || "/assets/dest-leptis-theater.jpg";
    return [p, "/assets/dest-leptis-arch.jpg", "/assets/dest-leptis-forum.jpg", "/assets/dest-leptis-coast.jpg", "/assets/hero-leptis.jpg"];
  });

  // The guide list is always filtered by working days (no bypass); the server applies the same rule
  const showAllGuides = false;

  const filteredGuidesList = useMemo(() => {
    return guides.filter(g => {
      // Only guides the admin approved can be given a trip
      if (g.verification_status !== "موثق") return false;
      // The trip's current guide always stays in the list; the others pass the same checks as the server
      if ((trip.guide_license_number || trip.guide_license) === g.license_number) return true;
      // Every landmark of the trip must be among the guide's expertise landmarks
      if (guideMissingPlaces(g, multiDestinations).length > 0) return false;
      return showAllGuides || !dailyGuideProblem(g, recurringDays, dailyTrips, weeklyTrips, trip.id);
    });
  }, [guides, showAllGuides, recurringDays, dailyTrips, weeklyTrips, trip, multiDestinations]);

  const selectedPrimaryRestaurant = useMemo(() => {
    return restaurants.find(r => selectedRestaurantIds.includes(r.id)) || null;
  }, [restaurants, selectedRestaurantIds]);

  const allWeekDays = ["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];

  const toggleDailyDay = (day: string) => {
    if (recurringDays.includes(day)) {
      if (recurringDays.length === 1) return;
      setRecurringDays(recurringDays.filter((d) => d !== day));
    } else {
      if (recurringDays.length >= 2) {
        setRecurringDays([recurringDays[1], day]);
      } else {
        setRecurringDays([...recurringDays, day]);
      }
    }
  };

  return (
    <ModalShell maxWidth="max-w-5xl" title={`تعديل الرحلة اليومية: ${trip.trip_title || trip.title || ""}`} onClose={onClose}>
      <form
        className="space-y-4 text-right text-xs"
        onSubmit={(e) => {
          e.preventDefault();
          const takeError = validateTakeRows(take.rows);
          if (takeError) {
            alert(takeError);
            return;
          }
          if (recurringDays.length < 1 || recurringDays.length > 2) {
            alert("يرجى اختيار يوم واحد أو يومين أسبوعياً للرحلة اليومية.");
            return;
          }
          if (multiDestinations.length === 0) {
            alert("يرجى اختيار معلَم سياحي واحد على الأقل للرحلة اليومية من المعالم المسجلة بالمنصة.");
            return;
          }
          const missingPlaces = guideMissingPlaces(guides.find((g) => g.license_number === guide) || {}, multiDestinations);
          if (guide && missingPlaces.length > 0) {
            alert(`المرشد المختار ليس من خبرته: ${missingPlaces.join("، ")}. يرجى اختيار مرشد تشمل خبرته جميع معالم الرحلة.`);
            return;
          }
          if (!itinerarySteps || itinerarySteps.length === 0) {
            alert("تنبيه: يرجى إضافة محطة واحدة على الأقل لجدول مسار الرحلة وتعبئة بياناتها!");
            return;
          }
          const hasIncompleteEditDailyStep = itinerarySteps.some(s => !s.title || !s.title.trim());
          if (hasIncompleteEditDailyStep) {
            alert("تنبيه: يرجى كتابة عنوان واضح لكافة محطات خط سير الرحلة!");
            return;
          }
          const selectedAttractionObjects = (attractions || []).filter(a => multiDestinations.includes(a.name || a.place_name || ""));
          const selectedPlaceIds = selectedAttractionObjects.map(a => a.id || a.place_id);
          if (routeChanged && routeNote.trim().length < 5) {
            alert("غيّرت مسار الرحلة: اكتب سبب التغيير (5 أحرف على الأقل)، لأنه يُرسل في الإشعار للمرشد والسائق والسياح.");
            return;
          }
          onSave({
            ...trip,
            take_along: take.rows,
            take_original: take.original,
            route_cities: routeCities,
            route_change_note: routeChanged ? routeNote.trim() : undefined,
            trip_title: title,
            title,
            description: title,
            destination: multiDestinations.join(" + "),
            destination_city: selectedAttractionObjects[0]?.city || multiDestinations[0] || departureCity,
            destinations: multiDestinations,
            place_ids: selectedPlaceIds,
            places: selectedAttractionObjects,
            departure_city: departureCity,
            price_per_seat: +price,
            bus_capacity: busCapacity,
            max_capacity: busCapacity,
            available_seats: busCapacity,
            recurring_days: recurringDays.join(","),
            guide_license_number: guide,
            guide_license: guide,
            vehicle_plate: selectedPlate || null,
            vehicle_plates: selectedPlate ? [selectedPlate] : [],
            restaurant_id: selectedRestaurantIds[0] || null,
            restaurant_ids: selectedRestaurantIds,
            itinerary_steps: itinerarySteps,
            photo: images[0] || trip.photo || "/assets/dest-leptis-theater.jpg",
            gallery: images.filter(Boolean).join(","),
            images: images,
            activities: null,
          } as any);
        }}
      >
        <Field label="عنوان الرحلة" value={title} onChange={setTitle} />
        <RouteCitiesField value={routeCities} onChange={setRouteCities} />
        {routeChanged && <RouteChangeNoteField value={routeNote} onChange={setRouteNote} />}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold mb-1 block">مدينة الانطلاق</label>
            <select
              value={departureCity}
              onChange={(e) => setDepartureCity(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-bold text-right bg-white"
            >
              <option value="طرابلس">طرابلس</option>
              <option value="بنغازي">بنغازي</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-800">
                المعالم والوجهات السياحية للرحلة اليومية (يمكنك اختيار معلَم أو أكثر) *
              </label>
              <span className="text-[11px] font-black px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-200">
                {multiDestinations.length} {multiDestinations.length === 1 ? "معلم مختار" : "معالم مختارة"}
              </span>
            </div>
            <div className="w-full min-h-11 px-3 py-2 rounded-xl border border-slate-300 text-xs font-bold text-right mb-2 bg-white flex flex-wrap gap-1.5 items-center">
              {multiDestinations.length === 0 && (
                <span className="text-slate-400 font-normal">اضغط على المعالم بالأسفل لاختيارها (يمكنك اختيار معلَم واحد أو عدة معالم)...</span>
              )}
              {multiDestinations.map(d => (
                <span key={d} className="bg-teal-100 text-teal-900 px-2.5 py-1 rounded-lg text-xs font-black flex items-center gap-1.5 border border-teal-200 shadow-2xs">
                  <span><AppIcon name="landmark" /> {d}</span>
                  <button type="button" onClick={() => handleMultiDestToggle(d)} className="text-teal-500 hover:text-red-600 font-black cursor-pointer">×</button>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Quick Click Landmark Selector for Daily Trips */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold text-slate-600 block">
              اضغط لاختيار أو إلغاء المعالم السياحية المسجلة في المنصة للرحلة اليومية:
            </label>
            <span className="text-[11px] text-slate-400">يمكن تحديد أكثر من معلَم سياحي</span>
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2.5 bg-white rounded-xl border border-slate-200">
            {(attractions || []).length === 0 ? (
              <span className="text-xs text-slate-400 font-bold">لا توجد معالم مسجلة بعد. يمكنك إضافتها من قسم المعالم السياحية.</span>
            ) : (
              (attractions || []).map((a) => {
                const aName = a.name || a.place_name || "";
                const isSelected = multiDestinations.includes(aName);
                return (
                  <button
                    key={a.id || a.place_id || aName}
                    type="button"
                    onClick={() => handleMultiDestToggle(aName)}
                    className={`px-3 py-1.5 rounded-xl border text-xs font-black transition cursor-pointer flex items-center gap-1.5 ${
                      isSelected ? "bg-[#00736F] text-white border-[#00736F] shadow-xs" : "bg-slate-50 text-slate-700 hover:bg-slate-100 border-slate-200"
                    }`}
                  >
                    <span><AppIcon name="pin" /> {aName}</span>
                    {a.city && a.city !== aName && <span className={`text-[11px] ${isSelected ? "text-teal-200" : "text-slate-400"}`}>({a.city})</span>}
                    {isSelected && <span className="mr-1 text-emerald-300 font-black">✓</span>}
                  </button>
                );
              })
            )}
          </div>
        </div>
        <Field label="السعر (د.ل)" type="number" value={price} onChange={setPrice} />

        {/* 1 or 2 Days Selector */}
        <div className="p-3 bg-teal-50 rounded-xl border border-teal-200 space-y-2">
          <div className="font-black text-teal-900 text-xs flex justify-between">
            <span><AppIcon name="calendar" /> جدول الأيام (يوم واحد أو يومين أسبوعياً):</span>
            <span className="text-emerald-700">المختار: {recurringDays.join(" و ")}</span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {allWeekDays.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => toggleDailyDay(d)}
                className={`py-1.5 rounded-lg text-xs font-black border transition ${
                  recurringDays.includes(d) ? "bg-teal-600 text-white border-teal-700" : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>

        {/* Bus Capacity & Fleet Selector */}
        <TripVehicleAndDriverSelector
          vehicles={vehicles}
          drivers={drivers}
          busCapacity={busCapacity}
          onCapacityChange={(cap) => setBusCapacity(cap)}
          selectedPlate={selectedPlate}
          onSelectPlate={setSelectedPlate}
          departureCity={departureCity}
          existingTrips={{ dailyTrips, weeklyTrips }}
          currentTripId={trip.daily_trip_id || trip.id}
          tripDays={recurringDays}
        />

        {/* Multi-Select Restaurants & Cafes Filtered by Landmark / Destination */}
        <TripRestaurantSelector
          restaurants={restaurants}
          selectedIds={selectedRestaurantIds}
          onToggleSelect={handleToggleRestaurant}
          targetCity={multiDestinations[0] || undefined}
          targetCities={multiDestinations}
          attractions={attractions}
        />

        {/* Step-by-Step Itinerary Editor with Add/Delete Stops */}
        <TripItineraryTimelineEditor
          steps={itinerarySteps}
          onChange={setItinerarySteps}
          selectedRestaurant={selectedPrimaryRestaurant}
        />

        <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1 mb-0.5">
            <label className="text-xs font-bold text-slate-800 block">
              <AppIcon name="compass" /> المرشد السياحي المعين للرحلة {!showAllGuides && (
                <span className="text-teal-700 font-black">
                  (مفلتر تلقائياً وفقاً لأيام عمل المرشد: {recurringDays.join(" و ")})
                </span>
              )}:
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
            {filteredGuidesList.length === 0 && (
              <div className="col-span-full text-center text-xs text-amber-800 py-3 font-bold bg-amber-50 rounded-xl border border-amber-200 space-y-1">
                <div>لا يوجد مرشد متاح تشمل خبرته كل معالم الرحلة ويعمل في أيامها.</div>
                <div className="text-[11px] font-bold text-slate-600">غيّر معالم الرحلة أو أيامها، أو أضف هذه المعالم إلى خبرة المرشد من صفحة المرشدين.</div>
              </div>
            )}
            {filteredGuidesList.map((g) => {
              let gDaysArr: string[] = [];
              try {
                gDaysArr = typeof g.working_days === "string" ? JSON.parse(g.working_days) : (g.working_days || []);
              } catch {
                gDaysArr = String(g.working_days || "").split(",").map(s => s.trim());
              }
              const arabicDays = gDaysArr.map(d => codeToArabicMap[d.toLowerCase()] || d);
              const daysLabel = arabicDays.length > 0 && !arabicDays.includes("all") ? arabicDays.join("، ") : "طوال أيام الأسبوع";

              return (
                <div
                  key={g.license_number}
                  onClick={() => setGuide(g.license_number)}
                  className={`p-2.5 rounded-2xl border cursor-pointer transition flex items-start gap-2.5 ${
                    guide === g.license_number
                      ? "bg-amber-50/50 border-amber-500 ring-1 ring-amber-500"
                      : "bg-white border-slate-200 hover:border-amber-300"
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg overflow-hidden shrink-0 border">
                    {g.avatar ? <img src={g.avatar} alt={g.full_name} className="w-full h-full object-cover" /> : <AppIcon name="user" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-0.5">
                      <div className="font-black text-xs text-slate-900 truncate">{g.full_name}</div>
                      {guide === g.license_number && <div className="text-amber-600 text-xs"><AppIcon name="check" /></div>}
                    </div>
                    {g.title && <div className="text-[11px] text-primary font-bold truncate">{g.title}</div>}
                    <div className="text-[11px] text-slate-500 font-bold">
                      رخصة: {g.license_number} | خبرة {g.years_of_experience} سنوات
                    </div>
                    <div className="text-[11px] text-slate-600 font-bold mt-0.5 flex items-center gap-1">
                      <span><AppIcon name="calendar" /> أيام العمل:</span>
                      <span className="text-slate-800 font-black">{daysLabel}</span>
                    </div>
                    <div className="text-[11px] text-emerald-700 font-black mt-0.5">
                      {(g.daily_rate || g.price_per_day) ? `${g.daily_rate || g.price_per_day} د.ل / اليوم` : "السعر غير محدد"}
                    </div>
                    {guideMissingPlaces(g, multiDestinations).length > 0 && (
                      <div className="mt-1 text-[11px] font-black text-red-700 bg-red-50 border border-red-200 rounded-lg px-1.5 py-1">
                        ليس من خبرته: {guideMissingPlaces(g, multiDestinations).join("، ")}. اختر مرشداً آخر.
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200">
          <TakeAlongField rows={take.rows} onChange={take.setRows} />
          <TripImagesFiveManager images={images} onChange={setImages} />
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border font-black text-xs">
            إلغاء
          </button>
          <button className="px-5 h-10 rounded-xl bg-gradient-sea text-white font-black text-xs shadow-glow">
            حفظ التعديلات
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function WeeklyTripEditModal({
  trip,
  guides,
  vehicles,
  hotels,
  restaurants = [],
  drivers = [],
  attractions = [],
  dailyTrips = [],
  weeklyTrips = [],
  onClose,
  onSave,
}: {
  trip: WeeklyTrip;
  guides: Guide[];
  vehicles: Vehicle[];
  hotels: Hotel[];
  restaurants?: Restaurant[];
  drivers?: Driver[];
  attractions?: Attraction[];
  dailyTrips?: DailyTrip[];
  weeklyTrips?: WeeklyTrip[];
  onClose: () => void;
  onSave: (w: WeeklyTrip) => void;
}) {
  const take = useTakeRows("weekly", trip.weekly_trip_id || trip.id);
  const [title, setTitle] = useState(trip.trip_title || trip.title || "");
  const [routeCities, setRouteCities] = useState<string[]>(readRouteCities((trip as any).route_cities));
  // A changed route needs the admin's reason; it is sent in the notice to the guide, driver and booked tourists
  const originalRoute = useMemo(() => readRouteCities((trip as any).route_cities), [trip]);
  const [routeNote, setRouteNote] = useState("");
  const routeChanged = originalRoute.length > 0 && originalRoute.join("|") !== routeCities.join("|");
  const [multiDestinations, setMultiDestinations] = useState<string[]>(trip.destinations || (trip.destination ? trip.destination.split(" + ") : ["أوباري"]));
  const [departureCity, setDepartureCity] = useState(trip.departure_city || "طرابلس");
  const [price, setPrice] = useState(String(trip.seat_per_price));

  const handleMultiDestToggle = (name: string) => {
    setMultiDestinations(prev => {
      if (prev.includes(name)) return prev.filter(c => c !== name);
      return [...prev, name];
    });
  };
  const [busCapacity, setBusCapacity] = useState<15 | 25 | 50>(
    trip.bus_capacity === 50 || trip.max_capacity === 50 ? 50 : trip.bus_capacity === 15 || trip.max_capacity === 15 ? 15 : 25
  );
  const [weeklyDay, setWeeklyDay] = useState(trip.weekly_day || "الجمعة");
  const [startDate, setStartDate] = useState(trip.start_date || "2026-09-01");
  const [endDate, setEndDate] = useState(trip.end_date || "2026-09-06");

  const handleStartDateChange = (date: string) => {
    setStartDate(date);
    const d = new Date(date);
    if (!isNaN(d.getTime())) {
      const days = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
      setWeeklyDay(days[d.getDay()]);
    }
  };
  const [guide, setGuide] = useState(trip.guide_license_number || trip.guide_license || "");
  
  // Multi-select hotels
  const [selectedHotelIds, setSelectedHotelIds] = useState<string[]>(() => {
    if ((trip as any).hotel_ids && Array.isArray((trip as any).hotel_ids) && (trip as any).hotel_ids.length > 0) {
      return (trip as any).hotel_ids;
    }
    if (trip.hotel_id) return [trip.hotel_id];
    return [];
  });
  const handleToggleHotel = (id: string) => {
    setSelectedHotelIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const [selectedPlate, setSelectedPlate] = useState<string>(
    (trip as any).vehicle_plate || trip.vehicle_plates?.[0] || vehicles[0]?.plate_number || ""
  );

  // Multi-select restaurants & cafes
  const [selectedRestaurantIds, setSelectedRestaurantIds] = useState<string[]>(() => {
    if ((trip as any).restaurant_ids && Array.isArray((trip as any).restaurant_ids) && (trip as any).restaurant_ids.length > 0) {
      return (trip as any).restaurant_ids;
    }
    if ((trip as any).restaurant_id) return [(trip as any).restaurant_id];
    return [];
  });
  const handleToggleRestaurant = (id: string) => {
    setSelectedRestaurantIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const [itinerarySteps, setItinerarySteps] = useState<ItineraryStepItem[]>(() => {
    if ((trip as any).itinerary_steps) {
      try {
        const parsed = typeof (trip as any).itinerary_steps === "string" ? JSON.parse((trip as any).itinerary_steps) : (trip as any).itinerary_steps;
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {}
    }
    return [];
  });

  const [images, setImages] = useState<string[]>(() => {
    if ((trip as any).images && Array.isArray((trip as any).images) && (trip as any).images.length > 0) {
      return (trip as any).images;
    }
    if (trip.gallery) {
      const parts = (typeof trip.gallery === "string" ? trip.gallery.split(",") : trip.gallery).map((s: string) => s.trim()).filter(Boolean);
      if (parts.length >= 5) return parts.slice(0, 5);
      while (parts.length < 5) parts.push(parts[0] || trip.photo || "/assets/dest-ubari-gaberoun.jpg");
      return parts;
    }
    const p = trip.photo || "/assets/dest-ubari-gaberoun.jpg";
    return [p, "/assets/dest-ubari-ummalmaa.jpg", "/assets/dest-acacus-arch.jpg", "/assets/dest-sahara-dunes.jpg", "/assets/dest-ubari.jpg"];
  });

  const filteredGuidesList = useMemo(() => {
    return guides.filter((g) => {
      // Only guides the admin approved can be given a trip
      if (g.verification_status !== "موثق") return false;

      // Every landmark of the trip must be among the guide's expertise landmarks (the current guide stays listed, marked)
      const isCurrentGuide = (trip.guide_license_number || trip.guide_license) === g.license_number;
      if (!isCurrentGuide && guideMissingPlaces(g, multiDestinations).length > 0) return false;

      // The guide works on every weekday the trip covers (7+ days = the whole week)
      if (startDate && endDate) {
        const codes = guideDayCodes(g);
        if (codes && !weekdayCodesBetween(startDate, endDate).every((c) => codes.includes(c))) return false;
      }

      // Check conflict with other weekly trips during this trip's dates
      if (startDate) {
        const targetStart = new Date(startDate);
        const targetEnd = endDate ? new Date(endDate) : targetStart;
        if (!isNaN(targetStart.getTime())) {
          const s = targetStart.getTime();
          const e = targetEnd.getTime();
          const currentId = trip.weekly_trip_id || trip.id;
          const conflict = weeklyTrips.find((wt: any) => {
            if ((wt.weekly_trip_id || wt.id) === currentId) return false;
            const assigned = wt.guide_license_number === g.license_number || wt.guide_license === g.license_number;
            if (!assigned || !wt.start_date) return false;
            const wtStart = new Date(wt.start_date);
            const wtEnd = wt.end_date ? new Date(wt.end_date) : wtStart;
            if (isNaN(wtStart.getTime()) || isNaN(wtEnd.getTime())) return false;
            return !(wtEnd.getTime() < s || wtStart.getTime() > e);
          });
          if (conflict) return false;
        }
      }

      return true;
    }).sort((a, b) => {
      if (multiDestinations.length > 0) {
        const aMatches = (a.places || []).filter((p: any) => multiDestinations.includes(p.place_name || p.name)).length;
        const bMatches = (b.places || []).filter((p: any) => multiDestinations.includes(p.place_name || p.name)).length;
        if (aMatches !== bMatches) return bMatches - aMatches;
      }
      return 0;
    });
  }, [guides, startDate, endDate, weeklyTrips, trip, multiDestinations]);

  const selectedPrimaryRestaurant = useMemo(() => {
    return restaurants.find(r => selectedRestaurantIds.includes(r.id)) || null;
  }, [restaurants, selectedRestaurantIds]);

  return (
    <ModalShell maxWidth="max-w-5xl" title={`تعديل الرحلة متعددة الأيام: ${trip.trip_title || trip.title || ""}`} onClose={onClose}>
      <form
        className="space-y-4 text-right text-xs"
        onSubmit={(e) => {
          e.preventDefault();
          const takeError = validateTakeRows(take.rows);
          if (takeError) {
            alert(takeError);
            return;
          }
          if (multiDestinations.length === 0) {
            alert("تنبيه: يجب اختيار وجهة سياحية واحدة على الأقل!");
            return;
          }
          if (!itinerarySteps || itinerarySteps.length === 0) {
            alert("تنبيه: يرجى إضافة محطة واحدة على الأقل لجدول مسار الرحلة وتعبئة بياناتها!");
            return;
          }
          const hasIncompleteEditWeeklyStep = itinerarySteps.some(s => !s.title || !s.title.trim());
          if (hasIncompleteEditWeeklyStep) {
            alert("تنبيه: يرجى كتابة عنوان واضح لكافة محطات خط سير الرحلة!");
            return;
          }
          if (!isSaneTripDate(startDate) || !isSaneTripDate(endDate)) {
            alert("تاريخ الانطلاق أو العودة غير صحيح. اكتب السنة كاملة من أربعة أرقام، مثل 2027.");
            return;
          }
          if (endDate <= startDate) {
            alert("تاريخ العودة يجب أن يكون بعد تاريخ الانطلاق (الرحلة متعددة الأيام تمتد يومين على الأقل).");
            return;
          }
          const missingPlaces = guideMissingPlaces(guides.find((g) => g.license_number === guide) || {}, multiDestinations);
          if (guide && missingPlaces.length > 0) {
            alert(`المرشد المختار ليس من خبرته: ${missingPlaces.join("، ")}. يرجى اختيار مرشد تشمل خبرته جميع معالم الرحلة.`);
            return;
          }
          const selectedPlaceIds = (attractions || [])
            .filter(a => {
              const an = a.name || (a as any).place_name;
              return !!an && multiDestinations.includes(an);
            })
            .map(a => a.id || (a as any).place_id);

          if (routeChanged && routeNote.trim().length < 5) {
            alert("غيّرت مسار الرحلة: اكتب سبب التغيير (5 أحرف على الأقل)، لأنه يُرسل في الإشعار للمرشد والسائق والسياح.");
            return;
          }
          onSave({
            ...trip,
            take_along: take.rows,
            take_original: take.original,
            route_cities: routeCities,
            route_change_note: routeChanged ? routeNote.trim() : undefined,
            trip_title: title,
            title,
            destinations: multiDestinations,
            destination: multiDestinations.join(" + "),
            place_ids: selectedPlaceIds,
            departure_city: departureCity,
            seat_per_price: +price,
            bus_capacity: busCapacity,
            max_capacity: busCapacity,
            available_seats: busCapacity,
            weekly_day: weeklyDay,
            start_date: startDate,
            end_date: endDate,
            guide_license_number: guide,
            guide_license: guide,
            hotel_id: selectedHotelIds[0] || undefined,
            hotel_ids: selectedHotelIds,
            vehicle_plate: selectedPlate || null,
            vehicle_plates: selectedPlate ? [selectedPlate] : [],
            restaurant_id: selectedRestaurantIds[0] || null,
            restaurant_ids: selectedRestaurantIds,
            itinerary_steps: itinerarySteps,
            photo: images[0] || trip.photo || "/assets/dest-ubari-gaberoun.jpg",
            gallery: images.filter(Boolean).join(","),
            images: images,
          } as any);
        }}
      >
        <Field label="عنوان الرحلة متعددة الأيام" value={title} onChange={setTitle} />
        <RouteCitiesField value={routeCities} onChange={setRouteCities} />
        {routeChanged && <RouteChangeNoteField value={routeNote} onChange={setRouteNote} />}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold mb-1 block">مدينة الانطلاق</label>
            <select
              value={departureCity}
              onChange={(e) => setDepartureCity(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs font-bold text-right"
            >
              <option value="طرابلس">طرابلس</option>
              <option value="بنغازي">بنغازي</option>
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-800">
                الوجهات والمعالم السياحية للرحلة متعددة الأيام (يمكنك اختيار معلَم أو أكثر)
              </label>
              <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-teal-100 text-teal-900 border border-teal-200">
                {multiDestinations.length} {multiDestinations.length === 1 ? "معلم مختار" : "معالم مختارة"}
              </span>
            </div>
            <div className="w-full min-h-10 px-3 py-2 rounded-xl border border-slate-200 bg-white flex flex-wrap gap-1">
              {multiDestinations.length === 0 && <span className="text-slate-400 text-[11px]">اختر معلماً أو أكثر من المعالم المسجلة أدناه...</span>}
              {multiDestinations.map(d => (
                <span key={d} className="bg-teal-100 text-teal-800 px-2 py-0.5 rounded-md text-[11px] font-bold flex items-center gap-1">
                  <AppIcon name="landmark" /> {d}
                  <button type="button" onClick={() => handleMultiDestToggle(d)} className="text-teal-500 hover:text-red-500 font-bold mr-1">×</button>
                </span>
              ))}
            </div>
          </div>
        </div>
        <div className="space-y-1">
          <div className="text-[11px] text-slate-500 font-bold">
            اختر المعالم السياحية من منصة دلني (تم اختيار {multiDestinations.length} معالم):
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 border border-slate-200 rounded-xl bg-slate-50">
            {(!attractions || attractions.length === 0) ? (
              <div className="text-slate-400 text-xs py-1">لا توجد معالم مسجلة في المنصة حالياً</div>
            ) : (
              attractions.map((attr) => {
                const name = attr.name || (attr as any).place_name || "";
                const isSelected = !!name && multiDestinations.includes(name);
                return (
                  <button
                    key={attr.id || (attr as any).place_id || name}
                    type="button"
                    onClick={() => handleMultiDestToggle(name)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition cursor-pointer ${
                      isSelected ? "bg-[#00736F] text-white border-[#00736F]" : "bg-white text-slate-700 hover:bg-slate-100 border-slate-200"
                    }`}
                  >
                    <AppIcon name="landmark" /> {name} {attr.city && attr.city !== name ? `(${attr.city})` : ""} {isSelected && "✓"}
                  </button>
                );
              })
            )}
          </div>
        </div>
        <Field label="السعر (د.ل)" type="number" value={price} onChange={setPrice} />

        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 space-y-2">
          <div className="font-black text-amber-900 text-xs flex justify-between items-center">
            <span><AppIcon name="calendar" /> موعد الانطلاق (يوم واحد أسبوعياً):</span>
            <span className="px-3 py-1 bg-amber-200/50 rounded-lg text-amber-900 font-black">يتم تحديده تلقائياً: كل {weeklyDay}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Field label="تاريخ الانطلاق من مدينة الانطلاق" type="date" value={startDate} onChange={handleStartDateChange} min="2020-01-01" max="2099-12-31" />
          <Field label="تاريخ العودة إلى مدينة الانطلاق" type="date" value={endDate} onChange={setEndDate} min={startDate || "2020-01-01"} max="2099-12-31" />
        </div>

        {/* Bus Capacity & Fleet */}
        <TripVehicleAndDriverSelector
          vehicles={vehicles}
          drivers={drivers}
          busCapacity={busCapacity}
          onCapacityChange={(cap) => setBusCapacity(cap)}
          selectedPlate={selectedPlate}
          onSelectPlate={setSelectedPlate}
          departureCity={departureCity}
          startDate={startDate}
          endDate={endDate}
          existingTrips={{ dailyTrips, weeklyTrips }}
          currentTripId={trip.weekly_trip_id || trip.id}
        />

        {/* Multi-Select Restaurants & Cafes Filtered by Destination Cities */}
        <TripRestaurantSelector
          restaurants={restaurants}
          selectedIds={selectedRestaurantIds}
          onToggleSelect={handleToggleRestaurant}
          targetCities={multiDestinations}
          attractions={attractions}
        />

        {/* Multi-Select Hotels Filtered by Destination Cities */}
        <TripHotelSelector
          hotels={hotels}
          selectedHotelIds={selectedHotelIds}
          onToggleHotel={handleToggleHotel}
          targetCities={multiDestinations}
          attractions={attractions}
        />

        {/* Dynamic Itinerary Timeline with Add/Delete Stops */}
        <TripItineraryTimelineEditor
          steps={itinerarySteps}
          onChange={setItinerarySteps}
          selectedRestaurant={selectedPrimaryRestaurant}
          mode="days"
          dayCount={tripDayCount(startDate, endDate)}
        />

        <div>
          <label className="text-xs font-bold mb-2 block">المرشد السياحي المعين</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1 custom-scrollbar">
            {filteredGuidesList.length === 0 && (
              <div className="col-span-full text-center text-xs text-amber-700 py-3 font-bold bg-amber-100/50 rounded-xl">
                لا يوجد مرشد متاح تشمل خبرته كل معالم الرحلة ويعمل في أيامها. غيّر معالم الرحلة أو تاريخها.
              </div>
            )}
            {filteredGuidesList.map((g) => (
              <div
                key={g.license_number}
                onClick={() => setGuide(g.license_number)}
                className={`p-2.5 rounded-2xl border cursor-pointer transition flex items-start gap-2.5 ${
                  guide === g.license_number
                    ? "bg-amber-50/50 border-amber-500 ring-1 ring-amber-500"
                    : "bg-white border-slate-200 hover:border-amber-300"
                }`}
              >
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg overflow-hidden shrink-0 border">
                  {g.avatar ? <img src={g.avatar} alt={g.full_name} className="w-full h-full object-cover" /> : <AppIcon name="user" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-0.5">
                    <div className="font-black text-xs text-slate-900 truncate">{g.full_name}</div>
                    {guide === g.license_number && <div className="text-amber-600 text-xs"><AppIcon name="check" /></div>}
                  </div>
                  {g.title && <div className="text-[11px] text-primary font-bold truncate">{g.title}</div>}
                  <div className="text-[11px] text-slate-500 font-bold">
                    رخصة: {g.license_number} | خبرة {g.years_of_experience} سنوات
                  </div>
                  <div className="text-[11px] text-emerald-700 font-black">
                    {(g.daily_rate || g.price_per_day) ? `${g.daily_rate || g.price_per_day} د.ل / اليوم` : "السعر غير محدد"}
                  </div>
                  {g.places && g.places.length > 0 && (
                    <div className="text-[11px] text-amber-900 font-bold mt-1 bg-amber-50 p-1 rounded-lg border border-amber-200">
                      <span><AppIcon name="landmark" /> المعالم المعتمدة: </span>
                      <span>{g.places.map((p: any) => p.place_name || p.name).join("، ")}</span>
                    </div>
                  )}
                  {guideMissingPlaces(g, multiDestinations).length > 0 ? (
                    <div className="mt-1 text-[11px] font-black text-red-700 bg-red-50 border border-red-200 rounded-lg px-1.5 py-1">
                      ليس من خبرته: {guideMissingPlaces(g, multiDestinations).join("، ")}. اختر مرشداً آخر.
                    </div>
                  ) : multiDestinations.length > 0 && (
                    <div className="mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-black">
                      <Check className="w-3 h-3" />
                      <span>خبير بمعالم هذه الرحلة</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-slate-200">
          <TakeAlongField rows={take.rows} onChange={take.setRows} />
          <TripImagesFiveManager images={images} onChange={setImages} />
        </div>

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border font-black text-xs">
            إلغاء
          </button>
          <button className="px-5 h-10 rounded-xl bg-gradient-sea text-white font-black text-xs shadow-glow">
            حفظ التغييرات
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function EvaluatePrivateTripModal({
  trip,
  guides,
  vehicles,
  hotels = [],
  onClose,
  onSave,
}: {
  trip: PrivateTripRequest;
  guides: Guide[];
  vehicles: Vehicle[];
  hotels?: Hotel[];
  onClose: () => void;
  onSave: (
    id: string,
    status: string,
    price?: number,
    plan?: string,
    guide?: string,
    vehicle?: string,
    selectedHotelIds?: string[],
    structuredStations?: any[],
    additionalExpenses?: number
  ) => void;
}) {
  const durationDays = trip.duration_days || 1;
  const isMultiDay = durationDays > 1;

  // The trip's dates and landmarks decide which guides can take it
  const tripStart = String(trip.preferred_start_date || "").slice(0, 10);
  const tripEnd = tripStart
    ? (() => {
        const d = new Date(`${tripStart}T00:00:00`);
        d.setDate(d.getDate() + Math.max(0, durationDays - 1));
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      })()
    : "";
  const tripPlaceIds: string[] = (trip.place_ids && trip.place_ids.length > 0
    ? trip.place_ids
    : (trip.places || []).map((p: any) => p.place_id)
  ).filter(Boolean);

  const assignedGuideLic = String(trip.guide_license_number || trip.assigned_guide || "");
  const [guideOptions, setGuideOptions] = useState<{ license_number: string; available: boolean; reason: string | null }[] | null>(null);
  const [showUnavailableGuides, setShowUnavailableGuides] = useState(false);
  useEffect(() => {
    let alive = true;
    apiGetPrivateTripGuideOptions(trip.private_trip_id).then((opts) => {
      if (!alive || !opts) return;
      setGuideOptions(opts);
      // If the tourist's requested guide is not strictly available on these days, clear the preselection
      if (assignedGuideLic && !opts.some((o) => o.license_number === assignedGuideLic && o.available)) {
        setGuide("");
      }
    });
    return () => { alive = false; };
  }, [trip.private_trip_id]);

  const availableGuideSet = guideOptions ? new Set(guideOptions.filter((o) => o.available).map((o) => o.license_number)) : null;
  const unavailableGuides = (guideOptions || []).filter((o) => !o.available);

  const eligibleGuides = useMemo(
    () =>
      guides.filter((g) => {
        if (availableGuideSet) {
          return availableGuideSet.has(g.license_number);
        }
        if (g.verification_status !== "موثق") return false;
        if (g.availability_status === "إجازة") return false;
        if ((g as any).available_for_private === false) return false;
        if (tripStart && tripEnd) {
          const codes = guideDayCodes(g);
          if (!codes || weekdayCodesBetween(tripStart, tripEnd).some((c) => !codes.includes(c))) return false;
        }
        return true;
      }),
    [guides, availableGuideSet, tripStart, tripEnd],
  );
  // Landmarks of the trip the guide does not work at (a note for the admin, not a filter)
  const outsidePlaces = (g: Guide): boolean => {
    const gPlaces: string[] = (g.place_ids && g.place_ids.length > 0 ? g.place_ids : (g.places || []).map((p: any) => p.place_id)) || [];
    return tripPlaceIds.length > 0 && !tripPlaceIds.some((id) => gPlaces.includes(id));
  };

  // Trip days outside a guide's working days, in Arabic (empty = the guide works every trip day)
  const offDays = (g: Guide): string[] => {
    if (!tripStart || !tripEnd) return [];
    const codes = guideDayCodes(g);
    if (!codes) return [];
    return weekdayCodesBetween(tripStart, tripEnd).filter((c) => !codes.includes(c)).map((c) => codeToArabicMap[c] || c);
  };

  // The tourist's preferred guide (or the one already assigned) when they fit; nothing is picked for the admin otherwise
  const requestedGuide = trip.guide_license_number || trip.assigned_guide || "";
  const initialGuideLic = eligibleGuides.some((g) => g.license_number === requestedGuide) ? requestedGuide : "";
  const [guide, setGuide] = useState(initialGuideLic);
  // The vehicle already assigned to the trip, whatever field it came in
  const assignedPlate = String(trip.assigned_vehicle || trip.vehicle_plate || (trip as any).assigned_vehicle_plate || "");
  const [vehicle, setVehicle] = useState(assignedPlate);
  // Only vehicles fully available for the whole trip period are offered (checked by the server)
  const [vehicleOptions, setVehicleOptions] = useState<{ plate_number: string; available: boolean; reason: string | null }[] | null>(null);
  const [showUnavailable, setShowUnavailable] = useState(false);
  useEffect(() => {
    let alive = true;
    apiGetPrivateTripVehicleOptions(trip.private_trip_id).then((opts) => {
      if (!alive || !opts) return;
      setVehicleOptions(opts);
      // A previously assigned vehicle that is no longer fully available must be replaced
      if (assignedPlate && !opts.some((o) => o.plate_number === assignedPlate && o.available)) setVehicle("");
    });
    return () => { alive = false; };
  }, [trip.private_trip_id]);
  const availablePlates = vehicleOptions ? new Set(vehicleOptions.filter((o) => o.available).map((o) => o.plate_number)) : null;
  const offeredVehicles = availablePlates ? vehicles.filter((v) => availablePlates.has(String(v.plate_number))) : vehicles;
  const unavailableVehicles = (vehicleOptions || []).filter((o) => !o.available);
  const assignedUnavailable = assignedPlate ? unavailableVehicles.find((o) => o.plate_number === assignedPlate) : undefined;
  const [servicesFee, setServicesFee] = useState(
    trip.additional_expenses !== undefined && trip.additional_expenses !== null && Number(trip.additional_expenses) > 0
      ? String(trip.additional_expenses)
      : ""
  ); // الخدمات المقدمة (ضيافة، تصاريح، لوجستيات)
  const [selectedHotelIds, setSelectedHotelIds] = useState<string[]>(trip.hotel_ids || (trip.hotels ? trip.hotels.map((h: any) => h.hotel_id || h.id) : []));

  const selectedGuide = guides.find((g) => g.license_number === guide);
  const selectedVehicle = vehicles.find((v) => v.plate_number === vehicle);
  const guideDailyRate = Number(selectedGuide?.daily_rate) || 0;
  const vehicleDailyRate = Number(selectedVehicle?.daily_rate) || 0;
  const servCost = Number(servicesFee) || 0;

  const totalGuideCost = guideDailyRate * durationDays;
  const totalVehicleCost = vehicleDailyRate * durationDays;
  const autoCalculatedTotal = totalGuideCost + totalVehicleCost + servCost;

  const [price, setPrice] = useState(trip.quoted_price ? String(trip.quoted_price) : autoCalculatedTotal > 0 ? String(autoCalculatedTotal) : "");
  // The total follows the calculation (guide + vehicle per day + services) until the admin types their own figure;
  // a trip already quoted keeps its price
  const [priceEdited, setPriceEdited] = useState(Boolean(trip.quoted_price));
  useEffect(() => {
    if (!priceEdited) setPrice(autoCalculatedTotal > 0 ? String(autoCalculatedTotal) : "");
  }, [autoCalculatedTotal, priceEdited]);
  const [inspectVehicle, setInspectVehicle] = useState<VehicleDetailsData | null>(null);

  // Initialize itinerary stations matching Daily (mode="time") or Weekly (mode="days")
  const initialSteps: ItineraryStepItem[] = useMemo(() => {
    if (trip.stations && Array.isArray(trip.stations) && trip.stations.length > 0) {
      return trip.stations.map((st: any) => ({
        time: st.station_time || (st.day_number ? `اليوم ${st.day_number}` : "09:00 ص"),
        title: st.station_title,
        desc: st.station_desc || "",
      }));
    }

    if (trip.admin_itinerary_plan) {
      try {
        const parsed = JSON.parse(trip.admin_itinerary_plan);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].title) {
          return parsed;
        }
      } catch {}
    }

    // No ready-made text: one empty stop per day (or one stop for a one-day trip) for the admin to write
    if (!isMultiDay) {
      return [{ time: "", title: "", desc: "" }];
    }
    return Array.from({ length: durationDays }).map((_, i) => ({ time: `اليوم ${i + 1}`, title: "", desc: "" }));
  }, [trip.stations, trip.admin_itinerary_plan, isMultiDay, durationDays, trip.customer_description]);

  const [itinerarySteps, setItinerarySteps] = useState<ItineraryStepItem[]>(initialSteps);

  const applyAutoPrice = () => {
    setPriceEdited(false);
    setPrice(String(autoCalculatedTotal));
  };

  const handleSendProposal = () => {
    if (!price || Number(price) <= 0) {
      alert("يرجى إدخال سعر معتمد صالح للرحلة الخاصة.");
      return;
    }
    if (!guide) {
      alert("يرجى اختيار المرشد السياحي للرحلة.");
      return;
    }
    if (itinerarySteps.length === 0) {
      alert("يرجى إضافة محطة واحدة على الأقل في خط سير الرحلة.");
      return;
    }
    if (itinerarySteps.some((st) => !String(st.title || "").trim())) {
      alert("يرجى كتابة عنوان لكل محطة في خط سير الرحلة.");
      return;
    }

    // Convert ItineraryStepItem into normalized structured stations for DelniDB
    const structuredStations = itinerarySteps.map((st, idx) => ({
      station_id: `PTS-${trip.private_trip_id}-${idx + 1}`,
      private_trip_id: trip.private_trip_id,
      day_number: isMultiDay ? (idx < durationDays ? idx + 1 : durationDays) : 1,
      station_order: idx + 1,
      station_title: st.title,
      station_time: st.time,
      station_desc: st.desc || "",
    }));

    const serializedPlan = JSON.stringify(itinerarySteps);
    // Explicit status: "بانتظار تأكيد السائح"
    onSave(
      trip.private_trip_id,
      "بانتظار تأكيد السائح",
      +price,
      serializedPlan,
      guide,
      vehicle,
      selectedHotelIds,
      structuredStations,
      Number(servicesFee) || 0
    );
  };

  return (
    <ModalShell maxWidth="max-w-4xl sm:max-w-5xl" title={`دراسة وجدولة طلب الرحلة الخاصة: ${trip.private_trip_id}`} onClose={onClose}>
      <div className="space-y-5 text-right p-1 sm:p-2">
        {/* Tourist Request Details Card */}
        <div className="p-4 sm:p-5 rounded-2xl bg-slate-50 text-xs space-y-3 border border-slate-200 shadow-2xs">
          <div className="flex justify-between items-center flex-wrap gap-2 pb-2.5 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <span className="font-black text-sm text-foreground">
                <AppIcon name="user" /> العميل: {trip.customer_name || "سائح دلّني"}
              </span>
              {trip.customer_phone && (
                <span className="font-mono text-xs font-bold text-slate-600 bg-white px-2.5 py-0.5 rounded-lg border border-slate-200">
                  <AppIcon name="phone" /> {trip.customer_phone}
                </span>
              )}
            </div>
            <span className="px-3 py-1 rounded-xl bg-primary/10 text-primary font-black text-xs">
              <AppIcon name="timer" /> نظام الجدولة: {isMultiDay ? `متعددة الأيام (${durationDays} أيام)` : "يومية بالساعات (يوم واحد)"}
            </span>
          </div>

          <div className="flex flex-wrap gap-4 text-muted-foreground font-bold">
            <span className="text-slate-800">
              <AppIcon name="calendar" /> تاريخ الانطلاق المفضل: <b className="text-primary font-black">{formatTripDate(trip.preferred_start_date)}</b>
            </span>
            {trip.departure_city && (
              <span className="text-slate-800"><AppIcon name="pin" /> مدينة الانطلاق: <b className="text-primary font-black">{trip.departure_city}</b></span>
            )}
            <span><AppIcon name="users" /> عدد المرافقين: <b className="text-slate-800">{trip.number_of_companions} أفراد</b></span>
            <span><AppIcon name="hourglass" /> مدة الرحلة: <b className="text-slate-800">{trip.duration_days} {trip.duration_days > 1 ? "أيام" : "يوم"}</b></span>
          </div>

          {/* Clean Destinations Tags */}
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <span className="font-black text-slate-900 text-xs"><AppIcon name="landmark" /> المعالم السياحية المستهدفة:</span>
            {trip.places && trip.places.length > 0 ? (
              trip.places.map((pl: any, idx: number) => (
                <span key={idx} className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200 font-bold text-xs flex items-center gap-1">
                  <span><AppIcon name="pin" /></span>
                  <span>{placeLabel(pl)}</span>
                </span>
              ))
            ) : (
              <span className="text-slate-700 font-bold bg-white px-2.5 py-1 rounded-lg border border-slate-200">
                {trip.customer_description || "رحلة خاصة مخصصة"}
              </span>
            )}
          </div>

          {/* Clean Tourist Requirements */}
          <TripNotesBox raw={trip.customer_requirements} />
        </div>

        {/* Tourist Selected Guide Display & Confirmation */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
          <label className="text-xs font-black text-foreground block">
            <AppIcon name="car" /> المرشد السياحي المعين للرحلة:
          </label>
          <select
            value={guide}
            onChange={(e) => setGuide(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-right focus:bg-white transition"
          >
            <option value="">
              {guideOptions === null
                ? "جاري فحص تفرغ المرشدين..."
                : eligibleGuides.length > 0
                  ? "اختر المرشد السياحي المتاح..."
                  : "لا يوجد مرشد متاح في هذه الأيام (كل المرشدين مشغولون برحلات أو خارج أيام عملهم)"}
            </option>
            {eligibleGuides.map((g) => (
              <option key={g.license_number} value={g.license_number}>
                {g.license_number === assignedGuideLic ? "✓ المسند حالياً — " : ""}
                {outsidePlaces(g) ? "لا يعمل في معالم الرحلة — " : ""}
                {g.full_name} ({g.license_number}) — {g.daily_rate ? `${g.daily_rate} د.ل / اليوم` : "السعر غير محدد"} {g.license_number === trip.guide_license_number ? "(اختيار السائح المفضل)" : ""}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-slate-500 font-semibold mt-1">
            تظهر فقط أسماء المرشدين المعتمدين المتاحين كلياً في أيام الرحلة المختارة: غير مسندين لرحلات يومية أو متعددة الأيام أو خاصة متداخلة، وكل أيام الرحلة ضمن أيام عملهم ({eligibleGuides.length} مرشد).
          </p>
          {unavailableGuides.length > 0 && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => setShowUnavailableGuides((s) => !s)}
                className="text-[11px] font-bold text-slate-500 hover:text-slate-800 underline cursor-pointer"
              >
                {showUnavailableGuides ? "إخفاء المرشدين المستبعدين" : `عرض سبب استبعاد ${unavailableGuides.length} مرشدين غير متاحين`}
              </button>
              {showUnavailableGuides && (
                <ul className="mt-1.5 space-y-1 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
                  {unavailableGuides.map((u) => {
                    const gObj = guides.find((x) => x.license_number === u.license_number);
                    return (
                      <li key={u.license_number}>
                        <span className="font-bold text-slate-800">{gObj?.full_name || u.license_number} ({u.license_number}):</span> {u.reason}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
          {requestedGuide && (
            <p className={`text-[11px] font-bold mt-1 ${initialGuideLic ? "text-emerald-700" : "text-amber-700"}`}>
              {initialGuideLic
                ? `✓ تم تثبيت المرشد (${requestedGuide}) بناءً على اختيار السائح.`
                : `المرشد الذي اختاره السائح (${requestedGuide}) غير متاح للرحلات الخاصة (مسند لرحلات يومية أو متعددة الأيام أو في إجازة)، يرجى اختيار مرشد آخر.`}
            </p>
          )}
        </div>

        {/* Vehicle Selection - Admin Duty */}
        <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2">
          <label className="text-xs font-black text-foreground block">
            <AppIcon name="bus" /> سيارة النقل المخصصة (تحديد الإدارة بحسب عدد الركاب والمسار):
          </label>
          <select
            value={vehicle}
            onChange={(e) => setVehicle(e.target.value)}
            className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-right focus:bg-white transition"
          >
            <option value="">{vehicleOptions === null ? "جاري فحص جاهزية المركبات..." : offeredVehicles.length === 0 ? "لا توجد مركبة متاحة كلياً في فترة الرحلة" : "اختر المركبة..."}</option>
            {assignedPlate && !assignedUnavailable && !vehicles.some((v) => String(v.plate_number) === assignedPlate) && (
              <option value={assignedPlate}>
                {(trip as any).vehicle_model || "المركبة"} ({assignedPlate}) — المسندة حالياً
              </option>
            )}
            {offeredVehicles.map((v) => (
              <option key={v.plate_number} value={v.plate_number}>
                {v.vehicle_type} ({v.plate_number}) — {v.company_name} — سعة {v.capacity || "—"} ركاب — {v.daily_rate} د.ل / اليوم
              </option>
            ))}
          </select>
          {vehicleOptions && (
            <p className="text-[11px] font-bold text-slate-500">
              ✓ تظهر فقط المركبات المتاحة كلياً طوال فترة الرحلة ({offeredVehicles.length} من {vehicleOptions.length}): جاهزة، سائقها على رأس عمله ورخصته سارية، مقاعدها تكفي، وغير مسندة لرحلة أخرى.
            </p>
          )}
          {assignedUnavailable && (
            <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              <AppIcon name="alert" /> المركبة المسندة سابقاً ({assignedPlate}) لم تعد متاحة: {assignedUnavailable.reason} — يرجى اختيار مركبة أخرى.
            </p>
          )}
          {unavailableVehicles.length > 0 && (
            <div className="text-[11px]">
              <button type="button" onClick={() => setShowUnavailable((v) => !v)} className="font-bold text-slate-500 hover:text-slate-700 cursor-pointer">
                {showUnavailable ? "▴ إخفاء" : "▾ عرض"} المركبات غير المتاحة وسببها ({unavailableVehicles.length})
              </button>
              {showUnavailable && (
                <ul className="mt-1.5 space-y-1">
                  {unavailableVehicles.map((o) => {
                    const v = vehicles.find((x) => String(x.plate_number) === o.plate_number);
                    return (
                      <li key={o.plate_number} className="flex gap-2 rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-slate-600 font-semibold">
                        <span className="font-black text-slate-800 shrink-0">{v?.vehicle_type || "مركبة"} ({o.plate_number})</span>
                        <span className="min-w-0">{o.reason}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {/* Live Vehicle Preview Card with Inspect Modal Trigger */}
          {selectedVehicle && (
            <div className="p-3.5 rounded-xl bg-teal-50/70 border border-teal-200 flex items-center justify-between gap-3 flex-wrap mt-2">
              <div className="flex items-center gap-3">
                <span className="p-2 rounded-xl bg-teal-100 text-teal-900 text-xl"><AppIcon name="bus" /></span>
                <div>
                  <div className="font-black text-xs text-teal-950">
                    {selectedVehicle.vehicle_type} — {selectedVehicle.company_name}
                  </div>
                  <div className="text-[11px] text-teal-800 flex items-center gap-2 mt-0.5 font-bold">
                    <span className="font-mono">لوحة: {selectedVehicle.plate_number}</span>
                    <span>•</span>
                    <span>سعة {selectedVehicle.capacity || 25} راكب</span>
                    <span>•</span>
                    <span>{selectedVehicle.daily_rate} د.ل / اليوم</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInspectVehicle({
                    plate_number: selectedVehicle.plate_number,
                    vehicle_type: selectedVehicle.vehicle_type,
                    capacity: selectedVehicle.capacity ?? undefined,
                    daily_rate: selectedVehicle.daily_rate ?? undefined,
                    company_name: selectedVehicle.company_name ?? undefined,
                    vehicle_status: selectedVehicle.status || "جاهزة",
                  });
                }}
                className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-black text-xs cursor-pointer shadow-xs transition flex items-center gap-1.5"
              >
                <span><AppIcon name="eye" /></span>
                <span>فحص مواصفات وتفاصيل المركبة</span>
              </button>
            </div>
          )}
        </div>

        {inspectVehicle && (
          <VehicleDetailsModal vehicle={inspectVehicle} onClose={() => setInspectVehicle(null)} />
        )}

        {/* Multi-Hotel Selection - Admin Duty (M:N Relational Table: hotels_trip_private) */}
        <div className="p-3.5 rounded-xl border border-teal-200 bg-teal-50/40 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-teal-900 flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-[#00736F]" aria-hidden="true" />
              <span>تخصيص أماكن الإقامة والفنادق المقترحة (يمكن اختيار أكثر من فندق):</span>
            </label>
            <span className="text-[11px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
              {selectedHotelIds.length} فنادق مختارة
            </span>
          </div>
          <p className="text-[11px] text-slate-500">
            اختر الفنادق المعتمدة التي سيقيم فيها السائح خلال مسار الرحلة لتظهر في جدوله المقترح:
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-1">
            {hotels.map((h) => {
              const hid = h.hotel_id || h.id;
              const isSelected = selectedHotelIds.includes(hid);
              return (
                <div
                  key={hid}
                  onClick={() => {
                    setSelectedHotelIds((prev) =>
                      prev.includes(hid) ? prev.filter((id) => id !== hid) : [...prev, hid]
                    );
                  }}
                  className={`p-2 rounded-lg border text-xs cursor-pointer transition flex items-center justify-between ${
                    isSelected
                      ? "bg-white border-teal-600 shadow-xs ring-1 ring-teal-600 font-bold"
                      : "bg-white/80 border-slate-200 hover:bg-white text-slate-700"
                  }`}
                >
                  <div className="min-w-0 pr-1">
                    <div className="truncate font-black text-[11px] text-slate-900">{h.name}</div>
                    <div className="text-[11px] text-slate-500 flex items-center gap-1">
                      <span><AppIcon name="pin" /> {h.city}</span>
                      <span>•</span>
                      <span>{"★".repeat(h.stars || 4)}</span>
                    </div>
                  </div>
                  <span className={`w-4 h-4 rounded flex items-center justify-center text-[11px] font-black shrink-0 ${
                    isSelected ? "bg-teal-600 text-white" : "border border-slate-300"
                  }`}>
                    {isSelected ? "✓" : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Services Fee */}
        <div>
          <label className="text-xs font-black text-foreground mb-1 block">
            <AppIcon name="wrench" /> مصروفات الخدمات المقدمة (لوجستيات، تصاريح، ضيافة) (د.ل):
          </label>
          <input
            type="number"
            value={servicesFee}
            onChange={(e) => setServicesFee(e.target.value)}
            className="w-full h-10 px-3 rounded-xl border border-border bg-white text-xs font-bold text-right"
          />
        </div>

        {/* Breakdown Calculation Box */}
        <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/60 text-xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-black text-emerald-900"><AppIcon name="receipt" /> تفاصيل جمع الحسبة التلقائية:</span>
            <button
              type="button"
              onClick={applyAutoPrice}
              className="text-[11px] font-black text-emerald-700 underline hover:text-emerald-900 cursor-pointer"
            >
              <AppIcon name="refresh" /> تطبيق السعر المحسوب في الإجمالي
            </button>
          </div>
          <div className="text-muted-foreground space-y-1">
            <div className="flex justify-between">
              <span>مصروفات المرشد ({guideDailyRate} د.ل × {durationDays} يوم):</span>
              <span className="font-bold text-foreground">{totalGuideCost} د.ل</span>
            </div>
            <div className="flex justify-between">
              <span>مصروفات سيارة النقل ({vehicleDailyRate} د.ل × {durationDays} يوم):</span>
              <span className="font-bold text-foreground">{totalVehicleCost} د.ل</span>
            </div>
            <div className="flex justify-between">
              <span>مصروفات الخدمات اللوجستية:</span>
              <span className="font-bold text-foreground">{servCost} د.ل</span>
            </div>
            <div className="flex justify-between border-t border-emerald-200/80 pt-1.5 font-black text-emerald-900">
              <span>المجموع الكلي التقديري:</span>
              <span className="text-sm font-black">{autoCalculatedTotal} د.ل</span>
            </div>
          </div>
        </div>

        <Field
          label="السعر الإجمالي النهائي المعروض للسائح (د.ل) *"
          type="number"
          value={price}
          onChange={(v: string) => {
            setPrice(v);
            setPriceEdited(true);
          }}
        />
        <p className="text-[11px] font-semibold -mt-2 text-slate-500">
          {priceEdited
            ? "تم تعديل السعر يدوياً. اضغط «تطبيق السعر المحسوب» للعودة إلى الحساب التلقائي."
            : "يُحسب السعر تلقائياً من أجر المرشد وسعر المركبة لكل يوم ومصروفات الخدمات، ويمكنك تعديله."}
        </p>

        {/* REUSED ITINERARY TIMELINE EDITOR */}
        <div className="pt-2 border-t border-border">
          <div className="mb-2">
            <span className="text-xs font-black text-foreground flex items-center gap-1.5">
              <span><AppIcon name="compass" /></span>
              <span>إعداد جدول محطات الرحلة المقترح ({isMultiDay ? "آلية الرحلات متعددة الأيام بالأيام" : "آلية الرحلات اليومية بالساعات"}):</span>
            </span>
            <p className="text-[11px] text-muted-foreground">
              {isMultiDay
                ? "يتم تنظيم المحطات حسب الأيام لكل يوم مساره وأنشطته الخاصة."
                : "يتم جدولة المحطات بالساعات وتوقيت ومسار كل محطة بدقة."}
            </p>
          </div>
          <TripItineraryTimelineEditor
            steps={itinerarySteps}
            onChange={setItinerarySteps}
            mode={isMultiDay ? "days" : "time"}
          />
        </div>

        <div className="flex gap-2 justify-end pt-3 border-t border-border">
          <button
            type="button"
            onClick={async () => {
              if (await platformConfirm("هل تريد بالتأكيد رفض طلب هذه الرحلة الخاصة؟")) {
                onSave(trip.private_trip_id, "مرفوضة من الأدمن");
              }
            }}
            className="px-4 h-10 border border-red-200 text-red-600 rounded-xl font-black text-xs hover:bg-red-50 cursor-pointer"
          >
            رفض الطلب
          </button>
          <button
            type="button"
            onClick={handleSendProposal}
            className="px-5 h-10 bg-gradient-sea text-white rounded-xl font-black text-xs shadow-glow hover:opacity-95 cursor-pointer flex items-center gap-2"
          >
            <span>↗</span>
            <span>اعتماد الجدول وإرسال العرض المقترح للسائح ({price} د.ل)</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}


function HotelModal({
  title,
  hotel,
  onClose,
  onSave,
  existingHotels = [],
}: {
  title: string;
  hotel?: Hotel;
  onClose: () => void;
  onSave: (h: any) => Promise<string | null>;
  existingHotels?: Hotel[];
}) {
  const isNew = !hotel;
  const [hotelIdInput, setHotelIdInput] = useState(hotel?.hotel_id || hotel?.id || "");
  const [propertyType, setPropertyType] = useState<string>(hotel?.property_type || "hotel");
  const [name, setName] = useState(hotel?.name || "");
  const [city, setCity] = useState(hotel?.city || "");
  const [address, setAddress] = useState(hotel?.address || "");
  const [phone, setPhone] = useState(hotel?.phone || "");
  const [stars, setStars] = useState(hotel?.stars ? Number(hotel.stars) : 0);
  const [status, setStatus] = useState<"نشط" | "موقوف">(hotel?.partnership_status === "موقوف" ? "موقوف" : "نشط");
  const [discountPct, setDiscountPct] = useState<number | "">(hotel?.discount_percentage ?? "");
  const [description, setDescription] = useState(hotel?.description || "");
  const [mapsUrl, setMapsUrl] = useState(hotel?.google_maps_url || "");
  // A ready-made text the admin edits (hours, check-in/out)
  const [workingHours, setWorkingHours] = useState(hotel?.working_hours || "خدمة استقبال 24/7 (تسجيل وصول 14:00 - مغادرة 12:00)");
  const [amenities, setAmenities] = useState<string[]>(hotel?.amenities || []);

  // Local (Libya) date, not UTC
  const todayStr = new Date().toLocaleDateString("en-CA");
  const [contractStartDate] = useState(hotel?.contract_start_date || todayStr);
  const [contractEndDate, setContractEndDate] = useState(hotel?.contract_end_date || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // No default photos: the admin uploads the hotel's own
  const [p1, setP1] = useState(hotel?.hotel_photo_1 || "");
  const [p2, setP2] = useState(hotel?.hotel_photo_2 || "");
  const [p3, setP3] = useState(hotel?.hotel_photo_3 || "");
  const [p4, setP4] = useState(hotel?.hotel_photo_4 || "");
  const [p5, setP5] = useState(hotel?.hotel_photo_5 || "");

  const propertyOptions = [
    { id: "hotel", label: "فندق فاخر", icon: <Building2 className="w-4 h-4 text-[#00736F] shrink-0" aria-hidden="true" />, desc: "فنادق مصنفة وضيافة راقية ومتميزة" },
    { id: "resort", label: "منتجع سياحي", icon: <Umbrella className="w-4 h-4 text-[#00736F] shrink-0" aria-hidden="true" />, desc: "منتجعات ساحلية واستجمام وشواطئ" },
    { id: "apartment", label: "شقق فندقية", icon: <Landmark className="w-4 h-4 text-[#00736F] shrink-0" aria-hidden="true" />, desc: "أجنحة وشقق مفروشة بخصوصية عائلية" },
    { id: "heritage", label: "مخيمات صحراوية", icon: <Tent className="w-4 h-4 text-[#00736F] shrink-0" aria-hidden="true" />, desc: "إقامة صحراوية وتخييم أصيل في الواحات والصحراء" },
  ];

  const libyanCities = [
    "طرابلس", "بنغازي", "مصراتة", "الزاوية", "غدامس", "أوباري",
    "سبها", "شحات", "الخمس", "زوارة", "درنة", "طبرق", "البيضاء", "صبراتة"
  ];

  const availableAmenities = [
    { id: "مسبح", icon: <Waves className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "واي فاي", icon: <Wifi className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "موقف", icon: <CarFront className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "خدمة غرف", icon: <ConciergeBell className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "صالة رياضية", icon: <Dumbbell className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "إطلالة بحرية", icon: <Waves className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "شاطئ خاص", icon: <Umbrella className="w-3.5 h-3.5" aria-hidden="true" /> },
    { id: "مطعم فاخر", icon: <UtensilsCrossed className="w-3.5 h-3.5" aria-hidden="true" /> },
  ];

  const toggleAmenity = (id: string) => {
    setAmenities(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleEnterKeyNext = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault();
      const form = (e.target as HTMLElement).closest("form");
      if (!form) return;
      const elements = Array.from(
        form.querySelectorAll<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button[type="button"]'
        )
      );
      const currentIndex = elements.indexOf(e.target as HTMLElement);
      if (currentIndex > -1 && currentIndex < elements.length - 1) {
        elements[currentIndex + 1].focus();
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanId = hotelIdInput.trim();
    if (!cleanId) {
      setErrorMsg("يرجى إدخال رقم البلدية");
      return;
    }

    // Unique Primary Key Check
    const isDup = existingHotels.some(
      h => (String(h.hotel_id || h.id).trim() === cleanId) && h.id !== hotel?.id
    );
    if (isDup) {
      setErrorMsg(`رقم البلدية (${cleanId}) مسجل مسبقاً لفندق آخر`);
      return;
    }

    // Strict Field Validations
    if (!name.trim() || name.trim().length < 3) {
      setErrorMsg("يرجى إدخال اسم مكان الإقامة الرسمي بدقة (3 أحرف على الأقل)");
      return;
    }
    if (!city.trim()) {
      setErrorMsg("يرجى اختيار المدينة");
      return;
    }
    if (!stars) {
      setErrorMsg("يرجى اختيار التصنيف الفندقي (عدد النجوم)");
      return;
    }
    if (!LIBYAN_MOBILE_OR_LANDLINE.test(phone.trim())) {
      setErrorMsg("رقم الهاتف يجب أن يبدأ بـ 09 أو 021 ويتكون من 10 أرقام (مثال: 0912345678 أو 0213330044)");
      return;
    }
    if (!contractEndDate) {
      setErrorMsg("يرجى تحديد تاريخ نهاية العقد مع المنشأة");
      return;
    }
    if (contractEndDate < contractStartDate) {
      setErrorMsg("تاريخ نهاية العقد لا يمكن أن يكون قبل تاريخ بداية العقد");
      return;
    }
    if (isNewPastDate(contractEndDate, hotel?.contract_end_date)) {
      setErrorMsg("تاريخ نهاية العقد يجب أن يكون تاريخاً قادماً.");
      return;
    }
    if (!description.trim() || description.trim().length < 5) {
      setErrorMsg("يرجى كتابة وصف ونبذة تعريفية وافية عن مكان الإقامة");
      return;
    }
    if (!workingHours.trim()) {
      setErrorMsg("يرجى تحديد أوقات العمل والاستقبال");
      return;
    }
    if (discountPct === "" || Number(discountPct) < 0 || Number(discountPct) > 100) {
      setErrorMsg("نسبة الخصم يجب أن تكون بين 0% و 100%");
      return;
    }
    if (!p1 || !p2 || !p3 || !p4 || !p5) {
      setErrorMsg("يرجى استكمال رفع الصور الخمسة بالكامل لمكان الإقامة");
      return;
    }

    setSaving(true);
    const saveError = await onSave({
      id: cleanId,
      hotel_id: cleanId,
      name: name.trim(),
      property_type: propertyType,
      city: city.trim(),
      address: address.trim(),
      phone: phone.trim(),
      whatsapp: phone.trim(),
      stars: Number(stars),
      partnership_status: status,
      contract_start_date: contractStartDate,
      contract_end_date: contractEndDate,
      discount_percentage: Number(discountPct),
      description: description.trim(),
      google_maps_url: mapsUrl.trim(),
      working_hours: workingHours.trim(),
      amenities,
      hotel_photo_1: p1,
      hotel_photo_2: p2 || p1,
      hotel_photo_3: p3 || p1,
      hotel_photo_4: p4 || p1,
      hotel_photo_5: p5 || p1,
      isNew,
    });
    setSaving(false);
    if (saveError) setErrorMsg("لم يتم الحفظ: " + saveError);
  };

  return (
    <ModalShell title={title} onClose={onClose} maxWidth="max-w-3xl">
      <form className="space-y-4 text-right p-1" onSubmit={handleSubmit} onKeyDown={handleEnterKeyNext}>
        {/* Validation Error Alert Banner */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border-2 border-red-300 text-red-800 text-xs font-black flex items-center justify-between gap-2 shadow-xs animate-in fade-in duration-200">
            <span className="flex items-center gap-2">
              <span className="text-base"><AppIcon name="alert" /></span>
              <span>{errorMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-500 hover:text-red-800 font-black px-2 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Notice Banner */}
        <div className="p-3.5 rounded-2xl bg-teal-50/90 border border-teal-200 text-xs text-[#00736F] flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="font-black text-sm flex items-center gap-1.5"><Building2 className="w-4 h-4 text-[#00736F]" aria-hidden="true" /><span>إدارة عقد وبيانات مكان الإقامة:</span></span>
            <p className="text-[11px] text-teal-900/90 font-medium">
              يبدأ العقد تلقائياً من يوم التسجيل.
            </p>
          </div>
          {discountPct !== "" && (
            <span className="px-2.5 py-1 rounded-xl bg-[#00736F] text-white text-[11px] font-black shrink-0">
              خصم {discountPct}% معتمد
            </span>
          )}
        </div>

        {/* Municipal ID (primary key) */}
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-800 block">رقم البلدية *</label>
          <input
            type="text"
            value={hotelIdInput}
            onChange={(e) => {
              setHotelIdInput(e.target.value);
              setErrorMsg(null);
            }}
            disabled={!isNew}
            className={`w-full h-11 px-3.5 rounded-xl border text-xs font-bold text-right transition ${
              !isNew
                ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed"
                : "bg-white text-slate-900 border-slate-200 focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/10"
            }`}
          />
        </div>

        {/* Contract Dates & Activity Status */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-800 block">
              <AppIcon name="file" /> فترة العقد وحالة النشاط بالمنصة:
            </label>
            <span className="text-[11px] font-bold text-slate-500">
              * البداية تلقائياً من يوم التسجيل
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                <AppIcon name="calendar" /> تاريخ بداية العقد (يوم التسجيل)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={contractStartDate || todayStr}
                  readOnly
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-800 text-right outline-none cursor-default font-mono select-none"
                />
                <span className="absolute left-2.5 top-2.5 text-[11px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-black">
                  تلقائي
                </span>
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                <AppIcon name="flag" /> تاريخ نهاية العقد <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={contractEndDate}
                onChange={e => {
                  setContractEndDate(e.target.value);
                  setErrorMsg(null);
                }}
                min={minFutureDate(hotel?.contract_end_date)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 text-right outline-none focus:border-[#00736F] font-mono focus:ring-1 focus:ring-[#00736F]"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                <AppIcon name="zap" /> حالة المنشأة والعرض بالمنصة
              </label>
              <div className="grid grid-cols-2 gap-1.5 h-10 p-1 bg-slate-200/80 rounded-xl">
                <button
                  type="button"
                  onClick={() => setStatus("نشط")}
                  className={`h-full rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    status === "نشط"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${status === "نشط" ? "bg-white" : "bg-emerald-500"}`} />
                  <span>نشط</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatus("موقوف")}
                  className={`h-full rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    status === "موقوف"
                      ? "bg-red-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${status === "موقوف" ? "bg-white" : "bg-red-500"}`} />
                  <span>موقوف</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Category Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-800 flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" /><span>نوع مكان الإقامة (التصنيف بالمنصة):</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {propertyOptions.map((opt) => {
              const isSelected = propertyType === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => setPropertyType(opt.id)}
                  className={`p-3 rounded-2xl border cursor-pointer transition text-center space-y-1 select-none ${
                    isSelected
                      ? "border-2 border-[#00736F] bg-teal-50/80 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="inline-flex items-center justify-center gap-1.5 text-sm font-black text-slate-900">{opt.icon}<span>{opt.label}</span></div>
                  <div className="text-[11px] text-slate-500 leading-tight">{opt.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Basic Details */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-6">
            <Field label="اسم مكان الإقامة الرسمي *" value={name} onChange={v => { setName(v); setErrorMsg(null); }} />
          </div>
          <div className="sm:col-span-3">
            <label className="text-xs font-bold text-foreground mb-1 block">المدينة *</label>
            <select
              value={city}
              onChange={e => setCity(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-right outline-none focus:border-[#00736F] bg-white"
            >
              <option value="">اختر المدينة</option>
              {libyanCities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="text-xs font-bold text-foreground mb-1 block">التصنيف الفندقي *</label>
            <select
              value={stars}
              onChange={e => setStars(Number(e.target.value))}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-right outline-none focus:border-[#00736F] bg-white"
            >
              <option value={0}>اختر التصنيف</option>
              <option value={5}>5 نجوم (فاخر)</option>
              <option value={4}>4 نجوم (ممتاز)</option>
              <option value={3}>3 نجوم (جيد جداً)</option>
              <option value={2}>2 نجوم (اقتصادي)</option>
              <option value={1}>نجمة واحدة</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          <LibyanPhoneField label="رقم الهاتف للتواصل والواتساب *" allowLandline value={phone} onChange={v => { setPhone(v); setErrorMsg(null); }} />
          <div>
            <label className="text-xs font-bold text-foreground mb-1 block">
              <AppIcon name="tag" /> نسبة خصم رواد دلّني (%)
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={discountPct}
                placeholder="اتركها فارغة إن لم يوجد خصم"
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  // digits only, 0–100; an empty box means no discount
                  const digits = e.target.value.replace(/[^0-9٠-٩]/g, "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
                  setDiscountPct(digits === "" ? "" : Math.min(100, Number(digits)));
                }}
                className="w-full h-10 ps-3 pe-9 rounded-xl border border-slate-200 text-xs font-bold text-right outline-none focus:border-[#00736F] bg-white font-mono"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-black pointer-events-none">%</span>
            </div>
          </div>
        </div>

        <Field label="أوقات العمل وتسجيل الوصول والمغادرة *" value={workingHours} onChange={setWorkingHours} />

        <div>
          <label className="text-xs font-bold text-foreground mb-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" /><span>رابط موقع مكان الإقامة على خرائط Google Maps</span>
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={mapsUrl}
              onChange={e => setMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-[#00736F] text-right font-mono"
            />
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 h-10 bg-teal-600 text-white rounded-xl text-xs font-black flex items-center shrink-0 hover:bg-teal-700"
              >
                فتح
              </a>
            )}
          </div>
        </div>

        {/* Amenities */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" /><span>المرافق والخدمات المتاحة:</span>
          </label>
          <div className="flex flex-wrap gap-1.5">
            {availableAmenities.map(am => {
              const isChecked = amenities.includes(am.id);
              return (
                <button
                  type="button"
                  key={am.id}
                  onClick={() => toggleAmenity(am.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    isChecked
                      ? "bg-[#00736F] text-white border-[#00736F] shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {am.icon}
                  <span>{am.id}</span>
                  {isChecked && <Check className="w-3 h-3" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-xs font-bold text-foreground mb-1 flex items-center gap-1.5">
            <FileText className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" /><span>نبذة تعريفية موجزة ومميزات مكان الإقامة *</span>
          </label>
          <textarea
            value={description}
            onChange={e => { setDescription(e.target.value); setErrorMsg(null); }}
            rows={2}
            placeholder="اكتب نبذة تعريفية عن المنشأة، موقعها، الغرف والأجنحة الفاخرة، والإطلالات..."
            className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-right outline-none focus:border-[#00736F] leading-relaxed"
          />
        </div>

        {/* 5 Photos Section */}
        <div className="pt-3 border-t border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-900 flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" /><span>معرض الصور الخمسة لمكان الإقامة (تظهر في الكرت والمعاينة):</span>
            </label>
            <span className="text-[11px] text-slate-500 font-bold">5 صور مطلوبة *</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <ImageFilePicker label="الصورة 1" value={p1} onChange={setP1} />
            <ImageFilePicker label="الصورة 2" value={p2} onChange={setP2} />
            <ImageFilePicker label="الصورة 3" value={p3} onChange={setP3} />
            <ImageFilePicker label="الصورة 4" value={p4} onChange={setP4} />
          </div>
          <div className="max-w-md mx-auto">
            <ImageFilePicker label="الصورة 5" value={p5} onChange={setP5} />
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-11 rounded-xl border border-slate-200 text-slate-700 font-black text-xs hover:bg-slate-50 cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 h-11 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white font-black text-xs shadow-md cursor-pointer transition disabled:opacity-50 flex items-center gap-1.5"
          >
            <span>{saving ? "جارٍ الحفظ..." : "حفظ مكان الإقامة بالدليل ✓"}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function RestaurantModal({
  title,
  restaurant,
  onClose,
  onSave,
  existingRestaurants = [],
}: {
  title: string;
  restaurant?: Restaurant;
  onClose: () => void;
  onSave: (r: any) => Promise<string | null>;
  existingRestaurants?: Restaurant[];
}) {
  const isNew = !restaurant;
  const [facilityIdInput, setFacilityIdInput] = useState(restaurant?.facility_id || restaurant?.id || "");
  const [name, setName] = useState(restaurant?.name || "");
  const [category, setCategory] = useState<string>(restaurant?.category || "traditional");
  const [city, setCity] = useState(restaurant?.city || "طرابلس");
  const [address, setAddress] = useState(restaurant?.address || "");
  const [phone, setPhone] = useState(restaurant?.phone || "");
  const [status, setStatus] = useState<"نشط" | "موقوف">(restaurant?.partnership_status === "موقوف" ? "موقوف" : "نشط");
  const [discountPct, setDiscountPct] = useState<number | "">(restaurant?.discount_percentage ?? "");
  const [workingHours, setWorkingHours] = useState(restaurant?.working_hours || "11:00 ص – 11:30 م");
  const [description, setDescription] = useState(restaurant?.description || "");
  const [mapsUrl, setMapsUrl] = useState(restaurant?.google_maps_url || "");
  // Other branches, each with its own Google Maps link (saved after the restaurant)
  const branches = useBranchRows(restaurant?.facility_id || restaurant?.id);

  // Local (Libya) date, not UTC
  const todayStr = new Date().toLocaleDateString("en-CA");
  const [contractStartDate] = useState(restaurant?.contract_start_date || todayStr);
  const [contractEndDate, setContractEndDate] = useState(restaurant?.contract_end_date || "");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const categoryTypeMap: Record<string, string> = {
    traditional: "مأكولات شعبية وتراثية",
    seafood: "مأكولات بحرية وأسماك",
    cafe: "كافيه ومقهى عصري",
    fastfood: "وجبات سريعة وعالمية",
  };

  const availableFeatures = [
    { id: "واي فاي وإنترنت مجاني", icon: <AppIcon name="signal" /> },
    { id: "مواقف سيارات خاصة", icon: <AppIcon name="car" /> },
    { id: "خدمة دفع إلكتروني (بطاقات)", icon: <AppIcon name="card" /> },
    { id: "جلسات خارجية بالهواء الطلق", icon: <AppIcon name="leaf" /> },
  ];

  const initialFeatures = Array.isArray(restaurant?.features)
    ? restaurant.features
    : typeof restaurant?.features === "string" && restaurant.features.trim()
    ? (restaurant.features as string).split("،").map(s => s.trim())
    : ["واي فاي وإنترنت مجاني", "مواقف سيارات خاصة", "خدمة دفع إلكتروني (بطاقات)", "جلسات خارجية بالهواء الطلق"];

  const [features, setFeatures] = useState<string[]>(initialFeatures);

  const [i1, setI1] = useState(restaurant?.facility_image_1 || "");
  const [i2, setI2] = useState(restaurant?.facility_image_2 || "");
  const [i3, setI3] = useState(restaurant?.facility_image_3 || "");
  const [i4, setI4] = useState(restaurant?.facility_image_4 || "");
  const [i5, setI5] = useState(restaurant?.facility_image_5 || "");

  const categoryOptions = [
    { id: "traditional", label: "مطعم تراثي وشعبي", desc: "أكلات ليبية أصيلة (كسكسي، بازين، مبطن)" },
    { id: "seafood", label: "مأكولات بحرية وأسماك", desc: "أسماك طازجة، جمبري، صيد يومي ومحار" },
    { id: "cafe", label: "كافيه ومقهى عصري", desc: "قهوة مختصة وجلسات هادئة" },
    { id: "fastfood", label: "وجبات سريعة وعالمية", desc: "برجر، بيتزا، شاورما وأطباق عالمية" },
  ];

  const libyanCities = [
    "طرابلس", "بنغازي", "مصراتة", "الزاوية", "غدامس", "أوباري",
    "سبها", "شحات", "الخمس", "زوارة", "درنة", "طبرق", "البيضاء", "صبراتة"
  ];

  const toggleFeature = (id: string) => {
    setFeatures(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleEnterKeyNext = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") {
      e.preventDefault();
      const form = (e.target as HTMLElement).closest("form");
      if (!form) return;
      const elements = Array.from(
        form.querySelectorAll<HTMLElement>(
          'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button[type="button"]'
        )
      );
      const currentIndex = elements.indexOf(e.target as HTMLElement);
      if (currentIndex > -1 && currentIndex < elements.length - 1) {
        elements[currentIndex + 1].focus();
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanId = facilityIdInput.trim();
    if (!cleanId) {
      setErrorMsg("يرجى إدخال رقم البلدية");
      return;
    }

    // Unique Primary Key Check
    const isDup = existingRestaurants.some(
      r => (String(r.facility_id || r.id).trim() === cleanId) && r.id !== restaurant?.id
    );
    if (isDup) {
      setErrorMsg(`رقم البلدية (${cleanId}) مسجل مسبقاً لمنشأة أخرى`);
      return;
    }

    // Strict Field Validations
    if (!name.trim() || name.trim().length < 3) {
      setErrorMsg("يرجى إدخال اسم المطعم أو المقهى بدقة (3 أحرف على الأقل)");
      return;
    }
    if (!city.trim()) {
      setErrorMsg("يرجى اختيار المدينة");
      return;
    }
    if (!LIBYAN_MOBILE_OR_LANDLINE.test(phone.trim())) {
      setErrorMsg("رقم الهاتف يجب أن يبدأ بـ 09 أو 021 ويتكون من 10 أرقام (مثال: 0912345678 أو 0213330044)");
      return;
    }
    if (!contractEndDate) {
      setErrorMsg("يرجى تحديد تاريخ نهاية العقد مع المطعم/المقهى");
      return;
    }
    if (contractEndDate < contractStartDate) {
      setErrorMsg("تاريخ نهاية العقد لا يمكن أن يكون قبل تاريخ بداية العقد");
      return;
    }
    if (isNewPastDate(contractEndDate, restaurant?.contract_end_date)) {
      setErrorMsg("تاريخ نهاية العقد يجب أن يكون تاريخاً قادماً.");
      return;
    }
    if (!description.trim() || description.trim().length < 5) {
      setErrorMsg("يرجى كتابة نبذة تعريفية ووصف وافٍ لقائمة المأكولات والمشروبات");
      return;
    }
    if (!workingHours.trim()) {
      setErrorMsg("يرجى تحديد أوقات وساعات العمل الرسمية");
      return;
    }
    if (Number(discountPct) < 0 || Number(discountPct) > 100) {
      setErrorMsg("نسبة الخصم يجب أن تكون بين 0% و 100%");
      return;
    }
    if (!i1 || !i2 || !i3 || !i4 || !i5) {
      setErrorMsg("يرجى استكمال رفع الصور الخمسة بالكامل للمطعم أو المقهى");
      return;
    }
    const branchError = validateBranchRows(branches.rows);
    if (branchError) {
      setErrorMsg(branchError);
      return;
    }

    setSaving(true);
    const saveError = await onSave({
      id: cleanId,
      facility_id: cleanId,
      name: name.trim(),
      category,
      type: restaurant?.type || categoryTypeMap[category] || "مطعم وكافيه",
      city: city.trim(),
      address: address.trim(),
      phone: phone.trim(),
      whatsapp: phone.trim(),
      discount_percentage: Number(discountPct),
      working_hours: workingHours.trim(),
      features,
      partnership_status: status,
      contract_start_date: contractStartDate,
      contract_end_date: contractEndDate,
      google_maps_url: mapsUrl.trim(),
      description: description.trim(),
      facility_image_1: i1,
      facility_image_2: i2 || i1,
      facility_image_3: i3 || i1,
      facility_image_4: i4 || i1,
      facility_image_5: i5 || i1,
      isNew,
    });
    setSaving(false);
    if (saveError) {
      setErrorMsg("لم يتم الحفظ: " + saveError);
      return;
    }
    const branchErrors = await syncBranchRows(cleanId, branches.rows, branches.original);
    if (branchErrors.length) platformNotify("حُفظ المطعم، لكن لم تُحفظ بعض الفروع:\n" + branchErrors.join("\n"), "error");
  };

  return (
    <ModalShell title={title} onClose={onClose} maxWidth="max-w-3xl">
      <form className="space-y-4 text-right p-1" onSubmit={handleSubmit} onKeyDown={handleEnterKeyNext}>
        {/* Validation Error Alert Banner */}
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border-2 border-red-300 text-red-800 text-xs font-black flex items-center justify-between gap-2 shadow-xs animate-in fade-in duration-200">
            <span className="flex items-center gap-2">
              <span className="text-base"><AppIcon name="alert" /></span>
              <span>{errorMsg}</span>
            </span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="text-red-500 hover:text-red-800 font-black px-2 cursor-pointer"
            >
              ✕
            </button>
          </div>
        )}

        {/* Notice Banner */}
        <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 text-xs text-amber-950 flex items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="font-black text-sm block"><AppIcon name="food" /> إدارة عقد وبيانات المطاعم والمقاهي بالدليل:</span>
            <p className="text-[11px] text-amber-900/90 font-medium">
              يبدأ العقد تلقائياً من يوم التسجيل.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-xl bg-amber-800 text-white text-[11px] font-black shrink-0">
            خصم {discountPct}% لرواد دلّني
          </span>
        </div>

        {/* Municipal ID (primary key) */}
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-800 block">رقم البلدية *</label>
          <input
            type="text"
            value={facilityIdInput}
            onChange={(e) => {
              setFacilityIdInput(e.target.value);
              setErrorMsg(null);
            }}
            disabled={!isNew}
            className={`w-full h-11 px-3.5 rounded-xl border text-xs font-bold text-right transition ${
              !isNew
                ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed"
                : "bg-white text-slate-900 border-slate-200 focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/10"
            }`}
          />
        </div>

        {/* Contract Dates & Activity Status */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-800 block">
              <AppIcon name="file" /> فترة العقد وحالة النشاط بالمنصة:
            </label>
            <span className="text-[11px] font-bold text-slate-500">
              * البداية تلقائياً من يوم التسجيل
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                <AppIcon name="calendar" /> تاريخ بداية العقد (يوم التسجيل)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={contractStartDate || todayStr}
                  readOnly
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-100 text-xs font-bold text-slate-800 text-right outline-none cursor-default font-mono select-none"
                />
                <span className="absolute left-2.5 top-2.5 text-[11px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-black">
                  تلقائي
                </span>
              </div>
            </div>

            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                <AppIcon name="flag" /> تاريخ نهاية العقد <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={contractEndDate}
                onChange={e => {
                  setContractEndDate(e.target.value);
                  setErrorMsg(null);
                }}
                min={minFutureDate(restaurant?.contract_end_date)}
                className="w-full h-10 px-3 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-900 text-right outline-none focus:border-amber-600 font-mono focus:ring-1 focus:ring-amber-600"
              />
            </div>

            <div className="sm:col-span-4">
              <label className="text-[11px] font-bold text-slate-700 block mb-1">
                <AppIcon name="zap" /> حالة المنشأة والعرض بالمنصة
              </label>
              <div className="grid grid-cols-2 gap-1.5 h-10 p-1 bg-slate-200/80 rounded-xl">
                <button
                  type="button"
                  onClick={() => setStatus("نشط")}
                  className={`h-full rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    status === "نشط"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span><AppIcon name="dot" /></span>
                  <span>نشط</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatus("موقوف")}
                  className={`h-full rounded-lg text-xs font-black transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    status === "موقوف"
                      ? "bg-red-600 text-white shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  <span><AppIcon name="dot" /></span>
                  <span>موقوف</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 1. Category Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-black text-slate-800 block">
            <AppIcon name="food" /> تصنيف ونوع المنشأة (مطعم أو كافيه):
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {categoryOptions.map((opt) => {
              const isSelected = category === opt.id;
              return (
                <div
                  key={opt.id}
                  onClick={() => setCategory(opt.id)}
                  className={`p-3 rounded-2xl border cursor-pointer transition text-center space-y-1 select-none ${
                    isSelected
                      ? "border-2 border-amber-600 bg-amber-50/80 shadow-sm"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="text-sm font-black text-slate-900">{opt.label}</div>
                  <div className="text-[11px] text-slate-500 leading-tight">{opt.desc}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Basic Details */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-8">
            <Field label="اسم المطعم أو الكافيه الرسمي *" value={name} onChange={v => { setName(v); setErrorMsg(null); }} />
          </div>
          <div className="sm:col-span-4">
            <label className="text-xs font-bold text-foreground mb-1 block">المدينة *</label>
            <select
              value={city}
              onChange={e => setCity(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 text-xs font-bold text-right outline-none focus:border-amber-600 bg-white"
            >
              {libyanCities.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
          <LibyanPhoneField label="رقم الهاتف للتواصل والواتساب *" allowLandline value={phone} onChange={v => { setPhone(v); setErrorMsg(null); }} />
          <div>
            <label className="text-xs font-bold text-foreground mb-1 block">
              <AppIcon name="tag" /> نسبة خصم رواد دلّني (%)
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="numeric"
                value={discountPct}
                placeholder="اتركها فارغة إن لم يوجد خصم"
                onFocus={(e) => e.target.select()}
                onChange={(e) => {
                  // digits only, 0–100; an empty box means no discount
                  const digits = e.target.value.replace(/[^0-9٠-٩]/g, "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
                  setDiscountPct(digits === "" ? "" : Math.min(100, Number(digits)));
                }}
                className="w-full h-10 ps-3 pe-9 rounded-xl border border-slate-200 text-xs font-bold text-right outline-none focus:border-[#00736F] bg-white font-mono"
              />
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-black pointer-events-none">%</span>
            </div>
          </div>
        </div>

        <Field label="ساعات وأوقات العمل اليومية *" value={workingHours} onChange={setWorkingHours} />

        <div>
          <label className="text-xs font-bold text-foreground mb-1 block">
            <AppIcon name="pin" /> رابط موقع المطعم/المقهى على خرائط Google Maps
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={mapsUrl}
              onChange={e => setMapsUrl(e.target.value)}
              placeholder="https://maps.google.com/?q=..."
              className="flex-1 h-10 px-3 rounded-xl border border-slate-200 text-xs outline-none focus:border-amber-600 text-right font-mono"
            />
            {mapsUrl && (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 h-10 bg-amber-600 text-white rounded-xl text-xs font-black flex items-center shrink-0 hover:bg-amber-700"
              >
                <AppIcon name="map" /> فتح ↗
              </a>
            )}
          </div>
        </div>

        <RestaurantBranchesField rows={branches.rows} onChange={branches.setRows} mainCity={city} />

        {/* Features */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800 block">
            <AppIcon name="leaf" /> الخدمات والمميزات المتاحة:
          </label>
          <div className="flex flex-wrap gap-1.5">
            {availableFeatures.map(f => {
              const isChecked = features.includes(f.id);
              return (
                <button
                  type="button"
                  key={f.id}
                  onClick={() => toggleFeature(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer border ${
                    isChecked
                      ? "bg-amber-700 text-white border-amber-700 shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span>{f.icon}</span>
                  <span>{f.id}</span>
                  {isChecked && <span className="text-[11px]">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="text-xs font-bold text-foreground mb-1 block">
            <AppIcon name="pen" /> نبذة تعريفية ووصف لقائمة المأكولات والمشروبات *
          </label>
          <textarea
            value={description}
            onChange={e => { setDescription(e.target.value); setErrorMsg(null); }}
            rows={2}
            placeholder="اكتب نبذة عن أصناف الطعام، جودة المكونات، الأجواء العامة، والجلسات..."
            className="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-right outline-none focus:border-amber-600 leading-relaxed"
          />
        </div>

        {/* 5 Photos Section */}
        <div className="pt-3 border-t border-slate-200 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-slate-900 block">
              <AppIcon name="image" /> معرض الصور الخمسة للمنشأة (تظهر في الكرت والمعاينة):
            </label>
            <span className="text-[11px] text-slate-500 font-bold">5 صور مطلوبة *</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <ImageFilePicker label="الصورة 1" value={i1} onChange={setI1} />
            <ImageFilePicker label="الصورة 2" value={i2} onChange={setI2} />
            <ImageFilePicker label="الصورة 3" value={i3} onChange={setI3} />
            <ImageFilePicker label="الصورة 4" value={i4} onChange={setI4} />
          </div>
          <div className="max-w-md mx-auto">
            <ImageFilePicker label="الصورة 5" value={i5} onChange={setI5} />
          </div>
        </div>

        {/* Submit Actions */}
        <div className="flex gap-2 justify-end pt-3 border-t border-slate-200">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-11 rounded-xl border border-slate-200 text-slate-700 font-black text-xs hover:bg-slate-50 cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 h-11 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white font-black text-xs shadow-md cursor-pointer transition disabled:opacity-50 flex items-center gap-1.5"
          >
            <span>{saving ? "جارٍ الحفظ..." : "حفظ المطعم / المقهى ✓"}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

const LANDMARK_REGIONS = [
  "المنطقة الغربية (ساحل البحر المتوسط)",
  "المنطقة الشرقية (الجبل الأخضر والساحل)",
  "المنطقة الجنوبية (الصحراء الكبرى والواحات)",
];

function AttractionModal({
  title,
  attraction,
  existingAttractions,
  onClose,
  onSave,
}: {
  title: string;
  attraction?: Attraction;
  existingAttractions?: Attraction[];
  onClose: () => void;
  onSave: (a: any) => void;
}) {
  const isEditing = !!attraction;
  const [municipalityId, setMunicipalityId] = useState(
    attraction?.place_id || attraction?.municipality_code || attraction?.id || ""
  );
  const [cityName, setCityName] = useState(
    attraction?.city || ""
  );
  const [region, setRegion] = useState(LANDMARK_REGIONS.includes(attraction?.region || "") ? attraction!.region! : "");
  const [category, setCategory] = useState(attraction?.category || "");
  const [desc, setDesc] = useState(attraction?.description || "");
  const [highlights, setHighlights] = useState(
    Array.isArray(attraction?.highlights)
      ? attraction.highlights.join("، ")
      : attraction?.highlights || ""
  );
  // Coordinates & Google Maps
  const [lat, setLat] = useState(attraction?.latitude ? String(attraction.latitude) : "");
  const [lng, setLng] = useState(attraction?.longitude ? String(attraction.longitude) : "");
  const [mapsUrl, setMapsUrl] = useState(attraction?.google_maps_url || "");

  // Main photo (no default image: it must be chosen)
  const [imgMain, setImgMain] = useState(attraction?.place_image || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanMunId = String(municipalityId || "").trim();
    if (!cleanMunId) return alert("يرجى إدخال رمز المعلم.");
    if (!isEditing && existingAttractions?.some((a) => String(a.place_id || a.id).trim().toLowerCase() === cleanMunId.toLowerCase())) {
      return alert(`رمز المعلم (${cleanMunId}) مستخدم لمعلم آخر، يرجى اختيار رمز مختلف.`);
    }
    // Every field is required; nothing is filled with default text, images or coordinates
    const highlightList = highlights.split(/[،,\n]+/).map((h) => h.trim()).filter(Boolean);
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!cityName.trim()) return alert("يرجى إدخال اسم المدينة السياحية.");
    if (!region) return alert("يرجى اختيار المنطقة الجغرافية.");
    if (!category) return alert("يرجى اختيار التصنيف السياحي.");
    if (highlightList.length === 0) return alert("يرجى إدخال أبرز المحطات والمعالم في المدينة (محطة واحدة على الأقل).");
    if (desc.trim().length < 20) return alert("يرجى كتابة وصف للمعلم لا يقل عن 20 حرفاً.");
    if (!lat.trim() || !lng.trim() || isNaN(latNum) || isNaN(lngNum) || Math.abs(latNum) > 90 || Math.abs(lngNum) > 180) {
      return alert("يرجى إدخال خط العرض وخط الطول بأرقام صحيحة.");
    }
    if (!imgMain) return alert("يرجى اختيار صورة المعلم السياحي.");

    onSave({
      id: cleanMunId,
      place_id: cleanMunId,
      city: cityName.trim(),
      region,
      category,
      description: desc.trim(),
      highlights: highlightList,
      place_image: imgMain,
      latitude: latNum,
      longitude: lngNum,
    });
  };

  return (
    <ModalShell title={title} onClose={onClose} maxWidth="max-w-4xl">
      <form className="space-y-4 text-right max-h-[82vh] overflow-y-auto px-2" onSubmit={handleSubmit}>
        {/* 1. Landmark code */}
        <div>
          <label className="text-xs font-bold mb-1 block text-foreground">رمز المعلم *</label>
          <input
            type="text"
            value={municipalityId}
            onChange={(e) => setMunicipalityId(e.target.value)}
            placeholder="مثال: KHO-001"
            disabled={isEditing}
            className={`w-full h-10 px-3 rounded-xl border text-sm font-bold text-right outline-none transition ${
              isEditing ? "bg-slate-100 text-slate-500 border-slate-300 cursor-not-allowed" : "bg-white border-border focus:border-primary"
            }`}
            required
          />
        </div>

        {/* 2. Tourist city */}
        <div className="space-y-3 pt-1">
          <Field
            label="المدينة السياحية *"
            value={cityName}
            onChange={setCityName}
            placeholder="مثال: الخمس، صبراتة، طرابلس، شحات، غدامس"
            required
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold mb-1 block text-foreground">المنطقة الجغرافية *</label>
              <select
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-xl border border-border bg-white text-xs font-semibold text-right outline-none focus:border-primary"
              >
                <option value="">اختر المنطقة</option>
                {LANDMARK_REGIONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold mb-1 block text-foreground">التصنيف السياحي *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                required
                className="w-full h-10 px-3 rounded-xl border border-border bg-white text-xs font-semibold text-right outline-none focus:border-primary"
              >
                <option value="">اختر التصنيف</option>
                <option value="آثار تاريخية ورومانية">آثار تاريخية ورومانية</option>
                <option value="واحات صحراوية">واحات وكثبان صحراوية</option>
                <option value="مدن قديمة وقلاع">مدن قديمة وتراث عريق</option>
                <option value="طبيعة وجبال">طبيعة وجبال وشواطئ</option>
                <option value="متاحف ومعالم حضارية">متاحف ومعالم حضارية</option>
              </select>
            </div>
          </div>


          <div>
            <label className="text-xs font-bold mb-1 block text-foreground">
              أبرز المحطات والمعالم في المدينة * (افصل بينها بفاصلة)
            </label>
            <input
              type="text"
              value={highlights}
              onChange={(e) => setHighlights(e.target.value)}
              required
              placeholder="مثال: المسرح الروماني الكبير، قوس سيبتيموس سيفيروس، الحمامات الأثرية"
              className="w-full h-10 px-3 rounded-xl border border-border text-xs font-semibold text-right outline-none focus:border-primary"
            />
          </div>

          <div>
            <label className="text-xs font-bold mb-1 block text-foreground">
              وصف المعلم * (20 حرفاً على الأقل)
            </label>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={4}
              placeholder="اكتب وصفاً ثرياً وموثقاً للمعلم السياحي ومميزاته الجغرافية والتاريخية..."
              className="w-full p-3 rounded-xl border border-border text-xs font-semibold text-right outline-none focus:border-primary leading-relaxed"
            />
          </div>
        </div>

        {/* 3. Coordinates & Google Maps */}
        <div className="pt-3 border-t border-border space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-black text-foreground block"><AppIcon name="pin" /> الإحداثيات الجغرافية *</label>
            <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
              ✓ يُولّد رابط الخريطة تلقائياً
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field
              label="خط العرض (Latitude)"
              value={lat}
              onChange={(val) => {
                setLat(val);
                if (val && lng) setMapsUrl(`https://maps.google.com/?q=${val},${lng}`);
              }}
              placeholder="مثال: 32.6381"
            />
            <Field
              label="خط الطول (Longitude)"
              value={lng}
              onChange={(val) => {
                setLng(val);
                if (lat && val) setMapsUrl(`https://maps.google.com/?q=${lat},${val}`);
              }}
              placeholder="مثال: 14.2936"
            />
          </div>
          <p className="text-[11px] text-slate-500">
            <AppIcon name="idea" /> يتم عرض موقع المعلم على الخريطة التفاعلية وتوليد رابط خرائط Google تلقائياً.
          </p>
        </div>

        {/* 4. Photo */}
        <div className="pt-3 border-t border-border space-y-3">
          <label className="text-xs font-black text-foreground block"><AppIcon name="camera" /> صورة المعلم السياحي *</label>
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <ImageFilePicker label="الصورة الرئيسية للمعلم السياحي" value={imgMain} onChange={setImgMain} />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 justify-end pt-3 border-t border-border sticky bottom-0 bg-white py-2">
          <button
            type="button"
            onClick={onClose}
            className="px-5 h-11 rounded-xl border border-border hover:bg-muted font-black text-xs transition cursor-pointer"
          >
            إلغاء
          </button>
          <button
            type="submit"
            className="px-6 h-11 rounded-xl bg-gradient-sea hover:opacity-95 text-white font-black text-xs shadow-glow transition cursor-pointer flex items-center gap-2"
          >
            <span><AppIcon name="save" /></span>
            <span>{isEditing ? "حفظ التعديلات" : "إضافة المعلم السياحي"}</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ============ TOURIST DETAILS MODAL ============ */
function TouristDetailsModal({
  tourist,
  isLoading,
  onClose,
  onToggleStatus,
}: {
  tourist: any;
  isLoading: boolean;
  onClose: () => void;
  onToggleStatus: (touristId: string, currentStatus: string) => void;
}) {
  const isRestricted = tourist.account_status === "مقيّد";
  const dailyBookings = tourist.daily_bookings || [];
  const weeklyBookings = tourist.weekly_bookings || [];
  const reviews = tourist.reviews || [];
  const totalBookings = dailyBookings.length + weeklyBookings.length;

  return (
    <ModalShell title={`ملف السائح: ${tourist.full_name || tourist.tourist_id}`} onClose={onClose} maxWidth="max-w-4xl">
      <div className="space-y-5 text-right max-h-[82vh] overflow-y-auto px-2">
        {/* Tourist Profile Card (Zero Passwords Exposed) */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#00736F] text-white flex items-center justify-center text-lg font-black shadow-xs">
                {tourist.full_name ? tourist.full_name[0] : "س"}
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">{tourist.full_name}</h3>
                <div className="text-xs text-slate-500 font-bold">
                  سائح مسجل في المنصة
                </div>
              </div>
            </div>
            <span className="font-mono text-xs font-black px-3 py-1 rounded-xl bg-teal-100 text-teal-900 border border-teal-200">
              جواز السفر / ID: {tourist.tourist_id}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="text-slate-400 block text-[11px] font-bold">البريد الإلكتروني</span>
              <span className="font-bold text-slate-800">{tourist.email || "غير مسجل"}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-white border border-slate-200">
              <span className="text-slate-400 block text-[11px] font-bold">رقم الهاتف</span>
              <span className="font-mono font-bold text-slate-800" dir="ltr">{tourist.phone_number || "غير مسجل"}</span>
            </div>
          </div>
        </div>

        {/* Bookings Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <span><AppIcon name="ticket" /></span>
              <span>سجل حجوزات الرحلات ({totalBookings})</span>
            </h4>
            <span className="text-xs text-slate-500 font-bold">
              {dailyBookings.length} رحلة يومية · {weeklyBookings.length} رحلة متعددة الأيام
            </span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-xs font-bold text-slate-500">
              جاري تحميل سجل الحجوزات والتقييمات...
            </div>
          ) : totalBookings === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-xs font-bold text-slate-400">
              لا توجد أي حجوزات مسجلة لهذا السائح حتى الآن.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Daily Bookings */}
              {dailyBookings.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-black text-teal-900">الرحلات اليومية:</div>
                  <div className="overflow-x-auto border border-border rounded-xl">
                    <table className="w-full text-xs text-right">
                      <thead className="bg-slate-50 border-b border-border text-[11px] text-slate-500">
                        <tr>
                          <th className="p-2.5">رقم الحجز</th>
                          <th className="p-2.5">الرحلة</th>
                          <th className="p-2.5">تاريخ الحجز</th>
                          <th className="p-2.5 text-center">المقاعد</th>
                          <th className="p-2.5 text-center">المبلغ</th>
                          <th className="p-2.5 text-center">حالة السداد</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {dailyBookings.map((b: any) => (
                          <tr key={b.booking_daily_id} className="hover:bg-slate-50/50">
                            <td className="p-2.5 font-mono font-bold text-teal-800">{b.booking_daily_id}</td>
                            <td className="p-2.5 font-bold text-slate-900">{b.trip_title || b.daily_trip_id}</td>
                            <td className="p-2.5 text-slate-500">
                              {b.booking_date ? new Date(b.booking_date).toLocaleDateString('ar-LY') : "-"}
                            </td>
                            <td className="p-2.5 text-center font-black">{b.number_of_seats} مقاعد</td>
                            <td className="p-2.5 text-center font-black text-emerald-700">{b.total_price} د.ل</td>
                            <td className="p-2.5 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                                b.payment_status === "paid" || b.payment_status === "مسدد"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}>
                                {b.payment_status === "paid" ? "تم السداد" : (b.payment_status || "بانتظار السداد")}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Weekly Bookings */}
              {weeklyBookings.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-black text-purple-900">الرحلات متعددة الأيام:</div>
                  <div className="overflow-x-auto border border-border rounded-xl">
                    <table className="w-full text-xs text-right">
                      <thead className="bg-slate-50 border-b border-border text-[11px] text-slate-500">
                        <tr>
                          <th className="p-2.5">رقم الحجز</th>
                          <th className="p-2.5">الرحلة</th>
                          <th className="p-2.5">تاريخ الحجز</th>
                          <th className="p-2.5 text-center">المقاعد</th>
                          <th className="p-2.5 text-center">المبلغ</th>
                          <th className="p-2.5 text-center">حالة السداد</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {weeklyBookings.map((b: any) => (
                          <tr key={b.booking_weekly_id} className="hover:bg-slate-50/50">
                            <td className="p-2.5 font-mono font-bold text-purple-800">{b.booking_weekly_id}</td>
                            <td className="p-2.5 font-bold text-slate-900">{b.trip_title || b.weekly_trip_id}</td>
                            <td className="p-2.5 text-slate-500">
                              {b.booking_date ? new Date(b.booking_date).toLocaleDateString('ar-LY') : "-"}
                            </td>
                            <td className="p-2.5 text-center font-black">{b.number_of_seats} مقاعد</td>
                            <td className="p-2.5 text-center font-black text-emerald-700">{b.total_price} د.ل</td>
                            <td className="p-2.5 text-center">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                                b.payment_status === "paid" || b.payment_status === "مسدد"
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}>
                                {b.payment_status === "paid" ? "تم السداد" : (b.payment_status || "بانتظار السداد")}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Tourist Reviews Section */}
        <div className="space-y-3 pt-3 border-t border-border">
          <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
            <span><AppIcon name="star" /></span>
            <span>تقييمات ومراجعات السائح ({reviews.length})</span>
          </h4>
          {reviews.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs font-semibold text-slate-400">
              لم يقم السائح بكتابة أي تقييمات حتى الآن.
            </div>
          ) : (
            <div className="space-y-2">
              {reviews.map((r: any, idx: number) => (
                <div key={idx} className="p-3 rounded-xl border border-border bg-white flex items-start justify-between gap-3 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-black text-slate-900">{r.target_name || "عنصر سياحي"}</span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold">
                        {r.target_type}
                      </span>
                    </div>
                    <p className="text-slate-700 mt-1">{r.comment_text || "لا يوجد تعليق"}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="text-amber-500 font-bold">{"★".repeat(Math.max(1, Math.min(5, Number(r.stars_rating) || 1)))}</span>
                    <span className="text-[11px] text-slate-400">{r.created_at || ""}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Restrict / reactivate, and close */}
        <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-border sticky bottom-0 bg-white py-2">
          <button
            onClick={() => onToggleStatus(tourist.tourist_id, tourist.account_status || "نشط")}
            className={`px-5 h-10 rounded-xl border font-black text-xs transition cursor-pointer ${
              isRestricted ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "border-red-200 bg-red-50 text-red-600 hover:bg-red-100"
            }`}
          >
            {isRestricted ? "إلغاء تقييد الحساب" : "تقييد حساب السائح"}
          </button>
          <button
            onClick={onClose}
            className="px-6 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs transition cursor-pointer"
          >
            إغلاق الملف
          </button>
        </div>
      </div>
    </ModalShell>
  );
}

/* ---- OFFER MODALS ---- */

function DailyOfferModal({
  title,
  offer,
  dailyTrips,
  onClose,
  onSave,
}: {
  title: string;
  offer?: DailyOffer;
  dailyTrips: DailyTrip[];
  onClose: () => void;
  onSave: (o: any) => void;
}) {
  const [tripId, setTripId] = useState(offer?.daily_trip_id || dailyTrips[0]?.id || "");
  const selectedTrip = dailyTrips.find(t => t.id === tripId) || dailyTrips[0];

  const [ot, setOt] = useState(offer?.offer_title || offer?.title_offer || (selectedTrip ? `عرض خاص: ${selectedTrip.title}` : ""));
  const [desc, setDesc] = useState(offer?.description || (selectedTrip ? `خصم حصري ومميز على رحلة ${selectedTrip.title} المنشأة ضمن برنامج دلّني للسياحة اليومية.` : ""));
  const [disc, setDisc] = useState(String(offer?.percent_discount || 15));
  const [img, setImg] = useState(offer?.offer_image_url || offer?.url_image_offer || selectedTrip?.photo || "");
  const [ds, setDs] = useState(offer?.start_date || offer?.date_start || new Date().toISOString().slice(0, 10));
  const [de, setDe] = useState(offer?.end_date || offer?.date_end || "2026-10-30");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleTripChange = (newTripId: string) => {
    setTripId(newTripId);
    const trip = dailyTrips.find(t => t.id === newTripId);
    if (trip) {
      if (!ot || ot.startsWith("عرض خاص:")) {
        setOt(`عرض خاص: ${trip.title}`);
      }
      if (!desc || desc.includes("ضمن برنامج دلّني")) {
        setDesc(`خصم حصري ومميز على رحلة ${trip.title} المنشأة ضمن برنامج دلّني للسياحة اليومية.`);
      }
      if (!img || img === "/assets/hero-leptis.jpg") {
        setImg(trip.photo || "/assets/dest-leptis-theater.jpg");
      }
    }
    if (errors.tripId) setErrors(e => ({ ...e, tripId: "" }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!tripId) newErrors.tripId = "يرجى اختيار الرحلة اليومية المستهدفة بالعرض";
    if (!ot.trim()) newErrors.ot = "يرجى إدخال عنوان العرض";
    if (!desc.trim()) newErrors.desc = "يرجى إدخال وصف العرض";
    const discNum = Number(disc);
    if (!disc || isNaN(discNum) || discNum < 1 || discNum > 100) newErrors.disc = "يجب أن تكون نسبة الخصم بين 1 و 100";
    if (!ds) newErrors.ds = "يرجى تحديد تاريخ بداية العرض";
    if (!de) newErrors.de = "يرجى تحديد تاريخ نهاية العرض";
    if (ds && de && de < ds) newErrors.de = "تاريخ النهاية يجب أن يكون بعد تاريخ البداية";
    setErrors(newErrors);
    return Object.values(newErrors).every(v => !v);
  };

  return (
    <ModalShell title={title} onClose={onClose} maxWidth="max-w-2xl">
      <form
        className="space-y-3.5 text-right"
        onKeyDown={handleEnterKeyNext}
        onSubmit={(e) => {
          e.preventDefault();
          if (!validate()) return;
          onSave({
            ...(offer ? { id: offer.id, offer_daily_id: offer.offer_daily_id } : {}),
            offer_title: ot.trim(),
            title_offer: ot.trim(),
            description: desc.trim(),
            percent_discount: Number(disc),
            offer_image_url: img,
            url_image_offer: img,
            daily_trip_id: tripId,
            start_date: ds,
            end_date: de,
            date_start: ds,
            date_end: de,
          });
        }}
      >
        {/* Notice of binding to created daily trip */}
        <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-950 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="font-black text-sm block"><AppIcon name="tag" /> ربط العرض بالرحلات اليومية المنشأة:</span>
            <p className="text-[11px] text-emerald-800">
              يتم تطبيق العرض الترويجي والخصم على الرحلات اليومية المسجلة مسبقاً في المنصة.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-black text-xs">
            {dailyTrips.length} رحلة منشأة
          </span>
        </div>

        <div>
          <label className="text-xs font-bold mb-1 block">اختر الرحلة اليومية المنشأة المستهدفة بالعرض <span className="text-red-500">*</span></label>
          <select
            value={tripId}
            onChange={(e) => handleTripChange(e.target.value)}
            className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right bg-white transition-colors ${
              errors.tripId ? "border-red-400 bg-red-50" : "border-slate-300"
            }`}
          >
            {dailyTrips.length === 0 && <option value="">لا توجد رحلات يومية منشأة حالياً</option>}
            {dailyTrips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} — وجهة: {t.destination || "ليبيا"} — انطلاق: {t.departure_city || "طرابلس"} ({t.price_per_seat} د.ل)
              </option>
            ))}
          </select>
          {errors.tripId && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.tripId}</p>}
        </div>

        <div>
          <label className="text-xs font-bold mb-1 block">عنوان العرض الترويجي <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={ot}
            onChange={e => { setOt(e.target.value); if (errors.ot) setErrors(ex => ({ ...ex, ot: "" })); }}
            placeholder="مثال: عرض خاص على رحلة لبدة الكبرى"
            className={`w-full h-11 px-3 rounded-xl border text-xs font-semibold text-right transition-colors ${
              errors.ot ? "border-red-400 bg-red-50" : "border-slate-300"
            }`}
          />
          {errors.ot && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.ot}</p>}
        </div>

        <div>
          <label className="text-xs font-bold mb-1 block">وصف وتفاصيل العرض <span className="text-red-500">*</span></label>
          <textarea
            value={desc}
            onChange={e => { setDesc(e.target.value); if (errors.desc) setErrors(ex => ({ ...ex, desc: "" })); }}
            rows={2}
            placeholder="وصف تفصيلي للعرض والخصم المقدم..."
            className={`w-full p-2.5 rounded-xl border text-xs font-semibold text-right transition-colors ${
              errors.desc ? "border-red-400 bg-red-50" : "border-slate-300"
            }`}
          />
          {errors.desc && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.desc}</p>}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold mb-1 block">نسبة الخصم % (1-100) <span className="text-red-500">*</span></label>
            <input
              type="number"
              min="1" max="100"
              value={disc}
              onChange={e => { setDisc(e.target.value); if (errors.disc) setErrors(ex => ({ ...ex, disc: "" })); }}
              className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right transition-colors ${
                errors.disc ? "border-red-400 bg-red-50" : "border-slate-300"
              }`}
            />
            {errors.disc && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.disc}</p>}
          </div>
          <div className="pt-5 text-xs text-slate-500 font-bold">
            {selectedTrip && (
              <span className="text-emerald-700 font-black">
                السعر بعد الخصم: {Math.round(selectedTrip.price_per_seat * (1 - (Number(disc) || 0) / 100))} د.ل (بدلاً من {selectedTrip.price_per_seat} د.ل)
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold mb-1 block">تاريخ بداية العرض <span className="text-red-500">*</span></label>
            <input
              type="date"
              value={ds}
              onChange={e => { setDs(e.target.value); if (errors.ds) setErrors(ex => ({ ...ex, ds: "" })); }}
              className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right transition-colors ${
                errors.ds ? "border-red-400 bg-red-50" : "border-slate-300"
              }`}
            />
            {errors.ds && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.ds}</p>}
          </div>
          <div>
            <label className="text-xs font-bold mb-1 block">تاريخ نهاية العرض <span className="text-red-500">*</span></label>
            <input
              type="date"
              value={de}
              onChange={e => { setDe(e.target.value); if (errors.de) setErrors(ex => ({ ...ex, de: "" })); }}
              className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right transition-colors ${
                errors.de ? "border-red-400 bg-red-50" : "border-slate-300"
              }`}
            />
            {errors.de && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.de}</p>}
          </div>
        </div>

        <div className="pt-2 border-t border-border">
        </div>

        {/* Validation summary */}
        {Object.values(errors).some(v => v) && (
          <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs text-red-700 font-bold">
            <AppIcon name="alert" /> يرجى استكمال جميع الحقول المطلوبة المشار إليها ب☆ قبل حفظ العرض.
          </div>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border font-black text-xs">
            إلغاء
          </button>
          <button type="submit" className="px-5 h-10 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white font-black text-xs shadow-md transition cursor-pointer">
            حفظ العرض اليومي
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

function WeeklyOfferModal({
  title,
  offer,
  weeklyTrips,
  onClose,
  onSave,
}: {
  title: string;
  offer?: WeeklyOffer;
  weeklyTrips: WeeklyTrip[];
  onClose: () => void;
  onSave: (o: any) => void;
}) {
  const [tripId, setTripId] = useState(offer?.weekly_trip_id || weeklyTrips[0]?.id || "");
  const selectedTrip = weeklyTrips.find(t => t.id === tripId) || weeklyTrips[0];

  const [ot, setOt] = useState(offer?.offer_title || (selectedTrip ? `عرض خاص: ${selectedTrip.title}` : ""));
  const [desc, setDesc] = useState(offer?.description || (selectedTrip ? `خصم مميز وحصري على رحلة ${selectedTrip.title} المنشأة في دلّني شاملة المبيت والجولات.` : ""));
  const [disc, setDisc] = useState(String(offer?.percent_discount || offer?.discount_percentage || 15));
  const [img, setImg] = useState(offer?.offer_image_url || selectedTrip?.photo || "");
  const [ds, setDs] = useState(offer?.start_date || offer?.date_start || new Date().toISOString().slice(0, 10));
  const [de, setDe] = useState(offer?.end_date || offer?.date_end || "2026-10-30");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleTripChange = (newTripId: string) => {
    setTripId(newTripId);
    const trip = weeklyTrips.find(t => t.id === newTripId);
    if (trip) {
      if (!ot || ot.startsWith("عرض خاص:")) {
        setOt(`عرض خاص: ${trip.title}`);
      }
      if (!desc || desc.includes("شاملة المبيت")) {
        setDesc(`خصم مميز وحصري على رحلة ${trip.title} المنشأة في دلّني شاملة المبيت والجولات.`);
      }
      if (!img || img === "/assets/hero-leptis.jpg") {
        setImg(trip.photo || "/assets/dest-ubari-gaberoun.jpg");
      }
    }
    if (errors.tripId) setErrors(e => ({ ...e, tripId: "" }));
  };

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!tripId) newErrors.tripId = "يرجى اختيار الرحلة متعددة الأيام المستهدفة بالعرض";
    if (!ot.trim()) newErrors.ot = "يرجى إدخال عنوان العرض";
    if (!desc.trim()) newErrors.desc = "يرجى إدخال وصف العرض";
    const discNum = Number(disc);
    if (!disc || isNaN(discNum) || discNum < 1 || discNum > 100) newErrors.disc = "يجب أن تكون نسبة الخصم بين 1 و 100";
    if (!ds) newErrors.ds = "يرجى تحديد تاريخ بداية العرض";
    if (!de) newErrors.de = "يرجى تحديد تاريخ نهاية العرض";
    if (ds && de && de < ds) newErrors.de = "تاريخ النهاية يجب أن يكون بعد تاريخ البداية";
    setErrors(newErrors);
    return Object.values(newErrors).every(v => !v);
  };

  return (
    <ModalShell title={title} onClose={onClose} maxWidth="max-w-2xl">
      <form
        className="space-y-3.5 text-right"
        onKeyDown={handleEnterKeyNext}
        onSubmit={(e) => {
          e.preventDefault();
          if (!validate()) return;
          onSave({
            ...(offer ? { id: offer.id, offer_weekly_id: offer.offer_weekly_id } : {}),
            offer_title: ot.trim(),
            description: desc.trim(),
            discount_percentage: Number(disc),
            percent_discount: Number(disc),
            offer_image_url: img,
            weekly_trip_id: tripId,
            start_date: ds,
            end_date: de,
            date_start: ds,
            date_end: de,
          });
        }}
      >
        {/* Notice of binding to created weekly trip */}
        <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-950 flex items-center justify-between">
          <div className="space-y-0.5">
            <span className="font-black text-sm block"><AppIcon name="calendar" /> ربط العرض بالرحلات متعددة الأيام المنشأة:</span>
            <p className="text-[11px] text-amber-800">
              يتم تطبيق العرض الترويجي والخصم على الرحلات متعددة الأيام المسجلة مسبقاً في المنصة.
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-amber-700 text-white font-black text-xs">
            {weeklyTrips.length} رحلة منشأة
          </span>
        </div>

        <div>
          <label className="text-xs font-bold mb-1 block">اختر الرحلة متعددة الأيام المنشأة المستهدفة بالعرض <span className="text-red-500">*</span></label>
          <select
            value={tripId}
            onChange={(e) => handleTripChange(e.target.value)}
            className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right bg-white transition-colors ${
              errors.tripId ? "border-red-400 bg-red-50" : "border-slate-300"
            }`}
          >
            {weeklyTrips.length === 0 && <option value="">لا توجد رحلات متعددة الأيام منشأة حالياً</option>}
            {weeklyTrips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} — وجهات: {t.destination || (t.destinations ? t.destinations.join(" + ") : "ليبيا")} — ({t.seat_per_price} د.ل)
              </option>
            ))}
          </select>
          {errors.tripId && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.tripId}</p>}
        </div>

        <div>
          <label className="text-xs font-bold mb-1 block">عنوان عرض الرحلة متعددة الأيام <span className="text-red-500">*</span></label>
          <input
            type="text"
            value={ot}
            onChange={e => { setOt(e.target.value); if (errors.ot) setErrors(ex => ({ ...ex, ot: "" })); }}
            placeholder="مثال: عرض خاص على رحلة غدامس التراثية"
            className={`w-full h-11 px-3 rounded-xl border text-xs font-semibold text-right transition-colors ${
              errors.ot ? "border-red-400 bg-red-50" : "border-slate-300"
            }`}
          />
          {errors.ot && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.ot}</p>}
        </div>

        <div>
          <label className="text-xs font-bold mb-1 block">وصف وتفاصيل العرض <span className="text-red-500">*</span></label>
          <textarea
            value={desc}
            onChange={e => { setDesc(e.target.value); if (errors.desc) setErrors(ex => ({ ...ex, desc: "" })); }}
            rows={2}
            placeholder="وصف تفصيلي للعرض والخصم المقدم وما يشمله..."
            className={`w-full p-2.5 rounded-xl border text-xs font-semibold text-right transition-colors ${
              errors.desc ? "border-red-400 bg-red-50" : "border-slate-300"
            }`}
          />
          {errors.desc && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.desc}</p>}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold mb-1 block">نسبة الخصم % (1-100) <span className="text-red-500">*</span></label>
            <input
              type="number"
              min="1" max="100"
              value={disc}
              onChange={e => { setDisc(e.target.value); if (errors.disc) setErrors(ex => ({ ...ex, disc: "" })); }}
              className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right transition-colors ${
                errors.disc ? "border-red-400 bg-red-50" : "border-slate-300"
              }`}
            />
            {errors.disc && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.disc}</p>}
          </div>
          <div className="pt-5 text-xs text-slate-500 font-bold">
            {selectedTrip && (
              <span className="text-amber-800 font-black">
                السعر بعد الخصم: {Math.round(selectedTrip.seat_per_price * (1 - (Number(disc) || 0) / 100))} د.ل (بدلاً من {selectedTrip.seat_per_price} د.ل)
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-xs font-bold mb-1 block">تاريخ بداية العرض <span className="text-red-500">*</span></label>
            <input
              type="date"
              value={ds}
              onChange={e => { setDs(e.target.value); if (errors.ds) setErrors(ex => ({ ...ex, ds: "" })); }}
              className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right transition-colors ${
                errors.ds ? "border-red-400 bg-red-50" : "border-slate-300"
              }`}
            />
            {errors.ds && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.ds}</p>}
          </div>
          <div>
            <label className="text-xs font-bold mb-1 block">تاريخ نهاية العرض <span className="text-red-500">*</span></label>
            <input
              type="date"
              value={de}
              onChange={e => { setDe(e.target.value); if (errors.de) setErrors(ex => ({ ...ex, de: "" })); }}
              className={`w-full h-11 px-3 rounded-xl border text-xs font-bold text-right transition-colors ${
                errors.de ? "border-red-400 bg-red-50" : "border-slate-300"
              }`}
            />
            {errors.de && <p className="text-red-500 text-[11px] font-bold mt-1">{errors.de}</p>}
          </div>
        </div>

        <div className="pt-2 border-t border-border">
        </div>

        {/* Validation summary */}
        {Object.values(errors).some(v => v) && (
          <div className="p-3 bg-red-50 rounded-xl border border-red-200 text-xs text-red-700 font-bold">
            <AppIcon name="alert" /> يرجى استكمال جميع الحقول المطلوبة المشار إليها ب☆ قبل حفظ العرض.
          </div>
        )}

        <div className="flex gap-2 justify-end pt-2">
          <button type="button" onClick={onClose} className="px-4 h-10 rounded-xl border font-black text-xs">
            إلغاء
          </button>
          <button type="submit" className="px-5 h-10 rounded-xl bg-[#00736F] hover:bg-teal-900 text-white font-black text-xs shadow-md transition cursor-pointer">
            حفظ عرض الرحلة متعددة الأيام
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

/* ---- SHARED UI COMPONENTS ---- */

function TripImagesFiveManager({
  images,
  onChange,
}: {
  images: string[];
  onChange: (imgs: string[]) => void;
}) {
  const [activeSlot, setActiveSlot] = useState(0);

  // Guarantee 5 slots
  const safeImages = useMemo(() => {
    const arr = [...(images || [])];
    while (arr.length < 5) arr.push("");
    return arr.slice(0, 5);
  }, [images]);

  const updateSlot = (idx: number, val: string) => {
    const updated = [...safeImages];
    updated[idx] = val;
    onChange(updated);
  };

  const handleFileUpload = (idx: number, file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (!dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;
        const maxDim = 1200;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL("image/jpeg", 0.82);
          updateSlot(idx, compressed);
          return;
        }
        updateSlot(idx, dataUrl);
      };
      img.onerror = () => updateSlot(idx, dataUrl);
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const PRESET_PACKS = [
    {
      name: "لبدة الكبرى",
      photos: [
        "/assets/dest-leptis-theater.jpg",
        "/assets/dest-leptis-arch.jpg",
        "/assets/dest-leptis-forum.jpg",
        "/assets/dest-leptis-coast.jpg",
        "/assets/hero-leptis.jpg",
      ],
    },
    {
      name: "آثار صبراتة",
      photos: [
        "/assets/dest-sabratha-theater.jpg",
        "/assets/dest-sabratha-coast.jpg",
        "/assets/dest-sabratha-temple.jpg",
        "/assets/dest-sabratha-ruins.jpg",
        "/assets/dest-sabratha.jpg",
      ],
    },
    {
      name: "أوباري والبحيرات",
      photos: [
        "/assets/dest-ubari-gaberoun.jpg",
        "/assets/dest-ubari-ummalmaa.jpg",
        "/assets/dest-acacus-arch.jpg",
        "/assets/dest-sahara-dunes.jpg",
        "/assets/dest-ubari.jpg",
      ],
    },
    {
      name: "واحة غدامس",
      photos: [
        "/assets/dest-ghadames-oasis.jpg",
        "/assets/dest-ghadames-alleys.jpg",
        "/assets/dest-ghadames.jpg",
        "/assets/dest-ksar-desert.jpg",
        "/assets/offer-desert.jpg",
      ],
    },
    {
      name: "قورينا وشحات",
      photos: [
        "/assets/dest-cyrene-apollo.jpg",
        "/assets/dest-cyrene.jpg",
        "/assets/dest-cyrene-sanctuary.jpg",
        "/assets/dest-cyrene-panorama.jpg",
        "/assets/dest-jabal-akhdar-valley.jpg",
      ],
    },
    {
      name: "طرابلس القديمة",
      photos: [
        "/assets/dest-tripoli.jpg",
        "/assets/dest-tripoli-castle.jpg",
        "/assets/dest-tripoli-arch.jpg",
        "/assets/dest-tripoli-medina.jpg",
        "/assets/dest-tripoli-harbor.jpg",
      ],
    },
  ];

  const applyPreset = (photos: string[]) => {
    onChange(photos.slice(0, 5));
  };

  const slotLabels = [
    "صورة 1 (صورة الغلاف الرئيسية البارزة)",
    "صورة 2 (المعالم الرئيسية للرحلة)",
    "صورة 3 (الطبيعة والاستكشاف)",
    "صورة 4 (الضيافة والاستراحة)",
    "صورة 5 (التفاصيل والأنشطة التراثية)",
  ];

  return (
    <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/90 space-y-3 text-right">
      <div className="flex items-center justify-between">
        <div className="font-black text-slate-800 text-xs flex items-center gap-1.5">
          <span><AppIcon name="camera" /></span>
          <span>معرض صور الرحلة (5 صور إلزامية للتنقل بينها في كرت وصفحة الرحلة)</span>
        </div>
        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-100 text-teal-800">
          {safeImages.filter(Boolean).length}/5 صور جاهزة
        </span>
      </div>

      {/* Quick Preset Packs */}
      <div>
        <label className="text-[11px] font-bold text-slate-500 mb-1 block">
          <AppIcon name="zap" /> تعبئة سريعة بحزم صور ليبية أصلية جاهزة:
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PRESET_PACKS.map((pack) => (
            <button
              key={pack.name}
              type="button"
              onClick={() => applyPreset(pack.photos)}
              className="px-2.5 py-1 rounded-lg bg-white hover:bg-teal-50 border border-slate-200 hover:border-teal-300 text-slate-700 text-[11px] font-black transition cursor-pointer shadow-2xs"
            >
              {pack.name}
            </button>
          ))}
        </div>
      </div>

      {/* 5 Thumbnails Strip */}
      <div className="grid grid-cols-5 gap-2">
        {safeImages.map((src, i) => (
          <div
            key={i}
            onClick={() => setActiveSlot(i)}
            className={`relative rounded-xl overflow-hidden border-2 cursor-pointer transition flex flex-col items-center justify-center h-20 bg-white ${
              activeSlot === i
                ? "border-teal-600 shadow-md ring-2 ring-teal-500/20"
                : "border-slate-200 hover:border-slate-300"
            }`}
          >
            {src ? (
              <img src={src} alt={`صورة ${i + 1}`} className="w-full h-full object-cover" />
            ) : (
              <div className="flex flex-col items-center justify-center p-1 text-center">
                <span className="text-sm text-slate-400"><AppIcon name="camera" /></span>
                <span className="text-[11px] text-slate-400 font-bold">صورة {i + 1}</span>
              </div>
            )}
            <div className="absolute top-1 right-1 px-1.5 py-0.2 rounded-md bg-black/60 text-white text-[11px] font-black backdrop-blur-xs">
              {i + 1}
            </div>
            {i === 0 && (
              <div className="absolute bottom-0 inset-x-0 bg-teal-600/90 text-white text-[11px] font-black py-0.5 text-center">
                الغلاف
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Active Slot Editor */}
      <div className="p-3 bg-white rounded-xl border border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-black text-slate-800">
            تعديل: <span className="text-teal-700">{slotLabels[activeSlot]}</span>
          </label>
          {safeImages[activeSlot] && (
            <button
              type="button"
              onClick={() => updateSlot(activeSlot, "")}
              className="text-[11px] text-red-600 hover:text-red-700 font-bold cursor-pointer"
            >
              مسح الصورة
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {safeImages[activeSlot] ? (
            <img
              src={safeImages[activeSlot]}
              alt=""
              className="w-14 h-14 rounded-lg object-cover border border-slate-200 shadow-xs shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-slate-100 border border-dashed border-slate-300 grid place-items-center text-xs text-slate-400 shrink-0">
              فارغ
            </div>
          )}

          <div className="flex-1 space-y-1.5">
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-sea text-white text-xs font-black cursor-pointer hover:opacity-90 transition shadow-xs">
              <AppIcon name="folder" /> اختيار ملف من الجهاز
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleFileUpload(activeSlot, e.target.files?.[0])}
              />
            </label>

            <input
              type="text"
              value={safeImages[activeSlot]}
              onChange={(e) => updateSlot(activeSlot, e.target.value)}
              placeholder="أو اكتب/الصق رابط الصورة أو مسارها..."
              className="w-full h-8 px-2.5 text-xs rounded-lg border border-slate-200 bg-slate-50 outline-none text-right font-mono"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ImageFilePicker({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // Hotel, restaurant and landmark photos are shrunk before they are saved
    if (file) fileToCompressedDataUrl(file).then((data) => data && onChange(data));
  };
  return (
    <div className="p-2.5 rounded-xl border border-border bg-muted/20 space-y-1.5 text-right">
      <div className="flex justify-between items-center">
        <label className="text-xs font-bold text-foreground">{label}</label>
        {value && <span className="text-[11px] text-emerald-600 font-bold">✓ تم التحميل</span>}
      </div>
      <div className="flex items-center gap-2">
        {value ? <img src={value} alt="" className="w-12 h-12 rounded-lg object-cover border border-primary/40 shadow-xs flex-shrink-0" /> : <div className="w-12 h-12 rounded-lg bg-muted border border-dashed border-border grid place-items-center text-xs text-muted-foreground flex-shrink-0"><AppIcon name="camera" /></div>}
        <div className="flex-1 space-y-1">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gradient-sea text-white text-xs font-black cursor-pointer hover:opacity-90 transition shadow-soft">
            <AppIcon name="folder" /> اختيار من الجهاز
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </label>
          <input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder="أو ضع رابط الصورة..." className="w-full h-8 px-2 text-[11px] rounded-lg border border-border bg-white outline-none font-mono text-right" />
        </div>
      </div>
    </div>
  );
}

function ModalShell({ title, children, onClose, maxWidth = "max-w-lg" }: { title: string; children: React.ReactNode; onClose: () => void; maxWidth?: string }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm grid place-items-center p-4 overflow-y-auto animate-overlay-in">
      <div className={`w-full ${maxWidth} bg-white rounded-3xl shadow-glow overflow-hidden my-6 animate-dialog-in`}>
        <div className="p-4 bg-gradient-sea text-white flex justify-between items-center">
          <h3 className="text-base font-black">{title}</h3>
          <button type="button" onClick={onClose} className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 grid place-items-center text-xs transition">✕</button>
        </div>
        <div className="p-5 max-h-[85vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// A mobile number (09 + 8 digits); places that answer a landline (hotels, restaurants) may also give a Tripoli
// landline (021 + 7 digits). Digits only, at most 10: the field stops at the tenth digit.
const LIBYAN_MOBILE = /^09\d{8}$/;
const LIBYAN_MOBILE_OR_LANDLINE = /^(09\d{8}|021\d{7})$/;

function LibyanPhoneField({ label, value, onChange, allowLandline = false }: { label: string; value: string; onChange: (v: string) => void; allowLandline?: boolean }) {
  const [error, setError] = useState("");
  const rule = allowLandline ? LIBYAN_MOBILE_OR_LANDLINE : LIBYAN_MOBILE;
  const message = allowLandline
    ? "يجب أن يبدأ بـ 09 أو 021 ويتكون من 10 أرقام (مثال: 0912345678 أو 0213330044)"
    : "يجب أن يبدأ بـ 09 ويتكون من 10 أرقام (مثال: 0912345678)";
  const handleChange = (raw: string) => {
    const val = raw.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, "").slice(0, 10);
    onChange(val);
    setError(val && !rule.test(val) ? message : "");
  };
  return (
    <div>
      <label className="text-xs font-bold text-foreground mb-1 block">{label}</label>
      <input type="tel" inputMode="numeric" maxLength={10} pattern={allowLandline ? "^(09\\d{8}|021\\d{7})$" : "^09\\d{8}$"} required title={message} value={value} onChange={e => handleChange(e.target.value)} placeholder={allowLandline ? "09... / 021..." : "09..."} className={`w-full h-10 px-3 rounded-xl border bg-white text-right focus:outline-none text-xs font-semibold ${error ? "border-red-500" : "border-border focus:border-primary"}`} />
      {error && <div className="text-[11px] text-red-500 mt-1 font-bold">{error}</div>}
    </div>
  );
}

// Expiry dates (contract end, licence) must be in the future when entered or changed; an unchanged stored date stays allowed
const tomorrowIso = () => new Date(Date.now() + 86400000).toLocaleDateString("en-CA");
function minFutureDate(original?: string | null): string {
  const stored = original ? String(original).slice(0, 10) : "";
  return stored && stored < tomorrowIso() ? stored : tomorrowIso();
}
function isNewPastDate(value: string, original?: string | null): boolean {
  return !!value && value !== (original ? String(original).slice(0, 10) : "") && value < tomorrowIso();
}

function Field({
  label,
  type = "text",
  value,
  onChange,
  onKeyDown,
  placeholder,
  required,
  min,
  max,
  step,
  autoComplete,
  name,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  required?: boolean;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  autoComplete?: string;
  name?: string;
}) {
  return (
    <div>
      <label className="text-xs font-bold text-foreground mb-1 block">{label}</label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        step={step}
        autoComplete={autoComplete}
        name={name}
        className="w-full h-10 px-3 rounded-xl border border-border bg-white text-right focus:border-primary outline-none text-xs font-semibold"
      />
    </div>
  );
}
