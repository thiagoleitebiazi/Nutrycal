import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { base44 } from "@/api/base44Client";
import { calcCalorias } from "@/lib/calorias";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { usaImperial, lbParaKg, ftInParaCm } from "@/lib/units";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft } from "lucide-react";

const METAS_OPTIONS = ["Perder peso","Manter o peso","Ganhar peso","Ganhar massa muscular","Modificar minha dieta","Planeje refeições","Controlar o estresse","Ter um estilo de vida ativo"];
const METAS_KEYS = { "Perder peso": "meta_perder_peso", "Manter o peso": "meta_manter_peso", "Ganhar peso": "meta_ganhar_peso", "Ganhar massa muscular": "meta_ganhar_massa", "Modificar minha dieta": "meta_modificar_dieta", "Planeje refeições": "meta_planejar_refeicoes", "Controlar o estresse": "meta_controlar_estresse", "Ter um estilo de vida ativo": "meta_vida_ativa" };
const HABITOS_RAPIDOS = ["Acompanhar macros", "Acompanhar calorias", "Planejar refeições"];
const HABITOS_OPTIONS = ["Acompanhar o consumo de calorias","Planejar mais refeições","Monitorar o consumo de nutrientes","Preparar e cozinhar refeições","Comer de forma consciente","Ter uma dieta equilibrada","Comer alimentos não processados","Comer mais proteínas","Comer mais fibras","Comer mais vegetais","Comer mais frutas","Beba mais água","Priorize o sono","Mexa-se mais","Fazer mais atividade física","Outra coisa","Não tenho certeza"];
const HABITOS_KEYS = { "Acompanhar macros": "habito_macros", "Acompanhar calorias": "habito_calorias", "Planejar refeições": "habito_planejar_refeicoes", "Acompanhar o consumo de calorias": "habito_consumo_calorias", "Planejar mais refeições": "habito_planejar_mais", "Monitorar o consumo de nutrientes": "habito_monitorar_nutrientes", "Preparar e cozinhar refeições": "habito_preparar_cozinhar", "Comer de forma consciente": "habito_comer_consciente", "Ter uma dieta equilibrada": "habito_dieta_equilibrada", "Comer alimentos não processados": "habito_nao_processados", "Comer mais proteínas": "habito_mais_proteinas", "Comer mais fibras": "habito_mais_fibras", "Comer mais vegetais": "habito_mais_vegetais", "Comer mais frutas": "habito_mais_frutas", "Beba mais água": "habito_mais_agua", "Priorize o sono": "habito_priorizar_sono", "Mexa-se mais": "habito_mexer_mais", "Fazer mais atividade física": "habito_atividade_fisica", "Outra coisa": "habito_outra_coisa", "Não tenho certeza": "habito_nao_certeza" };
const PAISES = [
  { value: "Brasil", key: "pais_brasil" }, { value: "Estados Unidos", key: "pais_eua" }, { value: "Portugal", key: "pais_portugal" },
  { value: "Espanha", key: "pais_espanha" }, { value: "França", key: "pais_franca" }, { value: "Alemanha", key: "pais_alemanha" },
  { value: "Angola", key: "pais_angola" }, { value: "Moçambique", key: "pais_mocambique" }, { value: "Outro", key: "pais_outro" },
];
const ATIVIDADE_OPTIONS = [
  { value: "Não muito ativo", labelKey: "ativ_nao_muito_label", descKey: "ativ_nao_muito_desc" },
  { value: "Levemente ativo", labelKey: "ativ_leve_label", descKey: "ativ_leve_desc" },
  { value: "Ativo", labelKey: "ativ_ativo_label", descKey: "ativ_ativo_desc" },
  { value: "Bastante ativo", labelKey: "ativ_bastante_label", descKey: "ativ_bastante_desc" },
];
const METAS_SEMANAIS = [
  { value: "Perder 0,5 kg por semana", key: "meta_sem_perder05" },
  { value: "Perder 0,25 kg por semana", key: "meta_sem_perder025" },
  { value: "Manter o peso", key: "meta_manter_peso" },
  { value: "Ganhar 0,25 kg por semana", key: "meta_sem_ganhar025" },
  { value: "Ganhar 0,5 kg por semana", key: "meta_sem_ganhar05" },
];
const TOTAL_STEPS = 11;

