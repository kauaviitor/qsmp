// Peças pequenas usadas nas duas telas: criar elemento, atualizar lista sem redesenhar, ícones e foto de perfil.
import { capaDe, quem } from './dados.js';
export function h(sel, props, ...filhos) {
  const [tag, ...cls] = sel.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  if (tag === 'button') e.type = 'button';
  for (const [k, v] of Object.entries(props || {})) { if (v == null || v === false) continue; if (k === 'style') e.style.cssText = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && !/^(list|form|role)$/.test(k)) e[k] = v; else e.setAttribute(k, v); }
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
};
export const ic = (n, t = 24, cheio) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); for (const [k, v] of Object.entries({ viewBox: '0 0 24 24', width: t, height: t, fill: cheio ? 'currentColor' : 'none', stroke: 'currentColor', 'stroke-width': n === 'reticencias' ? 3 : 1.7, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })) s.setAttribute(k, v); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', I[n]); s.append(p); return s; };
export function avatar(x, t = 44) {
  if (x === 'grupo') return h('span.av.nd', { style: `--t:${t}px` }, ic('grupo', t * .52));
  const q = typeof x === 'string' ? quem(x) : x, f = capaDe(q.foto);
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
