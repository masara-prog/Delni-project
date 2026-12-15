import { AppIcon } from "@/components/AppIcon";
import { licenceState } from "@/lib/licence";

const TEXTS = {
  driver: {
    expiredTitle: "انتهت صلاحية رخصة القيادة الخاصة بك",
    soonTitle: (left: string) => `رخصة القيادة الخاصة بك ${left}`,
    expiredBody: (date: string) => `انتهت بتاريخ ${date}. لا يمكنك بدء رحلات المنصة حتى تجددها وتسلّم نسخة منها لشركة النقل لتحدّث تاريخها.`,
    soonBody: (date: string) => `تنتهي بتاريخ ${date}. جدّدها وسلّم نسخة منها لشركة النقل قبل هذا التاريخ حتى لا تتوقف رحلاتك.`,
    button: "بيانات الرخصة",
  },
  guide: {
    expiredTitle: "انتهت صلاحية ترخيص الإرشاد الخاص بك",
    soonTitle: (left: string) => `ترخيص الإرشاد الخاص بك ${left}`,
    expiredBody: (date: string) => `انتهى بتاريخ ${date}. لن تُسند إليك رحلات حتى تجدده وترفع الوثيقة الجديدة وتاريخ انتهائها في ملفك الشخصي.`,
    soonBody: (date: string) => `ينتهي بتاريخ ${date}. جدّده وحدّث الوثيقة وتاريخ الانتهاء في ملفك الشخصي قبل هذا التاريخ، فلا تُسند إليك رحلات تنتهي بعده.`,
    button: "تحديث الترخيص",
  },
};

/**
 * Licence warning at the top of a driver's or guide's dashboard: red once the licence has expired (the end date
 * itself counts as expired, like the server's alerts), amber within 30 days. Nothing while it is valid for longer.
 */
export function LicenceNotice({ who, date, onOpenProfile }: { who: "driver" | "guide"; date?: string | null; onOpenProfile: () => void }) {
  const lic = licenceState(date);
  if (lic.kind !== "expired" && lic.kind !== "soon") return null;
  const t = TEXTS[who];
  const expired = lic.kind === "expired";
  return (
    <div
      role="alert"
      className={`mb-4 rounded-2xl border p-4 flex flex-wrap items-center gap-3 text-right ${expired ? "bg-red-50 border-red-200 text-red-800" : "bg-amber-50 border-amber-200 text-amber-900"}`}
    >
      <span className={`w-10 h-10 shrink-0 rounded-xl grid place-items-center text-white ${expired ? "bg-red-600" : "bg-amber-500"}`}>
        <AppIcon name="alert" />
      </span>
      <div className="flex-1 min-w-[200px]">
        <div className="font-black text-sm">{expired ? t.expiredTitle : t.soonTitle(lic.labelAr)}</div>
        <div className="text-xs font-semibold mt-0.5 opacity-90">{expired ? t.expiredBody(lic.date) : t.soonBody(lic.date)}</div>
      </div>
      <button
        type="button"
        onClick={onOpenProfile}
        className={`px-4 h-9 rounded-xl text-xs font-black text-white cursor-pointer ${expired ? "bg-red-600 hover:bg-red-700" : "bg-amber-600 hover:bg-amber-700"}`}
      >
        {t.button}
      </button>
    </div>
  );
}
