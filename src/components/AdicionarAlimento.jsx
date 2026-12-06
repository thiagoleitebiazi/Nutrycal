import { useEffect, useMemo, useState } from "react";
import { Search, Zap, Plus, ChevronLeft, ChevronDown, Loader2, Trash2, Mic } from "lucide-react";
import { useVoz } from "@/lib/voz";
import { interpretarFala, porcaoDaFala } from "@/lib/fala";
import { RefeicoesSalvas } from "@/lib/entidade";
import { base44 } from "@/api/base44Client";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { criarBase, baseDoRegistro, basePorPorcao, unidadesDisponiveis, unidadePadrao, quantidadePadrao, calcular, descreverPorcao } from "@/lib/porcoes";
import { criarAlimento, criarAlimentoPersonalizado } from "@/lib/registros";
import { compartilharAlimento, contarUso } from "@/lib/comunidade";
import { useBuscaAlimentos, baseDoItem, ultimaPorcao } from "@/lib/useBuscaAlimentos";
import { formatarNumero } from "@/lib/units";
import { SeletorPorcao, ResumoMacros, TabelaNutrientes, EtiquetaFonte, LINHAS_NUTRIENTES } from "@/components/PorcaoAlimento";

export const REFEICOES = [
  { key: "cafe_manha", value: "Café da manhã" },
  { key: "almoco", value: "Almoço" },
  { key: "jantar", value: "Jantar" },
  { key: "lanches", value: "Lanches" },
];

export function refeicaoDoHorario() {
  const h = new Date().getHours();
  return h >= 5 && h < 11 ? REFEICOES[0] : h >= 11 && h < 15 ? REFEICOES[1] : h >= 18 && h < 22 ? REFEICOES[2] : REFEICOES[3];
}

const campo = "bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-800 rounded-xl px-4 py-3 outline-none focus:border-emerald-500";

function SeletorRefeicao({ valor, onChange, t }) {
  return (
    <div className="grid grid-cols-4 gap-1.5 mb-4">
      {REFEICOES.map(r => (
        <button key={r.value} onClick={() => onChange(r)} className={`py-2 rounded-xl text-[11px] font-semibold ${valor?.value === r.value ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/50" : "bg-zinc-950 text-zinc-400 border border-zinc-800"}`}>{t(r.key)}</button>
      ))}
    </div>
  );
}

function Item({ nome, detalhe, fonte, t, onClick }) {
  return (
    <button onClick={onClick} className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-zinc-800 active:bg-zinc-800">
      <span className="block text-sm text-zinc-100">{nome}</span>
      <span className="flex items-center gap-1.5 mt-0.5 text-xs text-zinc-500">{fonte && <EtiquetaFonte fonte={fonte} t={t} />}<span className="truncate">{detalhe}</span></span>
    </button>
  );
}

// Resumo de um resultado na unidade padrão: "61 kcal · 1 colher de servir (45 g)".
function resumoItem(t, base, fmt) {
  const u = unidadePadrao(base); const q = quantidadePadrao(base, u);
  return `${calcular(base, u, q).calorias} kcal · ${descreverPorcao(t, base, u, q, fmt)}`;
}

const EXTRAS_FORM = LINHAS_NUTRIENTES.map(([k, rotulo, u]) => [k, rotulo, u]);
const NOVO_VAZIO = { nome: "", marca: "", porcaoNome: "", gramas: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "", salvar: true, compartilhar: true };

