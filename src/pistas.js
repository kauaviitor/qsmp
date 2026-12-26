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
  Object.entries(p.c || {}).slice(0, 160).forEach(([k, v]) => {
    if (typeof v === 'string') c[k] = v.slice(0, 8000);
    else if (typeof v === 'boolean' || (typeof v === 'number' && isFinite(v))) c[k] = v;
    else if (Array.isArray(v)) c[k] = v.filter((x) => typeof x === 'string').slice(0, 20).map((x) => x.slice(0, 3000));
  });
  const n = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  Object.entries(p.imgs || {}).slice(0, 26).forEach(([k, g]) => {
    if (!g || typeof g.u !== 'string' || !ARQ.test(g.u)) return;
    peso += g.u.length; if (peso > 32e6) return;
    imgs[k] = { u: g.u, x: Math.min(1, Math.max(0, n(g.x, .5))), y: Math.min(1, Math.max(0, n(g.y, .5))), z: Math.min(4, Math.max(1, n(g.z, 1))) };
  });
  return { id: p.id, modelo: p.modelo, nome: String(p.nome || '').slice(0, 60), c, imgs, mini: typeof p.mini === 'string' && /^data:image\/jpeg;base64,/.test(p.mini) && p.mini.length < 400000 ? p.mini : '' };
}

// ---------- quadro 3D ----------
let quadro = null, ouvinte = null, avisar = () => {}, contagem = {};
const espera = [];
const mudou = () => { if (ouvinte) try { ouvinte(); } catch (e) {} avisar(); juntar(); };
// o que cada pessoa carrega, pronto para a ficha mostrar: 'codigo|email' -> [{ id, nome, mini, quando }]
let carrega = {}, tJunta = 0;
function juntar() {
  clearTimeout(tJunta); tJunta = setTimeout(async () => {
    try {
      const o = {}, m = eu() + '|', bota = (k, p, quando) => { (o[k] = o[k] || []).push({ id: p.id, nome: p.nome || 'Pista sem nome', modelo: p.modelo || '', mini: p.mini || '', quando: quando || 0 }); };
      (await todas('encontradas')).forEach((x) => { if (x.chave.startsWith(m) && !x.sumiu) bota(x.codigo + '|' + eu(), x.p, x.em); });
      (await todas('minhas')).forEach((x) => { if (x.chave.startsWith(m)) Object.entries(x.envio || {}).forEach(([email, e]) => { if (!((x.feitos || {})[email] || {}).queimou) bota(x.codigo + '|' + email, x.p, e === 'fila' ? 0 : 1); }); });
      Object.values(o).forEach((l) => l.sort((a, b) => b.quando - a.quando)); carrega = o; avisar();
    } catch (e) { console.error(e); }
  }, 120);
}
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
  setTimeout(() => { q.remove(); if (espera.length && !quadro) mostrarAqui(espera.shift()); else conferirTodas(); }, 460);
  avisar();
}
const base = (modo, codigo) => ({ modo, codigo, fechar, aoMudar: (f) => { ouvinte = f; } });

