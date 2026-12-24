// O aparelho do personagem: bloqueio, início, notificações, centrais, ilha, ligação e tudo o que o mestre faz com ele.
import * as D from './dados.js'; import { P, S } from './dados.js';
import { h, ic, lista, avatar, calmo, mmss, Ilha, segura } from './base.js'; import { fundoDe, icone, deQuem, APPS, REDES } from './cara.js'; import { youtube } from './youtube.js'; import { tiktok } from './tiktok.js'; import { insta } from './insta.js'; import { twitter } from './twitter.js'; import { zap } from './zap.js'; import { fotos, galeria } from './fotos.js'; import { ajustes } from './ajustes.js'; import { toca, toque, avisa, ambiente, Som } from './som.js';
const VAI = 'cubic-bezier(.22,.9,.24,1)', MOLA = 'cubic-bezier(.2,1.25,.35,1)', FAZ = { zap, fotos, ajustes, yt: youtube, tt: tiktok, ig: insta, tw: twitter }, NOME = { ...APPS, ...REDES };
// 'yt:abc' é uma publicação; o resto é uma conversa do WhatsApp
const destino = (x) => { const m = /^(yt|tt|ig|tw):(\w+)$/.exec(x || ''); return m ? [m[1], { p: m[2] }] : ['zap', x && { th: x }]; };
const trincas = () => { let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, cx = 292, cy = 236; let p = ''; for (let i = 0; i < 15; i++) { let a = i / 15 * 6.283 + r() * .3, x = cx, y = cy; p += `M${x} ${y}`; const n = 3 + Math.floor(r() * 5); for (let j = 0; j < n; j++) { a += (r() - .5) * .5; const l = 26 + r() * 88; x += Math.cos(a) * l; y += Math.sin(a) * l; p += `L${x.toFixed(1)} ${y.toFixed(1)}`; } } for (let k = 0; k < 3; k++) { let q = ''; for (let i = 0; i <= 11; i++) { const a = i / 11 * 6.283, d = 22 + k * 27 + r() * 17; q += (i ? 'L' : 'M') + (cx + Math.cos(a) * d).toFixed(1) + ' ' + (cy + Math.sin(a) * d).toFixed(1); } p += q; } return `<svg viewBox="0 0 390 844"><path d="${p}" fill="none" stroke="rgba(0,0,0,.6)" stroke-width="2.600" transform="translate(1.500 1.500)"/><path d="${p}" fill="none" stroke="rgba(255,255,255,.62)" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="9" fill="rgba(255,255,255,.35)"/></svg>`; };

