// Gera public/dados/alimentos-fr.json (CIQUAL) e public/dados/alimentos-de.json
// (Schweizer Nährwertdatenbank) a partir das tabelas oficiais. Uso:
//
//   1. Baixe:
//      CIQUAL 2025 (Anses), "Table Ciqual 2025_FR_2025_11_03.xlsx"
//        https://doi.org/10.57745/RDMHWY (Recherche Data Gouv, licença Etalab 2.0)
//      Schweizer Nährwertdatenbank (BLV/OSAV), "Schweizer_Nahrwertdatenbank.xlsx"
//        https://naehrwertdaten.ch/de/downloads/ (uso livre, inclusive comercial, citando a fonte)
//   2. Tenha o pacote xlsx (SheetJS) em algum lugar e rode:
//      XLSX_PATH=/caminho/node_modules/xlsx/xlsx.mjs node scripts/gerar-banco-europa.mjs \
//        "Table Ciqual 2025_FR_2025_11_03.xlsx" Schweizer_Nahrwertdatenbank.xlsx
//
// Mesmo formato de scripts/gerar-banco-alimentos.mjs (valores por 100 g).
import * as fs from "fs";
import { pathToFileURL } from "url";

const [arqCiqual, arqSuica] = process.argv.slice(2);
const XLSX = await import(process.env.XLSX_PATH ? pathToFileURL(process.env.XLSX_PATH).href : "xlsx");
XLSX.set_fs(fs);

const r1 = v => Math.round(v * 10) / 10;
const CAMPOS = ["nome", "calorias", "proteinas", "carboidratos", "gorduras", "fibra", "acucar", "gordura_saturada", "colesterol", "sodio", "potassio",
  "gordura_trans", "gordura_mono", "gordura_poli", "calcio", "ferro", "vitamina_a", "vitamina_c", "medidas", "ml", "sinonimos", "destaque", "fonte"];
const sem = s => String(s || "").toLowerCase().replace(/ß/g, "ss").replace(/œ/g, "oe").replace(/æ/g, "ae").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
const limpo = s => String(s || "").replace(/\s+/g, " ").replace(/\s+([,)])/g, "$1").trim();

// Acha a coluna pelo começo do cabeçalho (sem acentos nem quebras de linha).
function colunas(cab, pedidas) {
  const norm = cab.map(c => sem(c));
  const out = {};
  for (const [chave, prefixo] of Object.entries(pedidas)) {
    const i = norm.findIndex(c => c.startsWith(sem(prefixo)));
    if (i < 0) throw new Error(`coluna não encontrada: ${prefixo}`);
    out[chave] = i;
  }
  return out;
}

// Sinônimos: [expressão no nome normalizado, palavras extras para a busca].
const sinonimosDe = lista => nome => {
  const n = sem(nome);
  return lista.filter(([re]) => re.test(n)).map(([, extra]) => extra).join(" ") || null;
};

// ---------- CIQUAL (francês) ----------
const SIN_FR = sinonimosDe([
  [/\byaourt/, "yogourt yoghourt"], [/\bcola\b/, "coca soda"], [/\bboisson gazeuse/, "soda"], [/\bsteak hache/, "burger"],
  [/\bpomme de terre/, "patate"], [/\bfrites\b/, "frite"], [/\bpates\b/, "pasta spaghetti"], [/\bcafe\b/, "expresso"],
  [/\bjambon\b/, "jambon blanc"], [/\bemmental\b/, "gruyere rape"], [/\bpain blanc\b/, "baguette"],
]);
const DESTAQUES_FR = new Set(["Riz blanc, cuit, sans sel ajouté", "Pâtes sèches, standard, cuites, sans sel ajouté", "Pomme, chair et peau, crue",
  "Banane, chair sans peau, crue", "Pain blanc (par ex. : baguette, boule…)", "Oeuf dur", "Oeuf poché", "Oeuf à la coque",
  "Lait demi-écrémé, UHT", "Café, non instantané, sans sucres ajoutés, prêt à boire", "Beurre à 80% MG minimum, doux",
  "Emmental ou emmenthal", "Camembert au lait pasteurisé", "Croissant pur beurre, artisanal", "Huile d'olive vierge extra", "Sucre blanc",
  "Poulet, filet sans peau grillé/poêlé", "Boeuf, steak haché 15% MG cuit", "Frites de pommes de terre, surgelées, cuites en friteuse",
  "Orange, chair sans peau, sans pépins, crue", "Carotte, crue", "Eau du robinet", "Bière \"coeur de marché\" (4-5° alcool)", "Vin rouge"]);

