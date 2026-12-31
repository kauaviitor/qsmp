// Áudio 3D: cada jogador ouve os outros conforme a posição dos tokens. O mestre e quem assiste ouvem todos, e todos ouvem o mestre.
// Aqui ficam a conta das distâncias, os ambientes, o medidor de barulho e o que o mestre controla. Os nós de som moram em src/espacial.js.
// Fica em est.voz3: { on, alc (metros), par (paredes abafam), cheio (0 a 2), amb: { mapa: tipo }, areas: [{ id, mapa, x, y, r, tipo }], med, lim }.
// O jogador recebe só o do mapa aberto: amb vira um tipo e areas, uma lista sem id. oc é a distância até quem está escondido, porque a posição dele o jogador não pode saber.
import * as M from './mesa.js'; import * as N from './rede.js'; import * as Direito from './direito.js'; import * as Tres from './tres.js';
const $ = (i) => document.getElementById(i), P = N.P, B = document.body;
const TIPOS = { nor: ['Normal', 'como dentro de uma casa'], mov: ['Movimentado', 'conversas em volta atrapalham'], cav: ['Caverna', 'as vozes fazem eco'] }, CHEIO = ['Pouca gente', 'Movimentado', 'Lotado'], tipoBom = (t) => (Object.hasOwn(TIPOS, t) ? t : 'nor');
const PADRAO = { on: 0, alc: 12, par: 1, cheio: 1, med: 0, lim: 68 }, PERTO = 1.5, COBRE = [.2, .5, .62]; // COBRE: quanto as conversas em volta tiram da voz dos outros
let X = null; const E = () => X.est(), J = () => ({ ...PADRAO, ...E().voz3 }), areasDe = (m) => (E().voz3?.areas || []).filter((a) => a.mapa === m), ambDe = (m) => tipoBom(E().voz3?.amb?.[m]);

// ---------- a conta: volume, filtro e lado
const parede = (a, b) => { try { return !M.enxerga(a.x, a.y, b.x, b.y); } catch { return false; } };
export function alcance(d, alc, bloq) { const t = Math.min(1, Math.max(0, (d - PERTO) / Math.max(1, alc - PERTO))); return { g: (1 - t) ** 1.7 * (bloq ? .4 : 1), f: Math.min(bloq ? 850 : 16000, 1500 + 14500 * (1 - t) ** 1.5) }; }
const onde = (t) => t && t.naMesa && t.pos[E().mapa] && (M.tokens.get(t.id)?.d || t.pos[E().mapa]);
// para que lado a tela está virada: no 2D, a direita do mapa; no 3D, a direita da câmera
function direita() { const c = Tres.ligada() && Tres.cena()?.cam?.matrixWorld?.elements, n = c && Math.hypot(c[0], c[2]); return n > .01 ? [c[0] / n, c[2] / n] : [1, 0]; }
function som(eu, p, j) { const dx = p.x - eu.x, dy = p.y - eu.y, d = Math.hypot(dx, dy), a = alcance(d, j.alc, j.par && d > .3 && parede(eu, p)); if (d < .05) return { ...a, x: 0, z: -1 };
  const [rx, ry] = direita(), k = Math.min(1, d / PERTO), x = (dx * rx + dy * ry) / d, z = (-dx * ry + dy * rx) / d; return { ...a, x: x * k, z: z * k - (1 - k) }; }
function ambiente(eu, v) { const w = { nor: 0, mov: 0, cav: 0 }; let resto = 1; for (const a of eu ? v.areas : []) { const q = Math.min(resto, Math.max(0, Math.min(1, (a.r + .75 - Math.hypot(eu.x - a.x, eu.y - a.y)) / 1.5))); w[a.tipo] += q; resto -= q; } w[v.amb] += resto; return { mov: w.mov, cav: w.cav, cheio: v.cheio }; }

let ligado = false, medAntes = false, ultB = -1, emB = 0;
function passo() {
  const v = E().voz3, jogador = !X.mestre() && !X.plateia, vivo = !!v && jogador && B.dataset.tela === 'mapa';
  if (vivo && v.on) { ligado = true; const eu = onde(X.meu()), l = {}; if (eu) for (const p of P.quem()) { if (p.papel !== 'JOGADOR' || !p.email) continue; const q = N.jid(p.email), o = onde(E().tokens.find((t) => t.dono === q)); if (o) l[p.id] = som(eu, o, v); else if (v.oc[q]) l[p.id] = { ...alcance(v.oc[q][0], v.alc, v.par && v.oc[q][1]), x: 0, z: -1 }; } const amb = ambiente(eu, v), sobra = 1 - amb.mov * COBRE[v.cheio]; for (const k in l) l[k].g *= sobra; P.espaco({ l, amb }); }
  else if (ligado) { ligado = false; P.espaco(null); }
  const med = vivo && !!v.med; if (med !== medAntes) { medAntes = med; if (!med) P.barulho(false); ultB = -1; pinta(); }
  if (med) { const b = P.barulho(true), n = b.mudo ? -2 : b.v, h = performance.now(); meuNivel(b, v.lim); if (Math.abs(n - ultB) >= 2 || h - emB > 1500) { ultB = n; emB = h; N.pede({ t: 'bar', v: b.v, m: b.mudo ? 1 : 0 }); } }
  if (X.mestre()) { if (J().med) niveis(); circulos(); }
}

