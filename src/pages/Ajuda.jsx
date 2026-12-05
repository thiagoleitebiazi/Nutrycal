import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronDown, Mail } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { PLUS_ATIVO } from "@/lib/plano";

const FAQ_KEYS = [
  ["ajuda_p1", "ajuda_r1"],
  ["ajuda_p2", "ajuda_r2"],
  ...(PLUS_ATIVO ? [["ajuda_p3", "ajuda_r3"]] : []),
  ["ajuda_p4", "ajuda_r4"],
  ["ajuda_p5", "ajuda_r5"],
];

export default function Ajuda() {
  const navigate = useNavigate(); const { t } = useTranslation();
  const [aberto, setAberto] = useState(null);
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("ajuda_titulo")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4">
        <h2 className="font-bold text-zinc-50 mb-3">{t("ajuda_perguntas_frequentes")}</h2>
        <div className="bg-zinc-900 rounded-xl shadow-sm divide-y divide-zinc-800 mb-6">
          {FAQ_KEYS.map(([pk, rk], i) => (
            <div key={i}>
              <button onClick={() => setAberto(a => a === i ? null : i)} className="w-full flex items-center justify-between px-4 py-3 text-left"><span className="font-medium text-zinc-100 text-sm">{t(pk)}</span><ChevronDown size={18} className={`text-zinc-500 flex-shrink-0 ml-2 transition-transform ${aberto === i ? "rotate-180" : ""}`}/></button>
              {aberto === i && <p className="px-4 pb-4 text-sm text-zinc-400">{t(rk)}</p>}
            </div>
          ))}
        </div>
        <h2 className="font-bold text-zinc-50 mb-3">{t("ajuda_ainda_precisa")}</h2>
        <a href="mailto:thiagoleitebiazi@gmail.com?subject=NutryCal%20Support" className="w-full flex items-center justify-center gap-2 bg-emerald-600 text-white font-bold py-3 rounded-full"><Mail size={18}/> {t("ajuda_falar_suporte")}</a>
      </div>
    </div>
  );
}
