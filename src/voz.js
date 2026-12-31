// Voz, câmera e tela da sessão, direto entre os PCs (WebRTC), sem servidor.
// O microfone passa por uma cadeia no próprio PC:
//   microfone -> supressão de ruído (IA forte DeepFilterNet3, IA leve RNNoise, do navegador ou nenhuma) -> volume -> portão (detecção de voz / apertar para falar) -> envio
// A mesma cadeia alimenta o medidor e o "ouvir minha voz".
import { joinRoom } from 'trystero';
import { religar } from './religar.js';
import { RnnoiseWorkletNode, loadRnnoise } from '../vendor/noise/index.js';
import { cadeia3, lugar } from './espacial.js';

const APP_ID = 'kauaviitor.github.io/qsmp';
const base = new URL('../vendor/noise/', import.meta.url).href;

let room = null, volta = null, info = null, fimAcao = null, listener = null, fimFn = null, cmdAcao = null, cmdFn = null;
let pausaAcao = null, pausaFn = null, pausaAtual = null;
let trilhaAcao = null, efeitoAcao = null, trilha = null;   // trilha = ligação com src/trilha.js
let cineAcao = null, cineMusAcao = null, cine = null, cineVol = 1, tCine = 0;   // cine = ligação com src/cinematic.js
let mesaAcao = null, mesaImgAcao = null, mesa = null, mesaEspera = [], codigoSala = '';   // mesa = ligação com src/mesa.js
let rolaAcao = null, rolaFn = null;   // dados rolados pela ficha durante a call
// o mestre silenciou alguém para todos (como no Discord): guarda a conta da pessoa, para valer mesmo se ela cair e voltar
let calarAcao = null, calados = new Set(), minhaConta = '';
// o mestre caiu sem encerrar: a sala espera em vez de acabar
const ESPERA = 10 * 60000;
let esperando = 0, tEspera = 0, tArruma = 0, saindo = null; const veio = { trilha: 0, pausa: 0, mesa: 0 };
let cam = null, tela = null;
const pessoas = new Map();   // peerId -> { nome, papel, mic, cam, tela, falando, audio, camStream, telaStream, an }
let euInfo = { nome: '', papel: '' }, euExtra = null;
const trilhaEspera = new Map();
const videoEls = new Map(), refFns = new Map();
let tickFala = 0, tickQual = 0;
let vozFx = null, vozFxDesfaz = null, vozFxFila = Promise.resolve(), meOuvir = false;

// troca a voz do mestre (null = voz normal). Uma troca por vez, na ordem dos cliques.
function trocarVozFx(id) {
  vozFxFila = vozFxFila.then(async () => {
    base_();
    if (vozFxDesfaz) { vozFxDesfaz(); vozFxDesfaz = null; }
    vozFx = null;
    if (id) {
      const fx = await import('./vozfx.js');
      try { pipe.fxIn.disconnect(); } catch (e) {}
      try { vozFxDesfaz = await fx.montar(ctx(), id, pipe.fxIn, pipe.fxOut); vozFx = id; }
      catch (e) { console.warn('QSMP: voz indisponível', e); try { pipe.fxIn.disconnect(); } catch (er) {} pipe.fxIn.connect(pipe.fxOut); }
    }
    notify();
  });
  return vozFxFila;
}

// configurações atuais
let cfg = { input: 'default', output: 'default', inVol: 100, outVol: 100, mode: 'voz', sens: 60, ns: 'ia', echo: true, agc: true, kbps: 128, retorno: false, vols: {} };
let micOn = true, deaf = false;

const notify = () => { if (listener) listener(); requestAnimationFrame(syncVideos); };

function normCfg(vz) {
  const c = Object.assign({}, cfg, vz || {});
  if (!c.ns) c.ns = vz && vz.noise === false ? 'off' : 'ia';
  c.kbps = [64, 96, 128, 160].indexOf(+c.kbps) >= 0 ? +c.kbps : 128;
  c.vols = c.vols || {};
  return c;
}

// ---------- cadeia do microfone ----------
let ac = null, wasm = null;
const pipe = { raw: null, src: null, rn: null, gain: null, an: null, gate: null, dest: null, mon: null, monDest: null, monAudio: null, ok: false, ia: false, forte: false };
let forte = null, forteNao = false;   // forte = o filtro DeepFilterNet3, um só enquanto a página vive (a memória dele não é devolvida); forteNao = este PC não dá conta
let gateAberto = false, gateAte = 0, ptt = false, nivelDb = -100;

function ctx() {
  if (!ac) ac = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' });
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}

// parte fixa: volume -> portão -> saída. A faixa enviada nunca muda, então trocar
// microfone ou supressão não derruba ninguém.
function base_() {
  if (pipe.dest) return;
  const a = ctx();
  pipe.gain = a.createGain();
  pipe.an = a.createAnalyser(); pipe.an.fftSize = 1024; pipe.an.smoothingTimeConstant = 0;
  pipe.gate = a.createGain(); pipe.gate.gain.value = 0;
  pipe.dest = a.createMediaStreamDestination();
  pipe.mon = a.createGain(); pipe.mon.gain.value = 0;
  pipe.monDest = a.createMediaStreamDestination();
  // corta ronco grave, segura picos e deixa o volume mais constante
  pipe.hp = a.createBiquadFilter(); pipe.hp.type = 'highpass'; pipe.hp.frequency.value = 80; pipe.hp.Q.value = 0.7;
  pipe.comp = a.createDynamicsCompressor();
  pipe.comp.threshold.value = -24; pipe.comp.knee.value = 12; pipe.comp.ratio.value = 3; pipe.comp.attack.value = 0.005; pipe.comp.release.value = 0.2;
  // atraso curto: o portão abre antes da voz chegar, então o começo das palavras não é cortado
  pipe.delay = a.createDelay(0.2); pipe.delay.delayTime.value = 0.04;
  pipe.gain.connect(pipe.hp); pipe.hp.connect(pipe.comp);
  pipe.cru = a.createAnalyser(); pipe.cru.fftSize = 1024; pipe.cru.smoothingTimeConstant = 0; pipe.hp.connect(pipe.cru);   // antes do compressor: o medidor de barulho precisa da diferença entre sussurro e grito
  pipe.comp.connect(pipe.an);
  // vozes do mestre (src/vozfx.js) entram entre o atraso e o portão
  pipe.fxIn = a.createGain(); pipe.fxOut = a.createGain();
  pipe.comp.connect(pipe.delay); pipe.delay.connect(pipe.fxIn); pipe.fxIn.connect(pipe.fxOut); pipe.fxOut.connect(pipe.gate);
  pipe.gate.connect(pipe.dest);
  pipe.gate.connect(pipe.mon);
  pipe.mon.connect(pipe.monDest);
  pipe.monAudio = new Audio(); pipe.monAudio.autoplay = true; pipe.monAudio.srcObject = pipe.monDest.stream;
  aplicarSaida(pipe.monAudio);
}

