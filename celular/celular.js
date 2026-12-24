// O aparelho do personagem: tela bloqueada, início com o Zap, notificações, ligação e tudo o que o mestre faz com ele.
import * as D from './dados.js'; import { P, S } from './dados.js';
import { h, ic, lista, avatar, calmo, mmss } from './base.js'; import { zap, icone, fundoDe } from './zap.js'; import { toca, toque, ambiente } from './som.js';
const VAI = 'cubic-bezier(.22,.9,.24,1)', K = 'zap';
const trincas = () => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cx = 292, cy = 236; let p = ''; for (let i = 0; i < 15; i++) { let a = i / 15 * 6.283 + r() * .3, x = cx, y = cy; p += `M${x} ${y}`; const n = 3 + Math.floor(r() * 5); for (let j = 0; j < n; j++) { a += (r() - .5) * .5; const l = 26 + r() * 88; x += Math.cos(a) * l; y += Math.sin(a) * l; p += `L${x.toFixed(1)} ${y.toFixed(1)}`; } } for (let k = 0; k < 3; k++) { let q = ''; for (let i = 0; i <= 11; i++) { const a = i / 11 * 6.283, d = 22 + k * 27 + r() * 17; q += (i ? 'L' : 'M') + (cx + Math.cos(a) * d).toFixed(1) + ' ' + (cy + Math.sin(a) * d).toFixed(1); } p += q; } return `<svg viewBox="0 0 390 844"><path d="${p}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="2.600" transform="translate(1.500 1.500)"/><path d="${p}" fill="none" stroke="rgba(255,255,255,.62)" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="9" fill="rgba(255,255,255,.35)"/></svg>`; };

