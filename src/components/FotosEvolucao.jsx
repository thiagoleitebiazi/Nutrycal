import { useEffect, useRef, useState } from "react";
import { Camera, Trash2, X } from "lucide-react";
import moment from "moment";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { listarFotos, adicionarFoto, removerFoto, fotosNoAparelho } from "@/lib/fotosEvolucao";
import { formatarNumero, usaImperial, kgParaLb } from "@/lib/units";

// Fotos de evolução: grade por data, comparação "primeira x mais recente" e ampliação.
export default function FotosEvolucao({ pesoAtual }) {
  const { t, lang } = useTranslation(); const { toast } = useToast();
  const imperial = usaImperial(lang);
  const [fotos, setFotos] = useState([]); const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false); const [aberta, setAberta] = useState(null);
  const input = useRef(null);
  const carregar = () => listarFotos().then(setFotos).catch(() => toast({ title: t("erro_carregar_fotos") })).finally(() => setCarregando(false));
  useEffect(() => { carregar(); }, []);
  const peso = kg => kg ? `${formatarNumero(imperial ? kgParaLb(kg) : kg, lang)} ${imperial ? "lb" : "kg"}` : "";

  const enviar = async e => {
    const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
    setEnviando(true);
    try { await adicionarFoto(f, moment().format("YYYY-MM-DD"), pesoAtual); toast({ title: t("foto_salva") }); carregar(); }
    catch { toast({ title: t("erro_salvar") }); } finally { setEnviando(false); }
  };
  const apagar = async foto => {
    if (!window.confirm(t("confirmar_remover"))) return;
    try { await removerFoto(foto); setAberta(null); carregar(); } catch { toast({ title: t("erro_remover") }); }
  };
  const primeira = fotos[fotos.length - 1]; const recente = fotos[0];

  return (
    <div className="px-4">
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={enviar} />
      <button onClick={() => input.current?.click()} disabled={enviando} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed border-zinc-700 text-sm font-semibold text-zinc-200 mb-4 disabled:opacity-50"><Camera size={18} className="text-emerald-400" />{enviando ? t("salvando") : t("adicionar_foto_evolucao")}</button>
      {fotos.length >= 2 && (
        <div className="mb-4">
          <p className="text-xs font-bold uppercase tracking-wide text-zinc-500 mb-2">{t("comparar_fotos")}</p>
          <div className="grid grid-cols-2 gap-2">
            {[primeira, recente].map(f => (
              <button key={f.id} onClick={() => setAberta(f)} className="relative rounded-xl overflow-hidden aspect-[3/4] bg-zinc-900">
                <img src={f.url} alt="" className="w-full h-full object-cover" />
                <span className="absolute bottom-0 inset-x-0 bg-black/60 text-[11px] text-white px-2 py-1 text-left">{moment(f.data).format("DD/MM/YY")}{f.peso ? ` · ${peso(f.peso)}` : ""}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {carregando ? <p className="text-sm text-zinc-500 text-center py-6">{t("carregando")}</p> : fotos.length === 0 ? <p className="text-sm text-zinc-500 text-center py-6">{t("fotos_vazio")}</p> : (
        <div className="grid grid-cols-3 gap-1.5">
          {fotos.map(f => <button key={f.id} onClick={() => setAberta(f)} className="relative aspect-square rounded-lg overflow-hidden bg-zinc-900"><img src={f.url} alt="" className="w-full h-full object-cover" /><span className="absolute bottom-0 inset-x-0 bg-black/55 text-[10px] text-white px-1.5 py-0.5">{moment(f.data).format("DD/MM/YY")}</span></button>)}
        </div>
      )}
      {fotosNoAparelho() && <p className="text-[11px] text-zinc-500 mt-3">{t("salvo_no_aparelho")}</p>}
      {aberta && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col" onClick={() => setAberta(null)}>
          <div className="flex items-center justify-between p-4 text-white"><span className="text-sm">{moment(aberta.data).format("DD/MM/YYYY")}{aberta.peso ? ` · ${peso(aberta.peso)}` : ""}</span><button aria-label={t("cancelar")}><X size={24} /></button></div>
          <img src={aberta.url} alt="" className="flex-1 object-contain min-h-0" />
          <button onClick={e => { e.stopPropagation(); apagar(aberta); }} className="m-4 flex items-center justify-center gap-2 py-3 rounded-full border border-red-500 text-red-400 font-semibold"><Trash2 size={16} />{t("remover_registro")}</button>
        </div>
      )}
    </div>
  );
}
