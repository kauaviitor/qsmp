// O cômodo onde o personagem está, aceso no chão enquanto ele procura. A varredura gira a partir dele.
import * as T from '../pistas/three.module.min.js'; import * as L from './luz.js';
let cena, malha, tex, u, alvo = 0, gira = 0, marca = '';
export function prepara(c, foco) { cena = c; u = { m: { value: null }, tam: { value: new T.Vector2(1, 1) }, de: { value: new T.Vector2() }, op: { value: 0 }, varre: { value: 0 }, nega: { value: 0 }, t: { value: 0 }, foco };
  malha = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 a; void main(){ a=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 a; uniform sampler2D m; uniform vec2 tam,de; uniform float op,varre,nega,t,foco; void main(){ float k=texture2D(m,a).r, d=smoothstep(.48,.62,k); if(d<=0.) discard; vec2 p=vec2(a.x,1.-a.y)*tam-de; float r=length(p); float borda=d*(1.-smoothstep(.62,.99,k));
      float g=fract(atan(p.y,p.x)/6.2832-t*.42), feixe=pow(g,5.)*smoothstep(.15,.7,r), fio=smoothstep(.985,1.,g)*smoothstep(.15,.7,r), onda=exp(-pow((r-fract(t*.42)*9.)*2.6,2.))*(1.-fract(t*.42));
      vec3 c=mix(vec3(1.,.90,.70),vec3(.62),nega); float v=d*.07+borda*.62+varre*d*(feixe*.34+fio*.4+onda*.22); gl_FragColor=vec4(c*v,v*.35)*op*foco; }` })); malha.renderOrder = 5; malha.visible = false; malha.frustumCulled = false; cena.add(malha); }
export function mostra(area, x, y, { varre = false, nega = false } = {}) { // area: null esconde
  if (!area) { alvo = 0; return; } alvo = 1; u.varre.value = varre ? 1 : 0; u.nega.value = nega ? 1 : 0; u.de.value.set(x, y); if (marca === area.marca) return; marca = area.marca;
  tex?.dispose(); tex = new T.DataTexture(area.mascara(), L.GX, L.GY); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true; u.m.value = tex; u.tam.value.set(area.w, area.h); malha.scale.set(area.w, area.h, 1); malha.position.set(0, 0, .012); }
export function quadro(dt, calmo) { if (!calmo) gira += dt; u.t.value = gira; u.op.value += (alvo - u.op.value) * Math.min(1, dt * 7); malha.visible = u.op.value > .01; if (!malha.visible) marca = ''; }
