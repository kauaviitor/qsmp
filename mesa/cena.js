// A cena da rodada: o que cada jogador já descobriu das criaturas, as barras de vida no mapa, a carta que vira, o corte do dado crítico e a abertura do duelo.
// As regras e a ordem dos turnos ficam em modos.js. Aqui não se decide nada da luta, só o que se mostra.
import * as R from './regras.js';
const $ = (i) => document.getElementById(i); let X = null;
export const liga = (ctx) => { X = ctx; $('revela').onclick = (e) => { if (!e.target.closest('[data-fica]')) proximaCarta(); }; };
const refaz = (c) => { c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; };

// ---------- o que a criatura sabe fazer, golpe por golpe. k é o nome interno, que nunca vai para quem ainda não conhece
const bon = (b) => (b ? ` ${b > 0 ? '+' : '−'} ${Math.abs(b)}` : ''), dadosDe = (t) => `${t.n}d20${bon(t.bonus)}${t.n > 1 ? `, vale o ${t.modo === 'menor' ? 'pior' : 'maior'}` : ''}`;
const ACAO = { P: 'Ação padrão', C: 'Ação completa', M: 'Movimento', R: 'Reação', L: 'Ação livre', '': 'Sempre ativa' };
export const chaveGolpe = (at) => `a:${at.nome}:${at.per}`, chaveHab = (h) => `h:${h.n}`, bichoDe = (p) => (String(p.nv || '').startsWith('c:') ? p.nv : `n:${p.nome}`);
export const golpe = (p, at) => { const t = R.teste({ ...p, cond: {} }, at.per, 0, at), dano = `${at.dano} de ${at.tipo}`, de = at.crit[0] < 20 ? `${at.crit[0]} a 20` : '20'; return { k: chaveGolpe(at), n: at.nome, acao: at.vezes > 1 ? `Ação padrão, ${at.vezes} ataques` : 'Ação padrão', onde: at.per === 'Luta' ? 'corpo a corpo' : `até ${at.alc} m`, dano, rola: dadosDe(t), sim: ['Se acerta', `${dano}. Com ${de} no dado, é crítico ×${at.crit[1]}.`], nao: ['Se erra', 'não acontece nada'] }; };
export const poder = (h) => { const r = h.r, con = (r?.cond || []).map((k) => R.COND[k]?.nome.toLowerCase()).filter(Boolean).join(' e '), dano = r?.d ? `${r.d}${r.tipo ? ` de ${r.tipo}` : ''}` : '', cheio = [dano, con && `fica ${con}`].filter(Boolean).join(' e '); return { k: chaveHab(h), n: h.n, acao: ACAO[h.a] || ACAO[''], onde: '', dano, rola: r?.per ? `${r.per}, DT ${r.dt}` : '', texto: h.t || '', ...(r?.per ? { sim: ['Se você passa', r.metade && dano ? 'metade do dano' : 'não acontece nada'], nao: ['Se você falha', cheio || 'sofre o efeito'] } : cheio ? { nao: ['Quem é atingido', cheio] } : {}) }; };
const curto = (s, n = 200) => String(s ?? '').slice(0, n), par = (l) => (Array.isArray(l) && l.length === 2 ? l.map((s) => curto(s, 160)) : undefined);
export const golpeBom = (g) => (g && typeof g === 'object' && g.n ? { n: curto(g.n, 60), acao: curto(g.acao, 60), onde: curto(g.onde, 40), dano: curto(g.dano, 60), rola: curto(g.rola, 60), texto: curto(g.texto, 400), sim: par(g.sim), nao: par(g.nao) } : { oculto: 1 }); // o jogador confere o que chega
const linhas = (g) => { const T = X.texto, l = (a, b) => (b ? `<div><dt>${a}</dt><dd>${T(b)}</dd></div>` : ''); return `<dl>${l('Dano', g.dano)}${l(g.sim?.[0] === 'Se acerta' ? 'Acerto' : 'Teste', g.rola)}${g.sim ? l(T(g.sim[0]), g.sim[1]) : ''}${g.nao ? l(T(g.nao[0]), g.nao[1]) : ''}</dl>`; };
// a lista na ficha da criatura. quem: (só o mestre) nomes de quem já conhece cada um
export function lista(gs, quem) { const T = X.texto, n = gs.filter((g) => !g.oculto).length; if (!gs.length) return ''; return `<div class="gps"><p><b>Habilidades</b><span>${quem ? '' : n === gs.length ? 'você conhece todas' : `você conhece ${n} de ${gs.length}`}</span></p>${gs.map((g, i) => (g.oculto ? '<div class="gp oc"><b>???</b><small>ainda desconhecida</small></div>' : `<details class="gp"><summary><b>${T(g.n)}</b><small>${T([g.acao, g.onde].filter(Boolean).join(', '))}</small></summary>${g.texto ? `<p>${T(g.texto)}</p>` : ''}${linhas(g)}${quem ? `<p class="qm">${quem[i].length ? `Já conhece: ${T(quem[i].join(', '))}` : 'Ninguém conhece ainda'}</p><button data-ens="${i}">Revelar para todos</button>` : ''}</details>`)).join('')}</div>`; }