async function abrirMic() {
  base_();
  fecharFrente();
  const c = cfg;
  const raw = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: c.input && c.input !== 'default' ? { exact: c.input } : undefined,
      echoCancellation: !!c.echo,
      autoGainControl: !!c.agc,
      noiseSuppression: c.ns === 'nav',
      channelCount: 1,
      sampleRate: 48000,
      sampleSize: 16,
    },
  });
  const a = ctx();
  pipe.raw = raw;
  pipe.src = a.createMediaStreamSource(raw);
  pipe.ia = pipe.forte = false;
  let no = pipe.src;
  // o microfone entra na hora pela IA leve; a forte são 12 MB na primeira vez e assume quando terminar de baixar
  if (c.ns === 'ia' && !forteNao) { if (forte && forte.pronto) { no.connect(forte.node); no = forte.node; pipe.ia = pipe.forte = true; } else prepararForte(); }
  if (!pipe.forte && (c.ns === 'ia' || c.ns === 'leve')) {
    try {
      if (!wasm) {
        wasm = await loadRnnoise({ url: base + 'rnnoise.wasm', simdUrl: base + 'rnnoise_simd.wasm' });
        await a.audioWorklet.addModule(base + 'rnnoiseWorklet.js');
      }
      pipe.rn = new RnnoiseWorkletNode(a, { wasmBinary: wasm, maxChannels: 1 });
      no.connect(pipe.rn); no = pipe.rn; pipe.ia = true;
    } catch (e) {
      console.warn('QSMP: RNNoise indisponível', e);
      pipe.rn = null;
    }
  }
  no.connect(pipe.gain);
  pipe.ok = true;
  aplicarAjustes();
  laçoPortao();
}

// ---------- supressão forte (DeepFilterNet3, em vendor/dfn) ----------
function prepararForte() {
  if (forte || forteNao) return;
  const f = forte = { node: null, pronto: false };
  (async () => {
    const { createDeepFilterNetAudioWorklet } = await import('../vendor/dfn/index.js');
    const x = await createDeepFilterNetAudioWorklet(ctx(), { pauseGateLookaheadFrames: 1, onOverload: () => largarForte('PC sem folga') });
    f.node = x.node; await x.ready; f.pronto = true;
    if (pipe.ok && cfg.ns === 'ia') usarForte();
  })().catch((e) => { largarForte(e); });
}
// entra no lugar da leve sem reabrir o microfone
function usarForte() {
  if (!pipe.src || pipe.forte || !forte || !forte.pronto) return;
  try { pipe.src.disconnect(); } catch (e) {}
  if (pipe.rn) { try { pipe.rn.disconnect(); pipe.rn.destroy(); } catch (e) {} pipe.rn = null; }
  pipe.src.connect(forte.node); forte.node.connect(pipe.gain); pipe.ia = pipe.forte = true; notify();
}
// não carregou ou o PC não acompanha: volta para a leve e não tenta de novo até recarregar a página
function largarForte(motivo) {
  console.warn('QSMP: supressão forte desligada', motivo); forteNao = true;
  const usava = pipe.forte; if (forte && forte.node) { try { forte.node.disconnect(); } catch (e) {} } forte = null;
  if (usava && pipe.ok) abrirMic().then(notify).catch((e) => console.warn(e)); else notify();
}

function fecharFrente() {
  if (forte && forte.node) { try { forte.node.disconnect(); } catch (e) {} }
  if (pipe.rn) { try { pipe.rn.disconnect(); pipe.rn.destroy(); } catch (e) {} pipe.rn = null; }
  if (pipe.src) { try { pipe.src.disconnect(); } catch (e) {} pipe.src = null; }
  if (pipe.raw) { pipe.raw.getTracks().forEach((t) => t.stop()); pipe.raw = null; }
  pipe.ok = false; pipe.ia = pipe.forte = false;
}

function aplicarAjustes() {
  if (!pipe.gain) return;
  const t = ctx().currentTime;
  pipe.gain.gain.setTargetAtTime(Math.max(0, cfg.inVol) / 100, t, 0.02);
  pipe.mon.gain.setTargetAtTime(cfg.retorno || meOuvir ? 1 : 0, t, 0.02);
  if (pipe.monAudio) pipe.monAudio.volume = Math.min(1, cfg.outVol / 100);
}

// limiar da detecção de voz: sensibilidade 100 abre com quase nada, 0 só com voz alta
const limiarDb = () => -75 + (100 - cfg.sens) * 0.55;

// ---------- medidor de barulho (cenas de furtividade) ----------
// 50 é a fala normal da própria pessoa, aprendida enquanto o medidor está desligado. Assim um microfone alto não vira grito
let falaNormal = -26, potencia = 1e-9, medindo = false, bufCru = null;
try { const v = parseFloat(localStorage.getItem('qsmp.voz.normal')); if (v > -60 && v < -5) falaNormal = v; } catch (e) {}
function ouvirBarulho() {
  bufCru = bufCru || new Float32Array(1024); pipe.cru.getFloatTimeDomainData(bufCru);
  let s = 0; for (let i = 0; i < bufCru.length; i++) s += bufCru[i] * bufCru[i];
  s /= bufCru.length; potencia += (s - potencia) * (s > potencia ? 0.22 : 0.05);
  if (!medindo && room && gateAberto && nivelDb > limiarDb()) falaNormal = Math.max(-50, Math.min(-10, falaNormal + (10 * Math.log10(potencia + 1e-12) - falaNormal) * 0.002));
}
const barulhoAgora = () => (pipe.ok && gateAberto ? Math.max(0, Math.min(100, Math.round(50 + (10 * Math.log10(potencia + 1e-12) - falaNormal) * 2.4))) : 0);

