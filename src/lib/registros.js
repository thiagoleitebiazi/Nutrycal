import { base44 } from "@/api/base44Client";

import { PlanoRefeicoes } from "@/lib/entidade";
import { NUTRIENTES } from "@/lib/porcoes";

// Colunas novas, em grupos por migration. Enquanto a migration não for rodada,
// o banco recusa esses campos: gravamos sem o grupo da coluna recusada e lembramos disso.
const NUTRIENTES_EXTRAS = ["gordura_trans", "gordura_mono", "gordura_poli", "calcio", "ferro", "vitamina_a", "vitamina_c"]; // migration_banco_alimentos.sql
const GRUPOS = {
  diario_alimentar: [["quantidade", "unidade", "base"], NUTRIENTES_EXTRAS],
  plano_refeicoes: [NUTRIENTES_EXTRAS],
  registro_exercicio: [["series", "repeticoes", "carga_kg"]],
  alimentos_personalizados: [["gramas_porcao"]], // migration_diario_porcoes.sql
};
const semColunas = {}; // tabela -> Set de colunas ausentes

const ehColunaInexistente = err => err?.code === "PGRST204" || /column/i.test(err?.message || "") && /(find|exist)/i.test(err?.message || "");

function limpar(tabela, dados) {
  const fora = semColunas[tabela];
  if (!fora?.size) return dados;
  const copia = { ...dados };
  for (const c of fora) delete copia[c];
  return copia;
}

// Descobre o grupo da coluna recusada pela mensagem do PostgREST
// ("Could not find the 'calcio' column ..."); sem nome, tira o primeiro grupo ainda presente.
function grupoRecusado(tabela, err) {
  const grupos = GRUPOS[tabela] || [];
  const fora = semColunas[tabela] || new Set();
  const nome = (err?.message || "").match(/'([a-z_]+)' column/)?.[1];
  return grupos.find(g => nome && g.includes(nome)) || grupos.find(g => !g.every(c => fora.has(c)));
}

async function comFallback(tabela, fn, dados) {
  for (let tentativa = 0; ; tentativa++) {
    try { return await fn(limpar(tabela, dados)); }
    catch (err) {
      const grupo = ehColunaInexistente(err) && tentativa < (GRUPOS[tabela]?.length || 0) ? grupoRecusado(tabela, err) : null;
      if (!grupo) throw err;
      semColunas[tabela] = new Set([...(semColunas[tabela] || []), ...grupo]);
    }
  }
}

export const criarAlimento = dados => comFallback("diario_alimentar", d => base44.entities.DiarioAlimentar.create(d), dados);
export const atualizarAlimento = (id, dados) => comFallback("diario_alimentar", d => base44.entities.DiarioAlimentar.update(id, d), dados);
export const criarExercicio = dados => comFallback("registro_exercicio", d => base44.entities.RegistroExercicio.create(d), dados);
export const criarAlimentoPersonalizado = dados => comFallback("alimentos_personalizados", d => base44.entities.AlimentoPersonalizado.create(d), dados);
export const criarItemPlano = dados => comFallback("plano_refeicoes", d => PlanoRefeicoes.create(d), dados);

// Só o que importa de um registro para guardar numa refeição salva.
export function itemDeRefeicaoSalva(r) {
  const item = { alimento: r.alimento };
  for (const k of NUTRIENTES) if (r[k] != null) item[k] = r[k];
  if (r.quantidade != null) item.quantidade = r.quantidade;
  if (r.unidade) item.unidade = r.unidade;
  if (r.base) item.base = r.base;
  return item;
}

// Copia registros (de outra data/refeição) para a data e refeição informadas.
export async function copiarAlimentos(registros, data, refeicao) {
  for (const r of registros) {
    const { id, created_date, updated_date, user_id, ...resto } = r;
    await criarAlimento({ ...resto, data, refeicao: refeicao || r.refeicao });
  }
}
