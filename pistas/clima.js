// Clima de cada pista: cor e comportamento da luz, coisas no ar e som do lugar.
import * as T from 'three';
import * as S from './som.js';
const PI = Math.PI, C = (c) => new T.Color(c), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
// kc: luz principal | kh: luz do ambiente | ar: o que flutua | cor: cor do que flutua
const LUGAR = {
  sala: { chave: '#ffe9cc', hemi: '#cfd4e4', kc: 1, kh: 1, ar: 'poeira', cor: '#ffe6c4' },
  vela: { chave: '#ffc184', hemi: '#94694a', kc: 1.12, kh: .5, ar: 'poeira', cor: '#ffc27a' },
  tempestade: { chave: '#b3c6e6', hemi: '#8fa3c4', kc: .72, kh: .7, ar: 'chuva', cor: '#b9cdec' },
  fluorescente: { chave: '#dff5e8', hemi: '#cfe8dc', kc: .92, kh: 1.3, ar: 'poeira', cor: '#e6fff2' },
  nevoa: { chave: '#c3d2da', hemi: '#9fb2bd', kc: .82, kh: .9, ar: 'nevoa', cor: '#9fb0ba' },
  revelacao: { chave: '#ff2c16', hemi: '#7a0f08', kc: 1.5, kh: .6, ar: 'poeira', cor: '#ff5a3a', fim: { chave: '#ffb49a', hemi: '#a86a5c', kc: 1.02, kh: .75 } },
  brasa: { chave: '#ffb88c', hemi: '#6a3a26', kc: .98, kh: .6, ar: 'brasas', cor: '#ff7a2a' },
  noite: { chave: '#c2d1ff', hemi: '#7c92cc', kc: 1, kh: 1, ar: 'poeira', cor: '#b9ccff' },
};
let cena, atual = LUGAR.sala, nome = 'sala', t = 0, raio = 0, prox = 6, falha = 0, proxF = 3, calor = 0, revelado = 0, som = 0;
const pontos = {}, graos = [], g3 = new T.Group();
const bola = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; })();
const nuvem = () => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, d = Math.random() ** .7 * 76, r = 24 + Math.random() * 30, u = 128 + Math.cos(a) * d, v = 128 + Math.sin(a) * d * .6, g = x.createRadialGradient(u, v, 0, u, v, r); g.addColorStop(0, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); } return new T.CanvasTexture(c); };
const novo = (n, tam, op, espalha) => { const p = new Float32Array(n * 3), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p.set(espalha(), i * 3); s.set([Math.random(), Math.random(), Math.random()], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.Points(g, new T.PointsMaterial({ size: tam, map: new T.CanvasTexture(bola), transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0 })); m.frustumCulled = false; m.userData = { s, op }; return m; };
const vol = (x, y, z0, z1) => () => [(Math.random() - .5) * x, (Math.random() - .5) * y, z0 + Math.random() * (z1 - z0)];
export function montarClima(c) {
  cena = c; cena.add(g3); pontos.poeira = novo(190, .034, .75, vol(9, 6, -3, 2.6)); pontos.brasas = novo(130, .085, 1, vol(8, 6, -3, 2));
  { const n = 240, p = new Float32Array(n * 6), s = new Float32Array(n * 3), g = new T.BufferGeometry(); for (let i = 0; i < n; i++) s.set([(Math.random() - .5) * 15, Math.random() * 9, -4.4 + Math.random() * 3.6], i * 3); g.setAttribute('position', new T.BufferAttribute(p, 3)); const m = new T.LineSegments(g, new T.LineBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); m.frustumCulled = false; m.userData = { s, op: .2 }; pontos.chuva = m; }
  { const m = new T.Group(), tx = [nuvem(), nuvem()]; for (let i = 0; i < 26; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: tx[i % 2], transparent: true, opacity: 0, depthWrite: false, rotation: i })); s.position.set((i / 25 - .5) * 10, -1.9 + Math.random() * 2.2 - (i % 4 ? 0 : .5), i % 4 ? -3.8 + Math.random() * 2.6 : 1); s.scale.setScalar(3.4 + Math.random() * 2.6); s.userData.v = (.06 + Math.random() * .12) * (i % 2 ? 1 : -1); s.userData.f = i % 4 ? .34 : .17; m.add(s); } m.userData = { op: 1 }; pontos.nevoa = m; }
  for (const k in pontos) { pontos[k].visible = false; g3.add(pontos[k]); }
  const s = novo(70, .035, .7, () => [0, -99, 0]); s.name = 'sopro'; g3.add(s); graos.push(s); s.userData.v = new Float32Array(210); s.userData.vida = 0;
}
export function clima(n) { nome = LUGAR[n] ? n : 'sala'; atual = LUGAR[nome]; raio = 0; prox = 4 + Math.random() * 4; falha = 0; proxF = 2.5; revelado = 0; for (const k in pontos) pontos[k].visible = k === atual.ar; }
export const tocarClima = (l) => { som = l; S.lugar(l ? nome : ''); };
export const revelar = (v) => { revelado = v; };
export const relampago = (f = 1, trovao = .3) => { raio = f; S.trovao(trovao, f); };
// poeira que levanta quando algo bate ou abre
export function sopro(x, y, z, forca = 1, cor = '#d8c6a4') { const s = graos[0], p = s.geometry.attributes.position, v = s.userData.v; s.material.color.set(cor); for (let i = 0; i < p.count; i++) { const a = Math.random() * 6.3, d = Math.random() * .5; p.setXYZ(i, x + Math.cos(a) * d * 1.6, y + Math.sin(a) * d * .5, z + Math.random() * .3); v.set([Math.cos(a) * (.3 + Math.random()) * forca, (.15 + Math.random() * .7) * forca, (Math.random() - .2) * forca], i * 3); } p.needsUpdate = true; s.userData.vida = 1; }
const r = { chave: C('#fff'), hemi: C('#fff'), kc: 1, kh: 1, fx: 0, fy: 0, clarao: 0 }, a1 = C(), a2 = C();
export function quadro(dt, forca, perto) {
  const s = Math.min(.05, dt / 1000), L = atual; t += s; let k = 1; r.fx = r.fy = 0; r.clarao = 0; r.chave.set(L.chave); r.hemi.set(L.hemi); r.kc = L.kc; r.kh = L.kh;
  if (L.fim && revelado) { r.chave.lerp(a1.set(L.fim.chave), revelado); r.hemi.lerp(a2.set(L.fim.hemi), revelado); r.kc += (L.fim.kc - L.kc) * revelado; r.kh += (L.fim.kh - L.kh) * revelado; }
  const f = calmo ? .15 : 1;
  if (nome === 'vela') { calor += (Math.random() - .5) * s * 9; calor *= 1 - s * 2.4; k = 1 + (Math.sin(t * 9.1) * .045 + Math.sin(t * 23.7) * .03 + calor * .16) * f; r.fx = (Math.sin(t * 5.3) * .16 + calor * .4) * f; r.fy = Math.sin(t * 7.7) * .12 * f; }
  if (nome === 'brasa') { k = 1 + (Math.sin(t * 3.1) * .05 + Math.sin(t * 11.3) * .035) * f; if (som && Math.random() < s * 3) S.estalo(); }
  if (nome === 'fluorescente') { proxF -= s; if (proxF < 0) { falha = .3 + Math.random() * .5; proxF = 4 + Math.random() * 7; if (som) S.reator(); } if (falha > 0) { falha -= s; k = calmo ? .92 : Math.sin(t * 61) * Math.sin(t * 17) > .05 ? 1 : .3; } }
  if (nome === 'tempestade' && som) { prox -= s; if (prox < 0) { raio = calmo ? .35 : 1; prox = 7 + Math.random() * 9; S.trovao(.5 + Math.random() * 1.4, .5 + Math.random() * .5); } }
  if (raio > 0) { raio -= s * 1.5; const q = Math.max(0, raio); r.clarao = q * (calmo ? .4 : Math.sin(q * 34) > -.2 ? 1 : .25); r.chave.lerp(a1.set('#dfe9ff'), Math.min(1, r.clarao)); }
  r.kc *= k; r.kh *= k; const g = pontos[L.ar];
  if (g?.visible) { const o = g.userData.op * forca * perto; g.visible = true;
    if (L.ar === 'nevoa') { for (const c of g.children) { c.position.x += c.userData.v * s; if (Math.abs(c.position.x) > 5.5) c.userData.v *= -1; c.material.rotation += c.userData.v * s * .15; c.material.opacity = o * c.userData.f; c.material.color.set(L.cor).multiplyScalar(.5 + r.clarao); } }
    else if (L.ar === 'chuva') { const p = g.geometry.attributes.position, q = g.userData.s; for (let i = 0; i < p.count / 2; i++) { q[i * 3 + 1] -= s * (13 + (i % 7)); if (q[i * 3 + 1] < -4.5) q[i * 3 + 1] += 9; const x = q[i * 3], y = q[i * 3 + 1], z = q[i * 3 + 2]; p.setXYZ(i * 2, x + y * .06, y, z); p.setXYZ(i * 2 + 1, x + y * .06 + .025, y + .42, z); } p.needsUpdate = true; g.material.color.set(L.cor); g.material.opacity = o * (1 + r.clarao * 2.5); }
    else { const p = g.geometry.attributes.position, q = g.userData.s, br = L.ar === 'brasas'; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); x += (Math.sin(t * (.3 + q[i * 3]) + i) * (br ? .25 : .05)) * s; y += (br ? .28 + q[i * 3 + 1] * .5 : -.015 + .05 * Math.sin(t * .4 + i * 2)) * s; z += Math.cos(t * .35 + i) * .04 * s; if (y > 3.2) y = -3.2; if (y < -3.2) y = 3.2; p.setXYZ(i, x, y, z); } p.needsUpdate = true; g.material.color.set(L.cor).multiplyScalar(br ? 1.5 + .4 * Math.sin(t * 6) : 1); g.material.opacity = o; } }
  const d = graos[0]; if (d.userData.vida > 0) { d.visible = true; d.userData.vida -= s * .6; const p = d.geometry.attributes.position, v = d.userData.v; for (let i = 0; i < p.count; i++) { p.setXYZ(i, p.getX(i) + v[i * 3] * s, p.getY(i) + v[i * 3 + 1] * s, p.getZ(i) + v[i * 3 + 2] * s); v[i * 3] *= 1 - s * 1.8; v[i * 3 + 1] = v[i * 3 + 1] * (1 - s * 1.8) - s * .12; v[i * 3 + 2] *= 1 - s * 1.8; } p.needsUpdate = true; d.material.opacity = Math.max(0, d.userData.vida) * .55 * forca; } else d.visible = false;
  return r;
}
export const temFim = () => !!atual.fim;
