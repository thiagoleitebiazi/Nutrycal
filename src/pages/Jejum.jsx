import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import moment from "moment";

const METAS = [12, 14, 16, 18];

function formatDuracao(ms) {
  const totalMin = Math.floor(ms / 60000);
  const h = Math.floor(totalMin / 60), m = totalMin % 60;
  return `${h}h ${String(m).padStart(2,"0")}min`;
}

export default function Jejum() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t } = useTranslation();
  const [ativa, setAtiva] = useState(null);
  const [historico, setHistorico] = useState([]);
  const [metaHoras, setMetaHoras] = useState(16);
  const [agora, setAgora] = useState(Date.now());
  const [loading, setLoading] = useState(false);

  const carregar = () => {
    base44.entities.SessaoJejum.filter({}, "-inicio", 30).then(r => {
      const atual = r.find(s => !s.fim);
      setAtiva(atual || null);
      setHistorico(r.filter(s => s.fim));
    }).catch(() => {});
  };
  useEffect(() => { carregar(); }, []);
  useEffect(() => { if (!ativa) return; const t = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(t); }, [ativa]);

  const iniciar = async () => {
    setLoading(true);
    try { await base44.entities.SessaoJejum.create({ inicio: new Date().toISOString(), meta_horas: metaHoras }); carregar(); }
    catch { toast({ title: t("erro_iniciar_jejum") }); } finally { setLoading(false); }
  };
  const encerrar = async () => {
    if (!ativa) return; setLoading(true);
    try { await base44.entities.SessaoJejum.update(ativa.id, { fim: new Date().toISOString() }); toast({ title: t("jejum_encerrado_toast") }); carregar(); }
    catch { toast({ title: t("erro_encerrar_jejum") }); } finally { setLoading(false); }
  };

  const remover = async (id) => { if (!window.confirm(t("confirmar_remover"))) return; try { await base44.entities.SessaoJejum.delete(id); carregar(); } catch {} };
  const decorridoMs = ativa ? agora - new Date(ativa.inicio).getTime() : 0;
  const metaMs = (ativa?.meta_horas || metaHoras) * 3600000;
  const pct = ativa ? Math.min(100, Math.round((decorridoMs / metaMs) * 100)) : 0;

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("jejum_intermitente")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-6">
        {ativa ? (
          <div className="bg-zinc-900 rounded-2xl p-6 shadow-sm text-center mb-6">
            <div className="relative w-40 h-40 mx-auto mb-4"><svg className="w-40 h-40 -rotate-90" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="#3f3f46" strokeWidth="8"/><circle cx="50" cy="50" r="44" fill="none" stroke="#059669" strokeWidth="8" strokeDasharray={`${pct*2.76} 276`} strokeLinecap="round"/></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-xl font-bold text-zinc-50">{formatDuracao(decorridoMs)}</span><span className="text-xs text-zinc-400">{t("jejum_meta_curta")} {ativa.meta_horas}h</span></div></div>
            <p className="text-sm text-zinc-400 mb-4">{t("jejum_iniciado_as")} {moment(ativa.inicio).format("HH:mm")}</p>
            <button onClick={encerrar} disabled={loading} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-60">{loading ? t("jejum_encerrando") : t("jejum_encerrar")}</button>
          </div>
        ) : (
          <div className="bg-zinc-900 rounded-2xl p-6 shadow-sm mb-6">
            <p className="text-sm text-zinc-400 mb-4 text-center">{t("jejum_escolha_janela")}</p>
            <div className="grid grid-cols-4 gap-2 mb-4">{METAS.map(h => <button key={h} onClick={() => setMetaHoras(h)} className={`py-2 rounded-lg border text-sm font-bold ${metaHoras===h ? "bg-emerald-600 text-white border-emerald-600" : "border-zinc-700 text-zinc-300"}`}>{h}h</button>)}</div>
            <button onClick={iniciar} disabled={loading} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-60">{loading ? t("jejum_iniciando") : t("jejum_iniciar")}</button>
          </div>
        )}
        <h2 className="font-bold text-zinc-50 mb-2">{t("jejum_historico")}</h2>
        {historico.length === 0 ? <p className="text-sm text-zinc-500 text-center py-4">{t("jejum_nenhum")}</p> : (
          <div className="space-y-1">{historico.map(s => (<div key={s.id} className="flex items-center justify-between py-3 border-b border-zinc-800 text-sm"><span className="text-zinc-400">{moment(s.inicio).format("DD/MM")} · {moment(s.inicio).format("HH:mm")} → {moment(s.fim).format("HH:mm")}</span><span className="flex items-center"><span className="font-medium text-zinc-50">{formatDuracao(new Date(s.fim) - new Date(s.inicio))}</span><button onClick={() => remover(s.id)} className="ml-3 text-zinc-600 hover:text-red-400" aria-label={t("remover_registro")}><Trash2 size={16}/></button></span></div>))}</div>
        )}
      </div>
    </div>
  );
}
