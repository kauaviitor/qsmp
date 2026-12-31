// Dinheiro dos personagens e lojas dos NPCs.
// O saldo fica na ficha: ficha.dinheiro (inteiro) e ficha.dinHist, o extrato, com { r, v, m, em } do mais novo ao mais velho.
// Toda mudança que vem do mestre é uma operação { r, v, m, poe, tira }: r é um nome único, e a ficha nunca aplica o mesmo r duas vezes.
// O mestre guarda a operação em qsmp.lojaPend até o PC do jogador confirmar, então uma queda no meio não perde nem repete dinheiro.
// As lojas ficam no PC do mestre (qsmp.lojas). O jogador recebe só a loja aberta para ele, sem o que está escondido, e manda pedidos de compra e venda.
import { Rede } from './rede.js';
import { el } from './janela.js';

const LOJAS = 'qsmp.lojas.', PEND = 'qsmp.lojaPend.', TETO = 99999999, NO_EXTRATO = 60;
const SUGERE = { 0: 100, I: 500, II: 2000, III: 6000, IV: 15000 }; // preço sugerido pela categoria do item; o mestre muda à vontade
const ABAS = { armas: 'Armas', mun: 'Munições', prot: 'Proteções', geral: 'Geral', amald: 'Amaldiçoados', outro: 'Outros', servico: 'Serviços' };
let app = null, ITENS = [], EFE = null;
const abertas = new Map(); // (mestre) codigo|email -> id da loja que está na tela dele
const vendo = new Set();   // (mestre) codigo|email de quem está com a janela aberta agora

if (typeof document !== 'undefined') document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('loja.css', import.meta.url).href }));

const eu = () => Rede.eu();
const ler = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { if (window.QSMP_ESPACO) window.QSMP_ESPACO.cheio(); return false; } };
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const obj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const txt = (v, n) => String(v == null ? '' : v).slice(0, n);
const inteiro = (v, a = 0, b = TETO) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : 0; };
// o que a pessoa digita: "1.500", "1500" e "R$ 1.500,00" valem o mesmo
export const lerValor = (s) => { const n = parseFloat(String(s).replace(/[^\d,-]/g, '').replace(',', '.')); return Number.isFinite(n) ? inteiro(n, -TETO) : NaN; };
const limpo = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

// ---------- o dinheiro na ficha ----------
const saldo = (f) => inteiro(f && f.dinheiro);
const extrato = (f) => (f && Array.isArray(f.dinHist) ? f.dinHist.filter((h) => h && typeof h === 'object') : []);
const jaFoi = (f, r) => extrato(f).some((h) => h.r === r);
// devolve o que muda na ficha, ou null se essa operação já entrou ou não dá para fazer
function mexe(f, op) {
  f = f || {}; if (!op || jaFoi(f, op.r)) return null;
  const p = {}; let inv = Array.isArray(f.inventario) ? f.inventario : [];
  if (op.tira) { const alvo = JSON.stringify(op.tira), i = inv.findIndex((x) => JSON.stringify(x) === alvo); if (i < 0) return null; inv = inv.filter((_, j) => j !== i); p.inventario = inv; }
  if (Array.isArray(op.poe) && op.poe.length) p.inventario = inv.concat(op.poe);
  const antes = saldo(f), depois = inteiro(antes + (Number(op.v) || 0));
  p.dinheiro = depois; p.dinHist = [{ r: op.r, v: depois - antes, m: txt(op.m, 120), em: op.em || Date.now() }].concat(extrato(f)).slice(0, NO_EXTRATO);
  return p;
}
const campanhaDe = (codigo) => Rede.campanha(codigo) || Rede.campanhaDeOutro(codigo);
const regra = (codigo) => (campanhaDe(codigo) || {}).regras || {};
const moeda = (codigo) => txt(codigo && regra(codigo).moeda, 8) || 'R$';
const fmt = (n, codigo) => (n < 0 ? '−' : '') + moeda(codigo) + ' ' + Math.abs(n).toLocaleString('pt-BR');

// ---------- (mestre) o que fica guardado ----------
const lojas = (codigo) => { const l = (ler(LOJAS + eu(), {}))[codigo]; return Array.isArray(l) ? l : []; };
function mudaLojas(codigo, fn) { const t = ler(LOJAS + eu(), {}); t[codigo] = fn(Array.isArray(t[codigo]) ? t[codigo] : []); return gravar(LOJAS + eu(), t); }
function mudaLoja(codigo, id, fn) { const ok = mudaLojas(codigo, (l) => l.map((x) => { if (x.id !== id) return x; const n = JSON.parse(JSON.stringify(x)); fn(n); return n; })); atualiza(codigo, id); return ok; }
const lojaDe = (codigo, id) => lojas(codigo).find((l) => l.id === id) || null;
const preco = (l, it) => inteiro(it.preco * (1 + (l.ajuste || 0) / 100));
const pagaPor = (l, x) => { // quanto a loja dá por um item do jogador; null quando não interessa
  if (!l.compra || !x) return null; const n = limpo(x.base || x.nome), it = l.itens.find((i) => !i.servico && limpo(i.nome) === n), v = it ? it.preco : x.pago; if (!v) return null; return inteiro(v * l.compra / 100);
};
const jogadores = (codigo) => ((Rede.campanha(codigo) || {}).membros || []).filter((m) => m.email && m.email !== eu() && m.charId != null).map((m) => ({ email: m.email, charId: m.charId, nome: m.nome || m.jogador || 'Jogador' }));

// operações que o PC do jogador ainda não confirmou
const pend = () => { const l = ler(PEND + eu(), []); return Array.isArray(l) ? l : []; };
const dela = (o, codigo, email) => o.codigo === codigo && o.email === email;
// a ficha do jogador como ela vai ficar quando tudo o que mandei chegar
function fichaDe(codigo, email) {
  const x = Rede.fichaDe(codigo, email), f = x && x.char && x.char.ficha; if (!f) return null;
  return pend().filter((o) => dela(o, codigo, email) && o.charId === x.charId).reduce((g, o) => Object.assign({}, g, mexe(g, o.op) || {}), f);
}
function opera(codigo, email, op) {
  const x = Rede.fichaDe(codigo, email); if (!x || !x.char || !x.char.ficha) return false;
  op = Object.assign({ r: novoId(), em: Date.now() }, op);
  if (!gravar(PEND + eu(), pend().concat([{ codigo, email, charId: x.charId, op }]))) return false;
  if (Rede.loja(codigo, email, { t: 'op', charId: x.charId, op })) Rede.anotaFicha(codigo, email, x.charId, mexe(x.char.ficha, op)); // fora do ar, a operação espera na fila
  refresca(codigo, email); avisa(); return true;
}
// a ficha nova do jogador chegou: o que já está no extrato dela sai da fila
function fichaChegou(codigo, email) {
  const x = Rede.fichaDe(codigo, email), f = x && x.char && x.char.ficha, l = pend(); if (!f) return;
  const fica = l.filter((o) => !dela(o, codigo, email) || !(o.charId === x.charId && jaFoi(f, o.op.r)) && !(o.ok && Date.now() - o.ok > 4000));
  if (fica.length !== l.length) gravar(PEND + eu(), fica);
  refresca(codigo, email); avisa();
}
const chegouOp = (codigo, email, r) => gravar(PEND + eu(), pend().map((o) => (dela(o, codigo, email) && o.op.r === r ? Object.assign({}, o, { ok: Date.now() }) : o)));