function gerarCiqual() {
  const wb = XLSX.readFile(arqCiqual);
  const linhas = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: "" });
  const C = colunas(linhas[0], {
    grupo: "alim_grp_nom_fr",nome: "alim_nom_fr", kcal: "Energie, Règlement UE N° 1169 2011 (kcal",
    kcalJ: "Energie, N x facteur Jones, avec fibres (kcal", prot: "Protéines, N x facteur de Jones", carb: "Glucides", gord: "Lipides",
    acucar: "Sucres", fibra: "Fibres alimentaires", alcool: "Alcool", sat: "AG saturés", mono: "AG monoinsaturés", poli: "AG polyinsaturés",
    col: "Cholestérol", ca: "Calcium", fe: "Fer (mg", k: "Potassium", na: "Sodium", sal: "Sel chlorure", vitA: "Activité vitaminique A", vitC: "Vitamine C",
  });
  // "12,5" → 12.5; "< 0,2", "traces" e "-" → 0. Retorna null quando o valor não existe.
  const v = (r, k) => {
    const s = String(r[C[k]]).trim();
    if (!s || s === "-") return null;
    if (/^</.test(s) || /trace/i.test(s)) return 0;
    const n = Number(s.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  };
  const z = (r, k) => v(r, k) ?? 0;
  const itens = [];
  for (const r of linhas.slice(1)) {
    const nome = limpo(r[C.nome]);
    if (!nome) continue;
    let kcal = v(r, "kcal") ?? v(r, "kcalJ");
    if (kcal == null) {
      if ([v(r, "prot"), v(r, "carb"), v(r, "gord")].every(x => x == null)) continue;
      kcal = 4 * z(r, "prot") + 4 * z(r, "carb") + 9 * z(r, "gord") + 2 * z(r, "fibra") + 7 * z(r, "alcool");
    }
    const grupo = sem(r[C.grupo]);
    // Bebidas e leites: aceitam ml (densidade ~1).
    const ml = /boissons/.test(grupo) || (/^lait\b/.test(sem(nome)) && /laitiers/.test(grupo)) ? (/^lait\b/.test(sem(nome)) ? 1.03 : 1) : null;
    const sodio = v(r, "na") ?? (v(r, "sal") != null ? v(r, "sal") * 393.4 : 0);
    itens.push([
      nome, Math.round(kcal), r1(z(r, "prot")), r1(z(r, "carb")), r1(z(r, "gord")),
      r1(z(r, "fibra")), r1(z(r, "acucar")), r1(z(r, "sat")), Math.round(z(r, "col")), Math.round(sodio), Math.round(z(r, "k")),
      0, r1(z(r, "mono")), r1(z(r, "poli")), Math.round(z(r, "ca")), r1(z(r, "fe")), Math.round(z(r, "vitA")), r1(z(r, "vitC")),
      [], ml, SIN_FR(nome), /aliment moyen/i.test(nome) || DESTAQUES_FR.has(nome) ? 1 : 0, null,
    ]);
  }
  return itens;
}

// ---------- Schweizer Nährwertdatenbank (alemão) ----------
// A tabela usa termos suíços; os do alemão padrão entram como sinônimos.
const SIN_DE = sinonimosDe([
  [/\bpoulet/, "hahnchen huhnchen huhn hendl"], [/\brahm/, "sahne"], [/\bgipfeli/, "croissant hornchen"], [/\bweggli/, "brotchen semmel"],
  [/\bburli/, "brotchen"], [/kartoffelstock/, "kartoffelpuree pueree"], [/\bthon\b/, "thunfisch"], [/\bruebli/, "karotte mohre"],
  [/\bpeperoni\b/, "paprika"], [/\bglace\b/, "speiseeis eiscreme eis"], [/\bkonfiture/, "marmelade"], [/nusslisalat/, "feldsalat"],
  [/\brande/, "rote bete"], [/\bzucchetti/, "zucchini"], [/\bcervelat/, "wurst"], [/wahe\b/, "kuchen"], [/pommes frites/, "fritten"],
  [/pommes chips/, "kartoffelchips"], [/\bteigwaren/, "nudeln pasta"], [/\bmuesli/, "musli"], [/\bzwetschge/, "pflaume"], [/\bkabis/, "kohl weisskohl"],
  [/\blauch/, "porree"], [/\bhornli/, "nudeln makkaroni"], [/\bbaumnuss/, "walnuss"], [/\bkefen/, "zuckerschoten"], [/\bfederkohl/, "grunkohl"],
  [/\bzopf/, "hefezopf"], [/\bsussmost|\bmost\b/, "apfelsaft"], [/\bjoghurt/, "jogurt"], [/\bspeck/, "bacon"], [/\bhuhnerei/, "ei eier"],
  [/\bmayonnaise/, "mayo"], [/\bcolagetrank/, "cola coca"], [/\breis poliert/, "weisser reis weiss"],
]);
const DESTAQUES_DE = new Set(["Apfel, roh", "Banane, roh", "Kaffee, schwarz, ungezuckert", "Joghurt, nature", "Butter, gesalzen", "Vollmilch, UHT",
  "Hühnerei, ganz, festgekocht", "Hühnerei, ganz, roh", "Rührei, zubereitet", "Reis poliert, gekocht in Salzwasser (unjodiert)",
  "Teigwaren ohne Ei, gekocht im Salzwasser (unjodiert)", "Weissbrot", "Emmentaler, vollfett",
  "Kartoffel, geschält, gedämpft (ohne Zugabe von Salz)", "Poulet, Brust, Schnitzel oder Geschnetzeltes, gebraten (ohne Zusatz von Fett und Salz)",
  "Bier, Lager", "Colagetränk, gezuckert", "Pizza Margherita, gebacken", "Pommes Frites (in HO Sonnenblumenöl frittiert), ungesalzen",
  "Milchschokolade", "Olivenöl", "Zucker, weiss", "Tomate, roh", "Karotte, roh", "Orange, roh", "Orangensaft"]);

