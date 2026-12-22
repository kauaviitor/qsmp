// Vozes do mestre: efeitos aplicados na voz antes de ela ir para a call.
// Tudo roda no próprio navegador (Web Audio), sem servidor e sem instalar nada.
// Entrada e saída são dois nós fixos; trocar de voz só remonta o meio.

const WORKLET = `
class QPitch extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [{ name: 'ratio', defaultValue: 1, minValue: 0.25, maxValue: 4 }]; }
  constructor() { super(); this.n = 8192; this.b = new Float32Array(this.n); this.w = 0; this.ph = 0; this.W = 1800; }
  ler(d) { let p = this.w - d - 1; while (p < 0) p += this.n; const i = Math.floor(p), f = p - i; return this.b[i % this.n] * (1 - f) + this.b[(i + 1) % this.n] * f; }
  process(ins, outs, prm) {
    const i = ins[0] && ins[0][0], o = outs[0];
    if (!i) return true;
    const r = prm.ratio[0], W = this.W;
    for (let k = 0; k < i.length; k++) {
      this.b[this.w] = i[k];
      this.ph += 1 - r; if (this.ph >= W) this.ph -= W; if (this.ph < 0) this.ph += W;
      const d1 = this.ph, d2 = (this.ph + W / 2) % W;
      const g1 = 1 - Math.abs(2 * d1 / W - 1), g2 = 1 - Math.abs(2 * d2 / W - 1);
      const v = this.ler(d1) * g1 + this.ler(d2) * g2;
      for (let c = 0; c < o.length; c++) o[c][k] = v;
      this.w = (this.w + 1) % this.n;
    }
    return true;
  }
}
registerProcessor('qsmp-pitch', QPitch);

class QReverso extends AudioWorkletProcessor {
  constructor() { super(); this.L = 26000; this.a = new Float32Array(this.L); this.p = new Float32Array(this.L); this.i = 0; }
  process(ins, outs) {
    const i = ins[0] && ins[0][0], o = outs[0];
    if (!i) return true;
    for (let k = 0; k < i.length; k++) {
      this.a[this.i] = i[k];
      const env = Math.sin(Math.PI * this.i / this.L);
      const v = this.p[this.L - 1 - this.i] * env;
      for (let c = 0; c < o.length; c++) o[c][k] = v;
      if (++this.i >= this.L) { const t = this.p; this.p = this.a; this.a = t; this.i = 0; }
    }
    return true;
  }
}
registerProcessor('qsmp-reverso', QReverso);

class QGlitch extends AudioWorkletProcessor {
  constructor() { super(); this.n = 48000; this.b = new Float32Array(this.n); this.w = 0; this.modo = 0; this.resta = 0; this.prox = 12000; this.ini = 0; this.len = 0; this.pos = 0; this.seg = 0; this.cr = 1; }
  process(ins, outs) {
    const i = ins[0] && ins[0][0], o = outs[0];
    if (!i) return true;
    for (let k = 0; k < i.length; k++) {
      this.b[this.w] = i[k];
      let v = i[k];
      if (this.modo === 0 && --this.prox <= 0) {
        const r = Math.random();
        if (r < 0.5) { this.modo = 1; this.len = 2400 + Math.floor(Math.random() * 3600); this.ini = (this.w - this.len + this.n) % this.n; this.pos = 0; this.resta = this.len * (2 + Math.floor(Math.random() * 3)); }
        else if (r < 0.75) { this.modo = 2; this.resta = 2400 + Math.floor(Math.random() * 5000); }
        else { this.modo = 3; this.resta = 6000 + Math.floor(Math.random() * 9000); this.cr = 8 + Math.floor(Math.random() * 16); }
      }
      if (this.modo === 1) { v = this.b[(this.ini + this.pos) % this.n]; if (++this.pos >= this.len) this.pos = 0; }
      else if (this.modo === 2) v = 0;
      else if (this.modo === 3) { if (this.seg++ % this.cr === 0) this.h = Math.round(i[k] * 6) / 6; v = this.h || 0; }
      if (this.modo !== 0 && --this.resta <= 0) { this.modo = 0; this.prox = 9000 + Math.floor(Math.random() * 38000); }
      for (let c = 0; c < o.length; c++) o[c][k] = v;
      this.w = (this.w + 1) % this.n;
    }
    return true;
  }
}
registerProcessor('qsmp-glitch', QGlitch);
`;

