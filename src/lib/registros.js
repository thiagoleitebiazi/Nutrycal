import { base44 } from "@/api/base44Client";

// Colunas novas (migration_diario_porcoes.sql). Enquanto a migration não for
// rodada, o banco recusa esses campos: gravamos sem eles e lembramos disso.
const EXTRAS = {
  diario_alimentar: ["quantidade", "unidade", "base"],
  registro_exercicio: ["series", "repeticoes", "carga_kg"],
};
const semColunasExtras = new Set();

const ehColunaInexistente = err => err?.code === "PGRST204" || /column/i.test(err?.message || "") && /(find|exist)/i.test(err?.message || "");

function limpar(tabela, dados) {
  if (!semColunasExtras.has(tabela)) return dados;
  const copia = { ...dados };
  for (const c of EXTRAS[tabela] || []) delete copia[c];
  return copia;
}

async function comFallback(tabela, fn, dados) {
  try { return await fn(limpar(tabela, dados)); }
  catch (err) {
    if (!semColunasExtras.has(tabela) && ehColunaInexistente(err)) {
      semColunasExtras.add(tabela);
      return fn(limpar(tabela, dados));
    }
    throw err;
  }
}

export const colunasExtrasDisponiveis = tabela => !semColunasExtras.has(tabela);

export const criarAlimento = dados => comFallback("diario_alimentar", d => base44.entities.DiarioAlimentar.create(d), dados);
export const atualizarAlimento = (id, dados) => comFallback("diario_alimentar", d => base44.entities.DiarioAlimentar.update(id, d), dados);
export const criarExercicio = dados => comFallback("registro_exercicio", d => base44.entities.RegistroExercicio.create(d), dados);

// Copia registros (de outra data/refeição) para a data e refeição informadas.
export async function copiarAlimentos(registros, data, refeicao) {
  for (const r of registros) {
    const { id, created_date, updated_date, user_id, ...resto } = r;
    await criarAlimento({ ...resto, data, refeicao: refeicao || r.refeicao });
  }
}
