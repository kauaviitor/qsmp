// Mesa de mapas: o mestre coloca a mesa pelo livro e ela aparece na tela de todos da call.
// A mesa em si fica na pasta mesa/ e roda num quadro dentro da chamada, só quando é usada. Aqui fica a ligação dela com a voz, a ficha e as pistas.
import { Voz } from './voz.js';
import { Rede } from './rede.js';
import * as Trocas from './trocas.js';

const eu = () => (Rede.eu ? Rede.eu() : '');
const pistas = () => window.QSMP_PISTAS || null;
let site = null, avisar = () => {}, lugar = null, quadro = null, atual = null, codigo = '', completa = true, fase = '', naChamada = false, janela = false, tFora = 0, foto = '';
let cortina = null, fechando = false; // no jogador, a chamada escurece antes de a mesa aparecer
let ouve = null, ouveArq = null, ouveSaiu = null, ouveMudou = null;
let guardados = [];                 // o que chegou antes de a mesa carregar
const emailDe = new Map();          // (mestre) peer -> e-mail de quem está com a mesa aberta
const membros = () => ((Rede.campanha(codigo) || {}).membros || []).filter((m) => m.email && m.email !== eu());

// com o zoom do navegador aumentado, a janela fica pequena e os botões da mesa cobririam o mapa. A mesa é montada num tamanho em que tudo cabe e depois encolhida até a janela.
// No celular e no tablet fica como está, porque lá o botão precisa do tamanho do dedo.
function cabe() {
  const W = innerWidth, H = innerHeight, k = matchMedia('(pointer:fine)').matches && W >= 560 ? Math.max(.5, Math.min(1, W / 1240, H / 690)) : 1;
  document.documentElement.style.setProperty('--mz', k); if (quadro) Object.assign(quadro.style, k < 1 ? { width: 100 / k + '%', height: 100 / k + '%', transform: `scale(${k})`, transformOrigin: '0 0' } : { width: '100%', height: '100%', transform: '' });
}
addEventListener('resize', cabe);
function abrir() {
  clearTimeout(tFora); foto = ''; fase = 'abrindo'; naChamada = janela = false; guardados = []; emailDe.clear();
  Mesa.ponte = ponte(Voz.souMestre);
  quadro = document.createElement('iframe');
  quadro.id = 'mesa-mapa'; quadro.title = 'Mesa com o mapa'; quadro.allow = 'autoplay';
  const plateia = !Voz.souMestre; quadro.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;opacity:0' + (plateia ? '' : ';transition:opacity .6s ease');
  cabe(); quadro.onload = () => focar();
  quadro.src = new URL('../mesa/index.html', import.meta.url).href;
  const q = quadro; if (lugar) lugar.appendChild(q);
  if (plateia) escurece(q); else requestAnimationFrame(() => requestAnimationFrame(() => { q.style.opacity = 1; }));
  avisar();
}
// como no cinema: as luzes da sala baixam devagar, fica tudo preto e a primeira cena surge do escuro
function escurece(q) {
  const c = cortina = document.createElement('div'); fechando = true;
  c.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;opacity:0;transition:opacity 1.9s cubic-bezier(.45,0,.3,1)';
  document.body.appendChild(c); void c.offsetWidth; c.style.opacity = 1;
  setTimeout(() => { if (cortina !== c) return; fechando = false; q.style.opacity = 1; q.style.transition = 'opacity .6s ease'; avisar(); if (fase !== 'abrindo') clareia(); }, 2000);
  setTimeout(() => { if (cortina === c) clareia(); }, 15000); // se a mesa não abrir, o aviso dela precisa aparecer
}
function clareia() { const c = cortina; if (!c || fechando) return; cortina = null; c.style.pointerEvents = 'none'; c.style.transition = 'opacity 1.1s ease'; c.style.opacity = 0; setTimeout(() => c.remove(), 1200); }
function tirar(ja) {
  fechando = false; clareia(); clearTimeout(tFora); atual = null; if (!quadro) return;
  Voz.espaco(null); Voz.barulho(false); const q = quadro; quadro = null; ouve = ouveArq = ouveSaiu = ouveMudou = null; guardados = []; emailDe.clear(); Mesa.ponte = null; naChamada = false; fase = '';
  if (window.QSMP_TRILHA) window.QSMP_TRILHA.cinema(false);
  if (window.QSMP_ATM) window.QSMP_ATM.montarMapa(null);
  q.style.opacity = 0; q.style.pointerEvents = 'none'; setTimeout(() => q.remove(), ja ? 0 : 620); window.focus(); avisar();
}
const focar = () => { try { if (quadro && !naChamada) quadro.contentWindow.focus(); } catch (e) {} };
const entrega = (d, peerId, email) => { if (ouve) ouve(d, peerId, email); else if (guardados.length < 200) guardados.push([d, peerId, email]); };

