import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, UserPlus, Check, X, Trash2, Flame } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { apiUrl } from "@/lib/api";

export default function Amigos() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [recebidos, setRecebidos] = useState([]);
  const [enviados, setEnviados] = useState([]);
  const [amigos, setAmigos] = useState([]);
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
    } catch (err) { toast({ title: err.message || t("erro_salvar") }); } finally { setEnviando(false); }
  };
  const handleAceitar = async (id) => { await base44.amigos.aceitar(id); toast({ title: t("amigos_pedido_aceito_toast") }); carregarPedidos(); carregarAmigos(); };
  const handleRemover = async (id) => { await base44.amigos.remover(id); carregarPedidos(); carregarAmigos(); };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("amigos")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4 space-y-4">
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
                <span className="flex items-center gap-1 text-xs font-bold text-orange-500"><Flame size={14}/> {a.streak} {t("amigos_dias_seguidos")}</span>
              </div>
              <div className={`text-xs ${a.registrouHoje ? "text-emerald-600" : "text-zinc-500"}`}>{a.registrouHoje ? t("amigos_registrou_hoje") : t("amigos_nao_registrou_hoje")}</div>
            </div>
          ))}</div>
        </div>
      </div>
    </div>
  );
}
