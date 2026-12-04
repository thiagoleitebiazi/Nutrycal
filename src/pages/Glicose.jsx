import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import moment from "moment";

const PERIODOS = [
  { value: "Jejum", key: "periodo_jejum" },
  { value: "Antes da refeição", key: "periodo_antes_refeicao" },
  { value: "Depois da refeição", key: "periodo_depois_refeicao" },
  { value: "Antes de dormir", key: "periodo_antes_dormir" },
];

export default function Glicose() {
  const navigate = useNavigate(); const { t } = useTranslation();
  const [registros, setRegistros] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [valor, setValor] = useState("");
  const [periodo, setPeriodo] = useState(PERIODOS[0].value);
  const carregar = () => base44.entities.RegistroGlicose.filter({}, "-data", 90).then(r => setRegistros(r.sort((a,b) => a.data > b.data ? 1 : -1))).catch(() => {});
  useEffect(() => { carregar(); }, []);
  const handleAdd = async () => { if (!valor) return; await base44.entities.RegistroGlicose.create({ data: moment().format("YYYY-MM-DD"), valor: Number(valor), periodo }); setValor(""); setShowAdd(false); carregar(); };
  const remover = async (id) => { if (!window.confirm(t("confirmar_remover"))) return; try { await base44.entities.RegistroGlicose.delete(id); carregar(); } catch {} };
  const chartData = registros.slice(-14).map(r => ({ data: moment(r.data).format("DD/MM"), valor: r.valor }));
  const periodoLabel = valor => t(PERIODOS.find(p => p.value === valor)?.key || "periodo_jejum");
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("glicose")}</h1><button onClick={() => setShowAdd(true)} className="text-emerald-600"><Plus size={22}/></button></div>
      <div className="flex-1 px-4 py-4">
        {chartData.length > 0 ? (<ResponsiveContainer width="100%" height={160}><LineChart data={chartData}><XAxis dataKey="data" tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><YAxis domain={['auto','auto']} tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><Line type="monotone" dataKey="valor" stroke="#059669" strokeWidth={2} dot={{ fill: "#059669", r: 4 }}/></LineChart></ResponsiveContainer>) : <div className="h-32 flex items-center justify-center text-zinc-500 text-sm">{t("sem_registros_ainda")}</div>}
        <h2 className="font-bold text-zinc-50 mt-4 mb-2">{t("registros")}</h2>
        {registros.length === 0 ? <p className="text-sm text-zinc-500 text-center py-4">{t("glicose_nenhum")}</p> : (
          <div className="space-y-1">{[...registros].reverse().map(r => (<div key={r.id} className="flex items-center justify-between py-3 border-b border-zinc-800 text-sm"><span className="text-zinc-400">{moment(r.data).format("DD/MM")} · {periodoLabel(r.periodo)}</span><span className="flex items-center"><span className="font-medium text-zinc-50">{r.valor} mg/dL</span><button onClick={() => remover(r.id)} className="ml-3 text-zinc-600 hover:text-red-400" aria-label={t("remover_registro")}><Trash2 size={16}/></button></span></div>))}</div>
        )}
        <p className="text-xs text-zinc-500 mt-4">{t("glicose_disclaimer")}</p>
      </div>
      {showAdd && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowAdd(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}><h3 className="font-bold text-lg mb-4">{t("glicose_registrar")}</h3><div className="flex gap-3 mb-4"><input type="number" placeholder={t("glicose_valor")} value={valor} onChange={e => setValor(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3"/><div className="bg-emerald-500/10 text-emerald-600 font-semibold px-4 py-3 rounded-lg">mg/dL</div></div><select value={periodo} onChange={e => setPeriodo(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 mb-4">{PERIODOS.map(p => <option key={p.value} value={p.value}>{t(p.key)}</option>)}</select><button onClick={handleAdd} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("salvar")}</button></div></div>)}
    </div>
  );
}
