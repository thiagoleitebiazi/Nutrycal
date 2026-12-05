import { useEffect, useState } from "react";
import { Heart, MessageCircle, Trash2, Send, CheckCircle2, Scale } from "lucide-react";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { listarFeed, publicar, apagarPublicacao, curtir, comentar, eu, SocialIndisponivel } from "@/lib/social";
import { formatarNumero } from "@/lib/units";

export function AvisoSocialIndisponivel() {
  const { t } = useTranslation();
  return <div className="rounded-2xl bg-zinc-900 p-5 text-center"><p className="font-semibold text-zinc-100 mb-1">{t("social_em_breve_titulo")}</p><p className="text-sm text-zinc-400">{t("social_em_breve_texto")}</p></div>;
}

function Publicacao({ p, meu, onMudou }) {
  const { t, lang } = useTranslation(); const { toast } = useToast();
  const [abrirComentarios, setAbrirComentarios] = useState(false); const [texto, setTexto] = useState("");
  const curtidas = p.feed_curtidas || []; const curtido = curtidas.some(c => c.user_id === meu);
  const comentarios = [...(p.feed_comentarios || [])].sort((a, b) => (a.created_date > b.created_date ? 1 : -1));
  const acao = async fn => { try { await fn(); onMudou(); } catch { toast({ title: t("erro_salvar") }); } };
  const resumo = p.tipo === "dia_concluido" ? (
    <div className="flex items-center gap-2 text-sm text-zinc-200"><CheckCircle2 size={18} className="text-emerald-400" />{t("feed_dia_concluido")}{p.dados?.kcal != null && <span className="text-zinc-400">· {formatarNumero(p.dados.kcal, lang, 0)} / {formatarNumero(p.dados.meta, lang, 0)} kcal</span>}</div>
  ) : p.tipo === "peso" ? (
    <div className="flex items-center gap-2 text-sm text-zinc-200"><Scale size={18} className="text-cyan-400" />{t("feed_marco_peso")}</div>
  ) : null;
  return (
    <div className="rounded-2xl bg-zinc-900 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2"><span className="w-8 h-8 rounded-full bg-emerald-500/15 text-emerald-300 font-bold text-sm flex items-center justify-center">{(p.autor_nome || "?")[0].toUpperCase()}</span><span><span className="block text-sm font-semibold text-zinc-100">{p.autor_nome}</span><span className="block text-[11px] text-zinc-500">{moment(p.created_date).fromNow()}</span></span></div>
        {p.user_id === meu && <button onClick={() => window.confirm(t("confirmar_remover")) && acao(() => apagarPublicacao(p.id))} aria-label={t("remover_registro")} className="text-zinc-600 hover:text-red-400"><Trash2 size={15} /></button>}
      </div>
      {resumo}
      {p.texto && <p className="text-sm text-zinc-200 whitespace-pre-wrap mt-1">{p.texto}</p>}
      <div className="flex items-center gap-5 mt-3 text-sm">
        <button onClick={() => acao(() => curtir(p.id, curtido))} aria-pressed={curtido} aria-label={t("curtir")} className={`flex items-center gap-1.5 ${curtido ? "text-rose-400" : "text-zinc-400"}`}><Heart size={17} fill={curtido ? "currentColor" : "none"} />{curtidas.length || ""}</button>
        <button onClick={() => setAbrirComentarios(v => !v)} aria-label={t("comentarios")} className="flex items-center gap-1.5 text-zinc-400"><MessageCircle size={17} />{comentarios.length || ""}</button>
      </div>
      {abrirComentarios && (
        <div className="mt-3 space-y-2">
          {comentarios.map(c => <div key={c.id} className="text-sm"><span className="font-semibold text-zinc-200">{c.autor_nome}</span> <span className="text-zinc-300">{c.texto}</span></div>)}
          <form onSubmit={e => { e.preventDefault(); if (texto.trim()) acao(async () => { await comentar(p.id, texto.trim()); setTexto(""); }); }} className="flex gap-2">
            <input value={texto} onChange={e => setTexto(e.target.value)} maxLength={500} placeholder={t("escrever_comentario")} className="flex-1 min-w-0 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 border border-zinc-800 rounded-xl px-3 py-2 text-sm" />
            <button type="submit" aria-label={t("enviar")} className="text-emerald-400 px-2"><Send size={18} /></button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function Feed() {
  const { t } = useTranslation(); const { toast } = useToast();
  const [posts, setPosts] = useState(null); const [indisponivel, setIndisponivel] = useState(false);
  const [texto, setTexto] = useState(""); const [meu, setMeu] = useState(null); const [publicando, setPublicando] = useState(false);
  const carregar = () => listarFeed().then(setPosts).catch(e => { if (e instanceof SocialIndisponivel) setIndisponivel(true); else toast({ title: t("erro_carregar") }); });
  useEffect(() => { eu().then(setMeu); carregar(); }, []);
  if (indisponivel) return <AvisoSocialIndisponivel />;
  const enviar = async () => {
    if (!texto.trim()) return; setPublicando(true);
    try { await publicar({ texto: texto.trim() }); setTexto(""); carregar(); } catch { toast({ title: t("erro_salvar") }); } finally { setPublicando(false); }
  };
  return (
    <div className="space-y-3">
      <div className="rounded-2xl bg-zinc-900 p-3">
        <textarea value={texto} onChange={e => setTexto(e.target.value)} maxLength={1000} rows={2} placeholder={t("feed_escrever")} className="w-full bg-transparent text-zinc-50 placeholder:text-zinc-500 resize-none outline-none text-sm" />
        <div className="flex justify-end"><button onClick={enviar} disabled={!texto.trim() || publicando} className="bg-emerald-600 text-white text-sm font-bold px-4 py-1.5 rounded-full disabled:opacity-40">{t("publicar")}</button></div>
      </div>
      {posts === null ? <p className="text-sm text-zinc-500 text-center py-6">{t("carregando")}</p> : posts.length === 0 ? <p className="text-sm text-zinc-500 text-center py-6">{t("feed_vazio")}</p> : posts.map(p => <Publicacao key={p.id} p={p} meu={meu} onMudou={carregar} />)}
    </div>
  );
}
