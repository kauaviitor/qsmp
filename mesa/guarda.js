// Guarda local: imagens (tokens e mapas da pessoa) e o estado da mesa, só neste navegador.
const abre = () => new Promise((ok, ruim) => { const r = indexedDB.open('qsmp-mesa', 1); r.onupgradeneeded = () => r.result.createObjectStore('b'); r.onsuccess = () => ok(r.result); r.onerror = () => ruim(r.error); });
const memoria = new Map();
const faz = async (modo, f) => { const db = await abre(); return new Promise((ok, ruim) => { const t = db.transaction('b', modo), r = f(t.objectStore('b')); t.oncomplete = () => ok(r.result); t.onerror = () => ruim(t.error); }); };
export const por = async (k, v) => { memoria.set(k, v); try { await faz('readwrite', (s) => s.put(v, k)); } catch { /* sem armazenamento: fica só até fechar */ } };
export const pegar = async (k) => { if (memoria.has(k)) return memoria.get(k); try { return await faz('readonly', (s) => s.get(k)); } catch { return undefined; } };
// muitas de uma vez, tudo ou nada. Aqui a falta de espaço chega a quem chamou
export const porTodas = async (l) => { await faz('readwrite', (s) => { let r; for (const [k, v] of l) r = s.put(v, k); return r; }); for (const [k, v] of l) memoria.set(k, v); };
// confere no disco se uma coisa ficou mesmo guardada
export const guardou = async (k) => { try { return (await faz('readonly', (s) => s.count(k))) > 0; } catch { return false; } };
