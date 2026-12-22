import * as T from 'three';
import * as P from './pintura.js';
import * as S from './som.js';
import * as A from './clima.js';
import * as D from './dados.js';
import dePapel from './modelos-papel.js';
import dePessoa from './modelos-pessoa.js';
import deObjeto from './modelos-objeto.js';
import deNovos from './modelos-novos.js';
import segredos from './segredos.js';
import deLanterna, { NOMES, TECLA, icone } from './lanternas.js';
import { editor } from './editor.js';
const $ = (i) => document.getElementById(i), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, PI = Math.PI;

// ---------- palco ----------
const canvas = $('palco'); let R;
try { R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { R = null; }
const cena = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60);
cena.background = new T.Color('#070707');
let parede, hemi, chave, contra, lanterna, luzEnv = 1, SG = null; const VIOLETA = new T.Color('#6a3dff'), AMARELA = new T.Color('#ffe9c6'); const mats = [];
function palco() {
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.ACESFilmicToneMapping; R.setPixelRatio(Math.min(devicePixelRatio, 2));
  // reflexo de estúdio simples, para o brilho da foto e da cera
  const e = new T.Scene(); e.background = new T.Color('#0b0b0c'); const pl = (cor, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(cor).multiplyScalar(5), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  pl('#fff0dc', 3, 5, -6, 4, 5); pl('#6a6d75', 1.6, 6, 7, 0, 3); pl('#443a33', 10, 3, 0, -7, 2);
  const g = new T.PMREMGenerator(R); cena.environment = g.fromScene(e, .04).texture;
  hemi = new T.HemisphereLight('#cfd4e4', '#2a221c', .55);
  chave = new T.SpotLight('#ffe9cc', 3.1, 0, .5, .75, 0); chave.position.set(-3, 4.4, 6.5); chave.castShadow = true; chave.shadow.mapSize.set(2048, 2048); chave.shadow.bias = -.0006; chave.shadow.normalBias = .012; chave.shadow.radius = 5; chave.shadow.camera.near = 2; chave.shadow.camera.far = 16;
  contra = new T.DirectionalLight('#a39c94', .35); contra.position.set(4, 1, -3);
  // lanterna, com o desenho irregular do vidro
  const [c, x] = P.tela(256, 256), gr = x.createRadialGradient(128, 128, 4, 128, 128, 126); gr.addColorStop(0, '#fff'); gr.addColorStop(.32, '#f4ead6'); gr.addColorStop(.42, '#c9bda4'); gr.addColorStop(.5, '#e4d8c0'); gr.addColorStop(.72, '#7d7463'); gr.addColorStop(.9, '#241f18'); gr.addColorStop(1, '#000'); x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
  x.globalAlpha = .12; x.strokeStyle = '#000'; for (let i = 0; i < 9; i++) { x.lineWidth = 2 + i % 3 * 3; x.beginPath(); x.arc(120 + i * 3, 131 - i * 2, 18 + i * 12, i, i + 3.6); x.stroke(); }
  lanterna = new T.SpotLight('#ffe9c6', 0, 0, .19, 1, 0); lanterna.map = new T.CanvasTexture(c); lanterna.map.colorSpace = T.SRGBColorSpace; lanterna.castShadow = true; lanterna.shadow.mapSize.set(1024, 1024); lanterna.shadow.bias = -.0006; lanterna.shadow.normalBias = .012;
  const [f, y] = P.tela(1024, 1024, 'pardo'); y.globalCompositeOperation = 'saturation'; y.fillStyle = '#444'; y.fillRect(0, 0, 1024, 1024);
  parede = new T.Mesh(new T.PlaneGeometry(56, 36), new T.MeshStandardMaterial({ color: '#3a3735', roughness: 1, envMapIntensity: 0, map: tex(f), bumpMap: tex(P.img('pardo-relevo'), 1), bumpScale: 3 })); parede.position.z = -5; parede.receiveShadow = true;
  for (const t of [parede.material.map, parede.material.bumpMap]) { t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.repeat.set(5, 3); }
  A.montarClima(cena); cena.add(hemi, chave, chave.target, contra, lanterna, lanterna.target, parede);
}
function tex(fonte, dado) { const t = new T.CanvasTexture(fonte); if (!dado) t.colorSpace = T.SRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); return t; }
const papelMat = (mapa, relevo, o = {}) => { const m = new T.MeshPhysicalMaterial({ map: mapa.isTexture ? mapa : tex(mapa), bumpMap: relevo ? tex(P.img(relevo), 1) : null, bumpScale: 2.4, roughness: .86, envMapIntensity: .35, ...o }); m.userData.env = m.envMapIntensity; mats.push(m); return m; };

// ---------- folha com frente, verso e espessura ----------
class Folha extends T.Group {
  constructor({ w, h, nx = 24, ny = 36, esp = .006, forma, frente, verso, borda = '#cbb98f', gasto = .008, semBorda = false }) {
    super(); this.o = { w, h, nx, ny, esp, forma }; const n = (nx + 1) * (ny + 1); this.base = new Float32Array(n * 2); const uvF = new Float32Array(n * 2), uvV = new Float32Array(n * 2), iF = [], iV = [];
    const ru = (t) => (Math.sin(t * 37.7) + Math.sin(t * 91.3 + 2) * .6 + Math.sin(t * 173 + 5) * .4) * .5;
    for (let j = 0, k = 0; j <= ny; j++) for (let i = 0; i <= nx; i++, k++) {
      let u = i / nx, v = j / ny; const x = (u - .5) * w + (i === 0 ? 1 : i === nx ? -1 : 0) * gasto * (1 + ru(v + i)), y = (v - .5) * h + (j === 0 ? 1 : j === ny ? -1 : 0) * gasto * (1 + ru(u * .7 + j));
      this.base[k * 2] = x; this.base[k * 2 + 1] = y; u = x / w + .5; v = y / h + .5; uvF.set([u, v], k * 2); uvV.set([1 - u, v], k * 2);
      if (i < nx && j < ny) { const a = k, b = k + 1, c = k + nx + 1, d = c + 1; iF.push(a, b, d, a, d, c); iV.push(a, d, b, a, c, d); }
    }
    const geo = (uv, ix) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
    this.gF = geo(uvF, iF); this.gV = geo(uvV, iV);
    const l = []; for (let i = 0; i < nx; i++) l.push(i); for (let j = 0; j < ny; j++) l.push(j * (nx + 1) + nx); for (let i = nx; i > 0; i--) l.push(ny * (nx + 1) + i); for (let j = ny; j > 0; j--) l.push(j * (nx + 1)); this.volta = l;
    this.gB = new T.BufferGeometry(); this.gB.setAttribute('position', new T.BufferAttribute(new Float32Array(l.length * 6), 3)); const ib = []; l.forEach((_, i) => { const a = i * 2, b = ((i + 1) % l.length) * 2; ib.push(a, a + 1, b, b, a + 1, b + 1); }); this.gB.setIndex(ib); const ub = new Float32Array(l.length * 4); l.forEach((_, i) => ub.set([i / 8, 0, i / 8, 1], i * 4)); this.gB.setAttribute('uv', new T.BufferAttribute(ub, 2));
    this.frente = new T.Mesh(this.gF, frente); this.verso = new T.Mesh(this.gV, verso); let mb = borda; if (!borda.isMaterial) { mb = new T.MeshStandardMaterial({ color: borda, roughness: 1, side: 2, envMapIntensity: .3 }); mb.userData.env = .3; mats.push(mb); }
    for (const m of [this.frente, this.verso, ...(semBorda ? [] : [new T.Mesh(this.gB, mb)])]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; this.add(m); }
    this.moldar();
  }
  moldar(e) {
    this.o.e = e; const { w, h, esp, forma } = this.o, f = this.gF.attributes.position, v = this.gV.attributes.position, p = [0, 0, 0];
    for (let k = 0; k < f.count; k++) { p[0] = this.base[k * 2]; p[1] = this.base[k * 2 + 1]; p[2] = 0; forma?.(p, w, h, e); f.setXYZ(k, p[0], p[1], p[2]); }
    this.gF.computeVertexNormals(); const n = this.gF.attributes.normal, b = this.gB.attributes.position;
    for (let k = 0; k < f.count; k++) v.setXYZ(k, f.getX(k) - n.getX(k) * esp, f.getY(k) - n.getY(k) * esp, f.getZ(k) - n.getZ(k) * esp);
    this.gV.computeVertexNormals(); this.volta.forEach((k, i) => { b.setXYZ(i * 2, f.getX(k), f.getY(k), f.getZ(k)); b.setXYZ(i * 2 + 1, v.getX(k), v.getY(k), v.getZ(k)); }); this.gB.computeVertexNormals();
    f.needsUpdate = v.needsUpdate = b.needsUpdate = true;
  }
}
const repetir = (t, a, b) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(a, b); return t; };
const metalMat = (cor = '#aeb2b8', r = .3) => { const m = new T.MeshStandardMaterial({ color: cor, metalness: 1, roughness: r, envMapIntensity: 1.7 }); m.userData.env = 1.7; mats.push(m); return m; };
function caixaR(w, h, d, r, mat) { // caixa de cantos arredondados, centrada
  const b = Math.min(r, d * .3), x = w / 2 - b, y = h / 2 - b, q = Math.max(.001, r - b * .5), s = new T.Shape(); s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
  const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 8 }); g.translate(0, 0, -d / 2 + b); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
