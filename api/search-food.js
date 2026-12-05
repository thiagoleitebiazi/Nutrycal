import { aplicarCors } from "./_lib/cors.js";

export default async function handler(req, res) {
  if (aplicarCors(req, res)) return;
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  const q = (req.query.q || "").toString().trim();
  if (q.length < 2) {
    res.status(200).json({ produtos: [] });
    return;
  }
  const LANGS_SUPORTADOS = ["pt", "en", "es", "fr", "de"];
  const lang = LANGS_SUPORTADOS.includes(req.query.lang) ? req.query.lang : "pt";
  try {
    const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=20&langs=${lang}&fields=code,product_name,product_name_${lang},nutriments,serving_quantity,serving_quantity_unit`;
    const r = await fetch(url);
    if (!r.ok) throw new Error("upstream error");
    const json = await r.json();
    res.status(200).json({ produtos: json.hits || [] });
  } catch (err) {
    console.error("search-food error:", err.message);
    res.status(200).json({ produtos: [] });
  }
}
