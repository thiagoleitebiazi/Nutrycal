import { useNavigate } from "react-router-dom";
import { Sparkles, ChevronRight } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { PLUS_ATIVO } from "@/lib/plano";

// Convite único para o NutryCal Plus, usado nas telas para quem não assina.
export default function PlusBanner({ textoKey = "macros_personalizado", className = "" }) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  if (!PLUS_ATIVO) return null;
  return (
    <button onClick={() => navigate("/premium")}
      className={`w-full flex items-center gap-3 rounded-2xl px-4 py-3 border border-cyan-500/30 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 text-left ${className}`}>
      <Sparkles size={18} className="text-cyan-400 flex-shrink-0" />
      <span className="flex-1 min-w-0 text-sm font-medium text-zinc-100">{t(textoKey)}</span>
      <span className="flex items-center text-xs font-bold text-cyan-300 whitespace-nowrap">Plus<ChevronRight size={14} /></span>
    </button>
  );
}
