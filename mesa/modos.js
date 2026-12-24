// O modo de combate da mesa. Cuida da entrada, do que aparece na tela e da saída.
// O mestre decide tudo: a ordem, os dados e a vida ficam em est.combate, no PC dele, e cada jogador recebe só o que pode saber. O jogador manda pedidos.
// mesa.js desenha o mapa, e aqui um segundo canvas (#fx) desenha por cima: faíscas, apagões e foco de luz.
import * as M from './mesa.js'; import * as S from './som.js'; import * as N from './rede.js';
const $ = (i) => document.getElementById(i), lim = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, sorte = (a, b) => a + Math.random() * (b - a);
const T2 = Math.PI * 2, suave = (k) => k * k * (3 - 2 * k);
let X = null, modo = null, acesas = null, tempo = 1, viu = {}, correndo = false, entrada = 0; // modo e entrada: o que ESTA tela está mostrando; est.modo é o que o mestre pôs para todos
export const liga = (ctx) => { X = ctx; ligaTudo(); };
export const ritmo = () => tempo, qual = () => modo, entrando = () => correndo;
export const luz = () => { if (acesas) X.E.acesas = acesas; if (modo === 'combate') { X.E.cone = false; if (!acesas) X.E.acesas = luzDoCombate(); } }; // em combate ninguém some por estar às costas, e a luz do cômodo da briga fica acesa
const C = () => X.est().combate || null, mestre = () => X.mestre(), pos = (t) => t.pos[X.est().mapa] || { x: 0, y: 0 }, px = (x, y) => M.pontoNaTela(x, y), porMetro = () => innerHeight / X.E.alt;
const tons = (o) => { for (const k in o) document.documentElement.style.setProperty('--' + k, o[k]); };
const ICO = {
  faca: '<path d="M4 20l5-5M8 11l8.5-8.5c2 3 1.5 6-1 8.5L11 15z"/>', revolver: '<path d="M3 7h17v4h-8l-1 3H8l-2 6H3l2-9H3z"/>', garra: '<path d="M6 3c1 7 0 12-2 17M12 3c1 7 0 12-2 18M18 3c1 7 0 12-2 17"/>', volta: '<path d="M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/>', cruz: '<path d="M9 4h6v5h5v6h-5v5H9v-5H4V9h5z"/>', passa: '<path d="M5 5l8 7-8 7zM18 5v14"/>',
  dado: '<path d="M12 2.5l8.2 4.8v9.4L12 21.5l-8.2-4.8V7.3zM12 2.5L6.8 14h10.4z"/>', sair: '<path d="M14 4h5v16h-5M4 12h10M10 8l4 4-4 4"/>', repete: '<path d="M5 12a7 7 0 1 0 2.5-5.4M5 4v4h4"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const svg = (n) => ICO[n] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>` : X.svg(n);
const bot = (a, ic, nome, extra = '', cl = '') => `<button data-a="${a}" class="${cl}"${extra}>${ic ? svg(ic) : ''}<span>${nome}</span></button>`;
const icone = (a, ic, nome) => `<button data-a="${a}" class="so" aria-label="${nome}" data-dica="${nome}">${svg(ic)}</button>`;
const diz = (s, ms = 4500) => { N.todos({ t: 'aviso', s, ms }); X.avisa(s, ms); }; // (mestre) o mesmo aviso em todas as telas

// ================= camada de desenho
let fx, c2, dpr = 1; const fagulhas = [], negros = [];
let foco = 0, focoEm = null, anel = null;
function mede() { dpr = Math.min(1.5, devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; }
function desenha(dt) {
  const w = innerWidth, h = innerHeight; c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.clearRect(0, 0, w, h); c2.globalCompositeOperation = 'source-over';
  const m = porMetro();
  if (foco > .01 && focoEm) { // quem age fica na luz e o resto escurece
    c2.fillStyle = `rgba(7,1,2,${.34 * foco})`; c2.fillRect(0, 0, w, h); const k = M.tokens.get(focoEm);
    if (k) { const p = px(k.x, k.y - .5), r = m * 2.6, g = c2.createRadialGradient(p.x, p.y, r * .25, p.x, p.y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c2.globalCompositeOperation = 'destination-out'; c2.fillStyle = g; c2.fillRect(p.x - r, p.y - r, r * 2, r * 2); c2.globalCompositeOperation = 'source-over'; }
  }
  for (const n of negros) { n.k = Math.min(1, n.k + dt * 7); const p = px(n.x, n.y), r = m * n.r, g = c2.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, `rgba(2,1,1,${.97 * n.k * n.o})`); g.addColorStop(.55, `rgba(2,1,1,${.85 * n.k * n.o})`); g.addColorStop(1, 'rgba(2,1,1,0)'); c2.fillStyle = g; c2.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
  if (anel) desenhaAnel(m);
  c2.globalCompositeOperation = 'lighter';
  for (let i = fagulhas.length; i--;) { const f = fagulhas[i]; f.t += dt; if (f.t > f.v) { fagulhas.splice(i, 1); continue; } f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt * 2.2; f.vy = f.vy * (1 - dt * 2.2) + dt * f.g; const a = (1 - f.t / f.v), p = px(f.x, f.y), q = px(f.x - f.vx * .035, f.y - f.vy * .035); c2.strokeStyle = `rgba(${f.c},${a})`; c2.lineWidth = f.l * a + .4; c2.beginPath(); c2.moveTo(q.x, q.y); c2.lineTo(p.x, p.y); c2.stroke(); }
  c2.globalCompositeOperation = 'source-over'; if (modo === 'combate' && mestre() && C() && !correndo) vidasNoMapa(m);
}
const faisca = (x, y, n, c = '255,214,150', v = 5, g = 5) => { for (let i = 0; i < n; i++) { const a = sorte(0, T2), q = sorte(.2, 1) * v; fagulhas.push({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, t: 0, v: sorte(.25, .8), g, c, l: sorte(1, 2.6) }); } };
// ================= combate, pelas regras do Ordem Paranormal
// Ataque contra a Defesa do alvo: corpo a corpo é Luta com Força, à distância é Pontaria com Agilidade. Se passar da Defesa, quem recebe gira contra (regra desta mesa) para esquivar, bloquear ou contra-atacar.
let alvos = new Map(), foto = null, mirando = null, golpes = 0, responde = null, forcando = 0, vezVista = '', duVisto = { n: 0, fim: '' };
const ANDA = 9, ATR = { Luta: 'for', Pontaria: 'agi', Iniciativa: 'agi', Reflexos: 'agi', Fortitude: 'vig', Medicina: 'int' }, PERS = Object.keys(ATR), VERMELHO = '#8d1f1b';
const part = (id) => C()?.lista.find((p) => p.id === id), atual = () => { const c = C(); return c && c.vez >= 0 ? c.lista[c.vez] : undefined; }, vivo = (p) => p.pv > 0, dela = (p) => !!p && (mestre() || p.dono === X.EU);
const morrendo = (p) => !!p.dono && p.pv <= 0 && !p.morto && !p.estavel, rolaDado = (n) => 1 + Math.floor(Math.random() * n);
const lerDano = (s) => { const g = [], t = String(s || '').replace(/\s/g, ''); let b = 0; for (const m of t.matchAll(/([+-]?)(\d{0,2})d(\d{1,3})|([+-]\d{1,3})(?!\d*d)/gi)) if (m[4]) b += +m[4]; else g.push([lim(+m[2] || 1, 1, 20), lim(+m[3], 2, 100)]); if (!g.length) g.push([1, 3]); return { g, b, txt: g.map((q) => q.join('d')).join('+') + (b ? (b > 0 ? '+' : '') + b : '') }; };
const arma = (a) => { const d = lerDano(a.dano); return { nome: N.limpaNome(a.nome) || 'Ataque', per: a.per === 'Pontaria' ? 'Pontaria' : 'Luta', g: d.g, b: d.b, dano: d.txt, crit: [lim(+a.crit?.[0] || 20, 2, 20), lim(+a.crit?.[1] || 2, 1, 5)], alc: lim(+a.alc || 9, 2, 200) }; };
const daFicha = (q) => { const F = X.FICHAS[q]; return { max: F.pvMax || 20, def: +F.defesa || 10 + F.attrs.agi, at: { ...F.attrs }, per: Object.fromEntries(PERS.map((n) => [n, X.bonusDe(q, n)])), armas: (F.armas.length ? F.armas : [{ nome: 'Desarmado', per: 'Luta', dano: '1d3' }]).map(arma) }; };
const agente = (t) => { const F = X.FICHAS[t.dono], d = daFicha(t.dono); return { id: t.id, dono: t.dono, nome: t.nome, cor: t.cor, ...d, pv: F.pvMax ? lim(F.pv, 0, F.pvMax) : d.max }; };
// o mestre só escolhe o nível e, se quiser, ajusta os números
const NIVEIS = { fraco: ['Fraco', 10, 12, '1d6', { agi: 1, for: 1, vig: 1 }, 5], comum: ['Comum', 20, 14, '1d8+2', { agi: 2, for: 2, vig: 1 }, 5], forte: ['Forte', 45, 17, '2d6+4', { agi: 2, for: 3, vig: 3 }, 10], terrivel: ['Terrível', 90, 21, '3d8+8', { agi: 3, for: 4, vig: 4 }, 15] };
const LUTA = { perto: 'De perto', longe: 'De longe', dois: 'Os dois' };
const fichaDe = (t) => { const n = X.est().npc?.[t.base], [, pv, def, dano] = NIVEIS.comum; return t.comb ||= { nv: 'comum', pv, def, dano, luta: 'perto', ...n }; };
const inimigo = (t) => { const f = fichaDe(t), [, , , , at, b] = NIVEIS[f.nv] || NIVEIS.comum; return { id: t.id, nome: t.nome, cor: t.cor, pv: f.pv, max: f.pv, def: f.def, at: { ...at, int: 1, pre: 1 }, per: Object.fromEntries(PERS.map((n) => [n, b])), armas: [f.luta !== 'longe' && { nome: 'Golpe', per: 'Luta', dano: f.dano }, f.luta !== 'perto' && { nome: 'Disparo', per: 'Pontaria', dano: f.dano, alc: 9 }].filter(Boolean).map(arma) }; };
// atributo 0 ou menos rola dados a mais e fica com o pior
const teste = (p, per, rotulo, menos = 0) => { const v = (p.at[ATR[per]] || 0) - menos; return { quem: p.dono || 'mestre', cor: p.dono ? undefined : VERMELHO, rotulo, grupos: [[v > 0 ? v : 2 - v, 20]], bonus: p.per[per] || 0, modo: v > 0 ? 'maior' : 'menor' }; };
const rolar = (p, t) => p.dono ? X.rola(t, false, p.dono) : X.rola(t, true), quantos = (p, per, menos = 0) => { const v = (p.at?.[ATR[per]] || 0) - menos, b = p.per?.[per] || 0; return `${v > 0 ? v + 'd20' : 'pior de ' + (2 - v)}${b ? ` ${b > 0 ? '+' : '−'} ${Math.abs(b)}` : ''}`; };
const mudou = () => { X.salva(); pinta(); }; // (mestre) guarda, manda para todos e redesenha aqui

// ---------- o que cada jogador recebe: do inimigo, só o nome e se está de pé
const paraQ = (q) => { const c = C(); if (!c) return null; const d = c.duelo, w = c.pede, ini = (id) => !part(id)?.dono; return { rodada: c.rodada, vez: c.vez, lista: c.lista.map((p) => ({ id: p.id, dono: p.dono, nome: p.nome, cor: p.cor, pv: p.dono ? p.pv : +vivo(p), max: p.dono ? p.max : 1, morr: p.morr, estavel: p.estavel, morto: p.morto, atacou: p.atacou, reagiu: p.reagiu, rola: p.rola, de: p.de, ini: p.dono ? p.ini : 0, bonus: p.dono ? p.bonus : 0, dados: p.dono ? p.dados : p.dados.map(() => 0), ...(p.dono === q ? { at: p.at, per: p.per, armas: p.armas } : {}) })),
  duelo: d && { ...d, ...(ini(d.p) ? { total: d.total === undefined ? undefined : null, cA: '', motivos: [] } : {}), ...(ini(d.a) ? { defesa: null, cD: '', segurou: 0 } : {}), n2: d.n2 },
  pede: w && { n: w.n, de: w.de, tipo: w.tipo, p: w.p, a: w.a, at: w.at, total: ini(w.p) ? undefined : w.total, ops: w.de === q ? w.ops : [] } }; };
export const vista = (q) => { const m = X.est().modo; return { modo: m ? { nome: m.nome, n: m.n, x: m.x, y: m.y } : null, combate: paraQ(q) }; };
// no jogador: confere o que veio antes de guardar
export function antes(p) {
  if (p.combate) p.combate = combateBom(p.combate);
  if (p.modo && !(p.modo.nome === 'combate' && isFinite(p.modo.n))) p.modo = null;
}
function combateBom(c) { if (!Array.isArray(c.lista)) return null; const n = (v, a = -99, b = 9999) => N.num(v, a, b); c.lista = c.lista.filter((p) => p && N.idBom(p.id)).slice(0, 40).map((p) => ({ ...p, nome: N.limpaNome(p.nome), cor: N.corBoa(p.cor), pv: n(p.pv), max: n(p.max) || 1, morr: n(p.morr), ini: n(p.ini), bonus: n(p.bonus), dados: (p.dados || []).slice(0, 12).map((v) => n(v)), armas: p.armas?.map((a) => ({ ...a, nome: N.limpaNome(a.nome), per: a.per === 'Pontaria' ? 'Pontaria' : 'Luta', dano: N.limpaNome(a.dano), alc: n(a.alc) })), de: p.de && isFinite(p.de.x) && isFinite(p.de.y) ? p.de : undefined })); c.vez = n(c.vez) | 0; c.rodada = n(c.rodada) | 0; return c; }

// ---------- as entradas
const camera = (cx, cy, larg, alt) => ({ cx, cy, alt: Math.max(alt, Math.min(larg * innerHeight / innerWidth, 17)) });
const naMesa = () => (C()?.lista || []).map((p) => X.tk(p.id)).filter((t) => t && X.daqui(t) && t.pos[X.est().mapa]);
function campo() { const l = naMesa().map(pos); if (!l.length) return camera(X.E.cx, X.E.cy, 13, 9); const xs = l.map((p) => p.x), ys = l.map((p) => p.y), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys); return camera((a + b) / 2, (c + d) / 2 + .3, b - a + 6, lim(d - c + 6, 9, 17)); }
const doLugar = () => { const e = X.est(), l = e.luz[e.mapa] || []; return M.chaves().map((_, i) => l[i] !== false); };
function luzDoCombate() { const l = doLugar(), as = naMesa().map((t) => M.areaDe(pos(t).x, pos(t).y)).filter(Boolean); return M.chaves().map((c, i) => l[i] || as.some((a) => a.tem(c.x, c.y))); }
const agora = (f) => { f(); X.papelVisual(); };

async function comeca(nome) { // vale para todos: para o que estiver acontecendo e deixa só a cena
  correndo = true; X.pular(false); for (let i = 0; i < 25 && X.ocupado(); i++) await X.espera(120); X.cancelaMao(); X.ocupa(true); X.fecha(); document.body.classList.remove('gaveta'); $('aviso').classList.remove('on'); X.P.janela(true); modo = nome; vezVista = ''; mirando = null; document.body.classList.add('entrando'); foco = 0; focoEm = null; anel = null; negros.length = fagulhas.length = 0; X.E.foco = 1; S.ambiente(1); acesas = doLugar(); X.papelVisual(); $('pulo').hidden = !mestre(); acoes(); }
function fim() { X.pular(false); X.ocupa(false); X.P.janela(false); correndo = false; document.body.classList.remove('entrando'); for (const b of document.querySelectorAll('.apagado')) b.classList.remove('apagado'); $('pulo').hidden = true; if (modo === 'combate') agora(() => { acesas = null; }); X.barra(); X.pedido(); }
// uma entrada de cada vez. d: { nome, n, x, y, cheia, semen }
async function entra(d) {
  if (correndo) { X.pular(true); while (correndo) await X.espera(80); } entrada = d.n; const curta = !d.cheia || X.calmo;
  try { if (modo) await sai(true); entrada = d.n; await comeca(d.nome); await entraCombate(curta, d); } catch (e) { console.error(e); } finally { tempo = 1; negros.length = 0; tons({ preto: 0, morto: 0, pulso: 0, modo: 1 }); document.body.dataset.modo = d.nome; fim(); }
  if (mestre()) { if (C() && C().vez < 0 && !C().acabou) proximo(); } acerta();
}
// deixa esta tela igual ao que o mestre pôs: serve para quem chega depois e para o fim de cada animação
export function acerta() { if (correndo || !X || document.body.dataset.tela !== 'mapa') return; const m = X.est().modo; if (!m || !C()) { if (modo) sai(); return; } if (modo !== m.nome || entrada !== m.n) entra({ ...m, cheia: false }); else pinta(); }
export const chegou = () => acerta();
export function aoEntrar() { // a mesa acabou de abrir
  if (mestre()) { const c = C(); if (c) { c.pede = c.duelo = null; c.lista = c.lista.filter((p) => X.tk(p.id)); for (const p of c.lista) p.rola = false; if (c.vez >= c.lista.length) c.vez = c.lista.length - 1; } } acerta(); X.pedido(); }
export function guarda() { golpes++; responde = null; if (mestre() && C()) C().pede = C().duelo = null; entrada = 0; if (modo) sai(true); viu = {}; }
const chama = (nome, n, extra, cheia) => { const e = X.est(), m = e.modo = { nome, n, ...extra }; const d = { ...m, cheia, semen: Math.random() * 1e9 | 0 }; N.todos((q) => ({ t: 'modo', ...d, c: paraQ(q) })); X.salva(); viu[nome] = true; S.acordar(); return entra(d); };

async function comecaCombate(ids) {
  const e = X.est(), g = doGrupo().filter((t) => !semEle(t)), l = ids.map(X.tk).filter((t) => t && X.daqui(t)); if (!g.length || !l.length) return;
  for (const t of l) t.oculto = false; const lista = [...g.map(agente), ...l.map(inimigo)]; X.esqueceVolta(); foto = null;
  for (const p of lista) { p.morr = 0; p.bonus = p.per.Iniciativa || 0; const v = p.at.agi || 0; p.dados = Array.from({ length: v > 0 ? v : 2 - v }, () => rolaDado(20)); p.ini = v > 0 ? Math.max(...p.dados) : Math.min(...p.dados); }
  lista.sort((a, b) => b.ini + b.bonus - a.ini - a.bonus || (a.dono ? -1 : 1)); e.combate = { rodada: 1, vez: -1, lista, duelo: null, pede: null }; X.salva(); X.mostra(false); return chama('combate', Date.now(), {}, !viu.combate);
}
async function entraCombate(curta, d) {
  const l = C().lista, nossos = l.filter((p) => p.dono), K = (p) => M.tokens.get(p.id), alvo = campo(); $('ordem').hidden = true;
  if (!curta) {
    X.vai({ ...alvo, alt: alvo.alt * 1.22 }, 500); await X.pausa(420);
    // alguém está no meio de um passo quando tudo para
    const v = K(nossos.at(-1)); if (v) { v.preso = true; v.d.x += .5; } await X.pausa(330); tempo = 0; S.silencia(0, .02); tons({ morto: .55 }); await X.pausa(900);
    for (const f of [.55, .8, 1]) { S.coracao(f); X.vai({ alt: X.E.alt * .93 }, 260); X.anda(620, (k) => tons({ pulso: Math.sin(Math.PI * k ** .5) * f }), (k) => k); await X.pausa(f === 1 ? 760 : 820); }
    if (v) { v.preso = false; v.d.x -= .5; } tempo = 1;
    // as lâmpadas estouram uma a uma, da ponta mais longe até o grupo
    const E = X.E, L = E.alt * innerWidth / innerHeight, g = nossos.map((p) => X.tk(p.id)).filter(Boolean).map(pos), lx = g.reduce((a, p) => a + p.x, 0) / (g.length || 1), ls = M.lampadas().map(([x, y]) => ({ x, y })).filter((q) => Math.abs(q.x - E.cx) < L * .62 && Math.abs(q.y - E.cy) < E.alt * .8).sort((a, b) => Math.abs(b.x - lx) - Math.abs(a.x - lx)), pts = ls.length > 3 ? ls : [.4, .2, 0, -.2, -.4].map((k, i) => ({ x: E.cx + k * L, y: E.cy - 1 + i % 2 * 2 }));
    const passo = Math.min(190, 1150 / pts.length); for (const [i, q] of pts.entries()) { S.estoura(.5 + .5 * i / pts.length); faisca(q.x, q.y, 46, '255,220,160', 7, 7); negros.push({ x: q.x, y: q.y, r: 5.6, k: 0, o: 1 }); X.E.treme = .35; await X.pausa(passo); }
    X.E.treme = 0; negros.push({ x: E.cx, y: E.cy, r: L * 1.5, k: 0, o: 1 }); await X.pausa(620);
  } else { S.coracao(1); await X.anda(200, (k) => tons({ preto: k })); }
  // a luz volta de uma vez, vermelha, e a sombra dos inimigos cai sobre o grupo
  Object.assign(X.E, { ...alvo, alt: alvo.alt * .9 }); M.limita(X.E); document.body.dataset.modo = 'combate'; acesas = luzDoCombate(); X.papelVisual(); tons({ modo: 1, morto: 0, pulso: 0, preto: curta ? 1 : 0 }); await X.mostra(false);
  await X.pausa(curta ? 60 : 240); negros.length = 0; S.golpe(); S.tensao(true); X.clarao('clarao2'); tons({ preto: 0 });
  const g = nossos.map((p) => X.tk(p.id)).filter(Boolean).map(pos), mx = g.reduce((a, p) => a + p.x, 0) / (g.length || 1), my = g.reduce((a, p) => a + p.y, 0) / (g.length || 1), ks = l.filter((p) => !p.dono).map(K).filter(Boolean); for (const k of ks) { k.rumo = Math.atan2(k.d.y - my, mx - k.d.x); k.longe = lim((Math.hypot(mx - k.d.x, my - k.d.y) - 1) / (k.d.alt * 1.28), 1.5, 7); }
  X.anda(curta ? 500 : 1000, (k) => { X.E.treme = (1 - k) * .9; for (const q of ks) q.longa = suave(k); }, (k) => k).then(() => { X.E.treme = 0; return X.pausa(curta ? 200 : 1700); }).then(() => X.anda(900, (k) => { for (const q of ks) q.longa = 1 - suave(k); })); X.vai(alvo, curta ? 500 : 1600); S.silencia(1, 2);
  await X.pausa(curta ? 150 : 1000); await poeRostos([...nossos, ...l.filter((p) => !p.dono)]); if (C()) await iniciativa(curta || X.pulando(), N.num(d.semen, 0, 1e9, 1));
}
async function poeRostos(l) { const c = $('ordem'); c.hidden = false; c.innerHTML = l.map((p) => `<button role="listitem" class="cara${p.dono ? '' : ' ini'}" data-id="${p.id}" style="--c:${p.cor}" aria-label="${X.texto(p.nome)}"><i><img alt=""></i><b>·</b><u></u></button>`).join(''); await Promise.all(l.map(async (p) => { const t = X.tk(p.id), i = c.querySelector(`[data-id="${p.id}"] img`); i.src = t && await X.urlDe(t) || 'img/masculina.webp'; if (t?.redondo) i.className = 'redonda'; })); c.classList.add('chega'); vidas(); }
const monte = (l) => l.flatMap((p) => { const cego = !p.dono && !mestre(), m = p.dados.indexOf(p.ini); return p.dados.map((v, i) => ({ lados: 20, valor: cego ? rolaDado(20) : v, cor: p.dono ? p.cor : VERMELHO, fica: cego || i === m })); });
const qual1 = (l, p) => { let n = 0; for (const q of l) { if (q === p) return n + Math.max(0, p.dados.indexOf(p.ini)); n += q.dados.length; } };
async function iniciativa(curta, semen) { // todos rolam juntos. Os dados dos inimigos são do mestre: para os jogadores, só o vulto
  const l = C().lista, nossos = l.filter((p) => p.dono), deles = l.filter((p) => !p.dono), E = X.E, cego = !mestre();
  if (curta || l.reduce((a, p) => a + p.dados.length, 0) > 26) { for (const p of l) numero(p); await X.pausa(120); } else { let bateu = false; const treme = () => { if (!bateu) { bateu = true; X.anda(420, (k) => { E.treme = (1 - k) * .7; }).then(() => { E.treme = 0; }); } };
    const a = M.lanca(monte(nossos), { ponto: { x: E.cx - .7, y: E.cy + 1.7 }, dura: 1.1, semen }), b = M.lanca(monte(deles), { ponto: { x: E.cx + .3, y: E.cy - 1.4 }, dura: 1.1, semen: semen + 1, junto: true, mudo: cego, fantasma: cego }); setTimeout(treme, 420);
    const [ja, jb] = await Promise.all([Promise.race([a, X.espera(5000)]), Promise.race([b, X.espera(5000)])]); await X.pausa(260);
    const voa = async (p, j, l) => { const c = $('ordem').querySelector(`[data-id="${p.id}"] b`); if (!j || !c || X.pulando()) return numero(p); const de = M.mundoNaTela(j.centroDe(qual1(l, p))), r = c.getBoundingClientRect(), s = document.createElement('span'); s.className = 'voa'; s.textContent = p.dono || !cego ? p.ini + p.bonus : '?'; s.style.setProperty('--c', p.cor); document.body.append(s); await Promise.race([X.espera(3000), s.animate([{ transform: `translate(${de.x}px,${de.y}px) translate(-50%,-50%) scale(2.2)`, opacity: 0 }, { opacity: 1, offset: .25 }, { transform: `translate(${r.x + r.width / 2}px,${r.y + r.height / 2}px) translate(-50%,-50%) scale(1)`, opacity: 1 }], { duration: 720, delay: l.indexOf(p) * 110, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'both' }).finished]); s.remove(); numero(p); S.clique(); };
    await Promise.all([...nossos.map((p) => voa(p, ja, nossos)), ...deles.map((p) => voa(p, jb, deles))]); await X.pausa(180); }
  if (C()) poeOrdem(); S.trava(); await X.pausa(curta ? 200 : 520);
}
const numero = (p) => { const b = $('ordem').querySelector(`[data-id="${p.id}"] b`); if (b) b.textContent = p.dono || mestre() ? p.ini + p.bonus : '?'; };
function poeOrdem() { const c = $('ordem'), l = C().lista, tem = [...c.children].map((b) => b.dataset.id); if (tem.join() === l.map((p) => p.id).join()) return; const de = new Map([...c.children].map((b) => [b.dataset.id, b.getBoundingClientRect().x])); for (const p of l) { const b = c.querySelector(`[data-id="${p.id}"]`); if (b) c.append(b); } if (!X.calmo) for (const b of c.children) { const d = de.get(b.dataset.id) - b.getBoundingClientRect().x; if (d) b.animate([{ transform: `translateX(${d}px)` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.3,1.3,.5,1)' }); } }
function vidas() { for (const b of $('ordem').children) { const p = part(b.dataset.id); if (!p) continue; const ve = !!p.dono || mestre(); b.classList.toggle('vez', p === atual()); b.classList.toggle('fora', !vivo(p)); b.querySelector('u').style.width = ve ? lim(p.pv / p.max, 0, 1) * 100 + '%' : 0; b.title = p.nome; b.classList.toggle('machucado', vivo(p) && ve && p.pv <= p.max / 2); b.dataset.morr = morrendo(p) ? p.morr || 0 : ''; b.classList.toggle('morto', !!p.morto); } }
function vidasNoMapa(m) { for (const p of C().lista) { if (p.dono || !vivo(p)) continue; const k = M.tokens.get(p.id); if (!k) continue; const q = M.naTela(k, true), w = lim(m * .9, 34, 70); c2.fillStyle = 'rgba(0,0,0,.65)'; c2.fillRect(q.x - w / 2 - 1, q.y - 9, w + 2, 6); c2.fillStyle = '#e0483f'; c2.fillRect(q.x - w / 2, q.y - 8, w * p.pv / p.max, 4); } }

// ---------- o combate na tela, igual para todos: sempre a partir de est.combate
function pinta() {
  if (!modo || correndo) return; const c = C(); if (!c) return;
  const o = $('ordem'), ids = (l) => l.map((x) => x.id || x.dataset?.id).sort().join(); if (o.hidden || ids([...o.children].map((b) => ({ id: b.dataset.id }))) !== ids(c.lista)) poeRostos(c.lista).then(() => C()?.lista.forEach(numero)); else poeOrdem();
  const p = atual(), vez = p ? `${c.rodada}:${p.id}` : 'fim'; if (vez !== vezVista) { const primeira = !vezVista; vezVista = vez; mirando = null; focoEm = p?.id || null; if (p) { X.anda(420, (k) => { if (focoEm) foco = Math.max(foco, k); }); S.vez(); const t = X.tk(p.id), b = campo(); if (t) X.vai({ cx: mix(b.cx, pos(t).x, .55), cy: mix(b.cy, pos(t).y, .5), alt: Math.min(b.alt, 11) }, 800); } else foco = 0; if (!primeira && p && p.dono === X.EU) X.avisa('Sua vez.', 2200); }
  vidas(); duelo(); pergunta(); acoes(); }
const longeDe = (p) => { const t = X.tk(p.id), q = t && pos(t); return q && p.de ? Math.hypot(q.x - p.de.x, q.y - p.de.y) : 0; };
const correu = (p) => longeDe(p) > ANDA + .05, semAcao = (p) => p.atacou || correu(p); // andar mais que o deslocamento gasta também a ação padrão
function acoes() { const c = $('acao'); if (!modo || correndo) { c.hidden = true; anel = null; return; } c.hidden = false; c.className = ''; if (!C()) return;
  const p = atual(), m = mestre(), minha = dela(p); if (p?.rola || C().pede) { c.hidden = true; anel = null; $('duelo').style.bottom = '16px'; return; } anel = minha && vivo(p) ? p : null; c.className = minha ? 'minha' : ''; const gasta = p && semAcao(p), caido = p && minha && C().lista.find((q) => q !== p && morrendo(q) && !!q.dono === !!p.dono && lugarPerto(p, q));
  const gastos = p && minha ? `<span class="gastos"><i class="${gasta ? 'foi' : ''}">ação</i><i class="${longeDe(p) > .4 ? 'foi' : ''}">movimento</i></span>` : '', apagado = gasta ? ' disabled' : '';
  c.innerHTML = `${p ? `<p style="--c:${p.cor}">${minha ? m ? `Vez de ${X.texto(p.nome)}` : 'Sua vez' : `${X.texto(p.dono ? p.nome : 'O inimigo')} está agindo`}<small>rodada ${C().rodada}${gastos}</small></p>` : ''}<div>${minha ? (p.armas || []).map((a, i) => bot('atk:' + i, a.per === 'Pontaria' ? 'revolver' : p.dono ? 'faca' : 'garra', `${X.texto(a.nome)}<em>${X.texto(a.dano)}</em>`, ` aria-pressed="${mirando === i}" title="${a.per}"${apagado}`)).join('') + (caido ? bot('socorre:' + caido.id, 'cruz', `Socorrer ${X.texto(caido.nome)}<em>Medicina</em>`, apagado) : '') + (m && !p.dono && !gasta ? bot('sozinho', 'dado', 'Agir sozinho') : '') + bot('passa', 'passa', 'Encerrar turno', '', gasta ? 'cheio' : '') : ''}${m && foto ? bot('desfaz', 'volta', 'Desfazer ataque') : ''}${m ? bot('sai', 'sair', 'Sair do combate', '', p ? 'fraco' : 'cheio') : ''}${icone('ficha', 'folha', m ? 'Fichas e dados' : 'Ficha e dados')}${m ? icone('gaveta', 'gaveta', 'Tokens e pistas') + icone('repete', 'repete', 'Rever a entrada') : ''}</div>`; $('duelo').style.bottom = c.offsetHeight + 26 + 'px'; }

// ---------- alcance e caminho
const cabe = (p, q) => { const a = X.tk(p.id), b = X.tk(q.id); return a && b ? Math.hypot(pos(a).x - pos(b).x, pos(a).y - pos(b).y) : 999; };
const folga = (p, q) => X.tk(p.id)?.alt > 2.2 || X.tk(q.id)?.alt > 2.2 ? .45 : 0, colado = (p, q) => cabe(p, q) <= 1.9 + folga(p, q);
function lugarPerto(p, a) { // o ponto livre mais próximo ao lado do alvo, dentro do deslocamento
  if (!X.tk(p.id) || !X.tk(a.id)) return null; const de = pos(X.tk(p.id)); if (colado(p, a)) return de; const b = pos(X.tk(a.id)), r = 1.45 + folga(p, a), r0 = Math.atan2(de.y - b.y, de.x - b.x), base = p.de || de, outros = C().lista.filter((q) => q !== p && q !== a && X.tk(q.id)).map((q) => pos(X.tk(q.id)));
  for (const d of [0, .6, -.6, 1.2, -1.2, 1.9, -1.9]) { const f = { x: b.x + Math.cos(r0 + d) * r, y: b.y + Math.sin(r0 + d) * r }; if (Math.hypot(f.x - base.x, f.y - base.y) > ANDA || outros.some((o) => Math.hypot(o.x - f.x, o.y - f.y) < .8)) continue; const c = M.caminha(de, f); if (Math.hypot(c.x - f.x, c.y - f.y) < .25) return f; } return null; }
function podeAtacar(p, a, at) { // diz se dá e com quantos dados a menos
  if (at.per === 'Luta') { const onde = lugarPerto(p, a); return onde && { onde, menos: 0, motivos: [] }; }
  const d = cabe(p, a), motivos = []; if (d > at.alc * 2) return null; const de = pos(X.tk(p.id)), b = pos(X.tk(a.id)); if (!M.enxerga(de.x, de.y, b.x, b.y)) return null; if (d > at.alc) motivos.push('além do alcance'); if (C().lista.some((q) => q !== p && vivo(q) && !!q.dono === !!p.dono && colado(q, a))) motivos.push('alvo em luta corpo a corpo'); return { menos: motivos.length, motivos }; }
function mira(i) { const p = atual(); if (!p?.armas?.[i]) return; mirando = mirando === i ? null : i; alvos = new Map(); if (mirando !== null) { for (const a of C().lista) if (vivo(a) && !!a.dono !== !!p.dono) { const v = podeAtacar(p, a, p.armas[i]); if (v) alvos.set(a.id, v); } if (!alvos.size) { mirando = null; X.avisa(p.armas[i].per === 'Luta' ? 'Ninguém ao alcance neste turno. Chegue mais perto.' : 'Ninguém à vista no alcance desta arma.'); } else X.avisa('Clique em quem vai receber o ataque.'); } acoes(); }
async function anda(p, para) { // (mestre) o token vai até lá e todos veem
  const t = X.tk(p.id), k = M.tokens.get(p.id), de = { ...pos(t) }; if (Math.hypot(para.x - de.x, para.y - de.y) < .1) return; const fim = M.caminha(de, para), ms = X.calmo ? 200 : 300 + Math.hypot(fim.x - de.x, fim.y - de.y) * 95; X.lan(t).dir = Math.atan2(fim.y - de.y, fim.x - de.x); let anda = true;
  if (k) await Promise.race([X.anda(ms, (z) => { if (!anda) return; k.d.x = mix(de.x, fim.x, z); k.d.y = mix(de.y, fim.y, z); X.contaMov(t); }), X.espera(ms + 900)]); anda = false; t.pos[X.est().mapa] = { x: fim.x, y: fim.y }; if (k) { k.d.x = fim.x; k.d.y = fim.y; } X.contaMov(t, true); X.salva(); }
// quem pode andar agora, e até onde. q: o jogador que pediu, quando é o mestre conferindo
export function podeAndar(t, q) { if (modo !== 'combate' || !atual()) return true; const p = part(t.id), minha = p && p === atual(); if (mestre() && !q && !minha) return true; if (minha && !p.rola) return true; if (!q) X.avisa(minha ? 'Espere o ataque terminar.' : 'Espere a sua vez para andar.'); return false; }
export function limite(t, de, ate) { const p = modo === 'combate' && part(t.id); if (!p || p !== atual() || !p.de) return ate; const max = p.atacou ? ANDA : ANDA * 2, d = Math.hypot(ate.x - p.de.x, ate.y - p.de.y); return d <= max ? ate : { x: p.de.x + (ate.x - p.de.x) * max / d * .995, y: p.de.y + (ate.y - p.de.y) * max / d * .995 }; }
export const mexeu = () => { if (modo === 'combate' && !correndo) { mirando = null; acoes(); } };
function desenhaAnel(m) { const p = anel, t = X.tk(p.id), k = M.tokens.get(p.id); if (!t || !k || !p.de) return; const q = px(p.de.x, p.de.y), d = Math.hypot(k.x - p.de.x, k.y - p.de.y), aneis = p.atacou || d <= ANDA ? [ANDA] : [ANDA, ANDA * 2]; c2.save(); c2.lineWidth = 1.6; c2.strokeStyle = 'rgba(255,232,214,.34)'; for (const r of aneis) { c2.beginPath(); c2.arc(q.x, q.y, r * m, 0, T2); c2.stroke(); } c2.restore();
  if (mirando !== null) for (const id of alvos.keys()) { const z = M.tokens.get(id); if (!z) continue; const s = px(z.x, z.y), v = m * (.75 + .05 * Math.sin(performance.now() / 160)), g = performance.now() / 1800; c2.strokeStyle = 'rgba(255,120,100,.95)'; c2.lineWidth = 2; for (let i = 0; i < 4; i++) { c2.beginPath(); c2.arc(s.x, s.y, v, i * T2 / 4 + .3 + g, i * T2 / 4 + 1.15 + g); c2.stroke(); } } }
export function clica(e) { if (modo !== 'combate' || correndo || !C()) return false;
  const k = M.noToken(e.clientX, e.clientY), a = k && part(k.d.id); if (mirando !== null) { const i = mirando; if (a && alvos.has(a.id)) { mirando = null; if (mestre()) ataca(atual(), a, i).catch(tropeca); else { N.pede({ t: 'cAtaca', a: a.id, i }); acoes(); } } else X.avisa(a && !!a.dono !== !!atual()?.dono ? 'Fora do alcance desta arma.' : 'Clique em um inimigo marcado.'); return true; } $('vida').hidden = !(a && mestre() && !a.dono); if (a && mestre() && !a.dono) mostraVida(a); return false; }

// ---------- (mestre) a vez de cada um
function proximo() { const c = C(); if (!c) return; golpes++; for (const p of c.lista) p.rola = false; cancela(); c.duelo = null; foto = null; const l = c.lista; if (terminou()) return;
  for (;;) { c.vez++; if (c.vez >= l.length) { c.vez = 0; c.rodada++; } const p = atual(); if (vivo(p)) break; if (morrendo(p)) { p.morr = (p.morr || 0) + 1; if (p.morr >= 3) { p.morto = true; diz(`${p.nome} morreu.`, 5000); S.queda(); } else { diz(`${p.nome} está morrendo, ${p.morr} de 3.`, 5000); S.coracao(.8); } } }
  const p = atual(); p.de = { ...pos(X.tk(p.id)) }; p.atacou = p.reagiu = false; mudou(); }
function terminou() { const c = C(), v = c.lista.filter(vivo), eles = v.some((p) => !p.dono), nos = v.some((p) => p.dono); if (eles && nos) return false; c.vez = -1; c.acabou = true; mudou(); diz(eles ? 'O grupo caiu.' : 'Todos os inimigos caíram.', 5000); return true; }
const tropeca = (e) => { console.error(e); for (const p of C()?.lista || []) p.rola = false; cancela(); if (C()) { C().duelo = null; mudou(); } };

// ---------- (mestre) o ataque inteiro: reação, teste contra a Defesa, crítico, dano e contra-ataque
const tira = () => ({ vez: C().vez, lista: C().lista.map((p) => [p.id, { pv: p.pv, atacou: p.atacou, reagiu: p.reagiu, morr: p.morr, estavel: p.estavel, morto: p.morto }]) });
function desfaz() { if (!foto || !C()) return; const c = C(); golpes++; cancela(); for (const [id, v] of foto.lista) { const p = part(id); if (!p) continue; const antes = p.pv; Object.assign(p, v); p.rola = false; if (p.dono && antes !== p.pv) guardaPv(p); poePose(p); } c.vez = foto.vez; c.acabou = false; c.duelo = null; foto = null; mudou(); S.folha(); }
const DEFENDE = { esquiva: ['Reflexos', 'Esquivar', 'Agilidade', 'Esquiva'], bloqueio: ['Fortitude', 'Bloquear', 'Vigor', 'Bloqueio'], revide: ['Luta', 'Contra-atacar', 'Força', 'Contra-ataque'] };
const FIM = { errou: 'Errou', acertou: 'Acertou', critico: 'Crítico', esquiva: 'Esquivou', bloqueio: 'Bloqueou', revide: 'Contra-ataque' };
const escolheDe = (a) => a.dono && N.naMesa(a.dono) ? a.dono : 'mestre'; // cada jogador escolhe pelo seu personagem; o mestre, pelos inimigos e por quem não está na mesa
function cancela() { const r = responde; responde = null; if (C()) C().pede = null; r?.(null); }
// sem tempo limite: a mesa pode narrar antes de rolar
const pede = (o) => new Promise((ok) => { cancela(); const n = Date.now(), f = (v) => { if (responde !== f) return; responde = null; if (C()) C().pede = null; mudou(); ok(v); }; responde = f; C().pede = { n, ...o }; mudou(); });
const respondeu = (n, v) => { const w = C()?.pede; if (!w || w.n !== n || v && !w.ops.some((o) => o[0] === v)) return; responde?.(v || null); };
function reage(a, p, at, total, contra) { // o ataque passou da Defesa: quem recebe gira contra. Contra-ataque é um por rodada
  const ops = ['esquiva']; if (at.per === 'Luta') { ops.push('bloqueio'); if (!contra && !a.reagiu && a.armas.some((q) => q.per === 'Luta')) ops.push('revide'); } return pede({ de: escolheDe(a), tipo: 'reage', p: p.id, a: a.id, at: at.nome, total, ops: ops.map((o) => [o, `${DEFENDE[o][2]} ${quantos(a, DEFENDE[o][0])}`]) }); }
async function fazDano(p, a, at, critico, tirar, vale) { const v = critico ? at.crit[1] : 1, r = await rolar(p, { quem: p.dono || 'mestre', cor: p.dono ? undefined : VERMELHO, rotulo: at.nome + (critico ? ', dano crítico' : ', dano'), grupos: at.g.map(([n, l]) => [n * v, l]), bonus: at.b, modo: 'soma' }); if (!vale()) return null; await X.espera(300); return vale() ? Math.max(0, r.total - tirar) : null; }
async function ataca(p, a, i, contra = false) {
  const c = C(), at = p?.armas?.[i], v = at && a && vivo(a) && podeAtacar(p, a, at); if (!v || !contra && (semAcao(p) || p.rola)) return; mirando = null; const eu = contra ? golpes : ++golpes, vale = () => C() === c && eu === golpes; $('vida').hidden = true;
  if (!contra) { foto = tira(); p.rola = true; c.duelo = null; mudou(); if (v.onde) await anda(p, v.onde); if (!vale()) return; } const T = X.tk(p.id), A = pos(X.tk(a.id)), O = pos(T); X.lan(T).dir = Math.atan2(A.y - O.y, A.x - O.x); X.contaMov(T, true);
  const d = c.duelo = { n: Date.now(), p: p.id, a: a.id, at: at.nome, cA: `${at.per === 'Luta' ? 'Força' : 'Agilidade'} ${quantos(p, at.per, v.menos)}`, motivos: v.motivos, defesa: a.def }, puro = (r) => r.dados.find((q) => q.fica).valor; if (!contra) p.atacou = true; mudou();
  const r = await rolar(p, teste(p, at.per, at.nome, v.menos)); if (!vale()) return; d.total = r.total; mudou(); await X.espera(500); if (!vale()) return;
  if (r.total < a.def) { // nem passou da Defesa
    d.fim = 'errou'; mudou(); const j = a.armas.findIndex((q) => q.per === 'Luta');
    if (!contra && at.per === 'Luta' && !a.reagiu && j >= 0) { await X.espera(700); if (!vale()) return; const quer = await pede({ de: escolheDe(a), tipo: 'revida', p: p.id, a: a.id, at: at.nome, ops: [['revide', `Força ${quantos(a, 'Luta')}`]] }); if (!vale()) return; if (quer) { a.reagiu = true; diz(`${a.nome} contra-ataca.`); await X.espera(500); if (!vale()) return; await ataca(a, p, j, true); if (!vale()) return; } }
  } else {
    const reacao = await reage(a, p, at, r.total, contra); if (!vale()) return; let passou = false, rd = null;
    if (reacao) { d.reacao = reacao; d.defesa = undefined; d.cD = `${DEFENDE[reacao][2]} ${quantos(a, DEFENDE[reacao][0])}`; if (reacao === 'revide') a.reagiu = true; mudou(); await X.espera(250); if (!vale()) return; rd = await rolar(a, teste(a, DEFENDE[reacao][0], DEFENDE[reacao][3])); if (!vale()) return; d.defesa = rd.total; passou = rd.total > r.total; mudou(); await X.espera(650); if (!vale()) return; }
    if (passou) { d.fim = reacao; mudou(); if (reacao === 'revide') { const w = a.armas.find((q) => q.per === 'Luta'), n = await fazDano(a, p, w, puro(rd) >= w.crit[0], 0, vale); if (n === null) return; d.leva = p.id; d.dano = n; fere(p, n); } }
    else { const critico = puro(r) >= at.crit[0], tirar = reacao === 'bloqueio' ? Math.max(0, a.per.Fortitude || 0) : 0; d.fim = critico ? 'critico' : 'acertou'; mudou(); const n = await fazDano(p, a, at, critico, tirar, vale); if (n === null) return; d.leva = a.id; d.dano = n; d.segurou = tirar; if (n) fere(a, n); else mudou(); }
  }
  if (contra) return; d.acabou = true; p.rola = false; mudou(); await X.espera(500); if (!vale() || terminou()) return; if (!vivo(p)) proximo(); }
async function socorre(p, a) { if (!p || !a || !morrendo(a) || semAcao(p) || p.rola) return; const onde = lugarPerto(p, a); if (!onde) return; p.rola = true; foto = null; mudou(); const eu = ++golpes, c = C(), vale = () => C() === c && eu === golpes; await anda(p, onde); if (!vale()) return; p.atacou = true; const r = await rolar(p, teste(p, 'Medicina', 'Medicina')); if (!vale()) return; p.rola = false; if (r.total >= 20) { a.estavel = true; diz(`${a.nome} não está mais morrendo.`); S.achou(); } else { S.errou(); diz(`Não deu. ${a.nome} continua morrendo.`); } mudou(); }
const guardaPv = (p) => { p.quer = p.pv; p.tPv = Date.now(); if (X.FICHAS[p.dono]?.pvMax) X.poePv(p.dono, p.pv); }; // a vida perdida aqui sai da ficha de verdade
function poePose(a) { const t = X.tk(a.id), cai = !vivo(a); if (!t || cai === (t.pose === 'deita')) return; t.pose = cai ? 'deita' : undefined; X.mostra(false); if (cai) setTimeout(() => S.queda(), 160); }
function fere(a, n) { if (!C()) return; const antes = a.pv; a.pv = lim(a.pv - n, 0, a.max); if (vivo(a)) { a.estavel = a.morto = false; a.morr = 0; } else if (antes > 0 && a.dono) diz(`${a.nome} caiu e está morrendo.`, 5000); if (a.dono && antes !== a.pv) guardaPv(a); if (vivo(a) && C().acabou && C().lista.some((p) => vivo(p) && !!p.dono !== !!a.dono)) C().acabou = false; N.todos({ t: 'cFere', id: a.id, n: a.dono ? n : n > 0 ? 1 : 0, sabe: !!a.dono }); golpeado(a, n, true); poePose(a); mudou(); if (vendoVida === a.id && !$('vida').hidden) mostraVida(a); }
function golpeado(a, n, sabe) { const k = M.tokens.get(a.id); if (!k || !(n > 0) || correndo) return; S.acerto(); faisca(k.x, k.y - k.d.alt * .45, 26, '255,70,55', 5, 9); solto(k, sabe ? '−' + n : 'acertou'); if (!X.calmo) X.anda(460, (q) => { k.sacode = 1 - q; X.E.treme = (1 - q) * .4; }).then(() => { k.sacode = 0; X.E.treme = 0; }); if (a.dono) X.anda(700, (q) => tons({ pulso: Math.sin(Math.PI * q ** .4) }), (q) => q); }
function solto(k, txt) { const p = M.naTela(k, true), s = document.createElement('span'); s.className = 'dano'; s.textContent = txt; document.body.append(s); s.animate([{ transform: `translate(${p.x}px,${p.y}px) translate(-50%,-40%) scale(.5)`, opacity: 0 }, { transform: `translate(${p.x}px,${p.y}px) translate(-50%,-90%) scale(1.15)`, opacity: 1, offset: .22 }, { transform: `translate(${p.x}px,${p.y}px) translate(-50%,-190%) scale(1)`, opacity: 0 }], { duration: 1300, easing: 'ease-out' }).finished.then(() => s.remove()); }
let vendoVida = null; function mostraVida(a) { const c = $('vida'); vendoVida = a.id; c.hidden = false; c.innerHTML = `<p><b>${X.texto(a.nome)}</b><span>${a.pv} de ${a.max}</span></p><i><u style="width:${a.pv / a.max * 100}%"></u></i><div>${[-10, -5, -1, 1, 5].map((n) => `<button data-n="${n}" aria-label="${n < 0 ? 'Tirar' : 'Devolver'} ${Math.abs(n)}">${n < 0 ? '−' : '+'}${Math.abs(n)}</button>`).join('')}</div>`; }
async function sozinho(p) { // o inimigo vai no mais próximo que alcança
  const c = C(), ok = () => C() === c && atual() === p && !p.rola, eles = c.lista.filter((q) => vivo(q) && !!q.dono !== !!p.dono && X.tk(q.id)).sort((a, b) => cabe(p, a) - cabe(p, b)), acha = () => { for (const [i, at] of p.armas.entries()) for (const a of eles) if (podeAtacar(p, a, at)) return [a, i]; };
  let q = acha(); if (!q && eles[0]) { const de = pos(X.tk(p.id)), b = pos(X.tk(eles[0].id)), d = cabe(p, eles[0]), z = Math.min(Math.max(0, ANDA - longeDe(p)), d - 1.5) / d; p.rola = true; mudou(); await anda(p, { x: mix(de.x, b.x, z), y: mix(de.y, b.y, z) }); p.rola = false; if (!ok()) return; mudou(); q = acha(); }
  if (q) await ataca(p, q[0], q[1]); else X.avisa(`${p.nome} se aproximou, mas não alcança ninguém.`); }

// ---------- o confronto e a pergunta, em cada tela
let some = 0; function duelo() { const c = $('duelo'), d = C().duelo, p = d && part(d.p), a = d && part(d.a); if (!p || !a || !mestre() && $('aplica').hidden === false && C().pede) { c.hidden = true; if (!d) duVisto = { n: 0, fim: '' }; return; }
  if (d.n !== duVisto.n) duVisto = { n: d.n, fim: '', acabou: false }; if (d.fim && d.fim !== duVisto.fim) { duVisto.fim = d.fim; if (d.fim === 'errou' || d.fim === 'esquiva') S.errou(); else if (d.fim !== 'acertou') S.golpe(); } if (d.acabou && duVisto.acabou) return; const T = X.texto, R = DEFENDE[d.reacao], lado = (q, n, s) => `<div style="--c:${q.cor}"><b>${T(q.nome)}</b><strong>${n}</strong><small>${T(s)}</small></div>`, n = (v) => v === null ? '?' : Number.isFinite(v) ? v : '…', w = C().pede, quem = w && part(w.a), leva = d.leva && part(d.leva);
  c.hidden = false; c.className = 'painel ' + (Object.hasOwn(FIM, d.fim || '') ? d.fim : ''); c.innerHTML = `${lado(p, n(d.total), d.at + (d.cA ? ', ' + d.cA : ''))}<em>${FIM[d.fim] || 'contra'}</em>${lado(a, n(d.defesa), R ? R[3] + (d.cD ? ', ' + d.cD : '') : 'Defesa')}${d.motivos?.length ? `<p>Um dado a menos: ${T(d.motivos.join(' e '))}.</p>` : ''}${leva && isFinite(d.dano) ? `<p class="dn">${T(leva.nome)} recebe ${+d.dano} de dano${d.segurou ? `, o bloqueio segurou ${+d.segurou}` : ''}</p>` : ''}${w ? `<p>${quem?.dono ? T(quem.nome) + ' escolhe como reagir.' : 'O inimigo vai reagir.'}</p>${mestre() && w.de !== 'mestre' ? `<button data-forca>Escolher por ${T(quem.nome)}</button>` : ''}` : ''}`;
  clearTimeout(some); if (d.acabou) { duVisto.acabou = true; some = setTimeout(() => { c.hidden = true; }, 8000); } }
function pergunta() { const w = C().pede, c = $('aplica'), minha = w && (w.de === X.EU || mestre() && forcando === w.n); if (!minha) { c.hidden = true; return; } $('duelo').hidden = true; if (!c.hidden && c.dataset.n === String(w.n)) return; const p = part(w.p), a = part(w.a); if (!p || !a) return; c.dataset.n = w.n; const T = X.texto, voce = a.dono === X.EU ? 'você' : T(a.nome); c.hidden = false; S.chama();
  c.innerHTML = `<p>${w.tipo === 'revida' ? `<b>${T(p.nome)}</b> errou ${voce}. Quer revidar?` : `<b>${T(p.nome)}</b> vai acertar ${voce} com ${T(w.at)}${Number.isFinite(w.total) ? `, tirou <b>${w.total}</b>` : ''}`}</p><div>${w.ops.filter((o) => DEFENDE[o[0]]).map(([v, s]) => `<button data-v="${v}" class="cheio">${DEFENDE[v][1]}<small>${T(s)}</small></button>`).join('')}<button data-v="" class="fraco">${w.tipo === 'revida' ? 'Deixar passar' : 'Receber o golpe'}</button></div>`; }

// ---------- (mestre) preparar: quem do mapa entra na briga
let fora = new Set(); const npcs = () => X.est().tokens.filter((t) => !t.dono && X.daqui(t)), doGrupo = () => X.est().tokens.filter((t) => t.dono && X.daqui(t) && X.FICHAS[t.dono]);
const escolhidos = new Map(), semEle = (t) => escolhidos.has(t.id) ? !escolhidos.get(t.id) : !N.naMesa(t.dono) && doGrupo().some((q) => N.naMesa(q.dono)); // quem não está na chamada começa de fora
export function prepara(v) { const c = $('prepara'); c.hidden = !v; if (!v) return; const l = npcs(), T = X.texto;
  if (!l.length) { c.innerHTML = '<h3>Combate</h3><p>Coloque os inimigos no mapa primeiro. Eles ficam na gaveta de tokens.</p><div class="pe"><button type="button" data-g class="cheio">Abrir a gaveta</button></div>'; return; }
  c.innerHTML = `<h3>Quem vai lutar</h3><div class="pr-l">${l.map((t) => { const f = fichaDe(t); return `<fieldset data-id="${t.id}"${fora.has(t.id) ? ' class="fora"' : ''}><label><input type="checkbox" data-k="vai"${fora.has(t.id) ? '' : ' checked'}><img alt=""><b>${T(t.nome)}</b></label><select data-k="nv" aria-label="Nível de ${T(t.nome)}">${Object.entries(NIVEIS).map(([k, n]) => `<option value="${k}"${k === f.nv ? ' selected' : ''}>${n[0]}</option>`).join('')}</select><label>Vida<input type="number" data-k="pv" min="1" max="999" value="${f.pv}"></label><label>Defesa<input type="number" data-k="def" min="5" max="60" value="${f.def}"></label><label>Dano<input type="text" data-k="dano" maxlength="14" autocomplete="off" value="${T(f.dano)}"></label><select data-k="luta" aria-label="Como ${T(t.nome)} ataca">${Object.entries(LUTA).map(([k, n]) => `<option value="${k}"${k === f.luta ? ' selected' : ''}>${n}</option>`).join('')}</select></fieldset>`; }).join('')}</div><fieldset class="gr"><span>Do grupo</span>${doGrupo().map((t) => `<label><input type="checkbox" data-g1="${t.id}"${semEle(t) ? '' : ' checked'}>${T(t.nome)}</label>`).join('')}</fieldset><div class="pe"><button class="cheio">Entrar em combate</button></div>`;
  for (const t of l) X.urlDe(t).then((u) => { const i = c.querySelector(`[data-id="${t.id}"] img`); if (i) i.src = u || 'img/masculina.webp'; }); olhaPrepara(); }
const olhaPrepara = () => { const b = $('prepara').querySelector('.pe button'); if (b) b.disabled = !npcs().some((t) => !fora.has(t.id)) || !doGrupo().some((t) => !semEle(t)); };
function mudaPrepara(e) { const g1 = e.target.dataset.g1; if (g1) { escolhidos.set(g1, e.target.checked); return olhaPrepara(); } const f = e.target.closest('fieldset'), k = e.target.dataset.k, t = f && X.tk(f.dataset.id); if (!t || !k) return; const v = e.target.value, c = fichaDe(t); if (k === 'vai') { if (e.target.checked) fora.delete(t.id); else fora.add(t.id); f.classList.toggle('fora', !e.target.checked); return olhaPrepara(); }
  if (k === 'nv') { const [, pv, def, dano] = NIVEIS[v]; Object.assign(c, { nv: v, pv, def, dano }); for (const q of ['pv', 'def', 'dano']) f.querySelector(`[data-k=${q}]`).value = c[q]; } else if (k === 'pv') c.pv = lim(Math.round(+v) || 1, 1, 999); else if (k === 'def') c.def = lim(Math.round(+v) || 10, 5, 60); else if (k === 'dano') { if (/\d*d\d+/i.test(v)) c.dano = lerDano(v).txt; } else if (k === 'luta') c.luta = v; if (t.base?.startsWith('m:')) (X.est().npc ||= {})[t.base] = { ...c }; X.salva(); }

// ---------- as fichas mudaram no site: vida, defesa e armas acompanham
export function fichas() { if (!mestre()) return; const c = C(); if (!c) return; for (const p of c.lista) { const F = p.dono && X.FICHAS[p.dono]; if (!F?.pvMax) continue; Object.assign(p, daFicha(p.dono)); if (p.quer != null) { if (F.pv === p.quer || Date.now() - p.tPv > 8000) p.quer = null; } if (p.quer == null && F.pv !== p.pv) { p.pv = F.pv; if (vivo(p)) { p.estavel = p.morto = false; p.morr = 0; } poePose(p); } } pinta(); }

// ================= sair
async function sai(ja) { if (!modo) return; correndo = true; X.pular(false); golpes++; X.ocupa(true); X.menuFora(); mirando = null; document.body.classList.remove('ficha'); for (const i of ['acao', 'vida', 'duelo', 'aplica']) $(i).hidden = true; anel = null; tempo = 1; S.tensao(false); M.limpaDados(); const f0 = foco; focoEm = null;
  $('ordem').classList.remove('chega'); for (const k of M.tokens.values()) { k.longa = 0; k.sacode = 0; }
  if (!ja) { S.silencia(1, 1.5); X.vai({ alt: X.E.alt * 1.3 }, 1500); await X.anda(1400, (k) => { tons({ modo: 1 - k }); foco = f0 * (1 - k); }); } else S.silencia(1, .5);
  $('ordem').hidden = true; tons({ modo: 0, pulso: 0, morto: 0, preto: 0 }); foco = 0; acesas = null; delete document.body.dataset.modo; modo = null; entrada = 0; vezVista = ''; X.E.cone = X.est().cone; X.ocupa(false); correndo = false; X.papelVisual(); X.mostra(false); X.barra(); if (!ja) { X.pedido(); acerta(); } }
// (mestre) volta ao mapa para todos
export function termina() { const e = X.est(); if (!e.modo && !e.combate) return; golpes++; cancela(); foto = null; e.modo = e.combate = null; X.salva(); acerta(); }

export const doMestre = {
  modo: (d) => { if (document.body.dataset.tela !== 'mapa' || d.nome !== 'combate' || !isFinite(d.n)) return; const e = X.est(); if (d.c) e.combate = combateBom(d.c); e.modo = { nome: d.nome, n: d.n, x: d.x, y: d.y }; entra({ ...e.modo, cheia: !!d.cheia, v: N.idBom(d.v) ? d.v : '' }); },
  cFere: (d) => { const a = N.idBom(d.id) && part(d.id); if (a) golpeado(a, N.num(d.n, -999, 999), !!d.sabe); },
};
const minhaVez = (q) => { const p = atual(); return modo === 'combate' && !correndo && p && p.dono === q && !p.rola && !C().pede ? p : null; };
export const doJogador = {
  cAtaca: (d, q) => { const p = minhaVez(q), a = p && N.idBom(d.a) && part(d.a); if (a && !a.dono && Number.isInteger(d.i)) ataca(p, a, d.i).catch(tropeca); }, cPassa: (d, q) => { if (minhaVez(q)) proximo(); }, cSocorre: (d, q) => { const p = minhaVez(q); if (p && N.idBom(d.a)) socorre(p, part(d.a)).catch(tropeca); },
  cReage: (d, q) => { if (C()?.pede?.de === q) respondeu(d.n, d.v); },
};
export const barrada = (k) => modo === 'combate' && ['m', 'o', 't', 'p', 'i', 'k', 'l', 'z', 'delete', 'backspace'].includes(k); // atalhos do mapa que não valem dentro de um modo

function ligaTudo() {
  fx = $('fx'); c2 = fx.getContext('2d'); mede(); addEventListener('resize', mede); const pu = document.createElement('button'); pu.id = 'pulo'; pu.textContent = 'Pular'; pu.hidden = true; pu.onclick = pula; document.body.append(pu);
  $('acao').onclick = (e) => { const q = e.target.closest('button'); if (!q || correndo) return; const [a, ...r] = q.dataset.a.split(':'), v = r.join(':'), m = mestre(); if (a === 'atk') mira(+v); else if (a === 'ficha') X.painel('b-ficha'); else if (a === 'gaveta') X.painel('b-gaveta'); else if (a === 'passa') m ? proximo() : N.pede({ t: 'cPassa' }); else if (a === 'socorre') m ? socorre(atual(), part(v)).catch(tropeca) : N.pede({ t: 'cSocorre', a: v });
    else if (!m) return; else if (a === 'desfaz') desfaz(); else if (a === 'sozinho') sozinho(atual()).catch(tropeca); else if (a === 'sai') termina(); else if (a === 'repete') { const o = X.est().modo; golpes++; cancela(); if (C()) { C().duelo = null; for (const p of C().lista) p.rola = false; } if (o) chama(o.nome, Date.now(), { x: o.x, y: o.y, v: o.v }, true); } };
  $('aplica').onclick = (e) => { const b = e.target.closest('button'), w = C()?.pede; if (!b || !w) return; $('aplica').hidden = true; if (mestre()) respondeu(w.n, b.dataset.v); else N.pede({ t: 'cReage', n: w.n, v: b.dataset.v }); };
  $('duelo').onclick = (e) => { if ('forca' in (e.target.dataset || {}) && C()?.pede) { forcando = C().pede.n; pergunta(); } };
  $('vida').onclick = (e) => { const n = +e.target.closest('button')?.dataset.n, a = part(vendoVida); if (n && a && mestre()) fere(a, -n); };
  const pr = $('prepara'); pr.addEventListener('change', mudaPrepara); pr.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } }); pr.onclick = (e) => { if ('g' in (e.target.dataset || {})) X.painel('b-gaveta'); }; pr.onsubmit = (e) => { e.preventDefault(); const l = npcs().filter((t) => !fora.has(t.id)).map((t) => t.id); if (!l.length || correndo) return; if (document.activeElement?.blur) document.activeElement.blur(); pr.hidden = true; comecaCombate(l); };
  // o mestre arrasta um rosto para mudar a ordem; no teclado, setas para os lados
  const o = $('ordem'); let pega = null; o.onpointerdown = (e) => { const c = e.target.closest('.cara'); if (!c || !mestre() || correndo) return; pega = { c, x: e.clientX, foi: false }; c.setPointerCapture(e.pointerId); }; o.onpointermove = (e) => { if (!pega) return; const d = e.clientX - pega.x; if (Math.abs(d) > 6) pega.foi = true; if (!pega.foi) return; pega.c.classList.add('leva'); pega.c.style.translate = d + 'px'; const v = d > 0 ? pega.c.nextElementSibling : pega.c.previousElementSibling, w = pega.c.offsetWidth; if (v && Math.abs(d) > w * .7) { troca(pega.c.dataset.id, d > 0 ? 1 : -1); pega.x += (d > 0 ? 1 : -1) * (w + 8); pega.c.style.translate = e.clientX - pega.x + 'px'; } }; o.onpointerup = o.onpointercancel = () => { if (!pega) return; const { c, foi } = pega; pega = null; c.classList.remove('leva'); c.style.translate = ''; if (!foi) { const p = part(c.dataset.id); if (p) { if (vendoVida === p.id && !$('vida').hidden) $('vida').hidden = true; else mostraVida(p); } } };
  o.onkeydown = (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], c = e.target.closest('.cara'); if (!c || !mestre()) return; if (d) { troca(c.dataset.id, d); c.focus(); } else if (e.key === 'Enter') { const p = part(c.dataset.id); if (p) mostraVida(p); } };
  addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !modo) return; if (correndo) pula(); else if (mirando !== null) { mirando = null; acoes(); } else $('vida').hidden = true; });
}
function pula() { if (!mestre() || !correndo) return; X.pular(true); N.todos({ t: 'pula' }); }
function troca(id, d) { const c = C(), l = c.lista, i = l.findIndex((p) => p.id === id), j = i + d; if (i < 0 || j < 0 || j >= l.length) return; const q = atual(); [l[i], l[j]] = [l[j], l[i]]; if (q) c.vez = l.indexOf(q); mudou(); S.clique(); }
export function quadro(dt) { if (!X || !modo && !correndo && !fagulhas.length) { if (fx && fx.dataset.sujo) { c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, fx.width, fx.height); fx.dataset.sujo = ''; } return; } fx.dataset.sujo = 1; if (fx.width !== Math.floor(innerWidth * dpr)) mede(); desenha(dt); }
export const estado = () => ({ modo, correndo, entrada });
