import { useState, useEffect, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { X, Copy, CheckCircle2, BookmarkPlus } from "lucide-react";
import { RefeicoesSalvas } from "@/lib/entidade";
import { itemDeRefeicaoSalva } from "@/lib/registros";
import { useNavigate, useLocation, Link } from "react-router-dom";
import PlusBanner from "@/components/PlusBanner";
import AdicionarAlimento, { REFEICOES, refeicaoDoHorario } from "@/components/AdicionarAlimento";
import EditarRegistro from "@/components/EditarRegistro";
import AdicionarExercicio from "@/components/AdicionarExercicio";
import { useToast } from "@/components/ui/use-toast";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { formatarNumero, usaImperial, kgParaLb } from "@/lib/units";
import { formatoDiaMes } from "@/lib/dateFormats";
import { descreverPorcao } from "@/lib/porcoes";
import { copiarAlimentos } from "@/lib/registros";
import { projetarPeso } from "@/lib/calorias";
import { publicar, SocialIndisponivel } from "@/lib/social";

const META_AGUA_PADRAO = 8;

export default function Diario() {
  const [date, setDate] = useState(moment()); const [diario, setDiario] = useState([]); const [ontem, setOntem] = useState([]); const [exercicios, setExercicios] = useState([]); const [profile, setProfile] = useState(null);
  const [adicionar, setAdicionar] = useState(null); // { refeicao, inicial }
  const [editando, setEditando] = useState(null);
  const [showAddEx, setShowAddEx] = useState(false);
  const [exSelecionado, setExSelecionado] = useState(null); const [removendo, setRemovendo] = useState(false);
  const [copiando, setCopiando] = useState(null);
  const [salvarRefeicao, setSalvarRefeicao] = useState(null); // { refeicao, itens, nome }
  const confirmarSalvarRefeicao = async () => {
    const nome = salvarRefeicao.nome.trim(); if (!nome) return;
    try {
      await RefeicoesSalvas.create({ nome, itens: salvarRefeicao.itens.map(itemDeRefeicaoSalva) });
      toast({ title: t("refeicao_salva") }); setSalvarRefeicao(null);
    } catch { toast({ title: t("erro_salvar") }); }
  };
  const [concluir, setConcluir] = useState(false); const [ultimoPeso, setUltimoPeso] = useState(null);
  const [agua, setAgua] = useState(0); const [, setAguaNoBanco] = useState(false); const [aguaDia, setAguaDia] = useState(null); const aguaPendente = useRef(false); const aguaRef = useRef({ copos: 0, registro: null, noBanco: false }); const filaAgua = useRef(Promise.resolve()); const [showJejum, setShowJejum] = useState(true);
  const [nota, setNota] = useState(null); const [showNotas, setShowNotas] = useState(false); const [notaTexto, setNotaTexto] = useState(""); const [savingNota, setSavingNota] = useState(false);
  const { t, lang } = useTranslation(); const navigate = useNavigate(); const location = useLocation(); const { toast } = useToast();
  const fmt = v => formatarNumero(v, lang, 1);
  const today = date.format("YYYY-MM-DD");
  const ontemStr = moment(date).subtract(1, "day").format("YYYY-MM-DD");

  const loadDiario = () => base44.entities.DiarioAlimentar.filter({ data: today }).then(setDiario).catch(() => {});
  const loadOntem = () => base44.entities.DiarioAlimentar.filter({ data: ontemStr }).then(setOntem).catch(() => setOntem([]));
  const loadExercicios = () => base44.entities.RegistroExercicio.filter({ data: today }).then(setExercicios).catch(() => {});
  useEffect(() => {
    loadDiario(); loadOntem(); loadExercicios(); carregarAgua();
    base44.entities.UserProfile.filter({}).then(r => r.length > 0 && setProfile(r[0])).catch(() => {});
    base44.entities.NotaDiaria.filter({ data: today }).then(r => { const n = r[0] || null; setNota(n); setNotaTexto(n?.texto || ""); }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  // Ações vindas de fora da tela: menu "+", atalhos do Início, leitor de código de barras,
  // foto e receitas. Sempre registram no dia de hoje.
  useEffect(() => {
    const escaneado = location.state?.alimentoEscaneado;
    const abrir = location.state?.abrir;
    if (!escaneado && !abrir) return;
    if (!date.isSame(moment(), "day")) setDate(moment());
    navigate(location.pathname, { replace: true, state: {} });
    if (abrir === "alimento") { setShowAddEx(false); setAdicionar({ refeicao: refeicaoDoHorario() }); return; }
    if (abrir === "exercicio") { setAdicionar(null); setShowAddEx(true); return; }
    if (abrir === "agua") { aguaPendente.current = true; if (aguaDia === today && date.isSame(moment(), "day")) { aguaPendente.current = false; alterarAgua(1); } return; }
    // Produto sem tabela nutricional: abre "criar alimento" já com o nome.
    if (escaneado.semNutricao) { setAdicionar({ refeicao: refeicaoDoHorario(), inicial: { manual: escaneado.nome || "", codigoBarras: escaneado.barcode || null } }); return; }
    setAdicionar({ refeicao: refeicaoDoHorario(), inicial: escaneado });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  // "+1 copo" pedido de fora só é aplicado depois de carregar a água do dia certo.
  useEffect(() => {
    if (aguaDia === today && aguaPendente.current && date.isSame(moment(), "day")) { aguaPendente.current = false; alterarAgua(1); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aguaDia, today]);

  // Água: tabela registro_agua; sem ela (migration_agua.sql não rodada), fica no aparelho.
  const carregarAgua = async () => {
    const dia = today; setAguaDia(null);
    try { const r = await base44.entities.RegistroAgua.filter({ data: today }); aguaRef.current = { copos: r[0]?.copos || 0, registro: r[0] || null, noBanco: true }; setAgua(r[0]?.copos || 0); setAguaNoBanco(true); }
    catch { const copos = Number(localStorage.getItem(`agua_${today}`) || 0); aguaRef.current = { copos, registro: null, noBanco: false }; setAguaNoBanco(false); setAgua(copos); }
    setAguaDia(dia);
  };
  // Toques seguidos são gravados um de cada vez, sempre com o valor mais recente.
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
        else estado.registro = await base44.entities.RegistroAgua.create({ data: dia, copos: estado.copos });
      } catch { toast({ title: t("erro_salvar") }); carregarAgua(); }
    });
  };

  const copiar = async (registros, chave, refeicao) => {
    if (!registros.length) return;
    setCopiando(chave);
    try { await copiarAlimentos(registros, today, refeicao); toast({ title: t("copiado_de_ontem") }); loadDiario(); }
    catch { toast({ title: t("erro_salvar") }); } finally { setCopiando(null); }
  };

  const removerExercicio = async () => {
    if (!exSelecionado) return; setRemovendo(true);
    try { await base44.entities.RegistroExercicio.delete(exSelecionado.id); loadExercicios(); toast({ title: t("registro_removido") }); setExSelecionado(null); }
    catch { toast({ title: t("erro_remover") }); } finally { setRemovendo(false); }
  };

  const handleSalvarNota = async () => {
    setSavingNota(true);
    try {
      if (nota) await base44.entities.NotaDiaria.update(nota.id, { texto: notaTexto });
      else { const criada = await base44.entities.NotaDiaria.create({ data: today, texto: notaTexto }); setNota(criada); }
      toast({ title: t("nota_salva_toast") }); setShowNotas(false);
    } catch { toast({ title: t("erro_salvar_nota") }); } finally { setSavingNota(false); }
  };

  const [compartilhar, setCompartilhar] = useState(false);
  const fecharConcluir = async () => {
    setConcluir(false);
    if (!compartilhar || totalCal === 0) return;
    try { await publicar({ tipo: "dia_concluido", dados: { kcal: totalCal, meta: metaCal, data: today } }); toast({ title: t("compartilhado_feed") }); }
    catch (e) { toast({ title: e instanceof SocialIndisponivel ? t("social_em_breve_titulo") : t("erro_salvar") }); }
  };
  const abrirConcluir = () => {
    setConcluir(true);
    base44.entities.RegistroPeso.filter({}, "-data", 1).then(r => setUltimoPeso(r[0]?.peso ?? null)).catch(() => {});
  };

  const metaCal = profile?.calorias_meta || 2000; const totalCal = diario.reduce((s, r) => s + (r.calorias || 0), 0); const exCal = exercicios.reduce((s, e) => s + (e.calorias_queimadas || 0), 0); const restantes = metaCal - totalCal + exCal;
  const metaAgua = profile?.meta_agua || Number(localStorage.getItem("meta_agua")) || META_AGUA_PADRAO;
  const byRefeicao = (lista, valor) => lista.filter(d => d.refeicao === valor);
  const imperial = usaImperial(lang);
  const pesoBase = ultimoPeso ?? profile?.peso_atual;
  const projecao = pesoBase ? projetarPeso({ pesoAtual: pesoBase, metaCalorias: metaCal, metaSemanal: profile?.meta_semanal, consumido: totalCal, queimado: exCal }) : null;
  const exibirPeso = kg => imperial ? kgParaLb(kg) : kg;

  return (
    <div className="pb-4">
      <div className="px-4 pt-5 pb-2"><h1 className="text-xl font-bold text-zinc-50">{t("diario_title")}</h1></div>
      <div className="flex items-center justify-between mx-4 my-2 px-2 py-1.5 rounded-full bg-zinc-900"><button onClick={() => setDate(d => moment(d).subtract(1,"day"))} className="w-8 h-8 rounded-full text-zinc-300 text-xl">&lsaquo;</button><span className="font-semibold text-sm text-zinc-50 capitalize">{date.isSame(moment(),"day") ? t("hoje") : date.format(formatoDiaMes(lang))}</span><button onClick={() => setDate(d => moment(d).add(1,"day"))} className="w-8 h-8 rounded-full text-zinc-300 text-xl">&rsaquo;</button></div>
      {profile && !profile.premium && <div className="mx-4 mt-1"><PlusBanner /></div>}
      <div className="mx-4 my-3 rounded-2xl bg-zinc-900 p-4"><div className="flex items-center justify-between mb-2"><span className="text-xs font-bold uppercase tracking-wide text-emerald-400">{t("calorias_restantes")}</span><span className={`text-lg font-extrabold ${restantes < 0 ? "text-red-400" : "text-zinc-50"}`}>{formatarNumero(restantes, lang, 0)} kcal</span></div><div className="h-2 rounded-full bg-zinc-800 overflow-hidden mb-3"><div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500" style={{ width: `${Math.min(100, Math.round((totalCal / ((metaCal + exCal) || 1)) * 100))}%` }}/></div><div className="grid grid-cols-3 text-center text-xs">{[["meta_dia", metaCal], ["consumido", totalCal], ["queimado", exCal]].map(([k, v]) => <div key={k}><div className="font-semibold text-zinc-100 text-sm">{formatarNumero(v, lang, 0)}</div><div className="text-zinc-500">{t(k)}</div></div>)}</div></div>

      {diario.length === 0 && ontem.length > 0 && (
        <button onClick={() => copiar(ontem, "dia")} disabled={copiando === "dia"} className="mx-4 mb-4 w-[calc(100%-2rem)] flex items-center justify-center gap-2 py-2.5 rounded-xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-300 disabled:opacity-50"><Copy size={16} />{t("copiar_dia_anterior")} ({ontem.length})</button>
      )}

      {showJejum && (<div className="mx-4 mb-4 bg-emerald-500/10 rounded-xl p-4 relative"><button onClick={() => setShowJejum(false)} className="absolute top-3 right-3 text-zinc-500"><X size={16}/></button><div className="text-emerald-800 text-xs font-bold bg-emerald-500/25 px-2 py-0.5 rounded inline-block mb-1">{t("novo_badge")}</div><div className="font-bold text-zinc-50 mb-1">{t("jejum_controle_titulo")}</div><p className="text-sm text-zinc-400 mb-2">{t("jejum_acompanhe_desc")}</p><Link to="/jejum" className="inline-block bg-emerald-600 text-white text-sm font-medium px-4 py-2 rounded-full">{t("jejum_comecar_agora")}</Link></div>)}

      {REFEICOES.map(refeicao => {
        const items = byRefeicao(diario, refeicao.value); const deOntem = byRefeicao(ontem, refeicao.value);
        const cal = items.reduce((s, r) => s + (r.calorias || 0), 0);
        return (
          <div key={refeicao.key} className="mx-4 mb-4">
            <div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t(refeicao.key)}</span><span className="font-bold text-zinc-50">{formatarNumero(cal, lang, 0)}</span></div>
            {items.map(item => (
              <button key={item.id} onClick={() => setEditando(item)} className="w-full text-left py-1.5 flex justify-between gap-3 active:opacity-70">
                <span className="min-w-0"><span className="block text-sm text-zinc-300">{item.alimento}</span>{item.quantidade && item.unidade && <span className="block text-xs text-zinc-500">{descreverPorcao(t, item.base, item.unidade, item.quantidade, fmt)}</span>}</span>
                <span className="flex-shrink-0 text-sm text-zinc-400">{formatarNumero(item.calorias, lang, 0)} cal</span>
              </button>
            ))}
            <div className="flex items-center gap-4 mt-1">
              <button onClick={() => setAdicionar({ refeicao })} className="text-emerald-500 text-sm font-semibold">{t("adicionar_alimento")}</button>
              {items.length > 0 && <button onClick={() => setSalvarRefeicao({ refeicao, itens: items, nome: "" })} className="flex items-center gap-1 text-zinc-400 text-xs font-semibold"><BookmarkPlus size={13} />{t("salvar_refeicao")}</button>}
              {items.length === 0 && deOntem.length > 0 && <button onClick={() => copiar(deOntem, refeicao.value, refeicao.value)} disabled={copiando === refeicao.value} className="flex items-center gap-1 text-zinc-400 text-xs font-semibold disabled:opacity-50"><Copy size={13} />{t("copiar_de_ontem")}</button>}
            </div>
          </div>
        );
      })}

      <div className="mx-4 mb-4">
        <div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t("exercicio")}</span><span className="font-bold text-zinc-50">{formatarNumero(exCal, lang, 0)}</span></div>
        {exercicios.map(ex => (
          <button key={ex.id} onClick={() => setExSelecionado(ex)} className="w-full text-left py-1.5 flex justify-between gap-3 active:opacity-70">
            <span className="min-w-0"><span className="block text-sm text-zinc-300">{ex.nome}</span><span className="block text-xs text-zinc-500">{[ex.duracao_minutos ? `${ex.duracao_minutos} min` : null, ex.series ? `${ex.series} × ${ex.repeticoes || "?"}${ex.carga_kg ? ` · ${fmt(ex.carga_kg)} kg` : ""}` : null].filter(Boolean).join(" · ")}</span></span>
            <span className="flex-shrink-0 text-sm text-zinc-400">{formatarNumero(ex.calorias_queimadas, lang, 0)} cal</span>
          </button>
        ))}
        <button onClick={() => setShowAddEx(true)} className="text-emerald-500 text-sm font-semibold mt-1">{t("adicionar_exercicio")}</button>
      </div>

      <div className="mx-4 mb-4">
        <div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t("add_agua")}</span><span className="text-sm text-zinc-400">{agua} / {metaAgua} {t("copos")}</span></div>
        <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden mb-2"><div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.min(100, Math.round((agua / metaAgua) * 100))}%` }} /></div>
        <div className="flex items-center gap-2"><button onClick={() => alterarAgua(1)} className="text-emerald-500 text-sm font-semibold">{t("adicionar_agua")}</button>{agua > 0 && <button onClick={() => alterarAgua(-1)} className="text-zinc-500 text-sm font-semibold ml-3">− 1</button>}</div>
      </div>

      <div className="mx-4 flex gap-3 mb-3"><button onClick={() => navigate("/nutricao")} className="flex-1 border border-zinc-700 rounded-full py-2 text-sm flex items-center justify-center gap-2 text-zinc-400">{t("nutricao")}</button><button onClick={() => setShowNotas(true)} className="flex-1 border border-zinc-700 rounded-full py-2 text-sm flex items-center justify-center gap-2 text-zinc-400">{t("notas")}{nota?.texto && <span className="w-1.5 h-1.5 bg-emerald-600 rounded-full"/>}</button></div>
      <div className="mx-4"><button onClick={abrirConcluir} className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-white font-bold" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}><CheckCircle2 size={18} />{t("concluir_dia")}</button></div>

      {adicionar && <AdicionarAlimento refeicao={adicionar.refeicao} inicial={adicionar.inicial} data={today} onClose={() => setAdicionar(null)} onSalvo={loadDiario} />}
      {editando && <EditarRegistro registro={editando} onClose={() => setEditando(null)} onAlterado={loadDiario} />}
      {salvarRefeicao && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setSalvarRefeicao(null)}>
          <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5" onClick={e => e.stopPropagation()}>
            <h3 className="font-bold text-lg text-zinc-50 mb-1">{t("salvar_refeicao")}</h3>
            <p className="text-xs text-zinc-500 mb-3">{t("salvar_refeicao_desc")}</p>
            <p className="text-xs text-zinc-400 mb-3">{salvarRefeicao.itens.map(i => i.alimento).join(", ")}</p>
            <input autoFocus maxLength={80} placeholder={t("salvar_refeicao_nome")} value={salvarRefeicao.nome} onChange={e => setSalvarRefeicao(s => ({ ...s, nome: e.target.value }))} className="bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-800 rounded-xl px-4 py-3 outline-none focus:border-emerald-500 mb-3" />
            <button onClick={confirmarSalvarRefeicao} disabled={!salvarRefeicao.nome.trim()} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50">{t("salvar")}</button>
          </div>
        </div>
      )}
      {showAddEx && <AdicionarExercicio data={today} pesoKg={profile?.peso_atual} onClose={() => setShowAddEx(false)} onSalvo={loadExercicios} />}

      {exSelecionado && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setExSelecionado(null)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}>
        <h3 className="font-bold text-lg text-zinc-50 mb-1">{exSelecionado.nome}</h3>
        <p className="text-sm text-zinc-400 mb-5">{exSelecionado.duracao_minutos || 0} min · {exSelecionado.calorias_queimadas} cal{exSelecionado.series ? ` · ${exSelecionado.series} × ${exSelecionado.repeticoes || "?"}${exSelecionado.carga_kg ? ` · ${fmt(exSelecionado.carga_kg)} kg` : ""}` : ""}</p>
        <button onClick={removerExercicio} disabled={removendo} className="w-full border-2 border-red-500 text-red-400 font-bold py-3 rounded-full disabled:opacity-60">{removendo ? t("removendo") : t("remover_registro")}</button>
        <button onClick={() => setExSelecionado(null)} className="w-full text-zinc-400 font-medium py-3 mt-1 text-sm">{t("cancelar")}</button>
      </div></div>)}

      {showNotas && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowNotas(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}><h3 className="font-bold text-lg mb-1">{t("notas")}</h3><p className="text-xs text-zinc-500 mb-3">{date.isSame(moment(),"day") ? t("hoje") : date.format(formatoDiaMes(lang))}</p><textarea value={notaTexto} onChange={e => setNotaTexto(e.target.value)} rows={4} placeholder={t("diario_como_foi_dia")} className="bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-800 rounded-xl px-4 py-3 resize-none"/><button onClick={handleSalvarNota} disabled={savingNota} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full mt-3 disabled:opacity-60">{savingNota ? t("salvando") : t("salvar")}</button></div></div>)}

      {concluir && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setConcluir(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6 text-center" onClick={e => e.stopPropagation()}>
        <CheckCircle2 size={40} className="mx-auto text-emerald-400 mb-3" />
        <h3 className="font-bold text-lg text-zinc-50 mb-2">{t("dia_concluido_titulo")}</h3>
        {totalCal === 0 ? <p className="text-sm text-zinc-400 mb-5">{t("dia_concluido_vazio")}</p> : projecao ? (<>
          <p className="text-sm text-zinc-400 mb-2">{t("projecao_texto")}</p>
          <p className="text-3xl font-extrabold text-zinc-50 mb-1">{fmt(exibirPeso(projecao))} {imperial ? "lb" : "kg"}</p>
          <p className="text-xs text-zinc-500 mb-5">{t("projecao_nota")}</p>
        </>) : <p className="text-sm text-zinc-400 mb-5">{t("projecao_sem_peso")}</p>}
        {totalCal > 0 && <label className="flex items-center justify-center gap-2 text-sm text-zinc-300 mb-4"><input type="checkbox" checked={compartilhar} onChange={e => setCompartilhar(e.target.checked)} className="w-4 h-4 accent-emerald-600" />{t("compartilhar_com_amigos")}</label>}
        <button onClick={fecharConcluir} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("entendi")}</button>
      </div></div>)}
    </div>
  );
}
