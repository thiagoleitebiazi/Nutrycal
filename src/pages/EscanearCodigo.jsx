import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Loader2 } from "lucide-react";
import { Html5Qrcode, Html5QrcodeSupportedFormats, Html5QrcodeScannerState } from "html5-qrcode";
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
  const cameraFalhou = useRef(false);
  const desmontado = useRef(false);
  const [status, setStatus] = useState("iniciando");
  const [erro, setErro] = useState("");
  const [codigoDigitado, setCodigoDigitado] = useState("");
  const buscarDigitado = (e) => { e.preventDefault(); const c = codigoDigitado.replace(/\D/g, ""); if (c.length >= 8) handleScanSuccess(c); };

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
      // Usa o leitor nativo do sistema (BarcodeDetector) quando existir: mais rápido e preciso.
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
    });
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 260, height: 160 } },
        (decodedText) => handleScanSuccess(decodedText),
        () => {}
      )
      .then(() => {
        // Saiu da tela enquanto a câmera ainda abria: desliga a câmera.
        if (desmontado.current) { scanner.stop().then(() => scanner.clear()).catch(() => {}); return; }
        setStatus("escaneando");
      })
      .catch(() => {
        cameraFalhou.current = true;
        setStatus("erro");
        setErro(t("scan_sem_camera"));
      });

    return () => {
      desmontado.current = true;
      const s = scannerRef.current;
      if (!s) return;
      // stop() lança erro síncrono se a câmera não chegou a abrir (permissão negada,
      // sem câmera); sem esse cuidado o app inteiro quebrava ao sair da tela.
      try {
        const estado = s.getState?.();
        if (estado === Html5QrcodeScannerState.SCANNING || estado === Html5QrcodeScannerState.PAUSED) s.stop().then(() => s.clear()).catch(() => {});
        else s.clear();
      } catch {}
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
        // Ninguém cadastrou ainda: abre o cadastro com o código, que vai para a comunidade.
        toast({ title: t("scan_nao_encontrado_cadastrar") });
        navigate("/diario", { state: { alimentoEscaneado: { semNutricao: true, nome: "", barcode: String(decodedText).replace(/\D/g, "") } } });
        return;
      }
      navigate("/diario", { state: { alimentoEscaneado: produto } });
    } catch {
      toast({ title: t("scan_erro_buscar") });
      lockRef.current = false;
      setStatus(cameraFalhou.current ? "erro" : "escaneando");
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
            <button onClick={() => navigate("/diario", { state: { abrir: "alimento" } })} className="bg-emerald-600 text-white font-bold px-4 py-2 rounded-full text-sm">{t("scan_adicionar_manualmente")}</button>
          </div>
        )}
      </div>
      <p className="text-zinc-400 text-xs text-center px-6 pt-4">{t("scan_aponte_camera")}</p>
      <form onSubmit={buscarDigitado} className="flex gap-2 px-6 py-4 relative z-20">
        <input inputMode="numeric" value={codigoDigitado} onChange={e => setCodigoDigitado(e.target.value)} placeholder={t("scan_digitar_codigo")} className="flex-1 min-w-0 bg-zinc-900 text-zinc-50 placeholder:text-zinc-500 border border-zinc-700 rounded-xl px-4 py-3 text-sm" />
        <button type="submit" disabled={codigoDigitado.replace(/\D/g, "").length < 8 || status === "buscando"} className="bg-emerald-600 text-white font-bold px-4 rounded-xl text-sm disabled:opacity-50">{t("scan_buscar")}</button>
      </form>
    </div>
  );
}
