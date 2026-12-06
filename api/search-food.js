import dns from "node:dns/promises";
import net from "node:net";
import { createClient } from "@supabase/supabase-js";
import { aplicarCors } from "./_lib/cors.js";

// GET /api/search-food?q=...&lang=...      → busca de alimentos no Open Food Facts
// GET /api/search-food?receita_url=https://... (com login) → importa uma receita de um site
// As duas ficam na mesma função porque o plano Hobby da Vercel limita a 12 funções.

// ---------- Importar receita ----------
function ipPrivado(ip) {
  if (net.isIPv6(ip)) {
    const l = ip.toLowerCase();
    if (l.startsWith("::ffff:")) return ipPrivado(l.slice(7));
    return l === "::1" || l === "::" || l.startsWith("fc") || l.startsWith("fd") || l.startsWith("fe80");
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

// Só endereços públicos http(s): evita que a função seja usada para acessar a rede interna.
async function validarUrl(endereco) {
  const url = new URL(endereco);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("protocolo");
  if (url.port && !["80", "443"].includes(url.port)) throw new Error("porta");
  const ips = await dns.lookup(url.hostname, { all: true });
  if (!ips.length || ips.some(e => ipPrivado(e.address))) throw new Error("endereco");
  return url;
}

async function baixarPagina(endereco, saltos = 0) {
  const url = await validarUrl(endereco);
  const r = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "User-Agent": "Mozilla/5.0 (compatible; NutryCal/1.0)", Accept: "text/html" } });
  if (r.status >= 300 && r.status < 400 && r.headers.get("location")) {
    if (saltos >= 3) throw new Error("redirecionamentos");
    return baixarPagina(new URL(r.headers.get("location"), url).href, saltos + 1);
  }
  if (!r.ok) throw new Error(`http ${r.status}`);
  const leitor = r.body.getReader(); const partes = []; let total = 0;
  for (;;) {
    const { done, value } = await leitor.read(); if (done) break;
    total += value.length; if (total > 3_000_000) { leitor.cancel(); break; }
    partes.push(value);
  }
  return Buffer.concat(partes.map(p => Buffer.from(p))).toString("utf8");
}

function acharReceita(html) {
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let json; try { json = JSON.parse(m[1].trim()); } catch { continue; }
    const fila = [json];
    while (fila.length) {
      const x = fila.shift();
      if (Array.isArray(x)) { fila.push(...x); continue; }
      if (!x || typeof x !== "object") continue;
      if ([].concat(x["@type"] || []).includes("Recipe")) return x;
      if (x["@graph"]) fila.push(x["@graph"]);
    }
  }
  return null;
}

const numero = v => { const m = String(v ?? "").replace(",", ".").match(/\d+(\.\d+)?/); return m ? Number(m[0]) : null; };
const texto = v => String(v ?? "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

function resumirReceita(r) {
  const n = r.nutrition || {};
  const nutricao = n.calories ? { calorias: Math.round(numero(n.calories)), proteinas: numero(n.proteinContent) || 0, carboidratos: numero(n.carbohydrateContent) || 0, gorduras: numero(n.fatContent) || 0 } : null;
  const rendimento = [].concat(r.recipeYield || []).map(numero).find(x => x > 0) || null;
  return {
    nome: texto(r.name).slice(0, 120) || null,
    porcoes: rendimento,
    ingredientes: [].concat(r.recipeIngredient || r.ingredients || []).map(texto).filter(Boolean).slice(0, 60),
    nutricao,
  };
}

async function importarReceita(req, res) {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) { res.status(401).json({ error: "Não autenticado." }); return; }
  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) { res.status(401).json({ error: "Sessão inválida." }); return; }
  try {
    const html = await baixarPagina(String(req.query.receita_url));
    const receita = acharReceita(html);
    if (!receita) { res.status(422).json({ error: "receita_nao_encontrada" }); return; }
    res.status(200).json(resumirReceita(receita));
  } catch (err) {
    console.error("importar receita:", err.message);
    res.status(400).json({ error: "link_invalido" });
  }
}

// ---------- Busca de alimentos ----------
export default async function handler(req, res) {
  if (aplicarCors(req, res)) return;
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  if (req.query.receita_url) return importarReceita(req, res);
  const q = (req.query.q || "").toString().trim();
  if (q.length < 2) {
    res.status(200).json({ produtos: [] });
    return;
  }
  const LANGS_SUPORTADOS = ["pt", "en", "es", "fr", "de"];
  const lang = LANGS_SUPORTADOS.includes(req.query.lang) ? req.query.lang : "pt";
  // Texto livre: tira a sintaxe de consulta (Lucene) para não virar filtro nem erro.
  const termos = q.replace(/[:"'()[\]{}^~*?\\/!+&|<>=-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  if (termos.length < 2) { res.status(200).json({ produtos: [] }); return; }
  const pagina = Math.min(5, Math.max(1, parseInt(req.query.pagina, 10) || 1));
  // Produtos do país da pessoa primeiro (o que ela encontra no mercado), depois o resto.
  // O app manda a região do aparelho (pt-PT → PT, es-MX → MX); sem ela, vale o país
  // mais comum do idioma.
  const PAISES = {
    BR: "brazil", PT: "portugal", AO: "angola", MZ: "mozambique", US: "united-states", GB: "united-kingdom", CA: "canada", AU: "australia",
    NZ: "new-zealand", IE: "ireland", IN: "india", ZA: "south-africa", ES: "spain", MX: "mexico", AR: "argentina", CO: "colombia", CL: "chile",
    PE: "peru", UY: "uruguay", PY: "paraguay", BO: "bolivia", EC: "ecuador", VE: "venezuela", CR: "costa-rica", GT: "guatemala", DO: "dominican-republic",
    FR: "france", BE: "belgium", CH: "switzerland", LU: "luxembourg", MA: "morocco", DE: "germany", AT: "austria", IT: "italy", NL: "netherlands",
  };
  const PADRAO = { pt: "BR", fr: "FR", de: "DE", es: "ES" };
  const sigla = String(req.query.pais || "").toUpperCase();
  const pais = PAISES[sigla] || PAISES[PADRAO[lang]];
  const filtroPais = pais ? `en:${pais}` : null;
  const campos = `code,product_name,product_name_${lang},brands,nutriments,serving_quantity,serving_quantity_unit`;
  const buscar = async (consulta, tamanho) => {
    const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(consulta)}&page_size=${tamanho}&page=${pagina}&langs=${lang}&fields=${campos}`;
    const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(`upstream ${r.status}`);
    const json = await r.json();
    return { hits: json.hits || [], total: Number(json.count) || 0 };
  };
  try {
    const [local, geral] = await Promise.all([
      filtroPais ? buscar(`${termos} countries:"${filtroPais}"`, 30).catch(() => ({ hits: [], total: 0 })) : Promise.resolve({ hits: [], total: 0 }),
      buscar(termos, filtroPais ? 15 : 30),
    ]);
    const vistos = new Set();
    const produtos = [...local.hits, ...geral.hits].filter(p => !vistos.has(p.code) && vistos.add(p.code));
    const temMais = pagina < 5 && (local.total > pagina * 30 || geral.total > pagina * (filtroPais ? 15 : 30));
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    res.status(200).json({ produtos, temMais });
  } catch (err) {
    console.error("search-food error:", err.message);
    res.status(200).json({ produtos: [] });
  }
}

export { acharReceita, resumirReceita, validarUrl };
