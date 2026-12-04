import Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { aplicarCors } from "./_lib/cors.js";

const PRICE_IDS = {
  mensal: { BRL: "price_1U7kZBRtjOfwbaoaLXX3X06F", USD: "price_1U7kZCRtjOfwbaoaIDNe9tw9", EUR: "price_1U7kZCRtjOfwbaoafWtzCIiY", GBP: "price_1U7kZCRtjOfwbaoak8UWuMqR" },
  anual: { BRL: "price_1U7kZCRtjOfwbaoagjUNHOwe", USD: "price_1U7kZDRtjOfwbaoaFDt7zXLa", EUR: "price_1U7kZDRtjOfwbaoaRRL5Qril", GBP: "price_1U7kZDRtjOfwbaoaAW3TV3gT" },
};

function randomSuffix() {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  return Array.from({ length: 8 }, () => letters[Math.floor(Math.random() * letters.length)]).join("");
}

// POST /api/create-checkout-session            → inicia a assinatura (Stripe Checkout)
// POST /api/create-checkout-session?action=portal → abre o portal do cliente (gerenciar/cancelar)
// O portal fica nesta mesma função porque o plano Hobby da Vercel limita a 12 funções.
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

    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { apiVersion: "2026-07-29.dahlia" });
    const origin = req.headers.origin && req.headers.origin.startsWith("http") && !req.headers.origin.includes("localhost")
      ? req.headers.origin
      : `https://${req.headers.host}`;

    if (req.query.action === "portal") {
      const { data: perfil } = await supabase.from("user_profiles").select("stripe_customer_id").eq("user_id", user.id).maybeSingle();
      if (!perfil?.stripe_customer_id) {
        res.status(404).json({ error: "sem_assinatura_web" });
        return;
      }
      const portal = await stripe.billingPortal.sessions.create({
        customer: perfil.stripe_customer_id,
        return_url: `${origin}/premium`,
      });
      res.status(200).json({ url: portal.url });
      return;
    }

    const { plano, moeda } = req.body || {};
    const priceId = PRICE_IDS[plano]?.[moeda];
    if (!priceId) {
      res.status(400).json({ error: "Plano ou moeda inválidos." });
      return;
    }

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