let laçoAtivo = false, gravando = false;
function laçoPortao() {
  if (laçoAtivo) return;
  laçoAtivo = true;
  const buf = new Float32Array(1024);
  const passo = () => {
    if (!pipe.ok) { laçoAtivo = false; return; }
    pipe.an.getFloatTimeDomainData(buf);
    let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
    nivelDb = 10 * Math.log10(s / buf.length + 1e-12);
    ouvirBarulho();
    const agora = performance.now();
    let abrir;
    if (!micOn || gravando || euCalado()) abrir = false;
    else if (cfg.mode === 'ptt') abrir = ptt;
    else {
      if (nivelDb > limiarDb()) gateAte = agora + 450;
      abrir = agora < gateAte;
    }
    if (abrir !== gateAberto) {
      gateAberto = abrir;
      pipe.gate.gain.setTargetAtTime(abrir ? 1 : 0, ctx().currentTime, abrir ? 0.004 : 0.09);
      notify();
    }
    setTimeout(passo, 20);
  };
  passo();
}

// apertar para falar: segure V (fora de campos de texto)
const digitando = (e) => { const t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); };
window.addEventListener('keydown', (e) => { if ((e.key === 'v' || e.key === 'V') && !digitando(e) && !e.repeat) ptt = true; });
window.addEventListener('keyup', (e) => { if (e.key === 'v' || e.key === 'V') ptt = false; });
window.addEventListener('blur', () => { ptt = false; });

function aplicarSaida(el) {
  if (!el || !el.setSinkId) return;
  el.setSinkId(cfg.output && cfg.output !== 'default' ? cfg.output : '').catch(() => {});
}

// ---------- pessoas que falam ----------
function analisador(stream) {
  try {
    const an = ctx().createAnalyser(); an.fftSize = 512;
    ctx().createMediaStreamSource(stream).connect(an);
    return { an, buf: new Float32Array(an.fftSize) };
  } catch (e) { return null; }
}
const db = (a) => { if (!a) return -100; a.an.getFloatTimeDomainData(a.buf); let s = 0; for (let i = 0; i < a.buf.length; i++) s += a.buf[i] * a.buf[i]; return 10 * Math.log10(s / a.buf.length + 1e-12); };

function laçoFala() {
  if (!room) return;
  let mudou = false;
  for (const p of pessoas.values()) {
    const v = p.mic !== false && db(p.an) > -55;
    if (v !== p.falando) { p.falando = v; mudou = true; }
  }
  if (mudou) notify();
  tickFala = setTimeout(laçoFala, 120);
}

