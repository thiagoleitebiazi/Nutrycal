import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const APP_URL = "https://nutrycal.vercel.app";
const REDIRECT_URI = `${APP_URL}/api/oauth/google-fit`;

async function handleStart(req, res) {
  const token = req.query.token;
  if (!token) { res.status(401).send("Não autenticado."); return; }

  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) { res.status(401).send("Sessão inválida."); return; }

  if (!process.env.GOOGLE_FIT_CLIENT_ID) { res.status(503).send("Integração com Google Fit ainda não configurada."); return; }

  const state = crypto.randomBytes(24).toString("hex");
  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  await supabaseAdmin.from("oauth_state").insert({ state, user_id: user.id, provider: "google_fit" });

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_FIT_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    access_type: "offline",
    // Força o Google a emitir um refresh_token mesmo se o usuário já tiver
    // autorizado antes; sem isso, reconexões não vêm com refresh_token.
    prompt: "consent",
    scope: "https://www.googleapis.com/auth/fitness.body.read",
    state,
  });
  res.writeHead(302, { Location: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}` });
  res.end();
}

async function handleCallback(req, res) {
  const { code, state, error: oauthError } = req.query;
  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (oauthError || !code || !state) {
    res.writeHead(302, { Location: `${APP_URL}/aplicativos-aparelhos?erro=google_fit` });
    res.end();
    return;
  }

  try {
    const { data: stateRow } = await supabaseAdmin.from("oauth_state").select("*").eq("state", state).eq("provider", "google_fit").single();
    if (!stateRow) { res.status(400).send("Sessão de conexão expirada. Volte ao app e tente novamente."); return; }
    await supabaseAdmin.from("oauth_state").delete().eq("state", state);

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_FIT_CLIENT_ID,
        client_secret: process.env.GOOGLE_FIT_CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code",
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok) throw new Error(tokenData.error_description || tokenData.error || "token exchange failed");

    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();
    await supabaseAdmin.from("conexoes_saude").upsert({
      user_id: stateRow.user_id,
      provider: "google_fit",
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_at: expiresAt,
      updated_date: new Date().toISOString(),
    }, { onConflict: "user_id,provider" });

    res.writeHead(302, { Location: `${APP_URL}/aplicativos-aparelhos?conectado=google_fit` });
    res.end();
  } catch (err) {
    console.error("google-fit callback error:", err.message);
    res.writeHead(302, { Location: `${APP_URL}/aplicativos-aparelhos?erro=google_fit` });
    res.end();
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).send("Method not allowed"); return; }
  try {
    // O Google redireciona de volta com "code" (ou "error"); nossa própria
    // tela envia "token" para iniciar o fluxo. Os dois nunca se sobrepõem.
    if (req.query.code || req.query.error) return handleCallback(req, res);
    return handleStart(req, res);
  } catch (err) {
    console.error("google-fit oauth error:", err.message);
    res.status(500).send("Não foi possível processar a conexão.");
  }
}
