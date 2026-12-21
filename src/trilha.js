// Trilha sonora da sessão. O mestre escolhe a cena e o som muda para todos juntos.
// As músicas são arquivos em /trilhas (ver trilhas/CREDITOS.md). Os ambientes, as
// camadas de intensidade e os detalhes de cada cena são gerados aqui, na hora.
// Só o estado viaja pela rede (qual cena, volume...); cada PC toca o próprio som.
import { Voz } from './voz.js';

const pasta = new URL('../trilhas/', import.meta.url).href;

// g: ajuste para todas as faixas soarem com o mesmo volume
export const CENAS = [
  { id: 'vigilia', nome: 'Vigília', desc: 'fundo dos momentos normais', faixas: [
    { arq: 'clean-soul', titulo: 'Clean Soul', g: 1.55 },
    { arq: 'comfortable-mystery', titulo: 'Comfortable Mystery', g: 3.16 },
    { arq: 'ghost-story', titulo: 'Ghost Story', g: 0.69 },
    { arq: 'mirage', titulo: 'Mirage', g: 0.46 },
    { arq: 'blue-feather', titulo: 'Blue Feather', g: 1.02 }] },
  { id: 'investigacao', nome: 'Investigação', desc: 'piano solto, tensão baixa', faixas: [
    { arq: 'scp-x5x', titulo: 'SCP-x5x (Outer Thoughts)', g: 1.16 },
    { arq: 'penumbra', titulo: 'Penumbra', g: 0.42 }] },
  { id: 'exploracao', nome: 'Exploração', desc: 'vento, passos, abandono', extra: 'abandono', faixas: [
    { arq: 'ossuary-1', titulo: 'Ossuary 1 - A Beginning', g: 1.11 },
    { arq: 'ossuary-5', titulo: 'Ossuary 5 - Rest', g: 0.79 }] },
  { id: 'tensao', nome: 'Tensão', desc: 'algo está perto', faixas: [
    { arq: 'scp-x2x', titulo: 'SCP-x2x (Unseen Presence)', g: 0.79 },
    { arq: 'unseen-horrors', titulo: 'Unseen Horrors', g: 2.82 }] },
  { id: 'combate', nome: 'Combate', desc: 'percussão pesada', faixas: [
    { arq: 'clash-defiant', titulo: 'Clash Defiant', g: 0.82 },
    { arq: 'five-armies', titulo: 'Five Armies', g: 0.85 }] },
  { id: 'ritual', nome: 'Ritual', desc: 'vozes graves, coração', extra: 'coracao', faixas: [
    { arq: 'land-of-the-dead', titulo: 'Land of the Dead', g: 0.79 },
    { arq: 'rites', titulo: 'Rites', g: 2.29 }] },
  { id: 'perseguicao', nome: 'Perseguição', desc: 'ritmo acelerado', faixas: [
    { arq: 'nightmare-machine', titulo: 'Nightmare Machine', g: 1.14 },
    { arq: 'malicious', titulo: 'Malicious', g: 0.98 }] },
  { id: 'luto', nome: 'Luto', desc: 'a morte de um personagem', faixas: [
    { arq: 'lost-time', titulo: 'Lost Time', g: 0.99 },
    { arq: 'wounded', titulo: 'Wounded', g: 0.97 }] },
  { id: 'alivio', nome: 'Alívio', desc: 'base segura, conversa', faixas: [
    { arq: 'fresh-air', titulo: 'Fresh Air', g: 0.69 },
    { arq: 'immersed', titulo: 'Immersed', g: 1.46 }] },
];
export const AMBIENTES = [
  { id: 'chuva', nome: 'Chuva' }, { id: 'floresta', nome: 'Floresta' },
  { id: 'hospital', nome: 'Hospital' }, { id: 'radio', nome: 'Rádio' },
];
const cenaDe = (id) => CENAS.find((c) => c.id === id) || null;

