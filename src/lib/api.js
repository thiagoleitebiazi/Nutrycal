import { isNativePlatform } from "./platform";

// Endereço público do site. No app nativo (Capacitor) a página roda em
// https://localhost (Android) ou capacitor://localhost (iOS), então caminhos
// relativos como "/api/..." não chegam ao servidor.
export const WEB_URL = (import.meta.env.VITE_WEB_URL || "https://nutrycal.vercel.app").replace(/\/$/, "");

// Use em toda chamada às funções de /api.
export function apiUrl(path) {
  return isNativePlatform() ? `${WEB_URL}${path}` : path;
}

// Use em links que saem do app (e-mails de redefinição de senha, retornos de login).
export function webUrl() {
  return isNativePlatform() ? WEB_URL : window.location.origin;
}
