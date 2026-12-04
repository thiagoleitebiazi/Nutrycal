import { useState, useEffect } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "@/lib/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import Logo from "@/components/Logo";

export default function Welcome() {
  const [current, setCurrent] = useState(0);
  const { t } = useTranslation();
  const slides = [
    { image: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=600&q=80",
      overlay: (<div className="absolute bottom-6 left-6 bg-black/50 backdrop-blur-sm rounded-xl p-4 text-white">
        <div className="flex items-center justify-between mb-2"><span className="font-bold text-sm">{t("proteinas")}</span><span className="text-xs text-zinc-300">7d</span></div>
        <div className="flex items-end gap-1 mb-1">{[4,5,6,7,6,7,8].map((h,i)=><div key={i} className="bg-cyan-400 rounded-sm w-5" style={{height:`${h*6}px`}}/>)}</div>
      </div>),
      title: t("slide1_titulo"), subtitle: t("slide1_sub") },
    { image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=600&q=80",
      overlay: (<div className="absolute bottom-6 left-6 bg-black/50 backdrop-blur-sm rounded-xl p-4 text-white">
        <div className="flex flex-col gap-2">{[{l:t("proteinas"),v:32,c:"#f59e0b"},{l:t("gorduras"),v:20,c:"#a855f7"},{l:t("carboidratos"),v:57,c:"#22c55e"}].map((m,i)=>(
          <div key={i} className="flex items-center gap-3"><div className="relative w-10 h-10">
            <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36"><circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="3"/><circle cx="18" cy="18" r="15" fill="none" stroke={m.c} strokeWidth="3" strokeDasharray={`${m.v*0.94} 100`} strokeLinecap="round"/></svg>
            <span className="absolute inset-0 flex items-center justify-center text-xs font-bold">{m.v}</span></div><span className="text-sm font-medium">{m.l}</span></div>))}</div></div>),
      title: t("slide2_titulo"), subtitle: t("slide2_sub") },
    { image: "https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80",
      overlay: (<div className="absolute inset-4 bg-zinc-900/90 rounded-2xl p-4">
        <div className="flex items-center gap-2 mb-2"><div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-white text-xs font-bold">N</div>
        <div><div className="text-emerald-600 font-bold text-sm">NutryCal</div><div className="text-xs text-zinc-400">Plus</div></div></div>
        <div className="text-lg font-bold text-zinc-100 mb-1">{t("saldo_dia")}</div>
        <div className="bg-zinc-950 rounded-xl p-3"><div className="text-sm font-semibold mb-1">{t("calorias")}</div>
        <div className="flex items-center gap-4"><div className="relative w-16 h-16">
          <svg className="w-16 h-16 -rotate-90" viewBox="0 0 36 36"><circle cx="18" cy="18" r="14" fill="none" stroke="#3f3f46" strokeWidth="3"/><circle cx="18" cy="18" r="14" fill="none" stroke="#059669" strokeWidth="3" strokeDasharray="55 100" strokeLinecap="round"/></svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-xs font-bold">1,250</span><span className="text-xs text-zinc-400">{t("kcal_livres")}</span></div></div>
        <div className="text-xs space-y-1"><div>{t("meta_dia")} 1.500</div><div>{t("consumido")} 650</div><div>{t("queimado")} 400</div></div></div></div></div>),
      title: t("slide3_titulo"), subtitle: t("slide3_sub") }
  ];
  useEffect(() => { const timer = setInterval(() => setCurrent(c => (c+1)%slides.length), 4000); return () => clearInterval(timer); }, [slides.length]);
  const slide = slides[current];
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/painel" replace />;
  return (
    <div className="min-h-screen bg-zinc-900 flex flex-col items-center px-6 py-8 max-w-sm mx-auto">
      <div className="text-center mb-6 flex flex-col items-center">
        <Logo size={44} className="mb-2" />
        <p className="text-zinc-400 text-sm mb-1">{t("bem_vindo_ao")}</p>
        <h1 className="text-3xl font-extrabold text-emerald-400">NutryCal</h1>
      </div>
      <div className="w-full relative rounded-2xl overflow-hidden mb-6" style={{ height: 320 }}>
        <AnimatePresence mode="wait">
          <motion.img key={current} src={slide.image} alt="" className="w-full h-full object-cover"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />
        </AnimatePresence>
        {slide.overlay}
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={current} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="text-center mb-4">
          <p className="text-xl font-bold text-zinc-50">{slide.title}</p>
          <p className="text-base text-zinc-400 mt-1">{slide.subtitle}</p>
        </motion.div>
      </AnimatePresence>
      <div className="flex gap-2 mb-8">
        {slides.map((_, i) => <button key={i} onClick={() => setCurrent(i)} className={`w-2 h-2 rounded-full transition-all ${i === current ? "bg-emerald-600 w-4" : "bg-zinc-700"}`} />)}
      </div>
      <Link to="/onboarding" className="w-full"><button className="w-full text-white font-bold py-4 rounded-2xl text-base mb-4" style={{ background: "linear-gradient(135deg, #10b981 0%, #06b6d4 100%)" }}>{t("registre_gratis")}</button></Link>
      <Link to="/entrar" className="text-emerald-600 font-semibold text-base">{t("entrar")}</Link>
      <p className="text-zinc-500 text-xs mt-auto pt-8">Versão 1.0.0</p>
    </div>
  );
}
