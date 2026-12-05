import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '@/lib/i18n';

/**
 * Switches the whole platform between Arabic and English (the same globe button as in the mobile app).
 * Icon only: the tooltip and the screen-reader label name the language it switches to.
 * "dark" sits on the green site header, "light" on the dashboards.
 */
export const LanguageToggle: React.FC<{ className?: string; variant?: 'dark' | 'light' }> = ({ className = '', variant = 'dark' }) => {
  const { language, toggleLanguage } = useLanguage();
  const toEnglish = language === 'ar';
  const label = toEnglish ? 'Switch to English' : 'التبديل إلى العربية';
  const look =
    variant === 'dark'
      ? 'border-white/30 bg-white/10 text-white backdrop-blur-md hover:bg-white/20 hover:border-white/50'
      : 'border-border bg-white text-slate-700 hover:text-primary hover:border-primary/60 shadow-2xs';

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      data-no-translate
      data-lang={language}
      className={`lang-toggle inline-grid place-items-center w-9 h-9 rounded-full border cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${look} ${className}`}
      title={label}
      aria-label={label}
    >
      <Globe className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
    </button>
  );
};
