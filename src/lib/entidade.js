import { base44 } from "@/api/base44Client";

// Envolve uma entidade do Supabase com reserva no aparelho: se a tabela ainda não
// existe no banco (migration não rodada), os dados ficam no localStorage com a
// mesma interface (filter/create/update/delete). Use só para dados pessoais —
// recursos sociais precisam do banco de verdade.
const ausentes = new Set();
const chave = t => `nutrycal_local_${t}`;
const ler = t => { try { return JSON.parse(localStorage.getItem(chave(t)) || "[]"); } catch { return []; } };
const gravar = (t, l) => localStorage.setItem(chave(t), JSON.stringify(l));
export const tabelaAusente = e => e?.code === "PGRST205" || e?.code === "42P01" || /schema cache|does not exist/i.test(e?.message || "");

function local(t) {
  const ordenar = (l, sort) => {
    if (!sort) return l;
    const desc = sort.startsWith("-"); const k = desc ? sort.slice(1) : sort;
    return [...l].sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * (desc ? -1 : 1));
  };
  return {
    filter: async (f = {}, sort, limit) => { let l = ordenar(ler(t).filter(r => Object.entries(f).every(([k, v]) => r[k] === v)), sort); return limit ? l.slice(0, limit) : l; },
    create: async d => { const r = { id: (crypto.randomUUID?.() || String(Date.now() + Math.random())), created_date: new Date().toISOString(), ...d }; gravar(t, [...ler(t), r]); return r; },
    update: async (id, p) => { let novo = null; gravar(t, ler(t).map(r => (r.id === id ? (novo = { ...r, ...p }) : r))); return novo; },
    delete: async id => { gravar(t, ler(t).filter(r => r.id !== id)); },
  };
}

export function entidade(tabela, remota) {
  const loc = local(tabela);
  const chamar = metodo => async (...args) => {
    if (ausentes.has(tabela)) return loc[metodo](...args);
    try { return await remota[metodo](...args); }
    catch (e) { if (tabelaAusente(e)) { ausentes.add(tabela); return loc[metodo](...args); } throw e; }
  };
  return { filter: chamar("filter"), create: chamar("create"), update: chamar("update"), delete: chamar("delete"), estaNoAparelho: () => ausentes.has(tabela) };
}

export const Medidas = entidade("registro_medidas", base44.entities.RegistroMedida);
export const Lembretes = entidade("lembretes", base44.entities.Lembrete);
export const PlanoRefeicoes = entidade("plano_refeicoes", base44.entities.PlanoRefeicao);
export const RefeicoesSalvas = entidade("refeicoes_salvas", base44.entities.RefeicaoSalva);
