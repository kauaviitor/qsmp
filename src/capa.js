// A arte do Caderno do Mestre: a capa e o papel das páginas. O desenho padrão é nosso e fica em src/capa/.
// A arte do livro oficial não vai no site: o mestre traz do computador dele, num arquivo .qsmp, e ela fica só neste navegador (IndexedDB, mesa/guarda.js).
// O arquivo: 'QART', o tamanho da lista, a lista em JSON e as imagens em seguida (o mesmo formato das artes do bestiário).
import * as G from '../mesa/guarda.js';
const raiz = document.documentElement, PARTES = ['frente', 'esq', 'dir'], nossa = (n) => new URL('./capa/' + n + '.webp', import.meta.url).href;
const NOSSAS = { frente: nossa('capa'), esq: nossa('pagina'), dir: nossa('pagina') };
let urls = [];

function veste(artes) {
  urls.forEach((u) => URL.revokeObjectURL(u)); urls = [];
  for (const p of PARTES) { let u = NOSSAS[p]; if (artes) urls.push(u = URL.createObjectURL(artes[p])); raiz.style.setProperty('--caderno-' + p, `url("${u}")`); new Image().src = u; }
  raiz.classList.toggle('arte-do-livro', !!artes);
}

const estilo = document.createElement('style');
estilo.textContent = `.arte-cad{align-self:flex-start;min-height:32px;padding:0 2px;border:0;background:transparent;color:#5C5A55;font:13px Inter,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;display:inline-flex;align-items:center}.arte-cad:hover{color:#141414}.arte-cad:focus-within{outline:2px solid #141414;outline-offset:2px}
.arte-cad input{position:absolute;width:1px;height:1px;opacity:0}.arte-cad.tira,.arte-do-livro .arte-cad.traz{display:none}.arte-do-livro .arte-cad.tira{display:inline-flex}
@media (max-width:760px){.arte-cad,.arte-do-livro .arte-cad.tira{display:none}}`;
document.head.appendChild(estilo);

async function traz(arq) {
  const b = await arq.arrayBuffer(), n = b.byteLength > 8 ? new DataView(b).getUint32(4, true) : 0, txt = (a, z) => new TextDecoder().decode(b.slice(a, z));
  if (txt(0, 4) !== 'QART' || !n || n > 1e5) throw new Error('formato');
  const artes = {}; let o = 8 + n;
  for (const q of JSON.parse(txt(8, o))) { const p = PARTES.find((k) => q.k === 'capa:' + k); if (!p || !(q.n > 0) || o + q.n > b.byteLength) throw new Error('lista'); artes[p] = new Blob([b.slice(o, o + q.n)], { type: 'image/webp' }); o += q.n; }
  if (PARTES.some((p) => !artes[p])) throw new Error('falta imagem');
  await G.porTodas([['caderno', artes]]); veste(artes);
}

document.addEventListener('change', async (e) => {
  const i = e.target; if (!i.matches?.('.arte-cad input') || !i.files[0]) return;
  const diz = i.parentNode.querySelector('span'); try { await traz(i.files[0]); diz.textContent = 'usar a arte do livro'; } catch (x) { console.error(x); diz.textContent = 'esse arquivo não serviu. Escolher outro'; } i.value = '';
});
document.addEventListener('click', (e) => { if (e.target.closest?.('.arte-cad.tira')) { G.por('caderno', null); veste(null); } });

veste(null);
G.pegar('caderno').then((a) => { if (a && PARTES.every((p) => a[p] instanceof Blob)) veste(a); });
