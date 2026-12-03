'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { Globe2 } from 'lucide-react';
import { getDictionary, LANG_COOKIE, type Dictionary, type Lang } from '@/lib/i18n';

interface LanguageContextValue {
  lang: Lang;
  t: Dictionary;
  setLang: (lang: Lang) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      t: getDictionary(lang),
      setLang: (next) => {
        document.cookie = `${LANG_COOKIE}=${next};path=/;max-age=31536000;samesite=lax`;
        // A full reload guarantees the server layout re-reads the cookie and
        // flips <html lang/dir>; router.refresh() can reuse the cached layout.
        window.location.reload();
      },
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const context = useContext(LanguageContext);
  if (!context) {
    return { lang: 'en' as Lang, t: getDictionary('en'), setLang: () => undefined };
  }
  return context;
}

export function LanguageSwitcher({ light = false }: { light?: boolean }) {
  const { lang, setLang } = useI18n();
  const next: Lang = lang === 'en' ? 'ur' : 'en';

  return (
    <button
      type="button"
      onClick={() => setLang(next)}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[0.7rem] font-semibold transition-colors ${
        light
          ? 'border-white/20 text-white/80 hover:border-white/40 hover:text-white'
          : 'border-line text-ink-soft hover:border-brand/40 hover:text-brand-dark'
      }`}
      aria-label={lang === 'en' ? 'Switch to Urdu' : 'Switch to English'}
    >
      <Globe2 size={12} />
      {lang === 'en' ? 'اردو' : 'English'}
    </button>
  );
}
