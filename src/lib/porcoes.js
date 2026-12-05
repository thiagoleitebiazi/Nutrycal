// Porções: um alimento "base" guarda os nutrientes de uma referência fixa —
// 100 g (busca, código de barras, tabela local) ou 1 porção (meus alimentos,
// receitas, foto, registros antigos). A partir dela calculamos qualquer quantidade.

export const NUTRIENTES = ["calorias", "proteinas", "carboidratos", "gorduras", "fibra", "acucar", "gordura_saturada", "colesterol", "sodio", "potassio"];

// Monta a base a partir de um item de busca/escaneado/personalizado.
export function criarBase(item, porBase = "100g") {
  const nutrientes = Object.fromEntries(NUTRIENTES.map(k => [k, Number(item?.[k]) || 0]));
  return {
    nome: item?.nome || item?.alimento || "",
    porBase,
    gramasPorcao: porBase === "100g" && Number(item?.gramasPorcao) > 0 ? Number(item.gramasPorcao) : null,
    nutrientes,
  };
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
  if (base.porBase === "100g") return base.gramasPorcao ? ["porcao", "g"] : ["g"];
  return ["porcao"];
}

export function unidadePadrao(base) {
  return unidadesDisponiveis(base)[0];
}

export function quantidadePadrao(base, unidade) {
  return unidade === "g" ? 100 : 1;
}

// Quantas "referências da base" cabem na quantidade escolhida.
export function fator(base, unidade, quantidade) {
  const q = Number(quantidade) || 0;
  if (base.porBase === "100g") {
    if (unidade === "g") return q / 100;
    return (q * (base.gramasPorcao || 100)) / 100;
  }
  return q;
}

const arred = (v, casas) => { const m = 10 ** casas; return Math.round(v * m) / m; };

export function calcular(base, unidade, quantidade) {
  const f = fator(base, unidade, quantidade);
  const r = {};
  for (const k of NUTRIENTES) {
    const v = (base.nutrientes[k] || 0) * f;
    r[k] = k === "calorias" || k === "colesterol" || k === "sodio" || k === "potassio" ? Math.round(v) : arred(v, 1);
  }
  return r;
}

// Texto curto da porção, ex.: "150 g", "2 porções (60 g)".
export function descreverPorcao(t, base, unidade, quantidade, formatar = v => String(v)) {
  const q = Number(quantidade) || 0;
  if (unidade === "g") return `${formatar(q)} g`;
  const nome = q === 1 ? t("porcao_singular") : t("porcao_plural");
  const gramas = base?.porBase === "100g" && base?.gramasPorcao ? ` (${formatar(Math.round(q * base.gramasPorcao))} g)` : "";
  return `${formatar(q)} ${nome}${gramas}`;
}
