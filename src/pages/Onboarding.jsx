import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { calcCalorias } from "@/lib/calorias";
import { salvarPendente, criarPerfil } from "@/lib/perfilPendente";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { usaImperial, lbParaKg, ftInParaCm, formatarNumero } from "@/lib/units";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, TrendingDown, Equal, Dumbbell, Salad } from "lucide-react";

// Os "value" abaixo são gravados no banco e lidos por calcCalorias: não mudar.
// Só os rótulos (chaves de tradução) são exibidos.
const OBJETIVOS = [
  { value: "Perder peso", key: "meta_perder_peso", icon: TrendingDown },
  { value: "Manter o peso", key: "meta_manter_peso", icon: Equal },
  { value: "Ganhar massa muscular", key: "meta_ganhar_massa", icon: Dumbbell },
  { value: "Modificar minha dieta", key: "meta_modificar_dieta", icon: Salad },
];
const PAISES = [
  { value: "Brasil", key: "pais_brasil" }, { value: "Estados Unidos", key: "pais_eua" }, { value: "Portugal", key: "pais_portugal" },
  { value: "Espanha", key: "pais_espanha" }, { value: "França", key: "pais_franca" }, { value: "Alemanha", key: "pais_alemanha" },
  { value: "Angola", key: "pais_angola" }, { value: "Moçambique", key: "pais_mocambique" }, { value: "Outro", key: "pais_outro" },
];
const ATIVIDADE_OPTIONS = [
  { value: "Não muito ativo", labelKey: "ativ_nao_muito_label", descKey: "ativ_nao_muito_desc", nivel: 1 },
  { value: "Levemente ativo", labelKey: "ativ_leve_label", descKey: "ativ_leve_desc", nivel: 2 },
  { value: "Ativo", labelKey: "ativ_ativo_label", descKey: "ativ_ativo_desc", nivel: 3 },
  { value: "Bastante ativo", labelKey: "ativ_bastante_label", descKey: "ativ_bastante_desc", nivel: 4 },
];
const RITMOS = [
  { value: "Perder 0,5 kg por semana", key: "meta_sem_perder05" },
  { value: "Perder 0,25 kg por semana", key: "meta_sem_perder025" },
  { value: "Manter o peso", key: "meta_manter_peso" },
  { value: "Ganhar 0,25 kg por semana", key: "meta_sem_ganhar025" },
  { value: "Ganhar 0,5 kg por semana", key: "meta_sem_ganhar05" },
];
const RITMO_PADRAO = { "Perder peso": "Perder 0,25 kg por semana", "Manter o peso": "Manter o peso", "Ganhar massa muscular": "Ganhar 0,25 kg por semana", "Modificar minha dieta": "Manter o peso" };

const campo = erro => `bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 w-full border rounded-xl px-4 py-3 ${erro ? "border-red-500" : "border-zinc-800 focus:border-emerald-500"} outline-none`;
const opcao = ativo => `w-full flex items-center gap-3 p-4 rounded-2xl border text-left transition-colors ${ativo ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950"}`;

