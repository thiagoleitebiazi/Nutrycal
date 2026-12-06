import { useEffect, useState } from "react";
import { buscarAlimentosTabela, normalizar } from "@/lib/bancoAlimentos";
import { buscarComunidade } from "@/lib/comunidade";
import { buscarProdutosPagina } from "@/lib/openFoodFacts";
import { criarBase, basePorPorcao, unidadesDisponiveis } from "@/lib/porcoes";

// Base pronta de qualquer resultado da busca.
export function baseDoItem(item) {
  if (item.base) return item.base;
  if (item.fonte === "meus") return basePorPorcao(item, item.gramas_porcao);
  return criarBase(item, "100g");
}

// Última porção registrada deste alimento (como o app sugere da próxima vez):
// { unidade, quantidade } se a unidade ainda existir na base, senão null.
export function ultimaPorcao(historico, base) {
  const nome = normalizar(base?.nome);
  if (!nome) return null;
  const reg = historico.find(r => normalizar(r.alimento) === nome && r.unidade && Number(r.quantidade) > 0);
  if (!reg || !unidadesDisponiveis(base).includes(reg.unidade)) return null;
  return { unidade: reg.unidade, quantidade: Number(reg.quantidade) };
}

// Busca em todas as fontes, na ordem em que aparecem:
//   1. meus alimentos (lista passada pela tela)
//   2. tabelas oficiais do idioma (IBGE e TACO em português, USDA nos outros) — no aparelho, instantânea
//   3. comunidade NutryCal e 4. produtos de marca do Open Food Facts — pela rede, com espera de 400 ms
// carregarMais() traz a próxima página de produtos de marca.
export function useBuscaAlimentos(query, lang, meus = []) {
  const [locais, setLocais] = useState([]);
  const [comunidade, setComunidade] = useState([]);
  const [produtos, setProdutos] = useState({ itens: [], pagina: 0, temMais: false });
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
    buscarAlimentosTabela(query, lang, 25)
      .then(tab => { if (ativo) setLocais([...meusAchados, ...tab]); })
      .catch(() => {});
    return () => { ativo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lang, meus]);

  useEffect(() => {
    setComunidade([]); setProdutos({ itens: [], pagina: 0, temMais: false });
    if (q.length < 2) { setBuscandoRede(false); return; }
    let ativo = true;
    setBuscandoRede(true);
    const timer = setTimeout(() => {
      Promise.all([
        buscarComunidade(query, lang).catch(() => []),
        buscarProdutosPagina(query, lang, 1).catch(() => ({ itens: [], temMais: false })),
      ]).then(([com, prod]) => { if (ativo) { setComunidade(com); setProdutos({ itens: prod.itens, pagina: 1, temMais: prod.temMais }); } })
        .finally(() => { if (ativo) setBuscandoRede(false); });
    }, 400);
    return () => { ativo = false; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lang]);

  const carregarMais = () => {
    if (buscandoRede || !produtos.temMais) return;
    const consulta = q; const proxima = produtos.pagina + 1;
    setBuscandoRede(true);
    buscarProdutosPagina(query, lang, proxima)
      .then(prod => { if (normalizar(query) === consulta) setProdutos(p => ({ itens: [...p.itens, ...prod.itens], pagina: proxima, temMais: prod.temMais })); })
      .catch(() => setProdutos(p => ({ ...p, temMais: false })))
      .finally(() => setBuscandoRede(false));
  };

  // Junta sem repetir nomes.
  const vistos = new Set();
  const resultados = [...locais, ...comunidade, ...produtos.itens].filter(r => {
    const k = normalizar(r.nome);
    if (!k || vistos.has(k)) return false;
    vistos.add(k); return true;
  });
  return { resultados, buscandoRede, consultaValida: q.length >= 2, temMais: produtos.temMais, carregarMais };
}
