import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";

const RECEITAS = [
  { nomeKey: "receita1_nome", emoji: "🍳", calorias: 180, proteinas: 22, carboidratos: 4, gorduras: 8 },
  { nomeKey: "receita2_nome", emoji: "🥣", calorias: 260, proteinas: 18, carboidratos: 32, gorduras: 7 },
  { nomeKey: "receita3_nome", emoji: "🍗", calorias: 420, proteinas: 38, carboidratos: 40, gorduras: 10 },
  { nomeKey: "receita4_nome", emoji: "🥗", calorias: 350, proteinas: 14, carboidratos: 48, gorduras: 11 },
  { nomeKey: "receita5_nome", emoji: "🐟", calorias: 390, proteinas: 34, carboidratos: 8, gorduras: 24 },
  { nomeKey: "receita6_nome", emoji: "🌯", calorias: 310, proteinas: 26, carboidratos: 30, gorduras: 9 },
  { nomeKey: "receita7_nome", emoji: "🥞", calorias: 240, proteinas: 10, carboidratos: 38, gorduras: 6 },
  { nomeKey: "receita8_nome", emoji: "🍲", calorias: 220, proteinas: 12, carboidratos: 34, gorduras: 3 },
  { nomeKey: "receita9_nome", emoji: "🥤", calorias: 210, proteinas: 24, carboidratos: 22, gorduras: 3 },
  { nomeKey: "receita10_nome", emoji: "🥜", calorias: 190, proteinas: 6, carboidratos: 14, gorduras: 13 },
];

export default function Receitas() {
  const navigate = useNavigate(); const { t } = useTranslation();
  const adicionar = (r, nome) => navigate("/diario", { state: { alimentoEscaneado: { nome, calorias: r.calorias, proteinas: r.proteinas, carboidratos: r.carboidratos, gorduras: r.gorduras, unidadeKey: "unidade_receita" } } });
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("receitas_refeicoes")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4">
        <p className="text-sm text-zinc-400 mb-4">{t("receitas_desc")}</p>
        <div className="space-y-2">{RECEITAS.map((r,i) => { const nome = t(r.nomeKey); return (
          <button key={i} onClick={() => adicionar(r, nome)} className="w-full flex items-center gap-3 bg-zinc-900 rounded-xl p-3 shadow-sm text-left">
            <div className="text-2xl">{r.emoji}</div>
            <div className="flex-1"><div className="font-semibold text-zinc-50 text-sm">{nome}</div><div className="text-xs text-zinc-400">{r.calorias} cal · P {r.proteinas}g · C {r.carboidratos}g · G {r.gorduras}g</div></div>
            <Plus size={20} className="text-emerald-600 flex-shrink-0"/>
          </button>
        ); })}</div>
      </div>
    </div>
  );
}
