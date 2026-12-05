import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus, Check, X, Trash2, Flame } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { apiUrl } from "@/lib/api";
import Feed from "@/components/Feed";
import Mensagens from "@/components/Mensagens";

export default function Amigos() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [recebidos, setRecebidos] = useState([]);
  const [enviados, setEnviados] = useState([]);
  const [amigos, setAmigos] = useState([]);
  const [aba, setAba] = useState("amigos");
  const [carregandoAmigos, setCarregandoAmigos] = useState(true);

  const carregarPedidos = async () => {
    try {
      const token = await base44.auth.getAccessToken();
      const res = await fetch(apiUrl("/api/amigos?action=requests"), { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok) { setRecebidos(data.recebidos || []); setEnviados(data.enviados || []); }
    } catch {}
  };
  const carregarAmigos = async () => {
    setCarregandoAmigos(true);
    try {
      const token = await base44.auth.getAccessToken();
      const res = await fetch(apiUrl("/api/amigos?action=status"), { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.ok) setAmigos(data.amigos || []);
    } catch {} finally { setCarregandoAmigos(false); }
  };
  useEffect(() => { carregarPedidos(); carregarAmigos(); }, []);

  const handleAdicionar = async () => {
    if (!email.trim()) return;
    setEnviando(true);
    try {
      const token = await base44.auth.getAccessToken();
      const res = await fetch(apiUrl("/api/amigos?action=find"), { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify({ email: email.trim() }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await base44.amigos.enviarPedido(data.userId);
      toast({ title: t("amigos_pedido_enviado_toast") });
      setEmail(""); carregarPedidos();
    } catch (err) { toast({ title: err?.code === "23505" ? t("amigos_pedido_ja_existe") : (err.message || t("erro_salvar")) }); } finally { setEnviando(false); }
  };
  const handleAceitar = async (id) => { try { await base44.amigos.aceitar(id); toast({ title: t("amigos_pedido_aceito_toast") }); } catch { toast({ title: t("erro_salvar") }); } carregarPedidos(); carregarAmigos(); };
  const handleRemover = async (id) => { try { await base44.amigos.remover(id); } catch { toast({ title: t("erro_salvar") }); } carregarPedidos(); carregarAmigos(); };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("amigos")}</h1><div className="w-6"/></div>
      <div className="flex gap-1.5 px-4 pt-4">{[["amigos", "amigos"], ["feed", "aba_feed"], ["mensagens", "aba_mensagens"]].map(([id, k]) => <button key={id} onClick={() => setAba(id)} className={`px-4 py-1.5 rounded-full text-sm font-semibold ${aba === id ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-900 text-zinc-400"}`}>{t(k)}</button>)}</div>
      {aba === "feed" && <div className="px-4 py-4"><Feed /></div>}
      {aba === "mensagens" && <div className="px-4 py-4"><Mensagens amigos={amigos} /></div>}
      <div className={`flex-1 px-4 py-4 space-y-4 ${aba === "amigos" ? "" : "hidden"}`}>
        <div className="flex gap-2">
          <input placeholder={t("amigos_adicionar_placeholder")} value={email} onChange={e => setEmail(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3"/>
          <button onClick={handleAdicionar} disabled={enviando} className="bg-emerald-600 text-white px-4 rounded-lg disabled:opacity-60"><UserPlus size={20}/></button>
        </div>

        {recebidos.length > 0 && (<div>
          <h2 className="font-bold text-zinc-50 mb-2 text-sm">{t("amigos_pedidos_recebidos")}</h2>
          <div className="space-y-2">{recebidos.map(r => (
            <div key={r.id} className="flex items-center justify-between bg-zinc-900 rounded-xl p-3 shadow-sm text-sm">
              <span className="text-zinc-300">{r.nome}</span>
              <div className="flex gap-2"><button onClick={() => handleAceitar(r.id)} className="bg-emerald-600 text-white p-2 rounded-full"><Check size={16}/></button><button onClick={() => handleRemover(r.id)} className="bg-zinc-800 text-zinc-400 p-2 rounded-full"><X size={16}/></button></div>
            </div>
          ))}</div>
        </div>)}

        {enviados.length > 0 && (<div>
          <h2 className="font-bold text-zinc-50 mb-2 text-sm">{t("amigos_pedidos_enviados")}</h2>
          <div className="space-y-2">{enviados.map(r => (
            <div key={r.id} className="flex items-center justify-between bg-zinc-900 rounded-xl p-3 shadow-sm text-sm">
              <span className="text-zinc-500">{r.nome} · {t("amigos_pedido_pendente")}</span>
              <button onClick={() => handleRemover(r.id)} className="text-zinc-500"><Trash2 size={16}/></button>
            </div>
          ))}</div>
        </div>)}

        <div>
          <h2 className="font-bold text-zinc-50 mb-2 text-sm">{t("amigos_meus_amigos")}</h2>
          {!carregandoAmigos && amigos.length === 0 && <p className="text-sm text-zinc-500 py-4 text-center">{t("amigos_vazio")}</p>}
          <div className="space-y-2">{amigos.map(a => (
            <div key={a.userId} className="bg-zinc-900 rounded-xl p-4 shadow-sm">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-zinc-50">{a.nome}</span>
                <span className="flex items-center gap-3"><span className="flex items-center gap-1 text-xs font-bold text-orange-500"><Flame size={14}/> {a.streak} {t("amigos_dias_seguidos")}</span>{a.amizadeId && <button onClick={() => { if (window.confirm(t("amigos_confirmar_remover"))) handleRemover(a.amizadeId); }} className="text-zinc-500" aria-label={t("amigos_remover")}><Trash2 size={16}/></button>}</span>
              </div>
              <div className={`text-xs ${a.registrouHoje ? "text-emerald-600" : "text-zinc-500"}`}>{a.registrouHoje ? t("amigos_registrou_hoje") : t("amigos_nao_registrou_hoje")}</div>
            </div>
          ))}</div>
        </div>
      </div>
    </div>
  );
}
