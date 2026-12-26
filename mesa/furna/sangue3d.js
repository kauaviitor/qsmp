// Símbolos e manchas de sangue na cena em 3D: o mesmo desenho da mesa, deitado sobre a pedra, molhado, pulsando, e com gente que sai de dentro dele.
import * as T from '../../pistas/three.module.min.js';
import { SIMBOLOS, MANCHAS, desenha } from '../sangue-desenhos.js'; import { U, PL, PLV, cor } from './cena.js'; import { Token } from './tokens.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), N = 60, guarda = new Map();
const papel = (tipo, f) => { const k = tipo + f; if (!guarda.has(k)) { const c = desenha(tipo, f), t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 8; t.minFilter = T.LinearMipmapLinearFilter; guarda.set(k, { c, t }); } return guarda.get(k); };
export const nome = (s) => (s.tipo === 'sim' ? SIMBOLOS : MANCHAS)[s.f][0];
export const DESENHOS = [...SIMBOLOS.map((s, f) => ({ tipo: 'sim', f, nome: s[0] })), ...MANCHAS.map((s, f) => ({ tipo: 'man', f, nome: s[0] }))];
export function mini(tipo, f) { const g = papel(tipo, f); if (!g.u) { const c = document.createElement('canvas'), n = 144; c.width = c.height = n; const x = c.getContext('2d'); x.drawImage(g.c, 0, 0, n, n); const d = x.getImageData(0, 0, n, n), q = d.data; for (let i = 0; i < q.length; i += 4) { q[i + 3] = q[i]; q[i] = 190; q[i + 1] = 24; q[i + 2] = 20; } x.putImageData(d, 0, 0); g.u = c.toDataURL(); } return g.u; }
const RUIDO = `float hs(vec2 q){ return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5); } float ns(vec2 q){ vec2 i=floor(q),f=fract(q); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y); }
 vec2 le(vec2 u,float b){ if(u.x<0.||u.x>1.||u.y<0.||u.y>1.) return vec2(0.); vec2 q=texture2D(sm,u,b).rg; return vec2(q.x,q.y/max(q.x,.02)); }`;
