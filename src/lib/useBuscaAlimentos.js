import { useEffect, useState } from "react";
import { buscarAlimentosTabela, normalizar } from "@/lib/bancoAlimentos";
import { buscarComunidade } from "@/lib/comunidade";
import { buscarProdutosPorNome } from "@/lib/openFoodFacts";
import { criarBase, basePorPorcao } from "@/lib/porcoes";

// Base pronta de qualquer resultado da busca.
export function baseDoItem(item) {
  if (item.base) return item.base;
  if (item.fonte === "meus") return basePorPorcao(item, item.gramas_porcao);
  return criarBase(item, "100g");
}

// Busca em todas as fontes, na ordem em que aparecem:
//   1. meus alimentos (lista passada pela tela)
//   2. tabela oficial do idioma (IBGE em português, USDA nos outros) — no aparelho, instantânea
//   3. comunidade NutryCal e 4. produtos de marca do Open Food Facts — pela rede, com espera de 400 ms
export function useBuscaAlimentos(query, lang, meus = []) {
  const [locais, setLocais] = useState([]);
  const [remotos, setRemotos] = useState({ comunidade: [], produtos: [] });
  const [buscandoRede, setBuscandoRede] = useState(false);
  const q = normalizar(query);

  useEffect(() => {
    if (q.length < 2) { setLocais([]); return; }
    let ativo = true;
    const toks = q.split(" ");
    const meusAchados = meus
      .filter(m => { const n = normalizar(m.nome); return toks.every(tk => n.includes(tk)); })
      .slice(0, 5).map(m => ({ ...m, fonte: "meus" }));
    setLocais(meusAchados);
    buscarAlimentosTabela(query, lang, 20)
      .then(tab => { if (ativo) setLocais([...meusAchados, ...tab]); })
      .catch(() => {});
    return () => { ativo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lang, meus]);

  useEffect(() => {
    setRemotos({ comunidade: [], produtos: [] });
    if (q.length < 2) { setBuscandoRede(false); return; }
    let ativo = true;
    setBuscandoRede(true);
    const timer = setTimeout(() => {
      Promise.all([
        buscarComunidade(query, lang).catch(() => []),
        buscarProdutosPorNome(query, lang).catch(() => []),
      ]).then(([comunidade, produtos]) => { if (ativo) setRemotos({ comunidade, produtos }); })
        .finally(() => { if (ativo) setBuscandoRede(false); });
    }, 400);
    return () => { ativo = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lang]);

  // Junta sem repetir nomes.
  const vistos = new Set();
  const resultados = [...locais, ...remotos.comunidade, ...remotos.produtos].filter(r => {
    const k = normalizar(r.nome);
    if (!k || vistos.has(k)) return false;
    vistos.add(k); return true;
  });
  return { resultados, buscandoRede, consultaValida: q.length >= 2 };
}
