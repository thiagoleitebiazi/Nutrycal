// Atividades com gasto energético em METs (equivalentes metabólicos), valores
// aproximados do Compendium of Physical Activities (Ainsworth et al., referência
// científica pública). Calorias = MET × peso (kg) × horas.
// tipo: "Cardio" ou "Fortalecimento" (valores aceitos pela tabela registro_exercicio).

export const EXERCICIOS = [
  { id: "caminhada_leve", met: 3.0, tipo: "Cardio", n: ["Caminhada leve (~4 km/h)", "Easy walk (~4 km/h)", "Caminata suave (~4 km/h)", "Marche lente (~4 km/h)", "Lockeres Gehen (~4 km/h)"] },
  { id: "caminhada_rapida", met: 4.3, tipo: "Cardio", n: ["Caminhada rápida (~6 km/h)", "Brisk walk (~6 km/h)", "Caminata rápida (~6 km/h)", "Marche rapide (~6 km/h)", "Zügiges Gehen (~6 km/h)"] },
  { id: "trilha", met: 6.0, tipo: "Cardio", n: ["Trilha", "Hiking", "Senderismo", "Randonnée", "Wandern"] },
  { id: "corrida_leve", met: 8.3, tipo: "Cardio", n: ["Corrida leve (~8 km/h)", "Easy run (~8 km/h)", "Carrera suave (~8 km/h)", "Course lente (~8 km/h)", "Lockerer Lauf (~8 km/h)"] },
  { id: "corrida_moderada", met: 9.8, tipo: "Cardio", n: ["Corrida moderada (~10 km/h)", "Moderate run (~10 km/h)", "Carrera moderada (~10 km/h)", "Course modérée (~10 km/h)", "Mittlerer Lauf (~10 km/h)"] },
  { id: "corrida_rapida", met: 11.8, tipo: "Cardio", n: ["Corrida rápida (~12 km/h)", "Fast run (~12 km/h)", "Carrera rápida (~12 km/h)", "Course rapide (~12 km/h)", "Schneller Lauf (~12 km/h)"] },
  { id: "esteira_inclinada", met: 6.0, tipo: "Cardio", n: ["Esteira com inclinação", "Incline treadmill walk", "Cinta inclinada", "Tapis incliné", "Laufband mit Steigung"] },
  { id: "bike_leve", met: 4.0, tipo: "Cardio", n: ["Bicicleta leve (passeio)", "Easy cycling (leisure)", "Bicicleta suave (paseo)", "Vélo tranquille", "Gemütliches Radfahren"] },
  { id: "bike_moderada", met: 8.0, tipo: "Cardio", n: ["Bicicleta moderada (~20 km/h)", "Moderate cycling (~20 km/h)", "Bicicleta moderada (~20 km/h)", "Vélo modéré (~20 km/h)", "Mittleres Radfahren (~20 km/h)"] },
  { id: "bike_ergometrica", met: 6.8, tipo: "Cardio", n: ["Bicicleta ergométrica", "Stationary bike", "Bicicleta estática", "Vélo d'appartement", "Heimtrainer"] },
  { id: "spinning", met: 8.5, tipo: "Cardio", n: ["Spinning", "Spin class", "Spinning", "Spinning", "Spinning"] },
  { id: "eliptico", met: 5.0, tipo: "Cardio", n: ["Elíptico", "Elliptical", "Elíptica", "Vélo elliptique", "Crosstrainer"] },
  { id: "remo", met: 7.0, tipo: "Cardio", n: ["Remo ergométrico", "Rowing machine", "Remo ergómetro", "Rameur", "Rudergerät"] },
  { id: "escada", met: 9.0, tipo: "Cardio", n: ["Escada / simulador de escada", "Stair climber", "Escaladora", "Simulateur d'escalier", "Treppensteiger"] },
  { id: "pular_corda", met: 11.8, tipo: "Cardio", n: ["Pular corda", "Jump rope", "Saltar la cuerda", "Corde à sauter", "Seilspringen"] },
  { id: "natacao_moderada", met: 5.8, tipo: "Cardio", n: ["Natação moderada", "Moderate swimming", "Natación moderada", "Natation modérée", "Mittleres Schwimmen"] },
  { id: "natacao_intensa", met: 9.8, tipo: "Cardio", n: ["Natação intensa", "Vigorous swimming", "Natación intensa", "Natation intense", "Intensives Schwimmen"] },
  { id: "hiit", met: 8.0, tipo: "Cardio", n: ["HIIT / treino intervalado", "HIIT / interval training", "HIIT / intervalos", "HIIT / fractionné", "HIIT / Intervalltraining"] },
  { id: "crossfit", met: 8.0, tipo: "Fortalecimento", n: ["Treino funcional / CrossFit", "Functional training / CrossFit", "Funcional / CrossFit", "Fonctionnel / CrossFit", "Funktionstraining / CrossFit"] },
  { id: "musculacao", met: 3.5, tipo: "Fortalecimento", n: ["Musculação", "Weight training", "Pesas", "Musculation", "Krafttraining"] },
  { id: "musculacao_intensa", met: 6.0, tipo: "Fortalecimento", n: ["Musculação intensa", "Heavy weight training", "Pesas intensas", "Musculation intense", "Intensives Krafttraining"] },
  { id: "calistenia", met: 3.8, tipo: "Fortalecimento", n: ["Calistenia (flexões, abdominais)", "Calisthenics (push-ups, sit-ups)", "Calistenia", "Callisthénie", "Calisthenics"] },
  { id: "pilates", met: 3.0, tipo: "Fortalecimento", n: ["Pilates", "Pilates", "Pilates", "Pilates", "Pilates"] },
  { id: "yoga", met: 2.5, tipo: "Fortalecimento", n: ["Yoga", "Yoga", "Yoga", "Yoga", "Yoga"] },
  { id: "alongamento", met: 2.3, tipo: "Fortalecimento", n: ["Alongamento", "Stretching", "Estiramiento", "Étirements", "Dehnen"] },
  { id: "danca", met: 7.3, tipo: "Cardio", n: ["Dança aeróbica / Zumba", "Aerobic dance / Zumba", "Baile aeróbico / Zumba", "Danse aérobique / Zumba", "Aerobic-Tanz / Zumba"] },
  { id: "lutas", met: 10.3, tipo: "Cardio", n: ["Lutas / artes marciais", "Martial arts", "Artes marciales", "Arts martiaux", "Kampfsport"] },
  { id: "futebol", met: 7.0, tipo: "Cardio", n: ["Futebol", "Soccer", "Fútbol", "Football", "Fußball"] },
  { id: "basquete", met: 6.5, tipo: "Cardio", n: ["Basquete", "Basketball", "Baloncesto", "Basket-ball", "Basketball"] },
  { id: "volei", met: 4.0, tipo: "Cardio", n: ["Vôlei", "Volleyball", "Vóleibol", "Volley-ball", "Volleyball"] },
  { id: "tenis", met: 7.3, tipo: "Cardio", n: ["Tênis", "Tennis", "Tenis", "Tennis", "Tennis"] },
  { id: "beach_tennis", met: 6.0, tipo: "Cardio", n: ["Beach tennis / padel", "Beach tennis / padel", "Beach tenis / pádel", "Beach tennis / padel", "Beachtennis / Padel"] },
  { id: "limpeza", met: 3.3, tipo: "Cardio", n: ["Faxina / tarefas de casa", "House cleaning", "Limpieza de casa", "Ménage", "Hausputz"] },
  { id: "jardinagem", met: 3.8, tipo: "Cardio", n: ["Jardinagem", "Gardening", "Jardinería", "Jardinage", "Gartenarbeit"] },
];

const IDIOMAS = ["pt", "en", "es", "fr", "de"];

export function nomeExercicio(ex, lang) {
  return ex.n[IDIOMAS.indexOf(lang)] || ex.n[1];
}

export function buscarExercicios(query, lang) {
  const q = (query || "").trim().toLowerCase();
  const lista = EXERCICIOS.map(e => ({ ...e, nome: nomeExercicio(e, lang) }));
  return q ? lista.filter(e => e.nome.toLowerCase().includes(q)) : lista;
}

export function caloriasExercicio(met, pesoKg, minutos) {
  const kg = Number(pesoKg) > 0 ? Number(pesoKg) : 70;
  return Math.round(met * kg * ((Number(minutos) || 0) / 60));
}
