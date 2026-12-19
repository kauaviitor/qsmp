// Liga os PCs da mesa direto entre si (WebRTC), sem servidor nem conta.
// Cada campanha tem uma "sala" com o nome do código. O PC do mestre guarda a
// campanha e manda a versão atual para os jogadores; os jogadores mandam ao mestre
// só a própria ficha na mesa (entrar, trocar personagem, sair).
import { joinRoom } from 'trystero';

const APP_ID = 'kauaviitor.github.io/qsmp';
const CAMP = 'qsmp.campanhas.';
const PEND = 'qsmp.pendentes';

let app = null;
const salas = new Map();   // código -> { room, enviar: {...}, host: bool, dono, campId, hostPeers:Set }
const buscas = new Map();  // código -> { resolve, timer }
const recentes = new Map(); // código -> quando mandei minha linha ao mestre

const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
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
  const [ola, camp, op] = ['ola', 'camp', 'op'].map((n) => room.makeAction(n));
  const s = { room, ola, camp, op, host, dono, campId, hostPeers: new Set() };
  salas.set(codigo, s);

  room.onPeerJoin(({ peerId }) => {
    ola.send({ email: eu(), nome: app ? app.state.name : '', host: s.host }, { target: peerId });
  });
  room.onPeerLeave(({ peerId }) => {
    if (s.hostPeers.delete(peerId) && !s.host && s.hostPeers.size === 0) {
      // o mestre saiu: a sessão ao vivo dele acabou para mim
      const arr = ler(CAMP + s.dono, []); const c = arr.find((x) => x.id === s.campId);
      if (c && c.aoVivo) { c.aoVivo = null; guardarDeOutro(s.dono, c); }
    }
  });
  ola.onMessage((d, { peerId }) => {
    if (d && d.host) {
      s.hostPeers.add(peerId);
      if (!s.host) enviarPendentes(codigo, peerId);
    } else if (s.host) {
      const c = minhasCamps().find((x) => x.codigo === codigo);
      if (c) camp.send({ dono: eu(), camp: c }, { target: peerId });
    }
  });
  camp.onMessage((d, { peerId }) => {
    if (s.host || !d || !d.camp || d.camp.codigo !== codigo) return;
    s.hostPeers.add(peerId); s.dono = d.dono; s.campId = d.camp.id;
    const b = buscas.get(codigo);
    if (b) { clearTimeout(b.timer); buscas.delete(codigo); b.resolve({ dono: d.dono, c: d.camp }); }
    const souMembro = (d.camp.membros || []).some((m) => m.email === eu());
    const tenhoPendente = pendentes().some((p) => p.codigo === codigo);
    const recente = Date.now() - (recentes.get(codigo) || 0) < 10000;
    if (souMembro || b || tenhoPendente) guardarDeOutro(d.dono, d.camp);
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
  return s;
}

function fecharSala(codigo) {
  const s = salas.get(codigo);
  if (!s) return;
  salas.delete(codigo);
  s.room.leave();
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
export const Rede = {
  attach(component) { app = component; sincronizar(); },

  // chamado a cada gravação do app
  onSave(k, v) {
    if (!app || k.indexOf(CAMP) !== 0) return;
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

  sincronizar,
  parar() { [...salas.keys()].forEach(fecharSala); ultimoMeu = ''; },
  online(codigo) { const s = salas.get(codigo); return !!(s && (s.host || s.hostPeers.size)); },
};

window.QSMP_REDE = Rede;
