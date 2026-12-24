// Celular dos jogadores e tablet do mestre. Cada jogador tem um celular por campanha, guardado para sempre nos dois PCs:
// no do mestre, que tem tudo, e no do jogador, que só recebe o que é dele. Aqui ficam os dados, a rede e a hora de mostrar o quadro.
// As telas ficam na pasta celular/ e rodam num quadro por cima do site.
import { Rede } from './rede.js';
import { Voz } from './voz.js';

const BANCO = 'qsmp-celular', VERSAO = 1, GRUPO = 'grupo|todos', LIMITE = 25e6;
const eu = () => (Rede.eu ? Rede.eu() : '');
const pede = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let banco = null;
const abrirBanco = () => banco || (banco = (async () => { const r = indexedDB.open(BANCO, 1); r.onupgradeneeded = () => ['estado', 'midias'].forEach((n) => r.result.createObjectStore(n)); return pede(r); })().catch((e) => { banco = null; throw e; }));
const loja = async (n, modo) => (await abrirBanco()).transaction(n, modo || 'readonly').objectStore(n);
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const FOTO = /^data:image\/[\w.+-]+;base64,[A-Za-z0-9+/=]+$/, ID = /^[a-z0-9]{4,40}$/, UP = /^up:[a-z0-9]{4,40}$/, SONS = ['sussurro-1', 'respiracao', 'coracao', 'chiado-1', 'chuva'];
const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : ''), num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

