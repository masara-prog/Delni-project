import { Amphora, Footprints, Gem, Hammer, Spool, Wheat, type LucideIcon } from "lucide-react";

/**
 * The six families of Libyan handicrafts (the server's CK_handicrafts_type), each with its icon, colour and a short
 * line for the tourist. Shared by the admin form, the admin list and the public handicrafts page.
 */
export const CRAFT_TYPES = ["فخار وخزف", "نسيج وسجاد", "الفضة والحلي", "الجلود والأحذية", "السعف والخوص", "النحاس والنقش"] as const;
export type CraftType = (typeof CRAFT_TYPES)[number];

export const CRAFT_META: Record<CraftType, { icon: LucideIcon; color: string; soft: string; en: string; line: string; lineEn: string }> = {
  "فخار وخزف": { icon: Amphora, color: "#B45309", soft: "#FFF4E6", en: "Pottery & ceramics", line: "طين الجبل يتشكل جراراً وأواني", lineEn: "Mountain clay turned into jars and bowls" },
  "نسيج وسجاد": { icon: Spool, color: "#9F1239", soft: "#FFF1F3", en: "Weaving & rugs", line: "المرقوم والحولي على النول", lineEn: "Margoum rugs and woollen wraps on the loom" },
  "الفضة والحلي": { icon: Gem, color: "#475569", soft: "#F1F5F9", en: "Silver & jewellery", line: "حلي فضية بنقوش أمازيغية وطرابلسية", lineEn: "Silver jewellery with Amazigh and Tripoli patterns" },
  "الجلود والأحذية": { icon: Footprints, color: "#7C2D12", soft: "#FBF1EC", en: "Leather & shoes", line: "البلغة والحقائب المطرزة", lineEn: "Balgha slippers and embroidered bags" },
  "السعف والخوص": { icon: Wheat, color: "#A16207", soft: "#FEF9E7", en: "Palm fronds & wicker", line: "قفف وأطباق من سعف النخيل", lineEn: "Baskets and trays woven from palm fronds" },
  "النحاس والنقش": { icon: Hammer, color: "#C2410C", soft: "#FFF3EB", en: "Copper & engraving", line: "أطباق نحاسية منقوشة باليد", lineEn: "Hand-engraved copper trays" },
};

export const craftMeta = (type?: string | null) => CRAFT_META[(type as CraftType) ?? "فخار وخزف"] ?? CRAFT_META["فخار وخزف"];
