import { supabase } from "@/api/base44Client";
import { normalizar } from "@/lib/bancoAlimentos";
import { NUTRIENTES, basePorPorcao } from "@/lib/porcoes";

// Base da comunidade (migration_banco_alimentos.sql): alimentos que as pessoas
// criam e compartilham. Enquanto a tabela não existe, tudo aqui devolve vazio
// e o resto do app segue normalmente.
const TABELA = "alimentos_comunidade";
let indisponivel = false;
const tabelaAusente = e => e?.code === "PGRST205" || e?.code === "42P01" || /schema cache|does not exist/i.test(e?.message || "");

async function consultar(fn) {
  if (indisponivel) return [];
  const { data, error } = await fn(supabase.from(TABELA));
  if (error) { if (tabelaAusente(error)) indisponivel = true; return []; }
  return data || [];
}

// Item no formato das outras fontes da busca (nutrientes por porção, base pronta).
export function itemDaComunidade(r) {
  const nome = r.marca ? `${r.nome} (${r.marca})` : r.nome;
  const item = { nome, comunidadeId: r.id, fonte: "comunidade", usos: r.usos || 0 };
  for (const k of NUTRIENTES) item[k] = Number(r[k]) || 0;
  item.base = basePorPorcao(item, r.gramas_porcao);
  item.porcaoNome = r.porcao_nome || null;
  return item;
}

export async function buscarComunidade(consulta, lang, limite = 15) {
  const q = normalizar(consulta);
  if (q.length < 2) return [];
  // Todas as palavras precisam aparecer (em qualquer ordem).
  const linhas = await consultar(t => {
    let sel = t.select("*").eq("idioma", lang);
    for (const p of q.split(" ").slice(0, 4)) sel = sel.ilike("busca", `%${p}%`);
    return sel.order("usos", { ascending: false }).limit(limite);
  });
  return linhas.map(itemDaComunidade);
}

export async function buscarComunidadePorCodigo(codigo) {
  const c = String(codigo || "").replace(/\D/g, "");
  if (c.length < 8) return null;
  const linhas = await consultar(t => t.select("*").eq("codigo_barras", c).order("usos", { ascending: false }).limit(1));
  return linhas[0] ? itemDaComunidade(linhas[0]) : null;
}

// Confere se os números fazem sentido antes de publicar para todos:
// calorias próximas de 4·proteína + 4·carboidrato + 9·gordura, e no máximo
// 900 kcal por 100 g quando o peso da porção é conhecido.
export function valoresPlausiveis(v, gramasPorcao) {
  const kcal = Number(v.calorias) || 0;
  const macros = 4 * (Number(v.proteinas) || 0) + 4 * (Number(v.carboidratos) || 0) + 9 * (Number(v.gorduras) || 0);
  if (kcal <= 0 && macros <= 0) return false;
  if (Number(gramasPorcao) > 0 && (kcal * 100) / Number(gramasPorcao) > 900) return false;
  if (macros === 0) return kcal < 30; // só calorias: aceitável para bebidas e temperos
  return Math.abs(kcal - macros) <= Math.max(25, kcal * 0.3);
}

// Publica um alimento criado pela pessoa. Retorna "ok", "implausivel" (números não batem),
// "indisponivel" (tabela ainda não criada) ou "erro".
export async function compartilharAlimento({ nome, marca, codigoBarras, porcaoNome, gramasPorcao, valores, lang }) {
  if (indisponivel) return "indisponivel";
  if (!nome?.trim()) return "erro";
  if (!valoresPlausiveis(valores, gramasPorcao)) return "implausivel";
  const linha = {
    nome: nome.trim().slice(0, 120),
    marca: marca?.trim() ? marca.trim().slice(0, 80) : null,
    busca: normalizar(`${nome} ${marca || ""}`),
    codigo_barras: /^\d{8,14}$/.test(codigoBarras || "") ? codigoBarras : null,
    idioma: lang || "pt",
    porcao_nome: porcaoNome?.trim() ? porcaoNome.trim().slice(0, 60) : null,
    gramas_porcao: Number(gramasPorcao) > 0 ? Number(gramasPorcao) : null,
  };
  for (const k of NUTRIENTES) linha[k] = Math.max(0, Number(valores[k]) || 0);
  const { error } = await supabase.from(TABELA).insert(linha);
  if (error) { if (tabelaAusente(error)) { indisponivel = true; return "indisponivel"; } return "erro"; }
  return "ok";
}

// Conta um uso (ordena a busca pelos mais usados). Falhas são ignoradas.
export function contarUso(id) {
  if (!id || indisponivel) return;
  supabase.rpc("usar_alimento_comunidade", { alimento_id: id }).then(() => {}, () => {});
}
