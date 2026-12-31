// O que o mestre faz acontecer na tela dos jogadores: câmera levada para um ponto, tela preta, título, narração, visão que só uma pessoa tem, tremor e clarão.
// O que dura (tela preta e câmera presa) fica em est.viva e vai para cada um pela vista, então quem recarrega a página continua na cena. O resto é um aviso que passa: { t: 'cena', k, ... }.
import * as M from './mesa.js'; import * as S from './som.js'; import * as N from './rede.js'; import * as Tres from './tres.js'; import * as Modos from './modos.js';
const B = document.body, E = M.EST; let X = null, el = {}, preso = null, sigo = null, tFala = 0, tTit = 0, visoes = [];
const limpo = (s, n) => String(s ?? '').replace(/\s+\n/g, '\n').slice(0, n);
const VISAO = { percebe: 'Só você percebe', pensa: 'Na sua cabeça', voz: 'Uma voz, só para você' };
export const VISOES = Object.entries(VISAO);
const cria = (id, html = '', tag = 'div') => { const e = document.createElement(tag); e.id = id; e.hidden = true; e.innerHTML = html; B.append(e); return e; };
export function liga(ctx) {
  X = ctx; el.preto = cria('ce-preto'); el.preto.hidden = false; el.clarao = cria('ce-clarao'); el.clarao.hidden = false; el.tit = cria('ce-titulo', '<b></b><span></span>'); el.fala = cria('ce-fala', '<small></small><p></p>'); el.fala.setAttribute('role', 'status');
  el.visao = cria('ce-visao', '<small></small><p></p><button class="cheio">Entendi</button>'); el.visao.setAttribute('role', 'dialog'); el.visao.setAttribute('aria-label', 'Recado do mestre só para você'); el.visao.lastElementChild.onclick = () => { visoes.shift(); proximaVisao(); };
  if (X.mestre()) delete X.est().viva; // a mesa abre sempre com a tela livre
}

// ---------- mestre: quem recebe é null (todos, com quem só assiste) ou uma lista de jogadores
const para = (alvos, d) => { if (!alvos) N.todos(d); else for (const q of alvos) N.para(q, d); };
const viva = () => X.est().viva ||= {};
export const vista = (q) => { const v = X.est().viva || {}, dele = (o) => (o && (!o.alvos || o.alvos.includes(q)) ? { ...o, alvos: undefined } : null); return { viva: { preto: !!dele(v.preto), cam: dele(v.cam) } }; };
export const escura = () => !!X.est().viva?.preto, presa = () => X.est().viva?.cam || null;
export function manda(alvos, d) { // o mestre vê o mesmo, menos o que é segredo de alguém
  d = { t: 'cena', ...d }; para(alvos, d); if (d.k !== 'visao') mostra(d); }
export function preto(on, alvos = null) { const v = viva(); if (on) v.preto = { alvos }; else delete v.preto; X.salva(); B.classList.toggle('ce-escura', !!on); X.mudou?.(); }
// leva a câmera dos jogadores. prende: eles não mexem até o mestre soltar. segue: id de um token
export function camera({ x, y, alt, ms = 1200, prende, segue }, alvos = null) {
  const c = { x, y, alt, ms, mapa: X.est().mapa, segue: segue || undefined }; if (prende || segue) { viva().cam = { ...c, n: Date.now(), alvos }; X.salva(); X.mudou?.(); } else { solta(); para(alvos, { t: 'cena', k: 'cam', ...c }); } }
export function solta() { if (X.est().viva?.cam) { delete X.est().viva.cam; X.salva(); X.mudou?.(); } }
export function limpa() { preto(false); solta(); manda(null, { k: 'limpa' }); }

