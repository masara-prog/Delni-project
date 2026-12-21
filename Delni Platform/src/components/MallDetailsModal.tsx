import { useState } from "react";
import { ExperiencesButton } from "@/components/TouristExperiences";
import { CalendarX, Check, Clock3, Layers, Link2, MapPin, Phone, Store } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { closedDayLabel, hoursLabel, openState, serviceInfo, MALL_FALLBACK_PHOTO, type Mall } from "@/lib/malls";
import { PlaceDetailsShell, DetailsButton, type DetailFact } from "@/components/PlaceDetailsShell";

/** Directions link: the stored map link when it is one, otherwise a Google Maps search by name and city. */
export function mallMapsLink(mall: Mall): string {
  return /^https?:\/\//i.test(mall.mapsUrl)
    ? mall.mapsUrl
    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${mall.name} ${mall.city}`)}`;
}

const ACCENT = "#00736F";

/** A mall's details, in the beaches design: open now, hours, day off, stores, floors, the services and the contact buttons. */
export function MallDetailsModal({ mall, onClose }: { mall: Mall | null; onClose: () => void }) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const [copied, setCopied] = useState(false);
  if (!mall) return null;

  const state = openState(mall, isAr);
  const phone = mall.phone.replace(/[^0-9+]/g, "");

  const share = () => {
    const url = `${window.location.origin}/malls?open=${encodeURIComponent(mall.id)}`;
    if (navigator.share) navigator.share({ title: mall.name, text: `${mall.name} في ${mall.city} على منصة دلّني`, url }).catch(() => {});
    else {
      navigator.clipboard?.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const facts: DetailFact[] = [
    { icon: Clock3, label: "ساعات العمل", value: hoursLabel(mall, isAr), sub: state.hint },
    { icon: CalendarX, label: "أيام العمل", value: closedDayLabel(mall.closedDay, isAr), sub: mall.closedDay ? "عطلة أسبوعية" : "بدون عطلة" },
    { icon: MapPin, label: "المدينة", value: mall.city },
    { icon: Store, label: "المحلات", value: mall.storesCount ? `${mall.storesCount} محلاً تقريباً` : undefined, sub: mall.storesCount ? "ماركات محلية وعالمية" : undefined },
    { icon: Layers, label: "الطوابق", value: mall.floorsCount ? `${mall.floorsCount} ${mall.floorsCount <= 10 ? "طوابق" : "طابقاً"}` : undefined },
  ];

  return (
    <PlaceDetailsShell
      title={mall.name}
      place={mall.city}
      tag="مول تجاري"
      photos={mall.photos}
      fallbackPhotos={[MALL_FALLBACK_PHOTO]}
      accent={ACCENT}
      onClose={onClose}
      topActions={
        <button type="button" onClick={share} aria-label="مشاركة" title="مشاركة" className="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 grid place-items-center cursor-pointer transition">
          {copied ? <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
        </button>
      }
      badges={
        <span className={`inline-flex items-center gap-2 ps-2.5 pe-3.5 py-1.5 rounded-full text-xs font-black ring-1 ${state.open ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-rose-50 text-rose-700 ring-rose-200"}`}>
          <span className={`w-2 h-2 rounded-full ${state.open ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
          {state.label}
        </span>
      }
      facts={facts}
      description={mall.description}
      chips={mall.services.map((s) => serviceInfo(s).label(isAr))}
      chipsTitle="الخدمات المتوفرة"
      mapsUrl={mallMapsLink(mall)}
      footer={phone ? <DetailsButton href={`tel:${phone}`} icon={Phone} label={mall.phone} /> : undefined}
    >
      <ExperiencesButton type="mall" id={String(mall.id)} title={mall.name} />
    </PlaceDetailsShell>
  );
}
