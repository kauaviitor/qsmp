// Voz, câmera e tela da sessão, direto entre os PCs (WebRTC), sem servidor.
// Supressão de ruído por IA (RNNoise) roda no próprio computador.
import { joinRoom } from 'trystero';
import { RnnoiseWorkletNode, loadRnnoise } from '../vendor/noise/index.js';

const APP_ID = 'kauaviitor.github.io/qsmp';
const base = new URL('../vendor/noise/', import.meta.url).href;

let room = null, info = null, listener = null;
let deaf = false, outVol = 1, outDevice = 'default';
let micRaw = null, micOut = null, micOn = true;   // stream do microfone (cru e já tratado)
let ac = null, rn = null, ruidoIA = false;
let cam = null, tela = null;
const pessoas = new Map();   // peerId -> { nome, papel, mic, cam, tela, falando, audio, camStream, telaStream, an }
let euInfo = { nome: '', papel: '' };
let euFalando = false, euAn = null;
const videoEls = new Map(), refFns = new Map();
let tick = 0;

const notify = () => { if (listener) listener(); requestAnimationFrame(syncVideos); };

// ---------- microfone com supressão de ruído ----------
let wasm = null;
async function montarMic(vz) {
  const usarIA = vz.noise !== false;
  micRaw = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: vz.input && vz.input !== 'default' ? { exact: vz.input } : undefined,
      echoCancellation: vz.echo !== false,
      autoGainControl: vz.agc !== false,
      noiseSuppression: !usarIA && vz.noise !== false,
      channelCount: 1,
      sampleRate: 48000,
    },
  });
  ruidoIA = false;
  if (usarIA) {
    try {
      ac = ac || new AudioContext({ sampleRate: 48000 });
      if (!wasm) {
        wasm = await loadRnnoise({ url: base + 'rnnoise.wasm', simdUrl: base + 'rnnoise_simd.wasm' });
        await ac.audioWorklet.addModule(base + 'rnnoiseWorklet.js');
      }
      const src = ac.createMediaStreamSource(micRaw);
      rn = new RnnoiseWorkletNode(ac, { wasmBinary: wasm, maxChannels: 1 });
      const dst = ac.createMediaStreamDestination();
      src.connect(rn); rn.connect(dst);
      micOut = dst.stream;
      ruidoIA = true;
    } catch (e) {
      console.warn('QSMP: RNNoise indisponível, usando a supressão do navegador', e);
      micRaw.getTracks().forEach((t) => t.stop());
      micRaw = await navigator.mediaDevices.getUserMedia({ audio: { deviceId: vz.input && vz.input !== 'default' ? { exact: vz.input } : undefined, echoCancellation: true, noiseSuppression: true, autoGainControl: vz.agc !== false } });
      micOut = micRaw;
    }
  } else {
    micOut = micRaw;
  }
  micOut.getAudioTracks().forEach((t) => { t.enabled = micOn; });
  euAn = analisador(micOut);
}

function desmontarMic() {
  if (rn) { try { rn.destroy(); rn.disconnect(); } catch (e) {} rn = null; }
  if (micRaw) micRaw.getTracks().forEach((t) => t.stop());
  if (micOut && micOut !== micRaw) micOut.getTracks().forEach((t) => t.stop());
  micRaw = micOut = null; euAn = null;
}

// mede volume para acender quem está falando
function analisador(stream) {
  try {
    ac = ac || new AudioContext({ sampleRate: 48000 });
    const an = ac.createAnalyser(); an.fftSize = 512;
    ac.createMediaStreamSource(stream).connect(an);
    return { an, buf: new Uint8Array(an.fftSize) };
  } catch (e) { return null; }
}
const nivel = (a) => { if (!a) return 0; a.an.getByteTimeDomainData(a.buf); let m = 0; for (let i = 0; i < a.buf.length; i++) m = Math.max(m, Math.abs(a.buf[i] - 128)); return m; };

