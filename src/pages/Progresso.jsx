import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, Trash2 } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import PlusBanner from "@/components/PlusBanner";
import MedidasCorporais from "@/components/MedidasCorporais";
import FotosEvolucao from "@/components/FotosEvolucao";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, ReferenceLine } from "recharts";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { usaImperial, kgParaLb, lbParaKg, unidadePeso, formatarNumero } from "@/lib/units";
import { formatoDiaSemanaMesAno } from "@/lib/dateFormats";
export default function Progresso() {
  const [pesos, setPesos] = useState([]); const [profile, setProfile] = useState(null); const [periodo, setPeriodo] = useState(7); const [showAddPeso, setShowAddPeso] = useState(false); const [novoPeso, setNovoPeso] = useState(""); const [aba, setAba] = useState("peso");
  const { t, lang } = useTranslation(); const navigate = useNavigate(); const location = useLocation();
  useEffect(() => {
    if (location.state?.abrir !== "peso") return;
    setAba("peso"); setShowAddPeso(true);
    navigate(location.pathname, { replace: true, state: {} });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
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
  const remover = async (id) => { if (!window.confirm(t("confirmar_remover"))) return; try { await base44.entities.RegistroPeso.delete(id); setPesos(ps => ps.filter(p => p.id !== id)); } catch {} };
  return (
    <div className="pb-4">
      <div className="flex items-center justify-between px-4 pt-4 pb-2"><div className="text-lg font-bold text-zinc-50">{t("progresso_title")}</div>{aba === "peso" && <button onClick={() => setShowAddPeso(true)} aria-label={t("adicionar_peso")} className="w-9 h-9 rounded-full bg-zinc-900 flex items-center justify-center text-emerald-400"><Plus size={20}/></button>}</div>
      <div className="flex gap-1.5 px-4 mb-3">{[["peso", "peso"], ["medidas", "aba_medidas"], ["fotos", "aba_fotos"]].map(([id, k]) => <button key={id} onClick={() => setAba(id)} className={`px-4 py-1.5 rounded-full text-sm font-semibold ${aba === id ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-900 text-zinc-400"}`}>{t(k)}</button>)}</div>
      {aba === "medidas" && <MedidasCorporais />}
      {aba === "fotos" && <FotosEvolucao pesoAtual={pesos[pesos.length - 1]?.peso || profile?.peso_atual} />}
      {aba === "peso" && (<>
      <div className="flex items-center justify-end px-4 mb-2"><select value={periodo} onChange={e => setPeriodo(Number(e.target.value))} className="text-sm text-emerald-500 font-medium border-none outline-none bg-transparent">{PERIODOS.map(p => <option key={p.dias} value={p.dias}>{p.label}</option>)}</select></div>
      <div className="px-4 mb-4">{chartData.length > 0 ? (<ResponsiveContainer width="100%" height={180}><LineChart data={chartData}><XAxis dataKey="data" tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><YAxis domain={['auto','auto']} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} width={36} tickFormatter={v => formatarNumero(v, lang)}/><ReferenceLine y={metaPeso} stroke="#22c55e" strokeDasharray="4 4"/><Line type="monotone" dataKey="peso" stroke="#22c55e" strokeWidth={2} dot={{ fill: "#22c55e", r: 4 }}/></LineChart></ResponsiveContainer>) : <div className="h-40 flex items-center justify-center text-zinc-500 text-sm">{t("nenhum_registro")}</div>}</div>
      <div className="px-4"><div className="flex items-center justify-between mb-3"><span className="font-bold text-zinc-50">{t("registros")}</span></div>{pesos.length === 0 ? <div className="text-zinc-500 text-sm py-4 text-center">{t("nenhum_peso")}</div> : (<div className="space-y-1">{[...pesos].reverse().map(p => (<div key={p.id} className="flex items-center justify-between py-3 border-b border-zinc-800"><span className="text-sm text-zinc-400">{moment(p.data).format(formatoDiaSemanaMesAno(lang))}</span><span className="flex items-center"><span className="font-medium">{formatarNumero(exibirPeso(p.peso), lang)} {unidade}</span><button onClick={() => remover(p.id)} className="ml-3 text-zinc-600 hover:text-red-400" aria-label={t("remover_registro")}><Trash2 size={16}/></button></span></div>))}</div>)}</div>
      </>)}
      {profile && !profile.premium && <div className="mx-4 mt-4"><PlusBanner /></div>}
      {showAddPeso && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowAddPeso(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}><h3 className="font-bold text-lg mb-4">{t("adicionar_peso")}</h3><div className="flex gap-3 mb-4"><input type="number" placeholder={`${t("peso")} (${unidade})`} value={novoPeso} onChange={e => setNovoPeso(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3"/><div className="bg-emerald-500/10 text-emerald-600 font-semibold px-4 py-3 rounded-lg">{unidade}</div></div><button onClick={handleAddPeso} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("salvar")}</button></div></div>)}
    </div>
  );
}
