// Tabelas oficiais de composição de alimentos, buscadas no próprio aparelho:
//   pt  → IBGE, POF 2008-2009 (Tabela de Composição Nutricional dos Alimentos
//         Consumidos no Brasil + Tabela de Medidas Referidas), ~2 mil alimentos e preparações,
//         e TACO 4ª ed. (NEPA/Unicamp), ~600 alimentos e ingredientes crus/cozidos
//   en  → USDA FoodData Central: FNDDS (alimentos "como consumidos", ~5,4 mil) e
//         SR Legacy (ingredientes e redes de restaurante dos EUA, ~7,7 mil)
//   fr  → CIQUAL 2025 (Anses), ~3,5 mil alimentos (Etalab 2.0)
//   de  → Schweizer Nährwertdatenbank (BLV), ~1,2 mil, com sinônimos do alemão padrão
//   es  → USDA (não há tabela espanhola de uso livre em software)
// Os arquivos ficam em public/dados e são gerados por scripts/gerar-banco-alimentos.mjs
// (pt, en) e scripts/gerar-banco-europa.mjs (fr, de).
// Valores por 100 g; "medidas" traz as medidas caseiras em gramas.

const ARQUIVOS = { pt: "alimentos-pt.json", en: "alimentos-en.json", fr: "alimentos-fr.json", de: "alimentos-de.json" };
const carregados = {};

export const tabelaDoIdioma = lang => (ARQUIVOS[lang] ? lang : "en");

// Minúsculas, sem acentos e só letras/números: "Pão-de-Açúcar" → "pao de acucar",
// "Weißbrot" → "weissbrot", "Œuf" → "oeuf".
export const normalizar = s => String(s || "").toLowerCase().replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

export function preparar(dados) {
  const i = Object.fromEntries(dados.campos.map((c, n) => [c, n]));
  return dados.itens.map(linha => {
    const item = { fonte: dados.fonte, unidadeKey: "unidade_100g" };
    for (const c of dados.campos) if (c !== "sinonimos") item[c] = linha[i[c]];
    item.fonte = item.fonte || dados.fonte; // TACO e IBGE dividem o arquivo em português
    item.medidas = (item.medidas || []).map(([nome, g]) => ({ nome, g }));
    const nome = normalizar(item.nome);
    item._nome = nome;
    item._palavras = nome.split(" ");
    // Nome sem o que vem entre parênteses e sem o preparo: "Arroz (polido...), cozido" → "arroz"
    // A TACO nomeia em níveis ("Ovo, de galinha, inteiro, cru"): o essencial são os dois primeiros.
    const partes = item.nome.replace(/\(.*?\)/g, " ").split(",");
    item._essencial = normalizar(item.fonte === "TACO" ? partes.slice(0, 2).join(" ") : partes[0]);
    item._tamanho = normalizar(item.nome.replace(/\(.*?\)/g, " ")).split(" ").length;
    item._extras = normalizar(linha[i.sinonimos]).split(" ").filter(Boolean);
    return item;
  });
}

export function carregarTabela(lang) {
  const chave = tabelaDoIdioma(lang);
  if (!carregados[chave]) {
    const base = (import.meta.env?.BASE_URL || "/").replace(/\/?$/, "/");
    carregados[chave] = fetch(`${base}dados/${ARQUIVOS[chave]}`)
      .then(r => { if (!r.ok) throw new Error("tabela indisponível"); return r.json(); })
      .then(preparar)
      .catch(e => { delete carregados[chave]; throw e; });
  }
  return carregados[chave];
}

// Uma palavra da busca casa com o começo de uma palavra do alimento
// ("arr" → "arroz"); plural simples também ("ovos" → "ovo").
const casa = (tok, palavras) => palavras.some(p => p.startsWith(tok) || (tok.length > 3 && tok.endsWith("s") && p === tok.slice(0, -1)));

export function pontuar(item, toks, consulta) {
  let pontos = 0;
  for (const tok of toks) {
    if (item._palavras.includes(tok) || (tok.length > 3 && tok.endsWith("s") && item._palavras.includes(tok.slice(0, -1)))) pontos += 13;
    else if (casa(tok, item._palavras)) pontos += 10;
    else if (casa(tok, item._extras)) pontos += 4;
    else return 0;
  }
  if (item._nome === consulta) pontos += 60;
  else if (item._nome.startsWith(consulta)) pontos += 30;
  if (item._essencial === consulta || item._essencial === consulta.replace(/s$/, "")) pontos += 25;
  if (item._palavras[0] === toks[0]) pontos += 18;
  else if (item._palavras[0].startsWith(toks[0])) pontos += 10;
  if (item.destaque) pontos += 12; // alimentos básicos do dia a dia
  if (item.fonte === "TACO") pontos -= 3; // ingredientes: depois dos pratos como consumidos
  // Nomes mais curtos e sem preparo (a forma "padrão") primeiro.
  pontos -= item._tamanho * 1.5;
  if (!item.nome.includes(",")) pontos += 3;
  if (!item.medidas.length) pontos -= 2;
  return pontos;
}

export function buscarNaLista(lista, consulta, limite = 25) {
  const q = normalizar(consulta);
  if (q.length < 2) return [];
  const toks = q.split(" ");
  const achados = [];
  for (const item of lista) { const p = pontuar(item, toks, q); if (p > 0) achados.push([p, item]); }
  achados.sort((a, b) => b[0] - a[0] || a[1].nome.length - b[1].nome.length);
  return achados.slice(0, limite).map(([, item]) => item);
}

// Francês e alemão têm tabelas menores: com poucos resultados, completa com a do USDA.
const MINIMO_ANTES_DO_USDA = 5;

export async function buscarAlimentosTabela(consulta, lang, limite = 25) {
  if (normalizar(consulta).length < 2) return [];
  const achados = buscarNaLista(await carregarTabela(lang), consulta, limite);
  const chave = tabelaDoIdioma(lang);
  if (chave === "pt" || chave === "en" || achados.length >= MINIMO_ANTES_DO_USDA) return achados;
  const extras = await carregarTabela("en").then(l => buscarNaLista(l, consulta, limite - achados.length)).catch(() => []);
  return [...achados, ...extras];
}
