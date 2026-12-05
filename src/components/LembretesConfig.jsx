import { useEffect, useState } from "react";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { useToast } from "@/components/ui/use-toast";
import { Lembretes } from "@/lib/entidade";

// Lembretes com horário escolhido: refeições, pesagem e água. O servidor
// (api/cron.js?job=lembretes, disparado de hora em hora) envia a notificação no
// fuso da pessoa e não lembra de uma refeição que já foi registrada.
const PADROES = [
  { tipo: "cafe", hora: 8, dias: "0123456", ativo: false, k: "lembrete_cafe" },
  { tipo: "almoco", hora: 12, dias: "0123456", ativo: false, k: "lembrete_almoco" },
  { tipo: "lanche", hora: 16, dias: "0123456", ativo: false, k: "lembrete_lanche" },
  { tipo: "jantar", hora: 19, dias: "0123456", ativo: false, k: "lembrete_jantar" },
  { tipo: "agua", hora: 15, dias: "0123456", ativo: false, k: "lembrete_agua" },
  { tipo: "pesagem", hora: 7, dias: "1", ativo: false, k: "lembrete_pesagem" },
];
const DIAS = ["D", "S", "T", "Q", "Q", "S", "S"];
const HORAS = Array.from({ length: 19 }, (_, i) => i + 5);

export default function LembretesConfig({ notificacoesAtivas }) {
  const { t, lang } = useTranslation(); const { toast } = useToast();
  const [itens, setItens] = useState(PADROES);
  useEffect(() => {
    Lembretes.filter({}).then(r => setItens(PADROES.map(p => ({ ...p, ...(r.find(x => x.tipo === p.tipo) || {}) })))).catch(() => {});
  }, []);

  const salvar = async (tipo, mudanca) => {
    const atual = itens.find(i => i.tipo === tipo); const novo = { ...atual, ...mudanca };
    setItens(lista => lista.map(i => (i.tipo === tipo ? novo : i)));
    const dados = { tipo, hora: novo.hora, dias: novo.dias, ativo: novo.ativo, fuso: Intl.DateTimeFormat().resolvedOptions().timeZone || "America/Sao_Paulo", idioma: lang };
    try {
      if (atual.id) await Lembretes.update(atual.id, dados);
      else { const criado = await Lembretes.create(dados); setItens(lista => lista.map(i => (i.tipo === tipo ? { ...i, id: criado.id } : i))); }
    } catch { toast({ title: t("erro_salvar") }); }
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
      <div className="font-semibold text-zinc-50 text-sm mb-1">{t("lembretes_personalizados")}</div>
      <p className="text-xs text-zinc-400 mb-3">{notificacoesAtivas ? t("lembretes_personalizados_desc") : t("lembretes_ative_notificacoes")}</p>
      <div className="divide-y divide-zinc-800">
        {itens.map(i => (
          <div key={i.tipo} className="py-2.5">
            <div className="flex items-center gap-3">
              <span className="flex-1 text-sm text-zinc-100">{t(PADROES.find(p => p.tipo === i.tipo).k)}</span>
              <select value={i.hora} onChange={e => salvar(i.tipo, { hora: Number(e.target.value) })} aria-label={t("horario")} className="bg-zinc-950 text-zinc-100 text-sm border border-zinc-800 rounded-lg px-2 py-1.5">
                {HORAS.map(h => <option key={h} value={h}>{String(h).padStart(2, "0")}:00</option>)}
              </select>
              <button role="switch" aria-checked={i.ativo} aria-label={t(PADROES.find(p => p.tipo === i.tipo).k)} onClick={() => salvar(i.tipo, { ativo: !i.ativo })} className={`w-11 h-6 rounded-full relative transition-colors ${i.ativo ? "bg-emerald-600" : "bg-zinc-700"}`}><span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all ${i.ativo ? "left-[1.375rem]" : "left-0.5"}`} /></button>
            </div>
            {i.ativo && (
              <div className="flex gap-1 mt-2">
                {DIAS.map((d, idx) => { const on = i.dias.includes(String(idx)); return <button key={idx} onClick={() => { const dias = on ? i.dias.replace(String(idx), "") : [...i.dias, String(idx)].sort().join(""); if (dias) salvar(i.tipo, { dias }); }} className={`w-8 h-8 rounded-full text-xs font-bold ${on ? "bg-emerald-500/20 text-emerald-300" : "bg-zinc-950 text-zinc-500"}`}>{d}</button>; })}
              </div>
            )}
          </div>
        ))}
      </div>
      {Lembretes.estaNoAparelho() && <p className="text-[11px] text-amber-400/80 mt-2">{t("lembretes_aguardando_banco")}</p>}
    </div>
  );
}
