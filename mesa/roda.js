// O painel de ações da luta: quem está na vez no topo, as categorias em uma fileira e um cartão para cada coisa que dá para fazer.
// Aqui só se desenha. Quem decide o que aparece e o que cada cartão faz é modos.js.
const ICO = {
  alvo: '<path d="M12 4v4M12 16v4M4 12h4M16 12h4M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z"/>', bala: '<path d="M8 21V10c0-4 2-6 4-8 2 2 4 4 4 8v11zM8 17h8"/>', frasco: '<path d="M10 3h4M11 3v5l-4.5 9a3 3 0 0 0 2.7 4h5.6a3 3 0 0 0 2.7-4L13 8V3M8.4 14h7.2"/>',
  corre: '<path d="M13 4.5h.01M6 11l4-3 4 2 1.5 3.5H19M12 10l-2 5 4 2v4M10 15l-2 3H4"/>', olhoM: '<path d="M2 12c4-7 16-7 20 0-4 7-16 7-20 0zM12 8l3 4-3 4-3-4z"/>', sobe: '<path d="M6 15l6-6 6 6"/>', desce: '<path d="M6 9l6 6 6-6"/>',
};
export const ico = (n) => (ICO[n] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>` : '');
const CUSTO = { p: ['Padrão', 'cp'], m: ['Movimento', 'cm'], c: ['Turno inteiro', 'cc'], l: ['Livre', 'cl'], r: ['Reação', 'cl'] };
export const selo = (k) => (CUSTO[k] ? `<em class="${CUSTO[k][1]}">${CUSTO[k][0]}</em>` : k ? `<em>${k}</em>` : '');
// um cartão. q: { a: ação do clique, ic: svg pronto, n, l: [linhas], k: custo, tag, cor, nao: por que não dá, on, sub: [[ação, nome, custo, nao]] }
export function carta(q, T) {
  const corpo = `${q.ic ? `<i class="ci">${q.ic}</i>` : ''}<span><b>${T(q.n)}</b>${(q.l || []).filter(Boolean).map((s) => `<small>${s}</small>`).join('')}${q.nao ? `<small class="nao">${T(q.nao)}</small>` : ''}</span>`, pe = `<u>${q.tag ? `<em class="tg">${T(q.tag)}</em>` : ''}${selo(q.k)}</u>`, cor = q.cor ? ` style="--k:${q.cor}"` : '';
  if (q.sub?.length) return `<div class="ct${q.nao ? ' off' : ''}"${cor}><div class="cc1">${corpo}</div>${pe}<div class="sb1">${q.sub.map(([a, n, c, nao]) => `<button data-a="${T(a)}"${nao ? ` disabled title="${T(nao)}"` : ''}>${T(n)}${c ? `<em>${T(c)}</em>` : ''}</button>`).join('')}</div></div>`;
  return `<button class="ct${q.nao ? ' off' : ''}" data-a="${T(q.a)}"${q.nao ? ' disabled' : ''}${q.on === undefined ? '' : ` aria-pressed="${!!q.on}"`}${cor}><div class="cc1">${corpo}</div>${pe}</button>`; }
export const cartas = (l, vazio, T) => `<div class="cts">${l.map((q) => carta(q, T)).join('') || `<p class="vz">${vazio}</p>`}</div>`;
export const abas = (l, on) => `<nav class="abs" aria-label="O que fazer">${l.map(([k, n, ic, q]) => `<button data-a="aba:${k}" aria-pressed="${on === k}">${ic}<span>${n}</span>${q ? `<em>${q}</em>` : ''}</button>`).join('')}</nav>`;
const barra = (n, v, m, c) => (m > 0 ? `<span class="br" style="--c:${c};--q:${Math.max(0, Math.min(100, 100 * v / m))}%"><b>${v}<i>/${m}</i></b><small>${n}</small></span>` : '');
export const topo = ({ nome, cor, rosto, gastos, pv, pe, san, fora, botoes }) => `<div class="tp" style="--c:${cor}"><i class="rs"><img alt="" src="${rosto.src}" class="${rosto.cl}"></i><div class="qm1"><b>${nome}</b><div class="brs">${barra('PV', pv[0], pv[1], '#e0483f')}${pe ? barra('PE', pe[0], pe[1], '#8a7bff') : ''}${san ? barra('SAN', san[0], san[1], '#58b7c9') : ''}</div></div>${gastos}<div class="fm">${botoes}</div>${fora || ''}</div>`;
// quem dá para atacar, com a distância, a chance e o que ajuda ou atrapalha
export const alvos = (l, T) => `<div class="cts al">${l.map((q) => `<button class="ct alv${q.nao ? ' off' : ''}${q.amigo ? ' amg' : ''}" data-a="alvo:${q.id}" data-alvo="${q.id}"${q.nao ? ' disabled' : ''} style="--k:${q.cor}"><div class="cc1"><i class="rs"><img alt="" src="${T(q.rosto.src)}" class="${q.rosto.cl}"></i><span><b>${T(q.n)}</b><small>${T(q.d)}</small>${q.m?.map((s) => `<small class="${/\+/.test(s) ? 'mais1' : 'menos1'}">${T(s)}</small>`).join('') || ''}${q.nao ? `<small class="nao">${T(q.nao)}</small>` : ''}</span></div>${q.c ? `<strong class="n${q.c[1]}">${T(q.c[0])}</strong>` : ''}</button>`).join('')}</div>`;
