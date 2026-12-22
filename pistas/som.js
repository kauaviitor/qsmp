// Sons feitos na hora pelo navegador, sem arquivo de áudio.
let ctx, saida, eco, fundo, ligado = true;
const ruido = (s) => { const b = ctx.createBuffer(1, ctx.sampleRate * s, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
let chiado;
export function acordar() {
  if (guarda) return;
  if (ctx) { ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  saida = ctx.createGain(); saida.gain.value = ligado ? 1 : 0;
  const teto = ctx.createDynamicsCompressor(); saida.connect(teto).connect(ctx.destination);
  chiado = ruido(2);
  const imp = ctx.createBuffer(2, ctx.sampleRate * 2.6, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2); }
  eco = ctx.createConvolver(); eco.buffer = imp; const g = ctx.createGain(); g.gain.value = .35; eco.connect(g).connect(saida);
  // sala vazia, bem baixinho
  fundo = ctx.createGain(); fundo.gain.value = 0; fundo.connect(saida);
  for (const f of [41, 41.6, 61.9]) { const o = ctx.createOscillator(), v = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; v.gain.value = .3; o.connect(v).connect(fundo); o.start(); }
  const v = ctx.createBufferSource(), lp = ctx.createBiquadFilter(); v.buffer = chiado; v.loop = true; lp.type = 'lowpass'; lp.frequency.value = 240; v.connect(lp).connect(fundo); v.start();
}
export function alternar() { ligado = !ligado; acordar(); if (saida) saida.gain.setTargetAtTime(ligado ? 1 : 0, ctx.currentTime, .05); return ligado; }
export const ambiente = (v) => ctx && fundo && fundo.gain.setTargetAtTime(v, ctx.currentTime, .8);
function sopro(quando, dura, freq, q, vol, tipo = 'bandpass', molhado = .3) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + quando;
  s.buffer = chiado; f.type = tipo; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dura * .25); g.gain.exponentialRampToValueAtTime(.0001, t + dura);
  s.connect(f).connect(g).connect(saida); const e = ctx.createGain(); e.gain.value = molhado; g.connect(e).connect(eco);
  s.start(t, Math.random() * 1.5, dura + .05); return f;
}
export function papel(forca = 1, dura = .5) {
  if (!ctx) return; let t = 0;
  while (t < dura) { const d = .02 + Math.random() * .07; sopro(t, d, 1800 + Math.random() * 4200, .7, (.05 + Math.random() * .13) * forca, 'bandpass', .12); t += d * (.4 + Math.random() * .9); }
  sopro(0, dura, 2600, .4, .05 * forca, 'bandpass', .1);
}
export function lacre() {
  if (!ctx) return;
  sopro(0, .025, 3200, .8, .9, 'highpass', .5); sopro(.03, .05, 1300, 2, .8); sopro(.075, .03, 4200, 1, .5); sopro(.3, .04, 2300, 3, .16); sopro(.42, .03, 2900, 3, .1);
  batida(.22, 150, .12);
}
export function batida(vol = .5, f = 70, dura = .5) {
  if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + dura); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dura);
  o.connect(g); g.connect(saida); g.connect(eco); o.start(t); o.stop(t + dura + .05);
}
export function clique() { if (ctx) { sopro(0, .015, 2600, 2, .5); sopro(.05, .012, 1700, 3, .3); } }
// a cada volta da foto o susto cresce
export function maldicao(n) {
  if (!ctx) return; const t = ctx.currentTime, d = 1.6 + n * .5, v = [0, .025, .05, .12][n];
  for (const f of [233, 247, 311, 329.6].slice(0, n + 1)) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = n > 2 ? 'sawtooth' : 'sine'; o.frequency.setValueAtTime(f * (n > 2 ? 1.5 : 1), t); o.frequency.linearRampToValueAtTime(f * .94, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + (n > 2 ? .03 : .5)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(saida); g.connect(eco); o.start(t); o.stop(t + d + .1); }
  const f = sopro(0, d, 700, 6, .12 * n, 'bandpass', 1); f.frequency.linearRampToValueAtTime(1900, t + d * .6);
  if (n > 2) batida(.9, 62, 1.1); else batida(.25 * n, 55, .7);
}
let est; export function estatica(v) { if (!ctx) return; if (!est) { est = ctx.createGain(); est.gain.value = 0; const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = chiado; s.loop = true; f.type = 'bandpass'; f.frequency.value = 3400; f.Q.value = .4; s.connect(f).connect(est).connect(saida); s.start(); } est.gain.setTargetAtTime(v, ctx.currentTime, .06); }
export function vibrar() { if (!ctx) return; for (let i = 0; i < 2; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime + i * .5; o.type = 'square'; o.frequency.value = 148; f.type = 'lowpass'; f.frequency.value = 420; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .02); g.gain.setValueAtTime(.16, t + .32); g.gain.linearRampToValueAtTime(0, t + .36); o.connect(f).connect(g).connect(saida); o.start(t); o.stop(t + .4); } }
export function metal(v = .3, f = 1900) { if (!ctx) return; for (const [k, a] of [[1, 1], [2.76, .5], [5.4, .3]]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.value = f * k; g.gain.setValueAtTime(v * a * .3, t); g.gain.exponentialRampToValueAtTime(.0001, t + .5 / k); o.connect(g); g.connect(saida); g.connect(eco); o.start(t); o.stop(t + .6); } sopro(0, .02, 3000, 1, v); }
export function ranger() { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), t = ctx.currentTime; o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 5; o.frequency.setValueAtTime(52, t); for (let i = 1; i < 12; i++) o.frequency.linearRampToValueAtTime(45 + Math.random() * 60, t + i * .11); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.3, t + .2); g.gain.linearRampToValueAtTime(0, t + 1.3); o.connect(f).connect(g); g.connect(saida); g.connect(eco); o.start(t); o.stop(t + 1.4); }
// ---------- som do lugar ----------
let lug, guarda = null; const lacos = {};
// enquanto o editor remonta a pista, nenhum som sai
export const mudo = (v) => { if (v && ctx) { guarda = ctx; ctx = null; } else if (!v && guarda) { ctx = guarda; guarda = null; } };
const laco = (tipo, f, q, vol) => { const g = ctx.createGain(), s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); g.gain.value = 0; s.buffer = chiado; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(g).connect(saida); s.start(); return { g, b, vol }; };
export function lugar(n) {
  if (!ctx) return; const t = ctx.currentTime; if (!lug) { lug = 1;
    lacos.tempestade = [laco('highpass', 1500, .3, .035), laco('lowpass', 420, .5, .1)]; lacos.nevoa = [laco('bandpass', 320, 1.6, .16)]; lacos.brasa = [laco('lowpass', 260, .4, .09)]; lacos.vela = [laco('lowpass', 180, .4, .05)];
    const o = ctx.createOscillator(), f = ctx.createGain(); o.frequency.value = .13; f.gain.value = 150; o.connect(f).connect(lacos.nevoa[0].b.frequency); o.start();
    const g = ctx.createGain(), p = ctx.createBiquadFilter(); g.gain.value = 0; p.type = 'bandpass'; p.frequency.value = 480; p.Q.value = .6; for (const h of [120, 240.6]) { const z = ctx.createOscillator(); z.type = 'sawtooth'; z.frequency.value = h; z.connect(p); z.start(); } p.connect(g).connect(saida); lacos.fluorescente = [{ g, vol: .016 }]; }
  for (const k in lacos) for (const l of lacos[k]) l.g.gain.setTargetAtTime(k === n ? l.vol : 0, t, .7);
}
export function trovao(atraso = .3, f = 1) { if (!ctx) return; for (let i = 0; i < 5; i++) { const d = 1.2 + Math.random() * 1.8, q = sopro(atraso + i * .22 * Math.random() * 2, d, 260 - i * 34, .5, .55 * f / (1 + i * .5), 'lowpass', .8); q.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + atraso + d + .5); } if (f > .8) sopro(atraso, .18, 1800, .4, .28, 'bandpass', .9); }
export const estalo = () => { if (ctx) sopro(0, .006 + Math.random() * .02, 1500 + Math.random() * 4000, 1.5, .05 + Math.random() * .16, 'bandpass', .25); };
export const reator = () => { if (ctx) for (let i = 0; i < 4; i++) sopro(i * .09 * Math.random() * 3, .02, 3600, 4, .09, 'bandpass', .3); };
export function coracao(n = 4) { if (!ctx) return; const t0 = ctx.currentTime; for (let i = 0; i < n; i++) for (const [d, v] of [[0, .5], [.22, .34]]) { const o = ctx.createOscillator(), g = ctx.createGain(), t = t0 + i * .86 + d; o.frequency.setValueAtTime(68, t); o.frequency.exponentialRampToValueAtTime(36, t + .16); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + .24); o.connect(g).connect(saida); o.start(t); o.stop(t + .3); } }
export const arrasto = (d = .5) => { if (ctx) { sopro(0, d, 520, 1.1, .4, 'bandpass', .25); sopro(.02, d * .9, 2100, .8, .09, 'bandpass', .2); } };
export function anuncio() { if (!ctx) return; const t = ctx.currentTime; for (const [f, v] of [[55, .22], [82.4, .1], [110.5, .05]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .5); g.gain.exponentialRampToValueAtTime(.0001, t + 2.8); o.connect(g); g.connect(saida); g.connect(eco); o.start(t); o.stop(t + 2.9); } }
export function rotativa(d = 1.4) { if (!ctx) return; for (let i = 0; i < d * 11; i++) sopro(i / 11, .05, 900 + (i % 2) * 700, 1.4, .16 * (1 - i / d / 14), 'bandpass', .2); }
// fita de áudio: chiado do gravador, um murmúrio sem palavras ou o áudio que o mestre enviou
let fita; export const decodificar = async (u) => { acordar(); if (!ctx) return null; const b = await (await fetch(u)).arrayBuffer(); return ctx.decodeAudioData(b); };
export function murmurio(d, forca = 1) { if (!ctx || !fita) return; let t = 0; while (t < d) { const s = .07 + Math.random() * .15; for (const [f, v] of [[380 + Math.random() * 420, .5], [1100 + Math.random() * 1100, .34], [2600 + Math.random() * 500, .12]]) sopro(t, s, f, 7, v * .55 * forca, 'bandpass', .35); t += s + (Math.random() < .22 ? .24 : .03); } }
export function tocarFita(buf, velho, tras, fim) {
  if (!ctx) return null; pararFita(); const g = ctx.createGain(); g.connect(saida); const c = ctx.createBufferSource(), cf = ctx.createBiquadFilter(), cg = ctx.createGain(); c.buffer = chiado; c.loop = true; cf.type = 'highpass'; cf.frequency.value = 2600; cg.gain.value = velho || !buf ? .035 : .008; c.connect(cf).connect(cg).connect(g); c.start(); fita = { g, l: [c] };
  if (buf) { let b = buf; if (tras) { b = ctx.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate); for (let k = 0; k < buf.numberOfChannels; k++) b.copyToChannel(Float32Array.from(buf.getChannelData(k)).reverse(), k); } const s = ctx.createBufferSource(); s.buffer = b; if (velho) { const a = ctx.createBiquadFilter(), h = ctx.createBiquadFilter(), w = ctx.createWaveShaper(), o = ctx.createOscillator(), og = ctx.createGain(), v = new Float32Array(257); a.type = 'highpass'; a.frequency.value = 340; h.type = 'lowpass'; h.frequency.value = 3100; for (let i = 0; i < 257; i++) v[i] = Math.tanh((i / 128 - 1) * 2.4) * .8; w.curve = v; o.frequency.value = .9; og.gain.value = .008; o.connect(og).connect(s.playbackRate); o.start(); s.connect(a).connect(h).connect(w).connect(g); fita.l.push(o); } else s.connect(g); s.onended = () => fita && fim?.(); s.start(); fita.l.push(s); }
  return true;
}
export function pararFita() { if (!fita) return; const f = fita; fita = null; for (const s of f.l) { s.onended = null; try { s.stop(); } catch { } } f.g.disconnect(); }