// ---------- (mestre) loja aberta na tela dos jogadores ----------
const ch = (codigo, email) => codigo + '|' + email;
function vista(codigo, l, email, comFoto) {
  const d = { id: l.id, nome: l.nome, fala: l.fala || '', vendeu: l.vendeu || '', compra: l.compra || 0,
    itens: l.itens.filter((i) => !i.oculto).map((i) => ({ id: i.id, nome: i.nome, cat: i.cat, esp: i.esp, el: i.el, stats: i.stats, txt: i.txt, tipo: i.tipo, servico: i.servico ? 1 : 0, preco: preco(l, i), base: i.preco, qtd: i.qtd == null ? null : i.qtd })) };
  if (comFoto) d.foto = l.foto || ''; return d;
}
const dito = new Map(); // o último saldo que cada tela recebeu
function manda(codigo, email, l, comFoto) { const v = saldo(fichaDe(codigo, email)); dito.set(ch(codigo, email), v); return Rede.loja(codigo, email, { t: comFoto ? 'abre' : 'muda', loja: vista(codigo, l, email, comFoto), saldo: v }); }
// o dinheiro mudou por fora da loja aberta: a tela dele acompanha
function refresca(codigo, email) { const k = ch(codigo, email), l = lojaDe(codigo, abertas.get(k)); if (l && dito.get(k) !== saldo(fichaDe(codigo, email))) manda(codigo, email, l); }
function abre(codigo, id, emails) { const l = lojaDe(codigo, id); if (!l) return 0; let n = 0; for (const e of emails) { abertas.set(ch(codigo, e), id); if (manda(codigo, e, l, true)) n++; } avisa(); return n; }
function fecha(codigo, emails) { for (const e of emails) { const k = ch(codigo, e); if (!abertas.delete(k)) continue; vendo.delete(k); Rede.loja(codigo, e, { t: 'fecha' }); } avisa(); }
const comEla = (codigo, id) => jogadores(codigo).filter((j) => abertas.get(ch(codigo, j.email)) === id);
function atualiza(codigo, id, foto) { const l = lojaDe(codigo, id); for (const j of comEla(codigo, id)) if (l) manda(codigo, j.email, l, foto); else fecha(codigo, [j.email]); }

// um pedido de compra ou venda. Tudo é conferido aqui, com a loja e a ficha que o mestre tem
const respostas = new Map();
function pedido(codigo, email, d) {
  const r = txt(d.r, 24), chave = email + '|' + r; if (!r) return;
  const diz = (ok, t) => { const m = { t: 'resp', r, ok, txt: t }; respostas.set(chave, m); if (respostas.size > 300) respostas.delete(respostas.keys().next().value); Rede.loja(codigo, email, m); };
  if (respostas.has(chave)) return void Rede.loja(codigo, email, respostas.get(chave));
  const l = lojaDe(codigo, abertas.get(ch(codigo, email))), f = fichaDe(codigo, email);
  if (f && jaFoi(f, r)) return diz(true, '');
  if (!l || l.id !== d.loja) return diz(false, 'Esta loja já fechou.');
  if (!f) return diz(false, 'O mestre ainda não recebeu a sua ficha.');
  const quem = (jogadores(codigo).find((j) => j.email === email) || {}).nome || 'Jogador';
  if (d.t === 'compra') {
    const it = l.itens.find((i) => i.id === d.item && !i.oculto), n = inteiro(d.n, 1, 20); if (!it) return diz(false, 'Este item saiu da loja.');
    const um = preco(l, it), total = um * n;
    if (um !== d.preco) { manda(codigo, email, l); return diz(false, 'O preço mudou. Confira e compre de novo.'); }
    if (it.qtd != null && it.qtd < n) return diz(false, it.qtd ? `Só ${it.qtd === 1 ? 'resta 1' : 'restam ' + it.qtd}.` : 'Este item acabou.');
    if (saldo(f) < total) return diz(false, 'Dinheiro insuficiente.');
    const esp = parseFloat(String(it.esp).replace(',', '.')), novo = { a: 1, nome: it.nome, cat: it.cat || '0', esp: Number.isFinite(esp) ? esp : 0, el: it.el || '', stats: it.stats || [], txt: it.txt || '', pago: it.preco };
    if (!opera(codigo, email, { r, v: -total, m: `${n > 1 ? n + '× ' : ''}${it.nome}, em ${l.nome}`, poe: it.servico ? [] : Array.from({ length: n }, () => JSON.parse(JSON.stringify(novo))) })) return diz(false, 'O mestre está sem espaço no navegador. A compra não foi feita.');
    diz(true, l.vendeu || 'Negócio fechado.');
    mudaLoja(codigo, l.id, (q) => { const i = q.itens.find((x) => x.id === it.id); if (i && i.qtd != null) i.qtd -= n; registra(q, `${quem} comprou ${n > 1 ? n + '× ' : ''}${it.nome}`, total); });
  } else {
    const x = (f.inventario || []).find((i) => JSON.stringify(i) === JSON.stringify(d.item)), v = pagaPor(l, x); if (!x) return diz(false, 'Este item não está mais com você.');
    if (v == null) return diz(false, 'Isso não interessa.'); if (v !== d.preco) { manda(codigo, email, l); return diz(false, 'O valor mudou. Confira e venda de novo.'); }
    if (!opera(codigo, email, { r, v, m: `Vendeu ${x.nome} para ${l.nome}`, tira: x })) return diz(false, 'O mestre está sem espaço no navegador. A venda não foi feita.');
    diz(true, 'Negócio fechado.');
    mudaLoja(codigo, l.id, (q) => { const i = q.itens.find((y) => !y.servico && limpo(y.nome) === limpo(x.base || x.nome)); if (i && i.qtd != null) i.qtd++; registra(q, `${quem} vendeu ${x.nome}`, -v); });
  }
}
const registra = (l, t, v) => { l.vendas = [{ t, v, em: Date.now() }].concat(l.vendas || []).slice(0, 20); };

