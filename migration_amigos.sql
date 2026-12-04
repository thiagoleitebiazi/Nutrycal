-- Amigos (accountability mútua: pedido de amizade + streak/status, sem posts
-- de texto livre nem mensagens, para evitar necessidade de moderação de
-- conteúdo). Rode este script inteiro no SQL Editor do Supabase.

CREATE TABLE amizades (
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
