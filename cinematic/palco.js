// O palco: cobre a tela da call, escreve os textos e toca a cena do começo ao fim. Mestre e jogadores usam o mesmo.
import { Motor } from './motor.js';
import { CENAS, LETRAS, MUSICAS } from './cenas.js';
import * as Som from './som.js';
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- letras ----------
const ARQ = { marcellus: 'marcellus', jost: 'jost', oswald: 'oswald', caveat: 'caveat', elite: 'special-elite' }, familia = (k) => `QC ${LETRAS[k][1]}`, letras = new Map();
const fonte = (nome, arq, peso) => { if (!letras.has(nome)) { const f = new FontFace(nome, `url("${new URL(`letras/${arq}.woff2`, import.meta.url)}")`, { weight: String(peso) }); const p = f.load().then(() => document.fonts.add(f)); p.catch(() => letras.delete(nome)); letras.set(nome, p); } return letras.get(nome); };
export const letra = (k) => fonte(familia(k), ARQ[k], LETRAS[k][2]).catch(() => {});
export const todasLetras = () => Promise.all(Object.keys(ARQ).map(letra));
const numeros = () => fonte('QC Inter', 'inter-600', 600).catch(() => {});

// ---------- o que chega pela internet só entra se tiver cara de cena ----------
export function limpar(d) {
  if (!d || typeof d !== 'object' || !Object.hasOwn(CENAS, d.cena)) return null; const s = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), v = (x) => (typeof x === 'number' && isFinite(x) ? Math.max(0, Math.min(100, x)) : 85);
  return { cena: d.cena, campanha: s(d.campanha, 60), ep: s(d.ep, 12), titulo: s(d.titulo, 70), frase: s(d.frase, 110), cor: /^#[0-9a-f]{6}$/i.test(d.cor) ? d.cor.toLowerCase() : '#ffffff', letra: Object.hasOwn(LETRAS, d.letra) ? d.letra : 'marcellus', musica: d.musica === 'minha' || MUSICAS.some((m) => m[0] === d.musica) ? d.musica : 'sombria', minhaId: d.minhaId >>> 0, volMus: v(d.volMus), volEf: v(d.volEf) };
}
export function corLuz(cor) { if (cor === '#ffffff') return [1, .985, .965]; const L = [1, 3, 5].map((i) => (parseInt(cor.slice(i, i + 2), 16) / 255) ** 2.2), m = .30 * L[0] + .59 * L[1] + .11 * L[2], k = Math.max(1, Math.min(1.9, .62 / Math.max(.05, m))); return L.map((x) => Math.max(.012, x) * k); }

// escreve o texto numa imagem: título no meio (até 3 linhas, diminui até caber) e as linhas menores embaixo
export function escrever(M, d) {
  const { titulo, linhas, menor } = CENAS[d.cena].textos(d), [, nomeF, peso, maius, esp] = LETRAS[d.letra], fam = familia(d.letra), W = M.larg, H = Math.round(W * 9 / 16), mao = nomeF === 'Caveat';
  const tela = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.textBaseline = 'alphabetic'; return [c, x]; };
  const f = (px) => `${peso} ${px}px "${fam}", serif`, larg = (x, s, e) => x.measureText(s).width + e * Math.max(0, [...s].length - 1);
  const linha = (x, s, y, e) => { const X = (W - larg(x, s, e)) / 2; let ant = ''; for (const c of s) { x.fillText(c, X + x.measureText(ant + c).width - x.measureText(c).width + e * [...ant].length, y); ant += c; } };
  const quebra = (x, s, max, e, n) => { const o = ['']; for (const p of s.split(/\s+/)) { const j = o.at(-1) ? `${o.at(-1)} ${p}` : p; if (larg(x, j, e) <= max || !o.at(-1)) o[o.length - 1] = j; else o.push(p); } return o.length <= n && o.every((l) => larg(x, l, e) <= max) ? o : null; };
  const equilibra = (x, s, max, e, n) => { let o = quebra(x, s, max, e, n); if (o && o.length > 1) for (let m = max * .95; m > max * .4; m -= max * .03) { const q = quebra(x, s, m, e, o.length); if (!q) break; o = q; } return o; };
  const g = maius ? 1 : mao ? 1.45 : .95, s = (maius ? titulo.toLocaleUpperCase('pt-BR') : titulo).trim(); let [c, x] = tela(), px = W * (menor ? .046 : .082) * g, ls = null;
  for (let i = 0; i < 40 && s; i++, px *= .94) { x.font = f(px); ls = equilibra(x, s, W * .84, px * esp, px > W * .05 * g && s.length > 14 ? 2 : i > 14 ? 3 : 1); if (ls) break; }
  const alt = px * 1.12, n = ls ? ls.length : 0, base = H * (menor ? .5 : .49) - (n - 1) * alt / 2 + px * .35; x.font = f(px); (ls || []).forEach((l, i) => linha(x, l, base + i * alt, px * esp)); M.imagem('titulo', c);
  [c, x] = tela(); const p2 = W * .0205 * (mao ? 1.5 : 1), es = maius ? .16 : .02; let y = base + Math.max(0, n - 1) * alt + W * (menor ? .052 : .056);
  for (const [i, l] of linhas.entries()) { if (!l) continue; const e = menor ? (maius ? .03 : 0) : es, u = maius && !menor ? l.toLocaleUpperCase('pt-BR') : l, q = p2 * (menor ? 1.14 : i ? 1 : .86); x.font = f(q); x.globalAlpha = !menor && !i && linhas[1] ? .72 : 1; for (const k of equilibra(x, u, W * .66, q * e, 4) || [u]) { linha(x, k, y, q * e); y += q * 1.5; } y += q * .25; } M.imagem('linhas', c);
  return [titulo, ...linhas].filter(Boolean).join('. ');
}

