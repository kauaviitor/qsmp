// Os balões da conversa, iguais no celular e no tablet: texto, foto, vídeo, áudio, lugar e ligação.
import { P, S, GRUPO, ehAg, quem, primeiro, hora, capaDe, tipoDe, tem, agsDe, subir } from './dados.js';
import { h, ic, calmo, mmss } from './base.js'; import { ambiente } from './som.js';
export const AUDIOS = [['sussurro-1', 'Sussurros', 8], ['respiracao', 'Alguém respirando', 9], ['coracao', 'Só o coração batendo', 11], ['chiado-1', 'Só chiado', 7], ['chuva', 'Chuva, sem ninguém falar', 14]];
const barras = (m) => { let s = [...m.id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); return Array.from({ length: 30 }, () => { s = s * 1103515245 + 12345 | 0; return 18 + Math.abs(s >> 8) % 82; }); };
let soando = null;
function audio(m) {
  const url = m.midia ? capaDe(m.midia) : m.som, dur = m.seg || 9; let a = null, r = 0, t0 = 0;
  const b = h('span.ondas', null, barras(m).map((x) => h('i', { style: `height:${x}%` }))), tempo = h('small', null, mmss(dur)), bt = h('button.tocar', { 'aria-label': 'Ouvir a mensagem de voz' }, ic('play', 22, 1));
  const fim = () => { cancelAnimationFrame(r); if (a) a.pause(); a = null; soando = null; bt.replaceChildren(ic('play', 22, 1)); [...b.children].forEach((i) => i.classList.remove('foi')); tempo.textContent = mmss(dur); };
  const anda = () => { const s = (performance.now() - t0) / 1000; if (s >= dur || !b.isConnected) { fim(); return; } [...b.children].forEach((i, n) => i.classList.toggle('foi', n / 30 < s / dur)); tempo.textContent = mmss(s); r = requestAnimationFrame(anda); };
  bt.onclick = () => { if (a || soando === fim) { fim(); return; } if (soando) soando(); soando = fim; a = ambiente(url, .9); t0 = performance.now(); bt.replaceChildren(ic('pausa', 22)); anda(); };
  return h('div.audio', null, bt, b, tempo);
}
function midia(m, abre) {
  if (!tem(m.midia)) return h('span.fotom.vindo', { role: 'img', 'aria-label': 'A foto ainda está chegando' }, ic('foto', 34));
  const v = tipoDe(m.midia) === 'video'; if (!v) return h('button.fotom', { 'aria-label': 'Abrir a foto', onclick: () => abre(m.midia) }, h('img', { src: capaDe(m.midia), alt: 'Foto enviada' }));
  return h('button.fotom.v', { 'aria-label': 'Abrir o vídeo', onclick: () => abre(m.midia) }, h('video', { src: capaDe(m.midia), muted: true, preload: 'metadata' }), h('span.pl', null, ic('play', 26, 1)));
}
// segurar por um segundo para confirmar a ordem
function segurar(m, feito) {
  const bt = h('button.segura', null, h('i'), h('span', null, 'Segure para confirmar')); let t = 0;
  const solta = () => { clearTimeout(t); bt.classList.remove('apertou'); }, aperta = () => { if (bt.classList.contains('apertou')) return; bt.classList.add('apertou'); t = setTimeout(() => feito(m), 1100); };
  bt.onpointerdown = (e) => { e.preventDefault(); aperta(); }; bt.onpointerup = bt.onpointerleave = bt.onpointercancel = bt.onkeyup = bt.onblur = solta; bt.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aperta(); } }; bt.oncontextmenu = (e) => e.preventDefault(); return bt;
}
const lugar = (m) => h('div.lugar', null, h('div.mapa', null, ic('pino', 30, 1)), h('b', null, m.txt), h('small', null, 'Localização enviada'));
export function visto(th, m) { // 0 esperando, 1 enviada, 2 chegou, 3 lida
  if (m.pend) return 0; if (ehAg(m.de)) return th === GRUPO ? 2 : m.vis.m ? 3 : 2;
  const a = agsDe(th).filter((x) => x !== m.de); return a.every((x) => m.vis[x]) ? 3 : a.some((x) => !(m.preso || []).includes(x)) ? 2 : 1;
}
const marcas = (n) => { const e = h('span.marcas.m' + n, { title: ['Sem sinal, esperando', 'Enviada, ainda não chegou', 'Chegou', 'Lida'][n] }); e.innerHTML = n === 0 ? '<svg viewBox="0 0 16 12" width="15"><circle cx="8" cy="6" r="4.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 3.500V6l1.5 1" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>' : `<svg viewBox="0 0 18 12" width="17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 6.500l3 3 6-7"/>${n > 1 ? '<path d="M8.5 9l.5.5 6-7"/>' : ''}</svg>`; return e; };
// eu: de que lado estou olhando ('m' é o mestre, que fala pelos NPCs)
export function balao(th, m, eu, abre, confirma, apaga) {
  const meu = eu === 'm' ? !ehAg(m.de) : m.de === eu, grupo = th === GRUPO, foi = m.sumiu && (eu === 'm' ? Object.keys(m.sumiu).length : m.sumiu[eu]);
  if (m.tipo === 'sis') return h('div.bl.sis', null, h('span', null, m.txt));
  if (m.tipo === 'lig') return h('div.bl.sis', null, h('span', null, ic('fone', 15), ' ' + m.txt));
  const some = foi && eu !== 'm', p = some ? [h('p.apagada', null, 'Mensagem apagada')] : [m.tipo === 'img' && midia(m, abre), m.tipo === 'audio' && (tem(m.midia) ? audio(m) : h('p.apagada', null, 'A mensagem de voz está chegando…')), m.tipo === 'local' && lugar(m), m.tipo === 'txt' && m.midia && midia(m, abre), m.txt && m.tipo !== 'local' && h('p.t', null, m.txt), m.tipo !== 'local' && m.lugar && h('p.lug', null, ic('pino', 18), h('span', null, m.lugar)), m.conf ? h('p.confi', null, ic('certo', 17), 'Confirmada às ' + hora(m.conf)) : m.pedeConf && (confirma ? segurar(m, confirma) : h('p.confi.falta', null, 'Esperando confirmação'))];
  return h('div.bl' + (meu ? '.meu' : '') + (m.tipo === 'img' && !some ? '.tem-foto' : '') + (m.de === 'ordem' ? '.da-ordem' : ''), null, apaga && meu && h('button.apaga', { 'aria-label': 'Apagar esta mensagem', title: 'Apagar para todos', onclick: () => apaga(m) }, ic('lixo', 18)), h('div.b', null, grupo && !meu && h('b.quem', { style: `color:${cor(m.de)}` }, primeiro(quem(m.de).nome)), ...p, h('span.pe', null, m.some && !some && eu === 'm' && h('i', null, foi ? 'sumiu da tela · ' : 'some ao ler · '), hora(m.em), meu && marcas(visto(th, m)))));
}
export const cor = (x) => ['#7cc4a0', '#e0a16b', '#8fb4e8', '#d98fb0', '#c9c06a', '#a99be0'][[...x].reduce((a, c) => a + c.charCodeAt(0), 0) % 6];
export const assina = (th, eu) => (m) => [m.id, (eu === 'm' ? !ehAg(m.de) : m.de === eu) && visto(th, m), JSON.stringify(m.sumiu || 0), m.conf, tem(m.midia), quem(m.de).nome].join();
export const balaoDigita = (txt) => h('div.bl.dig', { role: 'status', 'aria-label': txt }, h('div.b', null, h('i'), h('i'), h('i')));
// colar ou soltar uma foto em cima da conversa manda a foto
export function recebeFotos(onde, manda, erro) {
  const vai = async (l) => { const f = [...l].find((x) => /^(image|video)\//.test(x.type)); if (!f) return false; try { manda({ tipo: 'img', midia: await subir(f) }); } catch (e) { erro(e.message); } return true; };
  onde.addEventListener('paste', (e) => { if (e.clipboardData && [...e.clipboardData.files].length) { e.preventDefault(); vai(e.clipboardData.files); } });
  onde.addEventListener('dragover', (e) => { e.preventDefault(); onde.classList.add('solta'); }); onde.addEventListener('dragleave', (e) => { if (!onde.contains(e.relatedTarget)) onde.classList.remove('solta'); });
  onde.addEventListener('drop', (e) => { e.preventDefault(); onde.classList.remove('solta'); if (e.dataTransfer && e.dataTransfer.files.length) vai(e.dataTransfer.files); });
}
// foto ou vídeo na tela inteira
export function abreMidia(pai, m) {
  const v = tipoDe(m) === 'video', antes = document.activeElement, sai = () => { x.animate([{ opacity: 1 }, { opacity: 0 }], 160).onfinish = () => x.remove(); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); }, x = h('div.cheia', { onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); sai(); } } }, v ? h('video', { src: capaDe(m), controls: true, autoplay: true, playsInline: true, volume: (P.saida() || {}).surdo ? 0 : (P.saida() || {}).geral ?? 1 }) : h('img', { src: capaDe(m), alt: 'Foto aberta' }), h('button.x', { 'aria-label': 'Fechar', onclick: () => sai() }, ic('fecha', 26)));
  pai.append(x); x.animate([{ opacity: 0, transform: calmo() ? 'none' : 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.2,.9,.3,1)' }); x.querySelector('.x').focus({ preventScroll: true });
}
// grava uma mensagem de voz por cima do campo de escrever. Fechar o aparelho no meio joga a gravação fora
export async function gravaVoz(onde, manda, erro) {
  if (P.gravando) return; P.gravando = { cancela() { P.gravando = null; } }; const vez = P.gravando; let g; ambiente(null);
  try { g = await P.gravar(); } catch (e) { P.gravando = null; erro(e.name === 'NotAllowedError' ? 'O navegador não deixou usar o microfone.' : 'Não achei um microfone para gravar.'); return; }
  if (P.gravando !== vez) { g.cancela(); return; }
  const t0 = performance.now(), tempo = h('b', { role: 'timer' }, '0:00'), fim = () => { clearInterval(rel); P.gravando = null; bar.remove(); };
  const cancela = () => { fim(); g.cancela(); }, envia = async () => { fim(); const x = await g.parar(); if (x.seg < .6) { erro('Muito curta. Grave por pelo menos um segundo.'); return; } try { manda({ tipo: 'audio', midia: await subir(x.blob), seg: Math.max(1, Math.round(x.seg)) }); } catch (e) { erro(e.message); } };
  const bar = h('div.grava', { onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); cancela(); } } }, h('button.v', { 'aria-label': 'Jogar fora', onclick: cancela }, ic('lixo', 22)), h('span.pulsa'), tempo, h('span.gt', null, 'Gravando'), h('button.env', { 'aria-label': 'Enviar a gravação', onclick: envia }, ic('envia', 22, 1)));
  const rel = setInterval(() => { const s = (performance.now() - t0) / 1000; tempo.textContent = mmss(s); if (!bar.isConnected) cancela(); else if (s >= 120) envia(); }, 250); P.gravando = { cancela }; onde.append(bar); bar.querySelector('.env').focus({ preventScroll: true });
}
