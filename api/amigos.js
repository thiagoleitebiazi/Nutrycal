import { createClient } from "@supabase/supabase-js";
import { aplicarCors } from "./_lib/cors.js";

// O listUsers do supabase-js ignora filtro por e-mail (só aceita page/perPage).
// Usamos o parâmetro "filter" da API admin do GoTrue e conferimos o e-mail exato;
// se não achar, percorremos as páginas como reserva. Nunca devolve outra pessoa.
async function buscarUsuarioPorEmail(supabaseAdmin, email) {
  const url = process.env.VITE_SUPABASE_URL.replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const mesmoEmail = u => (u.email || "").toLowerCase() === email;
  try {
    const r = await fetch(`${url}/auth/v1/admin/users?filter=${encodeURIComponent(email)}&per_page=50`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (r.ok) {
      const j = await r.json();
      const achado = (j.users || []).find(mesmoEmail);
      if (achado) return achado;
    }
  } catch {}
  for (let page = 1; page <= 50; page++) {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const achado = (data?.users || []).find(mesmoEmail);
    if (achado) return achado;
    if (!data?.users || data.users.length < 1000) break;
  }
  return null;
}

function calcularStreak(datasSet) {
  let streak = 0;
  const cursor = new Date();
  const hojeStr = cursor.toISOString().slice(0, 10);
  if (!datasSet.has(hojeStr)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  while (true) {
    const str = cursor.toISOString().slice(0, 10);
    if (!datasSet.has(str)) break;
    streak++;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export default async function handler(req, res) {
  if (aplicarCors(req, res)) return;
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    if (!token) {
      res.status(401).json({ error: "Não autenticado." });
      return;
    }
    const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) {
      res.status(401).json({ error: "Sessão inválida." });
      return;
    }

    const supabaseAdmin = createClient(process.env.VITE_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);
    const action = req.query.action;

    if (action === "find") {
      const { email } = req.body || {};
      if (!email) { res.status(400).json({ error: "E-mail ausente." }); return; }
      const emailAlvo = String(email).toLowerCase().trim();
      if (emailAlvo === (user.email || "").toLowerCase().trim()) {
        res.status(400).json({ error: "Você não pode adicionar a si mesmo." });
        return;
      }
      const alvo = await buscarUsuarioPorEmail(supabaseAdmin, emailAlvo);
      if (!alvo) { res.status(404).json({ error: "Nenhum usuário do NutryCal encontrado com esse e-mail." }); return; }
      const { data: perfil } = await supabaseAdmin.from("user_profiles").select("nome").eq("user_id", alvo.id).single();
      res.status(200).json({ userId: alvo.id, nome: perfil?.nome || "Usuário" });
      return;
    }

    if (action === "requests") {
      const { data: pedidos, error: pedidosError } = await supabaseAdmin
        .from("amizades").select("*").eq("status", "pendente")
        .or(`solicitante_id.eq.${user.id},destinatario_id.eq.${user.id}`);
      if (pedidosError) throw pedidosError;
      const outrosIds = (pedidos || []).map(p => (p.solicitante_id === user.id ? p.destinatario_id : p.solicitante_id));
      const { data: perfis } = await supabaseAdmin.from("user_profiles").select("user_id, nome").in("user_id", outrosIds.length ? outrosIds : ["00000000-0000-0000-0000-000000000000"]);
      const nomeById = Object.fromEntries((perfis || []).map(p => [p.user_id, p.nome]));
      const recebidos = (pedidos || []).filter(p => p.destinatario_id === user.id).map(p => ({ id: p.id, userId: p.solicitante_id, nome: nomeById[p.solicitante_id] || "Usuário" }));
      const enviados = (pedidos || []).filter(p => p.solicitante_id === user.id).map(p => ({ id: p.id, userId: p.destinatario_id, nome: nomeById[p.destinatario_id] || "Usuário" }));
      res.status(200).json({ recebidos, enviados });
      return;
    }

    if (action === "status") {
      const { data: amizades, error: amizadesError } = await supabaseAdmin
        .from("amizades").select("*").eq("status", "aceito")
        .or(`solicitante_id.eq.${user.id},destinatario_id.eq.${user.id}`);
      if (amizadesError) throw amizadesError;
      const amizadePorAmigo = Object.fromEntries((amizades || []).map(a => [a.solicitante_id === user.id ? a.destinatario_id : a.solicitante_id, a.id]));
      const friendIds = Object.keys(amizadePorAmigo);
      if (friendIds.length === 0) { res.status(200).json({ amigos: [] }); return; }
      const { data: perfis } = await supabaseAdmin.from("user_profiles").select("user_id, nome").in("user_id", friendIds);
      const nomeById = Object.fromEntries((perfis || []).map(p => [p.user_id, p.nome]));
      const desde = new Date();
      desde.setUTCDate(desde.getUTCDate() - 60);
      const { data: registros, error: registrosError } = await supabaseAdmin
        .from("diario_alimentar").select("user_id, data").in("user_id", friendIds).gte("data", desde.toISOString().slice(0, 10));
      if (registrosError) throw registrosError;
      const datasPorUsuario = {};
      for (const r of registros || []) {
        if (!datasPorUsuario[r.user_id]) datasPorUsuario[r.user_id] = new Set();
        datasPorUsuario[r.user_id].add(r.data);
      }
      const hojeStr = new Date().toISOString().slice(0, 10);
      const amigos = friendIds.map(id => {
        const datas = datasPorUsuario[id] || new Set();
        return { userId: id, amizadeId: amizadePorAmigo[id], nome: nomeById[id] || "Usuário", registrouHoje: datas.has(hojeStr), streak: calcularStreak(datas) };
      });
      res.status(200).json({ amigos });
      return;
    }

    res.status(400).json({ error: "Ação inválida." });
  } catch (err) {
    console.error("amigos api error:", err.message);
    res.status(500).json({ error: "Não foi possível processar a solicitação." });
  }
}
