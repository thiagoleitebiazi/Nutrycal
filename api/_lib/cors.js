// Libera as chamadas vindas do app nativo (Capacitor), que roda em outra origem:
// iOS usa capacitor://localhost e Android usa https://localhost (androidScheme https).
// Arquivos em pastas começando com "_" não viram funções na Vercel.
const ORIGENS_PERMITIDAS = new Set([
  "https://nutrycal.vercel.app",
  "capacitor://localhost",
  "https://localhost",
]);

// Retorna true quando a requisição era um preflight OPTIONS e já foi respondida.
export function aplicarCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ORIGENS_PERMITIDAS.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
  }
  if (req.method === "OPTIONS") {
    res.status(204).end();
    return true;
  }
  return false;
}
