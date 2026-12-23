// A luz: um d20 de pedra preta, o fio de luz que desenha o contorno, o texto que acende e o acabamento de cinema.
// Tudo é desenhado numa escala só de brilho; a cor escolhida pelo mestre entra no fim, então serve para qualquer campanha.
const F = (1 + Math.sqrt(5)) / 2;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a);
const norm = (v) => { const l = len(v); return v.map((x) => x / l); };
const qEixo = (a, t) => { const s = Math.sin(t / 2); return [Math.cos(t / 2), a[0] * s, a[1] * s, a[2] * s]; };
const qMul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const qGira = (q, v) => qMul(qMul(q, [0, ...v]), [q[0], -q[1], -q[2], -q[3]]).slice(1);
const qDePara = (a, b) => qEixo(norm(cross(a, b)), Math.acos(Math.max(-1, Math.min(1, dot(a, b)))));

// ---------- o mesmo d20 da entrada do site: mesmos vértices e mesma numeração ----------
const V = [[-1, F, 0], [1, F, 0], [-1, -F, 0], [1, -F, 0], [0, -1, F], [0, 1, F], [0, -1, -F], [0, 1, -F], [F, 0, -1], [F, 0, 1], [-F, 0, -1], [-F, 0, 1]];
const FACES = [], ARESTAS = [];
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
  if (Math.abs(len(sub(V[i], V[j])) - 2) > .01) continue; ARESTAS.push({ i, j });
  for (let k = j + 1; k < 12; k++) if (Math.abs(len(sub(V[j], V[k])) - 2) < .01 && Math.abs(len(sub(V[i], V[k])) - 2) < .01) FACES.push({ v: [i, j, k], c: [0, 1, 2].map((e) => (V[i][e] + V[j][e] + V[k][e]) / 3), n: 0 });
}
let prox = 1; for (const f of FACES) { if (f.n) continue; const o = FACES.find((g) => !g.n && g !== f && len([0, 1, 2].map((e) => g.c[e] + f.c[e])) < .01); f.n = prox; o.n = 21 - prox++; }
for (const f of FACES) { f.normal = norm(f.c); f.cima = norm(sub(V[f.v[0]], f.c)); f.lado = cross(f.cima, f.normal); }
for (const a of ARESTAS) a.faces = FACES.filter((f) => f.v.includes(a.i) && f.v.includes(a.j)); FACES.sort((a, b) => a.n - b.n);
const RAIO = len(FACES[0].c), vinte = FACES[19];
const q1 = qDePara(vinte.normal, [0, 0, 1]), ap = sub(qGira(q1, V[vinte.v[0]]), qGira(q1, vinte.c)), PARADO = qMul(qEixo([0, 0, 1], Math.PI / 2 - Math.atan2(ap[1], ap[0])), q1);
const E1 = norm([1, .35, .2]), E2 = norm([.2, 1, -.45]);
export const giro = (a, b) => qMul(PARADO, qMul(qEixo(E1, a), qEixo(E2, b))); // giro(0, 0) = parado no 20
// ordem em que o fio de luz passa: sai de um vértice e se espalha pelos vizinhos
const chega = Array(12).fill(1e9); chega[vinte.v[1]] = 0;
for (let volta = 0; volta < 4; volta++) for (const [n, a] of ARESTAS.entries()) { const d = 1 + ((n * 7) % 5) * .09; chega[a.j] = Math.min(chega[a.j], chega[a.i] + d); chega[a.i] = Math.min(chega[a.i], chega[a.j] + d); }
const FIM = Math.max(...chega) + 1; for (const a of ARESTAS) { if (chega[a.i] > chega[a.j]) [a.i, a.j] = [a.j, a.i]; a.ini = chega[a.i] / FIM; a.dura = 1 / FIM; }

