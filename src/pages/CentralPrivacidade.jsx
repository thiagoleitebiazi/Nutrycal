import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { apiUrl } from "@/lib/api";
import { exportarCSV } from "@/lib/exportarDados";
import { PLUS_ATIVO } from "@/lib/plano";

export default function CentralPrivacidade() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t } = useTranslation();
  const [confirmando, setConfirmando] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [exportando, setExportando] = useState(false);
  const handleExcluir = async () => {
    setExcluindo(true);
    try {
      const token = await base44.auth.getAccessToken();
      const res = await fetch(apiUrl("/api/delete-account"), { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) throw new Error();
      await base44.auth.logout("/");
    } catch { toast({ title: t("erro_excluir_conta") }); setExcluindo(false); }
  };
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("privacidade_titulo")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4 space-y-4 text-sm text-zinc-300">
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><h2 className="font-bold text-zinc-50 mb-1">{t("privacidade_guardamos_titulo")}</h2><p className="text-zinc-400">{t("privacidade_guardamos_texto")}</p></div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><h2 className="font-bold text-zinc-50 mb-1">{t("privacidade_pagamentos_titulo")}</h2><p className="text-zinc-400">{t("privacidade_pagamentos_texto")}</p></div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><h2 className="font-bold text-zinc-50 mb-1">{t("exportar_titulo")}</h2><p className="text-zinc-400 mb-3">{t("exportar_texto")}</p><button onClick={async () => { setExportando(true); try { await exportarCSV(); } catch { toast({ title: t("erro_salvar") }); } finally { setExportando(false); } }} disabled={exportando} className="w-full border-2 border-emerald-600 text-emerald-400 font-bold py-3 rounded-full disabled:opacity-60">{exportando ? t("exportando") : t("exportar_botao")}</button></div>
        <div className="grid grid-cols-2 gap-2"><Link to="/privacidade" className="bg-zinc-900 rounded-xl p-3 text-center text-sm font-medium text-emerald-400">{t("privacidade_label")}</Link><Link to="/termos" className="bg-zinc-900 rounded-xl p-3 text-center text-sm font-medium text-emerald-400">{t("termos_label")}</Link></div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><h2 className="font-bold text-zinc-50 mb-1">{t("privacidade_excluir_titulo")}</h2><p className="text-zinc-400 mb-2">{t("privacidade_excluir_texto")}</p>{PLUS_ATIVO ? <p className="text-zinc-500 text-xs mb-3">{t("privacidade_assinatura_loja")}</p> : <div className="mb-3" />}
          {!confirmando ? (
            <button onClick={() => setConfirmando(true)} className="w-full border-2 border-red-500 text-red-500 font-bold py-3 rounded-full">{t("privacidade_excluir_botao")}</button>
          ) : (
            <div className="space-y-2"><p className="text-red-600 font-medium text-center">{t("privacidade_confirmar_texto")}</p>
              <button onClick={handleExcluir} disabled={excluindo} className="w-full bg-red-500 text-white font-bold py-3 rounded-full disabled:opacity-60">{excluindo ? t("privacidade_excluindo") : t("privacidade_sim_excluir")}</button>
              <button onClick={() => setConfirmando(false)} className="w-full text-zinc-400 font-medium py-2">{t("cancelar")}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
