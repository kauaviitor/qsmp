// Liga os PCs da mesa direto entre si (WebRTC), sem servidor nem conta.
// Cada campanha tem uma "sala" com o nome do código. O PC do mestre guarda a
// campanha e manda a versão atual para os jogadores; os jogadores mandam ao mestre
// só a própria ficha na mesa (entrar, trocar personagem, sair).
import { joinRoom } from 'trystero';
import { religar } from './religar.js';

const APP_ID = 'kauaviitor.github.io/qsmp';
const CAMP = 'qsmp.campanhas.';
const PEND = 'qsmp.pendentes';
const FICHAS = 'qsmp.fichasMesa.';   // (mestre) última ficha que cada jogador mandou: codigo|email -> { charId, char, em }
const FILA = 'qsmp.fichaFila.';      // (mestre) mudanças do mestre esperando o jogador abrir o site

let app = null;
const salas = new Map();   // código -> { room, enviar: {...}, host: bool, dono, campId, hostPeers:Set }
const buscas = new Map();  // código -> { resolve, timer }
const recentes = new Map(); // código -> quando mandei minha linha ao mestre

const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { if (window.QSMP_ESPACO) window.QSMP_ESPACO.cheio(); } };
const eu = () => (app ? app.state.email : '');

function avisar(k) {
  if (!app) return;
  if (k === CAMP + eu()) app.setState({ camps: ler(k, []) });
  else app.forceUpdate();
}

// ---------- o que eu tenho ----------
function minhasCamps() { return ler(CAMP + eu(), []); }
function campsDeOutros() {
  const out = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (!k || k.indexOf(CAMP) !== 0 || k === CAMP + eu()) continue;
    const dono = k.slice(CAMP.length);
    for (const c of ler(k, [])) if (c && c.codigo) out.push({ dono, c });
  }
  return out;
}
function pendentes() { return ler(PEND, []); }

// guarda a versão da campanha que veio do mestre
function guardarDeOutro(dono, camp) {
  const k = CAMP + dono;
  const arr = ler(k, []);
  const i = arr.findIndex((c) => c.id === camp.id);
  if (i >= 0) arr[i] = camp; else arr.push(camp);
  gravar(k, arr);
  avisar(k);
}
function esquecerDeOutro(dono, campId) {
  const k = CAMP + dono;
  gravar(k, ler(k, []).filter((c) => c.id !== campId));
  avisar(k);
}

