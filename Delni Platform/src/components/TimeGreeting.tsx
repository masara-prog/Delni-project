import { AppIcon } from "@/components/AppIcon";
import { useLanguage } from "@/lib/i18n";
import { useTimeGreeting } from "@/lib/greeting";

/** "صباح الخير" or "مساء الخير" by the hour (optionally followed by a name), with a sun or moon icon. */
export function TimeGreeting({ name, showIcon = true }: { name?: string; showIcon?: boolean }) {
  const { language } = useLanguage();
  const isAr = language === "ar";
  const g = useTimeGreeting();
  const text = isAr ? g.ar : g.en;
  return (
    <span data-no-translate>
      {name ? (isAr ? `${text}، ${name}` : `${text}, ${name}`) : text}
      {showIcon && (
        <>
          {" "}
          <AppIcon name={g.icon} />
        </>
      )}
    </span>
  );
}
