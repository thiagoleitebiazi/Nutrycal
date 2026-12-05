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

// ---- Lembretes personalizados (tabela lembretes, migration_fase2.sql) ----
// Disparado de hora em hora (GitHub Actions: .github/workflows/lembretes.yml).
// Envia no fuso de cada pessoa, nos dias escolhidos, uma vez por hora no máximo,
// e não lembra de uma refeição/pesagem que já foi registrada naquele dia.
const REFEICAO_DO_LEMBRETE = { cafe: "Café da manhã", almoco: "Almoço", jantar: "Jantar", lanche: "Lanches" };
const MENSAGENS = {
  cafe: { pt: "Bom dia! Que tal registrar o café da manhã?", en: "Good morning! Log your breakfast?", es: "¡Buenos días! ¿Registras el desayuno?", fr: "Bonjour ! On note le petit-déjeuner ?", de: "Guten Morgen! Frühstück erfassen?" },
  almoco: { pt: "Hora do almoço: registre o que está no prato.", en: "Lunch time: log what's on your plate.", es: "Hora del almuerzo: registra tu plato.", fr: "C'est l'heure du déjeuner : notez votre assiette.", de: "Mittagszeit: erfasse, was auf dem Teller ist." },
  lanche: { pt: "Lanchou? Registre para manter o saldo do dia em dia.", en: "Had a snack? Log it to keep your day on track.", es: "¿Merendaste? Regístralo.", fr: "Une collation ? Notez-la.", de: "Snack gegessen? Erfasse ihn." },
  jantar: { pt: "Não esqueça de registrar o jantar.", en: "Don't forget to log dinner.", es: "No olvides registrar la cena.", fr: "N'oubliez pas de noter le dîner.", de: "Vergiss nicht, das Abendessen zu erfassen." },
  agua: { pt: "Pausa para um copo de água?", en: "Time for a glass of water?", es: "¿Un vaso de agua?", fr: "Un verre d'eau ?", de: "Zeit für ein Glas Wasser?" },
  pesagem: { pt: "Dia de pesagem: registre seu peso.", en: "Weigh-in day: log your weight.", es: "Día de pesaje: registra tu peso.", fr: "Jour de pesée : notez votre poids.", de: "Wiegetag: erfasse dein Gewicht." },
};
const URL_DO_LEMBRETE = { pesagem: "/progresso", agua: "/diario" };
const DIAS_SEMANA = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function horaLocal(fuso, agora) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hour12: false, weekday: "short" }).formatToParts(agora).map(x => [x.type, x.value]));
  return { data: `${p.year}-${p.month}-${p.day}`, hora: Number(p.hour) % 24, dia: DIAS_SEMANA.indexOf(p.weekday) };
}

export async function jobLembretes(supabaseAdmin, agoraTeste) {
  const { data: lembretes, error } = await supabaseAdmin.from("lembretes").select("*").eq("ativo", true);
  if (error && (error.code === "PGRST205" || error.code === "42P01")) return { enviados: 0, motivo: "tabela lembretes não existe" };
  if (error) throw error;
  webpush.setVapidDetails("mailto:thiagoleitebiazi@gmail.com", process.env.VITE_VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const agora = agoraTeste || new Date();
  let enviados = 0, pulados = 0; const expirados = [];
  for (const l of lembretes || []) {
    try {
      const local = horaLocal(l.fuso || "America/Sao_Paulo", agora);
      if (local.hora !== l.hora || !String(l.dias || "").includes(String(local.dia))) continue;
      const marca = `${local.data} ${local.hora}`;
      if (l.ultimo_envio === marca) continue;
      let jaFeito = false;
      if (REFEICAO_DO_LEMBRETE[l.tipo]) {
        const { data } = await supabaseAdmin.from("diario_alimentar").select("id").eq("user_id", l.user_id).eq("data", local.data).eq("refeicao", REFEICAO_DO_LEMBRETE[l.tipo]).limit(1);
        jaFeito = !!data?.length;
      } else if (l.tipo === "pesagem") {
        const { data } = await supabaseAdmin.from("registro_peso").select("id").eq("user_id", l.user_id).eq("data", local.data).limit(1);
        jaFeito = !!data?.length;
      }
      await supabaseAdmin.from("lembretes").update({ ultimo_envio: marca }).eq("id", l.id);
      if (jaFeito) { pulados++; continue; }
      const { data: subs } = await supabaseAdmin.from("push_subscriptions").select("*").eq("user_id", l.user_id);
      const textos = MENSAGENS[l.tipo] || MENSAGENS.agua;
      const payload = JSON.stringify({ title: "NutryCal", body: textos[l.idioma] || textos.pt, url: URL_DO_LEMBRETE[l.tipo] || "/diario" });
      for (const sub of subs || []) {
        try { await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload); enviados++; }
        catch (err) { if (err.statusCode === 404 || err.statusCode === 410) expirados.push(sub.endpoint); }
      }
    } catch (err) { console.error("lembrete", l.id, err.message); }
  }
  if (expirados.length) await supabaseAdmin.from("push_subscriptions").delete().in("endpoint", expirados);
  return { enviados, pulados, removidos: expirados.length, ativos: (lembretes || []).length };
}

export default async function handler(req, res) {
  const authHeader = req.headers.authorization || "";
  // O disparo de hora em hora dos lembretes usa um token próprio (LEMBRETES_TOKEN),
  // aceito só para job=lembretes; os outros jobs exigem o CRON_SECRET da Vercel.
  const tokenLembretes = req.query.job === "lembretes" && process.env.LEMBRETES_TOKEN && authHeader === `Bearer ${process.env.LEMBRETES_TOKEN}`;
  if (!tokenLembretes && authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    res.status(401).json({ error: "Não autorizado." });
    return;
  }

  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
  const job = req.query.job;

  try {
    if (job === "lembretes") {
      const resultado = await jobLembretes(supabaseAdmin);
      res.status(200).json({ ok: true, ...resultado });
      return;
    }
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