// ---------- lanternas ----------
// O mestre guarda na campanha quem tem o quê: lanternas = { bat: { liga, min }, de: { email: { lan, uv, rc } } }.
// lan e uv são a hora da entrega (0 = não tem) e rc a hora da última recarga; a carga que sobra fica com o jogador.
const TIPOS = ['lan', 'uv'], NOME = { lan: 'lanterna', uv: 'lanterna ultravioleta' };
const lerLocal = (k) => { try { return JSON.parse(localStorage.getItem(k + eu()) || '{}') || {}; } catch (e) { return {}; } };
const gravarLocal = (k, v) => { try { localStorage.setItem(k + eu(), JSON.stringify(v)); } catch (e) { if (window.QSMP_ESPACO) window.QSMP_ESPACO.cheio(); } };
const MEU = 'qsmp.lanternas.', CARGAS = 'qsmp.lanternasCarga.';
const bateriaDe = (c) => { const b = (c && c.lanternas && c.lanternas.bat) || {}, n = +b.min; return { liga: !!b.liga, min: n >= 1 && n <= 120 ? n : 5 }; };
const linhaDe = (c, email) => { const l = c && c.lanternas && c.lanternas.de && c.lanternas.de[email]; return l && typeof l === 'object' ? l : {}; };
const naFicha = (codigo, email) => !!(P.temLanterna && P.temLanterna(codigo, email));
// (jogador) o que eu carrego nesta campanha
function minhaPosse(codigo) {
  const c = Rede.campanhaDeOutro(codigo), l = linhaDe(c, eu()), b = bateriaDe(c), m = lerLocal(MEU)[codigo] || {}, carga = {};
  TIPOS.forEach((t) => { const v = m.carga && m.carga[t]; carga[t] = m.rc && m.rc[t] === ((l.rc && l.rc[t]) || 0) && typeof v === 'number' ? Math.min(1, Math.max(0, v)) : 1; });
  return { lan: !!l.lan || naFicha(codigo, eu()), uv: !!l.uv, bateria: b.liga ? b.min : 0, carga };
}
function mudarMeu(codigo, fn) { const o = lerLocal(MEU), m = o[codigo] = Object.assign({ visto: {}, carga: {}, rc: {} }, o[codigo]); fn(m); gravarLocal(MEU, o); }
const gastei = (codigo) => (t, v) => {
  const l = linhaDe(Rede.campanhaDeOutro(codigo), eu());
  mudarMeu(codigo, (m) => { m.carga[t] = v; m.rc[t] = (l.rc && l.rc[t]) || 0; });
  if (Math.round(v * 100) % 5 === 0) contarCarga(codigo, t, v);
};
const contarCarga = (codigo, t, v) => Rede.pistaAoMestre(codigo, { t: 'carga', l: t, v });
const verLanternas = (codigo) => TIPOS.forEach((t) => { const h = linhaDe(Rede.campanhaDeOutro(codigo), eu())[t] || 0; mudarMeu(codigo, (m) => { m.visto[t] = h; }); });
// chegou lanterna nova? Mostra na tela. Com uma pista aberta, espera a pessoa guardar a pista
function conferirLanternas(codigo) {
  const c = eu() && Rede.campanhaDeOutro(codigo); if (!c || quadro) return;
  const l = linhaDe(c, eu()), m = lerLocal(MEU)[codigo] || {}, visto = m.visto || {};
  const novas = TIPOS.filter((t) => l[t] && visto[t] !== l[t]), foi = TIPOS.filter((t) => !l[t] && visto[t]);
  if (!novas.length && !foi.length) return;
  verLanternas(codigo);
  foi.filter((t) => t !== 'lan' || !naFicha(codigo, eu())).forEach((t) => avisoMestre('O mestre pegou a ' + NOME[t] + ' de volta'));
  if (novas.length) abrir(Object.assign(base('item', codigo), { itens: novas }));
}
const conferirTodas = () => { if (!quadro && !espera.length) Rede.codigosQueJogo().forEach(conferirLanternas); };
// (mestre)
const mudarLanternas = (codigo, fn) => { Rede.mudarCampanha(codigo, (c) => { const l = copia(c.lanternas || {}); l.bat = bateriaDe(c); l.de = l.de || {}; fn(l); return Object.assign(c, { lanternas: l }); }); mudou(); };
const guardarCarga = (codigo, email, t, v) => { const o = lerLocal(CARGAS), k = codigo + '|' + email; o[k] = Object.assign({}, o[k], { [t]: v }); gravarLocal(CARGAS, o); };
const recarregar = (l, codigo, email, t) => { const m = l.de[email] = Object.assign({}, l.de[email]); m.rc = Object.assign({}, m.rc, { [t]: Date.now() }); guardarCarga(codigo, email, t, 1); return m; };
function temDe(codigo, email) {
  const l = linhaDe(camp(codigo), email), g = lerLocal(CARGAS)[codigo + '|' + email] || {}, f = !l.lan && naFicha(codigo, email);
  return { lan: !!l.lan || f, uv: !!l.uv, ficha: f, carga: { lan: g.lan == null ? 1 : g.lan, uv: g.uv == null ? 1 : g.uv } };
}