// dobra em três: fechada = 1, aberta = 0
const formaCarta = (p, w, h, e = 0) => {
  const t = h / 6, y0 = p[1], x = p[0] / w; const dobra = (lado, ang) => { const d = Math.abs(y0) - t; p[1] = lado * (t + d * Math.cos(ang)); p[2] = d * Math.sin(ang); };
  if (y0 > t) dobra(1, mix(.13, PI - .008, lim(e * 1.35 - .35, 0, 1))); else if (y0 < -t) dobra(-1, mix(.17, PI - .022, lim(e * 1.35, 0, 1)));
  p[2] += (1 - e) * (.05 * Math.cos(x * PI) + .014 * Math.sin(x * 9 + y0 * 2) - .04);
};
const formaFolha = (p, w, h) => { const x = p[0] / w, y = p[1] / h; p[2] = .055 * Math.sin((x + .5) * PI) * (1 + y * .5) + .02 * Math.sin(y * 5 + x * 3) + .16 * Math.max(0, x + y * -1 - .72) ** 1.4; };
const formaFoto = (p, w, h) => { const x = p[0] / w, y = p[1] / h; p[2] = -.13 * (x * x * 1.5 + y * y * .5) * 1.2 + .16 * Math.max(0, x - y - .8) ** 1.3 + .03; };
const formaPasta = (p, w, h) => { const x = p[0] / w, y = p[1] / h; p[2] = .02 * Math.sin((x + .5) * PI) + .008 * Math.sin(y * 7); };

