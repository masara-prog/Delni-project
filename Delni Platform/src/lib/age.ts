/**
 * Ages on Delni, from the birth date (the same limits as delni-backend App\Support\AgeRules):
 * a tourist registers from 16 to 80 (from 70 a caution is shown before booking), a guide from 25 to 55.
 */
export const TOURIST_MIN_AGE = 16;
export const TOURIST_MAX_AGE = 80;
export const TOURIST_CAUTION_AGE = 70;
export const GUIDE_MIN_AGE = 25;
export const GUIDE_MAX_AGE = 55;

/** Completed years on today's date (Libya), or null for an empty or invalid date. */
export function ageFrom(birthDate?: string | null): number | null {
  if (!birthDate || !/^\d{4}-\d{2}-\d{2}/.test(birthDate)) return null;
  const [y, m, d] = birthDate.slice(0, 10).split("-").map(Number);
  const today = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Tripoli" }));
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age--;
  return age >= 0 && age < 130 ? age : null;
}

/** The age when it is 70 or more (caution for the tourist, a note for the guide), else null. */
export function seniorAgeFrom(birthDate?: string | null): number | null {
  const age = ageFrom(birthDate);
  return age !== null && age >= TOURIST_CAUTION_AGE ? age : null;
}

export function touristAgeProblem(birthDate: string): string | null {
  const age = ageFrom(birthDate);
  if (age === null) return "يرجى إدخال تاريخ ميلاد صحيح.";
  if (age < TOURIST_MIN_AGE) return `عذراً، التسجيل في منصة «دلّني» متاح لمن أتمّ ${TOURIST_MIN_AGE} سنة فأكثر. نتطلع لاستقبالك عند بلوغك السن المناسب.`;
  if (age > TOURIST_MAX_AGE) return `عذراً، التسجيل متاح حتى عمر ${TOURIST_MAX_AGE} سنة حرصاً على سلامتكم في الرحلات.`;
  return null;
}

export function guideAgeProblem(birthDate: string): string | null {
  const age = ageFrom(birthDate);
  if (age === null) return "يرجى إدخال تاريخ ميلاد صحيح.";
  if (age < GUIDE_MIN_AGE || age > GUIDE_MAX_AGE) return `التسجيل كمرشد سياحي متاح لمن تتراوح أعمارهم بين ${GUIDE_MIN_AGE} و${GUIDE_MAX_AGE} سنة.`;
  return null;
}

/** "30 سنة" with the right Arabic plural. */
export function yearsLabel(n: number): string {
  if (n === 1) return "سنة واحدة";
  if (n === 2) return "سنتان";
  if (n >= 3 && n <= 10) return `${n} سنوات`;
  return `${n} سنة`;
}