// ---------- em cada tela
const num = N.num, ponto = (d) => X.dentroDo({ x: num(d.x, 0, 999, E.cx), y: num(d.y, 0, 999, E.cy) });
function olha(d) { const p = ponto(d); if (Tres.ligada()) { Tres.olhaPonto?.(p); return; } if (E.foco > .9 && !Modos.qual()) X.vai({ cx: p.x, cy: p.y, alt: num(d.alt, 4, 200, E.alt) }, num(d.ms, 0, 15000, 1200)); }
export function mostra(d) { if (d.k === 'sozinho' && !X.mestre()) { X.est().viva = {}; chegou(); } if (B.dataset.tela !== 'mapa') return;
  if (d.k === 'cam') olha(d); else if (d.k === 'treme') { S.golpe(); X.treme(num(d.f, .2, 2, 1)); } else if (d.k === 'clarao') { const c = el.clarao; c.style.setProperty('--luz', N.corBoa(d.cor, '#ffffff')); c.classList.remove('vai'); void c.offsetWidth; c.classList.add('vai'); }
  else if (d.k === 'titulo') { clearTimeout(tTit); el.tit.children[0].textContent = limpo(d.txt, 80); el.tit.children[1].textContent = limpo(d.sub, 120); el.tit.hidden = false; el.tit.classList.remove('vai'); void el.tit.offsetWidth; el.tit.classList.add('vai'); tTit = setTimeout(() => { el.tit.hidden = true; }, num(d.ms, 1500, 20000, 5000)); el.tit.style.setProperty('--dura', num(d.ms, 1500, 20000, 5000) + 'ms'); }
  else if (d.k === 'fala') narra(limpo(d.txt, 400), N.limpaNome(d.de), num(d.ms, 1500, 40000, 6000)); else if (d.k === 'visao') { visoes.push({ txt: limpo(d.txt, 400), tipo: Object.hasOwn(VISAO, d.tipo) ? d.tipo : 'percebe' }); visoes = visoes.slice(-5); if (el.visao.hidden) proximaVisao(); }
  else if (d.k === 'limpa' || d.k === 'sozinho') { clearTimeout(tTit); clearInterval(tFala); el.tit.hidden = el.fala.hidden = true; } }
export const tempoDaFala = (s) => Math.min(40000, 2600 + String(s || '').length * 62);
function narra(txt, de, ms) { // letra por letra, para acompanhar a voz do mestre
  clearInterval(tFala); const p = el.fala.lastElementChild; el.fala.firstElementChild.textContent = de; el.fala.hidden = false; const ate = performance.now() + ms, passo = Math.min(38, ms * .6 / Math.max(1, txt.length)), ini = performance.now(); p.textContent = X.calmo ? txt : '';
  tFala = setInterval(() => { const h = performance.now(), n = X.calmo ? txt.length : Math.min(txt.length, Math.ceil((h - ini) / passo)); if (p.textContent.length !== n) p.textContent = txt.slice(0, n); if (h > ate) { clearInterval(tFala); el.fala.hidden = true; } }, 40); }
function proximaVisao() { const v = visoes[0]; el.visao.hidden = !v; if (!v) return; el.visao.dataset.tipo = v.tipo; el.visao.children[0].textContent = VISAO[v.tipo]; el.visao.children[1].textContent = v.txt; S.chama(); el.visao.lastElementChild.focus({ preventScroll: true }); }
export function chegou() { // (jogador) o que dura mudou
  const v = X.est().viva || {}, c = v.cam && typeof v.cam === 'object' ? v.cam : null; B.classList.toggle('ce-preta', !!v.preto); if (!c) { preso = null; return; }
  if (preso?.n === c.n) return; const p = ponto(c); preso = { n: c.n, mapa: String(c.mapa || ''), x: p.x, y: p.y, alt: num(c.alt, 4, 200, E.alt), segue: N.idBom(c.segue) ? c.segue : null, de: performance.now() + num(c.ms, 0, 15000, 1200) + 60 }; if (!preso.segue) olha(c); }
// (mestre) a própria câmera acompanha um token, até ele mexer no mapa
export const seguindo = () => sigo; export function segue(id) { sigo = sigo === id ? null : id; X.mudou?.(); }
for (const n of ['pointerdown', 'wheel']) document.getElementById('palco').addEventListener(n, () => { if (sigo) { sigo = null; X?.mudou?.(); } }, { passive: true });
export function quadro(dt) { const alvo = X && !Modos.qual() && E.foco > .9 && (preso || sigo && { segue: sigo }); if (!alvo || alvo.mapa && alvo.mapa !== E.id) return; const k = 1 - Math.exp(-dt * 4);
  const t = alvo.segue && M.tokens.get(alvo.segue); if (alvo.segue) { if (!t) return; if (Tres.ligada()) return; E.cx += (t.x - E.cx) * k; E.cy += (t.y - .8 - E.cy) * k; if (alvo.alt) E.alt += (alvo.alt - E.alt) * k; M.limita(E); return; }
  if (performance.now() < alvo.de || Tres.ligada()) return; const p = M.limita({ cx: alvo.x, cy: alvo.y, alt: alvo.alt }); E.cx += (p.cx - E.cx) * k; E.cy += (p.cy - E.cy) * k; E.alt += (p.alt - E.alt) * k; }
export const doMestre = { cena: (d) => mostra(d) };
