import { useState } from "react";
import { useLocation } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { calcCalorias } from "@/lib/calorias";
import Logo from "@/components/Logo";
import { useTranslation } from "@/lib/i18n/LanguageContext";
export default function VerificarEmail() {
  const { state } = useLocation();
  const [otp, setOtp] = useState(""); const [erro, setErro] = useState(""); const [loading, setLoading] = useState(false);
  const email = state?.email || "";
  const { t } = useTranslation();
  const handleVerify = async (e) => {
    e.preventDefault(); setLoading(true); setErro("");
    try {
      const { access_token } = await base44.auth.verifyOtp({ email, otpCode: otp });
      base44.auth.setToken(access_token);
      if (state?.onboardingData) {
        const d = state.onboardingData;
        const metaCal = calcCalorias(d);
        await base44.entities.UserProfile.create({ nome: d.nome, sexo: d.sexo, idade: Number(d.idade), pais: d.pais, altura: Number(d.altura), peso_atual: Number(d.peso_atual), peso_meta: Number(d.peso_meta), meta_semanal: d.meta_semanal, nivel_atividade: d.nivel_atividade, metas: d.metas, habitos: d.habitos, calorias_meta: metaCal.calorias, proteinas_meta: metaCal.proteinas, carboidratos_meta: metaCal.carboidratos, gorduras_meta: metaCal.gorduras, onboarding_completo: true });
      }
      window.location.href = "/painel";
    } catch (err) { setErro(t("verificar_erro")); }
    finally { setLoading(false); }
  };
  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center px-6 py-12 max-w-sm mx-auto">
      <div className="text-center mb-8 flex flex-col items-center"><Logo size={40} className="mb-2" /><h1 className="text-3xl font-bold text-emerald-700 mb-2">NutryCal</h1><p className="text-zinc-400">{t("verificar_email_titulo")}</p><p className="text-sm text-zinc-500 mt-2">{t("verificar_email_codigo_enviado")} <strong>{email}</strong></p></div>
      <form onSubmit={handleVerify} className="w-full space-y-4">
        <input type="text" placeholder={t("verificar_codigo_placeholder")} value={otp} onChange={e => setOtp(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border-2 border-emerald-500 rounded-lg px-4 py-3 text-center text-2xl tracking-widest focus:outline-none" maxLength={6} />
        {erro && <p className="text-red-500 text-sm text-center">{erro}</p>}
        <button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full disabled:opacity-60">{loading ? t("verificando") : t("verificar_botao")}</button>
      </form>
    </div>
  );
}
