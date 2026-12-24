// Atmosfera do QSMP: a luz das bordas da call muda junto com a cena da trilha.
// Na call fica ATRÁS dos quadros e dos botões. Com a mesa aberta, passa por cima do mapa, mas nunca dos botões nem dos textos.
// Nada viaja pela rede além do estado da trilha (cena, nível, silêncio, ligada ou não).
// Só anima opacity e transform (a placa de vídeo faz tudo) e nada pisca rápido.
import { Trilha } from './trilha.js';

const TROCA = 3;       // segundos, igual à música
const FECHA = 6;       // o silêncio fecha as bordas no mesmo tempo em que o som abafa

const borda = (cor, de) => `background:radial-gradient(ellipse 72% 72% at 50% 50%,transparent ${de}%,${cor} 100%)`;
const cantos = (cor, t) => 'background:' + ['0% 0%', '100% 0%', '0% 100%', '100% 100%'].map((p) => `radial-gradient(ellipse ${t}% ${t}% at ${p},${cor},transparent 100%)`).join(',');
const lados = (cor, x, y) => `background:linear-gradient(90deg,${cor},transparent ${x}%,transparent ${100 - x}%,${cor}),linear-gradient(0deg,${cor},transparent ${y}%,transparent ${100 - y}%,${cor})`;
const anima = (nome, s, resto) => `animation:${nome} ${s}s ${resto || 'ease-in-out infinite'}`;
const luz = (...css) => `<i style="${css.join(';')}"></i>`;

// números sempre iguais, para a poeira não mudar de lugar a cada troca
const sorte = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const varios = (qtd, semente, fn) => Array.from({ length: qtd }, (_, i) => fn((k) => sorte(semente + i * 7.3 + k), i)).join('');

// pontinhos de poeira perto das laterais
const poeira = (qtd, semente, cor, modo) => varios(qtd, semente, (r, i) => {
  const x = (i % 2 ? 100 - r(1) * 17 : r(1) * 17).toFixed(1), t = (2 + r(3) * 2).toFixed(1), s = 13 + r(4) * 11;
  return `<b style="left:${x}%;top:${(8 + r(2) * 84).toFixed(1)}%;width:${t}px;height:${t}px;border-radius:50%;background:${cor};animation:${modo || 'atmPo'} ${s.toFixed(1)}s linear -${(r(5) * s).toFixed(1)}s infinite"></b>`;
});
// riscos verticais correndo nas laterais
const riscos = (qtd, semente, seg, forca) => varios(qtd, semente, (r, i) => {
  const x = (i % 2 ? 100 - r(1) * 11 : r(1) * 11).toFixed(1), s = seg * (0.8 + r(3) * 0.5);
  return `<b style="left:${x}%;top:0;width:${r(4) > 0.6 ? 2 : 1}px;height:${Math.round(16 + r(2) * 18)}vh;background:linear-gradient(0deg,rgba(205,212,225,${forca}),transparent);animation:atmRisco ${s.toFixed(2)}s linear -${(r(5) * s).toFixed(2)}s infinite"></b>`;
});
const nevoa = (cor, alt, seg, volta) => `<i style="top:auto;height:${alt}vh;width:200%;background:radial-gradient(ellipse 21% 62% at 22% 100%,${cor},transparent) 0 0/50% 100%,radial-gradient(ellipse 31% 80% at 68% 100%,${cor},transparent) 0 0/50% 100%;${anima('atmNevoa', seg, 'linear infinite' + (volta ? ' reverse' : ''))}"></i>`;

