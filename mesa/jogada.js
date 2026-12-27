// Dados em 3D. A queda é simulada inteira antes de aparecer; depois o dado é girado por uma simetria dele
// para que a face que já ficou para cima seja a do valor sorteado. A mesma semente dá a mesma queda em qualquer computador.
import * as T from '../pistas/three.module.min.js';
import * as F from './cannon-es.min.js';
T.ColorManagement.enabled = false;
const N = 6, CEL = 256, v3 = (x, y, z) => new T.Vector3(x, y, z), Z = v3(0, 0, 1);

// ---------- os seis sólidos, com raio 1
const FI = (1 + Math.sqrt(5)) / 2;
const PONTOS = {
  4: () => [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
  6: () => { const p = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) p.push([x, y, z]); return p; },
  8: () => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]],
  10: () => { const c = Math.cos(Math.PI / 5), h = (1 - c) / (1 + c), p = [[0, 0, 1], [0, 0, -1]]; for (let i = 0; i < 10; i++) p.push([Math.cos(i * Math.PI / 5), Math.sin(i * Math.PI / 5), i % 2 ? -h : h]); return p; },
  12: () => { const p = PONTOS[6](), a = 1 / FI; for (const s of [-1, 1]) for (const t of [-1, 1]) p.push([0, s * a, t * FI], [s * a, t * FI, 0], [s * FI, 0, t * a]); return p; },
  20: () => { const p = []; for (const s of [-1, 1]) for (const t of [-1, 1]) p.push([0, s, t * FI], [s, t * FI, 0], [t * FI, 0, s]); return p; },
};
const RAIO = { 4: 1.2, 6: 1.12, 8: 1.08, 10: 1.08, 12: 1.02, 20: 1.05 }, NUM = { 4: .36, 6: .84, 8: .62, 10: .54, 12: .68, 20: .64 };
const solidos = {}; let ESTILO = '700 100px Cinzel,Georgia,serif';
function solido(L) {
  if (solidos[L]) return solidos[L];
  const V = PONTOS[L]().map((p) => v3(...p)), m = Math.max(...V.map((p) => p.length())); V.forEach((p) => p.multiplyScalar(RAIO[L] / m));
  const faces = []; // casca convexa: todo plano por três pontos que deixa os outros de um lado só
  for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) for (let c = b + 1; c < V.length; c++) { const n = v3().crossVectors(V[b].clone().sub(V[a]), V[c].clone().sub(V[a])).normalize(); let d = n.dot(V[a]); if (d < 0) { n.negate(); d = -d; } if (d < 1e-4 || V.some((p) => p.dot(n) > d + 1e-4) || faces.some((f) => f.n.dot(n) > .9999)) continue; faces.push({ n, d, v: V.map((p, i) => i).filter((i) => V[i].dot(n) > d - 1e-4) }); }
  for (const f of faces) { const c = f.n.clone().multiplyScalar(f.d), x = V[f.v[0]].clone().sub(c).normalize(), y = v3().crossVectors(f.n, x), ang = (i) => Math.atan2(V[i].clone().sub(c).dot(y), V[i].clone().sub(c).dot(x)); f.v.sort((i, j) => ang(i) - ang(j)); f.c = f.v.reduce((s, i) => s.add(V[i]), v3()).divideScalar(f.v.length); }
  // números: lados opostos somam o total mais um. No d4, cada ponta tem o seu número.
  const n = faces.length, ordem = [...Array(n).keys()].map((i) => (i * 7 + 3) % n); const usa = new Set(ordem).size === n ? ordem : [...Array(n).keys()]; let k = 1;
  if (L === 4) faces.forEach((f) => { f.valor = [0, 1, 2, 3].find((i) => !f.v.includes(i)) + 1; }); else for (const i of usa) { const f = faces[i]; if (f.valor) continue; f.valor = k % 2 ? k : n + 1 - k; faces.find((g) => g.n.dot(f.n) < -.999).valor = n + 1 - f.valor; k++; }
  for (const f of faces) { // para onde a cabeça do número aponta
    const ponta = L === 10 ? f.v.map((i) => V[i]).sort((a, b) => Math.abs(b.z) - Math.abs(a.z))[0].clone().negate().add(f.c.clone().multiplyScalar(2)) : L === 6 || L === 12 ? V[f.v[0]].clone().add(V[f.v[1]]).multiplyScalar(.5) : V[f.v[0]]; f.cima = ponta.clone().sub(f.c); f.cima.addScaledVector(f.n, -f.cima.dot(f.n)).normalize(); f.lado = v3().crossVectors(f.cima, f.n); }
  return solidos[L] = { L, V, faces, d: faces[0].d, geo: malha(L, V, faces), tex: numeros(L, V, faces), fis: { v: V.map((p) => new F.Vec3(p.x, p.y, p.z)), f: faces.map((f) => f.v) } };
}
// qualquer número de faces: usa o sólido que serve e escreve outros números nele
const CORPO = (n) => [6, 8, 10, 12, 20].find((b) => b % n === 0) || [6, 8, 10, 12, 20].find((b) => b >= n) || 20, especiais = {};
function solidoDe(n, valor) {
  if (PONTOS[n]) return solido(n); if (n <= 20 && especiais[n]) return especiais[n]; const s = solido(CORPO(n)); let faces;
  if (n <= 20) faces = s.faces.map((f) => ({ ...f, valor: (f.valor - 1) % n + 1 })); else { const u = new Set([valor]); while (u.size < s.faces.length) u.add(1 + Math.floor(Math.random() * n)); const l = [...u]; faces = s.faces.map((f, i) => ({ ...f, valor: l[i] })); }
  const e = { ...s, faces, tex: numeros(s.L, s.V, faces), solto: n > 20 }; if (n <= 20) especiais[n] = e; return e;
}
const escala = (L, V, f) => { const r = Math.min(...f.v.map((i, k) => { const a = V[i], b = V[f.v[(k + 1) % f.v.length]], e = b.clone().sub(a).normalize(), w = f.c.clone().sub(a); return w.sub(e.multiplyScalar(w.dot(e))).length(); })); return L === 4 ? r * 2.15 : r * 1.06; };
const mistura = (a, b, t) => { const w = Math.acos(Math.min(1, a.dot(b))); if (w < 1e-4) return a.clone(); return a.clone().multiplyScalar(Math.sin((1 - t) * w)).addScaledVector(b, Math.sin(t * w)).divideScalar(Math.sin(w)); };
function malha(L, V, faces) { // faces planas, arestas em cilindro e pontas em esfera
  const d = faces[0].d, r = d * (L === 4 ? .13 : L === 6 ? .15 : .085), e = (d - r) / d, W = V.map((p) => p.clone().multiplyScalar(e)), P = [], Q = [], UV = [], TG = [], G = Math.ceil(Math.sqrt(faces.length));
  const poe = (p, n, uv = [-1, -1], t = [1, 0, 0]) => { P.push(p.x, p.y, p.z); Q.push(n.x, n.y, n.z); UV.push(...uv); TG.push(...t); }, tri = (a, b, c) => { const n = v3().crossVectors(b[0].clone().sub(a[0]), c[0].clone().sub(a[0])); const o = n.dot(a[1]) < 0 ? [a, c, b] : [a, b, c]; for (const q of o) poe(...q); };
  faces.forEach((f, k) => { const s = escala(L, V, f), ponto = (p0) => { const p = p0.clone().addScaledVector(f.n, r), w = p.clone().sub(f.c), u = w.dot(f.lado) / s * .5 + .5, v = w.dot(f.cima) / s * .5 + .5; return [p, f.n, [(k % G + u) / G, 1 - ((k / G | 0) + 1 - v) / G], f.lado.toArray()]; }; const cent = ponto(f.c.clone().multiplyScalar(e)); f.v.forEach((i, j) => tri(cent, ponto(W[i]), ponto(W[f.v[(j + 1) % f.v.length]]))); });
  const naBola = (i, n) => [W[i].clone().addScaledVector(n, r), n];
  for (let a = 0; a < faces.length; a++) for (let b = a + 1; b < faces.length; b++) { const c = faces[a].v.filter((i) => faces[b].v.includes(i)); if (c.length !== 2) continue; for (let k = 0; k < N; k++) { const m = mistura(faces[a].n, faces[b].n, k / N), n = mistura(faces[a].n, faces[b].n, (k + 1) / N), A = naBola(c[0], m), B = naBola(c[1], m), C = naBola(c[1], n), D = naBola(c[0], n); tri(A, B, C); tri(A, C, D); } }
  V.forEach((p, i) => { const eixo = p.clone().normalize(), viz = faces.filter((f) => f.v.includes(i)), x = v3().crossVectors(Math.abs(eixo.z) < .9 ? Z : v3(1, 0, 0), eixo).normalize(), y = v3().crossVectors(eixo, x), an = (f) => Math.atan2(f.n.dot(y), f.n.dot(x)); viz.sort((a, b) => an(a) - an(b)); viz.forEach((f, k) => { const g = viz[(k + 1) % viz.length], pt = (j, l) => naBola(i, l ? mistura(eixo, mistura(f.n, g.n, j / N), l / N) : eixo); for (let l = 0; l < N; l++) for (let j = 0; j < N; j++) { const A = pt(j, l), B = pt(j + 1, l), C = pt(j + 1, l + 1), D = pt(j, l + 1); if (l) tri(A, B, C); tri(A, C, D); } }); });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(Q, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('tang', new T.Float32BufferAttribute(TG, 3)); return g;
}
function numeros(L, V, faces) {
  const G = Math.ceil(Math.sqrt(faces.length)), c = document.createElement('canvas'); c.width = c.height = G * CEL; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.filter = 'blur(1.1px)';
  const poe = (s, px, py, a, tam) => { x.save(); x.translate(px, py); x.rotate(a); x.font = ESTILO.replace('100px', tam + 'px'); const m = x.measureText(s), h = m.actualBoundingBoxAscent - m.actualBoundingBoxDescent; x.fillText(s, 0, h / 2); if ((s === '6' || s === '9') && L > 6) x.fillRect(-m.width * .42, h / 2 + tam * .10, m.width * .84, tam * .075); x.restore(); };
  faces.forEach((f, k) => { const cx = (k % G + .5) * CEL, cy = ((k / G | 0) + .5) * CEL; if (L !== 4) return poe(String(f.valor), cx, cy, 0, CEL * NUM[L] * (f.valor > 99 ? .68 : 1)); const s = escala(L, V, f); for (const i of f.v) { const w = V[i].clone().sub(f.c), a = Math.atan2(w.dot(f.lado), w.dot(f.cima)), q = w.length() / s * CEL * .5 * .5; poe(String(i + 1), cx + Math.sin(a) * q, cy - Math.cos(a) * q, a, CEL * NUM[4]); } });
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 16; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t;
}

// ---------- resina polida, com tinta dentro dos números
const RUIDO = `float hh(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float rr(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ return rr(p)*.55+rr(p*2.1+3.)*.28+rr(p*4.3+7.)*.17; }`;
const luz = { l: { value: v3(-.42, .5, .9).normalize() }, forca: { value: 1 }, t: { value: 0 } };
function resina(s, cor, tinta, claro) {
  return new T.ShaderMaterial({ transparent: true, side: T.FrontSide, uniforms: { ...luz, m: { value: s.tex }, G: { value: Math.ceil(Math.sqrt(s.faces.length)) * CEL }, cor: { value: new T.Color(...new T.Color(cor).toArray().map((c) => c ** 2.1)) }, tinta: { value: new T.Color(tinta) }, claro: { value: claro ? 1 : 0 }, o: { value: 1 }, cinza: { value: 0 }, brilha: { value: 0 }, fase: { value: Math.random() * 40 } },
    vertexShader: 'attribute vec3 tang; varying vec2 vU; varying vec3 vO,vP,vN,vT; void main(){ vU=uv; vO=position; vN=normalize(mat3(modelMatrix)*normal); vT=normalize(mat3(modelMatrix)*tang); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D m; uniform vec3 l,cor,tinta; uniform float G,claro,o,cinza,brilha,fase,forca; varying vec2 vU; varying vec3 vO,vP,vN,vT; ${RUIDO}
    vec3 sala(vec3 r){ // a sala refletida: luminária quente, janela fria com caixilho, e o escuro
      float k=dot(r,l); vec3 c=vec3(.030,.024,.022)+vec3(.13,.085,.05)*smoothstep(-.5,1.,r.z); c+=vec3(1.,.80,.54)*(smoothstep(.900,.945,k)*1.5+smoothstep(.55,1.,k)*.20);
      vec3 j=normalize(vec3(.62,-.30,.72)); vec3 a=normalize(cross(vec3(0.,0.,1.),j)), b=cross(j,a); vec2 q=vec2(dot(r,a),dot(r,b))/max(.05,dot(r,j)); vec2 e=smoothstep(.30,.27,abs(q))*smoothstep(.012,.028,abs(q)); c+=vec3(.42,.58,.95)*e.x*e.y*.62*step(0.,dot(r,j)); return c; }
    void main(){ float gr=fb(vO*3.4+fase); if(cinza>0.&&gr*1.25<cinza*1.15) discard;
      vec3 n=normalize(vN), v=normalize(cameraPosition-vP); float tem=step(0.,vU.x), h=0.;
      if(tem>.5){ vec3 tg=normalize(vT), bt=cross(n,tg); float p=1.1/G; h=texture2D(m,vU,-.8).r; vec2 g=vec2(texture2D(m,vU+vec2(p,0.)).r-texture2D(m,vU-vec2(p,0.)).r,texture2D(m,vU+vec2(0.,p)).r-texture2D(m,vU-vec2(0.,p)).r); n=normalize(n+(tg*g.x+bt*g.y)*.85); }
      float ink=smoothstep(.38,.62,h);
      vec3 w=vO*1.35+fase; float f1=fb(w+fb(w*1.2)*2.2), veio=smoothstep(.10,.0,abs(f1-.5)); vec3 base=claro>.5?mix(cor*.78,cor*1.04,smoothstep(.3,.7,f1)):mix(cor*.20,cor*1.05,smoothstep(.30,.72,f1)); base+=(claro>.5?vec3(-.10,-.12,-.13):cor*.35+.05)*veio;
      float nl=dot(n,l), d=max(0.,(nl+.28)/1.28), nv=max(0.,dot(n,v)), fr=.045+.955*pow(1.-nv,5.);
      vec3 c=base*(vec3(1.12,.92,.70)*d*d*1.05*forca+vec3(.085,.085,.11)); c+=base*vec3(1.,.62,.36)*pow(max(0.,dot(v,-normalize(l+n*.35))),2.5)*.8*forca; c+=base*pow(1.-nv,2.2)*.22;
      vec3 q=normalize(l+v); float vale=1.-ink*.75; c+=sala(reflect(-v,n))*(fr*1.25+.05)*vale*(.35+.65*forca); c+=vec3(1.,.88,.68)*(pow(max(0.,dot(n,q)),210.)*1.5+pow(max(0.,dot(n,q)),28.)*.10)*forca*vale;
      vec3 ti=tinta*(vec3(1.1,.92,.72)*(d*.95+.10)*forca+.10)+tinta*pow(max(0.,dot(n,q)),14.)*.55*forca; c=mix(c,ti,ink); c*=1.-.35*smoothstep(.05,.35,h)*(1.-ink);
      c+=mix(cor,vec3(1.,.70,.32),.30)*brilha*(pow(1.-nv,1.5)*1.3+.04)*(1.-claro*.6)*(1.-ink)+vec3(1.,.80,.45)*ink*brilha*1.1*step(.3,tinta.r);
      if(cinza>0.){ float g=dot(c,vec3(.33)); c=mix(c,vec3(g*.9+.03),min(1.,cinza*2.2)); float b=smoothstep(.12,.0,gr*1.25-cinza*1.15); c+=vec3(1.,.34,.06)*b*b*1.7*(1.-cinza*.6); }
      gl_FragColor=vec4(pow(max(c,0.),vec3(.50)),o); }` });
}
// teste secreto: só o vulto do dado, com uma interrogação
const vulto = () => new T.ShaderMaterial({ transparent: true, uniforms: { ...luz, o: { value: 1 }, cinza: { value: 0 }, brilha: { value: 0 } }, vertexShader: 'varying vec3 vP,vN; void main(){ vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'uniform vec3 l; uniform float o; varying vec3 vP,vN; void main(){ vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float f=pow(1.-max(0.,dot(n,v)),2.6), k=pow(max(0.,dot(n,normalize(l+v))),40.); gl_FragColor=vec4(vec3(.012,.011,.014)+vec3(.50,.53,.62)*f*.42+vec3(.30,.27,.24)*k*.35,o); }' });
let texDuvida = null; function duvida() { if (!texDuvida) { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.font = ESTILO.replace('100px', '190px'); x.textAlign = 'center'; x.fillStyle = '#f3ead8'; const m = x.measureText('?'); x.fillText('?', 128, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); texDuvida = new T.CanvasTexture(c); texDuvida.colorSpace = T.NoColorSpace; texDuvida.anisotropy = 8; } const p = new T.Mesh(new T.PlaneGeometry(1.35, 1.35), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { m: { value: texDuvida }, o: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform sampler2D m; uniform float o; varying vec2 u; void main(){ vec4 c=texture2D(m,u); gl_FragColor=vec4(c.rgb,c.a*o); }' })); p.renderOrder = 14; p.frustumCulled = false; return p; }
const TINTA = (cor) => { const c = new T.Color(cor), k = c.r * .3 + c.g * .59 + c.b * .11; return k > .52 ? '#0d0906' : '#f2d9a0'; };

// ---------- a queda
const rng = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const sorteia = (n) => { const b = new Uint32Array(1), m = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(b); while (b[0] >= m); return b[0] % n + 1; };
export const semente = () => crypto.getRandomValues(new Uint32Array(1))[0];
const qm = new F.Material('mesa'), qd = new F.Material('dado');
function simula(dados, zona, lado, semen) { // zona: meia largura e meia altura em raios de dado. lado: ângulo de onde vêm
  const R = rng(semen), w = new F.World({ gravity: new F.Vec3(0, 0, -62) }); w.solver.iterations = 24; w.addContactMaterial(new F.ContactMaterial(qm, qd, { friction: .22, restitution: .36 })); w.addContactMaterial(new F.ContactMaterial(qd, qd, { friction: .12, restitution: .45 }));
  const plano = (x, y, q) => { const b = new F.Body({ mass: 0, material: qm, shape: new F.Plane() }); b.position.set(x, y, 0); b.quaternion.copy(q); b.collisionFilterGroup = 1; w.addBody(b); return b; }, vira = (nx, ny) => { const q = new F.Quaternion(); q.setFromVectors(new F.Vec3(0, 0, 1), new F.Vec3(nx, ny, 0)); return q; };
  const chao = plano(0, 0, new F.Quaternion()), dx = Math.cos(lado), dy = Math.sin(lado); // a parede de onde os dados vêm fica aberta
  if (dx < .5) plano(zona.x, 0, vira(-1, 0)); if (dx > -.5) plano(-zona.x, 0, vira(1, 0)); if (dy < .5) plano(0, zona.y, vira(0, -1)); if (dy > -.5) plano(0, -zona.y, vira(0, 1));
  const n = dados.length, sons = [], corpos = dados.map((s, i) => { const b = new F.Body({ mass: 1, material: qd, linearDamping: .12, angularDamping: .16 }), larg = Math.abs(dx) * zona.y + Math.abs(dy) * zona.x, cabe = Math.max(1, Math.floor(larg * 2 / 2.5)), fil = i / cabe | 0, nest = Math.min(cabe, n - fil * cabe), k = (i % cabe - (nest - 1) / 2) * 2.5, longe = Math.abs(dx) * zona.x + Math.abs(dy) * zona.y + 4 + fil * 2.6; b.addShape(new F.ConvexPolyhedron({ vertices: s.fis.v.map((p) => p.clone()), faces: s.fis.f.map((f) => f.slice()) })); const bola = new F.Sphere(s.d * 1.12); b.addShape(bola); b.shapes[0].collisionFilterGroup = 2; b.shapes[0].collisionFilterMask = 1; bola.collisionFilterGroup = 4; bola.collisionFilterMask = 4;
    b.position.set(dx * longe - dy * k, dy * longe + dx * k, 4.2 + R() * 1.4 + fil * .6); b.quaternion.setFromEuler(R() * 6.3, R() * 6.3, R() * 6.3); const v = (Math.abs(dx) * zona.x + Math.abs(dy) * zona.y) * 1.9 + 13 + R() * 8 + fil * 3; b.velocity.set(-dx * v + (R() - .5) * 4, -dy * v + (R() - .5) * 4, 1 - R() * 4); b.angularVelocity.set((R() - .5) * 10 + dy * v * .9, (R() - .5) * 10 - dx * v * .9, (R() - .5) * 16); w.addBody(b); return b; });
  for (const b of chao.shapes) { b.collisionFilterGroup = 1; b.collisionFilterMask = 2; } for (const b of w.bodies) if (b.mass === 0) for (const s of b.shapes) { s.collisionFilterGroup = 1; s.collisionFilterMask = 2; }
  let quadro = 0; corpos.forEach((b, i) => { let ult = -9; b.addEventListener('collide', (e) => { const f = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (f > 1.6 && quadro - ult > 5) { ult = quadro; sons.push({ q: quadro, f: Math.min(1, f / 17), i, dado: e.body.mass > 0 }); } }); });
  const passos = []; let calmo = 0; for (; quadro < 330 && calmo < 9; quadro++) { for (const b of corpos) { const a = Math.abs(dx) * zona.x + Math.abs(dy) * zona.y, f = b.position.x * dx + b.position.y * dy - a, v = b.velocity.x * dx + b.velocity.y * dy; if (f > -.2 && v > -3) { b.velocity.x -= dx * (v > 0 ? v * .6 + 1.4 : 1.4); b.velocity.y -= dy * (v > 0 ? v * .6 + 1.4 : 1.4); b.wakeUp(); } } w.step(1 / 180); w.step(1 / 180); w.step(1 / 180); const f = new Float32Array(n * 7); corpos.forEach((b, i) => f.set([b.position.x, b.position.y, b.position.z, b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w], i * 7)); passos.push(f); calmo = corpos.every((b) => b.velocity.lengthSquared() < .012 && b.angularVelocity.lengthSquared() < .02) ? calmo + 1 : 0; }
  let nota = quadro >= 330 ? 5 : 0; const faces = corpos.map((b, i) => { const q = new T.Quaternion(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w), s = dados[i], alvo = s.L === 4 ? -1 : 1; let m = null, mv = -2; for (const f of s.faces) { const k = f.n.clone().applyQuaternion(q).z * alvo; if (k > mv) { mv = k; m = f; } } if (mv < .994) nota += 4; if (Math.abs(b.position.x) > zona.x + .2 || Math.abs(b.position.y) > zona.y + .2 || b.position.z > s.d + .25) nota += 3; corpos.forEach((c, j) => { if (j > i && Math.hypot(c.position.x - b.position.x, c.position.y - b.position.y) < 2) nota += .4; }); return m; });
  return { fim: corpos.map((b) => [b.position.x, b.position.y, b.position.z]), passos, sons, faces, nota: nota + quadro / 900 };
}
function base(s, f, k) { const y = s.V[f.v[k % f.v.length]].clone().sub(f.c); y.addScaledVector(f.n, -y.dot(f.n)).normalize(); return new T.Matrix4().makeBasis(y, v3().crossVectors(f.n, y), f.n); }
function troca(s, caiu, valor) { // giro que leva a face do valor para o lugar da que caiu, sem mudar a forma
  const de = s.faces.find((f) => f.valor === valor); for (let k = 0; k < caiu.v.length; k++) { const m = base(s, caiu, k).multiply(base(s, de, 0).transpose()); if (s.V.every((p) => { const q = p.clone().applyMatrix4(m); return s.V.some((r) => r.distanceTo(q) < .02); })) return new T.Quaternion().setFromRotationMatrix(m); } return new T.Quaternion();
}

// ---------- cena própria, desenhada por cima da mesa
const cena = new T.Scene(); let camSombra; const jogadas = new Set();
export function prepara() {
  camSombra = new T.Camera(); [20, 6].forEach(solido); // os mais usados já ficam prontos
}
export const fonte = async () => { try { await Promise.race([document.fonts.load('700 100px Cinzel', '0123456789'), new Promise((r) => setTimeout(r, 2500))]); } catch { /* fica com Georgia */ } };
const VS = 'uniform vec3 l; uniform mat4 grupo; uniform vec2 centro; uniform float meia; varying float vH; void main(){ vec4 g=modelMatrix*vec4(position,1.); vec3 p=(grupo*g).xyz; vH=p.z; vec2 q=p.xy-l.xy/l.z*p.z*.62; gl_Position=vec4((q-centro)/meia,.5-p.z*.01,1.); }';

// dados: [{ lados, valor, cor, fica }]. zona em raios de dado.
export function joga(dados, { zona, lado = Math.PI * .1, semen = semente(), cinzas = true, fantasma = false, mudo = false }) {
  if (mudo) cinzas = false; const S = dados.map((d) => solidoDe(d.lados, d.valor)); let q = null; for (let i = 0; i < 9; i++) { const p = simula(S, zona, lado, semen + i * 977); if (!q || p.nota < q.nota) q = p; if (q.nota < .75) break; }
  const g = new T.Group(), meia = Math.max(zona.x, zona.y) + 5, pecas = dados.map((d, i) => { const claro = d.cor === '#d9d4c8', m = mudo ? vulto() : resina(S[i], d.cor, d.tinta || TINTA(d.cor), claro), x = new T.Mesh(S[i].geo, m); x.renderOrder = 10; x.visible = false; x.frustumCulled = false; const u = { l: luz.l, grupo: { value: new T.Matrix4() }, centro: { value: new T.Vector2() }, meia: { value: meia } }; x.userData = { giro: troca(S[i], q.faces[i], d.valor), so: new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...u, cinza: m.uniforms.cinza }, vertexShader: VS, fragmentShader: 'uniform float cinza; varying float vH; void main(){ gl_FragColor=vec4(clamp(vH*.12,0.,1.),0.,0.,1.); }', blending: T.NoBlending }), m }; g.add(x); return x; });
  const uS = { m: { value: null }, o: { value: 1 } }, chao = new T.Mesh(new T.PlaneGeometry(meia * 2, meia * 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: uS, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform sampler2D m; uniform float o; varying vec2 u; void main(){ float s=0., h=0.; vec2 c=vec2(0.); for(int i=0;i<6;i++){ float a=float(i)*1.047; h=max(h,texture2D(m,u+vec2(cos(a),sin(a))*.012).r); } h=max(h,texture2D(m,u).r); float r=.0045+h*.034; float ru=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.23)))*43758.5)*6.28; for(int i=0;i<20;i++){ float k=(float(i)+.5)/20., a=float(i)*2.3999+ru; s+=texture2D(m,u+vec2(cos(a),sin(a))*sqrt(k)*r).a; } gl_FragColor=vec4(0.,0.,0.,s/20.*.72*o); }` })); chao.renderOrder = 1; g.add(chao);
  const halos = pecas.map((p, i) => { const h = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(dados[i].cor) }, o: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c; uniform float o; varying vec2 u; void main(){ float d=length(u-.5)*2.; float a=pow(max(0.,1.-d),2.)*o; gl_FragColor=vec4(mix(c,vec3(1.,.8,.5),.35)*a,1.); }' })); h.renderOrder = 2; h.scale.setScalar(6.4); h.visible = false; g.add(h); return h; });
  const duvidas = mudo ? pecas.map(() => { const p = duvida(); g.add(p); return p; }) : [];
  g.visible = false; cena.add(g); let cinza = null;
  const j = { g, pecas, dados, t: 0, dur: (q.passos.length - 1) / 60, nota: q.nota, fim: q.fim, sons: q.sons.slice(), fantasma, morto: false, sai: 0,
    poe(t, som) { const f = Math.min(q.passos.length - 1, Math.max(0, t * 60)), a = q.passos[Math.floor(f)], b = q.passos[Math.min(q.passos.length - 1, Math.floor(f) + 1)], k = f % 1, qa = new T.Quaternion(), qb = new T.Quaternion(); pecas.forEach((p, i) => { const o = i * 7; p.visible = t >= 0; p.position.set(a[o] + (b[o] - a[o]) * k, a[o + 1] + (b[o + 1] - a[o + 1]) * k, a[o + 2] + (b[o + 2] - a[o + 2]) * k); qa.set(a[o + 3], a[o + 4], a[o + 5], a[o + 6]); qb.set(b[o + 3], b[o + 4], b[o + 5], b[o + 6]); p.quaternion.copy(qa.slerp(qb, k)).multiply(p.userData.giro); const u = duvidas[i]; if (u) { u.visible = p.visible; u.position.copy(p.position); u.position.z += .2; } }); while (this.sons.length && this.sons[0].q <= t * 60) { const s = this.sons.shift(); som?.(s.f, s.dado); } },
    depois(t) { // t: segundos desde que pararam
      pecas.forEach((p, i) => { const u = p.userData.m.uniforms; if (!dados[i].fica && cinzas) { u.cinza.value = Math.min(1, Math.max(0, (t - .25) / 1.05)); if (u.cinza.value >= 1) p.visible = false; } else { const e = Math.min(1, Math.max(0, (t - .3) / .35)); u.brilha.value = e * (.32 + .30 * Math.exp(-Math.max(0, t - .5) * 2.4)); halos[i].visible = true; halos[i].position.set(p.position.x, p.position.y, .02); halos[i].material.uniforms.o.value = e * (dados.every((d) => d.fica) && dados.length > 1 ? .16 : .34 + .5 * Math.exp(-Math.max(0, t - .4) * 2.8)) * (1 - this.sai); } });
      if (cinzas && dados.some((d) => !d.fica)) { cinza ||= poeira(pecas.filter((_, i) => !dados[i].fica)); cinza.material.uniforms.t.value = Math.max(0, t - .25); cinza.material.uniforms.o.value = 1 - this.sai; } },
    pula(k) { const h = Math.sin(Math.PI * k), e = 1 - (1 - k) ** 2.2, q = new T.Quaternion(), w = new T.Quaternion(); pecas.forEach((p, i) => { if (!dados[i].fica) return; q.setFromAxisAngle(v3(.55, .83, 0), e * Math.PI * 4); w.setFromAxisAngle(v3(0, 0, 1), e * Math.PI * 2); p.quaternion.premultiply(q).premultiply(w); p.position.z += h * 3.4; p.scale.setScalar(1 + h * .35); halos[i].material.uniforms.c.value.set('#ffce60'); halos[i].scale.setScalar(6.4 + 5 * k); }); },
    some(k) { this.sai = k; for (const p of pecas) p.userData.m.uniforms.o.value = (fantasma ? .78 : 1) * (1 - k); uS.o.value = (fantasma ? .5 : 1) * (1 - k); for (const d of duvidas) d.material.uniforms.o.value = 1 - k; },
    mostra(i) { const s = S[i], k = s.L === 4 ? -1 : 1; let v = 0, m = -2; for (const f of s.faces) { const z = f.n.clone().applyQuaternion(pecas[i].quaternion).z * k; if (z > m) { m = z; v = f.valor; } } return v; }, // o número que ficou para cima
    volta() { if (this.sons.length !== q.sons.length) this.sons = q.sons.slice(); for (const p of pecas) p.visible = false; },
    centroDe(i) { return pecas[i].getWorldPosition(v3()); },
    tira() { this.morto = true; this.alvo.dispose(); jogadas.delete(this); cena.remove(g); for (const p of pecas) { p.userData.m.dispose(); p.userData.so.dispose(); } S.forEach((q) => q.solto && q.tex.dispose()); g.traverse((o) => { if (o.isMesh && !pecas.includes(o)) { o.geometry.dispose(); o.material.dispose(); } if (o.isPoints) { o.geometry.dispose(); o.material.dispose(); } }); },
  };
  function poeira(ps) { const A = [], B = [], n = 170; for (const p of ps) for (let i = 0; i < n; i++) { const d = v3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(); A.push(p.position.x + d.x * .92, p.position.y + d.y * .92, p.position.z + d.z * .9); B.push(Math.random(), Math.random(), Math.random(), Math.random()); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(A, 3)); ge.setAttribute('a', new T.Float32BufferAttribute(B, 4)); const m = new T.Points(ge, new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { t: { value: 0 }, o: { value: 1 }, e: { value: 10 } }, vertexShader: 'attribute vec4 a; uniform float t,e; varying float k,b; void main(){ float s=t-a.x*.85; k=clamp(s/(1.2+a.y),0.,1.); vec3 p=position; float f=max(0.,s); p.xy+=vec2(.75,.5)*f*(.5+a.z)+vec2(sin(f*3.+a.w*9.),cos(f*2.6+a.z*9.))*.22*f; p.z+=f*(1.2+a.w*1.5)*.6; b=a.w; vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=s<0.?0.:e*(.35+a.y*.9)*(1.-k*.6)/-v.z; }', fragmentShader: 'uniform float o; varying float k,b; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.2,d)*(1.-k)*o; vec3 c=mix(vec3(1.,.42,.10),mix(vec3(.16),vec3(.52,.49,.46),b),smoothstep(0.,.28,k)); gl_FragColor=vec4(c,a*.85); }' })); m.frustumCulled = false; m.renderOrder = 20; g.add(m); return m; }
  j.alvo = new T.WebGLRenderTarget(512, 512); uS.m.value = j.alvo.texture; j.zeraPo = () => cinza; j.some(0); jogadas.add(j); return j;
}

