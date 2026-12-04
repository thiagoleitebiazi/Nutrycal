import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, Image as ImageIcon, Loader2, RotateCcw } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";
import { apiUrl } from "@/lib/api";

const MAX_DIMENSAO = 1024;

function redimensionarParaBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = reject;
      img.onload = () => {
        let { width, height } = img;
        if (width > MAX_DIMENSAO || height > MAX_DIMENSAO) {
          const escala = MAX_DIMENSAO / Math.max(width, height);
          width = Math.round(width * escala);
          height = Math.round(height * escala);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width; canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
        resolve(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export default function FotoAlimento() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const cameraInputRef = useRef(null);
  const galeriaInputRef = useRef(null);
  const [preview, setPreview] = useState(null);
  const [analisando, setAnalisando] = useState(false);

  const handleArquivo = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await redimensionarParaBase64(file);
      setPreview(dataUrl);
    } catch {
      toast({ title: t("foto_erro_processar") });
    }
  };

  const handleAnalisar = async () => {
    if (!preview) return;
    setAnalisando(true);
    try {
      const base64 = preview.split(",")[1];
      const token = await base44.auth.getAccessToken();
      const res = await fetch(apiUrl("/api/analisar-foto"), {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image: base64, mediaType: "image/jpeg" }),
      });
      const data = await res.json();
      if (res.status === 402) { navigate("/premium"); return; }
      if (res.status === 503) { toast({ title: t("foto_nao_configurado") }); return; }
      if (res.status === 422 || data.error === "nao_identificado") { toast({ title: t("foto_nao_identificado") }); return; }
      if (!res.ok) throw new Error(data.error);
      navigate("/diario", { state: { alimentoEscaneado: { ...data, unidadeKey: "unidade_porcao_foto" } } });
    } catch {
      toast({ title: t("foto_erro_analisar") });
    } finally {
      setAnalisando(false);
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 z-10">
        <button onClick={() => navigate(-1)} className="text-white"><ArrowLeft size={24} /></button>
        <span className="text-white font-bold text-sm">{t("foto_titulo")}</span>
        <div className="w-6" />
      </div>

      <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleArquivo} />
      <input ref={galeriaInputRef} type="file" accept="image/*" className="hidden" onChange={handleArquivo} />

      <div className="flex-1 flex flex-col items-center justify-center px-6">
        {!preview && (
          <div className="w-full space-y-4">
            <button onClick={() => cameraInputRef.current?.click()} className="w-full flex flex-col items-center gap-2 bg-white/10 rounded-2xl py-8">
              <Camera size={32} className="text-white" />
              <span className="text-white font-medium text-sm">{t("foto_tirar")}</span>
            </button>
            <button onClick={() => galeriaInputRef.current?.click()} className="w-full flex flex-col items-center gap-2 bg-white/10 rounded-2xl py-8">
              <ImageIcon size={32} className="text-white" />
              <span className="text-white font-medium text-sm">{t("foto_escolher_galeria")}</span>
            </button>
          </div>
        )}
        {preview && (
          <div className="w-full">
            <img src={preview} alt="" className="w-full rounded-2xl mb-4 max-h-96 object-cover" />
            {!analisando ? (
              <div className="space-y-3">
                <button onClick={handleAnalisar} className="w-full bg-emerald-600 text-white font-bold py-4 rounded-full">{t("foto_analisar")}</button>
                <button onClick={() => setPreview(null)} className="w-full flex items-center justify-center gap-2 text-white/70 py-2 text-sm"><RotateCcw size={16} />{t("foto_trocar")}</button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3 py-4">
                <Loader2 size={28} className="text-white animate-spin" />
                <span className="text-white text-sm">{t("foto_analisando")}</span>
              </div>
            )}
          </div>
        )}
      </div>
      <p className="text-zinc-500 text-xs text-center px-6 py-4">{t("foto_aviso_estimativa")}</p>
    </div>
  );
}
