// Luz e visão. Cada lâmpada do mapa tem a sua própria luz, cada token vê só o que as paredes deixam,
// e a lanterna ilumina de verdade, com sombra dos móveis. O que já foi visto fica guardado como memória.
import * as T from '../pistas/three.module.min.js';
const LARG = 1536, ALTU = 1024, SALAS = 32, lim = (v, a, b) => Math.min(b, Math.max(a, v)), v2 = () => new T.Vector2();
const alvo = (tipo, q = 1) => new T.WebGLRenderTarget(LARG * q, ALTU * q, { type: tipo, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, generateMipmaps: false });
const vazia = (r, g, b, a) => { const t = new T.DataTexture(new Uint8Array([r, g, b, a]), 1, 1); t.needsUpdate = true; return t; };
const NADA = vazia(0, 0, 0, 0), TUDO = vazia(255, 255, 255, 255), cam = new T.OrthographicCamera(-.5, .5, .5, -.5, -1, 1), folha = new T.PlaneGeometry(1, 1);
const VERT = 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const passo = (frag, uniforms, extra = {}) => { const s = new T.Scene(), o = new T.Mesh(folha, new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec2 u; ${frag}`, uniforms, depthTest: false, depthWrite: false, ...extra })); o.frustumCulled = false; s.add(o); return s; };
export const LANT = 4, JOG = 4; let M = null, pronto = false;
const lanternas = Array.from({ length: LANT }, () => new T.Vector4()), miras = Array.from({ length: LANT }, () => new T.Vector4());
// o que a página do mapa lê
export const U = { num: { value: TUDO }, den: { value: TUDO }, tocha: { value: NADA }, los: { value: TUDO }, mem: { value: NADA }, cor2: { value: NADA }, temCor: { value: 0 }, amb: { value: 1 }, quem: { value: new T.Vector4(1, 1, 1, 1) }, veu: { value: 0 }, eu: { value: new T.Vector3(0, 0, 0) }, temAlguem: { value: 0 }, uvs: { value: new T.Vector4() }, contorno: { value: Array.from({ length: JOG }, () => new T.Vector4()) }, tam: { value: v2() } };
let rNum, rDen, rLos, rFac, rToc, rMem, rMem2, rPeq;
const uG = { salas: { value: NADA }, peso: { value: new Float32Array(SALAS).fill(1) }, m: { value: null }, q: { value: new T.Vector4() }, cor: { value: new T.Vector3() } }, somaLuz = passo(`uniform sampler2D m,salas; uniform float peso[${SALAS}]; uniform vec4 q; uniform vec3 cor; float sala(vec2 p){ int i=int(texture2D(salas,p).r*255.+.5); for(int j=0;j<${SALAS};j++) if(j==i) return peso[j]; return 1.; } void main(){ vec2 k=clamp(u,.002,.998); float v=texture2D(m,vec2(q.x+k.x*q.z,q.y+k.y*q.w)).r; gl_FragColor=vec4(pow(v,2.6)*cor*sala(u),1.); }`, uG, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
const uT = { fac: { value: null }, alt: { value: NADA }, tam: U.tam, p: { value: lanternas }, d: { value: miras }, liso: { value: 0 } };
const tochas = passo(`uniform sampler2D fac,alt; uniform vec2 tam; uniform vec4 p[${LANT}],d[${LANT}]; uniform float liso;
  float uma(int i,vec4 P,vec4 D,float f){ if(P.z<=.001||f<=.003) return 0.; vec2 x=vec2(u.x,1.-u.y)*tam, v=x-P.xy; float r=length(v); if(r>14.) return 0.; vec2 n=v/max(r,.001); float a=dot(n,D.xy);
    float cone=smoothstep(.862,.905,a)*.72+smoothstep(.925,.992,a)*.85+smoothstep(.45,.95,a)*.07; if(D.z>.5) cone=.8*smoothstep(9.4,5.,r); /* lampião: ilumina em volta, até 9 m */ cone*=smoothstep(.10,.55,r); float corpo=.20*exp(-r*r/.9); float k=(cone*(1./(1.+r*r*.034))*smoothstep(14.,8.,r)+corpo)*P.z*f; if(k<.004) return 0.;
    float h0=texture2D(alt,u).r*2.55, luz=1., s=fract(sin(dot(u,vec2(812.9,478.2)))*4375.); if(h0>1.5) k*=.45; // mão a 1,15 m do chão
    for(int j=0;j<26;j++){ float t=(float(j)+s)/26.; t=t*t; vec2 q=mix(x,P.xy,t); float hq=texture2D(alt,vec2(q.x,tam.y-q.y)/tam).r*2.55, hr=mix(h0+.03,1.15,t); if(distance(q,P.xy)<.28) break; luz=min(luz,1.-smoothstep(.03,.16,hq-hr)); }
    return k*luz; }
  void main(){ vec4 f=texture2D(fac,u); gl_FragColor=vec4(uma(0,p[0],d[0],f.r),uma(1,p[1],d[1],f.g),uma(2,p[2],d[2],f.b),uma(3,p[3],d[3],f.a)); }`, uT, { blending: T.NoBlending });
const uM = { ant: { value: null }, los: { value: null }, num: { value: null }, toc: { value: null }, amb: { value: 1 }, anda: { value: 1 } };
const lembra = passo('uniform sampler2D ant,los,num,toc; uniform float amb,anda; void main(){ vec4 a=texture2D(ant,u), l=texture2D(los,u), t=texture2D(toc,u); vec3 n=texture2D(num,u).rgb*amb; float luz=smoothstep(.012,.05,dot(n,vec3(.3,.59,.11))+dot(t,vec4(1.))*.5); gl_FragColor=max(a,l*max(luz,.0)*anda); }', uM, { blending: T.NoBlending });
const uC = { m: { value: null } }, copia = passo('uniform sampler2D m; void main(){ gl_FragColor=texture2D(m,u); }', uC, { blending: T.NoBlending });
// polígonos de visão
const MAXV = 60000, gLeque = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(MAXV * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('canal', new T.BufferAttribute(new Float32Array(MAXV * 4), 4).setUsage(T.DynamicDrawUsage)); return g; };
const uOlho = { olho: { value: Array.from({ length: JOG }, () => new T.Vector4()) }, tam: U.tam }; // de onde e para onde cada um olha
const leque = (cone) => { const s = new T.Scene(), o = new T.Mesh(gLeque(), new T.ShaderMaterial({ uniforms: cone ? uOlho : {}, vertexShader: 'attribute vec4 canal; varying vec4 c; varying vec2 u; void main(){ c=canal; u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: cone ? 'varying vec4 c; varying vec2 u; uniform vec4 olho[4]; uniform vec2 tam; float ve(vec4 o){ if(abs(o.z)+abs(o.w)<.01) return 1.; vec2 d=vec2(u.x,1.-u.y)*tam-o.xy; float r=length(d); return max(smoothstep(-.45,-.08,dot(d/max(r,.001),o.zw)),smoothstep(1.7,.9,r)); } void main(){ gl_FragColor=c*vec4(ve(olho[0]),ve(olho[1]),ve(olho[2]),ve(olho[3])); }' : 'varying vec4 c; void main(){ gl_FragColor=c; }', depthTest: false, depthWrite: false, transparent: true, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor })); o.frustumCulled = false; s.add(o); return { s, g: o.geometry }; };
let olhos, focos;

function raio(x, y, dx, dy, S) { let m = 60; for (const s of S) { const ex = s[2] - s[0], ey = s[3] - s[1], q = dx * ey - dy * ex; if (q > -1e-9 && q < 1e-9) continue; const ax = s[0] - x, ay = s[1] - y, t = (ax * ey - ay * ex) / q; if (t <= 1e-4 || t >= m) continue; const w = (ax * dy - ay * dx) / q; if (w >= -1e-6 && w <= 1 + 1e-6) m = t; } return m; }
function poligono(x, y, passa) { // até onde dá para ver a partir de x,y. passa: quanto da parede aparece
  const S = M.muros, a = []; for (const s of S) for (let i = 0; i < 4; i += 2) { const k = Math.atan2(s[i + 1] - y, s[i] - x); a.push(k - 1e-4, k, k + 1e-4); } for (let i = 0; i < 48; i++) a.push(i / 48 * 2 * Math.PI - Math.PI); a.sort((p, q) => p - q);
  const cx = M.w / 2, cy = M.h / 2; return a.map((k) => { const dx = Math.cos(k), dy = Math.sin(k), t = raio(x, y, dx, dy, S), px = x + dx * t, py = y + dy * t; if (t > 50 || !passa) return [px, py]; const sx = (px - cx) * M.incl, sy = (py - cy) * M.incl, p = .13 + Math.max(0, sx * dx + sy * dy); return [px + dx * p, py + dy * p]; }); // a parede alta aparece inclinada para fora no desenho
}
function enche(L, fontes, passa) { // fontes: [x, y, canal, penumbra]
  const P = L.g.attributes.position, C = L.g.attributes.canal; let n = 0; const N = passa ? 5 : 4;
  for (const [x, y, c, r] of fontes) for (let i = 0; i < N; i++) { const a = i * 2 * Math.PI / N + .4, ox = x + Math.cos(a) * r, oy = y + Math.sin(a) * r, livre = passaLuz(x, y, ox, oy), X = livre ? ox : x, Y = livre ? oy : y, g = poligono(X, Y, passa); for (let k = 0; k < g.length && n + 3 <= MAXV; k++) for (const q of [[X, Y], g[k], g[(k + 1) % g.length]]) { P.setXY(n, q[0] / M.w * 2 - 1, 1 - q[1] / M.h * 2); C.setXYZW(n, c === 0 ? 1 / N : 0, c === 1 ? 1 / N : 0, c === 2 ? 1 / N : 0, c === 3 ? 1 / N : 0); n++; } }
  P.needsUpdate = C.needsUpdate = true; L.g.setDrawRange(0, n);
}
export const passaLuz = (x, y, lx, ly) => { if (!M) return true; for (const [a, b, c, d] of M.muros) { const q = (p, r, s, t, u, v) => (s - p) * (v - r) - (t - r) * (u - p); if (q(x, y, lx, ly, a, b) * q(x, y, lx, ly, c, d) < 0 && q(a, b, c, d, x, y) * q(a, b, c, d, lx, ly) < 0) return false; } return true; };
// quem anda não atravessa parede: vai em passos curtos e escorrega nela
export function caminha(de, ate, r = .27) { if (!M) return ate; const d = Math.hypot(ate.x - de.x, ate.y - de.y), n = Math.max(1, Math.ceil(d / .09)); let x = de.x, y = de.y; const px = (ate.x - de.x) / n, py = (ate.y - de.y) / n; for (let i = 0; i < n; i++) { x += px; y += py; for (let v = 0; v < 3; v++) for (const [a, b, c, e] of M.anda) { const ex = c - a, ey = e - b, t = lim(((x - a) * ex + (y - b) * ey) / (ex * ex + ey * ey || 1), 0, 1), qx = x - a - ex * t, qy = y - b - ey * t, l = Math.hypot(qx, qy), k = r + .11; if (l < k && l > 1e-6) { x += qx / l * (k - l); y += qy / l * (k - l); } } } return { x, y }; }

export function monta() { rNum = alvo(T.HalfFloatType, .5); rDen = alvo(T.HalfFloatType, .5); rToc = alvo(T.HalfFloatType, .75); rLos = alvo(T.UnsignedByteType, .75); rFac = alvo(T.UnsignedByteType, .75); rMem = alvo(T.UnsignedByteType, .5); rMem2 = alvo(T.UnsignedByteType, .5); rPeq = new T.WebGLRenderTarget(192, 144, { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }); olhos = leque(true); focos = leque(); pronto = true; }
const imagem = (f) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = f; });
export async function abre(m, d, textura) { // junta o que o mapa tem de luz; mapas trazidos de fora não têm nada disso
  const r = { w: m.w, h: m.h, olho: d.olho || 34, incl: 2.45 / (d.olho || 34), muros: d.paredes || [], paredes: d.paredes || [], vaos: d.vaos || [], portas: (d.folhas || []).map((p) => ({ x: p.x, y: m.h - p.y, w: p.w, a: p.ang * Math.PI / 180, abre: p.abre * Math.PI / 180, k: 0, alvo: 0, v: 1, treme: 0 })), lampadas: (d.luzes || []).map((l, i) => ({ x: l[0], y: l[1], g: (d.chaveDaLuz || [])[i] })), chaves: d.chaves || [], grupos: null, cpu: null, cor: null, alt: null, atlas: null };
  if (d.atlas) { const [c, a, l, i] = await Promise.all([textura(m.cor), textura(m.altura), textura(m.luzes), imagem(m.luzes)]); l.generateMipmaps = false; l.minFilter = T.LinearFilter; r.cor = c; r.alt = a; r.atlas = l; const { c: C, l: L, g } = d.atlas; r.grupos = g.map((k, n) => ({ q: new T.Vector4(n % C / C, 1 - ((n / C | 0) + 1) / L, 1 / C, 1 / L), max: k.max, cor: k.cor }));
    if (i) { const w = 96, h = 72, t = document.createElement('canvas'); t.width = w * C; t.height = h * L; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, t.width, t.height); r.cpu = { w, h, v: g.map((k, n) => { const p = x.getImageData(n % C * w, (n / C | 0) * h, w, h).data, o = new Float32Array(w * h); for (let j = 0; j < o.length; j++) o[j] = (p[j * 4] / 255) ** 2.6 * k.max; return o; }) }; } }
  comodos(r); return r;
}
let vez = 0, nivel = [], sujoLuz = true, sujoVis = true, marcaVis = '', marcaToc = '', memSuja = false;
// ---------- portas: cada folha é uma parede que gira, e cada porta fechada separa a luz de dois cômodos
export const ponta = (p, k = p.k) => { const a = p.a + p.abre * k; return { x: p.x + Math.cos(a) * p.w, y: p.y - Math.sin(a) * p.w }; };
const cruzam = (x, y, X, Y, S) => S.some(([a, b, c, d]) => { const q = (p, r, s, t, u, v) => (s - p) * (v - r) - (t - r) * (u - p); return q(x, y, X, Y, a, b) * q(x, y, X, Y, c, d) < 0 && q(a, b, c, d, x, y) * q(a, b, c, d, X, Y) < 0; });
export const GX = 192, GY = 144;
function separa(r, S) { // cada pedaço do mapa que as linhas de S fecham ganha um número
  const id = new Uint8Array(GX * GY).fill(255), cx = (i) => (i + .5) / GX * r.w + .0013, cy = (j) => (j + .5) / GY * r.h + .0017; let n = 0;
  const enche = (i0, k) => { const f = [i0]; id[i0] = k; while (f.length) { const o = f.pop(), i = o % GX, j = o / GX | 0; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + u, J = j + v, q = J * GX + I; if (I < 0 || J < 0 || I >= GX || J >= GY || id[q] !== 255 || cruzam(cx(i), cy(j), cx(I), cy(J), S)) continue; id[q] = k; f.push(q); } } };
  for (let o = 0; o < id.length; o++) if (id[o] === 255) enche(o, Math.min(n++, 250)); return { id, n, em: (x, y) => id[lim(y / r.h * GY | 0, 0, GY - 1) * GX + lim(x / r.w * GX | 0, 0, GX - 1)] };
}
const VAO = 2.6; // passagem sem porta até esta largura também separa dois cômodos
function passagens(P) { const o = []; for (const e of [0, 1]) { const f = 1 - e, l = P.filter((p) => Math.abs(p[e] - p[e + 2]) < .01); for (const p of l) { const fim = Math.max(p[f], p[f + 2]); let q = null; for (const s of l) if (Math.abs(s[e] - p[e]) < .06) { const c = Math.min(s[f], s[f + 2]), g = Math.max(s[f], s[f + 2]); if (g > fim + .01 && (!q || c < q)) q = c; } if (q !== null && q > fim && q - fim <= VAO) o.push(e ? [fim - .05, p[1], q + .05, p[1]] : [p[0], fim - .05, p[0], q + .05]); } } return o; }
function comodos(r) { // descobre os cômodos do mapa com todas as portas fechadas
  r.sala = null; r.comodo = null; if (!r.paredes.length) return; const P = r.paredes, xs = P.flatMap((p) => [p[0], p[2]]), ys = P.flatMap((p) => [p[1], p[3]]), a = Math.min(...xs) + .11, b = Math.min(...ys) + .11, c = Math.max(...xs) - .11, d = Math.max(...ys) - .11;
  const S = [...P, [a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b], ...r.portas.map((p) => { const q = ponta(p, 0); return [p.x, p.y, q.x, q.y]; })];
  r.comodo = separa(r, [...S, ...passagens(P), ...r.vaos]); r.fora = r.comodo.em(0, 0); if (!r.portas.length || !r.grupos) return; const { id, n: cont, em } = separa(r, S), n = Math.min(cont, SALAS); for (let o = 0; o < id.length; o++) id[o] = Math.min(id[o], SALAS - 1);
  r.sala = id; r.nSalas = n; r.em = em; r.liga = r.portas.map((p) => { const q = ponta(p, 0), mx = (p.x + q.x) / 2, my = (p.y + q.y) / 2, nx = -(q.y - p.y) / p.w * .3, ny = (q.x - p.x) / p.w * .3; return [em(mx + nx, my + ny), em(mx - nx, my - ny)]; }); r.casa = r.grupos.map((_, i) => r.lampadas.filter((l) => l.g === i - 1).map((l) => em(l.x, l.y)));
  const px = new Uint8Array(GX * GY * 4); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) px[((GY - 1 - j) * GX + i) * 4] = id[j * GX + i]; r.texSalas = new T.DataTexture(px, GX, GY); r.texSalas.needsUpdate = true; pesaSalas(r);
}
function pesaSalas(r) { // quanto da luz de cada lâmpada chega em cada cômodo, pelo caminho mais aberto
  if (!r.sala) return; r.peso = r.grupos.map((_, g) => { const w = new Float32Array(SALAS).fill(g ? 0 : 1); if (!g) return w; for (const s of r.casa[g]) w[s] = 1; for (let v = 0; v < r.portas.length; v++) r.liga.forEach(([a, b], i) => { const o = Math.min(1, r.portas[i].k * 1.15), m = Math.max(w[a], w[b]) * o; w[a] = Math.max(w[a], m); w[b] = Math.max(w[b], m); }); w[0] = 1; return w.map((x) => .025 + .975 * x); });
}
function poeMuros(r) { r.muros = [...r.paredes, ...r.portas.map((p) => { const q = ponta(p), k = 1 + .03 / p.w; return [p.x - (q.x - p.x) * .03, p.y - (q.y - p.y) * .03, p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k]; })]; r.anda = [...r.paredes, ...r.portas.filter((p) => p.alvo < .5).map((p) => { const q = ponta(p, 0); return [p.x, p.y, q.x, q.y]; })]; }
export const muros = () => M?.muros || [];
export const portas = () => M?.portas || [];
export const olho = () => M?.olho || 34; // altura da câmera que desenhou o mapa
let aoFechar = null; export const quandoFechar = (f) => { aoFechar = f; };
export function mexePorta(i, aberta, jeito = '') { const p = M?.portas[i]; if (!p) return; p.alvo = aberta ? 1 : 0; p.v = jeito === 'forte' ? 7 : jeito === 'ja' ? 1e6 : 1.15; p.forte = jeito === 'forte'; if (jeito === 'ja') p.k = p.alvo; poeMuros(M); pesaSalas(M); sujoLuz = sujoVis = true; }
export const sacode = (i) => { const p = M?.portas[i]; if (p) p.treme = .55; };
function andaPortas(dt) { let m = false; M.portas.forEach((p, i) => { if (p.treme > 0) p.treme = Math.max(0, p.treme - dt); if (p.k === p.alvo) return; m = true; const v = p.v * dt * (p.forte ? 1 : .35 + 2.2 * Math.sqrt(Math.max(0, p.k * (1 - p.k)))); p.k = p.alvo > p.k ? Math.min(p.alvo, p.k + v) : Math.max(p.alvo, p.k - v); if (p.k === 0) aoFechar?.(i, p.forte); }); if (m) { poeMuros(M); pesaSalas(M); sujoLuz = sujoVis = true; } }
export function usa(r, memoria) { // troca de mapa
  poeMuros(r); uG.salas.value = r.texSalas || NADA; M?.texSalas?.dispose();
  for (const k of ['cor', 'alt', 'atlas']) M?.[k]?.dispose(); M = r; U.tam.value.set(r.w, r.h); U.cor2.value = r.cor || NADA; U.temCor.value = r.cor ? 1 : 0; uT.alt.value = r.alt || NADA; uG.m.value = r.atlas; sujoLuz = sujoVis = true; marcaVis = marcaToc = ''; nivel = []; carregaMem = memoria || 'zera'; U.num.value = U.den.value = r.grupos ? null : TUDO; if (r.grupos) { U.num.value = rNum.texture; U.den.value = rDen.texture; } U.tocha.value = rToc.texture; U.los.value = rLos.texture; U.mem.value = rMem.texture; denPronto = false;
}
let carregaMem = null, denPronto = false;
export const noOlhar = (ox, oy, dir, x, y) => { const d = Math.hypot(x - ox, y - oy); return d < 1.4 || ((x - ox) * Math.cos(dir) + (y - oy) * Math.sin(dir)) / d > -.26; }; // o personagem não enxerga pelas costas, só percebe o que está bem perto
export const nivelDe = (i) => i === undefined ? 1 : nivel[i + 1] ?? 1;
export const chaves = () => M?.chaves || [];
function pinta(R, cena, onde, limpa = true) { R.setRenderTarget(onde); if (limpa) { R.setClearColor(0, 0); R.clear(true, false, false); } R.render(cena, cam); }
const CHEIO = new Float32Array(SALAS).fill(1);
function soma(R, onde, pesos, cheia) { R.setRenderTarget(onde); R.setClearColor(0, 0); R.clear(true, false, false); M.grupos.forEach((g, i) => { const p = pesos[i]; if (p <= .0005) return; uG.peso.value = M.peso && !cheia ? M.peso[i] : CHEIO; uG.q.value.copy(g.q); uG.cor.value.set(...g.cor).multiplyScalar(g.max * p); R.render(somaLuz, cam); }); }
// olhar: [{x,y,canal}]  luzes: [{x,y,dir,forca}]  acesas: por chave  amb: luz geral (mapas sem lâmpadas)
export function quadro(R, dt, tempo, { olhar, tochas: L, acesas, geral, calmo, guarda }) {
  if (!pronto || !M) return; const cor = R.getClearColor(new T.Color()).clone(), al = R.getClearAlpha(), auto = R.autoClear; R.autoClear = false; let mudou = false; andaPortas(dt);
  U.amb.value += ((M.grupos ? 1 : geral ? 1 : .07) - U.amb.value) * (1 - Math.exp(-dt * 7)); uM.amb.value = M.grupos ? 1 : U.amb.value;
  if (M.grupos) { if (!denPronto) { soma(R, rDen, M.grupos.map(() => 1), true); denPronto = true; }
    let mexe = sujoLuz; const pesos = M.grupos.map((g, i) => { if (!i) return 1; const c = M.chaves[i - 1], on = acesas[i - 1] === false ? 0 : 1, a = nivel[i] ?? on, k = a + (on - a) * (1 - Math.exp(-dt * (on ? 16 : 9))); nivel[i] = Math.abs(k - on) < .004 ? on : k; if (nivel[i] !== a) mexe = mudou = true; const fogo = calmo ? 0 : c.tipo === 'lareira' || c.tipo === 'caldeira' ? .11 : c.tipo === 'vela' || c.tipo === 'candelabro' ? .07 : 0; if (fogo && nivel[i] > .01) mexe = true; return nivel[i] * (1 + fogo * (Math.sin(tempo * 7.3 + i * 3) * .4 + Math.sin(tempo * 13.1 + i * 5) * .35 + Math.sin(tempo * 2.7 + i) * .25)); });
    if (mexe && (sujoLuz || mudou || (vez = (vez + dt * 20)) >= 1)) { soma(R, rNum, pesos); vez = 0; } sujoLuz = false; }
  uM.num.value = M.grupos ? rNum.texture : TUDO;
  if (carregaMem) { R.setRenderTarget(rMem); R.setClearColor(0, 0); R.clear(true, false, false); if (carregaMem !== 'zera') { const t = descomprime(carregaMem); if (t) { uC.m.value = t; pinta(R, copia, rMem); t.dispose(); } } carregaMem = null; mudou = true; }
  let virou = false; for (const o of olhar) { const v = uOlho.olho.value[o.canal], x = o.dir === null ? 0 : Math.cos(o.dir), y = o.dir === null ? 0 : Math.sin(o.dir); if (Math.abs(v.z - x) + Math.abs(v.w - y) > .003) virou = true; v.set(o.x, o.y, x, y); }
  const mv = olhar.map((o) => `${o.canal}:${o.x.toFixed(2)},${o.y.toFixed(2)}`).join('|'); if (mv !== marcaVis || sujoVis) { marcaVis = mv; enche(olhos, olhar.map((o) => [o.x, o.y, o.canal, .13]), true); virou = true; } if (virou) { pinta(R, olhos.s, rLos); mudou = true; }
  const mf = L.map((o) => `${o.x.toFixed(2)},${o.y.toFixed(2)}`).join('|'); if (mf !== marcaToc || sujoVis) { marcaToc = mf; enche(focos, L.map((o, i) => [o.x, o.y, i, .05]), true); pinta(R, focos.s, rFac); mudou = true; }
  sujoVis = false; let mt = false; for (let i = 0; i < LANT; i++) { const o = L[i], p = lanternas[i], d = miras[i], x = o ? Math.cos(o.dir) : 1, y = o ? Math.sin(o.dir) : 0, f = o ? o.forca : 0, nx = o ? o.x : 0, ny = o ? o.y : 0; U.uvs.value.setComponent(i, o?.uv ? 1 : 0); if (d.z !== (o?.todo ? 1 : 0) || p.w !== (o?.uv ? 1 : 0) || Math.abs(p.z - f) > .002 || f > 0 && (Math.abs(d.x - x) + Math.abs(d.y - y) > .0008 || Math.abs(p.x - nx) + Math.abs(p.y - ny) > .002)) mt = true; p.set(nx, ny, f, o?.uv ? 1 : 0); d.set(x, y, o?.todo ? 1 : 0, 0); }
  if (mt || mudou) { uT.fac.value = rFac.texture; pinta(R, tochas, rToc); mudou = true; }
  if (mudou && guarda) { uM.ant.value = rMem.texture; uM.los.value = rLos.texture; uM.toc.value = rToc.texture; pinta(R, lembra, rMem2); [rMem, rMem2] = [rMem2, rMem]; U.mem.value = rMem.texture; memSuja = true; }
  R.setRenderTarget(null); R.setClearColor(cor, al); R.autoClear = auto;
}
// memória guardada bem pequena: 192 x 144, um bit por jogador
export function memoria(R) { if (!memSuja || !M || carregaMem) return null; memSuja = false; const cor = R.getClearColor(new T.Color()).clone(), al = R.getClearAlpha(); uC.m.value = rMem.texture; pinta(R, copia, rPeq); const b = new Uint8Array(192 * 144 * 4); R.readRenderTargetPixels(rPeq, 0, 0, 192, 144, b); R.setRenderTarget(null); R.setClearColor(cor, al); let s = '', n = 0, v = 0; for (let i = 0; i < b.length; i++) { v = v << 1 | (b[i] > 110 ? 1 : 0); if (++n === 8) { s += String.fromCharCode(v); n = v = 0; } } return btoa(s); }
function descomprime(t) { try { const s = atob(t), b = new Uint8Array(192 * 144 * 4); if (s.length * 8 !== b.length) return null; for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i >> 3) >> (7 - (i & 7)) & 1 ? 255 : 0; const d = new T.DataTexture(b, 192, 144); d.minFilter = d.magFilter = T.LinearFilter; d.needsUpdate = true; return d; } catch { return null; } }
export const esquece = () => { carregaMem = 'zera'; memSuja = true; };
// a mesma conta, num ponto só, para pintar e revelar os tokens
export function noPonto(x, y, L, daMao) {
  const t = [0, 0, 0], a = [0, 0, 0]; let lum = U.amb.value; if (M?.cpu) { const { w, h, v } = M.cpu, s = M.sala ? M.em(x, y) : 0, i = lim(y / M.h * h | 0, 0, h - 1) * w + lim(x / M.w * w | 0, 0, w - 1); M.grupos.forEach((g, n) => { const k = n ? nivel[n] ?? 1 : 1, q = v[n][i]; for (let c = 0; c < 3; c++) { a[c] += q * g.cor[c]; t[c] += q * k * (M.peso ? M.peso[n][s] : 1) * g.cor[c]; } }); lum = t[0] * .3 + t[1] * .59 + t[2] * .11; }
  let toc = 0, uv = 0; for (const o of L) { const dx = x - o.x, dy = y - o.y, r = Math.hypot(dx, dy); if (r > 11) continue; if (r < .3) { if (o.uv) uv += .1 * o.forca; else toc += .16 * o.forca; continue; } const c = (dx * Math.cos(o.dir) + dy * Math.sin(o.dir)) / r, k = o.todo ? .8 * lim((9.4 - r) / 3, 0, 1) : lim((c - .78) / .16, 0, 1); if (k > 0 && passaLuz(o.x, o.y, x, y)) { const q = k * k * (3 - 2 * k) * 1.25 / (1 + r * r * .055) * lim((12 - r) / 5, 0, 1) * o.forca; if (o.uv) uv += q; else toc += q; } }
  return { razao: M?.cpu ? t.map((q, c) => (q + .002) / (a[c] + .002)) : [lum, lum, lum], lum, toc, uv };
}
// ---------- trecho do desenho do mapa que junta tudo
export const GLSL = `uniform sampler2D num,den,tocha,los,mem,cor2; uniform float temCor,amb,veu,temAlguem; uniform vec4 quem,uvs,contorno[${JOG}]; uniform vec3 eu; uniform vec2 tam;
  vec3 ilumina(vec3 I, vec3 a, vec2 u, out float sabe){ vec3 lin=pow(I,vec3(2.2)), al=pow(a,vec3(2.2)); vec3 q=(texture2D(num,u).rgb*amb+.002)/(texture2D(den,u).rgb+.002); lin*=min(q,vec3(1.4));
    vec2 z=1./vec2(560.,400.); vec4 B=texture2D(tocha,u)*.3+(texture2D(tocha,u+z*vec2(1.6,.5))+texture2D(tocha,u+z*vec2(-.5,1.6))+texture2D(tocha,u+z*vec2(-1.6,-.5))+texture2D(tocha,u+z*vec2(.5,-1.6)))*.175; float T=dot(B,1.-uvs), V=dot(B,uvs); T=T*2.5/(1.+T*.62); V=V*2.6/(1.+V*.7); vec2 p=vec2(u.x,1.-u.y)*tam; float perto=eu.z*exp(-dot(p-eu.xy,p-eu.xy)/1.1); vec3 ex=al*(T*vec3(1.42,1.16,.74)+perto*vec3(.10,.12,.16))+vec3(1.,.80,.46)*T*.034+V*(al*vec3(.34,.10,1.25)+vec3(.052,.010,.200)+vec3(.30,.42,1.)*smoothstep(.42,.85,min(a.r,min(a.g,a.b)))*.75); lin*=1.-.45*min(1.,V); lin=1.-(1.-min(lin,vec3(1.)))*exp(-ex*1.25);
    vec3 c=pow(max(lin,vec3(0.)),vec3(1./2.2)); float g=dot(a,vec3(.3,.59,.11)); vec4 L4=texture2D(los,u); float l=min(1.,dot(L4,quem)), me=min(1.,dot(texture2D(mem,u),quem)); sabe=mix(1.,max(l,me),veu);
    vec3 lembranca=vec3(.50,.60,.80)*g*.42*me; vec3 jogador=mix(lembranca,max(c,lembranca*.85),l); vec3 mestre=max(c,a*vec3(.24,.28,.38)); if(veu<.999){ vec4 S=(L4+texture2D(los,u+vec2(.007,.004))+texture2D(los,u+vec2(-.004,.009))+texture2D(los,u+vec2(-.007,-.004))+texture2D(los,u+vec2(.004,-.009)))*.2;
    float alguem=max(max(S.r*min(1.,contorno[0].a),S.g*min(1.,contorno[1].a)),max(S.b*min(1.,contorno[2].a),S.a*min(1.,contorno[3].a))); mestre=mix(mestre,mix(vec3(dot(mestre,vec3(.3,.59,.11))),mestre,.45)*vec3(.50,.56,.70),(1.-alguem)*temAlguem); // o que ninguém vê fica mais frio e escuro
    for(int i=0;i<4;i++){ vec4 k=contorno[i]; if(k.a<1.5) continue; float e=i==0?S.r:i==1?S.g:i==2?S.b:S.a; mestre+=k.rgb*exp(-pow((e*2.-1.)*1.6,2.))*.20*smoothstep(.02,.2,e)*smoothstep(.98,.8,e); }
    } return mix(mestre,jogador,veu); }
  vec3 mapaCom(sampler2D m, vec2 u, out float sabe){ if(veu>.999){ float v=dot(texture2D(los,u)+texture2D(mem,u),quem); if(v<.004){ sabe=0.; return vec3(0.); } } vec3 I=texture2D(m,u).rgb; return ilumina(I,temCor>.5?texture2D(cor2,u).rgb:I,u,sabe); }
  vec3 tinta3(vec3 alb, vec2 u, out float sabe){ vec3 y=alb*1.6*texture2D(den,u).rgb; y=y/(1.+y*.42); return ilumina(pow(clamp(y*1.8,0.,1.),vec3(1./2.2)),pow(alb,vec3(1./2.2))*.9,u,sabe); }`;

// a área em que o personagem procura: o cômodo onde ele está. Mapa sem paredes usa o que ele alcança em volta
const LIVRE = 4;
export function areaDe(x, y) { if (!M) return null; const m = M, s = m.comodo ? m.comodo.em(x, y) : -1, sala = s === m.fora ? -1 : s, perto = (X, Y) => Math.hypot(X - x, Y - y) < LIVRE && passaLuz(x, y, X, Y), em = (X, Y) => sala >= 0 ? m.comodo.em(X, Y) === sala : perto(X, Y);
  return { sala, w: m.w, h: m.h, marca: sala >= 0 ? `s${sala}` : `${x.toFixed(1)},${y.toFixed(1)}`, em, tem: (X, Y) => em(X, Y) || sala >= 0 && [[.2, 0], [-.2, 0], [0, .2], [0, -.2]].some(([a, b]) => em(X + a, Y + b)), // pista encostada na parede vale para o cômodo
    pontos: () => { const o = []; for (let Y = .4; Y < m.h; Y += .75) for (let X = .4; X < m.w; X += .75) if (em(X, Y)) o.push([X, Y]); return o; },
    mascara: () => { let v = new Float32Array(GX * GY); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) if (em((i + .5) / GX * m.w, (j + .5) / GY * m.h)) v[(GY - 1 - j) * GX + i] = 1; for (let n = 0; n < 2; n++) { const w = new Float32Array(v.length); for (let j = 1; j < GY - 1; j++) for (let i = 1; i < GX - 1; i++) { let q = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) q += v[(j + b) * GX + i + a]; w[j * GX + i] = q / 9; } v = w; } const px = new Uint8Array(v.length * 4); v.forEach((q, i) => { px[i * 4] = q * 255; px[i * 4 + 3] = 255; }); return px; } }; }
