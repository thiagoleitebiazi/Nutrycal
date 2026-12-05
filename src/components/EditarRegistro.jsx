import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { baseDoRegistro, unidadesDisponiveis, unidadePadrao, quantidadePadrao, calcular, descreverPorcao } from "@/lib/porcoes";
import { atualizarAlimento } from "@/lib/registros";
import { formatarNumero } from "@/lib/units";
import { REFEICOES } from "@/components/AdicionarAlimento";

// Editar um alimento já registrado: quantidade, unidade e refeição; ou remover.
export default function EditarRegistro({ registro, onClose, onAlterado }) {
  const { t, lang } = useTranslation();
  const { toast } = useToast();
  const fmt = v => formatarNumero(v, lang, 1);
  const base = baseDoRegistro(registro);
  const unidadeInicial = unidadesDisponiveis(base).includes(registro.unidade) ? registro.unidade : unidadePadrao(base);
  // Com base gravada (ou porções gravadas) a quantidade registrada é a referência;
  // registros antigos, sem isso, valem "1 porção" do que foi registrado.
  const qtdInicial = Number(registro.quantidade) > 0 && (registro.base || registro.unidade === "porcao") ? registro.quantidade : quantidadePadrao(base, unidadeInicial);
  const [unidade, setUnidade] = useState(unidadeInicial);
  const [quantidade, setQuantidade] = useState(String(qtdInicial));
  const [refeicao, setRefeicao] = useState(registro.refeicao);
  const [ocupado, setOcupado] = useState(false);
  const valores = calcular(base, unidade, quantidade);

  const salvar = async () => {
    if (!(Number(quantidade) > 0)) return;
    setOcupado(true);
    try {
      await atualizarAlimento(registro.id, { refeicao, ...valores, quantidade: Number(quantidade), unidade, base });
      toast({ title: t("registro_atualizado") }); onAlterado?.(); onClose();
    } catch { toast({ title: t("erro_salvar") }); } finally { setOcupado(false); }
  };
  const remover = async () => {
    setOcupado(true);
    try { await base44.entities.DiarioAlimentar.delete(registro.id); toast({ title: t("registro_removido") }); onAlterado?.(); onClose(); }
    catch { toast({ title: t("erro_remover") }); } finally { setOcupado(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5" onClick={e => e.stopPropagation()}>
        <h3 className="font-bold text-lg text-zinc-50 mb-3">{registro.alimento}</h3>
        <div className="grid grid-cols-4 gap-1.5 mb-4">
          {REFEICOES.map(r => <button key={r.value} onClick={() => setRefeicao(r.value)} className={`py-2 rounded-xl text-[11px] font-semibold ${refeicao === r.value ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/50" : "bg-zinc-950 text-zinc-400 border border-zinc-800"}`}>{t(r.key)}</button>)}
        </div>
        <div className="flex gap-2 mb-2">
          <input type="number" inputMode="decimal" min="0" step={unidade === "g" ? "1" : "0.5"} value={quantidade} onChange={e => setQuantidade(e.target.value)} aria-label={t("diario_quantidade")} className="flex-1 bg-zinc-950 text-zinc-50 border border-zinc-800 rounded-xl px-4 py-3 text-lg font-bold outline-none focus:border-emerald-500" />
          <div className="flex rounded-xl overflow-hidden border border-zinc-800">
            {unidadesDisponiveis(base).map(u => <button key={u} onClick={() => { setUnidade(u); setQuantidade(String(quantidadePadrao(base, u))); }} className={`px-3 text-sm font-semibold ${unidade === u ? "bg-emerald-600 text-white" : "bg-zinc-950 text-zinc-400"}`}>{u === "g" ? "g" : t("porcao_singular")}</button>)}
          </div>
        </div>
        <p className="text-xs text-zinc-500 mb-4 min-h-[1rem]">{unidade !== "g" ? descreverPorcao(t, base, unidade, quantidade, fmt) : ""}</p>
        <div className="grid grid-cols-4 gap-2 text-center mb-5">
          {[["calorias", valores.calorias, ""], ["proteinas", valores.proteinas, "g"], ["carboidratos", valores.carboidratos, "g"], ["gorduras", valores.gorduras, "g"]].map(([k, v, u]) => <div key={k} className="bg-zinc-950 rounded-xl py-2"><div className="font-bold text-zinc-50 text-sm">{fmt(v)}{u}</div><div className="text-[10px] text-zinc-500">{t(k)}</div></div>)}
        </div>
        <button onClick={salvar} disabled={ocupado || !(Number(quantidade) > 0)} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50">{t("salvar_alteracoes")}</button>
        <button onClick={remover} disabled={ocupado} className="w-full text-red-400 font-semibold py-3 mt-1 text-sm disabled:opacity-50">{t("remover_registro")}</button>
      </div>
    </div>
  );
}