// ---------- animação ----------
let rodada = 0; const anims = new Set();
const suave = (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, saida = (t) => 1 - (1 - t) ** 3, queda = (t) => t * t;
// instante: o editor monta a pista já aberta, sem esperar | troca: outra entrada no lugar do voo do modelo
let instante = false, troca = null, ritmo = 1;
const mexe = (ms, fn, curva = suave) => { if (instante) { fn(curva(1)); return Promise.resolve(); } return new Promise((ok) => anims.add({ t: 0, ms: calmo ? Math.min(ms, 200) : ms, fn, curva, ok, r: rodada })); };
const anda = (ms, fn, curva = suave) => { if (troca?.fim) { const f = troca.fim; troca = null; fn(curva(1)); return f; } return mexe(ms, fn, curva); };
// espera de verdade, mesmo para quem pediu menos movimento
const pausa = (ms) => new Promise((ok) => anims.add({ t: 0, ms, fn() {}, curva: (t) => t, ok, r: rodada }));
const espera = (ms) => anda(ms, () => {});
function passoAnims(dt) { for (const a of anims) { if (a.r !== rodada) { anims.delete(a); continue; } a.t += dt * ritmo; const k = Math.min(1, a.t / a.ms); a.fn(a.curva(k)); if (k === 1) { anims.delete(a); a.ok(); } } }

// ---------- estado ----------
let atual = null, fase = 'mesa', noEditor = false, lanternaLigada = false, uvLigada = false, fez = () => {}, marcando = null;
// o que o jogador carrega: { lan, uv, bateria: minutos ou 0, carga: { lan, uv } }. Sem isso (mestre), vale tudo
let posse = null, criarLanterna = null, gastou = () => {}; const VULTO = .011, tem = (t) => !posse || !!posse[t], carga = (t) => (posse?.bateria ? posse.carga?.[t] ?? 1 : 1);
const salaApagada = () => (atual?.v('lanterna') && !noEditor ? VULTO : 1), noEscuro = () => salaApagada() < 1 && !lanternaLigada && !uvLigada;
const giro = { x: 0, y: 0, vx: 0, vy: 0, alvoY: null, solto: 0 }, zoom = { v: 1, alvo: 1 }, mouse = { x: 0, y: 0, sx: 0, sy: 0 }, quadro = { w: 8.4, h: 4.1 }, luz = { sala: 1, lan: 0, geral: 0, uv: 0 }, pan = { x: 0, y: 0 };
const enquadrar = (w, h, ms = 1200) => { const a = quadro.w, b = quadro.h; return anda(ms, (t) => { quadro.w = mix(a, w, t); quadro.h = mix(b, h, t); }); };
const luzes = (sala, lan, ms = 900, uv = 0) => { const a = luz.sala, b = luz.lan, c = luz.uv; return anda(ms, (t) => { luz.sala = mix(a, sala, t); luz.lan = mix(b, lan, t); luz.uv = mix(c, uv, t); }); };
const clarear = (v, ms = 700) => { const a = luz.geral; return mexe(ms, (t) => { luz.geral = mix(a, v, t); }); };
const acender = (v, ms) => { if (troca && !troca.fim) { luz.geral = 0; troca.fim = troca.toca(); return troca.fim; } return clarear(v, ms); };

// ---------- outras formas de aparecer ----------
const desvio = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, reto = () => Object.assign(desvio, { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 });
const vai = (de, ms, curva) => mexe(ms, (t) => { for (const k in de) desvio[k] = mix(de[k], 0, t); }, curva);
const entradas = {
  async escuro() { S.coracao(4); const f = vai({ z: -1.6, rx: .25 }, 3600, saida); await mexe(3600, (t) => { luz.geral = t * t * (calmo || t > .8 ? 1 : .75 + .25 * Math.sin(t * 60)); }); await f; },
  async raio() { desvio.z = -4.5; desvio.ry = .5; await mexe(700, () => {}); for (const [z, ry, ms] of [[-3, .3, 620], [-1.3, -.2, 520], [0, 0, 380]]) { desvio.z = z; desvio.ry = ry; A.relampago(.9, .05); luz.geral = 1; tremer(.3); await mexe(calmo ? 60 : 170, () => {}); luz.geral = 0; await mexe(ms, () => {}); } A.relampago(1, 0); await clarear(1, 900); },
  async queda() { luz.geral = 0; clarear(1, 500); await vai({ y: 5.4, rx: -.9, rz: .35, z: 1.2 }, 780, queda); S.batida(1, 66, .6); tremer(1); A.sopro(0, -quadro.h * .22, .8, 1.5); await mexe(620, (t) => { desvio.y = Math.abs(Math.sin(t * PI * 2)) * .22 * (1 - t); desvio.rz = Math.sin(t * PI * 3) * .06 * (1 - t); }, (t) => t); reto(); },
  async flutua() { S.maldicao(1); clarear(1, 2600); await vai({ z: -7, y: -.8, ry: -PI * 2, rx: .5, rz: -.3 }, 4400, saida); },
  async arrasta() { clarear(1, 700); let x = -6; desvio.x = x; for (const p of [-3.1, -1.1, 0]) { const a = x; S.arrasto(.42); await mexe(430, (t) => { desvio.x = mix(a, p, t); desvio.rz = Math.sin(t * PI) * .07; desvio.z = Math.sin(t * PI) * -.15; }, saida); tremer(.12); x = p; if (p) await mexe(430, () => {}); } reto(); },
};

// ---------- foto ----------
function criarFoto(d) {
  const v = D.leitor(d), mal = v('maldicao'), raiz = new T.Group(), fr = (mal ? [0, 1, 2, 3] : [0]).map((n) => tex(P.fotoFrente(n))), ve = [];
  const mf = papelMat(fr[0], null, { roughness: .34, envMapIntensity: .5, clearcoat: .35, clearcoatRoughness: .28 }), mv = papelMat(P.fotoVerso(0, v), 'verso-foto-relevo', { roughness: .8, bumpScale: 1 }); ve[0] = mv.map;
  const f = new Folha({ w: 3, h: 2.1, nx: 36, ny: 26, esp: .014, forma: formaFoto, frente: mf, verso: mv, borda: '#e6dcc2', gasto: .0012 }); raiz.add(f);
  const mudar = (n) => { p.nivel = n; mf.map = fr[n]; ve[n] ??= tex(P.fotoVerso(n, v)); mv.map = ve[n]; };
  const p = { raiz, folha: f, tam: [3, 2.1], nivel: 0, visto: false, lado: 1, mudar, posar(id) { mudar({ foto1: 1, v1: 1, foto2: 2, v2: 2, foto3: 3, v3: 3 }[id] || 0); mf.color.set('#fff'); this.visto = false; }, zerar() { mudar(0); this.visto = false; this.lado = 1; f.position.set(0, 0, 0); f.rotation.set(0, 0, 0); },
    async entrar() { // a foto se revela: surge virada, gira e a imagem clareia como no banho de revelação
      f.position.set(0, -.4, -3.5); f.rotation.set(-.5, PI * 1.85, .35); mf.color.set('#1a0503'); enquadrar(3.5, 3, 10); S.papel(.6, .5);
      await Promise.all([acender(1, 1300), anda(2600, (t) => { f.position.set(0, mix(-.4, 0, t), mix(-3.5, 0, t)); f.rotation.set(mix(-.5, 0, t), mix(PI * 1.85, 0, t), mix(.35, 0, t)); }, saida)]);
      S.papel(.35, .3); const a = new T.Color('#1a0503'), m = new T.Color('#a8503a'), b = new T.Color('#fff'); await anda(1900, (t) => t < .5 ? mf.color.lerpColors(a, m, t * 2) : mf.color.lerpColors(m, b, t * 2 - 1)); p.visto = true; },
    // a maldição: só muda quando o jogador não está vendo a frente
    passo(z) { if (!this.visto || !mal) return; const lado = z > .12 ? 1 : z < -.12 ? -1 : this.lado; if (lado === this.lado) return; this.lado = lado;
      if (lado < 0) { if (this.nivel < 3) this.pend = this.nivel + 1; }
      else if (this.pend) { this.pend = 0; S.maldicao(this.nivel); if (this.nivel > 1) tremer(this.nivel > 2 ? 1 : .4); }
      if (lado < 0 && this.pend) { mf.map = fr[this.pend]; this.nivel = this.pend; proxVerso = this.nivel; } else if (lado > 0 && proxVerso) { ve[proxVerso] ??= tex(P.fotoVerso(proxVerso, v)); mv.map = ve[proxVerso]; this.versoLido = proxVerso; proxVerso = 0; } },
    ler() { const n = this.pend ? this.nivel - 1 : this.nivel, l = ve.indexOf(mv.map); return [['Frente', [v('descricao'), ...(n ? [['', 'A foto parece um pouco diferente de antes.', 'A foto está mais escura e mais perto.', 'A foto não é mais a mesma.'][n]] : [])]], ['Verso', [v('titulo'), v('sub'), ...(mal ? [v('v1'), v('v2'), v('v3')].slice(0, Math.max(0, l)) : [])]]]; } };
  let proxVerso = 0; p.limpar = () => { proxVerso = 0; p.pend = 0; mf.color.set('#fff'); };
  return p;
}
let tremor = 0; const tremer = (v) => { if (!calmo) tremor = v; };

// ---------- carta ----------
function forma2d(pts, W, H, mat, matV) { const s = new T.Shape(pts.map((q) => new T.Vector2(...q))), g = new T.ShapeGeometry(s, 8), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / W + .5, p.getY(i) / H + .5); const o = new T.Group(); for (const [m, side] of [[mat, T.FrontSide], [matV || mat, T.BackSide]]) { const mm = m.clone(); mm.userData.env = m.userData.env; mm.side = side; mats.push(mm); const k = new T.Mesh(g, mm); k.castShadow = side === T.FrontSide; k.receiveShadow = true; o.add(k); } return o; }
function metadeCera(lado, mat) { // meia moeda de cera com quebra irregular
  const R0 = .235, nu = 26, nv = 60, pos = [], uv = [], ix = []; const raio = (a) => R0 * (1 + .05 * Math.sin(a * 3 + 1) + .035 * Math.sin(a * 5 + 4) + .02 * Math.sin(a * 9));
  const quebra = (y) => .03 * Math.sin(y * 24) + .016 * Math.sin(y * 71 + 1) + .008 * Math.sin(y * 160);
  const alt = (x, y) => { const a = Math.atan2(y, x), r = Math.hypot(x, y) / raio(a); let z = .05; if (r > .84) z = .062 * Math.sqrt(Math.max(0, 1 - ((r - .84) / .16) ** 2)); else if (r > .7) z = mix(.036, .062, Math.sin((r - .7) / .14 * PI / 2)); else z = .036; return z + .0025 * Math.sin(x * 40 + y * 23); };
  for (let j = 0; j <= nv; j++) { const a = -PI / 2 + PI * j / nv, an = lado > 0 ? a : PI - a, r = raio(an), ex = r * Math.cos(an), y = r * Math.sin(an), q = quebra(y) * Math.cos(a); for (let i = 0; i <= nu; i++) { const x = mix(q, ex, 1 - (1 - i / nu) ** 1.5); pos.push(x, y, i === nu ? 0 : alt(x, y)); uv.push(x / (R0 * 2.1) + .5, y / (R0 * 2.1) + .5); if (i < nu && j < nv) { const k = j * (nu + 1) + i, l = k + nu + 1; lado > 0 ? ix.push(k, k + 1, l + 1, k, l + 1, l) : ix.push(k, l + 1, k + 1, k, l, l + 1); } } }
  // parede da quebra
  const b0 = pos.length / 3; for (let j = 0; j <= nv; j++) { const k = j * (nu + 1) * 3; pos.push(pos[k], pos[k + 1], pos[k + 2], pos[k], pos[k + 1], 0); uv.push(.02, .02, .02, .02); if (j < nv) { const a = b0 + j * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3, a, a + 2, a + 1, a + 2, a + 3, a + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m;
}
function criarCarta(d) {
  const v = D.leitor(d);
  const raiz = new T.Group(), env = new T.Group(), W = 2.4, H = 1.28; raiz.add(env);
  const mEnd = papelMat(P.envelopeFrente(v), 'carta-relevo'), mForro = papelMat(P.tela(600, 340, 'pardo')[0], 'carta-relevo', { color: '#8d8a88' }), mBolso = papelMat(P.envelopeBolso(), 'carta-relevo');
  const fundo = new Folha({ w: W, h: H, nx: 12, ny: 8, esp: .008, frente: mForro, verso: mEnd, gasto: .003 }); env.add(fundo);
  const bolso = forma2d([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [.12, .09], [0, .05], [-.12, .09], [-W / 2, H / 2]], W, H, mBolso, mForro); bolso.position.z = .045; env.add(bolso);
  for (const [w, h, x, y] of [[W, .045, 0, -H / 2], [.045, H, -W / 2, 0], [.045, H, W / 2, 0]]) { const l = new T.Mesh(new T.PlaneGeometry(w, h), mBolso); l.position.set(x, y, .0225); w > h ? l.rotation.x = PI / 2 : l.rotation.y = x < 0 ? -PI / 2 : PI / 2; l.material.side; env.add(l); }
  const aba = new T.Group(), abaM = forma2d([[-W / 2, 0], [-.16, -H * .6], [-.07, -H * .655], [.07, -H * .655], [.16, -H * .6], [W / 2, 0]], W, H * 1.3, mBolso, mForro); aba.add(abaM); aba.position.set(0, H / 2, .05); env.add(aba);
  const cera = new T.MeshPhysicalMaterial({ color: v('cera'), roughness: .42, clearcoat: .5, clearcoatRoughness: .3, envMapIntensity: .8, map: tex(P.seloCera()), bumpMap: tex(P.seloCera(1), 1), bumpScale: 5, side: 2 }); cera.userData.env = .8; mats.push(cera);
  const selo = new T.Group(), ma = metadeCera(-1, cera), mb = metadeCera(1, cera); selo.add(ma, mb); selo.position.set(0, -.12, .056); env.add(selo);
  const migalhas = Array.from({ length: 16 }, (_, i) => { const m = new T.Mesh(new T.TetrahedronGeometry(.008 + (i % 4) * .006), cera); m.visible = false; m.castShadow = true; env.add(m); return m; });
  const f = new Folha({ w: 2.1, h: 2.97, nx: 28, ny: 48, forma: formaCarta, frente: papelMat(P.cartaFrente(v), 'carta-relevo'), verso: papelMat(P.cartaVerso(v), 'carta-relevo'), gasto: .007 }); raiz.add(f);
  const p = { raiz, folha: f, selo, tam: [W, H], aberta: false, posar(id) { return ['endereco', 'carimboData', 'lacre', 'cera'].includes(id) ? 0 : this.quebrar(); },
    zerar() { this.aberta = false; this.tam = [W, H]; env.visible = true; env.position.set(0, 0, 0); env.rotation.set(0, 0, 0); aba.rotation.x = 0; aba.position.z = .05; for (const m of [ma, mb]) { m.visible = true; m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); } migalhas.forEach((m) => { m.visible = false; }); f.visible = false; f.position.set(0, 0, .008); f.rotation.set(0, 0, 0); f.moldar(1); },
    async entrar() { env.position.set(.6, 1.2, -4); env.rotation.set(.7, -PI * 1.7, -.5); enquadrar(3.1, 2.2, 10); S.papel(.5, .6);
      await Promise.all([acender(1, 1400), anda(2700, (t) => { env.position.set(mix(.6, 0, t), mix(1.2, 0, t), mix(-4, 0, t)); env.rotation.set(mix(.7, 0, t), mix(-PI * 1.7, 0, t), mix(-.5, 0, t)); }, saida)]); S.papel(.3, .2); fase = 'lacre'; botoes(); dica('Clique no lacre para quebrar. Arraste para girar o envelope.'); },
    async quebrar() { fase = 'anima'; botoes(); dica(''); giro.alvoY = Math.round(giro.y / (2 * PI)) * 2 * PI; zoom.alvo = 1.35;
      await espera(650); S.lacre(); tremer(.3); const v = migalhas.map((m, i) => { m.visible = true; const a = i * 2.4; m.position.set(Math.cos(a) * .05, -.12 + Math.sin(a) * .15, .1); return [Math.cos(a) * .9, .5 + Math.sin(a) * .8, .9 + (i % 5) * .25]; });
      anda(1300, (t) => { const s = t * 1.3; migalhas.forEach((m, i) => { m.position.set(Math.cos(i * 2.4) * .05 + v[i][0] * s, -.12 + v[i][1] * s - 4.6 * s * s, .1 + v[i][2] * s); m.rotation.set(s * 9, s * (6 + i), 0); }); }, (t) => t).then(() => migalhas.forEach((m) => { m.visible = false; }));
      await anda(220, (t) => { ma.position.set(-.025 * t, 0, .03 * t); mb.position.set(.02 * t, .01 * t, .04 * t); ma.rotation.y = -.25 * t; mb.rotation.y = .3 * t; }, saida);
      anda(900, (t) => { ma.position.set(-.025 - .35 * t, -4 * t * t, .03 + .7 * t); mb.position.set(.02 + .3 * t, -4.4 * t * t + .1 * t, .04 + .8 * t); ma.rotation.set(3 * t, -.25 - 2 * t, 2 * t); mb.rotation.set(-2 * t, .3 + 3 * t, -2.4 * t); }, (t) => t).then(() => { ma.visible = mb.visible = false; });
      await espera(420); zoom.alvo = 1; S.papel(.7, .5); enquadrar(3.2, 3.4, 1100); await anda(1000, (t) => { aba.rotation.x = -(PI + .06) * t; aba.position.z = mix(.05, -.016, lim(t * 2 - 1, 0, 1)); });
      f.visible = true; S.papel(.8, .8); await anda(1050, (t) => { f.position.y = 1.3 * t; });
      const k = 1.3; S.papel(.4, .4); luzes(1, 0, 10); await anda(1000, (t) => { f.position.set(0, mix(k, 0, t), mix(.008, 1.1, Math.sin(t * PI / 2))); env.position.set(0, -4.2 * t * t, -1.2 * t); env.rotation.set(-.6 * t, 0, .25 * t); }); env.visible = false;
      p.tam = [2.1, 2.97]; S.papel(1, 1.1); enquadrar(2.5, 3.4, 1400); await anda(1500, (t) => { f.moldar(1 - t); f.position.z = mix(1.1, 0, t); });
      p.aberta = true; await terminar(); },
    ler() { return [['Frente', [v('data'), v('texto'), v('assina')]], ['Verso', [v('verso'), ...(v('comSinal') ? ['Um símbolo desenhado à mão.', v('verso2')] : [])]], ['Envelope', [v('endereco'), 'Carimbo: ' + v('carimboData')]]]; } };
  return p;
}

// ---------- documento ----------
function clipe() { const q = [[.05, -.2], [.05, .16], [0, .22], [-.055, .16], [-.055, -.24], [0, -.3], [.085, -.24], [.085, .2], [.015, .29], [-.09, .2], [-.09, -.12]]; const c = new T.CatmullRomCurve3(q.map(([x, y], i) => new T.Vector3(x, y, i < 5 ? .03 : .03 - (i - 4) * .001)), false, 'catmullrom', .35); const mt = new T.MeshStandardMaterial({ color: '#b9bdc4', metalness: 1, roughness: .28, envMapIntensity: 1.6 }); mt.userData.env = 1.6; mats.push(mt); const m = new T.Mesh(new T.TubeGeometry(c, 120, .0085, 8), mt); m.castShadow = true; return m; }
function criarDoc(d) {
  const v = D.leitor(d);
  const raiz = new T.Group(), pasta = new T.Group(), W = 2.36, H = 3.2; raiz.add(pasta); const liso = () => papelMat(P.tela(600, 800, 'pardo')[0], 'pardo-relevo');
  const tras = new Folha({ w: W, h: H, nx: 12, ny: 16, esp: .014, forma: formaPasta, frente: liso(), verso: liso(), borda: '#a98450', gasto: .004 }); pasta.add(tras);
  const orelha = forma2d([[.35, 0], [.42, .17], [1.02, .17], [1.1, 0]], W, H, liso()); orelha.position.set(0, H / 2 - .01, -.004); pasta.add(orelha);
  const capa = new T.Group(), capaF = new Folha({ w: W, h: H, nx: 12, ny: 16, esp: .014, forma: formaPasta, frente: papelMat(P.pasta(v), 'pardo-relevo'), verso: liso(), borda: '#a98450', gasto: .004 }); capaF.position.x = W / 2; capa.add(capaF); capa.position.set(-W / 2, 0, .1); pasta.add(capa);
  const f = new T.Group(), folha = new Folha({ w: 2.1, h: 2.97, nx: 28, ny: 36, forma: formaFolha, frente: papelMat(P.docFrente(v), 'oficio-relevo'), verso: papelMat(P.docVerso(v), 'oficio-relevo'), borda: '#d8d2c0', gasto: .0015 }); f.add(folha);
  const [mc, mx] = P.tela(420, 480); mx.fillStyle = '#e6decb'; mx.fillRect(0, 0, 420, 480); mx.drawImage(P.img('foto0'), 170, 30, 440, 510, 20, 20, 380, 440);
  const mini = new Folha({ w: .56, h: .64, nx: 8, ny: 8, esp: .008, forma: (p) => { p[2] = -.05 * p[0] * p[0] + .03 * p[1]; }, frente: papelMat(mc, null, { roughness: .4 }), verso: papelMat(P.tela(300, 340, 'verso-foto')[0]), gasto: .002 }); mini.position.set(.66, 1.02, .1); mini.rotation.z = -.07; f.add(mini);
  const cl = clipe(); cl.position.set(.5, 1.36, .09); cl.rotation.z = -.04; f.add(cl); raiz.add(f); mini.visible = cl.visible = v('comFoto');
  return { raiz, folha, tam: [W, H], posar(id) { if (/asta$/.test(id || '')) { this.zerar(); capa.position.z = .1; enquadrar(2.9, 3.9, 10); } },
    zerar() { this.tam = [W, H]; pasta.visible = true; pasta.position.set(0, 0, 0); pasta.rotation.set(0, 0, 0); capa.rotation.y = 0; capa.position.z = .16; f.position.set(0, 0, .02); f.rotation.set(0, 0, 0); f.scale.setScalar(1); f.visible = false; },
    async entrar() { pasta.position.set(-.8, -1.5, -4); pasta.rotation.set(-.9, .8, .5); enquadrar(2.9, 3.9, 10); S.papel(.6, .5);
      await Promise.all([acender(1, 1300), anda(1900, (t) => { pasta.position.set(mix(-.8, 0, t), mix(-1.5, 0, t), mix(-4, 0, t)); pasta.rotation.set(mix(-.9, 0, t), mix(.8, 0, t), mix(.5, 0, t)); }, saida)]); S.batida(.4, 95, .25);
      await espera(350); f.visible = true; S.papel(.9, .7); enquadrar(4.6, 3.9, 1200); await anda(1250, (t) => { capa.rotation.y = -(PI - .22) * t; raiz.userData.x = .95 * t; });
      S.papel(.7, .6); await anda(850, (t) => { f.position.set(.1 * t, .12 * t, mix(.02, 1.3, t)); f.rotation.set(-.12 * Math.sin(t * PI), .2 * Math.sin(t * PI), .03 * t); });
      this.tam = [2.1, 2.97]; enquadrar(2.5, 3.4, 1200); await anda(1200, (t) => { raiz.userData.x = .95 * (1 - t); f.position.set(.1 * (1 - t), .12 * (1 - t), mix(1.3, 0, t)); f.rotation.z = .03 * (1 - t); pasta.position.set(-1.2 * t, -5.5 * t * t, -1.9 * t); pasta.rotation.set(.5 * t, 0, .3 * t); }); pasta.visible = false; raiz.userData.x = 0; },
    ler() { return [['Frente', [v('orgao') + '\n' + v('titulo'), v('dados'), P.tarjar(v('texto')), v('assina') + ', ' + v('cargo'), 'Carimbo: ' + v('carimbo')]], ['Verso', [v('verso')]], ['Pasta', [v('pasta'), v('carimboPasta')]]]; } };
}

// ---------- telas ----------
let relogioDica;
const comum = ['carta.jpg', 'carta-relevo.jpg', 'oficio.jpg', 'oficio-relevo.jpg', 'pardo.jpg', 'pardo-relevo.jpg', 'verso-foto.jpg', 'verso-foto-relevo.jpg', 'foto0.jpg'], VH = ['vhs-vazio.jpg', 'vhs-longe.jpg', 'vhs-meio.jpg', 'vhs-perto.jpg'];
const extras = { foto: ['foto1.jpg', 'foto2.jpg', 'foto3.jpg'], livro: ['couro.jpg', 'couro-relevo.jpg'], postal: ['postal.jpg'], cracha: ['cracha.jpg'], laudo: ['corpo.png', 'madeira.jpg'], celular: VH, vhs: VH, saco: ['madeira.jpg'], caixa: ['madeira.jpg', 'madeira-relevo.jpg', 'foto1.jpg'] };
const fabrica = { foto: criarFoto, carta: criarCarta, doc: criarDoc }, prontas = new Map();
const abrirImagem = (u) => { if (!prontas.has(u)) { prontas.set(u, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('imagem')); i.src = u; })); if (prontas.size > 60) prontas.delete(prontas.keys().next().value); } return prontas.get(u); };
const LETRAS = { apple: 'Homemade Apple', nada: 'Nothing You Could Do', caveat: 'Caveat', aurora: 'La Belle Aurore', cedro: 'Cedarville Cursive', riscada: 'Reenie Beanie', maquina: 'Special Elite' };
const fontes = (l) => Promise.race([Promise.all(l.flatMap((f) => (f === 'Old Standard TT' ? ['400', '700'] : ['400']).map((w) => document.fonts.load(`${w} 40px '${f}'`, 'Tomás não às ª')))), new Promise((ok) => setTimeout(ok, 4000))]).catch(() => {});
// recorta a imagem do mestre no formato da pista, com o enquadramento que ele escolheu
export function recorte(i, g, w, h, inteira) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), e = (inteira ? Math.min : Math.max)(w / i.width, h / i.height) * (g.z || 1), a = i.width * e, b = i.height * e; x.imageSmoothingQuality = 'high'; x.drawImage(i, (w - a) * (g.x ?? .5), (h - b) * (g.y ?? .5), a, b); return c; }
const FILTRO = { antiga: 'grayscale(1) sepia(.28) contrast(1.12) brightness(.95)', gasta: 'saturate(.55) sepia(.24) contrast(.95) brightness(1.03)', verde: 'grayscale(1) contrast(1.3) brightness(.62)' };
function tratar(c, f, z = 1, escuro = 0) { const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'), w = c.width, h = c.height; x.fillStyle = '#0c0a08'; x.fillRect(0, 0, w, h); x.filter = `${FILTRO[f] || ''} brightness(${1 - escuro}) contrast(${1 + escuro * .5})`; x.drawImage(c, w / 2 - w * z / 2, h * .42 - h * z * .42, w * z, h * z); x.filter = 'none'; if (f === 'verde') { x.globalCompositeOperation = 'multiply'; x.fillStyle = '#a9d8a6'; x.fillRect(0, 0, w, h); } if (escuro) { x.globalCompositeOperation = 'multiply'; const g = x.createRadialGradient(w / 2, h * .42, h * .2, w / 2, h * .42, h * (1 - escuro * .4)); g.addColorStop(0, '#fff'); g.addColorStop(1, `rgb(${[1, .92, .86].map((k) => Math.round(k * 255 * (1 - escuro * 1.3))).join()})`); x.fillStyle = g; x.fillRect(0, 0, w, h); } return o; }
async function estilo(d) {
  const v = D.leitor(d), imgs = {}, faltam = [...(extras[d.modelo] || [])], fs = new Set(); if (d.modelo === 'jornal') fs.add('Old Standard TT').add('UnifrakturMaguntia'); if (LETRAS[v('letra')]) fs.add(LETRAS[v('letra')]);
  for (const f of D.campos(d.modelo)) if (f.t === 'simbolo' && (f.id !== 'uvSimbolo' || v('uvComSimbolo')) && v(f.id) !== 'meu') faltam.push(v(f.id) + '.png');
  await Promise.all([P.carregar([...new Set(faltam)].filter((f) => !P.original(f.split('.')[0])), () => {}), fs.size ? fontes([...fs]) : 0]);
  for (const f of D.campos(d.modelo)) { const g = f.de_ ? null : d.imgs[f.id];
    if (f.t === 'simbolo') { imgs[f.id] = P.original(v(f.id)) || P.original('sinal'); if (v(f.id) === 'meu' && g) { P.usar({}); await P.carregar(['sinal.png'].filter(() => !P.original('sinal')), () => {}); try { imgs[f.id] = await abrirImagem(g.u); } catch { } } }
    else if (f.t === 'imagem' && g) try { let c = recorte(await abrirImagem(g.u), g, f.w, f.h, f.inteira); if (!f.inteira) c = tratar(c, v('filtro') ?? ({ doc: 'antiga', cartaz: 'antiga', caixa: 'antiga', cracha: 'gasta', postal: 'gasta' }[d.modelo] || 'nenhum')); if (f.rec) { const [a, b, q] = f.rec, o = document.createElement('canvas'); o.width = q.w; o.height = q.h; o.getContext('2d').drawImage(c, a, b, f.w, f.h); c = o; } imgs[f.id] = c; } catch (e) { console.warn('imagem', f.id); } }
  if (d.modelo === 'foto' && imgs.foto0) [[1.1, .16], [1.3, .34], [1.62, .52]].forEach(([z, e], i) => { imgs['foto' + (i + 1)] ??= tratar(imgs.foto0, '', z, e); });
  return { papel: v('papel'), gasto: v('gasto'), mancha: v('mancha'), letra: v('letra'), tinta: v('tinta'), imgs };
}
async function montar(d) { // cria a pista a partir dos dados que o mestre preencheu
  if (d.louco) d = D.versao(d); const e = await estilo(d); P.usar(e); const antes = mats.splice(0); let p; try { p = fabrica[d.modelo](d); } finally { mats.push(); } p.mats = mats.splice(0); mats.push(...antes); p.d = d; p.v = D.leitor(d); p.estilo = e; p.nome = d.modelo; await p.preparar?.(); SG.vestir(p); p.raiz.visible = false; cena.add(p.raiz); return p;
}
function descartar(p) { if (!p) return; SG.limpar(p); if (p === atual || !atual) p.limpar?.(); else P.usar(atual.estilo); cena.remove(p.raiz); p.raiz.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) if (m && !p.mats.includes(m)) { m.map?.dispose(); m.dispose(); } }); for (const m of p.mats) { for (const k of ['map', 'bumpMap', 'emissiveMap', 'alphaMap']) m[k]?.dispose(); m.dispose(); } }
function dica(t, ms) { clearTimeout(relogioDica); $('dica').textContent = t || $('dica').textContent; $('dica').style.opacity = t ? 1 : 0; if (ms) relogioDica = setTimeout(() => { $('dica').style.opacity = 0; }, ms); }
function botoes() { const l = fase === 'livre'; $('b-lacre').hidden = fase !== 'lacre'; $('b-juntar').hidden = fase !== 'pedacos'; $('b-queimar').hidden = !l || noEditor || !atual?.v('queimavel'); for (const i of ['b-virar', 'b-menos', 'b-mais']) $(i).hidden = !l && fase !== 'lacre'; $('b-ler').hidden = !l || noEscuro(); $('b-novo').hidden = !l; cinto(); const ac = $('b-acoes'), foco = [...ac.children].indexOf(document.activeElement); ac.replaceChildren(...((l && atual?.acoes?.()) || []).map(([t, f, no, rot]) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.disabled = !!no; if (rot) { b.setAttribute('aria-label', rot); b.className = 'num'; } b.onclick = () => f(); return b; })); if (foco >= 0) ac.children[foco]?.focus({ preventScroll: true }); document.body.style.setProperty('--bh', ($('barra').offsetHeight || 44) + 'px'); }
// os ícones no canto: o que o jogador carrega, a tecla de cada um e a carga
function cinto() { const l = fase === 'livre'; for (const [t, i, on] of [['lan', 'b-luz', lanternaLigada], ['uv', 'b-uv', uvLigada]]) { const b = $(i), c = carga(t); b.hidden = !l || !tem(t); b.setAttribute('aria-pressed', on); b.classList.toggle('vazia', c <= 0); b.lastElementChild.hidden = !posse?.bateria; b.lastElementChild.firstElementChild.style.width = Math.ceil(c * 100) + '%'; b.title = `${NOMES[t]}: tecla ${TECLA[t]}`; } }
function ligar(t) {
  if (fase !== 'livre' || !tem(t)) return; const uv = t === 'uv', ja = uv ? uvLigada : lanternaLigada;
  if (!ja && carga(t) <= 0) { S.clique(); dica('Sem bateria. Só o mestre pode recarregar.', 4000); return; }
  lanternaLigada = !uv && !ja; uvLigada = uv && !ja; if (uv) S.zumbido(); else S.clique();
  if (ja) { luzes(salaApagada(), 0, 500); dica(''); } else if (uv) { luzes(0, 0, 420, 1); dica('Passe a luz pela frente e pelo verso.', 4500); } else luzes(0, 1, 160); botoes();
}
function gastar(dt) { const t = lanternaLigada ? 'lan' : uvLigada ? 'uv' : ''; if (!t || !posse?.bateria || noEditor) return; const a = carga(t), n = Math.max(0, a - dt / 60000 / posse.bateria); posse.carga[t] = n; if (Math.ceil(a * 100) !== Math.ceil(n * 100)) { cinto(); gastou(t, n); } if (!n && fase === 'livre') { ligar(t); dica('A bateria acabou.', 5000); } }
// o mestre entregou, tirou ou recarregou com uma pista aberta
function mochila(n) { const a = posse; if (fase === 'mesa' || fase === 'item' || !a || !n) return false; posse = n; if (fase !== 'livre') return false; let nova = false; if (lanternaLigada && !n.lan) { lanternaLigada = false; luzes(salaApagada(), 0, 300); } if (uvLigada && !n.uv) { uvLigada = false; luzes(salaApagada(), 0, 300); }
  for (const t of ['lan', 'uv']) if (n[t] && !a[t]) { nova = true; S.metal(.3); S.achado(); dica(`Você recebeu: ${NOMES[t]}. Tecla ${TECLA[t]}.`, 7000); const b = $(t === 'uv' ? 'b-uv' : 'b-luz'); b.classList.remove('nova'); void b.offsetWidth; b.classList.add('nova'); } else if (!n[t] && a[t]) { nova = true; dica(`O mestre pegou a ${NOMES[t].toLowerCase()} de volta.`, 5000); } botoes(); return nova; }