function gerarSuica() {
  const wb = XLSX.readFile(arqSuica);
  const itens = []; const vistos = new Set();
  for (const aba of ["Generische Lebensmittel", "Markenprodukte"]) {
    const linhas = XLSX.utils.sheet_to_json(wb.Sheets[aba], { header: 1, defval: "" });
    const iCab = linhas.findIndex(l => l[0] === "ID");
    const C = colunas(linhas[iCab], {
      nome: "Name", sin: "Synonyme", dichte: "Dichte", kcal: "Energie, Kilokalorien", gord: "Fett, total", sat: "Fettsäuren, gesättigt",
      mono: "Fettsäuren, einfach", poli: "Fettsäuren, mehrfach", col: "Cholesterin", carb: "Kohlenhydrate, verfügbar", acucar: "Zucker (g)",
      fibra: "Nahrungsfasern", prot: "Protein", sal: "Salz (NaCl)", vitA: "Vitamin A-Aktivität, RAE", vitC: "Vitamin C", k: "Kalium", na: "Natrium",
      ca: "Calcium", fe: "Eisen",
    });
    const v = (r, k) => { const n = r[C[k]]; return typeof n === "number" && Number.isFinite(n) ? n : null; };
    const z = (r, k) => v(r, k) ?? 0;
    for (const r of linhas.slice(iCab + 1)) {
      const nome = limpo(r[C.nome]);
      if (!nome || vistos.has(nome.toLowerCase()) || v(r, "kcal") == null) continue;
      vistos.add(nome.toLowerCase());
      const sinonimos = [String(r[C.sin] || "").replace(/;/g, " "), SIN_DE(nome) || ""].join(" ").trim();
      const sodio = v(r, "na") ?? (v(r, "sal") != null ? v(r, "sal") * 393.4 : 0);
      const dens = v(r, "dichte");
      itens.push([
        nome, Math.round(z(r, "kcal")), r1(z(r, "prot")), r1(z(r, "carb")), r1(z(r, "gord")),
        r1(z(r, "fibra")), r1(z(r, "acucar")), r1(z(r, "sat")), Math.round(z(r, "col")), Math.round(sodio), Math.round(z(r, "k")),
        0, r1(z(r, "mono")), r1(z(r, "poli")), Math.round(z(r, "ca")), r1(z(r, "fe")), Math.round(z(r, "vitA")), r1(z(r, "vitC")),
        [], dens > 0 ? Math.round(dens * 100) / 100 : null, sem(sinonimos) || null,
        /\(Durchschnitt\)/.test(nome) || DESTAQUES_DE.has(nome) ? 1 : 0, null,
      ]);
    }
  }
  return itens;
}

fs.mkdirSync("public/dados", { recursive: true });
if (arqCiqual) {
  const fr = gerarCiqual();
  fs.writeFileSync("public/dados/alimentos-fr.json", JSON.stringify({ fonte: "CIQUAL", versao: "Ciqual 2025 (Anses)", campos: CAMPOS, itens: fr }));
  console.log("fr", fr.length, "CIQUAL (", fr.filter(i => i[21]).length, "destaques,", fr.filter(i => i[19]).length, "com ml )");
}
if (arqSuica) {
  const de = gerarSuica();
  fs.writeFileSync("public/dados/alimentos-de.json", JSON.stringify({ fonte: "SUICA", versao: "Schweizer Nährwertdatenbank V 7.1", campos: CAMPOS, itens: de }));
  console.log("de", de.length, "Schweizer Nährwertdatenbank (", de.filter(i => i[21]).length, "destaques,", de.filter(i => i[19]).length, "com ml )");
}
