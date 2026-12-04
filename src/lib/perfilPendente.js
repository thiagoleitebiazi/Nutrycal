import { base44 } from "@/api/base44Client";
import { calcCalorias } from "@/lib/calorias";

// Guarda as respostas do onboarding até o perfil ser criado. Assim o perfil é
// criado mesmo se a pessoa confirmar o cadastro por link, em outra aba ou depois.
const CHAVE = "nutrycal_perfil_pendente";

export function salvarPendente(dados) {
  const { senha, termos, email, ...semSegredos } = dados;
  localStorage.setItem(CHAVE, JSON.stringify(semSegredos));
}
export function lerPendente() {
  try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch { return null; }
}
export const limparPendente = () => localStorage.removeItem(CHAVE);

export async function criarPerfil(d) {
  const metas = calcCalorias(d);
  const perfil = await base44.entities.UserProfile.create({
    nome: d.nome, sexo: d.sexo, idade: Number(d.idade), pais: d.pais, altura: Number(d.altura),
    peso_atual: Number(d.peso_atual), peso_meta: Number(d.peso_meta) || null, meta_semanal: d.meta_semanal,
    nivel_atividade: d.nivel_atividade, metas: d.metas || [], habitos: d.habitos || [],
    calorias_meta: metas.calorias, proteinas_meta: metas.proteinas, carboidratos_meta: metas.carboidratos, gorduras_meta: metas.gorduras,
    onboarding_completo: true,
  });
  limparPendente();
  return perfil;
}