// ---------- medidor de barulho
const nivel = new Map(); // (mestre) jogador -> { v, m, em, desde, avisou }
const barra = (nome, cor) => `<b style="--c:${cor}">${X.texto(nome)}</b><i><u></u><s></s></i><em></em>`;
let caixa = null; const poeCaixa = () => { if (!caixa) { caixa = document.createElement('div'); caixa.id = 'barulho'; caixa.setAttribute('role', 'group'); B.appendChild(caixa); } return caixa; };
function linha(el, v, lim, txt, alto) { el.querySelector('u').style.width = v + '%'; el.querySelector('s').style.left = lim + '%'; const e = el.querySelector('em'); if (e.textContent !== txt) e.textContent = txt; el.classList.toggle('alto', alto); }
const frase = (v, lim, m) => (m ? 'Microfone fechado' : v >= lim ? 'Alto demais' : v > lim - 14 ? 'Quase' : v > 4 ? 'Baixo' : 'Em silêncio');
function meuNivel(b, lim) { const c = poeCaixa(); let el = c.querySelector('.eu'); if (!el) { c.innerHTML = `<div class="eu">${barra('Seu barulho', '#d9d4c8')}</div>`; el = c.firstChild; c.setAttribute('aria-label', 'Seu barulho'); } linha(el, b.mudo ? 0 : b.v, lim, frase(b.v, lim, b.mudo), !b.mudo && b.v >= lim); }
function niveis() { const c = poeCaixa(), l = E().tokens.filter((t) => t.dono && t.naMesa), lim = J().lim, h = Date.now(), k = l.map((t) => t.id + t.nome + t.cor).join(); if (c.dataset.k !== k) { c.dataset.k = k; c.setAttribute('aria-label', 'Barulho de cada jogador'); c.innerHTML = '<h3>Barulho</h3>' + (l.map((t) => `<div data-q="${t.dono}">${barra(t.nome, N.corBoa(t.cor))}</div>`).join('') || '<p>Nenhum jogador na mesa.</p>'); }
  for (const el of c.querySelectorAll('[data-q]')) { const n = nivel.get(el.dataset.q), vivo = n && h - n.em < 4000; linha(el, vivo && !n.m ? n.v : 0, lim, vivo ? frase(n.v, lim, n.m) : 'Fora da mesa', !!vivo && !n.m && n.v >= lim); } }
function chegou(d, q) { if (!J().med) return; const h = Date.now(), n = nivel.get(q) || { desde: 0, avisou: 0 }, lim = J().lim; Object.assign(n, { v: N.num(d.v, 0, 100), m: !!d.m, em: h }); nivel.set(q, n);
  if (n.m || n.v < lim) { n.desde = 0; return; } n.desde ||= h; if (h - n.desde < 200 || h - n.avisou < 5000) return; n.avisou = h; const t = E().tokens.find((k) => k.dono === q), p = onde(t); X.avisa(`${t?.nome || 'Alguém'} fez barulho.`, 3500); if (p) M.chamar(p.x, p.y); }
export const doJogador = { bar: chegou };

// ---------- o que cada jogador recebe, e a limpeza do que chega
export function vista(q) { const j = J(), m = E().mapa, eu = E().tokens.find((t) => t.dono === q), a = onde(eu), oc = {}; if (!j.on && !j.med) return { voz3: null };
  if (j.on && a) for (const t of E().tokens) { const b = t.dono && t.dono !== q && t.oculto && onde(t); if (b) oc[t.dono] = [Math.round(Math.hypot(a.x - b.x, a.y - b.y)), +parede(a, b)]; }
  return { voz3: { on: j.on, alc: j.alc, par: j.par, cheio: j.cheio, amb: ambDe(m), areas: areasDe(m).map(({ x, y, r, tipo }) => ({ x, y, r, tipo })), med: j.med, lim: j.lim, oc } }; }
