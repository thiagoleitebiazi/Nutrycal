import { base44 } from "@/api/base44Client";

// Exporta todos os registros da pessoa num único CSV (separado por ";", com BOM
// para o Excel abrir acentos corretamente), uma seção por tipo de registro.
const FONTES = [
  ["diario", "DiarioAlimentar", ["data", "refeicao", "alimento", "quantidade", "unidade", "calorias", "proteinas", "carboidratos", "gorduras", "fibra", "acucar", "sodio"]],
  ["peso", "RegistroPeso", ["data", "peso"]],
  ["exercicio", "RegistroExercicio", ["data", "nome", "tipo", "duracao_minutos", "calorias_queimadas", "series", "repeticoes", "carga_kg"]],
  ["agua", "RegistroAgua", ["data", "copos"]],
  ["sono", "RegistroSono", ["data", "horas"]],
  ["glicose", "RegistroGlicose", ["data", "periodo", "valor"]],
  ["jejum", "SessaoJejum", ["inicio", "fim", "meta_horas"]],
  ["notas", "NotaDiaria", ["data", "texto"]],
];

const celula = v => {
  if (v === null || v === undefined) return "";
  const s = typeof v === "number" ? String(v).replace(".", ",") : String(v);
  return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export async function exportarCSV() {
  const linhas = [];
  for (const [secao, entidade, colunas] of FONTES) {
    let registros = [];
    try { registros = await base44.entities[entidade].filter({}, colunas.includes("data") ? "data" : colunas[0], 10000); } catch { continue; }
    linhas.push(`# ${secao}`, colunas.join(";"));
    for (const r of registros) linhas.push(colunas.map(c => celula(r[c])).join(";"));
    linhas.push("");
  }
  const blob = new Blob(["﻿" + linhas.join("\r\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `nutrycal-dados-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
