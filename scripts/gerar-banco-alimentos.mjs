// Gera public/dados/alimentos-pt.json (IBGE) e public/dados/alimentos-en.json (USDA)
// a partir das tabelas públicas oficiais. Uso:
//
//   1. Baixe e descompacte:
//      IBGE POF 2008-2009 (https://ftp.ibge.gov.br/Orcamentos_Familiares/Pesquisa_de_Orcamentos_Familiares_2008_2009/)
//        - Tabelas_de_Composicao_Nutricional_dos_Alimentos_Consumidos_no_Brasil/tabelacompleta.zip
//        - Tabela_de_Medidas_Referidas_para_os_Alimentos_Consumidos_no_Brasil/tabelamedidas_bd.zip
//      USDA FoodData Central, Survey (FNDDS), JSON (https://fdc.nal.usda.gov/download-datasets)
//        - FoodData_Central_survey_food_json_2024-10-31.zip
//   2. Tenha o pacote xlsx (SheetJS) em algum lugar e rode:
//      XLSX_PATH=/caminho/node_modules/xlsx/xlsx.mjs node scripts/gerar-banco-alimentos.mjs \
//        tabelacompleta.xls tabelamedidas_bd.xls surveyDownload.json
//
// Licenças: IBGE permite reproduzir citando a fonte; USDA FoodData Central é CC0.
import * as fs from "fs";
import { pathToFileURL } from "url";

const [arqComp, arqMed, arqUsda] = process.argv.slice(2);
const XLSX = await import(process.env.XLSX_PATH ? pathToFileURL(process.env.XLSX_PATH).href : "xlsx");
XLSX.set_fs(fs);

const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;
const num = v => (typeof v === "number" && isFinite(v) ? v : 0);

// Alimentos básicos do dia a dia: aparecem primeiro na busca.
const DESTAQUES = new Set(["Arroz (polido, parboilizado, agulha, agulhinha)", "Arroz integral", "Feijão (preto, mulatinho, roxo, rosinha)", "Leite de vaca integral", "Leite de vaca desnatado", "Café", "Açúcar", "Suco de laranja", "Manteiga com ou sem sal", "Margarina com ou sem sal", "Queijo muçarela", "Queijo prato", "Presunto", "Tomate", "Alface", "Laranja (pera, seleta, lima, da terra)", "Biscoito salgado", "Cerveja (com ou sem álcool)", "Macarrão, cozido", "Farinha de mandioca", "Cuscuz", "Pão de forma industrializado de qualquer marca", "Pão de sal", "Peito de galinha ou frango, grelhado ou na brasa", "Carne bovina, grelhada ou na brasa", "Banana (ouro, prata, d´água, da terra)", "Mamão", "Maçã", "Iogurte natural", "Requeijão", "Refrigerante de Cola tradicional", "Ovo de galinha, cozido", "Ovo de galinha, frito", "Batata-inglesa, cozida", "Batata-inglesa, frita", "Carne moída", "Tapioca de goma", "Pão integral", "Aveia", "Azeite", "Frango inteiro, assado", "Coxinha", "Pizza", "Chocolate", "Rice, white, cooked, NS as to fat", "Egg, whole, boiled or poached", "Egg, whole, fried, NS as to fat", "Banana, raw", "Apple, raw", "Milk, whole", "Milk, reduced fat (2%)", "Bread, white", "Coffee, brewed", "Chicken breast, grilled without sauce, skin not eaten", "Orange juice, 100%, NFS", "Cheese, Cheddar", "Potato, french fries, NFS", "Hamburger, NFS", "Peanut butter", "Oatmeal, NFS", "Yogurt, Greek, NS as to type of milk, plain", "Avocado, raw", "Broccoli, raw", "Pasta, cooked", "Oats, raw", "Tea, hot, leaf, black", "Soft drink, cola", "Beer", "Pizza, cheese, from restaurant or fast food, NS as to type of crust"]);

