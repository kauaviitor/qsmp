// Celular dos jogadores e tablet do mestre. Cada jogador tem um celular por campanha, guardado para sempre nos dois PCs:
// no do mestre, que tem tudo, e no do jogador, que só recebe o que é dele. Aqui ficam os dados, a rede e a hora de mostrar o quadro.
// As telas ficam na pasta celular/ e rodam num quadro por cima do site.
import { Rede } from './rede.js';
import { Voz } from './voz.js';

import { criarRedes, NOMES } from './redes.js';
const BANCO = 'qsmp-celular', VERSAO = 1, GRUPO = 'grupo|todos', LIMITE = 25e6;
const eu = () => (Rede.eu ? Rede.eu() : '');
const pede = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let banco = null;
const abrirBanco = () => banco || (banco = (async () => { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => ['estado', 'midias'].forEach((n) => r.result.createObjectStore(n)); return pede(r); })().catch((e) => { banco = null; throw e; }));
const loja = async (n, modo) => (await abrirBanco()).transaction(n, modo || 'readonly').objectStore(n);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const FOTO = /^data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/, ID = /^[a-z0-9]{4,40}$/, UP = /^up:[a-z0-9]{4,40}$/, SONS = ['sussurro-1', 'respiracao', 'coracao', 'chiado-1', 'chuva'];
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