const TROCA = 3.5;          // segundos de transição entre cenas
const VOZ_BAIXA = 0.38;     // quanto sobra da música quando alguém fala
const ler = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? v : d; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

const vazio = () => ({ cena: null, faixa: 0, ambs: [], inten: 0, vol: lim(ler('qsmp.trilha.vol', 60), 0, 100), sil: false });
let st = vazio();
let ouvinte = null, erro = '';
let meuVol = lim(ler('qsmp.trilha.meuVol', 100), 0, 100), geral = 1, surdo = false, emPausa = false, saida = 'default';
const paradas = new Map();   // (mestre) cena -> { faixa, pos }: cada cena volta de onde parou
const avisar = () => { if (ouvinte) ouvinte(); };

// ---------- mesa de som ----------
let medidor = null;
let ac = null, barr = null, bMus = null, bAmb = null, gDuck = null, gVol = null, gSil = null, ruidoBuf = null;
function mesa() {
  if (!ac) {
    ac = new AudioContext({ latencyHint: 'playback' });
    barr = ac.createDynamicsCompressor();
    barr.threshold.value = -6; barr.knee.value = 4; barr.ratio.value = 12; barr.attack.value = 0.003; barr.release.value = 0.2;
    const g = (v, dest) => { const n = ac.createGain(); n.gain.value = v; n.connect(dest); return n; };
    barr.connect(ac.destination);
    gVol = g(0, barr); gSil = g(1, gVol); gDuck = g(1, gSil);
    bMus = g(1, gDuck); bAmb = g(1, gDuck);
    // ruído longo e estéreo, para a chuva e o vento não parecerem repetidos
    ruidoBuf = ac.createBuffer(2, ac.sampleRate * 7, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ruidoBuf.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    aplicarSaida(); aplicarVol(0);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function aplicarSaida() { if (ac && ac.setSinkId) ac.setSinkId(saida && saida !== 'default' ? saida : '').catch(() => {}); }
const curva = (v) => Math.pow(v / 100, 1.6);
function rampa(p, v, s) { const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, Math.max(0.005, s / 3)); }
function aplicarVol(s) {
  if (!ac) return;
  rampa(gVol.gain, surdo || emPausa ? 0 : curva(st.vol) * curva(meuVol) * geral * 0.95, s == null ? 0.15 : s);
}

// ---------- peças de som geradas ----------
// cada peça recebe um "kit" com os geradores e devolve como parar tudo de uma vez
function peca(dest, vol, entra, montar) {
  const out = ac.createGain(); out.gain.value = 0; out.connect(dest); rampa(out.gain, vol, entra);
  const nos = [], timers = new Set(); let viva = true;
  const R = Math.random;
  const k = {
    out, R,
    ganho(g, d) { const n = ac.createGain(); n.gain.value = g; n.connect(d || out); return n; },
    filtro(tipo, f, q, d) { const n = ac.createBiquadFilter(); n.type = tipo; n.frequency.value = f; if (q) n.Q.value = q; n.connect(d || out); return n; },
    lado(x, d) { const n = ac.createStereoPanner(); n.pan.value = x; n.connect(d || out); return n; },
    osc(tipo, f, g, d) { const o = ac.createOscillator(), n = k.ganho(g, d); o.type = tipo; o.frequency.value = f; o.connect(n); o.start(); nos.push(o); return { o, g: n }; },
    ruido(d) { const s = ac.createBufferSource(); s.buffer = ruidoBuf; s.loop = true; s.connect(d); s.start(0, R() * 6); nos.push(s); return s; },
    lfo(param, f, amt) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = amt; o.connect(g); g.connect(param); o.start(); nos.push(o); },
    cada(ms, fn, ini) { const tick = () => { if (!viva) return; if (ac.state === 'running') fn(ac.currentTime + 0.06); marca(typeof ms === 'function' ? ms() : ms, tick); }; marca(ini == null ? 400 : ini, tick); },
    nota(t, f, dur, g, tipo, d, f1) { const o = ac.createOscillator(), n = k.ganho(0, d); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur); n.gain.setValueAtTime(0.0001, t); n.gain.exponentialRampToValueAtTime(g, t + Math.min(0.02, dur / 4)); n.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(n); o.start(t); o.stop(t + dur + 0.05); },
    sopro(t, tipo, f, q, dur, g, sobe, d) { const s = ac.createBufferSource(); s.buffer = ruidoBuf; const n = k.ganho(0, d), b = k.filtro(tipo, f, q, n); n.gain.setValueAtTime(0.0001, t); n.gain.exponentialRampToValueAtTime(g, t + dur * sobe); n.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); s.start(t, R() * (6.5 - Math.min(6, dur))); s.stop(t + dur + 0.05); return b; },
  };
  function marca(ms, fn) { const id = setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); }
  montar(k);
  return {
    vol(v, s) { rampa(out.gain, v, s); },
    parar(s) {
      if (!viva) return; viva = false;
      timers.forEach(clearTimeout); rampa(out.gain, 0, s);
      setTimeout(() => { nos.forEach((n) => { try { n.stop(); } catch (e) {} }); out.disconnect(); }, s * 1700 + 100);
    },
  };
}
const batida = (k, t, g) => { k.nota(t, 58, 0.26, g, 'sine', null, 40); k.nota(t + 0.23, 50, 0.3, g * 0.7, 'sine', null, 36); };
const passo = (k, t, g, lado, f) => { const d = k.lado(lado); k.sopro(t, 'lowpass', f || 420, 0.8, 0.13, g, 0.08, d); k.sopro(t + 0.05, 'bandpass', 1500, 1, 0.09, g * 0.25, 0.2, d); };

