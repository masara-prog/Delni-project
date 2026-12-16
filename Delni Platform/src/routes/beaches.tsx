import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SunMedium, MapPin, Shell, Waves } from "lucide-react";
import { ExploreGallery, type ExploreItem } from "@/components/ExploreGallery";
import { apiGetBeaches } from "@/lib/api";

export const Route = createFileRoute("/beaches")({
  head: () => ({
    meta: [
      { title: "شواطئ ليبيا | منصة دلّني" },
      { name: "description", content: "أجمل شواطئ ليبيا على ساحل المتوسط: الصور، نوع الشاطئ، أفضل موسم للزيارة، المميزات والموقع على الخريطة." },
    ],
  }),
  component: BeachesPage,
});

const HERO = ["/assets/dest-sabratha-coast.jpg", "/assets/dest-leptis-coast.jpg", "/assets/dest-harbor-coast.jpg", "/assets/dest-tripoli-harbor.jpg"];

function BeachesPage() {
  const [items, setItems] = useState<ExploreItem[] | null>(null);
  useEffect(() => {
    apiGetBeaches().then((rows) =>
      setItems(
        rows.map((b) => ({
          id: String(b.beach_id),
          name: String(b.beach_name || ""),
          place: String(b.city || ""),
          city: b.city || undefined,
          tag: b.beach_type ? `شاطئ ${b.beach_type}` : undefined,
          group: b.city || undefined,
          description: b.description || undefined,
          photos: Array.isArray(b.photos) ? b.photos : [],
          mapsUrl: b.google_maps_url || undefined,
          chips: Array.isArray(b.features) ? b.features : [],
          facts: [
            { icon: MapPin, label: "المدينة", value: b.city },
            { icon: Waves, label: "نوع الشاطئ", value: b.beach_type },
            { icon: SunMedium, label: "أفضل موسم", value: b.best_season },
            { icon: Shell, label: "المميزات", value: Array.isArray(b.features) && b.features.length ? `${b.features.length} ميزة` : null },
          ],
        })),
      ),
    );
  }, []);
  return (
    <ExploreGallery
      active="beaches"
      badge="ساحل ليبيا على المتوسط"
      badgeIcon={Waves}
      title="شواطئ ليبيا"
      subtitle="قرابة ألفي كيلومتر من الساحل: رمال ذهبية، خلجان هادئة ومياه صافية. اختر شاطئك واعرف أفضل وقت لزيارته."
      heroFallback={HERO}
      accent="#0E7490"
      items={items}
      groupLabel="المدينة"
      emptyText="لم تُضف شواطئ بعد، تابعنا قريباً."
      searchPlaceholder="ابحث باسم الشاطئ أو المدينة…"
    />
  );
}