// ---------- IBGE ----------
// Acentos que a tabela do IBGE não traz (nomes em maiúsculas sem acento).
const ACENTOS = {
  abobora: "abóbora", acafrao: "açafrão", acai: "açaí", acaja: "acajá", acaraje: "acarajé", acem: "acém", acu: "açu", acucar: "açúcar",
  adocante: "adoçante", agriao: "agrião", agua: "água", alcool: "álcool", alcoolica: "alcoólica", algodao: "algodão", almeirao: "almeirão",
  almondega: "almôndega", amendoa: "amêndoa", ananas: "ananás", avela: "avelã", baiao: "baião", bau: "baú", braco: "braço", brocolis: "brócolis",
  bufala: "búfala", bufalo: "búfalo", butia: "butiá", cabeca: "cabeça", cacarola: "caçarola", cachaca: "cachaça", cafe: "café", caja: "cajá",
  cajuina: "cajuína", camarao: "camarão", carcaca: "carcaça", carre: "carré", cha: "chá", chimarrao: "chimarrão", chines: "chinês", chicoria: "chicória",
  chourico: "chouriço", colonia: "colônia", contrafile: "contrafilé", coracao: "coração", cupuacu: "cupuaçu", cuxa: "cuxá", dende: "dendê",
  dietetico: "dietético", empadao: "empadão", energetica: "energética", especie: "espécie", figado: "fígado", file: "filé", fuba: "fubá",
  "geléia": "geleia", grao: "grão", guarana: "guaraná", hamburguer: "hambúrguer", hortela: "hortelã", inga: "ingá", instantaneo: "instantâneo",
  jaba: "jabá", jacare: "jacaré", jamelao: "jamelão", jilo: "jiló", jucara: "juçara", lactea: "láctea", lazanha: "lasanha", calabreza: "calabresa",
  levedo: "lêvedo", limao: "limão", linguica: "linguiça", linhaca: "linhaça", liquido: "líquido", maca: "maçã", macarrao: "macarrão", maco: "maço",
  mamao: "mamão", manha: "manhã", manicoba: "maniçoba", mao: "mão", maracuja: "maracujá", medio: "médio", melao: "melão", miudo: "miúdo",
  mocoto: "mocotó", moca: "moça", moida: "moída", moido: "moído", mucaja: "mucajá", mungunza: "mungunzá", musculo: "músculo", nao: "não",
  nescafe: "Nescafé", nespera: "nêspera", oleo: "óleo", oregano: "orégano", organica: "orgânica", organico: "orgânico", pacoca: "paçoca",
  pacoquinha: "paçoquinha", pa: "pá", pao: "pão", pascoa: "páscoa", pasteis: "pastéis", pate: "patê", pave: "pavê", pe: "pé", pedaco: "pedaço",
  pedacos: "pedaços", pescoco: "pescoço", pessego: "pêssego", picole: "picolé", pimentao: "pimentão", pinhao: "pinhão", pirao: "pirão", po: "pó",
  porcao: "porção", proteina: "proteína", pure: "purê", requeijao: "requeijão", rucula: "rúcula", sache: "sachê", salmao: "salmão",
  salpicao: "salpicão", salsao: "salsão", sanduiche: "sanduíche", sertao: "sertão", soluvel: "solúvel", suina: "suína", suino: "suíno",
  sufle: "suflê", tacaca: "tacacá", taca: "taça", tapereba: "taperebá", terere: "tereré", tonica: "tônica", torrao: "torrão", tracaja: "tracajá",
  tubaina: "tubaína", tucuma: "tucumã", uisque: "uísque", vatapa: "vatapá", viscera: "víscera", visceras: "vísceras", xerem: "xerém",
  xicara: "xícara", bobo: "bobó", araca: "araçá", ioio: "ioiô", abara: "abará", frances: "francês", mussarela: "muçarela", muzarella: "muçarela",
  muzzarela: "muçarela", feijao: "feijão", ne: "n.e.",
};
const MAIUSCULAS = new Set(["minas", "bahia", "bauru", "reino", "canastra", "paraguai", "coca", "cola", "fanta", "sukita", "kinder", "toddynho",
  "danette", "yakult", "ovomaltine", "gatorade", "mucilon", "sustagem", "miojo", "polenguinho", "refresko", "neston", "chocomilk", "dreher",
  "baconzitos", "amidomil", "ades", "martini", "sucrilhos", "cremogema", "vitaflocos", "vitamilho", "chester", "grustoli", "natura", "itália"]);