export function Celular(palco) {
  const ag = S.eu, u = { aceso: true, preso: true, luz: false }, A = () => S.d.ag[ag], fora = () => A().bat <= 0;
  let fxt = null; const C = { vendo: (th) => { if (th && fxt === th) fechaFaixa(true); S.vendo = th && !u.preso && u.aceso && !fora() && P.aberto() && !ligCheia() ? th : null; }, mudou: () => conta(), abrir: (n, a) => abrir(n, a), deitado: () => deitado, deitar: (on) => deitar(on), previa: (k, v) => { if (k === 'brilho') $.escuro.style.opacity = (100 - v) / 130; if (k === 'letra') cel.style.setProperty('--lt', v / 100); if (k === 'vol') Som.vol = v / 100; } };
  const $ = {}, por = (n, e) => ($[n] = e);
  const tela = h('div.tela', null, por('fundo', h('div.fundo')), por('inicio', h('div.inicio')), por('app', h('div.abre')), por('bloq', h('div.bloq')), por('faixa', h('div.faixa', { 'aria-live': 'polite' })), por('status', h('div.status')), por('barra', h('button.barrah', { 'aria-label': 'Ir para o início' }, h('i'))), por('central', h('div.central', { hidden: true })), por('puxaE', h('button.puxa-n.e', { 'aria-label': 'Abrir as notificações' })), por('puxaD', h('button.puxa-n.d', { 'aria-label': 'Abrir a central de controle' })), por('lig', h('div.lig')), por('alerta', h('div.alerta', { hidden: true })), por('ilha', h('div.ilha')), por('desl', h('div.desl')), por('fx', h('div.fx')), por('trinca', h('div.trincas')), por('escuro', h('div.escuro')));
  $.trinca.innerHTML = trincas(); const lado = (cl, r, f) => h('button.bt-l.' + cl, { 'aria-label': r, title: r, onclick: f });
  const volume = (n) => { const v = Math.max(0, Math.min(100, A().vol + n)); if (!S.espelho) D.aparelho(ag, { vol: v }); $.vol.style.setProperty('--v', v + '%'); $.vol.classList.add('sim'); clearTimeout(tV); tV = setTimeout(() => $.vol.classList.remove('sim'), 1300); }; let tV = 0;
  const cel = h('div.cel', null, h('div.luz'), h('div.capinha'), h('div.corpo'), lado('acao', 'Som ou silencioso', () => { if (S.espelho) return; D.aparelho(ag, { som: A().som ? 0 : 1 }); mudo(); }), lado('mais', 'Aumentar o volume', () => volume(10)), lado('menos', 'Diminuir o volume', () => volume(-10)), lado('liga', 'Ligar ou apagar a tela', () => energia()), tela); tela.append(por('vol', h('div.volume', null, h('i'), ic('som', 18)))); palco.append(cel); C.el = cel;
  const apps = {}; let atual = null, deitado = false, tf = 0, desenhaLig = 0, ligMin = false, batAntes = A().bat;
  const app = () => (atual ? apps[atual] : null), ligCheia = () => !!(S.lig && !ligMin);
  // o mestre acompanha o que está na tela
  const conta = () => { const rd = atual && REDES[atual] && !u.preso && u.aceso ? atual : ''; if (!S.espelho) { S.noApp = P.aberto() ? rd : ''; const e = apps.zap ? apps.zap.estado() : { aba: 'conversas', th: '' }; D.mostraTela({ ab: P.aberto(), aceso: u.aceso && !fora(), preso: u.preso, app: atual || '', aba: e.aba, th: atual === 'zap' ? e.th : '', p: rd && apps[rd] ? apps[rd].estado().p : '' }); } };

  // ---------- ilha ----------
  const fixos = {}; let tI = 0;
  const pintaIlha = (rapido) => { const k = rapido || (S.lig && ligMin && 'lig') || (fixos.grava && 'grava') || (fixos.audio && 'audio') || ''; const v = rapido ? rapido.v : k ? fixos[k] : null; $.ilha.className = 'ilha' + (v ? ' aberta' : '') + (rapido ? ' ' + rapido.k : k ? ' i' + k : ''); $.ilha.replaceChildren(...(v || [])); };
  const pisca = (k, ...v) => { if (!u.aceso) return; clearTimeout(tI); pintaIlha({ k, v }); tI = setTimeout(() => { tI = 0; pintaIlha(); }, 1900); };
  Ilha.poe = (k, ...v) => { fixos[k] = v; if (!tI) pintaIlha(); }; Ilha.tira = (k) => { delete fixos[k]; if (!tI) pintaIlha(); }; $.ilha.onclick = () => { if (S.lig && ligMin) { ligMin = false; ligacao(); pintaIlha(); } };
  const mudo = () => pisca('mudo', ic(A().som ? 'sino' : 'mudo', 20), h('b', null, A().som ? 'Toque ligado' : 'Silencioso'));

  // ---------- partes fixas ----------
  function status() { const a = A(), b = Math.max(0, a.bat); $.status.innerHTML = `<b>${D.agora()}</b>${a.som ? '' : '<svg viewBox="0 0 24 24" width="15" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM4 3l17 18"/></svg>'}<span class="vaz"></span>${a.sinal ? '<span class="sinal"><i></i><i></i><i></i><i></i></span><em>5G</em>' : '<em class="ss">Sem serviço</em>'}<span class="bat ${b <= 20 ? 'baixa' : ''}"><i style="width:${b}%"></i><s>${b}</s></span>`; }
  function relogio() { status(); for (const x of tela.querySelectorAll('.hora')) if (x.textContent !== D.agora()) x.textContent = D.agora(); }
  const data = () => { const d = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }); return d[0].toUpperCase() + d.slice(1); };
  const apl = (k, n) => h('button.apl', { 'data-app': k, 'aria-label': NOME[k] + (n ? `, ${n} novas` : ''), onclick: () => abrir(k) }, icone(k), h('span', null, NOME[k]), n > 0 && h('i.n', null, n > 99 ? '99' : n));
  function inicio() {
    const a = A(), n = D.doZap(ag).reduce((x, t) => x + D.novas(t, ag), 0), g = a.wfoto && (a.fotoW && D.capaDe(a.fotoW) ? a.fotoW : (galeria(ag).find((x) => D.tipoDe(x[1]) !== 'video') || [])[1]), rec = a.wrec ? D.doZap(ag).slice(0, 2).map((k) => [k, D.chegaram(k, ag).at(-1)]).filter((x) => x[1]) : [];
    const blocos = [a.wbat && h('div.bloco.wb', { style: `--b:${a.bat}` }, h('span.anelb' + (a.bat <= 20 ? '.pouca' : ''), null, ic('aparelho', 26)), h('b', null, a.bat + '%'), h('small', null, 'Bateria')), a.wfoto && h('button.bloco.wf', { 'aria-label': 'Abrir Fotos', style: g ? `background-image:url("${D.capaDe(g)}")` : null, onclick: () => abrir('fotos') }, !g && [ic('foto', 30), h('small', null, 'Sem fotos ainda')]), a.wrec && h('div.bloco.wr', null, rec.length ? rec.map(([k, m]) => h('button', { onclick: () => abrir('zap', { th: k }) }, avatar(k === D.GRUPO ? 'grupo' : D.partes(k)[0], 38), h('span', null, h('b', null, D.nomeTh(k)), h('span', null, D.novas(k, ag) && k === 'ordem|' + ag ? 'Nova ordem para você' : m.some && m.de !== ag ? 'Mensagem que some ao ler' : D.resumo(m))), D.novas(k, ag) > 0 && h('i.pt'))) : h('small', null, 'Nenhuma conversa ainda'))].filter(Boolean);
    $.inicio.replaceChildren(h('div.rel', null, h('b.hora.f-' + a.fonte, null, D.agora()), h('span', null, data())), h('div.blocos', null, blocos), h('div.vao'), h('div.gapps', null, Object.keys(REDES).map((k) => apl(k, S.d.notif.filter((x) => x.app === k).length))), h('div.doca', null, Object.keys(APPS).map((k) => apl(k, k === 'zap' ? n : 0))));
  }

  // ---------- notificações ----------
  // uma pilha por conversa, com a mais nova na frente
  const pilhas = () => { const m = new Map(); for (const n of S.d.notif) { if (!m.has(n.th)) m.set(n.th, { ...n, qtd: 0, todos: [] }); const p = m.get(n.th); p.qtd++; if (p.todos.length < 4) p.todos.push(n.txt); } return [...m.values()]; };
  const cartao = (n, faixa) => {
    const c = h('div.nt', null, h('button.ntc', { onclick: () => c.dataset.arrastou || abrirNotif(n) }, deQuem(n), h('span', null, h('b', null, n.tit), h('span', null, n.txt)), n.mid && D.tem(n.mid) && D.tipoDe(n.mid) !== 'video' ? h('img', { src: D.capaDe(n.mid), alt: '', draggable: false }) : null, h('small', null, D.faz(n.em))));
    if (n.qtd > 1) { c.classList.add('pilha'); c.append(h('span.qtd', null, `Mais ${n.qtd - 1}`)); }
    if (!S.espelho && !n.app) c.append(h('button.resp', { onclick: () => responder(c, n) }, 'Responder')); arrasta(c, n, faixa); return c;
  };
  // responder sem abrir o aplicativo
  function responder(c, n) { clearTimeout(tf); P.segura(true); const i = h('input', { placeholder: 'Responder a ' + (n.th === D.GRUPO ? 'Equipe' : D.primeiro(D.nomeTh(n.th))), 'aria-label': 'Resposta', maxLength: 1500, autocomplete: 'off', oninput: () => { D.digitar(n.th, ag, !!i.value.trim()); clearTimeout(td); td = setTimeout(() => D.digitar(n.th, ag, false), 3000); }, onkeydown: (e) => { e.stopPropagation(); if (e.key === 'Escape') { D.digitar(n.th, ag, false); c.classList.remove('escreve-r'); f.remove(); P.segura(false); if ($.faixa.contains(c)) some(c, 2500); } } }); let td = 0;
    const f = h('form.ntr', { onsubmit: (e) => { e.preventDefault(); const v = i.value.trim(); if (!v) return; clearTimeout(td); D.mandar(n.th, ag, { txt: v }); toca('manda'); D.ler(n.th, ag); f.replaceChildren(h('span.foi', null, ic('certo', 18), 'Enviada')); setTimeout(() => { fechaFaixa(true); bloqueio(); P.segura(false); }, 750); } }, i, h('button.env', { type: 'submit', 'aria-label': 'Enviar' }, ic('envia', 20, 1))); c.classList.add('escreve-r'); c.append(f); i.focus({ preventScroll: true }); }
  // arrastar para o lado dispensa; na faixa, para cima também
  function arrasta(c, n, faixa) {
    let x0 = null, y0 = 0, dx = 0, dy = 0; const z = () => tela.getBoundingClientRect().width / 390; c.addEventListener('pointerdown', (e) => { if (e.target.closest('input,.env,.resp')) return; e.stopPropagation(); x0 = e.clientX; y0 = e.clientY; dx = dy = 0; });
    c.addEventListener('pointermove', (e) => { if (x0 == null) return; dx = (e.clientX - x0) / z(); dy = (e.clientY - y0) / z(); if (Math.hypot(dx, dy) < 6) return; if (!c.dataset.arrastou) { c.setPointerCapture(e.pointerId); c.dataset.arrastou = 1; } c.style.transition = 'none'; if (faixa && Math.abs(dy) > Math.abs(dx)) c.style.transform = `translateY(${dy < 0 ? dy : dy * .25}px)`; else if (Math.abs(dx) > Math.abs(dy)) { c.style.transform = `translateX(${dx}px)`; c.style.opacity = 1 - Math.min(.8, Math.abs(dx) / 330); } });
    const fim = (e) => { if (x0 == null) return; x0 = null; if (!c.dataset.arrastou) return; e.stopPropagation(); setTimeout(() => delete c.dataset.arrastou, 60); c.style.transition = 'transform .3s cubic-bezier(.2,1.2,.4,1),opacity .2s'; const lados = Math.abs(dx) > 110 && Math.abs(dx) > Math.abs(dy); if (lados || (faixa && dy < -26)) { c.style.transform = lados ? `translateX(${dx > 0 ? 420 : -420}px)` : 'translateY(-180%)'; c.style.opacity = 0; setTimeout(() => { if (lados) D.limpaNotif((x) => x.th === n.th); if (faixa) fechaFaixa(true); }, 220); } else { c.style.transform = ''; c.style.opacity = ''; if (!faixa && dy < -60) destranca(); } };
    c.addEventListener('pointerup', fim); c.addEventListener('pointercancel', fim);
  }
  const listaNt = (onde, n) => lista(onde, pilhas().slice(0, n), (x) => x.th, (x) => [x.id, x.qtd, x.tit, x.mid && D.tem(x.mid), D.faz(x.em)].join(), (x) => cartao(x));
  function treme() { if (calmo() || !A().vib) return; cel.classList.remove('vibra'); void cel.offsetWidth; cel.classList.add('vibra'); }
  function some(c, ms) { clearTimeout(tf); tf = setTimeout(() => { c.classList.add('sai'); setTimeout(() => c.remove(), 280); }, ms); }
  function fechaFaixa(ja) { clearTimeout(tf); fxt = null; const c = $.faixa.firstChild; if (!c || (!ja && c.classList.contains('escreve-r'))) return; $.faixa.replaceChildren(); }
  function chegou(n) {
    if (fora()) return; const a = A(); if (!S.espelho) { if (a.som) avisa(a.aviso); if (a.vib) setTimeout(() => toca('vibra'), 60); } treme();
    if (u.preso) { u.aceso = true; bloqueio(); aparencia(); return; }
    if ($.faixa.querySelector('.escreve-r') || !$.central.hidden) return; const c = cartao(n, true); $.faixa.replaceChildren(c); fxt = n.th; some(c, 5600);
    c.onpointerenter = () => clearTimeout(tf); c.onpointerleave = () => c.classList.contains('escreve-r') || some(c, 2200);
  }
  function abrirNotif(n) { fechaFaixa(true); fechaCentral(); destranca(() => { D.limpaNotif((x) => x.id === n.id); abrir(...destino(n.th)); }); }

  // ---------- bloqueio ----------
  function bloqueio() {
    if (!$.bloq.firstChild) {
      let y0 = null; const sobe = h('div.sobe', null, h('span.cad', null, ic('cadeado', 19)), h('span.dt'), h('b.hora'), h('div.nts'), h('p.dica', null, 'Deslize para cima ou toque para abrir')), at = h('div.atalhos', null, h('button', { 'aria-label': 'Lanterna', onclick: (e) => { e.stopPropagation(); luz(); } }, ic('lanterna', 23)), h('button', { 'aria-label': 'Abrir Fotos', onclick: (e) => { e.stopPropagation(); destranca(() => abrir('fotos')); } }, ic('camera', 24)));
      $.bloq.append(sobe, at); const seg = (e) => { if (e.target.closest('.nt,.atalhos')) return; y0 = null; destranca(() => abrir('ajustes', { pag: 'bloqueio' })); }; if (!S.espelho) segura($.bloq, seg, 700);
      $.bloq.onpointerdown = (e) => { if (e.button || e.target.closest('.atalhos')) return; y0 = e.clientY; }; $.bloq.onpointermove = (e) => { if (y0 == null) return; const d = Math.min(0, (e.clientY - y0) / k()); sobe.style.transform = `translateY(${d}px)`; sobe.style.opacity = 1 + d / 620; $.bloq.style.setProperty('--sobe', Math.min(1, -d / 300)); };
      $.bloq.onpointerup = (e) => { if (y0 == null) return; const d = e.clientY - y0; y0 = null; sobe.style.transform = sobe.style.opacity = ''; if (!u.aceso) { energia(); return; } if (d < -40 || Math.abs(d) < 8) destranca(); }; $.bloq.onpointerleave = () => { if (y0 == null) return; y0 = null; sobe.style.transform = sobe.style.opacity = ''; };
    }
    const a = A(), x = $.bloq.querySelector('.hora'); x.className = 'hora f-' + a.fonte; x.textContent = D.agora(); $.bloq.querySelector('.dt').textContent = data(); listaNt($.bloq.querySelector('.nts'), 4); $.bloq.classList.toggle('com', S.d.notif.length > 0);
  }
  const luz = () => { u.luz = !u.luz; toca('trava'); cel.classList.toggle('aluz', u.luz); for (const b of tela.querySelectorAll('[aria-label=Lanterna]')) b.setAttribute('aria-pressed', u.luz); };
  const k = () => tela.getBoundingClientRect().width / 390;
  function aparencia() {
    const a = A(); $.fundo.style.backgroundImage = fundoDe(u.preso ? a.fundo : a.fundo2 || a.fundo); for (const [v, x] of [['--capa', a.capa], ['--cor', a.cor], ['--rel', a.corRel], ['--lt', a.letra / 100]]) cel.style.setProperty(v, x); $.escuro.style.opacity = (100 - a.brilho) / 130; Som.vol = S.espelho ? 0 : a.vol / 100;
    cel.className = cel.className.replace(/ ?mat-\w+/g, '') + ' mat-' + a.mat; Object.assign(tela.dataset, { tema: a.tema, balao: a.balao, forma: a.forma, icones: a.icones }); $.vol.style.setProperty('--v', a.vol + '%');
    cel.classList.toggle('trincado', !!a.trinca); cel.classList.toggle('apagado', !u.aceso); cel.classList.toggle('preso', u.preso); cel.classList.toggle('em-app', !!atual); status(); conta();
  }

  // ---------- abrir, fechar e o gesto de voltar ao início ----------
  const caixa = (n) => { const e = $.inicio.querySelector(`[data-app="${n}"] .ico`); if (!e) return null; const r = e.getBoundingClientRect(), t = tela.getBoundingClientRect(), z = 390 / t.width; return { x: (r.left - t.left) * z, y: (r.top - t.top) * z, w: r.width * z }; };
  const voa = (el, n, indo, de) => { const c = caixa(n); if (!c || calmo()) return null; const f = { transform: `translate(${c.x}px,${c.y}px) scale(${c.w / 390},${c.w / 390})`, clipPath: `inset(0 0 ${844 - 390}px 0 round 90px)`, opacity: 0 }, g = { transform: 'none', clipPath: 'inset(0 0 0 0 round 46px)', opacity: 1 }; el.style.transformOrigin = '0 0'; return el.animate(indo ? [f, { opacity: 1, offset: .22 }, g] : [de || g, { opacity: 1, offset: .62 }, f], { duration: indo ? 430 : 360, easing: VAI }); };
  function abrir(n = 'zap', arg) {
    fechaCentral(); const novo = !apps[n]; if (novo) { apps[n] = FAZ[n](C, arg); $.app.append(apps[n].el); } else apps[n].vai(arg); if (atual === n) { apps[n].voltou(); conta(); return; }
    if (atual) { apps[atual].el.hidden = true; cala(); } atual = n; if (REDES[n]) D.limpaNotif((x) => x.app === n); const a = apps[n]; a.el.hidden = false; a.el.getAnimations().forEach((x) => x.cancel()); a.el.style.pointerEvents = ''; inicio(); voa(a.el, n, true); aparencia(); a.voltou();
  }
  function casa(de) {
    if (u.preso) { destranca(); return; } if (!atual) return; const n = atual, v = apps[n]; cala(); atual = null; C.vendo(null); inicio(); aparencia(); const a = voa(v.el, n, false, de); v.el.style.transform = v.el.style.borderRadius = ''; if (!a) { v.el.hidden = true; return; } v.el.style.pointerEvents = 'none'; a.onfinish = () => { if (atual !== n) v.el.hidden = true; v.el.style.pointerEvents = ''; };
    const i = $.inicio.querySelector(`[data-app="${n}"] .ico`); if (i) i.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 300, delay: 250, easing: 'ease-out' }); $.inicio.animate([{ transform: 'scale(.93)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: VAI });
  }
  { let y0 = null, x0 = 0, dy = 0, dx = 0; const b = $.barra; const poe = () => { const s = 1 - Math.min(.55, dy / 700); return `translate(${dx * .5 + 195 * (1 - s)}px,${-dy * .55 + 422 * (1 - s)}px) scale(${s})`; };
    b.onpointerdown = (e) => { if (e.button) return; y0 = e.clientY; x0 = e.clientX; dy = dx = 0; b.setPointerCapture(e.pointerId); };
    b.onpointermove = (e) => { if (y0 == null) return; dy = Math.max(0, (y0 - e.clientY) / k()); dx = (e.clientX - x0) / k(); const v = ligCheia() ? null : app(); if (!v || calmo() || dy < 4) return; v.el.style.transformOrigin = '0 0'; v.el.style.transform = poe(); v.el.style.borderRadius = '46px'; };
    b.onpointerup = () => { if (y0 == null) return; y0 = null; if (S.lig && !ligMin) { if (S.lig.st === 'fala' || S.lig.de === ag) minimiza(); return; } if (!$.central.hidden) { fechaCentral(); return; } if (dy > 46 || dy < 4) { b.dataset.fez = 1; setTimeout(() => delete b.dataset.fez, 80); casa(dy > 4 ? { transform: poe(), clipPath: 'inset(0 0 0 0 round 46px)', opacity: 1 } : null); return; } const v = app(); if (v) { v.el.animate([{ transform: poe() }, { transform: 'none' }], { duration: 320, easing: MOLA }); v.el.style.transform = ''; } }; b.onpointercancel = () => { y0 = null; if (app()) app().el.style.transform = ''; };
    b.onclick = (e) => { if (e.detail === 0 && !b.dataset.fez) { if (S.lig && !ligMin) minimiza(); else casa(); } }; }
  function destranca(depois = () => {}) {
    if (!u.preso) { depois(); return; } u.preso = false; u.aceso = true; if (!S.espelho) toca('destranca'); pisca('cad', ic('aberto', 21)); inicio(); const fim = () => { $.bloq.classList.remove('indo'); aparencia(); if (app()) app().voltou(); depois(); }; if (calmo()) { fim(); return; }
    $.bloq.classList.add('indo'); $.bloq.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%)', opacity: 0 }], { duration: 300, easing: 'cubic-bezier(.4,0,.6,1)' }).onfinish = fim; $.inicio.animate([{ transform: 'scale(1.22)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 540, easing: VAI });
  }
  function energia() { if (fora() || S.lig) return; cala(); if (!S.espelho) toca('trava'); fechaCentral(); fechaFaixa(true); if (u.aceso) { u.aceso = false; u.preso = true; C.vendo(null); } else u.aceso = true; bloqueio(); aparencia(); }

  // ---------- central de notificações (esquerda) e de controle (direita) ----------
  let qual = ''; const conteudo = {
    e: () => { const l = h('div.nts'); listaNt(l, 10); return [h('div.ctopo', null, h('b.hora.f-' + A().fonte, null, D.agora()), h('span', null, data())), S.d.notif.length ? h('div.ctit', null, h('b', null, 'Notificações'), h('button', { onclick: () => D.limpaNotif(() => true) }, 'Limpar')) : h('p.nada', null, 'Nenhuma notificação'), l]; },
    d: () => { const a = A(), troca = (x) => () => { D.aparelho(ag, x); pintaCentral(); }, bl = (i, r, on, f, extra) => h('button.cb' + (on ? '.on' : ''), { 'aria-pressed': !!on, 'aria-label': r, onclick: f }, ic(i, 25), extra && h('span', null, h('b', null, r), h('small', null, extra))), reg = (n, i, min) => { const e = h('div.cr', { style: `--v:${(a[n] - min) / (100 - min) * 100}%` }, h('i'), ic(i, 25), h('input', { type: 'range', min, max: 100, value: a[n], 'aria-label': n === 'vol' ? 'Volume' : 'Brilho', oninput: (x) => { e.style.setProperty('--v', (x.target.value - min) / (100 - min) * 100 + '%'); C.previa(n, +x.target.value); }, onchange: (x) => D.aparelho(ag, { [n]: +x.target.value }) })); return e; };
      return [h('div.cgrade', { inert: !!S.espelho }, h('div.cb.dois' + (a.sinal ? '.on' : ''), null, h('span.bolinha', null, ic('sinal', 23)), h('span', null, h('b', null, a.sinal ? 'Dados móveis' : 'Sem serviço'), h('small', null, a.sinal ? (D.ligado() ? '5G, conectado' : 'Fora da campanha') : 'Procurando rede…'))), reg('brilho', 'sol', 25), reg('vol', 'som', 0), bl(a.som ? 'sino' : 'mudo', 'Silencioso', !a.som, () => { troca({ som: a.som ? 0 : 1 })(); mudo(); }), bl('vibra', 'Vibração', a.vib, troca({ vib: a.vib ? 0 : 1 })), bl('lanterna', 'Lanterna', u.luz, () => { luz(); pintaCentral(); }), bl('lua', 'Modo escuro', a.tema === 'escuro', troca({ tema: a.tema === 'escuro' ? 'claro' : 'escuro' })), h('div.cb.dois', null, h('span.bolinha.v', { style: a.bat <= 20 ? 'background:#e5463a' : null }, ic('bateria', 23)), h('span', null, h('b', null, a.bat + '%'), h('small', null, a.bat <= 20 ? 'Bateria fraca' : 'Bateria'))), bl('ajustes', 'Ajustes', false, () => { fechaCentral(); destranca(() => abrir('ajustes')); }), bl('pincel', 'Personalizar', false, () => { fechaCentral(); destranca(() => abrir('ajustes', { pag: 'bloqueio' })); }))]; } };
  const pintaCentral = () => { if (!$.central.hidden) $.central.replaceChildren(h('div.cin.c' + qual, null, ...conteudo[qual]()), h('button.cfecha', { 'aria-label': 'Fechar', onclick: () => fechaCentral() }, h('i'))); };
  const abreCentral = (l) => { if (fora() || S.lig || !u.aceso) return; qual = l; $.central.hidden = false; $.central.className = 'central l' + l; pintaCentral(); fechaFaixa(true); };
  function fechaCentral() { if ($.central.hidden || $.central.classList.contains('sai')) return; $.central.classList.add('sai'); $.central.style.transform = ''; setTimeout(() => { if ($.central.classList.contains('sai')) { $.central.hidden = true; $.central.className = 'central'; $.central.replaceChildren(); } }, calmo() ? 0 : 240); }
  for (const [b, l] of [[$.puxaE, 'e'], [$.puxaD, 'd']]) { let y0 = null, d = 0; b.onpointerdown = (e) => { if (e.button) return; y0 = e.clientY; d = 0; b.setPointerCapture(e.pointerId); }; b.onpointermove = (e) => { if (y0 == null) return; d = (e.clientY - y0) / k(); if (d > 8 && $.central.hidden) abreCentral(l); if (!$.central.hidden) { $.central.style.transition = 'none'; $.central.style.setProperty('--p', Math.min(1, d / 240)); $.central.classList.add('puxando'); } }; const fim = () => { if (y0 == null) return; y0 = null; $.central.classList.remove('puxando'); $.central.style.transition = ''; if (d < 8) { abreCentral(l); return; } if (d < 70) fechaCentral(); }; b.onpointerup = fim; b.onpointercancel = fim; b.onclick = (e) => { if (e.detail === 0) abreCentral(l); }; }
  $.central.onclick = (e) => { if (e.target === $.central || e.target.classList.contains('cin') || e.target.classList.contains('cgrade')) fechaCentral(); };

  // ---------- ligação ----------
  const minimiza = () => { deitar(false); ligMin = true; $.lig.classList.add('indo'); setTimeout(() => $.lig.classList.remove('sim', 'indo'), calmo() ? 0 : 260); pintaIlha(); aparencia(); if (app()) app().voltou(); };
  function ligacao() {
    clearInterval(desenhaLig); const l = S.lig; if (!l || fora()) { ligMin = false; delete fixos.lig; pintaIlha(); if ($.lig.firstChild) { toque(false); if (!S.espelho && $.lig.classList.contains('fala')) toca('trava'); $.lig.classList.remove('sim'); $.lig.replaceChildren(); aparencia(); if (app() && !u.preso) app().voltou(); } return; }
    const p = D.partes(l.th)[0], q = D.quem(p), eu = l.de === ag, est = q.tipo === 'desc', a = A(); u.aceso = true; fechaCentral(); fechaFaixa(true); C.vendo(null); ambiente(null); if (!ligMin) cala(); if (l.st === 'toca' && !eu) ligMin = false; aparencia();
    const sub = h('p', null, l.st === 'fala' ? mmss((Date.now() - l.t0) / 1000) : eu ? 'Chamando…' : 'Ligação de voz do WhatsApp'), ti = h('b', null, sub.textContent), bot = (cl, i, r, f) => h('div', null, h('button.' + cl, { 'aria-label': r, onclick: f }, ic(i, 31, 1)), h('span', null, r)); fixos.lig = [h('span.tel', null, ic('fone', 17, 1)), ti];
    $.lig.className = 'lig ' + (ligMin ? '' : 'sim ') + l.st + (est ? ' est' : ''); $.lig.replaceChildren(h('div.lfund', { style: q.foto && D.capaDe(q.foto) ? `background-image:url("${D.capaDe(q.foto)}")` : null }), h('div.lcrip', null, ic('cadeado', 13), 'Criptografia de ponta a ponta'), h('h3', null, q.nome), sub, h('div.lfoto', null, h('i'), h('i'), h('i'), avatar(p, 148)), h('div.onda', null, Array.from({ length: 21 }, (_, i) => h('i', { style: `--i:${i}` }))), h('div.lb', null, l.st === 'toca' && !eu ? [bot('nao', 'fone', 'Recusar', D.desligar), bot('sim', 'fone', 'Atender', D.atender)] : [bot('min', 'abaixo', 'Minimizar', minimiza), bot('nao', 'fone', 'Desligar', D.desligar)]));
    if (l.st === 'toca') { if (!S.espelho) toque(est ? 'sinistro' : eu ? 'pulso' : a.toque, a.vib && !eu, !a.som && !eu); if (!eu) desenhaLig = setInterval(treme, 2300), treme(); } else { toque(false); desenhaLig = setInterval(() => { sub.textContent = ti.textContent = mmss((Date.now() - l.t0) / 1000); }, 500); } pintaIlha();
  }

  // ---------- coisas que o mestre faz com o aparelho ----------
  function interferencia() { if (!S.espelho) toca('glitch'); treme(); if (calmo()) return; cel.classList.remove('chiado'); void cel.offsetWidth; cel.classList.add('chiado'); $.fx.replaceChildren(...Array.from({ length: 9 }, () => h('i.fatia', { style: `top:${Math.random() * 96}%;height:${1 + Math.random() * 7}%;--d:${Math.random() * .8}s;--x:${Math.random() * 60 - 30}px` }))); setTimeout(() => { cel.classList.remove('chiado'); $.fx.replaceChildren(); }, 1900); }
  function morto(anima) { const m = fora(); if (m) { cala(); C.vendo(null); fechaFaixa(true); fechaCentral(); if (anima && !S.espelho) toca('morre'); $.desl.replaceChildren(h('div.morta', null, h('i'))); $.desl.className = 'desl sim' + (anima ? ' agora' : ''); } else if ($.desl.classList.contains('sim')) { $.desl.className = 'desl sim volta'; $.desl.replaceChildren(h('span.marca', null, 'qsmp')); setTimeout(() => { if (fora()) return; $.desl.className = 'desl'; $.desl.replaceChildren(); u.aceso = true; u.preso = true; bloqueio(); aparencia(); }, calmo() ? 200 : 1900); } conta(); }
  function alerta(t, s) { $.alerta.hidden = false; const f = () => { $.alerta.hidden = true; }; $.alerta.replaceChildren(h('div', { role: 'alertdialog', 'aria-label': t }, h('b', null, t), h('p', null, s), h('button', { onclick: f }, 'OK'))); setTimeout(f, 9000); }
  // passou de 20% ou de 10%, avisa; subiu, mostra carregando
  function bateria() { const b = A().bat, x = batAntes; batAntes = b; if (b <= 0 || x <= 0) return; if (b > x) { if (!S.espelho) toca('carga'); pisca('carga', ic('raio', 19, 1), h('b', null, b + '%')); if (u.preso) { $.bloq.classList.add('carregando'); setTimeout(() => $.bloq.classList.remove('carregando'), 2400); } return; } const n = [10, 20].find((l) => b <= l && x > l); if (n) { if (!S.espelho) toca('fraca'); alerta('Bateria fraca', `Resta ${b}% de bateria.`); } }

  // o que estava tocando para quando o aplicativo sai da frente
  const cala = () => { deitar(false); const a = app(); if (a && a.sumiu) a.sumiu(); };
  // vídeo em tela cheia: o aparelho deita, e a tela do PC continua do mesmo jeito
  function deitar(on) {
    if (!!on === deitado) return; const a = cel.getBoundingClientRect(), dx = frameElement.getBoundingClientRect().left; deitado = !!on; cel.classList.toggle('deitado', deitado); palco.classList.toggle('pdeitado', deitado); medir(); if (!S.espelho) toca('trava'); if (calmo()) return;
    const b = cel.getBoundingClientRect(), dx2 = frameElement.getBoundingClientRect().left, x = a.left + a.width / 2 + dx - (b.left + b.width / 2 + dx2), y = a.top + a.height / 2 - (b.top + b.height / 2), s = on ? a.height / b.width : a.width / b.height; cel.animate([{ transform: `translate(${x}px,${y}px) scale(${s}) rotate(${on ? 0 : -90}deg)` }, { transform: `rotate(${on ? -90 : 0}deg)` }], { duration: 560, easing: 'cubic-bezier(.3,1.050,.3,1)' });
  }

  // ---------- no espelho do mestre: seguir o que o jogador faz ----------
  C.segue = (e) => { if (!e) return; if (e.preso || !e.ab) { if (!u.preso) { u.preso = true; C.vendo(null); } u.aceso = e.ab && e.aceso; bloqueio(); aparencia(); return; } u.aceso = true; const vai = () => { if (e.app) abrir(e.app, e.app === 'zap' ? { aba: e.th ? undefined : e.aba, th: e.th } : REDES[e.app] ? { p: e.p } : undefined); else if (atual) casa(); }; if (u.preso) destranca(vai); else vai(); };

  D.escuta((e) => {
    for (const a of Object.values(apps)) a.ev(e);
    if (e.t === 'notif') { if (e.n) chegou(e.n); inicio(); if (u.preso) bloqueio(); if (qual === 'e') pintaCentral(); }
    if (e.t === 'apagou') fechaFaixa();
    if (['msg', 'leu', 'tudo', 'apagou', 'apag', 'gente', 'midia'].includes(e.t)) inicio(); if (e.t === 'tudo') { aparencia(); morto(true); }
    if (e.t === 'msg' && !e.velha && S.vendo === e.th && e.m.de !== ag && e.m.tipo !== 'sis' && e.m.de !== 'ordem' && !S.espelho) toca('recebe');
    if (e.t === 'ap' && (!e.ag || e.ag === ag)) { const x = e.x || {}; aparencia(); inicio(); bloqueio(); if ('lado' in x) medir(); if ('bat' in x) { bateria(); if (fora() || $.desl.classList.contains('sim')) morto(true); } if (x.trinca) { if (!S.espelho) toca('trinca'); treme(); } if ('sinal' in x) pisca('mudo', ic('sinal', 20), h('b', null, x.sinal ? 'Sinal voltou' : 'Sem serviço')); if ($.central.contains(document.activeElement) ? document.activeElement.type !== 'range' : true) if (qual === 'd') pintaCentral(); }
    if (e.t === 'midia') { aparencia(); if (u.preso) bloqueio(); }
    if (e.t === 'hora') relogio(); if (e.t === 'lig') ligacao();
    if (e.t === 'efeito' && !fora()) interferencia();
  });
  setInterval(relogio, 5000);
  // ---------- na tela do site: espiando no canto ou inteiro ----------
  const medir = () => { const W = S.espelho ? innerWidth : parent.innerWidth, H = P.altura(), k = deitado ? Math.min((W - 40) / 880, (H - 40) / 426, 1.4) : Math.max(S.espelho ? .1 : .42, Math.min((H - 24) / 880, (W - 16) / 426, .95)); cel.style.setProperty('--k', k); palco.style.paddingTop = (P.aberto() ? Math.max(8, (H - 880 * k) / 2) : 14) + 'px'; palco.classList.toggle('espia', !P.aberto()); if (S.espelho) return; palco.classList.toggle('esq', A().lado === 'esq'); try { const f = frameElement.style; f.width = deitado ? '100vw' : Math.min(W, Math.round(426 * k + 88)) + 'px'; f.left = A().lado === 'esq' ? '0' : 'auto'; f.right = A().lado === 'esq' ? 'auto' : '0'; } catch (e) {} };
  // espiando, um clique em qualquer lugar abre a conversa da notificação, menos em Responder
  const inteiro = (e) => { if (P.aberto() || e.target.closest('.resp,.ntr')) return; e.stopPropagation(); e.preventDefault(); if (e.type !== 'click' && cel.querySelector('[data-arrastou]')) return; const n = S.d.notif[0]; P.abrir(n && n.th); }; cel.addEventListener('click', inteiro, true); cel.addEventListener('pointerup', (e) => { if (!P.aberto() && !e.target.closest('.nt')) inteiro(e); }, true);
  palco.onpointerenter = () => P.aberto() || P.segura(true); palco.onpointerleave = () => P.aberto() || cel.querySelector('.escreve-r') || P.segura(false);
  const quem = S.espelho ? window : parent; quem.addEventListener('resize', medir); const larga = P.larga; P.larga = () => { quem.removeEventListener('resize', medir); toque(false); ambiente(null); larga(); };
  P.aoAbrir = (arg) => { medir(); if (S.lig || fora()) { conta(); return; } u.aceso = true; destranca(() => abrir(...destino(arg))); };
  medir(); inicio(); bloqueio(); aparencia(); morto(); if (S.lig) ligacao(); else if (P.aberto() && !fora() && !S.espelho) { u.preso = false; aparencia(); abrir(...destino(P.arg)); }
  if (!P.aberto() && S.d.notif[0]) chegou(S.d.notif[0]); C.volta = () => { if (!$.central.hidden) { fechaCentral(); return true; } const a = app(); return !!(a && a.volta()); };
  return C;
}
