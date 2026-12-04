import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Ban, ScanLine, PieChart, Hourglass, Check } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { MOEDAS, PLANOS, moedaPorIdioma, precoMensalEquivalente } from "@/lib/pricing";
const featureConfigs = [
  { icon: Ban, titleKey: "feat_adeus_anuncios_t", descKey: "feat_adeus_anuncios_d" },
  { icon: ScanLine, titleKey: "feat_alimentos_rapido_t", descKey: "feat_alimentos_rapido_d" },
  { icon: PieChart, titleKey: "feat_personalize_metas_t", descKey: "feat_personalize_metas_d" },
  { icon: Hourglass, titleKey: "feat_jejum_t", descKey: "feat_jejum_d" },
];
export default function Premium() {
  const navigate = useNavigate(); const { t, lang } = useTranslation(); const [plano, setPlano] = useState("anual"); const [loading, setLoading] = useState(false);
  const moeda = moedaPorIdioma(lang);
  const simbolo = MOEDAS.find(m => m.codigo === moeda).simbolo;
  const FEATURES = featureConfigs.map(f => ({ ...f, title: t(f.titleKey), desc: t(f.descKey) }));
  const handleCheckout = async () => { setLoading(true); try { navigate("/checkout", { state: { plano } }); } finally { setLoading(false); } };
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4"><button onClick={() => navigate(-1)} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("planos")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 pb-40">
        <div className="rounded-2xl p-6 mb-6" style={{ background: "linear-gradient(135deg, #FFD700 0%, #FFA500 100%)" }}><h2 className="text-2xl font-bold text-black mb-2">{t("premium")}</h2><p className="text-sm text-black/80 leading-snug">{t("premium_desc")}</p></div>
        <div className="grid grid-cols-2 gap-3 mb-8">
          <button onClick={() => setPlano("mensal")} className={`relative bg-zinc-900 rounded-xl p-4 text-left border-2 ${plano === "mensal" ? "border-zinc-600" : "border-zinc-800"}`}><div className="text-xs text-zinc-400 mb-1">{t("um_mes")}</div><div className="text-xl font-bold text-zinc-50">{simbolo} {PLANOS.mensal[moeda]}</div><div className="text-xs text-zinc-400 mt-1">{t("fatura_mensal")}</div>{plano === "mensal" && <div className="absolute top-3 right-3 w-5 h-5 bg-zinc-600 rounded-full flex items-center justify-center"><Check size={12} className="text-white"/></div>}</button>
          <button onClick={() => setPlano("anual")} className={`relative bg-zinc-900 rounded-xl p-4 text-left border-2 ${plano === "anual" ? "border-yellow-500" : "border-zinc-800"}`}><div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-400 text-black text-xs font-bold px-3 py-0.5 rounded-full whitespace-nowrap">{simbolo} {precoMensalEquivalente(moeda)}{t("por_mes")}</div><div className="text-xs text-zinc-400 mb-1 mt-2">{t("doze_meses")}</div><div className="text-xl font-bold text-zinc-50">{simbolo} {PLANOS.anual[moeda]}</div><div className="text-xs text-zinc-400 mt-1">{t("fatura_anual")}</div>{plano === "anual" && <div className="absolute top-3 right-3 w-5 h-5 bg-yellow-500 rounded-full flex items-center justify-center"><Check size={12} className="text-white"/></div>}</button>
        </div>
        <h3 className="font-bold text-zinc-50 text-lg mb-4">{t("com_premium")}</h3>
        <div className="space-y-0">{FEATURES.map((f, i) => (<div key={i}><div className="flex items-start gap-4 py-4"><div className="w-10 h-10 flex-shrink-0 flex items-center justify-center"><f.icon size={22} className="text-zinc-100" strokeWidth={1.5}/></div><div><div className="font-semibold text-zinc-50 text-sm">{f.title}</div><div className="text-xs text-zinc-400 mt-0.5">{f.desc}</div></div></div>{i < FEATURES.length - 1 && <div className="border-b border-zinc-800"/>}</div>))}</div>
      </div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-sm bg-zinc-900 border-t border-zinc-800 px-4 py-4 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]"><button onClick={handleCheckout} disabled={loading} className="w-full py-4 rounded-full font-bold text-black text-base disabled:opacity-60" style={{ background: "linear-gradient(90deg, #FFD700 0%, #FFA500 100%)" }}>{loading ? t("processando") : t("comecar_avaliacao")}</button><p className="text-xs text-zinc-500 text-center mt-3 leading-relaxed">{t("cobranca_info")}</p></div>
    </div>
  );
}
