-- Etapa 2: medidas corporais, fotos de evolução e lembretes personalizados.
-- Rode uma vez no SQL Editor do Supabase. Até lá: medidas e lembretes ficam no
-- aparelho, fotos ficam no aparelho (IndexedDB) e os lembretes não são enviados.

-- Medidas corporais (cm ou %)
CREATE TABLE IF NOT EXISTS registro_medidas (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  tipo TEXT NOT NULL,          -- cintura, quadril, peito, braco, coxa, pescoco, gordura
  valor NUMERIC NOT NULL,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE registro_medidas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "me_sel" ON registro_medidas FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "me_ins" ON registro_medidas FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "me_upd" ON registro_medidas FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "me_del" ON registro_medidas FOR DELETE USING (auth.uid() = user_id);

-- Fotos de evolução: arquivo no Storage (bucket privado) + linha com a data
CREATE TABLE IF NOT EXISTS fotos_evolucao (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  caminho TEXT NOT NULL,       -- <user_id>/<arquivo>.jpg dentro do bucket
  peso NUMERIC,
  created_date TIMESTAMPTZ DEFAULT now()
);
ALTER TABLE fotos_evolucao ENABLE ROW LEVEL SECURITY;
CREATE POLICY "fe_sel" ON fotos_evolucao FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "fe_ins" ON fotos_evolucao FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "fe_del" ON fotos_evolucao FOR DELETE USING (auth.uid() = user_id);

INSERT INTO storage.buckets (id, name, public) VALUES ('fotos-evolucao', 'fotos-evolucao', false)
ON CONFLICT (id) DO NOTHING;
-- Cada pessoa só lê, envia e apaga arquivos dentro da pasta com o próprio id.
CREATE POLICY "fotos_evolucao_sel" ON storage.objects FOR SELECT
  USING (bucket_id = 'fotos-evolucao' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "fotos_evolucao_ins" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'fotos-evolucao' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "fotos_evolucao_del" ON storage.objects FOR DELETE
  USING (bucket_id = 'fotos-evolucao' AND (storage.foldername(name))[1] = auth.uid()::text);

-- Lembretes com horário escolhido pela pessoa (disparados de hora em hora por api/cron.js?job=lembretes)
CREATE TABLE IF NOT EXISTS lembretes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo TEXT NOT NULL,          -- cafe, almoco, jantar, lanche, pesagem, agua
  hora INTEGER NOT NULL CHECK (hora BETWEEN 0 AND 23),
  dias TEXT NOT NULL DEFAULT '0123456',   -- dias da semana (0 = domingo)
  ativo BOOLEAN NOT NULL DEFAULT true,
  fuso TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  idioma TEXT NOT NULL DEFAULT 'pt',
  ultimo_envio TEXT,           -- "AAAA-MM-DD HH" do último envio, evita duplicar
  created_date TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, tipo)
);
ALTER TABLE lembretes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "le_sel" ON lembretes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "le_ins" ON lembretes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "le_upd" ON lembretes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "le_del" ON lembretes FOR DELETE USING (auth.uid() = user_id);
