// Peças pequenas usadas nas duas telas: criar elemento, atualizar lista sem redesenhar, ícones e foto de perfil.
import { capaDe, quem } from './dados.js';
export function h(sel, props, ...filhos) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  if (tag === 'button') e.type = 'button';
  for (const [k, v] of Object.entries(props || {})) { if (v == null || (v === false && k !== 'aria-pressed')) continue; if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && !/^(list|form|role)$/.test(k)) e[k] = v; else e.setAttribute(k, v); }
  e.append(...filhos.flat(9).filter((x) => x != null && x !== false)); return e;
}
// deixa a lista igual aos dados mexendo só no que mudou, para as animações e o que está sendo digitado continuarem
export function lista(pai, itens, chave, assina, faz) {
  const tem = new Map([...pai.children].map((c) => [c.dataset.k, c])), cheia = pai.dataset.cheia; let i = 0;
  for (const x of itens) {
    const k = String(chave(x)), a = String(assina(x)); let e = tem.get(k);
    if (!e || e.dataset.a !== a) { const n = faz(x); n.dataset.k = k; n.dataset.a = a; if (!e && cheia) n.classList.add('novo'); if (e) e.replaceWith(n); e = n; }
    tem.delete(k); if (pai.children[i] !== e) pai.insertBefore(e, pai.children[i] || null); i++;
  }
  tem.forEach((e) => e.remove()); pai.dataset.cheia = 1;
}
const I = {
  volta: 'M15 5l-7 7 7 7', fone: 'M6 3h3l2 5-2.5 1.8a12 12 0 0 0 5.7 5.700L16 13l5 2v3a3 3 0 0 1-3.3 3A16.5 16.5 0 0 1 3 6.3 3 3 0 0 1 6 3z', mais: 'M12 5v14M5 12h14', envia: 'M4 12l16-8-6 17-3-7z', fecha: 'M6 6l12 12M18 6L6 18', camera: 'M4 8h4l1.5-2.500h5L16 8h4v11H4zM12 16.500a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.600z', busca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  coracao: 'M12 20.500C5 15.5 3 12 3 8.800A4.8 4.8 0 0 1 12 6.500a4.8 4.8 0 0 1 9 2.300c0 3.2-2 6.7-9 11.700z', fala: 'M12 4a8 8 0 1 1-3.8 15L4 20l1-4A8 8 0 0 1 12 4z', casa: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', lixo: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', play: 'M8 5l11 7-11 7z', pausa: 'M8 5v14M16 5v14', pino: 'M12 21s7-6.5 7-11.500a7 7 0 0 0-14 0C5 14.5 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', mic: 'M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M12 17v4', foto: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4', relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3.5 2', reticencias: 'M6 12h.01M12 12h.01M18 12h.01',
  mensagens: 'M4 5h16v11H10l-5 4v-4H4z', publicar: 'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5', aparelho: 'M7 3h10v18H7zM11 18h2', cena: 'M4 9h16v11H4zM4 9l2-5 15 1.5-1 3.500M9 4.500L8 9M14 5L13 9', som: 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11', mudo: 'M4 9v6h4l5 4V5L8 9zM17 10l4 4M21 10l-4 4', raio: 'M13 3L5 14h6l-1 7 8-11h-6z', grupo: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20a6.5 6.5 0 0 1 13 0M16 4.500a3.5 3.5 0 0 1 0 6.500M18 14.500a6.5 6.5 0 0 1 3.5 5.5', certo: 'M5 12.500l4.5 4.500L19 7', guarda: 'M6 4h12v17l-6-4.500L6 21z', bateria: 'M3 8h15v8H3zM21 11v2', sinal: 'M5 19v-4M10 19v-8M15 19V7M20 19V4', trinca: 'M13 3l-3 6 4 3-5 9M10 9L5 7M14 12l5 1', refaz: 'M5 8a8 8 0 1 1-1 6M5 3v5h5', abaixo: 'M6 9l6 6 6-6', lado: 'M4 5h16v14H4zM14 5v14', cheia: 'M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5', ajustes: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', seta: 'M5 12h14M13 6l6 6-6 6',
  gostei: 'M7 11v9H4v-9zM7 11l4-7.500a2.200 2.200 0 0 1 3 2.700L13 10h5.500a2 2 0 0 1 2 2.400l-1.300 6A2 2 0 0 1 17.200 20H7', naogostei: 'M7 13V4H4v9zM7 13l4 7.500a2.200 2.200 0 0 0 3-2.700L13 14h5.500a2 2 0 0 0 2-2.400l-1.300-6A2 2 0 0 0 17.200 4H7', repost: 'M4 11V9a3 3 0 0 1 3-3h11M15 3l3 3-3 3M20 13v2a3 3 0 0 1-3 3H6M9 21l-3-3 3-3', reels: 'M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zM4 9h16M9 4l3 5M14 4l3 5M10 12.500l4.500 2.500-4.500 2.500z',
  responde: 'M10 6L4 12l6 6M4 12h9a7 7 0 0 1 7 7', sorriso: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.500a4.5 4.5 0 0 0 7 0M9 9.500h.01M15 9.500h.01', copia: 'M9 9h11v11H9zM5 15H4V4h11v1', lanterna: 'M8 3h8v4l-2 4v10h-4V11L8 7zM8 7h8M12 14v2', sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400', lua: 'M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z', cadeado: 'M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 7 0V11', aberto: 'M6 11h12v9H6zM8.500 11V7.500a3.500 3.500 0 0 1 6.800-1.200', pincel: 'M14 4l6 6-8.500 8.500a3 3 0 0 1-2 .9L5 20l.6-4.500a3 3 0 0 1 .9-2zM12 6l6 6', info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01', direita: 'M9 6l6 6-6 6', status: 'M12 3a9 9 0 0 1 8.500 6M21 13a9 9 0 0 1-6 7.500M10.500 21A9 9 0 0 1 3 13M3.500 9A9 9 0 0 1 8 4M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', sai: 'M7 17L17 7M9 7h8v8', entra: 'M17 7L7 17M15 17H7V9', letra: 'M4 18L9 6l5 12M5.700 14h6.600M15 18l3-7 3 7M16 16h4', sino: 'M6 17V11a6 6 0 0 1 12 0v6l1.500 1.500h-15zM10 20.500h4', vibra: 'M8 4h8v16H8zM4.500 8v8M19.500 8v8', blocos: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', loja: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
};
export const ic = (n, t = 24, cheio) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: t, height: t, fill: cheio ? 'currentColor' : 'none', stroke: 'currentColor', 'stroke-width': n === 'reticencias' ? 3 : 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', I[n]); s.append(p); return s; };
export function avatar(x, t = 44) {
  if (x === 'grupo') return h('span.av.nd', { style: `--t:${t}px` }, ic('grupo', t * .52));
  const q = typeof x === 'string' ? quem(x) : x, f = /^av:/.test(q.foto || '') ? arte(+q.foto.slice(3)) : capaDe(q.foto);
  if (q.tipo === 'ordem') return h('span.av.ord', { style: `--t:${t}px` }, selo(t * .7));
  if (f) return h('span.av', { style: `--t:${t}px;background-image:url("${f}")` });
  if (q.tipo === 'desc') return h('span.av.nd.desc', { style: `--t:${t}px` }, '?');
  return h('span.av.nd', { style: `--t:${t}px` }, (q.nome || '?')[0]);
}
// o selo da Ordem: um olho com uma fechadura no lugar da pupila, feito de traços para poder se desenhar
export function selo(t) {
  const s = document.createElement('span'); s.className = 'selo'; s.style.width = s.style.height = t + 'px';
  s.innerHTML = '<svg viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path pathLength="1" d="M50 5L74 50L50 95L26 50z"/><path pathLength="1" d="M8 50Q50 14 92 50Q50 86 8 50z"/><path pathLength="1" d="M50 41a7 7 0 0 1 4 12.5l3 11.5H43l3-11.5A7 7 0 0 1 50 41z"/><circle pathLength="1" cx="50" cy="50" r="38"/></svg>'; return s;
}
// tempo de áudio: 0:07, 1:32
export const mmss = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s) % 60).padStart(2, '0');
export const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// embaralha as letras até formarem o texto
export function decifra(e, txt, ms = 1400, sinais = 'ΛΞΨΩ†‡◊#%&/\\|<>01') {
  if (calmo()) { e.textContent = txt; return Promise.resolve(); }
  const t0 = performance.now(); return new Promise((ok) => { const f = (t) => { const k = Math.max(0, (t - t0) / ms), n = Math.floor(k * txt.length); if (k >= 1 || !e.isConnected) { e.textContent = txt; ok(); return; } let s = txt.slice(0, n); for (let i = n; i < Math.min(txt.length, n + 9); i++) s += /\s/.test(txt[i]) ? txt[i] : sinais[Math.floor(Math.random() * sinais.length)]; e.textContent = s; requestAnimationFrame(f); }; requestAnimationFrame(f); });
}
// a ilha no topo do aparelho mostra o que está acontecendo (áudio tocando, gravação, ligação). No tablet não há ilha
export const Ilha = { poe() {}, tira() {} };
// segurar o dedo, ou o botão direito do mouse
export function segura(e, f, ms = 420) {
  let t = 0, x = 0, y = 0; const para = () => { clearTimeout(t); t = 0; };
  e.addEventListener('pointerdown', (v) => { if (v.button) return; x = v.clientX; y = v.clientY; para(); t = setTimeout(() => { t = 0; e.dataset.segurou = 1; setTimeout(() => delete e.dataset.segurou, 400); f(v); }, ms); });
  e.addEventListener('pointermove', (v) => { if (t && Math.hypot(v.clientX - x, v.clientY - y) > 8) para(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) e.addEventListener(k, para);
  e.addEventListener('contextmenu', (v) => { v.preventDefault(); para(); if (!e.dataset.segurou) f(v); }); return e;
}
export const dia = (t) => { const d = new Date(t), h = new Date(), n = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return n <= 0 ? 'Hoje' : n === 1 ? 'Ontem' : n < 7 ? d.toLocaleDateString('pt-BR', { weekday: 'long' }) : d.toLocaleDateString('pt-BR'); };

// foto de perfil inventada: um desenho sorteado pelo número, sempre o mesmo para o mesmo número
const artes = new Map(), PAL = [['#f3b562', '#c8553d', '#2d3047'], ['#8ecae6', '#219ebc', '#fb8500'], ['#cdb4db', '#6d597a', '#ffc8dd'], ['#95d5b2', '#2d6a4f', '#f1faee'], ['#e5989b', '#6d2e46', '#fff1e6'], ['#3d405b', '#81b29a', '#f2cc8f'], ['#22223b', '#9a8c98', '#f2e9e4'], ['#fefae0', '#606c38', '#bc6c25'], ['#111827', '#e5463a', '#f5f5f4'], ['#577590', '#f9c74f', '#f3722c']];
const MOT = [(a, b, c) => `<circle cx="50" cy="56" r="24" fill="${c}"/><path d="M0 66q25-12 50 0t50 0v34H0z" fill="${b}"/><path d="M0 80q25-10 50 0t50 0v20H0z" fill="#0003"/>`, (a, b, c) => `<path d="M26 82V44l-4-22 17 12h22l17-12-4 22v38z" fill="${b}"/><circle cx="41" cy="52" r="5" fill="${c}"/><circle cx="59" cy="52" r="5" fill="${c}"/><path d="M46 63h8l-4 5z" fill="${c}"/>`, (a, b, c) => `<path d="M0 100L34 40l22 34 14-20 30 46z" fill="${b}"/><path d="M34 40l9 14-9 5-8-5z" fill="${c}"/><circle cx="76" cy="26" r="9" fill="${c}"/>`, (a, b, c) => [0, 60, 120, 180, 240, 300].map((g) => `<ellipse cx="50" cy="30" rx="11" ry="20" fill="${b}" transform="rotate(${g} 50 50)"/>`).join('') + `<circle cx="50" cy="50" r="11" fill="${c}"/>`, (a, b, c) => `<path d="M50 38a21 21 0 1 0 .1 0z" fill="${c}"/><path d="M14 100c0-30 16-38 36-38s36 8 36 38z" fill="${b}"/><path d="M28 52c-4-34 48-34 44 0-6-14-12-18-22-18s-18 6-22 18z" fill="${b}"/>`, (a, b, c) => `<rect x="20" y="36" width="60" height="42" rx="8" fill="${b}"/><circle cx="50" cy="57" r="14" fill="${c}"/><circle cx="50" cy="57" r="7" fill="${b}"/><path d="M38 36l5-9h14l5 9z" fill="${b}"/>`, (a, b, c) => `<path d="M62 16a36 36 0 1 0 22 54 30 30 0 0 1-22-54z" fill="${c}"/><circle cx="74" cy="34" r="3" fill="${b}"/><circle cx="84" cy="50" r="2" fill="${b}"/>`, (a, b, c) => `<path d="M50 14c-20 0-32 14-32 31 0 12 6 19 13 23v14h38V68c7-4 13-11 13-23 0-17-12-31-32-31z" fill="${c}"/><circle cx="38" cy="48" r="8" fill="${b}"/><circle cx="62" cy="48" r="8" fill="${b}"/><path d="M42 72v10M50 72v10M58 72v10" stroke="${b}" stroke-width="3"/>`, (a, b, c) => `<path d="M12 62l10-22h44l14 22h8v14H12z" fill="${b}"/><path d="M28 46h16v14H22zM49 46h14l9 14H49z" fill="${c}"/><circle cx="30" cy="77" r="9" fill="#0008"/><circle cx="72" cy="77" r="9" fill="#0008"/>`];
export function arte(n) { if (!artes.has(n)) { const p = PAL[n % PAL.length], g = (n >> 5) % 3, c = [p[g], p[(g + 1) % 3], p[(g + 2) % 3]]; artes.set(n, 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${c[0]}"/>${MOT[Math.floor(n / 10) % MOT.length](...c)}</svg>`)); } return artes.get(n); }

// rola só a lista em que o item está, sem empurrar o aparelho junto
export function mostra(e, meio) { let p = e.parentElement; while (p && !(p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement; if (!p) return; const a = e.getBoundingClientRect(), b = p.getBoundingClientRect(), z = b.height / (p.offsetHeight || 1) || 1, d = meio === 'topo' ? a.top - b.top : meio ? a.top + a.height / 2 - b.top - b.height / 2 : a.bottom > b.bottom ? a.bottom - b.bottom + 8 : a.top < b.top ? a.top - b.top - 8 : 0; if (d) p.scrollBy({ top: d / z, behavior: calmo() || !meio ? 'auto' : 'smooth' }); }
