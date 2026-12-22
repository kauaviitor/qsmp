// Pistas em 3D: guarda as pistas do mestre, entrega aos jogadores e guarda as que cada um encontrou.
// A parte 3D fica na pasta pistas/ e abre num quadro por cima do site, só quando é usada.
import { Rede } from './rede.js';

const eu = () => (Rede.eu ? Rede.eu() : '');
const pede = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let banco = null;
const abrirBanco = () => banco || (banco = (async () => {
  const r = indexedDB.open('qsmp-pistas', 1);
  r.onupgradeneeded = () => ['minhas', 'encontradas', 'fila'].forEach((n) => r.result.createObjectStore(n, { keyPath: 'chave' }));
  return pede(r);
})().catch((e) => { banco = null; throw e; }));
const loja = async (n, modo) => (await abrirBanco()).transaction(n, modo || 'readonly').objectStore(n);
const todas = async (n) => pede((await loja(n)).getAll());
const uma = async (n, k) => pede((await loja(n)).get(k));
const por = async (n, v) => pede((await loja(n, 'readwrite')).put(v));
const tirar = async (n, k) => pede((await loja(n, 'readwrite')).delete(k));
const chave = (codigo, id) => eu() + '|' + codigo + '|' + id;
const copia = (v) => JSON.parse(JSON.stringify(v));

// ---------- o que chega pela internet só entra se tiver cara de pista ----------
const ARQ = /^data:(image\/(jpeg|png|webp)|audio\/[\w.+-]+)(;[\w=.+-]+)*;base64,/;
function limpar(p) {
  if (!p || typeof p !== 'object' || !/^[a-z]{2,12}$/.test(p.modelo) || typeof p.id !== 'string' || p.id.length > 60) return null;
  const c = {}, imgs = {}; let peso = 0;
  Object.entries(p.c || {}).slice(0, 80).forEach(([k, v]) => {
    if (typeof v === 'string') c[k] = v.slice(0, 8000);
    else if (typeof v === 'boolean' || (typeof v === 'number' && isFinite(v))) c[k] = v;
    else if (Array.isArray(v)) c[k] = v.filter((x) => typeof x === 'string').slice(0, 20).map((x) => x.slice(0, 3000));
  });
  const n = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  Object.entries(p.imgs || {}).slice(0, 14).forEach(([k, g]) => {
    if (!g || typeof g.u !== 'string' || !ARQ.test(g.u)) return;
    peso += g.u.length; if (peso > 32e6) return;
    imgs[k] = { u: g.u, x: Math.min(1, Math.max(0, n(g.x, .5))), y: Math.min(1, Math.max(0, n(g.y, .5))), z: Math.min(4, Math.max(1, n(g.z, 1))) };
  });
  return { id: p.id, modelo: p.modelo, nome: String(p.nome || '').slice(0, 60), c, imgs, mini: typeof p.mini === 'string' && /^data:image\/jpeg;base64,/.test(p.mini) && p.mini.length < 400000 ? p.mini : '' };
}

// ---------- quadro 3D ----------
let quadro = null, ouvinte = null, avisar = () => {}, contagem = {};
const espera = [];
const mudou = () => { if (ouvinte) try { ouvinte(); } catch (e) {} avisar(); };
function abrir(ponte) {
  if (quadro) return;
  P.ponte = ponte;
  quadro = document.createElement('iframe');
  quadro.id = 'pistas-3d'; quadro.title = 'Pistas em 3D'; quadro.allow = 'autoplay';
  quadro.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:90;background:#070707;opacity:0;transition:opacity .45s ease';
  quadro.onload = () => { try { quadro.contentWindow.focus(); } catch (e) {} };
  quadro.src = new URL('../pistas/index.html', import.meta.url).href;
  document.body.appendChild(quadro);
  requestAnimationFrame(() => requestAnimationFrame(() => { if (quadro) quadro.style.opacity = 1; }));
}
function fechar() {
  if (!quadro) return;
  const q = quadro; quadro = null; ouvinte = null; P.ponte = null;
  q.style.opacity = 0; q.style.pointerEvents = 'none'; window.focus();
  setTimeout(() => { q.remove(); if (espera.length && !quadro) mostrarAqui(espera.shift()); }, 460);
  avisar();
}
const base = (modo, codigo) => ({ modo, codigo, fechar, aoMudar: (f) => { ouvinte = f; } });

// ---------- mestre ----------
const camp = (codigo) => (Rede.campanha ? Rede.campanha(codigo) : null);
const membros = (codigo) => ((camp(codigo) || {}).membros || []).filter((m) => m.email && m.email !== eu());
async function marcar(codigo, id, email, estado) {
  const r = await uma('minhas', chave(codigo, id)); if (!r) return;
  r.envio = r.envio || {};
  if (estado === null) delete r.envio[email];
  else if (!(estado === 'recebeu' && r.envio[email] === 'viu')) r.envio[email] = estado;
  await por('minhas', r); mudou();
}
const pacote = (p, quieta) => ({ t: 'mostrar', quieta: !!quieta, p: { id: p.id, modelo: p.modelo, nome: p.nome, c: p.c, imgs: p.imgs, mini: p.mini } });
async function entregar(codigo, id, emails) {
  const r = await uma('minhas', chave(codigo, id)); if (!r) return;
  r.envio = r.envio || {};
  for (const email of emails) {
    const foi = Rede.pista(codigo, email, pacote(r.p));
    r.envio[email] = foi ? 'enviada' : 'fila';
    const k = chave(codigo, id) + '|' + email;
    if (foi) await tirar('fila', k); else await por('fila', { chave: k, codigo, email, id });
  }
  await por('minhas', r); mudou();
}
async function recolher(codigo, id) {
  const r = await uma('minhas', chave(codigo, id)); if (!r) return;
  for (const email of Object.keys(r.envio || {})) {
    const k = chave(codigo, id) + '|' + email;
    if (Rede.pista(codigo, email, { t: 'recolher', id })) await tirar('fila', k);
    else if (r.envio[email] === 'fila') await tirar('fila', k);
    else await por('fila', { chave: k, codigo, email, id, recolher: true });
  }
  r.envio = {}; await por('minhas', r); mudou();
}

