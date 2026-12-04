-- Registro de água por dia (antes ficava só no aparelho, em localStorage).
-- Rode uma vez no SQL Editor do Supabase. Enquanto não rodar, o app continua
-- guardando a água no próprio aparelho.

CREATE TABLE IF NOT EXISTS registro_agua (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  copos INTEGER NOT NULL DEFAULT 0,
  created_date TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, data)
);

ALTER TABLE registro_agua ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ag_sel" ON registro_agua FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ag_ins" ON registro_agua FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ag_upd" ON registro_agua FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ag_del" ON registro_agua FOR DELETE USING (auth.uid() = user_id);
