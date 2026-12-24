// Monta o tablet, se quem abriu é o mestre, ou o celular, se é jogador.
import { P, S } from './dados.js'; import { h, ic } from './base.js'; import { Celular } from './celular.js'; import { Tablet } from './tablet.js';
document.documentElement.classList.add(S.mestre ? 'mestre' : 'jogador');
const palco = h('div', { id: 'palco' }); document.body.append(palco);
if (S.mestre) Tablet(palco); else { const c = Celular(palco); c.el.append(h('button.larga-cel', { 'aria-label': 'Guardar o celular', title: 'Guardar o celular (Esc)', onclick: () => P.fechar() }, ic('fecha', 22))); }
palco.addEventListener('pointerdown', (e) => { if (e.target === palco && P.aberto()) P.fechar(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) P.fechar(); });
// a tecla de falar na sessão continua valendo com o aparelho aberto
for (const t of ['keydown', 'keyup']) addEventListener(t, (e) => { if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.repeat && (t === 'keyup' || !e.target.matches?.('input,select,textarea'))) P.tecla(t); });
requestAnimationFrame(() => requestAnimationFrame(() => P.pronto()));
