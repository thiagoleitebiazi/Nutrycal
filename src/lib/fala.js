import { normalizar } from "@/lib/bancoAlimentos";
import { unidadesDisponiveis } from "@/lib/porcoes";

// Interpreta o que a pessoa disse ao buscar por voz:
//   "duas fatias de pão"             → { quantidade: 2, medida: "fatia", termo: "pão" }
//   "três colheres de sopa de arroz" → { quantidade: 3, medida: "colher", complementos: ["sopa"], termo: "arroz" }
//   "200 gramas de arroz"            → { quantidade: 200, unidade: "g", termo: "arroz" }
//   "uma banana"                     → { quantidade: 1, termo: "banana" }
//   "half a cup of milk"             → { quantidade: 0.5, medida: "cup", termo: "milk" }
// Sem quantidade no começo, devolve só { termo } com o texto inteiro.

const NUMEROS = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, meio: 0.5, meia: 0.5,
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, half: 0.5,
  un: 1, uno: 1, una: 1, dos: 2, cuatro: 4, siete: 7, ocho: 8, nueve: 9, diez: 10, medio: 0.5, media: 0.5,
  une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, sept: 7, huit: 8, neuf: 9, dix: 10, demi: 0.5, demie: 0.5,
  ein: 1, eine: 1, einen: 1, einem: 1, zwei: 2, drei: 3, vier: 4, funf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, halb: 0.5, halbe: 0.5, halben: 0.5,
};
const MEIO = new Set(["meio", "meia", "half", "medio", "media", "demi", "demie", "halb", "halbe"]);
const E = new Set(["e", "and", "y", "et", "und"]);
const GRAMAS = new Set(["g", "grama", "gramas", "gram", "grams", "gramo", "gramos", "gramme", "grammes", "gramm"]);
const MILILITROS = new Set(["ml", "mililitro", "mililitros", "milliliter", "milliliters", "millilitre", "millilitres"]);
// Medidas caseiras: o radical basta para achar a medida do alimento ("fatias" → "fatia").
const MEDIDAS = ["fatia", "colher", "xicara", "copo", "concha", "unidade", "pedaco", "prato", "porcao", "lata", "garrafa", "pote", "bola", "escumadeira", "pegador", "file", "bife", "folha", "dente", "gomo",
  "slice", "cup", "tablespoon", "tbsp", "teaspoon", "tsp", "glass", "piece", "serving", "can", "bottle", "bowl", "scoop", "medium", "large", "small",
  "rebanada", "taza", "cucharada", "cucharadita", "vaso", "pieza", "porcion", "plato",
  "tranche", "tasse", "cuillere", "verre", "morceau", "portion", "bol", "assiette",
  "scheibe", "essloffel", "teeloffel", "glas", "stuck", "schale", "teller", "becher"];
// O que vem depois da medida e a detalha: "colher de sopa", "fatia média", "copo cheio".
const COMPLEMENTOS = new Set(["sopa", "cha", "sobremesa", "servir", "cafe", "media", "medio", "grande", "pequena", "pequeno", "cheia", "cheio", "rasa", "raso",
  "americano", "requeijao", "fina", "grossa", "big", "soup", "tea", "full", "thin", "thick"]);
const LIGACOES = new Set(["de", "do", "da", "dos", "das", "of", "d", "von", "vom", "der", "a"]);
// Medidas que valem como "unidade" quando a pessoa só diz o número ("duas bananas").
const UNIDADE = ["unidade", "unid", "unit", "each", "medium", "pieza", "piece", "stuck", "unidad"];

const radical = p => p.replace(/(oes|aes|ens|es|s|n)$/, "");
const ehMedida = p => MEDIDAS.find(m => p.startsWith(m) || radical(p) === m) || null;

export function interpretarFala(texto) {
  const original = String(texto || "").trim();
  // Palavras como foram ditas (para a busca) e normalizadas (para entender). "1,5" e "1.5" ficam juntos.
  const ditas = original.match(/\d+(?:[.,]\d+)?|[\p{L}\p{N}]+/gu) || [];
  const p = ditas.map(w => (/^\d/.test(w) ? w.replace(",", ".") : normalizar(w)));
  const numero = w => (w && /^\d+(\.\d+)?$/.test(w) ? Number(w) : w ? NUMEROS[w] ?? null : null);
  let quantidade = numero(p[0]);
  if (quantidade == null || p.length < 2) return { termo: original };
  let i = 1;
  if (E.has(p[i]) && MEIO.has(p[i + 1])) { quantidade += 0.5; i += 2; } // "um e meio"
  else if (E.has(p[i]) && p[i + 1] === "a" && p[i + 2] === "half") { quantidade += 0.5; i += 3; } // "one and a half"
  if (p[i] === "a" || p[i] === "an") i++; // "half a cup"
  let unidade = null; let medida = null; const complementos = [];
  if (GRAMAS.has(p[i])) { unidade = "g"; i++; }
  else if (MILILITROS.has(p[i])) { unidade = "ml"; i++; }
  else if (p[i] && ehMedida(p[i])) {
    medida = ehMedida(p[i]); i++;
    // Complementos da medida, com ou sem "de": "colher de sopa", "fatia média".
    for (;;) {
      if (COMPLEMENTOS.has(p[i])) { complementos.push(p[i]); i++; continue; }
      if (LIGACOES.has(p[i]) && COMPLEMENTOS.has(p[i + 1]) && p.length - i > 2) { complementos.push(p[i + 1]); i += 2; continue; }
      break;
    }
  }
  while (LIGACOES.has(p[i]) && p.length - i > 1) i++;
  const termo = ditas.slice(i).join(" ");
  if (!termo) return { termo: original };
  return { quantidade, unidade, medida, complementos, termo };
}

// Escolhe a porção do alimento que corresponde ao que foi dito; null se não houver.
export function porcaoDaFala(base, fala) {
  if (!base || !fala || fala.quantidade == null) return null;
  const unidades = unidadesDisponiveis(base);
  if (fala.unidade) return unidades.includes(fala.unidade) ? { unidade: fala.unidade, quantidade: fala.quantidade } : null;
  const medidas = (base.medidas || []).map((m, n) => ({ chave: `m${n}`, palavras: normalizar(m.nome).split(" ") }));
  const tem = (m, alvo) => m.palavras.some(w => w.startsWith(alvo) || radical(w) === alvo);
  if (fala.medida) {
    // Primeiro a medida com todos os complementos ("colher de sopa"), depois só a medida.
    const completa = medidas.find(m => tem(m, fala.medida) && (fala.complementos || []).every(c => tem(m, c)));
    const achada = completa || medidas.find(m => tem(m, fala.medida));
    if (achada) return { unidade: achada.chave, quantidade: fala.quantidade };
  } else {
    const achada = UNIDADE.map(alvo => medidas.find(m => tem(m, alvo))).find(Boolean);
    if (achada) return { unidade: achada.chave, quantidade: fala.quantidade };
  }
  // Porção da embalagem: "uma porção", "one serving" ou só o número.
  if (unidades.includes("porcao") && (!fala.medida || ["porcao", "serving", "porcion", "portion"].includes(fala.medida))) return { unidade: "porcao", quantidade: fala.quantidade };
  return null;
}
