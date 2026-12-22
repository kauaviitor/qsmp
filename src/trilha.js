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
  { id: 'hospital', nome: 'Hospital' }, { id: 'radio', nome: 'Rádio' },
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
  hospital: {
    fundo: [['corredor', 0.75], ['ventilacao', 0.18]],
    solto: [{ arqs: [['monitor', 0.07]], cada: [16, 34], ini: 4, lado: 0.5 }],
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
const cenaDe = (id) => CENAS.find((c) => c.id === id) || null;

const TROCA = 5;            // segundos de sobreposição entre uma música e outra
const ABAFA = 6;            // segundos que o silêncio leva para abafar e sumir
const VOZ_BAIXA = 0.38;     // quanto sobra da música quando alguém fala
const ler = (k, d) => { try { const v = parseFloat(localStorage.getItem(k)); return isFinite(v) ? v : d; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, String(v)); } catch (e) {} };
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

const vazio = () => ({ cena: null, faixa: 0, ambs: [], vol: lim(ler('qsmp.trilha.vol', 60), 0, 100), volAmb: lim(ler('qsmp.trilha.volAmb', 60), 0, 100), sil: false });
let st = vazio();
let ouvinte = null, erro = '';
let geral = 1, surdo = false, emPausa = false, saida = 'default';
const paradas = new Map();   // (mestre) música -> segundo em que parou: cada uma volta de onde estava
const avisar = () => { if (ouvinte) ouvinte(); };

// ---------- mesa de som ----------
let medidor = null;
let ac = null, barr = null, bMus = null, bAmb = null, gDuck = null, gVol = null, gSil = null, fSil = null;
function mesa() {
  if (!ac) {
    ac = new AudioContext({ latencyHint: 'playback' });
    barr = ac.createDynamicsCompressor();
    barr.threshold.value = -6; barr.knee.value = 4; barr.ratio.value = 12; barr.attack.value = 0.003; barr.release.value = 0.2;
    const g = (v, dest) => { const n = ac.createGain(); n.gain.value = v; n.connect(dest); return n; };
    barr.connect(ac.destination);
    gVol = g(0, barr); gSil = g(1, gVol);
    fSil = ac.createBiquadFilter(); fSil.type = 'lowpass'; fSil.frequency.value = ABERTO; fSil.Q.value = 0.5; fSil.connect(gSil);
    gDuck = g(1, fSil); bMus = g(curva(st.vol), gDuck); bAmb = g(curva(st.volAmb), gDuck);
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
  const alvo = surdo || emPausa ? 0 : geral * 0.95;
  if (alvo !== alvoVol) { alvoVol = alvo; rampa(gVol.gain, alvo, s == null ? 0.15 : s); }
  rampa(bMus.gain, curva(st.vol), 0.15); rampa(bAmb.gain, curva(st.volAmb), 0.15);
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

// ---------- música ----------
let atual = null;     // { cena, faixa, el, g, detalhe, antes }
function soltar(x, s) {
  if (!x || x.solta) return;
  x.solta = true; clearTimeout(x.desiste);
  // a que sai segura o volume um instante, para as duas soarem juntas
  rampa(x.g.gain, 0, s, s * 0.2);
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
    rampa(gSil.gain, 0, ABAFA * 0.5, ABAFA * 0.45);
    clearTimeout(tSil); tSil = setTimeout(() => { guardarPos(); pararTudo(0.1); }, ABAFA * 1350);
    return;
  }
  if (calado) {
    calado = false; clearTimeout(tSil);
    const t = ac.currentTime, f = fSil.frequency;
    f.cancelScheduledValues(t); f.setValueAtTime(Math.max(FECHADO, f.value), t); f.exponentialRampToValueAtTime(ABERTO, t + 3.5);
    rampa(gSil.gain, 1, 2.5);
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
const pacote = (pos) => ({ cena: st.cena, faixa: st.faixa, ambs: st.ambs, vol: st.vol, volAmb: st.volAmb, sil: st.sil, pos: pos == null ? posAtual() : pos });
function mudou(pos) { aplicar(pos); Voz.mandarTrilha(pacote(pos)); avisar(); }
let tVol = 0;
function mudouLeve() { if (tVol) return; tVol = setTimeout(() => { tVol = 0; Voz.mandarTrilha(pacote()); }, 90); }

function receber(d) {
  if (!d) { encerrar(); return; }
  const c = cenaDe(d.cena), num = (v, p) => (typeof v === 'number' && isFinite(v) ? v : p);
  st = {
    cena: c ? c.id : null, faixa: c ? Math.abs(Math.floor(num(d.faixa, 0))) % c.faixas.length : 0,
    ambs: Array.isArray(d.ambs) ? AMBIENTES.map((a) => a.id).filter((a) => d.ambs.includes(a)) : [],
    vol: lim(num(d.vol, 60), 0, 100), volAmb: lim(num(d.volAmb, 60), 0, 100), sil: !!d.sil,
  };
  aplicar(Math.max(0, num(d.pos, 0)));
  avisar();
}
function encerrar() {
  const tocava = st.cena || st.ambs.length;
  st = vazio(); paradas.clear(); erro = ''; emPausa = false;
  if (tocava && ac) aplicar(0);
  avisar();
}
const guardarPos = () => { if (atual) { const c = cenaDe(atual.cena); paradas.set(c.faixas[atual.faixa].arq, atual.el.currentTime || 0); } };

export const Trilha = {
  cenas: CENAS, ambientes: AMBIENTES, niveis: NIVEIS,
  ouvir(fn) { ouvinte = fn; },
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

  // durante uma tela de pausa a trilha some aos poucos e volta sozinha depois
  pausa(on) { emPausa = !!on; aplicarVol(TROCA); },

  // para testes: o que está soando de verdade neste PC
  medir() { if (ac && !medidor) { medidor = ac.createAnalyser(); medidor.fftSize = 32768; barr.connect(medidor); } let db = null; if (medidor) { const b = new Float32Array(32768); medidor.getFloatTimeDomainData(b); let s = 0; for (const v of b) s += v * v; db = Math.round(10 * Math.log10(s / b.length + 1e-12)); } return { db, ctx: ac && ac.state, cena: atual && atual.cena, faixa: atual && atual.faixa, saindo: atual ? atual.antes.length : 0, tempo: posAtual(), ambs: [...ambs.keys()], mus: bMus && bMus.gain.value, amb: bAmb && bAmb.gain.value, vol: gVol && gVol.gain.value, duck: gDuck && gDuck.gain.value, sil: gSil && gSil.gain.value, corte: fSil && Math.round(fSil.frequency.value), ganho: atual && atual.g.gain.value }; },
};
const posDaVez = () => { const c = cenaDe(st.cena); return c ? paradas.get(arqAtual()) || c.faixas[st.faixa].ini || 0 : 0; };

Voz.ligarTrilha({
  receber,
  atual: () => (st.cena || st.ambs.length ? pacote() : null),
  audio(a) { surdo = a.surdo; geral = a.geral; if (saida !== a.saida) { saida = a.saida; aplicarSaida(); } aplicarVol(); },
});

window.QSMP_TRILHA = Trilha;