// ---------- mensagens ----------
function chegou(codigo, d, { doMestre, email }) {
  if (!obj(d)) return;
  if (doMestre) {
    if (d.t === 'op' && obj(d.op) && typeof d.op.r === 'string') return recebeOp(codigo, d);
    if ((d.t === 'abre' || d.t === 'muda') && obj(d.loja) && Array.isArray(d.loja.itens)) return Vitrine.chegou(codigo, d);
    if (d.t === 'resp') return Vitrine.resposta(d);
    if (d.t === 'fecha') return Vitrine.fechou(codigo);
    return;
  }
  if (!email || !Rede.campanha(codigo) || !jogadores(codigo).some((j) => j.email === email)) return;
  if (d.t === 'ok') { chegouOp(codigo, email, d.r); return; }
  if (d.t === 'compra' || d.t === 'vende') return pedido(codigo, email, d);
  if (d.t === 'vendo') { const k = ch(codigo, email); if (d.on && abertas.has(k)) vendo.add(k); else vendo.delete(k); avisa(); }
}
// (jogador) o mestre mexeu no meu dinheiro, ou uma compra foi aceita
function recebeOp(codigo, d) {
  const op = d.op, c = app && app.state.chars.find((x) => x.id === d.charId);
  if (c && !jaFoi(c.ficha, op.r)) { app.setFicha(d.charId, (f) => mexe(f, op) || {}); if (!Vitrine.minha(op.r)) recado((op.v < 0 ? 'Você perdeu ' : 'Você recebeu ') + fmt(Math.abs(inteiro(op.v, -TETO)), codigo) + (op.m ? '. ' + txt(op.m, 120) : '')); }
  Rede.loja(codigo, null, { t: 'ok', r: op.r });
}
// (mestre) alguém abriu o site ou voltou de uma queda: recebe o que faltou e a loja que estiver aberta
function entrou(codigo, email) {
  for (const o of pend()) if (dela(o, codigo, email) && !o.ok) Rede.loja(codigo, email, { t: 'op', charId: o.charId, op: o.op });
  const l = lojaDe(codigo, abertas.get(ch(codigo, email))); if (l) manda(codigo, email, l, true); else Rede.loja(codigo, email, { t: 'fecha' });
}
function saiu(codigo, email) { if (email) { vendo.delete(ch(codigo, email)); avisa(); } else Vitrine.caiu(codigo); }

let tR = 0;
function recado(t) {
  let c = document.getElementById('loja-recado'); if (!c) { c = el('div', { id: 'loja-recado', role: 'status' }); document.body.append(c); }
  c.textContent = t; c.classList.add('on'); clearTimeout(tR); tR = setTimeout(() => c.classList.remove('on'), 5200);
}
let tA = 0; // junta os avisos: várias mudanças seguidas redesenham uma vez
function avisa() { if (tA) return; tA = setTimeout(() => { tA = 0; if (app) app.forceUpdate(); Painel.mudou(); }, 30); }

// ---------- pedaços de tela ----------
const bot = (t, faz, o = {}) => el('button', Object.assign({ type: 'button', onclick: faz }, o), ...[].concat(t));
const TRACO = { x: 'M6 6l12 12M18 6L6 18', mais: 'M12 5v14M5 12h14', menos: 'M5 12h14', olho: 'M2.500 12s3.500-6.500 9.500-6.500 9.500 6.500 9.500 6.500-3.500 6.500-9.500 6.500S2.500 12 2.500 12zM12 9.200a2.800 2.800 0 1 0 0 5.600 2.800 2.800 0 0 0 0-5.600z', nolho: 'M3 3l18 18M6.500 7C3.900 8.700 2.500 12 2.500 12s3.500 6.500 9.500 6.500c1.700 0 3.200-.5 4.500-1.200M10 5.700c.6-.1 1.300-.2 2-.2 6 0 9.500 6.500 9.500 6.500s-.7 1.400-2.100 2.900', loja: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM10 20v-5h4v5', volta: 'M15 5l-7 7 7 7' };
const ico = (n, t = 20) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('width', t); s.setAttribute('height', t); s.setAttribute('aria-hidden', 'true'); s.innerHTML = `<path d="${TRACO[n]}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`; return s; };
const FOTO = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const retrato = (f, nome) => (FOTO.test(f || '') ? el('img', { src: f, alt: '' }) : el('span', { className: 'lj-semfoto', 'aria-hidden': 'true' }, (nome || '?').trim().slice(0, 1).toUpperCase()));
const tipoDe = (i) => (i.servico ? 'servico' : ABAS[i.tipo] ? i.tipo : 'outro');
const ocupa = (e) => { const n = parseFloat(String(e).replace(',', '.')), t = String(Math.abs(n)).replace('.', ','); return !Number.isFinite(n) ? '' : !n ? 'não ocupa espaço' : n < 0 ? `+${t} de carga` : t + (n > 1 ? ' espaços' : ' espaço'); };
const miudo = (i) => (i.servico ? 'Serviço' : [i.el ? i.el[0] + i.el.slice(1).toLowerCase() : '', i.cat ? 'Categoria ' + i.cat : '', ocupa(i.esp)].filter(Boolean).join(' · '));

// redesenha sem perder o foco nem a rolagem
function troca(cx, filhos) {
  const a = document.activeElement, f = cx.contains(a) && a.dataset.f, rol = [...cx.querySelectorAll('[data-rola]')].map((e) => [e.dataset.rola, e.scrollTop]);
  cx.replaceChildren(...filhos.filter(Boolean));
  for (const [k, y] of rol) { const e = cx.querySelector(`[data-rola="${k}"]`); if (e) e.scrollTop = y; }
  if (f) { const n = cx.querySelector(`[data-f="${CSS.escape(f)}"]`); (n && !n.disabled ? n : cx).focus({ preventScroll: true }); } else if (a && !a.isConnected) cx.focus({ preventScroll: true });
}
const comF = (e, f) => { e.dataset.f = f; return e; };
function prende(cx, aoEsc) {
  cx.addEventListener('keydown', (e) => {
    e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); return aoEsc(); } if (e.key !== 'Tab') return;
    const l = [...cx.querySelectorAll('button,input,textarea,select')].filter((b) => !b.disabled && b.offsetParent), i = l.indexOf(document.activeElement); if (!l.length) return;
    if (e.shiftKey ? i <= 0 : i === l.length - 1) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
  });
}

