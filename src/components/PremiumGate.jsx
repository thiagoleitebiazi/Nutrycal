import { useNavigate } from "react-router-dom";
import { ArrowLeft, Sparkles } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { usePremium } from "@/lib/usePremium";
import { PLUS_ATIVO } from "@/lib/plano";

// Envolve uma tela exclusiva do Premium. Quem não é assinante vê o convite.
export default function PremiumGate(props) {
  // Plus desligado: recurso liberado para todos.
  if (!PLUS_ATIVO) return props.children;
  return <PortaoPlus {...props} />;
}

function PortaoPlus({ children, tituloKey, descKey }) {
  const { isPremium, loading } = usePremium();
  const navigate = useNavigate();
  const { t } = useTranslation();

  if (loading) {
    return <div className="fixed inset-0 bg-zinc-950 flex items-center justify-center"><div className="w-8 h-8 border-4 border-zinc-700 border-t-emerald-500 rounded-full animate-spin" /></div>;
  }
  if (isPremium) return children;

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center px-4 py-4"><button onClick={() => navigate(-1)} className="text-zinc-300"><ArrowLeft size={24} /></button></div>
      <div className="flex-1 flex flex-col items-center justify-center px-6 pb-24 text-center">
        <div className="w-20 h-20 rounded-full flex items-center justify-center mb-6" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}><Sparkles size={36} className="text-white" /></div>
        <div className="text-xs font-bold text-cyan-400 uppercase tracking-wide mb-2">{t("recurso_premium")}</div>
        <h1 className="text-2xl font-bold text-zinc-50 mb-2">{t(tituloKey)}</h1>
        <p className="text-zinc-400 mb-8">{t(descKey)}</p>
        <button onClick={() => navigate("/premium")} className="w-full py-4 rounded-full font-bold text-white" style={{ background: "linear-gradient(90deg, #10b981 0%, #06b6d4 100%)" }}>{t("comecar_avaliacao")}</button>
        <button onClick={() => navigate(-1)} className="w-full text-zinc-400 font-medium py-3 mt-2 text-sm">{t("agora_nao")}</button>
      </div>
    </div>
  );
}
