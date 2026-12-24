// Os sons do aparelho são feitos na hora e saem no mesmo volume e na mesma caixa de som da sessão.
import { P } from './dados.js';
let c = null, geral = null; export const Som = { liga: true };
const liga = () => { if (!c) { c = new AudioContext(); geral = c.createGain(); geral.connect(c.destination); } if (c.state !== 'running') c.resume(); acerta(); return c; };
const sai = () => { const x = P.saida() || {}; return { v: x.surdo ? 0 : x.geral ?? 1, id: x.saida && x.saida !== 'default' ? x.saida : '' }; };
function acerta() { const x = sai(); geral.gain.value = x.v; if (c.setSinkId && c.sinkId !== x.id) c.setSinkId(x.id).catch(() => {}); }
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { try { liga(); } catch (x) {} }, { capture: true });
const pode = () => { if (!Som.liga || !c || c.state !== 'running') return false; acerta(); return true; };
function nota(f, t, d, v = .12, tipo = 'sine', f2) { const o = c.createOscillator(), g = c.createGain(), a = c.currentTime + t; o.type = tipo; o.frequency.setValueAtTime(f, a); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a + d); g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + .008); g.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(g).connect(geral); o.start(a); o.stop(a + d + .05); }
function ruido(t, d, v, f, q = 1) { const n = c.sampleRate * d | 0, b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), k = c.createBiquadFilter(), g = c.createGain(), a = c.currentTime + t; s.buffer = b; k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + d); s.connect(k).connect(g).connect(geral); s.start(a); }
const vibra = (t = 0, d = .32) => { nota(148, t, d, .1, 'triangle'); nota(74, t, d, .14, 'sawtooth'); };
// quem abriu o site já clicou nele, então o som costuma estar liberado desde o começo
try { liga(); } catch (e) {}
const F = {
  zap() { nota(880, 0, .16); nota(1320, .09, .3); },
  vibra() { vibra(0); vibra(.42); }, manda() { nota(420, 0, .12, .09, 'sine', 900); }, recebe() { nota(700, 0, .1, .07, 'sine', 520); }, tecla() { ruido(0, .03, .05, 2600); }, trava() { ruido(0, .05, .16, 1900, 3); ruido(.05, .04, .1, 900, 3); },
  ordem() { nota(55, 0, 2.4, .3, 'sine', 41); nota(110, .02, 1.6, .1, 'sawtooth', 82); ruido(0, .5, .22, 420, .7); for (let i = 0; i < 9; i++) nota(1800 + (i % 3) * 420, .7 + i * .11, .045, .025, 'square'); }, confirma() { nota(330, 0, .5, .12); nota(495, .1, .7, .1); },
  glitch() { for (let i = 0; i < 12; i++) ruido(Math.random() * 1.3, .03 + Math.random() * .12, .22, 300 + Math.random() * 5200, 2); nota(61, 0, 1.4, .24, 'sawtooth', 38); }, trinca() { ruido(0, .06, .6, 3800, .8); ruido(.03, .25, .22, 6200, .9); ruido(.12, .18, .1, 7400, 2); }, morre() { nota(620, 0, .9, .1, 'sine', 90); },
};
export function toca(n) { try { if (pode()) F[n](); } catch (e) {} }
let tq = 0, onde = null;
export function toque(sim, estranho) { clearInterval(tq); tq = 0; if (!sim) return; const f = () => { if (!pode()) return; if (estranho) { nota(196, 0, .9, .1, 'triangle', 185); nota(207, .1, .9, .08, 'triangle'); } else [659, 784, 988, 784].forEach((x, i) => nota(x, i * .16, .3, .09, 'triangle')); vibra(.1, .7); }; f(); tq = setInterval(f, 2100); }
// um ambiente de cada vez
export function ambiente(nome, v = .6, volta = true) { if (onde) { onde.pause(); onde = null; } if (!nome || !Som.liga) return null; const a = new Audio(nome.includes(':') ? nome : `../trilhas/sons/${nome}.m4a`), x = sai(); a.loop = volta; a.volume = v * x.v; if (x.id && a.setSinkId) a.setSinkId(x.id).catch(() => {}); a.play().catch(() => {}); return (onde = a); }
