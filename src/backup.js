// Backup: junta num arquivo só tudo o que esta conta tem neste navegador (campanhas, fichas, pistas, mesa,
// músicas) e traz de volta em qualquer PC. O arquivo é texto comprimido, uma linha para cada coisa.
import { el, janela, texto, botao, linha } from './janela.js';
import { Espaco } from './espaco.js';

const VERSAO = 1, QUANDO = 'qsmp.backupEm.';
const BANCOS = {
  'qsmp-pistas': { minhas: { keyPath: 'chave' }, encontradas: { keyPath: 'chave' }, fila: { keyPath: 'chave' } },
  'qsmp-mesa': { b: undefined },
  'qsmp-cinematic': { musicas: undefined },
  'qsmp-celular': { estado: undefined, midias: undefined },
};
const DE_CONTA = ['qsmp-pistas', 'qsmp-celular']; // bancos em que cada item é de uma conta
const DA_CONTA = ['qsmp.campanhas.', 'qsmp.personagens.', 'qsmp.fichasMesa.', 'qsmp.lanternas.', 'qsmp.lanternasCarga.', 'qsmp.lojas.', 'qsmp.cinematic.'];
const GERAIS = /^qsmp\.(voz$|trilha\.|atm\.)/, MESA = /^qsmp\.mesa\.(?:eu\.|visto\.)?(QSMP-[A-Z0-9]{4})(?:\.|$)/;
const lerJson = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } };
const pede = (r) => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const abrir = (nome) => { const r = indexedDB.open(nome, 1); r.onupgradeneeded = () => Object.entries(BANCOS[nome]).forEach(([n, o]) => r.result.createObjectStore(n, o)); return pede(r); };

// ---------- imagens e sons viram texto, e voltam ----------
const paraB64 = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^[^,]*,/, '')); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
const deB64 = (t) => { const s = atob(t), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };
async function embala(v) {
  if (v instanceof Blob) return { $blob: v.type, d: await paraB64(v) };
  if (v instanceof ArrayBuffer) return { $buf: 'ArrayBuffer', d: await paraB64(new Blob([v])) };
  if (ArrayBuffer.isView(v)) return { $buf: v.constructor.name, d: await paraB64(new Blob([v])) };
  if (Array.isArray(v)) return Promise.all(v.map(embala));
  if (v && typeof v === 'object') { const o = {}; for (const k of Object.keys(v)) o[k] = await embala(v[k]); return o; }
  return v;
}
const VISTAS = { Float32Array, Int16Array, Uint8Array };
function desembala(v) {
  if (Array.isArray(v)) return v.map(desembala);
  if (!v || typeof v !== 'object') return v;
  if (typeof v.$blob === 'string') return new Blob([deB64(v.d)], { type: v.$blob });
  if (typeof v.$buf === 'string') { const b = deB64(v.d).buffer; return VISTAS[v.$buf] ? new VISTAS[v.$buf](b) : b; }
  const o = {}; for (const k of Object.keys(v)) o[k] = desembala(v[k]); return o;
}

// ---------- baixar ----------
const souMembro = (c, email) => !!c && (c.membros || []).some((m) => m.email === email);
function guardados(email) {
  const out = [], codigos = new Set();
  const lista = (k) => { const a = lerJson(k, []); return Array.isArray(a) ? a : []; };
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith('qsmp.campanhas.')) continue;
    const l = k === 'qsmp.campanhas.' + email ? lista(k) : lista(k).filter((c) => souMembro(c, email));
    l.forEach((c) => codigos.add(c.codigo)); if (l.length) out.push([k, l]);
  }
  for (const k of Object.keys(localStorage)) {
    const m = MESA.exec(k);
    if (m ? codigos.has(m[1]) : GERAIS.test(k) || DA_CONTA.slice(1).some((p) => k === p + email)) { const v = localStorage.getItem(k); let j; try { j = JSON.parse(v); } catch (e) { j = undefined; } out.push(j === undefined ? [k, null, v] : [k, j]); }
  }
  return out;
}
async function criar(email, nome) {
  const partes = [], por = (o) => partes.push(JSON.stringify(o) + '\n'); let n = 0;
  const conta = lerJson('qsmp.contas', {})[email] || {};
  por({ qsmp: 'backup', v: VERSAO, email, nome, em: Date.now() });
  por({ t: 'perfil', nome: conta.nome || nome, foto: conta.foto || '' }); n++;
  for (const [k, v, cru] of guardados(email)) { por(cru === undefined ? { t: 'ls', k, v } : { t: 'ls', k, cru }); n++; }
  for (const banco of Object.keys(BANCOS)) {
    const db = await abrir(banco);
    try {
      for (const loja of Object.keys(BANCOS[banco])) {
        const chaves = await pede(db.transaction(loja).objectStore(loja).getAllKeys());
        for (const k of chaves) {
          if (DE_CONTA.includes(banco) && !String(k).startsWith(email + '|')) continue;
          por({ t: 'db', banco, loja, k, v: await embala(await pede(db.transaction(loja).objectStore(loja).get(k))) }); n++;
        }
      }
    } finally { db.close(); }
  }
  por({ t: 'fim', n });
  return new Response(new Blob(partes).stream().pipeThrough(new CompressionStream('gzip'))).blob();
}

