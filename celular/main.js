// Monta o tablet, se quem abriu é o mestre, ou o celular, se é jogador. No espelho, o celular de um jogador só para olhar.
import { P, S } from './dados.js'; import { h, ic } from './base.js'; import { Celular } from './celular.js'; import { Tablet } from './tablet.js';
document.documentElement.classList.add(S.mestre ? 'mestre' : 'jogador'); if (S.espelho) document.documentElement.classList.add('espelho');
const palco = h('div', { id: 'palco' }); document.body.append(palco);
if (S.mestre) Tablet(palco); else { const c = Celular(palco); window.aparelho = c; if (S.espelho) window.espelho = c; else c.el.append(h('button.larga-cel', { 'aria-label': 'Guardar o celular', title: 'Guardar o celular (Esc)', onclick: () => P.fechar() }, ic('fecha', 22))); }
if (S.espelho) frameElement.dispatchEvent(new CustomEvent('pronto'));
else palco.addEventListener('pointerdown', (e) => { if (e.target !== palco || !P.aberto()) return; if (window.aparelho && aparelho.deitado()) aparelho.deitar(false); else P.fechar(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { if (S.espelho) frameElement.dispatchEvent(new CustomEvent('esc')); else if (!(window.aparelho && aparelho.deitado() && (aparelho.deitar(false), true))) P.fechar(); } });
// a tecla de falar na sessão continua valendo com o aparelho aberto
if (!S.espelho) for (const t of ['keydown', 'keyup']) addEventListener(t, (e) => { if (e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.repeat && (t === 'keyup' || !e.target.matches?.('input,select,textarea'))) P.tecla(t); });
requestAnimationFrame(() => requestAnimationFrame(() => P.pronto()));