// ligação no celular durante a sessão: quem está de fora não ouve o mestre nem quem está falando com ele,
// e o mestre só ouve essa pessoa. null = todo mundo se ouve
let segredo = null;
const emailDe = (p) => { for (const [id, x] of pessoas) if (x === p) { const e = window.QSMP_REDE && window.QSMP_REDE.emailDoPar(codigoSala, id); if (e) return e; } return (p.extra && p.extra.como && p.extra.como.email) || ''; };
const forado = (p) => !!segredo && (segredo.so ? emailDe(p) !== segredo.so : p.papel === 'MESTRE' || emailDe(p) === segredo.mudos);
// conta da pessoa: e-mail, ou o nome quando o e-mail não chegou
const contaDe = (p) => emailDe(p) || p.email || ('nome:' + (p.nome || ''));
const euCalado = () => !!room && euInfo.papel !== 'MESTRE' && calados.has(minhaConta || ('nome:' + euInfo.nome));
const calado = (p) => p.papel !== 'MESTRE' && calados.has(contaDe(p));
function receberCalados(lista) {
  const antes = euCalado();
  calados = new Set((Array.isArray(lista) ? lista : []).filter((x) => typeof x === 'string').slice(0, 200).map((x) => x.slice(0, 200)));
  for (const p of pessoas.values()) if (p.audio) { p.audio.volume = volAgora(p); molhar(p); }
  if (antes !== euCalado() && info) info.send(meuEstado());
  notify();
}
// áudio 3D (mesa/voz3.js): null desligado, ou { l: { peerId: { g, x, z, f } }, amb }. Só entre jogadores: o mestre e quem assiste ouvem todos, e todos ouvem o mestre
let esp = null;
const no3d = (p) => !!esp && euInfo.papel === 'JOGADOR' && p.papel === 'JOGADOR';
const perto = (p) => (no3d(p) && p.esp ? p.esp.g : 1);
function volPessoa(p) {
  if (forado(p) || calado(p)) return 0;
  const v = cfg.vols[p.nome];
  return Math.min(1, (cfg.outVol / 100) * ((v == null ? 100 : v) / 100)) * cineVol * perto(p);
}
// durante uma cinematic as vozes e o som da tela abaixam aos poucos, e voltam depois
function baixarVozes(on) {
  clearInterval(tCine);
  tCine = setInterval(() => {
    cineVol = Math.max(0.12, Math.min(1, cineVol + (on ? -0.05 : 0.04)));
    if (cineVol === 1 || (on && cineVol === 0.12)) clearInterval(tCine);
    for (const p of pessoas.values()) {
      if (p.audio) p.audio.volume = volAgora(p);
      if (p.telaAudio) p.telaAudio.volume = Math.min(1, cfg.outVol / 100) * cineVol;
    }
  }, 50);
}
// Jeitos de ouvir os outros, só neste PC. O som normal some por baixo e a fala passa por um filtro:
//   agua = som abafado que o mestre liga (desmaio, explosão), vale para todas as vozes
//   fundo = meu personagem está desacordado; longe = está com a vida baixa. A voz do mestre continua limpa, para ele poder narrar
let abafado = false, ouvido = '', tSeco = 0, tLimpa = 0;
//   3d = a voz vem do lado do token (src/espacial.js)
const FORCA = { agua: 1.3, fundo: 2.2, longe: 1.1, '3d': 1.15 };
const modoDe = (p) => (abafado ? 'agua' : (p.papel && p.papel !== 'MESTRE' && ouvido) || (no3d(p) && p.esp ? '3d' : ''));
const volAgora = (p) => volPessoa(p) * (p.seco == null ? 1 : p.seco);
function cadeia(a, modo, stream) {
  if (modo === '3d') return cadeia3(a, stream);
  const src = a.createMediaStreamSource(stream), g = a.createGain(), fontes = []; g.gain.value = 0; g.connect(a.destination);
  const filtro = (tipo, hz) => { const f = a.createBiquadFilter(); f.type = tipo; f.frequency.value = hz; f.Q.value = 0.6; return f; };
  if (modo === 'longe') {
    // do outro lado de um lugar vazio: pouca fala direta e muito eco
    const alto = filtro('highpass', 260), baixo = filtro('lowpass', 2300), dir = a.createGain(), eco = a.createConvolver(), n = Math.floor(a.sampleRate * 1.8), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    eco.buffer = b; dir.gain.value = 0.3; src.connect(alto); alto.connect(baixo); baixo.connect(dir); dir.connect(g); baixo.connect(eco); eco.connect(g);
  } else if (modo === 'fundo') {
    // debaixo d'água: só o grave passa, e balança devagar
    const f1 = filtro('lowpass', 430), f2 = filtro('lowpass', 430), at = a.createDelay(0.1), lfo = a.createOscillator(), prof = a.createGain();
    at.delayTime.value = 0.02; lfo.frequency.value = 0.6; prof.gain.value = 0.005; lfo.connect(prof); prof.connect(at.delayTime); lfo.start(); fontes.push(lfo);
    src.connect(f1); f1.connect(f2); f2.connect(at); at.connect(g);
  } else { const f = filtro('lowpass', 520); src.connect(f); f.connect(g); }
  return { g, fim() { try { src.disconnect(); g.disconnect(); fontes.forEach((x) => x.stop()); } catch (e) {} } };
}
function molhar(p) {
  if (!p.audio || !p.audio.srcObject) return;
  const m = modoDe(p);
  try {
    if (m && !(p.ab && p.ab[m])) { (p.ab = p.ab || {})[m] = cadeia(ctx(), m, p.audio.srcObject); if (m === '3d') p.ab[m].mover(p.esp); }   // volta de outro efeito já no lugar certo
    for (const k in p.ab || {}) p.ab[k].g.gain.setTargetAtTime(k === m && !deaf ? volPessoa(p) * FORCA[k] : 0, ctx().currentTime, deaf ? 0.03 : k === m ? 0.3 : 0.8);
  } catch (e) {}
  if (alvoSeco(p) !== (p.seco == null ? 1 : p.seco)) andarSeco();
}
// só cala o som normal se o filtrado estiver mesmo tocando: ninguém fica mudo por engano
const alvoSeco = (p) => { const m = modoDe(p); return m && p.ab && p.ab[m] && ac && ac.state === 'running' ? 0 : 1; };
function secar(p, menos) { for (const k in p.ab || {}) if (k !== menos) { p.ab[k].fim(); delete p.ab[k]; } }
function andarSeco() {
  if (tSeco) return;
  tSeco = setInterval(() => {
    let falta = false;
    for (const p of pessoas.values()) {
      const de = p.seco == null ? 1 : p.seco, para = alvoSeco(p); if (de === para) continue;
      p.seco = para ? Math.min(1, de + 0.02) : Math.max(0, de - 0.06); if (p.seco !== para) falta = true;
      if (p.audio) p.audio.volume = volAgora(p);
    }
    if (falta) return;
    clearInterval(tSeco); tSeco = 0; clearTimeout(tLimpa); tLimpa = setTimeout(() => { for (const p of pessoas.values()) secar(p, modoDe(p)); }, 3500);
  }, 50);
}
function mudarOuvido() {
  if ((abafado || ouvido || esp) && ctx().setSinkId) ctx().setSinkId(cfg.output && cfg.output !== 'default' ? cfg.output : '').catch(() => {});
  for (const p of pessoas.values()) molhar(p);
  somDoLugar();
}
function somDoLugar() { if (ac) lugar(ac, esp && euInfo.papel === 'JOGADOR' ? esp.amb : null, deaf ? 0 : Math.min(1, cfg.outVol / 100) * cineVol, abafado || ouvido === 'fundo'); }
function porEspaco(d) {
  const antes = esp; if (!d && !antes) return; esp = d || null;
  for (const [id, p] of pessoas) {
    const n = (esp && esp.l[id]) || null, v = p.esp, mudou = !n !== !v || (n && (Math.abs(n.g - v.g) > 0.004 || Math.abs(n.x - v.x) + Math.abs(n.z - v.z) > 0.01 || Math.abs(n.f - v.f) > 60));
    if (!mudou) continue; p.esp = n; if (p.audio) p.audio.volume = volAgora(p); molhar(p); if (n && p.ab && p.ab['3d']) p.ab['3d'].mover(n);
  }
  if (!antes !== !esp) mudarOuvido(); else somDoLugar();
}
function abafarVozes(on) { if (on === abafado) return; abafado = on; mudarOuvido(); }
function tocar(p) {
  if (!p.audio) { p.audio = new Audio(); p.audio.autoplay = true; aplicarSaida(p.audio); }
  p.audio.muted = deaf; p.audio.volume = volAgora(p); molhar(p);
}
function avisarTrilha() { if (trilha) trilha.audio({ surdo: deaf, geral: Math.min(1, cfg.outVol / 100), saida: cfg.output }); }
function atualizarSaidas() {
  avisarTrilha();
  for (const p of pessoas.values()) {
    if (p.audio) { p.audio.muted = deaf; p.audio.volume = volAgora(p); molhar(p); }
    if (p.telaAudio) { p.telaAudio.muted = deaf; p.telaAudio.volume = Math.min(1, cfg.outVol / 100) * cineVol; }
  }
  somDoLugar();
}

// ---------- qualidade dos envios ----------
function ajustarQualidade() {
  if (!room) return;
  const peers = room.getPeers();
  // cada pessoa recebe uma cópia da tela: divide a banda de envio para não engasgar
  const n = Math.max(1, Object.keys(peers).length);
  const telaBps = Math.round(Math.max(2500000, Math.min(8000000, 14000000 / n)) / 100000) * 100000;
  for (const id in peers) {
    const pc = peers[id].connection; if (!pc) continue;
    for (const s of pc.getSenders()) {
      const t = s.track; if (!t) continue;
      const p = s.getParameters(); if (!p.encodings || !p.encodings.length) continue;
      const e = p.encodings[0];
      let quer;
      if (t.kind === 'audio') quer = { maxBitrate: cfg.kbps * 1000, priority: 'high', networkPriority: 'high' };
      else if (tela && tela.getVideoTracks()[0] === t) quer = { maxBitrate: telaBps, maxFramerate: 60 };
      else quer = { maxBitrate: 1500000, maxFramerate: 30 };
      if (Object.keys(quer).every((k) => e[k] === quer[k])) continue;
      Object.assign(e, quer);
      // 'balanced': em rede ruim baixa um pouco a resolução em vez de travar os quadros
      if (t.kind === 'video' && tela && tela.getVideoTracks()[0] === t) p.degradationPreference = 'balanced';
      s.setParameters(p).catch(() => {});
    }
  }
}