export default function Onboarding() {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  // ?completar=1: a pessoa já está logada mas não tem perfil; pula o passo da conta.
  const [searchParams] = useSearchParams();
  const completar = searchParams.get("completar") === "1";
  const TOTAL_STEPS = completar ? 4 : 5;
  const imperial = usaImperial(lang);
  const [step, setStep] = useState(0);
  const [erros, setErros] = useState({});
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({ nome: "", objetivo: "", sexo: "", idade: "", pais: "", nivel_atividade: "", altura: "", peso_atual: "", peso_meta: "", meta_semanal: "", email: "", senha: "", termos: false });
  const [alturaFt, setAlturaFt] = useState(""); const [alturaIn, setAlturaIn] = useState("");
  const [pesoAtualLb, setPesoAtualLb] = useState(""); const [pesoMetaLb, setPesoMetaLb] = useState("");
  const set = (k, v) => setData(p => ({ ...p, [k]: v }));
  const onAlturaFt = v => { setAlturaFt(v); set("altura", String(ftInParaCm(v, alturaIn))); };
  const onAlturaIn = v => { setAlturaIn(v); set("altura", String(ftInParaCm(alturaFt, v))); };
  const onPesoAtualLb = v => { setPesoAtualLb(v); set("peso_atual", v ? String(lbParaKg(v)) : ""); };
  const onPesoMetaLb = v => { setPesoMetaLb(v); set("peso_meta", v ? String(lbParaKg(v)) : ""); };
  const escolherObjetivo = v => setData(p => ({ ...p, objetivo: v, meta_semanal: p.meta_semanal || RITMO_PADRAO[v] }));

  // Formato que o restante do app (e VerificarEmail) espera.
  const perfilDados = () => ({ ...data, metas: data.objetivo ? [data.objetivo] : [], habitos: [], meta_semanal: data.meta_semanal || RITMO_PADRAO[data.objetivo] || "Manter o peso" });
  const previa = calcCalorias(perfilDados());

  const validate = () => {
    const e = {};
    if (step === 0) { if (!data.nome.trim()) e.nome = t("ob_erro_nome"); if (!data.objetivo) e.objetivo = t("ob_erro_objetivo"); }
    if (step === 1) { if (!data.sexo) e.sexo = t("ob_erro_sexo"); if (!data.idade) e.idade = t("ob_erro_idade"); if (!data.altura) e.altura = t("ob_erro_altura"); if (!data.peso_atual) e.peso_atual = t("ob_erro_peso"); }
    if (step === 4) { if (!data.email) e.email = t("ob_erro_email"); if (!data.senha || data.senha.length < 10) e.senha = t("ob_min_caracteres"); if (!data.termos) e.termos = t("ob_erro_termos"); }
    setErros(e); return Object.keys(e).length === 0;
  };

  const next = async () => {
    if (!validate()) return;
    if (step < TOTAL_STEPS - 1) { setStep(s => s + 1); return; }
    setLoading(true);
    const d = perfilDados();
    try {
      if (completar) {
        await criarPerfil(d);
        window.location.href = "/painel";
        return;
      }
      salvarPendente(d);
      const result = await base44.auth.register({ email: d.email, password: d.senha });
      if (result?.session) {
        await criarPerfil(d);
        window.location.href = "/painel";
      } else {
        navigate("/verificar-email", { state: { email: d.email, onboardingData: d } });
      }
    }
    catch (err) { setErros(completar ? { geral: err.message } : { email: err.message || "Erro ao criar conta." }); }
    finally { setLoading(false); }
  };  const prev = () => { if (step > 0) setStep(s => s - 1); else navigate("/"); };

  const unidadePeso = imperial ? "lb" : "kg";
  const renderStep = () => {
    switch (step) {
      case 0: return (
        <div className="px-6">
          <h2 className="text-2xl font-bold text-zinc-50 mb-1">{t("ob_titulo_nome")}</h2>
          <p className="text-zinc-400 mb-6">{t("ob_sub_nome")}</p>
          <label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_nome")}</label>
          <input value={data.nome} onChange={e => set("nome", e.target.value)} className={campo(erros.nome)} />
          {erros.nome && <p className="text-red-500 text-sm mt-1">{erros.nome}</p>}
          <p className="text-sm text-zinc-400 mt-6 mb-2">{t("ob_label_objetivo")}</p>
          <div className="grid grid-cols-2 gap-2">
            {OBJETIVOS.map(o => (
              <button key={o.value} onClick={() => escolherObjetivo(o.value)} className={`flex flex-col items-start gap-2 p-4 rounded-2xl border ${data.objetivo === o.value ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950"}`}>
                <o.icon size={20} className={data.objetivo === o.value ? "text-emerald-400" : "text-zinc-500"} />
                <span className="text-sm font-semibold text-zinc-100 text-left">{t(o.key)}</span>
              </button>
            ))}
          </div>
          {erros.objetivo && <p className="text-red-500 text-sm mt-1">{erros.objetivo}</p>}
        </div>
      );
      case 1: return (
        <div className="px-6 space-y-4">
          <h2 className="text-2xl font-bold text-zinc-50">{t("ob_titulo_voce")}</h2>
          <div>
            <p className="text-sm text-zinc-400 mb-2">{t("ob_sub_sexo")}</p>
            <div className="grid grid-cols-2 gap-2">{[{ v: "Feminino", k: "sexo_feminino" }, { v: "Masculino", k: "sexo_masculino" }].map(s => (
              <button key={s.v} onClick={() => set("sexo", s.v)} className={`py-3 rounded-xl border font-semibold ${data.sexo === s.v ? "border-emerald-500 bg-emerald-500/10 text-emerald-300" : "border-zinc-800 bg-zinc-950 text-zinc-200"}`}>{t(s.k)}</button>
            ))}</div>
            {erros.sexo && <p className="text-red-500 text-sm mt-1">{erros.sexo}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_idade")}</label><input type="number" value={data.idade} onChange={e => set("idade", e.target.value)} className={campo(erros.idade)} /></div>
            <div><label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_altura")} ({imperial ? "ft/in" : "cm"})</label>
              {imperial ? (<div className="flex gap-1"><input type="number" placeholder="ft" value={alturaFt} onChange={e => onAlturaFt(e.target.value)} className={campo(erros.altura)} /><input type="number" placeholder="in" value={alturaIn} onChange={e => onAlturaIn(e.target.value)} className={campo(erros.altura)} /></div>)
                : (<input type="number" value={data.altura} onChange={e => set("altura", e.target.value)} className={campo(erros.altura)} />)}
            </div>
          </div>
          {(erros.idade || erros.altura) && <p className="text-red-500 text-sm">{erros.idade || erros.altura}</p>}
          <div>
            <label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_peso_atual")} ({unidadePeso})</label>
            <input type="number" value={imperial ? pesoAtualLb : data.peso_atual} onChange={e => imperial ? onPesoAtualLb(e.target.value) : set("peso_atual", e.target.value)} className={campo(erros.peso_atual)} />
            <p className="text-xs text-zinc-500 mt-1">{erros.peso_atual ? <span className="text-red-500">{erros.peso_atual}</span> : t("ob_nota_estimativa")}</p>
          </div>
          <div>
            <label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_pais")}</label>
            <select value={data.pais} onChange={e => set("pais", e.target.value)} className={campo(false)}><option value="">{t("ob_selecione_pais")}</option>{PAISES.map(p => <option key={p.value} value={p.value}>{t(p.key)}</option>)}</select>
          </div>
        </div>
      );
      case 2: return (
        <div className="px-6">
          <h2 className="text-2xl font-bold text-zinc-50 mb-1">{t("ob_titulo_atividade")}</h2>
          <p className="text-zinc-400 text-sm mb-4">{t("ob_sub_atividade")}</p>
          <div className="space-y-2">{ATIVIDADE_OPTIONS.map(o => (
            <button key={o.value} onClick={() => set("nivel_atividade", o.value)} className={opcao(data.nivel_atividade === o.value)}>
              <span className="flex gap-0.5 items-end h-6">{[1, 2, 3, 4].map(n => <span key={n} className={`w-1.5 rounded-sm ${n <= o.nivel ? "bg-emerald-400" : "bg-zinc-700"}`} style={{ height: `${n * 6}px` }} />)}</span>
              <span className="flex-1"><span className="block font-bold text-zinc-50">{t(o.labelKey)}</span><span className="block text-sm text-zinc-400">{t(o.descKey)}</span></span>
            </button>
          ))}</div>
        </div>
      );
      case 3: return (
        <div className="px-6">
          <h2 className="text-2xl font-bold text-zinc-50 mb-4">{t("ob_titulo_meta")}</h2>
          <label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_peso_meta")} ({unidadePeso})</label>
          <input type="number" value={imperial ? pesoMetaLb : data.peso_meta} onChange={e => imperial ? onPesoMetaLb(e.target.value) : set("peso_meta", e.target.value)} className={campo(false)} />
          <p className="text-sm text-zinc-400 mt-6 mb-2">{t("ob_titulo_meta_semanal")}</p>
          <div className="space-y-2">{RITMOS.map(o => (
            <button key={o.value} onClick={() => set("meta_semanal", o.value)} className={opcao((data.meta_semanal || RITMO_PADRAO[data.objetivo]) === o.value)}><span className="font-semibold text-zinc-100">{t(o.key)}</span></button>
          ))}</div>
          <div className="mt-6 rounded-2xl p-4 text-white" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}>
            <p className="text-xs font-bold uppercase tracking-wide text-white/80">{t("ob_previa_meta")}</p>
            <p className="text-3xl font-extrabold">{formatarNumero(previa.calorias, lang, 0)} <span className="text-base font-semibold">{t("ob_previa_kcal")}</span></p>
            {erros.geral && <p className="text-xs text-red-200 mt-1">{erros.geral}</p>}
            <p className="text-xs text-white/80 mt-1">P {previa.proteinas} g · C {previa.carboidratos} g · G {previa.gorduras} g · {t("ob_previa_nota")}</p>
          </div>
        </div>
      );
      case 4: return (
        <div className="px-6">
          <h2 className="text-2xl font-bold text-zinc-50 mb-6">{t("ob_titulo_conta")}</h2>
          <label className="text-sm text-zinc-400 mb-1 block">{t("campo_email")}</label>
          <input type="email" value={data.email} onChange={e => set("email", e.target.value)} className={`${campo(erros.email)} mb-1`} />
          {erros.email && <p className="text-red-500 text-sm mb-2">{erros.email}</p>}
          <label className="text-sm text-zinc-400 mb-1 block mt-3">{t("campo_senha")}</label>
          <input type="password" value={data.senha} onChange={e => set("senha", e.target.value)} className={`${campo(erros.senha)} mb-1`} />
          <p className={`text-xs mb-4 ${erros.senha ? "text-red-500" : "text-zinc-500"}`}>{t("ob_min_caracteres")}</p>
          <button onClick={() => set("termos", !data.termos)} className="flex items-start gap-3 text-left">
            <span className={`w-5 h-5 rounded-md border-2 flex-shrink-0 flex items-center justify-center mt-0.5 ${data.termos ? "bg-emerald-600 border-emerald-600" : "border-zinc-600"}`}>{data.termos && <span className="text-white text-xs">✓</span>}</span>
            <span className="text-sm text-zinc-400">{t("ob_termos_concordo")} <a href="/termos" target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-emerald-400 underline">{t("termos_label")}</a> {t("ob_termos_e")} <a href="/privacidade" target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} className="text-emerald-400 underline">{t("privacidade_label")}</a></span>
          </button>
          {erros.termos && <p className="text-red-500 text-sm mt-1">{erros.termos}</p>}
        </div>
      );
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col max-w-sm mx-auto">
      <div className="px-6 pt-5 pb-4">
        <p className="text-xs font-semibold text-zinc-500 mb-2">{t("ob_passo")} {step + 1} {t("ob_de")} {TOTAL_STEPS}</p>
        <div className="flex gap-1.5">{Array.from({ length: TOTAL_STEPS }, (_, i) => <div key={i} className={`flex-1 h-1.5 rounded-full ${i <= step ? "bg-gradient-to-r from-emerald-500 to-cyan-500" : "bg-zinc-800"}`} />)}</div>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.18 }} className="flex-1 overflow-y-auto pb-4">{renderStep()}</motion.div>
      </AnimatePresence>
      <div className="px-6 py-4 flex gap-3 border-t border-zinc-800">
        <button onClick={prev} className="w-12 h-12 rounded-2xl bg-zinc-800 flex items-center justify-center text-zinc-300"><ChevronLeft size={20} /></button>
        <button onClick={next} disabled={loading} className="flex-1 text-white font-bold py-3 rounded-2xl disabled:opacity-60" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}>{loading ? t("ob_aguarde") : step === TOTAL_STEPS - 1 ? (completar ? t("ob_concluir") : t("ob_criar_conta")) : t("ob_proximo")}</button>
      </div>
    </div>
  );
}