// ---------- mestre ----------
const camp = (codigo) => (Rede.campanha ? Rede.campanha(codigo) : null);
const membros = (codigo) => ((camp(codigo) || {}).membros || []).filter((m) => m.email && m.email !== eu() && !(m.espectador && m.charId == null));
// uma mudança de cada vez, para uma não apagar a outra
let fila = Promise.resolve();
const emFila = (f) => (fila = fila.then(f).catch((e) => console.error(e)));
async function marcar(codigo, id, email, estado) {
  const r = await uma('minhas', chave(codigo, id)); if (!r) return;
  r.envio = r.envio || {};
  if (estado === null) delete r.envio[email];
  else if (!(estado === 'recebeu' && r.envio[email] === 'viu')) r.envio[email] = estado;
  await por('minhas', r); mudou();
}
// o que o jogador fez com a pista: o mestre fica sabendo na hora
const FEZ = { achou: 'achou o detalhe escondido em', montou: 'juntou os pedaços de', queimou: 'queimou' };
async function anotar(codigo, id, email, oque) {
  const r = await uma('minhas', chave(codigo, id)); if (!r) return;
  r.feitos = r.feitos || {}; const f = r.feitos[email] = r.feitos[email] || {};
  if (f[oque]) return;
  f[oque] = Date.now(); await por('minhas', r); mudou();
  const m = membros(codigo).find((x) => x.email === email) || {};
  avisoMestre((m.nome || m.jogador || 'Um jogador') + ' ' + FEZ[oque] + ' “' + (r.p.nome || 'uma pista') + '”');
}
function avisoMestre(t) {
  let c = document.getElementById('pista-fez');
  if (!c) { c = document.createElement('div'); c.id = 'pista-fez'; c.setAttribute('role', 'status'); c.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:95;display:grid;gap:8px;justify-items:center;width:max-content;max-width:calc(100% - 32px);pointer-events:none'; document.body.appendChild(c); }
  const b = document.createElement('div'); b.textContent = t;
  b.style.cssText = 'padding:11px 20px;border-radius:999px;background:#EDEDED;color:#0A0A0A;font:500 15px/1.35 system-ui,sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.6);transition:opacity .4s';
  c.appendChild(b); setTimeout(() => { b.style.opacity = 0; }, 8000); setTimeout(() => b.remove(), 8500);
}
const pacote = (p, quieta) => ({ t: 'mostrar', quieta: !!quieta, p: { id: p.id, modelo: p.modelo, nome: p.nome, c: p.c, imgs: p.imgs, mini: p.mini } });
async function entregar(codigo, id, emails) {
  const r = await uma('minhas', chave(codigo, id)); if (!r) return false;
  r.envio = r.envio || {}; r.feitos = r.feitos || {};
  for (const email of emails) {
    delete r.feitos[email];
    const foi = Rede.pista(codigo, email, pacote(r.p));
    r.envio[email] = foi ? 'enviada' : 'fila';
    const k = chave(codigo, id) + '|' + email;
    if (foi) await tirar('fila', k); else await por('fila', { chave: k, codigo, email, id });
  }
  await por('minhas', r); mudou();
  return true;
}
async function recolher(codigo, id) {
  const r = await uma('minhas', chave(codigo, id)); if (!r) return;
  for (const email of Object.keys(r.envio || {})) {
    const k = chave(codigo, id) + '|' + email;
    if (Rede.pista(codigo, email, { t: 'recolher', id })) await tirar('fila', k);
    else if (r.envio[email] === 'fila') await tirar('fila', k);
    else await por('fila', { chave: k, codigo, email, id, recolher: true });
  }
  r.envio = {}; r.feitos = {}; await por('minhas', r); mudou();
}

// ---------- jogador ----------
async function contar() {
  try { const c = {}, m = eu() + '|'; (await todas('encontradas')).forEach((x) => { if (x.chave.startsWith(m) && !x.sumiu) c[x.codigo] = (c[x.codigo] || 0) + 1; }); contagem = c; avisar(); } catch (e) {}
}
// guarda o que eu fiz com a pista e conta ao mestre; se ele estiver fora, conto quando ele voltar
async function fiz(codigo, id, oque, some) {
  const r = await uma('encontradas', chave(codigo, id));
  if (r) {
    r.feitos = Object.assign({}, r.feitos, { [oque]: Date.now() });
    if (oque === 'queimou' && some) { r.sumiu = true; r.p = { id, modelo: r.p.modelo, nome: r.p.nome, c: {}, imgs: {}, mini: '' }; }
    await por('encontradas', r); if (r.sumiu) { contar(); mudou(); }
  }
  Rede.pistaAoMestre(codigo, { t: 'estado', id, e: oque });
}
const minhaSanidade = (codigo) => () => (P.sanidade ? P.sanidade(codigo, eu()) : null);
function mostrarAqui({ codigo, p }) {
  if (quadro) { espera.push({ codigo, p }); return; }
  abrir(Object.assign(base('jogador', codigo), { pista: p, sanidade: minhaSanidade(codigo), lanternas: () => minhaPosse(codigo), gastou: gastei(codigo), viLanternas: () => verLanternas(codigo), viu: () => emFila(() => fiz(codigo, p.id, 'viu')), fez: (id, o, some) => emFila(() => fiz(codigo, id, o, some)) }));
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
  sanidade: null, // o site coloca aqui a conta da sanidade: (codigo, email) => de 0 a 1, ou null sem ficha
  temLanterna: null, // e aqui se a ficha tem a Lanterna Tática: (codigo, email) => sim ou não
  attach(f) { avisar = f; contar(); juntar(); setTimeout(conferirTodas, 2500); },
  // (jogador) a campanha mudou no computador do mestre
  campanhaChegou(codigo) { mudou(); conferirLanternas(codigo); },
  quantas: (codigo) => contagem[codigo] || 0,
  contar() { contar(); juntar(); },
  // a aba de pistas da ficha: as pistas e as lanternas de uma pessoa nesta campanha
  bolsa(codigo, email) {
    const meu = email === eu(), q = meu ? minhaPosse(codigo) : temDe(codigo, email), b = meu ? q.bateria : (bateriaDe(camp(codigo)).liga ? 1 : 0);
    return { pistas: carrega[codigo + '|' + email] || [], lanternas: TIPOS.filter((t) => q[t]).map((t) => ({ tipo: t, nome: t === 'lan' ? 'Lanterna' : 'Lanterna ultravioleta', carga: b ? Math.round(q.carga[t] * 100) : null })) };
  },
  // abre a pista pela ficha. O mestre só olha: nada fica marcado como visto
  async verDaFicha(codigo, email, id) {
    if (email === eu()) return P.verDeNovo(codigo, id);
    const r = await uma('minhas', chave(codigo, id)); if (!r || quadro) return false;
    abrir(Object.assign(base('jogador', codigo), { pista: copia(r.p), sanidade: () => null, lanternas: () => ({ lan: true, uv: true, bateria: 0, carga: { lan: 1, uv: 1 } }), gastou() {}, viLanternas() {}, viu() {}, fez() {} })); return true;
  },

  abrirMestre(codigo, nome) {
    abrir(Object.assign(base('mestre', codigo), {
      campanha: nome || '',
      listar: async () => (await todas('minhas')).filter((x) => x.chave.startsWith(eu() + '|' + codigo + '|')).map((x) => copia(Object.assign({}, x.p, { envio: x.envio || {}, feitos: x.feitos || {} }))),
      guardar: async (p) => { const q = copia(p); delete q.envio; delete q.feitos; const k = chave(codigo, q.id), r = await uma('minhas', k); await por('minhas', { chave: k, codigo, id: q.id, p: q, envio: (r && r.envio) || {}, feitos: (r && r.feitos) || {} }); },
      apagar: (id) => tirar('minhas', chave(codigo, id)),
      quem: () => membros(codigo).map((m) => ({ email: m.email, nome: m.nome || m.jogador || 'Jogador', jogador: m.jogador || '', online: Rede.jogadorOnline(codigo, m.email), san: P.sanidade ? P.sanidade(codigo, m.email) : null, tem: temDe(codigo, m.email) })),
      bateria: () => bateriaDe(camp(codigo)),
      mudarBateria: (o) => mudarLanternas(codigo, (l) => { Object.assign(l.bat, o); }),
      lanterna: (email, t, tem) => mudarLanternas(codigo, (l) => { recarregar(l, codigo, email, t)[t] = tem ? Date.now() : 0; }),
      recarregar: (email, t) => mudarLanternas(codigo, (l) => { recarregar(l, codigo, email, t); }),
      mostrar: (id, emails) => emFila(() => entregar(codigo, id, emails)),
      recolher: (id) => emFila(() => recolher(codigo, id)),
    }));
  },
  abrirEncontradas(codigo) {
    abrir(Object.assign(base('encontradas', codigo), {
      listar: async () => (await todas('encontradas')).filter((x) => x.chave.startsWith(eu() + '|' + codigo + '|') && !x.sumiu).map((x) => copia(Object.assign({}, x.p, { quando: x.em, feitos: x.feitos || {} }))),
      lanternas: () => minhaPosse(codigo), gastou: gastei(codigo), viLanternas: () => verLanternas(codigo),
      sanidade: minhaSanidade(codigo), viu: (id) => emFila(() => fiz(codigo, id, 'viu')), fez: (id, o, some) => emFila(() => fiz(codigo, id, o, some)),
    }));
  },

  // ---------- para a mesa de mapas (src/mesa.js) ----------
  // (mestre) as pistas que eu criei nesta campanha, só o que a gaveta da mesa mostra
  minhas: async (codigo) => (await todas('minhas')).filter((x) => x.chave.startsWith(eu() + '|' + codigo + '|')).map((x) => ({ id: x.p.id, modelo: x.p.modelo, nome: x.p.nome, mini: x.p.mini })),
  entregar: (codigo, id, emails) => emFila(() => entregar(codigo, id, emails)),
  temDe,
  lanterna: (codigo, email, t, tem) => { if (TIPOS.includes(t)) mudarLanternas(codigo, (l) => { recarregar(l, codigo, email, t)[t] = tem ? Date.now() : 0; }); },
  // (jogador) abre outra vez uma pista que já está comigo; devolve false se eu não tenho
  verDeNovo: async (codigo, id) => { const r = await uma('encontradas', chave(codigo, id)); if (!r || r.sumiu) return false; mostrarAqui({ codigo, p: copia(r.p) }); return true; },

  // chamado pela rede quando chega algo do mestre (para o jogador) ou do jogador (para o mestre)
  async chegou(codigo, d, de) {
    if (!d || typeof d !== 'object') return;
    try {
      if (de.souMestre) {
        if (d.t === 'carga') { if (TIPOS.includes(d.l) && d.v >= 0 && d.v <= 1 && membros(codigo).some((m) => m.email === de.email)) { guardarCarga(codigo, de.email, d.l, +d.v); mudou(); } return; }
        if (d.t !== 'estado' || typeof d.id !== 'string' || !de.email || !membros(codigo).some((m) => m.email === de.email)) return;
        if (d.e === 'recebeu' || d.e === 'viu') await emFila(() => marcar(codigo, d.id, de.email, d.e));
        else if (Object.hasOwn(FEZ, d.e)) await emFila(() => anotar(codigo, d.id, de.email, d.e));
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
  // (jogador) o mestre entrou no site: conto o que fiz enquanto ele estava fora
  async mestreVoltou(codigo) {
    const q = minhaPosse(codigo); if (q.bateria) TIPOS.forEach((t) => q[t] && contarCarga(codigo, t, q.carga[t]));
    try { for (const x of await todas('encontradas')) if (x.chave.startsWith(eu() + '|' + codigo + '|')) for (const o of Object.keys(x.feitos || {})) Rede.pistaAoMestre(codigo, { t: 'estado', id: x.p.id, e: o }); } catch (e) { console.error(e); }
  },
  // (mestre) um jogador entrou no site: entrega o que ficou esperando por ele
  async entrou(codigo, email) {
    try {
      if (!membros(codigo).some((m) => m.email === email)) return;
      const minhas = (await todas('fila')).filter((x) => x.codigo === codigo && x.email === email && x.chave.startsWith(eu() + '|'));
      for (const f of minhas) {
        const r = await uma('minhas', chave(codigo, f.id));
        const foi = f.recolher ? Rede.pista(codigo, email, { t: 'recolher', id: f.id }) : !r || Rede.pista(codigo, email, pacote(r.p, true));
        if (foi) { await tirar('fila', f.chave); if (r && !f.recolher) await emFila(() => marcar(codigo, f.id, email, 'enviada')); }
      }
    } catch (e) { console.error(e); }
  },
};
window.QSMP_PISTAS = P;