const emoji = (v) => typeof v === 'string' && v.length > 0 && v.length <= 16 && /\p{Extended_Pictographic}/u.test(v) && !/[<>&"']/.test(v);
// ---------- o que chega pela internet só entra se tiver cara de mensagem ----------
function limpaMsg(m) {
  if (!m || !ID.test(m.id) || typeof m.de !== 'string' || !['txt', 'img', 'audio', 'local', 'lig', 'sis'].includes(m.tipo)) return null;
  const o = { id: m.id, de: str(m.de, 120), tipo: m.tipo, txt: str(m.txt, 1500), em: num(m.em, Date.now()), vis: {} };
  for (const [k, v] of Object.entries(m.vis || {}).slice(0, 20)) o.vis[k] = num(v, 1);
  if (UP.test(m.midia)) o.midia = m.midia; if (SONS.includes(m.som)) o.som = m.som; if (m.seg) o.seg = Math.max(1, Math.min(600, Math.round(num(m.seg, 9))));
  if (ID.test(m.resp)) o.resp = m.resp; if (ID.test(m.post) && NOMES[m.rede]) { o.post = m.post; o.rede = m.rede; } if (m.sobre) o.sobre = str(m.sobre, 90); if (m.apag) o.apag = 1;
  if (m.reag && typeof m.reag === 'object') { const g = {}; for (const [k, v] of Object.entries(m.reag).slice(0, 20)) if (emoji(v)) g[k] = v; if (Object.keys(g).length) o.reag = g; }
  if (m.lugar) o.lugar = str(m.lugar, 90); if (m.some) o.some = true; if (m.pedeConf) o.pedeConf = true; if (m.conf) o.conf = num(m.conf, 1);
  if (m.sumiu && typeof m.sumiu === 'object') { o.sumiu = {}; for (const k of Object.keys(m.sumiu).slice(0, 20)) o.sumiu[k] = 1; }
  return o;
}
const limpaPessoa = (p) => (p && typeof p === 'object' ? { nome: str(p.nome, 40) || '?', tipo: ['npc', 'desc', 'ordem'].includes(p.tipo) ? p.tipo : 'npc', foto: UP.test(p.foto) ? p.foto : '', ...(p.era && { era: str(p.era, 40) }), ...(p.recado && { recado: str(p.recado, 139) }) } : null);
// tudo o que dá para mudar no aparelho, e o que vale em cada item
const OPC = { mat: ['liso', 'fosco', 'couro', 'listras', 'xadrez', 'gasto'], tema: ['escuro', 'claro'], fonte: ['reta', 'larga', 'fina', 'serifa', 'mao', 'maquina'], icones: ['cores', 'mono', 'tinta'], forma: ['quadrado', 'redondo'], toque: ['classico', 'marimba', 'caixinha', 'pulso', 'disco', 'sinistro'], aviso: ['nota', 'gota', 'sino', 'vidro', 'radio', 'grave'], lado: ['dir', 'esq'], balao: ['verde', 'azul', 'vinho', 'roxo', 'grafite', 'ocre'] };
const LIGA = ['som', 'vib', 'wbat', 'wfoto', 'wrec'], CORES = ['capa', 'cor', 'corRel'], FUNDOS = ['fundo', 'fundo2', 'fundoZap', 'perfil', 'fotoW'];
const APARELHO = { bat: 78, sinal: 1, trinca: 0, som: 1, vib: 1, vol: 80, brilho: 100, letra: 100, capa: '#1c1c1e', mat: 'liso', tema: 'escuro', cor: '#0a84ff', corRel: '#ffffff', fonte: 'reta', icones: 'cores', forma: 'quadrado', toque: 'classico', aviso: 'nota', lado: 'dir', balao: 'verde', fundo: 'cor:noite', fundo2: '', fundoZap: '', perfil: '', fotoW: '', recado: 'Olá! Eu estou usando WhatsApp.', wbat: 1, wfoto: 0, wrec: 0 };
function limpaAp(x, soDono) {
  const o = {}; if (!x || typeof x !== 'object') return o;
  for (const k of CORES) if (/^#[0-9a-f]{6}$/i.test(x[k])) o[k] = x[k]; for (const [k, l] of Object.entries(OPC)) if (l.includes(x[k])) o[k] = x[k]; for (const k of LIGA) if (k in x) o[k] = x[k] ? 1 : 0;
  for (const k of FUNDOS) if (x[k] === '' && k !== 'fundo' || UP.test(x[k]) || (!['perfil', 'fotoW'].includes(k) && /^cor:[a-z]{2,10}$/.test(x[k]))) o[k] = x[k];
  for (const [k, a, b] of [['vol', 0, 100], ['brilho', 25, 100], ['letra', 85, 135]]) if (k in x) o[k] = Math.max(a, Math.min(b, Math.round(num(x[k], APARELHO[k])))); if (typeof x.recado === 'string') o.recado = str(x.recado, 139);
  if (!soDono) { if ('bat' in x) o.bat = Math.max(0, Math.min(100, Math.round(num(x.bat, 78)))); if ('sinal' in x) o.sinal = x.sinal ? 1 : 0; if ('trinca' in x) o.trinca = x.trinca ? 1 : 0; }
  return o;
}
function limpaSt(x) {
  if (!x || !ID.test(x.id) || typeof x.de !== 'string') return null; const o = { id: x.id, de: str(x.de, 120), txt: str(x.txt, 500), cor: /^#[0-9a-f]{6}$/i.test(x.cor) ? x.cor : '#0b5c4b', em: num(x.em, Date.now()), vis: {} };
  if (UP.test(x.midia)) o.midia = x.midia; if (!o.txt && !o.midia) return null; for (const [k, v] of Object.entries(x.vis || {}).slice(0, 20)) o.vis[k] = num(v, 1); return o;
}
// o que o jogador está vendo no aparelho, para o mestre acompanhar
const limpaTela = (e) => (e && typeof e === 'object' ? { ab: !!e.ab, aceso: !!e.aceso, preso: !!e.preso, app: ['zap', 'fotos', 'ajustes', 'yt', 'tt', 'ig', 'tw'].includes(e.app) ? e.app : '', aba: ['conversas', 'status', 'ligacoes'].includes(e.aba) ? e.aba : 'conversas', th: str(e.th, 200), p: str(e.p, 40) } : null);

// ---------- um núcleo por campanha ----------
async function criar(codigo, mestre) {
  const dono = eu(), chave = dono + '|' + codigo, midias = new Map(), pedidas = new Map(), ouve = new Set();
  const S = { d: null, eu: mestre ? 'm' : dono, mestre, dig: {}, lig: null, vendo: null, pres: {}, telas: {} };
  try {
    S.d = await pede((await loja('estado')).get(chave)) || null;
    const faixa = IDBKeyRange.bound(chave + '|', chave + '|\uffff'), m = await loja('midias'), [ks, vs] = await Promise.all([pede(m.getAllKeys(faixa)), pede(m.getAll(faixa))]);
    ks.forEach((k, i) => midias.set(k.slice(chave.length + 1), { tipo: vs[i].tipo, b: vs[i].b, url: URL.createObjectURL(vs[i].b) }));
  } catch (e) { console.error(e); }
  if (!S.d || S.d.v !== VERSAO) S.d = { v: VERSAO, ag: {}, p: { ordem: { nome: 'Ordem', tipo: 'ordem', foto: '' } }, th: {}, prontas: [], notif: [], hora: '', fila: [] };

  S.d.apagadas = S.d.apagadas || []; S.d.como = S.d.como || {}; S.d.st = S.d.st || []; S.d.rasc = S.d.rasc || {}; for (const a of Object.values(S.d.ag)) for (const k in APARELHO) if (!(k in a)) a[k] = APARELHO[k]; const rascunho = S.d.rasc;
  // número criado e nunca usado não fica na lista
  if (mestre) for (const [k, p] of Object.entries(S.d.p)) if (p.tipo === 'desc' && !S.d.prontas.some((x) => x.de === k) && !Object.entries(S.d.th).some(([t, l]) => t.startsWith(k + '|') || l.some((m) => m.de === k))) delete S.d.p[k];

  // ---------- quem está na campanha ----------
  const camp = () => (mestre ? Rede.campanha(codigo) : Rede.campanhaDeOutro(codigo));
  function gente() {
    const c = camp(), l = ((c && c.membros) || []).filter((m) => m.email && !(m.espectador && m.charId == null) && !(mestre && m.email === dono)), estao = new Set(); if (!c) return;
    for (const m of l) { estao.add(m.email); const a = S.d.ag[m.email] = S.d.ag[m.email] || { ...APARELHO }; a.nome = str((m.charId != null && m.nome) || m.jogador || m.nome, 60) || 'Jogador'; a.foto = FOTO.test(m.foto || '') ? m.foto : ''; delete a.fora; }
    for (const [k, a] of Object.entries(S.d.ag)) if (!estao.has(k)) a.fora = 1;
  }
  gente();
  const ags = () => Object.keys(S.d.ag).filter((k) => !S.d.ag[k].fora);
  const ehAg = (x) => !!S.d.ag[x], quem = (x) => { const a = S.d.ag[x]; return a ? (a.perfil && midias.has(a.perfil) ? { ...a, foto: a.perfil } : a) : S.d.p[x] || { nome: '?' }; };
  const partes = (th) => { const i = th.indexOf('|'); return [th.slice(0, i), th.slice(i + 1)]; }, agsDe = (th) => (th === GRUPO ? ags() : [partes(th)[1]]);
  const nomeTh = (th) => (th === GRUPO ? 'Equipe' : quem(partes(th)[0]).nome), primeiro = (n) => (/^[(+]/.test(n) || /^(o|a|os|as|tia|tio|dona|seu|padre|madre|irmã|irmão|frei|dr\.?|dra\.?|doutora?|delegad[oa]|agente|capitão|sargento|senhora?|sra?\.?|vov[óô]) /i.test(n) ? n : n.split(' ')[0]);
  const linha = (th) => S.d.th[th] || [], conheco = (th) => mestre || th === GRUPO || partes(th)[1] === dono;
  const chegaram = (th, ag) => linha(th).filter((m) => !(m.preso && m.preso.includes(ag))), noMestre = linha;
  const ult = (th) => { const l = linha(th); return l.length ? l[l.length - 1].em : 0; };
  const doZap = (ag) => Object.keys(S.d.th).filter((k) => agsDe(k).includes(ag) && chegaram(k, ag).length).concat(S.d.th[GRUPO] || ags().length < 2 ? [] : [GRUPO]).sort((a, b) => ult(b) - ult(a));
  const novas = (th, ag) => chegaram(th, ag).filter((m) => m.de !== ag && m.tipo !== 'sis' && m.tipo !== 'lig' && !m.vis[ag]).length;
  const novasMestre = (th) => linha(th).filter((m) => ehAg(m.de) && m.tipo !== 'lig' && !m.vis.m).length;
  const tipoDe = (m) => (midias.get(m) || {}).tipo || 'image', capaDe = (m) => (FOTO.test(m || '') ? m : (midias.get(m) || {}).url || ''), tem = (m) => !m || FOTO.test(m) || midias.has(m);
  const resumo = (m) => (!m ? '' : m.apag ? 'Mensagem apagada' : m.post ? 'Publicação do ' + NOMES[m.rede] + (m.txt ? ': ' + m.txt : '') : m.tipo === 'txt' ? m.txt : m.tipo === 'img' ? (tipoDe(m.midia) === 'video' ? 'Vídeo' : 'Foto') + (m.txt ? ': ' + m.txt : '') : m.tipo === 'audio' ? 'Mensagem de voz' : m.tipo === 'local' ? 'Localização: ' + m.txt : m.txt);

  // ---------- avisar as telas e guardar ----------
  let tG = 0;
  const gravar = async () => { clearTimeout(tG); tG = 0; try { await pede((await loja('estado', 'readwrite')).put(S.d, chave)); } catch (e) { console.error(e); if (window.QSMP_ESPACO) window.QSMP_ESPACO.cheio(); } };
  const guarda = () => { clearTimeout(tG); tG = setTimeout(gravar, 400); };
  const mudou = (t, x) => { const e = { t, ...x }; for (const f of [...ouve]) { try { f(e); } catch (er) { console.error(er); } } if (!['dig', 'efeito', 'tela', 'pres'].includes(t)) { clearTimeout(tG); tG = setTimeout(gravar, 250); } aoMudar(N, e); };
  const escuta = (f) => { ouve.add(f); return () => ouve.delete(f); };

  // ---------- mídias ----------
  async function por(n, tipo, b) { midias.set(n, { tipo, b, url: URL.createObjectURL(b) }); try { await pede((await loja('midias', 'readwrite')).put({ tipo, b }, chave + '|' + n)); } catch (e) { console.error(e); if (window.QSMP_ESPACO) window.QSMP_ESPACO.cheio(); } }
  async function subir(arq) {
    const tipo = (arq.type || '').split('/')[0]; let b = arq; if (!['image', 'video', 'audio'].includes(tipo)) throw new Error('Use uma foto, um vídeo ou um áudio.');
    if (tipo === 'image') { let i; try { i = await createImageBitmap(arq); } catch (e) { throw new Error('Não consegui abrir essa foto. Tente outra.'); } const k = Math.min(1, 1280 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .85)); }
    if (b.size > LIMITE) throw new Error('Esse arquivo passa de 25 MB. Use um menor.');
    const n = 'up:' + novoId(); await por(n, tipo, b); return n;
  }
  const statusDe = (ag) => S.d.st.filter((x) => x.de === ag || !x.para || x.para.includes(ag));
  // o que esta pessoa pode receber: só mídias das conversas dela
  const midiasDe = (ag) => { const s = new Set(); const a = S.d.ag[ag]; if (a) for (const k of FUNDOS) if (UP.test(a[k] || '')) s.add(a[k]); for (const x of statusDe(ag)) { s.add(x.midia); const p = S.d.p[x.de]; if (p) s.add(p.foto); } redes.midias().forEach((x) => s.add(x)); for (const x of ags()) if (S.d.ag[x].perfil) s.add(S.d.ag[x].perfil); for (const th of Object.keys(S.d.th)) if (agsDe(th).includes(ag)) for (const m of chegaram(th, ag)) { if (!(m.sumiu && m.sumiu[ag])) s.add(m.midia); const p = S.d.p[m.de]; if (p) s.add(p.foto); const q = S.d.p[partes(th)[0]]; if (q) s.add(q.foto); } return s; };
  // pede o que falta a quem mandou. Se a resposta não vier, pede de novo mais tarde
  function faltam(email) {
    const quero = new Set(); if (mestre) { for (const [th, l] of Object.entries(S.d.th)) if (agsDe(th).includes(email)) l.forEach((m) => m.de === email && quero.add(m.midia)); for (const k of FUNDOS) quero.add((S.d.ag[email] || {})[k]); S.d.st.forEach((x) => x.de === email && quero.add(x.midia)); redes.minhas(email).forEach((x) => quero.add(x)); } else midiasDe(dono).forEach((m) => quero.add(m));
    for (const n of quero) if (UP.test(n || '') && !midias.has(n) && Date.now() - (pedidas.get(n) || 0) > 40000) { pedidas.set(n, Date.now()); envia(email, { t: 'quero', n }); }
  }
  async function manda(email, n) { const x = midias.get(n); if (!x) return; Rede.celular(codigo, mestre ? email : null, new Uint8Array(await x.b.arrayBuffer()), { n, tipo: x.tipo, mime: x.b.type }); }
  async function arquivo(email, buf, meta) {
    if (!meta || !UP.test(meta.n) || midias.has(meta.n) || !pedidas.has(meta.n) || !['image', 'video', 'audio'].includes(meta.tipo)) return; const u = ArrayBuffer.isView(buf) ? buf : buf instanceof ArrayBuffer ? new Uint8Array(buf) : null;
    if (!u || u.byteLength > LIMITE + 1e6) return; const mime = str(meta.mime, 80); await por(meta.n, meta.tipo, new Blob([u.slice()], { type: mime.startsWith(meta.tipo + '/') ? mime : meta.tipo === 'image' ? 'image/jpeg' : '' }));
    pedidas.delete(meta.n); mudou('midia', { n: meta.n }); if (mestre) ags().filter((a) => a !== email && midiasDe(a).has(meta.n)).forEach((a) => envia(a, { t: 'chegaMidia' }));
  }

  // ---------- rede ----------
  const online = (ag) => Rede.jogadorOnline(codigo, ag), envia = (email, d) => Rede.celular(codigo, mestre ? email : null, d);
  const alcanca = (ag) => !!(S.d.ag[ag] && S.d.ag[ag].sinal && online(ag));
  const ligado = () => (mestre ? true : Rede.online(codigo) && !!meu().sinal), meu = () => S.d.ag[dono] || APARELHO;
  const paraLa = (m, ag) => { const { preso, pend, ...x } = m; if (x.sumiu && x.sumiu[ag]) { x.txt = ''; delete x.midia; delete x.lugar; } if (x.apag) { x.txt = ''; delete x.midia; delete x.lugar; delete x.reag; x.tipo = 'txt'; } return x; };
  // (jogador) toda mudança minha entra na fila, e só sai dela quando o mestre confirma
  function propoe(op) { S.d.fila.push({ n: novoId(), op }); escoa(); }
  function escoa() { if (!mestre && ligado()) S.d.fila.forEach((x) => { if (Date.now() - (x.foi || 0) > 6000) { x.foi = Date.now(); envia(null, { t: 'op', n: x.n, op: x.op }); } }); }
  // foto e recado de cada jogador, para os outros verem no perfil
  const perfis = () => Object.fromEntries(ags().map((x) => [x, { perfil: S.d.ag[x].perfil, recado: S.d.ag[x].recado }]));
  // (mestre) o que é desta pessoa
  function fatia(ag) {
    const th = {}, p = {}; for (const [k, l] of Object.entries(S.d.th)) if (agsDe(k).includes(ag)) { const v = chegaram(k, ag).slice(-600); if (!v.length) continue; th[k] = v.map((m) => paraLa(m, ag)); if (k !== GRUPO) p[partes(k)[0]] = S.d.p[partes(k)[0]]; v.forEach((m) => { if (S.d.p[m.de]) p[m.de] = S.d.p[m.de]; }); }
    const { nome, foto, fora, ...a } = S.d.ag[ag] || APARELHO; return { t: 'tudo', th, p, ap: a, hora: S.d.hora, fora: S.d.apagadas, st: statusDe(ag).slice(-60).map(({ para, ...x }) => (x.de === ag ? x : { ...x, vis: x.vis[ag] ? { [ag]: x.vis[ag] } : {} })), perf: perfis(), ...redes.fatia(ag) };
  }
  function solta(ag) { let n = 0; for (const [th, l] of Object.entries(S.d.th)) for (const m of l) if ((m.preso || []).includes(ag)) { m.preso = m.preso.filter((x) => x !== ag); if (!m.preso.length) delete m.preso; n++; mudou('msg', { th, m, velha: true }); } return n; }
  const levaMsg = (ag, th, m) => { const q = {}; for (const k of [partes(th)[0], m.de]) if (S.d.p[k]) q[k] = S.d.p[k]; envia(ag, { t: 'msg', th, m: paraLa(m, ag), p: q }); };

  // ---------- mensagens ----------
  function notifica(th, m) {
    if (m.de === dono || m.vis[dono] || m.tipo === 'sis' || m.tipo === 'lig') return; if (S.vendo === th) { ler(th, dono); return; }
    const p = quem(m.de), n = { id: novoId(), m: m.id, em: Date.now(), th, de: m.de, tit: th === GRUPO ? primeiro(p.nome) + ' em Equipe' : p.nome, mid: m.tipo === 'img' && !m.some ? m.midia : '', txt: m.some ? 'Mensagem que some ao ler' : p.tipo === 'ordem' && th !== GRUPO ? 'Nova ordem para você' : resumo(m) }; S.d.notif.unshift(n); S.d.notif.length = Math.min(12, S.d.notif.length); mudou('notif', { n });
  }
  const limpaNotif = (f) => { const a = S.d.notif.length; S.d.notif = S.d.notif.filter((n) => !f(n)); if (a !== S.d.notif.length) mudou('notif', {}); };
  function mandar(th, de, x) {
    const l = (S.d.th[th] = S.d.th[th] || []), m = { id: novoId(), de, tipo: 'txt', txt: '', em: Date.now(), vis: {}, ...x }; digitar(th, de, false);
    if (mestre) { m.vis.m = m.em; const alvos = agsDe(th), fora = alvos.filter((a) => !alcanca(a)); if (fora.length) m.preso = fora; ler(th, 'm'); l.push(m); mudou('msg', { th, m }); alvos.filter((a) => !fora.includes(a)).forEach((a) => levaMsg(a, th, m)); }
    else { m.vis[dono] = m.em; m.pend = true; l.push(m); mudou('msg', { th, m }); const { pend, ...limpa } = m; propoe({ o: 'msg', th, m: limpa }); }
    return m;
  }
  function ler(th, q) {
    const ids = []; for (const m of linha(th)) if (m.de !== q && !m.vis[q] && !(q === 'm' && !ehAg(m.de))) { m.vis[q] = Date.now(); ids.push(m.id); }
    if (!mestre) limpaNotif((n) => n.th === th); if (!ids.length) return; mudou('leu', { th });
    if (mestre) agsDe(th).filter(alcanca).forEach((a) => envia(a, { t: 'leu', th, ids })); else propoe({ o: 'leu', th, ids });
  }
  function sumir(th, m) { m.sumiu = { ...m.sumiu, [dono]: 1 }; m.txt = ''; delete m.midia; mudou('sumiu', { th, m }); propoe({ o: 'sumiu', th, id: m.id }); }
  function confirmar(th, m) { m.conf = Date.now(); mudou('conf', { th, m }); propoe({ o: 'conf', th, id: m.id }); }
  // (mestre) tira uma mensagem que mandou errado, também do celular de quem já recebeu
  const some = (th, ids) => { const s = new Set(ids), l = linha(th), n = l.length; S.d.th[th] = l.filter((m) => !s.has(m.id)); return n !== S.d.th[th].length; };
  function apagar(th, m) { some(th, [m.id]); S.d.apagadas = [...S.d.apagadas, m.id].slice(-400); mudou('apagou', { th }); agsDe(th).filter(online).forEach((a) => envia(a, { t: 'apaga', th, id: m.id })); }
  // reagir com um emoji; o mesmo de novo tira
  function poeReag(m, q, e) { const g = { ...m.reag }; if (!e || g[q] === e) delete g[q]; else g[q] = e; if (Object.keys(g).length) m.reag = g; else delete m.reag; }
  function reagir(th, m, q, e) { if (e && !emoji(e)) return; const novo = (m.reag || {})[q] === e ? '' : e; poeReag(m, q, novo); mudou('reag', { th, m, q }); if (mestre) agsDe(th).filter(alcanca).forEach((a) => envia(a, { t: 'reag', th, id: m.id, q, e: novo })); else propoe({ o: 'reag', th, id: m.id, e: novo }); }
  // o jogador apaga para todos: some para quem lê, mas o mestre ainda enxerga o que era
  function apagarMinha(th, m) { m.apag = 1; m.txt = ''; delete m.midia; delete m.reag; mudou('apag', { th, m }); propoe({ o: 'apag', th, id: m.id }); }

  // ---------- redes sociais ----------
  // na tela da própria rede, o aviso não precisa aparecer
  const avisaNotif = (n) => { if (S.noApp === n.app) return; Object.assign(n, { id: novoId(), em: Date.now(), m: '' }); S.d.notif.unshift(n); S.d.notif.length = Math.min(14, S.d.notif.length); mudou('notif', { n }); };
  const redes = criarRedes({ S, mestre, dono, mudou, propoe, envia, ags, alcanca: (a) => alcanca(a), online: (a) => online(a), novoId, quem, faltam, avisaNotif, guarda });
  // quanto espaço o celular ocupa, por tipo
  const uso = () => { const u = { image: [0, 0], video: [0, 0], audio: [0, 0] }; for (const x of midias.values()) if (u[x.tipo]) { u[x.tipo][0]++; u[x.tipo][1] += x.b.size; } return { ...u, msgs: Object.values(S.d.th).reduce((n, l) => n + l.length, 0), posts: S.d.posts.length, hist: S.d.mem.hist.length }; };

  // ---------- status ----------
  function postar(x) {
    const o = { id: novoId(), de: x.de, txt: x.txt || '', cor: x.cor || '#0b5c4b', em: Date.now(), vis: {}, ...(x.midia && { midia: x.midia }), ...(mestre && x.para && { para: x.para }) }; S.d.st = [...S.d.st, o].slice(-80); mudou('st', { s: o });
    if (mestre) espalhaSt(o); else propoe({ o: 'st', s: o }); return o;
  }
  const espalhaSt = (o) => { const { para, ...y } = o, x = { ...y, vis: {} }; ags().filter((a) => a !== o.de && alcanca(a) && (!para || para.includes(a))).forEach((a) => { const p = S.d.p[o.de]; envia(a, { t: 'st', s: x, p: p ? { [o.de]: p } : {} }); }); };
  const viram = (o) => Object.keys(o.vis).filter((x) => ehAg(x) && x !== o.de);
  function viuSt(o) { if (o.de === S.eu || o.vis[S.eu] || (mestre && !ehAg(o.de))) return; o.vis[S.eu] = Date.now(); mudou('stviu', { s: o }); if (!mestre) propoe({ o: 'stviu', id: o.id }); }
  function tirarSt(o) { S.d.st = S.d.st.filter((y) => y !== o); mudou('st', {}); if (mestre) { S.d.apagadas = [...S.d.apagadas, o.id].slice(-400); ags().filter(online).forEach((a) => envia(a, { t: 'stfora', id: o.id })); } else propoe({ o: 'stfora', id: o.id }); }

  // ---------- presença: quem está com a conversa aberta ----------
  let naConversa = '';
  function presente(th) { if (!mestre || naConversa === th) return; const sai = naConversa; naConversa = th; for (const [t, on] of [[sai, 0], [th, 1]]) if (t && t !== GRUPO) agsDe(t).filter(alcanca).forEach((a) => envia(a, { t: 'pres', th: t, on })); }
  let ultTela = '', tTela = 0;
  function mostraTela(e) { if (mestre) return; const j = JSON.stringify(e); if (j === ultTela) return; ultTela = j; clearTimeout(tTela); tTela = setTimeout(() => { if (Rede.online(codigo)) envia(null, { t: 'tela', e }); }, 120); }
  const repeteTela = () => { if (ultTela && !mestre) envia(null, { t: 'tela', e: JSON.parse(ultTela) }); };
  // o último sinal de vida de um NPC, para o "visto por último"
  const vistoEm = (th) => linha(th).reduce((t, m) => Math.max(t, ehAg(m.de) ? m.vis.m || 0 : m.de === partes(th)[0] ? m.em : 0), 0);
  function mostraDig(th, de, sim) { const a = S.dig[th] || (S.dig[th] = {}); if (!!a[de] === !!sim) return false; if (sim) a[de] = Date.now(); else delete a[de]; mudou('dig', { th }); if (sim) setTimeout(() => { if (a[de] && Date.now() - a[de] > 11500) mostraDig(th, de, false); }, 12000); return true; }
  function digitar(th, de, sim) { const a = (S.dig[th] || {})[de]; if (sim && a && Date.now() - a > 5000) S.dig[th][de] = Date.now(); else if (!mostraDig(th, de, sim)) return; if (mestre) agsDe(th).filter((x) => x !== de && alcanca(x)).forEach((x) => envia(x, { t: 'dig', th, de, sim: !!sim })); else if (ligado()) envia(null, { t: 'dig', th, sim: !!sim }); }
  const digita = (th, menos) => Object.keys(S.dig[th] || {}).filter((x) => x !== menos);

  // ---------- (mestre) pessoas e aparelhos ----------
  const conhecem = (p) => ags().filter((a) => linha(p + '|' + a).length || linha(GRUPO).some((m) => m.de === p));
  const novoNpc = (x) => { const k = 'n' + novoId(); S.d.p[k] = { tipo: 'npc', nome: x.nome, foto: x.foto || '' }; mudou('gente'); return k; };
  // trocar o nome ou a foto sem aviso na conversa
  const editar = (k, x) => { Object.assign(S.d.p[k], x); conhecem(k).filter(alcanca).forEach((g) => envia(g, { t: 'p', k, p: S.d.p[k], quieto: true })); mudou('gente'); };
  const novoNumero = () => { const k = 'd' + novoId(); S.d.p[k] = { tipo: 'desc', nome: '(11) 95550-' + (1000 + Math.floor(Math.random() * 8999)), foto: '' }; mudou('gente'); return k; };
  function revelar(p, x) { const a = S.d.p[p], antes = a.nome; Object.assign(a, { nome: x.nome, foto: x.foto || '', tipo: 'npc', era: antes }); conhecem(p).filter(alcanca).forEach((g) => envia(g, { t: 'p', k: p, p: a })); mudou('revelou', { p }); Object.keys(S.d.th).filter((k) => partes(k)[0] === p).forEach((k) => mandar(k, p, { tipo: 'sis', txt: `${antes} agora aparece como ${x.nome}` })); }
  function aparelho(ag, x) {
    const a = S.d.ag[ag]; Object.assign(a, x); mudou('ap', { ag, x }); if (mestre && ('perfil' in x || 'recado' in x)) espalhaPerf(); if (!mestre) { propoe({ o: 'ap', x }); return; }
    if (online(ag)) envia(ag, { t: 'ap', x }); if (x.sinal) sincroniza(ag);
  }
  const espalhaPerf = () => { const l = perfis(); ags().filter(online).forEach((a) => envia(a, { t: 'perf', l })); };
  const efeito = (ag) => { if (alcanca(ag)) envia(ag, { t: 'efeito' }); };
  const hora = (v) => { S.d.hora = v; mudou('hora'); ags().filter(online).forEach((a) => envia(a, { t: 'hora', v })); };
  function sincroniza(ag) { if (!online(ag)) return; if (S.d.ag[ag].sinal) solta(ag); envia(ag, fatia(ag)); faltam(ag); }

  // ---------- ligação: a voz é a da chamada da sessão, e só os dois se ouvem ----------
  const segredo = (ag) => { if (!Voz.segredo) return; ags().filter(online).forEach((a) => envia(a, { t: 'segredo', de: ag && a !== ag ? ag : '' })); Voz.segredo(ag ? { so: ag } : null); };
  const naVoz = () => Voz.on && Voz.codigo === codigo, podeLigar = (ag) => naVoz() && (!mestre || (alcanca(ag) && Voz.temEmail(ag)));
  const estadoLig = (ag) => envia(ag, { t: 'lig', l: S.lig && { th: S.lig.th, st: S.lig.st, de: S.lig.de } });
  let tLig = 0;
  function ligar(th, de) {
    if (S.lig) return; if (!mestre) { S.lig = { th, de, st: 'toca', t0: Date.now(), ag: dono }; mudou('lig'); envia(null, { t: 'liga', th }); clearTimeout(tLig); tLig = setTimeout(() => { if (S.lig && S.lig.st === 'toca') desligar(); }, 45000); return; }
    S.lig = { th, de, st: 'toca', t0: Date.now(), ag: partes(th)[1] }; mudou('lig'); if (S.lig.de !== S.lig.ag) estadoLig(S.lig.ag); clearTimeout(tLig); tLig = setTimeout(() => { if (S.lig && S.lig.st === 'toca') desligar(); }, 45000);
  }
  function atender() { if (!S.lig) return; clearTimeout(tLig); if (!mestre) { envia(null, { t: 'atende' }); return; } S.lig.st = 'fala'; S.lig.t0 = Date.now(); estadoLig(S.lig.ag); segredo(S.lig.ag); mudou('lig'); }
  function desligar() {
    const l = S.lig; if (!l) return; clearTimeout(tLig); S.lig = null; if (!mestre) { envia(null, { t: 'desliga' }); mudou('lig'); return; }
    estadoLig(l.ag); if (l.st === 'fala') segredo(null); const s = Math.floor((Date.now() - l.t0) / 1000); mudou('lig'); mandar(l.th, l.de, { tipo: 'lig', txt: l.st === 'fala' ? `Ligação de ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : 'Ligação perdida' });
  }

  // ---------- o que chega ----------
  function opDoJogador(email, op) {
    const th = op.th; if (op.o === 'ap') { const x = limpaAp(op.x, true); if (S.d.ag[email]) { Object.assign(S.d.ag[email], x); mudou('ap', { ag: email, x }); if ('perfil' in x || 'recado' in x) espalhaPerf(); faltam(email); } return; }
    if (redes.op(email, op)) return;
    if (op.o === 'st') { const x = limpaSt({ ...op.s, de: email }); if (x && !S.d.st.some((y) => y.id === x.id)) { x.vis = {}; S.d.st = [...S.d.st, x].slice(-80); mudou('st', { s: x }); espalhaSt(x); faltam(email); } return; }
    if (op.o === 'stviu') { const x = statusDe(email).find((y) => y.id === op.id); if (x && x.de !== email) { x.vis[email] = x.vis[email] || Date.now(); mudou('stviu', { s: x }); if (ehAg(x.de)) envia(x.de, { t: 'stviu', id: x.id, q: email }); } return; }
    if (op.o === 'stfora') { const x = S.d.st.find((y) => y.id === op.id && y.de === email); if (x) tirarSt(x); return; }
    if (typeof th !== 'string' || !(th === GRUPO || (partes(th)[1] === email && S.d.p[partes(th)[0]]))) return;
    if (op.o === 'msg') {
      const m = limpaMsg({ ...op.m, de: email }); if (!m || m.tipo === 'sis' || m.tipo === 'lig' || linha(th).some((y) => y.id === m.id)) return; m.vis = { [email]: m.em }; m.em = Math.min(m.em, Date.now()); delete m.pedeConf; delete m.conf; delete m.sumiu; delete m.reag; delete m.apag;
      const outros = agsDe(th).filter((a) => a !== email), fora = outros.filter((a) => !alcanca(a)); if (fora.length) m.preso = fora; (S.d.th[th] = S.d.th[th] || []).push(m); mostraDig(th, email, false); mudou('msg', { th, m }); outros.filter((a) => !fora.includes(a)).forEach((a) => levaMsg(a, th, m)); faltam(email); return;
    }
    if (op.o === 'leu' && Array.isArray(op.ids)) { const s = new Set(op.ids.slice(0, 2000)); linha(th).forEach((m) => { if (s.has(m.id) && m.de !== email && !m.vis[email]) m.vis[email] = Date.now(); }); mudou('leu', { th }); return; }
    const m = linha(th).find((y) => y.id === op.id); if (!m) return;
    if (op.o === 'reag') { if (op.e && !emoji(op.e)) return; if (op.e ? (m.reag || {})[email] !== op.e : (m.reag || {})[email]) poeReag(m, email, op.e); mudou('reag', { th, m, q: email }); agsDe(th).filter((a) => a !== email && alcanca(a)).forEach((a) => envia(a, { t: 'reag', th, id: m.id, q: email, e: op.e || '' })); return; }
    if (op.o === 'apag') { if (m.de !== email) return; m.apag = 1; mudou('apag', { th, m }); agsDe(th).filter((a) => a !== email && alcanca(a)).forEach((a) => envia(a, { t: 'apag', th, id: m.id })); return; }
    if (op.o === 'sumiu' && m.some) { m.sumiu = { ...m.sumiu, [email]: 1 }; mudou('sumiu', { th, m }); } else if (op.o === 'conf' && m.pedeConf && !m.conf) { m.conf = Date.now(); mudou('conf', { th, m }); }
  }
  const recebePerf = (l) => { if (l && typeof l === 'object') for (const [k, x] of Object.entries(l).slice(0, 30)) if (S.d.ag[k] && k !== dono) { const y = limpaAp(x, true); if ('perfil' in y) S.d.ag[k].perfil = y.perfil; if ('recado' in y) S.d.ag[k].recado = y.recado; } };
  function recebe(d, { email, doMestre }) {
    if (!d || typeof d.t !== 'string') return;
    if (mestre) {
      gente(); if (!email || !S.d.ag[email] || S.d.ag[email].fora) return;
      if (d.t === 'oi') { sincroniza(email); if (naConversa && partes(naConversa)[1] === email && alcanca(email)) envia(email, { t: 'pres', th: naConversa, on: 1 }); if (S.lig && S.lig.st === 'fala' && S.lig.ag !== email) envia(email, { t: 'segredo', de: S.lig.ag }); mudou('linha'); }
      else if (d.t === 'op' && d.op && ID.test(d.n)) { opDoJogador(email, d.op); envia(email, { t: 'ok', n: d.n }); }
      else if (d.t === 'tela') { const e = limpaTela(d.e); if (e) { S.telas[email] = e; mudou('tela', { ag: email }); } }
      else if (d.t === 'dig' && typeof d.th === 'string' && (d.th === GRUPO || partes(d.th)[1] === email)) { mostraDig(d.th, email, !!d.sim); if (d.th === GRUPO) ags().filter((a) => a !== email && alcanca(a)).forEach((a) => envia(a, { t: 'dig', th: GRUPO, de: email, sim: !!d.sim })); }
      else if (d.t === 'quero' && midiasDe(email).has(d.n)) manda(email, d.n);
      else if (d.t === 'liga' && typeof d.th === 'string') { if (S.lig || partes(d.th)[1] !== email || !S.d.p[partes(d.th)[0]]) envia(email, { t: 'lig', l: null }); else ligar(d.th, email); }
      else if (d.t === 'atende' && S.lig && S.lig.ag === email && S.lig.de !== email && S.lig.st === 'toca') atender();
      else if (d.t === 'desliga' && S.lig && S.lig.ag === email) desligar();
      return;
    }
    if (!doMestre) return; gente(); const th = d.th, minha = typeof th === 'string' && conheco(th), pessoas = (q) => { for (const [k, p] of Object.entries(q || {}).slice(0, 300)) { const x = !S.d.ag[k] && k.length < 60 && limpaPessoa(p); if (x) S.d.p[k] = x; } };
    if (d.t === 'tudo') {
      pessoas(d.p); Object.assign(S.d.ag[dono] || (S.d.ag[dono] = { ...APARELHO }), limpaAp(d.ap)); S.d.hora = str(d.hora, 5); const novasM = [], pend = new Set(S.d.fila.filter((x) => x.op.o === 'msg').map((x) => x.op.m.id));
      for (const x of S.d.fila) if (x.op.o === 'ap') Object.assign(S.d.ag[dono], x.op.x);
      for (const [k, l] of Object.entries(d.th || {})) { if (typeof k !== 'string' || !conheco(k) || !Array.isArray(l)) continue; const antes = new Map(linha(k).map((m) => [m.id, m])), veio = l.map(limpaMsg).filter(Boolean), ids = new Set(veio.map((m) => m.id));
        // o que só existe aqui continua; o que eu já li ou confirmei sem conexão também
        for (const m of veio) { const a = antes.get(m.id); if (!a) novasM.push([k, m]); else { m.vis = { ...m.vis, ...a.vis }; if (a.conf) m.conf = a.conf; if (a.sumiu) { m.sumiu = a.sumiu; m.txt = ''; delete m.midia; } } }
        S.d.th[k] = veio.concat(linha(k).filter((m) => !ids.has(m.id))).sort((a, b) => a.em - b.em); }
      if (Array.isArray(d.fora)) { for (const k of Object.keys(S.d.th)) some(k, d.fora); }
      if (Array.isArray(d.st)) { const antes = new Map(S.d.st.map((x) => [x.id, x])), veio = d.st.map(limpaSt).filter(Boolean); for (const x of veio) { const a = antes.get(x.id); if (a) x.vis = { ...x.vis, ...a.vis }; } S.d.st = veio.concat(S.d.st.filter((x) => x.de === dono && !veio.some((y) => y.id === x.id) && S.d.fila.some((f) => f.op.o === 'st' && f.op.s.id === x.id))); } recebePerf(d.perf); redes.tudo(d); repeteTela();
      for (const l of Object.values(S.d.th)) l.forEach((m) => { if (m.de === dono && !pend.has(m.id)) delete m.pend; });
      for (const { op } of S.d.fila) { const m = (op.o === 'reag' || op.o === 'apag') && linha(op.th).find((y) => y.id === op.id); if (!m) continue; if (op.o === 'reag') { if ((m.reag || {})[dono] !== (op.e || undefined)) poeReag(m, dono, op.e); } else { m.apag = 1; m.txt = ''; delete m.midia; } }
      mudou('tudo'); novasM.filter(([, m]) => !m.vis[dono]).slice(-8).forEach(([k, m]) => notifica(k, m)); S.d.fila.forEach((x) => { x.foi = 0; }); escoa(); faltam(null);
    } else if (d.t === 'msg' && minha) { pessoas(d.p); const m = limpaMsg(d.m); if (!m || linha(th).some((x) => x.id === m.id)) return; (S.d.th[th] = S.d.th[th] || []).push(m); mostraDig(th, m.de, false); mudou('msg', { th, m }); notifica(th, m); faltam(null); }
    else if (d.t === 'ok') { const x = S.d.fila.find((y) => y.n === d.n); if (!x) return; S.d.fila = S.d.fila.filter((y) => y !== x); if (x.op.o === 'msg') { const m = linha(x.op.th).find((y) => y.id === x.op.m.id); if (m) { delete m.pend; mudou('msg', { th: x.op.th, m, velha: true }); } } else mudou('fila'); }
    else if (d.t === 'reag' && minha && typeof d.q === 'string') { const m = linha(th).find((y) => y.id === d.id); if (!m || (d.e && !emoji(d.e))) return; if ((m.reag || {})[d.q] !== d.e) poeReag(m, d.q.slice(0, 120), d.e); mudou('reag', { th, m, q: d.q }); if (d.e && m.de === dono && S.vendo !== th) { const n = { id: novoId(), m: m.id, em: Date.now(), th, de: d.q, tit: quem(d.q).nome, txt: `Reagiu com ${d.e} a: ${resumo(m)}` }; S.d.notif.unshift(n); mudou('notif', { n }); } }
    else if (d.t === 'apag' && minha) { const m = linha(th).find((y) => y.id === d.id); if (m) { m.apag = 1; m.txt = ''; delete m.midia; delete m.reag; limpaNotif((n) => n.m === d.id); mudou('apag', { th, m }); } }
    else if (redes.recebe(d)) { /* tratado lá */ }
    else if (d.t === 'pres' && minha) { S.pres[th] = !!d.on; mudou('pres', { th }); }
    else if (d.t === 'perf') { recebePerf(d.l); faltam(null); mudou('gente'); }
    else if (d.t === 'st') { const x = limpaSt(d.s); if (x && !S.d.st.some((y) => y.id === x.id)) { pessoas(d.p); S.d.st = [...S.d.st, x].slice(-80); mudou('st', { s: x }); faltam(null); } }
    else if (d.t === 'stviu' && typeof d.q === 'string') { const x = S.d.st.find((y) => y.id === d.id && y.de === dono); if (x) { x.vis[d.q.slice(0, 120)] = Date.now(); mudou('stviu', { s: x }); } }
    else if (d.t === 'stfora') { S.d.st = S.d.st.filter((y) => y.id !== d.id); mudou('st', {}); }
    else if (d.t === 'apaga' && minha) { if (some(th, [d.id])) { limpaNotif((n) => n.m === d.id); mudou('apagou', { th }); } }
    else if (d.t === 'leu' && minha && Array.isArray(d.ids)) { const s = new Set(d.ids); linha(th).forEach((m) => { if (s.has(m.id)) m.vis.m = m.vis.m || Date.now(); }); mudou('leu', { th }); }
    else if (d.t === 'dig' && minha && typeof d.de === 'string') mostraDig(th, d.de.slice(0, 120), !!d.sim);
    else if (d.t === 'p' && typeof d.k === 'string' && limpaPessoa(d.p)) { pessoas({ [d.k]: d.p }); S.d.notif.forEach((n) => { if (n.de === d.k && partes(n.th)[0] === d.k) n.tit = S.d.p[d.k].nome; }); mudou(d.quieto ? 'gente' : 'revelou', { p: d.k }); faltam(null); }
    else if (d.t === 'ap') { const x = limpaAp(d.x); Object.assign(S.d.ag[dono], x); mudou('ap', { ag: dono, x }); escoa(); }
    else if (d.t === 'hora') { S.d.hora = str(d.v, 5); mudou('hora'); } else if (d.t === 'efeito') mudou('efeito', { ag: dono });
    else if (d.t === 'quero') { if (midiasDe(dono).has(d.n)) manda(null, d.n); } else if (d.t === 'chegaMidia') { pedidas.clear(); faltam(null); }
    else if (d.t === 'segredo') { if (Voz.segredo) Voz.segredo(typeof d.de === 'string' && d.de ? { mudos: d.de } : null); }
    else if (d.t === 'lig') { clearTimeout(tLig); const l = d.l; S.lig = l && typeof l.th === 'string' && partes(l.th)[1] === dono ? { th: l.th, st: l.st === 'fala' ? 'fala' : 'toca', de: str(l.de, 120), t0: Date.now(), ag: dono } : null; mudou('lig'); }
  }
  function saiu(email) { if (mestre) { if (S.lig && S.lig.ag === email) desligar(); delete S.telas[email]; mudou('tela', { ag: email }); for (const k of Object.keys(S.dig)) mostraDig(k, email, false); mudou('linha'); } else { if (S.lig) { S.lig = null; mudou('lig'); } if (Voz.segredo) Voz.segredo(null); for (const x of Object.values(S.dig)) for (const k of Object.keys(x)) delete x[k]; mudou('dig', {}); S.pres = {}; mudou('linha'); } }

  // ---------- horas ----------
  const hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }, agora = () => S.d.hora || hm(Date.now());
  const quando = (t) => { const d = new Date(t), h = new Date(), dd = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return dd === 0 ? hm(t) : dd === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  const faz = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? 'agora' : s < 3600 ? Math.floor(s / 60) + ' min' : s < 86400 ? Math.floor(s / 3600) + ' h' : Math.floor(s / 86400) + ' d'; };
  const naoLidas = () => (mestre ? Object.keys(S.d.th).filter((t) => t !== GRUPO).reduce((n, t) => n + novasMestre(t), 0) : doZap(dono).reduce((n, t) => n + novas(t, dono), 0));

  // a conversa que faz sentido abrir: a única com novidade ou, se nada chegou, a última usada
  const melhor = () => { const l = mestre ? Object.keys(S.d.th).filter((t) => novasMestre(t)) : doZap(dono).filter((t) => novas(t, dono)); return l.length === 1 ? l[0] : l.length || !mestre ? null : S.d.th[S.d.ultima] ? S.d.ultima : null; };

  const N = { ...redes.api, uso, guarda, codigo, chave, viram, OPC, reagir, apagarMinha, statusDe, postar, viuSt, tirarSt, presente, mostraTela, vistoEm, rascunho, apagar, editar, melhor, mestre, S, GRUPO, SONS, id: novoId, escuta, mudou, gente, ags, ehAg, quem, partes, agsDe, nomeTh, primeiro, chegaram, noMestre, doZap, novas, novasMestre, naoLidas, tipoDe, capaDe, tem, resumo, subir, mandar, ler, sumir, confirmar, digitar, digita, limpaNotif, novoNpc, novoNumero, revelar, aparelho, efeito, mudaHora: hora, online, alcanca, ligar, atender, desligar, podeLigar, ligado, hora: hm, agora, quando, faz, recebe, arquivo, saiu, escoa, gravarJa: () => tG && gravar() };
  return N;
}

// ---------- quais campanhas estão carregadas ----------
let avisar = () => {}; const nucleos = new Map(), prontos = new Map();
const pega = (codigo) => { const k = eu() + '|' + codigo; if (!nucleos.has(k)) { const p = criar(codigo, !!Rede.campanha(codigo)).then((n) => { prontos.set(k, n); avisar(); return n; }); nucleos.set(k, p); p.catch((e) => { console.error(e); nucleos.delete(k); }); } return nucleos.get(k); };
const pronto = (codigo) => prontos.get(eu() + '|' + codigo) || null;
function aoMudar(n, e) {
  if (['msg', 'leu', 'notif', 'tudo', 'gente', 'apagou', 'st', 'stviu'].includes(e.t)) avisar();
  if (e.t === 'lig') pilula(n);
  if (!n.mestre) {
    if (e.t === 'notif' && e.n && !(quadro && atual === n)) espiar(n);
    if (e.t === 'lig' && n.S.lig && n.S.lig.st === 'toca' && n.S.lig.de !== n.S.eu && !(aberto && atual === n)) mostrar(n);
  } else if (!(quadro && atual === n)) {
    if (e.t === 'msg' && !e.velha && n.ehAg(e.m.de) && e.th !== GRUPO && e.m.tipo !== 'lig') recado(`${n.primeiro(n.quem(e.m.de).nome)} respondeu a ${n.nomeTh(e.th)}: ${n.resumo(e.m)}`, () => mostrar(n, e.th), { n, th: e.th });
    if (e.t === 'conf') recado(`${n.primeiro(n.quem(n.partes(e.th)[1]).nome)} confirmou a ordem`, () => mostrar(n, e.th));
    if (e.t === 'lig' && n.S.lig && n.S.lig.st === 'toca' && n.ehAg(n.S.lig.de)) recado(`${n.primeiro(n.quem(n.S.lig.de).nome)} está ligando para ${n.nomeTh(n.S.lig.th)}`, () => mostrar(n, n.S.lig ? n.S.lig.th : e.th));
  }
}
// aviso no alto da tela do mestre. Numa resposta de jogador, dá para responder ali mesmo, sem abrir o tablet
function recado(t, f, resp) {
  let cx = document.getElementById('celular-recados'); if (!cx) { cx = document.createElement('div'); cx.id = 'celular-recados'; cx.setAttribute('role', 'status'); cx.style.cssText = 'position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:88;display:grid;gap:8px;width:min(460px,calc(100% - 24px));font:500 15px/1.4 system-ui,sans-serif'; document.body.appendChild(cx); }
  const k = resp ? resp.th : 'aviso', velho = [...cx.children].find((x) => x.dataset.th === k), texto = t.length > 160 ? t.slice(0, 158) + '…' : t; if (velho) { velho.renova(texto); return; }
  while (cx.children.length > 2) { const x = [...cx.children].find((y) => !y.contains(document.activeElement)); if (!x) break; x.remove(); }
  const c = document.createElement('div'), b = document.createElement('button'); let tm = 0; c.dataset.th = k; c.style.cssText = 'display:grid;gap:10px;padding:12px 14px;border-radius:20px;background:#1b1b1c;color:#ededed;box-shadow:0 0 0 1px #3a3a3a,0 14px 44px rgba(0,0,0,.65)';
  b.type = 'button'; b.textContent = texto; b.title = 'Abrir a conversa'; b.style.cssText = 'border:0;padding:2px 4px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer;overflow-wrap:anywhere'; b.onclick = () => { c.remove(); f(); }; c.append(b);
  const conta = () => { clearTimeout(tm); tm = setTimeout(() => { if (c.matches(':hover') || (c.contains(document.activeElement) && c.querySelector('input') && c.querySelector('input').value)) conta(); else c.remove(); }, 12000); }; c.renova = (x) => { b.textContent = x; conta(); };
  if (resp) {
    const { n, th } = resp, de = n.partes(th)[0], fr = document.createElement('form'), i = document.createElement('input'), e = document.createElement('button'); fr.style.cssText = 'display:flex;gap:8px';
    i.maxLength = 1500; i.placeholder = 'Responder como ' + n.primeiro(n.nomeTh(th)); i.setAttribute('aria-label', i.placeholder); i.autocomplete = 'off'; i.style.cssText = 'flex:1;min-width:0;height:44px;padding:0 16px;border:1px solid #3a3a3a;border-radius:22px;background:#101010;color:inherit;font:inherit;font-size:16px'; let td = 0;
    i.oninput = () => { n.digitar(th, de, !!i.value.trim()); clearTimeout(td); td = setTimeout(() => n.digitar(th, de, false), 3500); }; i.onkeydown = (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') { n.digitar(th, de, false); c.remove(); } };
    e.type = 'submit'; e.textContent = 'Enviar'; e.style.cssText = 'height:44px;padding:0 18px;border:0;border-radius:22px;background:#ededed;color:#0a0a0a;font:inherit;font-weight:600;cursor:pointer'; fr.onsubmit = (ev) => { ev.preventDefault(); const v = i.value.trim(); if (!v) return; clearTimeout(td); n.mandar(th, de, { txt: v }); c.remove(); }; fr.append(i, e); c.append(fr);
  }
  cx.append(c); if (c.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) c.animate([{ transform: 'translateY(-24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1)' }); conta();
}

// ligação em andamento com o aparelho fechado: um botão fica na tela para voltar a ela
function pilula(n) {
  const l = n.S.lig, x = document.getElementById('celular-lig'); if (x) x.remove(); if (!l || (aberto && atual === n)) return;
  const b = document.createElement('button'), com = n.quem(n.mestre ? l.ag : n.partes(l.th)[0]).nome; b.id = 'celular-lig'; b.type = 'button'; b.textContent = (l.st === 'fala' ? 'Em ligação com ' : 'Ligação de ') + com + '. Voltar'; if (l.de === n.S.eu || (n.mestre && !n.ehAg(l.de))) b.textContent = l.st === 'fala' ? b.textContent : 'Chamando ' + com + '. Voltar';
  b.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);max-width:calc(100% - 32px);z-index:80;min-height:44px;padding:8px 20px;border:0;border-radius:22px;background:#2FB870;color:#04150C;font:600 15px/1.3 system-ui,sans-serif;cursor:pointer;box-shadow:0 10px 40px rgba(0,0,0,.6)'; b.onclick = () => mostrar(n, l.th); document.body.appendChild(b);
}

// ---------- o quadro ----------
let quadro = null, atual = null, aberto = false, tEspia = 0, seguro = false; const ALTO_ESPIA = 236;
const larga = () => { const p = C.ponte; if (!p) return; if (p.gravando) p.gravando.cancela(); if (p.larga) p.larga(); };
function por(n, arg) {
  larga(); seguro = false; if (quadro) quadro.remove(); atual = n; const q = quadro = document.createElement('iframe'); q.id = 'celular-quadro'; q.title = n.mestre ? 'Tablet do mestre' : 'Celular'; q.allow = 'autoplay';
  C.ponte = { n, arg, abrir: (th) => { if (atual === n) mostrar(n, th); }, fechar, aberto: () => aberto, altura: () => innerHeight, saida: () => Voz.saidaSom, gravar: () => Voz.gravar(), segura: (sim) => { clearTimeout(tEspia); seguro = sim; if (!sim && !aberto) tEspia = setTimeout(fechar, 3500); }, tecla: (t) => window.dispatchEvent(new KeyboardEvent(t, { key: 'v' })) };
  const S = 'position:fixed;border:0;background:transparent;color-scheme:normal;'; q.style.cssText = n.mestre ? S + 'inset:0;width:100%;height:100%;z-index:85;opacity:0;transition:opacity .28s ease' : S + `right:0;bottom:0;width:min(500px,100vw);height:${ALTO_ESPIA}px;z-index:86;transform:translateY(105%);transition:transform .55s cubic-bezier(.2,.95,.25,1),height .55s cubic-bezier(.2,.95,.25,1)`;
  if (n.mestre) { poe(q); C.ponte.mudaLado = () => { try { localStorage.setItem(lugarDo(), C.ponte.lado ? 'cheio' : 'lado'); } catch (e) {} poe(q); return C.ponte.lado; }; }
  q.src = new URL('../celular/index.html', import.meta.url).href; document.body.appendChild(q);
  C.ponte.pronto = () => { if (quadro !== q) return; if (n.mestre) q.style.opacity = 1; else q.style.transform = 'none'; };
}
function mostrar(n, arg) { clearTimeout(tEspia); const r = document.getElementById('celular-recados'); if (r) r.remove(); if (!quadro || atual !== n || saindo) por(n, arg); saindo = false; aberto = true; if (!n.mestre) quadro.style.height = '100%'; C.ponte.arg = arg; if (C.ponte.aoAbrir) C.ponte.aoAbrir(arg); pilula(n); try { quadro.contentWindow.focus(); } catch (e) {} avisar(); }
function espiar(n) { if (quadro && atual !== n && aberto) return; if (!quadro || atual !== n || saindo) por(n); saindo = false; if (aberto) return; clearTimeout(tEspia); if (!seguro) tEspia = setTimeout(fechar, 9000); }
let saindo = false;
function fechar() {
  if (!quadro) return; const q = quadro; clearTimeout(tEspia); larga(); aberto = false; saindo = true; const n = atual; if (n && n.mestre) n.presente(''); if (n && !n.mestre) n.mostraTela({ ab: false }); if (atual) { atual.S.vendo = null; if (atual.mestre) for (const [th, x] of Object.entries(atual.S.dig)) for (const k of Object.keys(x)) if (!atual.ehAg(k)) atual.digitar(th, k, false); } q.style.pointerEvents = 'none'; if (atual.mestre) q.style.opacity = 0; else q.style.transform = 'translateY(105%)'; window.focus(); if (n) pilula(n); avisar();
  setTimeout(() => { if (quadro === q && saindo) { quadro = null; atual = null; C.ponte = null; saindo = false; } if (quadro !== q) q.remove(); }, 600);
}

const C = {
  ponte: null,
  attach(f) { avisar = f; },
  // (mestre) abre o tablet; (jogador) abre o celular
  async abrir(codigo) { if (!codigo) return; if (aberto && atual && atual.codigo === codigo) { fechar(); return; } const n = await pega(codigo); n.gente(); mostrar(n, n.melhor()); },
  // quantas mensagens novas, para o número no botão
  quantas(codigo) { if (!codigo || !eu()) return 0; const n = pronto(codigo); if (!n) { pega(codigo); return 0; } return n.naoLidas(); },
  temGente(codigo) { const c = Rede.campanha(codigo); return !!(c && (c.membros || []).some((m) => m.email && m.email !== eu())); },
  // ---------- chamados pela rede ----------
  conectou(codigo) { const m = eu(); setTimeout(() => { if (eu() === m && Rede.online(codigo)) pega(codigo).then(() => Rede.celular(codigo, null, { t: 'oi' })); }, 900); },
  campanhaMudou(codigo) { if (!eu()) return; const n = pronto(codigo); if (!n) return; const antes = n.ags().length; n.gente(); if (n.ags().length !== antes) n.mudou('gente'); },
  chegou(codigo, d, de, meta) { const m = eu(); pega(codigo).then((n) => { if (eu() !== m) return; if (meta) n.arquivo(de.email, d, meta); else n.recebe(d, de); }).catch((e) => console.error(e)); },
  saiu(codigo, email) { const n = pronto(codigo); if (n) n.saiu(email); },
  fechar,
};
// o tablet abre ao lado do mapa durante a sessão e em tela cheia fora dela. Vale o último tamanho que o mestre escolheu em cada caso
const lugarDo = () => 'qsmp.tablet.' + (Voz.on ? 'sessao' : 'fora');
function aoLado() { try { const v = localStorage.getItem(lugarDo()); if (v) return v === 'lado'; } catch (e) {} return Voz.on; }
function poe(q) { const l = C.ponte.lado = aoLado() && innerWidth > 700; q.style.width = l ? 'min(456px,100vw)' : '100%'; q.style.left = l ? 'auto' : '0'; }

setInterval(() => { for (const n of prontos.values()) if (n.mestre && n.S.lig && !(Voz.on && Voz.codigo === n.codigo)) n.desligar(); else if (!n.mestre && n.S.d.fila.length && n.chave.startsWith(eu() + '|')) n.escoa(); }, 4000);
window.addEventListener('pagehide', () => { for (const n of prontos.values()) n.gravarJa(); });
window.QSMP_CELULAR = C;