export function antes(r) { if (!('voz3' in r)) return; const v = r.voz3; if (!v || typeof v !== 'object') { r.voz3 = undefined; return; } const oc = {}; for (const [k, x] of Object.entries(v.oc || {})) if (N.idBom(k) && Array.isArray(x)) oc[k] = [N.num(x[0], 0, 999, 999), x[1] ? 1 : 0];
  r.voz3 = { on: +!!v.on, alc: N.num(v.alc, 3, 60, 12), par: +!!v.par, cheio: N.num(v.cheio, 0, 2, 1) | 0, amb: tipoBom(v.amb), areas: (Array.isArray(v.areas) ? v.areas : []).slice(0, 40).filter(Boolean).map((a) => ({ x: N.num(a.x, -99, 999), y: N.num(a.y, -99, 999), r: N.num(a.r, 1, 60, 5), tipo: tipoBom(a.tipo) })), med: +!!v.med, lim: N.num(v.lim, 10, 98, 68), oc }; }

// ---------- mestre: painel do som e botão direito
function muda(o, aviso) { E().voz3 = { ...J(), ...o }; X.salva(); pinta(); X.painelSom(); if (aviso && $('som').hidden) X.avisa(aviso, 4500); } // com o painel aberto, o botão já mostra o que mudou
export const liga3d = (v) => muda({ on: +v }, v ? 'Áudio 3D ligado: os jogadores se ouvem pela distância. Você continua ouvindo todos.' : 'Áudio 3D desligado: todos se ouvem normalmente.');
const medidor = (v) => { nivel.clear(); muda({ med: +v }, v ? 'Medidor ligado: cada jogador vê o próprio barulho, e você vê o de todos.' : ''); };
function noMapa(tipo) { const o = { amb: { ...E().voz3?.amb, [E().mapa]: tipo } }, era = J().on; if (tipo !== 'nor') o.on = 1; muda(o, `Som do mapa: ${TIPOS[tipo][0].toLowerCase()}.${!era && o.on ? ' O áudio 3D foi ligado junto.' : ''}`); }
function pinta() { const m = X.mestre() ? J().med : E().voz3?.med; if (!m && caixa) { caixa.remove(); caixa = null; } }
export function painel() { const j = J(), a = ambDe(E().mapa), bt = (k, n, on) => `<button data-v3="${k}" aria-pressed="${!!on}">${n}</button>`, fx = (k, n, v, min, max, passo, un) => `<label for="v3-${k}"><span>${n}</span><output id="o3-${k}">${v}${un}</output><input id="v3-${k}" data-v3="${k}" type="range" min="${min}" max="${max}" step="${passo}" value="${v}"></label>`;
  return `<h3 class="v3">Voz dos jogadores</h3><div class="v3">${bt('on', j.on ? 'Áudio 3D ligado' : 'Ligar o áudio 3D', j.on)}${bt('med', j.med ? 'Medidor de barulho ligado' : 'Medir o barulho', j.med)}</div>`
    + (j.on ? fx('alc', 'Até onde a voz chega', j.alc, 4, 40, 1, ' m') + `<div class="v3">${bt('par', 'Paredes e portas abafam', j.par)}</div><h3 class="v3">Som deste mapa</h3><div class="v3">${Object.entries(TIPOS).map(([k, [n]]) => bt('amb:' + k, n, a === k)).join('')}</div>` + (a === 'mov' || areasDe(E().mapa).some((q) => q.tipo === 'mov') ? `<div class="v3">${CHEIO.map((n, i) => bt('cheio:' + i, n, j.cheio === i)).join('')}</div>` : '') : '')
    + (j.med ? fx('lim', 'Limite do barulho', j.lim, 20, 95, 1, '%') : ''); }
