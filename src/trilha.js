// Trilha sonora da sessão. O mestre escolhe a cena e o som muda para todos juntos.
// As músicas ficam em /trilhas e as gravações (chuva, passos...) em /trilhas/sons
// (ver trilhas/CREDITOS.md). Só o estado viaja pela rede (qual cena, volume...);
// cada PC toca o próprio som. Regra da casa: toda troca é sobreposta, nunca seca.
import { Voz } from './voz.js';

const pasta = new URL('../trilhas/', import.meta.url).href;

// n: nível de intensidade (1 calmo, 2 tenso, 3 desesperador)
// g: ajuste para todas as faixas soarem com o mesmo volume
// ini: segundo em que começa, quando a abertura é quieta demais para o nível
export const CENAS = [
  { id: 'vigilia', nome: 'Vigília', desc: 'fundo dos momentos normais', faixas: [
    { arq: 'clean-soul', titulo: 'Clean Soul', n: 1, g: 1.55 },
    { arq: 'comfortable-mystery', titulo: 'Comfortable Mystery', n: 1, g: 3.16 },
    { arq: 'blue-feather', titulo: 'Blue Feather', n: 1, g: 1.02 },
    { arq: 'ghost-story', titulo: 'Ghost Story', n: 2, g: 0.69, ini: 5 },
    { arq: 'mirage', titulo: 'Mirage', n: 2, g: 0.46, ini: 5 },
    { arq: 'ossuary-6', titulo: 'Ossuary 6 - Air', n: 3, g: 1.13, ini: 60 }] },
  { id: 'investigacao', nome: 'Investigação', desc: 'piano solto, tensão baixa', faixas: [
    { arq: 'scp-x5x', titulo: 'SCP-x5x (Outer Thoughts)', n: 1, g: 1.16 },
    { arq: 'penumbra', titulo: 'Penumbra', n: 2, g: 0.42 },
    { arq: 'scp-x7x', titulo: 'SCP-x7x (6th Floor)', n: 3, g: 1.13 }] },
  { id: 'exploracao', nome: 'Exploração', desc: 'vento, passos, abandono', extra: 'abandono', faixas: [
    { arq: 'ossuary-5', titulo: 'Ossuary 5 - Rest', n: 1, g: 0.79 },
    { arq: 'ossuary-1', titulo: 'Ossuary 1 - A Beginning', n: 2, g: 1.11 },
    { arq: 'ossuary-2', titulo: 'Ossuary 2 - Turn', n: 3, g: 0.81 }] },
  { id: 'tensao', nome: 'Tensão', desc: 'algo está perto', faixas: [
    { arq: 'unseen-horrors', titulo: 'Unseen Horrors', n: 1, g: 2.82 },
    { arq: 'scp-x2x', titulo: 'SCP-x2x (Unseen Presence)', n: 2, g: 0.79 },
    { arq: 'redletter', titulo: 'Redletter', n: 3, g: 1.33, ini: 28 }] },
  { id: 'combate', nome: 'Combate', desc: 'percussão pesada', faixas: [
    { arq: 'clash-defiant', titulo: 'Clash Defiant', n: 1, g: 0.82 },
    { arq: 'the-descent', titulo: 'The Descent', n: 2, g: 1.1 },
    { arq: 'five-armies', titulo: 'Five Armies', n: 3, g: 0.85, ini: 14 }] },
  { id: 'ritual', nome: 'Ritual', desc: 'vozes graves, coração', extra: 'coracao', faixas: [
    { arq: 'ritual', titulo: 'Ritual', n: 1, g: 0.9 },
    { arq: 'rites', titulo: 'Rites', n: 2, g: 2.29 },
    { arq: 'land-of-the-dead', titulo: 'Land of the Dead', n: 3, g: 0.79 }] },
  { id: 'perseguicao', nome: 'Perseguição', desc: 'ritmo acelerado', faixas: [
    { arq: 'chase-pulse', titulo: 'Chase Pulse', n: 1, g: 1.23 },
    { arq: 'nightmare-machine', titulo: 'Nightmare Machine', n: 2, g: 1.14 },
    { arq: 'malicious', titulo: 'Malicious', n: 3, g: 0.98, ini: 22 }] },
  { id: 'perigo', nome: 'Perigo', desc: 'desespero, sem saída', faixas: [
    { arq: 'day-of-chaos', titulo: 'Day of Chaos', n: 1, g: 1.3, ini: 18 },
    { arq: 'volatile-reaction', titulo: 'Volatile Reaction', n: 2, g: 0.54 },
    { arq: 'unlight', titulo: 'Unlight', n: 3, g: 1.8, ini: 12 }] },
  { id: 'luto', nome: 'Luto', desc: 'a morte de um personagem', faixas: [
    { arq: 'plaint', titulo: 'Plaint', n: 1, g: 1.57 },
    { arq: 'lost-time', titulo: 'Lost Time', n: 2, g: 0.99 },
    { arq: 'wounded', titulo: 'Wounded', n: 3, g: 0.97, ini: 32 }] },
  { id: 'alivio', nome: 'Alívio', desc: 'base segura, conversa', faixas: [
    { arq: 'fresh-air', titulo: 'Fresh Air', n: 1, g: 0.69 },
    { arq: 'immersed', titulo: 'Immersed', n: 2, g: 1.46 },
    { arq: 'decline', titulo: 'Decline', n: 3, g: 1.55 }] },
];
export const AMBIENTES = [
  { id: 'chuva', nome: 'Chuva' }, { id: 'floresta', nome: 'Floresta' },
  { id: 'radio', nome: 'Rádio' },
];
export const NIVEIS = ['calmo', 'tenso', 'desesperador'];

