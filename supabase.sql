CREATE TABLE user_profiles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT, sexo TEXT CHECK (sexo IN ('Masculino','Feminino')),
  idade INTEGER, pais TEXT, altura NUMERIC, peso_atual NUMERIC, peso_meta NUMERIC,
  meta_semanal TEXT, nivel_atividade TEXT, metas TEXT[], habitos TEXT[],
  calorias_meta NUMERIC, proteinas_meta NUMERIC, carboidratos_meta NUMERIC, gorduras_meta NUMERIC,
  onboarding_completo BOOLEAN DEFAULT false,
  premium BOOLEAN DEFAULT false, stripe_customer_id TEXT, stripe_subscription_id TEXT,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE diario_alimentar (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE, refeicao TEXT CHECK (refeicao IN ('Café da manhã','Almoço','Jantar','Lanches')),
  alimento TEXT NOT NULL, calorias NUMERIC NOT NULL, proteinas NUMERIC, carboidratos NUMERIC, gorduras NUMERIC,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE registro_peso (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL, peso NUMERIC NOT NULL, notas TEXT,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE registro_exercicio (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE, nome TEXT NOT NULL, tipo TEXT CHECK (tipo IN ('Cardio','Fortalecimento')),
  duracao_minutos NUMERIC, calorias_queimadas NUMERIC,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE diario_alimentar ENABLE ROW LEVEL SECURITY;
ALTER TABLE registro_peso ENABLE ROW LEVEL SECURITY;
ALTER TABLE registro_exercicio ENABLE ROW LEVEL SECURITY;

CREATE POLICY "p_sel" ON user_profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "p_ins" ON user_profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "p_upd" ON user_profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "p_del" ON user_profiles FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "d_sel" ON diario_alimentar FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "d_ins" ON diario_alimentar FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "d_upd" ON diario_alimentar FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "d_del" ON diario_alimentar FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "pe_sel" ON registro_peso FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "pe_ins" ON registro_peso FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "pe_upd" ON registro_peso FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "pe_del" ON registro_peso FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "e_sel" ON registro_exercicio FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "e_ins" ON registro_exercicio FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "e_upd" ON registro_exercicio FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "e_del" ON registro_exercicio FOR DELETE USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION update_updated_date() RETURNS TRIGGER AS $$
BEGIN NEW.updated_date = now(); RETURN NEW; END; $$ LANGUAGE plpgsql;
CREATE TRIGGER up1 BEFORE UPDATE ON user_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_date();
CREATE TRIGGER up2 BEFORE UPDATE ON diario_alimentar FOR EACH ROW EXECUTE FUNCTION update_updated_date();
CREATE TRIGGER up3 BEFORE UPDATE ON registro_peso FOR EACH ROW EXECUTE FUNCTION update_updated_date();
CREATE TRIGGER up4 BEFORE UPDATE ON registro_exercicio FOR EACH ROW EXECUTE FUNCTION update_updated_date();

-- trava dos campos premium contra alteração pelo próprio usuário: migration_seguranca_premium.sql
-- premium (ver migration_premium.sql) e notas/jejum/sono/glicose (ver migration_novas_funcionalidades.sql)
-- já aplicados ao banco; mantidos aqui como script de referência do schema completo.
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS premium BOOLEAN DEFAULT false;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

CREATE TABLE IF NOT EXISTS notas_diarias (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL, texto TEXT,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, data)
);
CREATE TABLE IF NOT EXISTS jejum_sessoes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  inicio TIMESTAMPTZ NOT NULL, fim TIMESTAMPTZ, meta_horas NUMERIC DEFAULT 16,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS registro_sono (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL, horas NUMERIC NOT NULL,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS registro_glicose (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL, valor NUMERIC NOT NULL,
  periodo TEXT CHECK (periodo IN ('Jejum','Antes da refeição','Depois da refeição','Antes de dormir')),
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);

-- alimentos personalizados + nutrientes reais (ver migration_alimentos_personalizados_nutrientes.sql)
CREATE TABLE IF NOT EXISTS alimentos_personalizados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL, calorias NUMERIC NOT NULL DEFAULT 0,
  proteinas NUMERIC DEFAULT 0, carboidratos NUMERIC DEFAULT 0, gorduras NUMERIC DEFAULT 0,
  fibra NUMERIC DEFAULT 0, acucar NUMERIC DEFAULT 0, gordura_saturada NUMERIC DEFAULT 0,
  colesterol NUMERIC DEFAULT 0, sodio NUMERIC DEFAULT 0, potassio NUMERIC DEFAULT 0,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS fibra NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS acucar NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS gordura_saturada NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS colesterol NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS sodio NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS potassio NUMERIC DEFAULT 0;
ALTER TABLE alimentos_personalizados ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ap_sel" ON alimentos_personalizados FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ap_ins" ON alimentos_personalizados FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ap_upd" ON alimentos_personalizados FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ap_del" ON alimentos_personalizados FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER up9 BEFORE UPDATE ON alimentos_personalizados FOR EACH ROW EXECUTE FUNCTION update_updated_date();

-- notificações push (ver migration_push_subscriptions.sql)
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ps_sel" ON push_subscriptions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ps_ins" ON push_subscriptions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ps_upd" ON push_subscriptions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ps_del" ON push_subscriptions FOR DELETE USING (auth.uid() = user_id);

-- amigos (ver migration_amigos.sql)
CREATE TABLE IF NOT EXISTS amizades (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  solicitante_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  destinatario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT CHECK (status IN ('pendente','aceito')) DEFAULT 'pendente',
  created_date TIMESTAMPTZ DEFAULT now(),
  UNIQUE (solicitante_id, destinatario_id)
);
ALTER TABLE amizades ENABLE ROW LEVEL SECURITY;
CREATE POLICY "am_sel" ON amizades FOR SELECT USING (auth.uid() = solicitante_id OR auth.uid() = destinatario_id);
CREATE POLICY "am_ins" ON amizades FOR INSERT WITH CHECK (auth.uid() = solicitante_id);
CREATE POLICY "am_upd" ON amizades FOR UPDATE USING (auth.uid() = destinatario_id);
CREATE POLICY "am_del" ON amizades FOR DELETE USING (auth.uid() = solicitante_id OR auth.uid() = destinatario_id);

-- Google Fit / Fitbit (ver migration_conexoes_saude.sql)
CREATE TABLE IF NOT EXISTS conexoes_saude (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT CHECK (provider IN ('google_fit','fitbit')),
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expires_at TIMESTAMPTZ,
  created_date TIMESTAMPTZ DEFAULT now(),
  updated_date TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, provider)
);
ALTER TABLE conexoes_saude ENABLE ROW LEVEL SECURITY;
CREATE POLICY "cs_sel" ON conexoes_saude FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "cs_del" ON conexoes_saude FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS oauth_state (
  state TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT,
  code_verifier TEXT,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE oauth_state ENABLE ROW LEVEL SECURITY;
