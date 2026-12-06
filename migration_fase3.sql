-- Etapa 3: planejador de refeições, feed entre amigos e mensagens.
-- Rode uma vez no SQL Editor do Supabase (depois de migration_amigos.sql).
-- Até lá: o planejador fica no aparelho; feed e mensagens mostram "disponível em breve".

-- Planejador de refeições
CREATE TABLE IF NOT EXISTS plano_refeicoes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  refeicao TEXT NOT NULL,
  alimento TEXT NOT NULL,
  calorias NUMERIC NOT NULL DEFAULT 0, proteinas NUMERIC, carboidratos NUMERIC, gorduras NUMERIC,
  fibra NUMERIC, acucar NUMERIC, gordura_saturada NUMERIC, colesterol NUMERIC, sodio NUMERIC, potassio NUMERIC,
  gordura_trans NUMERIC, gordura_mono NUMERIC, gordura_poli NUMERIC, calcio NUMERIC, ferro NUMERIC, vitamina_a NUMERIC, vitamina_c NUMERIC,
  quantidade NUMERIC, unidade TEXT, base JSONB,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE plano_refeicoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "pr_sel" ON plano_refeicoes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "pr_ins" ON plano_refeicoes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "pr_upd" ON plano_refeicoes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "pr_del" ON plano_refeicoes FOR DELETE USING (auth.uid() = user_id);

-- Amizade aceita entre duas pessoas (usada pelas regras abaixo)
CREATE OR REPLACE FUNCTION sao_amigos(a UUID, b UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM amizades
    WHERE status = 'aceito'
      AND ((solicitante_id = a AND destinatario_id = b) OR (solicitante_id = b AND destinatario_id = a))
  );
$$;

-- Feed: publicações visíveis para a própria pessoa e seus amigos
CREATE TABLE IF NOT EXISTS feed_publicacoes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  autor_nome TEXT NOT NULL,
  tipo TEXT NOT NULL DEFAULT 'texto',        -- texto, dia_concluido, peso
  texto TEXT CHECK (char_length(texto) <= 1000),
  dados JSONB,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE feed_publicacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fp_sel" ON feed_publicacoes FOR SELECT USING (auth.uid() = user_id OR sao_amigos(auth.uid(), user_id));
CREATE POLICY "fp_ins" ON feed_publicacoes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "fp_del" ON feed_publicacoes FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS feed_curtidas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  publicacao_id UUID REFERENCES feed_publicacoes(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  created_date TIMESTAMPTZ DEFAULT now(),
  UNIQUE (publicacao_id, user_id)
);
ALTER TABLE feed_curtidas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fc_sel" ON feed_curtidas FOR SELECT USING (EXISTS (SELECT 1 FROM feed_publicacoes p WHERE p.id = publicacao_id));
CREATE POLICY "fc_ins" ON feed_curtidas FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM feed_publicacoes p WHERE p.id = publicacao_id));
CREATE POLICY "fc_del" ON feed_curtidas FOR DELETE USING (auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS feed_comentarios (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  publicacao_id UUID REFERENCES feed_publicacoes(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  autor_nome TEXT NOT NULL,
  texto TEXT NOT NULL CHECK (char_length(texto) BETWEEN 1 AND 500),
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE feed_comentarios ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fco_sel" ON feed_comentarios FOR SELECT USING (EXISTS (SELECT 1 FROM feed_publicacoes p WHERE p.id = publicacao_id));
CREATE POLICY "fco_ins" ON feed_comentarios FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM feed_publicacoes p WHERE p.id = publicacao_id));
CREATE POLICY "fco_del" ON feed_comentarios FOR DELETE USING (auth.uid() = user_id);

-- Mensagens diretas: só entre amigos; cada um vê as próprias conversas
CREATE TABLE IF NOT EXISTS mensagens (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  remetente_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  destinatario_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  remetente_nome TEXT NOT NULL,
  texto TEXT NOT NULL CHECK (char_length(texto) BETWEEN 1 AND 2000),
  lida BOOLEAN NOT NULL DEFAULT false,
  created_date TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mensagens_conversa ON mensagens (remetente_id, destinatario_id, created_date);
ALTER TABLE mensagens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "msg_sel" ON mensagens FOR SELECT USING (auth.uid() IN (remetente_id, destinatario_id));
CREATE POLICY "msg_ins" ON mensagens FOR INSERT WITH CHECK (auth.uid() = remetente_id AND sao_amigos(remetente_id, destinatario_id));
CREATE POLICY "msg_upd" ON mensagens FOR UPDATE USING (auth.uid() = destinatario_id);
CREATE POLICY "msg_del" ON mensagens FOR DELETE USING (auth.uid() = remetente_id);
-- Quem recebe só pode marcar como lida (não pode trocar o texto)
REVOKE UPDATE ON mensagens FROM authenticated;
GRANT UPDATE (lida) ON mensagens TO authenticated;
