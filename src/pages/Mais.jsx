import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { Settings, Sparkles, Timer, Moon, Droplets, BarChart2, Target, Clock, UtensilsCrossed, Bookmark, Shield, HelpCircle, RefreshCw, Globe, ChevronDown, Users, Watch, ChevronRight, Flame, CalendarDays } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePerfil, nomeExibicao } from "@/lib/usePerfil";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { PLUS_ATIVO } from "@/lib/plano";

const menuSections = [
  { sectionKey: "menu_secao_acompanhamento", items: [
    { icon: Timer, key: "jejum_intermitente", premium: true }, { icon: Moon, key: "dormir" }, { icon: Droplets, key: "glicose" },
    { icon: BarChart2, key: "relatorio_semanal", badge: true }, { icon: Target, key: "metas", premium: true }, { icon: Clock, key: "nutricao" },
  ]},
  { sectionKey: "menu_secao_alimentos", items: [
    { icon: CalendarDays, key: "planejador" }, { icon: UtensilsCrossed, key: "receitas_refeicoes" }, { icon: Bookmark, key: "meus_alimentos" },
  ]},
  { sectionKey: "menu_secao_social", items: [
    { icon: Users, key: "amigos" }, { icon: Watch, key: "aplicativos_aparelhos" },
  ]},
  { sectionKey: "menu_secao_conta", items: [
    { icon: Shield, key: "central_privacidade" }, { icon: Settings, key: "configuracoes" }, { icon: HelpCircle, key: "ajuda" },
  ]},
];

const ROTAS = { planejador: "/planejador", jejum_intermitente: "/jejum", dormir: "/sono", glicose: "/glicose", relatorio_semanal: "/relatorio-semanal", metas: "/metas", receitas_refeicoes: "/receitas", meus_alimentos: "/meus-alimentos", amigos: "/amigos", aplicativos_aparelhos: "/aplicativos-aparelhos", central_privacidade: "/central-privacidade", configuracoes: "/configuracoes", ajuda: "/ajuda" };

export default function Mais() {
  const [user, setUser] = useState(null); const navigate = useNavigate(); const { toast } = useToast();
  const { t, lang, changeLanguage, languages } = useTranslation(); const [showLang, setShowLang] = useState(false);
  const { data: profile, isLoading: carregandoPerfil } = usePerfil();
  // Sequência: dias seguidos com pelo menos um alimento registrado (contando até hoje ou ontem).
  const [sequencia, setSequencia] = useState(0);
  useEffect(() => {
    base44.entities.DiarioAlimentar.filter({}, "-data", 1000).then(r => {
      const dias = new Set(r.map(x => x.data)); const d = new Date(); let n = 0;
      const iso = x => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
      if (!dias.has(iso(d))) d.setDate(d.getDate() - 1);
      while (dias.has(iso(d))) { n++; d.setDate(d.getDate() - 1); }
      setSequencia(n);
    }).catch(() => {});
  }, []);
  const isPremium = !!profile?.premium;
  useEffect(() => { base44.auth.me().then(setUser).catch(() => {}); }, []);
  const handleLogout = () => base44.auth.logout("/");
  const handleMenuClick = (key) => { if (key === "nutricao") navigate("/nutricao"); else if (ROTAS[key]) navigate(ROTAS[key]); };
  const nome = nomeExibicao(profile, user) || t("usuario_padrao");
  return (
    <div className="pb-4">
      <div className="relative bg-zinc-900">
        <div className="h-16" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}/>
        <div className="px-4 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-16 h-16 -mt-8 flex-shrink-0 bg-zinc-800 rounded-full flex items-center justify-center border-4 border-zinc-900"><span className="text-emerald-600 font-bold text-2xl">{carregandoPerfil ? "" : nome[0]?.toUpperCase()}</span></div>
            <div className="pt-2 min-w-0"><div className="font-bold text-zinc-50 text-lg flex items-center gap-2">{carregandoPerfil ? <span className="inline-block align-middle w-24 h-5 rounded-md bg-zinc-800 animate-pulse" /> : nome}{PLUS_ATIVO && isPremium && <span className="bg-gradient-to-r from-emerald-500 to-cyan-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">Plus</span>}</div><div className="text-sm text-zinc-400 truncate">{user?.email || t("membro_desde")}</div>{sequencia > 0 && <div className="flex items-center gap-1 text-xs font-semibold text-orange-400 mt-0.5"><Flame size={13} />{sequencia} {t(sequencia === 1 ? "sequencia_dia" : "sequencia_dias")}</div>}</div>
          </div>
        </div>
      </div>

      {PLUS_ATIVO && !isPremium && (
        <button onClick={() => navigate("/premium")} className="w-full flex items-center gap-3 mx-4 mt-4 p-4 rounded-2xl bg-gradient-to-r from-cyan-500/15 to-cyan-500/5 border border-cyan-500/30 text-left" style={{ width: "calc(100% - 2rem)" }}>
          <div className="w-10 h-10 rounded-full bg-cyan-400/20 flex items-center justify-center flex-shrink-0"><Sparkles size={20} className="text-cyan-400"/></div>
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
                {PLUS_ATIVO && item.premium && !isPremium && <Sparkles size={16} className="text-cyan-400"/>}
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
