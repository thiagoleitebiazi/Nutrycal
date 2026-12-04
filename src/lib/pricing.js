export const MOEDAS = [
  { codigo: "BRL", simbolo: "R$", bandeira: "🇧🇷" },
  { codigo: "USD", simbolo: "$", bandeira: "🇺🇸" },
  { codigo: "EUR", simbolo: "€", bandeira: "🇪🇺" },
  { codigo: "GBP", simbolo: "£", bandeira: "🇬🇧" },
];
export const PLANOS = {
  mensal: { BRL: "31,99", USD: "6.99", EUR: "6,49", GBP: "5.49" },
  anual: { BRL: "147,99", USD: "29.99", EUR: "27,99", GBP: "23.99" },
};
export const moedaPorIdioma = lang => ({ pt: "BRL", en: "USD", es: "USD", fr: "EUR", de: "EUR" }[lang] || "BRL");

export function precoMensalEquivalente(moeda) {
  const anual = Number(PLANOS.anual[moeda].replace(",", "."));
  const mensal = (anual / 12).toFixed(2);
  const usaVirgula = moeda === "BRL" || moeda === "EUR";
  return usaVirgula ? mensal.replace(".", ",") : mensal;
}
