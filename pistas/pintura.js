// Pinta frente e verso de cada pista num canvas, por cima do papel envelhecido.
const imgs = {};
export async function carregar(lista, passo) {
  let n = 0;
  await Promise.all(lista.map((f) => new Promise((ok, erro) => { const i = new Image(); i.onload = () => { imgs[f.split('.')[0]] = i; passo(++n / lista.length); ok(); }; i.onerror = () => erro(new Error(f)); i.src = 'tex/' + f; })));
}
// estilo e imagens que o mestre escolheu para a pista aberta
let E = {}; export const usar = (d) => { E = d || {}; };
export const img = (n) => E.imgs?.[n] || imgs[n]; export const original = (n) => imgs[n];
const PAPEIS = { claro: 'saturate(.3) brightness(1.1)', escuro: 'brightness(.7) saturate(1.2)', cinza: 'saturate(.08) brightness(.88)', azul: 'hue-rotate(165deg) saturate(.55) brightness(.95)', rosa: 'hue-rotate(-32deg) saturate(1.1)', verde: 'hue-rotate(48deg) saturate(.6) brightness(.92)' };
let semente = 1; const sorte = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
export function tela(w, h, base, espelho) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  if (base) { x.save(); if (espelho) { x.translate(w, 0); x.scale(-1, 1); } x.filter = PAPEIS[E.papel] || 'none'; x.drawImage(img(base), 0, 0, w, h); x.filter = 'none'; if (E.gasto !== undefined && /carta|oficio|verso-foto/.test(base)) desgastar(x, w, h, E.gasto); x.restore(); }
  return [c, x];
}
function desgastar(x, w, h, g) { // 0 novo, 35 como veio, 100 quase se desfazendo
  if (g < 35) { x.globalAlpha = (35 - g) / 35 * .62; x.fillStyle = E.papel === 'escuro' ? '#c9b48c' : E.papel === 'cinza' ? '#cfcfcb' : '#f4eedd'; x.fillRect(0, 0, w, h); x.globalAlpha = 1; return; }
  const k = (g - 35) / 65; if (!k) return; const antes = semente; semente = 977; x.save(); x.globalCompositeOperation = 'multiply'; const q = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .3, w / 2, h / 2, Math.hypot(w, h) * .56); q.addColorStop(0, 'rgba(120,78,36,0)'); q.addColorStop(1, `rgba(74,42,16,${.8 * k})`); x.fillStyle = q; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 26 * k; i++) { const a = sorte() * w, b = sorte() * h, r = w * (.03 + sorte() * .13), z = x.createRadialGradient(a, b, r * .2, a, b, r); z.addColorStop(0, `rgba(120,76,34,${.2 * k})`); z.addColorStop(.86, `rgba(110,66,28,${.26 * k})`); z.addColorStop(1, 'rgba(110,66,28,0)'); x.fillStyle = z; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }
  for (let i = 0; i < 520 * k; i++) { x.fillStyle = `rgba(66,38,16,${.2 + sorte() * .4})`; x.beginPath(); x.arc(sorte() * w, sorte() * h, sorte() ** 3 * w * .005 + .6, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 22 * k; i++) { x.strokeStyle = `rgba(255,246,222,${.14 + sorte() * .2})`; x.lineWidth = 1 + sorte() * 2; x.beginPath(); let a = sorte() * w, b = sorte() * h, t = sorte() * 6.3; x.moveTo(a, b); for (let j = 0; j < 7; j++) { t += (sorte() - .5) * .8; a += Math.cos(t) * w * .05; b += Math.sin(t) * w * .05; x.lineTo(a, b); } x.stroke(); } x.restore(); semente = antes;
}
// mancha por cima de tudo, no canto que combina com a pista
export function manchar(x, cx, cy, r) {
  const m = E.mancha; if (!m || m === 'nenhuma') return; const antes = semente; semente = 613; x.save(); x.globalCompositeOperation = 'multiply';
  if (m === 'sangue') sangue(x, cx, cy, r * .8);
  else if (m === 'mao') { x.fillStyle = 'rgba(96,10,8,.62)'; x.translate(cx, cy); x.rotate(-.35); x.beginPath(); x.ellipse(0, r * .35, r * .62, r * .66, 0, 0, 7); x.fill(); [[-.66, -.1, -.75, .5], [-.4, -.72, -.22, .62], [-.08, -.86, -.03, .7], [.24, -.78, .14, .64], [.52, -.52, .34, .5]].forEach(([a, b, t, l]) => { x.save(); x.translate(a * r, b * r); x.rotate(t); x.beginPath(); x.ellipse(0, 0, r * .125, r * l * .56, 0, 0, 7); x.fill(); x.restore(); }); x.globalCompositeOperation = 'destination-out'; x.globalCompositeOperation = 'source-over'; for (let i = 0; i < 60; i++) { x.fillStyle = 'rgba(222,206,170,.16)'; x.fillRect((sorte() - .5) * r * 1.6, (sorte() - .6) * r * 2.2, r * .2 * sorte(), 2); } }
  else if (m === 'cafe') { for (let i = 0; i < 80; i++) { const a = sorte() * 6.3; x.strokeStyle = `rgba(96,58,22,${.05 + sorte() * .09})`; x.lineWidth = r * (.015 + sorte() * .06); x.beginPath(); x.arc(cx + sorte() * 5, cy + sorte() * 5, r * (1 + sorte() * .05), a, a + .5 + sorte() * 1.8); x.stroke(); } }
  else if (m === 'agua') { for (let i = 0; i < 5; i++) { const a = cx + (sorte() - .5) * r * 3, b = cy + (sorte() - .5) * r * 3, q = r * (.6 + sorte()), z = x.createRadialGradient(a, b, q * .3, a, b, q); z.addColorStop(0, 'rgba(120,110,90,.10)'); z.addColorStop(.9, 'rgba(100,80,52,.34)'); z.addColorStop(1, 'rgba(100,80,52,0)'); x.fillStyle = z; x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); } }
  else if (m === 'queimado') { for (const [q, o] of [[1.9, .3], [1.4, .55], [1, .95]]) { const z = x.createRadialGradient(cx, cy, r * q * .3, cx, cy, r * q); z.addColorStop(0, `rgba(14,7,3,${o})`); z.addColorStop(.7, `rgba(40,20,8,${o * .7})`); z.addColorStop(1, 'rgba(60,30,10,0)'); x.fillStyle = z; x.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4); } }
  x.restore(); semente = antes;
}
const MAOS = { apple: "'Homemade Apple',cursive", nada: "'Nothing You Could Do',cursive", caveat: 'Caveat,cursive', aurora: "'La Belle Aurore',cursive", cedro: "'Cedarville Cursive',cursive", riscada: "'Reenie Beanie',cursive", maquina: "'Special Elite',monospace" }, CORPO = { caveat: 1.18, aurora: 1.12, riscada: 1.3, cedro: 1, maquina: .86 };
export const TINTAS = { azul: '#1d2238', preta: '#16141a', vermelha: '#6a1210', marrom: '#3f2413', verde: '#1f3b2a' };
const vestir = (fonte, cor, corpo) => [E.letra && MAOS[E.letra] ? MAOS[E.letra] : fonte, E.tinta && TINTAS[E.tinta] && !/^#[678]/.test(cor) ? TINTAS[E.tinta] : cor, corpo * (CORPO[E.letra] || 1)];
const medir = (x, t, larg, linha, k) => { let n = 0, w = 0, maior = 0; const e = x.measureText(' ').width * 1.12; for (const p of t.split(' ')) { const q = x.measureText(p).width; maior = Math.max(maior, q); if (w && w + q > larg) { n++; w = 0; } w += q + e; } return [(n + 1) * linha * k, maior]; };
// escreve um texto inteiro, diminuindo a letra até caber no espaço
export function bloco(x, texto, px, py, larg, alt, corpo, linha, fonte, cor, torto = 1, entre = .25) {
  const ps = String(texto || '').split('\n'); let k = 1; const [f, , c0] = vestir(fonte, cor, corpo);
  for (; k > .3; k *= .95) { x.font = `${c0 * k}px ${f}`; let h = 0, m = 0; for (const p of ps) { const [a, b] = medir(x, p, larg, linha, k); h += p ? a + linha * k * entre : linha * k * .6; m = Math.max(m, b); } if (h - linha * k * entre <= alt && m <= larg) break; }
  let y = py; for (const p of ps) y = p ? mao(x, p, px, y, larg, corpo * k, linha * k, fonte, cor, torto) + linha * k * entre : y + linha * k * .6; return y;
}
export function linha(x, texto, px, py, larg, corpo, fonte, cor, torto = 1) { const [f, , c] = vestir(fonte, cor, corpo); x.font = `${c}px ${f}`; const w = x.measureText(texto || '').width * 1.08; mao(x, texto || '', px, py, larg * 9, corpo * Math.min(1, larg / (w || 1)), 0, fonte, cor, torto); }
export function maquinaBloco(x, texto, px, py, larg, alt, corpo, linha, entre = .5) {
  const ps = tarjar(texto).split('\n'); let k = 1; for (; k > .35; k *= .95) { x.font = `${corpo * k}px 'Special Elite','Courier New',monospace`; const aw = x.measureText('n').width * 1.02; let h = 0; for (const p of ps) { let n = 1, w = 0; for (const q of p.split(' ')) { if (w && w + q.length * aw > larg) { n++; w = 0; } w += (q.length + 1) * aw; } h += p ? (n + entre) * linha * k : linha * k * .6; } if (h - entre * linha * k <= alt) break; }
  let y = py; for (const p of ps) y = p ? maquina(x, p, px, y, larg, corpo * k, linha * k) + linha * k * entre : y + linha * k * .6; return y;
}
export function maquinaLinha(x, t, px, py, larg, corpo) { t = tarjar(t); x.font = `${corpo}px 'Special Elite','Courier New',monospace`; const w = t.length * x.measureText('n').width * 1.02; maquina(x, t, px, py, 1e5, corpo * Math.min(1, larg / (w || 1)), 0); }
// [texto entre colchetes] vira tarja preta
export const tarjar = (t) => String(t || '').replace(/\[([^\]]*)\]/g, (_, q) => '█'.repeat(Math.max(3, q.length)));
// letra de mão: cada palavra sai um pouco torta e com a tinta mais fraca ou mais forte
function mao(x, texto, px, py, larg, corpo, linha, fonte, cor, torto = 1) {
  [fonte, cor, corpo] = vestir(fonte, cor, corpo);
  x.save(); x.font = `${corpo}px ${fonte}`; x.fillStyle = cor; x.textBaseline = 'alphabetic'; x.globalCompositeOperation = 'multiply';
  let cx = px, cy = py; const esp = x.measureText(' ').width * 1.05; let des = (sorte() - .5) * .012 * torto;
  for (const p of texto.split(' ')) {
    const w = x.measureText(p).width; if (cx + w > px + larg && cx > px) { cx = px + (sorte() - .3) * corpo * .2; cy += linha; des = (sorte() - .5) * .012 * torto; }
    x.save(); x.translate(cx, cy + (cx - px) * des + (sorte() - .5) * corpo * .07 * torto); x.rotate(des + (sorte() - .5) * .022 * torto); x.globalAlpha = .76 + sorte() * .24; x.fillText(p, 0, 0); x.strokeStyle = cor; x.lineJoin = 'round'; x.lineWidth = corpo * (fonte === INV ? .035 : .014); x.strokeText(p, 0, 0); x.restore(); cx += w + esp * (.9 + sorte() * .25);
  }
  x.restore(); return cy + linha;
}
// máquina de escrever: letra por letra, com batida desigual
function maquina(x, texto, px, py, larg, corpo, linha, cor = '#1c1a1c') {
  x.save(); x.font = `${corpo}px 'Special Elite','Courier New',monospace`; x.fillStyle = cor; x.globalCompositeOperation = 'multiply'; const aw = x.measureText('n').width * 1.02; let cx = px, cy = py;
  for (const p of texto.split(' ')) {
    if (cx + p.length * aw > px + larg && cx > px) { cx = px; cy += linha; }
    if (/^█+/.test(p)) { const n = p.match(/█+/)[0].length; x.globalAlpha = .96; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#0d0c0d'; x.beginPath(); x.moveTo(cx - 4, cy - corpo * .82); x.lineTo(cx + n * aw + 3, cy - corpo * .86); x.lineTo(cx + n * aw, cy + corpo * .22); x.lineTo(cx - 2, cy + corpo * .26); x.fill(); x.fillStyle = cor; x.globalCompositeOperation = 'multiply'; cx += n * aw; const r = p.replace(/█+/, ''); for (const l of r) { x.fillText(l, cx, cy); cx += aw; } cx += aw; continue; }
    for (const l of p) { x.globalAlpha = .84 + sorte() * .16; x.fillText(l, cx + (aw - x.measureText(l).width) / 2, cy + (sorte() - .5) * corpo * .06); if (sorte() > .86) x.fillText(l, cx + (aw - x.measureText(l).width) / 2 + .8, cy); cx += aw; } cx += aw;
  }
  x.restore(); return cy + linha;
}
function sinal(x, nome, cx, cy, t, cor, op = .9) {
  const [c, s] = tela(t, t); const i = img(nome), e = t / Math.max(i.width, i.height); s.drawImage(i, (t - i.width * e) / 2, (t - i.height * e) / 2, i.width * e, i.height * e); s.globalCompositeOperation = 'source-in'; s.fillStyle = cor; s.fillRect(0, 0, t, t);
  x.save(); x.globalAlpha = op; x.globalCompositeOperation = 'multiply'; x.translate(cx, cy); x.rotate(-.05); x.drawImage(c, -t / 2, -t / 2); x.restore();
}
function carimbo(x, linhas, cx, cy, rot, cor, corpo) {
  const [c, s] = tela(900, 420); s.translate(450, 210); s.fillStyle = s.strokeStyle = cor; s.font = `${corpo}px 'Special Elite',monospace`; s.textAlign = 'center'; s.textBaseline = 'middle';
  const w = Math.max(...linhas.map((l) => s.measureText(l).width)) + 60, h = linhas.length * corpo * 1.1 + 34; s.lineWidth = 9; s.strokeRect(-w / 2, -h / 2, w, h); s.lineWidth = 3; s.strokeRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24);
  linhas.forEach((l, i) => { s.lineWidth = 2; const y = (i - (linhas.length - 1) / 2) * corpo * 1.1 + 5; s.fillText(l, 0, y); s.strokeText(l, 0, y); });
  s.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { s.globalAlpha = sorte() * .75; const r = sorte() ** 4 * 9 + .6; s.beginPath(); s.arc((sorte() - .5) * 900, (sorte() - .5) * 420, r, 0, 7); s.fill(); }
  x.save(); x.globalCompositeOperation = 'multiply'; x.globalAlpha = .82; x.translate(cx, cy); x.rotate(rot); x.drawImage(c, -450, -210); x.restore();
}
function vincos(x, w, h, ys) { for (const y of ys) { const g = x.createLinearGradient(0, h * y - 9, 0, h * y + 9); g.addColorStop(0, 'rgba(90,60,25,0)'); g.addColorStop(.45, 'rgba(90,60,25,.20)'); g.addColorStop(.5, 'rgba(70,45,18,.42)'); g.addColorStop(.56, 'rgba(255,245,220,.35)'); g.addColorStop(1, 'rgba(255,245,220,0)'); x.fillStyle = g; x.fillRect(0, h * y - 9, w, 18); } }
const TINTA = '#1d2238', AP = "'Homemade Apple',cursive", INV = "'Nothing You Could Do',cursive";
const W = 1400, H = 1980;
export function cartaFrente(v) { semente = 11; const [c, x] = tela(W, H, 'carta'); vincos(x, W, H, [1 / 3, 2 / 3]); linha(x, v('data'), 560, 190, 760, 37, AP, TINTA); const y = bloco(x, v('texto'), 130, 350, 1140, 1290, 42, 89, AP, TINTA); linha(x, v('assina'), 700, Math.min(1840, y + 70), 560, 66, AP, TINTA, 2); manchar(x, 1150, 1690, 130); return c; }
export function cartaVerso(v) { semente = 23; const [c, x] = tela(W, H, 'carta', true); vincos(x, W, H, [1 / 3, 2 / 3]); const s = v('comSinal'); bloco(x, v('verso'), 150, 330, 1090, s ? 330 : 1400, 46, 98, AP, TINTA); if (s) { sinal(x, 'sinal', 700, 1070, 760, '#17151c', .92); linha(x, v('verso2'), 200, 1660, 1050, 52, AP, TINTA, 2); } return c; }
export function fotoFrente(n) {
  const [c, x] = tela(1500, 1050, 'verso-foto'); x.fillStyle = 'rgba(240,234,218,.55)'; x.fillRect(0, 0, 1500, 1050); const m = 66; x.drawImage(img('foto' + n), 0, 10, 1200, 820, m, m, 1500 - 2 * m, 1050 - 2 * m); x.strokeStyle = 'rgba(40,30,20,.35)'; x.lineWidth = 2; x.strokeRect(m, m, 1500 - 2 * m, 1050 - 2 * m);
  x.strokeStyle = 'rgba(245,238,220,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(1360, 1050); x.lineTo(1412, 985); x.lineTo(1500, 930); x.stroke(); x.strokeStyle = 'rgba(60,45,25,.45)'; x.beginPath(); x.moveTo(1364, 1050); x.lineTo(1416, 988); x.lineTo(1500, 934); x.stroke(); manchar(x, 1290, 860, 120); return c;
}
export function fotoVerso(n, v) {
  semente = 31; const [c, x] = tela(1500, 1050, 'verso-foto'); linha(x, v('titulo'), 150, 260, 1150, 92, AP, '#2a2a35'); bloco(x, v('sub'), 155, 385, 1200, 110, 46, 72, AP, '#2a2a35'); if (!v('maldicao')) return c;
  if (n > 0) bloco(x, v('v1'), 330, 590, 1050, 80, 50, 70, INV, '#3a3430', 3); if (n > 1) bloco(x, v('v2'), 190, 770, 1200, 90, 84, 90, INV, '#5a1210', 5);
  if (n > 2) { bloco(x, v('v3'), 240, 930, 1150, 90, 78, 90, INV, '#7a0d0a', 6); x.strokeStyle = 'rgba(70,10,8,.85)'; x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(130 + sorte() * 40, 190 + sorte() * 90); x.quadraticCurveTo(330, 150 + sorte() * 160, 560 + sorte() * 60, 190 + sorte() * 90); x.stroke(); } } return c;
}
export function docFrente(v) {
  semente = 47; const [c, x] = tela(W, H, 'oficio'); maquinaLinha(x, v('orgao'), 130, 180, 800, 34); maquinaLinha(x, v('titulo'), 130, 240, 780, 33); x.fillStyle = 'rgba(25,22,25,.75)'; x.fillRect(130, 330, 740, 4); maquinaBloco(x, v('dados'), 130, 420, 800, 270, 31, 48, .2); maquinaBloco(x, v('texto'), 130, 770, 1140, 830, 34, 54, .55);
  x.fillStyle = '#222'; x.fillRect(130, 1800, 430, 2); maquinaLinha(x, v('cargo'), 130, 1840, 430, 25); linha(x, v('assina'), 170, 1785, 380, 62, INV, '#1c2a5c', 3); if (v('carimbo')) carimbo(x, [v('carimbo')], 960, 1745, -.16, '#a3201a', Math.min(78, 900 / v('carimbo').length)); manchar(x, 1190, 1130, 120); return c;
}
export function docVerso(v) { semente = 59; const [c, x] = tela(W, H, 'oficio', true); bloco(x, v('verso'), 140, 300, 1120, 1450, 62, 104, INV, '#1f2648', 2); return c; }
export function pasta(v) { semente = 71; const [c, x] = tela(1200, 1600, 'pardo'); x.fillStyle = 'rgba(238,230,208,.93)'; x.fillRect(250, 330, 700, 330); x.strokeStyle = 'rgba(120,30,25,.7)'; x.lineWidth = 5; x.strokeRect(268, 348, 664, 294); maquinaBloco(x, v('pasta'), 320, 450, 570, 170, 46, 66, .1); if (v('carimboPasta')) carimbo(x, [v('carimboPasta')], 640, 1130, -.2, '#8c1a15', Math.min(92, 900 / v('carimboPasta').length)); return c; }
export function envelopeFrente(v) {
  semente = 83; const [c, x] = tela(1500, 800, 'carta'); bloco(x, v('endereco'), 560, 430, 850, 330, 60, 100, AP, TINTA, 1, 0);
  x.save(); x.translate(1310, 150); x.rotate(.03); x.fillStyle = '#e9dfc4'; x.fillRect(-88, -106, 176, 212); x.fillStyle = '#c7b893'; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { x.beginPath(); x.arc(-88 + i * 16, 106 * s, 5, 0, 7); x.fill(); x.beginPath(); x.arc(88 * s, -106 + i * 19.2, 5, 0, 7); x.fill(); }
  x.fillStyle = '#54372f'; x.fillRect(-70, -88, 140, 176); x.drawImage(imgs.foto0, 820, 330, 260, 330, -66, -84, 132, 168); x.fillStyle = 'rgba(130,50,35,.45)'; x.fillRect(-66, -84, 132, 168); x.restore();
  x.save(); x.globalCompositeOperation = 'multiply'; x.strokeStyle = 'rgba(30,28,35,.62)'; x.lineWidth = 4; x.translate(1130, 170); x.rotate(-.12); for (const r of [98, 66]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); } for (let i = 0; i < 5; i++) { x.beginPath(); for (let k = 0; k < 230; k += 6) x.lineTo(98 + k, -50 + i * 25 + Math.sin(k * .06) * 7); x.stroke(); }
  x.font = "26px 'Special Elite',monospace"; x.fillStyle = 'rgba(30,28,35,.7)'; x.textAlign = 'center'; String(v('carimboData')).split(/\s*\/\s*/).forEach((t, i) => x.fillText(t, 0, -4 + i * 30, 120)); x.restore(); return c;
}
export function envelopeBolso() {
  const [c, x] = tela(1500, 800, 'carta'); x.lineWidth = 3; for (const s of [0, 1500]) { x.strokeStyle = 'rgba(80,52,22,.5)'; x.beginPath(); x.moveTo(s, 800); x.lineTo(750, 370); x.stroke(); x.strokeStyle = 'rgba(255,246,222,.5)'; x.beginPath(); x.moveTo(s, 804); x.lineTo(750, 374); x.stroke(); } return c;
}
export function seloCera(relevo) {
  const [c, x] = tela(512, 512); x.fillStyle = relevo ? '#777' : '#fff'; x.fillRect(0, 0, 512, 512); const i = img('lacre'), h = 330, w = h * i.width / i.height;
  if (relevo) { x.filter = 'blur(2px)'; x.drawImage(i, 256 - w / 2, 256 - h / 2, w, h); x.filter = 'none'; }
  else { const [m, s] = tela(512, 512); s.drawImage(i, 256 - w / 2, 256 - h / 2, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#ffb9a8'; s.fillRect(0, 0, 512, 512); x.fillStyle = '#c9c9c9'; x.fillRect(0, 0, 512, 512); x.globalAlpha = .8; x.drawImage(m, 0, 0); }
  return c;
}
export { mao, maquina, sinal, carimbo, AP, INV, TINTA };
export const semear = (n) => { semente = n; }; export { sorte };
// recorta o papel (rasgos, cantos) igual na frente e no verso
export function recortar(xf, xv, desenho) { for (const [x, m] of [[xf, 0], [xv, 1]]) { x.save(); if (m) { x.translate(x.canvas.width, 0); x.scale(-1, 1); } x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; x.fillStyle = '#000'; desenho(x); x.restore(); } }
export function sangue(x, cx, cy, r, cor = 'rgba(96,10,8,.8)') { x.save(); x.globalCompositeOperation = 'multiply'; x.fillStyle = cor; for (let k = 0; k < 3; k++) { x.globalAlpha = .45; x.beginPath(); for (let a = 0; a < 6.3; a += .12) { const q = r * (.72 + .2 * Math.sin(a * 3 + cx) + .12 * Math.sin(a * 7 + k) + .06 * sorte()); x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.fill(); } x.globalAlpha = .8; for (let i = 0; i < 26; i++) { const a = sorte() * 6.3, d = r * (1 + sorte() * 1.1); x.beginPath(); x.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r * .09 * sorte() ** 2 + 1.5, 0, 7); x.fill(); } x.restore(); }
