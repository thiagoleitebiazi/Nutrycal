import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { atualizarPerfil } from "@/lib/usePerfil";
import { calcCalorias } from "@/lib/calorias";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { usaImperial, kgParaLb, lbParaKg, cmParaFtIn, ftInParaCm } from "@/lib/units";
import { isPushSupported, getPushStatus, subscribeToPush, unsubscribeFromPush } from "@/lib/pushNotifications";
import { Bell } from "lucide-react";
import LembretesConfig from "@/components/LembretesConfig";
import { apiUrl } from "@/lib/api";

const ATIVIDADE_OPTIONS = [
  { value: "Não muito ativo", labelKey: "ativ_nao_muito_label" },
  { value: "Levemente ativo", labelKey: "ativ_leve_label" },
  { value: "Ativo", labelKey: "ativ_ativo_label" },
  { value: "Bastante ativo", labelKey: "ativ_bastante_label" },
];

export default function Configuracoes() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t, lang } = useTranslation();
  const imperial = usaImperial(lang);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(null);
  const [alturaFt, setAlturaFt] = useState(""); const [alturaIn, setAlturaIn] = useState("");
  const [pesoAtualLb, setPesoAtualLb] = useState(""); const [pesoMetaLb, setPesoMetaLb] = useState("");
  const [saving, setSaving] = useState(false);
  const [pushStatus, setPushStatus] = useState("checking");
  const [pushLoading, setPushLoading] = useState(false);
  const [testLoading, setTestLoading] = useState(false);
  useEffect(() => {
    if (isPushSupported()) getPushStatus().then(setPushStatus).catch(() => setPushStatus("unsupported"));
    else setPushStatus("unsupported");
  }, []);
  const handleTogglePush = async () => {
    setPushLoading(true);
    try {
      if (pushStatus === "subscribed") { await unsubscribeFromPush(); setPushStatus("not-subscribed"); toast({ title: t("lembretes_desativados") }); }
      else { await subscribeToPush(); setPushStatus("subscribed"); toast({ title: t("lembretes_ativados") }); }
    } catch (err) { toast({ title: err.message || t("erro_salvar") }); } finally { setPushLoading(false); }
  };
  const handleTestPush = async () => {
    setTestLoading(true);
    try {
      const token = await base44.auth.getAccessToken();
      const res = await fetch(apiUrl("/api/send-test-push"), { method: "POST", headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: t("lembretes_teste_enviado") });
    } catch (err) { toast({ title: err.message || t("erro_salvar") }); } finally { setTestLoading(false); }
  };
  useEffect(() => {
    base44.entities.UserProfile.filter({}).then(r => {
      if (r.length > 0) {
        setProfile(r[0]); setForm(r[0]);
        if (r[0].altura) { const { ft, inch } = cmParaFtIn(r[0].altura); setAlturaFt(String(ft)); setAlturaIn(String(inch)); }
        if (r[0].peso_atual) setPesoAtualLb(String(kgParaLb(r[0].peso_atual)));
        if (r[0].peso_meta) setPesoMetaLb(String(kgParaLb(r[0].peso_meta)));
      }
    }).catch(() => {});
  }, []);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const onAlturaFt = v => { setAlturaFt(v); set("altura", String(ftInParaCm(v, alturaIn))); };
  const onAlturaIn = v => { setAlturaIn(v); set("altura", String(ftInParaCm(alturaFt, v))); };
  const onPesoAtualLb = v => { setPesoAtualLb(v); set("peso_atual", v ? String(lbParaKg(v)) : ""); };
  const onPesoMetaLb = v => { setPesoMetaLb(v); set("peso_meta", v ? String(lbParaKg(v)) : ""); };
  const handleSave = async () => {
    if (!profile) return; setSaving(true);
    try {
      const metas = calcCalorias(form);
      await base44.entities.UserProfile.update(profile.id, { nome: form.nome, idade: Number(form.idade), altura: Number(form.altura), peso_atual: Number(form.peso_atual), peso_meta: Number(form.peso_meta), nivel_atividade: form.nivel_atividade, calorias_meta: metas.calorias, proteinas_meta: metas.proteinas, carboidratos_meta: metas.carboidratos, gorduras_meta: metas.gorduras }); await atualizarPerfil();
      toast({ title: t("config_dados_atualizados") }); navigate("/mais");
    } catch { toast({ title: t("erro_salvar") }); } finally { setSaving(false); }
  };
  if (!form) return null;
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("configuracoes")}</h1><div className="w-6"/></div>
      <div className="flex-1 px-4 py-4 space-y-4">
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_nome")}</label><input value={form.nome || ""} onChange={e => set("nome", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/></div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_idade")}</label><input type="number" value={form.idade || ""} onChange={e => set("idade", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/></div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_altura")} {imperial ? "(ft/in)" : "(cm)"}</label>{imperial ? (<div className="flex gap-2"><input type="number" placeholder="ft" value={alturaFt} onChange={e => onAlturaFt(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3"/><input type="number" placeholder="in" value={alturaIn} onChange={e => onAlturaIn(e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 flex-1 border border-zinc-700 rounded-lg px-4 py-3"/></div>) : (<input type="number" value={form.altura || ""} onChange={e => set("altura", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/>)}</div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_peso_atual")} ({imperial ? "lb" : "kg"})</label><input type="number" value={imperial ? pesoAtualLb : (form.peso_atual || "")} onChange={e => imperial ? onPesoAtualLb(e.target.value) : set("peso_atual", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/></div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_peso_meta")} ({imperial ? "lb" : "kg"})</label><input type="number" value={imperial ? pesoMetaLb : (form.peso_meta || "")} onChange={e => imperial ? onPesoMetaLb(e.target.value) : set("peso_meta", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/></div>
        <div><label className="text-sm text-zinc-400 mb-1 block">{t("campo_nivel_atividade")}</label><select value={form.nivel_atividade || ""} onChange={e => set("nivel_atividade", e.target.value)} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3">{ATIVIDADE_OPTIONS.map(o => <option key={o.value} value={o.value}>{t(o.labelKey)}</option>)}</select></div>
        <p className="text-xs text-zinc-500">{t("config_nota_metas")} <Link to="/metas" className="text-emerald-600 font-medium">{t("metas")}</Link>.</p>
        <button onClick={handleSave} disabled={saving} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full disabled:opacity-60">{saving ? t("salvando") : t("config_salvar")}</button>

        {pushStatus !== "unsupported" && (
          <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4 mt-2">
            <div className="flex items-center gap-2 mb-1"><Bell size={18} className="text-zinc-400"/><span className="font-semibold text-zinc-50 text-sm">{t("lembretes_titulo")}</span></div>
            <p className="text-xs text-zinc-400 mb-3">{t("lembretes_desc")}</p>
            {pushStatus === "denied" ? (
              <p className="text-xs text-red-500">{t("lembretes_negado")}</p>
            ) : (
              <>
                <button onClick={handleTogglePush} disabled={pushLoading || pushStatus === "checking"} className={`w-full font-bold py-2.5 rounded-full text-sm disabled:opacity-60 ${pushStatus === "subscribed" ? "border-2 border-red-400 text-red-500" : "bg-emerald-600 text-white"}`}>
                  {pushLoading ? t("salvando") : pushStatus === "subscribed" ? t("lembretes_desativar") : t("lembretes_ativar")}
                </button>
                {pushStatus === "subscribed" && (
                  <button onClick={handleTestPush} disabled={testLoading} className="w-full text-emerald-600 font-medium py-2 mt-2 text-sm disabled:opacity-60">{testLoading ? t("salvando") : t("lembretes_testar")}</button>
                )}
              </>
            )}
          </div>
        )}
        <LembretesConfig notificacoesAtivas={pushStatus === "subscribed"} />

        <Link to="/central-privacidade" className="w-full flex items-center justify-between bg-zinc-900 border border-zinc-800 rounded-lg px-4 py-3 mt-2"><span className="text-sm font-medium text-zinc-100">{t("central_privacidade")}</span><ChevronRight size={18} className="text-zinc-500"/></Link>
      </div>
    </div>
  );
}
