import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { usaImperial, kgParaLb, unidadePeso, formatarNumero } from "@/lib/units";
import moment from "moment";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, ReferenceLine, Cell } from "recharts";

export default function RelatorioSemanal() {
  const navigate = useNavigate(); const { t, lang } = useTranslation();
  const imperial = usaImperial(lang); const unidade = unidadePeso(lang);
  const [profile, setProfile] = useState(null);
  const [diario, setDiario] = useState([]);
  const [exercicios, setExercicios] = useState([]);
  const [pesos, setPesos] = useState([]);
  useEffect(() => {
    const desde = moment().subtract(7, "days").format("YYYY-MM-DD");
    base44.entities.UserProfile.filter({}).then(r => r.length > 0 && setProfile(r[0])).catch(() => {});
    base44.entities.DiarioAlimentar.filter({}, "-data", 500).then(r => setDiario(r.filter(d => d.data >= desde))).catch(() => {});
    base44.entities.RegistroExercicio.filter({}, "-data", 200).then(r => setExercicios(r.filter(d => d.data >= desde))).catch(() => {});
    base44.entities.RegistroPeso.filter({}, "-data", 200).then(r => setPesos(r.sort((a,b) => a.data > b.data ? 1 : -1))).catch(() => {});
  }, []);
  const diasComRegistro = new Set(diario.map(d => d.data)).size;
  const totalCal = diario.reduce((s,r) => s+(r.calorias||0), 0);
  const totalProt = diario.reduce((s,r) => s+(r.proteinas||0), 0);
  const totalCarb = diario.reduce((s,r) => s+(r.carboidratos||0), 0);
  const totalGord = diario.reduce((s,r) => s+(r.gorduras||0), 0);
  const mediaCal = diasComRegistro > 0 ? Math.round(totalCal / diasComRegistro) : 0;
  const totalExCal = exercicios.reduce((s,e) => s+(e.calorias_queimadas||0), 0);
  const metaCal = profile?.calorias_meta || 2350;
  const porDia = Array.from({ length: 7 }, (_, i) => { const d = moment().subtract(6 - i, "days"); const ds = d.format("YYYY-MM-DD"); return { dia: d.format("dd"), kcal: diario.filter(r => r.data === ds).reduce((s, r) => s + (r.calorias || 0), 0) }; });
  const pesosNaSemana = pesos.filter(p => p.data >= moment().subtract(7,"days").format("YYYY-MM-DD"));
  const variacaoPesoKg = pesosNaSemana.length >= 2 ? (pesosNaSemana[pesosNaSemana.length-1].peso - pesosNaSemana[0].peso) : null;
  const variacaoPeso = variacaoPesoKg === null ? null : (imperial ? kgParaLb(variacaoPesoKg) : variacaoPesoKg);
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("relatorio_semanal")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4 space-y-3">
        <p className="text-sm text-zinc-400 mb-1">{t("relatorio_ultimos_7_dias")}</p>
        <div className="bg-zinc-900 rounded-xl p-4"><div className="text-sm text-zinc-400 mb-2">{t("relatorio_calorias_por_dia")}</div>
          <ResponsiveContainer width="100%" height={150}><BarChart data={porDia} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}><XAxis dataKey="dia" tick={{ fontSize: 11, fill: "#a1a1aa" }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 10, fill: "#71717a" }} axisLine={false} tickLine={false} tickFormatter={v => formatarNumero(v, lang, 0)} /><ReferenceLine y={metaCal} stroke="#06b6d4" strokeDasharray="4 4" /><Bar dataKey="kcal" radius={[6, 6, 0, 0]}>{porDia.map((d, i) => <Cell key={i} fill={d.kcal > metaCal ? "#f87171" : "#10b981"} />)}</Bar></BarChart></ResponsiveContainer>
          <p className="text-[11px] text-zinc-500 mt-1">{t("relatorio_linha_meta")}</p>
        </div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><div className="text-sm text-zinc-400 mb-1">{t("relatorio_dias_com_registro")}</div><div className="text-2xl font-bold text-zinc-50">{diasComRegistro} / 7</div></div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><div className="text-sm text-zinc-400 mb-1">{t("relatorio_media_calorias")}</div><div className="text-2xl font-bold text-zinc-50">{formatarNumero(mediaCal, lang, 0)} <span className="text-sm font-normal text-zinc-500">/ {t("meta")} {formatarNumero(metaCal, lang, 0)}</span></div></div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><div className="text-sm text-zinc-400 mb-2">{t("relatorio_macros_semana")}</div><div className="flex justify-around text-center"><div><div className="font-bold text-zinc-50">{totalProt}g</div><div className="text-xs text-zinc-400">{t("proteinas")}</div></div><div><div className="font-bold text-zinc-50">{totalCarb}g</div><div className="text-xs text-zinc-400">{t("carboidratos")}</div></div><div><div className="font-bold text-zinc-50">{totalGord}g</div><div className="text-xs text-zinc-400">{t("gorduras")}</div></div></div></div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><div className="text-sm text-zinc-400 mb-1">{t("relatorio_calorias_queimadas")}</div><div className="text-2xl font-bold text-zinc-50">{formatarNumero(totalExCal, lang, 0)} cal</div></div>
        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm"><div className="text-sm text-zinc-400 mb-1">{t("relatorio_variacao_peso")}</div><div className="text-2xl font-bold text-zinc-50">{variacaoPeso === null ? t("relatorio_sem_dados") : `${variacaoPeso > 0 ? "+" : ""}${formatarNumero(variacaoPeso, lang)} ${unidade}`}</div></div>
        {diasComRegistro === 0 && <p className="text-sm text-zinc-500 text-center pt-4">{t("relatorio_vazio")}</p>}
      </div>
    </div>
  );
}
