// Chave geral do NutryCal Plus.
// Desligada (padrão): nenhuma tela de assinatura aparece e todos os recursos ficam
// liberados para qualquer conta — usado na fase de testes.
// Para ligar: variável VITE_PLUS_ATIVO=true na Vercel (vale para o site e para
// api/analisar-foto.js) e publicar de novo.
export const PLUS_ATIVO = import.meta.env.VITE_PLUS_ATIVO === "true";
