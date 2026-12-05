import { supabase } from "@/api/base44Client";
import { tabelaAusente } from "@/lib/entidade";

// Feed entre amigos e mensagens diretas (migration_fase3.sql). As regras de acesso
// ficam no banco: só amigos com amizade aceita veem as publicações e trocam mensagens.
export class SocialIndisponivel extends Error {}
const checar = ({ data, error }) => {
  if (error) { if (tabelaAusente(error)) throw new SocialIndisponivel("social"); throw error; }
  return data;
};

let meuId = null;
export async function eu() {
  if (meuId) return meuId;
  const { data: { user } } = await supabase.auth.getUser();
  meuId = user?.id; return meuId;
}

export async function meuNome() {
  const { data: { user } } = await supabase.auth.getUser();
  const { data } = await supabase.from("user_profiles").select("nome").eq("user_id", user.id).maybeSingle();
  return (data?.nome || "").trim() || user.email?.split("@")[0] || "NutryCal";
}

// ---- Feed ----
export async function listarFeed() {
  return checar(await supabase.from("feed_publicacoes")
    .select("*, feed_curtidas(user_id), feed_comentarios(id, user_id, autor_nome, texto, created_date)")
    .order("created_date", { ascending: false }).limit(50));
}
export async function publicar({ texto = null, tipo = "texto", dados = null }) {
  return checar(await supabase.from("feed_publicacoes").insert({ user_id: await eu(), autor_nome: await meuNome(), tipo, texto, dados }).select().single());
}
export async function apagarPublicacao(id) { checar(await supabase.from("feed_publicacoes").delete().eq("id", id)); }
export async function curtir(publicacaoId, curtido) {
  if (curtido) checar(await supabase.from("feed_curtidas").delete().eq("publicacao_id", publicacaoId).eq("user_id", await eu()));
  else checar(await supabase.from("feed_curtidas").insert({ publicacao_id: publicacaoId, user_id: await eu() }));
}
export async function comentar(publicacaoId, texto) {
  return checar(await supabase.from("feed_comentarios").insert({ publicacao_id: publicacaoId, user_id: await eu(), autor_nome: await meuNome(), texto }).select().single());
}

// ---- Mensagens ----
export async function conversa(amigoId) {
  const me = await eu();
  return checar(await supabase.from("mensagens").select("*")
    .or(`and(remetente_id.eq.${me},destinatario_id.eq.${amigoId}),and(remetente_id.eq.${amigoId},destinatario_id.eq.${me})`)
    .order("created_date", { ascending: true }).limit(200));
}
export async function enviarMensagem(amigoId, texto) {
  return checar(await supabase.from("mensagens").insert({ remetente_id: await eu(), destinatario_id: amigoId, remetente_nome: await meuNome(), texto }).select().single());
}
export async function marcarLidas(amigoId) {
  checar(await supabase.from("mensagens").update({ lida: true }).eq("remetente_id", amigoId).eq("destinatario_id", await eu()).eq("lida", false));
}
export async function naoLidasPorAmigo() {
  const linhas = checar(await supabase.from("mensagens").select("remetente_id").eq("destinatario_id", await eu()).eq("lida", false));
  return linhas.reduce((m, l) => ({ ...m, [l.remetente_id]: (m[l.remetente_id] || 0) + 1 }), {});
}
