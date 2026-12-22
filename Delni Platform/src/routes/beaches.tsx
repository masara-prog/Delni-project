import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MapPin, Shell, Waves } from "lucide-react";
import { ExploreGallery, type ExploreItem } from "@/components/ExploreGallery";
import { apiGetBeaches } from "@/lib/api";

export const Route = createFileRoute("/beaches")({
  head: () => ({
    meta: [
      { title: "شواطئ وبحيرات ليبيا | منصة دلّني" },
      { name: "description", content: "أجمل شواطئ ليبيا على ساحل المتوسط: الصور، نوع الشاطئ، المميزات والموقع على الخريطة." },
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
          tag: b.beach_type ? (/بحيرة|واحة/.test(b.beach_type) ? b.beach_type : `شاطئ ${b.beach_type}`) : undefined,
          group: b.city || undefined,
          description: b.description || undefined,
          photos: Array.isArray(b.photos) ? b.photos : [],
          mapsUrl: b.google_maps_url || undefined,
          chips: Array.isArray(b.features) ? b.features : [],
          entry: Number(b.entry_fee) > 0 ? { free: false, label: `الدخول ${Number(b.entry_fee)} د.ل للشخص` } : { free: true, label: "الدخول مجاني" },
          facts: [
            { icon: MapPin, label: "المدينة", value: b.city },
            { icon: Waves, label: "النوع", value: b.beach_type },
            { icon: Shell, label: "المميزات", value: Array.isArray(b.features) && b.features.length ? `${b.features.length} ميزة` : null },
          ],
        })),
      ),
    );
  }, []);
  return (
    <ExploreGallery
      active="beaches"
      badge="من ساحل المتوسط إلى بحيرات الصحراء"
      badgeIcon={Waves}
      title="شواطئ وبحيرات ليبيا"
      subtitle="شواطئ على نحو 1,770 كيلومتراً من الساحل، وبحيرات وواحات وسط رمال الجنوب. اختر وجهتك واعرف مميزاتها وطريقها على الخريطة."
      heroFallback={HERO}
      accent="#0E7490"
      items={items}
      groupLabel="المدينة"
      emptyText="نعمل على إضافة شواطئ الساحل من زوارة إلى طبرق، وبحيرات الجنوب في أوباري وغات وغدامس، بصورها ومميزاتها وطريقها على الخريطة."
      searchPlaceholder="ابحث باسم الشاطئ أو البحيرة أو المدينة…"
    />
  );
}
