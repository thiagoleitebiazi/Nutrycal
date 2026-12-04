// Todos os dados são guardados em métrico (kg, cm) no banco. Estas funções só
// convertem para exibir/coletar em imperial (lb, ft/in) quando o idioma é inglês.
export const usaImperial = lang => lang === "en";

export const kgParaLb = kg => Math.round(Number(kg) * 2.20462 * 10) / 10;
export const lbParaKg = lb => Math.round((Number(lb) / 2.20462) * 10) / 10;

export const cmParaFtIn = cm => {
  const totalIn = Number(cm) / 2.54;
  const ft = Math.floor(totalIn / 12);
  const inch = Math.round(totalIn % 12);
  return { ft, inch };
};
export const ftInParaCm = (ft, inch) => Math.round(((Number(ft) || 0) * 12 + (Number(inch) || 0)) * 2.54);

export const formatarPeso = (kg, lang) => usaImperial(lang) ? `${kgParaLb(kg)} lb` : `${kg} kg`;
export const formatarAltura = (cm, lang) => {
  if (!usaImperial(lang)) return `${cm} cm`;
  const { ft, inch } = cmParaFtIn(cm);
  return `${ft}'${inch}"`;
};
export const unidadePeso = lang => usaImperial(lang) ? "lb" : "kg";

// Formata números no padrão do idioma: 67,8 (pt/es/fr/de) ou 67.8 (en).
const LOCALES = { pt: "pt-BR", en: "en-US", es: "es-ES", fr: "fr-FR", de: "de-DE" };
export const formatarNumero = (n, lang, casas = 1) =>
  Number(n).toLocaleString(LOCALES[lang] || "pt-BR", { maximumFractionDigits: casas });
