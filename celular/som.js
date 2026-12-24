// Os sons do aparelho são feitos na hora e saem no mesmo volume e na mesma caixa de som da sessão.
import { P } from './dados.js';
let c = null, geral = null; export const Som = { liga: true, vol: 1 };
const liga = () => { if (!c) { c = new AudioContext(); geral = c.createGain(); geral.connect(c.destination); } if (c.state !== 'running') c.resume(); acerta(); return c; };
const sai = () => { const x = P.saida() || {}; return { v: (x.surdo ? 0 : x.geral ?? 1) * Som.vol, id: x.saida && x.saida !== 'default' ? x.saida : '' }; };
export const nivel = () => Math.max(0, Math.min(1, sai().v));
function acerta() { const x = sai(); geral.gain.value = x.v; if (c.setSinkId && c.sinkId !== x.id) c.setSinkId(x.id).catch(() => {}); }
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { try { liga(); } catch (x) {} }, { capture: true });
const pode = () => { if (!Som.liga || !c || c.state !== 'running') return false; acerta(); return true; };
function nota(f, t, d, v = .12, tipo = 'sine', f2) { const o = c.createOscillator(), g = c.createGain(), a = c.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g).connect(geral); o.start(a); o.stop(a + d + .05); }
function ruido(t, d, v, f, q = 1) { const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), a = c.currentTime + t; s.buffer = b; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + d); s.connect(k).connect(g).connect(geral); s.start(a); }
const vibra = (t = 0, d = .32) => { nota(148, t, d, .1, 'triangle'); nota(74, t, d, .14, 'sawtooth'); };
// quem abriu o site já clicou nele, então o som costuma estar liberado desde o começo
try { liga(); } catch (e) {}
// os avisos que dá para escolher nos ajustes
export const AVISOS = { nota: ['Nota', () => { nota(880, 0, .16); nota(1320, .09, .3); }], gota: ['Gota', () => { nota(520, 0, .13, .16, 'sine', 1240); nota(700, .12, .16, .1, 'sine', 1500); }], sino: ['Sino', () => { [1046, 2093, 3140].forEach((f, i) => nota(f, 0, 1.1 - i * .25, .11 / (i + 1))); }], vidro: ['Vidro', () => { nota(1760, 0, .3, .08, 'triangle'); nota(2349, .07, .4, .07, 'triangle'); nota(2794, .14, .5, .05, 'triangle'); }], radio: ['Rádio', () => { ruido(0, .12, .2, 1800, 2); nota(990, .1, .07, .07, 'square'); ruido(.18, .14, .13, 1300, 2); }], grave: ['Grave', () => { nota(196, 0, .5, .2, 'triangle'); nota(147, .14, .8, .2, 'triangle'); }] };
// os toques de ligação: cada um é uma volta que se repete
export const TOQUES = { classico: ['Clássico', () => [659, 784, 988, 784].forEach((x, i) => nota(x, i * .16, .3, .09, 'triangle'))], marimba: ['Marimba', () => [523, 784, 659, 1046, 784, 659, 523].forEach((x, i) => { nota(x, i * .15, .28, .13); nota(x * 4, i * .15, .07, .03); })], caixinha: ['Caixinha de música', () => [1318, 1175, 1046, 988, 1046, 1318, 1568].forEach((x, i) => nota(x, i * .2, .9, .07))], pulso: ['Pulso', () => [0, .22, .9, 1.12].forEach((t) => { nota(440, t, .16, .08, 'square'); nota(660, t, .16, .05, 'square'); })], disco: ['Telefone antigo', () => { for (let i = 0; i < 22; i++) nota(i % 2 ? 1400 : 1120, i * .045, .07, .07, 'triangle'); }], sinistro: ['Sinistro', () => { nota(196, 0, .9, .1, 'triangle', 185); nota(207, .1, .9, .08, 'triangle'); }] };
const F = {
  vibra() { vibra(0); vibra(.42); }, manda() { nota(420, 0, .12, .09, 'sine', 900); }, recebe() { nota(700, 0, .1, .07, 'sine', 520); }, tecla() { ruido(0, .03, .05, 2600); }, trava() { ruido(0, .05, .16, 1900, 3); ruido(.05, .04, .1, 900, 3); },
  ordem() { nota(55, 0, 2.4, .3, 'sine', 41); nota(110, .02, 1.6, .1, 'sawtooth', 82); ruido(0, .5, .22, 420, .7); for (let i = 0; i < 9; i++) nota(1800 + (i % 3) * 420, .7 + i * .11, .045, .025, 'square'); }, confirma() { nota(330, 0, .5, .12); nota(495, .1, .7, .1); },
  destranca() { ruido(0, .03, .12, 2600, 3); nota(1200, .02, .05, .03); }, carga() { nota(392, 0, .25, .1); nota(587, .12, .5, .1); }, bolha() { nota(600, 0, .08, .06, 'sine', 980); }, foto() { ruido(0, .04, .3, 3000, 1); ruido(.07, .05, .25, 2000, 1); }, fraca() { nota(440, 0, .2, .1); nota(330, .16, .4, .1); },
  glitch() { for (let i = 0; i < 12; i++) ruido(Math.random() * 1.3, .03 + Math.random() * .12, .22, 300 + Math.random() * 5200, 2); nota(61, 0, 1.4, .24, 'sawtooth', 38); }, trinca() { ruido(0, .06, .6, 3800, .8); ruido(.03, .25, .22, 6200, .9); ruido(.12, .18, .1, 7400, 2); }, morre() { nota(620, 0, .9, .1, 'sine', 90); },
};
export function toca(n) { try { if (pode()) F[n](); } catch (e) {} }
let tq = 0, onde = null;
export function avisa(qual) { try { if (pode()) (AVISOS[qual] || AVISOS.nota)[1](); } catch (e) {} }
export function toque(qual, vibrar = true, mudo) { clearInterval(tq); tq = 0; if (!qual) return; const f = () => { if (!pode()) return; if (!mudo) (TOQUES[qual] || TOQUES.classico)[1](); if (vibrar) vibra(.1, .7); }; f(); tq = setInterval(f, 2300); }
export function provaToque(qual) { try { if (pode()) TOQUES[qual][1](); } catch (e) {} }
// um ambiente de cada vez
export function ambiente(nome, v = .6, volta = true) { if (onde) { onde.pause(); onde = null; } if (!nome || !Som.liga) return null; const a = new Audio(nome.includes(':') ? nome : `../trilhas/sons/${nome}.m4a`), x = sai(); a.loop = volta; a.volume = v * x.v; if (x.id && a.setSinkId) a.setSinkId(x.id).catch(() => {}); a.play().catch(() => {}); return (onde = a); }