// ---------- segredos ----------
export const encaixe = () => { if (!ctx) return; sopro(0, .16, 3100, .9, .2, 'bandpass', .15); sopro(.05, .3, 5200, .7, .09, 'highpass', .1); batida(.14, 170, .07); };
export const zumbido = () => { if (ctx) { clique(); sopro(.05, .5, 5400, 14, .1, 'bandpass', .3); sopro(.2, .3, 7200, 18, .07, 'bandpass', .3); } };
export function achado() { if (!ctx) return; const t = ctx.currentTime; for (const [f, d, v] of [[523, 0, .07], [622, .14, .06], [784, .3, .05], [1175, .3, .02]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t + d); g.gain.linearRampToValueAtTime(v, t + d + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d + 2.2); o.connect(g); g.connect(saida); g.connect(eco); o.start(t + d); o.stop(t + d + 2.3); } batida(.4, 58, .9); }
export const fosforo = () => { if (ctx) { sopro(0, .12, 3800, .8, .5, 'highpass', .2); sopro(.1, .7, 1500, .6, .35, 'bandpass', .2); } };
export function fogo(d) { if (!ctx) return; for (const [f, q, v, tipo] of [[420, .5, .3, 'lowpass'], [1300, .7, .1, 'bandpass']]) { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = chiado; s.loop = true; b.type = tipo; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 1.2); g.gain.setValueAtTime(v, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d); s.connect(b).connect(g).connect(saida); s.start(t); s.stop(t + d + .1); } }
// voz sem palavra nenhuma, perto do ouvido
export function sussurro(d = 2, forca = 1) { if (!ctx) return; let t = 0; while (t < d) { const s = .08 + Math.random() * .2; for (const [f, v] of [[1500 + Math.random() * 900, .1], [3400 + Math.random() * 1500, .07], [6200, .03]]) sopro(t, s, f, 3.5, v * forca, 'bandpass', .5); t += s * (.75 + Math.random() * .7); } }
