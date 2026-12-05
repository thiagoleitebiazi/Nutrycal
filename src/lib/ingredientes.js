// Tira quantidade, unidade e detalhes de uma linha de ingrediente de receita,
// deixando só o nome do alimento para buscar. Ex.:
// "2 xícaras (chá) de farinha de trigo" → "farinha de trigo"
// "1 colher (sopa) de fermento em pó" → "fermento em pó"
const UNIDADES = [
  "kg", "g", "gramas?", "mg", "ml", "l", "litros?", "x[ií]caras?", "copos?", "colher(es)?( de (sopa|ch[aá]|sobremesa|caf[eé]))?",
  "colherinhas?", "unidades?", "dentes?", "pitadas?", "fatias?", "latas?", "pacotes?", "caixas?", "ma[cç]os?", "punhados?", "ramos?", "folhas?",
  "cups?", "tbsp", "tsp", "tablespoons?", "teaspoons?", "oz", "lbs?", "pounds?", "cloves?", "slices?", "pinch(es)?", "cans?",
];
const RE_UNIDADE = new RegExp(`^(${UNIDADES.join("|")})(?=[\\s.]|$)\\.?\\s*`, "i");

export function nomeIngrediente(linha) {
  let s = String(linha || "").replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^[\d\s.,/½¼¾⅓⅔⅛-]+/, "");
  s = s.replace(RE_UNIDADE, "");
  s = s.replace(/^(de|da|do|of)\s+/i, "");
  s = s.split(/[,;]/)[0];
  s = s.replace(/\s+(a gosto|to taste|picad[oa]s?|ralad[oa]s?|cozid[oa]s?|chopped|minced)$/i, "");
  return s.trim();
}
