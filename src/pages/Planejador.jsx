import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, ChevronLeft, ChevronRight, Trash2, ShoppingBasket, CalendarCheck, X } from "lucide-react";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import AdicionarAlimento, { REFEICOES } from "@/components/AdicionarAlimento";
import { PlanoRefeicoes } from "@/lib/entidade";
import { criarAlimento, criarItemPlano } from "@/lib/registros";
import { descreverPorcao, gramasTotais } from "@/lib/porcoes";
import { formatarNumero } from "@/lib/units";

// Planejador de refeições: monta a semana com antecedência, registra um dia
// planejado no diário com um toque e gera a lista de compras da semana.
export default function Planejador() {
  const navigate = useNavigate(); const { t, lang } = useTranslation(); const { toast } = useToast();
  const fmt = v => formatarNumero(v, lang, 1);
  const [inicioSemana, setInicioSemana] = useState(() => moment().startOf("isoWeek"));
  const [dia, setDia] = useState(() => moment().format("YYYY-MM-DD"));
  const [itens, setItens] = useState([]);
  const [adicionar, setAdicionar] = useState(null);
  const [lista, setLista] = useState(false); const [registrando, setRegistrando] = useState(false);
  const dias = Array.from({ length: 7 }, (_, i) => moment(inicioSemana).add(i, "days"));
  const semana = dias.map(d => d.format("YYYY-MM-DD"));
  const carregar = () => PlanoRefeicoes.filter({}, "data", 2000).then(setItens).catch(() => {});
  useEffect(() => { carregar(); }, []);

  const doDia = itens.filter(i => i.data === dia);
  const totalDia = doDia.reduce((s, i) => s + (i.calorias || 0), 0);
  const trocarSemana = delta => { const novo = moment(inicioSemana).add(delta, "weeks"); setInicioSemana(novo); setDia(novo.format("YYYY-MM-DD")); };

  const remover = async id => { try { await PlanoRefeicoes.delete(id); carregar(); } catch { toast({ title: t("erro_remover") }); } };
  const registrarDia = async () => {
    if (!doDia.length) return;
    setRegistrando(true);
    try {
      for (const i of doDia) { const { id, created_date, user_id, ...resto } = i; await criarAlimento(resto); }
      toast({ title: t("plano_registrado") });
    } catch { toast({ title: t("erro_salvar") }); } finally { setRegistrando(false); }
  };

  // Lista de compras: soma por alimento; o que dá para converter soma em g, o resto em porções.
  const compras = useMemo(() => {
    const m = new Map();
    for (const i of itens.filter(x => semana.includes(x.data))) {
      const k = (i.alimento || "").toLowerCase();
      const atual = m.get(k) || { nome: i.alimento, g: 0, porcoes: 0, vezes: 0 };
      const g = i.base ? gramasTotais(i.base, i.unidade, i.quantidade) : null;
      if (g != null) atual.g += g; else atual.porcoes += Number(i.quantidade) || 1;
      atual.vezes++; m.set(k, atual);
    }
    return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itens, inicioSemana]);

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto pb-8">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300" aria-label={t("voltar")}><ArrowLeft size={24} /></button><h1 className="font-bold text-zinc-50 text-lg">{t("planejador")}</h1><button onClick={() => setLista(true)} aria-label={t("lista_compras")} className="text-emerald-400"><ShoppingBasket size={22} /></button></div>
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <button onClick={() => trocarSemana(-1)} aria-label={t("semana_anterior")} className="w-8 h-8 rounded-full bg-zinc-900 text-zinc-300 flex items-center justify-center"><ChevronLeft size={18} /></button>
        <span className="text-sm font-semibold text-zinc-200">{dias[0].format("DD/MM")} – {dias[6].format("DD/MM")}</span>
        <button onClick={() => trocarSemana(1)} aria-label={t("proxima_semana")} className="w-8 h-8 rounded-full bg-zinc-900 text-zinc-300 flex items-center justify-center"><ChevronRight size={18} /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 px-4 mb-4">
        {dias.map(d => { const ds = d.format("YYYY-MM-DD"); const tem = itens.some(i => i.data === ds); return (
          <button key={ds} onClick={() => setDia(ds)} className={`flex flex-col items-center py-2 rounded-xl ${dia === ds ? "bg-emerald-600 text-white" : "bg-zinc-900 text-zinc-300"}`}>
            <span className="text-[10px] uppercase">{d.format("dd")}</span><span className="text-sm font-bold">{d.format("D")}</span><span className={`w-1 h-1 rounded-full mt-0.5 ${tem ? (dia === ds ? "bg-white" : "bg-emerald-400") : "bg-transparent"}`} />
          </button>
        ); })}
      </div>
      <div className="mx-4 mb-4 flex items-center justify-between text-sm"><span className="text-zinc-400 capitalize">{moment(dia).format("dddd, D MMM")}</span><span className="font-semibold text-zinc-100">{formatarNumero(totalDia, lang, 0)} kcal</span></div>
      {REFEICOES.map(r => { const doRef = doDia.filter(i => i.refeicao === r.value); return (
        <div key={r.value} className="mx-4 mb-4">
          <div className="flex items-center justify-between mb-1"><span className="font-bold text-zinc-50">{t(r.key)}</span><span className="text-sm text-zinc-400">{formatarNumero(doRef.reduce((s, i) => s + (i.calorias || 0), 0), lang, 0)}</span></div>
          {doRef.map(i => (
            <div key={i.id} className="flex items-center justify-between gap-3 py-1.5">
              <span className="min-w-0"><span className="block text-sm text-zinc-300">{i.alimento}</span>{i.quantidade && i.unidade && <span className="block text-xs text-zinc-500">{descreverPorcao(t, i.base, i.unidade, i.quantidade, fmt)}</span>}</span>
              <span className="flex items-center gap-3 flex-shrink-0"><span className="text-sm text-zinc-400">{formatarNumero(i.calorias, lang, 0)} cal</span><button onClick={() => remover(i.id)} aria-label={t("remover_registro")} className="text-zinc-600 hover:text-red-400"><Trash2 size={15} /></button></span>
            </div>
          ))}
          <button onClick={() => setAdicionar(r)} className="text-emerald-500 text-sm font-semibold mt-1">{t("planejar_alimento")}</button>
        </div>
      ); })}
      <div className="mx-4 mt-2">
        <button onClick={registrarDia} disabled={!doDia.length || registrando} className="w-full flex items-center justify-center gap-2 py-3 rounded-full text-white font-bold disabled:opacity-40" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}><CalendarCheck size={18} />{registrando ? t("salvando") : t("registrar_dia_planejado")}</button>
        {PlanoRefeicoes.estaNoAparelho() && <p className="text-[11px] text-zinc-500 mt-3 text-center">{t("salvo_no_aparelho")}</p>}
      </div>

      {adicionar && <AdicionarAlimento refeicao={adicionar} data={dia} onClose={() => setAdicionar(null)} onSalvo={carregar} salvar={criarItemPlano} mensagemSalvo="plano_item_adicionado" />}

      {lista && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setLista(false)}>
          <div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-5 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-1"><h3 className="font-bold text-lg text-zinc-50">{t("lista_compras")}</h3><button onClick={() => setLista(false)} aria-label={t("cancelar")} className="text-zinc-500"><X size={20} /></button></div>
            <p className="text-xs text-zinc-500 mb-3">{dias[0].format("DD/MM")} – {dias[6].format("DD/MM")}</p>
            {compras.length === 0 ? <p className="text-sm text-zinc-500 text-center py-6">{t("lista_compras_vazia")}</p> : (
              <ul className="space-y-1">
                {compras.map(c => (
                  <li key={c.nome} className="flex items-center justify-between py-2 border-b border-zinc-800 text-sm">
                    <label className="flex items-center gap-3 min-w-0"><input type="checkbox" className="w-4 h-4 accent-emerald-600 flex-shrink-0" /><span className="text-zinc-200">{c.nome}</span></label>
                    <span className="text-zinc-400 flex-shrink-0">{[c.g ? `${formatarNumero(c.g, lang, 0)} g` : null, c.porcoes ? `${formatarNumero(c.porcoes, lang)} ${t(c.porcoes === 1 ? "porcao_singular" : "porcao_plural")}` : null].filter(Boolean).join(" + ")}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
