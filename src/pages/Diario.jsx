import { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Plus, X, MoreHorizontal, Zap, Clock, Search } from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { buscarProdutosPorNome } from "@/lib/openFoodFacts";
import { buscarAlimentosBrasileiros } from "@/lib/alimentosBrasileiros";
import { formatoDiaMes } from "@/lib/dateFormats";
const NUTRIENTES_EXTRA = ["fibra", "acucar", "gordura_saturada", "colesterol", "sodio", "potassio"];
const extrairExtras = obj => Object.fromEntries(NUTRIENTES_EXTRA.map(k => [k, Number(obj?.[k]) || 0]));
export default function Diario() {
  const [date, setDate] = useState(moment()); const [diario, setDiario] = useState([]); const [exercicios, setExercicios] = useState([]); const [profile, setProfile] = useState(null); const [showAdd, setShowAdd] = useState(null); const [showAddEx, setShowAddEx] = useState(false);
  const [novoAlimento, setNovoAlimento] = useState({ alimento: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "" });
  const [modoManual, setModoManual] = useState(false);
  const [alimentoBase, setAlimentoBase] = useState(null);
  const [quantidade, setQuantidade] = useState("1");
  const [buscaQuery, setBuscaQuery] = useState(""); const [buscaResultados, setBuscaResultados] = useState([]); const [buscando, setBuscando] = useState(false);
  const [recentes, setRecentes] = useState([]);
  const [meusAlimentos, setMeusAlimentos] = useState([]);
  const [salvarComoPersonalizado, setSalvarComoPersonalizado] = useState(true);
  const [novoEx, setNovoEx] = useState({ nome: "", tipo: "Cardio", duracao_minutos: "", calorias_queimadas: "" });
  const [agua, setAgua] = useState(0); const [showJejum, setShowJejum] = useState(true);
  const [nota, setNota] = useState(null); const [showNotas, setShowNotas] = useState(false); const [notaTexto, setNotaTexto] = useState(""); const [savingNota, setSavingNota] = useState(false);
  const { t, lang } = useTranslation(); const navigate = useNavigate(); const location = useLocation(); const { toast } = useToast();
  const REFEICOES = [
    { key: "cafe_manha", value: "Café da manhã" },
    { key: "almoco", value: "Almoço" },
    { key: "jantar", value: "Jantar" },
    { key: "lanches", value: "Lanches" },
  ];
  const today = date.format("YYYY-MM-DD");
  useEffect(() => {
    base44.entities.DiarioAlimentar.filter({ data: today }).then(setDiario).catch(() => {});
    base44.entities.RegistroExercicio.filter({ data: today }).then(setExercicios).catch(() => {});
    setAgua(Number(localStorage.getItem(`agua_${today}`) || 0));
    base44.entities.UserProfile.filter({}).then(r => r.length > 0 && setProfile(r[0])).catch(() => {});
    base44.entities.NotaDiaria.filter({ data: today }).then(r => { const n = r[0] || null; setNota(n); setNotaTexto(n?.texto || ""); }).catch(() => {});
  }, [today]);
  useEffect(() => {
    const escaneado = location.state?.alimentoEscaneado;
    if (!escaneado) return;
    const hora = moment().hour();
    const refeicaoPadrao = hora >= 5 && hora < 11 ? REFEICOES[0] : hora >= 11 && hora < 15 ? REFEICOES[1] : hora >= 18 && hora < 22 ? REFEICOES[2] : REFEICOES[3];
    setAlimentoBase({ nome: escaneado.nome || "Alimento", calorias: Number(escaneado.calorias) || 0, proteinas: Number(escaneado.proteinas) || 0, carboidratos: Number(escaneado.carboidratos) || 0, gorduras: Number(escaneado.gorduras) || 0, unidadeKey: escaneado.unidadeKey || "unidade_100g", ...extrairExtras(escaneado) });
    setQuantidade("1");
    setShowAdd(refeicaoPadrao);
    navigate(location.pathname, { replace: true, state: {} });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  useEffect(() => {
    if (!showAdd || alimentoBase) return;
    base44.entities.DiarioAlimentar.filter({}, "-created_date", 60).then(r => {
      const vistos = new Set(); const lista = [];
      for (const item of r) { const k = item.alimento.toLowerCase(); if (vistos.has(k)) continue; vistos.add(k); lista.push(item); if (lista.length >= 8) break; }
      setRecentes(lista);
    }).catch(() => {});
    base44.entities.AlimentoPersonalizado.filter({}, "-created_date", 30).then(setMeusAlimentos).catch(() => {});
  }, [showAdd]);
  useEffect(() => {
    if (!buscaQuery || buscaQuery.trim().length < 2) { setBuscaResultados([]); return; }
    const locais = lang === "pt" ? buscarAlimentosBrasileiros(buscaQuery) : [];
    setBuscaResultados(locais);
    setBuscando(true);
    const timer = setTimeout(() => {
      buscarProdutosPorNome(buscaQuery, lang).then(api => {
        const vistos = new Set(locais.map(l => l.nome.toLowerCase()));
        setBuscaResultados([...locais, ...api.filter(p => !vistos.has(p.nome.toLowerCase()))]);
      }).catch(() => {}).finally(() => setBuscando(false));
    }, 450);
    return () => clearTimeout(timer);
  }, [buscaQuery, lang]);
  const loadDiario = () => base44.entities.DiarioAlimentar.filter({ data: today }).then(setDiario).catch(() => {});
  const loadExercicios = () => base44.entities.RegistroExercicio.filter({ data: today }).then(setExercicios).catch(() => {});
  const fecharModalAdd = () => {
    setShowAdd(null); setModoManual(false); setAlimentoBase(null); setQuantidade("1");
    setBuscaQuery(""); setBuscaResultados([]); setRecentes([]); setMeusAlimentos([]); setSalvarComoPersonalizado(true);
    setNovoAlimento({ alimento: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "" });
  };
  const escolherAlimento = (item, unidadeKey) => {
    setAlimentoBase({ nome: item.nome || item.alimento, calorias: Number(item.calorias) || 0, proteinas: Number(item.proteinas) || 0, carboidratos: Number(item.carboidratos) || 0, gorduras: Number(item.gorduras) || 0, unidadeKey, ...extrairExtras(item) });
    setQuantidade("1");
  };
  const handleAdd = async () => {
    let payload;
    if (alimentoBase) {
      const qtd = Number(quantidade);
      if (!qtd) return;
      payload = { alimento: alimentoBase.nome, calorias: Math.round(alimentoBase.calorias * qtd), proteinas: Math.round(alimentoBase.proteinas * qtd), carboidratos: Math.round(alimentoBase.carboidratos * qtd), gorduras: Math.round(alimentoBase.gorduras * qtd), ...Object.fromEntries(NUTRIENTES_EXTRA.map(k => [k, Math.round((alimentoBase[k] || 0) * qtd)])) };
    } else {
      if (!novoAlimento.alimento || !novoAlimento.calorias) return;
      payload = { alimento: novoAlimento.alimento, calorias: Number(novoAlimento.calorias), proteinas: Number(novoAlimento.proteinas || 0), carboidratos: Number(novoAlimento.carboidratos || 0), gorduras: Number(novoAlimento.gorduras || 0) };
      if (salvarComoPersonalizado) base44.entities.AlimentoPersonalizado.create(payload).catch(() => {});
    }
    await base44.entities.DiarioAlimentar.create({ data: today, refeicao: showAdd.value, ...payload });
    fecharModalAdd(); loadDiario();
  };
  const handleAddEx = async () => {
    if (!novoEx.nome || !novoEx.calorias_queimadas) return;
    await base44.entities.RegistroExercicio.create({ data: today, nome: novoEx.nome, tipo: novoEx.tipo, duracao_minutos: Number(novoEx.duracao_minutos || 0), calorias_queimadas: Number(novoEx.calorias_queimadas) });
    setNovoEx({ nome: "", tipo: "Cardio", duracao_minutos: "", calorias_queimadas: "" }); setShowAddEx(false); loadExercicios(); toast({ title: t("exercicio_adicionado") });
  };
  const handleAddAgua = () => { const novo = agua + 1; setAgua(novo); localStorage.setItem(`agua_${today}`, novo); toast({ title: t("agua_adicionada") }); };
  const handleSalvarNota = async () => {
    setSavingNota(true);
    try {
      if (nota) await base44.entities.NotaDiaria.update(nota.id, { texto: notaTexto });
      else { const criada = await base44.entities.NotaDiaria.create({ data: today, texto: notaTexto }); setNota(criada); }
      toast({ title: t("nota_salva_toast") }); setShowNotas(false);
    } catch { toast({ title: t("erro_salvar_nota") }); } finally { setSavingNota(false); }
  };
  const metaCal = profile?.calorias_meta || 2350; const totalCal = diario.reduce((s, r) => s + (r.calorias || 0), 0); const exCal = exercicios.reduce((s, e) => s + (e.calorias_queimadas || 0), 0); const restantes = metaCal - totalCal + exCal;
  const byRefeicao = valor => diario.filter(d => d.refeicao === valor);
  return (
    <div className="pb-4">
      <div className="flex items-center justify-between px-4 pt-4 pb-2"><div className="text-lg font-bold text-zinc-50">{t("diario_title")}</div><div className="flex gap-3 text-zinc-400"><Zap size={20}/><Clock size={20}/><MoreHorizontal size={20}/></div></div>
      <div className="flex items-center justify-between px-4 py-2 border-b border-zinc-800"><button onClick={() => setDate(d => moment(d).subtract(1,"day"))} className="text-zinc-400 text-xl">&lsaquo;</button><span className="font-medium text-zinc-50">{date.isSame(moment(),"day") ? t("hoje") : date.format(formatoDiaMes(lang))}</span><button onClick={() => setDate(d => moment(d).add(1,"day"))} className="text-zinc-400 text-xl">&rsaquo;</button></div>
      {!profile?.premium && <button onClick={() => navigate("/premium")} className="w-full mx-4 mt-3 bg-emerald-600 rounded-xl flex items-center justify-between px-4 py-2" style={{ width: "calc(100% - 2rem)" }}><div className="flex items-center gap-2"><span className="text-yellow-400 text-lg">🔒</span><span className="text-white text-xs font-medium">{t("macros_personalizado")}</span></div><span className="text-white text-xs font-bold">{t("seja_premium").toUpperCase()} &rsaquo;</span></button>}
      <div className="mx-4 mb-4 py-3 border-b border-zinc-800"><div className="text-sm text-zinc-400 mb-1">{t("calorias_restantes")}</div><div className="flex items-center justify-around text-center"><div><div className="text-lg font-bold">{metaCal}</div><div className="text-xs text-zinc-400">{t("meta")}</div></div><div className="text-zinc-500">-</div><div><div className="text-lg font-bold">{totalCal}</div><div className="text-xs text-zinc-400">{t("alimentos")}</div></div><div className="text-zinc-500">+</div><div><div className="text-lg font-bold">{exCal}</div><div className="text-xs text-zinc-400">{t("exercicio")}</div></div><div className="text-zinc-500">=</div><div><div className={`text-lg font-bold ${restantes < 0 ? "text-red-500" : "text-zinc-50"}`}>{restantes}</div><div className="text-xs text-zinc-400">{t("restantes")}</div></div></div></div>
      {showJejum && (<div className="mx-4 mb-4 bg-emerald-500/10 rounded-xl p-4 relative"><button onClick={() => setShowJejum(false)} className="absolute top-3 right-3 text-zinc-500"><X size={16}/></button><div className="text-emerald-800 text-xs font-bold bg-emerald-500/25 px-2 py-0.5 rounded inline-block mb-1">{t("novo_badge")}</div><div className="font-bold text-zinc-50 mb-1">{t("jejum_controle_titulo")}</div><p className="text-sm text-zinc-400 mb-2">{t("jejum_acompanhe_desc")}</p><Link to="/jejum" className="inline-block bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-full">{t("jejum_comecar_agora")}</Link></div>)}
      {REFEICOES.map(refeicao => { const items = byRefeicao(refeicao.value); const cal = items.reduce((s,r)=>s+(r.calorias||0),0); return (<div key={refeicao.key} className="mx-4 mb-4"><div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t(refeicao.key)}</span><span className="font-bold text-zinc-50">{cal}</span></div>{items.map(item => <div key={item.id} className="text-sm text-zinc-400 py-1 flex justify-between"><span>{item.alimento}</span><span>{item.calorias} cal</span></div>)}<button onClick={() => setShowAdd(refeicao)} className="text-emerald-600 text-sm font-semibold mt-1">{t("adicionar_alimento")}</button></div>); })}
      <div className="mx-4 mb-4"><div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t("exercicio")}</span><span className="font-bold text-zinc-50">{exCal}</span></div>{exercicios.map(ex => <div key={ex.id} className="text-sm text-zinc-400 py-1 flex justify-between"><span>{ex.nome} <span className="text-zinc-500 text-xs">{ex.tipo}</span></span><span>{ex.calorias_queimadas} cal</span></div>)}<button onClick={() => setShowAddEx(true)} className="text-emerald-600 text-sm font-semibold">{t("adicionar_exercicio")}</button></div>
      <div className="mx-4 mb-4"><div className="font-bold text-zinc-50 mb-1">{t("add_agua")}</div><div className="flex items-center justify-between text-sm text-zinc-400"><span>{t("add_agua")}</span><span>{agua > 0 ? `${agua} ${t("copos")}` : "-"}</span></div><button onClick={handleAddAgua} className="text-emerald-600 text-sm font-semibold mt-1">{t("adicionar_agua")}</button></div>
      <div className="mx-4 flex gap-3 mb-2"><button onClick={() => navigate("/nutricao")} className="flex-1 border border-zinc-700 rounded-full py-2 text-sm flex items-center justify-center gap-2 text-zinc-400">{t("nutricao")}</button><button onClick={() => setShowNotas(true)} className="flex-1 border border-zinc-700 rounded-full py-2 text-sm flex items-center justify-center gap-2 text-zinc-400">{t("notas")}{nota?.texto && <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full"/>}</button></div>
      <div className="mx-4"><button onClick={() => toast({ title: t("diario_completo") })} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full flex items-center justify-center gap-2">{t("completar_diario")}</button></div>
      {showAdd && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={fecharModalAdd}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {alimentoBase ? (
          <>
            <h3 className="font-bold text-lg mb-1">{alimentoBase.nome}</h3>
            <p className="text-xs text-zinc-500 mb-3">{t("diario_valores_por")} {t(alimentoBase.unidadeKey)} — {t("diario_ajuste_qtd")}</p>
            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("calorias")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.calorias * (Number(quantidade) || 0))}</div></div>
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("proteinas")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.proteinas * (Number(quantidade) || 0))}g</div></div>
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("carboidratos")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.carboidratos * (Number(quantidade) || 0))}g</div></div>
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("gorduras")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.gorduras * (Number(quantidade) || 0))}g</div></div>
            </div>
            <label className="text-sm text-zinc-400 mb-1 block">{t("diario_quantidade")}</label>
            <input type="number" step="0.5" min="0" value={quantidade} onChange={e => setQuantidade(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border-2 border-emerald-500 rounded-lg px-4 py-3 mb-4"/>
            <button onClick={handleAdd} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("adicionar")}</button>
            <button onClick={() => setAlimentoBase(null)} className="w-full text-zinc-400 font-medium py-2 mt-1 text-sm">{t("diario_escolher_outro")}</button>
          </>
        ) : modoManual ? (
          <>
            <h3 className="font-bold text-lg mb-3">{t("adicionar")} - {t(showAdd.key)}</h3>
            <div className="space-y-3"><input placeholder={t("nome_alimento")} value={novoAlimento.alimento} onChange={e => setNovoAlimento(p=>({...p,alimento:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/><div className="grid grid-cols-2 gap-3"><input placeholder={t("calorias")} type="number" value={novoAlimento.calorias} onChange={e => setNovoAlimento(p=>({...p,calorias:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/><input placeholder={`${t("proteinas")} (g)`} type="number" value={novoAlimento.proteinas} onChange={e => setNovoAlimento(p=>({...p,proteinas:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/><input placeholder={`${t("carboidratos")} (g)`} type="number" value={novoAlimento.carboidratos} onChange={e => setNovoAlimento(p=>({...p,carboidratos:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/><input placeholder={`${t("gorduras")} (g)`} type="number" value={novoAlimento.gorduras} onChange={e => setNovoAlimento(p=>({...p,gorduras:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/></div>
              <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" checked={salvarComoPersonalizado} onChange={e => setSalvarComoPersonalizado(e.target.checked)} className="w-4 h-4 accent-emerald-600"/> {t("diario_salvar_reutilizar")}</label>
              <button onClick={handleAdd} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("adicionar")}</button></div>
            <button onClick={() => setModoManual(false)} className="w-full text-zinc-400 font-medium py-2 mt-2 text-sm">{t("diario_voltar")}</button>
          </>
        ) : (
          <>
            <h3 className="font-bold text-lg mb-3">{t("adicionar")} - {t(showAdd.key)}</h3>
            <div className="relative mb-3"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input autoFocus placeholder={t("diario_buscar_placeholder")} value={buscaQuery} onChange={e => setBuscaQuery(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg pl-10 pr-4 py-3"/></div>
            {buscando && <p className="text-sm text-zinc-500 text-center py-2">{t("busca_buscando")}</p>}
            {!buscando && buscaQuery.trim().length >= 2 && buscaResultados.length === 0 && <p className="text-sm text-zinc-500 text-center py-2">{t("diario_nenhum_resultado")}</p>}
            {buscaResultados.length > 0 && (<div className="space-y-1 mb-4 max-h-56 overflow-y-auto">{buscaResultados.map((r,i) => (<button key={i} onClick={() => escolherAlimento(r, r.unidadeKey)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 flex items-center justify-between gap-2"><span className="text-sm text-zinc-100">{r.nome}</span><span className="text-xs text-zinc-500 flex-shrink-0">{r.calorias} cal/100g</span></button>))}</div>)}
            {!buscaQuery && meusAlimentos.length > 0 && (<><div className="text-xs font-bold text-zinc-500 uppercase mb-2 mt-1">{t("meus_alimentos")}</div><div className="space-y-1 mb-4">{meusAlimentos.map((r,i) => (<button key={i} onClick={() => escolherAlimento(r, "porcao_salva")} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 flex items-center justify-between gap-2"><span className="text-sm text-zinc-100">{r.nome}</span><span className="text-xs text-zinc-500 flex-shrink-0">{r.calorias} cal</span></button>))}</div></>)}
            {!buscaQuery && recentes.length > 0 && (<><div className="text-xs font-bold text-zinc-500 uppercase mb-2 mt-1">{t("recentes_titulo")}</div><div className="space-y-1 mb-4">{recentes.map((r,i) => (<button key={i} onClick={() => escolherAlimento(r, "mesma_porcao_registrada")} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 flex items-center justify-between gap-2"><span className="text-sm text-zinc-100">{r.alimento}</span><span className="text-xs text-zinc-500 flex-shrink-0">{r.calorias} cal</span></button>))}</div></>)}
            <button onClick={() => setModoManual(true)} className="w-full border-2 border-emerald-600 text-emerald-600 font-bold py-3 rounded-full mt-1">{t("diario_alimento_personalizado_btn")}</button>
          </>
        )}
      </div></div>)}
      {showAddEx && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowAddEx(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}><h3 className="font-bold text-lg mb-4">{t("adicionar_exercicio")}</h3><div className="space-y-3"><input placeholder={t("nome_exercicio")} value={novoEx.nome} onChange={e => setNovoEx(p=>({...p,nome:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/><select value={novoEx.tipo} onChange={e => setNovoEx(p=>({...p,tipo:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"><option value="Cardio">{t("tipo_cardio")}</option><option value="Fortalecimento">{t("tipo_fortalecimento")}</option></select><div className="grid grid-cols-2 gap-3"><input placeholder={t("duracao_min")} type="number" value={novoEx.duracao_minutos} onChange={e => setNovoEx(p=>({...p,duracao_minutos:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/><input placeholder={t("calorias_queimadas")} type="number" value={novoEx.calorias_queimadas} onChange={e => setNovoEx(p=>({...p,calorias_queimadas:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/></div><button onClick={handleAddEx} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("adicionar")}</button></div></div></div>)}
      {showNotas && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowNotas(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}><h3 className="font-bold text-lg mb-1">{t("notas")}</h3><p className="text-xs text-zinc-500 mb-3">{date.isSame(moment(),"day") ? t("hoje") : date.format(formatoDiaMes(lang))}</p><textarea value={notaTexto} onChange={e => setNotaTexto(e.target.value)} rows={4} placeholder={t("diario_como_foi_dia")} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 resize-none"/><button onClick={handleSalvarNota} disabled={savingNota} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full mt-3 disabled:opacity-60">{savingNota ? t("salvando") : t("salvar")}</button></div></div>)}
    </div>
  );
}
