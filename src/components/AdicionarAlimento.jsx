import { useEffect, useMemo, useState } from "react";
import { Search, Zap, Plus, ChevronLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { buscarProdutosPorNome } from "@/lib/openFoodFacts";
import { buscarAlimentosBrasileiros } from "@/lib/alimentosBrasileiros";
import { criarBase, baseDoRegistro, unidadesDisponiveis, unidadePadrao, quantidadePadrao, calcular, descreverPorcao } from "@/lib/porcoes";
import { criarAlimento } from "@/lib/registros";
import { formatarNumero } from "@/lib/units";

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

function Item({ nome, detalhe, onClick }) {
  return (
    <button onClick={onClick} className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-zinc-800 active:bg-zinc-800 flex items-center justify-between gap-3">
      <span className="text-sm text-zinc-100 min-w-0">{nome}</span>
      <span className="text-xs text-zinc-500 flex-shrink-0">{detalhe}</span>
    </button>
  );
}

// Tela de adicionar alimento: busca + recentes/frequentes/meus alimentos, escolha
// de porção (gramas ou porção da embalagem), adição rápida e alimento novo.
// "inicial" pode trazer um item pronto (código de barras, foto, receita) ou { manual: nome }.
// "salvar" (opcional) troca o destino: por padrão grava no diário; o planejador grava no plano.
export default function AdicionarAlimento({ refeicao, data, inicial, onClose, onSalvo, salvar, mensagemSalvo = "alimento_adicionado" }) {
  const { t, lang } = useTranslation();
  const { toast } = useToast();
  const fmt = v => formatarNumero(v, lang, 1);
  const [ref, setRef] = useState(refeicao);
  const [modo, setModo] = useState("lista");
  const [aba, setAba] = useState("recentes");
  const [query, setQuery] = useState(""); const [resultados, setResultados] = useState([]); const [buscando, setBuscando] = useState(false);
  const [historico, setHistorico] = useState([]); const [meus, setMeus] = useState([]);
  const [base, setBase] = useState(null); const [unidade, setUnidade] = useState("g"); const [quantidade, setQuantidade] = useState("100");
  const [rapida, setRapida] = useState({ nome: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "" });
  const [novo, setNovo] = useState({ nome: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "", salvar: true });
  const [salvando, setSalvando] = useState(false);

  const abrirPorcao = (b, un, qtd) => {
    const u = un && unidadesDisponiveis(b).includes(un) ? un : unidadePadrao(b);
    setBase(b); setUnidade(u); setQuantidade(String(qtd ?? quantidadePadrao(b, u))); setModo("porcao");
  };

  useEffect(() => {
    if (inicial?.manual !== undefined) { setNovo(n => ({ ...n, nome: inicial.manual })); setModo("novo"); return; }
    if (inicial) abrirPorcao(criarBase(inicial, inicial.unidadeKey === "unidade_100g" ? "100g" : "porcao"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    base44.entities.DiarioAlimentar.filter({}, "-created_date", 300).then(setHistorico).catch(() => {});
    base44.entities.AlimentoPersonalizado.filter({}, "-created_date", 100).then(setMeus).catch(() => {});
  }, []);

  useEffect(() => {
    if (query.trim().length < 2) { setResultados([]); setBuscando(false); return; }
    const locais = lang === "pt" ? buscarAlimentosBrasileiros(query) : [];
    setResultados(locais); setBuscando(true);
    const timer = setTimeout(() => {
      buscarProdutosPorNome(query, lang).then(api => {
        const vistos = new Set(locais.map(l => l.nome.toLowerCase()));
        setResultados([...locais, ...api.filter(p => !vistos.has(p.nome.toLowerCase()))]);
      }).catch(() => {}).finally(() => setBuscando(false));
    }, 400);
    return () => clearTimeout(timer);
  }, [query, lang]);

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
      toast({ title: t(mensagemSalvo) });
      onSalvo?.();
      onClose();
    } catch { toast({ title: t("erro_salvar") }); } finally { setSalvando(false); }
  };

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
    const v = { nome: novo.nome.trim(), calorias: Math.round(Number(novo.calorias)), proteinas: Number(novo.proteinas) || 0, carboidratos: Number(novo.carboidratos) || 0, gorduras: Number(novo.gorduras) || 0 };
    if (novo.salvar) base44.entities.AlimentoPersonalizado.create(v).catch(() => {});
    abrirPorcao(criarBase(v, "porcao"), "porcao", 1);
  };

  const Voltar = () => <button onClick={() => setModo("lista")} className="flex items-center gap-1 text-sm text-zinc-400 mb-3"><ChevronLeft size={16} />{t("diario_voltar")}</button>;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={onClose}>
      <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5 max-h-[88vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {modo === "porcao" && base && (<>
          {!inicial && <Voltar />}
          <h3 className="font-bold text-lg text-zinc-50 mb-3">{base.nome}</h3>
          <SeletorRefeicao valor={ref} onChange={setRef} t={t} />
          <div className="flex gap-2 mb-2">
            <input type="number" inputMode="decimal" min="0" step={unidade === "g" ? "1" : "0.5"} value={quantidade} onChange={e => setQuantidade(e.target.value)} aria-label={t("diario_quantidade")} className={`${campo} flex-1 text-lg font-bold`} />
            <div className="flex rounded-xl overflow-hidden border border-zinc-800">
              {unidadesDisponiveis(base).map(u => (
                <button key={u} onClick={() => { setUnidade(u); setQuantidade(String(quantidadePadrao(base, u))); }} className={`px-3 text-sm font-semibold ${unidade === u ? "bg-emerald-600 text-white" : "bg-zinc-950 text-zinc-400"}`}>{u === "g" ? "g" : t("porcao_singular")}</button>
              ))}
            </div>
          </div>
          <p className="text-xs text-zinc-500 mb-4 min-h-[1rem]">{unidade !== "g" ? descreverPorcao(t, base, unidade, quantidade, fmt) : ""}{base.porBase === "100g" && base.gramasPorcao ? `${unidade !== "g" ? " · " : ""}${t("porcao_singular")} = ${fmt(base.gramasPorcao)} g` : ""}</p>
          <div className="grid grid-cols-4 gap-2 text-center mb-5">
            {[["calorias", valores.calorias, ""], ["proteinas", valores.proteinas, "g"], ["carboidratos", valores.carboidratos, "g"], ["gorduras", valores.gorduras, "g"]].map(([k, v, u]) => (
              <div key={k} className="bg-zinc-950 rounded-xl py-2"><div className="font-bold text-zinc-50 text-sm">{fmt(v)}{u}</div><div className="text-[10px] text-zinc-500">{t(k)}</div></div>
            ))}
          </div>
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
          <div className="space-y-3">
            <input placeholder={t("nome_alimento")} value={novo.nome} onChange={e => setNovo(p => ({ ...p, nome: e.target.value }))} className={campo} />
            <div className="grid grid-cols-2 gap-2">{["calorias", "proteinas", "carboidratos", "gorduras"].map(k => <input key={k} type="number" inputMode="decimal" placeholder={k === "calorias" ? t("calorias") : `${t(k)} (g)`} value={novo[k]} onChange={e => setNovo(p => ({ ...p, [k]: e.target.value }))} className={campo} />)}</div>
            <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" checked={novo.salvar} onChange={e => setNovo(p => ({ ...p, salvar: e.target.checked }))} className="w-4 h-4 accent-emerald-600" /> {t("diario_salvar_reutilizar")}</label>
            <button onClick={salvarNovo} disabled={!novo.nome.trim() || novo.calorias === ""} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-50">{t("continuar")}</button>
          </div>
        </>)}

        {modo === "lista" && (<>
          <h3 className="font-bold text-lg text-zinc-50 mb-3">{t("adicionar")} · {t(ref.key)}</h3>
          <div className="relative mb-3"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" /><input autoFocus placeholder={t("diario_buscar_placeholder")} value={query} onChange={e => setQuery(e.target.value)} className={`${campo} pl-10`} /></div>
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button onClick={() => setModo("rapida")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-semibold text-zinc-200"><Zap size={16} className="text-amber-400" />{t("adicao_rapida")}</button>
            <button onClick={() => setModo("novo")} className="flex items-center justify-center gap-2 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm font-semibold text-zinc-200"><Plus size={16} className="text-emerald-400" />{t("criar_alimento")}</button>
          </div>
          {query.trim().length >= 2 ? (<>
            {buscando && <p className="text-sm text-zinc-500 text-center py-2">{t("busca_buscando")}</p>}
            {!buscando && resultados.length === 0 && <p className="text-sm text-zinc-500 text-center py-4">{t("diario_nenhum_resultado")}</p>}
            <div className="space-y-0.5">{resultados.map((r, i) => <Item key={i} nome={r.nome} detalhe={`${r.calorias} kcal/100 g`} onClick={() => abrirPorcao(criarBase(r, "100g"))} />)}</div>
          </>) : (<>
            <div className="flex gap-1.5 mb-2">
              {[["recentes", "recentes_titulo"], ["frequentes", "frequentes_titulo"], ["meus", "meus_alimentos"]].map(([id, k]) => (
                <button key={id} onClick={() => setAba(id)} className={`px-3 py-1.5 rounded-full text-xs font-semibold ${aba === id ? "bg-emerald-500/15 text-emerald-300" : "bg-zinc-950 text-zinc-400"}`}>{t(k)}</button>
              ))}
            </div>
            <div className="space-y-0.5 min-h-[8rem]">
              {aba === "recentes" && (recentes.length ? recentes.map(r => <Item key={r.id} nome={r.alimento} detalhe={`${r.calorias} kcal`} onClick={() => abrirPorcao(baseDoRegistro(r), r.unidade, r.quantidade)} />) : <p className="text-sm text-zinc-500 text-center py-6">{t("lista_vazia_recentes")}</p>)}
              {aba === "frequentes" && (frequentes.length ? frequentes.map(({ reg, vezes }) => <Item key={reg.id} nome={reg.alimento} detalhe={`${vezes}× · ${reg.calorias} kcal`} onClick={() => abrirPorcao(baseDoRegistro(reg), reg.unidade, reg.quantidade)} />) : <p className="text-sm text-zinc-500 text-center py-6">{t("lista_vazia_frequentes")}</p>)}
              {aba === "meus" && (meus.length ? meus.map(m => <Item key={m.id} nome={m.nome} detalhe={`${m.calorias} kcal`} onClick={() => abrirPorcao(criarBase(m, "porcao"), "porcao", 1)} />) : <p className="text-sm text-zinc-500 text-center py-6">{t("meus_alimentos_vazio")}</p>)}
            </div>
          </>)}
        </>)}
      </div>
    </div>
  );
}