// quem da chamada é cada e-mail: pela mesa aberta ou, antes disso, pelo personagem que a pessoa mostra
const peersDe = (emails) => Voz.pessoas().filter((p) => !p.eu && emails.includes(emailDe.get(p.id) || (p.extra && p.extra.como && p.extra.como.email))).map((p) => p.id);
// tudo o que a mesa pode pedir ao site
const ponte = (mestre) => ({
  mestre, eu: eu(), codigo, completa,
  espectador: !mestre && ((Rede.campanhaDeOutro(codigo) || {}).membros || []).some((m) => m.email === eu() && m.espectador && m.charId == null), // só assiste: vê o mapa e não mexe em nada
  jogadores: () => membros().filter((m) => !m.espectador || m.charId != null).map((m) => ({ email: m.email, nome: m.charId != null && m.nome || m.jogador || 'Jogador' })),
  ficha: (email) => (site && site.ficha(codigo, email)) || {},
  pe: (email, v) => { if (site) site.pe(codigo, email, v, mestre ? [...emailDe].filter(([, e]) => e === email).map(([p]) => p)[0] : null); },
  pv: (email, v) => { if (site) site.pv(codigo, email, v, mestre ? [...emailDe].filter(([, e]) => e === email).map(([p]) => p)[0] : null); },
  pvx: (email, v) => { if (site) site.pvx(codigo, email, v, mestre ? [...emailDe].filter(([, e]) => e === email).map(([p]) => p)[0] : null); }, // vida extra
  san: (email, v) => { if (site) site.san(codigo, email, v, mestre ? [...emailDe].filter(([, e]) => e === email).map(([p]) => p)[0] : null); },
  // regra opcional que o mestre liga na campanha: null com ela desligada, ou { dt, perde }
  custoRitual: (pe, total) => (((Rede.campanha(codigo) || {}).regras || {}).ocultismo ? window.QSMP_EFEITOS.custoRitual(pe, total) : null),
  // um teste rolado na mesa gasta o que valia só para um teste; um golpe pode dar PV temporários (src/efeitos.js)
  testou: (email, per) => { if (site) site.testou(codigo, email, per); },
  ganha: (email, a) => { if (site) site.ganha(codigo, email, a); },
  // o que a ficha tem para usar na luta (itens, habilidades e origem), e apertar um desses botões daqui
  usaveis: (email) => (site && site.usaveis ? site.usaveis(codigo, email) : []), usa: (email, i, n) => (site && site.usa ? site.usa(codigo, email, i, n) : null),
  // o Oráculo da Gula (src/oraculo.js): a janela, o que fica ligado na ficha e a conta dos turnos
  oraculo: (faz, email, d) => (site ? site.oraculo(faz, codigo, email, faz === 'fimTurno' ? { todos: membros().map((m) => m.email) } : d) : null),
  passou: (email) => (site ? site.passou(codigo, email, membros().map((m) => m.email)) : []),
  quebraLampiao: (email) => { if (site) site.quebraLampiao(codigo, email); }, // o tiro acertou o lampião aceso
  itens: (email) => (site && site.app ? Trocas.lista(site.app.fichaNaMesa(codigo, email)) : []), // o inventário, para dar e trocar
  passaItem: (de, para, k) => (mestre && site && site.app ? Trocas.troca(site.app, codigo, de, para, k) : ''), // devolve o nome do item, ou nada se não deu
  tokens: (o) => !!site && site.tokens(codigo, o), // as imagens do token ficam no personagem de quem joga
  // (mestre) os sons do site mandados pela mesa: para todos, ou só para quem ele escolheu
  sons: () => { const T = mestre && window.QSMP_TRILHA; if (!T) return null; const e = T.estado, um = (l) => l.map(({ id, nome, grupo }) => ({ id, nome, grupo })); return { efeitos: um([...T.efeitos, ...T.mente]), direcoes: um(T.direcoes), cenas: um(T.cenas), ambientes: um(T.ambientes), niveis: [...T.niveis], nivel: T.nivelAtual, cena: e.cena, ambs: [...e.ambs], sil: e.sil, abafados: e.abaf ? membros().map((m) => m.email) : membros().filter((m) => peersDe([m.email]).some((p) => T.abafadoPara(p))).map((m) => m.email) }; },
  tocaSom: (id, emails, dir) => { const T = mestre && window.QSMP_TRILHA; if (T) T.efeitoPara(id, emails ? peersDe(emails) : null, dir); },
  abafa: (emails, on) => { const T = mestre && window.QSMP_TRILHA; if (T) T.abafarPara(peersDe(emails), !!on); },
  trilha: (faz, v) => { const T = mestre && window.QSMP_TRILHA; if (T && ['cena', 'nivel', 'ambiente', 'silencio'].includes(faz)) T[faz](v); },
  bolsa: (email) => { const p = pistas(); return p ? p.bolsa(codigo, email).pistas : []; }, // as pistas no inventário de alguém
  abreMinha: async (id) => { const p = pistas(); return !!p && p.verDaFicha(codigo, '', id); }, // o mestre olha uma pista dele
  lanternas: (email) => { const p = pistas(); return p ? p.temDe(codigo, email) : {}; },
  darLanterna: (email, t, tem) => { const p = pistas(); if (p) p.lanterna(codigo, email, t, tem); },
  loja: (nome) => (mestre && window.QSMP_LOJA ? window.QSMP_LOJA.doToken(codigo, nome) : null), // a loja ligada a um NPC do mapa (src/loja.js)
  lojaFaz: (o, a, b) => { const J = window.QSMP_LOJA; if (!J || !mestre) return; if (o === 'cria') J.criarDoToken(codigo, a, b); else if (o === 'edita') J.abrirMestre(codigo, { id: a }); else if (o === 'dinheiro') J.abrirMestre(codigo, { aba: 'dinheiro' }); else if (o === 'abre') J.abre(codigo, a, b); else if (o === 'fecha') J.fecha(codigo, b); },
  pistas: async () => { const p = pistas(); return p ? p.minhas(codigo) : []; },
  entregar: async (id, emails) => { const p = pistas(); return !!p && p.entregar(codigo, id, emails); },
  verDeNovo: async (id) => { const p = pistas(); return !!p && p.verDeNovo(codigo, id); },
  abrirPistas: () => { const c = Rede.campanha(codigo), p = pistas(); if (c && p) p.abrirMestre(codigo, c.nome); },
  mandar: (d, peerId) => Voz.mandarMesa(mestre || d.t !== 'oi' ? d : { t: 'oi', email: eu() }, peerId),
  mandarArq: (buf, meta, peerId) => Voz.mandarMesaArq(new Uint8Array(buf).slice(), meta, peerId), // cópia feita aqui: o quadro tem o próprio ArrayBuffer e a rede não o reconheceria
  aoReceber: (f) => { ouve = f; const l = guardados; guardados = []; l.forEach((x) => f(...x)); },
  aoArquivo: (f) => { ouveArq = f; }, aoSair: (f) => { ouveSaiu = f; }, aoMudar: (f) => { ouveMudou = f; },
  falando: () => Voz.pessoas().filter((p) => p.falando).map((p) => (p.eu ? eu() : emailDe.get(p.id) || (p.extra && p.extra.como && p.extra.como.email) || '')).filter(Boolean),
  som: () => Voz.saidaSom,
  // áudio 3D e medidor de barulho (mesa/voz3.js)
  quem: () => Voz.quem(), espaco: (d) => Voz.espaco(d), barulho: (medir) => Voz.barulho(medir),
  vendoPista: () => !!document.getElementById('pistas-3d'), pausado: () => naChamada || !!Voz.pausaAtual,
  tela: (t) => { fase = t; if (t !== 'abrindo') clareia(); if (t === 'mapa' && quadro && window.QSMP_ATM) window.QSMP_ATM.montarMapa(quadro.contentDocument); avisar(); }, janela: (on) => { janela = !!on; avisar(); }, entrou: () => focar(), pronto: () => {},
  esperados: () => Voz.pessoas().filter((p) => !p.eu && p.papel === 'JOGADOR').length,
  cinema: (on) => { if (window.QSMP_TRILHA) window.QSMP_TRILHA.cinema(on); },
  tecla: (tipo) => window.dispatchEvent(new KeyboardEvent(tipo, { key: 'v' })),
  fechar: () => { if (mestre) Voz.mandarMesa({ t: 'fecha', n: atual }); tirar(); },
});

