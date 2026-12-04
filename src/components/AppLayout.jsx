import { Link, useLocation, Outlet } from "react-router-dom";
import { LayoutDashboard, BookOpen, BarChart2, MoreHorizontal, Plus } from "lucide-react";
import { useState } from "react";
import AddModal from "./AddModal";
import { useTranslation } from "@/lib/i18n/LanguageContext";

const tabKeys = [
  { path: "/painel", icon: LayoutDashboard, key: "nav_painel" },
  { path: "/diario", icon: BookOpen, key: "nav_diario" },
  { path: "/progresso", icon: BarChart2, key: "nav_progresso" },
  { path: "/mais", icon: MoreHorizontal, key: "nav_mais" },
];

export default function AppLayout() {
  const location = useLocation();
  const [showAdd, setShowAdd] = useState(false);
  const { t } = useTranslation();
  const tabs = tabKeys.map(tab => ({ ...tab, label: t(tab.key) }));
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto relative">
      <div className="flex-1 overflow-y-auto pb-20"><Outlet /></div>
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-sm bg-zinc-900 border-t border-zinc-800 flex items-center px-2 z-50">
        {tabs.slice(0,2).map(tab => {
          const active = location.pathname === tab.path;
          return (
            <Link key={tab.path} to={tab.path} className={`flex-1 flex flex-col items-center py-3 gap-0.5 ${active ? "text-zinc-50" : "text-zinc-500"}`}>
              <tab.icon size={22} strokeWidth={active ? 2.5 : 1.5}/>
              <span className="text-xs font-medium">{tab.label}</span>
            </Link>
          );
        })}
        <div className="flex-shrink-0 px-2">
          <button onClick={() => setShowAdd(true)} className="w-12 h-12 bg-emerald-600 rounded-full flex items-center justify-center shadow-lg">
            <Plus size={24} className="text-white"/>
          </button>
        </div>
        {tabs.slice(2).map(tab => {
          const active = location.pathname === tab.path;
          return (
            <Link key={tab.path} to={tab.path} className={`flex-1 flex flex-col items-center py-3 gap-0.5 ${active ? "text-zinc-50" : "text-zinc-500"}`}>
              <tab.icon size={22} strokeWidth={active ? 2.5 : 1.5}/>
              <span className="text-xs font-medium">{tab.label}</span>
            </Link>
          );
        })}
      </div>
      {showAdd && <AddModal onClose={() => setShowAdd(false)}/>}
    </div>
  );
}
