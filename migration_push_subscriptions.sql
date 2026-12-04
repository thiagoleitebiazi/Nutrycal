-- Notificações push (lembrete de registrar refeição). Rode este script inteiro
-- no SQL Editor do Supabase.

CREATE TABLE push_subscriptions (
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