const prontos = new WeakMap();
export function preparar(a) {
  if (!prontos.has(a)) {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    prontos.set(a, a.audioWorklet.addModule(url));
  }
  return prontos.get(a);
}

export const VOZES = [
  { id: 'monstro', nome: 'Monstro', desc: 'grave, pesado e rasgado', grupo: 'criaturas' },
  { id: 'possuido', nome: 'Possuído', desc: 'duas vozes de uma vez', grupo: 'criaturas' },
  { id: 'demonio', nome: 'Demônio', desc: 'bem grave, com rosnado', grupo: 'criaturas' },
  { id: 'pequena', nome: 'Criatura pequena', desc: 'aguda, tipo goblin', grupo: 'criaturas' },
  { id: 'enxame', nome: 'Enxame', desc: 'várias vozes juntas', grupo: 'criaturas' },
  { id: 'fantasma', nome: 'Fantasma', desc: 'distante, eco e tremor', grupo: 'sobrenatural' },
  { id: 'sussurro', nome: 'Sussurro da Entidade', desc: 'quase só ar', grupo: 'sobrenatural' },
  { id: 'invertida', nome: 'Voz invertida', desc: 'eco de trás pra frente', grupo: 'sobrenatural' },
  { id: 'glitch', nome: 'Glitch', desc: 'picota e trava', grupo: 'sobrenatural' },
  { id: 'radio', nome: 'Rádio', desc: 'abafado, com chiado', grupo: 'objetos' },
  { id: 'telefone', nome: 'Telefone', desc: 'ligação antiga', grupo: 'objetos' },
  { id: 'fita', nome: 'Gravação antiga', desc: 'fita velha oscilando', grupo: 'objetos' },
  { id: 'altofalante', nome: 'Alto-falante', desc: 'caixa de som de escola', grupo: 'objetos' },
];