export function Celular(palco) {
  const ag = S.eu, u = { aceso: true, preso: true }, C = { vendo: (th) => { S.vendo = th && !u.preso && u.aceso && !fora() && P.aberto() ? th : null; } };
  const $ = {}, por = (n, e) => ($[n] = e);
  const tela = h('div.tela', null, por('fundo', h('div.fundo')), por('inicio', h('div.inicio')), por('app', h('div.abre')), por('bloq', h('div.bloq')), por('faixa', h('div.faixa', { 'aria-live': 'polite' })), por('status', h('div.status')), por('barra', h('button.barrah', { 'aria-label': 'Ir para o início', onclick: () => casa() }, h('i'))), por('lig', h('div.lig')), por('desl', h('div.desl')), por('fx', h('div.fx')), por('trinca', h('div.trincas')));
  $.trinca.innerHTML = trincas();
  const cel = h('div.cel', null, h('div.corpo', null, h('i.cam')), tela, h('button.lado-b', { 'aria-label': 'Ligar ou apagar a tela', title: 'Ligar ou apagar a tela', onclick: () => energia() })); palco.append(cel); C.el = cel;
  const A = () => S.d.ag[ag], fora = () => A().bat <= 0;
  let app = null, tf = 0, desenhaLig = 0;

  // ---------- partes fixas ----------
  function status() { const a = A(), b = Math.max(0, a.bat); $.status.innerHTML = `<b>${D.agora()}</b><span class="sinal s${a.sinal ? 4 : 0}"><i></i><i></i><i></i><i></i></span><span class="bat ${b <= 20 ? 'baixa' : ''}"><i style="width:${b}%"></i></span>`; $.status.title = a.sinal ? '' : 'Sem sinal'; }
  function relogio() { status(); const x = $.bloq.querySelector('.hora'), y = $.inicio.querySelector('.hora'); if (x) x.textContent = D.agora(); if (y) y.textContent = D.agora(); }
  const data = () => new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  function inicio() { const n = D.doZap(ag).reduce((x, t) => x + D.novas(t, ag), 0); $.inicio.replaceChildren(h('div.rel', null, h('b.hora', null, D.agora()), h('span', null, data())), h('div.gr'), h('div.doca', null, h('button.apl', { 'data-app': K, onclick: () => abrir() }, icone(), h('span', null, 'Zap'), n > 0 && h('i.n', null, n > 99 ? '99' : n)))); }
  const cartao = (n) => h('button.nt', { onclick: () => abrirNotif(n) }, icone(n), h('span', null, h('b', null, n.tit), h('span', null, n.txt)), h('small', null, D.faz(n.em)));
  function bloqueio() { if (!$.bloq.firstChild) { let y0 = null; const sobe = h('div.sobe', null, h('span.dt'), h('b.hora'), h('div.nts'), h('p.dica', null, 'Deslize para cima ou toque para abrir')); $.bloq.append(sobe); $.bloq.onpointerdown = (e) => { y0 = e.clientY; }; $.bloq.onpointermove = (e) => { if (y0 != null) sobe.style.transform = `translateY(${Math.min(0, e.clientY - y0)}px)`; }; $.bloq.onpointerup = (e) => { const d = y0 == null ? 0 : e.clientY - y0; y0 = null; sobe.style.transform = ''; if (e.target.closest('.nt') && d > -40) return; if (d < -40 || Math.abs(d) < 8) destranca(); }; $.bloq.onpointerleave = () => { y0 = null; sobe.style.transform = ''; }; }
    $.bloq.querySelector('.dt').textContent = data(); $.bloq.querySelector('.hora').textContent = D.agora(); lista($.bloq.querySelector('.nts'), S.d.notif.slice(0, 4), (n) => n.id, () => '', cartao); }
  function aparencia() { const a = A(); $.fundo.style.backgroundImage = fundoDe(a.fundo); cel.style.setProperty('--capa', a.capa); cel.classList.toggle('trincado', !!a.trinca); cel.classList.toggle('apagado', !u.aceso); cel.classList.toggle('preso', u.preso); cel.classList.toggle('em-app', !!app); status(); }

  // ---------- abrir e fechar ----------
  const caixa = (k) => { const e = $.inicio.querySelector(`[data-app="${k}"] .ico`); if (!e) return null; const r = e.getBoundingClientRect(), t = tela.getBoundingClientRect(), z = 390 / t.width; return { x: (r.left - t.left) * z, y: (r.top - t.top) * z, w: r.width * z }; };
  const voa = (el, k, indo) => { const c = caixa(k); if (!c || calmo()) return null; const f = { transform: `translate(${c.x}px,${c.y}px) scale(${c.w / 390},${c.w / 390})`, clipPath: `inset(0 0 ${844 - 390}px 0 round 90px)`, opacity: 0 }, m = { ...f, opacity: 1, offset: indo ? .3 : .75 }, g = { transform: 'none', clipPath: 'inset(0 0 0 0 round 46px)', opacity: 1 }; el.style.transformOrigin = '0 0'; return el.animate(indo ? [f, { opacity: 1, offset: .25 }, g] : [g, { opacity: 1, offset: .7 }, f], { duration: indo ? 380 : 300, easing: VAI }); };
  function abrir(arg) { if (app) { app.vai(arg); return; } app = zap(C, arg); $.app.append(app.el); voa(app.el, K, true); aparencia(); inicio(); }
  function casa() { if (u.preso) { destranca(); return; } if (!app) return; if (app.volta()) return; inicio(); const v = app, a = voa(v.el, K, false); app = null; C.vendo(null); if (a) { v.el.style.pointerEvents = 'none'; a.onfinish = () => v.el.remove(); } else v.el.remove(); aparencia(); }
  function destranca(depois = () => abrir()) { if (!u.preso) { depois(); return; } u.preso = false; toca('trava'); inicio(); const fim = () => { aparencia(); if (app) app.voltou(); depois(); }; if (calmo()) { fim(); return; } $.bloq.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-60%)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = fim; $.inicio.animate([{ transform: 'scale(1.18)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: VAI }); }
  function energia() { if (fora() || S.lig) return; toca('trava'); if (u.aceso) { u.aceso = false; u.preso = true; C.vendo(null); } else { u.aceso = true; bloqueio(); } aparencia(); }
  function abrirNotif(n) { fechaFaixa(); destranca(() => { D.limpaNotif((x) => x.id === n.id); abrir({ th: n.th }); }); }

  // ---------- notificação ----------
  function treme() { if (calmo()) return; cel.classList.remove('vibra'); void cel.offsetWidth; cel.classList.add('vibra'); }
  function fechaFaixa() { clearTimeout(tf); $.faixa.replaceChildren(); }
  function chegou(n) {
    if (fora()) return; if (A().som) { toca('zap'); setTimeout(() => toca('vibra'), 60); } treme();
    if (!u.aceso) u.aceso = true; if (u.preso) { bloqueio(); aparencia(); return; }
    clearTimeout(tf); const c = cartao(n); $.faixa.replaceChildren(c); tf = setTimeout(() => { c.classList.add('sai'); setTimeout(() => c.remove(), 260); }, 4800);
  }

  // ---------- ligação ----------
  function ligacao(fase) {
    clearInterval(desenhaLig); const l = S.lig; if (!l || fora()) { if ($.lig.firstChild) { toque(false); $.lig.classList.remove('sim'); $.lig.replaceChildren(); aparencia(); if (app && !u.preso) app.voltou(); } return; }
    const p = D.partes(l.th)[0], q = D.quem(p), eu = l.de === ag, est = q.tipo === 'desc'; u.aceso = true; aparencia(); C.vendo(null); ambiente(null);
    const sub = h('p', null, l.st === 'fala' ? '0:00' : eu ? 'Chamando…' : 'Ligação do Zap'), bot = (cl, i, r, f) => h('div', null, h('button.' + cl, { 'aria-label': r, onclick: f }, ic(i, 32, 1)), h('span', null, r)); $.lig.className = 'lig sim ' + l.st + (est ? ' est' : ''); $.lig.replaceChildren(h('div.lfoto', null, h('i'), h('i'), h('i'), avatar(p, 132)), h('h3', null, q.nome), sub, h('div.onda', null, Array.from({ length: 21 }, (_, i) => h('i', { style: `--i:${i}` }))), h('div.lb', null, l.st === 'toca' && !eu ? [bot('nao', 'fone', 'Recusar', D.desligar), bot('sim', 'fone', 'Atender', D.atender)] : bot('nao', 'fone', 'Desligar', D.desligar)));
    if (l.st === 'toca') { if (A().som || eu) toque(true, est || eu); if (!eu) desenhaLig = setInterval(treme, 2100), treme(); } else { toque(false); desenhaLig = setInterval(() => { sub.textContent = mmss((Date.now() - l.t0) / 1000); }, 500); }
  }

  // ---------- coisas que o mestre faz com o aparelho ----------
  function interferencia() { toca('glitch'); treme(); if (calmo()) return; cel.classList.remove('chiado'); void cel.offsetWidth; cel.classList.add('chiado'); $.fx.replaceChildren(...Array.from({ length: 9 }, () => h('i.fatia', { style: `top:${Math.random() * 96}%;height:${1 + Math.random() * 7}%;--d:${Math.random() * .8}s;--x:${Math.random() * 60 - 30}px` }))); setTimeout(() => { cel.classList.remove('chiado'); $.fx.replaceChildren(); }, 1900); }
  function morto(anima) { const m = fora(); if (m) { C.vendo(null); fechaFaixa(); if (anima) toca('morre'); $.desl.replaceChildren(h('div.morta', null, h('i'))); $.desl.className = 'desl sim' + (anima ? ' agora' : ''); } else if ($.desl.classList.contains('sim')) { $.desl.className = 'desl sim volta'; $.desl.replaceChildren(h('span.marca', null, 'qsmp')); setTimeout(() => { if (fora()) return; $.desl.className = 'desl'; $.desl.replaceChildren(); u.aceso = true; u.preso = true; bloqueio(); aparencia(); }, calmo() ? 200 : 1900); } }

  D.escuta((e) => {
    if (app) app.ev(e);
    if (e.t === 'notif') { if (e.n) chegou(e.n); inicio(); if (u.preso) bloqueio(); }
    if (e.t === 'apagou') fechaFaixa();
    if (['msg', 'leu', 'tudo', 'apagou'].includes(e.t)) inicio(); if (e.t === 'tudo') { aparencia(); morto(true); }
    if (e.t === 'msg' && !e.velha && S.vendo === e.th && e.m.de !== ag && e.m.tipo !== 'sis' && e.m.de !== 'ordem') toca('recebe');
    if (e.t === 'ap' || (e.t === 'midia' && e.n === A().fundo)) { aparencia(); if (e.x && 'bat' in e.x) morto(true); if (e.x && e.x.trinca) { toca('trinca'); treme(); } }
    if (e.t === 'hora') relogio(); if (e.t === 'lig') ligacao();
    if (e.t === 'efeito' && !fora()) interferencia();
  });
  setInterval(relogio, 5000);
  // ---------- na tela do site: espiando no canto ou inteiro ----------
  const medir = () => { const W = parent.innerWidth, H = P.altura(), k = Math.max(.42, Math.min((H - 28) / 872, (W - 16) / 418, .95)); cel.style.setProperty('--k', k); palco.style.paddingTop = (P.aberto() ? Math.max(10, (H - 872 * k) / 2) : 14) + 'px'; palco.classList.toggle('espia', !P.aberto()); try { frameElement.style.width = Math.min(W, Math.round(418 * k + 88)) + 'px'; } catch (e) {} };
  // espiando, um clique em qualquer lugar abre a conversa da notificação
  const inteiro = (e) => { if (P.aberto()) return; e.stopPropagation(); e.preventDefault(); const n = S.d.notif[0]; P.abrir(n && n.th); }; cel.addEventListener('pointerup', inteiro, true); cel.addEventListener('click', inteiro, true);
  palco.onpointerenter = () => P.aberto() || P.segura(true); palco.onpointerleave = () => P.aberto() || P.segura(false);
  parent.addEventListener('resize', medir); const larga = P.larga; P.larga = () => { parent.removeEventListener('resize', medir); toque(false); ambiente(null); larga(); };
  P.aoAbrir = (arg) => { medir(); if (S.lig || fora()) return; u.aceso = true; destranca(() => { abrir(arg && { th: arg }); app.voltou(); }); };
  medir(); inicio(); bloqueio(); aparencia(); morto(); if (S.lig) ligacao(); else if (P.aberto() && !fora()) { u.preso = false; aparencia(); abrir(P.arg && { th: P.arg }); }
  if (!P.aberto() && S.d.notif[0]) chegou(S.d.notif[0]);
  return C;
}
