import { useState } from "react";
import { Link, useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { base44 } from "@/api/base44Client";
import Logo from "@/components/Logo";
import { useTranslation } from "@/lib/i18n/LanguageContext";
export default function Entrar() {
  const [email, setEmail] = useState(""); const [senha, setSenha] = useState(""); const [erro, setErro] = useState(""); const [loading, setLoading] = useState(false); const navigate = useNavigate();
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const handleLogin = async (e) => {
    e.preventDefault(); setLoading(true); setErro("");
    try { await base44.auth.loginViaEmailPassword(email, senha); window.location.href = "/painel"; }
    catch (err) { setErro(t("entrar_erro_credenciais")); }
    finally { setLoading(false); }
  };
  if (isAuthenticated) return <Navigate to="/painel" replace />;
  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center px-6 py-8 max-w-sm mx-auto">
      <Link to="/" className="self-start text-emerald-600 mb-6">{t("voltar")}</Link>
      <div className="text-center mb-8 flex flex-col items-center"><Logo size={40} className="mb-2" /><p className="text-zinc-400 text-sm mb-1">{t("bem_vindo_ao")}</p><h1 className="text-3xl font-extrabold text-emerald-400">NutryCal</h1></div>
      <form onSubmit={handleLogin} className="w-full space-y-4">
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_email")}</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500" placeholder="you@email.com" /></div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_senha")}</label><input type="password" value={senha} onChange={e => setSenha(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500" placeholder="**********" /></div>
        {erro && <p className="text-red-500 text-sm">{erro}</p>}
        <button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full disabled:opacity-60">{loading ? t("entrando") : t("entrar")}</button>
        <div className="text-right"><Link to="/esqueci-senha" className="text-emerald-600 text-sm font-medium">{t("esqueci_senha_link")}</Link></div>
      </form>
      <Link to="/onboarding" className="mt-4 text-emerald-600 font-semibold">{t("criar_conta_gratuita")}</Link>
    </div>
  );
}
