import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { atualizarPerfil } from "@/lib/usePerfil";
import { calcCalorias } from "@/lib/calorias";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export default function Metas() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t } = useTranslation();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({ calorias_meta: "", proteinas_meta: "", carboidratos_meta: "", gorduras_meta: "" });
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    base44.entities.UserProfile.filter({}).then(r => { if (r.length > 0) { setProfile(r[0]); setForm({ calorias_meta: r[0].calorias_meta || "", proteinas_meta: r[0].proteinas_meta || "", carboidratos_meta: r[0].carboidratos_meta || "", gorduras_meta: r[0].gorduras_meta || "" }); } }).catch(() => {});
  }, []);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const handleSave = async () => {
    if (!profile) return; setSaving(true);
    try {
      await base44.entities.UserProfile.update(profile.id, { calorias_meta: Number(form.calorias_meta) || 0, proteinas_meta: Number(form.proteinas_meta) || 0, carboidratos_meta: Number(form.carboidratos_meta) || 0, gorduras_meta: Number(form.gorduras_meta) || 0 }); await atualizarPerfil();
      toast({ title: t("metas_atualizadas_toast") }); navigate("/mais");
    } catch { toast({ title: t("erro_salvar") }); } finally { setSaving(false); }
  };
  const handleRecalcular = () => {
    if (!profile) return;
    const r = calcCalorias(profile);
    setForm({ calorias_meta: r.calorias, proteinas_meta: r.proteinas, carboidratos_meta: r.carboidratos, gorduras_meta: r.gorduras });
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
        {[["calorias_meta",`${t("calorias")} (cal)`],["proteinas_meta",`${t("proteinas")} (g)`],["carboidratos_meta",`${t("carboidratos")} (g)`],["gorduras_meta",`${t("gorduras")} (g)`]].map(([k,label]) => (
          <div key={k}><label className="text-sm text-zinc-400 mb-1 block">{label}</label><input type="number" value={form[k]} onChange={e => set(k, e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/></div>
        ))}
        <button onClick={handleRecalcular} className="w-full border-2 border-emerald-600 text-emerald-600 font-bold py-3 rounded-full">{t("metas_recalcular")}</button>
        <button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-60">{saving ? t("salvando") : t("metas_salvar")}</button>
      </div>
    </div>
  );
}
