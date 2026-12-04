-- Novas tabelas para as funcionalidades que estavam "Em breve": notas do diário,
-- jejum intermitente, sono e glicose. Rode este script inteiro no SQL Editor do Supabase.

CREATE TABLE notas_diarias (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL, texto TEXT,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, data)
);
CREATE TABLE jejum_sessoes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  inicio TIMESTAMPTZ NOT NULL, fim TIMESTAMPTZ, meta_horas NUMERIC DEFAULT 16,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE registro_sono (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL, horas NUMERIC NOT NULL,
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE registro_glicose (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  data DATE NOT NULL, valor NUMERIC NOT NULL,
  periodo TEXT CHECK (periodo IN ('Jejum','Antes da refeição','Depois da refeição','Antes de dormir')),
  created_date TIMESTAMPTZ DEFAULT now(), updated_date TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE notas_diarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE jejum_sessoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE registro_sono ENABLE ROW LEVEL SECURITY;
ALTER TABLE registro_glicose ENABLE ROW LEVEL SECURITY;

CREATE POLICY "nd_sel" ON notas_diarias FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "nd_ins" ON notas_diarias FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "nd_upd" ON notas_diarias FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "nd_del" ON notas_diarias FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "jj_sel" ON jejum_sessoes FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "jj_ins" ON jejum_sessoes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "jj_upd" ON jejum_sessoes FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "jj_del" ON jejum_sessoes FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "so_sel" ON registro_sono FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "so_ins" ON registro_sono FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "so_upd" ON registro_sono FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "so_del" ON registro_sono FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "gl_sel" ON registro_glicose FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "gl_ins" ON registro_glicose FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "gl_upd" ON registro_glicose FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "gl_del" ON registro_glicose FOR DELETE USING (auth.uid() = user_id);

CREATE TRIGGER up5 BEFORE UPDATE ON notas_diarias FOR EACH ROW EXECUTE FUNCTION update_updated_date();
CREATE TRIGGER up6 BEFORE UPDATE ON jejum_sessoes FOR EACH ROW EXECUTE FUNCTION update_updated_date();
CREATE TRIGGER up7 BEFORE UPDATE ON registro_sono FOR EACH ROW EXECUTE FUNCTION update_updated_date();
CREATE TRIGGER up8 BEFORE UPDATE ON registro_glicose FOR EACH ROW EXECUTE FUNCTION update_updated_date();