// ---------- a carta que vira para quem foi atacado. Uma de cada vez, e some sozinha
const fila = []; let cartaT = 0;
export function carta(d) { fila.push(d); if ($('revela').hidden) proximaCarta(); }
export const semCartas = () => { fila.length = 0; clearTimeout(cartaT); $('revela').hidden = true; };
function proximaCarta() {
  const c = $('revela'), d = fila.shift(), T = X.texto; clearTimeout(cartaT); if (!d) { c.hidden = true; return; } const { g, uso } = d;
  c.style.setProperty('--c', d.cor); c.innerHTML = `<div class="vira"><div class="costas"><b>???</b><small>${T(d.nome)}</small></div><div class="frente"><small>Você descobriu um ataque de ${T(d.nome)}</small><h3>${T(g.n)}</h3><p>${T([g.acao, g.onde].filter(Boolean).join(', '))}</p>${g.texto ? `<p class="tx">${T(g.texto)}</p>` : ''}${linhas(g)}${uso ? `<p class="uso">${T(uso)}</p>` : ''}</div></div>`;
  c.hidden = false; refaz(c.firstChild); X.som.folha(); if (!X.calmo) setTimeout(() => { if (!c.hidden) X.som.achou(); }, 620); cartaT = setTimeout(proximaCarta, 11000); }

// ---------- a vida em cima do token. O pedaço perdido fica claro por um instante e depois escorre
const barras = new Map(); export const semBarras = () => barras.clear();
export const escorre = (id) => (barras.get(id)?.f || 0) > .004;
export function barra(c2, id, x, y, w, v, dt, { cor = '#e0483f', txt = '' } = {}) {
  let b = barras.get(id); if (!b) barras.set(id, b = { v, f: v, t: 9 }); if (v < b.v - .001) { b.f = Math.max(b.f, b.v); b.t = 0; } b.v = v; b.t += dt; if (b.t > .55) b.f = Math.max(v, b.f - Math.min(.05, dt) * Math.max(.35, (b.f - v) * 2.4)); if (b.f < v) b.f = v;
  const bate = Math.max(0, 1 - b.t / .4), h = 7, tr = X.calmo ? 0 : Math.sin(b.t * 60) * bate * 4, L = x - w / 2 + tr, Y = y - bate * 2, fraco = v > 0 && v <= .25 && !X.calmo ? .65 + .35 * Math.sin(performance.now() / 170) : 1;
  c2.fillStyle = 'rgba(5,3,3,.8)'; c2.beginPath(); c2.roundRect(L - 2, Y - 2, w + 4, h + 4, 4); c2.fill();
  if (b.f > v) { c2.fillStyle = `rgba(255,${b.t < .2 ? 255 : 226},${b.t < .2 ? 255 : 170},.95)`; c2.fillRect(L + w * v, Y, w * (b.f - v), h); }
  c2.globalAlpha = fraco; c2.fillStyle = cor; c2.fillRect(L, Y, w * v, h); c2.fillStyle = 'rgba(255,255,255,.22)'; c2.fillRect(L, Y, w * v, 2); c2.globalAlpha = 1; c2.fillStyle = 'rgba(5,3,3,.55)'; for (let i = 1; i < 4; i++) c2.fillRect(L + w * i / 4 - .5, Y, 1, h);
  if (txt) { c2.font = '700 12px system-ui,sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'bottom'; c2.lineWidth = 3; c2.strokeStyle = 'rgba(0,0,0,.85)'; c2.strokeText(txt, L + w / 2, Y - 3); c2.fillStyle = '#fff'; c2.fillText(txt, L + w / 2, Y - 3); } }

// ---------- o dado crítico: a imagem corta a tela na diagonal, com quem rolou e o que o crítico vale
export async function corte({ nome, cor, img, redonda, valor, vale }) {
  const c = $('critico'), T = X.texto; clearTimeout(corte.t); c.style.setProperty('--c', cor); c.innerHTML = `<div class="faixa"><i>${img ? '<img alt="">' : ''}</i><p><small>${T(nome)}</small><b>CRÍTICO</b><span>${valor ? `<em>${+valor}</em> ` : ''}${T(vale || '')}</span></p></div>`; if (img) { const i = c.querySelector('img'); i.src = img; if (redonda) i.className = 'redonda'; }
  c.hidden = false; refaz(c); const ms = X.calmo ? 900 : 1750; corte.t = setTimeout(() => { c.hidden = true; }, ms); await X.espera(ms - 250); }

// ---------- a abertura do jogador contra jogador, com um lado de frente para o outro
export async function versus(A, B, titulo) {
  const c = $('versus'), T = X.texto, um = (l, k) => `<div class="${k}">${l.slice(0, 4).map((p) => `<figure style="--c:${p.cor}"><i><img alt=""></i><figcaption>${T(p.nome)}</figcaption></figure>`).join('')}</div>`; c.innerHTML = `${um(A, 'ea')}<b>VS</b>${um(B, 'eb')}<p>${T(titulo)}</p>`; [...A.slice(0, 4), ...B.slice(0, 4)].forEach((p, i) => { const g = c.querySelectorAll('img')[i]; g.src = p.img || 'img/masculina.webp'; if (p.redonda) g.className = 'redonda'; });
  c.hidden = false; refaz(c); X.som.golpe(); await X.espera(X.calmo ? 900 : 2300); c.hidden = true; }
export const limpa = () => { semCartas(); semBarras(); $('critico').hidden = $('versus').hidden = true; };
