import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { isRevenueCatAvailable, initPurchases, isPremiumActive } from "./purchases";

// Premium vem de user_profiles.premium (atualizado pelos webhooks do Stripe e do
// RevenueCat). No app nativo também consultamos o RevenueCat direto, para liberar
// na hora logo após a compra, antes de o webhook chegar.
export async function carregarPremium() {
  let premium = false;
  try {
    const perfis = await base44.entities.UserProfile.filter({});
    premium = !!perfis[0]?.premium;
  } catch {}
  if (!premium && isRevenueCatAvailable()) {
    try {
      const user = await base44.auth.me();
      await initPurchases(user.id);
      premium = await isPremiumActive();
    } catch {}
  }
  return premium;
}

export function usePremium() {
  const [estado, setEstado] = useState({ isPremium: false, loading: true });
  useEffect(() => {
    let ativo = true;
    carregarPremium().then(isPremium => { if (ativo) setEstado({ isPremium, loading: false }); });
    return () => { ativo = false; };
  }, []);
  return estado;
}