// ---------- item recebido: a lanterna vem do escuro, acende na mão e passa a luz pelo rosto do jogador ----------
async function receber(t, fim = () => {}) {
  S.acordar(); limparTela(); fase = 'anima'; const r = rodada, uv = t === 'uv'; noEditor = false; $('mesa').hidden = true; $('exame').hidden = true; $('ganhou').hidden = true; descartar(atual); atual = null;
  const antesM = mats.splice(0), p = criarLanterna(t); p.mats = mats.splice(0); mats.push(...antesM); p.passo = () => { const f = p.frente(cam); p.acende(p.k, f); $('clarao').style.opacity = p.k * f ** 9 * .95; }; p.k = 0; p.uvItem = uv; p.raiz.visible = false; cena.add(p.raiz); atual = p;
  $('clarao').className = uv ? 'uv' : ''; Object.assign(giro, { x: .5, y: -PI * 1.95, vx: 0, vy: 0, alvoY: null }); zoom.alvo = zoom.v = 1; Object.assign(luz, { sala: 1, lan: 0, geral: 0, uv: 0 }); quadro.w = 4.7; quadro.h = 3.5; A.clima('sala'); A.tocarClima(false); S.ambiente(.12); await R.compileAsync?.(cena, cam); if (r !== rodada) return;
  p.raiz.visible = true; S.batida(.4, 55, .9); const y0 = .55; Object.assign(desvio, { x: 1.4, y: -3.6, z: -2, rz: 2.4 }); clarear(1.25, 1300); if (!calmo) setTimeout(() => r === rodada && S.arrasto(.35), 250);
  await mexe(1500, (k) => { desvio.x = mix(1.4, 0, k); desvio.y = mix(-3.6, y0, k) + Math.sin(k * PI) * .5; desvio.z = mix(-2, 0, k); desvio.rz = mix(2.4, .12, k); giro.y = mix(-PI * 1.95, -PI * 1.12, k); giro.x = mix(.5, .1, k); p.corpo.rotation.x = mix(-7, 0, k); }, saida); if (r !== rodada) return;
  S.metal(.35, 1500); tremer(.25); await pausa(420); if (r !== rodada) return; uv ? S.zumbido() : S.clique(); luzes(uv ? .42 : .5, 0, 200);
  if (!calmo) for (const k of [1, .15, .8, .3]) { p.k = k; await pausa(55); } p.k = 1; await pausa(260); if (r !== rodada) return;
  setTimeout(() => r === rodada && S.anuncio(), 500); await mexe(1900, (k) => { giro.y = mix(-PI * 1.12, -.5, k); desvio.rz = mix(.12, .16, k); }); if (r !== rodada) return; luzes(1, 0, 900); fase = 'item'; giro.alvoY = null;
  $('ganhou-n').textContent = NOMES[t]; $('ganhou-d').replaceChildren(...(uv ? ['Mostra o que foi escrito com tinta invisível. Com uma pista na mão, aperte ', tecla('U'), '.'] : ['Com uma pista na mão, aperte ', tecla('F'), ' para ligar e desligar.'])); $('ganhou').hidden = false; $('ganhou-ok').focus({ preventScroll: true }); S.achado();
  $('ganhou-ok').onclick = async () => { if (fase !== 'item') return; fase = 'anima'; $('ganhou').hidden = true; S.papel(.4, .3); const x = giro.x, y = giro.y, k0 = p.k; S.clique();
    await mexe(700, (k) => { p.k = k0 * Math.max(0, 1 - k * 4); giro.x = mix(x, .3, k); giro.y = mix(y, -.2, k); desvio.x = mix(0, quadro.h * cam.aspect * .52, k); desvio.y = mix(y0, -2.1, k); desvio.z = mix(0, -1.2, k); p.raiz.scale.setScalar(1); p.corpo.scale.setScalar(mix(1, .18, k)); luz.geral = mix(1.25, .2, k); }, queda); if (r !== rodada) return; S.encaixe(); $('clarao').style.opacity = 0; reto(); fim(); };
}
const tecla = (l) => { const k = document.createElement('kbd'); k.textContent = l; return k; };
function limparTela() { rodada++; $('ganhou').hidden = true; $('clarao').style.opacity = 0; troca = null; ritmo = 1; reto(); anims.clear(); legenda(''); $('faixa').classList.remove('vai'); }
function mesa() {
  limparTela(); $('ganhou').hidden = true; $('clarao').style.opacity = 0; fase = 'mesa'; noEditor = false; descartar(atual); atual = null; $('mesa').hidden = false; $('exame').hidden = true; lanternaLigada = uvLigada = false; Object.assign(luz, { sala: 1, lan: 0, geral: 0, uv: 0 }); zoom.alvo = zoom.v = 1; S.ambiente(.05); A.tocarClima(false);
}
const legenda = (t) => { const e = $('legenda'); e.classList.remove('vem'); if (t) { void e.offsetWidth; e.textContent = t; e.classList.add('vem'); } };
// mostra uma pista do jeito que o jogador vê. É por aqui que o site vai chamar.
async function mostrar(d, op = {}) {
  S.acordar(); limparTela(); fase = 'anima'; const r = rodada; noEditor = !!op.editor; posse = op.posse || null; gastou = op.gastou || (() => {}); fez = op.fez || (() => {}); marcando = null; $('mesa').hidden = true; if (!op.quieto) S.batida(.35, 60, .8); $('monta').hidden = false; luz.geral = 0; descartar(atual); atual = null;
  let p; try { await new Promise((ok) => setTimeout(ok, 40)); p = await montar(d); p.raiz.visible = true; await R.compileAsync?.(cena, cam); } catch (e) { console.error(e); $('monta').hidden = true; if (r === rodada) voltar(); return; }
  $('monta').hidden = true; if (r !== rodada) { descartar(p); return; } atual = p; await comecar(op);
}
async function terminar() { // o modelo acabou de se abrir: a pista fica na mão do jogador
  if (instante) { fase = 'livre'; return; } SG.abriu(atual); if (atual.d.louco && atual.v('sanSussurro')) sussurrar(atual); A.revelar(0); if (A.temFim()) mexe(2600, A.revelar);
  if (atual.v('lanterna') && !noEditor) { const r = rodada, acende = tem('lan') && carga('lan') > 0; S.batida(.3, 90, .4); await luzes(0, 0, 260); await pausa(550); if (r !== rodada) return;
    if (acende) { lanternaLigada = true; S.clique(); luz.lan = 1; fase = 'livre'; botoes(); dica('A luz caiu. Mova a lanterna e arraste para girar.', 6500); }
    else { fase = 'livre'; botoes(); dica(tem('lan') ? 'A luz caiu, e a sua lanterna está sem bateria.' : 'A luz caiu. Sem uma lanterna, não dá para ler.', 9000); luzes(VULTO, 0, 2600); } }
  else { fase = 'livre'; botoes(); dica(atual.dica || 'Arraste para girar e ver o verso. ' + (matchMedia('(pointer:coarse)').matches ? 'Use dois dedos para aproximar.' : 'Use a roda do mouse para aproximar.'), 7000); }
}
// quem está com a sanidade baixa ouve vozes enquanto olha
async function sussurrar(p) { const r = rodada; while (r === rodada && atual === p) { await pausa(3500 + Math.random() * 5000); if (r === rodada && !document.hidden) { S.sussurro(1.2 + Math.random() * 1.8, .8); if (!calmo) await mexe(900, (t) => { $('vulto').style.opacity = Math.sin(t * PI) * .22; }); } } }
// pista rasgada: os pedaços caem na mesa e o jogador junta
async function pedacos(p, r) {
  p.raiz.visible = false; if (!await SG.juntar(p, () => innerWidth / innerHeight) || r !== rodada) return false; const M = SG.mesa; quadro.w = M.w; quadro.h = M.h; fase = 'pedacos'; botoes(); S.papel(1, .9); const fim = new Promise((ok) => { M.fim = ok; });
  for (const a of M.pecas) { a.g.position.set(a.x * .3, a.y * .3 + .4, 2.6 + a.i * .2); a.g.rotation.z = a.gira * 4; } M.livre = true; await clarear(1, 900); if (r !== rodada) return false; dica('Arraste os pedaços e encoste um no outro. Quando servem, eles grudam.'); await fim; if (r !== rodada) return false;
  dica(''); fase = 'anima'; botoes(); S.anuncio(); await clarear(0, 500); if (r !== rodada) return false; SG.sumirMesa(); instante = true; S.mudo(true); try { p.zerar(); await p.entrar(); await p.posar?.(''); } finally { instante = false; S.mudo(false); } anims.clear(); tremor = 0; p.montou = true; p.raiz.visible = true; fase = 'anima'; luz.sala = 1; luz.geral = 0; fez('montou'); S.papel(.7, .5); clarear(1, 900); return true;
}
async function comecar(op = {}) {
  const r = rodada, p = atual, v = p.v; p.limpar?.(); p.zerar(); fase = 'anima'; lanternaLigada = uvLigada = false; SG.comecou(p); $('vulto').style.opacity = 0; Object.assign(giro, { x: 0, y: 0, vx: 0, vy: 0, alvoY: null }); zoom.alvo = zoom.v = 1; luz.sala = 1; luz.lan = 0; luz.uv = 0; luz.geral = 0; $('exame').hidden = false; botoes(); dica(''); S.ambiente(.12); A.clima(v('ambiente')); A.tocarClima(true); if (!noEditor) canvas.focus({ preventScroll: true });
  if (v('faixa') && !noEditor) { $('faixa-t').textContent = p.d.nome || D.MODELOS[p.nome].nome; $('faixa').classList.add('vai'); S.anuncio(); await mexe(2100, () => {}); if (r !== rodada) return; $('faixa').classList.remove('vai'); } else await mexe(300, () => {});
  if (p.pedacos && !noEditor && !p.montou && !p.d.feitos?.montou) { if (await pedacos(p, r)) await terminar(); return; }
  ritmo = v('ritmo') / 100; const toca = entradas[v('entrada')]; troca = toca ? { toca } : null; await p.entrar(); troca = null; if (r !== rodada) return; reto(); if (fase !== 'lacre') await terminar(); ritmo = 1;
}
// o editor pede a pista de novo a cada mudança: ela já nasce aberta, no mesmo ângulo
let pedido = 0;
async function refazer(d, campo, so) { // so: só muda a pose, sem montar de novo
  const my = ++pedido; let p = so ? atual : null; if (so && !p) return false; if (!so) try { p = await montar(d); } catch (e) { console.error(e); return false; } if (my !== pedido || !noEditor) { if (!so) descartar(p); return false; }
  limparTela(); const velho = atual; if (velho !== p) velho?.limpar?.(); else p.limpar?.(); atual = p; P.usar(p.estilo); instante = true; S.mudo(true);
  try { p.zerar(); await p.entrar(); await p.posar?.(String(campo || '').replace(/^s_/, '')); if (/^(uv|det)/.test(campo || '') && d.modelo === 'livro') { const k = /^uv/.test(campo) ? p.uvParte : +String(p.v('detPonto')).split(',')[3] || 0; await p.posar('paginas:' + k * 2); } SG.comecou(p); SG.abriu(p); } finally { instante = false; S.mudo(false); } anims.clear(); tremor = 0; const uvAgora = /^uv/.test(campo || '') && p.v('uv'); Object.assign(luz, { sala: uvAgora ? 0 : 1, lan: 0, geral: 1, uv: uvAgora ? 1 : 0 }); lanternaLigada = false; uvLigada = !!uvAgora; marcando = null; p.campo = campo; fase = 'livre'; p.raiz.visible = true; A.clima(p.v('ambiente')); A.tocarClima(true); A.revelar(A.temFim() ? 1 : 0); if (velho !== p) descartar(velho); botoes(); dica(''); return true;
}
const lado = (verso) => { giro.alvoY = Math.round((giro.y - (verso ? PI : 0)) / (2 * PI)) * 2 * PI + (verso ? PI : 0); giro.vx = giro.vy = 0; };
let voltar = mesa; const area = { w: 0, h: 0, aw: 0, ah: 0 };
// foto pequena da pista, para a lista do mestre
function retrato(w = 480, h = 360) { passo(1); desenhar(); const c = document.createElement('canvas'); c.width = w; c.height = h; const iw = innerWidth - area.aw, ih = innerHeight - area.ah, e = canvas.width / innerWidth, q = Math.min(iw / w, ih / h) * .86, a = w * q, b = h * q; c.getContext('2d').drawImage(canvas, (iw - a) / 2 * e, (ih - b) / 2 * e, a * e, b * e, 0, 0, w, h); return c.toDataURL('image/jpeg', .82); }
$('volta').onclick = async () => { limparTela(); $('exame').hidden = true; fase = 'anima'; S.papel(.5, .3); atual?.limpar?.(); await clarear(0, 400); voltar(); };
$('b-lacre').onclick = () => { if (fase === 'lacre') atual.quebrar(); };
const virar = () => { if (fase !== 'livre' && fase !== 'lacre') return; giro.alvoY = (Math.round((giro.alvoY ?? giro.y) / PI) + 1) * PI; giro.vx = giro.vy = 0; S.papel(.35, .35); };
$('b-virar').onclick = virar;
$('b-luz').onclick = () => ligar('lan'); $('b-uv').onclick = () => ligar('uv');
addEventListener('keydown', (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || document.querySelector('dialog[open]')) return; const t = { f: 'lan', u: 'uv' }[e.key.toLowerCase()]; if (!t) return; if (fase === 'item') { if (t === (atual.uvItem ? 'uv' : 'lan')) { atual.k = atual.k ? 0 : 1; S.clique(); } } else ligar(t); });
$('b-juntar').onclick = () => SG.encaixar();
{ const b = $('b-queimar'); let certeza = 0; b.onclick = () => { if (!certeza) { b.textContent = 'Queimar mesmo?'; certeza = setTimeout(() => { certeza = 0; b.textContent = 'Queimar'; }, 3500); return; } clearTimeout(certeza); certeza = 0; b.textContent = 'Queimar'; if (fase !== 'livre') return; fase = 'fogo'; giro.alvoY = Math.round(giro.y / (2 * PI)) * 2 * PI; zoom.alvo = 1; lanternaLigada = uvLigada = false; botoes(); dica(''); atual.limpar?.(); luzes(.3, 0, 900); fez('queimou'); const r = rodada; SG.queimar(() => { if (r === rodada) $('volta').click(); }); }; }
$('b-mais').onclick = () => { zoom.alvo = lim(zoom.alvo * 1.35, 1, 4); }; $('b-menos').onclick = () => { zoom.alvo = lim(zoom.alvo / 1.35, 1, 4); };
$('b-novo').onclick = async () => { limparTela(); fase = 'anima'; botoes(); atual.limpar?.(); await clarear(0, 400); comecar(); };
$('som').onclick = () => { const l = S.alternar(); $('som').setAttribute('aria-pressed', l); $('som').textContent = l ? 'Som ligado' : 'Som desligado'; };
$('b-ler').onclick = () => { $('ler-t').textContent = atual.d.nome || D.MODELOS[atual.nome].nome; const c = $('ler-c'); c.replaceChildren(); for (const [t, ps] of [...atual.ler(), ...SG.lerMais(atual)]) { const h = document.createElement('h3'); h.textContent = t; c.append(h); for (const q of ps) { if (!q) continue; const e = document.createElement('p'); e.textContent = q; c.append(e); } } $('ler').showModal(); };
$('ler-x').onclick = () => $('ler').close(); $('ler').onclick = (e) => { if (e.target === $('ler')) $('ler').close(); };

