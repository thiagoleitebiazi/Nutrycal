import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Share2, FileText, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, ReferenceLine } from "recharts";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { usaImperial, kgParaLb, lbParaKg, unidadePeso } from "@/lib/units";
import { formatoDiaSemanaMesAno } from "@/lib/dateFormats";
export default function Progresso() {
  const [pesos, setPesos] = useState([]); const [profile, setProfile] = useState(null); const [periodo, setPeriodo] = useState(7); const [showAddPeso, setShowAddPeso] = useState(false); const [novoPeso, setNovoPeso] = useState("");
  const { t, lang } = useTranslation(); const navigate = useNavigate();
  const imperial = usaImperial(lang); const unidade = unidadePeso(lang);
  const exibirPeso = kg => imperial ? kgParaLb(kg) : kg;
  const PERIODOS = [
    { dias: 7, label: t("periodo_1_semana") },
    { dias: 30, label: t("periodo_1_mes") },
    { dias: 90, label: t("periodo_3_meses") },
    { dias: 180, label: t("periodo_6_meses") },
  ];
  useEffect(() => {
    base44.entities.RegistroPeso.filter({}).then(r => setPesos(r.sort((a,b) => a.data > b.data ? 1 : -1))).catch(() => {});
    base44.entities.UserProfile.filter({}).then(r => r.length > 0 && setProfile(r[0])).catch(() => {});
  }, []);
  const desde = moment().subtract(periodo, "days"); const filtrados = pesos.filter(p => moment(p.data) >= desde); const chartData = filtrados.map(p => ({ data: moment(p.data).format("DD/MM"), peso: exibirPeso(p.peso) }));
  const handleAddPeso = async () => { if (!novoPeso) return; const kg = imperial ? lbParaKg(novoPeso) : Number(novoPeso); await base44.entities.RegistroPeso.create({ data: moment().format("YYYY-MM-DD"), peso: kg }); setNovoPeso(""); setShowAddPeso(false); const r = await base44.entities.RegistroPeso.filter({}); setPesos(r.sort((a,b) => a.data > b.data ? 1 : -1)); };
  const metaPeso = exibirPeso(profile?.peso_meta || 65);
  return (
    <div className="pb-4">
      <div className="flex items-center justify-between px-4 pt-4 pb-2"><div className="text-lg font-bold text-zinc-50">{t("progresso_title")}</div><div className="flex gap-3 text-zinc-400"><FileText size={20}/><button onClick={() => setShowAddPeso(true)}><Plus size={20}/></button></div></div>
      <div className="flex items-center justify-between px-4 mb-2"><div className="flex items-center gap-2 border-b-2 border-emerald-600 pb-1"><span className="text-sm text-emerald-600 font-medium">{t("peso")}</span></div><select value={periodo} onChange={e => setPeriodo(Number(e.target.value))} className="text-sm text-emerald-600 font-medium border-none outline-none bg-transparent">{PERIODOS.map(p => <option key={p.dias} value={p.dias}>{p.label}</option>)}</select></div>
      <div className="px-4 mb-4">{chartData.length > 0 ? (<ResponsiveContainer width="100%" height={180}><LineChart data={chartData}><XAxis dataKey="data" tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><YAxis domain={['auto','auto']} tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><ReferenceLine y={metaPeso} stroke="#22c55e" strokeDasharray="4 4"/><Line type="monotone" dataKey="peso" stroke="#22c55e" strokeWidth={2} dot={{ fill: "#22c55e", r: 4 }}/></LineChart></ResponsiveContainer>) : <div className="h-40 flex items-center justify-center text-zinc-500 text-sm">{t("nenhum_registro")}</div>}</div>
      <div className="px-4"><div className="flex items-center justify-between mb-3"><span className="font-bold text-zinc-50">{t("registros")}</span><Share2 size={18} className="text-zinc-400"/></div>{pesos.length === 0 ? <div className="text-zinc-500 text-sm py-4 text-center">{t("nenhum_peso")}</div> : (<div className="space-y-1">{[...pesos].reverse().map(p => (<div key={p.id} className="flex items-center justify-between py-3 border-b border-zinc-800"><span className="text-sm text-zinc-400">{moment(p.data).format(formatoDiaSemanaMesAno(lang))}</span><span className="font-medium">{exibirPeso(p.peso)} {unidade}</span></div>))}</div>)}</div>
      {profile && !profile.premium && <button onClick={() => navigate("/premium")} className="block w-full mx-4 mt-4 bg-emerald-600 rounded-xl flex items-center flex-wrap justify-between gap-x-2 gap-y-1 px-4 py-3" style={{ width: "calc(100% - 2rem)" }}><div className="flex items-center gap-2"><Sparkles size={16} className="text-cyan-300"/><span className="text-white text-xs font-medium">{t("macros_personalizado")}</span></div><span className="text-white text-xs font-bold">{t("disponivel_premium")} &rsaquo;</span></button>}
      {showAddPeso && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowAddPeso(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}><h3 className="font-bold text-lg mb-4">{t("adicionar_peso")}</h3><div className="flex gap-3 mb-4"><input type="number" placeholder={`${t("peso")} (${unidade})`} value={novoPeso} onChange={e => setNovoPeso(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3"/><div className="bg-emerald-500/10 text-emerald-600 font-semibold px-4 py-3 rounded-lg">{unidade}</div></div><button onClick={handleAddPeso} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("salvar")}</button></div></div>)}
    </div>
  );
}
