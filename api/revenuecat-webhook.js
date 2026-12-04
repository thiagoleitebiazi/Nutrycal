import { createClient } from "@supabase/supabase-js";

// Webhook do RevenueCat: mantém user_profiles.premium em dia para compras feitas
// pela App Store / Google Play. O app configura o RevenueCat com appUserID = id do
// usuário no Supabase (src/lib/purchases.js), então app_user_id é o user_id.
//
// No painel do RevenueCat (Integrations → Webhooks):
//   URL: https://nutrycal.vercel.app/api/revenuecat-webhook
//   Authorization header: o mesmo valor da variável REVENUECAT_WEBHOOK_AUTH na Vercel.

const ATIVA = new Set([
  "INITIAL_PURCHASE", "RENEWAL", "UNCANCELLATION", "PRODUCT_CHANGE",
  "NON_RENEWING_PURCHASE", "SUBSCRIPTION_EXTENDED", "TEMPORARY_ENTITLEMENT_GRANT",
]);
// CANCELLATION não tira o acesso: a pessoa continua Premium até o fim do período pago,
// quando chega o EXPIRATION.
const ENCERRA = new Set(["EXPIRATION"]);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const idsValidos = lista => [...new Set((lista || []).filter(id => typeof id === "string" && UUID.test(id)))];

async function ativar(supabaseAdmin, ids) {
  if (ids.length === 0) return;
  const { error } = await supabaseAdmin.from("user_profiles").update({ premium: true }).in("user_id", ids);
  if (error) throw new Error(`ativar premium: ${error.message}`);
}

// Não derruba quem também tem assinatura ativa no Stripe (site).
async function encerrar(supabaseAdmin, ids) {
  if (ids.length === 0) return;
  const { error } = await supabaseAdmin.from("user_profiles").update({ premium: false }).in("user_id", ids).is("stripe_subscription_id", null);
  if (error) throw new Error(`encerrar premium: ${error.message}`);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).end();
    return;
  }

  const esperado = process.env.REVENUECAT_WEBHOOK_AUTH;
  if (!esperado || req.headers.authorization !== esperado) {
    res.status(401).json({ error: "Não autorizado." });
    return;
  }

  const event = req.body?.event;
  if (!event?.type) {
    res.status(400).json({ error: "Evento inválido." });
    return;
  }

  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  try {
    if (event.type === "TRANSFER") {
      await encerrar(supabaseAdmin, idsValidos(event.transferred_from));
      await ativar(supabaseAdmin, idsValidos(event.transferred_to));
    } else {
      const ids = idsValidos([event.app_user_id, event.original_app_user_id, ...(event.aliases || [])]);
      if (ATIVA.has(event.type)) await ativar(supabaseAdmin, ids);
      else if (ENCERRA.has(event.type)) await encerrar(supabaseAdmin, ids);
    }
    res.status(200).json({ received: true });
  } catch (err) {
    console.error("revenuecat-webhook error:", err.message);
    res.status(500).json({ error: "Erro ao processar webhook." });
  }
}
