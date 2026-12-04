import { useState, useEffect } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { ArrowLeft, Loader2, Check, Globe, AlertCircle, Smartphone } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { isNativePlatform } from "@/lib/platform";
import { isRevenueCatAvailable, initPurchases, getOfferings, purchasePackage } from "@/lib/purchases";
import { MOEDAS, PLANOS, moedaPorIdioma } from "@/lib/pricing";
import { apiUrl } from "@/lib/api";
export default function Checkout() {
  const navigate = useNavigate(); const location = useLocation(); const [searchParams] = useSearchParams();
  const plano = location.state?.plano || "anual";
  const { t, lang } = useTranslation();
  const [moeda, setMoeda] = useState(() => moedaPorIdioma(lang)); const [loading, setLoading] = useState(false); const [erro, setErro] = useState("");
  const [rcPackage, setRcPackage] = useState(null); const [rcReady, setRcReady] = useState(false);
  const native = isNativePlatform();
  const moedaAtual = MOEDAS.find(m => m.codigo === moeda); const preco = PLANOS[plano][moeda];
  const sucesso = searchParams.get("success") === "true";
  const cancelado = searchParams.get("canceled") === "true";

  useEffect(() => {
    if (!native) return;
    (async () => {
      if (!isRevenueCatAvailable()) return;
      const user = await base44.auth.me().catch(() => null);
      await initPurchases(user?.id);
      const offering = await getOfferings().catch(() => null);
      const identifier = plano === "anual" ? "$rc_annual" : "$rc_monthly";
      const pkg = offering?.availablePackages?.find(p => p.identifier === identifier) || null;
      setRcPackage(pkg);
      setRcReady(true);
    })();
  }, [native, plano]);

  const handlePagar = async () => {
    setLoading(true); setErro("");
    try {
      if (native) {
        if (!rcPackage) { setErro(t("checkout_compra_indisponivel")); setLoading(false); return; }
        await purchasePackage(rcPackage);
        navigate("/checkout?success=true", { replace: true });
        return;
      }
      const token = await base44.auth.getAccessToken();
      if (!token) { setErro(t("checkout_sessao_expirou")); setLoading(false); return; }
      const res = await fetch(apiUrl("/api/create-checkout-session"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ plano, moeda }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || t("checkout_falha_pagamento"));
      window.location.href = data.url;
    } catch (err) {
      setErro(err.message || t("checkout_erro_generico"));
      setLoading(false);
    }
  };

  if (sucesso) return (<div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center px-6 max-w-sm mx-auto"><div className="w-20 h-20 rounded-full flex items-center justify-center mb-6" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}><Check size={40} className="text-white"/></div><h1 className="text-2xl font-bold text-zinc-50 mb-2">{t("bem_vindo_premium")}</h1><p className="text-zinc-400 text-center mb-8">{t("avaliacao_comecou")}</p><button onClick={() => navigate("/painel")} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full">{t("ir_para_painel")}</button></div>);

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4"><button onClick={() => navigate(-1)} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("checkout")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 pb-32">
        {cancelado && <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-sm rounded-xl p-3 mb-4 flex items-center gap-2"><AlertCircle size={16}/> {t("pagamento_cancelado")}</div>}
        <div className="bg-zinc-900 rounded-2xl p-5 mb-4"><div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{plano === "anual" ? t("plano_anual") : t("plano_mensal")}</span><span className="text-xs bg-cyan-500/20 text-cyan-400 font-bold px-2 py-1 rounded">{t("dias_gratis")}</span></div><div className="text-sm text-zinc-400">{plano === "anual" ? t("cobranca_anual") : t("cobranca_mensal")}</div></div>
        {native ? (
          <div className="bg-zinc-900 rounded-2xl p-5 mb-4"><div className="flex items-center gap-2 mb-3"><Smartphone size={18} className="text-zinc-400"/><span className="font-semibold text-zinc-50 text-sm">{t("checkout_compra_loja")}</span></div>{rcPackage ? (<div className="flex items-center justify-between"><span className="font-semibold text-zinc-50 text-sm">{t("total_apos_teste")}</span><span className="font-bold text-zinc-50">{rcPackage.product.priceString}</span></div>) : (<p className="text-sm text-zinc-400">{rcReady ? t("checkout_compra_indisponivel") : t("checkout_carregando_plano")}</p>)}</div>
        ) : (
          <>
            <div className="bg-zinc-900 rounded-2xl p-5 mb-4"><div className="flex items-center gap-2 mb-3"><Globe size={18} className="text-zinc-400"/><span className="font-semibold text-zinc-50 text-sm">{t("moeda_pagamento")}</span></div><div className="grid grid-cols-4 gap-2">{MOEDAS.map(m => <button key={m.codigo} onClick={() => setMoeda(m.codigo)} className={`flex flex-col items-center gap-1 py-3 rounded-xl border-2 ${moeda === m.codigo ? "border-cyan-500 bg-cyan-500/10" : "border-zinc-800"}`}><span className="text-lg font-bold text-zinc-100">{m.simbolo}</span><span className="text-xs font-medium text-zinc-300">{m.codigo}</span></button>)}</div></div>
            <div className="bg-zinc-900 rounded-2xl p-5 mb-4"><div className="flex items-center justify-between"><span className="font-semibold text-zinc-50 text-sm">{t("total_apos_teste")}</span><span className="font-bold text-zinc-50">{moedaAtual.simbolo} {preco}</span></div></div>
          </>
        )}
        {erro && <p className="text-red-500 text-sm text-center mb-2">{erro}</p>}
        <p className="text-xs text-zinc-500 text-center px-4">{t("pagamento_seguro")}</p>
      </div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-sm bg-zinc-900 border-t border-zinc-800 px-4 py-4 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]"><button onClick={handlePagar} disabled={loading || (native && !rcPackage)} className="w-full py-4 rounded-full font-bold text-white text-base disabled:opacity-60 flex items-center justify-center gap-2" style={{ background: "linear-gradient(90deg, #10b981 0%, #06b6d4 100%)" }}>{loading ? <><Loader2 size={18} className="animate-spin"/>{t("processando")}</> : native ? `${t("iniciar_avaliacao")}${rcPackage ? ` - ${rcPackage.product.priceString}` : ""}` : `${t("iniciar_avaliacao")} - ${moedaAtual.simbolo} ${preco}`}</button></div>
    </div>
  );
}
