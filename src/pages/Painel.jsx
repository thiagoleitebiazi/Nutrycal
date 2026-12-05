import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Sparkles, Search, GlassWater, Scale, Dumbbell, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from "recharts";
import moment from "moment";
import Logo from "@/components/Logo";
import { usePerfil, nomeExibicao } from "@/lib/usePerfil";
import { usaImperial, kgParaLb, formatarNumero } from "@/lib/units";
import { PLUS_ATIVO } from "@/lib/plano";

const ATALHOS = [
  { key: "add_registrar_alimento", icon: Search, to: "/diario", abrir: "alimento" },
  { key: "add_agua", icon: GlassWater, to: "/diario", abrir: "agua" },
  { key: "add_peso", icon: Scale, to: "/progresso", abrir: "peso" },
  { key: "add_exercicio", icon: Dumbbell, to: "/diario", abrir: "exercicio" },
];

function BarraMacro({ nome, valor, meta, cor }) {
  const pct = meta > 0 ? Math.min(100, Math.round((valor / meta) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-xs font-semibold text-zinc-300">{nome}</span>
        <span className="text-xs text-zinc-500"><span className="text-zinc-200 font-semibold">{Math.round(valor)}</span> / {meta} g</span>
      </div>
      <div className="h-2 rounded-full bg-zinc-800 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: cor }} /></div>
    </div>
  );
}

export default function Painel() {
  const [user, setUser] = useState(null); const [pesos, setPesos] = useState([]); const [exercicios, setExercicios] = useState([]); const [diario, setDiario] = useState([]);
  const today = moment().format("YYYY-MM-DD"); const navigate = useNavigate(); const { t, lang } = useTranslation();
  const imperial = usaImperial(lang); const unidade = imperial ? "lb" : "kg";
  const { data: profile, isLoading: carregandoPerfil } = usePerfil();
  const isPremium = !!profile?.premium;
  useEffect(() => {
    base44.auth.me().then(setUser).catch(() => {});
    base44.entities.RegistroPeso.filter({}).then(r => setPesos(r.sort((a, b) => a.data > b.data ? 1 : -1))).catch(() => {});
    base44.entities.DiarioAlimentar.filter({ data: today }).then(setDiario).catch(() => {});
    base44.entities.RegistroExercicio.filter({ data: today }).then(setExercicios).catch(() => {});
  }, []);

  const meta = profile?.calorias_meta || 2000;
  const consumido = diario.reduce((s, r) => s + (r.calorias || 0), 0);
  const queimado = exercicios.reduce((s, e) => s + (e.calorias_queimadas || 0), 0);
  const saldo = meta - consumido + queimado;
  const pct = Math.min(100, Math.round((consumido / (meta + queimado || 1)) * 100));
  const soma = k => diario.reduce((s, r) => s + (r[k] || 0), 0);
  const exibirPeso = kg => imperial ? kgParaLb(kg) : kg;
  const pesoData = pesos.slice(-14).map(p => ({ data: moment(p.data).format("DD/MM"), peso: exibirPeso(p.peso) }));
  const ultimoPeso = pesoData.length ? pesoData[pesoData.length - 1].peso : null;
  const primeiroNome = nomeExibicao(profile, user).split(" ")[0];

  const R = 52, C = 2 * Math.PI * R;
  return (
    <div className="px-4 pt-5 pb-4 space-y-4">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs text-zinc-500 capitalize">{moment().format("dddd, D MMM")}</p>
          <h1 className="text-xl font-bold text-zinc-50">{t("ola")}, {carregandoPerfil ? <span className="inline-block align-middle w-24 h-5 rounded-md bg-zinc-800 animate-pulse" /> : primeiroNome}</h1>
        </div>
        <Logo size={34} />
      </header>

      <section className="rounded-3xl p-5 bg-gradient-to-br from-emerald-900/50 to-zinc-900 border border-emerald-800/30">
        <div className="flex items-center gap-5">
          <div className="relative w-32 h-32 flex-shrink-0">
            <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
              <circle cx="60" cy="60" r={R} fill="none" stroke="#27272a" strokeWidth="10" />
              <circle cx="60" cy="60" r={R} fill="none" stroke="url(#gradSaldo)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(pct / 100) * C} ${C}`} />
              <defs><linearGradient id="gradSaldo" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#10b981" /><stop offset="100%" stopColor="#06b6d4" /></linearGradient></defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-2xl font-extrabold ${saldo < 0 ? "text-red-400" : "text-zinc-50"}`}>{formatarNumero(Math.abs(saldo), lang, 0)}</span>
              <span className="text-[10px] text-zinc-400 text-center leading-tight px-2">{saldo < 0 ? t("kcal_acima") : t("kcal_livres")}</span>
            </div>
          </div>
          <div className="flex-1 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-emerald-400">{t("saldo_dia")}</p>
            {[["meta_dia", meta], ["consumido", consumido], ["queimado", queimado]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between text-sm"><span className="text-zinc-400">{t(k)}</span><span className="font-semibold text-zinc-100">{formatarNumero(v, lang, 0)}</span></div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-3xl p-5 bg-zinc-900 space-y-3">
        <p className="text-sm font-bold text-zinc-50">{t("distribuicao_macros")}</p>
        <BarraMacro nome={t("proteinas")} valor={soma("proteinas")} meta={profile?.proteinas_meta || 100} cor="#10b981" />
        <BarraMacro nome={t("carboidratos")} valor={soma("carboidratos")} meta={profile?.carboidratos_meta || 250} cor="#06b6d4" />
        <BarraMacro nome={t("gorduras")} valor={soma("gorduras")} meta={profile?.gorduras_meta || 65} cor="#a78bfa" />
      </section>

      <section>
        <p className="text-sm font-bold text-zinc-50 mb-2">{t("registrar_agora")}</p>
        <div className="grid grid-cols-4 gap-2">
          {ATALHOS.map(a => (
            <button key={a.key} onClick={() => navigate(a.to, { state: { abrir: a.abrir } })} className="flex flex-col items-center gap-1.5 py-3 rounded-2xl bg-zinc-900">
              <a.icon size={20} className="text-emerald-400" />
              <span className="text-[11px] text-zinc-300 text-center leading-tight px-1">{t(a.key)}</span>
            </button>
          ))}
        </div>
      </section>

      <button onClick={() => navigate("/progresso")} className="w-full rounded-3xl p-5 bg-zinc-900 text-left">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-bold text-zinc-50">{t("seu_peso")}</span>
          <span className="text-sm text-zinc-400 flex items-center gap-1">{ultimoPeso ? `${formatarNumero(ultimoPeso, lang)} ${unidade}` : ""}<ChevronRight size={16} /></span>
        </div>
        {pesoData.length > 1 ? (
          <ResponsiveContainer width="100%" height={90}>
            <AreaChart data={pesoData}>
              <defs><linearGradient id="gradPeso" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#06b6d4" stopOpacity={0.4} /><stop offset="100%" stopColor="#06b6d4" stopOpacity={0} /></linearGradient></defs>
              <XAxis dataKey="data" hide /><YAxis domain={["auto", "auto"]} hide />
              <Area type="monotone" dataKey="peso" stroke="#06b6d4" strokeWidth={2} fill="url(#gradPeso)" />
            </AreaChart>
          </ResponsiveContainer>
        ) : <p className="text-xs text-zinc-500">{t("sem_peso_tendencia")}</p>}
      </button>

      {PLUS_ATIVO && !isPremium && (
        <button onClick={() => navigate("/premium")} className="w-full flex items-center gap-3 rounded-2xl p-4 border border-cyan-500/30 bg-gradient-to-r from-emerald-500/10 to-cyan-500/10 text-left">
          <Sparkles size={20} className="text-cyan-400" />
          <span className="flex-1 text-sm font-semibold text-zinc-100">{t("plus_cta_curto")}</span>
          <ChevronRight size={18} className="text-zinc-500" />
        </button>
      )}
    </div>
  );
}
