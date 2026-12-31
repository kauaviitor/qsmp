// O Oráculo da Gula em cima dos tokens, em todas as telas: o que acabou de mudar, o que continua ligado em cada um e quem está no chão pagando o preço da forma pura.
// O desenho de cada mudança está em src/oraculo-visual.js. Aqui fica só onde ele aparece. Quem chama é berserk.js
import * as M from './mesa.js'; import { lampejo as solta, svgDe } from '../src/oraculo-visual.js';
const px = (k, d) => { const p = M.naTela(k), t = M.naTela(k, true); return { p, t, h: Math.max(26, Math.hypot(p.x - t.x, p.y - t.y)), d }; };
// no peito do token, e do tamanho dele
const noPeito = (id) => () => { const k = M.tokens.get(id); if (!k?.g.visible) return null; const { p, t, h } = px(k); return { x: (p.x + t.x) / 2, y: (p.y + t.y) / 2, r: Math.min(130, Math.max(46, h * .62)) }; };
export function lampejo(id, sinais, puro) { if (M.tokens.has(id) && sinais.length) solta(document, { sinais, puro }, noPeito(id)); }
// marcas: [{ tk, n: turnos ou 0, si: [[família, sinal]], q: 1 se espera um momento }]. sono: Map token -> turnos que faltam
const caixas = new Map(); let ligado = false;
export function mostra(marcas, sono) {
  const quer = new Map(); for (const m of marcas) { if (!M.tokens.has(m.tk)) continue; const l = quer.get(m.tk) || quer.set(m.tk, []).get(m.tk); if (l.length < 4) l.push(m); } for (const id of sono.keys()) if (M.tokens.has(id) && !quer.has(id)) quer.set(id, []);
  for (const [id, l] of quer) {
    const n = sono.get(id) || 0, h = (n ? `<div class="gula-sono">Desacordado, ${n > 1 ? `faltam ${n} turnos` : 'falta 1 turno'}<small>Ninguém consegue acordar. Só o mestre</small></div>` : '') + l.map((m) => `<div${m.q ? ' class="espera"' : ''}>${m.si.slice(0, 5).map(([g, s]) => `<span class="og-ic ${s > 0 ? 'sobe' : s < 0 ? 'cai' : 'troca'}">${svgDe(g)}</span>`).join('')}${'<i class="og-olho"></i>'.repeat(Math.min(6, m.n))}</div>`).join('');
    let c = caixas.get(id); if (!c) { c = Object.assign(document.createElement('div'), { className: 'gula-marcas' }); c.setAttribute('aria-hidden', 'true'); document.body.append(c); caixas.set(id, c); } if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
  }
  for (const [id, c] of caixas) if (!quer.has(id)) { c.remove(); caixas.delete(id); } if (caixas.size && !ligado) { ligado = true; requestAnimationFrame(segue); }
}
function segue() {
  if (!caixas.size) { ligado = false; return; } const some = document.body.classList.contains('cine') || document.body.dataset.tela !== 'mapa';
  for (const [id, c] of caixas) { const k = M.tokens.get(id); if (some || !k?.g.visible) { c.style.visibility = 'hidden'; continue; } const { p, t } = px(k), y = Math.min(p.y, t.y); c.style.visibility = ''; c.style.transform = `translate(${((p.x + t.x) / 2).toFixed(1)}px,${(y - 20).toFixed(1)}px) translate(-50%,-100%)`; }
  requestAnimationFrame(segue);
}