// monta a voz `id` entre `ent` e `sai`; devolve uma função que desmonta tudo
export async function montar(a, id, ent, sai) {
  const nos = [], fontes = [];
  const n = (x) => { nos.push(x); return x; };
  const ganho = (v) => { const g = n(a.createGain()); g.gain.value = v; return g; };
  const filtro = (type, f, q, gain) => { const b = n(a.createBiquadFilter()); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (gain != null) b.gain.value = gain; return b; };
  const distorcer = (k) => {
    const w = n(a.createWaveShaper()), N = 2048, c = new Float32Array(N);
    for (let i = 0; i < N; i++) { const x = i * 2 / N - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    w.curve = c; w.oversample = '2x'; return w;
  };
  const ruido = () => {
    const buf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = n(a.createBufferSource()); s.buffer = buf; s.loop = true; s.start(); fontes.push(s); return s;
  };
  const lfo = (f, prof, alvo) => { const o = n(a.createOscillator()); o.frequency.value = f; const g = ganho(prof); o.connect(g); g.connect(alvo); o.start(); fontes.push(o); return o; };
  const reverb = (seg, queda) => {
    const len = Math.floor(a.sampleRate * seg), buf = a.createBuffer(2, len, a.sampleRate);
    for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, queda); }
    const cv = n(a.createConvolver()); cv.buffer = buf; return cv;
  };
  const eco = (t, fb) => { const d = n(a.createDelay(2)); d.delayTime.value = t; const g = ganho(fb); d.connect(g); g.connect(d); return d; };
  const precisaWk = ['monstro', 'possuido', 'demonio', 'pequena', 'enxame', 'fantasma', 'invertida', 'glitch'].includes(id);
  if (precisaWk) await preparar(a);
  const tom = (r) => { const p = n(new AudioWorkletNode(a, 'qsmp-pitch')); p.parameters.get('ratio').value = r; return p; };
  const corrente = (...xs) => { for (let i = 0; i < xs.length - 1; i++) xs[i].connect(xs[i + 1]); return xs[xs.length - 1]; };

  switch (id) {
    case 'monstro': {
      corrente(ent, tom(0.68), filtro('lowshelf', 220, null, 7), distorcer(4), filtro('lowpass', 3600, 0.7), ganho(0.65), sai);
      break;
    }
    case 'possuido': {
      corrente(ent, ganho(0.75), sai);
      corrente(ent, tom(0.58), distorcer(3), filtro('lowpass', 2800, 0.7), ganho(0.7), sai);
      const v = reverb(1.4, 3); corrente(ent, v, ganho(0.25), sai);
      break;
    }
    case 'demonio': {
      const base = corrente(ent, tom(0.52), filtro('lowshelf', 180, null, 9), distorcer(9), filtro('lowpass', 3000, 0.7));
      corrente(base, ganho(0.55), sai);
      const rm = ganho(0); base.connect(rm); lfo(38, 1, rm.gain); corrente(rm, ganho(0.45), sai);
      corrente(base, reverb(1.2, 2.5), ganho(0.3), sai);
      break;
    }
    case 'pequena': {
      corrente(ent, tom(1.6), filtro('highpass', 260, 0.7), filtro('peaking', 2600, 1, 4), ganho(0.95), sai);
      break;
    }
    case 'enxame': {
      corrente(ent, ganho(0.45), sai);
      [[0.78, 0.018], [1.22, 0.031], [0.62, 0.047], [1.45, 0.06]].forEach(([r, t]) => {
        const d = n(a.createDelay(0.2)); d.delayTime.value = t;
        corrente(ent, tom(r), d, ganho(0.42), sai);
      });
      break;
    }
    case 'fantasma': {
      const tr = ganho(0.75); lfo(5.5, 0.3, tr.gain);
      const corpo = corrente(ent, filtro('highpass', 380, 0.7), filtro('lowpass', 5200, 0.7), tom(1.04), tr);
      corrente(corpo, ganho(1.1), sai);
      corrente(corpo, eco(0.32, 0.45), ganho(0.35), sai);
      corrente(corpo, reverb(3.2, 2), ganho(0.6), sai);
      break;
    }
    case 'sussurro': {
      const nz = corrente(ruido(), filtro('highpass', 1800, 0.7));
      const env = ganho(0); nz.connect(env);
      const ctl = corrente(ent, filtro('highpass', 300, 0.7), ganho(3)); ctl.connect(env.gain);
      corrente(env, filtro('lowpass', 7000, 0.7), ganho(0.4), sai);
      corrente(ent, filtro('highpass', 1500, 0.7), ganho(0.45), sai);
      corrente(env, reverb(1.6, 3), ganho(0.35), sai);
      break;
    }
    case 'invertida': {
      corrente(ent, ganho(0.8), sai);
      const rv = corrente(ent, n(new AudioWorkletNode(a, 'qsmp-reverso')), filtro('lowpass', 4500, 0.7));
      corrente(rv, ganho(0.5), sai);
      corrente(rv, reverb(2.2, 2.2), ganho(0.4), sai);
      break;
    }
    case 'glitch': {
      corrente(ent, n(new AudioWorkletNode(a, 'qsmp-glitch')), filtro('highpass', 120, 0.7), ganho(1), sai);
      break;
    }
    case 'radio': {
      corrente(ent, filtro('highpass', 420, 0.9), filtro('lowpass', 2900, 0.9), filtro('peaking', 1600, 1, 5), distorcer(6), ganho(0.7), sai);
      corrente(ruido(), filtro('bandpass', 3000, 0.6), ganho(0.035), sai);
      break;
    }
    case 'telefone': {
      corrente(ent, filtro('highpass', 520, 1), filtro('lowpass', 3300, 1), filtro('peaking', 1400, 1.2, 6), distorcer(2.5), ganho(0.9), sai);
      break;
    }
    case 'fita': {
      const d = n(a.createDelay(0.1)); d.delayTime.value = 0.012; lfo(0.9, 0.0035, d.delayTime); lfo(5.3, 0.0008, d.delayTime);
      corrente(ent, filtro('highpass', 160, 0.7), filtro('lowpass', 4200, 0.7), d, distorcer(1.5), ganho(0.9), sai);
      corrente(ruido(), filtro('highpass', 2500, 0.7), ganho(0.02), sai);
      break;
    }
    case 'altofalante': {
      const c = corrente(ent, filtro('highpass', 620, 0.9), filtro('lowpass', 4200, 0.9), distorcer(3.5), ganho(0.75));
      c.connect(sai);
      corrente(c, eco(0.14, 0.25), ganho(0.25), sai);
      corrente(c, reverb(2.6, 1.8), ganho(0.45), sai);
      break;
    }
    default:
      ent.connect(sai);
  }

  return () => {
    try { ent.disconnect(); } catch (e) {}
    for (const s of fontes) { try { s.stop(); } catch (e) {} }
    for (const x of nos) { try { x.disconnect(); } catch (e) {} }
    ent.connect(sai);
  };
}
