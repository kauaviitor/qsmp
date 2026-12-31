// O que um jogador faz com outro pelo botão direito: dar ou trocar um item, tentar um teste (curar, acalmar, reanimar, furtar) e carregar quem não consegue andar.
// Aqui também fica o passo de quem anda fora da luta: o token vai atrás do ponteiro numa velocidade de gente, e o mestre confere.
// Estado, no PC do mestre: est.levando { dono de quem carrega: id do token carregado } e est.socorros (quantas vezes já tentaram na mesma cena).
import * as M from './mesa.js'; import * as N from './rede.js'; import * as S from './som.js'; import * as Modos from './modos.js'; import * as Bz from './berserk.js'; import * as Direito from './direito.js';
const $ = (i) => document.getElementById(i), PERTO = 2.4, CORDA = .85, lim = (v, a, b) => Math.min(b, Math.max(a, v));
let X, n0 = 0; const ofertas = new Map();
export const liga = (ctx) => { X = ctx; $('entre').onclick = clica; $('entre').onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); responde(false); } }; };
const est = () => X.est(), pos = (t) => t?.pos?.[est().mapa], doDono = (q) => est().tokens.find((t) => t.dono === q), mail = (q) => X.jog(q).email;
const longe = (a, b) => { const p = pos(a), q = pos(b); return !p || !q ? 99 : Math.hypot(p.x - q.x, p.y - q.y); }, perto = (a, b) => longe(a, b) <= PERTO && M.enxerga(pos(a).x, pos(a).y, pos(b).x, pos(b).y);

// ---------- quem não está em condições: o combate diz quem está atordoado, desacordado ou morrendo, dentro e fora da luta
export function fora(t) { if (!t?.dono) return null; const f = Modos.foraDeSi?.(t); if (f) return f; const n = Bz.dormindo?.(t.dono); return n ? { nome: 'Desacordado', falta: n, trancado: true, motivo: 'É o preço da forma pura.' } : null; }
export const parado = (t) => !!fora(t) && !Modos.qual(); // na luta, quem decide é o combate
export const porQue = (t) => { const f = fora(t); return f ? `Você está ${f.nome.toLowerCase()}. Dá para olhar em volta, mas não para se mover.` : ''; };
const levado = (t) => Object.keys(est().levando || {}).find((q) => est().levando[q] === t.id), carga = (q) => { const id = est().levando?.[q]; return id && est().tokens.find((t) => t.id === id); };
export const carrega = (q) => carga(q) || null;

// ---------- velocidade fora da luta: 9 m de deslocamento viram 3 m por segundo, e carregar alguém corta pela metade
export const vel = (t) => { const F = X.FICHAS[t.dono] || {}; return lim((F.desl || 9) / 3, 1, 6) * (carga(t.dono) ? .5 : 1); };
const limitado = (t) => !X.mestre() && t.dono === X.EU && !Modos.qual();
let passeio = null; // { t, l: o caminho que falta, g: onde o ponteiro está, solto }
const reto = (a, b) => { const c = M.caminha(a, b); return Math.hypot(c.x - b.x, c.y - b.y) < .06; };
export const usa = limitado;
export function comeca(t, k) { if (!limitado(t)) return false; passeio = { t, k, l: [], g: { x: k.d.x, y: k.d.y }, solto: false }; return true; }
export function puxa(p) { // o ponteiro anda na hora, sem atravessar parede; o token vem atrás pelo mesmo caminho
  const w = passeio; if (!w) return null; const q = M.caminha(w.g, p); if (Math.hypot(q.x - w.g.x, q.y - w.g.y) < .01) return w.g; w.g = { x: q.x, y: q.y }; const l = w.l, aqui = { x: w.k.d.x, y: w.k.d.y }; l.push(w.g); while (l.length > 1 && reto(l.length > 2 ? l[l.length - 3] : aqui, w.g)) l.splice(l.length - 2, 1); if (l.length > 160) l.shift(); return w.g; }
