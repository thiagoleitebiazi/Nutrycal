-- Alimentos personalizados reutilizáveis + nutrientes reais (fibra, açúcar, gordura
-- saturada, colesterol, sódio, potássio) no diário. Rode este script inteiro no
-- SQL Editor do Supabase.

CREATE TABLE alimentos_personalizados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  nome TEXT NOT NULL, calorias NUMERIC NOT NULL DEFAULT 0,
  proteinas NUMERIC DEFAULT 0, carboidratos NUMERIC DEFAULT 0, gorduras NUMERIC DEFAULT 0,
  fibra NUMERIC DEFAULT 0, acucar NUMERIC DEFAULT 0, gordura_saturada NUMERIC DEFAULT 0,
  colesterol NUMERIC DEFAULT 0, sodio NUMERIC DEFAULT 0, potassio NUMERIC DEFAULT 0,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE alimentos_personalizados ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ap_sel" ON alimentos_personalizados FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "ap_ins" ON alimentos_personalizados FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "ap_upd" ON alimentos_personalizados FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "ap_del" ON alimentos_personalizados FOR DELETE USING (auth.uid() = user_id);
CREATE TRIGGER up9 BEFORE UPDATE ON alimentos_personalizados FOR EACH ROW EXECUTE FUNCTION update_updated_date();

ALTER TABLE diario_alimentar ADD COLUMN fibra NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN acucar NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN gordura_saturada NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN colesterol NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN sodio NUMERIC DEFAULT 0;
ALTER TABLE diario_alimentar ADD COLUMN potassio NUMERIC DEFAULT 0;
