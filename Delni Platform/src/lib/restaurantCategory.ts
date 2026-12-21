/** The five kinds of restaurant on the platform. The database keeps only the place's free-text type, so the kind is
 *  read from the type (and the name) the same way on the public page and in the admin form. */
export type RestaurantCategory = "traditional" | "seafood" | "fastfood" | "international" | "cafe";

const has = (text: string, words: string[]) => words.some((w) => text.includes(w));

export function restaurantCategory(type: string, name = ""): RestaurantCategory {
  const t = type.toLowerCase();
  const n = name.toLowerCase();
  if (has(t, ["بحر", "سمك", "seafood"]) || has(n, ["بحر", "سمك"])) return "seafood";
  if (has(t, ["مقهى", "قهوة", "كافيه", "cafe"]) || has(n, ["مقهى", "كافيه"])) return "cafe";
  if (has(t, ["سريع", "برجر", "فاست", "شاورما", "fast"])) return "fastfood";
  // Food from other countries: the type says so, or the name gives the cuisine (مطعم فتوش اللبناني)
  const foreign = ["عالمي", "international", "إيطالي", "ايطالي", "آسيوي", "اسيوي", "صيني", "ياباني", "هندي", "تركي", "لبناني", "سوري", "مكسيكي", "فرنسي", "italian", "asian", "turkish"];
  if (has(t, foreign) || has(n, foreign.slice(2))) return "international";
  return "traditional";
}
