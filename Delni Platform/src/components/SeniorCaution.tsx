import { CalendarRange, Footprints, HeartPulse, Mountain, Sun, Waves, type LucideIcon } from "lucide-react";
import { getStoredSession } from "@/lib/api";
import { ageFrom, TOURIST_CAUTION_AGE } from "@/lib/age";

/** The signed-in tourist's age when it is 70 or more (the caution is shown before booking), else null. */
export function seniorAge(): number | null {
  const s = getStoredSession();
  if (s.role !== "tourist") return null;
  const age = ageFrom(s.user?.birth_date);
  return age !== null && age >= TOURIST_CAUTION_AGE ? age : null;
}

type Point = { icon: LucideIcon; title: string; text: string };

// What makes a trip demanding, read from its own words (title, description, stops)
const RULES: { test: RegExp; point: Point }[] = [
  { test: /جبل|جبال|صعود|تسلق|قمة|هضبة|الجبل الأخضر|نفوسة|أكاكوس|كهف|مغارة/, point: { icon: Mountain, title: "صعود ومرتفعات", text: "يتضمن المسار صعوداً في مناطق جبلية أو مرتفعة، وقد تكون بعض الممرات غير ممهّدة." } },
  { test: /صحراء|صحراوي|كثبان|رمال|سفاري|أوباري|غات|واو|بحيرات/, point: { icon: Sun, title: "أجواء صحراوية", text: "حرارة مرتفعة نهاراً وبرودة ليلاً، مع طرق رملية وتنقل بسيارات الدفع الرباعي." } },
  { test: /مشي|سيراً|جولة على الأقدام|المدينة القديمة|أطلال|مدرج|آثار|مسار طويل/, point: { icon: Footprints, title: "مشي لمسافات", text: "الجولة تعتمد على المشي بين المواقع الأثرية والأزقة، وبعض الأرضيات حجرية وغير مستوية." } },
  { test: /بحر|شاطئ|سباحة|قارب|غوص|جزيرة|بحيرة/, point: { icon: Waves, title: "أنشطة مائية", text: "قد تشمل الرحلة ركوب قارب أو أنشطة قرب الماء؛ يُنصح بالحذر وعدم المشاركة دون استعداد." } },
];

/** The demanding parts of a trip, for the caution shown to tourists aged 70 to 80. */
export function tripDemands(text: string, days: number): Point[] {
  const points = RULES.filter((r) => r.test.test(text)).map((r) => r.point);
  if (days > 1) points.unshift({ icon: CalendarRange, title: `رحلة لعدة أيام (${days} أيام)`, text: "تتضمن الرحلة مبيتاً وتنقلاً متواصلاً لأكثر من يوم، وهي أكثر إرهاقاً من الرحلات اليومية." });
  if (points.length === 0) points.push({ icon: Footprints, title: "تنقل ونشاط خلال اليوم", text: "تتضمن الرحلة ساعات من التنقل بالحافلة والتوقف عند المواقع، مع بعض المشي." });
  return points;
}

/**
 * The elegant notice shown before booking to a tourist aged 70 to 80: what is demanding in this trip, gentle advice,
 * and a confirmation they must tick before the booking is sent.
 */
export function SeniorTripCaution({ age, text, days, accepted, onAccept }: { age: number; text: string; days: number; accepted: boolean; onAccept: (v: boolean) => void }) {
  const points = tripDemands(text, days);
  return (
    <div className="rounded-2xl border border-amber-200 bg-gradient-to-b from-amber-50 to-white overflow-hidden text-right" role="note" aria-label="تنبيه قبل الحجز">
      <div className="flex items-start gap-3 p-4 pb-3">
        <span className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 grid place-items-center shrink-0"><HeartPulse className="w-5 h-5" aria-hidden="true" /></span>
        <div>
          <h4 className="font-black text-amber-950 text-sm">سلامتك تهمّنا قبل كل شيء</h4>
          <p className="text-xs text-amber-900/80 leading-relaxed mt-0.5">نرحّب بك في رحلتنا. ولأن عمرك {age} سنة، نودّ أن تعرف طبيعة هذه الرحلة قبل الحجز:</p>
        </div>
      </div>
      <ul className="px-4 space-y-2">
        {points.map((p) => (
          <li key={p.title} className="flex gap-2.5 bg-white rounded-xl border border-amber-100 p-2.5">
            <p.icon className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="text-xs font-black text-slate-900">{p.title}</div>
              <div className="text-[11px] text-slate-600 leading-relaxed">{p.text}</div>
            </div>
          </li>
        ))}
      </ul>
      <p className="px-4 pt-3 text-[11px] text-slate-600 leading-relaxed">ننصح باستشارة طبيبك، واصطحاب أدويتك ومرافق إن أمكن. سيكون المرشد على علم ويساعدك طوال الرحلة.</p>
      <label className="m-4 mt-3 flex items-start gap-2.5 p-3 rounded-xl bg-white border border-amber-200 cursor-pointer">
        <input type="checkbox" checked={accepted} onChange={(e) => onAccept(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#00736F] cursor-pointer" />
        <span className="text-xs font-bold text-slate-800 leading-relaxed">قرأت التنبيه، وأؤكد أن حالتي الصحية تسمح بالمشاركة في هذه الرحلة.</span>
      </label>
    </div>
  );
}