function menu(p) { const a = areasDe(E().mapa).filter((q) => Math.hypot(q.x - p.x, q.y - p.y) < q.r).at(-1), j = J(), m = ambDe(E().mapa), areas = E().voz3?.areas || [], agora = (on, d) => (on ? 'é o de agora' : d);
  const poe = (tipo) => { const era = J().on, n = { id: 'a' + Date.now().toString(36), mapa: E().mapa, x: p.x, y: p.y, r: 5, tipo }; muda({ on: 1, areas: [...areas, n].slice(-40) }, `Só quem está no círculo ouve.${era ? '' : ' O áudio 3D foi ligado junto.'} Clique nele com o botão direito para mudar.`); }, troca = (o) => muda({ areas: (E().voz3.areas || []).map((q) => (q.id === a.id ? { ...q, ...o(q) } : q)) });
  return { nome: 'Som deste lugar', refaz: () => menu(p), itens: [{ ic: j.on ? 'som' : 'mudo', nome: j.on ? 'Áudio 3D ligado' : 'Ligar o áudio 3D', dica: j.on ? 'clique para desligar' : 'jogadores se ouvem pela distância', fica: true, faz: () => liga3d(!J().on) }, { ic: 'olho', nome: j.med ? 'Medidor de barulho ligado' : 'Medir o barulho', dica: j.med ? 'clique para desligar' : 'para cenas de furtividade', fica: true, faz: () => medidor(!J().med) }, '-',
    ...(a ? [...Object.entries(TIPOS).map(([k, [n, d]]) => ({ ic: 'centro', nome: `Neste círculo: ${n.toLowerCase()}`, dica: agora(a.tipo === k, d), fica: true, faz: () => troca(() => ({ tipo: k })) })), { ic: 'mais', nome: 'Aumentar o círculo', dica: `${a.r} m de raio`, fica: true, faz: () => troca((q) => ({ r: Math.min(40, q.r + 1) })) }, { ic: 'menos', nome: 'Diminuir o círculo', fica: true, faz: () => troca((q) => ({ r: Math.max(2, q.r - 1) })) }, { ic: 'tira', nome: 'Tirar o círculo', perigo: true, faz: () => muda({ areas: areas.filter((q) => q.id !== a.id) }) }]
      : [{ ic: 'centro', nome: 'Só em volta daqui', dica: 'quem entra no círculo ouve', sub: () => ({ nome: 'Só em volta daqui', itens: Object.entries(TIPOS).map(([k, [n, d]]) => ({ ic: 'som', nome: n, dica: d, faz: () => poe(k) })) }) }]), '-',
    ...Object.entries(TIPOS).map(([k, [n, d]]) => ({ ic: 'mapa', nome: `No mapa todo: ${n.toLowerCase()}`, dica: agora(m === k, d), fica: true, faz: () => noMapa(k) }))] }; }

// os círculos aparecem só para o mestre, no 2D
const rodas = new Map();
function circulos() { const ver = X.ativo() && M.EST.foco > .9 && !X.verComo() && !Tres.ligada() && J().on, l = ver ? areasDe(E().mapa) : [], ids = new Set(l.map((a) => a.id)); for (const [id, el] of rodas) if (!ids.has(id)) { el.remove(); rodas.delete(id); }
  for (const a of l) { let el = rodas.get(a.id); if (!el) { el = document.createElement('div'); el.className = 'v3roda'; el.innerHTML = '<span></span>'; B.appendChild(el); rodas.set(a.id, el); } const c = M.pontoNaTela(a.x, a.y), b = M.pontoNaTela(a.x + a.r, a.y), r = Math.abs(b.x - c.x); el.dataset.t = a.tipo; el.firstChild.textContent = TIPOS[a.tipo][0]; el.firstChild.style.top = Math.min(2 * r, Math.max(0, 92 - (c.y - r))) + 'px'; Object.assign(el.style, { width: 2 * r + 'px', height: 2 * r + 'px', transform: `translate(${c.x - r}px,${c.y - r}px)` }); } }
function anima() { if (rodas.size) circulos(); requestAnimationFrame(anima); }

export function liga(ctx) { X = ctx; if (!P?.quem) return; setInterval(() => { try { passo(); } catch (e) { console.error(e); } }, 100);
  if (!X.mestre()) return; requestAnimationFrame(anima);
  Direito.acrescenta?.((tipo, p) => (tipo === 'chao' ? [{ ic: 'som', nome: 'Som deste lugar', dica: J().on ? 'áudio 3D ligado' : 'áudio 3D, ambientes e barulho', sub: () => menu(p) }] : []));
  $('som').addEventListener('click', (e) => { const b = e.target.closest('button[data-v3]'); if (!b) return; const [k, v] = b.dataset.v3.split(':'); if (k === 'on') liga3d(!J().on); else if (k === 'med') medidor(!J().med); else if (k === 'par') muda({ par: +!J().par }); else if (k === 'amb') noMapa(tipoBom(v)); else if (k === 'cheio') muda({ cheio: +v }); $('som').querySelector(`[data-v3="${b.dataset.v3}"]`)?.focus(); });
  // antes do ouvinte dos volumes, que não conhece estes controles
  for (const n of ['input', 'change']) $('som').addEventListener(n, (e) => { const k = e.target.dataset.v3; if (!k) return; e.stopImmediatePropagation(); const v = +e.target.value; $('o3-' + k).textContent = v + (k === 'alc' ? ' m' : '%'); E().voz3 = { ...J(), [k]: v }; X.salva(); }, true); }
