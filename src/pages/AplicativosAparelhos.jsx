import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Watch, Check, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { apiUrl } from "@/lib/api";

// Integrações de saúde. Hoje: Fitbit (sincroniza o peso todo dia pelo cron).
// O Google Fit foi removido porque o Google desligou a API do Google Fit.
export default function AplicativosAparelhos() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conexoes, setConexoes] = useState([]);
  const [fitbitConfigurado, setFitbitConfigurado] = useState(null);
  const [conectando, setConectando] = useState(false);

  const carregar = () => base44.entities.ConexaoSaude.filter({}).then(setConexoes).catch(() => setConexoes([]));
  useEffect(() => {
    fetch(apiUrl("/api/oauth/fitbit?status=1")).then(r => r.json()).then(j => setFitbitConfigurado(!!j.configurado)).catch(() => setFitbitConfigurado(false));
    carregar();
  }, []);

  useEffect(() => {
    const conectado = searchParams.get("conectado");
    const erro = searchParams.get("erro");
    if (conectado) { toast({ title: t("saude_conectado_sucesso") }); carregar(); }
    if (erro) toast({ title: t("saude_erro_conectar") });
    if (conectado || erro) setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConectar = async () => {
    setConectando(true);
    const token = await base44.auth.getAccessToken();
    window.location.href = apiUrl(`/api/oauth/fitbit?token=${encodeURIComponent(token)}`);
  };

  const handleDesconectar = async (id) => {
    try { await base44.entities.ConexaoSaude.delete(id); toast({ title: t("saude_desconectado") }); } catch { toast({ title: t("erro_salvar") }); }
    carregar();
  };

  const conexaoFitbit = conexoes.find(c => c.provider === "fitbit");

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800">
        <button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button>
        <h1 className="font-bold text-zinc-50 text-lg">{t("aplicativos_aparelhos")}</h1>
        <div className="w-6"/>
      </div>
      <div className="flex-1 px-4 py-4 space-y-3">
        <p className="text-xs text-zinc-500">{t("saude_explicacao")}</p>
        <div className="bg-zinc-900 rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center"><Watch size={20} className="text-zinc-400" /></div>
            <div>
              <div className="font-semibold text-zinc-50">Fitbit</div>
              {conexaoFitbit && <div className="text-xs text-emerald-400 flex items-center gap-1"><Check size={12} />{t("saude_conectado")}</div>}
              {fitbitConfigurado === false && !conexaoFitbit && <div className="text-xs text-zinc-500">{t("saude_em_breve")}</div>}
            </div>
          </div>
          {fitbitConfigurado === null ? <Loader2 size={18} className="animate-spin text-zinc-500" />
            : conexaoFitbit ? <button onClick={() => handleDesconectar(conexaoFitbit.id)} className="text-xs font-medium text-zinc-400">{t("saude_desconectar")}</button>
            : fitbitConfigurado ? <button onClick={handleConectar} disabled={conectando} className="bg-emerald-600 text-white text-sm font-bold px-4 py-2 rounded-full disabled:opacity-60 flex items-center gap-1">{conectando ? <Loader2 size={16} className="animate-spin" /> : t("saude_conectar")}</button>
            : <span className="text-xs font-semibold text-zinc-500 bg-zinc-800 px-3 py-1.5 rounded-full">{t("em_breve")}</span>}
        </div>
      </div>
    </div>
  );
}