// ---------- restaurar ----------
async function* linhas(arquivo) {
  const leitor = arquivo.stream().pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader(); let resto = [];
  for (;;) {
    const { done, value } = await leitor.read(); if (done) break;
    const p = value.split('\n');
    for (let i = 0; i < p.length - 1; i++) { resto.push(p[i]); const l = resto.join(''); resto = []; if (l) yield JSON.parse(l); }
    resto.push(p[p.length - 1]);
  }
  if (resto.join('')) throw new Error('cortado');
}
const chaveBoa = (k, email) => typeof k === 'string' && (k.startsWith('qsmp.campanhas.') || MESA.test(k) || GERAIS.test(k) || DA_CONTA.some((p) => k === p + email));
const dbBom = (x, email) => !!BANCOS[x.banco] && x.loja in BANCOS[x.banco] && typeof x.k === 'string' && (x.banco !== 'qsmp-celular' || x.k.startsWith(email + '|')) && (x.banco !== 'qsmp-pistas' || (x.k.startsWith(email + '|') && x.v && x.v.chave === x.k));
// lê o arquivo inteiro antes de mexer em qualquer coisa
async function conferir(arquivo) {
  let cab = null, n = 0, fim = null; const r = { campanhas: 0, personagens: 0, pistas: 0 };
  try {
    for await (const x of linhas(arquivo)) {
      if (!cab) { if (x.qsmp !== 'backup') throw new Error('outro'); cab = x; continue; }
      if (x.t === 'fim') { fim = x.n; continue; }
      n++;
      if (x.t === 'ls' && x.k === 'qsmp.campanhas.' + cab.email) r.campanhas = x.v.length;
      if (x.t === 'ls' && x.k === 'qsmp.personagens.' + cab.email) r.personagens = x.v.length;
      if (x.t === 'db' && x.banco === 'qsmp-pistas' && x.loja !== 'fila') r.pistas++;
    }
  } catch (e) { return { erro: 'Esse arquivo não é um backup do QSMP, ou está incompleto.' }; }
  if (!cab || fim !== n) return { erro: 'Esse backup está incompleto. Tente baixar de novo.' };
  if (cab.v > VERSAO) return { erro: 'Esse backup é de uma versão mais nova do site. Recarregue a página e tente de novo.' };
  return Object.assign(r, { email: cab.email, nome: cab.nome, em: cab.em });
}
// o que está no backup substitui o que tem o mesmo id; o que só existe aqui continua
const juntar = (aqui, veio) => { const ids = new Set(veio.map((x) => x.id)); return veio.concat((Array.isArray(aqui) ? aqui : []).filter((x) => !ids.has(x.id))); };
async function restaurar(arquivo, email) {
  const antes = new Map(), dbs = {};
  const por = (k, v) => { if (!antes.has(k)) antes.set(k, localStorage.getItem(k)); localStorage.setItem(k, v); };
  try {
    for (const b of Object.keys(BANCOS)) dbs[b] = await abrir(b);
    for await (const x of linhas(arquivo)) {
      if (x.t === 'perfil') { const c = lerJson('qsmp.contas', {}); if (c[email]) { c[email] = Object.assign({}, c[email], { nome: x.nome || c[email].nome, foto: x.foto || '' }); por('qsmp.contas', JSON.stringify(c)); } }
      else if (x.t === 'ls' && chaveBoa(x.k, email)) {
        let v = x.v;
        if (x.k.startsWith('qsmp.campanhas.')) v = juntar(lerJson(x.k, []), v.map((c) => Object.assign({}, c, { aoVivo: null })));
        else if (x.k === 'qsmp.personagens.' + email) v = juntar(lerJson(x.k, []), v);
        por(x.k, x.cru === undefined ? JSON.stringify(v) : x.cru);
      }
    }
    // imagens e pistas por último: só entram se o resto coube
    for await (const x of linhas(arquivo)) {
      if (x.t !== 'db' || !dbBom(x, email)) continue;
      const s = dbs[x.banco].transaction(x.loja, 'readwrite').objectStore(x.loja), v = desembala(x.v);
      await pede(BANCOS[x.banco][x.loja] ? s.put(v) : s.put(v, x.k));
    }
  } catch (e) {
    // volta tudo ao que era: primeiro abre espaço, depois regrava
    for (const k of antes.keys()) localStorage.removeItem(k);
    for (const [k, v] of antes) if (v != null) localStorage.setItem(k, v);
    throw e;
  } finally { Object.values(dbs).forEach((d) => d.close()); }
}

