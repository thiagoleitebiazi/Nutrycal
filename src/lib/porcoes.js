// Porções: um alimento "base" guarda os nutrientes de uma referência fixa —
// 100 g (busca, código de barras, tabelas oficiais) ou 1 porção (meus alimentos,
// receitas, foto, registros antigos). A partir dela calculamos qualquer quantidade.
//
// Unidades possíveis de uma base por 100 g:
//   "g"        gramas
//   "ml"       mililitros (quando a tabela informa a densidade)
//   "porcao"   porção da embalagem (gramasPorcao)
//   "m0", "m1" medidas caseiras da tabela (colher de sopa, unidade, fatia...)

export const NUTRIENTES = ["calorias", "proteinas", "carboidratos", "gorduras", "fibra", "acucar", "gordura_saturada", "colesterol", "sodio", "potassio",
  "gordura_trans", "gordura_mono", "gordura_poli", "calcio", "ferro", "vitamina_a", "vitamina_c"];
// Nutrientes gravados em número inteiro (mg, mcg e kcal grandes).
const INTEIROS = new Set(["calorias", "colesterol", "sodio", "potassio", "calcio", "vitamina_a"]);

const medidasValidas = lista => (Array.isArray(lista) ? lista : [])
  .map(m => (Array.isArray(m) ? { nome: m[0], g: Number(m[1]) } : { nome: m?.nome, g: Number(m?.g) }))
  .filter(m => m.nome && m.g > 0);

// Monta a base a partir de um item de busca/escaneado/personalizado.
export function criarBase(item, porBase = "100g") {
  const nutrientes = Object.fromEntries(NUTRIENTES.map(k => [k, Number(item?.[k]) || 0]));
  const base = {
    nome: item?.nome || item?.alimento || "",
    porBase,
    gramasPorcao: porBase === "100g" && Number(item?.gramasPorcao) > 0 ? Number(item.gramasPorcao) : null,
    nutrientes,
  };
  if (porBase === "100g") {
    const medidas = medidasValidas(item?.medidas);
    if (medidas.length) base.medidas = medidas;
    if (Number(item?.ml) > 0) base.ml = Number(item.ml);
  }
  if (item?.fonte) base.fonte = item.fonte;
  if (item?.comunidadeId) base.comunidadeId = item.comunidadeId;
  return base;
}

// Base de um item com nutrientes "por porção" (rótulo, meus alimentos, comunidade).
// Sabendo quantos gramas tem a porção, vira base por 100 g e aceita gramas também.
export function basePorPorcao(item, gramas) {
  const g = Number(gramas);
  if (!(g > 0)) return criarBase(item, "porcao");
  const por100 = Object.fromEntries(NUTRIENTES.map(k => [k, ((Number(item?.[k]) || 0) * 100) / g]));
  return criarBase({ ...item, ...por100, gramasPorcao: g }, "100g");
}

// Base de um registro já salvo: usa a base gravada; se for um registro antigo,
// considera os valores gravados como "1 porção" da quantidade registrada.
export function baseDoRegistro(reg) {
  if (reg?.base && typeof reg.base === "object" && reg.base.nutrientes) return reg.base;
  const qtd = Number(reg?.quantidade) > 0 && reg?.unidade === "porcao" ? Number(reg.quantidade) : 1;
  const nutrientes = Object.fromEntries(NUTRIENTES.map(k => [k, (Number(reg?.[k]) || 0) / qtd]));
  return { nome: reg?.alimento || "", porBase: "porcao", gramasPorcao: null, nutrientes };
}

export function unidadesDisponiveis(base) {
  if (base?.porBase !== "100g") return ["porcao"];
  const lista = [];
  if (base.gramasPorcao) lista.push("porcao");
  (base.medidas || []).forEach((_, i) => lista.push(`m${i}`));
  lista.push("g");
  if (base.ml) lista.push("ml");
  return lista;
}

export function unidadePadrao(base) {
  return unidadesDisponiveis(base)[0];
}

export function quantidadePadrao(base, unidade) {
  return unidade === "g" ? 100 : unidade === "ml" ? 200 : 1;
}

const medidaDa = (base, unidade) => (/^m\d+$/.test(unidade || "") ? base?.medidas?.[Number(unidade.slice(1))] : null);

// Gramas de 1 unidade (null se a base não for por 100 g).
export function gramasDaUnidade(base, unidade) {
  if (base?.porBase !== "100g") return null;
  if (unidade === "g") return 1;
  if (unidade === "ml") return base.ml || 1;
  if (unidade === "porcao") return base.gramasPorcao || 100;
  const m = medidaDa(base, unidade);
  return m ? m.g : null;
}

// Gramas da quantidade escolhida, quando dá para saber.
export function gramasTotais(base, unidade, quantidade) {
  const g = gramasDaUnidade(base, unidade);
  return g == null ? null : g * (Number(quantidade) || 0);
}

// Quantas "referências da base" cabem na quantidade escolhida.
export function fator(base, unidade, quantidade) {
  const q = Number(quantidade) || 0;
  if (base.porBase === "100g") return (q * (gramasDaUnidade(base, unidade) ?? 100)) / 100;
  return q;
}

const arred = (v, casas) => { const m = 10 ** casas; return Math.round(v * m) / m; };

export function calcular(base, unidade, quantidade) {
  const f = fator(base, unidade, quantidade);
  const r = {};
  for (const k of NUTRIENTES) {
    const v = (base.nutrientes[k] || 0) * f;
    r[k] = INTEIROS.has(k) ? Math.round(v) : arred(v, 1);
  }
  return r;
}

// Nome da unidade para listas de escolha, ex.: "colher de sopa (25 g)".
export function nomeUnidade(t, base, unidade, formatar = v => String(v)) {
  if (unidade === "g") return t("unidade_gramas");
  if (unidade === "ml") return "ml";
  const m = medidaDa(base, unidade);
  if (m) return `${m.nome} (${formatar(m.g)} g)`;
  return base?.porBase === "100g" && base?.gramasPorcao ? `${t("porcao_singular")} (${formatar(base.gramasPorcao)} g)` : t("porcao_singular");
}

// Texto curto da porção, ex.: "150 g", "2 porções (60 g)", "2 × colher de sopa (50 g)".
export function descreverPorcao(t, base, unidade, quantidade, formatar = v => String(v)) {
  const q = Number(quantidade) || 0;
  if (unidade === "g") return `${formatar(q)} g`;
  if (unidade === "ml") return `${formatar(q)} ml`;
  const m = medidaDa(base, unidade);
  if (m) return `${q === 1 ? "1" : `${formatar(q)} ×`} ${m.nome} (${formatar(Math.round(q * m.g))} g)`;
  const nome = q === 1 ? t("porcao_singular") : t("porcao_plural");
  const gramas = base?.porBase === "100g" && base?.gramasPorcao ? ` (${formatar(Math.round(q * base.gramasPorcao))} g)` : "";
  return `${formatar(q)} ${nome}${gramas}`;
}
