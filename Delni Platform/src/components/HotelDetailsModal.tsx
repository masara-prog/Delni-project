import { useState } from "react";
import { ExperiencesButton } from "@/components/TouristExperiences";
import { NearbyPlaces } from "@/components/NearbyPlaces";
import { FavoriteButton } from "@/components/FavoriteButton";
import { DiscountPassButton } from "@/components/DiscountPass";
import { PlaceDetailsShell, DetailsButton, type DetailFact } from "@/components/PlaceDetailsShell";
import { BadgePercent, BedDouble, Building2, Check, Clock, ConciergeBell, Link2, MapPin, MessageCircle, Phone, ShieldCheck, Star } from "lucide-react";

export type HotelData = {
  id: string;
  name: string;
  city: string;
  address: string;
  mapsQuery: string;
  phone: string;
  stars: number;
  partnership_status: string;
  photos: string[];
  price?: number;
  originalPrice?: number;
  rating?: number;
  ratingWord?: string;
  reviewsCount?: number;
  discountPct?: number;
  propertyType?: string;
  badge?: string;
  description?: string;
  working_hours?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  whatsapp?: string;
  amenities?: string[];
};

const ACCENT = "#0B4F57";
const TYPE_AR: Record<string, string> = { hotel: "فندق", resort: "منتجع سياحي", apartment: "شقق فندقية", heritage: "مخيم صحراوي" };

/** A hotel's details, in the beaches design (photos on one side, the facts and buttons on the other). */
export function HotelDetailsModal({
  hotel,
  open,
  onClose,
  onOpenNearby,
}: {
  hotel: HotelData | null;
  open: boolean;
  onClose: () => void;
  // Opens another place of the same kind (picked in "nearby places") in this window
  onOpenNearby?: (id: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  if (!open || !hotel) return null;

  const discountPct = Number(hotel.discountPct) || 0;
  const stars = Math.min(5, Math.max(0, Number(hotel.stars) || 0));
  const phone = String(hotel.phone || "").trim();
  const whatsapp = String(hotel.whatsapp || hotel.phone || "").replace(/\D/g, "").replace(/^0+/, "").replace(/^218/, "");
  const typeAr = TYPE_AR[String(hotel.propertyType || "").toLowerCase()] || hotel.propertyType || "فندق";
  const hours = String(hotel.working_hours || "").trim();
  const hoursHaveCheckIn = /وصول|مغادرة/.test(hours);
  const active = hotel.partnership_status !== "غير نشط" && hotel.partnership_status !== "موقوف";

  const share = () => {
    const url = window.location.href;
    if (navigator.share) navigator.share({ title: hotel.name, text: `${hotel.name} في ${hotel.city} على منصة دلّني`, url }).catch(() => {});
    else {
      navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const facts: DetailFact[] = [
    { icon: MapPin, label: "المدينة", value: hotel.city, sub: hotel.address && hotel.address !== hotel.city ? hotel.address : undefined },
    { icon: Star, label: "التصنيف", value: stars ? `${stars} ${stars <= 2 ? "نجمة" : "نجوم"}` : undefined, sub: stars ? <span className="text-amber-500 tracking-widest">{"★".repeat(stars)}</span> : undefined },
    { icon: BedDouble, label: "نوع الإقامة", value: typeAr },
    { icon: Clock, label: "الاستقبال", value: hours || "على مدار الساعة" },
    { icon: ConciergeBell, label: "الوصول والمغادرة", value: hoursHaveCheckIn ? undefined : "وصول 14:00", sub: "مغادرة 12:00" },
    { icon: BadgePercent, label: "خصم دلّني", value: discountPct > 0 ? `${discountPct}%` : undefined, sub: discountPct > 0 ? "بتصريح الخصم" : undefined },
  ];

  return (
    <PlaceDetailsShell
      title={hotel.name}
      place={hotel.address || hotel.city}
      tag={typeAr}
      photos={hotel.photos ?? []}
      fallbackPhotos={["/assets/ai_hotel.jpg", "/assets/hotel_resort.jpg", "/assets/dest-tripoli-harbor.jpg"]}
      accent={ACCENT}
      onClose={onClose}
      topActions={
        <>
          <button type="button" onClick={share} aria-label="مشاركة" title="مشاركة" className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 grid place-items-center cursor-pointer transition">
            {copied ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
          </button>
          <FavoriteButton itemType="hotel" itemId={hotel.id} itemTitle={hotel.name} size="md" />
        </>
      }
      badges={
        <>
          {stars > 0 && (
            <span className="inline-flex items-center gap-1.5 ps-1.5 pe-3 py-1 rounded-full bg-amber-50 text-amber-900 ring-1 ring-amber-200 text-xs font-black">
              <span className="w-6 h-6 rounded-full grid place-items-center bg-amber-400 text-white"><Star className="w-3.5 h-3.5 fill-white" aria-hidden="true" /></span>
              {stars} نجوم
            </span>
          )}
          <span className={`inline-flex items-center gap-1.5 ps-1.5 pe-3 py-1 rounded-full text-xs font-black ring-1 ${active ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-slate-100 text-slate-600 ring-slate-200"}`}>
            <span className={`w-6 h-6 rounded-full grid place-items-center text-white ${active ? "bg-emerald-500" : "bg-slate-400"}`}><ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /></span>
            {active ? "شريك معتمد في دلّني" : "غير نشط حالياً"}
          </span>
          {discountPct > 0 && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500 text-white text-xs font-black">خصم {discountPct}%</span>
          )}
        </>
      }
      facts={facts}
      description={hotel.description}
      chips={hotel.amenities ?? []}
      chipsTitle="المرافق والخدمات"
      mapsUrl={hotel.mapsQuery || `${hotel.name} ${hotel.city}`}
      footer={
        <>
          {phone && <DetailsButton href={`tel:${phone}`} icon={Phone} label={phone} />}
          {whatsapp && (
            <DetailsButton
              href={`https://wa.me/218${whatsapp}?text=${encodeURIComponent(`مرحباً، أود الاستفسار عن ${hotel.name} بعد الاطلاع عليه عبر منصة دلّني السياحية.`)}`}
              icon={MessageCircle}
              label="واتساب"
              tone="green"
              external
            />
          )}
        </>
      }
    >
      {discountPct > 0 && <DiscountPassButton kind="hotel" id={String(hotel.id)} discount={discountPct} />}
      <ExperiencesButton type="hotel" id={String(hotel.id)} title={hotel.name} />
      <NearbyPlaces kind="hotel" id={String(hotel.id)} mapsUrl={hotel.mapsQuery} city={hotel.city} onOpenSameKind={onOpenNearby} />
      <p className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400">
        <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
        دليل تعريفي: الحجز والاستفسار مباشرة مع إدارة الفندق
      </p>
    </PlaceDetailsShell>
  );
}
