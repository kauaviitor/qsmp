// A sessão aguenta queda. Enquanto a sessão está aberta, este PC anota onde ela estava; se a página
// recarregar, aparece o convite para voltar. No jogador, mostra o aviso de espera quando o mestre cai.
import { Voz } from './voz.js';
import { Rede } from './rede.js';
import { janela, faixa, texto, botao, linha } from './janela.js';

const CHAVE = 'qsmp.sessaoViva';
const VALE = { mestre: 2 * 3600e3, jogador: 10 * 60e3 };
let app = null, gravando = false, escrito = '', quando = 0, trava = null, conferido = '', aberta = null;

const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; } };
const apagar = () => { try { localStorage.removeItem(CHAVE); } catch (e) {} };
const ehMestre = () => !app.state.liveKey;

function foto() {
  const s = app.state, m = ehMestre(), T = window.QSMP_TRILHA;
  return {
    email: s.email, papel: m ? 'mestre' : 'jogador', codigo: Voz.codigo, titulo: s.sessionTitle, inicio: s.startedAt,
    campId: m ? s.openId : null, key: s.liveKey || null,
    mesa: m && !!(window.QSMP_MESA && window.QSMP_MESA.aberta), pausa: m && Voz.pausaAtual ? Voz.pausaAtual.id : null,
    trilha: m && T && T.guardar ? T.guardar() : null,
  };
}
function anotar(ja) {
  const f = foto(), semPos = JSON.stringify(Object.assign({}, f, { trilha: f.trilha && Object.assign({}, f.trilha, { pos: 0 }) }));
  if (!ja && semPos === escrito && Date.now() - quando < 5000) return;
  escrito = semPos; quando = Date.now();
  try { localStorage.setItem(CHAVE, JSON.stringify(Object.assign(f, { em: quando }))); } catch (e) {}
}
// enquanto a sessão está aberta numa aba, outra aba não oferece a volta
function travar() {
  if (trava || !navigator.locks) return;
  trava = () => {};
  navigator.locks.request('qsmp-sessao-viva', { ifAvailable: true }, (l) => (l ? new Promise((r) => { trava = r; }) : null)).catch(() => {});
}
function soltar() { if (trava) trava(); trava = null; }
async function outraAba() {
  if (!navigator.locks) return false;
  const q = await navigator.locks.query(); return (q.held || []).some((l) => l.name === 'qsmp-sessao-viva');
}

async function esperarVoz(ok) {
  for (let i = 0; i < 80; i++) { if (ok()) return true; await new Promise((r) => setTimeout(r, 250)); }
  return false;
}
function abrirTela(estado) { app.skip(); app.setState(Object.assign({ picked: null }, estado)); }
const relogio = () => { clearInterval(app.clock); app.clock = setInterval(() => app.forceUpdate(), 1000); };

async function voltarMestre(r) {
  abrirTela({ side: 'mestre', openId: r.campId, inCamp: true, bookAnim: 'out', editing: false, inviteCode: r.codigo, liveKey: null, sessionTitle: r.titulo, session: 'live', startedAt: r.inicio, vozErro: '' });
  app.updCamp(r.email, r.campId, (c) => Object.assign(c, { aoVivo: { titulo: r.titulo, inicio: r.inicio } }));
  relogio(); app.entrarVoz(r.codigo);
  if (!(await esperarVoz(() => Voz.souMestre))) return;
  if (r.trilha && window.QSMP_TRILHA) window.QSMP_TRILHA.retomar(r.trilha);
  if (r.pausa) Voz.pausa(r.pausa);
  if (!r.mesa || !window.QSMP_MESA) return;
  // o mapa pesa ao abrir: primeiro as pessoas se reconectam, depois ele volta
  await Promise.race([esperarVoz(() => Voz.pessoas().length > 1), new Promise((ok) => setTimeout(ok, 8000))]);
  if (Voz.souMestre) window.QSMP_MESA.colocar(r.codigo, false);
}
function encerrarMestre(r) {
  // fimDe avisa quem ficou esperando que esta sessão acabou de vez
  app.updCamp(r.email, r.campId, (c) => Object.assign(c, { sessoes: (c.sessoes || 0) + 1, aoVivo: null, fimDe: r.inicio }));
}
const campDe = (r) => app.allCamps().find((x) => (r.papel === 'mestre' ? x.dono === r.email && x.c.id === r.campId : x.key === r.key));

async function oferecer() {
  const r = ler(), s = app.state;
  if (!r || r.email !== s.email || !VALE[r.papel] || Date.now() - r.em > VALE[r.papel]) return;
  const x = campDe(r); if (!x) { apagar(); return; }
  if (r.papel === 'jogador' && !(x.c.aoVivo && x.c.aoVivo.inicio === r.inicio)) return;
  if (await outraAba()) return;
  if (aberta || app.state.session) return;
  const m = r.papel === 'mestre';
  const sair = () => { aberta.fechar(); aberta = null; apagar(); if (m) encerrarMestre(r); };
  aberta = janela('voltar para a sessão?', [
    texto(m ? '“' + r.titulo + '”, de ' + x.c.nome + ', ficou aberta quando esta página fechou. Quem estava na chamada espera até 10 minutos por você.' : 'Você estava em “' + r.titulo + '”, de ' + x.c.nome + ', quando esta página fechou.'),
    m && r.mesa && texto('O mapa volta junto, do jeito que estava.', true),
    linha(botao(m ? 'Encerrar a sessão' : 'Agora não', sair), botao('Voltar para a sessão', () => {
      aberta.fechar(); aberta = null;
      if (m) { voltarMestre(r); return; }
      const y = campDe(r); if (!y || !y.c.aoVivo) { app.skip(); return; }
      abrirTela({ side: 'jogador', pTab: 'camps', pCampKey: r.key }); app.joinLive(y);
    }, true)),
  ]);
  const b = aberta.corpo.querySelectorAll('button'); b[b.length - 1].focus();
}

// ---------- jogador: o mestre caiu ----------
let faixaEspera = null;
function verEspera() {
  if (!Voz.esperando) { if (faixaEspera) { faixaEspera.remove(); faixaEspera = null; } return; }
  if (!faixaEspera) faixaEspera = faixa('qsmp-espera', 'A conexão com o mestre caiu. Seu lugar está guardado, e a sessão continua assim que der.', [botao('Sair da sessão', () => app.leaveLive())]);
  const c = Rede.campanhaDeOutro(Voz.codigo);
  if (c && c.fimDe && c.fimDe === app.state.startedAt) Voz.desistirDaEspera();
}

function passo() {
  if (!app) return;
  const s = app.state;
  verEspera();
  if (s.session === 'live' && Voz.on) { gravando = true; travar(); anotar(); return; }
  if (gravando && s.session !== 'live') { gravando = false; escrito = ''; apagar(); soltar(); }
  const quem = s.logged ? s.email : '';
  if (quem !== conferido) { conferido = quem; if (quem) { oferecer().catch((e) => console.error(e)); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } }
}
export const Volta = { attach(a) { if (app) { app = a; return; } app = a; setInterval(passo, 700); window.addEventListener('pagehide', () => { if (gravando && app.state.session === 'live') anotar(true); }); } };
window.QSMP_VOLTA = Volta;
