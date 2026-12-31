import { platformConfirm } from "@/components/PlatformAlert";
import { TimeGreeting } from "@/components/TimeGreeting";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useEffect, useRef, type ReactNode } from "react";
import { Badge, DashboardShell, SectionCard, StatCard, type NavItem } from "@/components/DashboardShell";
import { Modal, PrivateTripModal } from "@/components/Modals";
import { useLanguage } from "@/lib/i18n";
import { Ticket as TicketIcon, Calendar, Users, MapPin, Compass, ShieldCheck, Printer, X, Award } from "lucide-react";
import type { PrivateTrip } from "@/lib/dbSchema";
import { VehicleDetailsModal, type VehicleDetailsData } from "@/components/VehicleDetailsModal";
import { getStoredSession, apiGetTouristBookings, apiUpdateTouristProfile, apiGetPrivateTrips, apiDecidePrivateTrip, apiCancelBooking, laravelRequest, clearStoredSession } from "@/lib/api";
import { ageFrom, touristAgeProblem, yearsLabel } from "@/lib/age";
import { submitTripReview, fetchMyTripReviews } from "@/lib/reviews";
import { useFavorites } from "@/lib/favorites";
import { FavoritesWishlist } from "@/components/FavoritesWishlist";
import { useBag } from "@/lib/bag";
import { TravelBag } from "@/components/TravelBag";
import { Star, Heart, Phone, Mail, Building2 } from "lucide-react";

import { AppIcon } from "@/components/AppIcon";
import { ETicket, printTicket } from "@/components/ETicket";
import { TouristEventTickets } from "@/components/TouristEventTickets";
import { BusTrackerModal } from "@/components/BusTrackerModal";
import { apiMyEventTickets, libyaToday } from "@/lib/events";
function formatTripDate(val: any): string {
  if (!val) return "غير محدد";
  try {
    const s = String(val).replace(/T.*$/, "").trim();
    const parts = s.split("-");
    if (parts.length === 3) {
      const year = parts[0];
      const month = parseInt(parts[1], 10);
      const day = parseInt(parts[2], 10);
      const arabicMonths = [
        "يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
        "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"
      ];
      if (month >= 1 && month <= 12 && !isNaN(day)) {
        return `${day} ${arabicMonths[month - 1]} ${year}`;
      }
    }
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("ar-LY", { year: "numeric", month: "long", day: "numeric" });
    }
  } catch {}
  return String(val);
}

