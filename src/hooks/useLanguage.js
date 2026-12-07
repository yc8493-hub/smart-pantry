import { useState, useEffect, useCallback, createContext, useContext } from 'react';
import { i18n, SUPPORTED_LANGUAGES } from '../core/i18n';

const LanguageContext = createContext({
  language: 'en',
  setLanguage: () => {},
  t: (key) => key,
  languages: SUPPORTED_LANGUAGES,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState('en');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    i18n.init().then((lang) => {
      setLanguageState(lang);
      setReady(true);
    });
  }, []);

  const setLanguage = useCallback(async (lang) => {
    await i18n.setLanguage(lang);
    setLanguageState(lang);
  }, []);

  const t = useCallback(
    (key, replacements) => i18n.t(key, replacements),
    [language]
  );

  if (!ready) return null;

  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t, languages: SUPPORTED_LANGUAGES }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
