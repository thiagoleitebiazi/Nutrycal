import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Activity, Watch, Check, Loader2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { apiUrl } from "@/lib/api";

export default function AplicativosAparelhos() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conexoes, setConexoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [conectando, setConectando] = useState(null);

  const carregar = () => {
    base44.entities.ConexaoSaude.filter({}).then(setConexoes).catch(() => {}).finally(() => setLoading(false));
  };
  useEffect(() => { carregar(); }, []);

  useEffect(() => {
    const conectado = searchParams.get("conectado");
    const erro = searchParams.get("erro");
    if (conectado) { toast({ title: t("saude_conectado_sucesso") }); carregar(); }
    if (erro) toast({ title: t("saude_erro_conectar") });
    if (conectado || erro) setSearchParams({}, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleConectar = async (provider) => {
    setConectando(provider);
    const token = await base44.auth.getAccessToken();
    window.location.href = apiUrl(`/api/oauth/${provider === "google_fit" ? "google-fit" : "fitbit"}?token=${encodeURIComponent(token)}`);
  };

  const handleDesconectar = async (id) => {
    await base44.entities.ConexaoSaude.delete(id);
    toast({ title: t("saude_desconectado") });
    carregar();
  };

  const conexaoGoogle = conexoes.find(c => c.provider === "google_fit");
  const conexaoFitbit = conexoes.find(c => c.provider === "fitbit");

  const Provedor = ({ icon: Icon, nome, conexao, provider }) => (
    <div className="bg-zinc-900 rounded-xl p-4 shadow-sm flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-zinc-800 rounded-full flex items-center justify-center"><Icon size={20} className="text-zinc-400" /></div>
        <div>
          <div className="font-semibold text-zinc-50">{nome}</div>
          {conexao && <div className="text-xs text-emerald-600 flex items-center gap-1"><Check size={12} />{t("saude_conectado")}</div>}
        </div>
      </div>
      {conexao ? (
        <button onClick={() => handleDesconectar(conexao.id)} className="text-xs font-medium text-zinc-500">{t("saude_desconectar")}</button>
      ) : (
        <button onClick={() => handleConectar(provider)} disabled={conectando === provider} className="bg-emerald-600 text-white text-sm font-bold px-4 py-2 rounded-full disabled:opacity-60 flex items-center gap-1">
          {conectando === provider ? <Loader2 size={16} className="animate-spin" /> : t("saude_conectar")}
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800">
        <button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button>
        <h1 className="font-bold text-zinc-50 text-lg">{t("aplicativos_aparelhos")}</h1>
        <div className="w-6"/>
      </div>
      <div className="flex-1 px-4 py-4 space-y-3">
        <p className="text-xs text-zinc-500">{t("saude_explicacao")}</p>
        {!loading && (
          <>
            <Provedor icon={Activity} nome="Google Fit" conexao={conexaoGoogle} provider="google_fit" />
            <Provedor icon={Watch} nome="Fitbit" conexao={conexaoFitbit} provider="fitbit" />
          </>
        )}
      </div>
    </div>
  );
}
