import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { LANGUAGES, DEFAULT_LANG, translations } from "./translations";
import moment from "moment";
import "moment/dist/locale/pt-br";
import "moment/dist/locale/es";
import "moment/dist/locale/fr";
import "moment/dist/locale/de";
const LanguageContext = createContext();
function detectDeviceLanguage() {
  if (typeof navigator === "undefined") return DEFAULT_LANG;
  const lang = (navigator.language || navigator.userLanguage || DEFAULT_LANG).toLowerCase();
  const base = lang.split("-")[0];
  return LANGUAGES[base] ? base : DEFAULT_LANG;
}
export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    const saved = typeof localStorage !== "undefined" && localStorage.getItem("app_lang");
    if (saved && LANGUAGES[saved]) return saved;
    return detectDeviceLanguage();
  });
  // Locale files são importados estaticamente acima (bundle único, sem
  // import() assíncrono) para que moment.locale() já esteja correto ANTES
  // da primeira renderização — evitava um flash de nomes de dia/mês em
  // inglês em telas com data (Progresso, Diário) num idioma não-inglês.
  moment.locale(LANGUAGES[lang]?.moment || "en");
  useEffect(() => {
    localStorage.setItem("app_lang", lang);
    moment.locale(LANGUAGES[lang]?.moment || "en");
  }, [lang]);
  const t = useCallback((key) => { const entry = translations[key]; if (!entry) return key; return entry[lang] || entry[DEFAULT_LANG] || key; }, [lang]);
  const changeLanguage = useCallback((newLang) => { if (LANGUAGES[newLang]) setLang(newLang); }, []);
  return (<LanguageContext.Provider value={{ lang, t, changeLanguage, languages: LANGUAGES }}>{children}</LanguageContext.Provider>);
}
export function useTranslation() { const ctx = useContext(LanguageContext); if (!ctx) throw new Error("useTranslation must be used within LanguageProvider"); return ctx; }