// cada camada: [força no calmo, no tenso, no desesperador], desenho
const CENAS = {
  vigilia: [
    [[0.45, 0.7, 1], luz(borda('rgba(176,180,190,.13)', 34), anima('atmRespira', 14))],
  ],
  investigacao: [
    [[0.4, 0.7, 1], luz('background:radial-gradient(ellipse 62% 58% at 50% -8%,rgba(120,170,220,.34),transparent),' + borda('rgba(70,110,155,.26)', 40).slice(11), anima('atmRespira', 18))],
    [[0.6, 0.8, 1], poeira(6, 11, 'rgba(190,215,240,.75)')],
    [[0, 0.8, 1], poeira(8, 83, 'rgba(190,215,240,.75)')],
    [[0, 0, 1], poeira(12, 157, 'rgba(200,222,245,.85)')],
  ],
  exploracao: [
    [[0.45, 0.75, 1], nevoa('rgba(150,168,166,.18)', 34, 70)],
    [[0, 0.7, 1], nevoa('rgba(140,160,160,.15)', 52, 105, true)],
    [[0, 0, 1], nevoa('rgba(160,176,176,.13)', 74, 58)],
  ],
  tensao: [
    [[0.6, 0.8, 1], luz('background:radial-gradient(ellipse 80% 80% at 50% 50%,rgba(140,150,172,.24),rgba(120,130,152,.15))')],
    [[0.6, 0.85, 1], luz(borda('#000', 18), anima('atmFechar', 100, 'ease-in-out both'))],
    [[0, 0.45, 1], luz(borda('#000', 30), anima('atmAperta', 9))],
  ],
  perigo: [
    [[0.35, 0.65, 1], luz(cantos('rgba(140,14,14,.46)', 46), anima('atmFalha', 13, 'linear infinite'))],
    [[0, 0.4, 1], luz(borda('rgba(110,8,8,.38)', 44), anima('atmRespira', 7))],
  ],
  combate: [
    [[0.35, 0.65, 1], luz(lados('rgba(140,58,22,.3)', 9, 13))],
    [[0.3, 0.6, 1], luz(lados('rgba(226,120,46,.2)', 15, 21), anima('atmGolpe', 4.4))],
    [[0, 0, 0.8], luz(borda('rgba(226,104,38,.18)', 48), anima('atmGolpe', 4.4, 'ease-in-out -2.2s infinite'))],
  ],
  perseguicao: [
    [[0.4, 0.7, 1], luz('background:linear-gradient(90deg,rgba(120,132,155,.28),transparent 16%,transparent 84%,rgba(120,132,155,.28))')],
    [[0.7, 0.8, 1], riscos(6, 21, 2.6, 0.34)],
    [[0, 0.8, 1], riscos(8, 95, 1.8, 0.4)],
    [[0, 0, 1], riscos(12, 171, 1.2, 0.5)],
  ],
  ritual: [
    [[0.35, 0.65, 1], luz(borda('rgba(155,12,22,.46)', 40), anima('atmCoracao', 1.9))],
    [[0, 0.35, 1], luz(borda('rgba(120,6,16,.34)', 14), anima('atmCoracao', 1.9))],
  ],
  luto: [
    [[0.55, 0.8, 1], luz('background:radial-gradient(ellipse 70% 62% at 50% -6%,rgba(150,160,178,.3),transparent)', anima('atmCai', 45, 'ease-in-out both'))],
    [[0.3, 0.65, 1], luz('background:linear-gradient(0deg,rgba(62,72,92,.42),transparent 55%)')],
    [[0, 0, 1], poeira(14, 233, 'rgba(170,176,188,.7)', 'atmCinza')],
  ],
  alivio: [
    [[0.45, 0.72, 1], luz(borda('rgba(236,170,96,.24)', 22), anima('atmAbre', 14, 'ease-out both'))],
    [[0.4, 0.7, 1], luz('background:radial-gradient(ellipse 60% 46% at 50% 106%,rgba(240,176,104,.24),transparent)', anima('atmRespira', 16))],
    [[0, 0.5, 1], poeira(10, 307, 'rgba(250,208,150,.7)')],
  ],
};
// o mapa já é escuro e cheio de detalhe, e a luz feita para o fundo da call some nele. Lá cada cena ganha também uma borda própria, forte desde o nível calmo
const MOLDURA = { vigilia: '188,196,214', investigacao: '74,140,214', exploracao: '128,176,160', tensao: '96,112,150', perigo: '214,22,18', combate: '236,104,30', perseguicao: '150,168,206', ritual: '206,12,30', luto: '104,122,168', alivio: '246,176,92' };
const VIDA = { perigo: ['atmFalha', 13, 'linear infinite'], combate: ['atmBrasa', 4.4], ritual: ['atmBate', 1.9] };   // as outras respiram devagar
// as cores claras pesam mais, então entram mais leves
const moldura = (c) => { const f = ['vigilia', 'exploracao', 'perseguicao', 'alivio'].includes(c) ? .8 : 1, v = (a) => `rgba(${MOLDURA[c]},${(a * f).toFixed(2)})`; return luz(`background:linear-gradient(90deg,${v(.62)},transparent 13%,transparent 87%,${v(.62)}),linear-gradient(0deg,${v(.62)},transparent 17%,transparent 83%,${v(.62)}),radial-gradient(ellipse 78% 78% at 50% 50%,transparent 56%,${v(.5)} 100%)`, anima(...(VIDA[c] || ['atmBrasa', 9]))); };
const FORCA_MAPA = [0.68, 0.84, 1];
const COR = { luto: [1, 2, 3] };   // quanto os quadros perdem de cor em cada nível