const DETALHES = {
  abandono(k) {
    const v = k.ganho(0.16); k.lfo(v.gain, 0.07, 0.09); const f = k.filtro('bandpass', 420, 1.6, v); k.lfo(f.frequency, 0.05, 190); k.ruido(f);
    k.cada(() => 16000 + k.R() * 26000, (t) => { const n = 3 + Math.floor(k.R() * 4), l = k.R() * 1.6 - 0.8; for (let i = 0; i < n; i++) passo(k, t + i * (0.62 + k.R() * 0.06), 0.09 + i * 0.012, lim(l + i * 0.1, -1, 1)); }, 9000);
    k.cada(() => 24000 + k.R() * 30000, (t) => { const d = k.lado(k.R() * 1.6 - 0.8); k.nota(t, 190 + k.R() * 90, 1.3, 0.012, 'sawtooth', k.filtro('bandpass', 900, 5, d), 300); }, 17000);
  },
  coracao(k) { k.cada(1500, (t) => batida(k, t, 0.42)); },
};

const SONS = {
  chuva(k) {
    const c = k.filtro('highpass', 900, 0.4, k.filtro('lowpass', 7500, 0.3, k.ganho(0.17))); k.ruido(c);
    const g = k.ganho(0.22); k.lfo(g.gain, 0.09, 0.05); k.ruido(k.filtro('lowpass', 480, 0.5, g));
    k.cada(() => 60 + k.R() * 190, (t) => k.nota(t, 900 + k.R() * 2200, 0.05, 0.012 + k.R() * 0.02, 'sine', k.lado(k.R() * 2 - 1), 700 + k.R() * 900));
    k.cada(() => 28000 + k.R() * 45000, (t) => { k.sopro(t, 'lowpass', 110, 0.8, 6, 0.75, 0.12); k.sopro(t + 0.7, 'lowpass', 75, 0.8, 5.2, 0.6, 0.3); }, 12000);
  },
  floresta(k) {
    const v = k.ganho(0.13); k.lfo(v.gain, 0.06, 0.08); k.ruido(k.filtro('bandpass', 520, 0.6, v));
    const fo = k.ganho(0.018); k.lfo(fo.gain, 0.11, 0.014); k.ruido(k.filtro('highpass', 3800, 0.5, fo));
    [[4300, -0.7], [4750, 0.6]].forEach(([f, l]) => { const d = k.lado(l); k.cada(() => 700 + k.R() * 900, (t) => { for (let i = 0; i < 3; i++) k.nota(t + i * 0.055, f, 0.045, 0.014, 'sine', d); }, 300 + k.R() * 900); });
    k.cada(() => 17000 + k.R() * 26000, (t) => { const d = k.lado(k.R() * 1.8 - 0.9), f = 330 + k.R() * 50; k.nota(t, f, 0.4, 0.05, 'sine', d, f * 0.94); k.nota(t + 0.75, f, 0.26, 0.04, 'sine', d); k.nota(t + 1.05, f, 0.9, 0.055, 'sine', d, f * 0.86); }, 7000);
    k.cada(() => 21000 + k.R() * 30000, (t) => { const d = k.lado(k.R() * 2 - 1); k.sopro(t, 'bandpass', 2300, 2, 0.05, 0.12, 0.1, d); k.sopro(t + 0.09, 'bandpass', 1700, 2, 0.07, 0.08, 0.1, d); }, 13000);
  },
  hospital(k) {
    k.osc('sine', 60, 0.055); k.osc('sine', 120, 0.03); const z = k.osc('sawtooth', 120, 0.006, k.filtro('highpass', 1500, 0.7)); k.lfo(z.g.gain, 7.3, 0.004);
    k.ruido(k.filtro('lowpass', 340, 0.6, k.ganho(0.12)));
    const m = k.lado(0.45); k.cada(1180, (t) => k.nota(t, 960, 0.11, 0.028, 'sine', m));
    k.cada(() => 19000 + k.R() * 24000, (t) => { const l = k.R() * 1.4 - 0.7, n = 4 + Math.floor(k.R() * 4); for (let i = 0; i < n; i++) passo(k, t + i * 0.55, 0.05, lim(l + i * 0.12, -1, 1), 700); }, 8000);
    k.cada(() => 30000 + k.R() * 30000, (t) => { const d = k.lado(-0.5); k.nota(t, 784, 0.9, 0.022, 'sine', d); k.nota(t + 0.5, 622, 1.3, 0.022, 'sine', d); }, 15000);
  },
  radio(k) {
    const s = k.ganho(0.055); k.lfo(s.gain, 0.31, 0.025); const f = k.filtro('bandpass', 1900, 0.6, s); k.lfo(f.frequency, 0.13, 700); k.ruido(f);
    k.osc('sine', 100, 0.014);
    k.cada(() => 120 + k.R() * 900, (t) => k.sopro(t, 'highpass', 2600, 0.7, 0.012 + k.R() * 0.02, 0.12, 0.1));
    k.cada(() => 9000 + k.R() * 12000, (t) => k.nota(t, 500 + k.R() * 1500, 1.8, 0.014, 'sine', null, 300 + k.R() * 2200), 4000);
    // uma voz que quase dá para entender
    k.cada(() => 11000 + k.R() * 15000, (t) => {
      const n = 5 + Math.floor(k.R() * 9), tom = 95 + k.R() * 45; let d = 0;
      for (let i = 0; i < n; i++) { const dur = 0.1 + k.R() * 0.16, g = k.ganho(0.5), a = k.filtro('bandpass', 420 + k.R() * 450, 6, g), b = k.filtro('bandpass', 1100 + k.R() * 1100, 8, g); k.nota(t + d, tom * (0.92 + k.R() * 0.2), dur, 0.13, 'sawtooth', a); k.nota(t + d, tom, dur, 0.1, 'sawtooth', b); d += dur + (k.R() < 0.2 ? 0.25 : 0.03); }
    }, 6000);
  },
};

