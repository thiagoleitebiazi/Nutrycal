import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { aplicarCors } from "./_lib/cors.js";

export default async function handler(req, res) {
  if (aplicarCors(req, res)) return;
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      res.status(401).json({ error: "Não autenticado." });
      return;
    }

    const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      res.status(401).json({ error: "Sessão inválida." });
      return;
    }

    const { data: subs, error: subsError } = await supabase.from("push_subscriptions").select("*").eq("user_id", user.id);
    if (subsError) throw subsError;
    if (!subs || subs.length === 0) {
      res.status(400).json({ error: "Nenhuma inscrição encontrada para este usuário." });
      return;
    }

    webpush.setVapidDetails(
      "mailto:thiagoleitebiazi@gmail.com",
      process.env.VITE_VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );

    const payload = JSON.stringify({ title: "NutryCal", body: "Notificação de teste — se você está vendo isso, funcionou!", url: "/painel" });
    let enviados = 0;
    for (const sub of subs) {
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, payload);
      enviados++;
    }

    res.status(200).json({ ok: true, enviados });
  } catch (err) {
    console.error("send-test-push error:", err.message);
    res.status(500).json({ error: err.message || "Não foi possível enviar a notificação de teste." });
  }
}
