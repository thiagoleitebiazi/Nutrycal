import { apiUrl } from "@/lib/api";

function mapProduto(p, barcode, lang = "pt") {
  const n = p.nutriments || {};
  return {
    barcode,
    nome: p[`product_name_${lang}`] || p.product_name_pt || p.product_name || p.generic_name || `Produto ${barcode || ""}`,
    calorias: Math.round(n["energy-kcal_100g"] ?? (n["energy_100g"] ? n["energy_100g"] / 4.184 : 0) ?? 0),
    proteinas: Math.round(n["proteins_100g"] ?? 0),
    carboidratos: Math.round(n["carbohydrates_100g"] ?? 0),
    gorduras: Math.round(n["fat_100g"] ?? 0),
    fibra: Math.round(n["fiber_100g"] ?? 0),
    acucar: Math.round(n["sugars_100g"] ?? 0),
    gordura_saturada: Math.round((n["saturated-fat_100g"] ?? 0) * 10) / 10,
    colesterol: Math.round((n["cholesterol_100g"] ?? 0) * 1000),
    sodio: Math.round((n["sodium_100g"] ?? 0) * 1000),
    potassio: Math.round((n["potassium_100g"] ?? 0) * 1000),
    unidadeKey: "unidade_100g",
  };
}

export async function buscarProdutoPorCodigo(barcode, lang = "pt") {
  const res = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
  if (!res.ok) throw new Error("Falha ao consultar o produto.");
  const json = await res.json();
  if (json.status !== 1 || !json.product) return null;
  return mapProduto(json.product, barcode, lang);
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