// intensidade: camadas que entram uma a uma, de 0 (só a música) a 100 (desespero)
let camadas = null;
function montarCamadas() {
  return [
    { de: 5, ate: 45, vol: 0.5, p: peca(bMus, 0, 1, (k) => { // peso grave
      const f = k.filtro('lowpass', 170, 0.8); k.lfo(f.frequency, 0.09, 50); k.osc('sawtooth', 41.2, 0.32, f); k.osc('sawtooth', 41.55, 0.3, f); k.osc('sine', 61.9, 0.12, f);
    }) },
    { de: 30, ate: 65, vol: 0.85, p: peca(bMus, 0, 1, (k) => k.cada(() => 1150 - st.inten * 6.4, (t) => batida(k, t, 0.5))) }, // coração que acelera
    { de: 55, ate: 90, vol: 0.4, p: peca(bMus, 0, 1, (k) => { // cordas agudas desafinadas
      const g = k.ganho(0.5); k.lfo(g.gain, 6.5, 0.3); const f = k.filtro('bandpass', 1500, 0.7, g); k.lfo(f.frequency, 0.07, 500);
      [622.3, 659.3, 698.5, 740.8].forEach((h, i) => { const o = k.osc('sawtooth', h, 0.07, f); k.lfo(o.o.frequency, 0.11 + i * 0.05, 5); });
    }) },
    { de: 75, ate: 100, vol: 0.7, p: peca(bMus, 0, 1, (k) => { // pulso rápido e ondas de ar
      let i = 0; k.cada(210, (t) => { k.nota(t, i % 4 ? 73 : 98, 0.15, i % 4 ? 0.2 : 0.34, 'triangle', null, 45); i++; });
      k.cada(5200, (t) => k.sopro(t, 'bandpass', 1400, 1.2, 4.4, 0.22, 0.85));
    }) },
  ];
}
function aplicarInten(s) {
  const n = st.cena || st.ambs.length ? st.inten : 0;
  if (!n && !camadas) return;
  if (!camadas) camadas = montarCamadas();
  camadas.forEach((c) => c.p.vol(c.vol * lim((n - c.de) / (c.ate - c.de), 0, 1), s == null ? 0.8 : s));
  if (!n) { const velhas = camadas; camadas = null; velhas.forEach((c) => c.p.parar(s == null ? 1 : s)); }
}

