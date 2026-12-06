import { useCallback, useEffect, useRef, useState } from "react";
import { paisDoAparelho } from "@/lib/openFoodFacts";

// Busca por voz com o reconhecimento de fala do navegador (Chrome, Edge, Safari).
// Onde não existe (Firefox, WebView do Android), "disponivel" é false e o botão some.
const Reconhecimento = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const REGIAO_PADRAO = { pt: "BR", en: "US", es: "ES", fr: "FR", de: "DE" };

export function idiomaDaFala(lang) {
  return `${lang}-${paisDoAparelho(lang) || REGIAO_PADRAO[lang] || "US"}`;
}

// onTexto recebe o que foi dito (parcial enquanto fala, final no fim).
// onErro recebe "permissao" ou "falha".
export function useVoz({ lang, onTexto, onErro }) {
  const [ouvindo, setOuvindo] = useState(false);
  const rec = useRef(null);
  const retornos = useRef({ onTexto, onErro });
  retornos.current = { onTexto, onErro };

  useEffect(() => () => rec.current?.abort(), []);

  const parar = useCallback(() => rec.current?.stop(), []);

  const iniciar = useCallback(() => {
    if (!Reconhecimento || rec.current) return;
    const r = new Reconhecimento();
    r.lang = idiomaDaFala(lang);
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.continuous = false;
    r.onresult = e => {
      const texto = Array.from(e.results).map(x => x[0].transcript).join(" ").replace(/[.!?]+$/, "").trim();
      if (texto) retornos.current.onTexto?.(texto);
    };
    r.onerror = e => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      retornos.current.onErro?.(e.error === "not-allowed" || e.error === "service-not-allowed" ? "permissao" : "falha");
    };
    r.onend = () => { rec.current = null; setOuvindo(false); };
    rec.current = r;
    setOuvindo(true);
    try { r.start(); } catch { rec.current = null; setOuvindo(false); }
  }, [lang]);

  return { disponivel: !!Reconhecimento, ouvindo, iniciar, parar };
}