// ---------- salas ----------
function abrirSala(codigo, host, dono, campId) {
  if (salas.has(codigo)) { const s = salas.get(codigo); s.host = host; s.dono = dono; s.campId = campId; return s; }
  const room = joinRoom({ appId: APP_ID, password: codigo }, 'camp-' + codigo);
  const [ola, camp, op, ficha, fset, pista, cel, celarq, loja] = ['ola', 'camp', 'op', 'ficha', 'fset', 'pista', 'cel', 'celarq', 'loja'].map((n) => room.makeAction(n));
  const volta = religar(room);
  const s = { room, volta, ola, camp, op, ficha, fset, pista, cel, celarq, loja, host, dono, campId, hostPeers: new Set(), emails: new Map() };
  salas.set(codigo, s);

  room.onPeerJoin(({ peerId }) => {
    volta.voltou(peerId);
    ola.send({ email: eu(), nome: app ? app.state.name : '', host: s.host }, { target: peerId });
  });
  room.onPeerLeave(({ peerId }) => {
    if (salas.get(codigo) === s) volta.caiu(peerId);
    const eraEmail = s.emails.get(peerId), eraMestre = s.hostPeers.has(peerId);
    s.emails.delete(peerId);
    if (window.QSMP_CELULAR && (s.host ? eraEmail && ![...s.emails.values()].includes(eraEmail) : eraMestre && s.hostPeers.size === 1)) setTimeout(() => window.QSMP_CELULAR.saiu(codigo, eraEmail), 0);
    if (window.QSMP_LOJA && s.host && eraEmail && ![...s.emails.values()].includes(eraEmail)) window.QSMP_LOJA.saiu(codigo, eraEmail);
    if (s.hostPeers.delete(peerId) && !s.host && s.hostPeers.size === 0) {
      if (window.QSMP_LOJA) window.QSMP_LOJA.saiu(codigo, '');
      // o mestre saiu: a sessão ao vivo dele acabou para mim
      const arr = ler(CAMP + s.dono, []); const c = arr.find((x) => x.id === s.campId);
      if (c && c.aoVivo) { c.aoVivo = null; guardarDeOutro(s.dono, c); }
    }
  });
  ola.onMessage((d, { peerId }) => {
    if (d && d.email) s.emails.set(peerId, d.email);
    if (d && d.host) {
      s.hostPeers.add(peerId);
      if (!s.host) { enviarPendentes(codigo, peerId); enviarFicha(codigo, peerId); if (window.QSMP_PISTAS) setTimeout(() => window.QSMP_PISTAS.mestreVoltou(codigo), 1800); if (window.QSMP_CELULAR) window.QSMP_CELULAR.conectou(codigo); }
    } else if (s.host) {
      const c = minhasCamps().find((x) => x.codigo === codigo);
      if (c) camp.send({ dono: eu(), camp: c }, { target: peerId });
      if (d && d.email && window.QSMP_PISTAS) setTimeout(() => window.QSMP_PISTAS.entrou(codigo, d.email), 1500);
      if (d && d.email && window.QSMP_LOJA) setTimeout(() => window.QSMP_LOJA.entrou(codigo, d.email), 1200);
    }
  });
  // pistas em 3D: do mestre para o jogador, e o "recebeu" ou "viu" de volta
  pista.onMessage((d, { peerId }) => { if (window.QSMP_PISTAS) window.QSMP_PISTAS.chegou(codigo, d, { souMestre: s.host, doMestre: !s.host && s.hostPeers.has(peerId), email: s.emails.get(peerId) }); });
  // celular dos jogadores: mensagens, e as fotos, vídeos e áudios delas
  const deQuem = (peerId) => ({ doMestre: !s.host && s.hostPeers.has(peerId), email: s.emails.get(peerId) });
  const vale = (peerId) => window.QSMP_CELULAR && (s.host || s.hostPeers.has(peerId));
  cel.onMessage((d, { peerId }) => { if (vale(peerId)) window.QSMP_CELULAR.chegou(codigo, d, deQuem(peerId)); });
  celarq.onMessage((d, { peerId, metadata }) => { if (metadata && vale(peerId)) window.QSMP_CELULAR.chegou(codigo, d, deQuem(peerId), metadata); });
  // lojas e dinheiro: o mestre manda para um jogador, o jogador responde ao mestre
  loja.onMessage((d, { peerId }) => { if (window.QSMP_LOJA && (s.host || s.hostPeers.has(peerId))) window.QSMP_LOJA.chegou(codigo, d, deQuem(peerId)); });
  camp.onMessage((d, { peerId }) => {
    if (s.host || !d || !d.camp || d.camp.codigo !== codigo) return;
    s.hostPeers.add(peerId); s.dono = d.dono; s.campId = d.camp.id;
    const b = buscas.get(codigo);
    if (b) { clearTimeout(b.timer); buscas.delete(codigo); b.resolve({ dono: d.dono, c: d.camp }); }
    const souMembro = (d.camp.membros || []).some((m) => m.email === eu());
    const tenhoPendente = pendentes().some((p) => p.codigo === codigo);
    const recente = Date.now() - (recentes.get(codigo) || 0) < 10000;
    if (souMembro || b || tenhoPendente) { guardarDeOutro(d.dono, d.camp); if (souMembro && window.QSMP_PISTAS) window.QSMP_PISTAS.campanhaChegou(codigo); if (souMembro && window.QSMP_CELULAR) window.QSMP_CELULAR.campanhaMudou(codigo); }
    else if (!recente) { esquecerDeOutro(d.dono, d.camp.id); sincronizar(); }
  });
  op.onMessage((d) => {
    if (!s.host || !app || !d || !d.email) return;
    const c = minhasCamps().find((x) => x.codigo === codigo);
    if (!c) return;
    app.updCamp(eu(), c.id, (cc) => {
      let ms = (cc.membros || []).filter((m) => m.email !== d.email);
      if (d.membro) {
        const antes = (cc.membros || []).find((m) => m.email === d.email);
        ms = (cc.membros || []).some((m) => m.email === d.email)
          ? (cc.membros || []).map((m) => (m.email === d.email ? Object.assign({}, antes, d.membro, { email: d.email }) : m))
          : ms.concat([Object.assign({ entrou: Date.now() }, d.membro, { email: d.email })]);
      }
      return Object.assign(cc, { membros: ms });
    });
  });
  // (mestre) um jogador mandou a ficha dele
  ficha.onMessage((d, { peerId }) => {
    if (!s.host || !d || !d.char || s.emails.get(peerId) !== d.email) return;
    const c = minhasCamps().find((x) => x.codigo === codigo);
    const m = c && (c.membros || []).find((x) => x.email === d.email);
    if (!m || m.charId !== d.charId) return;
    const cache = ler(FICHAS + eu(), {});
    cache[codigo + '|' + d.email] = { charId: d.charId, char: d.char, em: Date.now() };
    gravar(FICHAS + eu(), cache);
    // manda o que o mestre mudou enquanto o jogador estava fora
    const fila = ler(FILA + eu(), {}), k = codigo + '|' + d.email;
    if (fila[k] && fila[k].charId === d.charId) { fset.send({ charId: d.charId, patch: fila[k].patch }, { target: peerId }); }
    if (fila[k]) { delete fila[k]; gravar(FILA + eu(), fila); }
    if (window.QSMP_LOJA) window.QSMP_LOJA.fichaChegou(codigo, d.email);
    if (app && app.aoFichaRemota) app.aoFichaRemota(codigo, d.email);
  });
  // (jogador) o mestre mudou minha ficha
  fset.onMessage((d, { peerId }) => {
    if (s.host || !s.hostPeers.has(peerId) || !d || !d.patch || typeof d.patch !== 'object') return;
    const c = (campsDeOutros().find((x) => x.c.codigo === codigo) || {}).c;
    const me = c && (c.membros || []).find((m) => m.email === eu());
    if (!me || me.charId !== d.charId || !app || !app.aplicarFichaDoMestre) return;
    app.aplicarFichaDoMestre(d.charId, d.patch);
  });
  return s;
}