// ---------- música ----------
let atual = null;     // { cena, faixa, el, g, detalhe }
function soltar(x, s) {
  if (!x) return;
  x.solta = true;
  rampa(x.g.gain, 0, s);
  if (x.detalhe) x.detalhe.parar(s);
  setTimeout(() => { x.el.pause(); x.el.removeAttribute('src'); x.el.load(); x.src.disconnect(); x.g.disconnect(); }, s * 1700 + 100);
}
function tocarFaixa(cena, i, pos, s) {
  const c = cenaDe(cena); if (!c) return;
  const f = c.faixas[i % c.faixas.length], velha = atual;
  const el = new Audio(); el.preload = 'auto';
  const src = ac.createMediaElementSource(el), g = ac.createGain(); g.gain.value = 0; src.connect(g); g.connect(bMus);
  const x = { cena, faixa: i % c.faixas.length, el, src, g, detalhe: null, solta: false };
  atual = x;
  const pedido = performance.now();
  el.addEventListener('loadedmetadata', () => {
    const alvo = pos + (performance.now() - pedido) / 1000;
    if (alvo > 0.4 && isFinite(el.duration)) el.currentTime = alvo % el.duration;
  });
  el.addEventListener('playing', () => { if (!x.solta) { if (erro) { erro = ''; avisar(); } rampa(g.gain, f.g, s); } }, { once: true });
  el.addEventListener('error', () => { if (x.solta) return; erro = 'A música "' + f.titulo + '" não carregou. Confira a internet e clique na cena de novo.'; avisar(); });
  // o mestre troca de faixa um pouco antes do fim; se o aviso não chegar, repete
  el.addEventListener('ended', () => { if (!x.solta) { el.currentTime = 0; el.play().catch(() => {}); } });
  el.src = pasta + f.arq + '.m4a';
  el.play().catch(() => {});
  // os detalhes da cena continuam quando só a faixa muda
  if (velha && velha.cena === cena) { x.detalhe = velha.detalhe; velha.detalhe = null; }
  else if (c.extra) x.detalhe = peca(bMus, 0.8, s, DETALHES[c.extra]);
  soltar(velha, s);
}

