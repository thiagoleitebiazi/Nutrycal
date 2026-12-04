import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, ChefHat } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";

export default function MeusAlimentos() {
  const navigate = useNavigate(); const { toast } = useToast(); const { t } = useTranslation();
  const [lista, setLista] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [novo, setNovo] = useState({ nome: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "" });
  const carregar = () => base44.entities.AlimentoPersonalizado.filter({}, "-created_date", 100).then(setLista).catch(() => {});
  useEffect(() => { carregar(); }, []);
  const handleAdd = async () => {
    if (!novo.nome || !novo.calorias) return;
    await base44.entities.AlimentoPersonalizado.create({ nome: novo.nome, calorias: Number(novo.calorias), proteinas: Number(novo.proteinas || 0), carboidratos: Number(novo.carboidratos || 0), gorduras: Number(novo.gorduras || 0) });
    setNovo({ nome: "", calorias: "", proteinas: "", carboidratos: "", gorduras: "" }); setShowAdd(false); carregar();
  };
  const handleDelete = async (id) => {
    await base44.entities.AlimentoPersonalizado.delete(id); toast({ title: t("meus_alimentos_removido_toast") }); carregar();
  };
  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 bg-zinc-900 border-b border-zinc-800"><button onClick={() => navigate("/mais")} className="text-zinc-300"><ArrowLeft size={24}/></button><h1 className="font-bold text-zinc-50 text-lg">{t("meus_alimentos")}</h1><button onClick={() => setShowAdd(true)} className="text-emerald-600"><Plus size={22}/></button></div>
      <div className="flex-1 px-4 py-4">
        <p className="text-sm text-zinc-400 mb-4">{t("meus_alimentos_desc")}</p>
        <Link to="/criar-receita" className="w-full border-2 border-emerald-600 text-emerald-600 font-bold py-3 rounded-full flex items-center justify-center gap-2 mb-4"><ChefHat size={18}/> {t("criar_receita_btn")}</Link>
        {lista.length === 0 ? <p className="text-sm text-zinc-500 text-center py-8">{t("meus_alimentos_vazio")}</p> : (
          <div className="space-y-2">{lista.map(item => (
            <div key={item.id} className="flex items-center gap-3 bg-zinc-900 rounded-xl p-3 shadow-sm">
              <div className="flex-1"><div className="font-semibold text-zinc-50 text-sm">{item.nome}</div><div className="text-xs text-zinc-400">{item.calorias} cal · P {item.proteinas || 0}g · C {item.carboidratos || 0}g · G {item.gorduras || 0}g</div></div>
              <button onClick={() => handleDelete(item.id)} className="text-zinc-500 flex-shrink-0"><Trash2 size={18}/></button>
            </div>
          ))}</div>
        )}
      </div>
      {showAdd && (<div className="fixed inset-0 bg-black/50 z-50 flex items-end" onClick={() => setShowAdd(false)}><div className="w-full max-w-sm mx-auto bg-zinc-900 rounded-t-3xl p-6" onClick={e => e.stopPropagation()}>
        <h3 className="font-bold text-lg mb-4">{t("meus_alimentos_novo")}</h3>
        <div className="space-y-3">
          <input placeholder={t("nome_alimento")} value={novo.nome} onChange={e => setNovo(p=>({...p,nome:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 w-full border border-zinc-700 rounded-lg px-4 py-3"/>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder={t("calorias")} type="number" value={novo.calorias} onChange={e => setNovo(p=>({...p,calorias:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/>
            <input placeholder={`${t("proteinas")} (g)`} type="number" value={novo.proteinas} onChange={e => setNovo(p=>({...p,proteinas:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/>
            <input placeholder={`${t("carboidratos")} (g)`} type="number" value={novo.carboidratos} onChange={e => setNovo(p=>({...p,carboidratos:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/>
            <input placeholder={`${t("gorduras")} (g)`} type="number" value={novo.gorduras} onChange={e => setNovo(p=>({...p,gorduras:e.target.value}))} className="bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-lg px-4 py-3"/>
          </div>
          <button onClick={handleAdd} className="w-full bg-emerald-600 text-white font-bold py-3 rounded-full">{t("salvar")}</button>
        </div>
      </div></div>)}
    </div>
  );
}
