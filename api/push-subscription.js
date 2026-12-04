import { createClient } from "@supabase/supabase-js";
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

    const action = req.query.action;

    if (action === "remove") {
      const { endpoint } = req.body || {};
      if (!endpoint) {
        res.status(400).json({ error: "Endpoint ausente." });
        return;
      }
      const { error } = await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint).eq("user_id", user.id);
      if (error) throw error;
      res.status(200).json({ ok: true });
      return;
    }

    const { endpoint, keys } = req.body || {};
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      res.status(400).json({ error: "Dados de inscrição inválidos." });
      return;
    }
    const { error } = await supabase
      .from("push_subscriptions")
      .upsert({ user_id: user.id, endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: "endpoint" });
    if (error) throw error;
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("push-subscription error:", err.message);
    res.status(500).json({ error: "Não foi possível processar a inscrição." });
  }
}
