// Ajuste diário (kcal) aplicado à manutenção conforme o ritmo semanal escolhido.
export const AJUSTE_SEMANAL = { "Perder 0,25 kg por semana": -250, "Perder 0,5 kg por semana": -500, "Ganhar 0,25 kg por semana": 250, "Ganhar 0,5 kg por semana": 500 };

// Projeção de peso: se todos os dias fossem como hoje, quanto a pessoa pesaria em N semanas.
// 7.700 kcal ≈ 1 kg de gordura corporal (aproximação usual).
export function projetarPeso({ pesoAtual, metaCalorias, metaSemanal, consumido, queimado, semanas = 5 }) {
  const manutencao = (Number(metaCalorias) || 0) - (AJUSTE_SEMANAL[metaSemanal] || 0);
  const liquido = (Number(consumido) || 0) - (Number(queimado) || 0);
  const kg = Number(pesoAtual) + ((liquido - manutencao) * semanas * 7) / 7700;
  return Math.round(kg * 10) / 10;
}

export function calcCalorias(d) {
  const peso = Number(d.peso_atual), altura = Number(d.altura), idade = Number(d.idade);
  if (!peso || !altura || !idade) return { calorias: 2000, proteinas: 100, carboidratos: 250, gorduras: 65 };
  let bmr = d.sexo === "Feminino" ? 447.593 + (9.247 * peso) + (3.098 * altura) - (4.330 * idade) : 88.362 + (13.397 * peso) + (4.799 * altura) - (5.677 * idade);
  const fatores = { "Não muito ativo": 1.2, "Levemente ativo": 1.375, "Ativo": 1.55, "Bastante ativo": 1.725 };
  let tdee = bmr * (fatores[d.nivel_atividade] || 1.375);
  const ajuste = { "Perder 0,25 kg por semana": -250, "Perder 0,5 kg por semana": -500, "Ganhar 0,25 kg por semana": 250, "Ganhar 0,5 kg por semana": 500 };
  tdee += (ajuste[d.meta_semanal] || 0);
  const calorias = Math.round(tdee);
  return { calorias, proteinas: Math.round((calorias * 0.20) / 4), carboidratos: Math.round((calorias * 0.50) / 4), gorduras: Math.round((calorias * 0.30) / 9) };
}