const CSS = `
.atm{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict}
.atm i,.atm b{position:absolute;display:block;will-change:transform,opacity}
.atm i{inset:0}
.atm-cena,.atm-capa{position:absolute;inset:0;transition:opacity ${TROCA}s ease-in-out,visibility 0s}
.atm-cena.fora,.atm-capa.fora{opacity:0!important;visibility:hidden;transition:opacity ${TROCA}s ease-in-out,visibility 0s ${TROCA}s}
.atm-fim{position:absolute;inset:0;opacity:0;transform:scale(1.7);background:radial-gradient(ellipse 72% 72% at 50% 50%,transparent 25%,#020202 88%);transition:opacity ${TROCA}s ease-in-out,transform ${TROCA}s ease-in-out}
.atm.sil .atm-fim{opacity:1;transform:none;transition-duration:${FECHA}s}
.atm.sil .atm-cena:not(.fora){opacity:.4;transition-duration:${FECHA}s}
.atm.sil i,.atm.sil b,.atm.para i,.atm.para b{animation-play-state:paused!important}
/* só câmeras e retratos: mapa compartilhado e barras de vida ficam com a cor certa */
.atm-grade>div:not([data-mapa]) :is(video,img){transition:filter ${TROCA}s ease-in-out}
[data-atm-cor="1"] .atm-grade>div:not([data-mapa]) :is(video,img){--atm-sat:.8;filter:saturate(.8)}
[data-atm-cor="2"] .atm-grade>div:not([data-mapa]) :is(video,img){--atm-sat:.58;filter:saturate(.58)}
[data-atm-cor="3"] .atm-grade>div:not([data-mapa]) :is(video,img){--atm-sat:.35;filter:saturate(.35)}
@keyframes atmRespira{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes atmPo{0%{opacity:0;transform:none}20%{opacity:.8}50%{transform:translate(14px,-46px)}80%{opacity:.6}100%{opacity:0;transform:translate(-6px,-92px)}}
@keyframes atmCinza{0%{opacity:0;transform:none}20%{opacity:.7}80%{opacity:.5}100%{opacity:0;transform:translate(16px,120px)}}
@keyframes atmNevoa{to{transform:translateX(-50%)}}
@keyframes atmFechar{from{opacity:0}to{opacity:1}}
@keyframes atmAperta{0%,100%{opacity:.45;transform:scale(1.18)}50%{opacity:1;transform:none}}
@keyframes atmFalha{0%,58%{opacity:1}61%{opacity:.4}65%{opacity:.85}70%{opacity:.3}77%,100%{opacity:1}}
@keyframes atmGolpe{0%,100%{opacity:0}9%{opacity:1}42%{opacity:0}}
@keyframes atmRisco{from{transform:translateY(-40vh)}to{transform:translateY(105vh)}}
@keyframes atmCoracao{0%,100%{opacity:.5}13%{opacity:1}27%{opacity:.66}40%{opacity:.92}72%{opacity:.5}}
@keyframes atmBrasa{0%,100%{opacity:.78}50%{opacity:1}}
@keyframes atmBate{0%,100%{opacity:.72}13%{opacity:1}27%{opacity:.8}40%{opacity:.95}72%{opacity:.72}}
@keyframes atmCai{from{opacity:1}to{opacity:.45}}
@keyframes atmAbre{from{opacity:.5;transform:none}to{opacity:1;transform:scale(1.22)}}
@media (prefers-reduced-motion:reduce){.atm b{display:none}}
`;