export const Route = createFileRoute("/dashboard/tourist")({
  head: () => ({
    meta: [
      { title: "لوحة السائح | منصة دلّني" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TouristDashboard,
});

export type Ticket = {
  code: string;
  tripId: string;
  tripName: string;
  type: "رحلة يومية" | "رحلة متعددة الأيام";
  date: string;
  time: string;
  pickup: string;
  seats: number;
  passengers: string;
  guideName: string;
  guideLicense: string;
  companyName: string;
  contractNo: string;
  driverName: string;
  driverLicense: string;
  vehicleModel: string;
  vehiclePlate: string;
  insuranceInfo: string;
  status: "مؤكدة" | "بانتظار التأكيد" | "ملغية";
  statusLabel?: string; // the stored booking_status (e.g. ملغاة من الإدارة)
  kind?: "daily" | "weekly";
  tripDate?: string; // Y-m-d: the run date (daily) or the start date (weekly)
  endDate?: string;
  attended?: boolean;
  payment_status: "paid" | "unpaid" | "cash_at_office";
  price: string;
  tripImage?: string;
};

function TouristDashboard() {
  const navigate = useNavigate();
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [active, setActive] = useState("overview");
  const [ticketModal, setTicketModal] = useState<Ticket | null>(null);
  const ticketRef = useRef<HTMLDivElement>(null);

  // Real Tourist Profile loaded dynamically from DelniDB session
  const [touristInfo, setTouristInfo] = useState(() => {
    const session = getStoredSession();
    const u = session.user || {};
    const tid = u.tourist_id || u.id || "";
    return {
      tourist_id: tid,
      full_name: u.full_name || u.fullName || u.name || "",
      email: u.email || "",
      phone_number: u.phone_number || u.phone || "",
      birth_date: String(u.birth_date || "").slice(0, 10),
      national_id_or_passport: u.national_id_or_passport || u.passport || tid || "",
      password: "",
      current_password: "",
    };
  });

  // Real Database Bookings (bookings_daily & bookings_weekly)
  const [bookings, setBookings] = useState<Ticket[]>([]);

  // Real Private Trips from DelniDB
  const [privateTrips, setPrivateTrips] = useState<PrivateTrip[]>([]);
  const [privateModalOpen, setPrivateModalOpen] = useState(false);
  const [selectedVehicleForModal, setSelectedVehicleForModal] = useState<VehicleDetailsData | null>(null);

  // Real Favorites from DelniDB / Laravel
  const { favorites, isFavorite, toggle: toggleFav } = useFavorites();
  const { remaining: bagRemaining } = useBag();

  // Review completed trips modal state
  const [reviewModalTicket, setReviewModalTicket] = useState<Ticket | null>(null);
  const [reviewStars, setReviewStars] = useState(5);
  const [hoverStar, setHoverStar] = useState(0);
  const [reviewTags, setReviewTags] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState("");
  const [reviewErrorMsg, setReviewErrorMsg] = useState("");
  // The stars this tourist already gave, by trip id (their history shows them and lets them change them)
  const [myReviews, setMyReviews] = useState<Record<string, { stars: number; comment: string }>>({});
  const reviewedTripIds = Object.keys(myReviews);

  const isTripCompleted = (dateStr: string) => {
    try {
      const tripDate = new Date(dateStr).getTime();
      return !isNaN(tripDate) && tripDate <= Date.now();
    } catch {
      return false;
    }
  };

  // Same rule as the server: a daily trip can be reviewed after it returns (21:00 on its date), a weekly one the day after it ends
  const reviewOpensAt = (b: { kind?: string; tripDate?: string; endDate?: string }) =>
    b.kind === "daily" ? `${b.tripDate || ""}T21:00:00` : `${b.endDate || ""}T23:59:59`;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewModalTicket) return;
    setIsSubmittingReview(true);
    setReviewSuccessMsg("");
    setReviewErrorMsg("");

    const isWeekly = reviewModalTicket.type === "رحلة متعددة الأيام";
    // The quick words go first, then the tourist's own text
    const fullComment = [reviewTags.join(" • "), reviewComment.trim()].filter(Boolean).join("\n");
    const result = await submitTripReview({
      tourist_id: touristInfo.tourist_id,
      trip_id: reviewModalTicket.tripId,
      type: isWeekly ? "weekly" : "daily",
      stars_rating: reviewStars,
      comment_text: fullComment || undefined,
      guide_license_number: reviewModalTicket.guideLicense || undefined,
    });

    setIsSubmittingReview(false);
    if (result.success) {
      setReviewSuccessMsg(result.message);
      setMyReviews((prev) => ({ ...prev, [reviewModalTicket.tripId]: { stars: reviewStars, comment: fullComment } }));
      setTimeout(() => {
        setReviewModalTicket(null);
        setReviewComment("");
        setReviewStars(5);
        setReviewTags([]);
        setReviewSuccessMsg("");
      }, 1800);
    } else {
      setReviewErrorMsg(result.message);
    }
  };

  // Opens the rating window, filled with the tourist's earlier review when there is one
  const openReview = (b: Ticket, stars?: number) => {
    const mine = myReviews[b.tripId];
    setReviewModalTicket(b);
    setReviewStars(stars ?? mine?.stars ?? 5);
    setReviewComment(mine?.comment || "");
    setReviewTags([]);
    setHoverStar(0);
    setReviewSuccessMsg("");
    setReviewErrorMsg("");
  };

  // A booking goes to the history once its trip is over (or it was cancelled); the rest are upcoming
  const tripEnded = (b: Ticket) => isTripCompleted(reviewOpensAt(b));
  // The bus can be followed on the trip's day(s), in Libya's time
  const [tracking, setTracking] = useState<{ kind: string; tripId: string } | null>(null);
  const isTripToday = (b: Ticket) => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tripoli" }).format(new Date());
    const start = String((b as any).tripDate || "");
    const end = String((b as any).endDate || start);
    return !!start && start <= today && today <= end;
  };
  const upcomingBookings = bookings.filter((b) => b.status !== "ملغية" && !tripEnded(b));
  const historyBookings = bookings.filter((b) => b.status === "ملغية" || tripEnded(b));
  const awaitingReview = historyBookings.filter((b) => b.status !== "ملغية" && !myReviews[b.tripId]).length;

  // Sync profile & live bookings from DelniDB
  useEffect(() => {
    const session = getStoredSession();
    if (!session.user && !session.token) {
      navigate({ to: "/auth/login" });
      return;
    }
    if (session.user) {
      const u = session.user;
      const tid = u.tourist_id || u.id || "";
      setTouristInfo({
        tourist_id: tid,
        full_name: u.full_name || u.fullName || u.name || "",
        email: u.email || "",
        phone_number: u.phone_number || u.phone || "",
        birth_date: String(u.birth_date || "").slice(0, 10),
        national_id_or_passport: u.national_id_or_passport || u.passport || tid || "",
        password: "",
        current_password: "",
      });

      // Fetch live database bookings for this tourist
      if (tid) {
        apiGetTouristBookings(tid).then((res) => {
          if (res) {
            const loaded: Ticket[] = [];
            // Real trip, guide, vehicle and driver details only; anything missing shows as «غير محدد»
            const toTicket = (b: any, kind: "daily" | "weekly"): Ticket => {
              const trip = (kind === "daily" ? b.daily_trip : b.weekly_trip) || {};
              const guide = trip.guide || {};
              const transport = trip.transport || {};
              const tripDate = kind === "daily"
                ? String(b.trip_date || "").slice(0, 10)
                : String(trip.start_date || "").slice(0, 10);
              const endDate = kind === "daily" ? tripDate : String(trip.end_date || "").slice(0, 10);
              const status = String(b.booking_status || "");
              return {
                code: kind === "daily" ? b.booking_daily_id : b.booking_weekly_id,
                kind,
                tripId: kind === "daily" ? b.daily_trip_id : b.weekly_trip_id,
                tripName: trip.trip_title || b.trip_title || "رحلة",
                type: kind === "daily" ? "رحلة يومية" : "رحلة متعددة الأيام",
                date: kind === "daily"
                  ? (tripDate || "غير محدد")
                  : (tripDate && endDate ? `${tripDate} إلى ${endDate}` : "غير محدد"),
                tripDate,
                endDate,
                time: kind === "daily" ? (trip.first_station_time || "") : "",
                pickup: trip.departure_city ? `نقطة الانطلاق: ${trip.departure_city}` : "غير محدد",
                seats: Number(b.number_of_seats) || 0,
                passengers: u.full_name || "",
                guideName: guide.full_name || "غير محدد",
                guideLicense: guide.license_number || "",
                companyName: transport.company_name || "غير محدد",
                contractNo: transport.contract_number || "",
                driverName: transport.driver_name || "غير محدد",
                driverLicense: "",
                vehicleModel: transport.vehicle_type || "غير محدد",
                vehiclePlate: transport.vehicle_plate || "غير محدد",
                insuranceInfo: "",
                status: status.startsWith("ملغ") ? "ملغية" : "مؤكدة",
                statusLabel: status || "مؤكدة",
                payment_status: b.payment_status === "paid" ? "paid" : "cash_at_office",
                attended: b.attended === true || b.attended === 1 || b.attended === "1",
                price: `${Number(b.total_price) || 0} د.ل`,
                tripImage: trip.photo,
              };
            };
            (Array.isArray(res.daily) ? res.daily : []).forEach((b: any) => loaded.push(toTicket(b, "daily")));
            (Array.isArray(res.weekly) ? res.weekly : []).forEach((b: any) => loaded.push(toTicket(b, "weekly")));
            setBookings(loaded);
            fetchMyTripReviews(tid).then((list) =>
              setMyReviews(Object.fromEntries(list.map((r) => [r.trip_id, { stars: Number(r.stars_rating) || 0, comment: r.comment_text || "" }]))),
            );
            if (tid) apiGetPrivateTrips(tid).then(setPrivateTrips);
          }
        });
      }
    }
  }, [navigate]);

  const handleTouristDecision = async (tripId: string, decision: "مؤكدة" | "ملغاة من السائح") => {
    const u = getStoredSession().user || {};
    const res = await apiDecidePrivateTrip(tripId, u.tourist_id || u.id || "", decision);
    if (!res.success) {
      alert("لم يتم حفظ قرارك.\n" + res.error);
      return;
    }
    setPrivateTrips((prev) => prev.map((t) => (t.private_trip_id === tripId ? res.data : t)));
    alert(decision === "مؤكدة"
      ? "مبارك! تم إتمام وتأكيد رحلتك الخاصة بنجاح وسيتواصل معك المرشد والسائق."
      : "تم إلغاء الرحلة الخاصة بنجاح.");
  };

  // Upcoming event tickets (badge on «تذاكر الفعاليات»)
  const [eventTicketsCount, setEventTicketsCount] = useState(0);
  useEffect(() => {
    const today = libyaToday();
    apiMyEventTickets().then((list) =>
      setEventTicketsCount((list ?? []).filter((o) => o.order_status === "مؤكدة" && o.visit_date >= today && !o.checked_in_at).length),
    );
  }, []);

  const nav: NavItem[] = [
    { id: "overview", label: isAr ? "نظرة عامة" : "Overview", icon: <AppIcon name="home" /> },
    { id: "bookings", label: isAr ? "حجوزاتي والتذاكر" : "My Bookings & Tickets", icon: <AppIcon name="ticket" />, badge: upcomingBookings.length },
    { id: "event_tickets", label: isAr ? "تذاكر الفعاليات" : "Event tickets", icon: <AppIcon name="megaphone" />, badge: eventTicketsCount || undefined },
    { id: "history", label: isAr ? "سجل رحلاتي السابقة" : "My Trip History", icon: <AppIcon name="clock" />, badge: awaitingReview || historyBookings.length },
    { id: "favorites", label: isAr ? "عناصري المفضلة" : "My Wishlist", icon: <AppIcon name="heart" />, badge: favorites.size },
    { id: "bag", label: isAr ? "حقيبتي" : "My Bag", icon: <AppIcon name="ticket" />, badge: bagRemaining || undefined },
    { id: "private_trips", label: isAr ? "رحلاتي الخاصة VIP" : "Custom Private Trips", icon: <AppIcon name="crown" />, badge: privateTrips.length },
    { id: "company_payment", label: isAr ? "تعليمات السداد" : "Payment Instructions", icon: <AppIcon name="building2" /> },
    { id: "profile", label: isAr ? "الملف الشخصي والحساب" : "My Profile & Account", icon: <AppIcon name="user" /> },
  ];

  // The sign-in e-mail changes only with the current password, like the password itself
  const savedEmail = String(getStoredSession().user?.email || "").trim().toLowerCase();
  const emailChanged = savedEmail !== "" && touristInfo.email.trim().toLowerCase() !== savedEmail;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!touristInfo.phone_number.match(/^09\d{8}$/)) {
      alert("الرجاء إدخال رقم هاتف ليبي صحيح (مثال: 0912345678)");
      return;
    }
    if (touristInfo.birth_date) {
      const problem = touristAgeProblem(touristInfo.birth_date);
      if (problem) {
        alert(problem);
        return;
      }
    }
    const newPassword = touristInfo.password;
    if (newPassword && newPassword.length < 8) {
      alert("كلمة المرور الجديدة يجب ألا تقل عن 8 خانات");
      return;
    }
    if (newPassword && !touristInfo.current_password) {
      alert("يرجى إدخال كلمة المرور الحالية لتغيير كلمة المرور");
      return;
    }
    if (emailChanged && !touristInfo.current_password) {
      alert("يرجى إدخال كلمة المرور الحالية لتغيير البريد الإلكتروني");
      return;
    }
    const res = await apiUpdateTouristProfile({
      tourist_id: touristInfo.tourist_id,
      full_name: touristInfo.full_name,
      email: touristInfo.email,
      phone_number: touristInfo.phone_number,
      birth_date: touristInfo.birth_date || undefined,
      password: newPassword || undefined,
      current_password: newPassword || emailChanged ? touristInfo.current_password : undefined,
    });
    if (res.status !== "success") {
      alert("لم يتم حفظ التعديلات.\n" + res.message);
      return;
    }
    setTouristInfo((t) => ({ ...t, password: "", current_password: "" }));
    alert("تم حفظ وتحديث بيانات حسابك بنجاح ✓");
  };

  return (
    <DashboardShell
      role="tourist"
      roleLabel="حساب سائح"
      userName={touristInfo.full_name || "سائح"}
      nav={nav}
      active={active}
      onNavigate={setActive}
    >
      {/* Welcome banner: name, active bookings and contact details (the passport / national ID is not shown here) */}
      <div className="dash-hero relative overflow-hidden rounded-3xl p-5 md:p-7 mb-6 text-white text-right">
        <div className="pointer-events-none absolute -top-24 -left-16 w-80 h-80 rounded-full bg-[#1ABC9C]/20 blur-3xl" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-28 right-1/3 w-72 h-72 rounded-full bg-[#F2C46D]/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-wrap items-center gap-5 justify-between">
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#F2C46D]/90 tracking-wide"><TimeGreeting /></div>
            <h1 className="text-2xl md:text-[28px] font-black mt-1 leading-tight tracking-tight">{touristInfo.full_name || (isAr ? "سائح دَلِّني" : "Delni traveller")}</h1>
            <p className="mt-1.5 text-[13px] text-white/70 font-medium">
              {isAr ? "لديك" : "You have"} <span className="text-[#F2C46D] font-black tabular-nums">{bookings.length}</span>{" "}
              {isAr ? "حجوزات نشطة — رحلة سعيدة!" : "active bookings — have a great trip!"}
            </p>
            <div className="flex flex-wrap gap-2 mt-4">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] bg-white/[0.08] text-white/85 px-3 py-1 rounded-full font-semibold border border-white/10 backdrop-blur-sm">
                <Phone className="w-3.5 h-3.5 text-[#5EEAD4]" aria-hidden="true" />
                <span dir="ltr">{touristInfo.phone_number || (isAr ? "غير مسجل" : "Not set")}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] bg-white/[0.08] text-white/85 px-3 py-1 rounded-full font-semibold border border-white/10 backdrop-blur-sm">
                <Mail className="w-3.5 h-3.5 text-[#5EEAD4]" aria-hidden="true" />
                <span dir="ltr">{touristInfo.email || (isAr ? "غير مسجل" : "Not set")}</span>
              </span>
            </div>
          </div>
          <Link
            to="/trips"
            className="press inline-flex items-center gap-2 px-5 h-11 rounded-2xl bg-gradient-to-l from-primary to-primary-glow text-white font-black text-[13px] shadow-[0_10px_24px_-10px_rgba(0,154,148,0.8)] hover:brightness-110 transition-[filter,transform] duration-200"
          >
            <Compass className="w-4 h-4" aria-hidden="true" />
            <span>{isAr ? "استكشف واحجز رحلة جديدة" : "Explore & book a trip"}</span>
          </Link>
        </div>
      </div>

      {/* Overview Tab */}
      {active === "overview" && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-6">
            <StatCard label="التذاكر والحجوزات المؤكدة" value={bookings.length} icon={<AppIcon name="ticket" />} tone="green" />
            <StatCard label="طلبات الرحلات الخاصة VIP" value={privateTrips.length} icon={<AppIcon name="crown" />} tone="sea" />
            <StatCard label="طريقة سداد الحجز" value="نقداً بمقر الشركة" hint="قبل موعد الانطلاق" icon={<AppIcon name="building2" />} tone="sun" />
            <StatCard label="حالة حساب السائح" value={getStoredSession().user?.account_status === "مقيّد" ? "حساب مقيّد" : "حساب نشط"} icon={<AppIcon name="shield" />} tone="clay" />
          </div>

          <div className="space-y-6 text-right">
            <SectionCard
              title="تذاكري وحجوزاتي المسجلة"
              action={
                <Link to="/trips" className="text-primary text-xs font-bold hover:underline">
                  + حجز رحلة جديدة
                </Link>
              }
            >
              {bookings.length === 0 ? (
                <div className="text-center py-10 px-4 rounded-xl border border-dashed border-border bg-[#FAF7F2]/50">
                  <div className="w-12 h-12 mx-auto rounded-xl bg-amber-500/10 text-amber-600 grid place-items-center text-2xl mb-2">
                    <AppIcon name="ticket" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">لا توجد لديك تذاكر أو حجوزات مسجلة حالياً</h3>
                  <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4 leading-relaxed">
                    استكشف أجمل رحلات ليبيا اليومية ومتعددة الأيام، واحجز مقعدك مباشرة واستلم تذكرتك الإلكترونية.
                  </p>
                  <Link
                    to="/trips"
                    className="inline-flex items-center gap-2 px-5 h-9 rounded-xl bg-[#0B4F57] hover:bg-[#13445C] text-white font-bold text-xs transition"
                  >
                    <span><AppIcon name="compass" /></span> استكشف الرحلات المتاحة للحجز
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => (
                    <div
                      key={b.code}
                      className="flex flex-col sm:flex-row gap-3.5 p-3.5 rounded-xl border border-border bg-white hover:border-[#0B4F57]/40 transition shadow-2xs text-right"
                    >
                      <div className="w-full sm:w-28 h-auto min-h-[90px] rounded-lg bg-stone-50 border border-stone-200 flex flex-col items-center justify-center p-2.5 shrink-0 text-center">
                        <span className="text-lg mb-1"><AppIcon name="ticket" /></span>
                        <span className="text-[11px] font-mono font-bold text-[#0B4F57]">{b.code}</span>
                        <span className="text-[11px] text-stone-500 font-medium mt-0.5">{b.type}</span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                          <div className="font-bold text-foreground text-sm">{b.tripName}</div>
                          <div className="flex items-center gap-1.5">
                            <Badge tone={b.status === "مؤكدة" ? "green" : b.status === "ملغية" ? "red" : "sun"}>{b.statusLabel || b.status}</Badge>
                            <span className="text-[11px] bg-emerald-50 text-emerald-700 font-medium px-2 py-0.5 rounded border border-emerald-200">
                              {b.payment_status === "cash_at_office" ? "سداد نقدي بالفرع" : "مدفوع"}
                            </span>
                          </div>
                        </div>

                        <div className="text-xs font-normal text-muted-foreground space-y-1">
                          <div><AppIcon name="calendar" /> <b>الموعد:</b> {b.date}{b.time ? ` (${b.time})` : ""}</div>
                          <div><AppIcon name="users" /> <b>المقاعد المحجوزة:</b> {b.seats} مقاعد · المرافقون: {b.passengers}</div>
                          <div><AppIcon name="pin" /> <b>نقطة الانطلاق:</b> {b.pickup}</div>
                          <div><AppIcon name="car" /> <b>المرشد السياحي:</b> {b.guideName}{b.guideLicense ? ` (${b.guideLicense})` : ""}</div>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                          <div className="font-bold text-[#0B4F57] text-xs">التكلفة الإجمالية: {b.price}</div>
                          <div className="flex items-center gap-2">
                            {b.status !== "ملغية" && isTripCompleted(reviewOpensAt(b)) ? (
                              <button
                                type="button"
                                onClick={() => openReview(b)}
                                className="text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition flex items-center gap-1 cursor-pointer shadow-xs"
                              >
                                <span><AppIcon name="star" /></span> {reviewedTripIds.includes(b.tripId) ? "تعديل تقييمك للرحلة" : "تقييم الرحلة الآن"}
                              </button>
                            ) : (
                              <span
                                title="التقييم يتاح تلقائياً فقط بعد انتهاء موعد الرحلة الفعلي"
                                className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 flex items-center gap-1"
                              >
                                <span><AppIcon name="hourglass" /></span> التقييم متاح بعد انتهاء الرحلة
                              </span>
                            )}
                            <button
                              onClick={() => setTicketModal(b)}
                              className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#0B4F57] text-white hover:bg-[#13445C] transition flex items-center gap-1 cursor-pointer"
                            >
                              <span><AppIcon name="mobile" /></span> عرض التذكرة الرقمية
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        </>
      )}

      {/* Bookings Tab */}
      {active === "bookings" && (
        <SectionCard
          title="حجوزاتي وتذاكر الرحلات النشطة"
          action={
            <Link to="/trips" className="text-primary text-xs font-bold hover:underline">
              + حجز رحلة جديدة
            </Link>
          }
        >
          {upcomingBookings.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-xl border border-dashed border-border bg-[#FAF7F2]/50">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-500/10 text-amber-600 grid place-items-center text-2xl mb-2">
                <AppIcon name="ticket" />
              </div>
              <h3 className="text-sm font-bold text-foreground">{historyBookings.length ? "لا توجد لديك رحلات قادمة حالياً" : "لا توجد لديك تذاكر أو حجوزات مسجلة حالياً"}</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 mb-4 leading-relaxed">
                استكشف أجمل رحلات ليبيا اليومية ومتعددة الأيام، واحجز مقعدك مباشرة واستلم تذكرتك الإلكترونية.
              </p>
              <Link
                to="/trips"
                className="inline-flex items-center gap-2 px-5 h-9 rounded-xl bg-[#0B4F57] hover:bg-[#13445C] text-white font-bold text-xs transition"
              >
                <span><AppIcon name="compass" /></span> استكشف الرحلات المتاحة للحجز
              </Link>
              {historyBookings.length > 0 && (
                <button
                  type="button"
                  onClick={() => setActive("history")}
                  className="mr-2 inline-flex items-center gap-2 px-5 h-9 rounded-xl border border-[#0B4F57]/30 text-[#0B4F57] hover:bg-[#0B4F57]/5 font-bold text-xs transition cursor-pointer"
                >
                  <span><AppIcon name="clock" /></span> سجل رحلاتك السابقة ({historyBookings.length})
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingBookings.map((b) => (
                <div
                  key={b.code}
                  className="flex flex-col sm:flex-row gap-3.5 p-3.5 rounded-xl border border-border bg-white hover:border-[#0B4F57]/40 transition shadow-2xs text-right"
                >
                  <div className="w-full sm:w-28 h-auto min-h-[90px] rounded-lg bg-stone-50 border border-stone-200 flex flex-col items-center justify-center p-2.5 shrink-0 text-center">
                    <span className="text-lg mb-1"><AppIcon name="ticket" /></span>
                    <span className="text-[11px] font-mono font-bold text-[#0B4F57]">{b.code}</span>
                    <span className="text-[11px] text-stone-500 font-medium mt-0.5">{b.type}</span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-1">
                      <div className="font-bold text-foreground text-sm">{b.tripName}</div>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={b.status === "مؤكدة" ? "green" : b.status === "ملغية" ? "red" : "sun"}>{b.statusLabel || b.status}</Badge>
                        <span className="text-[11px] bg-emerald-50 text-emerald-700 font-medium px-2 py-0.5 rounded border border-emerald-200">
                          {b.payment_status === "cash_at_office" ? "سداد نقدي بالفرع" : "مدفوع"}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs font-normal text-muted-foreground space-y-1">
                      <div><AppIcon name="calendar" /> <b>الموعد:</b> {b.date}{b.time ? ` (${b.time})` : ""}</div>
                      <div><AppIcon name="users" /> <b>المقاعد:</b> {b.seats} مقاعد · المرافقون: {b.passengers}</div>
                      <div><AppIcon name="pin" /> <b>نقطة الانطلاق:</b> {b.pickup}</div>
                      <div><AppIcon name="car" /> <b>المرشد السياحي:</b> {b.guideName}{b.guideLicense ? ` (${b.guideLicense})` : ""}</div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border">
                      <div className="font-bold text-[#0B4F57] text-xs">التكلفة: {b.price}</div>
                      <div className="flex items-center gap-2">
                        {b.status !== "ملغية" && isTripCompleted(reviewOpensAt(b)) ? (
                          <button
                            type="button"
                            onClick={() => openReview(b)}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white transition flex items-center gap-1 cursor-pointer shadow-xs"
                          >
                            <span><AppIcon name="star" /></span> {reviewedTripIds.includes(b.tripId) ? "تعديل تقييمك للرحلة" : "تقييم الرحلة الآن"}
                          </button>
                        ) : (
                          <span
                            title="التقييم يتاح تلقائياً فقط بعد انتهاء موعد الرحلة الفعلي"
                            className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 border border-slate-200 flex items-center gap-1"
                          >
                            <span><AppIcon name="hourglass" /></span> التقييم متاح بعد انتهاء الرحلة
                          </span>
                        )}
                        {b.status === "مؤكدة" && b.payment_status !== "paid" && !isTripCompleted(b.tripDate || "") && b.kind && (
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm(`هل تريد إلغاء الحجز (${b.code})؟ ستُتاح المقاعد للحجز من جديد.`)) return;
                              const res = await apiCancelBooking(b.kind!, b.code);
                              if (!res.success) {
                                alert("لم يتم إلغاء الحجز.\n" + res.error);
                                return;
                              }
                              setBookings((prev) => prev.map((x) => (x.code === b.code ? { ...x, status: "ملغية", statusLabel: "ملغاة من السائح" } : x)));
                            }}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 transition cursor-pointer"
                          >
                            إلغاء الحجز
                          </button>
                        )}
                        {/* Live bus position on the trip day */}
                        {b.status !== "ملغية" && isTripToday(b) && (
                          <button
                            onClick={() => setTracking({ kind: String(b.kind || "daily"), tripId: String(b.tripId) })}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#D96B27] text-white hover:bg-[#C45C1C] transition flex items-center gap-1 cursor-pointer"
                          >
                            <span><AppIcon name="bus" /></span> تتبّع الحافلة
                          </button>
                        )}
                        <button
                          onClick={() => setTicketModal(b)}
                          className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#0B4F57] text-white hover:bg-[#13445C] transition flex items-center gap-1 cursor-pointer"
                        >
                          <span><AppIcon name="mobile" /></span> عرض التذكرة الرقمية
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionCard>
      )}

      {/* Trip History: past and cancelled bookings, rated right here */}
      {active === "history" && (
        <SectionCard
          title="سجل رحلاتي السابقة"
          action={<span className="text-[11px] font-bold text-muted-foreground">{historyBookings.length} رحلة في السجل</span>}
        >
          {historyBookings.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-xl border border-dashed border-border bg-[#FAF7F2]/50">
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#0B4F57]/10 grid place-items-center text-2xl mb-2"><AppIcon name="clock" /></div>
              <h3 className="text-sm font-bold text-foreground">سجلّك فارغ حتى الآن</h3>
              <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1 leading-relaxed">
                عند انتهاء أي رحلة حجزتها ستنتقل إلى هنا تلقائياً، وتستطيع تقييمها ومشاركة تجربتك.
              </p>
            </div>
          ) : (
            <>
              {awaitingReview > 0 && (
                <div className="mb-4 p-3.5 rounded-2xl bg-gradient-to-l from-amber-50 to-orange-50 border border-amber-200 flex items-center gap-3">
                  <span className="text-2xl animate-bounce"><AppIcon name="star" /></span>
                  <div className="text-xs">
                    <div className="font-black text-amber-900">
                      لديك {awaitingReview} {awaitingReview === 1 ? "رحلة تنتظر" : "رحلات تنتظر"} تقييمك
                    </div>
                    <div className="text-amber-800/80 font-medium mt-0.5">اضغط على النجوم مباشرة لتقييم الرحلة، فرأيك يساعد السياح الآخرين.</div>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {historyBookings.map((b) => {
                  const cancelled = b.status === "ملغية";
                  const mine = myReviews[b.tripId];
                  const canRate = !cancelled && tripEnded(b);
                  return (
                    <div
                      key={b.code}
                      className={`group rounded-2xl border bg-white overflow-hidden shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 ${cancelled ? "border-red-100" : "border-border"}`}
                    >
                      <div className="relative h-28 overflow-hidden bg-[#0B1727]">
                        {b.tripImage && (
                          <img loading="lazy" decoding="async"
                            src={b.tripImage}
                            alt={b.tripName}
                            className={`w-full h-full object-cover transition duration-700 group-hover:scale-105 ${cancelled ? "grayscale" : ""}`}
                            onError={(e) => ((e.currentTarget as HTMLImageElement).style.display = "none")}
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1727]/90 via-[#0B1727]/40 to-transparent" />
                        <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                          <span className="text-[10.5px] font-black px-2 py-0.5 rounded-full bg-white/20 text-white backdrop-blur">{b.type}</span>
                          <span
                            className={`text-[10.5px] font-black px-2 py-0.5 rounded-full ${cancelled ? "bg-red-500 text-white" : "bg-emerald-400 text-[#0B1727]"}`}
                          >
                            {cancelled ? b.statusLabel || "ملغاة" : b.attended ? "✓ شاركت فيها" : "✓ رحلة منتهية"}
                          </span>
                        </div>
                        <div className="absolute bottom-2.5 right-3 left-3 text-white">
                          <div className="font-black text-sm truncate">{b.tripName}</div>
                          <div className="text-[11px] text-white/80 font-medium">
                            <AppIcon name="calendar" /> {b.date} · <AppIcon name="ticket" /> <span className="font-mono">{b.code}</span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3.5 space-y-3">
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground font-medium">
                          <span><AppIcon name="users" /> {b.seats} مقاعد</span>
                          <span><AppIcon name="car" /> {b.guideName}</span>
                          <span><AppIcon name="banknote" /> {b.price}</span>
                        </div>

                        {canRate ? (
                          <div className={`rounded-xl p-3 border ${mine ? "bg-amber-50/60 border-amber-200" : "bg-[#FAF7F2] border-dashed border-amber-300"}`}>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-black text-amber-900">{mine ? "تقييمك لهذه الرحلة" : "قيّم هذه الرحلة"}</span>
                              <div className="flex items-center" dir="ltr">
                                {[1, 2, 3, 4, 5].map((star) => (
                                  <button
                                    key={star}
                                    type="button"
                                    title={`${star} / 5`}
                                    onClick={() => openReview(b, star)}
                                    className="p-0.5 cursor-pointer transition-transform hover:scale-125 active:scale-95"
                                  >
                                    <Star
                                      className={`w-5 h-5 ${mine && star <= mine.stars ? "fill-amber-400 text-amber-400" : "text-stone-300 hover:text-amber-400"}`}
                                    />
                                  </button>
                                ))}
                              </div>
                            </div>
                            {mine?.comment && <p className="text-[11px] text-stone-600 mt-1.5 line-clamp-2">«{mine.comment}»</p>}
                            {mine && (
                              <button
                                type="button"
                                onClick={() => openReview(b)}
                                className="mt-1.5 text-[11px] font-black text-[#0B4F57] hover:underline cursor-pointer"
                              >
                                <AppIcon name="pen" /> تعديل تقييمك
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="rounded-xl p-2.5 bg-slate-50 border border-slate-200 text-[11px] text-slate-500 font-bold">
                            {cancelled
                              ? "أُلغي هذا الحجز، لذلك لا يمكن تقييم الرحلة."
                              : "التقييم يُتاح بعد انتهاء الرحلة."}
                          </div>
                        )}

                        <div className="flex justify-end">
                          <button
                            onClick={() => setTicketModal(b)}
                            className="text-[11px] font-bold px-3 py-1.5 rounded-lg border border-[#0B4F57]/25 text-[#0B4F57] hover:bg-[#0B4F57] hover:text-white transition cursor-pointer"
                          >
                            <AppIcon name="mobile" /> عرض التذكرة
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </SectionCard>
      )}

      {/* Private Trips Tab */}
      {active === "private_trips" && (
        <SectionCard
          title={isAr ? "طلبات الرحلات الخاصة كبار الشخصيات VIP" : "VIP Private Custom Tours"}
          action={
            <button
              type="button"
              onClick={() => setPrivateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#B85D36] hover:bg-[#a04e2c] text-white font-black text-xs transition shadow-sm cursor-pointer"
            >
              <span><AppIcon name="crown" /></span>
              <span>{isAr ? "طلب رحلة خاصة جديدة" : "New Private Trip"}</span>
            </button>
          }
        >
          {privateTrips.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-xl border border-dashed border-border bg-[#FAF7F2]/50">
              <div className="w-12 h-12 mx-auto rounded-xl bg-amber-500/10 text-amber-600 grid place-items-center text-2xl mb-2">
                <AppIcon name="crown" />
              </div>
              <h3 className="text-sm font-bold text-foreground">لا توجد لديك طلبات رحلات خاصة VIP حالياً</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1 mb-4 leading-relaxed">
                صمم برنامج رحلتك المخصص مع عائلتك أو أصدقائك بمرشد سياحي وسيارة خاصة واستمتع بخصوصية تامة.
              </p>
              <button
                type="button"
                onClick={() => setPrivateModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-[#B85D36] hover:bg-[#a04e2c] text-white font-bold text-xs transition shadow-sm cursor-pointer"
              >
                <span><AppIcon name="crown" /></span>
                <span>{isAr ? "طلب رحلة خاصة جديدة" : "Request New Private Trip"}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3.5 text-right">
              {privateTrips.map((p) => {
                let parsedSteps: Array<{ time: string; title: string; desc: string }> | null = null;
                if (p.stations && Array.isArray(p.stations) && p.stations.length > 0) {
                  parsedSteps = p.stations.map((st: any) => ({
                    time: st.station_time || (st.day_number ? `اليوم ${st.day_number}` : "09:00 ص"),
                    title: st.station_title,
                    desc: st.station_desc || "",
                  }));
                } else if (p.admin_itinerary_plan) {
                  try {
                    const parsed = JSON.parse(p.admin_itinerary_plan);
                    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].title) {
                      parsedSteps = parsed;
                    }
                  } catch {}
                }

                const isConfirmed = p.status_order === "مؤكدة" || p.status_order === "مؤكدة ومسددة";
                const isPendingTourist = p.status_order === "بانتظار تأكيد السائح" || p.status_order?.includes("موافقة");
                const isCancelled = p.status_order?.includes("ملغاة") || p.status_order?.includes("مرفوضة");

                return (
                  <div key={p.private_trip_id} className="p-4 sm:p-5 rounded-2xl border border-border bg-white space-y-3.5 shadow-2xs">
                    <div className="flex justify-between items-start gap-2 flex-wrap">
                      <div className="space-y-1.5 flex-1 min-w-[240px]">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-mono font-bold text-muted-foreground bg-slate-100 px-2 py-0.5 rounded-md">
                            #{p.private_trip_id}
                          </span>
                          {p.places && p.places.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 items-center">
                              <span className="text-xs font-bold text-slate-700"><AppIcon name="landmark" /> الوجهة والمعالم:</span>
                              {p.places.map((pl: any, idx: number) => (
                                <span key={idx} className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-900 font-bold text-xs border border-amber-200">
                                  {pl.place_name || pl.name || pl}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <h3 className="font-black text-foreground text-sm sm:text-base">{p.customer_description}</h3>
                          )}
                        </div>

                        {p.customer_requirements && (
                          <div className="text-xs text-amber-950 bg-amber-50/70 p-2 rounded-lg border border-amber-200 leading-relaxed">
                            <span className="font-bold text-amber-900 ml-1"><AppIcon name="pen" /> متطلبات وملاحظات الرحلة:</span>
                            <span>{p.customer_requirements}</span>
                          </div>
                        )}

                        <div className="text-xs text-muted-foreground mt-1 flex flex-wrap gap-3 font-medium items-center">
                          <span><AppIcon name="compass" /> المرشد السياحي: <b>{p.guide_name || p.guide_license_number || "بمعرفة الإدارة"}</b></span>
                          {p.assigned_vehicle && (
                            <button
                              type="button"
                              onClick={() => setSelectedVehicleForModal({
                                plate_number: p.assigned_vehicle ?? undefined,
                                vehicle_type: p.vehicle_model ?? undefined,
                                seating_capacity: p.vehicle_capacity ?? undefined,
                                company_name: p.transport_company_name ?? undefined,
                                transport_company_phone: p.transport_company_phone ?? undefined,
                                vehicle_image: p.vehicle_image ?? undefined,
                                daily_rate: p.vehicle_daily_rate ?? undefined,
                                vehicle_status: p.vehicle_status || "معتمدة",
                              })}
                              className="inline-flex items-center gap-1.5 text-emerald-800 font-bold hover:text-emerald-950 hover:underline cursor-pointer bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 transition"
                            >
                              <span><AppIcon name="bus" /> مركبة النقل: <b>{p.assigned_vehicle}</b> {p.vehicle_model ? `(${p.vehicle_model})` : ""}</span>
                              <span className="text-[11px] bg-emerald-600 text-white px-1.5 py-0.2 rounded font-black">تفاصيل <AppIcon name="eye" /></span>
                            </button>
                          )}
                        </div>
                      </div>
                      <Badge tone={isConfirmed ? "green" : isPendingTourist ? "sea" : isCancelled ? "red" : "sun"}>
                        {p.status_order || "بانتظار تسعير الإدارة"}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs bg-stone-50 p-3 rounded-xl font-medium text-stone-700 border border-stone-200/60">
                      <div><AppIcon name="calendar" /> <b>تاريخ الانطلاق:</b> <span className="font-bold text-slate-900">{formatTripDate(p.preferred_start_date)}</span></div>
                      <div><AppIcon name="hourglass" /> <b>المدة:</b> {p.duration_days} {p.duration_days > 1 ? "أيام" : "يوم واحد"}</div>
                      <div className="col-span-2 sm:col-span-1"><AppIcon name="users" /> <b>المرافقون:</b> {p.number_of_companions} أفراد</div>
                    </div>

                    {/* Proposal Details & Station Itinerary (when Quoted) */}
                    {p.quoted_price ? (
                      <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 font-medium space-y-3">
                        <div className="flex justify-between items-center flex-wrap gap-2 pb-2 border-b border-emerald-200/80">
                          <div>
                            <span className="text-slate-600 font-bold block text-[11px]">التسعيرة الرسمية المقترحة من الإدارة:</span>
                            <span className="text-base sm:text-lg font-black text-emerald-800">{p.quoted_price} د.ل</span>
                            <span className="text-[11px] text-emerald-700 mr-2">(شاملة المرشد السياحي وسيارة النقل والخدمات)</span>
                            {p.additional_expenses ? (
                              <span className="inline-block text-[11px] text-amber-800 bg-amber-100 px-2 py-0.5 rounded mr-2 font-bold border border-amber-300">
                                منها {p.additional_expenses} د.ل مصروفات لوجستية وخدمات
                              </span>
                            ) : null}
                          </div>
                          {p.assigned_vehicle && (
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold text-[11px]">
                                <AppIcon name="bus" /> المركبة المخصصة: {p.assigned_vehicle} {p.vehicle_model ? `(${p.vehicle_model})` : ""}
                              </span>
                              <button
                                type="button"
                                onClick={() => setSelectedVehicleForModal({
                                  plate_number: p.assigned_vehicle ?? undefined,
                                  vehicle_type: p.vehicle_model ?? undefined,
                                  seating_capacity: p.vehicle_capacity ?? undefined,
                                  company_name: p.transport_company_name ?? undefined,
                                  transport_company_phone: p.transport_company_phone ?? undefined,
                                  vehicle_image: p.vehicle_image ?? undefined,
                                  daily_rate: p.vehicle_daily_rate ?? undefined,
                                  vehicle_status: p.vehicle_status || "معتمدة",
                                })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] shadow-2xs transition cursor-pointer"
                              >
                                <span><AppIcon name="eye" /></span>
                                <span>معاينة تفاصيل المركبة</span>
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Assigned Hotels List (From hotels_trip_private) */}
                        {p.hotels && p.hotels.length > 0 && (
                          <div className="p-2.5 rounded-lg bg-teal-50/80 border border-teal-200 text-teal-950 space-y-1">
                            <span className="font-black text-xs flex items-center gap-1.5 text-teal-900">
                              <Building2 className="w-3.5 h-3.5 text-[#00736F]" aria-hidden="true" />
                              <span>الفنادق وأماكن الإقامة المعتمدة للرحلة:</span>
                            </span>
                            <div className="flex flex-wrap gap-2 pt-1">
                              {p.hotels.map((h: any, hidx: number) => (
                                <span key={hidx} className="px-2.5 py-1 rounded-md bg-white border border-teal-200 text-[11px] font-bold text-slate-800 shadow-2xs">
                                  {h.hotel_name || h.name} ({h.city || "ليبيا"}) {"★".repeat(h.star_rating || h.stars || 4)}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Step-by-Step Stations Itinerary Display */}
                        {parsedSteps && parsedSteps.length > 0 ? (
                          <div className="space-y-2">
                            <div className="font-black text-emerald-950 flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <span><AppIcon name="compass" /></span>
                                <span>
                                  جدول محطات الرحلة المقترح ({parsedSteps.length} محطات - {p.duration_days > 1 ? "برنامج الأيام" : "جدول الساعات"}):
                                </span>
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {parsedSteps.map((st, idx) => (
                                <div key={idx} className="p-2.5 rounded-lg bg-white border border-emerald-200/70 space-y-1 shadow-2xs">
                                  <div className="flex items-center gap-2">
                                    <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold font-mono text-[11px] shrink-0">
                                      {st.time}
                                    </span>
                                    <h4 className="font-black text-slate-800 text-xs truncate">{st.title}</h4>
                                  </div>
                                  <p className="text-[11px] text-slate-600 leading-relaxed pr-1">{st.desc}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          p.admin_itinerary_plan && (
                            <div className="text-[11px] text-emerald-900 p-2 rounded-lg bg-white border border-emerald-200/70 font-semibold">
                              <b>خطة ومسار البرنامج:</b> {p.admin_itinerary_plan}
                            </div>
                          )
                        )}

                        {/* Tourist Decision Actions - only when pending tourist decision */}
                        {isPendingTourist && (
                          <div className="pt-3 border-t border-emerald-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <div>
                              <span className="text-xs font-black text-slate-800 block">
                                هل توافق على جدول المحطات والتسعيرة المقترحة؟
                              </span>
                              <span className="text-[11px] text-slate-500">
                                عند التأكيد سيتم اعتماد الحجز وسداد الرسوم بحسب سياسة السداد بمقر الشركة.
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleTouristDecision(p.private_trip_id, "مؤكدة")}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition cursor-pointer shadow-xs flex items-center gap-1.5"
                              >
                                <span><AppIcon name="check" /></span>
                                <span>قبول وتأكيد الحجز</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  if (await platformConfirm("هل أنت متأكد من رغبتك في إلغاء طلب هذه الرحلة الخاصة؟")) {
                                    handleTouristDecision(p.private_trip_id, "ملغاة من السائح");
                                  }
                                }}
                                className="px-3.5 py-2 rounded-xl border border-red-200 text-red-600 hover:bg-red-50 font-bold text-xs transition cursor-pointer flex items-center gap-1"
                              >
                                <span><AppIcon name="x" /></span>
                                <span>إلغاء الطلب</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {isConfirmed && (
                          <div className="pt-2 border-t border-emerald-200 text-xs text-emerald-800 font-bold flex items-center justify-between flex-wrap gap-2">
                            <span className="flex items-center gap-1.5">
                              <span><AppIcon name="check" /></span>
                              <span>تم تأكيد حجز هذه الرحلة الخاصة بنجاح وفق الجدول المعتمد أعلاه.</span>
                            </span>
                            <span className="text-[11px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md font-black">
                              سداد الحجز فيزيائياً بمقر الشركة
                            </span>
                          </div>
                        )}

                        {isCancelled && (
                          <div className="pt-2 border-t border-red-200 text-xs text-red-700 font-bold flex items-center gap-1.5">
                            <span><AppIcon name="x" /></span>
                            <span>تم إلغاء هذه الرحلة الخاصة ({p.status_order}).</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xl"><AppIcon name="hourglass" /></span>
                          <div>
                            <span className="font-bold block">الطلب قيد المراجعة وإعداد الجدول الزمني من الإدارة</span>
                            <span className="text-[11px] text-amber-700">تقوم إدارة المنصة بدراسة المسار وتعيين مركبة النقل وإعداد محطات الرحلة وحساب التكلفة.</span>
                          </div>
                        </div>
                        <span className="text-[11px] text-amber-800 font-black bg-amber-100 px-2.5 py-1 rounded-lg border border-amber-300">
                          بانتظار تسعير الإدارة
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SectionCard>
      )}

      {/* Embedded Private Trip Modal for Tourist */}
      <PrivateTripModal
        open={privateModalOpen}
        onClose={() => {
          setPrivateModalOpen(false);
          // Refresh this tourist's private trips from DelniDB
          const u = getStoredSession().user || {};
          const tid = u.tourist_id || u.id || "";
          if (tid) apiGetPrivateTrips(tid).then(setPrivateTrips);
        }}
      />

      {active === "event_tickets" && <TouristEventTickets onCount={setEventTicketsCount} />}
      {tracking && <BusTrackerModal kind={tracking.kind} tripId={tracking.tripId} onClose={() => setTracking(null)} />}

      {/* Favorites Wishlist Tab */}
      {active === "favorites" && (
        <SectionCard
          title="مفضلتي "
          action={
            <span className="text-xs font-bold text-muted-foreground">
              {favorites.size} عناصر محفوظة بحسابك
            </span>
          }
        >
          <FavoritesWishlist />
        </SectionCard>
      )}

      {/* «حقيبتي»: what the tourist will take on each trip, checked before leaving */}
      {active === "bag" && (
        <SectionCard
          title="حقيبتي"
          action={<span className="text-xs font-bold text-muted-foreground">راجعها قبل أن تخرج</span>}
        >
          <TravelBag />
        </SectionCard>
      )}

      {/* Payment Instructions Tab */}
      {active === "company_payment" && (
        <SectionCard title={isAr ? "تعليمات السداد" : "Payment Instructions"}>
          <div className="space-y-4 text-right">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-1.5 text-amber-900 font-medium leading-relaxed">
              <div className="text-sm font-bold text-amber-800"><AppIcon name="pushpin" /> الدفع الفيزيائي بموقع الشركة:</div>
              <p>تسهيلاً على السياح وحفاظاً على الشفافية، يتم تأكيد وسداد كافة الرحلات والحجوزات <b>فيزيائياً ونقداً بمقر وموقع شركة النقل المعتمد</b> أو المكتب الرئيسي لمنصة دلّني.</p>
            </div>

            <div className="grid md:grid-cols-3 gap-3.5 text-xs">
              <div className="p-3.5 rounded-xl border border-border bg-white space-y-1">
                <div className="font-bold text-foreground text-xs">1. حجز المقعد مبدئياً</div>
                <p className="text-muted-foreground">احجز مقعدك من المنصة للحصول على كود الحجز المبدئي وتأمين دورك بالرحلة.</p>
              </div>
              <div className="p-3.5 rounded-xl border border-border bg-white space-y-1">
                <div className="font-bold text-foreground text-xs">2. زيارة مقر الشركة</div>
                <p className="text-muted-foreground">توجه لفرع وموقع الشركة قبل موعد الرحلة مع إبراز كود الحجز ورقم الهاتف.</p>
              </div>
              <div className="p-3.5 rounded-xl border border-border bg-white space-y-1">
                <div className="font-bold text-foreground text-xs">3. استلام التذكرة المؤكدة</div>
                <p className="text-muted-foreground">عند السداد الفيزيائي بمقر الشركة يتم تفعيل التذكرة النهائية واعتماد الصعود.</p>
              </div>
            </div>
          </div>
        </SectionCard>
      )}

      {/* Profile Edit Tab - Clean Labels without Technical DB Field Names */}
      {active === "profile" && (
        <SectionCard title="الملف الشخصي وبيانات حساب السائح">
          <form className="max-w-xl space-y-3.5 text-right" onSubmit={handleUpdateProfile}>
            {/* Read-only Tourist ID (National ID / Passport) */}
            <div>
              <label className="text-xs font-bold text-foreground mb-1 block">رقم جواز السفر / الرقم الوطني</label>
              <input
                type="text"
                value={touristInfo.tourist_id}
                disabled
                className="w-full h-9 px-3 rounded-xl border border-border bg-stone-100 text-stone-600 font-mono text-xs font-bold text-right cursor-not-allowed select-none"
              />
              <span className="text-[11px] text-stone-400 mt-0.5 block">الرقم المعتمد عند التسجيل (غير قابل للتعديل لأسباب أمنية)</span>
            </div>

            <Field
              label="الاسم بالكامل"
              value={touristInfo.full_name}
              onChange={(v) => setTouristInfo({ ...touristInfo, full_name: v })}
              pattern={/^[\u0600-\u06FF\sA-Za-z]+$/}
              errorMessage="الاسم يجب أن يحتوي على حروف فقط (عربي/إنجليزي)"
              maxLength={50}
            />

            <Field
              label="البريد الإلكتروني"
              type="email"
              value={touristInfo.email}
              onChange={(v) => setTouristInfo({ ...touristInfo, email: v })}
              pattern={/^[^\s@]+@[^\s@]+\.[^\s@]+$/}
              errorMessage="صيغة البريد الإلكتروني غير صحيحة"
            />

            <LibyanPhoneField
              label="رقم الهاتف"
              value={touristInfo.phone_number}
              onChange={(v) => setTouristInfo({ ...touristInfo, phone_number: v.replace(/\D/g, "").slice(0, 10) })}
            />

            <label className="block space-y-1.5 text-right">
              <span className="text-xs font-bold text-slate-700">تاريخ الميلاد</span>
              <input
                type="date"
                value={touristInfo.birth_date}
                max={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setTouristInfo({ ...touristInfo, birth_date: e.target.value })}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold outline-none focus:border-[#00736F] focus:ring-2 focus:ring-[#00736F]/15"
              />
              {touristInfo.birth_date && ageFrom(touristInfo.birth_date) !== null && (
                <span className="block text-[11px] text-slate-500">العمر: {yearsLabel(ageFrom(touristInfo.birth_date) as number)}</span>
              )}
            </label>

            <Field
              label="كلمة المرور الجديدة (اختياري)"
              type="password"
              value={touristInfo.password}
              onChange={(v) => setTouristInfo({ ...touristInfo, password: v })}
              placeholder="اتركها فارغة إذا لم ترغب بتغييرها"
            />

            {(touristInfo.password || emailChanged) && (
              <Field
                label="كلمة المرور الحالية"
                type="password"
                value={touristInfo.current_password}
                onChange={(v) => setTouristInfo({ ...touristInfo, current_password: v })}
                placeholder={emailChanged ? "مطلوبة لتأكيد تغيير البريد الإلكتروني" : "مطلوبة لتأكيد تغيير كلمة المرور"}
              />
            )}

            <button className="px-5 h-9 bg-[#0B4F57] hover:bg-[#13445C] text-white font-bold text-xs rounded-xl shadow-xs transition cursor-pointer mt-2">
              حفظ وتحديث بيانات الحساب ✓
            </button>
          </form>
          <DeleteAccountBox />
        </SectionCard>
      )}

      {/* E-Ticket View Modal: the shared Delni ticket, printable on its own */}
      {ticketModal && (
        <Modal open={!!ticketModal} onClose={() => setTicketModal(null)} size="lg">
          <div className="bg-[#F3ECE1] p-3 sm:p-6 rounded-3xl">
            <ETicket
              ref={ticketRef}
              code={ticketModal.code}
              tripName={ticketModal.tripName}
              kindLabel={ticketModal.type}
              status={ticketModal.status === "ملغية" ? "cancelled" : ticketModal.attended ? "completed" : "confirmed"}
              statusLabel={ticketModal.status === "ملغية" ? (ticketModal.statusLabel || "ملغاة") : ticketModal.attended ? "تم الحضور" : "مؤكدة"}
              facts={[
                { icon: "calendar", label: "التاريخ", value: ticketModal.date, sub: ticketModal.time || undefined },
                { icon: "pin", label: "الانطلاق", value: ticketModal.pickup.replace(/^نقطة الانطلاق:\s*/, "") },
                { icon: "compass", label: "المرشد السياحي", value: ticketModal.guideName },
                { icon: "bus", label: "الناقل", value: ticketModal.companyName, sub: ticketModal.vehicleModel !== "غير محدد" ? ticketModal.vehicleModel : undefined },
              ]}
              seats={ticketModal.seats}
              total={ticketModal.price}
              actions={
                <>
                  <button
                    type="button"
                    onClick={() => printTicket(ticketRef.current, `تذكرة ${ticketModal.code}`)}
                    className="h-11 px-5 rounded-full bg-white ring-1 ring-[#E8E2D6] text-[#0F172A] font-black text-sm hover:bg-[#FAF8F5] transition flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" /> طباعة التذكرة
                  </button>
                  <button
                    type="button"
                    onClick={() => setTicketModal(null)}
                    className="h-11 px-6 rounded-full bg-[#00736F] hover:bg-[#0B3B4A] text-white font-black text-sm transition cursor-pointer"
                  >
                    إغلاق
                  </button>
                </>
              }
            />
          </div>
        </Modal>
      )}

      {/* Trip Rating & Review Modal: photo header, stars that light up on hover, quick words and a thank-you state */}
      {reviewModalTicket && (() => {
        const shownStars = hoverStar || reviewStars;
        const moods = [
          { face: <AppIcon name="frown" />, label: "تجربة غير مرضية", ink: "text-rose-600", bg: "from-rose-50 to-white" },
          { face: <AppIcon name="frown" />, label: "تحتاج لتحسين", ink: "text-orange-600", bg: "from-orange-50 to-white" },
          { face: <AppIcon name="meh" />, label: "مقبولة", ink: "text-amber-600", bg: "from-amber-50 to-white" },
          { face: <AppIcon name="smile" />, label: "جيدة جداً", ink: "text-emerald-600", bg: "from-emerald-50 to-white" },
          { face: <AppIcon name="smile-plus" />, label: "ممتازة جداً", ink: "text-teal-700", bg: "from-teal-50 to-white" },
        ];
        const mood = moods[shownStars - 1];
        const quickTags = reviewStars >= 4
          ? ["تنظيم ممتاز", "مرشد رائع", "نقل مريح", "معالم مذهلة", "يستحق السعر", "أنصح بها"]
          : ["تأخر في المواعيد", "النقل يحتاج تحسين", "البرنامج مزدحم", "السعر مرتفع", "ضعف التواصل"];
        return (
          <Modal open={!!reviewModalTicket} onClose={() => setReviewModalTicket(null)} size="md">
            <div className="bg-white rounded-3xl overflow-hidden text-right" dir="rtl">
              {/* Photo header */}
              <div className="relative h-32 bg-[#0B1727]">
                {reviewModalTicket.tripImage && (
                  <img loading="lazy" decoding="async" src={reviewModalTicket.tripImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-70" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1727] via-[#0B1727]/50 to-transparent" />
                <button
                  type="button"
                  onClick={() => setReviewModalTicket(null)}
                  aria-label="إغلاق"
                  className="absolute top-3 left-3 w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 backdrop-blur text-white grid place-items-center text-sm transition cursor-pointer"
                >
                  ✕
                </button>
                <div className="absolute bottom-3 right-4 left-14 text-white">
                  <div className="text-[11px] font-bold text-white/70">
                    {reviewModalTicket.type} · {reviewModalTicket.date}
                  </div>
                  <h3 className="font-black text-base leading-snug truncate">{reviewModalTicket.tripName}</h3>
                  <div className="text-[11px] text-white/70 font-medium truncate"><AppIcon name="compass" /> {reviewModalTicket.guideName}</div>
                </div>
              </div>

              {reviewSuccessMsg ? (
                <div className="px-6 py-10 text-center animate-in fade-in zoom-in-95 duration-300">
                  <div className="w-20 h-20 mx-auto rounded-full bg-emerald-100 grid place-items-center text-4xl animate-in zoom-in-50 duration-500">✓</div>
                  <h4 className="mt-4 font-black text-lg text-foreground">شكراً لك! <AppIcon name="party" /></h4>
                  <p className="text-xs text-muted-foreground mt-1">تم حفظ تقييمك، وسيظهر في صفحة الرحلة لباقي السياح.</p>
                  <div className="flex justify-center gap-0.5 mt-3" dir="ltr">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star key={s} className={`w-6 h-6 ${s <= reviewStars ? "fill-amber-400 text-amber-400" : "text-stone-200"}`} />
                    ))}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="p-5 space-y-4">
                  {/* Stars with a face and words that follow the pointer */}
                  <div className={`rounded-2xl bg-gradient-to-b ${mood.bg} border border-stone-100 py-4 text-center transition-colors duration-300`}>
                    <div key={shownStars} className="text-5xl leading-none animate-in zoom-in-75 duration-200">{mood.face}</div>
                    <div className="flex justify-center items-center gap-1 mt-3" dir="ltr" onMouseLeave={() => setHoverStar(0)}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          aria-label={`${star} من 5`}
                          onMouseEnter={() => setHoverStar(star)}
                          onClick={() => {
                            if ((star >= 4) !== (reviewStars >= 4)) setReviewTags([]);
                            setReviewStars(star);
                          }}
                          className="p-0.5 cursor-pointer transition-transform duration-150 hover:scale-125 active:scale-90"
                        >
                          <Star
                            className={`w-9 h-9 transition-colors duration-150 ${
                              star <= shownStars ? "fill-amber-400 text-amber-400 drop-shadow-sm" : "text-stone-300"
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                    <div className={`mt-2 text-sm font-black ${mood.ink}`}>{mood.label}</div>
                  </div>

                  {/* Quick words */}
                  <div>
                    <div className="text-xs font-bold text-foreground mb-2">{reviewStars >= 4 ? "ما الذي أعجبك؟" : "ما الذي يحتاج تحسين؟"}</div>
                    <div className="flex flex-wrap gap-2">
                      {quickTags.map((t) => {
                        const on = reviewTags.includes(t);
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setReviewTags((prev) => (on ? prev.filter((x) => x !== t) : [...prev, t]))}
                            className={`px-3 h-8 rounded-full text-xs font-bold border transition-all duration-200 cursor-pointer active:scale-95 ${
                              on
                                ? "bg-[#0B4F57] border-[#0B4F57] text-white shadow-sm"
                                : "bg-white border-stone-200 text-stone-700 hover:border-[#0B4F57]/40 hover:bg-[#0B4F57]/5"
                            }`}
                          >
                            {on ? "✓ " : ""}
                            {t}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <textarea
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="أضف تفاصيل تجربتك (اختياري)..."
                      rows={3}
                      maxLength={400}
                      className="w-full p-3 rounded-2xl border border-stone-200 bg-stone-50/50 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B4F57]/20 focus:border-[#0B4F57] text-right transition resize-none"
                    />
                    <div className="flex justify-between text-[11px] text-muted-foreground mt-0.5">
                      <span>يظهر تقييمك في صفحة الرحلة لجميع السياح.</span>
                      <span>{reviewComment.length}/400</span>
                    </div>
                  </div>

                  {reviewErrorMsg && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 font-bold animate-in fade-in slide-in-from-top-1">
                      <AppIcon name="alert" /> {reviewErrorMsg}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isSubmittingReview}
                      className="flex-1 h-11 rounded-2xl bg-[#0B4F57] hover:bg-[#093f46] disabled:opacity-60 text-white text-sm font-black transition flex items-center justify-center gap-2 cursor-pointer shadow-sm active:scale-[0.98]"
                    >
                      {isSubmittingReview ? (
                        <>
                          <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                          جاري الإرسال...
                        </>
                      ) : (
                        <>إرسال التقييم <AppIcon name="star" /></>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setReviewModalTicket(null)}
                      className="px-4 h-11 rounded-2xl text-stone-500 hover:bg-stone-100 text-sm font-bold transition cursor-pointer"
                    >
                      لاحقاً
                    </button>
                  </div>
                </form>
              )}
            </div>
          </Modal>
        );
      })()}

{selectedVehicleForModal && (
        <VehicleDetailsModal
          vehicle={selectedVehicleForModal}
          onClose={() => setSelectedVehicleForModal(null)}
        />
      )}
    </DashboardShell>
  );
}

function LibyanPhoneField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [error, setError] = useState("");
  const handleChange = (val: string) => {
    onChange(val);
    setError(val && !/^09\d{8}$/.test(val) ? "يجب أن يبدأ بـ 09 ويتكون من 10 أرقام (مثال: 0912345678)" : "");
  };
  return (
    <div>
      <label className="text-xs font-bold text-foreground mb-1 block">{label}</label>
      <input
        type="tel"
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder="09..."
        className={`w-full h-9 px-3 rounded-xl border bg-white text-right focus:outline-none text-xs font-semibold ${
          error ? "border-red-500" : "border-border focus:border-primary"
        }`}
      />
      {error && <div className="text-[11px] text-red-500 mt-1 font-bold">{error}</div>}
    </div>
  );
}

function Field({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  pattern,
  errorMessage,
  maxLength,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  pattern?: RegExp;
  errorMessage?: string;
  maxLength?: number;
}) {
  const [error, setError] = useState("");
  const handleChange = (val: string) => {
    if (maxLength && val.length > maxLength) return;
    onChange(val);
    if (pattern && val) {
      setError(!pattern.test(val) ? errorMessage || "إدخال غير صحيح" : "");
    } else {
      setError("");
    }
  };
  return (
    <div>
      <label className="text-xs font-bold text-foreground mb-1 block">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full h-9 px-3 rounded-xl border bg-white text-right focus:outline-none text-xs font-semibold ${
          error ? "border-red-500" : "border-border focus:border-primary"
        }`}
      />
      {error && <div className="text-[11px] text-red-500 mt-1 font-bold">{error}</div>}
    </div>
  );
}

/**
 * The tourist deletes their own account (POST /auth/delete-account). Refused while a booking or a private trip is still
 * to come; otherwise the personal data is wiped for good and past bookings stay without a name.
 */
function DeleteAccountBox() {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!password) return setError("اكتب كلمة المرور لتأكيد حذف الحساب.");
    if (!(await platformConfirm("سيُحذف حسابك وبياناتك الشخصية نهائياً ولا يمكن التراجع عن ذلك. هل تريد المتابعة؟"))) return;
    setBusy(true);
    const res = await laravelRequest("POST", "/auth/delete-account", { password });
    setBusy(false);
    if (!res.ok) return setError(res.error || "تعذّر حذف الحساب، حاول مرة أخرى.");
    clearStoredSession();
    alert("تم حذف حسابك وبياناتك الشخصية نهائياً. شكراً لاستخدامك منصة «دلّني».");
    window.location.href = "/";
  };

  return (
    <div className="mt-6 pt-5 border-t border-red-100">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-sm font-black text-red-700">حذف الحساب</div>
          <p className="text-xs text-slate-500 mt-1 max-w-md leading-relaxed">
            تُحذف بياناتك الشخصية نهائياً (الاسم والبريد والهاتف والمفضلة والإشعارات). حجوزاتك السابقة تبقى في سجلات المنصة دون اسمك.
            لا يمكن الحذف ما دام لديك حجز في رحلة لم تنتهِ.
          </p>
        </div>
        {!open && (
          <button type="button" onClick={() => setOpen(true)} className="h-9 px-4 rounded-xl border border-red-200 text-red-700 hover:bg-red-50 text-xs font-black transition">
            حذف حسابي
          </button>
        )}
      </div>
      {open && (
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-2">
          <label className="flex-1 min-w-52">
            <span className="text-xs font-bold text-slate-700 mb-1 block">كلمة المرور للتأكيد</span>
            <input
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-slate-300 text-sm outline-none focus:border-red-400"
            />
          </label>
          <button type="button" onClick={() => { setOpen(false); setPassword(""); setError(""); }} className="h-10 px-4 rounded-xl border border-slate-300 text-xs font-black">
            إلغاء
          </button>
          <button disabled={busy} className="h-10 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black transition">
            {busy ? "جارٍ الحذف..." : "حذف الحساب نهائياً"}
          </button>
          {error && <div className="w-full text-xs font-bold text-red-700">{error}</div>}
        </form>
      )}
    </div>
  );
}
