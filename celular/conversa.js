// Os balões da conversa, iguais no celular e no tablet: texto, foto, vídeo, áudio, lugar, resposta, reação e ligação.
import { achar, autor, NOMES, P, S, GRUPO, ehAg, quem, partes, primeiro, hora, capaDe, tipoDe, tem, agsDe, noMestre, resumo, subir } from './dados.js';
import { h, ic, calmo, mmss, avatar, Ilha, segura, dia } from './base.js'; import { ambiente } from './som.js'; import { icone } from './cara.js'; import { capa } from './video.js';
export const AUDIOS = [['sussurro-1', 'Sussurros', 8], ['respiracao', 'Alguém respirando', 9], ['coracao', 'Só o coração batendo', 11], ['chiado-1', 'Só chiado', 7], ['chuva', 'Chuva, sem ninguém falar', 14]];
const barras = (m) => { let s = [...m.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); return Array.from({ length: 34 }, () => { s = s * 1103515245 + 12345 | 0; return 14 + Math.abs(s >> 8) % 86; }); };
let soando = null, veloz = 1;
function audio(m) {
  const url = m.midia ? capaDe(m.midia) : m.som, dur = m.seg || 9; let a = null, r = 0, pos = 0, antes = 0;
  const b = h('span.ondas', null, barras(m).map((x) => h('i', { style: `height:${x}%` }))), tempo = h('small', null, mmss(dur)), bt = h('button.tocar', { 'aria-label': 'Ouvir a mensagem de voz' }, ic('play', 27, 1));
  const vel = h('button.vel', { hidden: true, 'aria-label': 'Mudar a velocidade', onclick: () => { veloz = veloz === 1 ? 1.5 : veloz === 1.5 ? 2 : 1; mostraVel(); if (a) a.playbackRate = veloz; } }), foto = h('span.af', null, avatar(m.de, 46), ic('mic', 18, 1)), mostraVel = () => { vel.textContent = String(veloz).replace('.', ',') + '×'; };
  const pinta = () => [...b.children].forEach((i, n) => i.classList.toggle('foi', pos > 0 && n / 34 < pos / dur));
  const para = (fim) => { cancelAnimationFrame(r); if (a) a.pause(); a = null; if (soando === para) soando = null; bt.replaceChildren(ic('play', 27, 1)); vel.hidden = true; foto.hidden = false; Ilha.tira('audio'); if (fim === true) { pos = 0; tempo.textContent = mmss(dur); } pinta(); };
  const anda = () => { const t = performance.now(); pos += (t - antes) / 1000 * veloz; antes = t; if (pos >= dur || !b.isConnected) { para(true); return; } pinta(); tempo.textContent = mmss(pos); r = requestAnimationFrame(anda); };
  const toca = () => { if (soando) soando(); soando = para; a = ambiente(url, .9); if (a) { a.playbackRate = veloz; if (pos) { const x = a; x.onloadedmetadata = () => { if (isFinite(x.duration)) x.currentTime = pos % x.duration; }; } } antes = performance.now(); bt.replaceChildren(ic('pausa', 25)); mostraVel(); vel.hidden = false; foto.hidden = true; Ilha.poe('audio', avatar(m.de, 24), h('span.eq', null, h('i'), h('i'), h('i'), h('i'))); anda(); };
  bt.onclick = () => (a ? para() : toca()); b.onclick = (e) => { const c = b.getBoundingClientRect(); pos = Math.max(0, Math.min(.98, (e.clientX - c.left) / c.width)) * dur; if (a && isFinite(a.duration)) a.currentTime = pos % a.duration; pinta(); if (!a) toca(); };
  return h('div.audio', null, vel, foto, bt, h('span.ao', null, b, tempo));
}
function midia(m, abre) {
  if (!tem(m.midia)) return h('span.fotom.vindo', { role: 'img', 'aria-label': 'A foto ainda está chegando' }, ic('foto', 34));
  const v = tipoDe(m.midia) === 'video'; if (!v) return h('button.fotom', { 'aria-label': 'Abrir a foto', onclick: () => abre(m.midia) }, h('img', { src: capaDe(m.midia), alt: 'Foto enviada', draggable: false }));
  return h('button.fotom.v', { 'aria-label': 'Abrir o vídeo', onclick: () => abre(m.midia) }, h('video', { src: capaDe(m.midia), muted: true, preload: 'metadata' }), h('span.pl', null, ic('play', 26, 1)));
}
// segurar por um segundo para confirmar a ordem
function segurar(m, feito) {
  const bt = h('button.segura', null, h('i'), h('span', null, 'Segure para confirmar')); let t = 0;
  const solta = () => { clearTimeout(t); bt.classList.remove('apertou'); }, aperta = () => { if (bt.classList.contains('apertou')) return; bt.classList.add('apertou'); t = setTimeout(() => feito(m), 1100); };
  bt.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); aperta(); }; bt.onpointerup = bt.onpointerleave = bt.onpointercancel = bt.onkeyup = bt.onblur = solta; bt.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aperta(); } }; bt.oncontextmenu = (e) => e.preventDefault(); return bt;
}
// publicação de uma rede mandada na conversa
const cartao = (m, abre) => { const p = achar(m.post); if (!p) return h('div.cpost.some', null, icone(m.rede), 'Esta publicação foi apagada'); const a = autor(p.a); return h('button.cpost', { onclick: () => abre && abre(p) }, (p.l || p.m) && h('span.cpc', null, capa(p), (p.l || tipoDe(p.m) === 'video') && h('span.pl', null, ic('play', 24, 1))), h('span.cpt', null, h('b', null, p.tit || p.txt || 'Publicação de ' + a.nome), h('small', null, icone(m.rede), `${NOMES[m.rede]} · ${a.nome}`))); };
const lugar = (m) => h('div.lugar', null, h('div.mapa', null, ic('pino', 30, 1)), h('b', null, m.txt), h('small', null, 'Localização enviada'));
export function visto(th, m) { // 0 esperando, 1 enviada, 2 chegou, 3 lida
  if (m.pend) return 0; if (ehAg(m.de)) return th === GRUPO ? 2 : m.vis.m ? 3 : 2;
  const a = agsDe(th).filter((x) => x !== m.de); return a.every((x) => m.vis[x]) ? 3 : a.some((x) => !(m.preso || []).includes(x)) ? 2 : 1;
}
export const marcas = (n) => { const e = h('span.marcas.m' + n, { title: ['Sem sinal, esperando', 'Enviada, ainda não chegou', 'Chegou', 'Lida'][n] }); e.innerHTML = n === 0 ? '<svg viewBox="0 0 16 12" width="15"><circle cx="8" cy="6" r="4.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 3.500V6l1.500 1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>' : `<svg viewBox="0 0 18 12" width="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 6.500l3 3 6-7"/>${n > 1 ? '<path d="M8.500 9l.5.5 6-7"/>' : ''}</svg>`; return e; };
const nomeDe = (x, eu) => (x === eu || (eu === 'm' && !ehAg(x) && !quem(x).nome) ? 'Você' : quem(x).nome);
// a mensagem que está sendo respondida, em cima da resposta
export function citacao(th, m, eu, ir) {
  if (m.sobre) return h('div.cita', null, h('span', null, h('b', null, 'Status'), h('small', null, m.sobre)));
  const o = m.resp && noMestre(th).find((x) => x.id === m.resp); if (!o || (o.preso && o.preso.includes(eu))) return null; const some = o.apag || o.some || (o.sumiu && o.sumiu[eu]);
  return h('button.cita', { style: `--c:${o.de === 'ordem' ? '#e5463a' : cor(o.de)}`, onclick: () => ir && ir(o.id) }, h('span', null, h('b', null, nomeDe(o.de, eu)), h('small', null, some ? (o.apag ? 'Mensagem apagada' : 'Mensagem que some ao ler') : resumo(o))), o.tipo === 'img' && !some && tem(o.midia) && tipoDe(o.midia) !== 'video' && h('img', { src: capaDe(o.midia), alt: '' }));
}
const soEmoji = (t) => /^(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*\s?){1,3}$/u.test(t || '');
// endereço, negrito, itálico e riscado, como no aplicativo de verdade
function texto(t) { const s = []; let i = 0; for (const x of t.matchAll(/(^|[\s(])([*_~])(?=\S)([^\n]*?\S)\2(?=$|[\s.,;:!?)])/g)) { s.push(t.slice(i, x.index) + x[1], h({ '*': 'b', _: 'i', '~': 's' }[x[2]], null, x[3])); i = x.index + x[0].length; } s.push(t.slice(i)); return s; }
// eu: de que lado estou olhando ('m' é o mestre, que fala pelos NPCs). o: o que os toques fazem
export function balao(th, m, eu, o = {}) {
  const meu = eu === 'm' ? !ehAg(m.de) : m.de === eu, grupo = th === GRUPO, foi = m.sumiu && (eu === 'm' ? Object.keys(m.sumiu).length : m.sumiu[eu]), hr = m.em;
  if (m.tipo === 'dia') return h('div.bl.dia', null, h('span', null, dia(m.em))); if (m.tipo === 'nl') return h('div.bl.nl', null, h('span', null, m.n + (m.n === 1 ? ' mensagem não lida' : ' mensagens não lidas')));
  if (m.tipo === 'aviso') return h('div.bl.aviso', null, h('span', null, ic(m.ic || 'cadeado', 14), ' ' + m.txt)); if (m.tipo === 'sis') return h('div.bl.sis', null, h('span', null, m.txt));
  if (m.tipo === 'lig') { const p = /perdida/.test(m.txt); return h('div.bl' + (meu ? '.meu' : '') + '.blig', null, h('div.b', null, h('span.cl' + (p && !meu ? '.perd' : ''), null, ic('fone', 20, 1)), h('span.ct', null, h('b', null, p ? (meu ? 'Sem resposta' : 'Ligação de voz perdida') : 'Ligação de voz'), h('small', null, p ? '' : m.txt.replace('Ligação de ', ''))), h('span.pe', null, hora(hr)))); }
  const some = (foi && eu !== 'm') || (m.apag && eu !== 'm'), grande = !some && m.tipo === 'txt' && !m.midia && soEmoji(m.txt) && !m.resp && m.de !== 'ordem';
  const p = some ? [h('p.apagada', null, ic('info', 16), m.apag ? (meu ? ' Você apagou esta mensagem' : ' Esta mensagem foi apagada') : ' Mensagem apagada')] : [m.apag && h('p.apagada', null, 'Apagou para todos:'), citacao(th, m, eu, o.ir), m.post && cartao(m, o.post), m.tipo === 'img' && midia(m, o.abre), m.tipo === 'audio' && (tem(m.midia) ? audio(m) : h('p.apagada', null, 'A mensagem de voz está chegando…')), m.tipo === 'local' && lugar(m), m.tipo === 'txt' && m.midia && midia(m, o.abre), m.txt && m.tipo !== 'local' && h('p.t', null, texto(m.txt)), m.tipo !== 'local' && m.lugar && h('p.lug', null, ic('pino', 18), h('span', null, m.lugar)), m.conf ? h('p.confi', null, ic('certo', 17), 'Confirmada às ' + hora(m.conf)) : m.pedeConf && (o.confirma ? segurar(m, o.confirma) : h('p.confi.falta', null, 'Esperando confirmação'))];
  const g = m.reag && Object.values(m.reag), reag = g && g.length && !some && h('button.reags', { 'aria-label': 'Reações', title: Object.entries(m.reag).map(([k, v]) => `${v} ${k === eu ? 'Você' : quem(k).nome}`).join('\n'), onclick: (e) => o.menu && o.menu(m, e.currentTarget.parentElement) }, [...new Set(g)].slice(0, 4).join(''), g.length > 1 && h('small', null, g.length));
  const b = h('div.b', null, grupo && !meu && h('b.quem', { style: `color:${cor(m.de)}` }, quem(m.de).nome), ...p, h('span.pe', null, m.some && !some && eu === 'm' && h('i', null, foi ? 'sumiu da tela · ' : 'some ao ler · '), hora(hr), meu && !some && marcas(visto(th, m))), reag);
  const l = h('div.bl' + (meu ? '.meu' : '') + (m.tipo === 'img' && !some ? '.tem-foto' : '') + (m.post && !some ? '.tem-post' : '') + (m.de === 'ordem' ? '.da-ordem' : '') + (grande ? '.grandao' : '') + (reag ? '.creag' : '') + (m.apag && eu === 'm' ? '.apagd' : ''), null, b);
  if (o.menu && !some) { segura(b, () => o.menu(m, b)); b.append(h('button.mm', { 'aria-label': 'Opções da mensagem', title: 'Responder, reagir e mais', onclick: () => o.menu(m, b) }, ic('abaixo', 18))); }
  if (o.responde && !some) puxa(l, () => o.responde(m)); return l;
}
// arrastar o balão para o lado responde
function puxa(l, f) {
  const s = h('span.puxa', { 'aria-hidden': 'true' }, ic('responde', 18)); let x0 = null, y0 = 0, d = 0; l.prepend(s);
  l.addEventListener('pointerdown', (e) => { if (e.button || e.target.closest('.segura,.ondas')) return; x0 = e.clientX; y0 = e.clientY; d = 0; });
  l.addEventListener('pointermove', (e) => { if (x0 == null) return; const x = e.clientX - x0; if (d < 5 && (x < 6 || Math.abs(e.clientY - y0) > Math.abs(x))) { if (Math.abs(e.clientY - y0) > 12) x0 = null; return; } if (!d) { l.setPointerCapture(e.pointerId); getSelection().removeAllRanges(); } d = Math.min(74, x * .8); l.style.transform = `translateX(${d}px)`; l.style.transition = 'none'; s.style.opacity = Math.min(1, d / 52); });
  const fim = () => { if (x0 == null && !d) return; x0 = null; const foi = d > 50; d = 0; l.style.transition = 'transform .3s cubic-bezier(.2,1.3,.4,1)'; l.style.transform = ''; s.style.opacity = 0; if (foi) f(); }; l.addEventListener('pointerup', fim); l.addEventListener('pointercancel', fim); l.addEventListener('click', (e) => { if (l.style.transform) { e.stopPropagation(); e.preventDefault(); } }, true);
}
export const cor = (x) => ['#53bdeb', '#e0a16b', '#a5b337', '#f15c8e', '#c9a13b', '#9b8cf0'][[...x].reduce((a, c) => a + c.charCodeAt(0), 0) % 6];
export const assina = (th, eu) => (m) => [m.id, m.n, m.tipo === 'dia' && dia(m.em), (eu === 'm' ? !ehAg(m.de) : m.de === eu) && m.vis && visto(th, m), JSON.stringify([m.sumiu, m.reag]), m.conf, m.apag, m.midia && tem(m.midia), m.post && !!achar(m.post), m.de && quem(m.de).nome].join();
// junta as mensagens com o dia em que chegaram e a faixa de não lidas
export function comDias(l, novas) { const r = []; let d = ''; for (const m of l) { const x = new Date(m.em).toDateString(); if (x !== d) { d = x; r.push({ id: 'dia' + x.replace(/ /g, ''), tipo: 'dia', em: m.em }); } if (novas && m.id === novas.id) r.push({ id: 'nl', tipo: 'nl', n: novas.n }); r.push(m); } return r; }
// dois balões seguidos da mesma pessoa ficam juntos, só o primeiro tem bico
export function bicos(onde, l) { let a = ''; for (const m of l) { const e = onde.querySelector(`:scope>[data-k="${m.id}"]`), q = ['dia', 'nl', 'sis', 'aviso'].includes(m.tipo) ? '' : m.de; if (e && q) e.classList.toggle('bico', q !== a); a = q; } }
export const balaoDigita = (txt) => h('div.bl.dig.bico', { role: 'status', 'aria-label': txt }, h('div.b', null, h('i'), h('i'), h('i')));