// (jogador) manda ao mestre a ficha do personagem que está nesta campanha
function enviarFicha(codigo, peerId, deNovo) {
  const s = salas.get(codigo);
  if (!s || s.host || !app) return;
  const c = (campsDeOutros().find((x) => x.c.codigo === codigo) || {}).c;
  const me = c && (c.membros || []).find((m) => m.email === eu());
  if (!me || me.charId == null) return;
  const ch = (app.state.chars || []).find((x) => x.id === me.charId);
  if (!ch) return;
  const foto = app.thumb ? app.thumb(ch.foto) : ch.foto;
  // a miniatura da foto fica pronta um instante depois: manda de novo quando ela existir
  if (ch.foto && !foto && !deNovo) setTimeout(() => enviarFicha(codigo, peerId, true), 1200);
  const dados = { email: eu(), charId: ch.id, char: { id: ch.id, nome: ch.nome, foto: foto, sistema: ch.sistema, ficha: ch.ficha || null } };
  const alvos = peerId ? [peerId] : [...s.hostPeers];
  alvos.forEach((pid) => s.ficha.send(dados, { target: pid }));
}

function fecharSala(codigo) {
  const s = salas.get(codigo);
  if (!s) return;
  salas.delete(codigo);
  s.volta.parar(); s.room.leave();
}

// manda a campanha atual para todo mundo da sala (lado do mestre)
function publicar(c) {
  const s = salas.get(c.codigo);
  if (s && s.host) s.camp.send({ dono: eu(), camp: c });
}

function enviarPendentes(codigo, peerId) {
  const s = salas.get(codigo);
  const lista = pendentes();
  const minhas = lista.filter((p) => p.codigo === codigo);
  if (!s || !minhas.length) return;
  minhas.forEach((p) => s.op.send({ email: eu(), membro: p.membro }, { target: peerId }));
  recentes.set(codigo, Date.now());
  gravar(PEND, lista.filter((p) => p.codigo !== codigo));
  setTimeout(() => enviarFicha(codigo, peerId), 1500);
  setTimeout(sincronizar, 3000);
}

