// Recorte automático do personagem: tira o fundo da foto no próprio navegador.
// Usa o modelo ISNet (via @imgly/background-removal, licença AGPL) guardado em vendor/recorte,
// então não depende de nenhum serviço de fora. Na primeira vez baixa ~55 MB do próprio site;
// depois o navegador guarda em cache.

const BASE = new URL('../vendor/recorte/', import.meta.url).href;
let lib = null;
let fila = Promise.resolve();

async function carregar() {
  if (!lib) lib = import('../vendor/recorte/background-removal.mjs');
  return lib;
}

function abrirImagem(src) {
  return new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = src; });
}

// corta as bordas transparentes e limita o tamanho
async function aparar(blob, max) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await abrirImagem(url);
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return '';
    const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1, max / Math.max(w, h));
    const o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(h * k);
    o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
    return o.toDataURL('image/webp', .9);
  } finally { URL.revokeObjectURL(url); }
}

export const Recorte = {
  // devolve uma imagem (data URL webp com transparência) só com o personagem
  recortar(src, progresso) {
    const job = fila.then(async () => {
      const m = await carregar();
      const blob = await (await fetch(src)).blob();
      const out = await m.removeBackground(blob, {
        publicPath: BASE,
        model: 'isnet_quint8',
        device: 'cpu',
        output: { format: 'image/png' },
        progress: (k, atual, total) => { if (progresso && total) progresso(Math.round(atual / total * 100)); },
      });
      return aparar(out, 420);
    });
    fila = job.catch(() => {});
    return job;
  },
};

window.QSMP_RECORTE = Recorte;