// ---------- emojis e menu da mensagem ----------
const RAPIDOS = ['👍', '❤️', '😂', '😮', '😢', '🙏'], EMOJIS = { Rostos: '😀 😃 😄 😁 😅 😂 🤣 🙂 🙃 😉 😊 😍 😘 😋 😜 🤪 🤨 🧐 🤓 😎 🥳 😏 😒 😔 😟 😕 🙁 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤬 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤔 🤫 🤥 😶 😐 😬 🙄 😯 😴 🤤 😵 🤐 🤢 🤮 🤧 😷 🤒 🤕 😈 👿 💀 👻 👽 🤡', 'Mãos e gente': '👍 👎 👌 🤌 🤞 🤟 🤘 👈 👉 👆 👇 ✋ 👋 🤙 💪 🙏 ✍️ 👀 👁️ 🧠 🫀 🦴 👣 🕵️ 👮 🧙 🧛 🧟 🏃 🚶', Coisas: '❤️ 🖤 💔 💯 💢 💥 🔥 💧 💨 🩸 🕯️ 🔦 🔪 🗡️ 🔫 💣 🧨 🔮 📿 🪦 ⚰️ ⛓️ 🗝️ 🔑 🔒 🚪 📱 ☎️ 📷 🎥 📼 🎙️ 📻 💾 💊 💉 🩹 🚑 🚓 🚗 🏚️ 🏥 ⛪ 🌲 🌑 🌕 🌙 ⭐ ⚡ 🌧️ 🌫️ 🐀 🐺 🦇 🕷️ 🕸️ 🐍 🐈‍⬛ 🪰 ⚠️ ☠️ ❌ ✅ ❓ ❗ ⏰ ⌛ 🍺 ☕ 🎉' };
export const painelEmoji = (f) => h('div.emojis', { role: 'group', 'aria-label': 'Emojis' }, Object.entries(EMOJIS).map(([n, l]) => [h('h4', null, n), h('div', null, l.split(' ').map((e) => h('button', { 'aria-label': e, onclick: () => f(e) }, e)))]));
export function menuMsg(pai, m, b, quemReage, o) {
  const cx = pai.getBoundingClientRect(), k = cx.width / pai.offsetWidth || 1, r = b.getBoundingClientRect(), meu = b.parentElement.classList.contains('meu'), copia = b.cloneNode(true), antes = document.activeElement;
  const sai = () => { if (v.classList.contains('sai')) return; v.classList.add('sai'); setTimeout(() => v.remove(), 190); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); }, ac = (i, t, f, cl = '') => h('button' + cl, { onclick: () => { sai(); f(); } }, t, ic(i, 20)); const minha = (m.reag || {})[quemReage], reage = (e) => { sai(); o.reage(m, e); };
  const barra = h('div.rapidos', null, RAPIDOS.map((e, i) => h('button', { style: `--i:${i}`, 'aria-label': 'Reagir com ' + e, 'aria-pressed': minha === e, onclick: () => reage(e) }, e)), h('button.mais', { style: '--i:6', 'aria-label': 'Mais emojis', onclick: () => { cont.replaceChildren(painelEmoji(reage)); cont.classList.add('todos'); } }, ic('mais', 22)));
  const acoes = h('div.acoes', null, o.responde && ac('responde', 'Responder', () => o.responde(m)), m.txt && ac('copia', 'Copiar', () => navigator.clipboard.writeText(m.txt).catch(() => {})), o.apaga && ac('lixo', 'Apagar para todos', () => o.apaga(m), '.perigo')), cont = h('div.mcont' + (meu ? '.meu' : ''), null, barra, h('div.bl.mcopia' + (meu ? '.meu' : '') + (m.de === 'ordem' ? '.da-ordem' : '') + (m.tipo === 'img' ? '.tem-foto' : ''), { 'aria-hidden': 'true', inert: true }, copia), acoes);
  const v = h('div.mveu', { role: 'dialog', 'aria-label': 'Opções da mensagem', onclick: (e) => { if (e.target === v || e.target === cont || e.target.closest('.mcopia')) sai(); }, onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); sai(); } } }, cont); pai.append(v);
  copia.style.width = r.width / k + 2 + 'px'; copia.style.maxWidth = 'none'; const alto = cont.offsetHeight, y = (r.top - cx.top) / k - barra.offsetHeight - 10; cont.style.top = Math.max(54, Math.min(pai.offsetHeight - alto - 24, y)) + 'px'; if (meu) cont.style.right = (cx.right - r.right) / k + 'px'; else cont.style.left = (r.left - cx.left) / k + 'px'; barra.querySelector('button').focus({ preventScroll: true });
}
// colar ou soltar uma foto em cima da conversa manda a foto
export function recebeFotos(onde, manda, erro) {
  const vai = async (l) => { const f = [...l].find((x) => /^(image|video)\//.test(x.type)); if (!f) return false; try { manda({ tipo: 'img', midia: await subir(f) }); } catch (e) { erro(e.message); } return true; };
  onde.addEventListener('paste', (e) => { if (e.clipboardData && [...e.clipboardData.files].length) { e.preventDefault(); vai(e.clipboardData.files); } });
  onde.addEventListener('dragover', (e) => { e.preventDefault(); onde.classList.add('solta'); }); onde.addEventListener('dragleave', (e) => { if (!onde.contains(e.relatedTarget)) onde.classList.remove('solta'); });
  onde.addEventListener('drop', (e) => { e.preventDefault(); onde.classList.remove('solta'); if (e.dataTransfer && e.dataTransfer.files.length) vai(e.dataTransfer.files); });
}
// foto ou vídeo na tela inteira. mais: botões extras embaixo
export function abreMidia(pai, m, mais) {
  const v = tipoDe(m) === 'video', antes = document.activeElement, sai = () => { x.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => x.remove(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); }, x = h('div.cheia', { onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); sai(); } } }, v ? h('video', { src: capaDe(m), controls: true, autoplay: true, playsInline: true, volume: (P.saida() || {}).surdo ? 0 : (P.saida() || {}).geral ?? 1 }) : h('img', { src: capaDe(m), alt: 'Foto aberta', draggable: false }), h('button.x', { 'aria-label': 'Fechar', onclick: () => sai() }, ic('fecha', 26)), mais && h('div.cmais', null, mais(sai)));
  if (!v) { let z = 1, px = 0, py = 0, a = null; const i = x.querySelector('img'), poe = () => { i.style.transform = `translate(${px}px,${py}px) scale(${z})`; }; i.ondblclick = () => { z = z > 1 ? 1 : 2.4; px = py = 0; i.style.transition = 'transform .25s'; poe(); }; x.onwheel = (e) => { z = Math.max(1, Math.min(5, z * (e.deltaY < 0 ? 1.18 : .85))); if (z === 1) px = py = 0; i.style.transition = ''; poe(); }; i.onpointerdown = (e) => { a = [e.clientX - px, e.clientY - py]; i.setPointerCapture(e.pointerId); i.style.transition = ''; }; i.onpointermove = (e) => { if (!a) return; px = z > 1 ? e.clientX - a[0] : 0; py = e.clientY - a[1]; poe(); }; i.onpointerup = () => { a = null; if (z === 1) { if (Math.abs(py) > 90) { sai(); return; } py = 0; i.style.transition = 'transform .25s'; poe(); } }; }
  pai.append(x); x.animate([{ opacity: 0, transform: calmo() ? 'none' : 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1)' }); x.querySelector('.x').focus({ preventScroll: true });
}
// grava uma mensagem de voz por cima do campo de escrever. Fechar o aparelho no meio joga a gravação fora
export async function gravaVoz(onde, manda, erro) {
  if (P.gravando || !P.gravar) return; P.gravando = { cancela() { P.gravando = null; } }; const vez = P.gravando; let g; ambiente(null);
  try { g = await P.gravar(); } catch (e) { P.gravando = null; erro(e.name === 'NotAllowedError' ? 'O navegador não deixou usar o microfone.' : 'Não achei um microfone para gravar.'); return; }
  if (P.gravando !== vez) { g.cancela(); return; }
  const t0 = performance.now(), tempo = h('b', { role: 'timer' }, '0:00'), ti = h('b', null, '0:00'), fim = () => { clearInterval(rel); P.gravando = null; Ilha.tira('grava'); bar.remove(); };
  const cancela = () => { fim(); g.cancela(); }, envia = async () => { fim(); const x = await g.parar(); if (x.seg < .6) { erro('Muito curta. Grave por pelo menos um segundo.'); return; } try { manda({ tipo: 'audio', midia: await subir(x.blob), seg: Math.max(1, Math.round(x.seg)) }); } catch (e) { erro(e.message); } };
  const bar = h('div.grava', { onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); cancela(); } } }, h('button.v', { 'aria-label': 'Jogar fora', onclick: cancela }, ic('lixo', 22)), h('span.pulsa'), tempo, h('span.gt', null, h('span.eq.larga', null, Array.from({ length: 16 }, (_, i) => h('i', { style: `--i:${i}` })))), h('button.env', { 'aria-label': 'Enviar a gravação', onclick: envia }, ic('envia', 22, 1)));
  Ilha.poe('grava', h('span.pulsa'), ti); const rel = setInterval(() => { const s = (performance.now() - t0) / 1000; tempo.textContent = ti.textContent = mmss(s); if (!bar.isConnected) cancela(); else if (s >= 120) envia(); }, 250); P.gravando = { cancela }; onde.append(bar); bar.querySelector('.env').focus({ preventScroll: true });
}