function palavra(p) {
  const l = p.toLowerCase();
  const a = ACENTOS[l] ?? l;
  return MAIUSCULAS.has(a) ? a[0].toUpperCase() + a.slice(1) : a;
}
function bonito(texto) {
  let s = String(texto).trim().replace(/\s+/g, " ").replace(/\bA MILANESA\b/g, "À MILANESA").replace(/\bN\. ?E\.?/g, "NE");
  s = s.replace(/[A-Za-zÀ-ÿ]+/g, palavra);
  s = s.replace(/\(\s+/g, "(").replace(/\s+\)/g, ")").replace(/\s+,/g, ",");
  return s;
}
const capitalizar = s => s.charAt(0).toUpperCase() + s.slice(1);

// Gênero e número da primeira palavra, para "Batata, cozida" / "Feijão, cozido".
const FEMININAS = new Set(["carne", "couve", "alface", "pele", "vagem", "nuggets", "fécula", "omelete", "torrada", "maçã", "romã", "avelã", "hortelã", "rã", "sopa"]);
function genero(nome) {
  const p = nome.toLowerCase().split(/[\s(,-]+/).find(w => w && w !== "mini") || "";
  const plural = /s$/.test(p) && !/(ás|ês|ós|us|is)$/.test(p);
  const base = plural ? p.replace(/s$/, "") : p;
  const fem = FEMININAS.has(base) || /(a|ã|ade|agem)$/.test(base);
  return { fem, plural };
}
const ADJ = { "COZIDO(A)": "cozido", "FRITO(A)": "frito", "ASSADO(A)": "assado", "REFOGADO(A)": "refogado", "CRU(A)": "cru", "ENSOPADO": "ensopado",
  "GRELHADO(A)/BRASA/CHURRASCO": "grelhado", "EMPANADO(A)/A MILANESA": "empanado" };
const LOCUCAO = { "MOLHO VERMELHO": "ao molho vermelho", "SOPA": "em sopa", "AO VINAGRETE": "ao vinagrete", "MOLHO BRANCO": "ao molho branco",
  "AO ALHO E OLEO": "ao alho e óleo", "COM MANTEIGA/OLEO": "com manteiga ou óleo", "MINGAU": "em mingau" };
function flexionar(adj, { fem, plural }) {
  let a = adj;
  if (fem) a = a === "cru" ? "crua" : a.replace(/o$/, "a");
  if (plural) a = a === "cru" ? "crus" : a + "s";
  return a;
}
function preparo(prep, nome) {
  if (prep === "NAO SE APLICA") return "";
  if (ADJ[prep]) { const a = flexionar(ADJ[prep], genero(nome)); return prep.includes("MILANESA") ? `${a} (à milanesa)` : prep.includes("GRELHADO") ? `${a} ou na brasa` : a; }
  return LOCUCAO[prep] || bonito(prep).toLowerCase();
}

// Sinônimos de busca para nomes do IBGE que diferem do uso comum.
const SINONIMOS = [
  [/^PAO DE SAL/, "pão francês cacetinho pão careca"], [/^MANDIOCA/, "aipim macaxeira"], [/^AIPIM|^MACAXEIRA/, "mandioca"],
  [/^TANGERINA|^MEXERICA|^BERGAMOTA/, "mexerica bergamota tangerina ponkan"], [/MUZZARELA|MUZARELLA|MUSSARELA/, "mussarela muçarela"],
  [/^BATATA-INGLESA/, "batata inglesa"], [/^ABOBORA|^JERIMUM/, "jerimum abóbora"], [/^REFRIGERANTE DE COLA/, "coca cola refri"],
  [/^REFRIGERANTE/, "refri"], [/^IOGURTE/, "yogurt"], [/^AGUA$/, "água mineral"], [/^CAFE/, "cafezinho"], [/^FRANGO|^PEITO DE FRANGO|^COXA DE FRANGO/, "galinha"],
  [/^CARNE BOVINA|^BIFE/, "carne de boi bife"], [/^CARNE SUINA/, "porco"], [/^MACARRAO/, "massa espaguete"], [/^OVO DE GALINHA/, "ovo"],
  [/^TAPIOCA/, "beiju"], [/^SALSICHA/, "cachorro quente"], [/^HAMBURGUER/, "burger"], [/^MILHO VERDE/, "milho"], [/^CHA /, "chá"],
];

function lerPlanilha(arq) {
  const wb = XLSX.readFile(arq);
  return XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
}

function gerarIbge() {
  const linhas = lerPlanilha(arqComp);
  const cab = linhas.find(r => String(r[0]).includes("CÓDIGO DO ALIMENTO")).map(c => String(c).replace(/\s+/g, " ").trim());
  const col = nome => { const i = cab.findIndex(c => c.startsWith(nome)); if (i < 0) throw new Error(`coluna ${nome}`); return i; };
  const C = {
    kcal: col("ENERGIA"), prot: col("PROTEÍNA"), gord: col("LIPÍDEOS"), carb: col("CARBOIDRATO"), fibra: col("FIBRA"), ca: col("CÁLCIO"),
    fe: col("FERRO"), na: col("SÓDIO (mg)"), naAd: col("SÓDIO DE ADIÇÃO"), k: col("POTÁSSIO"), vitA: col("VITAMINA A"), vitC: col("VITAMINA C"),
    col: col("COLESTEROL"), sat: col("ÁCIDOS GRAXOS SATURADOS"), mono: col("ÁCIDOS GRAXOS MONOINSATURADOS"), poli: col("ÁCIDOS GRAXOS POLIINSATURADOS"),
    trans: col("ÁCIDOS GRAXOS TRANS"), acucar: col("AÇÚCAR TOTAL"), ref: col("REFE"), refDesc: col("DESCRIÇÃO NA REFERÊNCIA"),
  };
  const comp = linhas.filter(r => typeof r[0] === "number");

  const med = lerPlanilha(arqMed).filter(r => typeof r[0] === "number");
  const medidas = new Map();
  for (const r of med) {
    const chave = `${r[0]}|${r[2]}`;
    if (!medidas.has(chave)) medidas.set(chave, { padrao: r[7], lista: [] });
    medidas.get(chave).lista.push([r[5], Number(r[8])]);
  }

  const itens = [];
  for (const r of comp) {
    const nomeBase = capitalizar(bonito(r[1]).replace(/,? etc\)/i, ")").replace(/\(\s*\)/, "").trim());
    const prep = preparo(r[3], nomeBase);
    const nome = prep ? `${nomeBase}, ${prep}` : nomeBase;
    const m = medidas.get(`${r[0]}|${r[2]}`);
    const lista = []; const vistos = new Set(); let ml = null;
    for (const [tipo, g] of m?.lista || []) {
      if (!(g > 0)) continue;
      if (tipo === "GRAMA" || tipo === "QUILO" || tipo === "LITRO") continue;
      if (tipo === "MILILITRO") { ml = r2(g); continue; }
      let n = bonito(tipo).toLowerCase().replace("colher de arroz/servir", "colher de servir").replace("lata (ne)", "lata").replace("garrafa (ne)", "garrafa");
      if (vistos.has(n)) continue; vistos.add(n);
      lista.push([n, r1(g), tipo === m.padrao ? 1 : 0]);
    }
    lista.sort((a, b) => b[2] - a[2]);
    const sod = num(r[C.na]) + num(r[C.naAd]);
    const sin = SINONIMOS.filter(([re]) => re.test(r[1])).map(([, s]) => s);
    if (num(r[C.ref]) === 2 && r[C.refDesc]) sin.push(String(r[C.refDesc]).replace(/\(.*?\)/g, " ").replace(/[\d,]+\s*(g|ml)\b/g, " "));
    itens.push([
      nome,
      Math.round(num(r[C.kcal])), r1(num(r[C.prot])), r1(num(r[C.carb])), r1(num(r[C.gord])),
      r1(num(r[C.fibra])), r1(num(r[C.acucar])), r1(num(r[C.sat])), Math.round(num(r[C.col])), Math.round(sod), Math.round(num(r[C.k])),
      r1(num(r[C.trans])), r1(num(r[C.mono])), r1(num(r[C.poli])), Math.round(num(r[C.ca])), r1(num(r[C.fe])), Math.round(num(r[C.vitA])), r1(num(r[C.vitC])),
      lista.map(([n, g]) => [n, g]), ml, sin.join(" ").toLowerCase().replace(/\s+/g, " ").trim() || null, DESTAQUES.has(nome) ? 1 : 0,
    ]);
  }
  return itens;
}