function meuEstado() { return { nome: euInfo.nome, papel: euInfo.papel, email: minhaConta, mic: micOn && pipe.ok && !euCalado(), cam: !!cam, tela: !!tela, extra: euExtra }; }

async function mandarStreams(target) {
  const opt = target ? { target } : {};
  if (pipe.dest) await room.addStream(pipe.dest.stream, Object.assign({ metadata: { tipo: 'mic' } }, opt));
  if (cam) await room.addStream(cam, Object.assign({ metadata: { tipo: 'cam' } }, opt));
  if (tela) await room.addStream(tela, Object.assign({ metadata: { tipo: 'tela' } }, opt));
  setTimeout(ajustarQualidade, 600);
}

// ---------- vídeo nos <video> ----------
function syncVideos() {
  for (const [k, el] of videoEls) {
    const [id, fonte] = k.split('|');
    let s = null;
    if (id === 'eu') s = fonte === 'tela' ? tela : cam;
    else { const p = pessoas.get(id); s = p ? (fonte === 'tela' ? p.telaStream : p.camStream) : null; }
    if (el.srcObject !== s) el.srcObject = s;
  }
}

function mandarMesa(acao, d, peerId, metadata) {
  if (!acao) return;
  let target = peerId;
  if (euInfo.papel !== 'MESTRE') { target = [...pessoas].filter(([, p]) => p.papel === 'MESTRE').map(([id]) => id); if (!target.length) return; }
  Promise.resolve(acao.send(d, Object.assign(target ? { target } : {}, metadata ? { metadata } : {}))).catch(() => {});
}

// ---------- queda do mestre ----------
const temMestre = () => [...pessoas.values()].some((p) => p.papel === 'MESTRE');
function mestreCaiu() {
  if (!room || euInfo.papel === 'MESTRE' || esperando || temMestre()) return;
  esperando = Date.now(); clearTimeout(tEspera); tEspera = setTimeout(() => Voz.desistirDaEspera(), ESPERA); notify();
}
// voltou: o que ele não mandou de novo (som, tela de pausa, mapa) era da página que caiu
function mestreVoltou() {
  esperando = 0; clearTimeout(tEspera); const desde = performance.now() - 3000;
  clearTimeout(tArruma); tArruma = setTimeout(() => {
    if (!room || !temMestre()) return;
    if (veio.trilha < desde && trilha) trilha.receber(null);
    if (veio.pausa < desde && pausaAtual) { pausaAtual = null; if (pausaFn) pausaFn(null); }
    if (veio.mesa < desde && mesa) mesa.acabou();
  }, 9000);
}
function largar(peerId) {
  const p = pessoas.get(peerId); if (!p) return;
  secar(p);
  if (p.audio) { p.audio.pause(); p.audio.srcObject = null; }
  if (p.telaAudio) { p.telaAudio.pause(); p.telaAudio.srcObject = null; }
  pessoas.delete(peerId);
  if (mesa) mesa.saiu(peerId);
}

