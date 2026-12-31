// O painel do mestre, dentro do livro: escolhe a cena, escreve os textos, vê antes e solta para todos.
import { CENAS, MUSICAS, LETRAS, CORES } from './cenas.js';
import * as Palco from './palco.js';
import * as Som from './som.js';
const el = (t, o = {}, ...f) => { const e = document.createElement(t); for (const [k, v] of Object.entries(o)) if (k in e && k !== 'style') e[k] = v; else e.setAttribute(k, v); e.append(...f.filter(Boolean)); return e; };
const PADRAO = { cor: '#ffffff', letra: 'marcellus', musica: 'sombria', volMus: 85, volEf: 85, frase: 'A história continua na próxima sessão.' };

// ---------- guardado neste PC, por campanha ----------
const banco = () => new Promise((ok, no) => { const r = indexedDB.open('qsmp-cinematic', 1); r.onupgradeneeded = () => r.result.createObjectStore('musicas'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const musicaGuardada = async (k, v) => { const b = await banco(); try { const s = b.transaction('musicas', v ? 'readwrite' : 'readonly').objectStore('musicas'), r = v ? s.put(v, k) : s.get(k); return await new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { b.close(); } };

// o que está guardado para esta campanha. sessao: quando a sessão começou, ou 0 fora dela. num: o número da sessão, para o que foi preparado antes valer quando ela abrir
export function lidos(cx) {
  const CH = `qsmp.cinematic.${cx.dono}`, k = cx.codigo; let todos = {}; try { todos = JSON.parse(localStorage.getItem(CH)) || {}; } catch { /* sem guarda */ }
  const g = todos[k] || {}, sessao = cx.aoVivo ? cx.aoVivo.inicio : 0, tit = cx.aoVivo && !/^sessão \d+$/i.test(cx.aoVivo.titulo || '') ? cx.aoVivo.titulo : '';
  // número e título do episódio valem para esta sessão; o resto continua de uma sessão para a outra
  const vale = sessao && g.sessao ? g.sessao === sessao : g.num === cx.sessao, d = { campanha: cx.nome, ...PADRAO, ...g, ...(vale ? {} : { ep: String(cx.sessao), titulo: tit }), sessao, num: cx.sessao, cena: 'abertura' }; if (vale && !d.titulo && !g.sessao) d.titulo = tit; if (!LETRAS[d.letra]) d.letra = PADRAO.letra; if (d.musica === 'minha') d.musica = PADRAO.musica;
  return { CH, k, todos, g, d };
}

export function montar(raiz, cx) {
  const { Voz } = cx, { CH, k, todos, g, d } = lidos(cx), naSessao = !!cx.aoVivo;
  let minha = null, vivo = true, M = null, ocupado = false; const pronto = new Map(), mandei = new Set();
  const guardar = () => { const { cena, minhaId, ...r } = d; todos[k] = r; try { localStorage.setItem(CH, JSON.stringify(todos)); } catch { window.QSMP_ESPACO?.cheio(); } };
  const chave = () => (d.musica === 'minha' ? `minha-${d.minhaId}` : `${d.cena}-${d.musica}`);
  const dados = () => Palco.limpar(d);

  // ---------- quem já carregou ----------
  const jogadores = () => Voz.pessoas().filter((p) => !p.eu && p.papel);
  function avisar() { if (!vivo) return; if (!naSessao) { estado.textContent = 'Para soltar para todos, inicie a sessão e abra o livro do mestre, em cinematic.'; return; } const J = jogadores(), c = chave(); for (const p of J) { const m = `${p.id}|${c}|${d.cena}|${d.letra}`; if (mandei.has(m)) continue; mandei.add(m); if (d.musica === 'minha' && minha && !mandei.has(`${p.id}|pcm|${d.minhaId}`)) { mandei.add(`${p.id}|pcm|${d.minhaId}`); Promise.resolve(Voz.mandarMusicaCine(minha.pcm, p.id)).catch((e) => console.error(e)); } Voz.mandarCine({ t: 'prep', k: c, d: dados() }, p.id); }
    const n = J.filter((p) => pronto.get(p.id)?.has(c)).length; estado.textContent = !J.length ? 'Ninguém mais na call ainda. Só você vai ver.' : n === J.length ? (n === 1 ? 'O jogador já está pronto.' : `Os ${n} jogadores já estão prontos.`) : `Preparando nos jogadores: ${n} de ${J.length} prontos.`; }
  window.QSMP_CINE.prontos = (id, c) => { if (!pronto.has(id)) pronto.set(id, new Set()); pronto.get(id).add(c); avisar(); };

  // ---------- montagem ----------
  const estado = el('p', { className: 'pz-dica', role: 'status', style: 'margin:0;text-align:center' }), previa = el('canvas', { style: 'display:block;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px' }), rec = el('p', { className: 'pz-dica', role: 'alert', style: 'margin:0;color:#D9A79C' }); rec.hidden = true; const recado = (t) => { rec.textContent = t; rec.hidden = !t; };
  const redesenha = async () => { if (!vivo) return; await Palco.letra(d.letra); if (!vivo) return; if (!M) M = Palco.novoMotor(previa); M.max = 960; Palco.parado(M, dados()); };
  let esp = 0; const mudou = () => { guardar(); clearTimeout(esp); esp = setTimeout(() => { redesenha(); avisar(); }, 90); };
  const chips = (nome, itens, atual, muda, veste) => { const p = el('div', { className: 'tr-chips', role: 'group', 'aria-label': nome }); p.pinta = () => p.replaceChildren(...itens().map(([v, n, x]) => { const b = el('button', { type: 'button', className: 'tr-chip' + (v === atual() ? ' on' : ''), 'aria-pressed': String(v === atual()), title: x || '' }, n); b.onclick = () => { muda(v); p.pinta(); mudou(); }; if (veste) veste(b, v); return b; })); p.pinta(); return p; };
  const sec = (t) => el('p', { className: 'pz-sec' }, t), campo = (id, r, n, dica, larg) => { const i = el('input', { type: 'text', id: 'cn-' + id, value: d[id] || '', maxLength: n, autocomplete: 'off', placeholder: dica || '', style: 'width:100%;box-sizing:border-box;min-height:40px;padding:0 12px;border:1px solid #2A2A2A;border-radius:9px;background:#0C0C0C;color:#EDEDED;font:inherit;font-size:14px' }); i.oninput = () => { d[id] = i.value; mudou(); }; return el('div', { style: larg || '' }, el('label', { htmlFor: i.id, style: 'display:block;margin-bottom:5px;font-size:12px;color:#A1A1A1' }, r), i); };
  const soAb = [campo('campanha', 'Nome da campanha', 60)], ep = campo('ep', 'Episódio', 12, '', 'width:84px;flex:none'), titulo = campo('titulo', 'Título do episódio (se quiser)', 70, '', 'flex:1;min-width:0'), frase = campo('frase', 'Frase final (se quiser)', 110, '', 'flex:1;min-width:0');
  const mostra = () => { const a = d.cena === 'abertura'; soAb[0].hidden = !a; titulo.hidden = !a; frase.hidden = a; };
  const cenas = chips('Cena', () => Object.entries(CENAS).map(([v, c]) => [v, c.nome, c.resumo]), () => d.cena, (v) => { d.cena = v; mostra(); });
  const cores = el('div', { style: 'display:flex;gap:10px;align-items:center;flex-wrap:wrap' }), livre = el('input', { type: 'color', 'aria-label': 'Outra cor', value: d.cor, style: 'width:44px;height:32px;padding:2px;border:1px solid #2A2A2A;border-radius:8px;background:none;cursor:pointer' });
  const pintaCores = () => cores.replaceChildren(...CORES.map(([c, n]) => { const b = el('button', { type: 'button', title: n, 'aria-label': n, 'aria-pressed': String(c === d.cor), style: `width:30px;height:30px;padding:0;border:0;border-radius:50%;cursor:pointer;background:${c};box-shadow:0 0 0 ${c === d.cor ? '2px #121212,0 0 0 4px #EDEDED' : '1px #3A3A3A'}` }); b.onclick = () => { d.cor = c; livre.value = c; pintaCores(); mudou(); }; return b; }), livre); livre.oninput = () => { d.cor = livre.value; for (const b of cores.querySelectorAll('button')) { b.setAttribute('aria-pressed', 'false'); b.style.boxShadow = '0 0 0 1px #3A3A3A'; } mudou(); }; pintaCores();
  const letras = chips('Letra', () => Object.entries(LETRAS).map(([v, l]) => [v, l[0]]), () => d.letra, (v) => { d.letra = v; }, (b, v) => { b.style.fontFamily = `"QC ${LETRAS[v][1]}"`; b.style.fontWeight = LETRAS[v][2]; b.style.fontSize = v === 'caveat' ? '16px' : '13px'; });
  const musicas = chips('Música', () => [...MUSICAS, ...(minha ? [['minha', minha.nome]] : [])], () => d.musica, (v) => { d.musica = v; });
  const trazer = el('button', { type: 'button', className: 'tr-chip', style: 'align-self:flex-start' }, 'Usar minha música'); trazer.onclick = () => { const i = el('input', { type: 'file', accept: 'audio/*' }); i.onchange = async () => { const f = i.files[0]; if (!f) return; recado(''); trazer.disabled = true; trazer.textContent = 'Abrindo a música'; try { const pcm = await Som.empacotar(await f.arrayBuffer()); usar({ pcm, nome: f.name.replace(/\.\w+$/, '').slice(0, 40) }); d.musica = 'minha'; musicas.pinta(); mudou(); musicaGuardada(`${cx.dono}|${k}`, minha).catch(() => recado('A música vale só até você fechar o site, porque este navegador está sem espaço.')); } catch (e) { console.error(e); recado('Não consegui abrir essa música. Use MP3, WAV ou OGG.'); } trazer.disabled = false; trazer.textContent = 'Usar minha música'; }; i.click(); };
  const usar = (m) => { d.minhaId = Som.guardarMinha(m.pcm); if (!d.minhaId) throw new Error('música'); minha = m; };
  const vol = (id, r) => { const s = el('span', {}, d[id] + '%'), i = el('input', { type: 'range', className: 'rng', id: 'cn-' + id, min: 0, max: 100, value: d[id] }); i.oninput = () => { d[id] = +i.value; s.textContent = d[id] + '%'; guardar(); }; return el('div', {}, el('div', { className: 'tr-linha' }, el('label', { htmlFor: i.id }, r), s), i); };
  const antes = el('button', { type: 'button', className: 'tr-sil' }, 'Ver antes, só você'), solta = el('button', { type: 'button', className: 'pz-tirar', style: 'margin:0;min-height:46px;font-size:15px' }, 'Soltar para todos');
  const faz = async (b, fn, fecha) => { if (ocupado) return; ocupado = true; recado(''); const t = b.textContent; b.textContent = 'Carregando'; try { const x = fn(dados()); if (fecha) await x.then(() => cx.fechar()); else await x; } catch (e) { console.error(e); recado('A cena não carregou. Confira a internet e tente de novo.'); } b.textContent = t; ocupado = false; };
  antes.onclick = () => faz(antes, cx.verAntes); solta.onclick = () => faz(solta, cx.soltar, true);
  raiz.replaceChildren(el('div', { style: 'display:flex;flex-direction:column;gap:12px' }, cenas, previa, soAb[0], el('div', { style: 'display:flex;gap:10px' }, ep, titulo, frase), sec('cor da luz'), cores, sec('letra'), letras, sec('música'), musicas, trazer, vol('volMus', 'Volume da música'), vol('volEf', 'Volume das batidas'),
    el('div', { style: 'position:sticky;bottom:-24px;margin:4px -24px 0;padding:14px 24px 16px;background:#121212;border-top:1px solid #232323;display:flex;flex-direction:column;gap:8px' }, rec, naSessao && solta, antes, estado)));
  mostra(); guardar(); Palco.todasLetras(); redesenha().catch((e) => console.error(e)); avisar(); Palco.preparar(dados()).catch((e) => console.error(e)); const tic = setInterval(avisar, 1000);
  musicaGuardada(`${cx.dono}|${k}`).then((m) => { if (!vivo || !m || minha) return; usar(m); if (g.musica === 'minha') d.musica = 'minha'; musicas.pinta(); guardar(); avisar(); }).catch(() => {});
  return () => { vivo = false; clearInterval(tic); clearTimeout(esp); window.QSMP_CINE.prontos = null; const gl = M && M.g; if (gl) gl.getExtension('WEBGL_lose_context')?.loseContext(); raiz.replaceChildren(); };
}
