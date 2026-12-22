// Onde ficam as pistas prontas. No site elas ficam na campanha (a ponte é o src/pistas.js do site); na prévia, neste navegador.
export const ponte = (() => { try { return (window.parent !== window && window.parent.QSMP_PISTAS && window.parent.QSMP_PISTAS.ponte) || null; } catch { return null; } })();
let banco = null; const memoria = new Map(); export let some = false;
const pede = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
export async function abrirGuarda() { if (ponte) return; try { const r = indexedDB.open('pistas-3d', 1); r.onupgradeneeded = () => r.result.createObjectStore('pistas', { keyPath: 'id' }); banco = await Promise.race([pede(r), new Promise((_, no) => setTimeout(() => no(new Error('demorou')), 3000))]); } catch { banco = null; some = true; } }
const loja = (modo) => banco.transaction('pistas', modo).objectStore('pistas');
export const listar = async () => (ponte ? structuredClone(await ponte.listar()) : banco ? await pede(loja('readonly').getAll()) : [...memoria.values()].map((p) => structuredClone(p))).sort((a, b) => b.quando - a.quando);
export const guardar = async (p) => { if (ponte) await ponte.guardar(p); else if (banco) await pede(loja('readwrite').put(p)); else memoria.set(p.id, structuredClone(p)); };
export const apagar = async (id) => { if (ponte) await ponte.apagar(id); else if (banco) await pede(loja('readwrite').delete(id)); else memoria.delete(id); };