// Tela de adicionar alimento: busca (meus alimentos, tabela oficial, comunidade e
// produtos de marca), recentes/frequentes/meus, escolha da porção (gramas, porção
// da embalagem ou medida caseira), adição rápida e alimento novo.
// "inicial" pode trazer um item pronto (código de barras, foto, receita) ou { manual: nome, codigoBarras }.
// "salvar" (opcional) troca o destino: por padrão grava no diário; o planejador grava no plano.
export default function AdicionarAlimento({ refeicao, data, inicial, onClose, onSalvo, salvar, mensagemSalvo = "alimento_adicionado" }) {
  const { t, lang } = useTranslation();
  const { toast } = useToast();
  const fmt = v => formatarNumero(v, lang, 1);
  const [ref, setRef] = useState(refeicao);
  const [modo, setModo] = useState("lista");
  const [aba, setAba] = useState("recentes");
  const [query, setQuery] = useState("");
  const [historico, setHistorico] = useState([]); const [meus, setMeus] = useState([]);
  const [base, setBase] = useState(null); const [unidade, setUnidade] = useState("g"); const [quantidade, setQuantidade] = useState("100");
  const [rapida, setRapida] = useState({ nome: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "" });
  const [novo, setNovo] = useState(NOVO_VAZIO); const [extrasAbertos, setExtrasAbertos] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [salvas, setSalvas] = useState([]);
  const { resultados, buscandoRede, consultaValida, temMais, carregarMais } = useBuscaAlimentos(query, lang, meus);
  // Busca por voz: "duas fatias de pão" busca "pão" e guarda a porção dita.
  const [fala, setFala] = useState(null);
  const voz = useVoz({
    lang,
    onTexto: texto => { const f = interpretarFala(texto); setFala(f.quantidade != null ? f : null); setQuery(f.termo); },
    onErro: tipo => toast({ title: t(tipo === "permissao" ? "voz_sem_permissao" : "voz_falhou"), variant: "destructive" }),
  });
  // Abre com a porção dita por voz ou, se não houver, com a última usada deste alimento.
  const abrirComUltima = b => { const u = porcaoDaFala(b, fala) || ultimaPorcao(historico, b); abrirPorcao(b, u?.unidade, u?.quantidade); };

  const abrirPorcao = (b, un, qtd) => {
    const u = un && unidadesDisponiveis(b).includes(un) ? un : unidadePadrao(b);
    setBase(b); setUnidade(u); setQuantidade(String(qtd ?? quantidadePadrao(b, u))); setModo("porcao");
  };

  useEffect(() => {
    if (inicial?.manual !== undefined) { setNovo(n => ({ ...n, nome: inicial.manual })); setModo("novo"); return; }
    if (inicial) abrirPorcao(inicial.base || criarBase(inicial, inicial.unidadeKey === "unidade_100g" ? "100g" : "porcao"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    base44.entities.DiarioAlimentar.filter({}, "-created_date", 300).then(setHistorico).catch(() => {});
    base44.entities.AlimentoPersonalizado.filter({}, "-created_date", 100).then(setMeus).catch(() => {});
    RefeicoesSalvas.filter({}, "-created_date", 50).then(setSalvas).catch(() => {});
  }, []);

  const recentes = useMemo(() => {
    const vistos = new Set(); const lista = [];
    for (const r of historico) { const k = (r.alimento || "").toLowerCase(); if (!k || vistos.has(k)) continue; vistos.add(k); lista.push(r); if (lista.length >= 15) break; }
    return lista;
  }, [historico]);
  const frequentes = useMemo(() => {
    const cont = new Map();
    for (const r of historico) { const k = (r.alimento || "").toLowerCase(); if (!k) continue; const c = cont.get(k); if (c) c.vezes++; else cont.set(k, { vezes: 1, reg: r }); }
    return [...cont.values()].filter(c => c.vezes >= 2).sort((a, b) => b.vezes - a.vezes).slice(0, 15);
  }, [historico]);

  const valores = base ? calcular(base, unidade, quantidade) : null;

  const registrar = async (dados) => {
    setSalvando(true);
    try {
      const registro = { data, refeicao: ref.value, ...dados };
      await (salvar ? salvar(registro) : criarAlimento(registro));
      if (dados.base?.comunidadeId) contarUso(dados.base.comunidadeId);
      toast({ title: t(mensagemSalvo) });
      onSalvo?.();
      onClose();
    } catch { toast({ title: t("erro_salvar") }); } finally { setSalvando(false); }
  };

  // Refeição salva: registra todos os itens de uma vez na refeição e data escolhidas.
  const registrarRefeicaoSalva = async rs => {
    setSalvando(true);
    try {
      for (const item of rs.itens || []) { const registro = { data, refeicao: ref.value, ...item }; await (salvar ? salvar(registro) : criarAlimento(registro)); }
      toast({ title: t("refeicao_salva_adicionada").replace("{n}", String((rs.itens || []).length)) });
      onSalvo?.(); onClose();
    } catch { toast({ title: t("erro_salvar") }); } finally { setSalvando(false); }
  };
  const apagarRefeicaoSalva = async id => { try { await RefeicoesSalvas.delete(id); setSalvas(l => l.filter(x => x.id !== id)); } catch { toast({ title: t("erro_remover") }); } };

  const salvarPorcao = () => {
    if (!(Number(quantidade) > 0)) return;
    registrar({ alimento: base.nome, ...valores, quantidade: Number(quantidade), unidade, base });
  };
  const salvarRapida = () => {
    if (!(Number(rapida.calorias) > 0)) return;
    const v = { calorias: Math.round(Number(rapida.calorias)), proteinas: Number(rapida.proteinas) || 0, carboidratos: Number(rapida.carboidratos) || 0, gorduras: Number(rapida.gorduras) || 0 };
    registrar({ alimento: rapida.nome.trim() || t("adicao_rapida"), ...v, quantidade: 1, unidade: "porcao", base: criarBase({ nome: rapida.nome.trim() || t("adicao_rapida"), ...v }, "porcao") });
  };
  const salvarNovo = async () => {
    if (!novo.nome.trim() || !(Number(novo.calorias) >= 0) || novo.calorias === "") return;
    const valoresNovo = { calorias: Math.round(Number(novo.calorias)), proteinas: Number(novo.proteinas) || 0, carboidratos: Number(novo.carboidratos) || 0, gorduras: Number(novo.gorduras) || 0 };
    for (const [k] of EXTRAS_FORM) valoresNovo[k] = Number(novo[k]) || 0;
    const gramas = Number(novo.gramas) > 0 ? Number(novo.gramas) : null;
    const marca = novo.marca.trim();
    const nome = marca ? `${novo.nome.trim()} (${marca})` : novo.nome.trim();
    setSalvando(true);
    if (novo.salvar) {
      const { calorias, proteinas, carboidratos, gorduras, fibra, acucar, gordura_saturada, colesterol, sodio, potassio } = valoresNovo;
      try {
        const m = await criarAlimentoPersonalizado({ nome, calorias, proteinas, carboidratos, gorduras, fibra, acucar, gordura_saturada, colesterol, sodio, potassio, gramas_porcao: gramas });
        if (m) setMeus(l => [m, ...l]);
      } catch { toast({ title: t("erro_salvar") }); }
    }
    if (novo.compartilhar) {
      const r = await compartilharAlimento({ nome: novo.nome, marca, codigoBarras: inicial?.codigoBarras, porcaoNome: novo.porcaoNome, gramasPorcao: gramas, valores: valoresNovo, lang }).catch(() => "erro");
      if (r === "ok" || r === "implausivel") toast({ title: t(r === "ok" ? "compartilhado_obrigado" : "compartilhado_nao") });
    }
    setSalvando(false);
    abrirPorcao(basePorPorcao({ nome, ...valoresNovo }, gramas), "porcao", 1);
  };

  const Voltar = () => <button onClick={() => setModo("lista")} className="flex items-center gap-1 text-sm text-zinc-400 mb-3"><ChevronLeft size={16} />{t("diario_voltar")}</button>;
  const numero = (k, placeholder, cls = "") => <input key={k} type="number" inputMode="decimal" min="0" placeholder={placeholder} value={novo[k] ?? ""} onChange={e => setNovo(p => ({ ...p, [k]: e.target.value }))} className={`${campo} ${cls}`} />;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5 max-h-[88vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {modo === "porcao" && base && (<>
          {!inicial && <Voltar />}
          <h3 className="font-bold text-lg text-zinc-50 mb-1">{base.nome}</h3>
          <div className="mb-3 min-h-[1rem]"><EtiquetaFonte fonte={base.fonte} t={t} /></div>
          <SeletorRefeicao valor={ref} onChange={setRef} t={t} />
          <SeletorPorcao base={base} unidade={unidade} quantidade={quantidade} onUnidade={setUnidade} onQuantidade={setQuantidade} t={t} fmt={fmt} />
          <ResumoMacros valores={valores} t={t} fmt={fmt} />
          <TabelaNutrientes valores={valores} t={t} fmt={fmt} />
          <button onClick={salvarPorcao} disabled={salvando || !(Number(quantidade) > 0)} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50">{t("adicionar")}</button>
        </>)}

        {modo === "rapida" && (<>
          <Voltar />
          <h3 className="font-bold text-lg text-zinc-50 mb-1">{t("adicao_rapida")}</h3>
          <p className="text-xs text-zinc-500 mb-3">{t("adicao_rapida_desc")}</p>
          <SeletorRefeicao valor={ref} onChange={setRef} t={t} />
          <div className="space-y-3">
            <input type="number" inputMode="numeric" placeholder={`${t("calorias")} (kcal) *`} value={rapida.calorias} onChange={e => setRapida(p => ({ ...p, calorias: e.target.value }))} className={campo} />
            <div className="grid grid-cols-3 gap-2">{["proteinas", "carboidratos", "gorduras"].map(k => <input key={k} type="number" inputMode="decimal" placeholder={`${t(k)} (g)`} value={rapida[k]} onChange={e => setRapida(p => ({ ...p, [k]: e.target.value }))} className={`${campo} text-sm px-3`} />)}</div>
            <input placeholder={t("adicao_rapida_nome_opcional")} value={rapida.nome} onChange={e => setRapida(p => ({ ...p, nome: e.target.value }))} className={campo} />
            <button onClick={salvarRapida} disabled={salvando || !(Number(rapida.calorias) > 0)} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50">{t("adicionar")}</button>
          </div>
        </>)}

        {modo === "novo" && (<>
          {inicial?.manual === undefined && <Voltar />}
          <h3 className="font-bold text-lg text-zinc-50 mb-1">{t("criar_alimento")}</h3>
          <p className="text-xs text-zinc-500 mb-3">{t("criar_alimento_desc")}</p>
          {inicial?.codigoBarras && <p className="text-xs text-zinc-400 mb-3">{t("codigo_barras_label")}: <span className="font-mono text-zinc-200">{inicial.codigoBarras}</span></p>}
          <div className="space-y-3">
            <input placeholder={t("nome_alimento")} value={novo.nome} onChange={e => setNovo(p => ({ ...p, nome: e.target.value }))} className={campo} />
            <input placeholder={t("marca_opcional")} value={novo.marca} onChange={e => setNovo(p => ({ ...p, marca: e.target.value }))} className={campo} />
            <div className="grid grid-cols-2 gap-2">
              <input placeholder={t("porcao_nome_placeholder")} value={novo.porcaoNome} onChange={e => setNovo(p => ({ ...p, porcaoNome: e.target.value }))} className={`${campo} text-sm px-3`} />
              {numero("gramas", t("porcao_gramas_placeholder"), "text-sm px-3")}
            </div>
            <div className="grid grid-cols-2 gap-2">{["calorias", "proteinas", "carboidratos", "gorduras"].map(k => numero(k, k === "calorias" ? `${t("calorias")} (kcal)` : `${t(k)} (g)`))}</div>
            <button type="button" onClick={() => setExtrasAbertos(a => !a)} className="w-full flex items-center justify-center gap-1 text-xs font-semibold text-emerald-400 py-1">
              {t(extrasAbertos ? "menos_nutrientes" : "mais_nutrientes")}<ChevronDown size={14} className={`transition-transform ${extrasAbertos ? "rotate-180" : ""}`} />
            </button>
            {extrasAbertos && <div className="grid grid-cols-2 gap-2">{EXTRAS_FORM.map(([k, rotulo, u]) => numero(k, `${t(rotulo)} (${u})`, "text-xs px-3"))}</div>}
            <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" checked={novo.salvar} onChange={e => setNovo(p => ({ ...p, salvar: e.target.checked }))} className="w-4 h-4 accent-emerald-600" /> {t("diario_salvar_reutilizar")}</label>
            <label className="flex items-start gap-2 text-sm text-zinc-400"><input type="checkbox" checked={novo.compartilhar} onChange={e => setNovo(p => ({ ...p, compartilhar: e.target.checked }))} className="w-4 h-4 mt-0.5 accent-emerald-600" /><span>{t("compartilhar_comunidade")}<span className="block text-[11px] text-zinc-500">{t("compartilhar_comunidade_desc")}</span></span></label>
            <button onClick={salvarNovo} disabled={salvando || !novo.nome.trim() || novo.calorias === ""} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50">{t("continuar")}</button>
          </div>
        </>)}

        {modo === "lista" && (<>
          <h3 className="font-bold text-lg text-zinc-50 mb-3">{t("adicionar")} · {t(ref.key)}</h3>
          <div className="relative mb-3">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input autoFocus placeholder={voz.ouvindo ? t("voz_ouvindo") : t("diario_buscar_placeholder")} value={query} onChange={e => { setQuery(e.target.value); setFala(null); }} className={`${campo} pl-10 ${voz.disponivel ? "pr-12" : ""}`} />
            {voz.disponivel && (
              <button type="button" onClick={voz.ouvindo ? voz.parar : voz.iniciar} aria-label={t(voz.ouvindo ? "voz_parar" : "voz_buscar")} aria-pressed={voz.ouvindo}
                className={`absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${voz.ouvindo ? "bg-emerald-600 text-white animate-pulse" : "text-zinc-400 hover:text-emerald-400"}`}>
                <Mic size={18} />
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button onClick={() => setModo("rapida")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-semibold text-zinc-200"><Zap size={16} className="text-amber-400" />{t("adicao_rapida")}</button>
            <button onClick={() => { setNovo({ ...NOVO_VAZIO, nome: query.trim() }); setModo("novo"); }} className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-semibold text-zinc-200"><Plus size={16} className="text-emerald-400" />{t("criar_alimento")}</button>
          </div>
          {consultaValida ? (<>
            <div className="space-y-0.5">{resultados.map((r, i) => { const b = baseDoItem(r); return <Item key={`${r.fonte}-${i}-${r.nome}`} nome={r.nome} detalhe={resumoItem(t, b, fmt)} fonte={r.fonte} t={t} onClick={() => abrirComUltima(b)} />; })}</div>
            {!buscandoRede && temMais && <button onClick={carregarMais} className="w-full mt-2 py-2.5 rounded-xl border border-zinc-800 text-sm font-semibold text-emerald-400">{t("ver_mais_produtos")}</button>}
            {buscandoRede && <p className="flex items-center justify-center gap-2 text-xs text-zinc-500 py-3"><Loader2 size={14} className="animate-spin" />{t("buscando_produtos")}</p>}
            {!buscandoRede && resultados.length === 0 && <p className="text-sm text-zinc-500 text-center py-4">{t("diario_nenhum_resultado")}</p>}
            <p className="text-[10px] text-zinc-600 text-center mt-3 leading-snug">{t("fontes_dados")}</p>
          </>) : (<>
            <div className="flex gap-1.5 mb-2 overflow-x-auto">
              {[["recentes", "recentes_titulo"], ["frequentes", "frequentes_titulo"], ["meus", "meus_alimentos"], ["refeicoes", "refeicoes_salvas_tab"]].map(([id, k]) => (
                <button key={id} onClick={() => setAba(id)} className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap flex-shrink-0 ${aba === id ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-950 text-zinc-400"}`}>{t(k)}</button>
              ))}
            </div>
            <div className="space-y-0.5 min-h-[8rem]">
              {aba === "recentes" && (recentes.length ? recentes.map(r => <Item key={r.id} nome={r.alimento} t={t} detalhe={`${r.calorias} kcal${r.quantidade && r.unidade ? ` · ${descreverPorcao(t, baseDoRegistro(r), r.unidade, r.quantidade, fmt)}` : ""}`} onClick={() => abrirPorcao(baseDoRegistro(r), r.unidade, r.quantidade)} />) : <p className="text-sm text-zinc-500 text-center py-6">{t("lista_vazia_recentes")}</p>)}
              {aba === "frequentes" && (frequentes.length ? frequentes.map(({ reg, vezes }) => <Item key={reg.id} nome={reg.alimento} t={t} detalhe={`${vezes}× · ${reg.calorias} kcal`} onClick={() => abrirPorcao(baseDoRegistro(reg), reg.unidade, reg.quantidade)} />) : <p className="text-sm text-zinc-500 text-center py-6">{t("lista_vazia_frequentes")}</p>)}
              {aba === "refeicoes" && (salvas.length ? salvas.map(rs => (
                <div key={rs.id} className="flex items-center gap-1">
                  <div className="flex-1 min-w-0"><Item nome={rs.nome} t={t} detalhe={`${(rs.itens || []).length} ${t("itens_label")} · ${Math.round((rs.itens || []).reduce((s, i) => s + (Number(i.calorias) || 0), 0))} kcal`} onClick={() => !salvando && registrarRefeicaoSalva(rs)} /></div>
                  <button onClick={() => apagarRefeicaoSalva(rs.id)} aria-label={t("remover_registro")} className="p-2 text-zinc-600 hover:text-red-400"><Trash2 size={16} /></button>
                </div>
              )) : <p className="text-sm text-zinc-500 text-center py-6">{t("refeicoes_salvas_vazio")}</p>)}
              {aba === "meus" && (meus.length ? meus.map(m => { const b = basePorPorcao(m, m.gramas_porcao); return <Item key={m.id} nome={m.nome} t={t} detalhe={resumoItem(t, b, fmt)} onClick={() => abrirPorcao(b)} />; }) : <p className="text-sm text-zinc-500 text-center py-6">{t("meus_alimentos_vazio")}</p>)}
            </div>
          </>)}
        </>)}
      </div>
    </div>
  );
}
