import { useNavigate } from "react-router-dom";
import { Search, ScanBarcode, Camera, GlassWater, Scale, Dumbbell, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

const ACOES = [
  { key: "add_registrar_alimento", icon: Search, to: "/diario", abrir: "alimento", cor: "bg-emerald-500/15 text-emerald-400" },
  { key: "add_codigo_barras", icon: ScanBarcode, to: "/escanear", cor: "bg-cyan-500/15 text-cyan-400" },
  { key: "add_foto", icon: Camera, to: "/foto-alimento", cor: "bg-violet-500/15 text-violet-400" },
  { key: "add_agua", icon: GlassWater, to: "/diario", abrir: "agua", cor: "bg-sky-500/15 text-sky-400" },
  { key: "add_peso", icon: Scale, to: "/progresso", abrir: "peso", cor: "bg-lime-500/15 text-lime-400" },
  { key: "add_exercicio", icon: Dumbbell, to: "/diario", abrir: "exercicio", cor: "bg-orange-500/15 text-orange-400" },
];

export default function AddModal({ onClose }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-zinc-50">{t("add_titulo")}</h3>
          <button onClick={onClose} className="text-zinc-500"><X size={20} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {ACOES.map(a => (
            <button key={a.key} onClick={() => { onClose(); navigate(a.to, a.abrir ? { state: { abrir: a.abrir } } : undefined); }} className="flex items-center gap-3 p-3 rounded-2xl bg-zinc-950 text-left">
              <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${a.cor}`}><a.icon size={20} /></span>
              <span className="text-sm font-medium text-zinc-100">{t(a.key)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