function loopFala() {
  if (!room) return;
  let mudou = false;
  const f = micOn && nivel(euAn) > 10;
  if (f !== euFalando) { euFalando = f; mudou = true; }
  for (const p of pessoas.values()) {
    const v = p.mic && nivel(p.an) > 10;
    if (v !== p.falando) { p.falando = v; mudou = true; }
  }
  if (mudou) notify();
  tick = setTimeout(loopFala, 120);
}

// ---------- qualidade dos envios ----------
function ajustarQualidade() {
  if (!room) return;
  const peers = room.getPeers();
  for (const id in peers) {
    const pc = peers[id].connection; if (!pc) continue;
    for (const s of pc.getSenders()) {
      const t = s.track; if (!t) continue;
      const p = s.getParameters(); if (!p.encodings || !p.encodings.length) p.encodings = [{}];
      if (t.kind === 'audio') p.encodings[0].maxBitrate = 64000;
      else if (tela && tela.getVideoTracks()[0] === t) { p.encodings[0].maxBitrate = 4500000; p.encodings[0].maxFramerate = 30; p.degradationPreference = 'maintain-resolution'; }
      else { p.encodings[0].maxBitrate = 1500000; p.encodings[0].maxFramerate = 30; }
      s.setParameters(p).catch(() => {});
    }
  }
}

function meuEstado() { return { nome: euInfo.nome, papel: euInfo.papel, mic: micOn, cam: !!cam, tela: !!tela }; }

async function mandarStreams(target) {
  const opt = target ? { target } : {};
  if (micOut) await room.addStream(micOut, Object.assign({ metadata: { tipo: 'mic' } }, opt));
  if (cam) await room.addStream(cam, Object.assign({ metadata: { tipo: 'cam' } }, opt));
  if (tela) await room.addStream(tela, Object.assign({ metadata: { tipo: 'tela' } }, opt));
  setTimeout(ajustarQualidade, 800);
}