// Gravações, cada uma com o ajuste de volume dela.
// fundo: toca sem parar, emendando nela mesma com sobreposição.
// solto: de tempos em tempos (cada = segundos entre um e outro) toca uma das gravações.
const SONS = {
  chuva: {
    fundo: [['chuva', 2.5]],
    solto: [{ arqs: [['trovao-1', 0.8], ['trovao-2', 0.65], ['trovao-3', 0.6]], cada: [28, 70], ini: 9, lado: 0.5 }],
  },
  floresta: {
    fundo: [['grilos', 0.9], ['vento-arvores', 2.2]],
    solto: [
      { arqs: [['coruja-1', 0.18], ['coruja-2', 0.16]], cada: [22, 60], ini: 8, lado: 0.9 },
      { arqs: [['galho', 0.5]], cada: [35, 90], ini: 20, lado: 1 },
      { arqs: [['passos-folhas', 1]], cada: [80, 170], ini: 55, lado: 0.9, dura: 9 }],
  },
  radio: {
    fundo: [['walkie', 1.4]],
    solto: [
      { arqs: [['sintonia-1', 0.35], ['sintonia-2', 0.35], ['interferencia', 1.2]], cada: [14, 32], ini: 5, lado: 0.2 },
      { arqs: [['chiado-1', 0.35], ['chiado-2', 0.4]], cada: [7, 20], ini: 2, lado: 0.2 }],
  },
  // detalhes que fazem parte de algumas cenas
  abandono: {
    fundo: [['vento-casa', 0.8]],
    solto: [
      { arqs: [['porta-1', 0.25], ['porta-2', 0.9]], cada: [30, 75], ini: 14, lado: 0.9 },
      { arqs: [['passos-madeira', 0.9]], cada: [35, 90], ini: 28, lado: 0.9 }],
  },
  coracao: { fundo: [['coracao', 0.5]], solto: [] },
};
// Efeitos que o mestre solta na hora. Cada efeito tem variações; cada variação tem camadas
// que tocam juntas: [gravação, volume, começo, duração, velocidade]
// Os sons foram escolhidos um a um pelo mestre. ic: qual desenho o botão usa.
const ef = (arq, nome, grupo, ic, g) => ({ id: arq, nome, grupo, ic, sons: [[['ef-' + arq, g || 1.3, 0, 60]]] });
export const EFEITOS = [
  ef('porta-1', 'Porta', 'suspense', 'porta'), ef('porta-3', 'Porta pesada', 'suspense', 'porta'),
  ef('batidas-4', 'Batidas', 'suspense', 'batidas'), ef('passos-3', 'Passos na escada', 'suspense', 'passos'),
  ef('caindo-4', 'Lata caindo', 'suspense', 'caindo'), ef('caindo-2', 'Prato quebrando', 'suspense', 'caindo'),
  ef('impacto-2', 'Impacto fundo', 'susto', 'impacto'), ef('impacto-3', 'Impacto enorme', 'susto', 'impacto'), ef('impacto-4', 'Impacto de filme', 'susto', 'impacto'),
  ef('grito-2', 'Grito de homem', 'susto', 'grito'), ef('grito-4', 'Grito de mulher', 'susto', 'grito'),
  ef('vidro-4', 'Garrafa quebrando', 'susto', 'vidro'), ef('vidro-5', 'Janela quebrando', 'susto', 'vidro'),
  ef('tiro-2', 'Espingarda', 'ação', 'tiro'), ef('tiro-5', 'Magnum', 'ação', 'tiro'), ef('tiro-4', 'Tiro longe', 'ação', 'tiro'),
  ef('arrombada-2', 'Porta arrombada', 'ação', 'arrombada'),
  ef('criatura-2', 'Respiração', 'paranormal', 'criatura'), ef('criatura-4', 'Guincho', 'paranormal', 'criatura'), ef('criatura-5', 'Chamado', 'paranormal', 'criatura'),
  ef('luz-1', 'Luz falhando', 'paranormal', 'luz'),
  ef('telefone-1', 'Telefone antigo', 'investigação', 'telefone'), ef('telefone-2', 'Telefone ecoando', 'investigação', 'telefone'), ef('telefone-5', 'Celular vibrando', 'investigação', 'celular'),
];
// o que ouve quem está com a sanidade baixa
const SUSSURROS = [[['sussurro-1', 8, 7.9, 6.5]], [['sussurro-1', 8, 16, 6]], [['sussurro-2', 8, 0.6, 7]]];
// notas de violino desafinado, bem agudas: [gravação, volume, começo, duração]
const VIOLINOS = [1, 2, 3, 4].map((n) => ['violino-' + n, 1, 0, 60]);
// alguém enlouqueceu: almas gritando ao longe, com chuva. O último valor mantém os dois canais
const LOUCURA = ['loucura', 1.2, 0, 60, 1, true];
export const DIRECOES = [
  { id: 'normal', nome: 'Em volta' }, { id: 'esquerda', nome: 'Esquerda' }, { id: 'direita', nome: 'Direita' },
  { id: 'tras', nome: 'Atrás' }, { id: 'chegando', nome: 'Chegando' },
];
const DADO = {
  gira: [[['dado', 2.2, 3.95, 1]], [['dado', 2.2, 7.2, 1.1]], [['dado', 2.2, 22.45, 1]]],
  20: [['sino', 1.3, 4.95, 2.6, 0.9]],
  1: [['espelho', 2, 0, 1.4]],
};
const SAN_BAIXA = 0.3;      // com 30% da sanidade ou menos, a pessoa começa a ouvir violinos e sussurros
const VIDA_BAIXA = 0.3;     // com 30% da vida ou menos, as vozes ficam distantes e o ouvido apita
const cenaDe = (id) => CENAS.find((c) => c.id === id) || null;

const TROCA = 3;            // segundos de sobreposição entre uma música e outra
const ABAFA = 6;            // segundos que o silêncio leva para abafar e sumir
const VOZ_BAIXA = 0.38;     // quanto sobra da música quando alguém fala
const ler = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? v : d; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

const vazio = () => ({ cena: null, faixa: 0, ambs: [], vol: lim(ler('qsmp.trilha.vol', 60), 0, 100), volAmb: lim(ler('qsmp.trilha.volAmb', 60), 0, 100), volEf: lim(ler('qsmp.trilha.volEf', 70), 0, 100), sil: false, abaf: false, suss: true, atm: ler('qsmp.trilha.atm', 1) !== 0 });
let st = vazio();
let ouvinte = null, ouvinteAtm = null, erro = '';
let geral = 1, surdo = false, emPausa = false, emCine = false, saida = 'default';
const paradas = new Map();   // (mestre) música -> segundo em que parou: cada uma volta de onde estava
const avisar = () => { if (ouvinteAtm) ouvinteAtm(); if (ouvinte) ouvinte(); };

