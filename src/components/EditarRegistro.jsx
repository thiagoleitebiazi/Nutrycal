import { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { baseDoRegistro, unidadesDisponiveis, unidadePadrao, quantidadePadrao, calcular } from "@/lib/porcoes";
import { SeletorPorcao, ResumoMacros, TabelaNutrientes } from "@/components/PorcaoAlimento";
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
      <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5 max-h-[88vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="font-bold text-lg text-zinc-50 mb-3">{registro.alimento}</h3>
        <div className="grid grid-cols-4 gap-1.5 mb-4">
          {REFEICOES.map(r => <button key={r.value} onClick={() => setRefeicao(r.value)} className={`py-2 rounded-xl text-[11px] font-semibold ${refeicao === r.value ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/50" : "bg-zinc-950 text-zinc-400 border border-zinc-800"}`}>{t(r.key)}</button>)}
        </div>
        <SeletorPorcao base={base} unidade={unidade} quantidade={quantidade} onUnidade={setUnidade} onQuantidade={setQuantidade} t={t} fmt={fmt} />
        <ResumoMacros valores={valores} t={t} fmt={fmt} />
        <TabelaNutrientes valores={valores} t={t} fmt={fmt} />
        <button onClick={salvar} disabled={ocupado || !(Number(quantidade) > 0)} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50">{t("salvar_alteracoes")}</button>
        <button onClick={remover} disabled={ocupado} className="w-full text-red-400 font-semibold py-3 mt-1 text-sm disabled:opacity-50">{t("remover_registro")}</button>
      </div>
    </div>
  );
}