export const larga = () => { if (passeio) passeio.solto = true; }, para = () => { const w = passeio; passeio = null; marca(); return w; };
export const andando = () => !!passeio?.l.length;
export const falta = () => { if (!passeio) return 0; let a = passeio.k.d, d = 0; for (const p of passeio.l) { d += Math.hypot(p.x - a.x, p.y - a.y); a = p; } return d; };
function marca() { const el = $('rumo'), w = passeio; if (!w || !w.l.length || falta() < .5 || document.body.dataset.tres === 'on') { el.hidden = true; return; } const p = M.pontoNaTela(w.g.x, w.g.y); el.hidden = false; el.style.setProperty('--c', w.t.cor); el.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-50%)`; }
export function quadro(dt) {
  const w = passeio; if (w) { if (!est().tokens.includes(w.t)) { const t = est().tokens.find((q) => q.id === w.t.id); if (t) w.t = t; } const k = M.tokens.get(w.t.id); if (!k || Modos.qual() || est().travado || parado(w.t) || !X.ativo()) { para(); X.chegou(w.t, true); return; } w.k = k;
    let resta = vel(w.t) * dt, andou = false; while (resta > 0 && w.l.length) { const p = w.l[0], dx = p.x - k.d.x, dy = p.y - k.d.y, d = Math.hypot(dx, dy); if (d > .05) X.vira(w.t, Math.atan2(dy, dx)); if (d <= resta) { k.d.x = p.x; k.d.y = p.y; w.l.shift(); resta -= d; } else { const c = M.caminha(k.d, { x: k.d.x + dx / d * resta, y: k.d.y + dy / d * resta }), foi = Math.hypot(c.x - k.d.x, c.y - k.d.y); k.d.x = c.x; k.d.y = c.y; if (foi < resta * .12 && (w.preso = (w.preso || 0) + 1) > 20) { w.l.length = 0; w.preso = 0; } else if (foi >= resta * .12) w.preso = 0; resta = 0; } andou = true; }
    if (andou) X.andou(w.t); if (!w.l.length && w.solto) { para(); X.chegou(w.t); } }
  marca(); }

// ---------- (mestre) o passo de cada jogador: quem pede para ir mais longe do que dá é segurado no caminho
const folego = new Map(); export function confere(t, de, ate) { const h = performance.now(), v = vel(t) * 1.3, f = folego.get(t.id) || { m: 1.6, h }; f.m = Math.min(1.6 + v * .5, f.m + (h - f.h) / 1000 * v); f.h = h; const d = Math.hypot(ate.x - de.x, ate.y - de.y), k = d > f.m ? f.m / d : 1; f.m -= d * k; folego.set(t.id, f); return k < 1 ? { x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k } : ate; }

// ---------- carregar
export function segue(t) { // quem carrega andou: o outro vem arrastado, como preso por uma corda curta
  if (!X.mestre() || !t?.dono) return; const c = carga(t.dono), k = M.tokens.get(t.id), kc = c && M.tokens.get(c.id); if (!c || !pos(c)) return; const a = k ? k.d : pos(t), b = pos(c), dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d <= CORDA) return;
  let q = { x: a.x + dx / d * CORDA, y: a.y + dy / d * CORDA }; const z = M.caminha(b, q); if (Math.hypot(z.x - q.x, z.y - q.y) < .5) q = z; else if (d < 2.4) q = z; else q = { x: a.x, y: a.y }; // ficou preso numa quina: reaparece junto de quem carrega
  c.pos[est().mapa] = { x: q.x, y: q.y }; if (kc) { kc.d.x = q.x; kc.d.y = q.y; } X.contaMov(c); }
function soltaCarga(q, s) { if (!est().levando?.[q]) return; const c = carga(q); delete est().levando[q]; if (c) X.contaMov(c, true); X.salva(); X.mostra(false); Modos.reconta?.(); if (s) N.recado(q, s); }
export function reve() { // (mestre) acordou, saiu da mesa ou quem carregava caiu: larga
  if (!X.mestre() || !est().levando) return; for (const q in est().levando) { const a = doDono(q), c = carga(q); if (!a || !c || !X.daqui(a) || !X.daqui(c)) soltaCarga(q); else if (!fora(c)) soltaCarga(q, `${c.nome} já consegue andar.`); else if (fora(a)) soltaCarga(q); else if (longe(a, c) > 4) segue(a); } }
export const vista = () => ({ levando: est().levando || {} });

// ---------- o menu do jogador
const TESTES = {
  cura: { nome: 'Curar', per: ['Medicina'], ic: 'coracao', dica: 'recupera um pouco de vida' }, calma: { nome: 'Acalmar', per: ['Diplomacia', 'Religião'], ic: 'abalado', dica: 'para quem está enlouquecendo ou abalado' },
  reanima: { nome: 'Reanimar', per: ['Medicina'], ic: 'raio', dica: 'para quem está caído ou atordoado' }, rouba: { nome: 'Furtar', per: ['Crime'], ic: 'nolho', dica: 'em segredo; a pessoa pode perceber' } };
const sabe = (q, k) => { const g = X.FICHAS[q]?.graus || {}; return TESTES[k].per.filter((p) => g[p] > 0).sort((a, b) => X.bonusDe(q, b) - X.bonusDe(q, a))[0]; };
export function menu(id) { // t: o personagem de outro jogador
  const t = X.tk(id), eu = X.meu(); if (!t?.dono || t.dono === X.EU || !X.daqui(t) || !eu || !X.daqui(eu)) return null; const f = fora(t), luta = Modos.qual(), mal = fora(eu), ali = perto(eu, t), leva = est().levando?.[X.EU] === t.id;
  const nao = mal ? `Você está ${mal.nome.toLowerCase()}` : !ali ? 'Chegue perto primeiro' : '', vez = luta && !X.minhaVez() ? 'Espere a sua vez' : '', meus = () => X.P.itens(X.P.eu);
  const pega = (titulo, tipo) => () => { const l = meus(); return { nome: titulo, dica: l.length ? '' : 'Você não tem nenhum item na ficha.', itens: l.map((i) => ({ ic: 'gaveta', nome: i.nome, dica: tipo === 'jDar' && luta ? 'gasta o movimento' : '', faz: () => { N.pede({ t: tipo, a: t.id, k: i.k }); X.avisa(f && tipo === 'jDar' ? `Você deixa ${i.nome} com ${t.nome}.` : `Esperando ${t.nome} responder.`); } })) }; };
  const um = (k) => { const T = TESTES[k], p = sabe(X.EU, k); return { ic: T.ic, nome: T.nome, dica: p ? `${X.nomePer(X.EU, p)}, ${T.dica}` : T.dica, perigo: k === 'rouba', nao: p ? nao : `Precisa de treino em ${T.per.join(' ou ')}`, faz: () => N.pede({ t: 'jTeste', a: t.id, k }) }; };
  const ajuda = f?.trancado ? [{ ic: 'raio', nome: f.nome, nao: f.falta ? `Ninguém consegue acordar agora. Faltam ${f.falta} ${f.falta > 1 ? 'turnos' : 'turno'}` : 'Ninguém consegue acordar agora' }] : luta ? [] : [...(f ? [um('reanima')] : []), ...(f?.nome === 'Morrendo' ? [] : [um('cura')]), ...(f ? [] : [um('calma')])];
  return { nome: t.nome, cor: t.cor, refaz: () => menu(id), dica: luta && !f?.trancado ? 'Os testes para ajudar alguém ficam nas suas ações, no turno.' : '', itens: [
    { ic: 'gaveta', nome: 'Dar um item', nao: nao || vez, sub: pega('Dar para ' + t.nome, 'jDar') }, { ic: 'repete', nome: 'Trocar itens', nao: nao || vez || (f ? `${t.nome} não consegue responder` : ''), sub: pega('O que você oferece?', 'jTroca') }, '-',
    ...ajuda, ...(luta ? [] : [um('rouba')]), '-',
    ...(leva ? [{ ic: 'deita', nome: 'Pôr no chão', faz: solto }] : f ? [{ ic: 'deita', nome: 'Carregar', dica: 'vocês andam juntos, na metade da velocidade', nao: nao || vez || (levado(t) ? 'Alguém já está carregando' : '') || (carga(X.EU) ? 'Você já carrega outra pessoa' : ''), faz: () => N.pede({ t: 'jLeva', a: t.id }) }] : []), '-',
    ...(X.podeDuelo() ? [{ ic: 'espadas', nome: 'Desafiar para um duelo', faz: X.duelo }] : [])] }; }
export const solto = () => N.pede({ t: 'jSolta' });
// ---------- o cartão da proposta, na tela de quem recebe
let aberta = null; const cor = (c) => N.corBoa(c);
function cartao(d) { aberta = d; const T = X.texto, el = $('entre'), quem = `<b style="--c:${cor(d.cor)}">${T(d.nome)}</b>`; S.chama(); el.hidden = false;
  const lista = (l) => `<div class="itens">${l.map((i) => `<button data-k="${T(i.k)}">${T(i.nome)}</button>`).join('')}</div>`;
  el.innerHTML = d.tipo === 'dar' ? `<p>${quem} quer dar <strong>${T(d.item)}</strong> para você.</p><div><button class="cheio" data-sim>Aceitar</button><button class="leve" data-nao>Recusar</button></div>`
    : d.tipo === 'troca' ? `<p>${quem} oferece <strong>${T(d.item)}</strong>. O que você dá em troca?</p>${lista(X.P.itens(X.P.eu))}<div><button class="leve" data-nao>Não quero trocar</button></div>`
    : d.tipo === 'fecha' ? `<p>${quem} dá <strong>${T(d.item2)}</strong> pelo seu <strong>${T(d.item)}</strong>.</p><div><button class="cheio" data-sim>Trocar</button><button class="leve" data-nao>Desistir</button></div>`
    : `<p>Você alcançou os bolsos de ${quem}. O que vai pegar?</p>${lista(d.itens)}<div><button class="leve" data-nao>Deixar tudo</button></div>`; el.querySelector('button').focus({ preventScroll: true }); }
function responde(sim, k) { const d = aberta; if (!d) return; aberta = null; $('entre').hidden = true; N.pede({ t: 'jResp', n: d.n, sim, k }); }
function clica(e) { const b = e.target.closest('button'); if (b) responde(!('nao' in b.dataset), b.dataset.k); }
export const doMestre = {
  jOferta: (d) => { if (!['dar', 'troca', 'fecha', 'rouba'].includes(d.tipo)) return; const s = (v) => String(v || '').slice(0, 80); cartao({ n: d.n, tipo: d.tipo, nome: N.limpaNome(d.nome), cor: d.cor, item: s(d.item), item2: s(d.item2), itens: (Array.isArray(d.itens) ? d.itens : []).slice(0, 6).map((i) => ({ k: s(i?.k), nome: s(i?.nome) })) }); },
  jFim: (d) => { if (aberta && aberta.n === d.n) { aberta = null; $('entre').hidden = true; } } };

// ---------- (mestre) tudo é conferido aqui
const ACABA = 60000, limpa = (o) => { ofertas.delete(o.n); clearTimeout(o.tempo); N.para(o.com, { t: 'jFim', n: o.n }); };
function oferece(o, com, d) { o.com = com; clearTimeout(o.tempo); o.tempo = setTimeout(() => { if (ofertas.get(o.n) !== o) return; limpa(o); if (o.tipo !== 'rouba') N.recado(o.de, 'A proposta ficou sem resposta.'); }, ACABA); ofertas.set(o.n, o); N.para(com, { t: 'jOferta', n: o.n, tipo: o.tipo, ...d }); }
const dupla = (q, id) => { const a = doDono(q), b = X.tk(id); return a && b?.dono && b.dono !== q && X.daqui(a) && X.daqui(b) ? [a, b] : null; };
function pode(q, a, b, mov) { if (fora(a)) return 'Você não consegue fazer isso agora.'; if (!perto(a, b)) return `Chegue perto de ${b.nome} primeiro.`; if (mov && Modos.qual() && Modos.gastaMov && !Modos.gastaMov(q)) return 'Na luta isso gasta o movimento, e só dá na sua vez.'; return ''; }
const item = (q, k) => X.P.itens(mail(q)).find((i) => i.k === k), passa = (de, para, k) => X.P.passaItem(mail(de), mail(para), k);
const cena = () => { const e = est(), c = `${e.mapa}|${e.modo?.n || ''}`; if (e.socorros?.cena !== c) e.socorros = { cena: c }; return e.socorros; }, dtDe = (id, k) => 20 + 5 * (cena()[id]?.[k] || 0), tentou = (id, k) => { const s = cena(); (s[id] ||= {})[k] = (s[id][k] || 0) + 1; };
const ocupados = new Set();
async function testa(q, a, b, k) {
  const T = TESTES[k], per = T && sabe(q, k); if (!per || Modos.qual()) return; const f = fora(b), F = X.FICHAS[b.dono]; if (!F) return; if (f?.trancado && k !== 'rouba') return N.recado(q, `Nada acorda ${b.nome} agora.`); const nao = pode(q, a, b); if (nao) return N.recado(q, nao);
  if (k === 'cura' && (f?.nome === 'Morrendo' || F.pv >= F.pvMax)) return N.recado(q, f ? `${b.nome} precisa ser reanimado primeiro.` : `${b.nome} não está ferido.`); if (k === 'calma' && F.san > 0 && !b.abalado) return N.recado(q, `${b.nome} já está em si.`); if (k === 'reanima' && !f) return N.recado(q, `${b.nome} já está de pé.`);
  if (ocupados.has(q)) return; ocupados.add(q); try { const dt = k === 'rouba' ? 20 : dtDe(b.id, k), teste = X.testePer(q, per), r = await X.rola({ ...teste, rotulo: k === 'rouba' ? teste.rotulo : `${teste.rotulo}, ${T.nome.toLowerCase()} ${b.nome}, DT ${dt}` }, k === 'rouba', q), nat = r.dados.find((d) => d.fica)?.valor, foi = r.total >= dt || nat === 20;
    if (k === 'rouba') return furto(q, a, b, r.total, foi); tentou(b.id, k); if (!foi) return conta(`${a.nome} não conseguiu ${T.nome.toLowerCase()} ${b.nome}. A próxima tentativa é DT ${dt + 5}.`);
    if (k === 'cura') { const v = X.sorteia(6) + Math.max(0, F.attrs?.int === undefined ? 0 : X.FICHAS[q].attrs.int || 0), pv = Math.min(F.pvMax, F.pv + v), n = pv - F.pv; X.poePv(b.dono, pv); conta(`${a.nome} cuidou de ${b.nome}: ${n} de vida.`); }
    else if (k === 'calma') { if (!(F.san > 0)) X.poeSan(b.dono, 1); b.abalado = false; X.salva(); X.mostra(false); conta(`${a.nome} acalmou ${b.nome}.`); }
    else { if (F.pvMax && !(F.pv > 0)) X.poePv(b.dono, 1); Modos.reergue?.(b, a.nome); if (b.pose === 'deita') b.pose = undefined; X.salva(); X.mostra(false); conta(`${a.nome} reanimou ${b.nome}.`); } S.achou?.();
  } finally { ocupados.delete(q); } }
function furto(q, a, b, total, foi) { const p = X.testePer(b.dono, 'Percepção'), v = p.grupos.flatMap(([n, l]) => Array.from({ length: n }, () => X.sorteia(l))), ve = !fora(b) && (p.modo === 'menor' ? Math.min(...v) : Math.max(...v)) + (p.bonus || 0) >= total; if (ve) N.recado(b.dono, `Você percebeu a mão de ${a.nome} nas suas coisas.`, 7000);
  X.avisa(`${a.nome} tentou furtar ${b.nome}: ${foi ? 'conseguiu' : 'falhou'}${ve ? ', e foi notado' : ''}.`, 6000); if (!foi) return N.recado(q, ve ? `Não deu, e ${b.nome} percebeu.` : 'Não deu, mas ninguém percebeu.', 5000);
  const l = X.P.itens(mail(b.dono)).filter((i) => i.esp <= 1), tres = []; while (l.length && tres.length < 3) tres.push(l.splice(X.sorteia(l.length) - 1, 1)[0]); if (!tres.length) return N.recado(q, `${b.nome} não tem nada fácil de pegar.`); oferece({ n: ++n0 + Date.now(), tipo: 'rouba', de: q, para: b.dono, tres }, q, { nome: b.nome, cor: b.cor, itens: tres }); }
const conta = (s) => { X.avisa(s, 5000); N.todos({ t: 'aviso', s, ms: 5000 }); };
export const doJogador = {
  jDar: (d, q) => { const p = dupla(q, d.a); if (!p) return; const [a, b] = p, i = item(q, d.k); if (!i) return N.recado(q, 'Esse item não está mais com você.'); const f = fora(b); if (!f && !N.naMesa(b.dono)) return N.recado(q, `${b.nome} não está na mesa agora.`); const nao = pode(q, a, b, true); if (nao) return N.recado(q, nao); if (f) { if (passa(q, b.dono, d.k)) conta(`${a.nome} deixou ${i.nome} com ${b.nome}.`); return; } oferece({ n: ++n0 + Date.now(), tipo: 'dar', de: q, para: b.dono, k: d.k }, b.dono, { nome: a.nome, cor: a.cor, item: i.nome }); },
  jTroca: (d, q) => { const p = dupla(q, d.a); if (!p) return; const [a, b] = p, i = item(q, d.k); if (!i || fora(b)) return; if (!N.naMesa(b.dono)) return N.recado(q, `${b.nome} não está na mesa agora.`); const nao = pode(q, a, b, true); if (nao) return N.recado(q, nao); oferece({ n: ++n0 + Date.now(), tipo: 'troca', de: q, para: b.dono, k: d.k }, b.dono, { nome: a.nome, cor: a.cor, item: i.nome }); },
  jResp: (d, q) => { const o = ofertas.get(d.n); if (!o || o.com !== q) return; const a = doDono(o.de), b = doDono(o.para); limpa(o); if (!a || !b) return;
    if (o.tipo === 'rouba') { const i = d.sim && o.tres.find((x) => x.k === d.k); if (!i) return; const n = passa(o.para, o.de, i.k); N.recado(o.de, n ? `Você pegou ${n}.` : 'Esse item não está mais lá.', 5000); if (n) X.avisa(`${a.nome} furtou ${n} de ${b.nome}.`, 6000); return; }
    if (!d.sim) return N.recado(q === o.de ? o.para : o.de, `${q === o.de ? a.nome : b.nome} não aceitou.`); if (!perto(a, b)) { N.recado(o.de, 'Vocês se afastaram.'); return N.recado(o.para, 'Vocês se afastaram.'); }
    if (o.tipo === 'dar') { const n = passa(o.de, o.para, o.k); return n ? conta(`${a.nome} deu ${n} para ${b.nome}.`) : N.recado(o.de, 'Esse item não está mais com você.'); }
    if (o.tipo === 'troca') { const i = item(o.para, d.k), meu = item(o.de, o.k); if (!i || !meu) return N.recado(o.de, 'A troca não deu certo: um dos itens não está mais lá.'); return oferece({ n: ++n0 + Date.now(), tipo: 'fecha', de: o.de, para: o.para, k: o.k, k2: d.k }, o.de, { nome: b.nome, cor: b.cor, item: meu.nome, item2: i.nome }); }
    const i = item(o.de, o.k), j = item(o.para, o.k2); if (!i || !j) return N.recado(o.de, 'Um dos itens não está mais lá.'); passa(o.de, o.para, o.k); passa(o.para, o.de, o.k2); conta(`${a.nome} e ${b.nome} trocaram ${i.nome} por ${j.nome}.`); },
  jTeste: (d, q) => { const p = dupla(q, d.a); if (p && Object.hasOwn(TESTES, d.k)) testa(q, p[0], p[1], d.k).catch((e) => console.error(e)); },
  jLeva: (d, q) => { const p = dupla(q, d.a); if (!p || !fora(p[1]) || levado(p[1]) || carga(q)) return; const nao = pode(q, p[0], p[1], true); if (nao) return N.recado(q, nao); (est().levando ||= {})[q] = p[1].id; segue(p[0]); X.salva(); X.mostra(false); Modos.reconta?.(); conta(`${p[0].nome} está carregando ${p[1].nome}.`); },
  jSolta: (d, q) => soltaCarga(q) };
// o mestre pode soltar pelo menu dele
Direito.acrescenta((tipo, t) => { if (tipo !== 'token' || !X) return []; const q = levado(t) || (carga(t.dono) && t.dono); return q ? [{ ic: 'deita', nome: 'Parar de carregar', faz: () => soltaCarga(q) }] : []; });