// ---------- (jogador) a loja na tela ----------
const Vitrine = {
  loja: null, codigo: '', saldo: 0, cx: null, lingueta: null, sel: null, n: 1, aba: '', modo: 'comprar', falando: '', ruim: false, espera: null, caida: false, refs: new Set(),
  minha(r) { return this.refs.has(r); },
  meu() { const c = Rede.campanhaDeOutro(this.codigo), m = c && c.membros.find((x) => x.email === eu()); return (m && app && app.state.chars.find((x) => x.id === m.charId)) || null; },
  chegou(codigo, d) {
    const nova = d.t === 'abre' && (!this.loja || this.loja.id !== d.loja.id || this.codigo !== codigo); if (d.t === 'muda' && (!this.loja || this.loja.id !== d.loja.id)) return;
    const foto = d.loja.foto === undefined && this.loja ? this.loja.foto : d.loja.foto; this.loja = Object.assign(d.loja, { foto }); this.codigo = codigo; this.saldo = inteiro(d.saldo); this.caida = false;
    if (nova) { Object.assign(this, { sel: null, n: 1, aba: '', modo: 'comprar', falando: this.loja.fala, ruim: false, espera: null }); this.mostra(); } else if (d.t === 'abre' && this.espera) this.envia(); // voltou de uma queda: repete o pedido, que tem o mesmo r
    if (this.sel && !this.item()) this.sel = null;
    if (this.cx) this.pinta(); else this.puxa();
    if (!nova && this.cx && d.t === 'abre') Rede.loja(codigo, null, { t: 'vendo', on: true });
  },
  fechou(codigo) { if (this.loja && this.codigo === codigo) { this.loja = null; this.espera = null; this.some(); if (this.lingueta) this.lingueta.remove(); this.lingueta = null; } },
  caiu(codigo) { if (this.loja && this.codigo === codigo) { this.caida = true; if (this.cx) this.pinta(); } },
  mostra() {
    if (this.lingueta) { this.lingueta.remove(); this.lingueta = null; } if (this.cx) return;
    this.antes = document.activeElement; this.cx = el('div', { id: 'loja', className: 'lj', role: 'dialog', tabIndex: -1, 'aria-modal': 'true', 'aria-label': 'Loja: ' + this.loja.nome }); prende(this.cx, () => this.guarda());
    document.body.append(this.cx); this.pinta(); this.cx.focus({ preventScroll: true }); Rede.loja(this.codigo, null, { t: 'vendo', on: true });
  },
  some() { if (!this.cx) return; this.cx.remove(); this.cx = null; if (this.antes && this.antes.isConnected) this.antes.focus({ preventScroll: true }); },
  guarda() { this.some(); Rede.loja(this.codigo, null, { t: 'vendo', on: false }); this.puxa(); },
  puxa() { if (!this.loja) return; if (this.lingueta) this.lingueta.remove(); this.lingueta = bot([ico('loja', 18), el('span', {}, 'Voltar para ' + this.loja.nome)], () => this.mostra(), { className: 'lj-volta' }); document.body.append(this.lingueta); },
  item() { return this.modo === 'comprar' ? this.loja.itens.find((i) => i.id === this.sel) || null : this.vendaveis()[this.sel] || null; },
  vendaveis() { const c = this.meu(), l = { compra: this.loja.compra, itens: this.loja.itens.map((i) => Object.assign({}, i, { preco: i.base })) }; return ((c && c.ficha && c.ficha.inventario) || []).filter(Boolean).map((x) => ({ x, v: pagaPor(l, x) })).filter((q) => q.v != null); },
  fecharNegocio() {
    if (this.espera || this.caida) return; const it = this.item(); if (!it) return; const r = novoId(); this.refs.add(r);
    this.espera = { r, d: this.modo === 'comprar' ? { t: 'compra', r, loja: this.loja.id, item: it.id, n: this.n, preco: it.preco } : { t: 'vende', r, loja: this.loja.id, item: it.x, preco: it.v } }; this.envia(); this.pinta();
  },
  envia() { const e = this.espera; Rede.loja(this.codigo, null, e.d); clearTimeout(e.t); e.t = setTimeout(() => { if (this.espera === e) { e.lento = true; if (this.cx) this.pinta(); } }, 8000); },
  resposta(d) { const e = this.espera; if (!e || e.r !== d.r) return; clearTimeout(e.t); this.espera = null; this.ruim = !d.ok; this.falando = txt(d.txt, 200) || 'Negócio fechado.'; if (d.ok) { this.n = 1; if (this.modo === 'vender') this.sel = null; } if (this.cx) { this.pinta(); this.cx.classList.toggle('pagou', !!d.ok); setTimeout(() => this.cx && this.cx.classList.remove('pagou'), 900); } },
  carga() { const c = this.meu(), f = c && c.ficha; if (!f || !EFE) return null; try { const m = EFE.numeros(f).carga, u = (f.inventario || []).filter(Boolean).reduce((t, x) => t + EFE.numerosDoItem(x, f).esp, 0); return { u: Math.round(u * 100) / 100, m }; } catch (e) { return null; } },
  pinta() {
    const L = this.loja, cod = this.codigo, comprar = this.modo === 'comprar', vira = (p) => { Object.assign(this, p); this.pinta(); };
    const tipos = Object.keys(ABAS).filter((k) => L.itens.some((i) => tipoDe(i) === k)), aba = tipos.includes(this.aba) ? this.aba : '';
    const lista = comprar ? L.itens.filter((i) => !aba || tipoDe(i) === aba) : this.vendaveis(), it = this.item(), c = this.carga(), virg = (n) => String(n).replace('.', ',');
    const cartoes = lista.map((q, k) => { const i = comprar ? q : q.x, id = comprar ? q.id : k, v = comprar ? q.preco : q.v, fim = comprar && q.qtd === 0;
      return comF(bot([el('b', {}, i.nome), el('small', {}, miudo(i)), el('span', { className: 'lj-preco' + (comprar && v > this.saldo ? ' caro' : '') }, fim ? 'Esgotado' : v ? fmt(v, cod) : 'De graça'), comprar && q.qtd > 0 && el('em', {}, q.qtd === 1 ? 'último' : 'restam ' + q.qtd)], () => vira({ sel: id, n: 1 }), { className: 'lj-item' + (fim ? ' fim' : ''), 'aria-pressed': String(this.sel === id) }), 'i' + id); });
    let det = null;
    if (it) {
      const i = comprar ? it : it.x, um = comprar ? it.preco : it.v, max = comprar ? Math.min(20, it.qtd == null ? 20 : it.qtd) : 1; if (this.n > max) this.n = Math.max(1, max); const total = um * this.n, falta = comprar && total > this.saldo, esp = i.servico ? 0 : (parseFloat(String(i.esp).replace(',', '.')) || 0) * this.n, pesa = comprar && c && esp && c.u + esp > c.m;
      det = el('section', { className: 'lj-det', 'aria-label': i.nome }, comF(bot([ico('volta', 18), 'Voltar à lista'], () => vira({ sel: null }), { className: 'lj-listar' }), 'lista'), el('h3', {}, i.nome), el('p', { className: 'lj-miudo' }, miudo(i)),
        (i.stats || []).length > 0 && el('dl', {}, ...i.stats.flatMap((s) => [el('dt', {}, txt(s[0], 40)), el('dd', {}, txt(s[1], 80))])), el('p', { className: 'lj-txt', 'data-rola': 'txt' }, i.txt || 'Sem descrição.'),
        el('div', { className: 'lj-conta' }, comprar && max > 1 && el('div', { className: 'lj-n' }, comF(bot(ico('menos', 16), () => vira({ n: Math.max(1, this.n - 1) }), { 'aria-label': 'Menos um', disabled: this.n <= 1 }), 'n-'), el('output', {}, String(this.n)), comF(bot(ico('mais', 16), () => vira({ n: Math.min(max, this.n + 1) }), { 'aria-label': 'Mais um', disabled: this.n >= max }), 'n+')), el('strong', {}, total ? fmt(total, cod) : 'De graça')),
        falta ? el('p', { className: 'lj-aviso' }, 'Faltam ' + fmt(total - this.saldo, cod) + '.') : pesa ? el('p', { className: 'lj-aviso leve' }, `Você vai passar da sua carga: ${virg(Math.round((c.u + esp) * 100) / 100)} de ${virg(c.m)}.`) : null,
        comF(bot(this.espera ? (this.espera.lento ? 'O mestre não respondeu. Tentar de novo' : 'Negociando…') : comprar ? (max < 1 ? 'Esgotado' : 'Comprar') : 'Vender', () => (this.espera ? (this.espera.lento = false, this.envia(), this.pinta()) : this.fecharNegocio()), { className: 'lj-pagar', disabled: this.caida || (this.espera ? !this.espera.lento : falta || max < 1) }), 'pagar'));
    }
    troca(this.cx, [
      el('aside', { className: 'lj-npc' }, el('div', { className: 'lj-retrato' }, retrato(L.foto, L.nome)), el('h2', {}, L.nome), el('p', { className: 'lj-fala' + (this.ruim ? ' ruim' : ''), role: 'status' }, this.caida ? 'A ligação com o mestre caiu. A loja volta quando ele voltar.' : this.falando || '')),
      el('main', { className: it ? 'com' : '' },
        el('header', {}, el('div', { className: 'lj-abas', role: 'group', 'aria-label': 'O que fazer' }, L.compra ? comF(bot('Comprar', () => vira({ modo: 'comprar', sel: null }), { 'aria-pressed': String(comprar) }), 'mc') : null, L.compra ? comF(bot('Vender', () => vira({ modo: 'vender', sel: null, n: 1 }), { 'aria-pressed': String(!comprar) }), 'mv') : null),
          el('div', { className: 'lj-saldo' }, el('small', {}, 'Seu dinheiro'), el('b', {}, fmt(this.saldo, cod))), c && el('div', { className: 'lj-saldo' }, el('small', {}, 'Carga'), el('b', { className: c.u > c.m ? 'caro' : '' }, virg(c.u) + ' / ' + virg(c.m))), comF(bot(ico('x'), () => this.guarda(), { className: 'lj-x', 'aria-label': 'Fechar a loja' }), 'x')),
        comprar && tipos.length > 1 && el('nav', { 'aria-label': 'Tipos de item' }, ...[['', 'Tudo'], ...tipos.map((k) => [k, ABAS[k]])].map(([k, n]) => comF(bot(n, () => vira({ aba: k, sel: null }), { 'aria-pressed': String(aba === k) }), 't' + k))),
        el('div', { className: 'lj-corpo' }, el('div', { className: 'lj-lista', 'data-rola': 'lista' }, ...(cartoes.length ? cartoes : [el('p', { className: 'lj-vazio' }, comprar ? 'Nada à venda agora.' : 'Nada do que você tem interessa a esta loja.')])), det || el('section', { className: 'lj-det vazio' }, el('p', { className: 'lj-vazio' }, 'Escolha um item para ver os detalhes.')))),
    ]);
  },
};

