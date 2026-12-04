import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import Logo from "@/components/Logo";
import { useTranslation } from "@/lib/i18n/LanguageContext";
export default function ResetPassword() {
  const [searchParams] = useSearchParams(); const resetToken = searchParams.get("token");
  const [novaSenha, setNovaSenha] = useState(""); const [confirmarSenha, setConfirmarSenha] = useState(""); const [erro, setErro] = useState(""); const [loading, setLoading] = useState(false);
  const { t } = useTranslation();
  const handleSubmit = async (e) => {
    e.preventDefault(); setErro("");
    if (novaSenha !== confirmarSenha) { setErro(t("reset_senhas_nao_coincidem")); return; }
    if (novaSenha.length < 10) { setErro(t("reset_senha_min")); return; }
    setLoading(true);
    try { await base44.auth.resetPassword({ resetToken, newPassword: novaSenha }); window.location.href = "/entrar"; }
    catch (err) { setErro(err.message || t("reset_erro_generico")); }
    finally { setLoading(false); }
  };
  if (!resetToken) return (<div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center px-6 py-8 max-w-sm mx-auto"><div className="text-center mb-8 flex flex-col items-center"><Logo size={40} className="mb-2" /><h1 className="text-3xl font-bold text-emerald-700">NutryCal</h1></div><h2 className="text-xl font-bold text-zinc-50 mb-2 text-center">{t("reset_link_invalido")}</h2><p className="text-sm text-zinc-400 mb-6 text-center">{t("reset_link_incompleto")}</p><Link to="/esqueci-senha" className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full text-center">{t("reset_solicitar_novo")}</Link></div>);
  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center px-6 py-8 max-w-sm mx-auto">
      <Link to="/entrar" className="self-start text-emerald-600 mb-6">{t("voltar")}</Link>
      <div className="text-center mb-8 flex flex-col items-center"><Logo size={40} className="mb-2" /><h1 className="text-3xl font-bold text-emerald-700">NutryCal</h1></div>
      <h2 className="text-xl font-bold text-zinc-50 mb-2 text-center">{t("reset_nova_senha_titulo")}</h2>
      <p className="text-sm text-zinc-400 mb-6 text-center">{t("reset_digite_nova")}</p>
      {erro && <div className="w-full mb-4 p-3 rounded-lg bg-red-500/10 text-red-600 text-sm text-center">{erro}</div>}
      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_nova_senha")}</label><input type="password" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500" required autoFocus /></div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_confirmar_senha")}</label><input type="password" value={confirmarSenha} onChange={e => setConfirmarSenha(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 focus:outline-none focus:border-emerald-500" required /></div>
        <p className="text-xs text-zinc-500">{t("ob_min_caracteres")}</p>
        <button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full disabled:opacity-60">{loading ? t("reset_redefinindo") : t("reset_botao")}</button>
      </form>
    </div>
  );
}