// ---------- mão do jogador ----------
const dedos = new Map(), raio = new T.Raycaster(); let andou = 0, pinca = 0;
const acerta = (o) => { raio.setFromCamera(new T.Vector2(mouse.x, mouse.y), cam); return raio.intersectObject(o, true).length > 0; };
const tocar = () => { raio.setFromCamera(new T.Vector2(mouse.x, mouse.y), cam); const vis = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }; atual.toque(raio.intersectObject(atual.raiz, true).filter((h) => vis(h.object))); };
const ondeMouse = (e) => { mouse.x = e.clientX / innerWidth * 2 - 1; mouse.y = 1 - e.clientY / innerHeight * 2; };
canvas.addEventListener('pointerdown', (e) => { S.acordar(); ondeMouse(e); dedos.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch { } andou = 0; pinca = 0; if (fase === 'pedacos') { SG.dedo.desce(mouse); return; } giro.vx = giro.vy = 0; if (fase !== 'mesa') canvas.classList.add('pega'); });
canvas.addEventListener('pointermove', (e) => {
  ondeMouse(e); const a = dedos.get(e.pointerId);
  if (!a) { canvas.classList.toggle('clica', fase === 'lacre' && acerta(atual.selo)); return; }
  if (fase === 'pedacos') { SG.dedo.move(mouse); return; }
  const dx = e.clientX - a[0], dy = e.clientY - a[1]; a[0] = e.clientX; a[1] = e.clientY; andou += Math.abs(dx) + Math.abs(dy);
  if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinca) zoom.alvo = lim(zoom.alvo * d / pinca, 1, 4); pinca = d; return; }
  if (fase !== 'livre' && fase !== 'lacre' && fase !== 'item') return; if (andou > 4) giro.alvoY = null; const k = .0085 / Math.sqrt(zoom.v); giro.vy = dx * k; giro.vx = dy * k * .8; const e1 = giro.vy, e2 = giro.vx; giro.vy = lim(e1, -.05, .05); giro.vx = lim(e2, -.03, .03); giro.y += e1; giro.x = lim(giro.x + e2, -1.15, 1.15); giro.solto = 0;
});
const solta = (e) => { if (!dedos.delete(e.pointerId)) return; pinca = 0; SG.dedo.solta(); canvas.classList.remove('pega'); if (e.type === 'pointerup' && andou < 8) { if (fase === 'livre' && marcando) { const l = SG.lugar(mouse); if (l) { const f = marcando; marcando = null; f(l.t); } } else if (fase === 'livre' && !noEditor && SG.clique(mouse, uvLigada)) fez('achou'); else if (fase === 'livre' && atual.toque) tocar(); else if (fase === 'lacre' && acerta(atual.selo)) atual.quebrar(); } };
canvas.addEventListener('pointerup', solta); canvas.addEventListener('pointercancel', solta);
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (fase === 'livre' || fase === 'lacre') zoom.alvo = lim(zoom.alvo * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0014)), 1, 4); }, { passive: false });
canvas.addEventListener('dblclick', () => { if (fase === 'livre') zoom.alvo = zoom.alvo > 1.3 ? 1 : 2.4; });
canvas.addEventListener('keydown', (e) => { if (fase !== 'livre' && fase !== 'lacre') return; const m = { ArrowLeft: [0, -.25], ArrowRight: [0, .25], ArrowUp: [-.2, 0], ArrowDown: [.2, 0] }[e.key]; if (m) { giro.alvoY = null; giro.x = lim(giro.x + m[0], -1.15, 1.15); giro.y += m[1]; giro.solto = 0; e.preventDefault(); } else if (e.key === '+' || e.key === '=') $('b-mais').click(); else if (e.key === '-') $('b-menos').click(); else if (e.key === 'Enter') { fase === 'lacre' ? atual.quebrar() : virar(); } });

