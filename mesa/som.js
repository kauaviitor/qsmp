// Sons da mesa. Papel, token, luminária e rangidos são feitos na hora; o vento é um arquivo.
let ac, geral, efe, ambG, triG, amb, hum, eco, saida = null, tri = null; const vol = { geral: 1, amb: .35, ef: .8, tri: .7 }; const guarda = {};
export function acordar() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); poeSaida(); geral = ac.createGain(); geral.connect(ac.destination); [efe, ambG, triG] = [0, 0, 0].map(() => { const g = ac.createGain(); g.connect(geral); return g; }); poeVol(); amb = ac.createGain(); amb.gain.value = 0; amb.connect(ambG);
    eco = ac.createConvolver(); const n = ac.sampleRate * 1.6, b = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 4; } eco.buffer = b; const g = ac.createGain(); g.gain.value = .16; eco.connect(g); g.connect(efe);
    hum = ac.createGain(); hum.gain.value = 0; hum.connect(ambG); for (const [f, v] of [[60, .5], [120, .35], [240, .1]]) { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = f; q.gain.value = v; o.connect(q); q.connect(hum); o.start(); }
    arquivo('vento-casa').then((buf) => { if (!buf) return; const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.connect(amb); s.start(); }); arquivo('luz-1'); arquivo('abertura'); }
  if (ac.state === 'suspended') ac.resume();
}
export const cru = () => ac && { ac, efe, eco }; // para os sons que moram em outro arquivo (som-gula.js)
const arquivo = (n) => guarda[n] ||= fetch(`som/${n}.mp3`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b)).catch(() => null);
const poeVol = () => { if (!ac) return; const p = (n, v) => n.gain.setTargetAtTime(v * v, ac.currentTime, .04); p(geral, vol.geral); p(ambG, vol.amb); p(efe, vol.ef); p(triG, vol.tri); };
let sai = ''; const poeSaida = () => { if (ac?.setSinkId) ac.setSinkId(sai && sai !== 'default' ? sai : '').catch(() => {}); };
export const volume = (v, saida) => { Object.assign(vol, v); poeVol(); if (saida !== undefined && saida !== sai) { sai = saida; poeSaida(); } };
export async function trilha() { const b = ac && await arquivo('abertura'); if (!b) return; calaTrilha(.05); const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.connect(g); g.connect(triG); s.start(); tri = { s, g }; }
export function calaTrilha(d = 1) { if (!tri) return; const { s, g } = tri; tri = null; g.gain.setTargetAtTime(0, ac.currentTime, d / 3); s.stop(ac.currentTime + d * 1.5); }
export const amostra = () => pousa(.8);
export const dado = (f = 1) => { ruido(.045, .55 * f, 2600 + Math.random() * 900, 1300, 1.6); tom(520 + Math.random() * 260, 240, .06, .16 * f, 'triangle'); tom(130, 70, .1, .2 * f); };
export const chiado = () => ruido(5, .07, 900, 500, .4, 'lowpass', (t) => Math.sin(Math.PI * t));
let lugar = 'casa', noMapa = 0, prox = 0;
export function ambiente(k, l) { noMapa = k; if (l) lugar = l; if (!ac) return; amb.gain.setTargetAtTime(k * .8, ac.currentTime, .6); hum.gain.setTargetAtTime((1 - k) * .012, ac.currentTime, .3); }
export function apagar() { if (!ac) return; noMapa = 0; amb.gain.setTargetAtTime(0, ac.currentTime, .4); hum.gain.setTargetAtTime(0, ac.currentTime, .1); }
function ruido(dur, v, f0, f1, q = 1, tipo = 'bandpass', env = (t) => 1 - t, pan = 0) {
  if (!ac) return; const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * env(i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), p = ac.createStereoPanner(); s.buffer = b; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, ac.currentTime); f.frequency.exponentialRampToValueAtTime(f1, ac.currentTime + dur); g.gain.value = v; p.pan.value = pan; s.connect(f); f.connect(g); g.connect(p); p.connect(saida || efe); if (!saida) p.connect(eco); s.start();
}
function tom(f0, f1, dur, v, tipo = 'sine') { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), a = ac.currentTime; o.type = tipo; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f1, a + dur); g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(.0001, a + dur); o.connect(g); g.connect(saida || efe); if (!saida) g.connect(eco); o.start(); o.stop(a + dur); }
export const pega = () => { ruido(.09, .16, 1800, 3400, 1.2); };
export const pousa = (f = 1) => { tom(165, 62, .13, .42 * f); ruido(.07, .42 * f, 1500, 380, .8); };
export const papel = (dur = 1.4) => { let s = 0; ruido(dur, .5, 1500, 4200, .5, 'bandpass', (t) => { s = Math.random() < .015 ? 1 : s * .9994; return (.1 + s * .75) * Math.sin(Math.PI * Math.min(1, t * 1.04)) ** .6; }); };
// a luminária da mesa falha antes de firmar, só na abertura; as luzes do mapa fazem um clique seco
export const falhaLuz = async () => { const b = ac && await arquivo('luz-1'); if (b) { const s = ac.createBufferSource(), g = ac.createGain(); g.gain.value = .55; s.buffer = b; s.connect(g); g.connect(efe); s.start(); } else ruido(.04, .5, 3000, 900); };
export const interruptor = () => { ruido(.02, .5, 2900, 1500, 2.5); tom(190, 110, .05, .2, 'triangle'); setTimeout(() => ruido(.025, .28, 1900, 900, 2), 45); };
export const mergulho = (d = 2) => ruido(d, .3, 130, 620, .7, 'lowpass', (t) => Math.sin(Math.PI * t) ** 2);
export const trava = () => { ruido(.05, .4, 2600, 1300, 3); setTimeout(() => { tom(210, 120, .1, .25, 'triangle'); ruido(.05, .35, 1500, 700, 2); }, 90); };
export const chama = () => { tom(392, 390, 1.5, .1); tom(588, 585, 1.1, .05); };
export const nega = () => { tom(120, 84, .12, .24, 'triangle'); };
export function quadro(t) { // rangidos da casa e goteira do porão, de vez em quando
  if (!ac || noMapa < .9 || t < prox) return; if (prox) { saida = ambG; if (lugar === 'porao') { const f = 900 + Math.random() * 700; tom(f, f * 1.7, .07, .09); } else { const f = 160 + Math.random() * 160, n = 5 + Math.random() * 8 | 0; let q = 0; for (let i = 0; i < n; i++) { q += 30 + Math.random() * 60; setTimeout(() => { saida = ambG; ruido(.035, .16, f * (1 + i * .04), f, 9); saida = null; }, q); } } saida = null; } prox = t + (lugar === 'porao' ? 2 + Math.random() * 5 : 9 + Math.random() * 14);
}
export const cinzas = () => { ruido(1.1, .13, 5200, 1500, .5, 'bandpass', (t) => Math.sin(Math.PI * Math.min(1, t * 1.5)) ** 2 * (Math.random() < .3 ? 1 : .45)); };
export const total = () => { tom(660, 655, .7, .06); tom(990, 984, .5, .03); };
export const critico = () => { tom(96, 34, .9, .7); ruido(.5, .5, 420, 70, .6, 'lowpass'); [392, 494, 588, 784].forEach((f, i) => setTimeout(() => tom(f, f * .997, 1.5, .075), 130 + i * 70)); };
export const desastre = () => { tom(74, 41, 1.7, .5, 'triangle'); tom(104, 98, 1.5, .10, 'sawtooth'); [0, 110, 190, 430].forEach((t) => setTimeout(() => ruido(.05, .4, 3800, 1700, 2.4), t)); };
export const clique = () => { ruido(.03, .5, 3400, 1500, 3); tom(900, 420, .035, .12, 'triangle'); };
export const chia = () => { [0, 160, 300, 760, 980, 1500, 1720, 2300].forEach((t) => setTimeout(() => { ruido(.05, .3, 5200, 2600, 3); tom(118, 112, .09, .05, 'sawtooth'); }, t)); };
export const queda = () => { tom(70, 30, 1.6, .4); ruido(1.2, .12, 300, 60, .6, 'lowpass'); };
// ---------- portas e buscas
// sangue: bolhas grossas e um chiado molhado; e o símbolo que racha
export const sangra = (f = 1) => { ruido(1.1, .22 * f, 340, 120, .9, 'lowpass', (t) => Math.sin(Math.PI * t) * (.5 + .5 * Math.random())); for (let i = 0; i < 6; i++) setTimeout(() => { const g = 90 + Math.random() * 110; tom(g, g * 2.1, .07 + Math.random() * .07, .16 * f); }, 60 + i * 130 + Math.random() * 90); };
export const racha = () => { [0, 70, 120, 260, 330, 520].forEach((t, i) => setTimeout(() => { ruido(.05, .6 - i * .07, 3400 - i * 300, 1100, 2.2); tom(210 - i * 18, 90, .07, .2, 'triangle'); }, t)); setTimeout(() => { tom(72, 26, 1.6, .6); ruido(1, .22, 900, 90, .6, 'lowpass'); }, 140); };
export const range = (dur = 1.1) => { if (!ac) return; const n = 9 + Math.random() * 6 | 0; let q = 0; const f = 210 + Math.random() * 120; for (let i = 0; i < n; i++) { q += dur * 1000 / n * (.6 + Math.random() * .8); setTimeout(() => { ruido(.05, .22, f * (1 + i * .05), f * 1.1, 11); tom(f * (1 + i * .05) * 1.5, f * 1.4, .06, .035, 'sawtooth'); }, q); } };
export const trinco = () => { ruido(.03, .45, 2400, 1200, 4); setTimeout(() => ruido(.04, .3, 1500, 800, 3), 60); };
export const fecha = (forte) => { if (forte) { tom(88, 34, .5, .95); ruido(.22, .95, 900, 110, .5, 'lowpass'); setTimeout(() => ruido(.5, .12, 500, 200, 2), 60); } else { tom(140, 70, .12, .35); ruido(.06, .35, 1100, 400, .9); trinco(); } };
export const macaneta = () => [0, 90, 190, 330, 410].forEach((t) => setTimeout(() => { ruido(.035, .42, 2900 + Math.random() * 900, 1500, 5); tom(170, 120, .05, .12, 'triangle'); }, t));
export const arromba = () => { tom(110, 40, .3, .8); ruido(.3, .8, 1800, 160, .6, 'lowpass'); [40, 90, 170, 260].forEach((t) => setTimeout(() => ruido(.05, .4, 1900 + Math.random() * 900, 900, 3), t)); };
export const mexe = () => { for (let i = 0; i < 6; i++) setTimeout(() => ruido(.09, .13, 1300 + Math.random() * 1500, 2600, .9), i * 170 + Math.random() * 90); };
export const achou = () => { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tom(f, f * .998, 1.6, .045), i * 95)); ruido(.7, .05, 5200, 7800, .8); };
export const bate = () => [0, 240, 470].forEach((t) => setTimeout(() => { tom(150, 74, .09, .5); ruido(.05, .3, 900, 300, 1); }, t));
export const ritual = (el) => { const g = { SANGUE: [55, 82], ENERGIA: [110, 415], CONHECIMENTO: [147, 220], MORTE: [41, 62], MEDO: [73, 78] }[el] || [98, 147]; ruido(1.5, .16, 700, el === 'ENERGIA' ? 6200 : 2600, .8, 'bandpass', (t) => Math.sin(Math.PI * t) * (.5 + .5 * Math.random())); tom(g[0], g[0] * .97, 3.4, .42, 'triangle'); setTimeout(() => { tom(g[1], g[1] * .99, 2.6, .12, 'sawtooth'); tom(g[0] / 2, g[0] / 2.2, 1.9, .55); ruido(.6, .35, 420, 70, .6, 'lowpass'); }, 1400); if (el === 'ENERGIA') [0, 170, 420, 900, 1450].forEach((t) => setTimeout(() => ruido(.05, .3, 5600, 2200, 3), t)); if (el === 'SANGUE' || el === 'MORTE') [1500, 2150, 2800].forEach((t) => setTimeout(() => tom(52, 36, .28, .6), t)); };
// ---------- modos: investigação e combate
export const silencia = (k, d = .5) => { if (ac) amb.gain.setTargetAtTime(k * .8, ac.currentTime, d); };
export const tique = (par) => { ruido(.016, .5, par ? 3300 : 2600, 1700, 6); tom(par ? 1250 : 980, 700, .028, .10, 'triangle'); };
export const apagaBotao = () => ruido(.02, .16, 1700, 800, 3);
export const lapis = (dur) => { let s = 0; ruido(dur, .42, 3100, 2500, .9, 'bandpass', (t) => { s = s * .9992 + (Math.random() < .004 ? .5 : 0); return (.28 + .5 * Math.abs(Math.sin(t * dur * 7.5)) ** .7 + s * .3) * Math.min(1, t * 20) * Math.min(1, (1 - t) * 16); }); };
export const folha = () => { ruido(.42, .5, 900, 4200, .6, 'bandpass', (t) => Math.sin(Math.PI * t) ** .8); setTimeout(() => { tom(150, 70, .12, .3); ruido(.06, .35, 1000, 400, .8); }, 330); };
export const recorte = () => { ruido(.3, .34, 2200, 5200, .7, 'bandpass', (t) => Math.sin(Math.PI * t)); setTimeout(() => ruido(.05, .4, 1300, 500, 1), 620); };
export const coracao = (f = 1) => { tom(64, 34, .22, .95 * f); ruido(.1, .28 * f, 170, 60, .7, 'lowpass'); setTimeout(() => { tom(54, 30, .26, .7 * f); }, 190); };
export const estoura = (f = 1) => { ruido(.05, .75 * f, 5200, 2400, .8); ruido(.5, .24 * f, 6800, 3600, 1.4, 'bandpass', (t) => (1 - t) ** 2 * (Math.random() < .22 ? 1 : .15)); tom(210, 60, .09, .35 * f, 'square'); };
export const golpe = () => { tom(58, 24, 2.2, 1); tom(87, 41, 1.5, .4, 'triangle'); ruido(1.1, .6, 520, 60, .5, 'lowpass'); ruido(.12, .5, 2400, 500, .6); };
export const acerto = () => { tom(130, 40, .22, .9); ruido(.13, .8, 1500, 220, .6, 'lowpass'); ruido(.06, .4, 3600, 1500, 1); };
export const tiro = () => { ruido(.05, 1, 5200, 1800, .5); ruido(.5, .7, 900, 90, .5, 'lowpass'); tom(150, 38, .18, .9, 'triangle'); setTimeout(() => ruido(.9, .1, 1400, 300, .6), 90); };
export const saca = (fogo) => { if (fogo) { ruido(.03, .4, 2600, 1500, 4); setTimeout(() => { ruido(.04, .5, 1900, 900, 3); tom(260, 150, .05, .14, 'triangle'); }, 110); } else ruido(.34, .3, 2400, 6400, 2.4, 'bandpass', (t) => Math.sin(Math.PI * t) ** 1.4); };
export const errou = () => ruido(.26, .4, 700, 2900, .9, 'bandpass', (t) => Math.sin(Math.PI * t) ** 2);
export const vez = () => { tom(196, 194, .9, .16, 'triangle'); tom(294, 292, .7, .07); };
let grave = null; export const tensao = (on) => { if (!ac) return; if (on && !grave) { const g = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.11, ac.currentTime, 1.6); l.frequency.value = .23; lg.gain.value = .045; l.connect(lg); lg.connect(g.gain); l.start(); const os = [41.2, 43.7, 61.7].map((f, i) => { const o = ac.createOscillator(); o.type = i ? 'sine' : 'triangle'; o.frequency.value = f; o.connect(g); o.start(); return o; }); g.connect(ambG); grave = { g, os: [...os, l] }; } else if (!on && grave) { const v = grave; grave = null; v.g.gain.setTargetAtTime(0, ac.currentTime, .9); v.os.forEach((o) => o.stop(ac.currentTime + 5)); } };
export const impacto = (el, jeito) => { // o ritual chegando no alvo
  if (jeito === 'dano' || jeito === 'area') { if (el === 'ENERGIA') { estoura(1.1); tom(1900, 140, .22, .12, 'sawtooth'); } else if (el === 'SANGUE') { [0, 90, 180].forEach((t) => setTimeout(() => ruido(.1, .6, 4200, 1300, 1.6), t)); ruido(.5, .5, 520, 120, .8, 'lowpass'); } else if (el === 'MORTE') { tom(62, 26, 1.8, .8); ruido(1.3, .4, 380, 70, .7, 'lowpass', (t) => Math.sin(Math.PI * t)); } else if (el === 'CONHECIMENTO') { [588, 880, 1175].forEach((f) => tom(f, f * .99, 1.5, .06)); ruido(.3, .35, 6200, 2400, 1); } else { tom(73, 70, 2.2, .4); tom(77, 71, 2.2, .3); ruido(1.2, .2, 2600, 500, .5); } tom(92, 36, .4, .6); return; }
  if (jeito === 'cura') [262, 330, 392, 523].forEach((f, i) => setTimeout(() => tom(f, f, 1.7, .06), i * 120)); else if (jeito === 'prende') { [0, 130, 260].forEach((t) => setTimeout(() => { ruido(.06, .4, 1700, 700, 2); tom(150, 80, .12, .3, 'triangle'); }, t)); } else if (jeito === 'mente') { tom(311, 294, 2.4, .08); tom(330, 296, 2.4, .07); ruido(1.8, .1, 1800, 3400, 3, 'bandpass', (t) => Math.sin(Math.PI * t) * (.4 + .6 * Math.random())); } else { tom(196, 196, 1.8, .16, 'triangle'); tom(294, 294, 1.6, .07); ruido(.5, .16, 900, 2600, .8, 'bandpass', (t) => Math.sin(Math.PI * t)); } };
