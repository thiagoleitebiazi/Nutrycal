-- Integração com Google Fit e Fitbit (sincronização de peso).
-- Rode este script inteiro no SQL Editor do Supabase.

CREATE TABLE conexoes_saude (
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

-- Guarda o "state" (e o code_verifier do PKCE, para o Fitbit) entre o início
-- do fluxo OAuth e o callback do provedor. Linhas são de curta duração.
CREATE TABLE oauth_state (
  state TEXT PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT,
  code_verifier TEXT,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE oauth_state ENABLE ROW LEVEL SECURITY;
