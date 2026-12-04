-- Impede que o próprio usuário se dê Premium.
--
-- A política "p_upd" deixa cada usuário editar a própria linha de user_profiles,
-- e "p_ins" deixa criar a própria linha. Sem esta trava, qualquer pessoa logada
-- podia mandar premium = true direto para a API do Supabase.
--
-- Quem chama pelo app (papéis "authenticated" e "anon") não consegue mais mudar
-- premium / stripe_customer_id / stripe_subscription_id: no INSERT eles voltam
-- ao padrão e no UPDATE mantêm o valor antigo. As funções do servidor usam a
-- service role key (papel "service_role") e o SQL Editor usa "postgres", então
-- os webhooks do Stripe e do RevenueCat continuam podendo alterar esses campos.
--
-- Rode uma vez no SQL Editor do Supabase.

CREATE OR REPLACE FUNCTION proteger_campos_premium() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF TG_OP = 'INSERT' THEN
      NEW.premium := false;
      NEW.stripe_customer_id := NULL;
      NEW.stripe_subscription_id := NULL;
    ELSE
      NEW.premium := OLD.premium;
      NEW.stripe_customer_id := OLD.stripe_customer_id;
      NEW.stripe_subscription_id := OLD.stripe_subscription_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_proteger_campos_premium ON user_profiles;
CREATE TRIGGER trg_proteger_campos_premium
  BEFORE INSERT OR UPDATE ON user_profiles
  FOR EACH ROW EXECUTE FUNCTION proteger_campos_premium();

-- Confira quem está como premium hoje (para achar quem se deu premium sem pagar):
-- SELECT user_id, nome, premium, stripe_customer_id, stripe_subscription_id
-- FROM user_profiles WHERE premium = true;
