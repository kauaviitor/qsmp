// As redes do celular: YouTube, TikTok, Instagram e Twitter. O que se publica aqui é da campanha inteira e fica guardado para sempre no mestre e em cada jogador.
// Quem publica escolhe aparecer como o personagem ou com um nome inventado. Só o mestre recebe o dono de verdade.
const ID = /^[a-z0-9]{4,40}$/, UP = /^up:[a-z0-9]{4,40}$/, FOTO = /^data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/, REDES = ['yt', 'tt', 'ig', 'tw'], REAGE = ['g', 'nd', 's'];
export const NOMES = { yt: 'YouTube', tt: 'TikTok', ig: 'Instagram', tw: 'Twitter' };
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d), obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
export function limpaAutor(a) { const o = {}; if (!a || typeof a !== 'object') return null; if (typeof a.ag === 'string' && a.ag) return { ag: str(a.ag, 120) }; o.n = str(a.n, 40); o.u = str(a.u, 30).replace(/[^\w.]/g, ''); if (!o.n) return null; if (UP.test(a.fo) || FOTO.test(a.fo || '')) o.fo = a.fo; else o.f = Math.abs(Math.floor(num(a.f, 1))) % 1e6; return o; }
const LINK = { yt: /^[\w-]{11}$/, tt: /^\d{8,25}$/, ig: /^[\w-]{5,20}$/, tw: /^\d{2,25}$/ };
const limpaLink = (l) => (l && LINK[l.p] && LINK[l.p].test(l.i) ? { p: l.p, i: l.i, ...(l.t > 0 && { t: Math.floor(num(l.t, 0)) }), ...(l.k && { k: 1 }) } : null);
const marcas = (x, n = 60) => { const o = {}; for (const k of Object.keys(obj(x)).slice(0, n)) if (x[k]) o[str(k, 120)] = 1; return o; };
function limpaCom(c) { const a = c && limpaAutor(c.a); if (!a || !ID.test(c.id) || !str(c.txt, 500).trim()) return null; return { id: c.id, de: str(c.de, 120), a, txt: str(c.txt, 500), em: num(c.em, Date.now()), g: marcas(c.g), ...(ID.test(c.r) && { r: c.r }), ...('qg' in c && { qg: num(c.qg, 0) }) }; }
export function limpaPost(p) {
  const a = p && limpaAutor(p.a); if (!a || !ID.test(p.id) || !REDES.includes(p.r)) return null; const o = { id: p.id, r: p.r, de: str(p.de, 120), a, txt: str(p.txt, 2200), em: num(p.em, Date.now()), alc: Math.max(0, Math.min(3, Math.round(num(p.alc, 1)))), com: (Array.isArray(p.com) ? p.com : []).slice(-200).map(limpaCom).filter(Boolean), rp: (Array.isArray(p.rp) ? p.rp : []).slice(-60).map((x) => { const b = limpaAutor(obj(x).a); return b && { a: b, de: str(x.de, 120), em: num(x.em, 0) }; }).filter(Boolean) };
  for (const k of REAGE) o[k] = marcas(p[k]); if (p.k === 'reel') o.k = 'reel'; if (str(p.tit, 120)) o.tit = str(p.tit, 120); const l = limpaLink(p.l); if (l) o.l = l; if (UP.test(p.m)) o.m = p.m; if (ID.test(p.pai)) o.pai = p.pai; if (ID.test(p.cita)) o.cita = p.cita; if (p.avisa) o.avisa = 1;
  if (p.q && typeof p.q === 'object') o.q = { g: num(p.q.g, 0), nd: num(p.q.nd, 0), s: num(p.q.s, 0) }; if (!o.l && !o.m && !o.txt.trim() && !o.cita) return null; return o;
}
export function limpaMem(m) {
  const o = { em: num(obj(m).em, 0), hist: [], ins: marcas(obj(m).ins, 200), contas: {}, anon: [] }; if (!m || typeof m !== 'object') return o;
  for (const x of (Array.isArray(m.hist) ? m.hist : []).slice(0, 60)) { const l = limpaLink(obj(x).l); if (l) o.hist.push({ l, tit: str(x.tit, 120), em: num(x.em, 0), pos: Math.max(0, Math.floor(num(x.pos, 0))) }); }
  for (const r of REDES) { const a = limpaAutor(obj(m.contas)[r]); if (a) o.contas[r] = a; } o.anon = (Array.isArray(m.anon) ? m.anon : []).slice(0, 8).map(limpaAutor).filter((a) => a && !a.ag); return o;
}
// números que crescem com o tempo, para a publicação parecer viva. O alcance (nenhum, pouco, muito, viral) quem muda é o mestre
const acaso = (id, n) => { let s = n * 7919 + 17; for (const c of id) s = (s * 31 + c.charCodeAt(0)) >>> 0; s = (s ^ (s >>> 13)) * 1274126177 >>> 0; return (s % 10000) / 10000; };
function base(p, k) { const v = [0, 190, 31e3, 2.7e6][p.alc] * (.5 + acaso(p.id, 1)), t = Math.max(0, Date.now() - p.em) / 6e4, f = p.alc ? .02 + .98 * (1 - Math.exp(-t / 45)) : 0; return Math.floor(v * f * { v: 1, g: .045 + acaso(p.id, 2) * .09, nd: .002 + acaso(p.id, 3) * .006, s: .004 + acaso(p.id, 4) * .012, rp: .003 + acaso(p.id, 5) * .012 }[k]); }