// ---------- quadro a quadro ----------
const v3 = new T.Vector3(), nz = new T.Vector3(); let antes = 0, tempo = 0, lentos = 0, contados = 0;
export function passo(dt) {
  tempo += dt / 1000; passoAnims(dt); gastar(dt); const s = Math.min(1, dt / 1000 * 7); mouse.sx += (mouse.x - mouse.sx) * s * 1.6; mouse.sy += (mouse.y - mouse.sy) * s * 1.6; zoom.v += (zoom.alvo - zoom.v) * s;
  if (atual) {
    if (!dedos.size) { giro.solto += dt; if (giro.alvoY !== null) { giro.y += (giro.alvoY - giro.y) * s * .75; giro.x += -giro.x * s * .7; if (Math.abs(giro.alvoY - giro.y) < .002) giro.alvoY = null; }
      else { giro.y += giro.vy; giro.x = lim(giro.x + giro.vx, -1.15, 1.15); const a = Math.pow(.9, dt / 16.7); giro.vx *= a; giro.vy *= a; if (fase === 'item' && giro.solto > 900) giro.y += dt * .00022; else if (giro.solto > 700) { const n = Math.round(giro.y / PI) * PI; if (Math.abs(n - giro.y) < .7) giro.y += (n - giro.y) * s * .22; giro.x += -giro.x * s * .22; } } }
    const r = atual.raiz, boia = calmo ? 0 : 1; r.position.set((r.userData.x || 0) + desvio.x, Math.sin(tempo * .9) * .018 * boia + desvio.y, desvio.z); r.rotation.set(giro.x + Math.sin(tempo * .7) * .012 * boia + desvio.rx, giro.y + Math.sin(tempo * .53) * .02 * boia + desvio.ry, desvio.rz); r.scale.setScalar(1);
    r.updateMatrixWorld(); nz.set(0, 0, 1).applyQuaternion(r.quaternion); v3.copy(cam.position).sub(r.position).normalize(); atual.passo?.(nz.dot(v3));
    atual.quadro?.(dt);
  }
  // câmera: enquadra a pista em qualquer tela e, com zoom, segue o mouse
  area.aw += (area.w - area.aw) * s; area.ah += (area.h - area.ah) * s; if (Math.abs(area.w - area.aw) < .5) area.aw = area.w; if (Math.abs(area.h - area.ah) < .5) area.ah = area.h; const lw = innerWidth - area.aw, lh = innerHeight - area.ah, cx = -area.aw / innerWidth, cy = area.ah / innerHeight; if (area.aw || area.ah) cam.setViewOffset(innerWidth, innerHeight, area.aw / 2, area.ah / 2, innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset();
  const an = innerWidth / innerHeight, tg = Math.tan(cam.fov * PI / 360), sob = fase === 'mesa' ? 1.12 : innerWidth < 560 ? 1.28 : 1.16, meia = Math.max(quadro.h / 2 * sob, quadro.w / 2 / (lw / lh)) * innerHeight / lh, d = meia / tg / zoom.v, folga = 1 - 1 / zoom.v;
  const tx = lim((mouse.sx - cx) / (lw / innerWidth) * 1.25, -1, 1) * folga * quadro.w * .5, ty = lim((mouse.sy - cy) / (lh / innerHeight) * 1.25, -1, 1) * folga * quadro.h * .5; pan.x += (tx - pan.x) * s; pan.y += (ty - pan.y) * s; if (fase === 'mesa') pan.x = pan.y = 0;
  tremor *= Math.pow(.9, dt / 16.7); const tb = (Math.random() - .5) * tremor * .09, tc = (Math.random() - .5) * tremor * .09, desce = fase === 'mesa' ? 0 : -(sob - 1) * quadro.h * .35 / zoom.v;
  cam.position.set(pan.x + tb, pan.y + tc + desce, d + .15); cam.lookAt(pan.x + tb * .5, pan.y + tc * .5 + desce, 0);
  // luz
  const g = luz.geral * (tremor > .35 && Math.random() > .55 ? .25 : 1), sa = luz.sala * g, q = A.quadro(dt, g, mix(.35, 1, luz.sala)); luzEnv = sa + luz.lan * g * .05; hemi.color.copy(q.hemi); chave.color.copy(q.chave); hemi.intensity = mix(.018, .55, luz.sala) * g * q.kh + q.clarao * .5; contra.intensity = .35 * sa * q.kc + q.clarao; chave.intensity = 3.1 * sa * q.kc + q.clarao * 3.2; luzEnv = Math.max(luzEnv * Math.min(1.1, q.kc), q.clarao * .8); chave.castShadow = luz.sala > .02 || q.clarao > .02; chave.position.set(-3 + mouse.sx * 1.6 + q.fx, 4.4 + mouse.sy + q.fy, 6.5); for (const m of atual?.mats || []) m.envMapIntensity = m.userData.env * luzEnv;
  const fraca = !calmo && (lanternaLigada || uvLigada) && carga(uvLigada ? 'uv' : 'lan') < .12 ? (Math.sin(tempo * 13) * Math.sin(tempo * 5.1) > .35 ? .25 : .7) : 1, pisca = fraca * (calmo ? 1 : .96 + .04 * Math.sin(tempo * 31) * Math.sin(tempo * 7.3)); lanterna.intensity = (4.2 * luz.lan + 2.6 * luz.uv) * g * pisca; lanterna.color.lerpColors(AMARELA, VIOLETA, luz.uv); if (luz.uv) { hemi.color.lerp(VIOLETA, luz.uv); hemi.intensity += .1 * luz.uv * g; } const mx = pan.x + (mouse.sx - cx) * d * tg * an, my = pan.y + desce + (mouse.sy - cy) * d * tg; lanterna.position.set(mx * .45 + 1.5, my * .45 - 1.2, 6.2); lanterna.target.position.set(mx, my, 0); lanterna.angle = mix(.2, .1, folga); lanterna.castShadow = parede.receiveShadow = luz.lan + luz.uv > .01; const nu = noEditor && uvLigada && !dedos.size; if (nu) { lanterna.target.position.set(0, 0, 0); lanterna.angle = .34; } SG.quadro(dt, luz.uv * g, lanterna.target.position, nu ? 9 : mix(1.55, .8, folga), noEditor, noEditor && (marcando || /^det/.test(atual?.campo || '')));
}
export function desenhar() { R.render(cena, cam); }
function laco(t) { requestAnimationFrame(laco); if (document.hidden || (fase === 'mesa' && !anims.size)) { antes = t; return; } const dt = Math.min(50, t - antes || 16); const real = t - antes; antes = t; passo(dt); desenhar();
  if (contados < 90 && tempo > 1) { contados++; if (real > 34) lentos++; if (contados === 90 && lentos > 45) { R.setPixelRatio(1); chave.shadow.mapSize.set(1024, 1024); chave.shadow.map?.dispose(); chave.shadow.map = null; R.shadowMap.type = T.PCFShadowMap; } } }
function tamanho() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }

