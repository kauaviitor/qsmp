// Guia de regras: abre por cima de qualquer tela do site. O guia em si fica na pasta guia/ e só carrega quando alguém abre.
let quadro = null, antes = null;
const fechar = () => {
  if (!quadro) return; const q = quadro; quadro = null; G.ponte = null; q.style.opacity = 0; q.style.pointerEvents = 'none'; setTimeout(() => q.remove(), 220);
  try { if (antes && antes.isConnected) antes.focus(); else window.focus(); } catch (e) {} antes = null;
};
const G = {
  ponte: null, fechar,
  // aba: 'combate', 'rituais' ou 'consulta'. Sem nada, volta para a última
  abrir(aba) {
    if (quadro) return; antes = document.activeElement; const q = quadro = document.createElement('iframe'); q.id = 'guia-quadro'; q.title = 'Guia de regras';
    q.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:88;background:#0A0A0A;opacity:0;transition:opacity .2s ease';
    G.ponte = { fechar, tecla: (t) => window.dispatchEvent(new KeyboardEvent(t, { key: 'v' })), pronto: () => { if (quadro !== q) return; q.style.opacity = 1; try { q.contentWindow.focus(); } catch (e) {} } };
    q.src = new URL('../guia/index.html', import.meta.url).href + (aba ? '#' + aba : ''); document.body.appendChild(q);
  },
};
window.QSMP_GUIA = G;