// ---------- (mestre) o painel: lojas e dinheiro ----------
async function fotoDe(origem) {
  const i = new Image(); i.src = origem; await i.decode(); const k = Math.min(1, 420 / Math.max(i.naturalWidth, i.naturalHeight)), c = el('canvas', { width: Math.max(1, Math.round(i.naturalWidth * k)), height: Math.max(1, Math.round(i.naturalHeight * k)) });
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); let u = c.toDataURL('image/webp', .82); if (!u.startsWith('data:image/webp')) u = c.toDataURL('image/png'); return u;
}
const Painel = {
  cx: null, codigo: '', aba: 'lojas', id: null, busca: '', cria: false, grupo: '', aviso: '', apaga: false, sujo: false, extratos: new Set(),
  abrir(codigo, o = {}) {
    if (!Rede.campanha(codigo)) return; Object.assign(this, { codigo, aba: 'lojas', id: null, busca: '', cria: false, aviso: '', apaga: false }, o);
    if (!this.cx) { this.antes = document.activeElement; this.cx = el('div', { id: 'loja-mestre', className: 'lm', role: 'dialog', tabIndex: -1, 'aria-modal': 'true', 'aria-label': 'Lojas e dinheiro' }); prende(this.cx, () => (this.id ? this.vai({ id: null }) : this.fechar())); this.cx.addEventListener('focusout', () => setTimeout(() => { if (this.sujo && !this.digita()) this.pinta(); }, 400)); document.body.append(this.cx); }
    this.pinta(); this.cx.focus({ preventScroll: true });
  },
  fechar() { if (!this.cx) return; const a = document.activeElement; if (this.cx.contains(a)) a.blur(); this.cx.remove(); this.cx = null; if (this.antes && this.antes.isConnected) this.antes.focus({ preventScroll: true }); if (app) app.forceUpdate(); },
  vai(p) { Object.assign(this, { aviso: '', apaga: false }, p); this.pinta(); },
  digita() { const a = document.activeElement; return !!this.cx && this.cx.contains(a) && a.matches('input:not([type=checkbox]):not([type=file]),textarea,select'); },
  mudou() { if (!this.cx) return; if (this.digita()) this.sujo = true; else this.pinta(); }, // não apaga o que o mestre está escrevendo
  pinta() {
    this.sujo = false; const l = this.id && lojaDe(this.codigo, this.id), aba = (k, n) => comF(bot(n, () => this.vai({ aba: k, id: null }), { role: 'tab', 'aria-selected': String(this.aba === k) }), 'aba' + k);
    troca(this.cx, [el('div', { className: 'lm-cx' }, el('header', {}, l && comF(bot(ico('volta'), () => this.vai({ id: null }), { className: 'lj-x', 'aria-label': 'Voltar às lojas' }), 'volta'), el('h2', {}, l ? l.nome : 'Lojas e dinheiro'), comF(bot(ico('x'), () => this.fechar(), { className: 'lj-x', 'aria-label': 'Fechar' }), 'x')),
      !l && el('div', { className: 'lm-abas', role: 'tablist' }, aba('lojas', 'Lojas'), aba('dinheiro', 'Dinheiro')), el('p', { className: 'lm-diz', role: 'status' }, this.aviso),
      el('div', { className: 'lm-corpo', 'data-rola': 'corpo' }, ...(l ? this.editor(l) : this.aba === 'dinheiro' ? this.dinheiro() : this.lista()).filter(Boolean)))]);
  },
  lista() {
    const ls = lojas(this.codigo);
    return [bot('Nova loja', () => this.nova('Mercador'), { className: 'lm-forte' }), !ls.length && el('p', { className: 'lj-vazio' }, 'Nenhuma loja ainda. Crie uma aqui, ou clique com o botão direito em um NPC no mapa.'),
      el('div', { className: 'lm-lojas' }, ...ls.map((l) => { const q = comEla(this.codigo, l.id); return comF(bot([el('span', { className: 'lm-mini' }, retrato(l.foto, l.nome)), el('span', {}, el('b', {}, l.nome), el('small', {}, (l.itens.length === 1 ? '1 item' : l.itens.length + ' itens') + (q.length ? ', aberta para ' + q.map((j) => j.nome).join(', ') : '')))], () => this.vai({ id: l.id, busca: '', cria: false }), { className: q.length ? 'on' : '' }), 'l' + l.id); }))];
  },
  nova(nome, foto, token) { const id = novoId(); if (mudaLojas(this.codigo, (l) => l.concat([{ id, nome: txt(nome, 60) || 'Mercador', foto: foto || '', token: token || '', fala: 'Dê uma olhada. Tudo tem seu preço.', vendeu: 'Foi um prazer negociar com você.', ajuste: 0, compra: 0, itens: [], vendas: [] }]))) this.vai({ aba: 'lojas', id }); return id; },
  campo(nome, valor, faz, o = {}) { const c = el(o.area ? 'textarea' : 'input', Object.assign({ value: valor, maxLength: o.max || 200, onchange: () => faz(c.value, c) }, o.area ? { rows: 2 } : { type: 'text', autocomplete: 'off' }, o.num ? { inputMode: 'numeric' } : {}, o.ph ? { placeholder: o.ph } : {})); comF(c, o.f || nome); return el('label', { className: o.cls || '' }, el('span', {}, nome), c); },
  editor(l) {
    const cod = this.codigo, muda = (fn) => mudaLoja(cod, l.id, fn), js = jogadores(cod), est = lojaDe(cod, l.id);
    const arq = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const a = arq.files[0]; if (!a) return; const u = URL.createObjectURL(a); try { const f = await fotoDe(u); muda((q) => { q.foto = f; }); atualiza(cod, l.id, true); this.vai({}); } catch (e) { this.vai({ aviso: 'Não consegui abrir essa imagem. Use PNG, JPG ou WebP.' }); } finally { URL.revokeObjectURL(u); } } });
    const quem = js.map((j) => { const on = abertas.get(ch(cod, j.email)) === l.id, olha = vendo.has(ch(cod, j.email)), online = Rede.jogadorOnline(cod, j.email);
      return comF(bot([el('b', {}, j.nome), el('small', {}, !online ? (on ? 'abre quando ele entrar' : 'fora do site') : on ? (olha ? 'vendo agora' : 'aberta, mas ele guardou') : 'fechada')], () => { on ? fecha(cod, [j.email]) : abre(cod, l.id, [j.email]); this.pinta(); }, { className: 'lm-jog' + (on ? ' on' : ''), 'aria-pressed': String(on) }), 'j' + j.email); });
    const linhaItem = (it) => el('li', { className: it.oculto ? 'oculto' : '' }, el('div', { className: 'lm-nome' }, el('b', {}, it.nome), el('small', {}, miudo(it) + (l.ajuste ? (miudo(it) ? ' · ' : '') + 'sai por ' + fmt(preco(l, it), cod) : ''))),
      this.campo('Preço', String(it.preco), (v, c) => { const n = lerValor(v); if (Number.isFinite(n)) muda((q) => { q.itens.find((x) => x.id === it.id).preco = Math.max(0, n); }); c.value = String(lojaDe(cod, l.id).itens.find((x) => x.id === it.id).preco); }, { num: true, f: 'p' + it.id, max: 12 }),
      this.campo('Estoque', it.qtd == null ? '' : String(it.qtd), (v, c) => { const n = lerValor(v); muda((q) => { q.itens.find((x) => x.id === it.id).qtd = v.trim() === '' || !Number.isFinite(n) ? null : inteiro(n, 0, 9999); }); const q = lojaDe(cod, l.id).itens.find((x) => x.id === it.id).qtd; c.value = q == null ? '' : String(q); }, { num: true, f: 'q' + it.id, ph: 'sem fim', max: 6 }),
      comF(bot(ico(it.oculto ? 'nolho' : 'olho', 18), () => { muda((q) => { const x = q.itens.find((y) => y.id === it.id); x.oculto = !x.oculto; }); this.pinta(); }, { className: 'lj-x', 'aria-pressed': String(!!it.oculto), 'aria-label': (it.oculto ? 'Mostrar ' : 'Esconder ') + it.nome, title: it.oculto ? 'Escondido dos jogadores' : 'À vista dos jogadores' }), 'o' + it.id),
      comF(bot(ico('x', 18), () => { muda((q) => { q.itens = q.itens.filter((y) => y.id !== it.id); }); this.pinta(); }, { className: 'lj-x', 'aria-label': 'Tirar ' + it.nome }), 'd' + it.id));
    return [
      el('section', { className: 'lm-abre' }, el('h3', {}, 'Na tela de quem'), js.length ? el('div', { className: 'lm-quem' }, ...quem) : el('p', { className: 'lj-vazio' }, 'Nenhum jogador com personagem nesta campanha.'),
        js.length > 0 && el('div', { className: 'lm-fila' }, comF(bot('Abrir para todos', () => { abre(cod, l.id, js.map((j) => j.email)); this.pinta(); }, { className: 'lm-forte', disabled: js.every((j) => abertas.get(ch(cod, j.email)) === l.id) }), 'todos'), comF(bot('Fechar para todos', () => { fecha(cod, comEla(cod, l.id).map((j) => j.email)); this.pinta(); }, { disabled: !comEla(cod, l.id).length }), 'ninguem'))),
      el('section', { className: 'lm-dados' }, el('div', { className: 'lm-foto' }, retrato(l.foto, l.nome), comF(bot(l.foto ? 'Trocar imagem' : 'Pôr imagem', () => arq.click()), 'foto'), arq),
        el('div', { className: 'lm-campos' }, this.campo('Nome', l.nome, (v, c) => { const n = v.trim().slice(0, 60); if (n) muda((q) => { q.nome = n; }); else c.value = l.nome; }, { max: 60 }), this.campo('Fala ao abrir', est.fala, (v) => muda((q) => { q.fala = v.trim(); }), { area: true }), this.campo('Fala ao vender', est.vendeu, (v) => muda((q) => { q.vendeu = v.trim(); }), { area: true }),
          el('div', { className: 'lm-fila' }, this.campo('Ajuste nos preços, em %', String(l.ajuste || 0), (v, c) => { const n = parseInt(v, 10); muda((q) => { q.ajuste = inteiro(Number.isFinite(n) ? n : 0, -100, 1000); }); c.value = String(lojaDe(cod, l.id).ajuste); this.mudou(); }, { f: 'aj', max: 5 }), this.campo('Compra dos jogadores por, em %', String(l.compra || 0), (v, c) => { muda((q) => { q.compra = inteiro(parseInt(v, 10) || 0, 0, 100); }); c.value = String(lojaDe(cod, l.id).compra); }, { f: 'co', max: 4 })), el('p', { className: 'lm-dica' }, 'Ajuste −20 é desconto e 50 é encarecer. Com 0 em compra, a loja só vende.'))),
      el('section', {}, el('h3', {}, 'À venda'), l.itens.length ? el('ul', { className: 'lm-itens' }, ...l.itens.map(linhaItem)) : el('p', { className: 'lj-vazio' }, 'A loja está vazia. Procure um item abaixo.')),
      this.catalogo(l, muda),
      (l.vendas || []).length > 0 && el('section', {}, el('h3', {}, 'Últimos negócios'), el('ul', { className: 'lm-hist' }, ...l.vendas.map((v) => el('li', {}, el('span', {}, v.t), el('b', {}, fmt(Math.abs(v.v), cod)))))),
      el('div', { className: 'lm-fila' }, comF(bot('Duplicar loja', () => { const id = novoId(); if (mudaLojas(cod, (ls) => ls.concat([Object.assign(JSON.parse(JSON.stringify(lojaDe(cod, l.id))), { id, token: '', nome: txt(l.nome, 50) + ' (cópia)', vendas: [] })]))) this.vai({ id }); }), 'dupla'), comF(bot(this.apaga ? 'Apagar mesmo?' : 'Apagar loja', () => { if (!this.apaga) return this.vai({ apaga: true }); fecha(cod, comEla(cod, l.id).map((j) => j.email)); mudaLojas(cod, (ls) => ls.filter((x) => x.id !== l.id)); this.vai({ id: null }); }, { className: 'lm-perigo' }), 'apaga')),
    ];
  },
  catalogo(l, muda) {
    const res = el('ul', { className: 'lm-acha', 'data-rola': 'acha' }), poe = (it, tipo) => { const p = SUGERE[it.cat]; muda((q) => q.itens.push({ id: novoId(), nome: it.nome, cat: it.cat === '-' ? '0' : it.cat || '0', esp: it.esp || '0', el: it.el || '', stats: it.stats || [], txt: it.txt || '', tipo, preco: p === undefined ? 100 : p, qtd: null })); this.pinta(); };
    const acha = () => { const b = limpo(this.busca), g = this.grupo, r = b || g ? ITENS.filter((x) => !g || x.key === g).flatMap((x) => x.items.filter((i) => limpo(i.nome).includes(b)).map((i) => [i, x])) : []; res.replaceChildren(...(r.length ? r.map(([i, x]) => { const tem = l.itens.some((q) => q.nome === i.nome); return el('li', {}, comF(bot([el('b', {}, i.nome), el('small', {}, [x.nome, 'Categoria ' + i.cat, tem && 'já está na loja'].filter(Boolean).join(' · ')), el('span', {}, tem ? 'Pôr mais um' : 'Pôr na loja')], () => poe(i, x.key)), 'c' + x.key + i.nome)); }) : b ? [el('li', { className: 'lj-vazio' }, 'Nenhum item com esse nome.')] : [])); };
    const q = comF(el('input', { type: 'search', placeholder: 'Procurar nos itens da ficha', 'aria-label': 'Procurar item', value: this.busca, autocomplete: 'off', oninput: () => { this.busca = q.value; acha(); } }), 'busca'); acha();
    const novo = () => { const n = el('input', { type: 'text', maxLength: 80, required: true }), t = el('textarea', { rows: 2, maxLength: 1500 }), p = el('input', { type: 'text', inputMode: 'numeric', value: '100', maxLength: 12 }), e = el('input', { type: 'text', inputMode: 'decimal', value: '1', maxLength: 4 }), c = el('select', {}, ...['0', 'I', 'II', 'III', 'IV'].map((x) => el('option', { value: x }, x))), s = el('input', { type: 'checkbox' }), r = (a, b) => el('label', {}, el('span', {}, a), b);
      return el('form', { className: 'lm-novo', onsubmit: (ev) => { ev.preventDefault(); const nome = n.value.trim(); if (!nome) return n.focus(); const v = lerValor(p.value), esp = parseFloat(e.value.replace(',', '.')); this.cria = false; muda((z) => z.itens.push({ id: novoId(), nome, cat: s.checked ? '' : c.value, esp: s.checked ? '0' : String(Number.isFinite(esp) ? Math.min(99, Math.max(0, esp)) : 1), el: '', stats: [], txt: t.value.trim(), tipo: 'outro', servico: s.checked, preco: Number.isFinite(v) ? Math.max(0, v) : 0, qtd: null })); this.pinta(); } },
        r('Nome', n), r('Descrição', t), el('div', { className: 'lm-fila' }, r('Preço', p), r('Categoria', c), r('Espaços', e)), el('label', { className: 'lm-marca' }, s, el('span', {}, 'É um serviço ou informação: não vai para o inventário')), el('div', { className: 'lm-fila' }, bot('Cancelar', () => { this.cria = false; this.pinta(); }), el('button', { type: 'submit', className: 'lm-forte' }, 'Pôr na loja'))); };
    return el('section', {}, el('h3', {}, 'Colocar itens'), el('div', { className: 'lm-grupos' }, ...ITENS.map((g) => comF(bot(ABAS[g.key] || g.nome, () => { this.grupo = this.grupo === g.key ? '' : g.key; this.pinta(); }, { 'aria-pressed': String(this.grupo === g.key) }), 'g' + g.key))), q, res, this.cria ? novo() : comF(bot('Criar um item ou serviço', () => { this.cria = true; this.pinta(); const f = this.cx.querySelector('.lm-novo input'); if (f) f.focus(); }), 'cria'));
  },
  dinheiro() {
    const cod = this.codigo, js = jogadores(cod), R = regra(cod), regras = (p) => { Rede.mudarCampanha(cod, (c) => Object.assign(c, { regras: Object.assign({}, c.regras, p) })); setTimeout(() => this.mudou(), 0); };
    const faz = (l, v, m) => { let n = 0; for (const j of l) if (opera(cod, j.email, { v, m })) n++; return n; };
    const controles = (l, f, def) => { const v = comF(el('input', { type: 'text', inputMode: 'numeric', placeholder: 'Valor', 'aria-label': 'Valor', maxLength: 12 }), 'v' + f), m = comF(el('input', { type: 'text', placeholder: 'Motivo, se quiser', 'aria-label': 'Motivo', maxLength: 120 }), 'm' + f);
      const vai = (como) => { const n = lerValor(v.value); if (!Number.isFinite(n) || n < 0) { v.focus(); return; } const q = como === 'def' ? n - saldo(fichaDe(cod, l[0].email)) : como === 'tira' ? -n : n; if (!q) return; const k = faz(l, q, m.value.trim() || (como === 'def' ? 'Ajuste do mestre' : '')); if (document.activeElement) document.activeElement.blur(); const oq = como === 'def' ? 'Saldo ajustado' : (q < 0 ? 'Tirado de ' : 'Entregue a ') + (l.length > 1 ? 'cada um' : l[0].nome) + ': ' + fmt(Math.abs(q), cod); this.vai({ aviso: k ? oq + '.' : 'Não consegui mudar o dinheiro.' }); };
      return el('div', { className: 'lm-fila lm-ctl' }, v, m, comF(bot('Dar', () => vai('da')), 'da' + f), comF(bot('Tirar', () => vai('tira')), 'ti' + f), def && comF(bot('Definir', () => vai('def'), { title: 'O saldo passa a ser este valor' }), 'de' + f)); };
    const com = js.filter((j) => fichaDe(cod, j.email));
    return [
      ...js.map((j) => { const f = fichaDe(cod, j.email), esp = pend().filter((o) => dela(o, cod, j.email) && !o.ok).length && !Rede.jogadorOnline(cod, j.email); return el('section', { className: 'lm-pessoa' }, el('div', { className: 'lm-topo' }, el('b', {}, j.nome), el('strong', {}, f ? fmt(saldo(f), cod) : '')), !f ? el('p', { className: 'lm-dica' }, 'Precisa abrir o site uma vez com a ficha pronta.') : controles([j], j.email, true), esp ? el('p', { className: 'lm-dica' }, 'A mudança chega quando essa pessoa abrir o site.') : null,
        f && extrato(f).length > 0 && el('details', { open: this.extratos.has(j.email), ontoggle: (e) => { this.extratos[e.target.open ? 'add' : 'delete'](j.email); } }, el('summary', {}, 'Extrato'), el('ul', { className: 'lm-hist' }, ...extrato(f).slice(0, 12).map((h) => el('li', {}, el('span', {}, h.m || (h.v < 0 ? 'Saída' : 'Entrada')), el('b', {}, (h.v > 0 ? '+' : '') + fmt(inteiro(h.v, -TETO), cod))))))); }),
      !js.length && el('p', { className: 'lj-vazio' }, 'Nenhum jogador com personagem nesta campanha.'),
      com.length > 1 && el('section', { className: 'lm-pessoa' }, el('div', { className: 'lm-topo' }, el('b', {}, 'O grupo inteiro')), controles(com, 'todos', false)),
      el('section', {}, el('h3', {}, 'Regras do dinheiro'), el('label', { className: 'lm-marca' }, comF(el('input', { type: 'checkbox', checked: !!R.dinheiroLivre, onchange: (e) => regras({ dinheiroLivre: e.target.checked }) }), 'livre'), el('span', {}, 'Jogadores podem anotar ganhos e gastos na própria ficha')), this.campo('Nome da moeda', moeda(cod), (v) => regras({ moeda: v.trim().slice(0, 8) }), { max: 8, f: 'moeda', cls: 'lm-curto' })),
    ];
  },
};

