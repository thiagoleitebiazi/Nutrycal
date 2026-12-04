import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Bell, Plus, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from "recharts";
import moment from "moment";
import Logo from "@/components/Logo";
import { usaImperial, kgParaLb } from "@/lib/units";
const SLIDES_ALL = [{ key: "calorias" }, { key: "macros" }, { key: "baixos_carbs" }, { key: "coracao" }];
const SLIDES_PREMIUM = [{ key: "calorias" }, { key: "macros" }];
export default function Painel() {
  const [user, setUser] = useState(null); const [profile, setProfile] = useState(null); const [pesos, setPesos] = useState([]); const [exercicios, setExercicios] = useState([]); const [slide, setSlide] = useState(0); const [diario, setDiario] = useState([]);
  const today = moment().format("YYYY-MM-DD"); const navigate = useNavigate(); const { t, lang } = useTranslation();
  const imperial = usaImperial(lang);
  const isPremium = !!profile?.premium;
  const SLIDES_DATA = isPremium ? SLIDES_PREMIUM : SLIDES_ALL;
  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    base44.entities.UserProfile.filter({}).then(r => r.length > 0 && setProfile(r[0])).catch(() => {});
    base44.entities.RegistroPeso.filter({}).then(r => setPesos(r.sort((a,b) => a.data > b.data ? 1 : -1))).catch(() => {});
    base44.entities.DiarioAlimentar.filter({ data: today }).then(setDiario).catch(() => {});
    base44.entities.RegistroExercicio.filter({ data: today }).then(setExercicios).catch(() => {});
  }, []);
  const metaCal = profile?.calorias_meta || 2350; const totalCal = diario.reduce((s, r) => s + (r.calorias || 0), 0); const exCal = exercicios.reduce((s, e) => s + (e.calorias_queimadas || 0), 0); const restantes = metaCal - totalCal + exCal;
  const exibirPeso = kg => imperial ? kgParaLb(kg) : kg;
  const pesoData = pesos.length > 0 ? pesos.slice(-7).map(p => ({ data: moment(p.data).format("DD/MM"), peso: exibirPeso(p.peso) })) : [{ data: t("hoje"), peso: exibirPeso(profile?.peso_atual || 50) }];
  const metaProt = profile?.proteinas_meta || 118, metaCarb = profile?.carboidratos_meta || 294, metaGord = profile?.gorduras_meta || 78;
  const totalProt = diario.reduce((s,r) => s+(r.proteinas||0),0), totalCarb = diario.reduce((s,r) => s+(r.carboidratos||0),0), totalGord = diario.reduce((s,r) => s+(r.gorduras||0),0);
  const progressPct = Math.min(100, Math.round((totalCal / metaCal) * 100));
  const renderSlide = () => {
    switch(Math.min(slide, SLIDES_DATA.length - 1)) {
      case 0: return (<div className="bg-zinc-900 rounded-2xl p-4 shadow-sm"><div className="text-sm font-bold text-zinc-50 mb-0.5">{t("calorias")}</div><div className="text-xs text-zinc-400 mb-3">{t("restantes_formula")}</div><div className="flex items-center gap-6"><div className="relative w-24 h-24 flex-shrink-0"><svg className="w-24 h-24 -rotate-90" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" fill="none" stroke="#3f3f46" strokeWidth="6"/><circle cx="40" cy="40" r="34" fill="none" stroke="#059669" strokeWidth="6" strokeDasharray={`${progressPct * 2.136} 213.6`} strokeLinecap="round"/></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-xl font-bold text-zinc-50">{restantes.toLocaleString()}</span><span className="text-xs text-zinc-400">{t("restantes")}</span></div></div><div className="space-y-2 text-sm"><div className="flex items-center gap-2"><span className="text-emerald-600">🎯</span><div><div className="text-xs text-zinc-400">{t("meta_base")}</div><div className="font-bold">{metaCal.toLocaleString()}</div></div></div><div className="flex items-center gap-2"><span>🍽️</span><div><div className="text-xs text-zinc-400">{t("alimentos")}</div><div className="font-bold">{totalCal}</div></div></div><div className="flex items-center gap-2"><span className="text-orange-500">🔥</span><div><div className="text-xs text-zinc-400">{t("exercicio")}</div><div className="font-bold">{exCal}</div></div></div></div></div></div>);
      case 1: return (<div className="bg-zinc-900 rounded-2xl p-4 shadow-sm"><div className="text-sm font-bold text-zinc-50 mb-3">{t("macros")}</div><div className="flex justify-around">{[{l:t("carboidratos"),v:totalCarb,m:metaCarb,c:"#22c55e"},{l:t("gorduras"),v:totalGord,m:metaGord,c:"#a855f7"},{l:t("proteinas"),v:totalProt,m:metaProt,c:"#f59e0b"}].map(mac => (<div key={mac.l} className="flex flex-col items-center gap-1"><div className="relative w-16 h-16"><svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="none" stroke="#3f3f46" strokeWidth="5"/><circle cx="32" cy="32" r="26" fill="none" stroke={mac.c} strokeWidth="5" strokeDasharray={`${Math.min(100,(mac.v/mac.m)*100)*1.633} 163.3`} strokeLinecap="round"/></svg><div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-xs font-bold">{mac.v}g</span></div></div><span className="text-xs text-zinc-400 text-center">{mac.l}</span><span className="text-xs text-zinc-500">{t("meta")} {mac.m}g</span></div>))}</div></div>);
      case 2: return (<div className="bg-zinc-900 rounded-2xl p-4 shadow-sm"><div className="text-sm font-bold text-zinc-50 mb-3">{t("baixos_carbs")}</div><div className="flex items-center justify-center h-20 relative"><div className="absolute inset-0 flex items-center justify-center blur-sm opacity-40"><div className="text-4xl">🥗</div></div><button onClick={() => navigate("/premium")} className="bg-yellow-400 text-zinc-900 font-bold px-6 py-2 rounded-full z-10">{t("seja_premium")}</button></div></div>);
      case 3: return (<div className="bg-zinc-900 rounded-2xl p-4 shadow-sm"><div className="text-sm font-bold text-zinc-50 mb-3">{t("coracao_saudavel")}</div><div className="flex items-center justify-center h-20 relative"><div className="absolute inset-0 flex items-center justify-center blur-sm opacity-40"><div className="text-4xl">❤️</div></div><button onClick={() => navigate("/premium")} className="bg-yellow-400 text-zinc-900 font-bold px-6 py-2 rounded-full z-10">{t("seja_premium")}</button></div></div>);
    }
  };
  return (
    <div className="px-4 pt-4 pb-4">
      <div className="flex items-center justify-between mb-4"><div className="w-10 h-10 bg-emerald-500/15 rounded-full flex items-center justify-center"><span className="text-emerald-600 font-bold">{(profile?.nome || user?.full_name || "U")[0]}</span></div><div className="text-center flex flex-col items-center"><div className="flex items-center gap-1.5"><Logo size={18} /><div className="text-emerald-700 font-bold text-lg">NutryCal</div></div>{isPremium ? <span className="bg-yellow-500/20 text-yellow-400 text-xs font-bold px-4 py-1 rounded-full">Premium</span> : <button onClick={() => navigate("/premium")} className="bg-yellow-400 text-zinc-900 text-xs font-bold px-4 py-1 rounded-full">{t("iniciar_teste_gratuito")}</button>}</div><button className="w-10 h-10 flex items-center justify-center text-zinc-400"><Bell size={22}/></button></div>
      <div className="flex items-center justify-between mb-3"><h2 className="text-2xl font-bold text-zinc-50">{t("hoje")}</h2><button onClick={() => navigate("/diario")} className="text-emerald-600 font-medium text-sm border border-emerald-500 rounded px-2 py-0.5">{t("editar")}</button></div>
      {renderSlide()}
      <div className="flex justify-center gap-2 my-3">{SLIDES_DATA.map((_,i) => <button key={i} onClick={() => setSlide(i)} className={`w-2 h-2 rounded-full transition-all ${i===slide?"bg-emerald-600 w-4":"bg-zinc-700"}`}/>)}</div>
      {!isPremium && <div className="bg-zinc-800 rounded-lg px-4 py-2 text-center text-sm text-zinc-400 mb-4">{t("adeus_anuncios")} <button onClick={() => navigate("/premium")} className="text-emerald-600 font-semibold">{t("seja_premium")}</button></div>}
      <div className="grid grid-cols-2 gap-3 mb-4"><div className="bg-zinc-900 rounded-2xl p-4 shadow-sm"><div className="text-sm font-bold text-zinc-50 mb-2">{t("passos")}</div><div className="flex items-center gap-2 text-zinc-500 text-sm"><span>{t("conecte_passos")}</span><ChevronRight size={16}/></div></div><button onClick={() => navigate("/diario")} className="bg-zinc-900 rounded-2xl p-4 shadow-sm text-left"><div className="flex items-center justify-between mb-2"><span className="text-sm font-bold text-zinc-50">{t("exercicio")}</span><Plus size={18} className="text-zinc-400"/></div><div className="text-sm text-zinc-400 flex items-center gap-2"><span className="text-orange-500">🔥</span> {exCal} cal</div><div className="text-sm text-zinc-400 flex items-center gap-2"><span className="text-orange-400">⏱️</span> {exercicios.reduce((s,e)=>s+(e.duracao_minutos||0),0)} min</div></button></div>
      <div className="bg-zinc-900 rounded-2xl p-4 shadow-sm"><div className="flex items-center justify-between mb-3"><div><div className="font-bold text-zinc-50">{t("peso")}</div><div className="text-xs text-zinc-400">{t("ultimos_90_dias")}</div></div><button onClick={() => navigate("/progresso")}><Plus size={18} className="text-zinc-400"/></button></div><ResponsiveContainer width="100%" height={120}><LineChart data={pesoData}><XAxis dataKey="data" tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><YAxis domain={['auto','auto']} tick={{ fontSize: 10 }} axisLine={false} tickLine={false}/><Line type="monotone" dataKey="peso" stroke="#22c55e" strokeWidth={2} dot={{ fill: "#22c55e", r: 4 }} activeDot={{ r: 6 }}/></LineChart></ResponsiveContainer></div>
    </div>
  );
}