// ---------- o pedido do mestre: os dados do teste flutuam na frente da pessoa até ela clicar
let flu = null; const frente = new T.Vector3();
export function flutua(dados, { mudo = false, calmo = false } = {}) {
  if (!dados) { if (flu) flu.sai = true; return; } if (flu) somem();
  const g = new T.Group(), veu = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { o: { value: 0 }, c: { value: new T.Color(dados[0].cor) }, r: { value: 1.7 } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform float o,r; uniform vec3 c; varying vec2 u; void main(){ float d=length(u*vec2(r,1.)); gl_FragColor=vec4(c*exp(-d*d*5.)*.20,(.80+.14*smoothstep(.2,1.4,d))*o); }' })); veu.renderOrder = 30; veu.frustumCulled = false; g.add(veu);
  const pecas = dados.map((d) => { const s = solidoDe(d.lados, d.lados), p = new T.Mesh(s.geo, mudo ? vulto() : resina(s, d.cor, TINTA(d.cor), d.cor === '#d9d4c8')), u = mudo ? duvida() : null; p.renderOrder = 31; p.frustumCulled = false; g.add(p); if (u) { u.renderOrder = 34; g.add(u); } return { p, u, s, eixo: v3(Math.random() - .5, Math.random() - .5, Math.random() * .4).normalize(), q0: new T.Quaternion().setFromEuler(new T.Euler(Math.random() * 6, Math.random() * 6, 0)) }; });
  cena.add(g); flu = { g, veu, pecas, t: 0, k: 0, calmo, sai: false };
}
function somem() { cena.remove(flu.g); for (const { p, u, s } of flu.pecas) { p.material.dispose(); if (s.solto) s.tex.dispose(); if (u) { u.geometry.dispose(); u.material.dispose(); } } flu.veu.geometry.dispose(); flu.veu.material.dispose(); flu = null; }
function quadroFlu(cam, dt) {
  const f = flu, n = f.pecas.length; f.t += dt; f.k += ((f.sai ? 0 : 1) - f.k) * (1 - Math.exp(-dt * (f.sai ? 16 : 7))); if (f.sai && f.k < .02) return somem(); f.veu.material.uniforms.o.value = f.k; f.veu.material.uniforms.r.value = cam.aspect;
  const linhas = n > 5 ? 2 : 1, col = Math.ceil(n / linhas), meio = Math.max(1, Math.min(2.2, 1 + (col - 1) * .30)), z = 1 / (2 * Math.tan(cam.fov * Math.PI / 360) * (.115 / Math.max(meio, col * .33 / Math.min(1.6, cam.aspect)))); cam.getWorldDirection(frente); f.g.position.copy(cam.position).addScaledVector(frente, z); f.g.quaternion.copy(cam.quaternion);
  f.pecas.forEach(({ p, u, eixo, q0 }, i) => { const l = i / col | 0, c = Math.min(col, n - l * col), x = (i % col - (c - 1) / 2) * 2.5, y = ((linhas - 1) / 2 - l) * 2.5 + (f.calmo ? 0 : Math.sin(f.t * 1.7 + i) * .10), e = f.calmo ? 0 : f.t * .9 + 7 * (1 - Math.exp(-f.t * 1.6)); p.position.set(x, y + (1 - f.k) * (f.sai ? -1.5 : 3), 0); p.scale.setScalar(Math.max(.001, f.k)); p.quaternion.setFromAxisAngle(eixo, e).multiply(q0); if (u) { u.position.set(p.position.x, p.position.y, 1.2); u.scale.setScalar(Math.max(.001, f.k)); } });
}
const cinzaTam = new T.Vector2();
export function desenha(R, cam, dt, { forca = 1 } = {}) {
  if (!camSombra) return; luz.t.value += dt; luz.forca.value = forca; if (flu) quadroFlu(cam, dt); let algum = !!flu; const autoC = R.autoClear;
  for (const j of jogadas) { if (!j.g.visible || !j.pecas.some((p) => p.visible)) { if (!j.g.visible) continue; } algum = true; j.g.updateMatrixWorld(true);
    const po = j.zeraPo(); if (po) { R.getDrawingBufferSize(cinzaTam); po.material.uniforms.e.value = cinzaTam.y * .11 * j.g.scale.x / Math.tan(cam.fov * Math.PI / 360); }
    // a sombra é a forma do dado achatada na mesa, longe da luz
    const inv = j.g.matrixWorld.clone().invert(), outros = []; cena.traverse((o) => { if ((o.isMesh || o.isPoints) && o.visible && !(j.pecas.includes(o) && o.userData.m.uniforms.cinza.value < .55)) { outros.push(o); o.visible = false; } }); for (const p of j.pecas) { p.material = p.userData.so; p.userData.so.uniforms.grupo.value.copy(inv); }
    const a = R.getRenderTarget(), cor = R.getClearColor(new T.Color()).clone(), al = R.getClearAlpha(); R.setRenderTarget(j.alvo); R.setClearColor(0, 0); R.autoClear = true; R.render(cena, camSombra); R.setRenderTarget(a); R.setClearColor(cor, al); for (const p of j.pecas) p.material = p.userData.m; for (const o of outros) o.visible = true; }
  if (algum) { R.autoClear = false; R.clearDepth(); R.render(cena, cam); R.autoClear = autoC; }
}
export const vivas = jogadas;
