// Quando o navegador fica sem espaço, avisa que a última mudança não foi salva e ajuda a liberar.
import { el, botao, faixa } from './janela.js';

const LIMITE = 5 * 1024 * 1024; // o que os navegadores dão a cada site, em caracteres
const lerJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
let ultimo = 0;

function usado() { let n = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); n += k.length + (localStorage.getItem(k) || '').length; } return n; }

const FOTO = /"data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+"/g;
async function menor(url) {
  const img = new Image(); img.src = url; await img.decode();
  const c = el('canvas', { width: img.naturalWidth, height: img.naturalHeight });
  c.getContext('2d').drawImage(img, 0, 0);
  const n = c.toDataURL('image/webp', 0.8);
  return n.startsWith('data:image/webp') && n.length < url.length * 0.85 ? n : url;
}
// refaz as fotos em WebP e tira o que sobrou de campanhas que já foram apagadas
async function liberar() {
  const antes = usado(), codigos = new Set(), chaves = Object.keys(localStorage);
  chaves.filter((k) => k.startsWith('qsmp.campanhas.')).forEach((k) => (lerJson(k) || []).forEach((c) => { if (c && c.codigo) codigos.add(c.codigo); }));
  chaves.forEach((k) => { const m = /^qsmp\.mesa\.(?:eu\.|visto\.)?(QSMP-[A-Z0-9]{4})(?:\.|$)/.exec(k); if (m && !codigos.has(m[1])) localStorage.removeItem(k); });
  for (const k of chaves.filter((x) => /^qsmp\.(campanhas\.|personagens\.|contas$)/.test(x))) {
    const lido = localStorage.getItem(k) || '', trocas = new Map();
    for (const u of new Set(lido.match(FOTO) || [])) { try { trocas.set(u, '"' + await menor(u.slice(1, -1)) + '"'); } catch (e) { /* foto ruim: fica como está */ } }
    // se a pessoa mudou algo enquanto as fotos eram refeitas, vale o que está guardado agora
    const agora = localStorage.getItem(k) || '', novo = agora.replace(FOTO, (u) => trocas.get(u) || u);
    if (novo.length < agora.length) localStorage.setItem(k, novo);
  }
  return antes - usado();
}
const mb = (n) => (n / 1048576).toFixed(1).replace('.', ',') + ' MB';

export const Espaco = {
  app: null,
  usado, liberar, mb, LIMITE,
  // chamado por quem tentou salvar e não conseguiu
  cheio() {
    const f0 = document.getElementById('qsmp-cheio');
    if (f0 || Date.now() - ultimo < 4000) return;
    ultimo = Date.now();
    const f = faixa('qsmp-cheio', 'O espaço do site neste navegador acabou. A última mudança não foi salva.', [
      botao('Liberar espaço', async (e) => {
        const b = e.currentTarget; b.disabled = true; b.textContent = 'Liberando…';
        let n = 0; try { n = await liberar(); } catch (er) { console.error(er); }
        if (Espaco.app && Espaco.app.relerGuardado) Espaco.app.relerGuardado();
        f.firstChild.textContent = n > 20000 ? 'Liberei ' + mb(n) + '. Refaça a última mudança.' : 'Não deu para liberar quase nada. Baixe um backup no seu perfil e apague personagens ou campanhas que não usa mais.';
        b.remove();
      }, true),
      botao('Fechar', () => { f.remove(); ultimo = Date.now() + 20000; }),
    ], 'alert');
  },
};
window.QSMP_ESPACO = Espaco;
