import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { queryClientInstance } from "@/lib/query-client";

// Perfil do usuário com cache compartilhado entre as telas: trocar de aba não
// recarrega nem "pisca" o nome. Depois de salvar o perfil, chame atualizarPerfil().
export const PERFIL_KEY = ["perfil"];

export function usePerfil() {
  return useQuery({
    queryKey: PERFIL_KEY,
    queryFn: async () => (await base44.entities.UserProfile.filter({}))[0] || null,
    staleTime: 60_000,
  });
}

export const atualizarPerfil = () => queryClientInstance.invalidateQueries({ queryKey: PERFIL_KEY });

// O nome vem só do perfil. Se o perfil não tiver nome, usa o início do e-mail.
export function nomeExibicao(perfil, user) {
  return (perfil?.nome || "").trim() || user?.email?.split("@")[0] || "";
}
