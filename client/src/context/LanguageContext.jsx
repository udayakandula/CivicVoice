import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, TRANSLATIONS } from '../utils/i18n.js';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('cv_lang') : null;
    return ['en-IN', 'te-IN', 'hi-IN'].includes(saved) ? saved : 'en-IN';
  });

  const [largeText, setLargeText] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('cv_large_text') === 'true'
  );
  const [highContrast, setHighContrast] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('cv_high_contrast') === 'true'
  );

  useEffect(() => {
    localStorage.setItem('cv_lang', language);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = language.split('-')[0];
    }
  }, [language]);

  useEffect(() => {
    localStorage.setItem('cv_large_text', String(largeText));
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('a11y-large-text', largeText);
    }
  }, [largeText]);

  useEffect(() => {
    localStorage.setItem('cv_high_contrast', String(highContrast));
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('a11y-high-contrast', highContrast);
    }
  }, [highContrast]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      languages: LANGUAGES,
      t: TRANSLATIONS[language] || TRANSLATIONS['en-IN'],
      largeText,
      setLargeText,
      highContrast,
      setHighContrast,
    }),
    [language, largeText, highContrast]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
