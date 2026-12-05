import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { atualizarPerfil } from "@/lib/usePerfil";
import { calcCalorias } from "@/lib/calorias";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";

const KCAL_POR_G = { proteinas_meta: 4, carboidratos_meta: 4, gorduras_meta: 9 };
const MACROS = [["proteinas_meta", "proteinas"], ["carboidratos_meta", "carboidratos"], ["gorduras_meta", "gorduras"]];
const campo = "bg-zinc-950 text-zinc-50 w-full border border-zinc-800 rounded-xl px-4 py-3 outline-none focus:border-emerald-500";

// Metas diárias: calorias, macros em gramas ou em % das calorias, e água.
export default function Metas() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t } = useTranslation();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ calorias_meta: "", proteinas_meta: "", carboidratos_meta: "", gorduras_meta: "", meta_agua: "" });
  const [modo, setModo] = useState("g");
  const [pct, setPct] = useState({ proteinas_meta: 20, carboidratos_meta: 50, gorduras_meta: 30 });
  const [saving, setSaving] = useState(false);

  const pctDeGramas = f => { const kcal = Number(f.calorias_meta) || 0; return Object.fromEntries(MACROS.map(([k]) => [k, kcal ? Math.round(((Number(f[k]) || 0) * KCAL_POR_G[k] / kcal) * 100) : 0])); };
  useEffect(() => {
    base44.entities.UserProfile.filter({}).then(r => {
      if (!r.length) return;
      const p = r[0]; setProfile(p);
      const f = { calorias_meta: p.calorias_meta || "", proteinas_meta: p.proteinas_meta || "", carboidratos_meta: p.carboidratos_meta || "", gorduras_meta: p.gorduras_meta || "", meta_agua: p.meta_agua || localStorage.getItem("meta_agua") || 8 };
      setForm(f); setPct(pctDeGramas(f));
    }).catch(() => {});
  }, []);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const gramasDePct = (k, kcal = form.calorias_meta) => Math.round(((Number(kcal) || 0) * (Number(pct[k]) || 0) / 100) / KCAL_POR_G[k]);
  const somaPct = MACROS.reduce((s, [k]) => s + (Number(pct[k]) || 0), 0);
  const trocarModo = m => { if (m === "pct") setPct(pctDeGramas(form)); else setForm(f => ({ ...f, ...Object.fromEntries(MACROS.map(([k]) => [k, gramasDePct(k)])) })); setModo(m); };

  const handleSave = async () => {
    if (!profile) return;
    if (modo === "pct" && somaPct !== 100) { toast({ title: t("metas_pct_soma_erro") }); return; }
    setSaving(true);
    const macros = Object.fromEntries(MACROS.map(([k]) => [k, modo === "pct" ? gramasDePct(k) : Number(form[k]) || 0]));
    const dados = { calorias_meta: Number(form.calorias_meta) || 0, ...macros };
    const agua = Number(form.meta_agua) || 8;
    localStorage.setItem("meta_agua", agua);
    try {
      try { await base44.entities.UserProfile.update(profile.id, { ...dados, meta_agua: agua }); }
      catch (err) { if (err?.code === "PGRST204") await base44.entities.UserProfile.update(profile.id, dados); else throw err; }
      await atualizarPerfil();
      toast({ title: t("metas_atualizadas_toast") }); navigate("/mais");
    } catch { toast({ title: t("erro_salvar") }); } finally { setSaving(false); }
  };
  const handleRecalcular = () => {
    if (!profile) return;
    const r = calcCalorias(profile);
    const f = { ...form, calorias_meta: r.calorias, proteinas_meta: r.proteinas, carboidratos_meta: r.carboidratos, gorduras_meta: r.gorduras };
    setForm(f); setPct(pctDeGramas(f));
    toast({ title: t("metas_recalculadas_toast") });
  };

  // Só mostra o formulário depois de carregar o perfil, para o que a pessoa digitar
  // não ser sobrescrito pelos valores que chegam do banco.
  if (!profile) return <div className="fixed inset-0 bg-zinc-950 flex items-center justify-center"><div className="w-8 h-8 border-4 border-zinc-700 border-t-emerald-500 rounded-full animate-spin" /></div>;
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("metas")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4 space-y-4">
        <p className="text-sm text-zinc-400">{t("metas_desc")}</p>
        <label className="block text-sm text-zinc-400">{t("calorias")} (kcal)<input type="number" inputMode="numeric" value={form.calorias_meta} onChange={e => set("calorias_meta", e.target.value)} className={`${campo} mt-1`} /></label>
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-zinc-200">{t("macros")}</span>
            <div className="flex rounded-full bg-zinc-900 p-0.5">{[["g", "metas_modo_gramas"], ["pct", "metas_modo_pct"]].map(([m, k]) => <button key={m} onClick={() => trocarModo(m)} className={`px-3 py-1 rounded-full text-xs font-semibold ${modo === m ? "bg-emerald-600 text-white" : "text-zinc-400"}`}>{t(k)}</button>)}</div>
          </div>
          <div className="space-y-3">
            {MACROS.map(([k, rot]) => modo === "g" ? (
              <label key={k} className="block text-sm text-zinc-400">{t(rot)} (g)<input type="number" inputMode="numeric" value={form[k]} onChange={e => set(k, e.target.value)} className={`${campo} mt-1`} /></label>
            ) : (
              <label key={k} className="block text-sm text-zinc-400">{t(rot)} (%) <span className="text-zinc-500">· {gramasDePct(k)} g</span><input type="number" inputMode="numeric" value={pct[k]} onChange={e => setPct(p => ({ ...p, [k]: e.target.value }))} className={`${campo} mt-1`} /></label>
            ))}
          </div>
          {modo === "pct" && <p className={`text-xs mt-2 ${somaPct === 100 ? "text-emerald-400" : "text-amber-400"}`}>{t("metas_pct_total")}: {somaPct}%</p>}
        </div>
        <label className="block text-sm text-zinc-400">{t("meta_agua_label")}<input type="number" inputMode="numeric" min="1" value={form.meta_agua} onChange={e => set("meta_agua", e.target.value)} className={`${campo} mt-1`} /></label>
        <button onClick={handleRecalcular} className="w-full border-2 border-emerald-600 text-emerald-500 font-bold py-3 rounded-full">{t("metas_recalcular")}</button>
        <button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-60">{saving ? t("salvando") : t("metas_salvar")}</button>
      </div>
    </div>
  );
}