// ---------- mesa de som ----------
let medidor = null;
let ac = null, barr = null, bMus = null, bAmb = null, gDuck = null, gVol = null, gSil = null, fSil = null, bEf = null, fAbaf = null, gAbaf = null, gHold = null, fHold = null;
function mesa() {
  if (!ac) {
    ac = new AudioContext({ latencyHint: 'playback' });
    barr = ac.createDynamicsCompressor();
    barr.threshold.value = -6; barr.knee.value = 4; barr.ratio.value = 12; barr.attack.value = 0.003; barr.release.value = 0.2;
    const g = (v, dest) => { const n = ac.createGain(); n.gain.value = v; n.connect(dest); return n; };
    barr.connect(ac.destination);
    const lp = (dest) => { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = ABERTO; f.Q.value = 0.5; f.connect(dest); return f; };
    // música e ambiente -> voz -> dado -> silêncio -> abafado -> volume. Os efeitos entram direto no abafado.
    gVol = g(0, barr); gAbaf = g(1, gVol); fAbaf = lp(gAbaf); gSil = g(1, fAbaf); fSil = lp(gSil);
    gHold = g(1, fSil); fHold = lp(gHold); gDuck = g(1, fHold);
    const seg = ac.createDynamicsCompressor(); seg.threshold.value = -16; seg.knee.value = 6; seg.ratio.value = 8; seg.attack.value = 0.002; seg.release.value = 0.15;
    seg.connect(fAbaf); bEf = g(curva(st.volEf), seg); bMus = g(curva(st.vol), gDuck); bAmb = g(curva(st.volAmb), gDuck);
    aplicarSaida(); aplicarVol(0);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
const ABERTO = 20000, FECHADO = 170;
function aplicarSaida() { if (ac && ac.setSinkId) ac.setSinkId(saida && saida !== 'default' ? saida : '').catch(() => {}); }
const curva = (v) => Math.pow(v / 100, 1.6);
function rampa(p, v, s, espera) { const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t + (espera || 0), Math.max(0.005, s / 3)); }
let alvoVol = -1;
function aplicarVol(s) {
  if (!ac) return;
  // só mexe quando muda de verdade, para não apressar uma saída suave no meio
  const alvo = surdo || emPausa || emCine ? 0 : geral * 0.95;
  if (alvo !== alvoVol) { alvoVol = alvo; rampa(gVol.gain, alvo, s == null ? 0.15 : s); }
  rampa(bMus.gain, curva(st.vol), 0.15); rampa(bAmb.gain, curva(st.volAmb), 0.15); rampa(bEf.gain, curva(st.volEf), 0.15);
  if (agudo && ac.currentTime > agudo.pronto) rampa(agudo.g.gain, forcaAgudo(), 0.15);
}

// ---------- gravações ----------
const guardados = new Map();   // arquivo -> som já aberto, para os que tocam de vez em quando
function abrir(arq) {
  if (!guardados.has(arq)) {
    const p = fetch(pasta + 'sons/' + arq + '.m4a').then((r) => { if (!r.ok) throw new Error(arq + ' ' + r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b));
    p.catch(() => guardados.delete(arq)); guardados.set(arq, p);
  }
  return guardados.get(arq);
}
// um som de fundo com os detalhes dele; parar() some aos poucos
function peca(id, dest, entra) {
  const receita = SONS[id], out = ac.createGain(); out.gain.value = 0; out.connect(dest); rampa(out.gain, 1, entra);
  const timers = new Set(), tocando = new Set(); let viva = true;
  const marca = (s, fn) => { const t = setTimeout(() => { timers.delete(t); if (viva) fn(); }, s * 1000); timers.add(t); };
  const fundo = (arq, g) => {
    const el = new Audio(); el.preload = 'auto';
    const src = ac.createMediaElementSource(el), n = ac.createGain(); n.gain.value = 0; src.connect(n); n.connect(out);
    const x = { fim() { el.pause(); el.removeAttribute('src'); el.load(); src.disconnect(); n.disconnect(); tocando.delete(x); } };
    tocando.add(x); let emendou = false;
    el.addEventListener('playing', () => rampa(n.gain, g, 3), { once: true });
    // perto do fim, começa outra cópia por cima desta
    el.addEventListener('timeupdate', () => {
      if (emendou || !viva || !isFinite(el.duration) || el.duration - el.currentTime > Math.min(4, el.duration / 4)) return;
      emendou = true; fundo(arq, g); rampa(n.gain, 0, 3); setTimeout(() => x.fim(), 5000);
    });
    el.addEventListener('ended', () => { if (!emendou && viva) { emendou = true; fundo(arq, g); x.fim(); } });
    el.addEventListener('error', () => { if (viva && el.src) { x.fim(); marca(8, () => fundo(arq, g)); } });
    el.src = pasta + 'sons/' + arq + '.m4a'; el.play().catch(() => {});
  };
  const solto = (d) => {
    const vez = () => {
      const [arq, g] = d.arqs[Math.floor(Math.random() * d.arqs.length)];
      abrir(arq).then((buf) => {
        if (!viva || ac.state !== 'running') return;
        const s = ac.createBufferSource(), n = ac.createGain(), p = ac.createStereoPanner(), t = ac.currentTime;
        const dura = Math.min(d.dura || buf.duration, buf.duration);
        s.buffer = buf; s.playbackRate.value = 0.95 + Math.random() * 0.1; p.pan.value = (Math.random() * 2 - 1) * d.lado;
        n.gain.setValueAtTime(g * (0.7 + Math.random() * 0.3), t);
        if (dura < buf.duration) n.gain.setTargetAtTime(0, t + dura - 1.5, 0.5);
        s.connect(n); n.connect(p); p.connect(out);
        const x = { fim() { try { s.stop(); } catch (e) {} p.disconnect(); tocando.delete(x); } };
        tocando.add(x); s.onended = () => x.fim(); s.start(t); s.stop(t + dura * 1.06 + 0.1);
      }).catch(() => {});
      marca(d.cada[0] + Math.random() * (d.cada[1] - d.cada[0]), vez);
    };
    d.arqs.forEach(([a]) => abrir(a).catch(() => {}));
    marca(d.ini, vez);
  };
  receita.fundo.forEach(([arq, g]) => fundo(arq, g)); receita.solto.forEach(solto);
  return {
    parar(s) {
      if (!viva) return; viva = false;
      timers.forEach(clearTimeout); rampa(out.gain, 0, s);
      setTimeout(() => { [...tocando].forEach((x) => x.fim()); out.disconnect(); }, s * 1700 + 100);
    },
  };
}

// ---------- efeitos ----------
// só o pedaço usado fica guardado, em um canal, para não pesar na memória
const pedacos = new Map();
function pedaco([arq, , ini, dura, , inteiro]) {
  const k = arq + '|' + ini;
  if (!pedacos.has(k)) {
    const p = fetch(pasta + 'sons/' + arq + '.m4a').then((r) => { if (!r.ok) throw new Error(arq + ' ' + r.status); return r.arrayBuffer(); }).then((b) => ac.decodeAudioData(b)).then((b) => {
      if (inteiro) return b;
      const de = Math.floor(ini * b.sampleRate), n = Math.max(1, Math.min(Math.floor(dura * b.sampleRate), b.length - de)), c = ac.createBuffer(1, n, b.sampleRate), d = c.getChannelData(0);
      for (let ch = 0; ch < b.numberOfChannels; ch++) { const o = b.getChannelData(ch); for (let i = 0; i < n; i++) d[i] += o[de + i] / b.numberOfChannels; }
      return c;
    });
    p.catch(() => pedacos.delete(k)); pedacos.set(k, p);
  }
  return pedacos.get(k);
}
// deixa os efeitos prontos, um de cada vez, para saírem na hora
let aquecido = false;
async function aquecer() {
  if (aquecido) return; aquecido = true; mesa(); aplicarVol();
  const todos = [...DADO.gira, DADO[20], DADO[1], ...SUSSURROS, VIOLINOS, ...EFEITOS.flatMap((e) => e.sons)].flat();
  for (const c of todos) { try { await pedaco(c); } catch (e) { aquecido = false; } }
}
const soando = new Set();
// só um efeito do soundboard por vez: o novo faz o anterior sumir rápido, sem corte seco
let vezEf = 0;
const efAtuais = new Set();
function soltarEfeitos() {
  efAtuais.forEach(({ s, corta }) => { rampa(corta.gain, 0, 0.12); try { s.stop(ac.currentTime + 0.35); } catch (e) {} });
  efAtuais.clear();
}
async function soar(camadas, dir, forca, unico) {
  mesa(); aplicarVol();
  const vez = unico ? ++vezEf : 0; if (unico) soltarEfeitos();
  let bufs; try { bufs = await Promise.all(camadas.map(pedaco)); } catch (e) { return false; }
  if (unico && vez !== vezEf) return false;   // outro efeito foi pedido enquanto este carregava
  const t = ac.currentTime + 0.02;
  camadas.forEach(([, g, , , vel], i) => {
    const s = ac.createBufferSource(), n = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = bufs[i]; s.playbackRate.value = vel || 1;
    const dura = bufs[i].duration / (vel || 1), v = g * (forca || 1), sai = Math.min(1, dura * 0.35);
    n.gain.setValueAtTime(0, t); n.gain.linearRampToValueAtTime(v, t + 0.015);
    n.gain.setValueAtTime(v, t + dura - sai); n.gain.linearRampToValueAtTime(0, t + dura);
    f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.value = ABERTO; s.connect(n); n.connect(f);
    let fim = f;
    if (dir && dir !== 'normal') {
      // posição em volta da cabeça; com fone de ouvido dá para saber de onde vem
      const p = ac.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1.2; p.rolloffFactor = 1;
      const x = dir === 'esquerda' ? -1.2 : dir === 'direita' ? 1.2 : 0, z = dir === 'tras' ? 1.2 : 0;
      p.positionX.value = x; p.positionY.value = 0; p.positionZ.value = z;
      if (dir === 'tras') f.frequency.value = 4500;
      if (dir === 'chegando') {
        p.positionZ.setValueAtTime(16, t); p.positionZ.linearRampToValueAtTime(1.1, t + dura * 0.9);
        f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(9000, t + dura * 0.9);
      }
      f.connect(p); fim = p;
    }
    const corta = ac.createGain(), item = { s, corta }; fim.connect(corta); corta.connect(bEf); soando.add(s); if (unico) efAtuais.add(item);
    s.onended = () => { fim.disconnect(); corta.disconnect(); soando.delete(s); efAtuais.delete(item); };
    s.start(t);
  });
  return true;
}
const calarEfeitos = () => { vezEf++; soando.forEach((s) => { try { s.stop(); } catch (e) {} }); };

// ---------- abafado (desmaio, explosão): tudo como debaixo d'água ----------
let abafEu = false, estaAbaf = false, corpoAbaf = false;   // corpoAbaf: meu personagem está desacordado
const abafPeers = new Set();   // (mestre) quem está abafado sozinho
function aplicarAbafado() {
  // o mestre continua ouvindo as vozes normalmente, para poder narrar
  Voz.abafar(!!(st.abaf || abafEu) && !Voz.souMestre);
  const on = !!(st.abaf || abafEu || corpoAbaf); if (on === estaAbaf) return;
  estaAbaf = on; mesa(); aplicarVol();
  const t = ac.currentTime, f = fAbaf.frequency;
  f.cancelScheduledValues(t); f.setValueAtTime(Math.max(FECHADO, f.value), t); f.exponentialRampToValueAtTime(on ? 380 : ABERTO, t + (on ? 0.9 : 3.5));
  rampa(gAbaf.gain, on ? 0.8 : 1, on ? 0.9 : 2.5);
}

// ---------- o agudo do silêncio: o ouvido em um lugar quieto demais ----------
const AGUDO = 0.008;        // bem baixinho, uns 25 dB abaixo da música
let agudo = null;
const forcaAgudo = () => AGUDO * Math.min(1.5, curva(st.vol) / curva(60));
function ligarAgudo(on) {
  if (!on) {
    const a = agudo; if (!a) return; agudo = null; rampa(a.g.gain, 0, 1.5);
    setTimeout(() => { a.osc.forEach((o) => o.stop()); a.g.disconnect(); }, 3000);
    return;
  }
  if (agudo) return;
  const g = ac.createGain(); g.gain.value = 0; g.connect(gVol);
  // dois tons quase iguais: o encontro deles faz o som oscilar de leve, sem parecer um apito
  const osc = [[4180, 0.75], [4180.13, 0.25]].map(([hz, v]) => { const o = ac.createOscillator(), n = ac.createGain(); o.frequency.value = hz; n.gain.value = v; o.connect(n); n.connect(g); o.start(); return o; });
  agudo = { g, osc, pronto: ac.currentTime + ABAFA * 0.6 + 4 }; rampa(g.gain, forcaAgudo(), 4, ABAFA * 0.6);
}

// ---------- dado: a música segura enquanto ele gira ----------
let tDado = 0, tSolta = 0, ultimoDado = 0;
function girar(r) {
  mesa(); aplicarVol(); clearTimeout(tDado); clearTimeout(tSolta);
  const filtro = (v, s) => rampa(fHold.frequency, v, s);
  rampa(gHold.gain, 0.12, 0.3); filtro(500, 0.3);
  soar(DADO.gira[Math.floor(Math.random() * DADO.gira.length)], 'normal');
  tDado = setTimeout(() => { if (r === 20 || r === 1) soar(DADO[r], 'normal'); }, 1050);
  // depois do 1 a música demora mais para ter coragem de voltar
  tSolta = setTimeout(() => { rampa(gHold.gain, 1, 1.6); filtro(ABERTO, 2.4); }, r === 1 ? 3000 : r === 20 ? 1700 : 1150);
}

// ---------- o que o corpo faz com o ouvido (só no PC da pessoa) ----------
// desacordado: vozes e música como debaixo d'água. Vida baixa: vozes distantes e um apito, mais forte perto do zero.
let fracPv = null, dorme = false, caido = false, apito = null, tCorpo = 0, pronto = false;
// a mesa de mapas mostra uma tela para quem está desacordado; vale também para quem dorme com vida
const caiuNaMesa = () => { try { const q = document.getElementById('mesa-mapa'), d = q && q.contentDocument && q.contentDocument.getElementById('desmaio'); return !!d && !d.hidden; } catch (e) { return false; } };
const forcaApito = () => 0.011 + 0.021 * (1 - lim((fracPv || 0) / VIDA_BAIXA, 0, 1));
function ligarApito(on) {
  if (!on) {
    const a = apito; if (!a) return; apito = null; rampa(a.g.gain, 0, 2);
    setTimeout(() => { a.osc.forEach((o) => o.stop()); a.g.disconnect(); }, 4000);
    return;
  }
  if (apito) { if (apito.v !== forcaApito()) { apito.v = forcaApito(); rampa(apito.g.gain, apito.v, 2); } return; }
  mesa(); aplicarVol(); const g = ac.createGain(); g.gain.value = 0; g.connect(gVol);
  const osc = [[3340, 0.7], [3340.35, 0.3], [5010, 0.12]].map(([hz, v]) => { const o = ac.createOscillator(), n = ac.createGain(); o.frequency.value = hz; n.gain.value = v; o.connect(n); n.connect(g); o.start(); return o; });
  apito = { g, osc, v: forcaApito() }; rampa(g.gain, apito.v, 3);
}
function verCorpo() {
  if (Voz.on && !pronto) { pronto = true; mesa(); pedaco(LOUCURA).catch(() => { pronto = false; }); }
  const vale = st.suss && Voz.on && !Voz.souMestre;
  caido = vale && (dorme || (fracPv != null && fracPv <= 0) || caiuNaMesa());
  const fraco = vale && !caido && fracPv != null && fracPv <= VIDA_BAIXA;
  Voz.ouvido(caido ? 'fundo' : fraco ? 'longe' : '');
  if (caido !== corpoAbaf) { corpoAbaf = caido; aplicarAbafado(); }
  ligarApito(fraco);
  if (vale && !tCorpo) tCorpo = setInterval(verCorpo, 700); else if (!vale && tCorpo) { clearInterval(tCorpo); tCorpo = 0; }
}
let ultLouco = -1e9;
function loucura() { const n = performance.now(); if (n - ultLouco < 6000) return; ultLouco = n; soar([LOUCURA], 'normal'); }

// ---------- violinos e sussurros de quem está com a sanidade baixa (só no PC da pessoa) ----------
let fracSan = null, tSus = 0;
const ouveVozes = () => fracSan != null && fracSan <= SAN_BAIXA && st.suss && Voz.on && !Voz.souMestre;
function agendarSus(s) {
  clearTimeout(tSus);
  tSus = setTimeout(() => {
    tSus = 0; if (!ouveVozes()) return;
    const k = fracSan / SAN_BAIXA, sorte = (l) => l[Math.floor(Math.random() * l.length)];
    if (emPausa || caido) { agendarSus(8); return; }
    if (Math.random() < 0.7) { const [arq, g, i, d] = sorte(VIOLINOS); soar([[arq, g, i, d, 0.92 + Math.random() * 0.22]], sorte(['esquerda', 'direita', 'tras', 'normal']), 1 - 0.45 * k); }
    else soar(sorte(SUSSURROS), sorte(['esquerda', 'direita', 'tras', 'tras', 'chegando']), 0.9 - 0.45 * k);
    // quanto menos sanidade, mais vezes
    agendarSus(12 + 26 * k + Math.random() * (14 + 36 * k));
  }, s * 1000);
}
function verSus() { if (!ouveVozes()) { clearTimeout(tSus); tSus = 0; } else if (!tSus) agendarSus(5 + Math.random() * 7); }

// quem ouve o próximo efeito e de onde ele vem (só no PC do mestre)
let alvo = 'todos', dir = 'normal', recado = '', tRec = 0;
const jogadores = () => Voz.pessoas().filter((p) => !p.eu && p.papel !== 'MESTRE' && p.papel !== 'ESPECTADOR').map((p) => ({ id: p.id, nome: (p.extra && p.extra.como && p.extra.como.nome) || p.nome }));
// quem saiu da call deixa de ser alvo, e o som nunca vai para todos por engano
const alvoVale = () => alvo === 'todos' || alvo === 'eu' || jogadores().some((j) => j.id === alvo);
const dizer = (s) => { recado = s; clearTimeout(tRec); tRec = setTimeout(() => { recado = ''; avisar(); }, 5000); avisar(); };
const nomeAlvo = () => (alvo === 'todos' ? 'todos' : alvo === 'eu' ? 'só você' : 'só ' + ((jogadores().find((j) => j.id === alvo) || {}).nome || ''));
// o que só existe na cabeça de alguém. O mestre manda pelo painel da mesa (mesa/mestre.js)
export const MENTE = [{ id: 'm-sussurro', nome: 'Sussurros' }, { id: 'm-violino', nome: 'Violino desafinado' }, { id: 'm-coracao', nome: 'Coração batendo' }, { id: 'm-loucura', nome: 'Almas em agonia' }].map((x) => Object.assign(x, { grupo: 'na cabeça deles' }));
function daMente(d) {
  const v = Math.abs(Math.floor(+d.v || 0)), dir = DIRECOES.some((x) => x.id === d.dir) ? d.dir : 'normal';
  if (d.id === 'm-loucura') loucura(); else if (d.id === 'm-sussurro') soar(SUSSURROS[v % SUSSURROS.length], dir); else if (d.id === 'm-violino') soar([VIOLINOS[v % VIOLINOS.length]], dir); else if (d.id === 'm-coracao') soar([['coracao', 1.4, 0, 9]], 'normal');
}
function efeitoRecebido(d, doMestre) {
  if (!d) return;
  if (d.tipo === 'dado') { const n = performance.now(); if (n - ultimoDado < 700) return; ultimoDado = n; girar(d.r === 20 || d.r === 1 ? d.r : 0); return; }
  if (!doMestre) return;
  if (d.tipo === 'abafar') { abafEu = !!d.on; aplicarAbafado(); return; }
  if (d.tipo === 'mente') { daMente(d); return; }
  const e = EFEITOS.find((x) => x.id === d.id); if (!e) return;
  soar(e.sons[Math.abs(Math.floor(+d.v || 0)) % e.sons.length], DIRECOES.some((x) => x.id === d.dir) ? d.dir : 'normal', 1, true);
}

// ---------- música ----------
let atual = null;     // { cena, faixa, el, g, detalhe, antes }
function soltar(x, s) {
  if (!x || x.solta) return;
  x.solta = true; clearTimeout(x.desiste);
  // a que sai segura o volume um instante, para as duas soarem juntas
  rampa(x.g.gain, 0, s * 0.8, s * 0.2);
  if (x.detalhe) x.detalhe.parar(s);
  x.antes.forEach((v) => soltar(v, s)); x.antes = [];
  setTimeout(() => { x.el.pause(); x.el.removeAttribute('src'); x.el.load(); x.src.disconnect(); x.g.disconnect(); }, s * 1900 + 100);
}
function tocarFaixa(cena, i, pos, s) {
  const c = cenaDe(cena); if (!c) return;
  const f = c.faixas[i % c.faixas.length], velha = atual;
  const el = new Audio(); el.preload = 'auto';
  const src = ac.createMediaElementSource(el), g = ac.createGain(); g.gain.value = 0; src.connect(g); g.connect(bMus);
  // a música de antes só começa a sair quando esta já está soando
  const x = { cena, faixa: i % c.faixas.length, el, src, g, detalhe: null, solta: false, antes: velha ? [velha] : [], desiste: 0 };
  atual = x;
  const largar = () => { clearTimeout(x.desiste); x.antes.forEach((v) => soltar(v, s)); x.antes = []; };
  x.desiste = setTimeout(largar, 12000);
  const pedido = performance.now();
  el.addEventListener('loadedmetadata', () => {
    const alvo = pos + (performance.now() - pedido) / 1000;
    if (alvo > 0.4 && isFinite(el.duration)) el.currentTime = alvo % el.duration;
  });
  el.addEventListener('playing', () => { if (!x.solta) { if (erro) { erro = ''; avisar(); } rampa(g.gain, f.g, s); largar(); } }, { once: true });
  el.addEventListener('error', () => { if (x.solta) return; largar(); erro = 'A música "' + f.titulo + '" não carregou. Confira a internet e clique na cena de novo.'; avisar(); });
  el.src = pasta + f.arq + '.m4a';
  el.play().catch(() => {});
  // os detalhes da cena continuam quando só a música muda
  if (velha && velha.cena === cena) { x.detalhe = velha.detalhe; velha.detalhe = null; }
  else if (c.extra) x.detalhe = peca(c.extra, bAmb, s);
}

// ---------- deixar o som igual ao estado ----------
const ambs = new Map();
let calado = false, tSil = 0;
function pararTudo(s) {
  soltar(atual, s); atual = null;
  for (const p of ambs.values()) p.parar(s); ambs.clear();
}
function aplicar(pos) {
  const toca = st.cena || st.ambs.length;
  if (!toca && !ac) return;
  mesa(); aplicarVol(); ligarLaço();
  if (st.sil) {
    if (calado) return;
    calado = true;
    // silêncio: o som vai abafando, como atrás de uma parede, e some
    const t = ac.currentTime, f = fSil.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(Math.max(FECHADO, f.value), t); f.exponentialRampToValueAtTime(FECHADO, t + ABAFA * 0.75);
    rampa(gSil.gain, 0, ABAFA * 0.5, ABAFA * 0.45); ligarAgudo(true);
    clearTimeout(tSil); tSil = setTimeout(() => { guardarPos(); pararTudo(0.1); }, ABAFA * 1350);
    return;
  }
  if (calado) {
    calado = false; clearTimeout(tSil);
    const t = ac.currentTime, f = fSil.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(Math.max(FECHADO, f.value), t); f.exponentialRampToValueAtTime(ABERTO, t + 3.5);
    rampa(gSil.gain, 1, 2.5); ligarAgudo(false);
  }
  if (!st.cena) { soltar(atual, TROCA); atual = null; }
  else if (!atual || atual.cena !== st.cena || atual.faixa !== st.faixa) tocarFaixa(st.cena, st.faixa, pos || 0, TROCA);
  for (const [id, p] of ambs) if (!st.ambs.includes(id)) { p.parar(3); ambs.delete(id); }
  for (const id of st.ambs) if (!ambs.has(id)) ambs.set(id, peca(id, bAmb, 3));
}

// abaixa quando alguém fala e emenda a próxima música antes de a atual acabar
let laço = 0, falaAte = 0, baixo = false;
function ligarLaço() {
  if (laço) return;
  laço = setInterval(() => {
    if (!st.cena && !st.ambs.length) { clearInterval(laço); laço = 0; return; }
    const agora = performance.now();
    if (Voz.alguemFala) falaAte = agora + 900;
    const b = agora < falaAte;
    if (b !== baixo) { baixo = b; rampa(gDuck.gain, b ? VOZ_BAIXA : 1, b ? 0.25 : 1.6); }
    if (!atual || calado || atual.antes.length) return;
    const el = atual.el, falta = el.duration - el.currentTime;
    if (!isFinite(el.duration) || el.duration < 20) return;
    const c = cenaDe(st.cena); if (!c) return;
    const irmas = c.faixas.map((f, i) => i).filter((i) => c.faixas[i].n === c.faixas[st.faixa].n);
    if (irmas.length > 1 && Voz.souMestre && falta < TROCA + 5) {
      paradas.delete(c.faixas[st.faixa].arq);
      st.faixa = irmas[(irmas.indexOf(st.faixa) + 1) % irmas.length]; mudou(posDaVez());
    } else if (falta < (irmas.length > 1 ? 5 : TROCA + 4)) {
      // uma música só neste nível (ou o aviso do mestre atrasou): recomeça por cima dela mesma
      tocarFaixa(st.cena, st.faixa, c.faixas[st.faixa].ini || 0, irmas.length > 1 ? 3 : TROCA);
    }
  }, 120);
}

// ---------- rede ----------
const arqAtual = () => { const c = cenaDe(st.cena); return c ? c.faixas[st.faixa].arq : ''; };
const posAtual = () => (atual ? atual.el.currentTime || 0 : paradas.get(arqAtual()) || 0);
const pacote = (pos) => ({ cena: st.cena, faixa: st.faixa, ambs: st.ambs, vol: st.vol, volAmb: st.volAmb, volEf: st.volEf, sil: st.sil, abaf: st.abaf, suss: st.suss, atm: st.atm, pos: pos == null ? posAtual() : pos });
function mudou(pos) { aplicar(pos); Voz.mandarTrilha(pacote(pos)); avisar(); }
let tVol = 0;
function mudouLeve() { if (tVol) return; tVol = setTimeout(() => { tVol = 0; Voz.mandarTrilha(pacote()); }, 90); }

function receber(d) {
  if (!d) { encerrar(); return; }
  const c = cenaDe(d.cena), num = (v, p) => (typeof v === 'number' && isFinite(v) ? v : p);
  st = {
    cena: c ? c.id : null, faixa: c ? Math.abs(Math.floor(num(d.faixa, 0))) % c.faixas.length : 0,
    ambs: Array.isArray(d.ambs) ? AMBIENTES.map((a) => a.id).filter((a) => d.ambs.includes(a)) : [],
    vol: lim(num(d.vol, 60), 0, 100), volAmb: lim(num(d.volAmb, 60), 0, 100), volEf: lim(num(d.volEf, 70), 0, 100), sil: !!d.sil, abaf: !!d.abaf, suss: d.suss !== false, atm: d.atm !== false,
  };
  aplicar(Math.max(0, num(d.pos, 0))); aplicarAbafado(); verSus(); verCorpo(); setTimeout(aquecer, 4000);
  avisar();
}
function encerrar() {
  const tocava = st.cena || st.ambs.length;
  st = vazio(); paradas.clear(); erro = ''; emPausa = false;
  if (tocava && ac) aplicar(0);
  abafEu = false; abafPeers.clear(); alvo = 'todos'; dir = 'normal'; recado = ''; clearTimeout(tSus); tSus = 0; calarEfeitos();
  aplicarAbafado(); verCorpo();
  avisar();
}
const guardarPos = () => { if (atual) { const c = cenaDe(atual.cena); paradas.set(c.faixas[atual.faixa].arq, atual.el.currentTime || 0); } };

export const Trilha = {
  cenas: CENAS, ambientes: AMBIENTES, niveis: NIVEIS,
  ouvir(fn) { ouvinte = fn; },
  ouvirAtmosfera(fn) { ouvinteAtm = fn; },
  get estado() { return st; },
  get erro() { return erro; },
  get titulo() { const c = cenaDe(st.cena); return c && !st.sil ? c.faixas[st.faixa].titulo : ''; },
  // 0 quando não tem cena tocando
  get nivelAtual() { const c = cenaDe(st.cena); return c ? c.faixas[st.faixa].n : 0; },

  // ----- controles do mestre -----
  cena(id) {
    if (!Voz.souMestre) return;
    guardarPos();
    // clicar na cena que está tocando desliga; com erro, tenta de novo
    if (st.cena === id && !st.sil && !erro) { st.cena = null; mudou(0); return; }
    if (erro) { erro = ''; if (atual) { soltar(atual, 0.5); atual = null; } }
    // cena nova começa sempre no calmo; voltar do silêncio mantém o nível
    if (st.cena !== id) { st.cena = id; st.faixa = 0; }
    st.sil = false;
    mudou(posDaVez());
  },
  // 1 calmo, 2 tenso, 3 desesperador: troca a música por outra da mesma cena
  nivel(n) {
    const c = cenaDe(st.cena); if (!Voz.souMestre || !c || c.faixas[st.faixa].n === n) return;
    const i = c.faixas.findIndex((f) => f.n === n); if (i < 0) return;
    guardarPos(); st.faixa = i; mudou(posDaVez());
  },
  ambiente(id) {
    if (!Voz.souMestre) return;
    // no silêncio, ligar um ambiente traz só ele de volta
    if (st.sil) { guardarPos(); st.sil = false; st.cena = null; st.ambs = [id]; }
    else st.ambs = st.ambs.includes(id) ? st.ambs.filter((a) => a !== id) : st.ambs.concat([id]);
    mudou(posAtual());
  },
  silencio() {
    if (!Voz.souMestre || !(st.cena || st.ambs.length)) return;
    st.sil = !st.sil; mudou(posAtual());
  },
  volume(v) { if (!Voz.souMestre) return; st.vol = lim(v, 0, 100); gravar('qsmp.trilha.vol', st.vol); aplicarVol(); mudouLeve(); avisar(); },
  volumeAmb(v) { if (!Voz.souMestre) return; st.volAmb = lim(v, 0, 100); gravar('qsmp.trilha.volAmb', st.volAmb); aplicarVol(); mudouLeve(); avisar(); },

  // ----- efeitos -----
  efeitos: EFEITOS, direcoes: DIRECOES,
  get alvo() { return alvoVale() ? alvo : ''; }, get dir() { return dir; }, get recado() { return recado; },
  get jogadores() { return jogadores(); },
  mirar(id) { alvo = id; recado = ''; avisar(); }, apontar(id) { dir = id; avisar(); },
  aquecer() { if (Voz.souMestre) aquecer(); },
  efeito(id) {
    const e = EFEITOS.find((x) => x.id === id); if (!Voz.souMestre || !e) return;
    if (!alvoVale()) { dizer('essa pessoa saiu. escolha quem ouve'); return; }
    const v = Math.floor(Math.random() * e.sons.length), d = { tipo: 'som', id, v, dir };
    if (alvo !== 'eu') Voz.mandarEfeito(d, alvo === 'todos' ? null : alvo);
    if (alvo === 'todos' || alvo === 'eu') efeitoRecebido(d, true);
    dizer(e.nome.toLowerCase() + ': ' + nomeAlvo());
  },
  // o mesmo, sem mexer em quem está escolhido no soundboard. peers nulo é todos, e aí o mestre também ouve
  mente: MENTE,
  efeitoPara(id, peers, dire) {
    const e = EFEITOS.find((x) => x.id === id), m = MENTE.some((x) => x.id === id); if (!Voz.souMestre || !e && !m) return;
    const d = { tipo: m ? 'mente' : 'som', id, v: Math.floor(Math.random() * (e ? e.sons.length : 12)), dir: dire || 'normal' };
    if (peers) peers.forEach((p) => Voz.mandarEfeito(d, p)); else { Voz.mandarEfeito(d); efeitoRecebido(d, true); }
  },
  abafadoPara: (peer) => abafPeers.has(peer),
  abafarPara(peers, on) {
    if (!Voz.souMestre) return;
    if (st.abaf && !on) { st.abaf = false; Voz.mandarTrilha(pacote()); aplicarAbafado(); }
    peers.forEach((p) => { if (on) abafPeers.add(p); else abafPeers.delete(p); Voz.mandarEfeito({ tipo: 'abafar', on: !!on }, p); }); avisar();
  },
  get abafado() { return st.abaf || (alvo === 'eu' ? abafEu : alvoVale() && abafPeers.has(alvo)); },
  abafar() {
    if (!Voz.souMestre) return;
    if (!alvoVale()) { dizer('essa pessoa saiu. escolha quem ouve'); return; }
    if (st.abaf || alvo === 'todos') { st.abaf = !st.abaf; Voz.mandarTrilha(pacote()); dizer(st.abaf ? 'som abafado: todos' : 'som normal: todos'); }
    else if (alvo === 'eu') { abafEu = !abafEu; dizer(abafEu ? 'som abafado: só você' : 'som normal: só você'); }
    else { const on = !abafPeers.has(alvo); if (on) abafPeers.add(alvo); else abafPeers.delete(alvo); Voz.mandarEfeito({ tipo: 'abafar', on }, alvo); dizer((on ? 'som abafado: ' : 'som normal: ') + nomeAlvo()); }
    aplicarAbafado();
  },
  volumeEf(v) { if (!Voz.souMestre) return; st.volEf = lim(v, 0, 100); gravar('qsmp.trilha.volEf', st.volEf); if (ac) aplicarVol(); mudouLeve(); avisar(); },
  sussurros() { if (!Voz.souMestre) return; st.suss = !st.suss; Voz.mandarTrilha(pacote()); avisar(); },
  // meu personagem: fração da sanidade e da vida (0 a 1, ou null sem ficha) e se está desacordado pela ficha
  corpo(c) { fracPv = c.pv; dorme = !!c.dorme; verCorpo(); if (c.san !== fracSan) { fracSan = c.san; verSus(); } },
  loucura,
  // alguém rolou um d20; r = 20 ou 1 quando o dado que valeu foi esse
  // o dado do mestre é oculto: os outros ouvem só o giro, sem o som de crítico ou desastre
  dado(r) { if (!Voz.on) return; const d = { tipo: 'dado', r: r === 20 || r === 1 ? r : 0 }; Voz.mandarEfeito(Voz.souMestre ? { tipo: 'dado', r: 0 } : d); efeitoRecebido(d, false); },

  // a página do mestre recarregou no meio da sessão: guarda o que tocava e continua de onde parou
  guardar() { return st.cena || st.ambs.length ? pacote() : null; },
  retomar(d) { if (!Voz.souMestre || !d) return; receber(d); Voz.mandarTrilha(pacote(d.pos)); },

  // durante uma tela de pausa a trilha some aos poucos e volta sozinha depois
  pausa(on) { emPausa = !!on; aplicarVol(TROCA); if (ouvinteAtm) ouvinteAtm(); },
  // durante uma cinematic também (src/cinematic.js)
  cinema(on) { emCine = !!on; aplicarVol(on ? 1.2 : TROCA); },
  get pausado() { return emPausa; },

  // luz da tela que acompanha a cena (src/atmosfera.js): liga e desliga para todos
  atmosfera() { if (!Voz.souMestre) return; st.atm = !st.atm; gravar('qsmp.trilha.atm', st.atm ? 1 : 0); Voz.mandarTrilha(pacote()); avisar(); },

  // para testes: o que está soando de verdade neste PC
  medir() { if (ac && !medidor) { medidor = ac.createAnalyser(); medidor.fftSize = 32768; barr.connect(medidor); } let db = null; if (medidor) { const b = new Float32Array(32768); medidor.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; db = Math.round(10 * Math.log10(s / b.length + 1e-12)); } return { db, ctx: ac && ac.state, cena: atual && atual.cena, faixa: atual && atual.faixa, saindo: atual ? atual.antes.length : 0, tempo: posAtual(), ambs: [...ambs.keys()], mus: bMus && bMus.gain.value, amb: bAmb && bAmb.gain.value, vol: gVol && gVol.gain.value, duck: gDuck && gDuck.gain.value, sil: gSil && gSil.gain.value, corte: fSil && Math.round(fSil.frequency.value), abaf: fAbaf && Math.round(fAbaf.frequency.value), hold: gHold && gHold.gain.value, agudo: agudo ? agudo.g.gain.value : 0, efs: soando.size, prontos: pedacos.size, susLigado: !!tSus, apito: apito ? apito.g.gain.value : 0, caido, ganho: atual && atual.g.gain.value }; },
};
const posDaVez = () => { const c = cenaDe(st.cena); return c ? paradas.get(arqAtual()) || c.faixas[st.faixa].ini || 0 : 0; };

Voz.ligarTrilha({
  receber,
  atual: pacote,
  efeito: efeitoRecebido,
  audio(a) { surdo = a.surdo; geral = a.geral; if (saida !== a.saida) { saida = a.saida; aplicarSaida(); } aplicarVol(); },
});

window.QSMP_TRILHA = Trilha;
