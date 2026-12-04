import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Camera, ScanLine, PieChart, Hourglass, Check, Sparkles, Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { base44 } from "@/api/base44Client";
import { MOEDAS, PLANOS, moedaPorIdioma, precoMensalEquivalente } from "@/lib/pricing";
import { usePremium } from "@/lib/usePremium";
import { isNativePlatform, getPlatform } from "@/lib/platform";
import { isRevenueCatAvailable, initPurchases, restorePurchases } from "@/lib/purchases";
import { apiUrl } from "@/lib/api";

const featureConfigs = [
  { icon: Camera, titleKey: "feat_foto_ia_t", descKey: "feat_foto_ia_d" },
  { icon: ScanLine, titleKey: "feat_alimentos_rapido_t", descKey: "feat_alimentos_rapido_d" },
  { icon: PieChart, titleKey: "feat_personalize_metas_t", descKey: "feat_personalize_metas_d" },
  { icon: Hourglass, titleKey: "feat_jejum_t", descKey: "feat_jejum_d" },
];

const URL_ASSINATURAS_LOJA = {
  ios: "https://apps.apple.com/account/subscriptions",
  android: "https://play.google.com/store/account/subscriptions",
};

export default function Premium() {
  const navigate = useNavigate(); const { t, lang } = useTranslation(); const { toast } = useToast();
  const [plano, setPlano] = useState("anual"); const [loading, setLoading] = useState(false);
  const [restaurando, setRestaurando] = useState(false); const [abrindoPortal, setAbrindoPortal] = useState(false);
  const { isPremium, loading: carregandoPremium } = usePremium();
  const native = isNativePlatform();
  const moeda = moedaPorIdioma(lang);
  const simbolo = MOEDAS.find(m => m.codigo === moeda).simbolo;
  const FEATURES = featureConfigs.map(f => ({ ...f, title: t(f.titleKey), desc: t(f.descKey) }));

  const handleCheckout = async () => { setLoading(true); try { navigate("/checkout", { state: { plano } }); } finally { setLoading(false); } };

  const handleRestaurar = async () => {
    setRestaurando(true);
    try {
      const user = await base44.auth.me();
      await initPurchases(user.id);
      const info = await restorePurchases();
      if (info && Object.keys(info.entitlements.active).length > 0) {
        toast({ title: t("compras_restauradas") });
        navigate("/painel");
      } else {
        toast({ title: t("nenhuma_compra_encontrada") });
      }
    } catch { toast({ title: t("erro_restaurar_compras") }); } finally { setRestaurando(false); }
  };

  const handleGerenciar = async () => {
    if (native) { window.open(URL_ASSINATURAS_LOJA[getPlatform()] || URL_ASSINATURAS_LOJA.android, "_blank"); return; }
    setAbrindoPortal(true);
    try {
      const token = await base44.auth.getAccessToken();
      const res = await fetch(apiUrl("/api/create-checkout-session?action=portal"), { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (res.status === 404) { toast({ title: t("assinatura_feita_na_loja") }); return; }
      if (!res.ok || !data.url) throw new Error();
      window.location.href = data.url;
    } catch { toast({ title: t("erro_abrir_portal") }); } finally { setAbrindoPortal(false); }
  };

  if (carregandoPremium) {
    return <div className="fixed inset-0 bg-zinc-950 flex items-center justify-center"><div className="w-8 h-8 border-4 border-zinc-700 border-t-emerald-500 rounded-full animate-spin" /></div>;
  }

  if (isPremium) {
    return (
      <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
        <div className="flex items-center justify-between px-4 py-4"><button onClick={() => navigate(-1)} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("premium")}</h1><div className="w-6"/></div>
        <div className="flex-1 px-4">
          <div className="rounded-2xl p-6 mb-6 text-center" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}><Sparkles size={36} className="text-white mx-auto mb-2"/><h2 className="text-2xl font-bold text-white">{t("voce_e_premium")}</h2></div>
          <div className="space-y-0 mb-6">{FEATURES.map((f, i) => (<div key={i} className="flex items-center gap-4 py-3 border-b border-zinc-800"><f.icon size={20} className="text-cyan-400" strokeWidth={1.5}/><span className="text-sm text-zinc-100">{f.title}</span><Check size={16} className="text-emerald-500 ml-auto"/></div>))}</div>
          <button onClick={handleGerenciar} disabled={abrindoPortal} className="w-full border-2 border-zinc-700 text-zinc-100 font-bold py-3 rounded-full disabled:opacity-60 flex items-center justify-center gap-2">{abrindoPortal && <Loader2 size={16} className="animate-spin"/>}{t("gerenciar_assinatura")}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4"><button onClick={() => navigate(-1)} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("planos")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 pb-48">
        <div className="rounded-2xl p-6 mb-6" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}><h2 className="text-2xl font-bold text-white mb-2">{t("premium")}</h2><p className="text-sm text-white/85 leading-snug">{t("premium_desc")}</p></div>
        {!native && (
          <div className="grid grid-cols-2 gap-3 mb-8">
            <button onClick={() => setPlano("mensal")} className={`relative bg-zinc-900 rounded-xl p-4 text-left border-2 ${plano === "mensal" ? "border-zinc-600" : "border-zinc-800"}`}><div className="text-xs text-zinc-400 mb-1">{t("um_mes")}</div><div className="text-xl font-bold text-zinc-50">{simbolo} {PLANOS.mensal[moeda]}</div><div className="text-xs text-zinc-400 mt-1">{t("fatura_mensal")}</div>{plano === "mensal" && <div className="absolute top-3 right-3 w-5 h-5 bg-zinc-600 rounded-full flex items-center justify-center"><Check size={12} className="text-white"/></div>}</button>
            <button onClick={() => setPlano("anual")} className={`relative bg-zinc-900 rounded-xl p-4 text-left border-2 ${plano === "anual" ? "border-cyan-500" : "border-zinc-800"}`}><div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-cyan-400 text-white text-xs font-bold px-3 py-0.5 rounded-full whitespace-nowrap">{simbolo} {precoMensalEquivalente(moeda)}{t("por_mes")}</div><div className="text-xs text-zinc-400 mb-1 mt-2">{t("doze_meses")}</div><div className="text-xl font-bold text-zinc-50">{simbolo} {PLANOS.anual[moeda]}</div><div className="text-xs text-zinc-400 mt-1">{t("fatura_anual")}</div>{plano === "anual" && <div className="absolute top-3 right-3 w-5 h-5 bg-cyan-500 rounded-full flex items-center justify-center"><Check size={12} className="text-white"/></div>}</button>
          </div>
        )}
        {native && (
          <div className="grid grid-cols-2 gap-3 mb-8">
            {["mensal", "anual"].map(p => (<button key={p} onClick={() => setPlano(p)} className={`bg-zinc-900 rounded-xl p-4 text-left border-2 ${plano === p ? "border-cyan-500" : "border-zinc-800"}`}><div className="text-sm font-bold text-zinc-50">{p === "anual" ? t("plano_anual") : t("plano_mensal")}</div><div className="text-xs text-zinc-400 mt-1">{p === "anual" ? t("fatura_anual") : t("fatura_mensal")}</div></button>))}
          </div>
        )}
        <h3 className="font-bold text-zinc-50 text-lg mb-4">{t("com_premium")}</h3>
        <div className="space-y-0">{FEATURES.map((f, i) => (<div key={i}><div className="flex items-start gap-4 py-4"><div className="w-10 h-10 flex-shrink-0 flex items-center justify-center"><f.icon size={22} className="text-zinc-100" strokeWidth={1.5}/></div><div><div className="font-semibold text-zinc-50 text-sm">{f.title}</div><div className="text-xs text-zinc-400 mt-0.5">{f.desc}</div></div></div>{i < FEATURES.length - 1 && <div className="border-b border-zinc-800"/>}</div>))}</div>
      </div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-sm bg-zinc-900 border-t border-zinc-800 px-4 py-4 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <button onClick={handleCheckout} disabled={loading} className="w-full py-4 rounded-full font-bold text-white text-base disabled:opacity-60" style={{ background: "linear-gradient(90deg, #10b981 0%, #06b6d4 100%)" }}>{loading ? t("processando") : t("comecar_avaliacao")}</button>
        <p className="text-xs text-zinc-500 text-center mt-3 leading-relaxed">{t("cobranca_info")}</p>
        <p className="text-[11px] text-zinc-500 text-center mt-1"><Link to="/termos" className="underline">{t("termos_label")}</Link> · <Link to="/privacidade" className="underline">{t("privacidade_label")}</Link></p>
        {native && isRevenueCatAvailable() && <button onClick={handleRestaurar} disabled={restaurando} className="w-full text-zinc-400 text-sm font-medium pt-2 disabled:opacity-60">{restaurando ? t("processando") : t("restaurar_compras")}</button>}
      </div>
    </div>
  );
}