// ---------- o que chega pela internet só entra se tiver cara de mensagem ----------
function limpaMsg(m) {
  if (!m || !ID.test(m.id) || typeof m.de !== 'string' || !['txt', 'img', 'audio', 'local', 'lig', 'sis'].includes(m.tipo)) return null;
  const o = { id: m.id, de: str(m.de, 120), tipo: m.tipo, txt: str(m.txt, 1500), em: num(m.em, Date.now()), vis: {} };
  for (const [k, v] of Object.entries(m.vis || {}).slice(0, 20)) o.vis[k] = num(v, 1);
  if (UP.test(m.midia)) o.midia = m.midia; if (SONS.includes(m.som)) o.som = m.som; if (m.seg) o.seg = Math.max(1, Math.min(600, Math.round(num(m.seg, 9))));
  if (m.lugar) o.lugar = str(m.lugar, 90); if (m.some) o.some = true; if (m.pedeConf) o.pedeConf = true; if (m.conf) o.conf = num(m.conf, 1);
  if (m.sumiu && typeof m.sumiu === 'object') { o.sumiu = {}; for (const k of Object.keys(m.sumiu).slice(0, 20)) o.sumiu[k] = 1; }
  return o;
}
const limpaPessoa = (p) => (p && typeof p === 'object' ? { nome: str(p.nome, 40) || '?', tipo: ['npc', 'desc', 'ordem'].includes(p.tipo) ? p.tipo : 'npc', foto: UP.test(p.foto) ? p.foto : '', ...(p.era && { era: str(p.era, 40) }) } : null);
const APARELHO = { bat: 78, sinal: 1, trinca: 0, som: 1, capa: '#1c1c1e', fundo: 'cor:noite' };
function limpaAp(x, soDono) {
  const o = {}; if (!x || typeof x !== 'object') return o;
  if (/^#[0-9a-f]{6}$/i.test(x.capa)) o.capa = x.capa; if (typeof x.fundo === 'string' && (UP.test(x.fundo) || /^cor:[a-z]{2,10}$/.test(x.fundo))) o.fundo = x.fundo; if ('som' in x) o.som = x.som ? 1 : 0;
  if (!soDono) { if ('bat' in x) o.bat = Math.max(0, Math.min(100, Math.round(num(x.bat, 78)))); if ('sinal' in x) o.sinal = x.sinal ? 1 : 0; if ('trinca' in x) o.trinca = x.trinca ? 1 : 0; }
  return o;
}

// ---------- um núcleo por campanha ----------
async function criar(codigo, mestre) {
  const dono = eu(), chave = dono + '|' + codigo, midias = new Map(), pedidas = new Map(), ouve = new Set();
  const S = { d: null, eu: mestre ? 'm' : dono, mestre, dig: {}, lig: null, vendo: null };
  try {
    S.d = await pede((await loja('estado')).get(chave)) || null;
    const faixa = IDBKeyRange.bound(chave + '|', chave + '|\uffff'), m = await loja('midias'), [ks, vs] = await Promise.all([pede(m.getAllKeys(faixa)), pede(m.getAll(faixa))]);
    ks.forEach((k, i) => midias.set(k.slice(chave.length + 1), { tipo: vs[i].tipo, b: vs[i].b, url: URL.createObjectURL(vs[i].b) }));
  } catch (e) { console.error(e); }
  if (!S.d || S.d.v !== VERSAO) S.d = { v: VERSAO, ag: {}, p: { ordem: { nome: 'Ordem', tipo: 'ordem', foto: '' } }, th: {}, prontas: [], notif: [], hora: '', fila: [] };

  S.d.apagadas = S.d.apagadas || []; S.d.como = S.d.como || {}; const rascunho = {};
  // número criado e nunca usado não fica na lista
  if (mestre) for (const [k, p] of Object.entries(S.d.p)) if (p.tipo === 'desc' && !S.d.prontas.some((x) => x.de === k) && !Object.entries(S.d.th).some(([t, l]) => t.startsWith(k + '|') || l.some((m) => m.de === k))) delete S.d.p[k];

  // ---------- quem está na campanha ----------
  const camp = () => (mestre ? Rede.campanha(codigo) : Rede.campanhaDeOutro(codigo));
  function gente() {
    const c = camp(), l = ((c && c.membros) || []).filter((m) => m.email && !(mestre && m.email === dono)), estao = new Set(); if (!c) return;
    for (const m of l) { estao.add(m.email); const a = S.d.ag[m.email] = S.d.ag[m.email] || { ...APARELHO }; a.nome = str((m.charId != null && m.nome) || m.jogador || m.nome, 60) || 'Jogador'; a.foto = FOTO.test(m.foto || '') ? m.foto : ''; delete a.fora; }
    for (const [k, a] of Object.entries(S.d.ag)) if (!estao.has(k)) a.fora = 1;
  }
  gente();
  const ags = () => Object.keys(S.d.ag).filter((k) => !S.d.ag[k].fora);
  const ehAg = (x) => !!S.d.ag[x], quem = (x) => S.d.ag[x] || S.d.p[x] || { nome: '?' };
  const partes = (th) => { const i = th.indexOf('|'); return [th.slice(0, i), th.slice(i + 1)]; }, agsDe = (th) => (th === GRUPO ? ags() : [partes(th)[1]]);
  const nomeTh = (th) => (th === GRUPO ? 'Equipe' : quem(partes(th)[0]).nome), primeiro = (n) => (/^[(+]/.test(n) || /^(o|a|os|as|tia|tio|dona|seu|padre|madre|irmã|irmão|frei|dr\.?|dra\.?|doutora?|delegad[oa]|agente|capitão|sargento|senhora?|sra?\.?|vov[óô]) /i.test(n) ? n : n.split(' ')[0]);
  const linha = (th) => S.d.th[th] || [], conheco = (th) => mestre || th === GRUPO || partes(th)[1] === dono;
  const chegaram = (th, ag) => linha(th).filter((m) => !(m.preso && m.preso.includes(ag))), noMestre = linha;
  const ult = (th) => { const l = linha(th); return l.length ? l[l.length - 1].em : 0; };
  const doZap = (ag) => Object.keys(S.d.th).filter((k) => agsDe(k).includes(ag) && chegaram(k, ag).length).concat(S.d.th[GRUPO] || ags().length < 2 ? [] : [GRUPO]).sort((a, b) => ult(b) - ult(a));
  const novas = (th, ag) => chegaram(th, ag).filter((m) => m.de !== ag && m.tipo !== 'sis' && m.tipo !== 'lig' && !m.vis[ag]).length;
  const novasMestre = (th) => linha(th).filter((m) => ehAg(m.de) && m.tipo !== 'lig' && !m.vis.m).length;
  const tipoDe = (m) => (midias.get(m) || {}).tipo || 'image', capaDe = (m) => (FOTO.test(m || '') ? m : (midias.get(m) || {}).url || ''), tem = (m) => !m || FOTO.test(m) || midias.has(m);
  const resumo = (m) => (!m ? '' : m.tipo === 'txt' ? m.txt : m.tipo === 'img' ? (tipoDe(m.midia) === 'video' ? 'Vídeo' : 'Foto') + (m.txt ? ': ' + m.txt : '') : m.tipo === 'audio' ? 'Mensagem de voz' : m.tipo === 'local' ? 'Localização: ' + m.txt : m.txt);

  // ---------- avisar as telas e guardar ----------
  let tG = 0;
  const gravar = async () => { clearTimeout(tG); tG = 0; try { await pede((await loja('estado', 'readwrite')).put(S.d, chave)); } catch (e) { console.error(e); if (window.QSMP_ESPACO) window.QSMP_ESPACO.cheio(); } };
  const mudou = (t, x) => { const e = { t, ...x }; for (const f of [...ouve]) { try { f(e); } catch (er) { console.error(er); } } if (!['dig', 'efeito'].includes(t)) { clearTimeout(tG); tG = setTimeout(gravar, 250); } aoMudar(N, e); };
  const escuta = (f) => { ouve.add(f); return () => ouve.delete(f); };

  // ---------- mídias ----------
  async function por(n, tipo, b) { midias.set(n, { tipo, b, url: URL.createObjectURL(b) }); try { await pede((await loja('midias', 'readwrite')).put({ tipo, b }, chave + '|' + n)); } catch (e) { console.error(e); if (window.QSMP_ESPACO) window.QSMP_ESPACO.cheio(); } }
  async function subir(arq) {
    const tipo = (arq.type || '').split('/')[0]; let b = arq; if (!['image', 'video', 'audio'].includes(tipo)) throw new Error('Use uma foto, um vídeo ou um áudio.');
    if (tipo === 'image') { let i; try { i = await createImageBitmap(arq); } catch (e) { throw new Error('Não consegui abrir essa foto. Tente outra.'); } const k = Math.min(1, 1280 / Math.max(i.width, i.height)), c = document.createElement('canvas'); c.width = Math.max(1, i.width * k); c.height = Math.max(1, i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); b = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .85)); }
    if (b.size > LIMITE) throw new Error('Esse arquivo passa de 25 MB. Use um menor.');
    const n = 'up:' + novoId(); await por(n, tipo, b); return n;
  }
  // o que esta pessoa pode receber: só mídias das conversas dela
  const midiasDe = (ag) => { const s = new Set(); const a = S.d.ag[ag]; if (a) s.add(a.fundo); for (const th of Object.keys(S.d.th)) if (agsDe(th).includes(ag)) for (const m of chegaram(th, ag)) { if (!(m.sumiu && m.sumiu[ag])) s.add(m.midia); const p = S.d.p[m.de]; if (p) s.add(p.foto); const q = S.d.p[partes(th)[0]]; if (q) s.add(q.foto); } return s; };
  // pede o que falta a quem mandou. Se a resposta não vier, pede de novo mais tarde
  function faltam(email) {
    const quero = new Set(); if (mestre) { for (const [th, l] of Object.entries(S.d.th)) if (agsDe(th).includes(email)) l.forEach((m) => m.de === email && quero.add(m.midia)); quero.add((S.d.ag[email] || {}).fundo); } else midiasDe(dono).forEach((m) => quero.add(m));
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
  const paraLa = (m, ag) => { const { preso, pend, ...x } = m; if (x.sumiu && x.sumiu[ag]) { x.txt = ''; delete x.midia; delete x.lugar; } return x; };
  // (jogador) toda mudança minha entra na fila, e só sai dela quando o mestre confirma
  function propoe(op) { S.d.fila.push({ n: novoId(), op }); escoa(); }
  function escoa() { if (!mestre && ligado()) S.d.fila.forEach((x) => { if (Date.now() - (x.foi || 0) > 6000) { x.foi = Date.now(); envia(null, { t: 'op', n: x.n, op: x.op }); } }); }
  // (mestre) o que é desta pessoa
  function fatia(ag) {
    const th = {}, p = {}; for (const [k, l] of Object.entries(S.d.th)) if (agsDe(k).includes(ag)) { const v = chegaram(k, ag).slice(-600); if (!v.length) continue; th[k] = v.map((m) => paraLa(m, ag)); if (k !== GRUPO) p[partes(k)[0]] = S.d.p[partes(k)[0]]; v.forEach((m) => { if (S.d.p[m.de]) p[m.de] = S.d.p[m.de]; }); }
    const { nome, foto, fora, ...a } = S.d.ag[ag] || APARELHO; return { t: 'tudo', th, p, ap: a, hora: S.d.hora, fora: S.d.apagadas };
  }
  function solta(ag) { let n = 0; for (const [th, l] of Object.entries(S.d.th)) for (const m of l) if ((m.preso || []).includes(ag)) { m.preso = m.preso.filter((x) => x !== ag); if (!m.preso.length) delete m.preso; n++; mudou('msg', { th, m, velha: true }); } return n; }
  const levaMsg = (ag, th, m) => { const q = {}; for (const k of [partes(th)[0], m.de]) if (S.d.p[k]) q[k] = S.d.p[k]; envia(ag, { t: 'msg', th, m: paraLa(m, ag), p: q }); };

  // ---------- mensagens ----------
  function notifica(th, m) {
    if (m.de === dono || m.vis[dono] || m.tipo === 'sis' || m.tipo === 'lig') return; if (S.vendo === th) { ler(th, dono); return; }
    const p = quem(m.de), n = { id: novoId(), m: m.id, em: Date.now(), th, de: m.de, tit: th === GRUPO ? primeiro(p.nome) + ' em Equipe' : p.nome, txt: m.some ? 'Mensagem que some ao ler' : p.tipo === 'ordem' && th !== GRUPO ? 'Nova ordem para você' : resumo(m) }; S.d.notif.unshift(n); S.d.notif.length = Math.min(12, S.d.notif.length); mudou('notif', { n });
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
    const a = S.d.ag[ag]; Object.assign(a, x); mudou('ap', { ag, x }); if (!mestre) { propoe({ o: 'ap', x }); return; }
    if (online(ag)) envia(ag, { t: 'ap', x }); if (x.sinal) sincroniza(ag);
  }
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
    const th = op.th; if (op.o === 'ap') { const x = limpaAp(op.x, true); if (S.d.ag[email]) { Object.assign(S.d.ag[email], x); mudou('ap', { ag: email, x }); faltam(email); } return; }
    if (typeof th !== 'string' || !(th === GRUPO || (partes(th)[1] === email && S.d.p[partes(th)[0]]))) return;
    if (op.o === 'msg') {
      const m = limpaMsg({ ...op.m, de: email }); if (!m || m.tipo === 'sis' || m.tipo === 'lig' || linha(th).some((y) => y.id === m.id)) return; m.vis = { [email]: m.em }; m.em = Math.min(m.em, Date.now()); delete m.pedeConf; delete m.conf; delete m.sumiu;
      const outros = agsDe(th).filter((a) => a !== email), fora = outros.filter((a) => !alcanca(a)); if (fora.length) m.preso = fora; (S.d.th[th] = S.d.th[th] || []).push(m); mostraDig(th, email, false); mudou('msg', { th, m }); outros.filter((a) => !fora.includes(a)).forEach((a) => levaMsg(a, th, m)); faltam(email); return;
    }
    if (op.o === 'leu' && Array.isArray(op.ids)) { const s = new Set(op.ids.slice(0, 2000)); linha(th).forEach((m) => { if (s.has(m.id) && m.de !== email && !m.vis[email]) m.vis[email] = Date.now(); }); mudou('leu', { th }); return; }
    const m = linha(th).find((y) => y.id === op.id); if (!m) return;
    if (op.o === 'sumiu' && m.some) { m.sumiu = { ...m.sumiu, [email]: 1 }; mudou('sumiu', { th, m }); } else if (op.o === 'conf' && m.pedeConf && !m.conf) { m.conf = Date.now(); mudou('conf', { th, m }); }
  }
  function recebe(d, { email, doMestre }) {
    if (!d || typeof d.t !== 'string') return;
    if (mestre) {
      gente(); if (!email || !S.d.ag[email] || S.d.ag[email].fora) return;
      if (d.t === 'oi') { sincroniza(email); if (S.lig && S.lig.st === 'fala' && S.lig.ag !== email) envia(email, { t: 'segredo', de: S.lig.ag }); mudou('linha'); }
      else if (d.t === 'op' && d.op && ID.test(d.n)) { opDoJogador(email, d.op); envia(email, { t: 'ok', n: d.n }); }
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
      for (const l of Object.values(S.d.th)) l.forEach((m) => { if (m.de === dono && !pend.has(m.id)) delete m.pend; });
      mudou('tudo'); novasM.filter(([, m]) => !m.vis[dono]).slice(-8).forEach(([k, m]) => notifica(k, m)); S.d.fila.forEach((x) => { x.foi = 0; }); escoa(); faltam(null);
    } else if (d.t === 'msg' && minha) { pessoas(d.p); const m = limpaMsg(d.m); if (!m || linha(th).some((x) => x.id === m.id)) return; (S.d.th[th] = S.d.th[th] || []).push(m); mostraDig(th, m.de, false); mudou('msg', { th, m }); notifica(th, m); faltam(null); }
    else if (d.t === 'ok') { const x = S.d.fila.find((y) => y.n === d.n); if (!x) return; S.d.fila = S.d.fila.filter((y) => y !== x); if (x.op.o === 'msg') { const m = linha(x.op.th).find((y) => y.id === x.op.m.id); if (m) { delete m.pend; mudou('msg', { th: x.op.th, m, velha: true }); } } else mudou('fila'); }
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
  function saiu(email) { if (mestre) { if (S.lig && S.lig.ag === email) desligar(); for (const k of Object.keys(S.dig)) mostraDig(k, email, false); mudou('linha'); } else { if (S.lig) { S.lig = null; mudou('lig'); } if (Voz.segredo) Voz.segredo(null); for (const x of Object.values(S.dig)) for (const k of Object.keys(x)) delete x[k]; mudou('dig', {}); mudou('linha'); } }

  // ---------- horas ----------
  const hm = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }, agora = () => S.d.hora || hm(Date.now());
  const quando = (t) => { const d = new Date(t), h = new Date(), dd = Math.round((new Date(h.getFullYear(), h.getMonth(), h.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return dd === 0 ? hm(t) : dd === 1 ? 'Ontem' : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }); };
  const faz = (t) => { const s = (Date.now() - t) / 1000; return s < 60 ? 'agora' : s < 3600 ? Math.floor(s / 60) + ' min' : s < 86400 ? Math.floor(s / 3600) + ' h' : Math.floor(s / 86400) + ' d'; };
  const naoLidas = () => (mestre ? Object.keys(S.d.th).filter((t) => t !== GRUPO).reduce((n, t) => n + novasMestre(t), 0) : doZap(dono).reduce((n, t) => n + novas(t, dono), 0));

  // a conversa que faz sentido abrir: a única com novidade ou, se nada chegou, a última usada
  const melhor = () => { const l = mestre ? Object.keys(S.d.th).filter((t) => novasMestre(t)) : doZap(dono).filter((t) => novas(t, dono)); return l.length === 1 ? l[0] : l.length || !mestre ? null : S.d.th[S.d.ultima] ? S.d.ultima : null; };

  const N = { codigo, chave, rascunho, apagar, editar, melhor, mestre, S, GRUPO, SONS, id: novoId, escuta, mudou, gente, ags, ehAg, quem, partes, agsDe, nomeTh, primeiro, chegaram, noMestre, doZap, novas, novasMestre, naoLidas, tipoDe, capaDe, tem, resumo, subir, mandar, ler, sumir, confirmar, digitar, digita, limpaNotif, novoNpc, novoNumero, revelar, aparelho, efeito, mudaHora: hora, online, alcanca, ligar, atender, desligar, podeLigar, ligado, hora: hm, agora, quando, faz, recebe, arquivo, saiu, escoa, gravarJa: () => tG && gravar() };
  return N;
}

// ---------- quais campanhas estão carregadas ----------
let avisar = () => {}; const nucleos = new Map(), prontos = new Map();
const pega = (codigo) => { const k = eu() + '|' + codigo; if (!nucleos.has(k)) { const p = criar(codigo, !!Rede.campanha(codigo)).then((n) => { prontos.set(k, n); avisar(); return n; }); nucleos.set(k, p); p.catch((e) => { console.error(e); nucleos.delete(k); }); } return nucleos.get(k); };
const pronto = (codigo) => prontos.get(eu() + '|' + codigo) || null;
function aoMudar(n, e) {
  if (['msg', 'leu', 'notif', 'tudo', 'gente', 'apagou'].includes(e.t)) avisar();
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
let quadro = null, atual = null, aberto = false, tEspia = 0; const ALTO_ESPIA = 236;
const larga = () => { const p = C.ponte; if (!p) return; if (p.gravando) p.gravando.cancela(); if (p.larga) p.larga(); };
function por(n, arg) {
  larga(); if (quadro) quadro.remove(); atual = n; const q = quadro = document.createElement('iframe'); q.id = 'celular-quadro'; q.title = n.mestre ? 'Tablet do mestre' : 'Celular'; q.allow = 'autoplay';
  C.ponte = { n, arg, abrir: (th) => { if (atual === n) mostrar(n, th); }, fechar, aberto: () => aberto, altura: () => innerHeight, saida: () => Voz.saidaSom, gravar: () => Voz.gravar(), segura: (sim) => { clearTimeout(tEspia); if (!sim && !aberto) tEspia = setTimeout(fechar, 3500); }, tecla: (t) => window.dispatchEvent(new KeyboardEvent(t, { key: 'v' })) };
  const S = 'position:fixed;border:0;background:transparent;color-scheme:normal;'; q.style.cssText = n.mestre ? S + 'inset:0;width:100%;height:100%;z-index:85;opacity:0;transition:opacity .28s ease' : S + `right:0;bottom:0;width:min(500px,100vw);height:${ALTO_ESPIA}px;z-index:86;transform:translateY(105%);transition:transform .55s cubic-bezier(.2,.95,.25,1),height .55s cubic-bezier(.2,.95,.25,1)`;
  if (n.mestre) { poe(q); C.ponte.mudaLado = () => { try { localStorage.setItem(lugarDo(), C.ponte.lado ? 'cheio' : 'lado'); } catch (e) {} poe(q); return C.ponte.lado; }; }
  q.src = new URL('../celular/index.html', import.meta.url).href; document.body.appendChild(q);
  C.ponte.pronto = () => { if (quadro !== q) return; if (n.mestre) q.style.opacity = 1; else q.style.transform = 'none'; };
}
function mostrar(n, arg) { clearTimeout(tEspia); const r = document.getElementById('celular-recados'); if (r) r.remove(); if (!quadro || atual !== n || saindo) por(n, arg); saindo = false; aberto = true; if (!n.mestre) quadro.style.height = '100%'; C.ponte.arg = arg; if (C.ponte.aoAbrir) C.ponte.aoAbrir(arg); pilula(n); try { quadro.contentWindow.focus(); } catch (e) {} avisar(); }
function espiar(n) { if (quadro && atual !== n && aberto) return; if (!quadro || atual !== n || saindo) por(n); saindo = false; if (aberto) return; clearTimeout(tEspia); tEspia = setTimeout(fechar, 9000); }
let saindo = false;
function fechar() {
  if (!quadro) return; const q = quadro; clearTimeout(tEspia); larga(); aberto = false; saindo = true; const n = atual; if (atual) { atual.S.vendo = null; if (atual.mestre) for (const [th, x] of Object.entries(atual.S.dig)) for (const k of Object.keys(x)) if (!atual.ehAg(k)) atual.digitar(th, k, false); } q.style.pointerEvents = 'none'; if (atual.mestre) q.style.opacity = 0; else q.style.transform = 'translateY(105%)'; window.focus(); if (n) pilula(n); avisar();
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