// ---------- jogador ----------
async function contar() {
  try { const c = {}, m = eu() + '|'; (await todas('encontradas')).forEach((x) => { if (x.chave.startsWith(m)) c[x.codigo] = (c[x.codigo] || 0) + 1; }); contagem = c; avisar(); } catch (e) {}
}
function mostrarAqui({ codigo, p }) {
  if (quadro) { espera.push({ codigo, p }); return; }
  abrir(Object.assign(base('jogador', codigo), { pista: p, viu: () => Rede.pistaAoMestre(codigo, { t: 'estado', id: p.id, e: 'viu' }) }));
}
function avisoGuardada(n, codigo) {
  let b = document.getElementById('pista-nova'); if (b) b.remove();
  b = document.createElement('button'); b.id = 'pista-nova'; b.type = 'button'; b.textContent = 'O mestre deixou uma pista para você: ' + n;
  b.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);max-width:calc(100% - 32px);z-index:80;min-height:44px;padding:8px 20px;border:0;border-radius:999px;background:#EDEDED;color:#0A0A0A;font:500 15px/1.3 system-ui,sans-serif;cursor:pointer';
  b.onclick = () => { b.remove(); P.abrirEncontradas(codigo); };
  document.body.appendChild(b); setTimeout(() => b.remove(), 20000);
}

const P = {
  ponte: null,
  attach(f) { avisar = f; contar(); },
  quantas: (codigo) => contagem[codigo] || 0,
  contar,

  abrirMestre(codigo, nome) {
    abrir(Object.assign(base('mestre', codigo), {
      campanha: nome || '',
      listar: async () => (await todas('minhas')).filter((x) => x.chave.startsWith(eu() + '|' + codigo + '|')).map((x) => copia(Object.assign({}, x.p, { envio: x.envio || {} }))),
      guardar: async (p) => { const q = copia(p); delete q.envio; const k = chave(codigo, q.id), r = await uma('minhas', k); await por('minhas', { chave: k, codigo, id: q.id, p: q, envio: (r && r.envio) || {} }); },
      apagar: (id) => tirar('minhas', chave(codigo, id)),
      quem: () => membros(codigo).map((m) => ({ email: m.email, nome: m.nome || m.jogador || 'Jogador', jogador: m.jogador || '', online: Rede.jogadorOnline(codigo, m.email) })),
      mostrar: (id, emails) => entregar(codigo, id, emails),
      recolher: (id) => recolher(codigo, id),
    }));
  },
  abrirEncontradas(codigo) {
    abrir(Object.assign(base('encontradas', codigo), {
      listar: async () => (await todas('encontradas')).filter((x) => x.chave.startsWith(eu() + '|' + codigo + '|')).map((x) => copia(Object.assign({}, x.p, { quando: x.em }))),
      viu: (id) => Rede.pistaAoMestre(codigo, { t: 'estado', id, e: 'viu' }),
    }));
  },

  // chamado pela rede quando chega algo do mestre (para o jogador) ou do jogador (para o mestre)
  async chegou(codigo, d, de) {
    if (!d || typeof d !== 'object') return;
    try {
      if (de.souMestre) {
        if (d.t === 'estado' && typeof d.id === 'string' && ['recebeu', 'viu'].includes(d.e) && de.email && membros(codigo).some((m) => m.email === de.email)) await marcar(codigo, d.id, de.email, d.e);
        return;
      }
      if (!de.doMestre) return;
      if (d.t === 'recolher' && typeof d.id === 'string') {
        await tirar('encontradas', chave(codigo, d.id));
        for (let i = espera.length - 1; i >= 0; i--) if (espera[i].p.id === d.id) espera.splice(i, 1);
        if (P.ponte && P.ponte.pista && P.ponte.pista.id === d.id) fechar();
        contar(); mudou(); return;
      }
      if (d.t !== 'mostrar') return;
      const p = limpar(d.p); if (!p) return;
      try { await por('encontradas', { chave: chave(codigo, p.id), codigo, p, em: Date.now() }); } catch (e) { console.error(e); }
      Rede.pistaAoMestre(codigo, { t: 'estado', id: p.id, e: 'recebeu' });
      contar(); mudou();
      if (d.quieta) avisoGuardada(p.nome || 'sem nome', codigo); else mostrarAqui({ codigo, p });
    } catch (e) { console.error(e); }
  },
  // (mestre) um jogador entrou no site: entrega o que ficou esperando por ele
  async entrou(codigo, email) {
    try {
      if (!membros(codigo).some((m) => m.email === email)) return;
      const minhas = (await todas('fila')).filter((x) => x.codigo === codigo && x.email === email && x.chave.startsWith(eu() + '|'));
      for (const f of minhas) {
        const r = await uma('minhas', chave(codigo, f.id));
        const foi = f.recolher ? Rede.pista(codigo, email, { t: 'recolher', id: f.id }) : !r || Rede.pista(codigo, email, pacote(r.p, true));
        if (foi) { await tirar('fila', f.chave); if (r && !f.recolher) await marcar(codigo, f.id, email, 'enviada'); }
      }
    } catch (e) { console.error(e); }
  },
};
window.QSMP_PISTAS = P;
