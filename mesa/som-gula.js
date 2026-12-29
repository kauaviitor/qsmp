// Os sons de quem está na forma pura do Oráculo da Gula: o rugido antes do golpe, a mordida, o crítico, o erro e o fim. Tudo é feito na hora, sem arquivo.
import * as S from './som.js';
let curva = null; const sorte = (a, b) => a + Math.random() * (b - a), daqui = (ms, f) => setTimeout(f, ms);
function base() { // saída com um pouco de eco, presa ao volume de efeitos
  const c = S.cru(); if (!c || c.ac.state !== 'running') return null; if (!curva) { curva = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 256 - 1; curva[i] = Math.tanh(x * 3.2); } } return c; }
function saida(c, v, dur, sobe = .04) { const g = c.ac.createGain(), a = c.ac.currentTime; g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(v, a + sobe); g.gain.setValueAtTime(v, a + dur * .55); g.gain.exponentialRampToValueAtTime(.0001, a + dur); g.connect(c.efe); if (c.eco) g.connect(c.eco); return g; }
function garganta(f0, f1, dur, v, { aspero = 27, boca = 1, sobe = .06 } = {}) { // voz de bicho: duas serras rasgadas, tremendo, passando pela boca
  const c = base(); if (!c) return; const { ac } = c, a = ac.currentTime, fim = saida(c, v, dur, sobe), w = ac.createWaveShaper(), tr = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), k = sorte(.93, 1.07); w.curve = curva; tr.gain.value = .55; lfo.type = 'sawtooth'; lfo.frequency.setValueAtTime(aspero * k, a); lfo.frequency.linearRampToValueAtTime(aspero * .55, a + dur); lg.gain.value = .45; lfo.connect(lg); lg.connect(tr.gain); w.connect(tr); lfo.start(); lfo.stop(a + dur);
  for (const d of [1, 1.017, .503]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * k * d, a); o.frequency.exponentialRampToValueAtTime(f1 * k * d, a + dur); o.connect(w); o.start(); o.stop(a + dur); }
  for (const [f, q, g] of [[380, 3, 1], [860, 5, .7], [2100, 6, .28]]) { const b = ac.createBiquadFilter(), n = ac.createGain(); b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f * boca * .7, a); b.frequency.linearRampToValueAtTime(f * boca * 1.15, a + dur * .35); b.frequency.linearRampToValueAtTime(f * boca * .6, a + dur); n.gain.value = g * 1.6; tr.connect(b); b.connect(n); n.connect(fim); }
}
function sopro(f0, f1, dur, v, q = 1, tipo = 'bandpass', forma = (t) => Math.sin(Math.PI * t)) {
  const c = base(); if (!c) return; const { ac } = c, n = Math.max(1, ac.sampleRate * dur | 0), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), a = ac.currentTime; for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * forma(i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, a); f.frequency.exponentialRampToValueAtTime(f1, a + dur); g.gain.value = v; s.connect(f); f.connect(g); g.connect(c.efe); if (c.eco) g.connect(c.eco); s.start(); }
function baque(f0, f1, dur, v, tipo = 'sine') { const c = base(); if (!c) return; const o = c.ac.createOscillator(), a = c.ac.currentTime, g = c.ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f1, a + dur); g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + dur); o.connect(g); g.connect(c.efe); o.start(); o.stop(a + dur); }
const seco = (t) => (1 - t) ** 3, dentes = (v = 1) => { sopro(3400, 1500, .035, .9 * v, 3, 'bandpass', seco); baque(310, 120, .06, .4 * v, 'triangle'); }, ossos = (n, v) => { for (let i = 0; i < n; i++) daqui(30 + i * sorte(24, 52), () => sopro(sorte(1200, 3000), sorte(400, 900), .04, v * sorte(.4, 1), 2.4, 'bandpass', seco)); };
const molhado = (dur, v) => sopro(620, 110, dur, v, 1.4, 'lowpass', (t) => (1 - t) * (.35 + .65 * Math.abs(Math.sin(t * 46 + Math.sin(t * 17) * 3))));
// antes do golpe. jeito: corpo, tiro ou manobra
export function bote(jeito) {
  if (jeito === 'tiro') { sopro(300, 2600, .55, .5, 2.2, 'bandpass', (t) => t ** 2); garganta(92, 70, .8, .22, { boca: 1.3 }); [120, 260, 380].forEach((t) => daqui(t, () => dentes(.35))); }
  else if (jeito === 'manobra') { garganta(74, 58, 1.1, .34, { aspero: 19, boca: .8 }); sopro(240, 500, .9, .3, 1, 'lowpass'); }
  else { sopro(500, 1700, .38, .4, 1.6, 'bandpass', (t) => t ** 1.6); daqui(260, () => garganta(118, 62, 1.15, .42)); }
}
// o golpe chegou. tipo: Corte, Perfuração, Impacto, Balístico…
export function mordida(tipo, critico) {
  dentes(1); daqui(55, () => dentes(.8)); baque(96, 32, .4, .9); molhado(.5, .8); ossos(critico ? 13 : 6, critico ? .8 : .5);
  if (tipo === 'Corte') sopro(5200, 1400, .22, .5, 2.4, 'bandpass', seco); else if (tipo === 'Impacto') baque(64, 24, .8, .9); else if (tipo === 'Balístico' || tipo === 'Perfuração') { sopro(6200, 700, .3, .45, 5, 'bandpass', seco); daqui(110, () => baque(880, 90, .28, .2, 'sawtooth')); }
  if (critico) { daqui(130, () => garganta(168, 48, 2.1, .6, { aspero: 33, boca: 1.25 })); daqui(160, () => baque(52, 22, 1.8, 1)); daqui(620, () => { molhado(.7, .6); dentes(.7); }); } else daqui(180, () => garganta(88, 56, .7, .22, { aspero: 22 }));
}
export function errou() { sopro(500, 3200, .3, .5, 1.2); daqui(230, () => { dentes(1); daqui(70, () => dentes(.5)); }); daqui(420, () => garganta(82, 52, .75, .24, { aspero: 16, boca: .75 })); }
export function segurou() { dentes(.9); baque(420, 180, .3, .35, 'square'); sopro(4200, 2400, .16, .4, 7, 'bandpass', seco); daqui(160, () => garganta(96, 66, .6, .26)); }
export function abre() { sopro(160, 2400, 1.1, .5, 1.4, 'bandpass', (t) => t ** 2); daqui(900, () => { baque(58, 24, 2.4, 1); garganta(142, 46, 2.3, .6, { aspero: 31, boca: 1.15 }); }); daqui(1500, () => ossos(8, .4)); }
// o fim: o grito desce, as pálpebras batem, e sobra só o coração
export function fim() { garganta(210, 120, .95, .4, { aspero: 38, boca: 1.5, sobe: .3 }); sopro(900, 4200, .95, .3, 3, 'bandpass', (t) => t ** 2); daqui(950, () => { dentes(1); baque(70, 20, 2.6, 1); sopro(2600, 90, 1.7, .5, .8, 'lowpass', seco); garganta(130, 30, 1.6, .4, { aspero: 24, boca: .7 }); }); daqui(1250, () => ossos(16, .55)); [2500, 3500, 4650].forEach((t, i) => daqui(t, () => S.coracao(1 - i * .28))); }
