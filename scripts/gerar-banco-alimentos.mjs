// Gera public/dados/alimentos-pt.json (IBGE) e public/dados/alimentos-en.json (USDA)
// a partir das tabelas públicas oficiais. Uso:
//
//   1. Baixe e descompacte:
//      IBGE POF 2008-2009 (https://ftp.ibge.gov.br/Orcamentos_Familiares/Pesquisa_de_Orcamentos_Familiares_2008_2009/)
//        - Tabelas_de_Composicao_Nutricional_dos_Alimentos_Consumidos_no_Brasil/tabelacompleta.zip
//        - Tabela_de_Medidas_Referidas_para_os_Alimentos_Consumidos_no_Brasil/tabelamedidas_bd.zip
//      USDA FoodData Central (https://fdc.nal.usda.gov/download-datasets)
//        - FoodData_Central_survey_food_json_2024-10-31.zip (FNDDS, JSON)
//        - FoodData_Central_sr_legacy_food_csv_2018-04.zip (SR Legacy, CSV; passe a pasta descompactada)
//      TACO 4ª edição (NEPA/Unicamp), planilha original "Taco_4a_edicao_2011.xls"
//        (cópia em https://github.com/raulfdm/taco-api/tree/main/references)
//   2. Tenha o pacote xlsx (SheetJS) em algum lugar e rode:
//      XLSX_PATH=/caminho/node_modules/xlsx/xlsx.mjs node scripts/gerar-banco-alimentos.mjs \
//        tabelacompleta.xls tabelamedidas_bd.xls surveyDownload.json Taco_4a_edicao_2011.xls pasta_sr_legacy
//
// Licenças: IBGE e TACO permitem reproduzir citando a fonte; USDA FoodData Central é CC0.
import * as fs from "fs";
import { pathToFileURL } from "url";

const [arqComp, arqMed, arqUsda, arqTaco, dirSr] = process.argv.slice(2);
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

// ---------- TACO 4ª edição (NEPA/Unicamp) ----------
// Ingredientes e alimentos crus/cozidos que a tabela do IBGE não separa. Valores
// "Tr" (traço), "NA" e "*" viram 0. Sem medidas caseiras próprias: aproveita as do
// IBGE quando o alimento e o preparo coincidem.
const tacoNum = v => (typeof v === "number" && isFinite(v) ? v : 0);
const sem = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const PREPAROS = [["cru", /\b(cru|crua|crus|cruas)\b/], ["cozido", /\bcozid[oa]s?\b/], ["frito", /\bfrit[oa]s?\b/], ["assado", /\bassad[oa]s?\b/],
  ["grelhado", /\bgrelhad[oa]s?\b/], ["refogado", /\brefogad[oa]s?\b/]];
const preparoDe = nome => (PREPAROS.find(([, re]) => re.test(sem(nome))) || [null])[0];

function gerarTaco(ibge) {
  const wb = XLSX.readFile(arqTaco);
  const linhas = n => XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: "" }).filter(r => typeof r[0] === "number" && typeof r[1] === "string" && r[1].trim());
  const [abaCmv, abaAg] = wb.SheetNames;
  const ag = new Map(linhas(abaAg).map(r => [r[0], r]));
  // Medidas do IBGE por "nome essencial" + preparo.
  const medidasIbge = new Map();
  for (const it of ibge) {
    const essencial = sem(it[0].split(",")[0].replace(/\(.*?\)/g, " "));
    const chave = `${essencial}|${preparoDe(it[0]) || ""}`;
    if (it[18].length && !medidasIbge.has(chave)) medidasIbge.set(chave, it[18]);
  }
  const itens = []; const vistos = new Set();
  for (const r of linhas(abaCmv)) {
    if (vistos.has(r[0]) || typeof r[3] !== "number") continue; vistos.add(r[0]);
    const nome = r[1].trim().replace(/\s+/g, " ");
    const a = ag.get(r[0]) || [];
    const essencial = sem(nome.split(",")[0]);
    const medidas = medidasIbge.get(`${essencial}|${preparoDe(nome) || ""}`) || [];
    itens.push([
      nome,
      Math.round(tacoNum(r[3])), r1(tacoNum(r[5])), r1(tacoNum(r[8])), r1(tacoNum(r[6])),
      r1(tacoNum(r[9])), 0, r1(tacoNum(a[2])), Math.round(tacoNum(r[7])), Math.round(tacoNum(r[17])), Math.round(tacoNum(r[18])),
      r1(tacoNum(a[23]) + tacoNum(a[24])), r1(tacoNum(a[3])), r1(tacoNum(a[4])), Math.round(tacoNum(r[11])), r1(tacoNum(r[16])), Math.round(tacoNum(r[23])), r1(tacoNum(r[28])),
      medidas, null, null, 0, "TACO",
    ]);
  }
  return itens;
}