function pele(d) {
  const u = { t: U.t, uG: U.G, sm: { value: papel(d.tipo, d.f).t }, abre: { value: 0 }, ativ: { value: 0 }, roto: { value: 0 }, op: { value: 1 }, molha: { value: d.tipo === 'man' ? .75 : .25 }, raio: { value: d.r }, giro: { value: new T.Vector2(1, 0) } };
  const m = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, u, { uV: PL.uV });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aLuz; varying vec4 vL; varying vec2 vS; ' + PLV).replace('#include <begin_vertex>', '#include <begin_vertex>\n vL=aLuz; vS=uv;').replace('#include <project_vertex>', 'vec4 mvPosition=viewMatrix*vec4(afunda(transformed),1.); vec4 pq=mvPosition; pq.xyz*=1.-min(.012,.08/length(pq.xyz)); gl_Position=projectionMatrix*pq;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uG[4]; uniform sampler2D sm; uniform float t,abre,ativ,roto,op,molha,raio; uniform vec2 giro; varying vec4 vL; varying vec2 vS; ${RUIDO}`)
      .replace('#include <map_fragment>', `vec2 q=(vS-.5)*raio, w=vec2(ns(q*9.),ns(q*9.+31.))-.5, u=vS+w*.012; vec2 s=le(u,0.), d=le(u,2.); float hl=le(u,4.6).x; float fr=abre*1.25-d.y, v=smoothstep(0.,.09,fr), novo=(1.-smoothstep(0.,.3,fr))*v*step(abre,.999);
 float c=smoothstep(.26,.52,s.x*.55+d.x*.75+(ns(q*34.)-.5)*.16)*v, molh=max(max(ativ,novo),molha)*(1.-roto);
 vec2 g=q*2.6+w*.8, ig=floor(g), fg=fract(g); float d1=9., d2=9.; vec2 id=vec2(0.); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 e=vec2(float(i),float(j)), o=vec2(hs(ig+e),hs(ig+e+19.)); float k=length(e+o-fg); if(k<d1){ d2=d1; d1=k; id=ig+e; } else if(k<d2) d2=k; }
 c*=1.-roto*max(1.-smoothstep(.05,.13,d2-d1),step(hs(id+5.),.34));
 float e0=.0045, mm=le(u,1.6).x, gx=le(u+vec2(e0,0.),1.6).x-mm, gy=le(u+vec2(0.,e0),1.6).x-mm;
 vec3 seco=mix(vec3(.120,.013,.009),vec3(.060,.008,.006),smoothstep(.25,.6,d.x)*(1.-smoothstep(.6,.95,d.x)))*(.72+.5*ns(q*22.)), vivo=mix(vec3(.115,.002,.003),vec3(.045,.001,.002),smoothstep(.5,1.,d.x));
 float bate=pow(.5+.5*sin(t*2.6),6.)+.55*pow(.5+.5*sin(t*2.6-.75),6.), onda=.5+.5*sin(t*1.7-d.y*11.);
 vec3 fogo=vec3(1.,.035,.02)*ativ*v*(1.-roto)*(c*(.012+.05*onda*onda+.15*bate)*(.35+.65*smoothstep(.35,.95,d.x))+hl*(.012+.06*bate)*(1.-c*.6))+vec3(.9,.03,.02)*novo*c*.25;
 float al=clamp(c*mix(.96,.97,molh)+hl*ativ*.10*(1.-roto),0.,1.); diffuseColor=vec4(mix(seco,vivo,molh)*(1.-roto*.45)*smoothstep(0.,.3,c+.05),al*op); if(diffuseColor.a<.004) discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.88,.17,molh);')
      .replace('#include <normal_fragment_maps>', 'normal=normalize(normal-((viewMatrix*vec4(giro.x,0.,giro.y,0.)).xyz*gx+(viewMatrix*vec4(giro.y,0.,-giro.x,0.)).xyz*gy)*2.6*(.3+molh));')
      .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n irradiance+=(uG[0]*vL.x+uG[1]*vL.y+uG[2]*vL.z+uG[3]*vL.w)*1.0+vec3(.03,.03,.04);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=fogo;'); };
  m.customProgramCacheKey = () => 'sangue3d'; return { m, u };
}
export function sangue(mundo, chao, L, pasta, ctrl) {
  const itens = [], pocas = [], sobem = [], dentro = new Set(), idx = []; for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const a = k * (N + 1) + i, b = a + N + 1; idx.push([a, b, a + 1, a + 1, b, b + 1]); }
  const luz = new T.PointLight(cor('#ff2a18'), 0, 7, 2), lz = new T.Vector4(); mundo.add(luz); let conta = 0, sel = null;
  // o quadrado do desenho cai sobre a pedra ponto a ponto; onde não dá para pisar ele não existe
  function deita(s) { const g = s.malha.geometry, P = g.attributes.position, Q = g.attributes.uv, Z = g.attributes.aLuz, c = Math.cos(s.g), n = Math.sin(s.g), ok = []; for (let k = 0, j = 0; k <= N; k++) for (let i = 0; i <= N; i++, j++) { const a = (i / N - .5) * s.r, b = (k / N - .5) * s.r, x = s.x + a * c - b * n, z = s.z + a * n + b * c, y = chao.y(x, z), bom = y < 50 && chao.pisa(x, z); ok.push(bom); P.setXYZ(j, x, (bom ? y : -9) + .028, z); Q.setXY(j, i / N, 1 - k / N); chao.luz(x, z, lz); Z.setXYZW(j, lz.x, lz.y, lz.z, lz.w); }
    const I = []; for (const f of idx) if (ok[f[0]] && ok[f[1]] && ok[f[2]] && ok[f[5]]) I.push(...f); g.setIndex(I); g.computeVertexNormals(); P.needsUpdate = Q.needsUpdate = Z.needsUpdate = true; s.u.raio.value = s.r; s.u.giro.value.set(c, n); }
  function cria(d) { const { m, u } = pele(d), g = new T.BufferGeometry(), q = (N + 1) ** 2; for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2], ['aLuz', 4]]) g.setAttribute(k, new T.BufferAttribute(new Float32Array(q * n), n)); const s = { id: ++conta, g: 0, r: d.tipo === 'sim' ? 3 : MANCHAS[d.f][1], st: d.tipo === 'sim' ? 'oculto' : 'seco', inv: null, arma: false, ...d, u }; s.malha = new T.Mesh(g, m); s.malha.receiveShadow = true; s.malha.frustumCulled = false; s.malha.renderOrder = d.tipo === 'sim' ? 1.5 : 1; mundo.add(s.malha); deita(s); return s; }
  const joga = (s) => { mundo.remove(s.malha); s.malha.geometry.dispose(); s.malha.material.dispose(); };
  async function invoca(s) { if (!s.inv || s.saindo) return; s.saindo = true; const { k, n } = s.inv, ze = k === 'zumbi'; try { for (let i = 0; i < n; i++) { const a = i * 2.4 + .6; let x = s.x, z = s.z; if (n > 1) for (let r = s.r * .32; r > .1; r *= .6) { const p = s.x + Math.cos(a) * r, q = s.z + Math.sin(a) * r; if (chao.pisa(p, q)) { x = p; z = q; break; } }
      const q = L.filter((t) => t.arte === k).length + 1, t = await new Token({ arte: k, nome: (ze ? 'Zumbi de Sangue ' : 'Rastejante ') + q, x, z, tipo: 'criatura', altura: ze ? 1.98 : 1.45, cor: '#c4362a', flip: i % 2 ? -1 : 1, nasceu: true }).carrega(pasta, chao); t.sobe = 0; t.quadro(0, chao, ctrl.cam, ctrl.C.alto); L.push(t); mundo.add(t.g); sobem.push(t); const p = cria({ tipo: 'man', f: 0, x, z, r: ze ? 1.7 : 2.1, g: a, st: 'seco' }); p.vida = 7; p.u.molha.value = 1; pocas.push(p); ctrl.est.criaturas = 1; ctrl.muda(); await new Promise((r) => setTimeout(r, 650)); } } finally { s.saindo = false; } }
  const X = { itens, deita, invoca, nome, aviso: () => {}, get sel() { return sel; }, escolhe(s) { sel = s || null; ctrl.muda(); }, pronto(s) { s.u.abre.value = 1; s.u.ativ.value = s.st === 'ativo' ? 1 : 0; return s; },
    poe(d) { if (itens.length >= 24) return null; const s = cria(d); itens.push(s); return s; }, tira(s) { itens.splice(itens.indexOf(s), 1); joga(s); if (sel === s) sel = null; ctrl.muda(); },
    muda(s, st) { if (s.st === st) return; const a = s.st; s.st = st; if (st === 'ativo') { if (a === 'oculto') s.u.abre.value = 0; invoca(s); } for (const k of [...dentro]) if (k.startsWith(s.id + '|')) dentro.delete(k); ctrl.muda(); },
    em(x, z) { let m = null; for (const s of itens) if ((!ctrl.dono || s.st !== 'oculto') && Math.hypot(x - s.x, z - s.z) < s.r * (s.tipo === 'sim' ? .46 : .36) && (!m || s.tipo === 'sim' || m.tipo !== 'sim')) m = s; return m; },
    perto(t) { return t && itens.find((s) => s.tipo === 'sim' && s.st !== 'oculto' && s.st !== 'roto' && Math.hypot(t.x - s.x, t.z - s.z) < s.r / 2 + .9); },
    quadro(dt, tempo) { const q = (v) => dt ? 1 - Math.exp(-dt * v) : 1; let forte = null;
      for (const s of itens) { const u = s.u; u.abre.value = Math.min(1, u.abre.value + dt / 2.6); u.ativ.value += ((s.st === 'ativo' ? 1 : 0) - u.ativ.value) * q(2.2); u.roto.value += ((s.st === 'roto' ? 1 : 0) - u.roto.value) * q(5); u.op.value += ((s.st === 'oculto' ? .34 : 1) - u.op.value) * q(6); s.malha.visible = !ctrl.dono || s.st !== 'oculto';
        if (s.st === 'ativo') { const d = ctrl.cam.position.distanceToSquared(luz.position.set(s.x, 0, s.z)); if (!forte || d < forte.d) forte = { s, d }; }
        if (s.tipo === 'sim' && s.arma && s.st !== 'ativo' && s.st !== 'roto') for (const t of L) if (t.tipo === 'pessoa') { const k = s.id + '|' + t.nome, em = Math.hypot(t.x - s.x, t.z - s.z) < s.r * .42; if (em && !dentro.has(k)) { dentro.add(k); X.aviso(s, t); } else if (!em) dentro.delete(k); } }
      if (forte) { const s = forte.s, b = Math.sin(tempo * 2.6) * .5 + .5; luz.position.set(s.x, chao.livreY(s.x, s.z) + .55, s.z); luz.intensity = (.7 + 1.9 * b ** 6) * s.u.ativ.value * Math.min(1.6, s.r / 3) * s.u.abre.value; } else luz.intensity = 0;
      for (let i = pocas.length; i--;) { const p = pocas[i]; p.u.abre.value = Math.min(1, p.u.abre.value + dt / .8); p.vida -= dt; if (p.vida < 2) p.u.op.value = Math.max(0, p.vida / 2); if (p.vida <= 0) { joga(p); pocas.splice(i, 1); } }
      for (let i = sobem.length; i--;) { const t = sobem[i]; t.sobe = Math.min(1, t.sobe + dt / 2.8); if (t.sobe >= 1) sobem.splice(i, 1); } } };
  return X;
}
