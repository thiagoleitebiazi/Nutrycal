import { useState } from "react";
import { Link } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Logo from "@/components/Logo";
import { useTranslation } from "@/lib/i18n/LanguageContext";
export default function EsqueciSenha() {
  const [email, setEmail] = useState(""); const [loading, setLoading] = useState(false); const [sent, setSent] = useState(false);
  const { t } = useTranslation();
  const handleSubmit = async (e) => { e.preventDefault(); setLoading(true); try { await base44.auth.resetPasswordRequest(email); } catch {} finally { setLoading(false); setSent(true); } };
  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center px-6 py-8 max-w-sm mx-auto">
      <Link to="/entrar" className="self-start text-emerald-600 mb-6">{t("voltar")}</Link>
      <div className="text-center mb-8 flex flex-col items-center"><Logo size={40} className="mb-2" /><p className="text-zinc-400 text-sm mb-1">{t("bem_vindo_ao")}</p><h1 className="text-3xl font-bold text-emerald-700">NutryCal</h1></div>
      {sent ? (
        <div className="w-full text-center"><h2 className="text-xl font-bold text-zinc-50 mb-3">{t("esqueci_verifique_email")}</h2><p className="text-sm text-zinc-400 mb-8">{t("esqueci_receber_link")}</p><Link to="/entrar" className="inline-block w-full bg-emerald-600 text-white font-bold py-4 rounded-full">{t("voltar_login")}</Link></div>
      ) : (
        <>
          <h2 className="text-xl font-bold text-zinc-50 mb-2 text-center">{t("esqueci_titulo")}</h2>
          <p className="text-sm text-zinc-400 mb-6 text-center">{t("esqueci_sub")}</p>
          <form onSubmit={handleSubmit} className="w-full space-y-4">
            <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_email")}</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500" placeholder="you@email.com" required autoFocus /></div>
            <button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full disabled:opacity-60">{loading ? t("esqueci_enviando") : t("esqueci_enviar_link")}</button>
          </form>
          <Link to="/entrar" className="mt-4 text-emerald-600 font-semibold">{t("voltar_login")}</Link>
        </>
      )}
    </div>
  );
}