// ---------- a aba Dinheiro da ficha ----------
// cod e email: de quem é a ficha e em que campanha ela está (vazios, fora de campanha); remoto: o mestre está olhando
function naFicha(f, { cod, email, remoto, mudar }) {
  const g = (remoto && fichaDe(cod, email)) || f || {}, livre = remoto || !cod || !!regra(cod).dinheiroLivre;
  const anota = (sinal) => (e) => { const cx = e.currentTarget.closest('.din-anota'), [v, m] = cx.querySelectorAll('input'), n = lerValor(v.value); if (!Number.isFinite(n) || n <= 0) { v.focus(); return; } const op = { r: novoId(), em: Date.now(), v: sinal * n, m: m.value.trim() }; if (remoto) opera(cod, email, op); else mudar((q) => mexe(q, op) || {}); v.value = m.value = ''; };
  const l = extrato(g).map((h) => ({ m: h.m || (h.v < 0 ? 'Saída' : 'Entrada'), v: (h.v > 0 ? '+' : '') + fmt(inteiro(h.v, -TETO), cod), cls: h.v < 0 ? 'sai' : 'entra', dia: h.em ? new Date(h.em).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }) : '' }));
  return { dinSaldo: fmt(saldo(g), cod), dinLivre: livre, dinPreso: !livre, dinHist: l, dinVazio: !l.length, dinGanha: anota(1), dinGasta: anota(-1) };
}

export const Loja = {
  attach(a, o) { app = a; ITENS = o.ITENS; EFE = o.EFE; }, chegou, entrou, saiu, fichaChegou, naFicha, saldo, extrato, mexe, fmt,
  abrirMestre(codigo, o) { Painel.abrir(codigo, o); }, sair() { Painel.fechar(); if (Vitrine.loja) Vitrine.fechou(Vitrine.codigo); abertas.clear(); vendo.clear(); },
  // o menu do botão direito no mapa: a loja ligada a um NPC
  doToken(codigo, nome) { const l = lojas(codigo).find((x) => limpo(x.token) === limpo(nome) || limpo(x.nome) === limpo(nome)); return l ? { id: l.id, nome: l.nome, itens: l.itens.length, gente: jogadores(codigo).map((j) => ({ email: j.email, nome: j.nome, on: abertas.get(ch(codigo, j.email)) === l.id })) } : null; },
  async criarDoToken(codigo, nome, img) { let foto = ''; try { if (img) foto = await fotoDe(img); } catch (e) { /* sem retrato: a loja abre com a inicial */ } Painel.abrir(codigo); Painel.nova(nome, foto, nome); },
  abre, fecha,
};
window.QSMP_LOJA = Loja;
