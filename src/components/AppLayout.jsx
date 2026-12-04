import { Link, useLocation, Outlet } from "react-router-dom";
import { House, UtensilsCrossed, TrendingUp, UserRound, Plus } from "lucide-react";
import { useState } from "react";
import AddModal from "./AddModal";
import GarantirPerfil from "./GarantirPerfil";
import { useTranslation } from "@/lib/i18n/LanguageContext";

const tabKeys = [
  { path: "/painel", icon: House, key: "nav_painel" },
  { path: "/diario", icon: UtensilsCrossed, key: "nav_diario" },
  { path: "/progresso", icon: TrendingUp, key: "nav_progresso" },
  { path: "/mais", icon: UserRound, key: "nav_mais" },
];

// Barra inferior: 4 abas + botão de registrar no fim da barra (fora do centro),
// para não cobrir o conteúdo das telas.
export default function AppLayout() {
  const location = useLocation();
  const [showAdd, setShowAdd] = useState(false);
  const { t } = useTranslation();
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto relative">
      <div className="flex-1 pb-24"><GarantirPerfil><Outlet /></GarantirPerfil></div>

      <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-sm bg-zinc-950/95 backdrop-blur border-t border-zinc-800/70 flex items-center gap-1 pl-2 pr-3 py-2 z-40">
        {tabKeys.map(tab => {
          const active = location.pathname === tab.path;
          return (
            <Link key={tab.path} to={tab.path} className="flex-1 flex flex-col items-center gap-1 min-w-0">
              <span className={`px-4 py-1 rounded-full transition-colors ${active ? "bg-emerald-500/15 text-emerald-400" : "text-zinc-500"}`}>
                <tab.icon size={20} strokeWidth={active ? 2.4 : 1.8} />
              </span>
              <span className={`text-[11px] font-semibold truncate max-w-full ${active ? "text-emerald-400" : "text-zinc-500"}`}>{t(tab.key)}</span>
            </Link>
          );
        })}
        <button onClick={() => setShowAdd(true)} aria-label={t("add_titulo")}
          className="w-12 h-12 flex-shrink-0 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-900/40 ml-1"
          style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}>
          <Plus size={24} className="text-white" strokeWidth={2.5} />
        </button>
      </nav>
      {showAdd && <AddModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}