// ---------- deixar o som igual ao estado ----------
const ambs = new Map(), FORCA = { chuva: 0.9, floresta: 1.5, hospital: 0.8, radio: 1.6 };
function aplicar(pos, corte) {
  const toca = st.cena || st.ambs.length;
  if (!toca && !ac) return;
  mesa();
  const s = corte || TROCA;
  if (st.sil) {
    // silêncio: corta tudo na hora
    rampa(gSil.gain, 0, 0.03);
    soltar(atual, 0.05); atual = null;
    for (const p of ambs.values()) p.parar(0.05); ambs.clear();
    if (camadas) { camadas.forEach((c) => c.p.parar(0.05)); camadas = null; }
    aplicarVol(); ligarLaço(); return;
  }
  rampa(gSil.gain, 1, 0.05);
  if (!st.cena) { soltar(atual, s); atual = null; }
  else if (!atual || atual.cena !== st.cena || atual.faixa !== st.faixa) tocarFaixa(st.cena, st.faixa, pos || 0, s);
  for (const [id, p] of ambs) if (!st.ambs.includes(id)) { p.parar(2); ambs.delete(id); }
  for (const id of st.ambs) if (!ambs.has(id)) ambs.set(id, peca(bAmb, FORCA[id], 2.5, SONS[id]));
  aplicarInten(); aplicarVol(); ligarLaço();
}

// abaixa quando alguém fala e, no mestre, passa para a próxima faixa antes do fim
let laço = 0, falaAte = 0, baixo = false;
function ligarLaço() {
  if (laço) return;
  laço = setInterval(() => {
    if (!st.cena && !st.ambs.length) { clearInterval(laço); laço = 0; return; }
    const agora = performance.now();
    if (Voz.alguemFala) falaAte = agora + 900;
    const b = agora < falaAte;
    if (b !== baixo) { baixo = b; rampa(gDuck.gain, b ? VOZ_BAIXA : 1, b ? 0.25 : 1.6); }
    if (Voz.souMestre && atual && !st.sil) {
      const el = atual.el;
      if (isFinite(el.duration) && el.duration > 20 && el.duration - el.currentTime < TROCA + 1.5) {
        const c = cenaDe(st.cena); st.faixa = (st.faixa + 1) % c.faixas.length;
        // cena com uma faixa só recomeça por cima dela mesma
        if (c.faixas.length === 1) { const v = atual; atual = null; tocarFaixa(st.cena, 0, 0, TROCA); soltar(v, TROCA); }
        mudou(0);
      }
    }
  }, 120);
}

// ---------- rede ----------
const posAtual = () => (atual && !st.sil ? atual.el.currentTime || 0 : 0);
const pacote = (pos) => ({ cena: st.cena, faixa: st.faixa, ambs: st.ambs, inten: st.inten, vol: st.vol, sil: st.sil, pos: pos == null ? posAtual() : pos });
function mudou(pos) { aplicar(pos); Voz.mandarTrilha(pacote(pos)); avisar(); }
let tVol = 0;
function mudouLeve() { if (tVol) return; tVol = setTimeout(() => { tVol = 0; Voz.mandarTrilha(pacote()); }, 90); }

function receber(d) {
  if (!d) { encerrar(); return; }
  const c = cenaDe(d.cena), num = (v, p) => (typeof v === 'number' && isFinite(v) ? v : p);
  st = {
    cena: c ? c.id : null, faixa: c ? Math.abs(Math.floor(num(d.faixa, 0))) % c.faixas.length : 0,
    ambs: Array.isArray(d.ambs) ? AMBIENTES.map((a) => a.id).filter((a) => d.ambs.includes(a)) : [],
    inten: lim(num(d.inten, 0), 0, 100), vol: lim(num(d.vol, 60), 0, 100), sil: !!d.sil,
  };
  aplicar(Math.max(0, num(d.pos, 0)));
  avisar();
}
function encerrar() {
  const tocava = st.cena || st.ambs.length;
  st = vazio(); paradas.clear(); erro = ''; emPausa = false;
  if (tocava && ac) aplicar(0, 1.5);
  avisar();
}
const guardarPos = () => { if (st.cena && atual && !st.sil) paradas.set(st.cena, { faixa: st.faixa, pos: posAtual() }); };