// Dois lugares mostram a mesma luz: o fundo da call e, com a mesa aberta, por cima do mapa (e por baixo dos botões da mesa).
// No mapa ela é mais leve nas partes escuras, e o clique passa direto: dá para ver e mexer em tudo.
const CSS_MAPA = `
.atm{z-index:auto;opacity:.92;transition:opacity .8s}
.atm[data-cena=tensao]{opacity:.75}
body:not([data-tela=mapa]) .atm,body.entrando .atm{opacity:0}
.atm.sil .atm-fim{opacity:.6}
`;
const lugares = { call: null, mapa: null };   // cada um: { el, cena, qual, nivel }
let minha = true;
try { minha = localStorage.getItem('qsmp.atm.minha') !== '0'; } catch (e) {}

function marcarCor(v) {
  const p = lugares.call && lugares.call.el.parentNode; if (!p) return;
  if (v) p.setAttribute('data-atm-cor', v); else p.removeAttribute('data-atm-cor');
}

function sair(l) {
  if (!l.cena) return;
  const c = l.cena; l.cena = null; l.qual = ''; l.nivel = 0;
  c.classList.add('fora'); setTimeout(() => c.remove(), TROCA * 1000 + 300);
}

function pintar(l, quer, n) {
  const st = Trilha.estado, caixa = l.el;
  if (quer !== l.qual) {
    sair(l);
    if (quer) {
      const cena = l.cena = caixa.ownerDocument.createElement('div'); cena.className = 'atm-cena fora';
      cena.innerHTML = CENAS[quer].map((c) => `<div class="atm-capa fora">${c[1]}</div>`).join('') + (l.mapa ? `<div class="atm-capa fora">${moldura(quer)}</div>` : '');
      caixa.insertBefore(cena, caixa.lastChild);
      void cena.offsetWidth;   // sem isto a entrada não é gradual
      cena.classList.remove('fora'); l.qual = quer;
    }
  }
  if (quer && n !== l.nivel) {
    l.nivel = n;
    CENAS[quer].forEach((c, i) => { const e = l.cena.children[i], o = c[0][n - 1]; e.classList.toggle('fora', !o); if (o) e.style.opacity = o; });
    if (l.mapa) { const e = l.cena.lastChild; e.classList.remove('fora'); e.style.opacity = FORCA_MAPA[n - 1]; }
  }
  caixa.dataset.cena = quer;
  caixa.classList.toggle('sil', !!(quer && st.sil));
  caixa.classList.toggle('para', !!Trilha.pausado);
}

function ver() {
  const st = Trilha.estado, quer = st.atm && minha && CENAS[st.cena] ? st.cena : '', n = Trilha.nivelAtual || 1;
  for (const l of [lugares.call, lugares.mapa]) if (l) pintar(l, quer, n);
  marcarCor(quer && COR[quer] ? COR[quer][n - 1] : 0);
}

function por(onde, el, extra) {
  const antes = lugares[onde]; if (el === (antes ? antes.el : null)) return;
  lugares[onde] = el ? { el, cena: null, qual: '', nivel: 0, mapa: onde === 'mapa' } : null; if (!el) return;
  const d = el.ownerDocument;
  if (!d.getElementById('atm-css')) { const s = d.createElement('style'); s.id = 'atm-css'; s.textContent = CSS + extra; d.head.appendChild(s); }
  el.className = 'atm'; el.innerHTML = '<div class="atm-fim"></div>';
  ver();
}

export const Atmosfera = {
  // a tela da call entrega aqui o quadro de fundo (null quando a call fecha)
  montar(el) { por('call', el, ''); },
  // a mesa entrega aqui a página dela quando o mapa aparece (null quando a mesa sai)
  montarMapa(doc) {
    if (!doc) { por('mapa', null); return; }
    let el = doc.getElementById('clima');
    if (!el) { el = doc.createElement('div'); el.id = 'clima'; el.setAttribute('aria-hidden', 'true'); doc.getElementById('borda').after(el); }
    por('mapa', el, CSS_MAPA);
  },
  get minha() { return minha; },
  // desliga só na própria tela
  trocarMinha() { minha = !minha; try { localStorage.setItem('qsmp.atm.minha', minha ? '1' : '0'); } catch (e) {} ver(); },
};

Trilha.ouvirAtmosfera(ver);
window.QSMP_ATM = Atmosfera;