function tocar(p) {
  if (!p.audio) { p.audio = new Audio(); p.audio.autoplay = true; }
  p.audio.muted = deaf; p.audio.volume = outVol;
  if (outDevice !== 'default' && p.audio.setSinkId) p.audio.setSinkId(outDevice).catch(() => {});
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

export const Voz = {
  get on() { return !!room; },
  get ruidoIA() { return ruidoIA; },
  ouvir(fn) { listener = fn; },

  async entrar(codigo, nome, papel, vz) {
    if (room) await Voz.sair();
    euInfo = { nome, papel }; micOn = true; deaf = false;
    outVol = (vz.outVol ?? 100) / 100; outDevice = vz.output || 'default';
    // sem microfone a pessoa ainda entra para ouvir e ver a tela
    let erroMic = null;
    try { await montarMic(vz); } catch (e) { erroMic = e; desmontarMic(); micOn = false; }
    room = joinRoom({ appId: APP_ID, password: codigo }, 'voz-' + codigo);
    const [estado] = [room.makeAction('estado')];
    info = estado;
    room.onPeerJoin(({ peerId }) => {
      pessoas.set(peerId, pessoas.get(peerId) || { nome: '...', papel: '', mic: true, cam: false, tela: false, falando: false });
      estado.send(meuEstado(), { target: peerId });
      mandarStreams(peerId);
      notify();
    });
    room.onPeerLeave(({ peerId }) => {
      const p = pessoas.get(peerId);
      if (p && p.audio) { p.audio.pause(); p.audio.srcObject = null; }
      pessoas.delete(peerId);
      notify();
    });
    estado.onMessage((d, { peerId }) => {
      const p = pessoas.get(peerId) || {};
      Object.assign(p, { nome: d.nome || '...', papel: d.papel || '', mic: !!d.mic, cam: !!d.cam, tela: !!d.tela });
      if (!d.cam) p.camStream = null;
      if (!d.tela) p.telaStream = null;
      pessoas.set(peerId, p);
      notify();
    });
    room.onPeerStream((stream, { peerId, metadata }) => {
      const p = pessoas.get(peerId) || { nome: '...', mic: true };
      const tipo = metadata && metadata.tipo;
      if (tipo === 'cam') p.camStream = stream;
      else if (tipo === 'tela') {
        p.telaStream = stream;
        if (stream.getAudioTracks().length) { p.telaAudio = p.telaAudio || new Audio(); p.telaAudio.autoplay = true; p.telaAudio.srcObject = stream; p.telaAudio.muted = deaf; }
      } else { tocar(p); p.audio.srcObject = stream; p.an = analisador(stream); }
      pessoas.set(peerId, p);
      notify();
    });
    loopFala();
    notify();
    if (erroMic) throw erroMic;
  },

  async sair() {
    if (!room) return;
    clearTimeout(tick);
    const r = room; room = null;
    for (const p of pessoas.values()) { if (p.audio) { p.audio.pause(); p.audio.srcObject = null; } if (p.telaAudio) { p.telaAudio.pause(); p.telaAudio.srcObject = null; } }
    pessoas.clear();
    if (cam) { cam.getTracks().forEach((t) => t.stop()); cam = null; }
    if (tela) { tela.getTracks().forEach((t) => t.stop()); tela = null; }
    desmontarMic();
    await r.leave();
    notify();
  },

  get temMic() { return !!micOut; },

  mic(ligado) {
    if (!micOut) ligado = false;
    micOn = ligado;
    if (micOut) micOut.getAudioTracks().forEach((t) => { t.enabled = ligado; });
    if (info) info.send(meuEstado());
    notify();
  },

  surdo(sim) {
    deaf = sim;
    for (const p of pessoas.values()) { if (p.audio) p.audio.muted = sim; if (p.telaAudio) p.telaAudio.muted = sim; }
    notify();
  },

  volumeSaida(v) { outVol = Math.max(0, Math.min(1, v / 100)); for (const p of pessoas.values()) if (p.audio) p.audio.volume = outVol; },
  saida(id) { outDevice = id; for (const p of pessoas.values()) if (p.audio && p.audio.setSinkId) p.audio.setSinkId(id === 'default' ? '' : id).catch(() => {}); },

  // trocar microfone ou ligar/desligar a IA: refaz o microfone e troca a faixa sem derrubar a chamada
  async refazerMic(vz) {
    if (!room) return;
    const velho = micOut;
    const velhoTrack = velho && velho.getAudioTracks()[0];
    const raw = micRaw, rnOld = rn;
    micRaw = null; rn = null;
    micOn = true;
    await montarMic(vz);
    const novo = micOut.getAudioTracks()[0];
    if (velhoTrack && novo) { try { await room.replaceTrack(velhoTrack, novo); } catch (e) { await room.addStream(micOut, { metadata: { tipo: 'mic' } }); } }
    else await room.addStream(micOut, { metadata: { tipo: 'mic' } });
    if (info) info.send(meuEstado());
    if (rnOld) { try { rnOld.destroy(); rnOld.disconnect(); } catch (e) {} }
    if (raw) raw.getTracks().forEach((t) => t.stop());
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
        setTimeout(ajustarQualidade, 800);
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
        tela = await navigator.mediaDevices.getDisplayMedia({ video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } }, audio: true, selfBrowserSurface: 'exclude' });
      } catch (e) { tela = null; return; }
      const vt = tela.getVideoTracks()[0];
      if (vt) { vt.contentHint = 'detail'; vt.onended = () => { if (tela) Voz.tela(); }; }
      await room.addStream(tela, { metadata: { tipo: 'tela' } });
      setTimeout(ajustarQualidade, 800);
    }
    info.send(meuEstado());
    notify();
  },

  pessoas() {
    if (!room) return [];
    const lista = [{ id: 'eu', nome: euInfo.nome, papel: euInfo.papel, eu: true, falando: euFalando, mic: micOn, cam: !!cam, tela: !!tela }];
    for (const [id, p] of pessoas) lista.push({ id, nome: p.nome, papel: p.papel, eu: false, falando: !!p.falando, mic: p.mic !== false, cam: !!(p.cam && p.camStream), tela: !!(p.tela && p.telaStream) });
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