// abre e fecha salas conforme as campanhas que eu tenho
function sincronizar() {
  if (!app || !app.state.logged || !eu()) { [...salas.keys()].forEach(fecharSala); return; }
  const quero = new Map();
  for (const c of minhasCamps()) if (c.codigo) quero.set(c.codigo, { host: true, dono: eu(), campId: c.id });
  for (const { dono, c } of campsDeOutros()) {
    if ((c.membros || []).some((m) => m.email === eu())) quero.set(c.codigo, { host: false, dono, campId: c.id });
  }
  for (const p of pendentes()) if (!quero.has(p.codigo)) quero.set(p.codigo, { host: false, dono: p.dono, campId: p.campId });
  for (const cod of buscas.keys()) if (!quero.has(cod)) quero.set(cod, { host: false, dono: '', campId: null });
  for (const cod of [...salas.keys()]) if (!quero.has(cod)) fecharSala(cod);
  for (const [cod, q] of quero) abrirSala(cod, q.host, q.dono, q.campId);
}

let ultimoMeu = '';
let tFicha = null;
export const Rede = {
  attach(component) { app = component; if (window.QSMP_VOLTA) window.QSMP_VOLTA.attach(component); if (window.QSMP_ESPACO) window.QSMP_ESPACO.app = component; sincronizar(); },

  // chamado a cada gravação do app
  onSave(k, v) {
    if (!app) return;
    if (k === 'qsmp.personagens.' + eu()) {
      // minha ficha mudou: o mestre de cada campanha recebe a nova versão
      clearTimeout(tFicha);
      tFicha = setTimeout(() => { for (const [cod, s] of salas) if (!s.host && s.hostPeers.size) enviarFicha(cod); }, 250);
      return;
    }
    if (k.indexOf(CAMP) !== 0) return;
    if (k === CAMP + eu()) {
      // minhas campanhas mudaram: mando as que mudaram para as salas
      const antes = ultimoMeu ? JSON.parse(ultimoMeu) : [];
      ultimoMeu = JSON.stringify(v);
      for (const c of v) {
        const a = antes.find((x) => x.id === c.id);
        if (!a || JSON.stringify(a) !== JSON.stringify(c)) publicar(c);
      }
      setTimeout(sincronizar, 0);
      return;
    }
    // campanha de outro mestre: mando só a minha linha de membro
    const dono = k.slice(CAMP.length);
    for (const c of v) {
      if (!c.codigo) continue;
      const me = (c.membros || []).find((m) => m.email === eu());
      const membro = me ? Object.assign({}, me, { email: undefined }) : null;
      const s = salas.get(c.codigo);
      const lista = pendentes().filter((p) => p.codigo !== c.codigo);
      lista.push({ codigo: c.codigo, dono, campId: c.id, membro });
      gravar(PEND, lista);
      if (s && s.hostPeers.size) [...s.hostPeers].forEach((pid) => enviarPendentes(c.codigo, pid));
    }
    setTimeout(sincronizar, 0);
  },

  // procura uma campanha pelo código (o mestre precisa estar online)
  buscar(codigo, ms = 15000) {
    return new Promise((resolve) => {
      const s = salas.get(codigo);
      const ja = campsDeOutros().find((x) => x.c.codigo === codigo);
      if (s && ja && s.hostPeers.size) { resolve(ja); return; }
      buscas.set(codigo, { resolve, timer: setTimeout(() => { buscas.delete(codigo); resolve(null); sincronizar(); }, ms) });
      sincronizar();
    });
  },

  // o mestre limpa sessões "ao vivo" que ficaram de quando fechou o site
  limparAoVivo() {
    const k = CAMP + eu();
    const arr = ler(k, []);
    if (arr.some((c) => c.aoVivo)) { gravar(k, arr.map((c) => Object.assign({}, c, { aoVivo: null }))); avisar(k); }
    ultimoMeu = JSON.stringify(ler(k, []));
  },

  // (mestre) a última ficha conhecida de um jogador
  fichaDe(codigo, email) { return ler(FICHAS + eu(), {})[codigo + '|' + email] || null; },
  // (mestre) muda a ficha de um jogador: vai na hora se ele estiver com o site aberto, senão fica guardado
  editarFicha(codigo, email, charId, patch) {
    const cache = ler(FICHAS + eu(), {}), k = codigo + '|' + email;
    if (cache[k] && cache[k].charId === charId) {
      cache[k].char = Object.assign({}, cache[k].char, { ficha: Object.assign({}, cache[k].char.ficha || {}, patch) });
      gravar(FICHAS + eu(), cache);
    }
    const s = salas.get(codigo);
    const pid = s && s.host ? [...s.emails].find(([, e]) => e === email) : null;
    if (pid) { s.fset.send({ charId, patch }, { target: pid[0] }); return true; }
    const fila = ler(FILA + eu(), {});
    const antes = fila[k] && fila[k].charId === charId ? fila[k].patch : {};
    fila[k] = { charId, patch: Object.assign({}, antes, patch) };
    gravar(FILA + eu(), fila);
    return false;
  },
  // (mestre) uma operação da loja já saiu para o jogador: a cópia daqui muda junto, para outra mudança de inventário não partir da lista velha
  anotaFicha(codigo, email, charId, patch) {
    const cache = ler(FICHAS + eu(), {}), k = codigo + '|' + email; if (!patch || !cache[k] || cache[k].charId !== charId) return;
    cache[k].char = Object.assign({}, cache[k].char, { ficha: Object.assign({}, cache[k].char.ficha || {}, patch) }); gravar(FICHAS + eu(), cache);
  },
  // de quem é uma conexão (o número é o mesmo na sala da campanha e na da voz)
  emailDoPar(codigo, id) { const s = salas.get(codigo); return (s && s.emails.get(id)) || ''; },
  jogadorOnline(codigo, email) { const s = salas.get(codigo); return !!(s && [...s.emails.values()].includes(email)); },

  eu,
  campanha(codigo) { return minhasCamps().find((c) => c.codigo === codigo) || null; },
  // (mestre) muda uma campanha minha: os jogadores recebem a versão nova
  mudarCampanha(codigo, fn) { const c = minhasCamps().find((x) => x.codigo === codigo); if (c && app) app.updCamp(eu(), c.id, fn); },
  // (jogador) a campanha de outro mestre em que eu estou
  campanhaDeOutro(codigo) { const x = campsDeOutros().find((y) => y.c.codigo === codigo && (y.c.membros || []).some((m) => m.email === eu())); return x ? x.c : null; },
  codigosQueJogo() { return campsDeOutros().filter((x) => (x.c.membros || []).some((m) => m.email === eu())).map((x) => x.c.codigo); },
  // (mestre) manda uma pista para um jogador; devolve false se ele não estiver com o site aberto
  pista(codigo, email, dados) {
    const s = salas.get(codigo); if (!s || !s.host) return false;
    const alvos = [...s.emails].filter(([, e]) => e === email).map(([id]) => id);
    alvos.forEach((id) => Promise.resolve(s.pista.send(dados, { target: id })).catch((e) => console.error(e)));
    return alvos.length > 0;
  },
  // (jogador) avisa o mestre
  pistaAoMestre(codigo, dados) { const s = salas.get(codigo); if (s && !s.host) [...s.hostPeers].forEach((id) => s.pista.send(dados, { target: id })); },

  // celular: o mestre manda para um jogador (email), o jogador manda para o mestre (email = null)
  celular(codigo, email, dados, metadata) {
    const s = salas.get(codigo); if (!s || s.host !== !!email) return false;
    const alvos = s.host ? [...s.emails].filter(([, e]) => e === email).map(([id]) => id) : [...s.hostPeers];
    alvos.forEach((id) => Promise.resolve((metadata ? s.celarq : s.cel).send(dados, metadata ? { target: id, metadata } : { target: id })).catch((e) => console.error(e)));
    return alvos.length > 0;
  },

  // loja: o mestre manda para um jogador (email), o jogador manda para o mestre (email = null)
  loja(codigo, email, dados) {
    const s = salas.get(codigo); if (!s || s.host !== !!email) return false;
    const alvos = s.host ? [...s.emails].filter(([, e]) => e === email).map(([id]) => id) : [...s.hostPeers];
    alvos.forEach((id) => Promise.resolve(s.loja.send(dados, { target: id })).catch((e) => console.error(e)));
    return alvos.length > 0;
  },

  sincronizar,
  parar() { [...salas.keys()].forEach(fecharSala); ultimoMeu = ''; },
  online(codigo) { const s = salas.get(codigo); return !!(s && (s.host || s.hostPeers.size)); },
};

window.QSMP_REDE = Rede;
