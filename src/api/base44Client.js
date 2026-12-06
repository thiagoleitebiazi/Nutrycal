import { createClient } from '@supabase/supabase-js';
import { webUrl } from '@/lib/api';
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY);

function createEntityWrapper(tableName) {
  return {
    list: async (sort, limit) => {
      let q = supabase.from(tableName).select('*');
      if (sort) { const d = sort.startsWith('-'); q = q.order(d ? sort.slice(1) : sort, { ascending: !d }); }
      if (limit) q = q.limit(limit);
      const { data, error } = await q; if (error) throw error; return data;
    },
    filter: async (filterObj, sort, limit) => {
      let q = supabase.from(tableName).select('*');
      const { data: { user } } = await supabase.auth.getUser();
      if (user && !filterObj?.user_id) q = q.eq('user_id', user.id);
      Object.entries(filterObj || {}).forEach(([key, val]) => { if (key !== 'user_id') q = q.eq(key, val); });
      if (sort) { const d = sort.startsWith('-'); q = q.order(d ? sort.slice(1) : sort, { ascending: !d }); }
      if (limit) q = q.limit(limit);
      const { data, error } = await q; if (error) throw error; return data;
    },
    get: async (id) => {
      const { data, error } = await supabase.from(tableName).select('*').eq('id', id).single();
      if (error) throw error; return data;
    },
    create: async (record) => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase.from(tableName).insert({ ...record, user_id: record.user_id || user?.id }).select().single();
      if (error) throw error; return data;
    },
    update: async (id, patch) => {
      const { data, error } = await supabase.from(tableName).update(patch).eq('id', id).select().single();
      if (error) throw error; return data;
    },
    delete: async (id) => {
      const { error } = await supabase.from(tableName).delete().eq('id', id); if (error) throw error;
    },
  };
}

export const base44 = {
  auth: {
    me: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      return { id: user.id, email: user.email, full_name: user.user_metadata?.full_name || user.email?.split('@')[0], role: user.user_metadata?.role || 'user' };
    },
    isAuthenticated: async () => { const { data: { user } } = await supabase.auth.getUser(); return !!user; },
    loginViaEmailPassword: async (email, password) => { const { data, error } = await supabase.auth.signInWithPassword({ email, password }); if (error) throw error; return data; },
    register: async ({ email, password }) => { const { data, error } = await supabase.auth.signUp({ email, password }); if (error) throw error; return data; },
    verifyOtp: async ({ email, otpCode }) => { const { data, error } = await supabase.auth.verifyOtp({ email, token: otpCode, type: 'email' }); if (error) throw error; return { access_token: data.session?.access_token }; },
    resetPasswordRequest: async (email) => { const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${webUrl()}/reset-password` }); if (error) throw error; },
    resetPassword: async ({ newPassword }) => { const { data, error } = await supabase.auth.updateUser({ password: newPassword }); if (error) throw error; return data; },
    setToken: () => {},
    logout: async (redirectUrl) => { await supabase.auth.signOut(); if (redirectUrl) window.location.href = redirectUrl; else window.location.reload(); },
    redirectToLogin: (nextUrl) => { window.location.href = '/entrar' + (nextUrl ? `?returnTo=${encodeURIComponent(nextUrl)}` : ''); },
    updateMe: async (data) => { const { data: userData, error } = await supabase.auth.updateUser({ data }); if (error) throw error; return userData; },
    getAccessToken: async () => { const { data: { session } } = await supabase.auth.getSession(); return session?.access_token || null; },
  },
  entities: {
    UserProfile: createEntityWrapper('user_profiles'),
    DiarioAlimentar: createEntityWrapper('diario_alimentar'),
    RegistroPeso: createEntityWrapper('registro_peso'),
    RegistroExercicio: createEntityWrapper('registro_exercicio'),
    NotaDiaria: createEntityWrapper('notas_diarias'),
    SessaoJejum: createEntityWrapper('jejum_sessoes'),
    RegistroSono: createEntityWrapper('registro_sono'),
    RegistroGlicose: createEntityWrapper('registro_glicose'),
    AlimentoPersonalizado: createEntityWrapper('alimentos_personalizados'),
    PushSubscription: createEntityWrapper('push_subscriptions'),
    ConexaoSaude: createEntityWrapper('conexoes_saude'),
    RegistroAgua: createEntityWrapper('registro_agua'),
    RegistroMedida: createEntityWrapper('registro_medidas'),
    FotoEvolucao: createEntityWrapper('fotos_evolucao'),
    Lembrete: createEntityWrapper('lembretes'),
    PlanoRefeicao: createEntityWrapper('plano_refeicoes'),
    RefeicaoSalva: createEntityWrapper('refeicoes_salvas'),
    Publicacao: createEntityWrapper('feed_publicacoes'),
    Mensagem: createEntityWrapper('mensagens'),
  },
  users: { inviteUser: async (email, role) => console.log('Invite:', email, role) },
  analytics: { track: (event) => console.log('Analytics:', event) },
  amigos: {
    pedidosRecebidos: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase.from('amizades').select('*').eq('destinatario_id', user.id).eq('status', 'pendente');
      if (error) throw error; return data;
    },
    pedidosEnviados: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase.from('amizades').select('*').eq('solicitante_id', user.id).eq('status', 'pendente');
      if (error) throw error; return data;
    },
    enviarPedido: async (destinatario_id) => {
      const { data: { user } } = await supabase.auth.getUser();
      const { data, error } = await supabase.from('amizades').insert({ solicitante_id: user.id, destinatario_id }).select().single();
      if (error) throw error; return data;
    },
    aceitar: async (id) => {
      const { data, error } = await supabase.from('amizades').update({ status: 'aceito' }).eq('id', id).select().single();
      if (error) throw error; return data;
    },
    remover: async (id) => {
      const { error } = await supabase.from('amizades').delete().eq('id', id); if (error) throw error;
    },
  },
};