// ---------- USDA SR Legacy (CSV) ----------
// Ingredientes, alimentos crus e redes de restaurante dos EUA.
function lerCsv(arq) {
  const texto = fs.readFileSync(arq, "utf8");
  const linhas = []; let campo = ""; let linha = []; let aspas = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (aspas) { if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else aspas = false; } else campo += c; continue; }
    if (c === '"') aspas = true;
    else if (c === ",") { linha.push(campo); campo = ""; }
    else if (c === "\n") { linha.push(campo); linhas.push(linha); linha = []; campo = ""; }
    else if (c !== "\r") campo += c;
  }
  if (campo || linha.length) { linha.push(campo); linhas.push(linha); }
  const [cab, ...resto] = linhas;
  return resto.filter(l => l.length > 1).map(l => Object.fromEntries(cab.map((k, i) => [k, l[i]])));
}

function gerarSrLegacy() {
  const pasta = fs.readdirSync(dirSr).find(d => fs.statSync(`${dirSr}/${d}`).isDirectory());
  const base = pasta ? `${dirSr}/${pasta}` : dirSr;
  const N = { kcal: "1008", prot: "1003", gord: "1004", carb: "1005", fibra: "1079", acucar: "2000", sat: "1258", col: "1253", na: "1093", k: "1092",
    trans: "1257", mono: "1292", poli: "1293", ca: "1087", fe: "1089", vitA: "1106", vitC: "1162" };
  const usados = new Set(Object.values(N));
  const nut = new Map();
  for (const r of lerCsv(`${base}/food_nutrient.csv`)) {
    if (!usados.has(r.nutrient_id)) continue;
    if (!nut.has(r.fdc_id)) nut.set(r.fdc_id, {});
    nut.get(r.fdc_id)[r.nutrient_id] = Number(r.amount);
  }
  const unidades = new Map(lerCsv(`${base}/measure_unit.csv`).map(u => [u.id, u.name]));
  const porcoes = new Map();
  for (const p of lerCsv(`${base}/food_portion.csv`)) {
    const g = Number(p.gram_weight); const qtd = Number(p.amount) || 1;
    if (!(g > 0)) continue;
    const un = p.measure_unit_id !== "9999" ? unidades.get(p.measure_unit_id) : "";
    const nome = [un, p.modifier].filter(Boolean).join(", ").trim();
    if (!nome) continue;
    if (!porcoes.has(p.fdc_id)) porcoes.set(p.fdc_id, []);
    porcoes.get(p.fdc_id).push([nome, r1(g / qtd), Number(p.seq_num) || 0]);
  }
  const itens = [];
  for (const f of lerCsv(`${base}/food.csv`)) {
    const v = nut.get(f.fdc_id);
    if (!v || v[N.kcal] == null) continue;
    const g = k => num(v[N[k]]);
    const lista = []; const vistos = new Set();
    for (const [nome, gramas] of (porcoes.get(f.fdc_id) || []).sort((a, b) => a[2] - b[2])) { if (vistos.has(nome)) continue; vistos.add(nome); lista.push([nome, gramas]); if (lista.length >= 10) break; }
    itens.push([
      f.description,
      Math.round(g("kcal")), r1(g("prot")), r1(g("carb")), r1(g("gord")),
      r1(g("fibra")), r1(g("acucar")), r1(g("sat")), Math.round(g("col")), Math.round(g("na")), Math.round(g("k")),
      r1(g("trans")), r1(g("mono")), r1(g("poli")), Math.round(g("ca")), r1(g("fe")), Math.round(g("vitA")), r1(g("vitC")),
      lista, null, null, 0, null,
    ]);
  }
  return itens;
}

const CAMPOS = ["nome", "calorias", "proteinas", "carboidratos", "gorduras", "fibra", "acucar", "gordura_saturada", "colesterol", "sodio", "potassio",
  "gordura_trans", "gordura_mono", "gordura_poli", "calcio", "ferro", "vitamina_a", "vitamina_c", "medidas", "ml", "sinonimos", "destaque", "fonte"];

fs.mkdirSync("public/dados", { recursive: true });
const ibge = gerarIbge().map(i => [...i, null]);
const taco = arqTaco ? gerarTaco(ibge) : [];
const pt = [...ibge, ...taco];
fs.writeFileSync("public/dados/alimentos-pt.json", JSON.stringify({ fonte: "IBGE", versao: "POF 2008-2009 + TACO 4ª ed.", campos: CAMPOS, itens: pt }));
console.log("pt", ibge.length, "IBGE +", taco.length, "TACO (", taco.filter(t => t[18].length).length, "com medidas )");
if (arqUsda) {
  const fndds = gerarUsda().map(i => [...i, null]);
  const vistos = new Set(fndds.map(i => i[0].toLowerCase()));
  const sr = dirSr ? gerarSrLegacy().filter(i => !vistos.has(i[0].toLowerCase())) : [];
  const en = [...fndds, ...sr];
  fs.writeFileSync("public/dados/alimentos-en.json", JSON.stringify({ fonte: "USDA", versao: "FNDDS 2021-2023 + SR Legacy", campos: CAMPOS, itens: en }));
  console.log("en", fndds.length, "FNDDS +", sr.length, "SR Legacy");
}
