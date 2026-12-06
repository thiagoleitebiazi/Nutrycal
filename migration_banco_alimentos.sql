-- Banco de alimentos: base da comunidade (alimentos criados pelas pessoas e
-- compartilhados com todos) e nutrientes extras no diário.
-- Rode uma vez no SQL Editor do Supabase. Até lá o app continua funcionando:
-- a busca usa as tabelas oficiais (IBGE/USDA) e o Open Food Facts, os alimentos
-- criados ficam só em "Meus alimentos" e os nutrientes extras não são gravados.

-- Nutrientes extras (por registro)
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS gordura_trans NUMERIC;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS gordura_mono NUMERIC;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS gordura_poli NUMERIC;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS calcio NUMERIC;      -- mg
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS ferro NUMERIC;       -- mg
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS vitamina_a NUMERIC;  -- mcg (RAE)
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS vitamina_c NUMERIC;  -- mg

ALTER TABLE IF EXISTS plano_refeicoes ADD COLUMN IF NOT EXISTS gordura_trans NUMERIC;
ALTER TABLE IF EXISTS plano_refeicoes ADD COLUMN IF NOT EXISTS gordura_mono NUMERIC;
ALTER TABLE IF EXISTS plano_refeicoes ADD COLUMN IF NOT EXISTS gordura_poli NUMERIC;
ALTER TABLE IF EXISTS plano_refeicoes ADD COLUMN IF NOT EXISTS calcio NUMERIC;
ALTER TABLE IF EXISTS plano_refeicoes ADD COLUMN IF NOT EXISTS ferro NUMERIC;
ALTER TABLE IF EXISTS plano_refeicoes ADD COLUMN IF NOT EXISTS vitamina_a NUMERIC;
ALTER TABLE IF EXISTS plano_refeicoes ADD COLUMN IF NOT EXISTS vitamina_c NUMERIC;

-- Alimentos da comunidade. Os nutrientes são "por porção" (como no rótulo);
-- gramas_porcao, quando informado, permite registrar também em gramas.
CREATE TABLE IF NOT EXISTS alimentos_comunidade (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  nome TEXT NOT NULL CHECK (char_length(nome) BETWEEN 2 AND 120),
  marca TEXT CHECK (marca IS NULL OR char_length(marca) <= 80),
  busca TEXT NOT NULL,                          -- nome + marca sem acentos, minúsculo
  codigo_barras TEXT CHECK (codigo_barras IS NULL OR codigo_barras ~ '^[0-9]{8,14}$'),
  idioma TEXT NOT NULL DEFAULT 'pt',
  porcao_nome TEXT CHECK (porcao_nome IS NULL OR char_length(porcao_nome) <= 60),
  gramas_porcao NUMERIC CHECK (gramas_porcao IS NULL OR gramas_porcao BETWEEN 0.1 AND 5000),
  calorias NUMERIC NOT NULL CHECK (calorias BETWEEN 0 AND 5000),
  proteinas NUMERIC DEFAULT 0 CHECK (proteinas >= 0), carboidratos NUMERIC DEFAULT 0 CHECK (carboidratos >= 0), gorduras NUMERIC DEFAULT 0 CHECK (gorduras >= 0),
  fibra NUMERIC DEFAULT 0, acucar NUMERIC DEFAULT 0, gordura_saturada NUMERIC DEFAULT 0, gordura_trans NUMERIC DEFAULT 0,
  gordura_mono NUMERIC DEFAULT 0, gordura_poli NUMERIC DEFAULT 0,
  colesterol NUMERIC DEFAULT 0, sodio NUMERIC DEFAULT 0, potassio NUMERIC DEFAULT 0,
  calcio NUMERIC DEFAULT 0, ferro NUMERIC DEFAULT 0, vitamina_a NUMERIC DEFAULT 0, vitamina_c NUMERIC DEFAULT 0,
  usos INTEGER NOT NULL DEFAULT 0,
  created_date TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS alimentos_comunidade_codigo ON alimentos_comunidade (codigo_barras) WHERE codigo_barras IS NOT NULL;
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS alimentos_comunidade_busca ON alimentos_comunidade USING gin (busca gin_trgm_ops);

ALTER TABLE alimentos_comunidade ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "ac_sel" ON alimentos_comunidade;
DROP POLICY IF EXISTS "ac_ins" ON alimentos_comunidade;
DROP POLICY IF EXISTS "ac_upd" ON alimentos_comunidade;
DROP POLICY IF EXISTS "ac_del" ON alimentos_comunidade;
CREATE POLICY "ac_sel" ON alimentos_comunidade FOR SELECT TO authenticated USING (true);
CREATE POLICY "ac_ins" ON alimentos_comunidade FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND usos = 0);
CREATE POLICY "ac_upd" ON alimentos_comunidade FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "ac_del" ON alimentos_comunidade FOR DELETE TO authenticated USING (user_id = auth.uid());
-- O contador de usos só muda pela função abaixo.
REVOKE UPDATE ON alimentos_comunidade FROM authenticated;
GRANT UPDATE (nome, marca, busca, codigo_barras, porcao_nome, gramas_porcao, calorias, proteinas, carboidratos, gorduras, fibra, acucar,
  gordura_saturada, gordura_trans, gordura_mono, gordura_poli, colesterol, sodio, potassio, calcio, ferro, vitamina_a, vitamina_c) ON alimentos_comunidade TO authenticated;

-- Conta um uso (quem registra um alimento da comunidade); os mais usados aparecem primeiro.
CREATE OR REPLACE FUNCTION usar_alimento_comunidade(alimento_id UUID) RETURNS VOID
LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE alimentos_comunidade SET usos = usos + 1 WHERE id = alimento_id AND auth.uid() IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION usar_alimento_comunidade(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION usar_alimento_comunidade(UUID) TO authenticated;

-- Refeições salvas ("Minhas refeições"): um conjunto de alimentos para registrar de uma vez.
-- Até rodar, ficam guardadas no aparelho (src/lib/entidade.js).
CREATE TABLE IF NOT EXISTS refeicoes_salvas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  nome TEXT NOT NULL CHECK (char_length(nome) BETWEEN 1 AND 80),
  itens JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE refeicoes_salvas ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "rs_sel" ON refeicoes_salvas;
DROP POLICY IF EXISTS "rs_ins" ON refeicoes_salvas;
DROP POLICY IF EXISTS "rs_upd" ON refeicoes_salvas;
DROP POLICY IF EXISTS "rs_del" ON refeicoes_salvas;
CREATE POLICY "rs_sel" ON refeicoes_salvas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "rs_ins" ON refeicoes_salvas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "rs_upd" ON refeicoes_salvas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "rs_del" ON refeicoes_salvas FOR DELETE USING (auth.uid() = user_id);
