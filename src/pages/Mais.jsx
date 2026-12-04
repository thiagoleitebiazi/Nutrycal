import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Settings, Crown, Timer, Moon, Droplets, BarChart2, Target, Clock, UtensilsCrossed, Bookmark, Shield, HelpCircle, RefreshCw, Globe, ChevronDown, Users, Watch, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";

const menuSections = [
  { sectionKey: "menu_secao_acompanhamento", items: [
    { icon: Timer, key: "jejum_intermitente", premium: true }, { icon: Moon, key: "dormir" }, { icon: Droplets, key: "glicose" },
    { icon: BarChart2, key: "relatorio_semanal", badge: true }, { icon: Target, key: "metas", premium: true }, { icon: Clock, key: "nutricao" },
  ]},
  { sectionKey: "menu_secao_alimentos", items: [
    { icon: UtensilsCrossed, key: "receitas_refeicoes" }, { icon: Bookmark, key: "meus_alimentos" },
  ]},
  { sectionKey: "menu_secao_social", items: [
    { icon: Users, key: "amigos" }, { icon: Watch, key: "aplicativos_aparelhos" },
  ]},
  { sectionKey: "menu_secao_conta", items: [
    { icon: Shield, key: "central_privacidade" }, { icon: Settings, key: "configuracoes" }, { icon: HelpCircle, key: "ajuda" },
    { icon: RefreshCw, key: "sincronizar", subKey: "ultimo_sinc" },
  ]},
];

const ROTAS = { jejum_intermitente: "/jejum", dormir: "/sono", glicose: "/glicose", relatorio_semanal: "/relatorio-semanal", metas: "/metas", receitas_refeicoes: "/receitas", meus_alimentos: "/meus-alimentos", amigos: "/amigos", aplicativos_aparelhos: "/aplicativos-aparelhos", central_privacidade: "/central-privacidade", configuracoes: "/configuracoes", ajuda: "/ajuda" };

export default function Mais() {
  const [user, setUser] = useState(null); const [profile, setProfile] = useState(null); const navigate = useNavigate(); const { toast } = useToast();
  const { t, lang, changeLanguage, languages } = useTranslation(); const [showLang, setShowLang] = useState(false);
  const isPremium = !!profile?.premium;
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); base44.entities.UserProfile.filter({}).then(r => r.length > 0 && setProfile(r[0])).catch(() => {}); }, []);
  const handleLogout = () => base44.auth.logout("/");
  const handleMenuClick = (key) => { if (key === "nutricao") navigate("/nutricao"); else if (key === "sincronizar") { toast({ title: t("sincronizando") }); setTimeout(() => toast({ title: t("sincronizado") }), 1500); } else if (ROTAS[key]) navigate(ROTAS[key]); };
  const nome = profile?.nome || user?.full_name || t("usuario_padrao");
  return (
    <div className="pb-4">
      <div className="relative bg-zinc-900">
        <div className="h-16 bg-yellow-300"/>
        <div className="px-4 pb-4">
          <div className="flex items-end gap-3 -mt-8">
            <div className="w-16 h-16 bg-emerald-500/25 rounded-full flex items-center justify-center border-4 border-zinc-900"><span className="text-emerald-600 font-bold text-2xl">{nome[0]}</span></div>
            <div className="pb-2"><div className="font-bold text-zinc-50 text-lg flex items-center gap-2">{nome}{isPremium && <span className="bg-yellow-400 text-zinc-900 text-xs font-bold px-2 py-0.5 rounded-full">{t("premium")}</span>}</div><div className="text-sm text-zinc-400">{t("sequencia")}</div></div>
          </div>
        </div>
      </div>

      {!isPremium && (
        <button onClick={() => navigate("/premium")} className="w-full flex items-center gap-3 mx-4 mt-4 p-4 rounded-2xl bg-gradient-to-r from-yellow-500/15 to-yellow-500/5 border border-yellow-500/30 text-left" style={{ width: "calc(100% - 2rem)" }}>
          <div className="w-10 h-10 rounded-full bg-yellow-400/20 flex items-center justify-center flex-shrink-0"><Crown size={20} className="text-yellow-400"/></div>
          <div className="flex-1"><div className="font-bold text-zinc-50 text-sm">{t("teste_premium_gratis")}</div></div>
          <ChevronRight size={18} className="text-zinc-500"/>
        </button>
      )}

      {menuSections.map(section => (
        <div key={section.sectionKey} className="mt-5">
          <div className="px-4 pb-2 text-xs font-bold text-zinc-500 uppercase tracking-wide">{t(section.sectionKey)}</div>
          <div className="bg-zinc-900 mx-4 rounded-2xl overflow-hidden" style={{ width: "calc(100% - 2rem)" }}>
            {section.items.map((item, i) => (
              <button key={item.key} onClick={() => handleMenuClick(item.key)} className={`w-full flex items-center gap-4 px-4 py-4 hover:bg-zinc-800 text-left ${i < section.items.length - 1 ? "border-b border-zinc-800" : ""}`}>
                <item.icon size={20} className="text-zinc-400"/>
                <div className="flex-1"><span className="font-medium text-zinc-100">{t(item.key)}</span>{item.subKey && <div className="text-xs text-zinc-500">{t(item.subKey)}</div>}</div>
                {item.premium && !isPremium && <Crown size={16} className="text-yellow-400"/>}
                {item.badge && <span className="bg-emerald-600 text-white text-xs font-bold px-2 py-0.5 rounded">{t("novo_badge")}</span>}
                <ChevronRight size={16} className="text-zinc-600"/>
              </button>
            ))}
          </div>
        </div>
      ))}

      <div className="mt-5 bg-zinc-900 mx-4 rounded-2xl px-4 py-4" style={{ width: "calc(100% - 2rem)" }}>
        <button onClick={() => setShowLang(s => !s)} className="flex items-center gap-2 w-full"><Globe size={20} className="text-zinc-400" /><span className="font-medium text-zinc-100">Idioma / Language</span><ChevronDown size={18} className={`text-zinc-500 ml-auto transition-transform ${showLang ? "rotate-180" : ""}`} /></button>
        {showLang && (<div className="grid grid-cols-5 gap-2 mt-3">{Object.entries(languages).map(([code, info]) => (<button key={code} onClick={() => changeLanguage(code)} className={`flex flex-col items-center gap-1 py-2 rounded-lg border-2 transition-all ${lang === code ? "border-emerald-600 bg-emerald-500/10" : "border-zinc-800"}`}><span className="text-xl">{info.flag}</span><span className="text-xs font-medium text-zinc-400">{code.toUpperCase()}</span></button>))}</div>)}
      </div>

      <div className="px-6 mt-6"><button onClick={handleLogout} className="w-full border-2 border-emerald-600 text-emerald-600 font-bold py-3 rounded-full">{t("sair")}</button></div>
    </div>
  );
}
