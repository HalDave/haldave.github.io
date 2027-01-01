import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { createIntl, createIntlCache, RawIntlProvider } from "react-intl";
import { Language, messages } from "./messages";

export type { Language } from "./messages";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (id: string, values?: Record<string, string>) => string;
};

const cache = createIntlCache();
const defaultIntl = createIntl({ locale: "en", messages: messages.en }, cache);

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => {},
  t: (id, values) => defaultIntl.formatMessage({ id, defaultMessage: messages.en[id] ?? id }, values),
});

function readLanguage(): Language {
  try {
    const value = document.cookie.split(";").map(part => part.trim()).find(part => part.startsWith("language="))?.slice("language=".length);
    return value === "ca" || value === "es" || value === "en" ? value : "en";
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, updateLanguage] = useState<Language>(readLanguage);
  const intl = useMemo(() => createIntl({ locale: language, defaultLocale: "en", messages: messages[language] }, cache), [language]);
  const t = useCallback((id: string, values?: Record<string, string>) =>
    intl.formatMessage({ id, defaultMessage: messages.en[id] ?? id }, values), [intl]);

  useEffect(() => {
    document.documentElement.lang = language;
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (description) description.content = t("meta.description");
  }, [language, t]);

  const setLanguage = (next: Language) => {
    updateLanguage(next);
    try {
      document.cookie = `language=${next}; Max-Age=31536000; Path=/; SameSite=Lax${window.location.protocol === "https:" ? "; Secure" : ""}`;
    } catch {
      // The selected language remains available for this page session.
    }
  };

  return (
    <RawIntlProvider value={intl}>
      <LanguageContext.Provider value={{ language, setLanguage, t }}>{children}</LanguageContext.Provider>
    </RawIntlProvider>
  );
}

export const useLanguage = () => useContext(LanguageContext);
