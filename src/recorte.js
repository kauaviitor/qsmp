// Recorte automático do personagem: tira o fundo da foto no próprio navegador.
// Usa o modelo ISNet (via @imgly/background-removal, licença AGPL) guardado em vendor/recorte,
// então não depende de nenhum serviço de fora. Na primeira vez baixa ~95 MB do próprio site;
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

// limpa a máscara: borda firme (sem o personagem ficar meio transparente e escuro)
// e tira os pontinhos soltos que o modelo deixa no fundo
function limpar(g, w, h) {
  const im = g.getImageData(0, 0, w, h), d = im.data, n = w * h;
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) { const v = d[i * 4 + 3] / 255; a[i] = Math.max(0, Math.min(1, (v - 0.28) / 0.42)); }
  fundoLiso(d, a, w, h);
  // pedaços ligados: fica o maior e os que forem grandes (um braço, uma arma)
  const lab = new Int32Array(n), tam = [0], pilha = new Int32Array(n);
  let nl = 0;
  for (let i = 0; i < n; i++) {
    if (lab[i] || a[i] < 0.5) continue;
    nl++; let topo = 0, cont = 0; pilha[topo++] = i; lab[i] = nl;
    while (topo) {
      const j = pilha[--topo]; cont++;
      const x = j % w, y = (j - x) / w;
      if (x > 0 && !lab[j - 1] && a[j - 1] >= 0.5) { lab[j - 1] = nl; pilha[topo++] = j - 1; }
      if (x < w - 1 && !lab[j + 1] && a[j + 1] >= 0.5) { lab[j + 1] = nl; pilha[topo++] = j + 1; }
      if (y > 0 && !lab[j - w] && a[j - w] >= 0.5) { lab[j - w] = nl; pilha[topo++] = j - w; }
      if (y < h - 1 && !lab[j + w] && a[j + w] >= 0.5) { lab[j + w] = nl; pilha[topo++] = j + w; }
    }
    tam.push(cont);
  }
  const maior = Math.max(0, ...tam.slice(1));
  const fica = tam.map((c, k) => k > 0 && c >= maior * 0.12);
  // a borda macia (alpha < 0.5) só fica se estiver encostada num pedaço que ficou
  for (let i = 0; i < n; i++) {
    let v = a[i];
    if (lab[i]) { if (!fica[lab[i]]) v = 0; }
    else if (v > 0) {
      const x = i % w; let perto = false;
      for (const j of [i - 1, i + 1, i - w, i + w, i - w - 1, i - w + 1, i + w - 1, i + w + 1]) {
        if (j >= 0 && j < n && Math.abs((j % w) - x) <= 1 && lab[j] && fica[lab[j]]) { perto = true; break; }
      }
      if (!perto) v = 0;
    }
    d[i * 4 + 3] = Math.round(v * 255);
  }
  g.putImageData(im, 0, 0);
}

// desenhos com fundo de uma cor só (muito comum em arte de personagem): tudo que é
// dessa cor e encosta na borda é fundo, inclusive os buracos entre mechas de cabelo
function fundoLiso(d, a, w, h) {
  const n = w * h, borda = [];
  for (let x = 0; x < w; x++) borda.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) borda.push(y * w, y * w + w - 1);
  const cor = (i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]];
  const rs = [], gs = [], bs = [];
  borda.forEach((i) => { const c = cor(i); rs.push(c[0]); gs.push(c[1]); bs.push(c[2]); });
  const med = (v) => v.slice().sort((x, y) => x - y)[v.length >> 1];
  const F = [med(rs), med(gs), med(bs)];
  const dist = (i) => { const r = d[i * 4] - F[0], g = d[i * 4 + 1] - F[1], b = d[i * 4 + 2] - F[2]; return Math.sqrt(r * r + g * g + b * b); };
  const TOL = 42;
  // só vale se a borda for quase toda dessa cor
  const iguais = borda.filter((i) => dist(i) < TOL).length;
  if (iguais < borda.length * 0.7) return;
  const visto = new Uint8Array(n), pilha = new Int32Array(n); let topo = 0;
  borda.forEach((i) => { if (!visto[i] && dist(i) < TOL) { visto[i] = 1; pilha[topo++] = i; } });
  while (topo) {
    const j = pilha[--topo], x = j % w;
    const dj = dist(j);
    a[j] = Math.min(a[j], dj < TOL * 0.6 ? 0 : (dj - TOL * 0.6) / (TOL * 0.4));
    const viz = [x > 0 ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w];
    for (const k of viz) if (k >= 0 && k < n && !visto[k] && dist(k) < TOL) { visto[k] = 1; pilha[topo++] = k; }
  }
}

// o recorte inteiro, no tamanho da foto (limitado), já limpo: é a base do editor
async function cheio(blob, max) {
  const url = URL.createObjectURL(blob);
  try {
    const img = await abrirImagem(url);
    const k = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
    limpar(g, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

// corta as bordas transparentes e limita o tamanho
function apararCanvas(c, max) {
    const g = c.getContext('2d', { willReadFrequently: true });
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (d[(y * c.width + x) * 4 + 3] > 24) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 < 0) return '';
    const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1, max / Math.max(w, h));
    const o = document.createElement('canvas'); o.width = Math.round(w * k); o.height = Math.round(h * k);
    o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
    return o.toDataURL('image/webp', .92);
}

export const Recorte = {
  // devolve { png: data URL webp só com o personagem, cheio: canvas do recorte no tamanho da foto }
  recortar(src, progresso) {
    const job = fila.then(async () => {
      const m = await carregar();
      const blob = await (await fetch(src)).blob();
      const out = await m.removeBackground(blob, {
        publicPath: BASE,
        model: 'isnet_fp16',
        device: 'cpu',
        output: { format: 'image/png' },
        progress: (k, atual, total) => { if (progresso && total) progresso(Math.round(atual / total * 100)); },
      });
      const c = await cheio(out, 1400);
      return { png: apararCanvas(c, 520), cheio: c };
    });
    fila = job.catch(() => {});
    return job;
  },
  // corta e reduz um recorte editado (canvas) para guardar
  aparar(canvas) { return apararCanvas(canvas, 520); },
};

window.QSMP_RECORTE = Recorte;
