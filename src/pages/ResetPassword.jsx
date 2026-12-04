import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { base44, supabase } from "@/api/base44Client";
import Logo from "@/components/Logo";
import { useTranslation } from "@/lib/i18n/LanguageContext";

// O link do e-mail do Supabase chega de dois jeitos, conforme a configuração:
//  - fluxo implícito: #access_token=...&type=recovery (o supabase-js cria a sessão sozinho)
//  - fluxo PKCE: ?code=... (precisa trocar o código pela sessão)
// Com a sessão de recuperação ativa, basta chamar updateUser com a nova senha.
async function obterSessaoDeRecuperacao() {
  const params = new URLSearchParams(window.location.search);
  const code = params.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return true;
  }
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  if (hash.get("error")) return false;
  const { data: { session } } = await supabase.auth.getSession();
  return !!session;
}

export default function ResetPassword() {
  const [valido, setValido] = useState(null);
  const [novaSenha, setNovaSenha] = useState(""); const [confirmarSenha, setConfirmarSenha] = useState(""); const [erro, setErro] = useState(""); const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    let ativo = true;
    const { data: sub } = supabase.auth.onAuthStateChange(evento => { if (evento === "PASSWORD_RECOVERY" && ativo) setValido(true); });
    obterSessaoDeRecuperacao().then(ok => { if (ativo) setValido(v => v || ok); }).catch(() => { if (ativo) setValido(false); });
    return () => { ativo = false; sub.subscription.unsubscribe(); };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault(); setErro("");
    if (novaSenha !== confirmarSenha) { setErro(t("reset_senhas_nao_coincidem")); return; }
    if (novaSenha.length < 10) { setErro(t("reset_senha_min")); return; }
    setLoading(true);
    try { await base44.auth.resetPassword({ newPassword: novaSenha }); window.location.href = "/painel"; }
    catch (err) { setErro(err.message || t("reset_erro_generico")); }
    finally { setLoading(false); }
  };

  const cabecalho = <div className="text-center mb-8 flex flex-col items-center"><Logo size={40} className="mb-2" /><h1 className="text-3xl font-extrabold text-emerald-400">NutryCal</h1></div>;

  if (valido === null) return (<div className="min-h-screen bg-zinc-900 flex items-center justify-center"><div className="w-8 h-8 border-4 border-zinc-700 border-t-emerald-500 rounded-full animate-spin" /></div>);

  if (!valido) return (<div className="min-h-screen bg-zinc-900 flex flex-col items-center justify-center px-6 py-8 max-w-sm mx-auto">{cabecalho}<h2 className="text-xl font-bold text-zinc-50 mb-2 text-center">{t("reset_link_invalido")}</h2><p className="text-sm text-zinc-400 mb-6 text-center">{t("reset_link_incompleto")}</p><Link to="/esqueci-senha" className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full text-center">{t("reset_solicitar_novo")}</Link></div>);

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center px-6 py-8 max-w-sm mx-auto">
      <Link to="/entrar" className="self-start text-emerald-400 mb-6">{t("voltar")}</Link>
      {cabecalho}
      <h2 className="text-xl font-bold text-zinc-50 mb-2 text-center">{t("reset_nova_senha_titulo")}</h2>
      <p className="text-sm text-zinc-400 mb-6 text-center">{t("reset_digite_nova")}</p>
      {erro && <div className="w-full mb-4 p-3 rounded-lg bg-red-500/10 text-red-400 text-sm text-center">{erro}</div>}
      <form onSubmit={handleSubmit} className="w-full space-y-4">
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_nova_senha")}</label><input type="password" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} className="bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500" required autoFocus /></div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_confirmar_senha")}</label><input type="password" value={confirmarSenha} onChange={e => setConfirmarSenha(e.target.value)} className="bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-xl px-4 py-3 focus:outline-none focus:border-emerald-500" required /></div>
        <p className="text-xs text-zinc-500">{t("ob_min_caracteres")}</p>
        <button type="submit" disabled={loading} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full disabled:opacity-60">{loading ? t("reset_redefinindo") : t("reset_botao")}</button>
      </form>
    </div>
  );
}
