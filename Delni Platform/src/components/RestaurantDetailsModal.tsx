import { useState } from "react";
import { ExperiencesButton } from "@/components/TouristExperiences";
import { FavoriteButton } from "@/components/FavoriteButton";
import { DiscountPassButton } from "@/components/DiscountPass";
import { RestaurantBranches } from "@/components/RestaurantBranches";
import { PlaceDetailsShell, DetailsButton, type DetailFact } from "@/components/PlaceDetailsShell";
import type { Branch } from "@/lib/branches";
import { BadgePercent, Check, ChefHat, Clock, Coins, Link2, MapPin, MessageCircle, Phone, Soup, Star, Store } from "lucide-react";

export type RestaurantData = {
  id: string;
  name: string;
  category?: "seafood" | "traditional" | "fastfood" | "cafe";
  type: string;
  city: string;
  address: string;
  phone: string;
  mapsQuery: string;
  rating: number;
  ratingWord: string;
  reviewsCount: number;
  priceRange: string;
  hours: string;
  specialty: string;
  photos: string[];
  signatureDishes?: string[];
  features?: string[];
  description?: string;
  discountPct?: number;
  partnership_status?: string;
  whatsapp?: string;
  contract_start_date?: string;
  contract_end_date?: string;
  branches?: Branch[];
};

const ACCENT = "#D96B27";

/** A restaurant's or café's details, in the beaches design. */
export function RestaurantDetailsModal({
  restaurant,
  open,
  onClose,
}: {
  restaurant: RestaurantData | null;
  open: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  if (!open || !restaurant) return null;

  const r = restaurant;
  const discountPct = Number(r.discountPct) || 0;
  const phone = String(r.phone || "").trim();
  const whatsapp = String(r.whatsapp || r.phone || "").replace(/\D/g, "").replace(/^0+/, "").replace(/^218/, "");
  const rating = Number(r.rating) || 0;
  const branches = r.branches ?? [];

  const share = () => {
    const url = window.location.href;
    if (navigator.share) navigator.share({ title: r.name, text: `${r.name} في ${r.city} على منصة دلّني`, url }).catch(() => {});
    else {
      navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const facts: DetailFact[] = [
    { icon: Clock, label: "ساعات العمل", value: r.hours || undefined },
    { icon: Soup, label: "نوع المأكولات", value: r.type || undefined },
    { icon: MapPin, label: "المدينة", value: r.city, sub: r.address && r.address !== r.city ? r.address : undefined },
    { icon: ChefHat, label: "التخصص", value: r.specialty || undefined },
    { icon: Coins, label: "الأسعار", value: r.priceRange || undefined },
    { icon: Store, label: "الفروع", value: branches.length > 1 ? `${branches.length} فروع` : undefined },
    { icon: BadgePercent, label: "خصم دلّني", value: discountPct > 0 ? `${discountPct}%` : undefined, sub: discountPct > 0 ? "بتصريح الخصم" : undefined },
  ];

  const chips = [...(r.signatureDishes ?? []), ...(r.features ?? [])].filter((c, i, all) => c && all.indexOf(c) === i);

  return (
    <PlaceDetailsShell
      title={r.name}
      place={r.address || r.city}
      tag={r.type}
      photos={r.photos ?? []}
      fallbackPhotos={["/assets/restaurant-libya.jpg", "/assets/ai_food.jpg", "/assets/cafe-libya.jpg"]}
      accent={ACCENT}
      onClose={onClose}
      topActions={
        <>
          <button type="button" onClick={share} aria-label="مشاركة" title="مشاركة" className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 grid place-items-center cursor-pointer transition">
            {copied ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
          </button>
          <FavoriteButton itemType="restaurant" itemId={r.id} itemTitle={r.name} size="md" />
        </>
      }
      badges={
        <>
          {rating > 0 && (
            <span className="inline-flex items-center gap-1.5 ps-1.5 pe-3 py-1 rounded-full bg-amber-50 text-amber-900 ring-1 ring-amber-200 text-xs font-black">
              <span className="w-6 h-6 rounded-full grid place-items-center bg-amber-400 text-white"><Star className="w-3.5 h-3.5 fill-white" aria-hidden="true" /></span>
              {rating.toFixed(1)} {r.ratingWord}
              {r.reviewsCount > 0 && <span className="font-bold text-amber-700/80">({r.reviewsCount})</span>}
            </span>
          )}
          {discountPct > 0 && <span className="inline-flex items-center px-3 py-1 rounded-full bg-rose-500 text-white text-xs font-black">خصم {discountPct}%</span>}
        </>
      }
      facts={facts}
      description={r.description}
      chips={chips}
      chipsTitle="أطباق ومميزات"
      mapsUrl={r.mapsQuery || `${r.name} ${r.city}`}
      footer={
        <>
          {phone && <DetailsButton href={`tel:${phone}`} icon={Phone} label={phone} />}
          {whatsapp && <DetailsButton href={`https://wa.me/218${whatsapp}`} icon={MessageCircle} label="واتساب" tone="green" external />}
        </>
      }
    >
      {branches.length > 1 && <RestaurantBranches restaurantName={r.name} branches={branches} />}
      {discountPct > 0 && <DiscountPassButton kind="restaurant" id={String(r.id)} discount={discountPct} />}
      <ExperiencesButton type="restaurant" id={String(r.id)} title={r.name} />
    </PlaceDetailsShell>
  );
}