const Mesa = {
  ponte: null,
  attach(f, s) { avisar = f; site = s; },
  // onde a mesa entra na tela da chamada
  lugar(el) { lugar = el; if (el && quadro && !quadro.parentNode) el.appendChild(quadro); },
  get aberta() { return !!quadro; },
  get noMapa() { return !!quadro && !naChamada && !fechando; },
  get escurecendo() { return fechando; },
  get cena() { return janela || fase === 'abrindo' || fase === 'entrada'; }, // carregando, na abertura ou com uma janela da mesa aberta: nada por cima
  verChamada(sim) { naChamada = !!sim; avisar(); if (!sim) requestAnimationFrame(focar); },
  // alguma coisa mudou no site: ficha, lanterna, volume
  mudou() {
    if (!ouveMudou) return; const m = Voz.souMestre, l = m ? membros().map((x) => x.email) : [eu()];
    const f = JSON.stringify([Voz.saidaSom, l.map((e) => { const x = Mesa.ponte.ficha(e); return [e, x.versao, x.pe, x.nome]; }), l.map((e) => Mesa.ponte.bolsa(e).map((p) => p.id)), m ? [Mesa.ponte.jogadores(), l.map(Mesa.ponte.lanternas)] : 0]);
    if (f !== foto) { const antes = foto; foto = f; if (antes) ouveMudou(); }
  },
  // ---------- mestre ----------
  // rolou pela ficha ou pelo livro com o mapa aberto: o dado também cai na mesa, e os jogadores veem só o vulto
  rolar(d) { if (!quadro || !Voz.souMestre || fase !== 'mapa' || d.valores.length > 20) return false; entrega({ t: 'rolei', ...d }); return true; },
  colocar(cod, comAbertura) {
    if (quadro || !Voz.souMestre) return;
    codigo = cod; completa = !!comAbertura; atual = Date.now(); abrir(); Voz.mandarMesa({ t: 'abre', n: atual });
  },
  guardar() { if (!quadro) return; naChamada = false; avisar(); entrega({ t: 'guardar' }); tFora = setTimeout(() => { if (quadro) { Voz.mandarMesa({ t: 'fecha', n: atual }); tirar(); } }, 14000); },
};
Voz.ligarMesa({
  // chegou algo da mesa pela call. No mestre, o e-mail só vale se for de alguém da campanha
  receber(d, peerId) {
    if (!d || typeof d.t !== 'string') return;
    if (Voz.souMestre) {
      if (!quadro) return; let email = null;
      if (d.t === 'oi') { email = typeof d.email === 'string' && membros().some((m) => m.email === d.email) ? d.email : null; if (email) emailDe.set(peerId, email); else emailDe.delete(peerId); }
      entrega(d, peerId, email); return;
    }
    if (d.t === 'abre') { if (atual === d.n) { if (ouve) Voz.mandarMesa({ t: 'oi', email: eu() }); return; } /* a conexão caiu e voltou: se apresenta de novo */ tirar(true); codigo = Voz.codigo; atual = d.n; abrir(); }
    else if (d.t === 'fecha') { if (d.n === atual) tFora = setTimeout(() => tirar(), 2500); }
    else if (quadro) entrega(d, peerId, null);
  },
  arquivo(buf, meta, peerId) { if (ouveArq && buf instanceof ArrayBuffer) ouveArq(buf, meta, peerId); },
  entrou(peerId) { if (quadro && Voz.souMestre) Voz.mandarMesa({ t: 'abre', n: atual }, peerId); },
  saiu(peerId) { emailDe.delete(peerId); if (ouveSaiu) ouveSaiu(peerId); if (quadro && !Voz.souMestre && !Voz.pessoas().some((p) => p.id !== peerId && p.papel === 'MESTRE')) entrega({ t: 'cena', k: 'sozinho' }, null, null); }, // o mestre caiu: ninguém fica com a tela presa
  acabou() { tirar(true); },
});
window.QSMP_MESA = Mesa;
