-- Porções, edição de registros, musculação e meta de água.
-- Rode uma vez no SQL Editor do Supabase. Até lá o app continua funcionando:
-- grava sem esses campos (a edição de quantidade passa a valer só para registros novos).

-- Diário: quanto foi comido e a base para recalcular ao editar
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS quantidade NUMERIC;
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS unidade TEXT;      -- 'g' ou 'porcao'
ALTER TABLE diario_alimentar ADD COLUMN IF NOT EXISTS base JSONB;        -- nutrientes por 100 g ou por porção

-- Musculação
ALTER TABLE registro_exercicio ADD COLUMN IF NOT EXISTS series INTEGER;
ALTER TABLE registro_exercicio ADD COLUMN IF NOT EXISTS repeticoes INTEGER;
ALTER TABLE registro_exercicio ADD COLUMN IF NOT EXISTS carga_kg NUMERIC;

-- Meta diária de água (copos de 250 ml)
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS meta_agua INTEGER;

-- Porção da embalagem nos alimentos personalizados (opcional)
ALTER TABLE alimentos_personalizados ADD COLUMN IF NOT EXISTS gramas_porcao NUMERIC;