// ---------- começo ----------
async function comeco() {
  const falha = (m) => { $('espera-t').textContent = m; };
  if (!R) return falha('Este navegador está sem suporte a 3D. Ligue a aceleração de vídeo nas configurações dele e abra de novo.');
  try { const barra = document.querySelector('#espera i span');
    await Promise.all([P.carregar(comum, (v) => { barra.style.width = v * 100 + '%'; }),
      Promise.race([Promise.all(["40px 'Homemade Apple'", "40px 'Special Elite'", "40px 'Nothing You Could Do'", "700 40px Caveat", '600 40px Inter', '400 40px Inter'].map((f) => document.fonts.load(f, 'Tomás não às ª'))), new Promise((r) => setTimeout(r, 6000))]).catch(() => {})]);
    palco(); SG = segredos({ cena, cam, tex, papelMat, mats, anda: (...a) => mexe(...a), pausa, luz, legenda, lim, calmo, botoes, instante: () => instante }); const K = { leitor: D.leitor, legenda, sopro: (...a) => instante || A.sopro(...a), T, Folha, papelMat, tex, mats, anda, espera, acender, enquadrar, luzes, luz, tremer, giro, zoom, dica, botoes, mix, lim, repetir, caixaR, metalMat, saida }; criarLanterna = deLanterna(K); Object.assign(fabrica, dePapel(K), dePessoa(K), deObjeto(K), deNovos(K));
    addEventListener('resize', tamanho); tamanho(); await editor({ $, D, S, P, receber, mochila, mostrar, refazer, lado, mesa, retrato, recorte, abrirImagem, area, giro, zoom, botoes, LETRAS, aoVoltar: (f) => { voltar = f; }, get atual() { return atual; }, get fase() { return fase; }, marcar: (f) => { marcando = f; }, parte: () => SG.parte() }); $('espera').style.opacity = 0; setTimeout(() => $('espera').remove(), 850);
    if (!window.TESTE) requestAnimationFrame(laco); window.pronto = 1;
  } catch (e) { console.error(e); falha('Não consegui carregar a prévia. Recarregue a página.'); }
}
window.pistas3d = { get atual() { return atual; }, get anims() { return anims.size; }, passo, desenhar, mostrar, receber, mochila, mesa, aoVoltar: (f) => { voltar = f; }, giro, zoom, mouse, luz, area, refazer, D, get SG() { return SG; }, get fase() { return fase; } };
comeco();
