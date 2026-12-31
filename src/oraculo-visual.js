// O que o Oráculo da Gula mostra em cima do alvo, com as peças do círculo dele. A ficha usa no meio da tela, e a mesa, em cima do token (mesa/oraculo-mapa.js).
// Ajudar: o anel gira até travar e o olho se abre. Ferir: as pálpebras com dentes mordem. Na forma pura, garras riscam a ficha antes de o número novo aparecer.
// Depois saem as marcas, uma por mudança: a que ajuda sobe clara, a que atrapalha desce escura
export const TRACOS = {
  testes: '<path d="M12 1.5 21 7v10l-9 5.500L3 17V7z"/><path d="M12 6.500 17 15H7z"/>', ataque: '<path d="M4 3c2 7 4 11 5 18 1-5 2-7 3-8 1 1 2 3 3 8 1-7 3-11 5-18-3 3-5 4-8 4S7 6 4 3z"/>', corpo: '<path d="M12 2 20 6v7c0 5-4 7.500-8 9-4-1.500-8-4-8-9V6z"/><path d="M12 7.500 15.500 12 12 16.500 8.500 12z"/>',
  acoes: '<path d="M13.500 1.500 5 13.500h6L9.500 22.500 19 9.500h-6.500z"/>', regras: '<path d="M1.500 12C5 7 8.500 5 12 5s7 2 10.500 7C19 17 15.500 19 12 19S5 17 1.500 12z"/><path d="M12 7c2 3 2 7 0 10-2-3-2-7 0-10z"/>', quando: '<path d="M6 2h12M6 22h12M7 2c0 6 10 7 10 10S7 16 7 22M17 2c0 6-10 7-10 10s10 4 10 10"/>' };
export const svgDe = (g) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${TRACOS[g] || TRACOS.regras}</svg>`;
export const icone = (g, doc = document) => { const s = doc.createElement('span'); s.className = 'og-ic'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = svgDe(g); return s; };
// sinais: [[família, 1 ajuda | -1 atrapalha | 0 outra coisa, texto]], como monta() devolve. É o que decide o jeito do visual
export const jeitoDe = (sinais) => (sinais.some((s) => s[1] < 0) && !sinais.some((s) => s[1] > 0) ? 'fere' : sinais.every((s) => !s[1]) ? 'muda' : 'ajuda');
export const DURA = 4600;
// o: { sinais, puro, nome }. onde: () => ({ x, y, r }) em pontos da tela, chamado a cada quadro, ou nada para o meio da tela. Devolve o elemento
export function lampejo(doc, o, onde) {
  const d = doc.createElement('div'), sinais = (Array.isArray(o.sinais) ? o.sinais : []).slice(0, 6), j = jeitoDe(sinais); d.className = `gula-lampejo ${j}${o.puro ? ' puro' : ''}${onde ? '' : ' meio'}`; d.setAttribute('aria-hidden', 'true');
  const olho = doc.createElement('div'); olho.className = 'gula-olho'; for (const c of ['anel', 'iris', 'baixo', 'cima']) { const i = doc.createElement('i'); i.className = c; olho.append(i); } d.append(olho);
  if (o.puro) { const g = doc.createElement('div'); g.className = 'garras'; for (let i = 0; i < 4; i++) g.append(doc.createElement('i')); d.append(g); }
  const l = doc.createElement('ul'); sinais.forEach(([g, s, t], i) => { const e = doc.createElement('li'), b = doc.createElement('span'); e.className = s > 0 ? 'sobe' : s < 0 ? 'cai' : 'troca'; e.style.setProperty('--i', i); b.textContent = String(t); e.append(icone(g, doc), b); l.append(e); }); d.append(l);
  const poe = () => { const p = onde && onde(); if (p) { d.style.setProperty('--r', `${Math.round(p.r)}px`); d.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`; } d.style.visibility = onde && !p ? 'hidden' : ''; if (d.isConnected && onde) (doc.defaultView || window).requestAnimationFrame(poe); };
  for (const e of doc.querySelectorAll('.gula-lampejo.meio')) if (!onde) e.remove(); doc.body.append(d); poe(); setTimeout(() => d.remove(), DURA); return d;
}
