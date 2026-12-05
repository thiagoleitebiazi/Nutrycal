import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Send } from "lucide-react";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { conversa, enviarMensagem, marcarLidas, naoLidasPorAmigo, eu, SocialIndisponivel } from "@/lib/social";
import { AvisoSocialIndisponivel } from "@/components/Feed";

function Conversa({ amigo, onVoltar }) {
  const { t } = useTranslation(); const { toast } = useToast();
  const [msgs, setMsgs] = useState([]); const [texto, setTexto] = useState(""); const [meu, setMeu] = useState(null); const [enviando, setEnviando] = useState(false);
  const fim = useRef(null);
  const carregar = () => conversa(amigo.userId).then(m => { setMsgs(m); marcarLidas(amigo.userId).catch(() => {}); }).catch(() => {});
  useEffect(() => { eu().then(setMeu); carregar(); const id = setInterval(carregar, 5000); return () => clearInterval(id); }, [amigo.userId]);
  useEffect(() => { fim.current?.scrollIntoView({ block: "end" }); }, [msgs.length]);
  const enviar = async e => {
    e.preventDefault(); if (!texto.trim()) return; setEnviando(true);
    try { await enviarMensagem(amigo.userId, texto.trim()); setTexto(""); carregar(); } catch { toast({ title: t("erro_salvar") }); } finally { setEnviando(false); }
  };
  return (
    <div className="flex flex-col" style={{ height: "calc(100vh - 9rem)" }}>
      <button onClick={onVoltar} className="flex items-center gap-1 text-sm text-zinc-400 mb-2"><ChevronLeft size={16} />{amigo.nome}</button>
      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {msgs.length === 0 && <p className="text-sm text-zinc-500 text-center py-6">{t("mensagens_comece")}</p>}
        {msgs.map(m => { const minha = m.remetente_id === meu; return (
          <div key={m.id} className={`flex ${minha ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${minha ? "bg-emerald-600 text-white rounded-br-md" : "bg-zinc-900 text-zinc-100 rounded-bl-md"}`}>
              <p className="whitespace-pre-wrap break-words">{m.texto}</p><p className={`text-[10px] mt-0.5 ${minha ? "text-white/70" : "text-zinc-500"}`}>{moment(m.created_date).format("DD/MM HH:mm")}</p>
            </div>
          </div>
        ); })}
        <div ref={fim} />
      </div>
      <form onSubmit={enviar} className="flex gap-2 pt-2">
        <input value={texto} onChange={e => setTexto(e.target.value)} maxLength={2000} placeholder={t("escrever_mensagem")} className="flex-1 min-w-0 bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-800 rounded-xl px-4 py-3 text-sm" />
        <button type="submit" disabled={!texto.trim() || enviando} aria-label={t("enviar")} className="bg-emerald-600 text-white px-4 rounded-xl disabled:opacity-40"><Send size={18} /></button>
      </form>
    </div>
  );
}

export default function Mensagens({ amigos }) {
  const { t } = useTranslation();
  const [aberta, setAberta] = useState(null); const [naoLidas, setNaoLidas] = useState({}); const [indisponivel, setIndisponivel] = useState(false);
  useEffect(() => { naoLidasPorAmigo().then(setNaoLidas).catch(e => { if (e instanceof SocialIndisponivel) setIndisponivel(true); }); }, [aberta]);
  if (indisponivel) return <AvisoSocialIndisponivel />;
  if (aberta) return <Conversa amigo={aberta} onVoltar={() => setAberta(null)} />;
  if (!amigos.length) return <p className="text-sm text-zinc-500 text-center py-6">{t("mensagens_sem_amigos")}</p>;
  return (
    <div className="space-y-2">
      {amigos.map(a => (
        <button key={a.userId} onClick={() => setAberta(a)} className="w-full flex items-center gap-3 bg-zinc-900 rounded-2xl p-3 text-left">
          <span className="w-9 h-9 rounded-full bg-emerald-500/15 text-emerald-300 font-bold flex items-center justify-center">{(a.nome || "?")[0].toUpperCase()}</span>
          <span className="flex-1 text-sm font-semibold text-zinc-100">{a.nome}</span>
          {naoLidas[a.userId] > 0 && <span className="min-w-[1.25rem] h-5 px-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold flex items-center justify-center">{naoLidas[a.userId]}</span>}
        </button>
      ))}
    </div>
  );
}
