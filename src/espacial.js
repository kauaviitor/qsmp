// Áudio 3D da sessão: a voz de cada jogador sai do lado em que o token dele está e some com a distância.
// Quem faz a conta das posições é a mesa (mesa/voz3.js); aqui ficam só os nós de som, que o src/voz.js usa.
// Também mora aqui o som do lugar: 'mov' (gente conversando em volta) e 'cav' (caverna com eco).

const SONS = new URL('../trilhas/sons/', import.meta.url).href;
export const CHEIO = [0.6, 1.25, 1.8];   // lugar movimentado: pouca gente, normal, lotado
const buses = new WeakMap();

// eco de caverna: três batidas nas paredes e uma cauda longa e grave
function ecoDeCaverna(a) {
  const sr = a.sampleRate, n = Math.floor(sr * 3.4), b = a.createBuffer(2, n, sr);
  for (let c = 0; c < 2; c++) {
    const d = b.getChannelData(c); let v = 0;
    for (let i = 0; i < n; i++) { const t = i / sr, k = Math.min(0.75, 0.25 + t * 0.4); v = v * k + (Math.random() * 2 - 1) * (1 - k); d[i] = t < 0.03 ? 0 : v * Math.exp(-t * 1.9) * 0.5; }
    [[0.17, 0.9], [0.34, 0.6], [0.55, 0.42]].forEach(([t, f], j) => { const ini = Math.floor((t + c * 0.011 * (j + 1)) * sr); for (let i = 0; i < 90; i++) d[ini + i] += f * Math.exp(-i / 18) * (i % 2 ? 0.6 : 1); });
  }
  return b;
}

// o que é um só para todas as vozes: a caverna e a multidão
function bus(a) {
  let x = buses.get(a); if (x) return x;
  const cav = a.createGain(), cv = a.createConvolver(), cavSai = a.createGain(), gente = a.createGain(), abafa = a.createBiquadFilter(), teto = a.createDynamicsCompressor();
  cv.normalize = true; cv.buffer = ecoDeCaverna(a); cavSai.gain.value = 0; cav.connect(cv); cv.connect(cavSai); cavSai.connect(a.destination);
  gente.gain.value = 0; abafa.type = 'lowpass'; abafa.frequency.value = 16000; teto.threshold.value = -9; teto.knee.value = 4; teto.ratio.value = 14; teto.attack.value = 0.003; teto.release.value = 0.2;   // lotado não estoura
  gente.connect(abafa); abafa.connect(teto); teto.connect(a.destination);
  x = { cav, cavSai, gente, abafa, fonte: null, buf: null, para: 0 }; buses.set(a, x); return x;
}

// a voz de uma pessoa: distância e parede (filtro) -> volume -> lado de onde vem
export function cadeia3(a, stream) {
  const B = bus(a), src = a.createMediaStreamSource(stream), f = a.createBiquadFilter(), g = a.createGain(), p = a.createPanner();
  f.type = 'lowpass'; f.frequency.value = 16000; f.Q.value = 0.4; g.gain.value = 0;
  // a distância já vem calculada no volume: o panner só cuida da direção
  p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.rolloffFactor = 0; p.positionX.value = 0; p.positionY.value = 0; p.positionZ.value = -1;
  src.connect(f); f.connect(g); g.connect(p); p.connect(a.destination); g.connect(B.cav);
  return {
    g,
    // x: direita, z: atrás (medidas da mesa, já viradas para a câmera)
    mover(q) { const t = a.currentTime; p.positionX.setTargetAtTime(q.x, t, 0.08); p.positionZ.setTargetAtTime(q.z, t, 0.08); f.frequency.setTargetAtTime(q.f, t, 0.12); },
    fim() { try { src.disconnect(); f.disconnect(); g.disconnect(); p.disconnect(); } catch (e) {} },
  };
}

// o som do lugar em volta de mim. d = { mov, cav (0 a 1), cheio }; vol: volume geral; fundo: meu personagem está desacordado ou o som está abafado
export function lugar(a, d, vol, fundo) {
  const B = bus(a), t = a.currentTime, mov = d ? d.mov * (CHEIO[d.cheio] || CHEIO[1]) * vol : 0;
  B.cavSai.gain.setTargetAtTime(d ? d.cav * 1.1 * (fundo ? 0.3 : 1) : 0, t, 0.4);
  B.gente.gain.setTargetAtTime(mov * (fundo ? 0.4 : 1), t, 0.6); B.abafa.frequency.setTargetAtTime(fundo ? 480 : 16000, t, 0.4);
  if (mov > 0) {
    clearTimeout(B.para); B.para = 0;
    if (!B.fonte) {
      B.fonte = 'vindo';
      (B.buf || (B.buf = fetch(SONS + 'conversas.m4a').then((r) => { if (!r.ok) throw new Error('som ' + r.status); return r.arrayBuffer(); }).then((b) => a.decodeAudioData(b))))
        .then((b) => { if (B.fonte !== 'vindo') return; const s = B.fonte = a.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.05; s.loopEnd = 76.05; /* a gravação é um círculo de 76 s, com sobra nas pontas */ s.connect(B.gente); s.start(0, Math.random() * 70); })
        .catch((e) => { console.warn('QSMP: sem o som das conversas', e); B.fonte = null; B.buf = null; });
    }
  } else if (B.fonte && !B.para) B.para = setTimeout(() => { B.para = 0; const s = B.fonte; B.fonte = null; if (s && s.stop) { try { s.stop(); s.disconnect(); } catch (e) {} } }, 4000);
}