export const Trilha = {
  cenas: CENAS, ambientes: AMBIENTES,
  ouvir(fn) { ouvinte = fn; },
  get estado() { return st; },
  get erro() { return erro; },
  get titulo() { const c = cenaDe(st.cena); return c && !st.sil ? c.faixas[st.faixa].titulo : ''; },
  get meuVol() { return meuVol; },

  // ----- controles do mestre -----
  cena(id) {
    if (!Voz.souMestre) return;
    // clicar na cena que está tocando desliga; com erro, tenta de novo
    if (st.cena === id && !st.sil && !erro) { guardarPos(); st.cena = null; st.inten = 0; mudou(0); return; }
    if (erro) { erro = ''; if (atual) { soltar(atual, 0.1); atual = null; } }
    if (st.cena !== id) { guardarPos(); st.inten = 0; }
    const p = paradas.get(id);
    st.cena = id; st.sil = false; st.faixa = p ? p.faixa : 0;
    mudou(p ? p.pos : 0);
  },
  ambiente(id) {
    if (!Voz.souMestre) return;
    // no silêncio, ligar um ambiente traz só ele de volta
    if (st.sil) { st.sil = false; st.cena = null; st.ambs = [id]; st.inten = 0; }
    else st.ambs = st.ambs.includes(id) ? st.ambs.filter((a) => a !== id) : st.ambs.concat([id]);
    mudou(posAtual());
  },
  silencio() {
    if (!Voz.souMestre || !(st.cena || st.ambs.length)) return;
    if (!st.sil) { guardarPos(); st.sil = true; mudou(0); return; }
    const p = paradas.get(st.cena); st.sil = false; mudou(p ? p.pos : 0);
  },
  volume(v) { if (!Voz.souMestre) return; st.vol = lim(v, 0, 100); gravar('qsmp.trilha.vol', st.vol); aplicarVol(); mudouLeve(); avisar(); },
  intensidade(v) { if (!Voz.souMestre) return; st.inten = lim(v, 0, 100); if (ac && !st.sil) aplicarInten(); mudouLeve(); avisar(); },

  // ----- de cada pessoa -----
  meuVolume(v) { meuVol = lim(v, 0, 100); gravar('qsmp.trilha.meuVol', meuVol); aplicarVol(); avisar(); },
  // durante uma tela de pausa a trilha some e volta sozinha depois
  pausa(on) { emPausa = !!on; aplicarVol(1.5); },

  // para testes: o que está soando de verdade neste PC
  medir() { if (ac && !medidor) { medidor = ac.createAnalyser(); medidor.fftSize = 32768; barr.connect(medidor); } let db = null; if (medidor) { const b = new Float32Array(32768); medidor.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; db = Math.round(10 * Math.log10(s / b.length + 1e-12)); } return { db, ctx: ac && ac.state, cena: atual && atual.cena, faixa: atual && atual.faixa, tempo: posAtual(), ambs: [...ambs.keys()], camadas: !!camadas, vol: gVol && gVol.gain.value, duck: gDuck && gDuck.gain.value, sil: gSil && gSil.gain.value }; },
};

Voz.ligarTrilha({
  receber,
  atual: () => (st.cena || st.ambs.length ? pacote() : null),
  audio(a) { surdo = a.surdo; geral = a.geral; if (saida !== a.saida) { saida = a.saida; aplicarSaida(); } aplicarVol(); },
});

window.QSMP_TRILHA = Trilha;