// ---------- desenho ----------
const VS = `#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const CAB = `#version 300 es
precision highp float;in vec2 v;out vec4 s;uniform float asp;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float r=0.,a=.5;for(int i=0;i<4;i++){r+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return r;}
`;
// o corpo do dado: cada ponto é um raio que bate na pedra e reflete luzes de estúdio
const CORPO = CAB + `uniform vec3 fn[20],fu[20],fr[20];uniform mat3 rot;uniform float esc,luz,acende,raio,num;uniform vec2 pos;uniform sampler2D nums,risco;
float caixa(vec3 r,vec3 d,vec3 u,vec2 t,float m){float k=dot(r,d);if(k<=0.)return 0.;vec3 l=cross(d,u);vec2 q=abs(vec2(dot(r,l),dot(r,u))/k)-t;return smoothstep(m,-m,max(q.x,q.y));}
float estudio(vec3 r,float m){
 float o=.006+.03*smoothstep(0.,1.,r.y);
 o+=1.6*caixa(r,normalize(vec3(-.62,.62,.48)),normalize(vec3(.5,.7,-.2)),vec2(.42,.26),m);
 o+=1.5*caixa(r,normalize(vec3(.94,.1,.12)),vec3(0.,1.,0.),vec2(.07,.9),m*.6);o+=.8*caixa(r,normalize(vec3(.35,.9,.25)),normalize(vec3(1.,-.4,0.)),vec2(.8,.035),m*.5);o+=.5*caixa(r,normalize(vec3(-.98,-.05,.2)),vec3(0.,1.,0.),vec2(.03,.7),m*.5);
 o+=.55*caixa(r,normalize(vec3(-.5,-.75,-.25)),normalize(vec3(.8,-.5,0.)),vec2(.5,.07),m);
 return o;}
