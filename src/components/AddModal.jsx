import { Link, useNavigate } from "react-router-dom";
import { Search, Scan, Camera, Droplets, Weight, Flame } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export default function AddModal({ onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="fixed inset-0 bg-black/40 z-50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}>
        <div className="grid grid-cols-3 gap-3 mb-4">
          <Link to="/diario" onClick={onClose} className="flex flex-col items-center gap-2 p-4 bg-zinc-950 rounded-2xl">
            <div className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center"><Search size={22} className="text-white"/></div>
            <span className="text-xs font-medium text-zinc-100 text-center">{t("add_registrar_alimento")}</span>
          </Link>
          <button onClick={() => { onClose(); navigate("/escanear"); }} className="flex flex-col items-center gap-2 p-4 bg-zinc-950 rounded-2xl">
            <div className="w-12 h-12 bg-red-500 rounded-full flex items-center justify-center"><Scan size={22} className="text-white"/></div>
            <span className="text-xs font-medium text-zinc-100 text-center">{t("add_codigo_barras")}</span>
          </button>
          <button onClick={() => { onClose(); navigate("/foto-alimento"); }} className="flex flex-col items-center gap-2 p-4 bg-zinc-950 rounded-2xl">
            <div className="w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center"><Camera size={22} className="text-white"/></div>
            <span className="text-xs font-medium text-zinc-100 text-center">{t("add_foto")}</span>
          </button>
        </div>
        <div className="space-y-1">
          <button onClick={() => { onClose(); navigate("/diario"); }} className="w-full flex items-center gap-4 py-4 border-b border-zinc-800">
            <Droplets size={20} className="text-blue-500"/><span className="font-medium text-zinc-100">{t("add_agua")}</span>
          </button>
          <button onClick={() => { onClose(); navigate("/progresso"); }} className="w-full flex items-center gap-4 py-4 border-b border-zinc-800">
            <Weight size={20} className="text-green-500"/><span className="font-medium text-zinc-100">{t("add_peso")}</span>
          </button>
          <button onClick={() => { onClose(); navigate("/diario"); }} className="w-full flex items-center gap-4 py-4">
            <Flame size={20} className="text-orange-500"/><span className="font-medium text-zinc-100">{t("add_exercicio")}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
