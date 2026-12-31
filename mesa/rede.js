// A conversa da mesa entre os PCs. O mestre é quem decide: guarda o estado, sorteia os dados e manda para cada jogador só o que ele pode saber.
// O jogador manda pedidos (mover o próprio token, rolar, abrir porta, procurar) e recebe o resultado.
export const P = parent !== window && parent.QSMP_MESA && parent.QSMP_MESA.ponte || null;
export const jid = (email) => { let a = 2166136261, b = 5381; for (const c of String(email).toLowerCase()) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b, 33) ^ c.charCodeAt(0); } return 'j' + (a >>> 0).toString(36) + (b >>> 0).toString(36); };
// nada que chega pela internet entra na página sem passar por aqui
// uma frase curta que veio de outra tela
export const limpaTexto1 = (s) => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 220);
export const limpaNome = (s) => String(s ?? '').replace(/[<>&"'`]/g, '').trim().slice(0, 40);
export const corBoa = (c, d = '#d9d4c8') => (/^#[0-9a-f]{6}$/i.test(c) ? c : d);
export const num = (v, a, b, d = 0) => (typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
export const idBom = (s) => typeof s === 'string' && /^[\w:-]{1,60}$/.test(s);
let X = null; const gente = new Map(); // peer -> { q: jogador, ult: o que já foi mandado }
export const liga = (ctx) => { X = ctx; };

// ---------- mestre
export const quem = (peer) => gente.get(peer)?.q;
export const naMesa = (q) => [...gente.values()].some((g) => g.q === q);
export const quantos = () => gente.size;
export const entrou = (peer, q) => { gente.set(peer, { q, ult: {} }); };
export const saiu = (peer) => gente.delete(peer);
export const todos = (d, menos) => { for (const [p, g] of gente) if (g.q !== menos) P.mandar(typeof d === 'function' ? d(g.q) : d, p); };
export const para = (q, d) => { for (const [p, g] of gente) if (g.q === q) P.mandar(d, p); };
export const recado = (q, s, ms) => para(q, { t: 'aviso', s, ms });
let espera = 0, ultima = 0;
function manda() { // só o que mudou para cada um
  espera = 0; ultima = performance.now();
  for (const [p, g] of gente) { const v = X.vista(g.q), o = {}; let tem = false; for (const k in v) { const s = JSON.stringify(v[k] ?? null); if (g.ult[k] !== s) { g.ult[k] = s; o[k] = v[k] ?? null; tem = true; } } if (tem) P.mandar({ t: 'est', p: o }, p); }
}
export const publica = () => { if (!P.mestre || espera || !gente.size) return; espera = setTimeout(manda, Math.max(0, 70 - (performance.now() - ultima))); };
export const publicaJa = () => { clearTimeout(espera); manda(); };

// ---------- jogador
export const pede = (d) => P.mandar(d);

// ---------- movimento: até 14 vezes por segundo, e sempre a última posição
let movT = 0; const movs = new Map(); const vaiMov = () => { movT = 0; for (const { d, q } of movs.values()) if (P.mestre) todos(d, q); else pede(d); movs.clear(); };
export function mov(d, q) { movs.set(d.id || '', { d, q }); if (d.fim) { clearTimeout(movT); vaiMov(); } else if (!movT) movT = setTimeout(vaiMov, 70); } // q: quem já sabe, porque foi quem moveu

// ---------- imagens dos tokens
const pedidas = new Map(); // id -> quem fica esperando
export function quer(id, f) { if (pedidas.has(id)) return void pedidas.get(id).push(f); pedidas.set(id, [f]); if (!P.mestre) pede({ t: 'quero', id }); }
export function chegou(id) { const l = pedidas.get(id) || []; pedidas.delete(id); l.forEach((f) => f()); }
export async function mandaImagem(id, blob, peer) { P.mandarArq(await blob.arrayBuffer(), { id }, peer); }
