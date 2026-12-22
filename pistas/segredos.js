// O que o jogador descobre com as mãos: tinta que só aparece na luz ultravioleta, detalhe escondido, pista rasgada e pista queimada.
// Tudo é feito no espaço da pista (de frente, x e y), por isso serve para qualquer modelo.
import * as T from 'three';
import * as P from './pintura.js';
import * as S from './som.js';
import * as A from './clima.js';
const PI = Math.PI, mix = (a, b, t) => a + (b - a) * t, lim = (v, a, b) => Math.min(b, Math.max(a, v)), INV = "'Nothing You Could Do',cursive";

const VERT = 'varying vec3 vSgR; varying vec3 vSgW; uniform mat4 uSgInv;\n';
const FRAG = `varying vec3 vSgR; varying vec3 vSgW; uniform vec2 uSgTam, uSgFol, uSgFogoP; uniform sampler2D uSgF, uSgV, uSgRas, uSgRab; uniform float uSgUv, uSgTemRas, uSgRabK, uSgFogo, uSgT; uniform vec3 uSgLamp, uSgCor; uniform vec4 uSgPonto;
float sgH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sgN2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(sgH(i), sgH(i + vec2(1., 0.)), f.x), mix(sgH(i + vec2(0., 1.)), sgH(i + vec2(1., 1.)), f.x), f.y); }
`;
const NO_MAPA = `#include <map_fragment>
vec3 sgNo = cross(dFdx(vSgR), dFdy(vSgR)); bool sgFrente = sgNo.z >= 0.; vec2 sgP = vSgR.xy / uSgTam + .5; float sgFr = -1.;
vec4 sgCras = texture2D(uSgRas, vSgR.xy / uSgFol + .5) * uSgTemRas; diffuseColor.rgb = mix(diffuseColor.rgb, sgCras.rgb, sgCras.a);
float sgCrab = texture2D(uSgRab, sgP).a; if (sgFrente && uSgRabK > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .003, .002), min(1., sgCrab * 1.25) * smoothstep(0., .1, uSgRabK * 1.15 - (sgP.x * .35 + (1. - sgP.y) * .65)) * .94);
if (uSgFogo > 0.) { float sgD = distance(vSgR.xy, uSgFogoP) / length(uSgTam); float sgRu = (sgN2(vSgR.xy * 2.6 + 3.) - .5) * .3 + (sgN2(vSgR.xy * 9.) - .5) * .1 + (sgN2(vSgR.xy * 31.) - .5) * .03; sgFr = uSgFogo * 1.35 - .18 - sgD - sgRu; if (sgFr > 0.) discard; diffuseColor.rgb *= mix(.03, 1., smoothstep(.02, .17, -sgFr)); diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.78, .5, .28), diffuseColor.rgb, smoothstep(.1, .3, -sgFr)); }
`;
const NO_FIM = `
vec4 sgT1 = texture2D(uSgF, sgP), sgT2 = texture2D(uSgV, vec2(1. - sgP.x, sgP.y)); float sgLa = 1. - smoothstep(uSgLamp.z * .5, uSgLamp.z, distance(vSgW.xy, uSgLamp.xy));
outgoingLight += sgLa * uSgUv * (dot(diffuseColor.rgb, vec3(.33)) * vec3(.07, .05, .34) + vec3(.004, .002, .02)); outgoingLight += uSgCor * (sgFrente ? sgT1.a : sgT2.a) * sgLa * uSgUv * 1.9;
if (uSgFogo > 0.) outgoingLight += vec3(1., .24, .03) * (5. * smoothstep(-.028, -.002, sgFr) + .8 * smoothstep(-.09, -.02, sgFr)) * (.75 + .5 * sgN2(vSgR.xy * 8. + uSgT * 2.));
if (uSgPonto.w > 0. && (uSgPonto.z > 0.) == sgFrente) { float sgR = distance(vSgR.xy, uSgPonto.xy); outgoingLight += vec3(1., .93, .74) * uSgPonto.w * (smoothstep(.022, .0, abs(sgR - .16)) * step(1., uSgPonto.w) + .5 * exp(-sgR * sgR * 260.) * min(1., uSgPonto.w)); }
#include <opaque_fragment>`;

