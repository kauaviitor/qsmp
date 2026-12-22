// As lanternas que o mestre entrega: o modelo em 3D e os ícones. Quem mostra é o pistas.js.
import * as P from './pintura.js';
export const NOMES = { lan: 'Lanterna tática', uv: 'Lanterna ultravioleta' }, TECLA = { lan: 'F', uv: 'U' };
export const icone = (t) => `<svg viewBox="0 0 32 32" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g transform="rotate(-45 16 16)"><path d="M3 13h13l4-3.5h3v13h-3L16 19H3z"/><path d="M8.5 16h3"/>${t === 'uv' ? '<path d="M27 11.5h.01M27 16h.01M27 20.5h.01M30.5 13.7h.01M30.5 18.3h.01" stroke-width="2.6"/>' : '<path d="M27 10.5l3-1.6M27.5 16H31M27 21.5l3 1.6"/>'}</g></svg>`;

export default function lanternas({ T, tex, mats, metalMat, repetir }) {
  const PI = Math.PI, mat = (o, env = .6) => { const m = new T.MeshStandardMaterial({ envMapIntensity: env, ...o }); m.userData.env = env; mats.push(m); return m; };
  function recartilha() { // o xadrez áspero do cabo
    const [c, x] = P.tela(256, 256); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 256);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const a = i * 32 + 16, b = j * 32 + 16, g = x.createRadialGradient(a, b, 1, a, b, 17); g.addColorStop(0, '#fff'); g.addColorStop(1, '#222'); x.fillStyle = g; x.beginPath(); x.moveTo(a, b - 15); x.lineTo(a + 15, b); x.lineTo(a, b + 15); x.lineTo(a - 15, b); x.fill(); }
    return c;
  }
  function brilho(cor) { const [c, x] = P.tela(256, 256), g = x.createRadialGradient(128, 128, 2, 128, 128, 127); g.addColorStop(0, '#fff'); g.addColorStop(.1, '#fff'); g.addColorStop(.22, cor); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); return tex(c); }
  // corpo ao longo do eixo Y, com o vidro para cima
  return function criar(tipo) {
    const uv = tipo === 'uv', raiz = new T.Group(), corpo = new T.Group(); corpo.rotation.z = -PI / 2; raiz.add(corpo);
    const cor = new T.Color(uv ? '#a46bff' : '#ffe2b0'), casca = metalMat(uv ? '#7d8090' : '#55585e', uv ? .34 : .42), escuro = metalMat('#1d1f22', .5), anel = metalMat(uv ? '#8a5cff' : '#a3a7ad', .25);
    const xadrez = repetir(tex(recartilha(), 1), uv ? 5 : 7, uv ? 5 : 4), cabo = metalMat(uv ? '#5d606c' : '#3c3f43', .5); cabo.bumpMap = xadrez; cabo.bumpScale = 5;
    const peca = (pts, m, s = 72) => { const o = new T.Mesh(new T.LatheGeometry(pts.map(([r, y]) => new T.Vector2(r, y)), s), m); o.castShadow = o.receiveShadow = true; corpo.add(o); return o; };
    const r = uv ? .2 : .235, R = uv ? .36 : .44;
    peca([[0, -1.72], [r * .82, -1.72], [r * .98, -1.68], [r * 1.02, -1.62], [r * 1.02, -1.42], [r * .93, -1.4]], casca);
    peca([[r * .93, -1.4], [r * .93, -1.35]], anel); peca([[r, -1.35], [r, .18]], cabo);
    peca([[r, .18], [r * 1.12, .21], [r * 1.12, .32], [r * .96, .35], [r * .96, .42], [r * 1.12, .45], [r * 1.12, .56], [R * .84, .86], [R * .95, .92], [R, .96], [R, 1.3], [R * .97, 1.34], [R * .89, 1.34], [R * .88, 1.27]], casca, 96);
    for (const y of uv ? [1.02, 1.24] : [1.02, 1.1, 1.18]) peca([[R * 1.002, y - .022], [R * 1.025, y - .012], [R * 1.025, y + .012], [R * 1.002, y + .022]], y === 1.24 ? anel : escuro, 96);
    if (!uv) for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, d = new T.Mesh(new T.CylinderGeometry(.036, .036, .1, 14), escuro); d.position.set(Math.cos(a) * R * .965, 1.32, Math.sin(a) * R * .965); corpo.add(d); }
    // botão de borracha, no lado de quem olha
    const bt = new T.Mesh(new T.CylinderGeometry(.085, .1, .07, 28), mat({ color: uv ? '#5a35c9' : '#7d1f18', roughness: .85 })); bt.rotation.x = PI / 2; bt.position.set(-.04, .385, r + .035); corpo.add(bt);
    const base = new T.Mesh(new T.CylinderGeometry(.135, .15, .05, 32), escuro); base.rotation.x = PI / 2; base.position.set(-.04, .385, r + .005); corpo.add(base);
    // presilha
    const cl = new T.Mesh(new T.BoxGeometry(.035, 1.05, .15), anel); cl.position.set(r + .05, -.72, 0); cl.castShadow = true; corpo.add(cl); const cp = new T.Mesh(new T.BoxGeometry(.1, .09, .15), anel); cp.position.set(r + .02, -.2, 0); corpo.add(cp);
    // refletor e luz
    const esp = metalMat('#d9dce2', .14); esp.side = 2; peca([[.05, 1.02], [R * .4, 1.06], [R * .7, 1.16], [R * .87, 1.29]], esp, 64);
    const luzes = [], ponto = (x, z, q) => { const m = new T.MeshBasicMaterial({ color: '#2a2a2a', toneMapped: false }); mats.push(m); m.userData.env = 0; const o = new T.Mesh(new T.SphereGeometry(q, 20, 14), m); o.position.set(x, uv ? 1.17 : 1.06, z); corpo.add(o); luzes.push(m); };
    if (uv) { ponto(0, 0, .042); for (let i = 0; i < 8; i++) ponto(Math.cos(i * PI / 4) * R * .56, Math.sin(i * PI / 4) * R * .56, .042); } else ponto(0, 0, .085);
    const vidro = new T.Mesh(new T.CircleGeometry(R * .88, 64), new T.MeshPhysicalMaterial({ color: '#fff', roughness: .04, transparent: true, opacity: .14, envMapIntensity: 1, depthWrite: false })); vidro.material.userData.env = 1; mats.push(vidro.material); vidro.rotation.x = -PI / 2; vidro.position.y = 1.3; corpo.add(vidro);
    const halo = new T.Sprite(new T.SpriteMaterial({ map: brilho(uv ? '#5a2cff' : '#e0a860'), blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, opacity: 0, toneMapped: false })); halo.position.y = 1.34; corpo.add(halo); mats.push(halo.material); halo.material.userData.env = 0;
    // o facho no ar
    const L = 9, fm = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: T.AdditiveBlending, uniforms: { c: { value: cor }, f: { value: 0 } }, vertexShader: 'varying float k;varying vec3 n,e;void main(){k=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying float k;varying vec3 n,e;uniform vec3 c;uniform float f;void main(){float b=abs(dot(normalize(n),normalize(e)));gl_FragColor=vec4(c*pow(k,2.2)*pow(b,1.8)*f*.5,1.);}' });
    const g = new T.CylinderGeometry(2.5, R * .84, L, 64, 24, true); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); } g.translate(0, 1.32 + L / 2, 0); const facho = new T.Mesh(g, fm); facho.frustumCulled = false; facho.renderOrder = 5; corpo.add(facho); mats.push(fm); fm.userData.env = 0;
    const apagada = new T.Color(uv ? '#2b1a55' : '#6b6250'), acesa = new T.Color(uv ? '#c9b3ff' : '#fff6e4').multiplyScalar(1.6), dir = new T.Vector3();
    return { raiz, corpo, nome: 'lanterna', d: {}, v: () => undefined, limpar() {}, ligada: 0,
      // de frente para quem olha: 1 quando a luz bate direto no rosto
      frente(cam) { dir.set(1, 0, 0).applyQuaternion(raiz.quaternion); return Math.max(0, dir.dot(cam.position.clone().sub(raiz.position).normalize())); },
      acende(k, frente) { this.ligada = k; for (const m of luzes) m.color.lerpColors(apagada, acesa, k); fm.uniforms.f.value = k * Math.max(0, 1 - frente * 1.15); halo.material.opacity = k * Math.min(1, .12 + frente * .9); halo.scale.setScalar(.9 + frente ** 3 * 4.6); } };
  };
}
