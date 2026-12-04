import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { buscarProdutoPorCodigo } from "@/lib/openFoodFacts";
import { useToast } from "@/components/ui/use-toast";
import { useTranslation } from "@/lib/i18n/LanguageContext";

const READER_ID = "leitor-codigo-barras";

export default function EscanearCodigo() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { lang, t } = useTranslation();
  const scannerRef = useRef(null);
  const lockRef = useRef(false);
  const [status, setStatus] = useState("iniciando");
  const [erro, setErro] = useState("");

  useEffect(() => {
    const scanner = new Html5Qrcode(READER_ID, {
      formatsToSupport: [
        Html5QrcodeSupportedFormats.EAN_13,
        Html5QrcodeSupportedFormats.EAN_8,
        Html5QrcodeSupportedFormats.UPC_A,
        Html5QrcodeSupportedFormats.UPC_E,
        Html5QrcodeSupportedFormats.CODE_128,
      ],
      verbose: false,
    });
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 260, height: 160 } },
        (decodedText) => handleScanSuccess(decodedText),
        () => {}
      )
      .then(() => setStatus("escaneando"))
      .catch(() => {
        setStatus("erro");
        setErro(t("scan_sem_camera"));
      });

    return () => {
      const s = scannerRef.current;
      if (s) {
        s.stop().then(() => s.clear()).catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleScanSuccess = async (decodedText) => {
    if (lockRef.current) return;
    lockRef.current = true;
    setStatus("buscando");
    try { scannerRef.current?.pause(true); } catch {}
    try {
      const produto = await buscarProdutoPorCodigo(decodedText, lang);
      if (!produto) {
        toast({ title: t("scan_produto_nao_encontrado") });
        lockRef.current = false;
        setStatus("escaneando");
        try { scannerRef.current?.resume(); } catch {}
        return;
      }
      navigate("/diario", { state: { alimentoEscaneado: produto } });
    } catch {
      toast({ title: t("scan_erro_buscar") });
      lockRef.current = false;
      setStatus("escaneando");
      try { scannerRef.current?.resume(); } catch {}
    }
  };

  return (
    <div className="min-h-screen bg-black flex flex-col max-w-sm mx-auto">
      <div className="flex items-center justify-between px-4 py-4 z-10">
        <button onClick={() => navigate(-1)} className="text-white"><ArrowLeft size={24} /></button>
        <span className="text-white font-bold text-sm">{t("scan_titulo")}</span>
        <div className="w-6" />
      </div>
      <div className="flex-1 relative flex items-center justify-center">
        <div id={READER_ID} className="w-full" />
        {status === "buscando" && (
          <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center gap-3">
            <Loader2 size={32} className="text-white animate-spin" />
            <span className="text-white text-sm">{t("scan_buscando_produto")}</span>
          </div>
        )}
        {status === "erro" && (
          <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <span className="text-white text-sm">{erro}</span>
            <button onClick={() => navigate("/diario")} className="bg-emerald-600 text-white font-bold px-4 py-2 rounded-full text-sm">{t("scan_adicionar_manualmente")}</button>
          </div>
        )}
      </div>
      <p className="text-zinc-400 text-xs text-center px-6 py-4">{t("scan_aponte_camera")}</p>
    </div>
  );
}
