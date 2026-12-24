// A ligação com o site: os dados e a rede ficam em src/celular.js, do lado de fora do quadro. Aqui só dá nome a eles.
// No tablet, o mestre abre o celular de um jogador por dentro de outro quadro: é o mesmo aparelho, só de olhar. Nada do que ele toca ali muda alguma coisa.
const alvo = decodeURIComponent((location.hash.match(/^#ver=(.+)$/) || [])[1] || '');
const SEM = { em: 0, hist: [], ins: {}, contas: {}, anon: [] };
function espelho(N) {
  const S = { ...N.S, eu: alvo, mestre: false, espelho: true, vendo: null, pres: {} }, nada = () => {}, ouve = new Set(), larga = N.escuta((e) => vem(e));
  const notif = (N.doZap(alvo).flatMap((th) => N.chegaram(th, alvo).filter((m) => m.de !== alvo && !m.vis[alvo] && !['sis', 'lig'].includes(m.tipo)).map((m) => faz(th, m)))).sort((a, b) => b.em - a.em).slice(0, 12);
  function faz(th, m) { const p = N.quem(m.de), g = th === N.GRUPO; return { id: 'v' + m.id, m: m.id, em: m.em, th, de: m.de, tit: g ? N.primeiro(p.nome) + ' em Equipe' : p.nome, mid: m.tipo === 'img' && !m.some ? m.midia : '', txt: m.some ? 'Mensagem que some ao ler' : p.tipo === 'ordem' && !g ? 'Nova ordem para você' : N.resumo(m) }; }
  // o núcleo do mestre visto como se fosse o do jogador
  const d = new Proxy(N.S.d, { get: (o, k) => (k === 'notif' ? notif : k === 'st' ? N.statusDe(alvo) : k === 'mem' ? N.S.d.mems[alvo] || SEM : k === 'rasc' ? {} : o[k]), set: () => true });
  Object.defineProperties(S, { d: { value: d }, dig: { get: () => N.S.dig }, lig: { get: () => (N.S.lig && N.S.lig.ag === alvo ? N.S.lig : null) } });
  const conta = (e) => ouve.forEach((f) => f(e)), meu = (th) => !th || N.agsDe(th).includes(alvo);
  function vem(e) {
    if (!meu(e.th) || (e.ag && e.ag !== alvo)) return; let n = null;
    if (e.t === 'msg') { const m = e.m; if (m.preso && m.preso.includes(alvo)) return; if (m.de !== alvo && !m.vis[alvo] && !['sis', 'lig'].includes(m.tipo) && S.vendo !== e.th && !notif.some((x) => x.m === m.id)) { n = faz(e.th, m); notif.unshift(n); notif.length = Math.min(12, notif.length); } }
    if (e.t === 'leu' || e.t === 'apagou' || e.t === 'apag') { const l = N.chegaram(e.th, alvo); for (let i = notif.length; i--;) { const m = l.find((x) => x.id === notif[i].m); if (notif[i].th === e.th && (!m || m.vis[alvo] || m.apag)) { notif.splice(i, 1); } } conta(e); conta({ t: 'notif' }); return; }
    conta(e); if (n) conta({ t: 'notif', n });
  }
  const limpaNotif = (f) => { for (let i = notif.length; i--;) if (f(notif[i])) notif.splice(i, 1); conta({ t: 'notif' }); };
  const x = { ...N, S, mestre: false, rascunho: {}, escuta: (f) => { ouve.add(f); return () => ouve.delete(f); }, limpaNotif, ligado: () => !!N.S.d.ag[alvo].sinal, podeLigar: () => false };
  for (const k of ['mudou', 'mandar', 'ler', 'sumir', 'confirmar', 'digitar', 'publicar', 'reagePost', 'repostar', 'comentar', 'curtirCom', 'apagarCom', 'apagarPost', 'alcance', 'lembra', 'lembraVideo', 'guarda', 'aparelho', 'ligar', 'atender', 'desligar', 'reagir', 'apagarMinha', 'postar', 'viuSt', 'tirarSt', 'mostraTela', 'apagar', 'editar']) x[k] = nada; x.subir = async () => { throw new Error('Aqui é só para olhar.'); };
  x.larga = larga; return x;
}
const site = parent.QSMP_CELULAR ? parent : parent.parent, real = site.QSMP_CELULAR.ponte;
export const N = alvo ? espelho(real.n) : real.n, S = N.S;
export const P = alvo ? { espelho: alvo, aberto: () => true, abrir() {}, fechar() {}, pronto() {}, segura() {}, tecla() {}, altura: () => innerHeight, saida: () => ({ surdo: true }), tela: () => real.n.S.telas[alvo] || null, noSite: () => real.n.online(alvo) } : real;
const soltas = []; export const escuta = (f) => { const x = N.escuta(f); soltas.push(x); return x; };
P.larga = () => { soltas.forEach((f) => f()); soltas.length = 0; if (N.larga) N.larga(); };
if (alvo) addEventListener('pagehide', () => P.larga());
export const { publicar, reagePost, repostar, comentar, curtirCom, apagarCom, apagarPost, alcance, achar, autor, arroba, conta, contaCom, lembra, lembraVideo, NOMES, uso, guarda, viram, OPC, reagir, apagarMinha, statusDe, postar, viuSt, tirarSt, presente, mostraTela, vistoEm, rascunho, apagar, editar, melhor, GRUPO, id, mudou, ags, ehAg, quem, partes, agsDe, nomeTh, primeiro, chegaram, noMestre, doZap, novas, novasMestre, naoLidas, tipoDe, capaDe, tem, resumo, subir, mandar, ler, sumir, confirmar, digitar, digita, limpaNotif, novoNpc, novoNumero, revelar, aparelho, efeito, mudaHora, online, alcanca, ligar, atender, desligar, podeLigar, ligado, hora, agora, quando, faz } = N;
