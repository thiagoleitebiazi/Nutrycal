import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { unidadesDisponiveis, quantidadePadrao, descreverPorcao, nomeUnidade } from "@/lib/porcoes";

const campo = "bg-zinc-950 text-zinc-50 border border-zinc-800 rounded-xl outline-none focus:border-emerald-500";

// Quantidade + unidade (gramas, porção da embalagem ou medidas caseiras da tabela).
export function SeletorPorcao({ base, unidade, quantidade, onUnidade, onQuantidade, t, fmt }) {
  const unidades = unidadesDisponiveis(base);
  const trocar = u => { onUnidade(u); onQuantidade(String(quantidadePadrao(base, u))); };
  return (
    <>
      <div className="flex gap-2 mb-2">
        <input type="number" inputMode="decimal" min="0" step={unidade === "g" || unidade === "ml" ? "1" : "0.5"} value={quantidade} onChange={e => onQuantidade(e.target.value)} aria-label={t("diario_quantidade")} className={`${campo} w-24 flex-shrink-0 px-3 py-3 text-lg font-bold`} />
        {unidades.length > 1 ? (
          <div className="relative flex-1 min-w-0">
            <select value={unidade} onChange={e => trocar(e.target.value)} aria-label={t("porcao_singular")} className={`${campo} w-full appearance-none pl-3 pr-9 py-3 text-sm font-semibold`}>
              {unidades.map(u => <option key={u} value={u}>{nomeUnidade(t, base, u, fmt)}</option>)}
            </select>
            <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
          </div>
        ) : (
          <div className={`${campo} flex-1 min-w-0 px-3 py-3 text-sm font-semibold text-zinc-300 truncate`}>{nomeUnidade(t, base, unidades[0], fmt)}</div>
        )}
      </div>
      <p className="text-xs text-zinc-500 mb-4 min-h-[1rem]">{unidade !== "g" ? descreverPorcao(t, base, unidade, quantidade, fmt) : ""}</p>
    </>
  );
}

export function ResumoMacros({ valores, t, fmt }) {
  return (
    <div className="grid grid-cols-4 gap-2 text-center mb-3">
      {[["calorias", valores.calorias, ""], ["proteinas", valores.proteinas, "g"], ["carboidratos", valores.carboidratos, "g"], ["gorduras", valores.gorduras, "g"]].map(([k, v, u]) => (
        <div key={k} className="bg-zinc-950 rounded-xl py-2"><div className="font-bold text-zinc-50 text-sm">{fmt(v)}{u}</div><div className="text-[10px] text-zinc-500">{t(k)}</div></div>
      ))}
    </div>
  );
}

export const LINHAS_NUTRIENTES = [
  ["gordura_saturada", "gordura_saturada_label", "g", 1], ["gordura_trans", "gordura_trans_label", "g", 1],
  ["gordura_mono", "gordura_mono_label", "g", 1], ["gordura_poli", "gordura_poli_label", "g", 1],
  ["colesterol", "colesterol_label", "mg", 0], ["sodio", "sodio_label", "mg", 0], ["potassio", "potassio_label", "mg", 0],
  ["fibra", "fibra", "g", 0], ["acucar", "acucar", "g", 0], ["calcio", "calcio_label", "mg", 0], ["ferro", "ferro_label", "mg", 0],
  ["vitamina_a", "vitamina_a", "mcg", 0], ["vitamina_c", "vitamina_c", "mg", 0],
];

// Tabela completa, recolhida por padrão. "recuo" = 1 marca subitens de gordura.
export function TabelaNutrientes({ valores, t, fmt }) {
  const [aberta, setAberta] = useState(false);
  return (
    <div className="mb-4">
      <button type="button" onClick={() => setAberta(a => !a)} className="w-full flex items-center justify-center gap-1 text-xs font-semibold text-emerald-400 py-1.5">
        {t(aberta ? "menos_nutrientes" : "mais_nutrientes")}<ChevronDown size={14} className={`transition-transform ${aberta ? "rotate-180" : ""}`} />
      </button>
      {aberta && (
        <div className="bg-zinc-950 rounded-xl px-3 py-1 mt-1 divide-y divide-zinc-800/70">
          {LINHAS_NUTRIENTES.map(([k, rotulo, u, recuo]) => (
            <div key={k} className={`flex justify-between py-1.5 text-xs ${recuo ? "pl-3 text-zinc-400" : "text-zinc-300"}`}>
              <span>{t(rotulo)}</span><span className="text-zinc-200">{fmt(valores[k] || 0)} {u}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const CHAVE_FONTE = { IBGE: "fonte_ibge", TACO: "fonte_taco", USDA: "fonte_usda", CIQUAL: "fonte_ciqual", SUICA: "fonte_suica", comunidade: "fonte_comunidade", "Open Food Facts": "fonte_off", meus: "fonte_meus" };
const COR_FONTE = { IBGE: "text-sky-300 bg-sky-500/10", TACO: "text-sky-300 bg-sky-500/10", USDA: "text-sky-300 bg-sky-500/10", CIQUAL: "text-sky-300 bg-sky-500/10", SUICA: "text-sky-300 bg-sky-500/10", comunidade: "text-amber-300 bg-amber-500/10", meus: "text-emerald-300 bg-emerald-500/10" };

export function EtiquetaFonte({ fonte, t }) {
  if (!fonte || !CHAVE_FONTE[fonte]) return null;
  return <span className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${COR_FONTE[fonte] || "text-zinc-400 bg-zinc-800"}`}>{t(CHAVE_FONTE[fonte])}</span>;
}
