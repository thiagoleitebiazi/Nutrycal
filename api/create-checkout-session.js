import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";

const PRICE_IDS = {
  mensal: { BRL: "price_1U7kZBRtjOfwbaoaLXX3X06F", USD: "price_1U7kZCRtjOfwbaoaIDNe9tw9", EUR: "price_1U7kZCRtjOfwbaoafWtzCIiY", GBP: "price_1U7kZCRtjOfwbaoak8UWuMqR" },
  anual: { BRL: "price_1U7kZCRtjOfwbaoagjUNHOwe", USD: "price_1U7kZDRtjOfwbaoaFDt7zXLa", EUR: "price_1U7kZDRtjOfwbaoaRRL5Qril", GBP: "price_1U7kZDRtjOfwbaoaAW3TV3gT" },
};

function randomSuffix() {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  return Array.from({ length: 8 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
}

export default async function handler(req, res) {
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

    const { plano, moeda } = req.body || {};
    const priceId = PRICE_IDS[plano]?.[moeda];
    if (!priceId) {
      res.status(400).json({ error: "Plano ou moeda inválidos." });
      return;
    }

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-07-29.dahlia" });
    const origin = req.headers.origin || `https://${req.headers.host}`;

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      customer_email: user.email,
      subscription_data: {
        trial_period_days: 7,
        metadata: { supabase_user_id: user.id },
      },
      metadata: { supabase_user_id: user.id },
      success_url: `${origin}/checkout?success=true`,
      cancel_url: `${origin}/checkout?canceled=true`,
      integration_identifier: `nutrycal_checkout_${randomSuffix()}`,
    });

    res.status(200).json({ url: session.url });
  } catch (err) {
    console.error("create-checkout-session error:", err.message);
    res.status(500).json({ error: "Não foi possível iniciar o pagamento." });
  }
}
