import { createClient } from "@supabase/supabase-js";
import { aplicarCors } from "./_lib/cors.js";

const PROMPT = `Você é um nutricionista analisando uma foto de comida. Identifique o(s) alimento(s) principais no prato e estime, para TODA a porção visível na foto (não por 100g):
- nome: nome curto do prato/alimento em português
- calorias: número (kcal)
- proteinas: número (gramas)
- carboidratos: número (gramas)
- gorduras: número (gramas)

Responda APENAS com um objeto JSON válido, sem markdown, sem texto adicional, no formato exato:
{"nome": "...", "calorias": 0, "proteinas": 0, "carboidratos": 0, "gorduras": 0}

Se a imagem não mostrar comida reconhecível, responda: {"erro": "nao_identificado"}`;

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

    // Recurso do Plus (só cobrado quando VITE_PLUS_ATIVO=true): cada análise custa uma chamada paga à API da Anthropic.
    const supabaseUsuario = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } } });
    const { data: perfil } = await supabaseUsuario.from("user_profiles").select("premium").eq("user_id", user.id).maybeSingle();
    if (process.env.VITE_PLUS_ATIVO === "true" && !perfil?.premium) {
      res.status(402).json({ error: "premium_necessario" });
      return;
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      res.status(503).json({ error: "Reconhecimento de foto ainda não está configurado." });
      return;
    }

    const { image, mediaType } = req.body || {};
    if (!image) {
      res.status(400).json({ error: "Imagem ausente." });
      return;
    }

    const anthropicRes = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 300,
        messages: [{
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType || "image/jpeg", data: image } },
            { type: "text", text: PROMPT },
          ],
        }],
      }),
    });

    if (!anthropicRes.ok) {
      const errBody = await anthropicRes.text();
      console.error("Anthropic API error:", anthropicRes.status, errBody);
      res.status(502).json({ error: "Não foi possível analisar a foto." });
      return;
    }

    const data = await anthropicRes.json();
    const textoResposta = data.content?.[0]?.text || "";
    let resultado;
    try {
      resultado = JSON.parse(textoResposta.trim());
    } catch {
      const match = textoResposta.match(/\{[\s\S]*\}/);
      resultado = match ? JSON.parse(match[0]) : null;
    }

    if (!resultado || resultado.erro) {
      res.status(422).json({ error: "nao_identificado" });
      return;
    }

    res.status(200).json({
      nome: String(resultado.nome || "Alimento"),
      calorias: Number(resultado.calorias) || 0,
      proteinas: Number(resultado.proteinas) || 0,
      carboidratos: Number(resultado.carboidratos) || 0,
      gorduras: Number(resultado.gorduras) || 0,
    });
  } catch (err) {
    console.error("analisar-foto error:", err.message);
    res.status(500).json({ error: "Não foi possível analisar a foto." });
  }
}
