import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

export const config = {
  api: { bodyParser: false },
};

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });
}

async function setPremium(supabaseAdmin, { customerId, subscriptionId, active }) {
  const { error } = await supabaseAdmin
    .from("user_profiles")
    .update({ premium: active, stripe_subscription_id: subscriptionId || null })
    .eq("stripe_customer_id", customerId);
  if (error) throw new Error(`Supabase update failed (setPremium): ${error.message}`);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).end();
    return;
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-07-29.dahlia" });
  const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

  let event;
  try {
    const rawBody = await readRawBody(req);
    const signature = req.headers["stripe-signature"];
    event = stripe.webhooks.constructEvent(rawBody, signature, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error("Webhook signature verification failed:", err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
    return;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const userId = session.metadata?.supabase_user_id;
        if (userId && session.customer) {
          const { error } = await supabaseAdmin
            .from("user_profiles")
            .update({
              premium: true,
              stripe_customer_id: session.customer,
              stripe_subscription_id: session.subscription || null,
            })
            .eq("user_id", userId);
          if (error) throw new Error(`Supabase update failed (checkout.session.completed): ${error.message}`);
        }
        break;
      }
      case "customer.subscription.updated": {
        const sub = event.data.object;
        const active = sub.status === "active" || sub.status === "trialing";
        await setPremium(supabaseAdmin, { customerId: sub.customer, subscriptionId: sub.id, active });
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object;
        await setPremium(supabaseAdmin, { customerId: sub.customer, subscriptionId: null, active: false });
        break;
      }
      default:
        break;
    }
    res.status(200).json({ received: true });
  } catch (err) {
    console.error("Webhook handler error:", err.message);
    res.status(500).json({ error: "Erro ao processar webhook." });
  }
}