export default function Onboarding() {
  const navigate = useNavigate();
  const { t, lang } = useTranslation();
  const imperial = usaImperial(lang);
  const [step, setStep] = useState(0);
  const [erros, setErros] = useState({});
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState({ nome: "", metas: [], habitos: [], sexo: "", idade: "", pais: "", nivel_atividade: "", altura: "", peso_atual: "", peso_meta: "", meta_semanal: "", email: "", senha: "", termos: false });
  const [alturaFt, setAlturaFt] = useState(""); const [alturaIn, setAlturaIn] = useState("");
  const [pesoAtualLb, setPesoAtualLb] = useState(""); const [pesoMetaLb, setPesoMetaLb] = useState("");
  const set = (k, v) => setData(p => ({ ...p, [k]: v }));
  const toggleArr = (k, v, max) => { setData(p => { const arr = p[k] || []; if (arr.includes(v)) return { ...p, [k]: arr.filter(x => x !== v) }; if (arr.length >= max) return p; return { ...p, [k]: [...arr, v] }; }); };
  const onAlturaFt = v => { setAlturaFt(v); set("altura", String(ftInParaCm(v, alturaIn))); };
  const onAlturaIn = v => { setAlturaIn(v); set("altura", String(ftInParaCm(alturaFt, v))); };
  const onPesoAtualLb = v => { setPesoAtualLb(v); set("peso_atual", v ? String(lbParaKg(v)) : ""); };
  const onPesoMetaLb = v => { setPesoMetaLb(v); set("peso_meta", v ? String(lbParaKg(v)) : ""); };
  const validate = () => {
    const e = {};
    if (step === 0 && !data.nome.trim()) e.nome = t("ob_erro_nome");
    if (step === 7 && !data.sexo) e.sexo = t("ob_erro_sexo");
    if (step === 7 && !data.idade) e.idade = t("ob_erro_idade");
    if (step === 8 && !data.altura) e.altura = t("ob_erro_altura");
    if (step === 8 && !data.peso_atual) e.peso_atual = t("ob_erro_peso");
    if (step === 10 && !data.email) e.email = t("ob_erro_email");
    if (step === 10 && (!data.senha || data.senha.length < 10)) e.senha = t("ob_min_caracteres");
    if (step === 10 && !data.termos) e.termos = t("ob_erro_termos");
    setErros(e); return Object.keys(e).length === 0;
  };
  const next = async () => {
    if (!validate()) return;
    if (step < TOTAL_STEPS - 1) { setStep(s => s + 1); return; }
    setLoading(true);
    try {
      const result = await base44.auth.register({ email: data.email, password: data.senha });
      if (result?.session) {
        const metaCal = calcCalorias(data);
        await base44.entities.UserProfile.create({ nome: data.nome, sexo: data.sexo, idade: Number(data.idade), pais: data.pais, altura: Number(data.altura), peso_atual: Number(data.peso_atual), peso_meta: Number(data.peso_meta), meta_semanal: data.meta_semanal, nivel_atividade: data.nivel_atividade, metas: data.metas, habitos: data.habitos, calorias_meta: metaCal.calorias, proteinas_meta: metaCal.proteinas, carboidratos_meta: metaCal.carboidratos, gorduras_meta: metaCal.gorduras, onboarding_completo: true });
        window.location.href = "/painel";
      } else {
        navigate("/verificar-email", { state: { email: data.email, onboardingData: data } });
      }
    }
    catch (err) { setErros({ email: err.message || "Erro ao criar conta." }); }
    finally { setLoading(false); }
  };
  const prev = () => { if (step > 0) setStep(s => s - 1); else navigate("/"); };
  const sections = [t("nav_bemvindo"), t("metas"), t("metas"), t("metas"), t("metas"), t("metas"), t("nav_plano"), t("nav_plano"), t("nav_voce"), t("nav_voce"), t("ob_criar_conta")];
  const sectionLabel = sections[step] || t("nav_bemvindo");
  const sectionIdx = [t("nav_bemvindo"), t("metas"), t("nav_plano"), t("nav_voce"), t("ob_criar_conta")].indexOf(sectionLabel);

  const renderStep = () => {
    switch(step) {
      case 0: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-1">{t("ob_titulo_nome")}</h2><p className="text-zinc-400 mb-6">{t("ob_sub_nome")}</p><label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_nome")}</label><input value={data.nome} onChange={e => set("nome", e.target.value)} className={`bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border-2 rounded-lg px-4 py-3 ${erros.nome ? "border-red-500" : "border-emerald-500"}`} />{erros.nome && <p className="text-red-500 text-sm mt-1">{erros.nome}</p>}</div>);
      case 1: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-1">{t("ob_ola")} {data.nome}. {t("ob_titulo_metas_sub")}</h2><p className="text-zinc-400 mb-4">{t("ob_sub_metas")}</p><div className="space-y-2">{METAS_OPTIONS.map(m => (<label key={m} className="flex items-center justify-between bg-zinc-950 px-4 py-3 rounded-lg cursor-pointer"><span className="font-medium text-zinc-100">{t(METAS_KEYS[m])}</span><input type="checkbox" checked={data.metas.includes(m)} onChange={() => toggleArr("metas", m, 3)} className="w-5 h-5 accent-emerald-600"/></label>))}</div></div>);
      case 2: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-4">{t("ob_titulo_habitos")}</h2><div className="flex flex-wrap gap-2 mb-4">{HABITOS_RAPIDOS.map(h => (<button key={h} onClick={() => toggleArr("habitos", h, 99)} className={`px-4 py-2 rounded-full border text-sm ${data.habitos.includes(h) ? "bg-emerald-600 text-white border-emerald-600" : "bg-zinc-900 text-zinc-100 border-zinc-700"}`}>{t(HABITOS_KEYS[h])}</button>))}</div><div className="flex flex-wrap gap-2">{HABITOS_OPTIONS.map(h => (<button key={h} onClick={() => toggleArr("habitos", h, 99)} className={`px-4 py-2 rounded-full border text-sm ${data.habitos.includes(h) ? "bg-emerald-600 text-white border-emerald-600" : "bg-zinc-900 text-zinc-100 border-zinc-700"}`}>{t(HABITOS_KEYS[h])}</button>))}</div></div>);
      case 3: return (<div className="flex-1 bg-emerald-600 text-white flex flex-col justify-end px-6 pb-8"><h2 className="text-3xl font-bold mb-4">{t("ob_step3_titulo")}</h2><p className="text-emerald-100 text-sm">{t("ob_step3_sub")}</p></div>);
      case 4: return (<div className="flex-1 bg-emerald-600 text-white flex flex-col items-center justify-center px-6"><div className="bg-emerald-500 rounded-2xl p-6 mb-6"><div className="text-6xl">🎯</div></div><h2 className="text-3xl font-bold text-center mb-4">{t("ob_step4_titulo")}</h2><p className="text-emerald-100 text-sm text-center">{t("ob_step4_sub")}</p></div>);
      case 5: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-6">{t("ob_titulo_atividade")}</h2><p className="text-zinc-400 text-sm mb-3">{t("ob_sub_atividade")}</p><div className="space-y-3">{ATIVIDADE_OPTIONS.map(o => (<label key={o.value} className={`flex items-start gap-3 p-4 rounded-lg border cursor-pointer ${data.nivel_atividade === o.value ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950"}`}><div className="flex-1"><div className="font-bold text-zinc-50">{t(o.labelKey)}</div><div className="text-sm text-zinc-400 mt-1">{t(o.descKey)}</div></div><input type="radio" name="atividade" checked={data.nivel_atividade === o.value} onChange={() => set("nivel_atividade", o.value)} className="mt-1 accent-emerald-600"/></label>))}</div></div>);
      case 6: return (<div className="flex-1 bg-emerald-600 text-white flex flex-col items-center justify-center px-6"><div className="bg-emerald-500 rounded-2xl p-6 mb-6"><div className="text-6xl">📅</div></div><h2 className="text-3xl font-bold text-center mb-4">{t("ob_step6_titulo")}</h2><p className="text-emerald-100 text-sm text-center">{t("ob_step6_sub")}</p></div>);
      case 7: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-6">{t("ob_titulo_voce")}</h2><p className="text-zinc-400 text-sm mb-3">{t("ob_sub_sexo")}</p><div className="flex gap-3 mb-4">{[{ v: "Masculino", k: "sexo_masculino" }, { v: "Feminino", k: "sexo_feminino" }].map(s => (<label key={s.v} className={`flex-1 flex items-center justify-between p-4 rounded-lg border cursor-pointer ${data.sexo === s.v ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950"}`}><span className="font-bold">{t(s.k)}</span><input type="radio" name="sexo" checked={data.sexo === s.v} onChange={() => set("sexo", s.v)} className="accent-emerald-600"/></label>))}</div>{erros.sexo && <p className="text-red-500 text-sm mb-2">{erros.sexo}</p>}<label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_idade")}</label><input type="number" value={data.idade} onChange={e => set("idade", e.target.value)} className={`bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border rounded-lg px-4 py-3 mb-1 ${erros.idade ? "border-red-500" : "border-zinc-700"}`} />{erros.idade && <p className="text-red-500 text-sm mb-2">{erros.idade}</p>}<label className="text-sm text-zinc-400 mb-1 block mt-4">{t("ob_label_pais")}</label><select value={data.pais} onChange={e => set("pais", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"><option value="">{t("ob_selecione_pais")}</option>{PAISES.map(p => <option key={p.value} value={p.value}>{t(p.key)}</option>)}</select></div>);
      case 8: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-6">{t("ob_titulo_fisico")}</h2><label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_altura")}</label>{imperial ? (<div className="flex gap-2 mb-4"><div className="flex-1 flex gap-2"><input type="number" placeholder="ft" value={alturaFt} onChange={e => onAlturaFt(e.target.value)} className={`bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border-2 rounded-lg px-4 py-3 ${erros.altura ? "border-red-500" : "border-emerald-500"}`} /><input type="number" placeholder="in" value={alturaIn} onChange={e => onAlturaIn(e.target.value)} className={`bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border-2 rounded-lg px-4 py-3 ${erros.altura ? "border-red-500" : "border-emerald-500"}`} /></div></div>) : (<div className="flex gap-2 mb-4"><input type="number" value={data.altura} onChange={e => set("altura", e.target.value)} className={`bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border-2 rounded-lg px-4 py-3 ${erros.altura ? "border-red-500" : "border-emerald-500"}`} /><div className="bg-emerald-500/10 text-emerald-600 font-semibold px-4 py-3 rounded-lg">cm</div></div>)}<label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_peso_atual")}</label><div className="flex gap-2 mb-1"><input type="number" value={imperial ? pesoAtualLb : data.peso_atual} onChange={e => imperial ? onPesoAtualLb(e.target.value) : set("peso_atual", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3" /><div className="bg-emerald-500/10 text-emerald-600 font-semibold px-4 py-3 rounded-lg">{imperial ? "lb" : "kg"}</div></div><p className="text-xs text-zinc-500 mb-4">{t("ob_nota_estimativa")}</p><label className="text-sm text-zinc-400 mb-1 block">{t("ob_label_peso_meta")}</label><div className="flex gap-2 mb-1"><input type="number" value={imperial ? pesoMetaLb : data.peso_meta} onChange={e => imperial ? onPesoMetaLb(e.target.value) : set("peso_meta", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3" /><div className="bg-emerald-500/10 text-emerald-600 font-semibold px-4 py-3 rounded-lg">{imperial ? "lb" : "kg"}</div></div></div>);
      case 9: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-4">{t("ob_titulo_meta_semanal")}</h2><div className="space-y-3">{METAS_SEMANAIS.map(o => (<label key={o.value} className={`flex items-center justify-between p-4 rounded-lg border cursor-pointer ${data.meta_semanal === o.value ? "border-emerald-500 bg-emerald-500/10" : "border-zinc-800 bg-zinc-950"}`}><span className="font-bold">{t(o.key)}</span><input type="radio" name="meta_semanal" checked={data.meta_semanal === o.value} onChange={() => set("meta_semanal", o.value)} className="accent-emerald-600"/></label>))}</div></div>);
      case 10: return (<div className="flex-1 px-6"><h2 className="text-2xl font-bold text-zinc-50 mb-6">{t("ob_titulo_conta")}</h2><label className="text-sm text-zinc-400 mb-1 block">{t("campo_email")}</label><input type="email" value={data.email} onChange={e => set("email", e.target.value)} className={`bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border-2 rounded-lg px-4 py-3 mb-3 ${erros.email ? "border-red-500" : "border-emerald-500"}`} />{erros.email && <p className="text-red-500 text-sm mb-2">{erros.email}</p>}<label className="text-sm text-zinc-400 mb-1 block">{t("campo_senha")}</label><input type="password" value={data.senha} onChange={e => set("senha", e.target.value)} className={`bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border rounded-lg px-4 py-3 mb-1 ${erros.senha ? "border-red-500" : "border-zinc-700"}`} /><p className="text-xs text-zinc-500 mb-4">{t("ob_min_caracteres")}</p><label className="flex items-start gap-3 cursor-pointer"><div onClick={() => set("termos", !data.termos)} className={`w-6 h-6 rounded-full border-2 flex-shrink-0 flex items-center justify-center mt-0.5 ${data.termos ? "bg-emerald-600 border-emerald-600" : "border-zinc-600"}`}>{data.termos && <span className="text-white text-xs">✓</span>}</div><span className="text-sm text-zinc-400">{t("ob_termos_concordo")} <span className="text-emerald-600">{t("termos_label")}</span> {t("ob_termos_e")} <span className="text-emerald-600">{t("privacidade_label")}</span></span></label>{erros.termos && <p className="text-red-500 text-sm mt-1">{erros.termos}</p>}</div>);
      default: return null;
    }
  };

  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col max-w-sm mx-auto">
      <div className="px-6 pt-4 pb-2"><p className="text-center text-sm text-zinc-400 font-medium mb-3">{sectionLabel}</p><div className="flex gap-1 mb-4">{[0,1,2,3,4].map(i => (<div key={i} className={`flex-1 h-1 rounded-full ${i <= sectionIdx ? "bg-emerald-600" : "bg-zinc-800"}`}/>))}</div></div>
      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.2 }} className="flex-1 flex flex-col overflow-y-auto pb-4">{renderStep()}</motion.div>
      </AnimatePresence>
      <div className="px-6 py-4 flex gap-3 bg-zinc-900 border-t border-zinc-800">
        <button onClick={prev} className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-600"><ChevronLeft size={20}/></button>
        <button onClick={next} disabled={loading} className="flex-1 bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-60">{loading ? t("ob_aguarde") : step === TOTAL_STEPS - 1 ? t("ob_criar_conta") : t("ob_proximo")}</button>
      </div>
    </div>
  );
}
