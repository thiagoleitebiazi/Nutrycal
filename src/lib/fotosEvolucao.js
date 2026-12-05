import { base44, supabase } from "@/api/base44Client";
import { tabelaAusente } from "@/lib/entidade";

// Fotos de evolução: no Supabase Storage (bucket privado "fotos-evolucao") com uma
// linha em fotos_evolucao. Se o bucket/tabela ainda não existirem, guarda no
// próprio aparelho (IndexedDB) para não perder nada.
const BUCKET = "fotos-evolucao";
let noAparelho = false;
export const fotosNoAparelho = () => noAparelho;

// --- IndexedDB mínimo ---
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("nutrycal", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("fotos", { keyPath: "id" });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function idb(modo, fn) {
  const d = await db();
  return new Promise((res, rej) => { const tx = d.transaction("fotos", modo); const req = fn(tx.objectStore("fotos")); tx.oncomplete = () => res(req?.result); tx.onerror = () => rej(tx.error); });
}

function reduzir(file, max = 1080) {
  return new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const esc = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * esc); c.height = Math.round(img.height * esc);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      c.toBlob(b => (b ? res(b) : rej(new Error("imagem"))), "image/jpeg", 0.82);
    };
    img.onerror = rej; img.src = url;
  });
}
const paraDataUrl = blob => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });

export async function listarFotos() {
  if (!noAparelho) {
    try {
      const linhas = await base44.entities.FotoEvolucao.filter({}, "-data", 200);
      if (!linhas.length) return [];
      const { data: assinadas } = await supabase.storage.from(BUCKET).createSignedUrls(linhas.map(l => l.caminho), 3600);
      const url = Object.fromEntries((assinadas || []).map(a => [a.path, a.signedUrl]));
      return linhas.map(l => ({ ...l, url: url[l.caminho] }));
    } catch (e) { if (!tabelaAusente(e)) throw e; noAparelho = true; }
  }
  const locais = (await idb("readonly", s => s.getAll())) || [];
  return locais.sort((a, b) => (a.data < b.data ? 1 : -1));
}

export async function adicionarFoto(file, data, peso) {
  const blob = await reduzir(file);
  if (!noAparelho) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const caminho = `${user.id}/${Date.now()}.jpg`;
      const { error } = await supabase.storage.from(BUCKET).upload(caminho, blob, { contentType: "image/jpeg" });
      if (error) throw Object.assign(new Error(error.message), { code: /not found/i.test(error.message) ? "42P01" : undefined });
      try { return await base44.entities.FotoEvolucao.create({ data, caminho, peso: peso || null }); }
      catch (e) { await supabase.storage.from(BUCKET).remove([caminho]); throw e; }
    } catch (e) { if (!tabelaAusente(e)) throw e; noAparelho = true; }
  }
  const foto = { id: String(Date.now()), data, peso: peso || null, url: await paraDataUrl(blob) };
  await idb("readwrite", s => s.put(foto));
  return foto;
}

export async function removerFoto(foto) {
  if (foto.caminho) {
    await supabase.storage.from(BUCKET).remove([foto.caminho]);
    await base44.entities.FotoEvolucao.delete(foto.id);
  } else await idb("readwrite", s => s.delete(foto.id));
}