// ---------- janela ----------
const dia = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const conta = (n, um, varios) => n + ' ' + (n === 1 ? um : varios);
function abrirJanela(app) {
  const email = app.state.email, ult = +localStorage.getItem(QUANDO + email) || 0;
  let ocupado = false; const fechar = () => { if (!ocupado) j.fechar(); };
  const estado = texto(ult ? 'Último backup: ' + dia(ult) + '.' : 'Você ainda não baixou nenhum backup.'); estado.setAttribute('role', 'status');
  const pct = Math.min(100, Math.round(Espaco.usado() / Espaco.LIMITE * 100));
  const arq = el('input', { type: 'file', accept: '.qsmp', style: 'display:none', onchange: async () => { const f = arq.files[0]; arq.value = ''; if (f) escolheu(f); } });
  const baixar = botao('Baixar backup', async () => {
    ocupado = baixar.disabled = trazer.disabled = true; estado.textContent = 'Juntando tudo…';
    try {
      const b = await criar(email, app.state.name), u = URL.createObjectURL(b), h = new Date(), d2 = (n) => String(n).padStart(2, '0');
      const a = el('a', { href: u, download: 'qsmp-' + h.getFullYear() + '-' + d2(h.getMonth() + 1) + '-' + d2(h.getDate()) + '.qsmp' }); document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
      try { localStorage.setItem(QUANDO + email, String(Date.now())); } catch (e) {}
      estado.textContent = 'Pronto: ' + a.download + ' (' + Espaco.mb(b.size) + '). Guarde num lugar seguro, como o Google Drive.';
    } catch (e) { console.error(e); estado.textContent = 'O backup não ficou pronto. Tente de novo.'; }
    ocupado = baixar.disabled = trazer.disabled = false;
  }, true);
  const trazer = botao('Restaurar', () => { if (app.state.session) { estado.textContent = 'Saia da sessão antes de restaurar um backup.'; return; } arq.click(); });
  async function escolheu(f) {
    estado.textContent = 'Lendo o arquivo…'; const r = await conferir(f);
    if (r.erro) { estado.textContent = r.erro; return; }
    if (r.email !== email) { estado.textContent = 'Esse backup é da conta ' + r.email + '. Entre com esse e-mail, ou crie a conta com ele neste PC, e tente de novo.'; return; }
    estado.textContent = 'Backup de ' + dia(r.em) + ': ' + [conta(r.campanhas, 'campanha', 'campanhas'), conta(r.personagens, 'personagem', 'personagens'), conta(r.pistas, 'pista', 'pistas')].join(', ') + '. O que está nele volta a ser como era nesse dia. O que você criou depois continua aqui.';
    const volta = linha(botao('Cancelar', () => { volta.replaceWith(botoes); estado.textContent = 'Nada foi mudado.'; }), botao('Restaurar este backup', async (e) => {
      ocupado = true; volta.querySelectorAll('button').forEach((b) => { b.disabled = true; }); estado.textContent = 'Restaurando…';
      try { await restaurar(f, email); location.reload(); }
      catch (er) { console.error(er); ocupado = false; volta.replaceWith(botoes); estado.textContent = 'Não deu para restaurar, provavelmente por falta de espaço. Suas campanhas e fichas continuam como estavam.'; }
    }, true));
    botoes.replaceWith(volta);
  }
  const botoes = linha(botao('Fechar', () => fechar()), trazer, baixar);
  const j = janela('backup', [
    texto('Suas campanhas, fichas, pistas, celulares e mapas ficam só neste navegador. O backup guarda tudo num arquivo, para voltar se você limpar o navegador ou trocar de PC.'),
    estado, texto('Espaço de campanhas e fichas: ' + pct + '% usado.', true), arq, botoes,
  ], fechar);
}
export const Backup = { abrir: abrirJanela, criar, conferir, restaurar };
window.QSMP_BACKUP = Backup;
