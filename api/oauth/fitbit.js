import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const APP_URL = "https://nutrycal.vercel.app";
const REDIRECT_URI = `${APP_URL}/api/oauth/fitbit`;

function base64url(buffer) {
  return buffer.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function handleStart(req, res) {
  const token = req.query.token;
  if (!token) { res.status(401).send("Não autenticado."); return; }

  const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) { res.status(401).send("Sessão inválida."); return; }

  if (!process.env.FITBIT_CLIENT_ID) { res.status(503).send("Integração com Fitbit ainda não configurada."); return; }

  const state = crypto.randomBytes(24).toString("hex");
  // Fitbit exige PKCE em apps novos.
  const codeVerifier = base64url(crypto.randomBytes(32));
  const codeChallenge = base64url(crypto.createHash("sha256").update(codeVerifier).digest());

  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  await supabaseAdmin.from("oauth_state").insert({ state, user_id: user.id, provider: "fitbit", code_verifier: codeVerifier });

  const params = new URLSearchParams({
    response_type: "code",
    client_id: process.env.FITBIT_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    scope: "weight",
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    state,
  });
  res.writeHead(302, { Location: `https://www.fitbit.com/oauth2/authorize?${params.toString()}` });
  res.end();
}

async function handleCallback(req, res) {
  const { code, state, error: oauthError } = req.query;
  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  if (oauthError || !code || !state) {
    res.writeHead(302, { Location: `${APP_URL}/aplicativos-aparelhos?erro=fitbit` });
    res.end();
    return;
  }

  try {
    const { data: stateRow } = await supabaseAdmin.from("oauth_state").select("*").eq("state", state).eq("provider", "fitbit").single();
    if (!stateRow) { res.status(400).send("Sessão de conexão expirada. Volte ao app e tente novamente."); return; }
    await supabaseAdmin.from("oauth_state").delete().eq("state", state);

    const basicAuth = Buffer.from(`${process.env.FITBIT_CLIENT_ID}:${process.env.FITBIT_CLIENT_SECRET}`).toString("base64");
    const tokenRes = await fetch("https://api.fitbit.com/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${basicAuth}` },
      body: new URLSearchParams({
        client_id: process.env.FITBIT_CLIENT_ID,
        grant_type: "authorization_code",
        code,
        code_verifier: stateRow.code_verifier,
        redirect_uri: REDIRECT_URI,
      }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenRes.ok) throw new Error(tokenData.errors?.[0]?.message || "token exchange failed");

    const expiresAt = new Date(Date.now() + tokenData.expires_in * 1000).toISOString();
    await supabaseAdmin.from("conexoes_saude").upsert({
      user_id: stateRow.user_id,
      provider: "fitbit",
      access_token: tokenData.access_token,
      refresh_token: tokenData.refresh_token,
      expires_at: expiresAt,
      updated_date: new Date().toISOString(),
    }, { onConflict: "user_id,provider" });

    res.writeHead(302, { Location: `${APP_URL}/aplicativos-aparelhos?conectado=fitbit` });
    res.end();
  } catch (err) {
    console.error("fitbit callback error:", err.message);
    res.writeHead(302, { Location: `${APP_URL}/aplicativos-aparelhos?erro=fitbit` });
    res.end();
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") { res.status(405).send("Method not allowed"); return; }
  // GET ?status=1 → { configurado } para a tela de Integrações saber se mostra o botão.
  if (req.query.status) {
    let configurado = !!(process.env.FITBIT_CLIENT_ID && process.env.FITBIT_CLIENT_SECRET);
    if (configurado) {
      const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
      const { error } = await supabaseAdmin.from("oauth_state").select("state").limit(0);
      if (error) configurado = false;
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.status(200).json({ configurado });
    return;
  }
  try {
    if (req.query.code || req.query.error) return handleCallback(req, res);
    return handleStart(req, res);
  } catch (err) {
    console.error("fitbit oauth error:", err.message);
    res.status(500).send("Não foi possível processar a conexão.");
  }
}
