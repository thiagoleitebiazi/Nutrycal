import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";

async function jobReminders(supabaseAdmin) {
  webpush.setVapidDetails(
    "mailto:thiagoleitebiazi@gmail.com",
    process.env.VITE_VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  );

  const { data: subs, error: subsError } = await supabaseAdmin.from("push_subscriptions").select("*");
  if (subsError) throw subsError;
  if (!subs || subs.length === 0) return { enviados: 0, motivo: "sem inscrições" };

  const hoje = new Date().toISOString().slice(0, 10);
  const userIds = [...new Set(subs.map(s => s.user_id))];

  const { data: diarioHoje, error: diarioError } = await supabaseAdmin
    .from("diario_alimentar").select("user_id").eq("data", hoje).in("user_id", userIds);
  if (diarioError) throw diarioError;
  const jaRegistraram = new Set((diarioHoje || []).map(d => d.user_id));

  const pendentes = subs.filter(s => !jaRegistraram.has(s.user_id));

  let enviados = 0;
  const expirados = [];
  for (const sub of pendentes) {
    const payload = JSON.stringify({
      title: "NutryCal",
      body: "Você ainda não registrou nenhuma refeição hoje. Que tal dar uma olhada?",
      url: "/diario",
    });
    try {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
      enviados++;
    } catch (err) {
      if (err.statusCode === 404 || err.statusCode === 410) expirados.push(sub.endpoint);
    }
  }

  if (expirados.length > 0) await supabaseAdmin.from("push_subscriptions").delete().in("endpoint", expirados);
  return { enviados, removidos: expirados.length };
}

async function renovarTokenGoogle(supabaseAdmin, conexao) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_FIT_CLIENT_ID,
      client_secret: process.env.GOOGLE_FIT_CLIENT_SECRET,
      refresh_token: conexao.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error_description || data.error || "refresh falhou");
  const expiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString();
  await supabaseAdmin.from("conexoes_saude").update({ access_token: data.access_token, expires_at: expiresAt, updated_date: new Date().toISOString() }).eq("id", conexao.id);
  return data.access_token;
}

async function renovarTokenFitbit(supabaseAdmin, conexao) {
  const basicAuth = Buffer.from(`${process.env.FITBIT_CLIENT_ID}:${process.env.FITBIT_CLIENT_SECRET}`).toString("base64");
  const res = await fetch("https://api.fitbit.com/oauth2/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${basicAuth}` },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: conexao.refresh_token }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.errors?.[0]?.message || "refresh falhou");
  const expiresAt = new Date(Date.now() + data.expires_in * 1000).toISOString();
  // Fitbit invalida o refresh_token antigo a cada renovação — é preciso
  // salvar o novo, senão a próxima sincronização quebra.
  await supabaseAdmin.from("conexoes_saude").update({ access_token: data.access_token, refresh_token: data.refresh_token, expires_at: expiresAt, updated_date: new Date().toISOString() }).eq("id", conexao.id);
  return data.access_token;
}

async function buscarPesoGoogle(accessToken) {
  const agora = Date.now();
  const res = await fetch("https://www.googleapis.com/fitness/v1/users/me/dataset:aggregate", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({
      aggregateBy: [{ dataTypeName: "com.google.weight" }],
      bucketByTime: { durationMillis: 7 * 86400000 },
      startTimeMillis: agora - 7 * 86400000,
      endTimeMillis: agora,
    }),
  });
  if (!res.ok) throw new Error(`google fit aggregate falhou: ${res.status}`);
  const data = await res.json();
  const pontos = (data.bucket || []).flatMap(b => b.dataset || []).flatMap(d => d.point || []);
  if (pontos.length === 0) return null;
  const ultimo = pontos.sort((a, b) => Number(b.endTimeNanos) - Number(a.endTimeNanos))[0];
  const kg = ultimo.value?.[0]?.fpVal;
  return kg ? Math.round(kg * 10) / 10 : null;
}

async function buscarPesoFitbit(accessToken) {
  const hoje = new Date().toISOString().slice(0, 10);
  const seteDiasAtras = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const res = await fetch(`https://api.fitbit.com/1/user/-/body/log/weight/date/${seteDiasAtras}/${hoje}.json`, {
    headers: { Authorization: `Bearer ${accessToken}`, "Accept-Language": "en_GB" }, // força kg (padrão sem esse header é lb)
  });
  if (!res.ok) throw new Error(`fitbit weight log falhou: ${res.status}`);
  const data = await res.json();
  const registros = data.weight || [];
  if (registros.length === 0) return null;
  const ultimo = registros.sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`))[0];
  return ultimo.weight ? Math.round(ultimo.weight * 10) / 10 : null;
}

async function jobHealthSync(supabaseAdmin) {
  const { data: conexoes, error } = await supabaseAdmin.from("conexoes_saude").select("*");
  // Integração ainda não instalada no banco (migration_conexoes_saude.sql não rodada): nada a fazer.
  if (error && (error.code === "PGRST205" || error.code === "42P01")) return { sincronizados: 0, motivo: "integração não instalada" };
  if (error) throw error;

  let sincronizados = 0, removidos = 0, erros = 0;

  for (const conexao of conexoes || []) {
    try {
      let accessToken = conexao.access_token;
      const expiraEm = conexao.expires_at ? new Date(conexao.expires_at).getTime() : 0;
      if (expiraEm < Date.now() + 60000) {
        accessToken = conexao.provider === "google_fit"
          ? await renovarTokenGoogle(supabaseAdmin, conexao)
          : await renovarTokenFitbit(supabaseAdmin, conexao);
      }

      const pesoKg = conexao.provider === "google_fit" ? await buscarPesoGoogle(accessToken) : await buscarPesoFitbit(accessToken);
      if (!pesoKg) continue;

      const hoje = new Date().toISOString().slice(0, 10);
      const { data: existente } = await supabaseAdmin.from("registro_peso").select("id").eq("user_id", conexao.user_id).eq("data", hoje).limit(1);
      if (existente && existente.length > 0) continue;

      await supabaseAdmin.from("registro_peso").insert({
        user_id: conexao.user_id, data: hoje, peso: pesoKg,
        notas: conexao.provider === "google_fit" ? "Sincronizado do Google Fit" : "Sincronizado do Fitbit",
      });
      sincronizados++;
    } catch (err) {
      erros++;
      console.error(`cron health-sync erro (${conexao.provider}, user ${conexao.user_id}):`, err.message);
      if (/refresh falhou/.test(err.message)) {
        await supabaseAdmin.from("conexoes_saude").delete().eq("id", conexao.id);
        removidos++;
      }
    }
  }

  return { sincronizados, removidos, erros, total: (conexoes || []).length };
}

export default async function handler(req, res) {
  const authHeader = req.headers.authorization || "";
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    res.status(401).json({ error: "Não autorizado." });
    return;
  }

  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const job = req.query.job;

  try {
    if (job === "health-sync") {
      const resultado = await jobHealthSync(supabaseAdmin);
      res.status(200).json({ ok: true, ...resultado });
      return;
    }
    const resultado = await jobReminders(supabaseAdmin);
    res.status(200).json({ ok: true, ...resultado });
  } catch (err) {
    console.error(`cron (job=${job}) error:`, err.message);
    res.status(500).json({ error: "Falha ao executar o job." });
  }
}