export default function segredos(K) {
  const { cena, cam, tex, papelMat, mats, anda, pausa, luz, legenda, lim: _, calmo } = K;
  const vazio = (() => { const c = document.createElement('canvas'); c.width = c.height = 4; return new T.CanvasTexture(c); })();
  const fogo = new T.PointLight('#ff7a22', 0, 9, 1.6); cena.add(fogo);
  let p = null, tempo = 0, mesa = null, achando = 0;

  // ---------- desenhos ----------
  const area = (q) => q.face?.() || q.tam;
  function tinta(v, lado, [w, h]) { // texto e símbolo na forma de máscara: a cor vem da luz
    const texto = String(v(lado ? 'uvVerso' : 'uvFrente') || ''), simb = !lado && v('uvComSimbolo'); if (!texto && !simb) return vazio;
    const k = 1100 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), [c, x] = P.tela(W, H), menor = Math.min(W, H); P.semear(577 + lado);
    if (simb) P.sinal(x, 'uvSimbolo', W / 2, texto ? H * .36 : H / 2, menor * (texto ? .56 : .78), '#fff', 1);
    if (texto) { const y = simb ? H * .72 : H * .34; P.bloco(x, texto, W * .13, y + menor * .05, W * .74, H * .93 - y, menor * .105, menor * .165, INV, '#6fffff', 5, .1); }
    const [d, y] = P.tela(W, H); y.filter = `blur(${menor * .014}px)`; y.globalAlpha = .55; y.drawImage(c, 0, 0); y.filter = 'none'; y.globalAlpha = 1; y.drawImage(c, 0, 0); return tex(d);
  }
  function rabisco(t, [w, h]) { const k = 1100 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), [c, x] = P.tela(W, H), m = Math.min(W, H); P.semear(911); x.translate(W / 2, H / 2); x.rotate(-.1); x.translate(-W / 2, -H / 2); P.bloco(x, t, W * .08, H * .47, W * .84, H * .46, m * .17, m * .2, INV, '#6a0000', 6, .05); return tex(c); }

  // ---------- cortes da pista rasgada ----------
  function cortar(w, h, n, sem) {
    let s = sem; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; r(); r();
    const campo = (x, y) => { const b = Math.min(w / 2 - Math.abs(x), h / 2 - Math.abs(y)), f = lim(b / .16, 0, 1), a = .034; return [x + a * f * (Math.sin(y * 9 + sem) + .6 * Math.sin(y * 23 + x * 11) + .3 * Math.sin(y * 57 + 1)), y + a * f * (Math.sin(x * 8 + sem * 2) + .6 * Math.sin(x * 21 + y * 13) + .3 * Math.sin(x * 61 + 2))]; };
    const area2 = (q) => Math.abs(q.reduce((t, a, i) => { const b = q[(i + 1) % q.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2, meio = (q) => [0, 1].map((k) => q.reduce((t, a) => t + a[k], 0) / q.length);
    let ps = [[[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]];
    while (ps.length < n) {
      ps.sort((a, b) => area2(b) - area2(a)); const q = ps.shift(), xs = q.map((a) => a[0]), ys = q.map((a) => a[1]), largo = Math.max(...xs) - Math.min(...xs) > Math.max(...ys) - Math.min(...ys), [cx, cy] = meio(q), a = (largo ? 0 : PI / 2) + (r() - .5) * .8, nx = Math.cos(a), ny = Math.sin(a), d = nx * (cx + (r() - .5) * .2) + ny * (cy + (r() - .5) * .2), A1 = [], B1 = [];
      q.forEach((u, i) => { const v = q[(i + 1) % q.length], e = nx * u[0] + ny * u[1] - d, f = nx * v[0] + ny * v[1] - d; (e >= 0 ? A1 : B1).push(u); if ((e >= 0) !== (f >= 0)) { const t = e / (e - f), m = [mix(u[0], v[0], t), mix(u[1], v[1], t)]; A1.push(m); B1.push(m); } }); ps.push(A1, B1);
    }
    const fora = (a, b) => [0, 1].some((k) => { const l = (k ? h : w) / 2 - 1e-6; return Math.abs(a[k]) >= l && Math.abs(b[k]) >= l && a[k] * b[k] > 0; });
    return ps.map((q) => { const pts = [], dentro = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], m = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / .028)), int = !fora(a, b); for (let j = 0; j < m; j++) { pts.push(campo(mix(a[0], b[0], j / m), mix(a[1], b[1], j / m))); dentro.push(int); } }); return { pts, dentro, c: meio(q), reta: q }; });
  }
  function emendas(ps, w, h) { // a pista montada fica com as marcas do rasgo e com fita adesiva
    const k = 1300 / Math.max(w, h), [c, x] = P.tela(Math.round(w * k), Math.round(h * k)), q = ([a, b]) => [(a + w / 2) * k, (h / 2 - b) * k]; x.lineCap = x.lineJoin = 'round';
    for (const [cor, l] of [['rgba(60,40,20,.55)', 8], ['rgba(250,244,228,.95)', 4]]) { x.strokeStyle = cor; x.lineWidth = l; for (const e of ps) e.pts.forEach((a, i) => { if (!e.dentro[i]) return; const b = e.pts[(i + 1) % e.pts.length]; x.beginPath(); x.moveTo(...q(a)); x.lineTo(...q(b)); x.stroke(); }); }
    const feitas = []; for (const e of ps) for (let i = 14; i < e.pts.length - 6; i += 26) { if (!e.dentro[i]) continue; const [a, b] = q(e.pts[i]); if (feitas.some(([m, n]) => Math.hypot(m - a, n - b) < 250) || feitas.length > 9) continue; feitas.push([a, b]); const [u, v] = q(e.pts[i + 3]); x.save(); x.translate(a, b); x.rotate(Math.atan2(v - b, u - a) + PI / 2 + Math.sin(i) * .3); x.fillStyle = 'rgba(226,210,160,.42)'; x.fillRect(-86, -27, 172, 54); x.fillStyle = 'rgba(255,250,225,.22)'; x.fillRect(-86, -20, 172, 9); x.strokeStyle = 'rgba(120,96,50,.28)'; x.lineWidth = 2; x.strokeRect(-86, -27, 172, 54); x.restore(); }
    return tex(c);
  }

  // ---------- prepara a pista ----------
  function vestir(q) {
    const v = q.v, U = q.U = { uSgInv: { value: new T.Matrix4() }, uSgTam: { value: new T.Vector2(1, 1) }, uSgFol: { value: new T.Vector2(1, 1) }, uSgFogoP: { value: new T.Vector2() }, uSgF: { value: vazio }, uSgV: { value: vazio }, uSgRas: { value: vazio }, uSgRab: { value: vazio }, uSgUv: { value: 0 }, uSgTemRas: { value: 0 }, uSgRabK: { value: 0 }, uSgFogo: { value: 0 }, uSgT: { value: 0 }, uSgLamp: { value: new T.Vector3(0, 0, 1) }, uSgCor: { value: new T.Color(v('uvCor')) }, uSgPonto: { value: new T.Vector4(0, 0, 1, 0) } };
    q.soltas = []; const feitos = new Set(); q.raiz.traverse((o) => { if (!o.isMesh) return; for (const m of [o.material].flat()) if (m && !feitos.has(m)) { feitos.add(m); m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U); s.vertexShader = VERT + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvec4 sgWp = modelMatrix * vec4(transformed, 1.); vSgW = sgWp.xyz; vSgR = (uSgInv * sgWp).xyz;'); s.fragmentShader = FRAG + s.fragmentShader.replace('#include <map_fragment>', NO_MAPA).replace('#include <opaque_fragment>', NO_FIM); }; m.customProgramCacheKey = () => 'segredos'; } });
    q.pedacos = q.folha && v('rasgada') ? cortar(q.folha.o.w, q.folha.o.h, v('pedacos'), 7 + v('pedacos') * 13) : null;
  }
  function desenhos(q) { // depois de aberta, quando o tamanho já é o final
    const v = q.v, t = area(q), U = q.U; U.uSgTam.value.set(...t); const por = (k, x) => { if (U[k].value !== vazio) U[k].value.dispose(); U[k].value = x; if (x !== vazio) q.soltas.push(x); };
    por('uSgF', v('uv') ? tinta(v, 0, t) : vazio); por('uSgV', v('uv') ? tinta(v, 1, t) : vazio); por('uSgRab', q.d.louco && v('sanRabisco') ? rabisco(v('sanRabisco'), t) : vazio);
    if (q.pedacos) { U.uSgFol.value.set(q.folha.o.w, q.folha.o.h); por('uSgRas', emendas(q.pedacos, q.folha.o.w, q.folha.o.h)); U.uSgTemRas.value = 1; }
  }
  const ponto = () => { const [l, x, y, parte = ''] = String(p.v('detPonto')).split(','), t = area(p); return { l: l === 'f' ? 1 : -1, x: +x * t[0], y: +y * t[1], parte }; };
  const parte = () => String(p.parte?.() ?? '');

  // ---------- mesa com os pedaços ----------
  async function montarPedacos(q, tela) {
    const G = new T.Group(), { w, h } = q.folha.o, n = q.pedacos.length; cena.add(G); mesa = { G, q, tela, pecas: [], pega: null, livre: false }; const M = mesa;
    if (!P.original('madeira')) await P.carregar(['madeira.jpg'], () => {}); if (mesa !== M) return false;
    const tampo = new T.Mesh(new T.PlaneGeometry(26, 17), papelMat(P.img('madeira') && tex(P.img('madeira')), null, { color: '#6b5a4c', roughness: .7, envMapIntensity: .25 })); tampo.material.map.wrapS = tampo.material.map.wrapT = T.MirroredRepeatWrapping; tampo.material.map.repeat.set(4, 2.6); tampo.position.z = -.03; tampo.receiveShadow = true; G.add(tampo); M.tampo = tampo;
    const om = q.folha.frente.material, mf = papelMat(om.map, null, { roughness: .8 }), fibra = new T.MeshStandardMaterial({ color: '#efe6d0', roughness: 1, side: 2, envMapIntensity: .3 }); fibra.userData.env = .3; mats.push(fibra); if (om.alphaTest) mf.alphaTest = om.alphaTest; q.mats.push(...mats.filter((m) => !q.mats.includes(m) && [mf, fibra, tampo.material].includes(m))); for (const m of [mf, fibra, tampo.material]) mats.splice(mats.indexOf(m), 1);
    const deitado = tela() > 1, cols = deitado ? Math.ceil(n / 2) + (n > 4 ? 0 : 0) : 2, lins = Math.ceil(n / cols), LW = deitado ? Math.max(w * 1.75, h * 1.25 * Math.min(tela(), 1.7)) : w * 1.45, LH = deitado ? h * 1.2 : h * 1.75, vagas = Array.from({ length: n }, (_, i) => i).sort((a, b) => ((a * 37 + 11) % 17) - ((b * 37 + 11) % 17));
    q.pedacos.forEach((e, i) => {
      const g = new T.Group(), s = new T.ShapeGeometry(new T.Shape(e.pts.map(([a, b]) => new T.Vector2(a - e.c[0], b - e.c[1])))), ps = s.attributes.position, uv = s.attributes.uv; for (let k = 0; k < ps.count; k++) uv.setXY(k, (ps.getX(k) + e.c[0]) / w + .5, (ps.getY(k) + e.c[1]) / h + .5);
      const f = new T.Mesh(s, mf); f.castShadow = f.receiveShadow = true; f.userData.i = i; g.add(f);
      const pos = [], ix = []; e.pts.forEach((a, k) => { const l = e.pts.length, b = e.pts[(k + 1) % l], z = e.pts[(k + l - 1) % l], dx = b[0] - z[0], dy = b[1] - z[1], m = Math.hypot(dx, dy) || 1, o = e.dentro[k] ? .012 + .02 * Math.abs(Math.sin(k * 2.3) * Math.sin(k * .7 + i)) : .001; pos.push(a[0] - e.c[0], a[1] - e.c[1], -.002, a[0] - e.c[0] + dy / m * o, a[1] - e.c[1] - dx / m * o, -.008); const c = k * 2, d = ((k + 1) % l) * 2; ix.push(c, c + 1, d, d, c + 1, d + 1); });
      const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); bg.setIndex(ix); bg.computeVertexNormals(); const bo = new T.Mesh(bg, fibra); bo.receiveShadow = true; g.add(bo);
      const vg = vagas[i], cx = vg % cols, ly = Math.floor(vg / cols), noL = Math.min(cols, n - ly * cols); g.position.set(((cx + .5) / noL - .5) * LW, (.5 - (ly + .5) / lins) * LH, .02 + i * .006); g.rotation.z = Math.sin(i * 5.1 + 1) * .55; G.add(g); M.pecas.push({ g, e, i, grupo: i, z: .02 + i * .006, gira: g.rotation.z, x: g.position.x, y: g.position.y });
    });
    for (const a of M.pecas) a.viz = M.pecas.filter((b) => b !== a && a.e.pts.some(([x, y], k) => a.e.dentro[k] && k % 3 === 0 && b.e.pts.some(([u, v]) => Math.hypot(x - u, y - v) < .035)));
    M.w = Math.max(LW + w * .35, w * 1.3); M.h = Math.max(LH + h * .1, h * 1.12); return true;
  }
  const noPlano = (rato, z = .1) => { raio.setFromCamera(new T.Vector2(rato.x, rato.y), cam); const t = (z - raio.ray.origin.z) / raio.ray.direction.z; return raio.ray.origin.clone().addScaledVector(raio.ray.direction, t); }, raio = new T.Raycaster();
  const desloc = (a) => [a.x - a.e.c[0], a.y - a.e.c[1]], doGrupo = (g) => mesa.pecas.filter((a) => a.grupo === g);
  function encaixar(g, forca) { // junta o grupo com o vizinho mais perto do lugar certo
    let algum = false; for (let de = 0; de < 9; de++) { let melhor = null; for (const a of doGrupo(g)) for (const b of a.viz) { if (b.grupo === g) continue; const [x, y] = desloc(a), [u, v] = desloc(b), d = Math.hypot(x - u, y - v); if (d < (forca && !algum ? 99 : .2) && (!melhor || d < melhor.d)) melhor = { d, dx: u - x, dy: v - y, b: b.grupo }; }
      if (!melhor) break; for (const a of doGrupo(g)) { a.x += melhor.dx; a.y += melhor.dy; } for (const a of doGrupo(melhor.b)) a.gira = 0; for (const a of doGrupo(g)) { a.gira = 0; a.grupo = melhor.b; } g = melhor.b; algum = true; }
    if (algum) { S.encaixe(); mesa.pecas.forEach((a) => { if (a.grupo === g) a.z = .02; }); K.botoes(); } if (mesa.pecas.every((a) => a.grupo === g)) { mesa.livre = false; setTimeout(() => mesa?.fim?.(), calmo ? 100 : 550); } return algum;
  }
  const dedo = {
    desce(rato) { if (!mesa?.livre) return false; raio.setFromCamera(new T.Vector2(rato.x, rato.y), cam); const h = raio.intersectObjects(mesa.pecas.map((a) => a.g.children[0])); if (!h[0]) return false; const a = mesa.pecas[h[0].object.userData.i], o = noPlano(rato); mesa.pega = { grupo: a.grupo, x: o.x, y: o.y }; for (const b of doGrupo(a.grupo)) { b.z = .2; b.gira = 0; } S.papel(.3, .15); return true; },
    move(rato) { const g = mesa?.pega; if (!g) return false; const o = noPlano(rato), a = doGrupo(g.grupo), dx = lim(o.x, -mesa.w / 2, mesa.w / 2) - g.x, dy = lim(o.y, -mesa.h / 2, mesa.h / 2) - g.y; for (const b of a) { b.x += dx; b.y += dy; } g.x += dx; g.y += dy; return true; },
    solta() { const g = mesa?.pega; if (!g) return; mesa.pega = null; mesa.topo = (mesa.topo || .02) + .003; for (const b of doGrupo(g.grupo)) b.z = .02 + mesa.topo; if (!encaixar(g.grupo)) S.papel(.15, .1); },
  };
  const sumirMesa = () => { if (!mesa) return; cena.remove(mesa.G); mesa.G.traverse((o) => o.geometry?.dispose()); mesa = null; };

  // ---------- chamas ----------
  const [gc, gx] = P.tela(64, 96), gg = gx.createRadialGradient(32, 62, 2, 32, 58, 34); gg.addColorStop(0, 'rgba(255,240,190,1)'); gg.addColorStop(.3, 'rgba(255,150,40,.75)'); gg.addColorStop(.7, 'rgba(200,40,5,.22)'); gg.addColorStop(1, 'rgba(120,10,0,0)'); gx.fillStyle = gg; gx.fillRect(0, 0, 64, 96); const chamaT = new T.CanvasTexture(gc); chamaT.colorSpace = T.SRGBColorSpace;
  const chamas = Array.from({ length: 64 }, () => { const m = new T.Mesh(new T.PlaneGeometry(.3, .5).translate(0, .16, 0), new T.MeshBasicMaterial({ map: chamaT, transparent: true, blending: T.AdditiveBlending, depthWrite: false })); m.visible = false; m.userData.t = 1; cena.add(m); return m; });
  let queimando = null; const v3 = new T.Vector3();
  // a mesma conta do desenho, para as chamas nascerem bem na beirada que está queimando
  const fr = (v) => v - Math.floor(v), hs = (a, b) => fr(Math.sin(a * 127.1 + b * 311.7) * 43758.5453), n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(hs(i, j), hs(i + 1, j), f), mix(hs(i, j + 1), hs(i + 1, j + 1), f), g); };
  function nascer(m) { const [w, h] = area(p), f = p.U.uSgFogoP.value, D = Math.hypot(w, h), q = p.U.uSgFogo.value * 1.35 - .18; for (let i = 0; i < 6; i++) { const a = PI * (.42 + Math.random() * .75), dx = Math.cos(a) * .045, dy = Math.sin(a) * .045; for (let k = 1, x = f.x, y = f.y, dentro = 0; k < 110; k++) { x += dx; y += dy; const d = Math.abs(x) < w / 2 && Math.abs(y) < h / 2; if (dentro && !d) break; dentro ||= d; if (d && q - k * .045 / D - (n2(x * 2.6 + 3, y * 2.6 + 3) - .5) * .3 - (n2(x * 9, y * 9) - .5) * .1 < 0) { if (k < 3 && q > .1) break; m.userData.p = [x, y - .04]; m.userData.t = 0; m.userData.v = .3 + Math.random() * .4; m.userData.k = .6 + Math.random() * 1.1; return true; } } } return false; }
  async function queimar(fim) {
    const q = p, [w, h] = area(q); q.U.uSgFogoP.value.set(w * .42, -h * .5); q.raiz.traverse((o) => { if (o.isMesh) o.castShadow = false; }); queimando = { sopro: 0 }; S.fosforo(); S.fogo(5.2);
    await anda(5000, (t) => { q.U.uSgFogo.value = Math.max(.001, t); if (t > .82) queimando.acaba = 1; }, (t) => t); if (p !== q) return; q.raiz.visible = false; queimando.acaba = 1; A.sopro(0, 0, .3, 1.1, '#3a3532'); const r = String(q.v('queimaTexto') || ''); if (r) { legenda(r); await pausa(1600 + r.length * 65); } else await pausa(1300); if (p === q) fim();
  }

  return {
    vestir, dedo, queimar, parte, camera: cam, encaixar: () => mesa?.livre && encaixar(mesa.pecas.map((a) => a.grupo).sort((a, b) => doGrupo(b).length - doGrupo(a).length).pop(), true),
    get mesa() { return mesa; }, juntar: montarPedacos, sumirMesa, async limpar(q) { if (p === q) { p = null; queimando = null; fogo.intensity = 0; for (const m of chamas) m.visible = false; } if (mesa?.q === q) sumirMesa(); for (const t of q.soltas || []) t.dispose(); },
    abriu(q) { p = q; desenhos(q); q.U.uSgFogo.value = 0; q.achou = !!q.d.feitos?.achou; achando = 0; if (q.d.louco && q.v('sanRabisco')) { const u = q.U.uSgRabK; if (K.instante()) u.value = 1; else { u.value = 0; anda(calmo ? 10 : 1800, () => {}).then(() => { S.sussurro(2.4); return anda(3600, (t) => { u.value = t; }, (t) => t); }); } } },
    comecou(q) { p = q; q.U.uSgRabK.value = 0; q.U.uSgFogo.value = 0; q.raiz.visible = true; queimando = null; },
    // onde o clique caiu, no formato em que a pista guarda o lugar
    lugar(rato) { if (!p) return null; raio.setFromCamera(new T.Vector2(rato.x, rato.y), cam); const vis = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, h = raio.intersectObject(p.raiz, true).find((q) => vis(q.object)); if (!h) return null; const o = p.raiz.worldToLocal(h.point.clone()), t = area(p), f = v3.set(0, 0, 1).applyQuaternion(p.raiz.quaternion).dot(raio.ray.direction) < 0 ? 1 : -1; return { l: f, x: o.x, y: o.y, t: `${f > 0 ? 'f' : 'v'},${lim(o.x / t[0], -.5, .5).toFixed(3)},${lim(o.y / t[1], -.5, .5).toFixed(3)},${parte()}` }; },
    clique(rato, uv) { if (!p || !p.v('detalhe') || p.achou || (p.v('detUv') && !uv)) return false; const a = this.lugar(rato), b = ponto(); if (!a || a.l !== b.l || b.parte !== parte() || Math.hypot(a.x - b.x, a.y - b.y) > .2) return false; p.achou = true; achando = 1; S.achado(); legenda(p.v('detTexto')); const q = p; pausa(5200 + p.v('detTexto').length * 55).then(() => { if (p === q) legenda(''); }); return true; },
    lerMais(q) { const v = q.v, l = []; if (q.achou && v('detalhe')) l.push(['Detalhe que você achou', [v('detTexto')]]); if (q.viuUv && v('uv')) l.push(['Na luz ultravioleta', [v('uvComSimbolo') ? 'Um símbolo brilha no escuro.' : '', v('uvFrente'), v('uvVerso') ? 'No verso: ' + v('uvVerso') : '']]); if (q.d.louco && v('sanRabisco')) l.push(['Rabiscado por cima', [v('sanRabisco')]]); return l; },
    quadro(dt, uv, alvo, raioLuz, noEditor, mostraPonto) {
      tempo += dt / 1000; const s = Math.min(1, dt / 1000 * 14);
      if (mesa) for (const a of mesa.pecas) { const g = a.g; g.position.x += (a.x - g.position.x) * s; g.position.y += (a.y - g.position.y) * s; g.position.z += (a.z - g.position.z) * s; g.rotation.z += (a.gira - g.rotation.z) * s * .6; }
      if (!p) return; const U = p.U; U.uSgT.value = tempo; U.uSgInv.value.copy(p.raiz.matrixWorld).invert(); const daParte = p.uvParte === undefined || String(p.uvParte) === parte(); U.uSgUv.value = daParte ? uv : 0; U.uSgLamp.value.set(alvo.x, alvo.y, raioLuz); if (uv > .5 && p.v('uv') && daParte) p.viuUv = true;
      if (p.v('detalhe')) { const b = ponto(), pt = U.uSgPonto.value; achando = Math.max(0, achando - dt / 2600); pt.set(b.x, b.y, b.l, 0); if (b.parte === parte()) pt.w = mostraPonto ? 1.1 : achando > 0 ? 1 + achando * 1.6 : p.achou || noEditor || !p.v('detBrilho') || (p.v('detUv') && uv < .5) ? 0 : Math.max(0, Math.sin(tempo * 1.5)) ** 14 * .8; } else U.uSgPonto.value.w = 0;
      if (queimando) { const q = queimando; fogo.intensity += ((q.acaba ? 0 : 7 + Math.random() * 5) - fogo.intensity) * s; const f = U.uSgFogoP.value; v3.set(f.x * .3, f.y * mix(1, .1, U.uSgFogo.value), .9).applyMatrix4(p.raiz.matrixWorld); fogo.position.copy(v3); if ((q.sopro += dt) > 260 && !q.acaba) { q.sopro = 0; S.estalo(); } }
      let vivas = 0; for (const m of chamas) { const u = m.userData; if (u.t >= 1) { m.visible = false; if (!queimando || queimando.acaba || Math.random() > .3 || !nascer(m)) continue; } u.t += dt / 1000 / u.v * 1.25; const t = Math.min(1, u.t); m.visible = true; vivas++; v3.set(u.p[0], u.p[1], .03).applyMatrix4(p.raiz.matrixWorld); m.position.set(v3.x + Math.sin(tempo * 7 + u.k * 20) * .03, v3.y + t * .22, v3.z + .06); const k = u.k * Math.sin(Math.min(1, t * 1.15) * PI); m.scale.set(k * (1 - t * .45), k * (1 + t * .5), 1); m.material.opacity = Math.min(1, (1 - t) * 1.3) * .85; }
      if (!queimando && fogo.intensity) fogo.intensity = Math.max(0, fogo.intensity - dt / 90);
    },
  };
}
