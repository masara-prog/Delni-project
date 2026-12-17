import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Gem, Hammer, Landmark, Store } from "lucide-react";
import { ExploreGallery, type ExploreItem } from "@/components/ExploreGallery";
import { apiGetHandicrafts } from "@/lib/api";

export const Route = createFileRoute("/handicrafts")({
  head: () => ({
    meta: [
      { title: "الحرف اليدوية الليبية | منصة دلّني" },
      { name: "description", content: "الحرف اليدوية الليبية التقليدية في معالم ليبيا السياحية: المواد، مكان المشاهدة أو الشراء والصور." },
    ],
  }),
  component: HandicraftsPage,
});

const HERO = ["/assets/dest-ghadames-alleys.jpg", "/assets/dest-tripoli-medina.jpg", "/assets/dest-tripoli-old-city.jpg", "/assets/dest-gharyan-courtyard.jpg"];

function HandicraftsPage() {
  const [items, setItems] = useState<ExploreItem[] | null>(null);
  useEffect(() => {
    apiGetHandicrafts().then((rows) =>
      setItems(
        rows.map((c) => ({
          id: String(c.craft_id),
          name: String(c.craft_name || ""),
          place: String(c.place_name || ""),
          city: c.place_name || undefined,
          tag: c.place_name || undefined,
          group: c.place_name || undefined,
          description: c.description || undefined,
          photos: Array.isArray(c.photos) ? c.photos : [],
          mapsUrl: c.google_maps_url || undefined,
          chips: String(c.materials || "").split(/\s*[،,]\s*/).filter(Boolean),
          facts: [
            { icon: Landmark, label: "المعلم السياحي", value: c.place_name },
            { icon: Hammer, label: "المواد", value: c.materials },
            { icon: Store, label: "أين تجدها", value: c.market_name },
            { icon: Gem, label: "المنطقة", value: c.place_region },
          ],
        })),
      ),
    );
  }, []);
  return (
    <ExploreGallery
      active="crafts"
      badge="تراث تصنعه الأيدي"
      badgeIcon={Gem}
      title="الحرف اليدوية الليبية"
      subtitle="من نسيج غدامس الجلدي إلى فخار غريان وفضة طرابلس: حرف توارثتها الأجيال في معالم ليبيا، وأين تشاهدها أو تشتريها."
      heroFallback={HERO}
      accent="#B45309"
      items={items}
      groupLabel="المعلم السياحي"
      emptyText="نعمل على إضافة الحرف اليدوية الليبية: أين تُصنع، ومن أي مواد، وأين تشتريها. اختر الحرفة التي تهمك من الشريط أعلاه."
      searchPlaceholder="ابحث باسم الحرفة أو المعلم…"
    />
  );
}
