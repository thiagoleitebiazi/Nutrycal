import { apiUrl } from "@/lib/api";
import { buscarComunidadePorCodigo } from "@/lib/comunidade";

const um = v => Math.round((Number(v) || 0) * 10) / 10;
const mg = v => Math.round((Number(v) || 0) * 1000); // g → mg
const mgDecimal = v => Math.round((Number(v) || 0) * 10000) / 10; // g → mg com 1 casa

// A busca devolve a marca como lista de etiquetas (["xx:tio-lauterio"]); a ficha
// do produto, como texto ("Camil, Outra"). Fica só a primeira, legível.
export function primeiraMarca(brands) {
  const bruta = Array.isArray(brands) ? brands[0] : String(brands || "").split(",")[0];
  const s = String(bruta || "").replace(/^[a-z]{2}:/, "").trim();
  if (s && s === s.toLowerCase()) return s.split(/[-\s]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(" ");
  return s;
}

function mapProduto(p, barcode, lang = "pt") {
  const n = p.nutriments || {};
  const marca = primeiraMarca(p.brands);
  let nome = p[`product_name_${lang}`] || p.product_name_pt || p.product_name || p.generic_name || `Produto ${barcode || ""}`;
  if (marca && !nome.toLowerCase().includes(marca.toLowerCase())) nome = `${nome} (${marca})`;
  return {
    barcode,
    nome,
    marca: marca || null,
    fonte: "Open Food Facts",
    calorias: Math.round(n["energy-kcal_100g"] ?? (n["energy_100g"] ? n["energy_100g"] / 4.184 : 0) ?? 0),
    proteinas: um(n["proteins_100g"]),
    carboidratos: um(n["carbohydrates_100g"]),
    gorduras: um(n["fat_100g"]),
    fibra: um(n["fiber_100g"]),
    acucar: um(n["sugars_100g"]),
    gordura_saturada: um(n["saturated-fat_100g"]),
    gordura_trans: um(n["trans-fat_100g"]),
    gordura_mono: um(n["monounsaturated-fat_100g"]),
    gordura_poli: um(n["polyunsaturated-fat_100g"]),
    colesterol: mg(n["cholesterol_100g"]),
    sodio: mg(n["sodium_100g"]),
    potassio: mg(n["potassium_100g"]),
    calcio: mg(n["calcium_100g"]),
    ferro: mgDecimal(n["iron_100g"]),
    vitamina_a: Math.round((Number(n["vitamin-a_100g"]) || 0) * 1e6), // g → mcg
    vitamina_c: mgDecimal(n["vitamin-c_100g"]),
    unidadeKey: "unidade_100g",
    // Porção da embalagem em gramas (ou ml), quando o produto informa.
    gramasPorcao: Number(p.serving_quantity) > 0 && (!p.serving_quantity_unit || /^(g|ml)$/i.test(p.serving_quantity_unit)) ? Math.round(Number(p.serving_quantity) * 10) / 10 : null,
  };
}

const CAMPOS_PRODUTO = ["product_name", "product_name_pt", "product_name_en", "product_name_es", "product_name_fr", "product_name_de", "generic_name", "brands", "nutriments", "serving_quantity", "serving_quantity_unit", "serving_size"].join(",");

// Procura no Open Food Facts e, se não achar (ou vier sem tabela nutricional), na
// base da comunidade NutryCal. Retorna null se o código não existir em nenhuma.
// Se existir só sem tabela nutricional, retorna o produto com semNutricao: true
// (a tela abre o cadastro manual com o nome e o código).
export async function buscarProdutoPorCodigo(barcode, lang = "pt") {
  const codigo = String(barcode).replace(/\D/g, "");
  if (!codigo) return null;
  let produto = null;
  const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${codigo}?fields=${CAMPOS_PRODUTO}`).catch(() => null);
  if (res?.ok) {
    const json = await res.json();
    if (json.status === 1 && json.product) {
      const n = json.product.nutriments || {};
      const temNutricao = n["energy-kcal_100g"] != null || n["energy_100g"] != null;
      produto = mapProduto(json.product, codigo, lang);
      if (temNutricao) return produto;
      produto = { ...produto, semNutricao: true };
    }
  }
  const daComunidade = await buscarComunidadePorCodigo(codigo).catch(() => null);
  if (daComunidade) return { ...daComunidade, barcode: codigo };
  if (!produto && (!res || (!res.ok && res.status !== 404))) throw new Error("Falha ao consultar o produto.");
  return produto;
}

// Região do aparelho para o idioma do app ("pt-PT" → "PT"); vazio se não houver.
export function paisDoAparelho(lang) {
  const lista = typeof navigator !== "undefined" ? [...(navigator.languages || []), navigator.language].filter(Boolean) : [];
  const doIdioma = lista.find(l => l.toLowerCase().startsWith(`${lang}-`));
  const m = String(doIdioma || "").match(/^[a-z]{2,3}-([A-Za-z]{2})\b/);
  return m ? m[1].toUpperCase() : "";
}

// Página de produtos de marca: { itens, temMais }.
export async function buscarProdutosPagina(query, lang = "pt", pagina = 1) {
  if (!query || query.trim().length < 2) return { itens: [], temMais: false };
  const pais = paisDoAparelho(lang);
  const res = await fetch(apiUrl(`/api/search-food?q=${encodeURIComponent(query)}&lang=${lang}&pagina=${pagina}${pais ? `&pais=${pais}` : ""}`));
  if (!res.ok) throw new Error("Falha ao buscar alimentos.");
  const json = await res.json();
  const itens = (json.produtos || [])
    .filter(p => (p[`product_name_${lang}`] || p.product_name) && p.nutriments && (p.nutriments["energy-kcal_100g"] || p.nutriments["energy_100g"]))
    .map(p => mapProduto(p, p.code, lang))
    .filter(p => p.calorias > 0);
  return { itens, temMais: !!json.temMais };
}

export async function buscarProdutosPorNome(query, lang = "pt") {
  if (!query || query.trim().length < 2) return [];
  const res = await fetch(apiUrl(`/api/search-food?q=${encodeURIComponent(query)}&lang=${lang}`));
  if (!res.ok) throw new Error("Falha ao buscar alimentos.");
  const json = await res.json();
  const produtos = (json.produtos || [])
    .filter(p => (p[`product_name_${lang}`] || p.product_name) && p.nutriments && (p.nutriments["energy-kcal_100g"] || p.nutriments["energy_100g"]))
    .map(p => mapProduto(p, p.code, lang))
    .filter(p => p.calorias > 0);
  const vistos = new Set();
  return produtos.filter(p => { const k = p.nome.toLowerCase(); if (vistos.has(k)) return false; vistos.add(k); return true; }).slice(0, 15);
}
