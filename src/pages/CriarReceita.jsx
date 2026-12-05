import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Search } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { buscarProdutosPorNome } from "@/lib/openFoodFacts";
import { buscarAlimentosBrasileiros } from "@/lib/alimentosBrasileiros";
import { apiUrl } from "@/lib/api";
import { nomeIngrediente } from "@/lib/ingredientes";

const NUTRIENTES_EXTRA = ["fibra", "acucar", "gordura_saturada", "colesterol", "sodio", "potassio"];

export default function CriarReceita() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t, lang } = useTranslation();
  const [nomeReceita, setNomeReceita] = useState("");
  const [porcoes, setPorcoes] = useState("1"); const [linkReceita, setLinkReceita] = useState(""); const [importando, setImportando] = useState(false); const [importada, setImportada] = useState(null);
  const [ingredientes, setIngredientes] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const [alimentoBase, setAlimentoBase] = useState(null);
  const [quantidade, setQuantidade] = useState("1");
  const [buscaQuery, setBuscaQuery] = useState(""); const [buscaResultados, setBuscaResultados] = useState([]); const [buscando, setBuscando] = useState(false);
  const [meusAlimentos, setMeusAlimentos] = useState([]);
  const [recentes, setRecentes] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!showPicker || alimentoBase) return;
    base44.entities.AlimentoPersonalizado.filter({}, "-created_date", 30).then(setMeusAlimentos).catch(() => {});
    base44.entities.DiarioAlimentar.filter({}, "-created_date", 60).then(r => {
      const vistos = new Set(); const lista = [];
      for (const item of r) { const k = item.alimento.toLowerCase(); if (vistos.has(k)) continue; vistos.add(k); lista.push(item); if (lista.length >= 8) break; }
      setRecentes(lista);
    }).catch(() => {});
  }, [showPicker, alimentoBase]);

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

  const fecharPicker = () => {
    setShowPicker(false); setAlimentoBase(null); setQuantidade("1");
    setBuscaQuery(""); setBuscaResultados([]); setMeusAlimentos([]); setRecentes([]);
  };
  const escolher = (item) => {
    setAlimentoBase({ nome: item.nome || item.alimento, calorias: Number(item.calorias) || 0, proteinas: Number(item.proteinas) || 0, carboidratos: Number(item.carboidratos) || 0, gorduras: Number(item.gorduras) || 0, ...Object.fromEntries(NUTRIENTES_EXTRA.map(k => [k, Number(item[k]) || 0])) });
    setQuantidade("1");
  };
  const confirmarIngrediente = () => {
    const qtd = Number(quantidade); if (!qtd) return;
    const item = { nome: alimentoBase.nome, calorias: Math.round(alimentoBase.calorias * qtd), proteinas: Math.round(alimentoBase.proteinas * qtd), carboidratos: Math.round(alimentoBase.carboidratos * qtd), gorduras: Math.round(alimentoBase.gorduras * qtd), ...Object.fromEntries(NUTRIENTES_EXTRA.map(k => [k, Math.round((alimentoBase[k] || 0) * qtd)])) };
    setIngredientes(p => [...p, item]);
    fecharPicker();
  };
  const removerIngrediente = (i) => setIngredientes(p => p.filter((_, idx) => idx !== i));

  const total = ingredientes.reduce((acc, ing) => {
    acc.calorias += ing.calorias; acc.proteinas += ing.proteinas; acc.carboidratos += ing.carboidratos; acc.gorduras += ing.gorduras;
    NUTRIENTES_EXTRA.forEach(k => { acc[k] = (acc[k] || 0) + (ing[k] || 0); });
    return acc;
  }, { calorias: 0, proteinas: 0, carboidratos: 0, gorduras: 0 });

  // Importar receita de um site (schema.org Recipe) via /api/search-food?receita_url=
  const importar = async () => {
    if (!/^https?:\/\//i.test(linkReceita.trim())) { toast({ title: t("receita_link_invalido") }); return; }
    setImportando(true);
    try {
      const token = await base44.auth.getAccessToken();
      const r = await fetch(apiUrl(`/api/search-food?receita_url=${encodeURIComponent(linkReceita.trim())}`), { headers: { Authorization: `Bearer ${token}` } });
      const j = await r.json();
      if (!r.ok) { toast({ title: t(j.error === "receita_nao_encontrada" ? "receita_nao_encontrada" : "receita_link_invalido") }); return; }
      setImportada(j); if (j.nome) setNomeReceita(j.nome); if (j.porcoes) setPorcoes(String(j.porcoes));
    } catch { toast({ title: t("receita_link_invalido") }); } finally { setImportando(false); }
  };
  const salvarComValoresDoSite = async () => {
    if (!importada?.nutricao) return;
    setSaving(true);
    try { await base44.entities.AlimentoPersonalizado.create({ nome: (nomeReceita || importada.nome || "Receita").trim(), ...importada.nutricao }); toast({ title: t("receita_salva_toast") }); navigate("/meus-alimentos"); }
    catch { toast({ title: t("erro_salvar") }); } finally { setSaving(false); }
  };
  const nomeDoIngrediente = s => nomeIngrediente(s);
  const buscarIngrediente = s => { setBuscaQuery(nomeDoIngrediente(s)); setShowPicker(true); };

  const handleSalvar = async () => {
    if (!nomeReceita.trim() || ingredientes.length === 0) { toast({ title: t("receita_precisa_nome_ingrediente") }); return; }
    const n = Math.max(1, Number(porcoes) || 1);
    const porPorcao = Object.fromEntries(Object.entries(total).map(([k, v]) => [k, k === "calorias" ? Math.round(v / n) : Math.round((v / n) * 10) / 10]));
    setSaving(true);
    try {
      await base44.entities.AlimentoPersonalizado.create({ nome: nomeReceita.trim(), ...porPorcao });
      toast({ title: t("receita_salva_toast") });
      navigate("/meus-alimentos");
    } catch { toast({ title: t("erro_salvar") }); } finally { setSaving(false); }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/meus-alimentos")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("criar_receita_titulo")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4 space-y-4">
        <div className="rounded-2xl bg-zinc-900 p-3">
          <p className="text-sm font-semibold text-zinc-100 mb-2">{t("importar_receita")}</p>
          <div className="flex gap-2"><input type="url" inputMode="url" placeholder="https://..." value={linkReceita} onChange={e => setLinkReceita(e.target.value)} className="flex-1 min-w-0 bg-zinc-950 text-zinc-50 placeholder:text-zinc-500 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm" /><button onClick={importar} disabled={importando || !linkReceita.trim()} className="bg-emerald-600 text-white text-sm font-bold px-4 rounded-xl disabled:opacity-40">{importando ? "…" : t("importar")}</button></div>
          {importada && (<div className="mt-3 space-y-2">
            {importada.nutricao && <div className="rounded-xl bg-zinc-950 p-3"><p className="text-xs text-zinc-400 mb-1">{t("receita_site_informa")}</p><p className="text-sm text-zinc-100 font-semibold">{importada.nutricao.calorias} kcal · P {importada.nutricao.proteinas} g · C {importada.nutricao.carboidratos} g · G {importada.nutricao.gorduras} g {t("por_porcao")}</p><button onClick={salvarComValoresDoSite} disabled={saving} className="mt-2 w-full border border-emerald-600 text-emerald-400 text-sm font-bold py-2 rounded-full disabled:opacity-50">{t("salvar_com_valores_site")}</button></div>}
            {importada.ingredientes?.length > 0 && <div><p className="text-xs text-zinc-400 mb-1">{t("receita_toque_ingrediente")}</p><div className="flex flex-wrap gap-1.5">{importada.ingredientes.map((ing, i) => <button key={i} onClick={() => buscarIngrediente(ing)} className="text-left text-xs bg-zinc-950 text-zinc-300 border border-zinc-800 rounded-lg px-2 py-1">{ing}</button>)}</div></div>}
          </div>)}
        </div>
        <input placeholder={t("receita_nome_placeholder")} value={nomeReceita} onChange={e => setNomeReceita(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3 font-semibold"/>
        <label className="flex items-center justify-between gap-3 text-sm text-zinc-400">{t("receita_rende_porcoes")}<input type="number" inputMode="numeric" min="1" value={porcoes} onChange={e => setPorcoes(e.target.value)} className="w-24 bg-zinc-900 text-zinc-50 border border-zinc-700 rounded-lg px-3 py-2 text-right" /></label>

        <div>
          <h2 className="font-bold text-zinc-50 mb-2">{t("receita_ingredientes_titulo")}</h2>
          {ingredientes.length === 0 ? <p className="text-sm text-zinc-500 py-2">{t("receita_sem_ingredientes")}</p> : (
            <div className="space-y-2 mb-2">{ingredientes.map((ing, i) => (
              <div key={i} className="flex items-center gap-3 bg-zinc-900 rounded-xl p-3 shadow-sm">
                <div className="flex-1"><div className="font-medium text-zinc-50 text-sm">{ing.nome}</div><div className="text-xs text-zinc-400">{ing.calorias} cal · P {ing.proteinas}g · C {ing.carboidratos}g · G {ing.gorduras}g</div></div>
                <button onClick={() => removerIngrediente(i)} className="text-zinc-500 flex-shrink-0"><Trash2 size={18}/></button>
              </div>
            ))}</div>
          )}
          <button onClick={() => setShowPicker(true)} className="w-full border-2 border-emerald-600 text-emerald-600 font-bold py-3 rounded-full flex items-center justify-center gap-2"><Plus size={18}/> {t("receita_adicionar_ingrediente")}</button>
        </div>

        <div className="bg-zinc-900 rounded-xl p-4 shadow-sm">
          <h2 className="font-bold text-zinc-50 mb-2">{t("receita_total_titulo")}</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div><span className="text-zinc-400">{t("calorias")}: </span><span className="font-bold">{total.calorias}</span></div>
            <div><span className="text-zinc-400">{t("proteinas")}: </span><span className="font-bold">{total.proteinas}g</span></div>
            <div><span className="text-zinc-400">{t("carboidratos")}: </span><span className="font-bold">{total.carboidratos}g</span></div>
            <div><span className="text-zinc-400">{t("gorduras")}: </span><span className="font-bold">{total.gorduras}g</span></div>
          </div>
        </div>

        <button onClick={handleSalvar} disabled={saving} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-60">{saving ? t("salvando") : t("receita_salvar")}</button>
      </div>

      {showPicker && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={fecharPicker}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6 max-h-[85vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        {alimentoBase ? (
          <>
            <h3 className="font-bold text-lg mb-3">{alimentoBase.nome}</h3>
            <div className="grid grid-cols-2 gap-2 text-sm mb-4">
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("calorias")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.calorias * (Number(quantidade) || 0))}</div></div>
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("proteinas")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.proteinas * (Number(quantidade) || 0))}g</div></div>
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("carboidratos")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.carboidratos * (Number(quantidade) || 0))}g</div></div>
              <div className="bg-zinc-950 rounded-lg px-3 py-2"><div className="text-zinc-400 text-xs">{t("gorduras")}</div><div className="font-bold text-zinc-50">{Math.round(alimentoBase.gorduras * (Number(quantidade) || 0))}g</div></div>
            </div>
            <label className="text-sm text-zinc-400 mb-1 block">{t("diario_quantidade")}</label>
            <input type="number" step="0.5" min="0" value={quantidade} onChange={e => setQuantidade(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border-2 border-emerald-500 rounded-lg px-4 py-3 mb-4"/>
            <button onClick={confirmarIngrediente} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("adicionar")}</button>
            <button onClick={() => setAlimentoBase(null)} className="w-full text-zinc-400 font-medium py-2 mt-1 text-sm">{t("diario_escolher_outro")}</button>
          </>
        ) : (
          <>
            <h3 className="font-bold text-lg mb-3">{t("receita_escolher_alimento")}</h3>
            <div className="relative mb-3"><Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500"/><input autoFocus placeholder={t("diario_buscar_placeholder")} value={buscaQuery} onChange={e => setBuscaQuery(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg pl-10 pr-4 py-3"/></div>
            {buscando && <p className="text-sm text-zinc-500 text-center py-2">{t("busca_buscando")}</p>}
            {!buscando && buscaQuery.trim().length >= 2 && buscaResultados.length === 0 && <p className="text-sm text-zinc-500 text-center py-2">{t("diario_nenhum_resultado")}</p>}
            {buscaResultados.length > 0 && (<div className="space-y-1 mb-4 max-h-56 overflow-y-auto">{buscaResultados.map((r,i) => (<button key={i} onClick={() => escolher(r)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 flex items-center justify-between gap-2"><span className="text-sm text-zinc-100">{r.nome}</span><span className="text-xs text-zinc-500 flex-shrink-0">{r.calorias} cal/100g</span></button>))}</div>)}
            {!buscaQuery && meusAlimentos.length > 0 && (<><div className="text-xs font-bold text-zinc-500 uppercase mb-2 mt-1">{t("meus_alimentos")}</div><div className="space-y-1 mb-4">{meusAlimentos.map((r,i) => (<button key={i} onClick={() => escolher(r)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 flex items-center justify-between gap-2"><span className="text-sm text-zinc-100">{r.nome}</span><span className="text-xs text-zinc-500 flex-shrink-0">{r.calorias} cal</span></button>))}</div></>)}
            {!buscaQuery && recentes.length > 0 && (<><div className="text-xs font-bold text-zinc-500 uppercase mb-2 mt-1">{t("recentes_titulo")}</div><div className="space-y-1 mb-4">{recentes.map((r,i) => (<button key={i} onClick={() => escolher(r)} className="w-full text-left px-3 py-2 rounded-lg hover:bg-zinc-800 flex items-center justify-between gap-2"><span className="text-sm text-zinc-100">{r.alimento}</span><span className="text-xs text-zinc-500 flex-shrink-0">{r.calorias} cal</span></button>))}</div></>)}
          </>
        )}
      </div></div>)}
    </div>
  );
}