// PC sem aceleração de vídeo: só as letras acendendo no preto, no mesmo tempo
class Simples {
  constructor(tela) { this.tela = tela; this.x = tela.getContext('2d'); this.im = {}; this.medir(); }
  imagem(n, c) { this.im[n] = c; }
  medir() { const w = Math.max(480, Math.min(1280, this.tela.clientWidth)); if (w === this.larg) return false; this.larg = w; this.tela.width = w; this.tela.height = Math.round(w * 9 / 16); return true; }
  quadro(t, d) { const x = this.x; x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.fillStyle = '#000'; x.fillRect(0, 0, this.tela.width, this.tela.height); x.globalCompositeOperation = 'lighter'; for (const k of d.textos || []) { x.globalAlpha = Math.max(0, Math.min(1, k.brilho)); if (this.im[k.tx]) x.drawImage(this.im[k.tx], 0, 0); } }
}
export function novoMotor(tela) { try { return new Motor(tela); } catch (e) { console.warn('QSMP: cena sem aceleração de vídeo', e); const t = tela.cloneNode(); tela.replaceWith(t); const m = new Simples(t); return m; } }
export function parado(M, d) { M.medir(); escrever(M, d); const c = CENAS[d.cena]; M.quadro(c.capa, { ...c.quadro(c.capa, calmo), cor: corLuz(d.cor) }); }