void main(){
 vec2 q=(v-.5)*vec2(asp,1.)-pos;float S=esc/1.902;q/=S;if(dot(q,q)>4.6)discard;
 vec3 o=rot*vec3(0.,0.,8.),d=normalize(rot*vec3(q,-8.)); // tudo no espaço do dado
 float a=-1e9,b=1e9;int f=0;
 for(int i=0;i<20;i++){float nd=dot(fn[i],d),no=raio-dot(fn[i],o);float t=no/nd;if(nd<0.){if(t>a){a=t;f=i;}}else b=min(b,t);}
 float borda=(b-a);if(borda<=0.)discard;
 vec3 P=o+d*a,N=fn[f];float seg=-1e9;vec3 N2=N;for(int i=0;i<20;i++){if(i==f)continue;float k=dot(fn[i],P);if(k>seg){seg=k;N2=fn[i];}}
 float e=raio-seg,ch=smoothstep(.045,.0,e);vec3 Nb=normalize(mix(N,N2,ch*.5)+.30*(P-N*raio)); // quina gasta e face levemente abaulada, como pedra polida
 vec2 uv=vec2(dot(P,fr[f]),dot(P,fu[f]));
 vec4 R=texture(risco,uv*.34+vec2(float(f)*.37,float(f)*.61));Nb=normalize(Nb+(R.r-.5)*.10*fr[f]+(R.g-.5)*.10*fu[f]);
 vec3 r=reflect(d,Nb);mat3 volta=transpose(rot);vec3 rv=volta*r,nv=volta*Nb,dv=volta*d;
 float fres=.055+.945*pow(1.-max(0.,-dot(nv,dv)),5.);
 float c=estudio(rv,.13)*(fres*1.1+.10)+estudio(rv,.45)*.022+.010*max(0.,dot(nv,normalize(vec3(-.5,.7,.6))));
 c+=ch*(.10+.35*estudio(rv,.3))*.5;c*=.75+.5*R.b;
 int k=f;vec2 cel=vec2(float(k%5),float(3-k/5));vec2 nu=uv/1.25+.5;float tx=0.;
 if(nu.x>.01&&nu.x<.99&&nu.y>.01&&nu.y<.99)tx=texture(nums,(cel+nu)/vec2(5.,4.)).r;
 float vista=smoothstep(.15,.6,-dot(volta*N,dv));float gr=tx*vista;
 c=mix(c,c*.6+.12,gr*num);c*=luz;if(f==19)c+=gr*acende*1.9;
 float aa=smoothstep(0.,.05,borda);s=vec4(c*aa,0.,0.,aa);}`;
const RISCO_VS = `#version 300 es
in vec2 p;in vec4 ab;in vec4 k;out vec2 u;flat out vec4 seg;flat out vec4 kk;uniform float asp;
void main(){vec2 a=ab.xy,b=ab.zw,d=b-a;float l=length(d);d=l>1e-5?d/l:vec2(1.,0.);vec2 n=vec2(-d.y,d.x);float m=k.y*5.+k.z*.12;
 u=mix(a-d*m,b+d*m,p.x*.5+.5)+n*m*p.y;seg=ab;kk=k;gl_Position=vec4(u*2./vec2(asp,1.),0.,1.);}`;
const RISCO_FS = `#version 300 es
precision highp float;in vec2 u;flat in vec4 seg;flat in vec4 kk;out vec4 s;
void main(){vec2 a=seg.xy,e=seg.zw-a,q=u-a;float t=clamp(dot(q,e)/max(dot(e,e),1e-9),0.,1.),d=length(q-e*t);
 float c=exp(-d*d/(kk.y*kk.y)),h=kk.z*(exp(-d*70.)*.13+exp(-d*24.)*.03)*smoothstep(kk.y*5.+kk.z*.12,0.,d);float vivo=.62+.38*cos(6.283*(t*.7+kk.w));s=vec4(kk.x*vivo*(c+h),0.,0.,1.);}`;
// clarão: o ponto de onde a luz abre, a faixa horizontal de lente e o halo largo atrás do texto
const CLARAO = CAB + `uniform vec4 cl;uniform vec2 pos;uniform float t;void main(){vec2 q=(v-.5)*vec2(asp,1.)-pos;float r=length(q);
 float o=cl.x*(.0016/(r*r+.0009)+.30*exp(-r*5.5));o+=cl.y*exp(-abs(q.y)*330.)*exp(-abs(q.x)*2.1)*1.5+cl.y*exp(-abs(q.y)*42.)*exp(-abs(q.x)*2.8)*.16;
 float f=fbm(q*2.2+vec2(t*.05,-t*.03)+fbm(q*3.+t*.03));vec2 g=q*vec2(.62,1.25);o+=cl.z*exp(-dot(g,g)*7.5)*(.4+.6*f);
 s=vec4(o,0.,0.,1.);}`;
const LETRA = CAB + `uniform sampler2D tx;uniform float brilho,abre,zoom,t,varre;void main(){vec2 u=(v-.5)/zoom+.5;float a=texture(tx,u).r;float x=abs(u.x-.5)*asp,y=(u.y-.5);
 float m=smoothstep(abre,abre-.34,x+y*.12);float luzinha=exp(-pow((x*sign(u.x-.5)-varre+y*.5)*5.,2.));s=vec4(a*m*brilho*(.86+.10*n(vec2(u.x*9.,t*.5))+.55*luzinha),0.,0.,1.);}`;
// escurece de leve atrás das letras, para o texto ler bem por cima da luz
const SOMBRA = CAB + `uniform sampler2D tx;uniform float forca;void main(){float a=textureLod(tx,v,5.).r+textureLod(tx,v,6.5).r;s=vec4(0.,0.,0.,min(.86,a*2.4)*forca);}`;
const RAIOS = CAB + `uniform sampler2D a;uniform vec2 foco;uniform float forca;void main(){vec2 d=(foco-v)*.62;float o=0.,w=1.,W=0.,j=h(gl_FragCoord.xy*.071);for(int i=0;i<44;i++){float k=(float(i)+j)/44.;o+=min(texture(a,v+d*k).r,1.4)*w;W+=w;w*=.955;}s=vec4(o/W*forca,0.,0.,1.);}`;
const DESCE = CAB + `uniform sampler2D a;uniform vec2 px;void main(){float o=texture(a,v).r*4.;o+=texture(a,v+px*vec2(1,1)).r+texture(a,v+px*vec2(-1,1)).r+texture(a,v+px*vec2(1,-1)).r+texture(a,v-px).r;s=vec4(o/8.,0.,0.,1.);}`;
const SOBE = CAB + `uniform sampler2D a;uniform vec2 px;uniform float g;void main(){float o=0.;o+=texture(a,v+px*vec2(-2,0)).r+texture(a,v+px*vec2(2,0)).r+texture(a,v+px*vec2(0,2)).r+texture(a,v+px*vec2(0,-2)).r;o+=2.*(texture(a,v+px*vec2(-1,1)).r+texture(a,v+px).r+texture(a,v+px*vec2(1,-1)).r+texture(a,v-px).r);s=vec4(o/12.*g,0.,0.,1.);}`;
const COPIA = CAB + `uniform sampler2D a;void main(){s=vec4(texture(a,v).r,0.,0.,1.);}`;
const FINAL = CAB + `uniform sampler2D a,bl;uniform float t,luz,grao,bri;uniform vec3 cor;void main(){vec2 q=v-.5;float r=dot(q,q);
 float c=texture(a,v).r,b=texture(bl,v).r*bri;float L=(c+b)*luz*mix(1.,smoothstep(.75,.12,r*1.1),.7);
 float quente=smoothstep(.25,1.5,L);vec3 o=1.-exp(-L*1.35*mix(cor,vec3(dot(cor,vec3(.333)))*.35+vec3(.75),quente*.8+.12*step(.02,c)));o=pow(o,vec3(1./2.1));o=mix(o,o*o*(3.-2.*o),.75);
 vec3 p3=fract(vec3((gl_FragCoord.xy+floor(fract(t*7.13)*997.)*vec2(3.,7.)).xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);float g=fract((p3.x+p3.y)*p3.z)-.5;
 float cinza=dot(o,vec3(.333));o+=g*(grao*(.25+1.2*sqrt(cinza)*(1.-cinza))+.006);s=vec4(o,1.);}`;

export class Motor {
  constructor(tela) {
    this.tela = tela; const g = this.g = tela.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.QSMP_TESTE }); if (!g) throw new Error('sem webgl2');
    this.fino = !!g.getExtension('EXT_color_buffer_float') || !!g.getExtension('EXT_color_buffer_half_float');
    this.prog = {}; for (const [k, fs] of Object.entries({ corpo: CORPO, clarao: CLARAO, letra: LETRA, sombra: SOMBRA, raios: RAIOS, desce: DESCE, sobe: SOBE, copia: COPIA, fim: FINAL })) this.prog[k] = this.programa(VS, fs); this.prog.risco = this.programa(RISCO_VS, RISCO_FS);
    this.tri = g.createVertexArray(); g.bindVertexArray(this.tri); this.buffer([-1, -1, 3, -1, -1, 3]); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.fios = g.createVertexArray(); g.bindVertexArray(this.fios); this.buffer([-1, -1, 1, -1, -1, 1, 1, 1]); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.bFios = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, this.bFios); for (const i of [1, 2]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, (i - 1) * 16); g.vertexAttribDivisor(i, 1); }
    this.tx = {}; this.numeros(); this.pedra(); this.medir();
  }
  buffer(d) { const g = this.g, b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array(d), g.STATIC_DRAW); }
  programa(vs, fs) {
    const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); g.attachShader(p, x); }
    ['p', 'ab', 'k'].forEach((n, i) => g.bindAttribLocation(p, i, n)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p));
    const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i); u[a.name.replace('[0]', '')] = [g.getUniformLocation(p, a.name), a.type]; } return { p, u };
  }
  imagem(nome, c, repete) { const g = this.g; if (this.tx[nome]) g.deleteTexture(this.tx[nome]); const t = this.tx[nome] = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, c); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const w = repete ? g.REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); const an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
  numeros() { const c = document.createElement('canvas'); c.width = 1280; c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1280, 1024); x.fillStyle = '#fff'; x.font = '600 128px "QC Inter", Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let n = 1; n <= 20; n++) { const X = ((n - 1) % 5 + .5) * 256, Y = (Math.floor((n - 1) / 5) + .5) * 256; x.fillText(n, X, Y + 8); if (n === 6 || n === 9) x.fillRect(X - 30, Y + 70, 60, 8); } this.imagem('nums', c); }
  pedra() { // riscos e manchas da pedra, sempre os mesmos
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); let sem = 7; const r = () => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    x.fillStyle = 'rgb(128,128,128)'; x.fillRect(0, 0, N, N); for (let i = 0; i < 90; i++) { const R = 25 + r() * 90, a = r() * N, b = r() * N, v = () => Math.round(r() * 255); const cr = `${v()},${v()},${v()}`; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { const g = x.createRadialGradient(a + dx, b + dy, 0, a + dx, b + dy, R); g.addColorStop(0, `rgba(${cr},.10)`); g.addColorStop(1, `rgba(${cr},0)`); x.fillStyle = g; x.fillRect(0, 0, N, N); } }
    x.lineCap = 'round'; for (let k = 0; k < 46; k++) { let a = r() * N, b = r() * N, an = r() * 6.28; x.strokeStyle = `rgba(${r() < .5 ? 235 : 20},${r() < .5 ? 235 : 20},255,${.12 + r() * .3})`; x.lineWidth = .4 + r() * 1.1; x.beginPath(); x.moveTo(a, b); for (let i = 0; i < 12 + r() * 50; i++) { an += (r() - .5) * .3; a += Math.cos(an) * 6; b += Math.sin(an) * 6; x.lineTo(a, b); } x.stroke(); } this.imagem('risco', c, true); }
  alvo(w, h) { const g = this.g, t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); if (this.fino) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA16F, w, h, 0, g.RGBA, g.HALF_FLOAT, null); else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); const f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  medir() { // devolve true quando o tamanho mudou
    const w = Math.max(480, Math.min(this.max || 1920, Math.round(this.tela.clientWidth * Math.min(devicePixelRatio || 1, 2)))), h = Math.round(w * 9 / 16); if (this.larg === w) return false; this.larg = w; this.tela.width = w; this.tela.height = h; const g = this.g;
    for (const a of [this.cheio, this.meio, ...(this.piram || [])]) if (a) { g.deleteTexture(a.t); g.deleteFramebuffer(a.f); } this.cheio = this.alvo(w, h); this.meio = this.alvo(w >> 1, h >> 1); this.piram = [1, 2, 3, 4, 5, 6].map((k) => this.alvo(Math.max(4, w >> k), Math.max(4, h >> k))); return true;
  }
  usa(nome, alvo, vals, n) {
    const g = this.g, { p, u } = this.prog[nome]; g.bindFramebuffer(g.FRAMEBUFFER, alvo ? alvo.f : null); g.viewport(0, 0, alvo ? alvo.w : this.tela.width, alvo ? alvo.h : this.tela.height); g.useProgram(p); let k = 0;
    for (const [nm, v] of Object.entries({ asp: 16 / 9, ...vals })) { if (!u[nm]) continue; const [l, t] = u[nm]; if (t === g.SAMPLER_2D) { g.activeTexture(g.TEXTURE0 + k); g.bindTexture(g.TEXTURE_2D, v); g.uniform1i(l, k++); } else if (t === g.FLOAT) g.uniform1f(l, v); else if (t === g.FLOAT_VEC2) g.uniform2fv(l, v); else if (t === g.FLOAT_VEC3) g.uniform3fv(l, v); else if (t === g.FLOAT_VEC4) g.uniform4fv(l, v); else g.uniformMatrix3fv(l, false, v); }
    if (n === undefined) { g.bindVertexArray(this.tri); g.drawArrays(g.TRIANGLES, 0, 3); } else { g.bindVertexArray(this.fios); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); }
  }
  /* d: { q, esc, pos, corpo, acende, fio (0 a 1 desenhado), contorno, largura, halo, clarao: [ponto, faixa, halo, 0], textos: [{ tx, brilho, abre, zoom, varre }], raios, foco, po, luz, cor, grao, bri } */
  quadro(t, d) {
    const g = this.g, pos = d.pos || [0, 0], esc = d.esc || .2, S = esc / 1.902; g.disable(g.BLEND);
    g.bindFramebuffer(g.FRAMEBUFFER, this.meio.f); g.clearColor(0, 0, 0, 1); g.clear(g.COLOR_BUFFER_BIT); g.bindFramebuffer(g.FRAMEBUFFER, this.cheio.f); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    if (d.clarao) this.usa('clarao', this.cheio, { cl: d.clarao, pos: d.posClarao || pos, t });
    if (d.corpo > .002 || d.acende > .002) { const i = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((e) => qGira(d.q, e)), rot = [0, 1, 2].flatMap((c) => i.map((l) => l[c])); // a transposta: do mundo para o dado
      g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); this.usa('corpo', this.cheio, { fn: FACES.flatMap((f) => f.normal), fu: FACES.flatMap((f) => f.cima), fr: FACES.flatMap((f) => f.lado), rot, esc, pos, raio: RAIO, luz: d.corpo, acende: d.acende || 0, num: d.num ?? 1, nums: this.tx.nums, risco: this.tx.risco }); g.blendFunc(g.ONE, g.ONE); }
    if (d.veu > .002) this.usa('clarao', this.cheio, { cl: [d.veu, 0, 0, 0], pos, t }); // a luz passa por cima do dado na troca para o nome
    const L = []; if (d.contorno > .002) { const v3 = V.map((v) => qGira(d.q, v)), pj = (p) => { const k = 8 / (8 - p[2]); return [pos[0] + p[0] * S * k, pos[1] + p[1] * S * k]; }, fr = new Map(FACES.map((f) => { const c = qGira(d.q, f.c), n = norm(c); return [f, dot(n, norm([-c[0], -c[1], 8 - c[2]])) > 0]; })), solido = Math.min(1, (d.corpo || 0) * 3);
      ARESTAS.forEach((a, n) => { const x = Math.min(1, ((d.fio ?? 1) - a.ini) / a.dura); if (x <= 0) return; const frente = a.faces.some((f) => fr.get(f)), A = v3[a.i], B = v3[a.j], M = A.map((e, i) => e + (B[i] - e) * x), z = (A[2] + M[2]) / 4 + .5, op = frente ? .55 + .45 * z : (.32 + .2 * z) * (1 - solido), viv = 1 + .12 * Math.sin(t * 1.7 + n * 2.1); L.push(...pj(A), ...pj(M), d.contorno * op * viv, d.largura || .0013, d.halo ?? 1, n * .37 - t * .22); if (x < 1) { const m = pj(M); L.push(...m, ...m, d.contorno * 2.2 * (frente ? 1 : .5 * (1 - solido)), .0034, 1.6, 0); } }); }
    if (d.po > .002) for (let i = 0; i < 70; i++) { const s = (k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, pr = s(5), x = ((s(1) + t * (.004 + .012 * s(3)) * (s(4) - .3)) % 1 + 1) % 1, y = ((s(2) + t * (.003 + .009 * s(6))) % 1 + 1) % 1, X = (x - .5) * 1.9, Y = (y - .5) * 1.05, b = d.po * Math.exp(-(X * X * 1.2 + Y * Y * 3)) * (.5 + .5 * Math.sin(t * (.4 + s(7)) + i)) * (.05 + .3 * (1 - pr)); L.push(X, Y, X, Y, b, .0008 + .0042 * pr * pr, 0, 0); }
    if (L.length) { g.blendEquation(g.MAX); g.bindBuffer(g.ARRAY_BUFFER, this.bFios); g.bufferData(g.ARRAY_BUFFER, new Float32Array(L), g.DYNAMIC_DRAW); this.usa('risco', this.cheio, {}, L.length / 8); g.blendEquation(g.FUNC_ADD); }
    if (d.sombra > .002) { g.blendFunc(g.ZERO, g.ONE_MINUS_SRC_ALPHA); for (const x of d.textos) this.usa('sombra', this.cheio, { tx: this.tx[x.tx], forca: d.sombra * Math.min(1, x.brilho * 1.7) }); g.blendFunc(g.ONE, g.ONE); }
    for (const x of d.textos || []) { if (!(x.brilho > .002) || !this.tx[x.tx]) continue; const o = { tx: this.tx[x.tx], brilho: x.brilho, abre: x.abre ?? 9, zoom: x.zoom || 1, varre: x.varre ?? -9, t }; this.usa('letra', this.cheio, o); if (x.raio && d.raios > .002) this.usa('letra', this.meio, o); }
    if (d.raios > .002) this.usa('raios', this.cheio, { a: this.meio.t, foco: d.foco || [.5, .5], forca: d.raios });
    g.disable(g.BLEND); const P = this.piram; let de = this.cheio; for (const a of P) { this.usa('desce', a, { a: de.t, px: [1 / de.w, 1 / de.h] }); de = a; } g.enable(g.BLEND); for (let i = P.length - 1; i > 0; i--) this.usa('sobe', P[i - 1], { a: P[i].t, px: [.7 / P[i].w, .7 / P[i].h], g: .82 }); g.disable(g.BLEND);
    this.usa('fim', null, { a: this.cheio.t, bl: P[0].t, t, luz: d.luz ?? 1, grao: d.grao ?? .05, bri: d.bri ?? .034, cor: d.cor || [1, 1, 1] });
  }
}