export const Voz = {
  get esperando() { return esperando; },
  desistirDaEspera() { if (esperando && room && fimFn) { esperando = 0; fimFn(); } },
  get on() { return !!room; },
  get ruidoIA() { return pipe.ia; },
  get ruidoForte() { return pipe.forte ? 'sim' : forteNao ? 'nao' : 'vindo'; },
  get temMic() { return pipe.ok; },
  get extra() { return euExtra; },
  get testando() { return !room && pipe.ok; },
  ouvir(fn) { listener = fn; },
  // o mestre encerrou ou saiu: a sessão acaba para quem é jogador
  aoFim(fn) { fimFn = fn; },
  // comandos do mestre para um jogador (ex.: mudar vida e sanidade)
  aoComando(fn) { cmdFn = fn; },
  comando(peerId, dados) { if (cmdAcao && euInfo.papel === 'MESTRE') cmdAcao.send(dados, { target: peerId }); },
  // pausa na tela (o mestre cobre a tela de todo mundo enquanto arruma algo)
  aoPausa(fn) { pausaFn = fn; },
  pausa(id) {
    if (euInfo.papel !== 'MESTRE') return;
    pausaAtual = id ? { id: String(id), t: Date.now() } : null;
    if (pausaAcao) pausaAcao.send(pausaAtual || { id: null });
    if (pausaFn) pausaFn(pausaAtual);
  },
  get pausaAtual() { return pausaAtual; },
  // trilha sonora: o mestre manda o estado, cada PC toca o próprio som
  ligarTrilha(t) { trilha = t; avisarTrilha(); },
  mandarTrilha(d) { if (trilhaAcao && euInfo.papel === 'MESTRE') trilhaAcao.send(d); },
  // efeitos: o mestre solta um som para todos ou para uma pessoa; o dado vale para qualquer um
  mandarEfeito(d, peerId) { if (efeitoAcao && (euInfo.papel === 'MESTRE' || d.tipo === 'dado')) efeitoAcao.send(d, peerId ? { target: peerId } : {}); },
  // dados rolados pela ficha: todo mundo na call vê. Os do mestre saem daqui sem número nenhum
  aoRolagem(fn) { rolaFn = fn; },
  mandarRolagem(d) { if (rolaAcao) rolaAcao.send(euInfo.papel === 'MESTRE' ? { oculto: true, mapa: !!d.mapa } : d); },
  abafar(on) { abafarVozes(!!on); },
  // como o meu personagem ouve os outros: '' normal, 'fundo' desacordado, 'longe' com a vida baixa
  ouvido(m) { if (m === ouvido) return; ouvido = m; mudarOuvido(); },
  // áudio 3D e medidor de barulho: quem chama é a mesa de mapas
  espaco(d) { porEspaco(d); },
  quem() { return [...pessoas].map(([id, p]) => ({ id, papel: p.papel, email: emailDe(p) || p.email || '' })); },
  barulho(medir) { if (!!medir !== medindo) { medindo = !!medir; if (medindo) { try { localStorage.setItem('qsmp.voz.normal', falaNormal.toFixed(1)); } catch (e) {} } } return { v: barulhoAgora(), mudo: !pipe.ok || !micOn || euCalado() }; },
  // cinematic: o mestre manda a cena para todos (ou para uma pessoa); o jogador só responde que está pronto
  ligarCine(c) { cine = c; },
  mandarCine(d, peerId) { if (cineAcao) cineAcao.send(d, peerId ? { target: peerId } : {}); },
  mandarMusicaCine(pcm, peerId) { return cineMusAcao && euInfo.papel === 'MESTRE' ? cineMusAcao.send(pcm, { target: peerId }) : null; },
  baixarVozes(on) { baixarVozes(!!on); },
  // mesa de mapas: o mestre manda para todos (ou para uma pessoa); o jogador só fala com o mestre
  ligarMesa(m) { mesa = m; },
  mandarMesa(d, peerId) { mandarMesa(mesaAcao, d, peerId); },
  mandarMesaArq(buf, metadata, peerId) { mandarMesa(mesaImgAcao, buf, peerId, metadata); },
  get codigo() { return codigoSala; },
  get saidaSom() { return { surdo: deaf, geral: Math.min(1, cfg.outVol / 100), saida: cfg.output }; },
  get souMestre() { return !!room && euInfo.papel === 'MESTRE'; },
  get alguemFala() { if (!room) return false; if (gateAberto && micOn) return true; for (const p of pessoas.values()) if (p.falando && perto(p) > 0.02) return true; return false; },
  // durante a pausa o som da tela compartilhada fica mudo
  mutarTela(on) { for (const p of pessoas.values()) if (p.telaAudio) p.telaAudio.muted = !!on; },

  // nível do microfone para o medidor: 0 a 100, limiar e se está transmitindo
  medidor() {
    const pct = (d) => Math.max(0, Math.min(100, Math.round((d + 80) / 80 * 100)));
    return { nivel: pipe.ok ? pct(nivelDb) : 0, limiar: pct(limiarDb()), aberto: gateAberto };
  },

  // muda configurações; só refaz o microfone quando precisa
  async configurar(vz) {
    const antes = cfg;
    cfg = normCfg(vz);
    aplicarAjustes();
    if (antes.output !== cfg.output) { aplicarSaida(pipe.monAudio); for (const p of pessoas.values()) { aplicarSaida(p.audio); aplicarSaida(p.telaAudio); } }
    atualizarSaidas();
    if (antes.kbps !== cfg.kbps) ajustarQualidade();
    const refazer = ['input', 'ns', 'echo', 'agc'].some((k) => antes[k] !== cfg[k]);
    if (refazer && pipe.ok) { await abrirMic(); if (info) info.send(meuEstado()); }
    notify();
  },

  // testar o microfone fora da sessão
  async testar(vz) { cfg = normCfg(vz); micOn = true; await abrirMic(); notify(); },
  pararTeste() { if (room) return; fecharFrente(); gateAberto = false; notify(); },

  async entrar(codigo, nome, papel, vz, email) {
    if (room) await Voz.sair();
    if (saindo) await saindo;
    cfg = normCfg(vz);
    euInfo = { nome, papel }; euExtra = null; minhaConta = typeof email === 'string' ? email : ''; calados = new Set();
    // o mestre que deu F5 continua com os mesmos silenciados
    if (papel === 'MESTRE') { try { const g = JSON.parse(sessionStorage.getItem('qsmp.calados.' + codigo) || '[]'); if (Array.isArray(g)) calados = new Set(g.filter((x) => typeof x === 'string')); } catch (e) {} } micOn = papel !== 'ESPECTADOR'; deaf = false;
    base_(); avisarTrilha();
    // sem microfone a pessoa ainda entra para ouvir e ver a tela
    let erroMic = null;
    if (!pipe.ok && micOn) { try { await abrirMic(); } /* quem só assiste entra calado, e o navegador só pede o microfone se a pessoa apertar o botão */ catch (e) { erroMic = e; micOn = false; } }
    room = joinRoom({ appId: APP_ID, password: codigo }, 'voz-' + codigo); volta = religar(room);
    const estado = room.makeAction('estado');
    info = estado;
    fimAcao = room.makeAction('fim');
    const acabou = () => { if (euInfo.papel !== 'MESTRE' && room && fimFn) fimFn(); };
    fimAcao.onMessage(acabou);
    cmdAcao = room.makeAction('cmd');
    cmdAcao.onMessage((d, { peerId }) => { const p = pessoas.get(peerId); if (p && p.papel === 'MESTRE' && cmdFn) cmdFn(d); });
    pausaAcao = room.makeAction('pausa');
    pausaAcao.onMessage((d, { peerId }) => {
      const p = pessoas.get(peerId); if (!p || p.papel !== 'MESTRE' || !d) return;
      veio.pausa = performance.now();
      pausaAtual = d.id ? { id: String(d.id).slice(0, 40), t: typeof d.t === 'number' && isFinite(d.t) ? d.t : Date.now() } : null;
      if (pausaFn) pausaFn(pausaAtual);
    });
    trilhaAcao = room.makeAction('trilha');
    trilhaAcao.onMessage((d, { peerId }) => {
      const p = pessoas.get(peerId); if (!d || euInfo.papel === 'MESTRE') return;
      veio.trilha = performance.now();
      // chegou antes de eu saber quem é: guarda até o estado dele chegar
      if (!p || !p.papel) { trilhaEspera.set(peerId, d); return; }
      if (p.papel === 'MESTRE' && trilha) trilha.receber(d);
    });
    efeitoAcao = room.makeAction('efeito');
    efeitoAcao.onMessage((d, { peerId }) => { const p = pessoas.get(peerId); if (d && p && p.papel && trilha) trilha.efeito(d, p.papel === 'MESTRE' && euInfo.papel !== 'MESTRE'); });
    cineAcao = room.makeAction('cine');
    cineAcao.onMessage((d, { peerId }) => {
      const p = pessoas.get(peerId); if (!d || !p || !p.papel || !cine) return;
      if (euInfo.papel === 'MESTRE') cine.resposta(d, peerId); else if (p.papel === 'MESTRE') cine.receber(d, peerId);
    });
    cineMusAcao = room.makeAction('cinemus');
    cineMusAcao.onMessage((d, { peerId }) => { const p = pessoas.get(peerId); if (p && p.papel === 'MESTRE' && euInfo.papel !== 'MESTRE' && cine) cine.musica(d, peerId); });
    calarAcao = room.makeAction('calar');
    calarAcao.onMessage((d, { peerId }) => { const p = pessoas.get(peerId); if (d && p && p.papel === 'MESTRE' && euInfo.papel !== 'MESTRE') receberCalados(d.lista); });
    rolaAcao = room.makeAction('rola');
    rolaAcao.onMessage((d, { peerId }) => { const p = pessoas.get(peerId); if (d && p && p.papel && rolaFn) rolaFn(p.papel === 'MESTRE' ? { oculto: true, mapa: d.mapa === true } : d, p); });
    codigoSala = codigo;
    mesaAcao = room.makeAction('mesa');
    mesaAcao.onMessage((d, { peerId }) => {
      const p = pessoas.get(peerId); if (!d || !mesa) return;
      veio.mesa = performance.now();
      if (!p || !p.papel) { if (mesaEspera.length < 200) mesaEspera.push([d, peerId]); return; }
      if ((p.papel === 'MESTRE') !== (euInfo.papel === 'MESTRE')) mesa.receber(d, peerId);
    });
    mesaImgAcao = room.makeAction('mesaimg');
    mesaImgAcao.onMessage((d, { peerId, metadata }) => {
      const p = pessoas.get(peerId); if (!d || !mesa || !p || (p.papel === 'MESTRE') === (euInfo.papel === 'MESTRE')) return;
      mesa.arquivo(ArrayBuffer.isView(d) ? d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) : d, metadata, peerId);
    });
    room.onPeerJoin(({ peerId }) => {
      volta.voltou(peerId);
      pessoas.set(peerId, pessoas.get(peerId) || { nome: '...', papel: '', mic: true, cam: false, tela: false, falando: false });
      estado.send(meuEstado(), { target: peerId });
      if (euInfo.papel === 'MESTRE' && pausaAtual) setTimeout(() => { if (pausaAcao && pausaAtual && pessoas.has(peerId)) pausaAcao.send(pausaAtual, { target: peerId }); }, 1500);
      if (euInfo.papel === 'MESTRE') setTimeout(() => { const d = trilha && trilha.atual(); if (trilhaAcao && d && pessoas.has(peerId)) trilhaAcao.send(d, { target: peerId }); }, 1200);
      if (euInfo.papel === 'MESTRE') setTimeout(() => { if (mesa && pessoas.has(peerId)) mesa.entrou(peerId); }, 1400);
      if (euInfo.papel === 'MESTRE' && calados.size) setTimeout(() => { if (calarAcao && pessoas.has(peerId)) calarAcao.send({ lista: [...calados] }, { target: peerId }); }, 1000);
      mandarStreams(peerId);
      notify();
    });
    room.onPeerLeave(({ peerId }) => {
      if (volta) volta.caiu(peerId);
      const p = pessoas.get(peerId);
      if (p && p.papel === 'MESTRE') setTimeout(mestreCaiu, 0);
      largar(peerId);
      notify();
    });
    estado.onMessage((d, { peerId }) => {
      const p = pessoas.get(peerId) || {};
      // a página do mestre recarregou: ele chega como outra pessoa antes de a conexão antiga cair
      if (d.papel === 'MESTRE' && p.papel !== 'MESTRE' && euInfo.papel !== 'MESTRE') { const velhos = [...pessoas].filter(([id, x]) => id !== peerId && x.papel === 'MESTRE'); velhos.forEach(([id]) => largar(id)); if (velhos.length || esperando) mestreVoltou(); }
      Object.assign(p, { nome: d.nome || '...', papel: d.papel || '', email: typeof d.email === 'string' ? d.email.slice(0, 200) : '', mic: !!d.mic, cam: !!d.cam, tela: !!d.tela, extra: d.extra || null });
      if (!d.cam) p.camStream = null;
      if (!d.tela) p.telaStream = null;
      pessoas.set(peerId, p);
      if (p.audio) p.audio.volume = volAgora(p);
      molhar(p);
      const te = trilhaEspera.get(peerId);
      if (te && p.papel) { trilhaEspera.delete(peerId); if (p.papel === 'MESTRE' && euInfo.papel !== 'MESTRE' && trilha) trilha.receber(te); }
      if (p.papel && mesa && mesaEspera.length) { const l = mesaEspera.filter((x) => x[1] === peerId); mesaEspera = mesaEspera.filter((x) => x[1] !== peerId); if ((p.papel === 'MESTRE') !== (euInfo.papel === 'MESTRE')) l.forEach((x) => mesa.receber(...x)); }
      notify();
    });
    room.onPeerStream((stream, { peerId, metadata }) => {
      const p = pessoas.get(peerId) || { nome: '...', mic: true };
      const tipo = metadata && metadata.tipo;
      if (tipo === 'cam') p.camStream = stream;
      else if (tipo === 'tela') {
        p.telaStream = stream;
        if (stream.getAudioTracks().length) { p.telaAudio = p.telaAudio || new Audio(); p.telaAudio.autoplay = true; aplicarSaida(p.telaAudio); p.telaAudio.srcObject = stream; p.telaAudio.muted = deaf; }
      } else { secar(p); tocar(p); p.audio.srcObject = stream; p.an = analisador(stream); molhar(p); if (p.esp && p.ab && p.ab['3d']) p.ab['3d'].mover(p.esp); }
      pessoas.set(peerId, p);
      notify();
    });
    laçoFala();
    clearInterval(tickQual); tickQual = setInterval(ajustarQualidade, 4000);
    notify();
    if (erroMic) throw erroMic;
  },

  async sair() {
    if (!room) return;
    clearTimeout(tickFala); clearInterval(tickQual); clearTimeout(tEspera); clearTimeout(tArruma); esperando = 0;
    const eraMestre = euInfo.papel === 'MESTRE';
    if (euInfo.papel === 'MESTRE' && fimAcao) { try { await fimAcao.send({ fim: true }); } catch (e) {} }
    const r = room; room = null; if (volta) volta.parar(); volta = null; info = null; fimAcao = null; cmdAcao = null; pausaAcao = null; pausaAtual = null; if (pausaFn) pausaFn(null);
    trilhaAcao = null; efeitoAcao = null; trilhaEspera.clear(); if (trilha) trilha.receber(null);
    rolaAcao = null; calarAcao = null; calados = new Set(); mesaAcao = null; mesaImgAcao = null; mesaEspera = []; if (mesa) mesa.acabou();
    cineAcao = null; cineMusAcao = null; if (cine) cine.acabou(); clearInterval(tCine); cineVol = 1;
    porEspaco(null); medindo = false; abafado = false; ouvido = ''; clearInterval(tSeco); tSeco = 0; clearTimeout(tLimpa); segredo = null; gravando = false;
    for (const p of pessoas.values()) { secar(p); if (p.audio) { p.audio.pause(); p.audio.srcObject = null; } if (p.telaAudio) { p.telaAudio.pause(); p.telaAudio.srcObject = null; } }
    pessoas.clear();
    if (cam) { cam.getTracks().forEach((t) => t.stop()); cam = null; }
    if (tela) { tela.getTracks().forEach((t) => t.stop()); tela = null; }
    fecharFrente(); gateAberto = false;
    if (vozFx) trocarVozFx(null);
    if (meOuvir) { meOuvir = false; aplicarAjustes(); }
    // o aviso de fim precisa chegar antes de a conexão fechar
    saindo = (async () => { if (eraMestre) await new Promise((ok) => setTimeout(ok, 300)); await r.leave(); })().catch((e) => console.warn(e));
    await saindo; saindo = null;
    notify();
  },

  // (mestre) silencia alguém para todos, como no Discord. Vale até o mestre tirar, mesmo se a pessoa cair e voltar
  calar(peerId, on) {
    if (!room || euInfo.papel !== 'MESTRE') return;
    const p = pessoas.get(peerId); if (!p || p.papel === 'MESTRE') return;
    const k = contaDe(p);
    if (on) calados.add(k); else calados.delete(k);
    try { sessionStorage.setItem('qsmp.calados.' + codigoSala, JSON.stringify([...calados])); } catch (e) {}
    if (calarAcao) calarAcao.send({ lista: [...calados] });
    receberCalados([...calados]);
  },
  // o mestre me silenciou
  get euCalado() { return euCalado(); },

  // o jogador desse e-mail está na chamada?
  temEmail(email) { return [...pessoas.values()].some((p) => emailDe(p) === email); },
  segredo(x) { segredo = x || null; atualizarSaidas(); },

  // grava uma mensagem de voz. Na sessão usa o microfone já aberto, com a voz mudada do mestre, e a call não ouve enquanto isso
  async gravar() {
    let stream, solta;
    if (room && pipe.ok) { const d = ctx().createMediaStreamDestination(); pipe.fxOut.connect(d); gravando = true; stream = d.stream; solta = () => { gravando = false; try { pipe.fxOut.disconnect(d); } catch (e) {} }; }
    else { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); solta = () => stream.getTracks().forEach((t) => t.stop()); }
    let r; const partes = [], t0 = performance.now();
    try { r = new MediaRecorder(stream, { audioBitsPerSecond: 48000 }); r.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); }; r.start(); } catch (e) { solta(); throw e; }
    const fim = () => new Promise((ok) => { if (r.state === 'inactive') { solta(); ok(); return; } r.onstop = () => { solta(); ok(); }; r.stop(); });
    return { async parar() { const seg = (performance.now() - t0) / 1000; await fim(); return { blob: new Blob(partes, { type: (r.mimeType || 'audio/webm').split(';')[0] }), seg }; }, cancela: fim };
  },

  mic(ligado) {
    if (!pipe.ok) ligado = false;
    micOn = ligado;
    if (info) info.send(meuEstado());
    notify();
  },

  surdo(sim) { deaf = sim; atualizarSaidas(); notify(); },

  // vozes do mestre: id de src/vozfx.js, ou null para a voz normal
  vozFx(id) { return trocarVozFx(id || null); },
  vozFxAtual() { return vozFx; },
  // botão "me ouvir" da aba de voz (não mexe nas configurações salvas)
  meOuvir(sim) { meOuvir = !!sim; base_(); aplicarAjustes(); notify(); },
  meOuvindo() { return meOuvir; },

  // perfil, personagem e layout que os outros veem (fotos já em miniatura)
  perfil(extra) { euExtra = extra; if (info) info.send(meuEstado()); notify(); },

  // entrou sem microfone: tenta de novo
  async refazerMic(vz) {
    if (vz) cfg = normCfg(vz);
    micOn = true;
    await abrirMic();
    if (info) info.send(meuEstado());
    notify();
  },

  async camera() {
    if (!room) return;
    if (cam) {
      room.removeStream(cam); cam.getTracks().forEach((t) => t.stop()); cam = null;
    } else {
      try {
        cam = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } } });
        await room.addStream(cam, { metadata: { tipo: 'cam' } });
        setTimeout(ajustarQualidade, 600);
      } catch (e) { cam = null; throw e; }
    }
    info.send(meuEstado());
    notify();
  },

  async tela() {
    if (!room) return;
    if (tela) {
      room.removeStream(tela); tela.getTracks().forEach((t) => t.stop()); tela = null;
    } else {
      try {
        tela = await navigator.mediaDevices.getDisplayMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 60, max: 60 } }, audio: { restrictOwnAudio: true }, selfBrowserSurface: 'exclude' });
      } catch (e) { tela = null; return; }
      const vt = tela.getVideoTracks()[0];
      if (vt) { vt.contentHint = 'motion'; vt.onended = () => { if (tela) Voz.tela(); }; }
      await room.addStream(tela, { metadata: { tipo: 'tela' } });
      setTimeout(ajustarQualidade, 600);
    }
    info.send(meuEstado());
    notify();
  },

  pessoas() {
    if (!room) return [];
    const lista = [{ id: 'eu', nome: euInfo.nome, papel: euInfo.papel, eu: true, falando: gateAberto && micOn, mic: micOn && pipe.ok && !euCalado(), calado: euCalado(), cam: !!cam, tela: !!tela, extra: euExtra }];
    for (const [id, p] of pessoas) { const c = calado(p); lista.push({ id, nome: p.nome, papel: p.papel, eu: false, falando: !c && !!p.falando && perto(p) > 0.02, mic: !c && p.mic !== false, calado: c, cam: !!(p.cam && p.camStream), tela: !!(p.tela && p.telaStream), extra: p.extra || null }); }
    return lista;
  },

  get camLigada() { return !!cam; },
  get telaLigada() { return !!tela; },

  ref(id, fonte) {
    const k = id + '|' + fonte;
    if (!refFns.has(k)) refFns.set(k, (el) => { if (el) { videoEls.set(k, el); syncVideos(); } else videoEls.delete(k); });
    return refFns.get(k);
  },
};

window.QSMP_VOZ = Voz;