export function criarRedes(o) {
  const { S, mestre, dono, mudou, propoe, envia, ags, alcanca, online, novoId, quem, faltam, avisaNotif, guarda } = o; S.d.posts = S.d.posts || []; S.d.mem = limpaMem(S.d.mem); if (mestre) S.d.mems = S.d.mems || {};
  const eu = S.eu, achar = (id) => S.d.posts.find((p) => p.id === id), autor = (a) => { if (a && a.ag) { const q = quem(a.ag); return { nome: q.nome, foto: q.foto, u: arroba(q.nome) }; } return { nome: a.n, foto: a.fo || 'av:' + (a.f || 0), u: a.u || arroba(a.n) }; };
  const arroba = (n) => String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'alguem';
  const conta = (p, k) => (k === 'v' ? base(p, 'v') : k === 'com' ? p.com.length + (p.r === 'tw' ? S.d.posts.filter((x) => x.pai === p.id).length : 0) : k === 'rp' ? base(p, 'rp') + p.rp.length + S.d.posts.filter((x) => x.cita === p.id).length : base(p, k) + (p.q ? p.q[k] : Object.keys(p[k]).length)), contaCom = (c) => ('qg' in c ? c.qg : Object.keys(c.g).length);
  // muda a publicação do jeito que o pedido manda. Vale igual aqui e no mestre
  function aplica(p, op, q) {
    if (op.o === 'rg' && REAGE.includes(op.k)) { const poe = (k, on) => { if (!!p[k][q] === !!on) return; if (on) p[k][q] = 1; else delete p[k][q]; if (p.q) p.q[k] = Math.max(0, p.q[k] + (on ? 1 : -1)); }; poe(op.k, op.on); if (op.on && op.k !== 's') poe(op.k === 'g' ? 'nd' : 'g', 0); return true; }
    if (op.o === 'rp') { const a = limpaAutor(op.a), tem = p.rp.some((x) => x.de === q); if (op.on && a && !tem) p.rp.push({ a, de: q, em: Date.now() }); else if (!op.on) p.rp = p.rp.filter((x) => x.de !== q); return !!op.on !== tem; }
    if (op.o === 'com') { const c = limpaCom({ ...op.c, de: q, g: {} }); if (!c || p.com.some((x) => x.id === c.id)) return false; p.com = [...p.com, c].slice(-200); return true; }
    if (op.o === 'cg') { const c = p.com.find((x) => x.id === op.c); if (!c || !!c.g[q] === !!op.on) return false; if (op.on) c.g[q] = 1; else delete c.g[q]; if ('qg' in c) c.qg = Math.max(0, c.qg + (op.on ? 1 : -1)); return true; }
    if (op.o === 'cx') { const c = p.com.find((x) => x.id === op.c); if (!c || (q !== 'm' && c.de !== q)) return false; p.com = p.com.filter((x) => x !== c && x.r !== c.id); return true; } return false;
  }
  // o que um jogador recebe: números e o que é dele, sem dizer quem está por trás dos nomes inventados
  const para = (ag, p) => { const so = (x) => (x[ag] ? { [ag]: 1 } : {}), d = (x) => (x === ag ? ag : ''); return { ...p, de: d(p.de), g: so(p.g), nd: so(p.nd), s: so(p.s), q: { g: Object.keys(p.g).length, nd: Object.keys(p.nd).length, s: Object.keys(p.s).length }, rp: p.rp.map((x) => ({ ...x, de: d(x.de) })), com: p.com.map((c) => ({ ...c, de: d(c.de), g: so(c.g), qg: Object.keys(c.g).length })) }; };
  const espalha = (l) => ags().filter(alcanca).forEach((a) => envia(a, { t: 'post', l: l.map((p) => para(a, p)) }));
  const guardaPosts = (l) => { S.d.posts = [...S.d.posts, ...l].slice(-400); };
  function publicar(l) { const v = l.map((p) => limpaPost({ alc: mestre ? 2 : 1, ...p, de: eu, em: p.em || Date.now(), com: [], rp: [], g: {}, nd: {}, s: {} })).filter(Boolean); if (!v.length) return []; guardaPosts(v); mudou('post', { l: v, novo: 1 }); if (mestre) espalha(v); else propoe({ o: 'post', l: v }); return v; }
  function pede(p, op) { if (!aplica(p, op, eu)) return; mudou('post', { l: [p] }); if (mestre) espalha([p]); else propoe({ ...op, id: p.id }); }
  const tira = (id) => { S.d.posts = S.d.posts.filter((p) => p.id !== id); S.d.notif = S.d.notif.filter((n) => !(n.app && n.th.endsWith(':' + id))); mudou('post', { fora: id }); };
  function apagarPost(p) { tira(p.id); if (mestre) { S.d.apagadas = [...S.d.apagadas, p.id].slice(-400); ags().filter(online).forEach((a) => envia(a, { t: 'postfora', id: p.id })); } else propoe({ o: 'px', id: p.id }); }
  function alcance(p, n) { p.alc = n; mudou('post', { l: [p] }); espalha([p]); }
  // (mestre) pedido de um jogador
  function op(email, x) {
    if (x.o === 'post') { const v = (Array.isArray(x.l) ? x.l : []).slice(0, 15).map(limpaPost).filter((p) => p && !achar(p.id)); for (const p of v) Object.assign(p, { de: email, alc: 1, com: [], rp: [], g: {}, nd: {}, s: {}, em: Math.min(p.em, Date.now() + 60) }, p.a.ag && { a: { ag: email } }), delete p.q, delete p.avisa; if (v.length) { guardaPosts(v); mudou('post', { l: v, novo: 1 }); espalha(v); faltam(email); } return true; }
    if (x.o === 'mem') { const m = limpaMem(x.m); S.d.mems[email] = m; mudou('mem', { ag: email }); return true; } if (!['rg', 'rp', 'com', 'cg', 'cx', 'px'].includes(x.o)) return false; const p = achar(x.id); if (!p) return true;
    if (x.o === 'px') { if (p.de === email) apagarPost(p); return true; } if (x.o === 'rp' && x.a && x.a.ag) x.a = { ag: email }; if (x.o === 'com' && x.c && x.c.a && x.c.a.ag) x.c.a = { ag: email }; if (aplica(p, x, email)) { mudou('post', { l: [p] }); espalha([p]); } return true;
  }
  // (jogador) o que ainda não chegou no mestre continua valendo na minha tela
  const reaplica = (p) => { for (const f of S.d.fila) if (f.op.id === p.id) aplica(p, f.op, dono); return p; };
  function avisos(antes, p) {
    const n = (a, tit, txt) => avisaNotif({ th: p.r + ':' + p.id, app: p.r, de: '', a, tit, txt }), curto = (t) => str(t, 90); if (p.de === dono) { if (!antes) return; for (const c of p.com) if (c.de !== dono && !antes.com.some((x) => x.id === c.id)) n(c.a, autor(c.a).nome, 'Comentou: ' + curto(c.txt)); for (const x of p.rp) if (x.de !== dono && !antes.rp.some((y) => y.em === x.em)) n(x.a, autor(x.a).nome, p.r === 'tw' ? 'Repostou seu tweet' : 'Repostou sua publicação'); if (p.q && antes.q && p.q.g - (p.g[dono] || 0) > antes.q.g - (antes.g[dono] || 0)) n(p.a, NOMES[p.r], 'Curtiram sua publicação'); return; }
    if (antes) return; const pai = achar(p.pai || p.cita); if (pai && pai.de === dono) n(p.a, autor(p.a).nome, (p.pai ? 'Respondeu: ' : 'Comentou seu tweet: ') + curto(p.txt)); else if (p.avisa) n(p.a, autor(p.a).nome, (p.tit || curto(p.txt) || 'Publicou agora'));
  }
  function recebe(d) {
    if (d.t === 'post' && Array.isArray(d.l)) { const v = []; for (const x of d.l.slice(0, 40)) { const p = limpaPost(x); if (!p) continue; const a = achar(p.id); if (a) S.d.posts[S.d.posts.indexOf(a)] = p; else guardaPosts([p]); avisos(a, p); v.push(reaplica(p)); } if (v.length) { mudou('post', { l: v }); faltam(null); } return true; }
    if (d.t === 'postfora') { tira(d.id); return true; } return false;
  }
  const fatia = (ag) => ({ posts: S.d.posts.slice(-150).map((p) => para(ag, p)), mem: S.d.mems[ag] });
  function tudo(d) {
    if (Array.isArray(d.posts)) { const velhos = new Map(S.d.posts.map((p) => [p.id, p])), v = d.posts.map(limpaPost).filter(Boolean), tem = new Set(v.map((p) => p.id)), meus = new Set(S.d.fila.filter((f) => f.op.o === 'post').flatMap((f) => f.op.l.map((p) => p.id))), px = new Set(S.d.fila.filter((f) => f.op.o === 'px').map((f) => f.op.id)), min = v.length >= 150 ? v[0].em : 0; S.d.posts = [...S.d.posts.filter((p) => !tem.has(p.id) && (meus.has(p.id) || p.em < min)), ...v.filter((p) => !px.has(p.id)).map(reaplica)].sort((a, b) => a.em - b.em); for (const p of v) if (velhos.has(p.id)) avisos(velhos.get(p.id), p); mudou('post', {}); }
    if (d.mem && num(d.mem.em, 0) > S.d.mem.em) { S.d.mem = limpaMem(d.mem); mudou('mem', {}); }
  }
  // memória do aparelho: histórico, inscrições e contas. Vai para o mestre também, então vale em qualquer PC
  let tM = 0; function lembra(f) { f(S.d.mem); S.d.mem.em = Date.now(); guarda(); mudou('mem', {}); if (mestre) return; clearTimeout(tM); tM = setTimeout(() => { S.d.fila = S.d.fila.filter((x) => x.op.o !== 'mem'); propoe({ o: 'mem', m: limpaMem(S.d.mem) }); }, 1200); }
  const lembraVideo = (l, tit, pos) => lembra((m) => { const v = m.hist.find((x) => x.l.p === l.p && x.l.i === l.i); m.hist = [{ l: { p: l.p, i: l.i }, tit: tit || (v && v.tit) || '', em: Date.now(), pos: Math.floor(pos ?? (v ? v.pos : 0)) }, ...m.hist.filter((x) => x !== v)].slice(0, 60); });
  const midias = () => { const s = []; for (const p of S.d.posts.slice(-60)) { s.push(p.m, p.a.fo); for (const c of p.com) s.push(c.a.fo); } return s; }, minhas = (email) => S.d.posts.filter((p) => p.de === email).flatMap((p) => [p.m, p.a.fo]);
  const reagePost = (p, k, on) => pede(p, { o: 'rg', k, on: on ? 1 : 0 }), repostar = (p, on, a) => pede(p, { o: 'rp', on: on ? 1 : 0, a }), comentar = (p, a, txt, r) => pede(p, { o: 'com', c: { id: novoId(), a, txt, em: Date.now(), ...(r && { r }) } }), curtirCom = (p, c, on) => pede(p, { o: 'cg', c: c.id, on: on ? 1 : 0 }), apagarCom = (p, c) => pede(p, { o: 'cx', c: c.id });
  return { api: { publicar, reagePost, repostar, comentar, curtirCom, apagarCom, apagarPost, alcance, achar, autor, arroba, conta, contaCom, lembra, lembraVideo, NOMES }, op, recebe, fatia, tudo, midias, minhas };
}
