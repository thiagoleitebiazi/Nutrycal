import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { X, Search, Sparkles } from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import PlusBanner from "@/components/PlusBanner";
import { useToast } from "@/components/ui/use-toast";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { formatarNumero } from "@/lib/units";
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
  const [agua, setAgua] = useState(0); const [aguaRegistro, setAguaRegistro] = useState(null); const [aguaNoBanco, setAguaNoBanco] = useState(false); const [aguaDia, setAguaDia] = useState(null); const aguaPendente = useRef(false); const aguaRef = useRef({ copos: 0, registro: null, noBanco: false }); const filaAgua = useRef(Promise.resolve()); const [showJejum, setShowJejum] = useState(true);
  const [selecionado, setSelecionado] = useState(null); const [removendo, setRemovendo] = useState(false);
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
    carregarAgua();
    base44.entities.UserProfile.filter({}).then(r => r.length > 0 && setProfile(r[0])).catch(() => {});
    base44.entities.NotaDiaria.filter({ data: today }).then(r => { const n = r[0] || null; setNota(n); setNotaTexto(n?.texto || ""); }).catch(() => {});
  }, [today]);
  // Ações vindas de fora da tela: menu "+", atalhos do Início, leitor de código de barras,
  // foto e receitas. Sempre registram no dia de hoje.
  useEffect(() => {
    const escaneado = location.state?.alimentoEscaneado;
    const abrir = location.state?.abrir;
    if (!escaneado && !abrir) return;
    if (!date.isSame(moment(), "day")) setDate(moment());
    const hora = moment().hour();
    const refeicaoPadrao = hora >= 5 && hora < 11 ? REFEICOES[0] : hora >= 11 && hora < 15 ? REFEICOES[1] : hora >= 18 && hora < 22 ? REFEICOES[2] : REFEICOES[3];
    navigate(location.pathname, { replace: true, state: {} });
    if (abrir === "alimento") { fecharModalAdd(); setShowAddEx(false); setShowAdd(refeicaoPadrao); return; }
    if (abrir === "exercicio") { setShowAdd(null); setShowAddEx(true); return; }
    if (abrir === "agua") { aguaPendente.current = true; if (aguaDia === today && date.isSame(moment(), "day")) { aguaPendente.current = false; alterarAgua(1); } return; }
    if (escaneado.semNutricao) {
      // Produto achado, mas sem tabela nutricional: abre o cadastro manual já com o nome.
      setAlimentoBase(null); setModoManual(true);
      setNovoAlimento({ alimento: escaneado.nome || "", calorias: "", proteinas: "", carboidratos: "", gorduras: "" });
      setShowAdd(refeicaoPadrao);
      return;
    }
    setAlimentoBase({ nome: escaneado.nome || "Alimento", calorias: Number(escaneado.calorias) || 0, proteinas: Number(escaneado.proteinas) || 0, carboidratos: Number(escaneado.carboidratos) || 0, gorduras: Number(escaneado.gorduras) || 0, unidadeKey: escaneado.unidadeKey || "unidade_100g", ...extrairExtras(escaneado) });
    setQuantidade("1");
    setShowAdd(refeicaoPadrao);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  // "+1 copo" pedido de fora só é aplicado depois de carregar a água do dia,
  // para não gravar em cima de um valor ainda não lido.
  useEffect(() => {
    if (aguaDia === today && aguaPendente.current && date.isSame(moment(), "day")) { aguaPendente.current = false; alterarAgua(1); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aguaDia, today]);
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
  const handleRemover = async () => {
    if (!selecionado) return; setRemovendo(true);
    try {
      if (selecionado.tipo === "alimento") { await base44.entities.DiarioAlimentar.delete(selecionado.item.id); loadDiario(); }
      else { await base44.entities.RegistroExercicio.delete(selecionado.item.id); loadExercicios(); }
      toast({ title: t("registro_removido") }); setSelecionado(null);
    } catch { toast({ title: t("erro_remover") }); } finally { setRemovendo(false); }
  };
  // Água: vai para a tabela registro_agua. Se ela ainda não existir no banco
  // (migration_agua.sql não rodada), cai para o armazenamento do aparelho.
  const carregarAgua = async () => {
    const dia = today; setAguaDia(null);
    try { const r = await base44.entities.RegistroAgua.filter({ data: today }); aguaRef.current = { copos: r[0]?.copos || 0, registro: r[0] || null, noBanco: true }; setAguaRegistro(r[0] || null); setAgua(r[0]?.copos || 0); setAguaNoBanco(true); }
    catch { const copos = Number(localStorage.getItem(`agua_${today}`) || 0); aguaRef.current = { copos, registro: null, noBanco: false }; setAguaNoBanco(false); setAgua(copos); }
    setAguaDia(dia);
  };
  // Toques seguidos são gravados um de cada vez, sempre com o valor mais recente:
  // sem isso, dois toques rápidos criavam dois registros de água no mesmo dia.
  const alterarAgua = (delta) => {
    const estado = aguaRef.current;
    const novo = Math.max(0, estado.copos + delta);
    estado.copos = novo; setAgua(novo);
    if (delta > 0) toast({ title: t("agua_adicionada") });
    if (!estado.noBanco) { localStorage.setItem(`agua_${today}`, novo); return; }
    const dia = today;
    filaAgua.current = filaAgua.current.then(async () => {
      try {
        if (estado.registro) await base44.entities.RegistroAgua.update(estado.registro.id, { copos: estado.copos });
        else { estado.registro = await base44.entities.RegistroAgua.create({ data: dia, copos: estado.copos }); setAguaRegistro(estado.registro); }
      } catch { toast({ title: t("erro_salvar") }); carregarAgua(); }
    });
  };
  const handleAddAgua = () => alterarAgua(1);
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
      <div className="px-4 pt-5 pb-2"><h1 className="text-xl font-bold text-zinc-50">{t("diario_title")}</h1></div>
      <div className="flex items-center justify-between mx-4 my-2 px-2 py-1.5 rounded-full bg-zinc-900"><button onClick={() => setDate(d => moment(d).subtract(1,"day"))} className="w-8 h-8 rounded-full text-zinc-300 text-xl">&lsaquo;</button><span className="font-semibold text-sm text-zinc-50 capitalize">{date.isSame(moment(),"day") ? t("hoje") : date.format(formatoDiaMes(lang))}</span><button onClick={() => setDate(d => moment(d).add(1,"day"))} className="w-8 h-8 rounded-full text-zinc-300 text-xl">&rsaquo;</button></div>
      {profile && !profile.premium && <div className="mx-4 mt-1"><PlusBanner /></div>}
      <div className="mx-4 my-3 rounded-2xl bg-zinc-900 p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs font-bold uppercase tracking-wide text-emerald-400">{t("calorias_restantes")}</span><span className={`text-lg font-extrabold ${restantes < 0 ? "text-red-400" : "text-zinc-50"}`}>{formatarNumero(restantes, lang, 0)} kcal</span></div><div className="h-2 rounded-full bg-zinc-800 overflow-hidden mb-3"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500" style={{ width: `${Math.min(100, Math.round((totalCal / ((metaCal + exCal) || 1)) * 100))}%` }}/></div><div className="grid grid-cols-3 text-center text-xs">{[["meta_dia", metaCal], ["consumido", totalCal], ["queimado", exCal]].map(([k, v]) => <div key={k}><div className="font-semibold text-zinc-100 text-sm">{formatarNumero(v, lang, 0)}</div><div className="text-zinc-500">{t(k)}</div></div>)}</div></div>
      {showJejum && (<div className="mx-4 mb-4 bg-emerald-500/10 rounded-xl p-4 relative"><button onClick={() => setShowJejum(false)} className="absolute top-3 right-3 text-zinc-500"><X size={16}/></button><div className="text-emerald-800 text-xs font-bold bg-emerald-500/25 px-2 py-0.5 rounded inline-block mb-1">{t("novo_badge")}</div><div className="font-bold text-zinc-50 mb-1">{t("jejum_controle_titulo")}</div><p className="text-sm text-zinc-400 mb-2">{t("jejum_acompanhe_desc")}</p><Link to="/jejum" className="inline-block bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-full">{t("jejum_comecar_agora")}</Link></div>)}
      {REFEICOES.map(refeicao => { const items = byRefeicao(refeicao.value); const cal = items.reduce((s,r)=>s+(r.calorias||0),0); return (<div key={refeicao.key} className="mx-4 mb-4"><div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t(refeicao.key)}</span><span className="font-bold text-zinc-50">{cal}</span></div>{items.map(item => <button key={item.id} onClick={() => setSelecionado({ tipo: "alimento", item })} className="w-full text-left text-sm text-zinc-400 py-1.5 flex justify-between gap-3 active:text-zinc-200"><span className="min-w-0">{item.alimento}</span><span className="flex-shrink-0">{item.calorias} cal</span></button>)}<button onClick={() => setShowAdd(refeicao)} className="text-emerald-600 text-sm font-semibold mt-1">{t("adicionar_alimento")}</button></div>); })}
      <div className="mx-4 mb-4"><div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t("exercicio")}</span><span className="font-bold text-zinc-50">{exCal}</span></div>{exercicios.map(ex => <button key={ex.id} onClick={() => setSelecionado({ tipo: "exercicio", item: ex })} className="w-full text-left text-sm text-zinc-400 py-1.5 flex justify-between gap-3 active:text-zinc-200"><span className="min-w-0">{ex.nome} <span className="text-zinc-500 text-xs">{ex.tipo}</span></span><span className="flex-shrink-0">{ex.calorias_queimadas} cal</span></button>)}<button onClick={() => setShowAddEx(true)} className="text-emerald-600 text-sm font-semibold">{t("adicionar_exercicio")}</button></div>
      <div className="mx-4 mb-4"><div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t("add_agua")}</span><span className="text-sm text-zinc-400">{agua} {t("copos")}</span></div><div className="flex items-center gap-2"><button onClick={handleAddAgua} className="text-emerald-500 text-sm font-semibold">{t("adicionar_agua")}</button>{agua > 0 && <button onClick={() => alterarAgua(-1)} className="text-zinc-500 text-sm font-semibold ml-3">− 1</button>}</div></div>
      <div className="mx-4 flex gap-3 mb-2"><button onClick={() => navigate("/nutricao")} className="flex-1 border border-zinc-700 rounded-full py-2 text-sm flex items-center justify-center gap-2 text-zinc-400">{t("nutricao")}</button><button onClick={() => setShowNotas(true)} className="flex-1 border border-zinc-700 rounded-full py-2 text-sm flex items-center justify-center gap-2 text-zinc-400">{t("notas")}{nota?.texto && <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full"/>}</button></div>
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
      {selecionado && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setSelecionado(null)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}>
        {selecionado.tipo === "alimento" ? (<>
          <h3 className="font-bold text-lg text-zinc-50 mb-1">{selecionado.item.alimento}</h3>
          <p className="text-xs text-zinc-500 mb-4">{t(REFEICOES.find(r => r.value === selecionado.item.refeicao)?.key || "lanches")}</p>
          <div className="grid grid-cols-4 gap-2 text-center mb-5">{[["calorias", selecionado.item.calorias, ""], ["proteinas", selecionado.item.proteinas, "g"], ["carboidratos", selecionado.item.carboidratos, "g"], ["gorduras", selecionado.item.gorduras, "g"]].map(([k, v, u]) => <div key={k} className="bg-zinc-950 rounded-xl py-2"><div className="font-bold text-zinc-50 text-sm">{Math.round(v || 0)}{u}</div><div className="text-[10px] text-zinc-500">{t(k)}</div></div>)}</div>
        </>) : (<>
          <h3 className="font-bold text-lg text-zinc-50 mb-1">{selecionado.item.nome}</h3>
          <p className="text-sm text-zinc-400 mb-5">{selecionado.item.duracao_minutos || 0} min · {selecionado.item.calorias_queimadas} cal</p>
        </>)}
        <button onClick={handleRemover} disabled={removendo} className="w-full border-2 border-red-500 text-red-400 font-bold py-3 rounded-full disabled:opacity-60">{removendo ? t("removendo") : t("remover_registro")}</button>
        <button onClick={() => setSelecionado(null)} className="w-full text-zinc-400 font-medium py-3 mt-1 text-sm">{t("cancelar")}</button>
      </div></div>)}
    </div>
  );
}
