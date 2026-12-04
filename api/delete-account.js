import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { aplicarCors } from "./_lib/cors.js";

// Cancela na hora todas as assinaturas do Stripe ligadas ao usuário, para que
// ninguém continue sendo cobrado depois de excluir a conta. Assinaturas feitas
// pela App Store / Google Play só podem ser canceladas pelo próprio usuário na loja.
async function cancelarAssinaturasStripe(supabaseAdmin, user) {
  if (!process.env.STRIPE_SECRET_KEY) return;
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-07-29.dahlia" });

  const clientes = new Set();
  const { data: perfil } = await supabaseAdmin.from("user_profiles").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
  if (perfil?.stripe_customer_id) clientes.add(perfil.stripe_customer_id);
  if (user.email) {
    const porEmail = await stripe.customers.list({ email: user.email, limit: 10 });
    for (const c of porEmail.data) clientes.add(c.id);
  }

  for (const customer of clientes) {
    const subs = await stripe.subscriptions.list({ customer, status: "all", limit: 100 });
    for (const s of subs.data) {
      if (s.status !== "canceled" && s.status !== "incomplete_expired") {
        await stripe.subscriptions.cancel(s.id);
      }
    }
  }
}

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

    const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      res.status(401).json({ error: "Sessão inválida." });
      return;
    }

    const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

    // Se o cancelamento falhar, a conta NÃO é apagada: melhor o usuário tentar de
    // novo do que perder o acesso e continuar sendo cobrado.
    await cancelarAssinaturasStripe(supabaseAdmin, user);

    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(user.id);
    if (deleteError) throw deleteError;

    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("delete-account error:", err.message);
    res.status(500).json({ error: "Não foi possível excluir a conta." });
  }
}