// ---------- cobrir a tela e tocar ----------
let P = null, atual = null;
function montar() {
  if (P) return P; const cx = document.createElement('div'); cx.id = 'qsmp-cinematic'; cx.setAttribute('role', 'dialog'); cx.setAttribute('aria-label', 'Cinematic');
  cx.innerHTML = '<style>#qsmp-cinematic{position:fixed;inset:0;z-index:95;overflow:hidden;visibility:hidden;pointer-events:none;color:#ededed}#qsmp-cinematic.no-ar{visibility:visible;pointer-events:auto}#qsmp-cinematic>div{position:absolute;left:0;right:0}#qsmp-cinematic .cn-fundo{inset:0;background:#000;opacity:0}#qsmp-cinematic .cn-gelo{inset:0}#qsmp-cinematic canvas{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(100vw,177.78vh);aspect-ratio:16/9;opacity:0}#qsmp-cinematic .cn-f{height:calc((100vh - min(100vh,56.25vw))/2 + min(100vh,56.25vw)*.116);background:#000}#qsmp-cinematic .cn-c{top:0;transform:translateY(-101%)}#qsmp-cinematic .cn-b{bottom:0;transform:translateY(101%)}#qsmp-cinematic button{position:absolute;right:24px;bottom:22px;min-height:44px;padding:0 18px;border-radius:999px;border:1px solid #4a4a4a;background:rgba(10,10,10,.72);color:#ededed;font:500 14px Inter,system-ui,sans-serif;cursor:pointer;transition:opacity .4s}#qsmp-cinematic.quieto{cursor:none}#qsmp-cinematic.quieto button:not(:focus-visible){opacity:0}</style><div class="cn-gelo"></div><div class="cn-fundo"></div><canvas aria-hidden="true"></canvas><div class="cn-f cn-c"></div><div class="cn-f cn-b"></div><button type="button"></button>';
  document.body.append(cx); const q = (s) => cx.querySelector(s); P = { cx, gelo: q('.cn-gelo'), fundo: q('.cn-fundo'), c: q('.cn-c'), b: q('.cn-b'), bt: q('button') }; P.M = novoMotor(q('canvas')); P.tela = P.M.tela;
  let r = 0; cx.addEventListener('pointermove', () => { cx.classList.remove('quieto'); clearTimeout(r); r = setTimeout(() => cx.classList.add('quieto'), 1800); }); P.bt.onclick = () => atual && atual.pular && atual.pular(); P.tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); P.perdeu = true; }); return P;
}
export async function preparar(d) { await Promise.all([numeros(), letra(d.letra), Som.preparar(d.cena, d)]); if (P && P.perdeu && !atual) { P.cx.remove(); P = null; } montar(); }
export const noAr = () => !!atual;
/* op: { saida() -> { surdo, geral, saida }, vivo() -> false encerra, pular(), rotulo, antes(), depois() } */
export async function tocar(d, op, chegou = performance.now()) {
  parar(0); const eu = atual = { ...op }; await preparar(d); if (atual !== eu) return; const atraso = performance.now() - chegou, c = CENAS[d.cena], ini = performance.now() - (atraso > 1500 ? atraso : 0), agora = () => (performance.now() - ini) / 1000; if (agora() > c.dur - 3) { atual = null; return; }
  const { cx, M, tela } = P; (document.fullscreenElement && !/^(VIDEO|IFRAME|CANVAS)$/.test(document.fullscreenElement.tagName) ? document.fullscreenElement : document.body).append(cx); cx.getAnimations().forEach((a) => a.cancel());
  M.max = 1920; M.medir(); cx.setAttribute('aria-label', escrever(M, d)); P.bt.hidden = !op.pular; P.bt.style.display = op.pular ? '' : 'none'; P.bt.textContent = op.rotulo || 'Pular'; cx.classList.add('no-ar', 'quieto'); const cor = corLuz(d.cor); let ant = 0, lento = 0, qd = 0; if (op.antes) op.antes(d.cena);
  Som.volume(op.saida()); Som.tocar(d.cena, d, c.volume, c.dur, agora).catch((e) => console.error(e)).then(() => { if (atual !== eu) Som.parar(.1); });
  eu.fim = (s) => { if (atual !== eu) return; atual = null; cancelAnimationFrame(eu.raf); clearInterval(eu.tic); Som.parar(s); cx.style.pointerEvents = 'none'; const some = () => { if (atual) return; cx.classList.remove('no-ar'); }; cx.style.pointerEvents = ''; if (s && !document.hidden) cx.animate([{ opacity: 1 }, { opacity: 0 }], s * 1000).onfinish = some; else some(); if (eu.depois) eu.depois(); };
  const quadro = () => { if (atual !== eu) return; const t = Math.min(c.dur, agora()); if (M.medir()) escrever(M, d);
    // PC mais fraco: se os primeiros quadros demoram, desenha menor
    const p = performance.now(); if (ant && t < 3.2 && ++qd > 6 && p - ant > 30 && ++lento === 14 && M.max > 960) { M.max = 960; lento = 0; } ant = p;
    const k = c.call(t), f = c.faixas(t); P.fundo.style.opacity = k.some; tela.style.opacity = k.some; if (k.some > 0) M.quadro(t, { ...c.quadro(t, calmo), cor });
    const g = k.cinza && k.some < 1 ? `grayscale(${k.cinza}) brightness(${1 - .62 * k.escuro}) blur(${3 * k.escuro}px)` : 'none'; P.gelo.style.backdropFilter = g; P.gelo.style.webkitBackdropFilter = g; P.c.style.transform = `translateY(${-101 * (1 - f)}%)`; P.b.style.transform = `translateY(${101 * (1 - f)}%)`; eu.t = t; };
  const passa = () => { if (atual !== eu) return; if (!eu.vivo()) eu.fim(.4); else if (agora() >= c.dur) eu.fim(.9); else Som.volume(op.saida()); }; // o relógio também anda com a aba escondida
  const laco = () => { quadro(); if (atual === eu) eu.raf = requestAnimationFrame(laco); }; eu.tic = setInterval(passa, 100); laco();
}
export function parar(s = .55) { if (atual) { if (atual.fim) atual.fim(s); else atual = null; } }
addEventListener('keydown', (e) => { if (e.key === 'Escape' && atual && atual.pular && atual.fim) { e.preventDefault(); e.stopPropagation(); atual.pular(); } }, true);
export const estado = () => ({ noAr: !!atual, t: atual ? atual.t : null, motor: P && P.M.constructor.name, larg: P && P.M.larg, som: Som.medir() });