// ---------- USDA FNDDS ----------
function gerarUsda() {
  const dados = JSON.parse(fs.readFileSync(arqUsda, "utf8"));
  const N = { kcal: "208", prot: "203", gord: "204", carb: "205", fibra: "291", acucar: "269", sat: "606", col: "601", na: "307", k: "306",
    trans: "605", mono: "645", poli: "646", ca: "301", fe: "303", vitA: "320", vitC: "401" };
  const itens = [];
  for (const f of dados.SurveyFoods) {
    const v = {}; for (const fn of f.foodNutrients || []) v[fn.nutrient?.number] = fn.amount;
    if (v[N.kcal] == null) continue;
    const g = k => num(v[N[k]]);
    const porcoes = (f.foodPortions || []).filter(p => p.gramWeight > 0 && !/not specified/i.test(p.portionDescription))
      .sort((a, b) => a.sequenceNumber - b.sequenceNumber);
    const lista = []; const vistos = new Set();
    for (const p of porcoes) { const n = p.portionDescription.replace(/^1 /, ""); if (vistos.has(n)) continue; vistos.add(n); lista.push([n, r1(p.gramWeight)]); if (lista.length >= 10) break; }
    itens.push([
      f.description,
      Math.round(g("kcal")), r1(g("prot")), r1(g("carb")), r1(g("gord")),
      r1(g("fibra")), r1(g("acucar")), r1(g("sat")), Math.round(g("col")), Math.round(g("na")), Math.round(g("k")),
      r1(g("trans")), r1(g("mono")), r1(g("poli")), Math.round(g("ca")), r1(g("fe")), Math.round(g("vitA")), r1(g("vitC")),
      lista, null, f.wweiaFoodCategory?.wweiaFoodCategoryDescription?.toLowerCase() || null, DESTAQUES.has(f.description) ? 1 : 0,
    ]);
  }
  return itens;
}

const CAMPOS = ["nome", "calorias", "proteinas", "carboidratos", "gorduras", "fibra", "acucar", "gordura_saturada", "colesterol", "sodio", "potassio",
  "gordura_trans", "gordura_mono", "gordura_poli", "calcio", "ferro", "vitamina_a", "vitamina_c", "medidas", "ml", "sinonimos", "destaque"];

fs.mkdirSync("public/dados", { recursive: true });
const pt = gerarIbge();
fs.writeFileSync("public/dados/alimentos-pt.json", JSON.stringify({ fonte: "IBGE", versao: "POF 2008-2009", campos: CAMPOS, itens: pt }));
console.log("pt", pt.length);
if (arqUsda) {
  const en = gerarUsda();
  fs.writeFileSync("public/dados/alimentos-en.json", JSON.stringify({ fonte: "USDA", versao: "FNDDS 2021-2023", campos: CAMPOS, itens: en }));
  console.log("en", en.length);
}
