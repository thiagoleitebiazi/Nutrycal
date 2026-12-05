import { useMemo, useState } from "react";
import { Search, ChevronLeft, Plus } from "lucide-react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { buscarExercicios, caloriasExercicio } from "@/lib/exercicios";
import { criarExercicio } from "@/lib/registros";

const campo = "bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-800 rounded-xl px-4 py-3 outline-none focus:border-emerald-500";

// Exercício: busca numa lista de atividades com cálculo de calorias pelo peso
// e pelo tempo (METs), musculação com séries/repetições/carga, ou exercício próprio.
export default function AdicionarExercicio({ data, pesoKg, onClose, onSalvo }) {
  const { t, lang } = useTranslation();
  const { toast } = useToast();
  const [query, setQuery] = useState("");
  const [escolhido, setEscolhido] = useState(null);
  const [proprio, setProprio] = useState(false);
  const [form, setForm] = useState({ nome: "", tipo: "Cardio", minutos: "30", calorias: "", series: "", repeticoes: "", carga: "" });
  const [caloriasEditadas, setCaloriasEditadas] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const lista = useMemo(() => buscarExercicios(query, lang), [query, lang]);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const caloriasCalc = escolhido ? caloriasExercicio(escolhido.met, pesoKg, form.minutos) : null;
  const calorias = caloriasEditadas || !escolhido ? form.calorias : String(caloriasCalc);
  const musculacao = (escolhido?.tipo || form.tipo) === "Fortalecimento";

  const escolher = ex => { setEscolhido(ex); setProprio(false); setForm(f => ({ ...f, nome: ex.nome, tipo: ex.tipo })); setCaloriasEditadas(false); };
  const voltar = () => { setEscolhido(null); setProprio(false); };

  const salvar = async () => {
    const nome = (form.nome || "").trim();
    if (!nome || !(Number(calorias) >= 0) || calorias === "") return;
    setSalvando(true);
    try {
      await criarExercicio({
        data, nome, tipo: escolhido?.tipo || form.tipo,
        duracao_minutos: Number(form.minutos) || 0, calorias_queimadas: Math.round(Number(calorias)),
        series: musculacao && form.series ? Number(form.series) : null,
        repeticoes: musculacao && form.repeticoes ? Number(form.repeticoes) : null,
        carga_kg: musculacao && form.carga ? Number(form.carga) : null,
      });
      toast({ title: t("exercicio_adicionado") }); onSalvo?.(); onClose();
    } catch { toast({ title: t("erro_salvar") }); } finally { setSalvando(false); }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5 max-h-[88vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {escolhido || proprio ? (<>
          <button onClick={voltar} className="flex items-center gap-1 text-sm text-zinc-400 mb-3"><ChevronLeft size={16} />{t("diario_voltar")}</button>
          {proprio ? (<>
            <h3 className="font-bold text-lg text-zinc-50 mb-3">{t("exercicio_proprio")}</h3>
            <input placeholder={t("nome_exercicio")} value={form.nome} onChange={e => set("nome", e.target.value)} className={`${campo} mb-3`} />
            <div className="grid grid-cols-2 gap-2 mb-3">{[["Cardio", "tipo_cardio"], ["Fortalecimento", "tipo_fortalecimento"]].map(([v, k]) => <button key={v} onClick={() => set("tipo", v)} className={`py-2.5 rounded-xl text-sm font-semibold ${form.tipo === v ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/50" : "bg-zinc-950 text-zinc-400 border border-zinc-800"}`}>{t(k)}</button>)}</div>
          </>) : <h3 className="font-bold text-lg text-zinc-50 mb-3">{escolhido.nome}</h3>}
          <div className="grid grid-cols-2 gap-2 mb-3">
            <label className="text-xs text-zinc-400">{t("duracao_min")}<input type="number" inputMode="numeric" value={form.minutos} onChange={e => set("minutos", e.target.value)} className={`${campo} mt-1`} /></label>
            <label className="text-xs text-zinc-400">{t("calorias_queimadas")}<input type="number" inputMode="numeric" value={calorias} onChange={e => { setCaloriasEditadas(true); set("calorias", e.target.value); }} className={`${campo} mt-1`} /></label>
          </div>
          {escolhido && !caloriasEditadas && <p className="text-xs text-zinc-500 mb-3">{t("exercicio_calculo_auto")}</p>}
          {musculacao && (
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[["series", "series"], ["repeticoes", "repeticoes"], ["carga", "carga_kg_label"]].map(([k, rot]) => <label key={k} className="text-xs text-zinc-400">{t(rot)}<input type="number" inputMode="decimal" value={form[k]} onChange={e => set(k, e.target.value)} className={`${campo} mt-1 px-3`} /></label>)}
            </div>
          )}
          <button onClick={salvar} disabled={salvando || !(form.nome || "").trim() || calorias === ""} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50 mt-1">{t("adicionar")}</button>
        </>) : (<>
          <h3 className="font-bold text-lg text-zinc-50 mb-3">{t("adicionar_exercicio_titulo")}</h3>
          <div className="relative mb-3"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" /><input autoFocus placeholder={t("buscar_exercicio")} value={query} onChange={e => setQuery(e.target.value)} className={`${campo} pl-10`} /></div>
          <button onClick={() => { setProprio(true); setForm(f => ({ ...f, nome: query })); }} className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-semibold text-zinc-200 mb-3"><Plus size={16} className="text-emerald-400" />{t("exercicio_proprio")}</button>
          <div className="space-y-0.5">
            {lista.map(ex => (
              <button key={ex.id} onClick={() => escolher(ex)} className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-zinc-800 flex items-center justify-between gap-3">
                <span className="text-sm text-zinc-100">{ex.nome}</span>
                <span className="text-xs text-zinc-500 flex-shrink-0">~{caloriasExercicio(ex.met, pesoKg, 30)} kcal/30 min</span>
              </button>
            ))}
          </div>
        </>)}
      </div>
    </div>
  );
}
