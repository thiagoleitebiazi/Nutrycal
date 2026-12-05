import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Medidas } from "@/lib/entidade";
import { usaImperial, formatarNumero } from "@/lib/units";

// Medidas corporais guardadas sempre em cm (ou %); em inglês exibimos em polegadas.
export const TIPOS_MEDIDA = [
  { id: "cintura", k: "medida_cintura" }, { id: "quadril", k: "medida_quadril" }, { id: "peito", k: "medida_peito" },
  { id: "braco", k: "medida_braco" }, { id: "coxa", k: "medida_coxa" }, { id: "pescoco", k: "medida_pescoco" },
  { id: "gordura", k: "medida_gordura", pct: true },
];

export default function MedidasCorporais() {
  const { t, lang } = useTranslation(); const { toast } = useToast();
  const imperial = usaImperial(lang);
  const [tipo, setTipo] = useState("cintura");
  const [registros, setRegistros] = useState([]);
  const [novo, setNovo] = useState(""); const [aberto, setAberto] = useState(false);
  const info = TIPOS_MEDIDA.find(x => x.id === tipo);
  const unidade = info.pct ? "%" : imperial ? "in" : "cm";
  const exibir = v => info.pct ? v : imperial ? Math.round((v / 2.54) * 10) / 10 : v;
  const carregar = () => Medidas.filter({}, "data", 1000).then(setRegistros).catch(() => {});
  useEffect(() => { carregar(); }, []);
  const doTipo = registros.filter(r => r.tipo === tipo);
  const dados = doTipo.map(r => ({ data: moment(r.data).format("DD/MM"), valor: exibir(r.valor) }));
  const ultimo = doTipo[doTipo.length - 1]; const primeiro = doTipo[0];

  const salvar = async () => {
    const v = Number(String(novo).replace(",", "."));
    if (!(v > 0)) return;
    const valorCm = info.pct ? v : imperial ? Math.round(v * 2.54 * 10) / 10 : v;
    try { await Medidas.create({ data: moment().format("YYYY-MM-DD"), tipo, valor: valorCm }); setNovo(""); setAberto(false); carregar(); toast({ title: t("medida_salva") }); }
    catch { toast({ title: t("erro_salvar") }); }
  };
  const remover = async id => { if (!window.confirm(t("confirmar_remover"))) return; try { await Medidas.delete(id); carregar(); } catch { toast({ title: t("erro_remover") }); } };

  return (
    <div className="px-4">
      <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2">
        {TIPOS_MEDIDA.map(x => <button key={x.id} onClick={() => setTipo(x.id)} className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${tipo === x.id ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-900 text-zinc-400"}`}>{t(x.k)}</button>)}
      </div>
      <div className="flex items-end justify-between mb-2">
        <div>
          <div className="text-3xl font-extrabold text-zinc-50">{ultimo ? `${formatarNumero(exibir(ultimo.valor), lang)} ${unidade}` : "—"}</div>
          {ultimo && primeiro && ultimo.id !== primeiro.id && <div className="text-xs text-zinc-400">{(exibir(ultimo.valor) - exibir(primeiro.valor) > 0 ? "+" : "") + formatarNumero(exibir(ultimo.valor) - exibir(primeiro.valor), lang)} {unidade} {t("desde_o_inicio")}</div>}
        </div>
        <button onClick={() => setAberto(true)} aria-label={t("adicionar_medida")} className="w-9 h-9 rounded-full bg-zinc-900 flex items-center justify-center text-emerald-400"><Plus size={20} /></button>
      </div>
      {dados.length > 1 && (
        <ResponsiveContainer width="100%" height={150}>
          <LineChart data={dados}><XAxis dataKey="data" tick={{ fontSize: 10, fill: "#a1a1aa" }} axisLine={false} tickLine={false} /><YAxis domain={["auto", "auto"]} tick={{ fontSize: 10, fill: "#a1a1aa" }} axisLine={false} tickLine={false} width={34} tickFormatter={v => formatarNumero(v, lang)} /><Line type="monotone" dataKey="valor" stroke="#06b6d4" strokeWidth={2} dot={{ r: 3, fill: "#06b6d4" }} /></LineChart>
        </ResponsiveContainer>
      )}
      <div className="mt-3 space-y-1">
        {doTipo.length === 0 ? <p className="text-sm text-zinc-500 text-center py-6">{t("medidas_vazio")}</p> : [...doTipo].reverse().map(r => (
          <div key={r.id} className="flex items-center justify-between py-2.5 border-b border-zinc-800 text-sm">
            <span className="text-zinc-400">{moment(r.data).format("DD/MM/YYYY")}</span>
            <span className="flex items-center"><span className="font-medium text-zinc-100">{formatarNumero(exibir(r.valor), lang)} {unidade}</span><button onClick={() => remover(r.id)} aria-label={t("remover_registro")} className="ml-3 text-zinc-600 hover:text-red-400"><Trash2 size={16} /></button></span>
          </div>
        ))}
      </div>
      {Medidas.estaNoAparelho() && <p className="text-[11px] text-zinc-500 mt-3">{t("salvo_no_aparelho")}</p>}
      {aberto && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setAberto(false)}>
          <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg text-zinc-50 mb-4">{t(info.k)}</h3>
            <div className="flex gap-2 mb-4"><input autoFocus type="number" inputMode="decimal" value={novo} onChange={e => setNovo(e.target.value)} aria-label={t(info.k)} className="flex-1 bg-zinc-950 text-zinc-50 border border-zinc-800 rounded-xl px-4 py-3 outline-none focus:border-emerald-500" /><div className="bg-emerald-500/10 text-emerald-400 font-semibold px-4 py-3 rounded-xl">{unidade}</div></div>
            <button onClick={salvar} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("salvar")}</button>
          </div>
        </div>
      )}
    </div>
  );
}
