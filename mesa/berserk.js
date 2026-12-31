// A forma pura do Oráculo da Gula (berserk) dentro da mesa: as 2 ações, a escolha dos dados, o desacordado no fim, o que o Oráculo muda em
// uma criatura e o visual. Os números da forma e a conta dos turnos moram em src/oraculo.js; quem chama as funções daqui são modos.js e magia.js.
import * as M from './mesa.js'; import * as S from './som.js'; import * as G from './som-gula.js'; import * as N from './rede.js'; import * as R from './regras.js'; import * as Direito from './direito.js'; import * as Mapa from './oraculo-mapa.js'; import { FICHAS, PERICIAS } from './dados.js';
const SIGILO = '0d399010965c12ca04bb04b7d63caeab', ATR = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' }, $ = (i) => document.getElementById(i), int = (v) => Math.round(+v) || 0;
let B = null; // o que modos.js empresta: { X, C, pede, narra, guardaPv, mudou }
const est = () => B.X().est(), mestre = () => B.X().mestre(), token = (q) => est().tokens.find((t) => t.dono === q), oficina = () => { try { return parent.QSMP_ORACULO; } catch { return null; } };
export function liga(o) { B = o; setInterval(() => { if (!B.X()) return; if (mestre()) { viraVez(); vigia(); deita(); } olha(); }, 450); setInterval(() => { if (B.X()) ouve(); }, 120); $('aplica').addEventListener('click', naPergunta, true); Direito.acrescenta?.(noMenu); }
// quem está na forma pura e quantos turnos faltam. O mestre lê das fichas e manda para todos (vista, em app.js)
export const puros = () => (mestre() ? Object.fromEntries(Object.entries(FICHAS).filter(([, f]) => f?.puro > 0).map(([q, f]) => [q, f.puro])) : Object.fromEntries(Object.entries(est().puros || {}).filter(([q, n]) => N.idBom(q) && n > 0).slice(0, 12).map(([q, n]) => [q, N.num(n, 1, 99, 1) | 0])));

// quem está no chão pagando o preço da forma pura, e quantos turnos faltam. Ninguém consegue acordar essa pessoa: nem teste, nem cura, nem ritual. Só o mestre.
// Vale dentro e fora da luta, em todas as telas. modos.js e o menu dos jogadores perguntam aqui antes de oferecer ajuda ou deixar andar
export const dormem = () => (mestre() ? Object.fromEntries(Object.entries(FICHAS).filter(([, f]) => f?.dorme > 0).map(([q, f]) => [q, f.dorme])) : Object.fromEntries(Object.entries(est().dormem || {}).filter(([q, n]) => N.idBom(q) && n > 0).slice(0, 12).map(([q, n]) => [q, N.num(n, 1, 99, 1) | 0])));
export const dormindo = (q) => (q && B?.X?.() ? dormem()[q] || 0 : 0);
// (mestre) acorda antes da hora: tira da luta e também da ficha, senão a queda volta sozinha
export function acorda(q) { if (!mestre()) return false; const n = dormindo(q), c = B.C(), p = c?.lista.find((x) => x.dono === q); if (!n && !p?.cond?.inconsciente?.ora) return false; B.X().oraculo('acorda', q); if (FICHAS[q]) FICHAS[q].dorme = 0; if (p) { p.oraT = Date.now(); dorme(p, 0); B.mudou(); } else levanta(q); B.X().avisa(`${B.X().nomeDe(q)} acorda.`, 4000); return true; }
// (mestre) fora da luta não há turno: o mestre diz quando passou um
export function passaTurno(q) { if (!mestre() || !dormindo(q)) return; const r = B.X().oraculo('passa', q); if (!r) return; if (FICHAS[q]) FICHAS[q].dorme = r.dorme; if (!r.dorme) { levanta(q); B.X().avisa(`${B.X().nomeDe(q)} acorda.`, 4000); } else B.X().avisa(`${B.X().nomeDe(q)}: ${r.dorme > 1 ? `faltam ${r.dorme} turnos` : 'falta 1 turno'} no chão.`, 4000); }
const lutando = () => { const c = B.C(); return !!c && !c.acabou && !c.regras?.treino; };
function noMenu(tipo, t) { if (tipo !== 'token' || !mestre() || !dormindo(t?.dono)) return []; return [{ ic: 'olho', nome: 'Acordar', dica: 'Só o mestre pode, antes da hora', faz: () => acorda(t.dono) }, ...(lutando() ? [] : [{ ic: 'passa', nome: 'Passou um turno', dica: `Faltam ${dormindo(t.dono)} no chão`, faz: () => passaTurno(t.dono) }])]; }
// fora da luta quem deita e levanta o token é este arquivo. Dentro dela, é modos.js, pela condição
const deitei = new Set();
function levanta(q) { const t = token(q); if (t && deitei.delete(t.id) && t.pose === 'deita') { t.pose = undefined; B.X().contaMov?.(t, true); B.X().salva?.(); B.X().mostra?.(false); } }
function deita() { if (!mestre() || B.C()) return; const l = dormem(); for (const q in l) { const t = token(q); if (t && t.pose !== 'deita') { t.pose = 'deita'; B.X().salva?.(); B.X().mostra?.(false); } if (t) deitei.add(t.id); } for (const id of [...deitei]) { const t = est().tokens.find((k) => k.id === id); if (!t) deitei.delete(id); else if (!l[t.dono]) levanta(t.dono); } }

// ---------- (mestre) os turnos
function dorme(p, n) { // desacordado: pula a vez e deita o token, em modos.js. falta: só para mostrar quantos turnos ainda perde
  if (n > 0) { (p.cond ||= {}).inconsciente = { ate: 'cena', ora: 1, falta: n - 1 }; p.oraDes = n; } else if (p.oraDes || p.cond?.inconsciente?.ora) { p.oraDes = 0; if (p.cond) delete p.cond.inconsciente; B.narra(`${p.nome} acorda.`, 'bom'); } }
const acoesDe = (p) => (p.dono ? FICHAS[p.dono]?.acao || 0 : p.oraAcao || 0);
export function comeco(p) { // no começo da vez, depois de p.xp voltar a 0: um turno a menos em tudo o que é do Oráculo
  if (B.C()?.regras?.treino) return; if (!p.dono) { p.xp = (p.xp || 0) + acoesDe(p); return; } const r = B.X().passou(p.dono) || []; p.oraT = Date.now();
  for (const n of r) B.narra(`Acabou o Oráculo da Gula de ${p.nome}: ${N.limpaNome(n)}.`);
  p.xp = (p.xp || 0) + (r.puro ? 1 : 0) + (r.acao || 0); if (r.fim) { B.narra(`A forma pura de ${p.nome} acabou e cobrou seu preço.`, 'forte'); if (p.pv > 1) { p.pv = 1; B.guardaPv(p); } } dorme(p, r.dorme || 0); }
// ---------- (mestre) a luta acabou, ou a pessoa saiu dela: a forma pura acaba na hora e cobra o preço sozinha. est.oraLuta guarda quem estava lutando nela, para valer mesmo se a mesa fechar no meio
function vigia() {
  const c = B.C(), e = est(), l = (e.oraLuta || []).filter((q) => FICHAS[q]), dentro = new Set(lutando() ? c.lista.filter((p) => p.dono && !p.morto).map((p) => p.dono) : []); if (c?.regras?.treino) return;
  const fica = []; for (const q of l) { if (!(FICHAS[q]?.puro > 0)) continue; if (dentro.has(q)) fica.push(q); else acabaPura(q); } for (const q of dentro) if (FICHAS[q]?.puro > 0 && !fica.includes(q)) fica.push(q);
  if (fica.join() !== (e.oraLuta || []).join()) { e.oraLuta = fica; B.X().salva?.(); }
}
// o Desfazer: a foto guarda quem estava na forma pura. Se a ação desfeita foi a que encerrou a luta, a forma volta e o preço sai
export const fotoPura = () => Object.fromEntries(Object.entries(FICHAS).filter(([, f]) => f?.puro > 0).map(([q]) => [q, B.X().oraculo('guarda', q)]).filter(([, d]) => d));
export function voltaPura(foto) { for (const [q, d] of Object.entries(foto || {})) { if (!FICHAS[q] || FICHAS[q].puro > 0) continue; const r = B.X().oraculo('repoe', q, d), p = B.C()?.lista.find((x) => x.dono === q); if (!r) continue; Object.assign(FICHAS[q], { puro: r.puro, dorme: 0 }); if (p) { p.oraT = Date.now(); p.oraDes = 0; } } }
function acabaPura(q) {
  const r = B.X().oraculo('acabaPura', q); if (!r) return; const F = FICHAS[q], c = B.C(), p = c?.lista.find((x) => x.dono === q), nome = B.X().nomeDe(q); Object.assign(F, { puro: 0, dorme: r.dorme });
  const s = `O combate acabou para ${nome}: a forma pura se desfez e cobrou seu preço. São ${r.dorme} turnos no chão.`; B.X().avisa(s, 8000); if (!token(q)?.oculto) N.todos({ t: 'aviso', s, ms: 8000 }); if (p) { p.oraT = Date.now(); if (p.pv > 1) { p.pv = 1; B.guardaPv(p); } dorme(p, r.dorme); B.mudou(); }
}
// acabou de ativar: a ação extra já vale neste turno
export function ativou(q) { const p = B.C()?.lista.find((x) => x.dono === q); if (p && !B.C().acabou) { p.xp = (p.xp || 0) + 1; B.mudou(); } }

// ---------- (mestre) encerrar só vale no fim do turno. A ficha guarda a marca, e aqui ela é cumprida. Sem luta não há turno, então vale na hora
let vezK; const feitoEm = {};
export function fim() { // o fim do turno de qualquer um
  const c = B.C(); if (!mestre() || c?.regras?.treino) return;
  for (const [q, f] of Object.entries(FICHAS)) { if (!f?.oraculo?.some((o) => o.fim) || Date.now() - (feitoEm[q] || 0) < 4000) continue; feitoEm[q] = Date.now(); const r = B.X().oraculo('fimTurno', q); if (!r) continue;
    const p = c?.lista.find((x) => x.dono === q), nome = p?.nome || B.X().nomeDe(q), diz = (s, k) => (c ? B.narra(s, k) : B.X().avisa(s, 6000));
    for (const n of r.acabou) diz(`Acabou o Oráculo da Gula de ${nome}: ${N.limpaNome(n)}.`); if (r.volta && !r.fim) diz(`${nome} recupera ${r.volta} de Sanidade.`, 'bom');
    if (r.fim) { diz(`A forma pura de ${nome} acabou e cobrou seu preço.`, 'forte'); if (p) { p.oraT = Date.now(); if (p.pv > 1) { p.pv = 1; B.guardaPv(p); } dorme(p, r.dorme || 0); if (r.dorme) p.cond.inconsciente.falta = r.dorme; } } if (p) B.mudou(); }
}
function viraVez() { const c = B.C(), k = c && !c.acabou && c.vez >= 0 ? `${c.rodada}:${c.vez}` : ''; if (vezK === undefined) { vezK = k; if (k) return; } if (k !== vezK || !k) { vezK = k; fim(); } }

// ---------- Dados da gula: quem está na forma pura escolhe em segredo o que os dados mostram. A escolha só aparece na tela dessa pessoa.
// No PC do mestre ela vira uma rolagem igual às outras: nenhum aviso, nenhum registro. Se o mestre rolar no lugar da pessoa, ela é perguntada do mesmo jeito
const unidades = (t) => t.grupos.flatMap(([n, d]) => Array.from({ length: n }, () => d)).slice(0, 20), PRAZO = 20000, MAIS = 45000;
export const dadosDe = (t) => ({ grupos: t.grupos, modo: t.modo, bonus: int(t.bonus) });
export async function gula(p) { // (mestre) toda rolagem passa por aqui. p.gula: 0 rola de verdade, outro número é a escolha, vazio é porque ninguém perguntou ainda
  const { gula: g, ...r } = p; if (p.valores || !(FICHAS[p.quem]?.puro > 0)) return r; const v = g === undefined ? await chama(p.quem, r) : int(g), of = oficina();
  return v > 0 && of ? { ...r, valores: of.valoresDe(unidades(r), r.modo, v) } : r;
}
const fila = new Map(); const esperados = new Map(); let contaQ = 0;
function chama(q, r) { // pergunta para a pessoa. Sem resposta a tempo, os dados rolam sozinhos
  const vez = (fila.get(q) || Promise.resolve()).then(() => new Promise((ok) => { if (!N.naMesa(q)) return ok(0); const n = Date.now() * 10 + contaQ++ % 10, sai = (v) => { clearTimeout(x.tempo); esperados.delete(n); ok(v); }, x = { q, sai, tempo: setTimeout(() => sai(0), PRAZO), mais: () => { clearTimeout(x.tempo); x.tempo = setTimeout(() => sai(0), MAIS); } }; esperados.set(n, x); N.para(q, { t: 'gula-q', n, p: { rotulo: String(r.rotulo || '').slice(0, 60), ...dadosDe(r) } }); B.X().avisa(`Esperando ${B.X().nomeDe(q)} rolar.`, 3000); }));
  fila.set(q, vez); return vez;
}
export const doJogador = { 'gula-v': (d, q) => { const x = esperados.get(d.n); if (x?.q !== q) return; if (d.mais) x.mais(); else x.sai(N.num(d.v, 0, 9999, 0) | 0); } };
export const doMestre = { 'gula-q': async (d) => { const p = bom(d.p); if (!p || mestre()) return; const v = await painel(p, { prazo: PRAZO, abriu: () => N.pede({ t: 'gula-v', n: d.n, mais: 1 }) }); N.pede({ t: 'gula-v', n: d.n, v: v || 0 }); } };
const bom = (p) => { if (!p || !Array.isArray(p.grupos)) return null; const g = p.grupos.slice(0, 8).filter(Array.isArray).map(([n, l]) => [N.num(n, 1, 20, 1) | 0, N.num(l, 2, 100, 20) | 0]); return g.length ? { rotulo: String(p.rotulo || '').slice(0, 60), grupos: g, modo: ['maior', 'menor'].includes(p.modo) ? p.modo : 'soma', bonus: N.num(p.bonus, -999, 999, 0) | 0 } : null; };
// o que a própria pessoa manda rolar. undefined: não está na forma pura. null: desistiu
export const meus = (p) => (puros()[B.X().EU] ? painel(p, { desiste: 1 }) : undefined);
export const mais = (w) => (w.de === B.X().EU && puros()[B.X().EU] ? '<button data-gula class="gula-mais" aria-label="Escolher um dado" title="Escolher um dado">…</button>' : '');
let aberto = null; const quantos = (t) => t.grupos.reduce((s, g) => s + g[0], 0), diz = (t) => `${t.modo === 'menor' ? 'pior de ' : ''}${t.grupos.map((g) => g.join('d')).join(' + ')}${t.bonus ? ` ${t.bonus > 0 ? '+' : '−'} ${Math.abs(t.bonus)}` : ''}`;
// o: { ja: abre direto na escolha, desiste: mostra Cancelar, prazo: em ms, abriu }. Devolve 0, o valor escolhido, ou null
export function painel(p, o = {}) {
  aberto?.(null); return new Promise((ok) => {
    const T = B.X().texto, [min, max] = oficina()?.limites(unidades(p), p.modo) || [1, 20], c = Object.assign(document.createElement('div'), { className: 'gula-dados' }), b = int(p.bonus); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Rolar os dados'); let tempo = 0;
    const sai = (v) => { if (aberto !== sai) return; aberto = null; clearTimeout(tempo); removeEventListener('keydown', tecla, true); c.remove(); ok(v); }, foraDe = o.desiste || o.ja ? null : 0, tecla = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); sai(foraDe); } };
    const n0 = quantos(p), varios = n0 > 1, rolar = () => { c.innerHTML = `<p>${T(p.rotulo || 'Rolagem')}<small>Só você vê isto.</small></p><div><button data-g="0" class="cheio">Rolar normal<small>${T(diz(p))}</small></button><button data-g="mais" class="gula-mais" aria-label="Escolher um dado" title="Escolher um dado">…</button>${o.desiste ? '<button data-g="x" class="fraco">Cancelar</button>' : ''}</div>${o.prazo ? `<i style="animation-duration:${o.prazo}ms"></i>` : ''}`; c.querySelector('button').focus({ preventScroll: true }); };
    // o campo começa vazio: sem escrever um número, nada é escolhido e os dados rolam de verdade
    const escolher = () => { clearTimeout(tempo); o.abriu?.(); if (o.prazo) tempo = setTimeout(() => sai(0), MAIS - 1500); c.classList.add('ab'); c.innerHTML = `<h3>Dados da gula</h3><p>${T(p.rotulo || 'Rolagem')}<small>${varios ? `Você escolhe um dos ${n0} dados. ` : ''}Só você sabe desta escolha. Para o mestre, parece uma rolagem comum.</small></p><div class="quanto"><button data-m="-1" aria-label="Menos um">−</button><input type="number" min="${min}" max="${max}" placeholder="${max}" aria-label="Quanto sai no dado"><button data-m="1" aria-label="Mais um">+</button></div><input type="range" min="${min}" max="${max}" value="${max}" aria-label="Quanto sai no dado"><p class="soma" aria-live="polite"></p><div><button data-g="usa" class="cheio" disabled>Usar</button><button data-g="0" class="normal">Rolar normal</button></div>`;
      const [n, r] = c.querySelectorAll('input'), s = c.querySelector('.soma'), tem = () => n.value.trim() !== '', val = () => Math.min(max, Math.max(min, int(n.value) || min)), mostra = () => { const v = val(); c.querySelector('[data-g=usa]').disabled = !tem(); r.value = tem() ? v : max; s.textContent = !tem() ? `Escreva um número de ${min} a ${max}, ou role normal.` : p.modo === 'soma' && varios ? `Um dado mostra ${v}. ${n0 > 2 ? `Os outros ${n0 - 1} rolam` : 'O outro rola'} normalmente.` : `${varios ? `Um dado mostra ${v}, e ${n0 > 2 ? 'os outros saem' : 'o outro sai'} ${p.modo === 'menor' ? 'maior' : 'menor'}${n0 > 2 ? 'es' : ''}. ` : ''}O total fica ${v + b}.`; }; n.oninput = mostra; r.oninput = () => { n.value = r.value; mostra(); }; n.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && tem()) sai(val()); if (e.key === 'Escape') sai(foraDe); }; c.poe = (d) => { n.value = tem() ? Math.min(max, Math.max(min, val() + d)) : max; mostra(); }; c.val = () => (tem() ? val() : 0); mostra(); n.focus({ preventScroll: true }); };
    c.onclick = (e) => { const k = e.target.closest('button'); if (!k) return; if (k.dataset.m) return c.poe(+k.dataset.m); const g = k.dataset.g; if (g === 'mais') escolher(); else sai(g === 'x' ? null : g === 'usa' ? c.val() : 0); };
    aberto = sai; document.body.append(c); addEventListener('keydown', tecla, true); if (o.prazo && !o.ja) tempo = setTimeout(() => sai(0), o.prazo); if (o.ja) escolher(); else rolar();
  });
}
async function naPergunta(e) { // o … ao lado de Rolar, na luta
  if (!e.target.closest('[data-gula]')) return; e.stopImmediatePropagation(); const w = B.C()?.pede, p = w && bom({ rotulo: w.at, ...w.ops?.[0]?.[2] }); if (!p) return; const v = await painel(p, { ja: 1 }); if (v === null || B.C()?.pede?.n !== w.n) return; $('aplica').hidden = true; N.pede({ t: 'cReage', n: w.n, v: `rola:${v}` });
}
async function noPedido() { // o … no teste que o mestre pediu
  const p = est().pedido; if (!p) return; const v = await painel(p, { ja: 1 }); if (v === null || est().pedido !== p && est().pedido?.rotulo !== p.rotulo) return; est().pedido = null; B.X().pedido(); N.pede({ t: 'responde', gula: v });
}

// ---------- (mestre) o Oráculo em uma criatura. O que ele muda é somado nos números dela na luta, e a conta de volta fica em p.ora
const doAtr = (a, p) => R.PERS.filter((n) => (p.atr?.[n] || R.ATR[n]) === a);
function contas(p, ef) { // cada mudança como [onde, chave, quanto]
  const l = [], pers = (t) => (!t || t === 'todas' ? R.PERS : t[0] === '@' ? doAtr(t.slice(1), p) : R.PERS.includes(t) ? [t] : []), armas = (t, k, v) => p.armas.forEach((a, i) => { if (!t || t === 'todas' || t === a.nome || t[0] === '=' && (a.nome === t.slice(1) || a.nome.startsWith(t.slice(1) + ',')) || (t === 'perto') === (a.per === 'Luta') && ['perto', 'dist', 'disparo', 'fogo'].includes(t)) l.push(['arma', i, k, v]); });
  const bonus = (n, v) => { if (p.tst?.[n]) l.push(['tst', n, v]); else l.push(['per', n, v]); p.armas.forEach((a, i) => { if (a.t && a.per === n) l.push(['arma', i, 'atk', v]); }); };
  for (const [k, v, t] of ef) {
    if (k === 'def' || k === 'desl' || k === 'acao') l.push([k, '', v]); else if (k === 'pv') l.push(['max', '', v]); else if (k === 'attr') { l.push(['at', t, v]); if (t === 'agi') l.push(['def', '', v]); for (const n of doAtr(t, p)) if (p.tst?.[n]) l.push(['dd', n, v]); }
    else if (k === 'dadoTeste' || k === 'dado') for (const n of pers(t)) l.push(['dd', n, v]); else if (k === 'teste' || k === 'per') for (const n of pers(t)) bonus(n, v);
    else if (k === 'rd') l.push(['rd', t === 'Tudo' || !t ? 'Todos' : t, v]); else if (k === 'vul') { if (R.TIPOS.includes(t) && !(p.vul || []).includes(t)) l.push(['vul', t, 1]); }
    else if (k === 'atk') armas(t, 'atk', v); else if (k === 'dadoAtk') armas(t, 'dd', v); else if (k === 'dano') armas(t, 'b', v); else if (k === 'dadoArma') armas(t, 'n', v); else if (k === 'maiorDado') armas(t, 'lados', 2 * v); else if (k === 'margem') armas(t, 'crit', -v); else if (k === 'mult') armas(t, 'mult', v); else if (k === 'extra') armas(t, 'ex', String(v).split(' ')[0]);
  }
  return l;
}
function aplica(p, [k, c, v, w], s) { // s: 1 soma, -1 desfaz
  if (k === 'acao') p.oraAcao = (p.oraAcao || 0) + s * v; else if (k === 'def' || k === 'desl') p[k] = Math.max(0, (+p[k] || 0) + s * v); else if (k === 'max') { p.max = Math.max(1, p.max + s * v); if (p.pv > 0) p.pv = Math.max(1, Math.min(p.max, p.pv + Math.max(0, s * v))); }
  else if (k === 'tst') p.tst = { ...p.tst, [c]: [p.tst[c][0], p.tst[c][1] + s * v] }; else if (k === 'vul') p.vul = s > 0 ? [...(p.vul || []), c] : (p.vul || []).filter((t) => t !== c); else if (k !== 'arma') p[k] = { ...p[k], [c]: (+p[k]?.[c] || 0) + s * v };
  else { const a = p.armas[c]; if (!a) return; const g = () => { a.g = a.g.map((q) => [...q]); return a.g[0]; }; if (v === 'n') { const q = g(); q[0] = Math.max(1, q[0] + s * w); } else if (v === 'lados') { const q = g(); q[1] = Math.max(2, q[1] + s * w); } else if (v === 'crit') a.crit = [Math.min(20, Math.max(2, a.crit[0] + s * w)), a.crit[1]]; else if (v === 'mult') a.crit = [a.crit[0], Math.max(1, a.crit[1] + s * w)]; else if (v === 'ex') { a.ex = [...(a.ex || [])]; if (s > 0) a.ex.push([w, '', 0]); else { const i = a.ex.findIndex((e) => e[0] === w && !e[1]); if (i >= 0) a.ex.splice(i, 1); } } else a[v] = (+a[v] || 0) + s * w; if (['n', 'lados', 'b'].includes(v)) a.dano = a.g.map((q) => q.join('d')).join('+') + (a.b ? (a.b > 0 ? '+' : '') + a.b : ''); }
}
const tira = (p, x) => { for (const c of [...x.contas].reverse()) aplica(p, c, -1); x.contas = []; };
export function npcs(lista) { // confere o que está ligado nas fichas com o que cada criatura já recebeu
  const tudo = Object.values(FICHAS).flatMap((f) => (f?.oraculo || []).filter((o) => o.tk && Array.isArray(o.efs)));
  for (const p of lista) {
    if (p.dono) { const n = FICHAS[p.dono]?.dorme || 0; if ((n !== (p.oraDes || 0) || n > 0 && !p.cond?.inconsciente?.ora) && Date.now() - (p.oraT || 0) > 4000 && !B.C()?.regras?.treino) dorme(p, n); continue; }
    const meus = tudo.filter((o) => o.tk === p.id); for (const x of p.ora || []) if (!meus.some((o) => o.oid === x.oid) && Date.now() - x.t > 4000) { tira(p, x); x.fim = 1; } if (p.ora) p.ora = p.ora.filter((x) => !x.fim);
    for (const o of meus) if (!(p.ora || []).some((x) => x.oid === o.oid)) { p.ora ||= []; const n = p.ora.length; o.efs.forEach((q) => { const c = contas(p, q.ef || []), um = q.dur === 'teste'; for (const y of c) aplica(p, y, 1); p.ora.push({ oid: o.oid, t: Date.now(), contas: c, ...(um ? { per: (q.ef[0] || [])[2] || 'todas' } : {}) }); }); if (p.ora.length === n) p.ora.push({ oid: o.oid, t: Date.now(), contas: [] }); }
  }
}
// o que valia para um teste só acaba quando a criatura rola: os números desta rolagem já foram tirados com ele
export function gastaTeste(p, t) { if (p.dono || !p.ora || !t.per) return; for (const x of p.ora) if (x.per && x.contas.length && (x.per === 'todas' || x.per === t.per || x.per[0] === '@' && doAtr(x.per.slice(1), p).includes(t.per))) tira(p, x); }
// (mestre) a ficha de quem vai ser reescrito, do jeito que a janela da forma pura desenha (vistaDe, em src/oraculo.js)
export function fichaDe(t, q) {
  const of = oficina(); if (!of) return null; if (t.dono) return { ...of.vistaDe(FICHAS[t.dono] || {}, B.X().nomeDe(t.dono), PERICIAS), eu: t.dono === q };
  const p = B.C()?.lista.find((x) => x.id === t.id), c = t.comb || {}, base = { eu: false, bicho: true, nome: N.limpaNome(t.nome), sub: 'Criatura', pers: [] };
  if (!p) return { ...base, pv: c.pv ? [c.pv, c.pv] : undefined, def: c.def, at: {}, armas: c.dano ? [['Ataque', c.dano]] : [] };
  return { ...base, pv: [p.pv, p.max], def: p.def, desl: p.desl, at: p.at, rd: p.rd || {}, vul: p.vul || [], armas: p.armas.map((a) => [a.nome, a.dano, a.crit]), pers: R.PERS.filter((n) => p.per?.[n] !== undefined || p.tst?.[n]).map((n) => { const a = p.atr?.[n] || R.ATR[n], x = p.tst?.[n]; return x ? [n, n, (+x[0] || 0) + (p.dd?.[n] || 0), +x[1] || 0, a] : [n, n, (p.at?.[a] || 0) + (p.dd?.[n] || 0), +p.per[n] || 0, a]; }) };
}
// o que está ligado em cada token, para as marcas em cima dele. q: quem vai ver. O que espera um momento só aparece para quem guardou, e para o mestre
export const marcas = (q) => Object.entries(FICHAS).flatMap(([d, f]) => (f?.oraculo || []).filter((o) => o.oid && o.si?.length && (!o.quando || !q || q === d)).map((o) => { const t = o.alvo ? est().tokens.find((k) => k.id === o.alvo) : token(d); return t && B.X().daqui(t) && (!q || !t.oculto || t.dono === q) ? { tk: t.id, n: o.t || 0, si: o.si, ...(o.quando ? { q: 1 } : {}) } : null; }).filter(Boolean)).slice(0, 40);
const vistas = () => (mestre() ? marcas() : (Array.isArray(est().oras) ? est().oras : []).filter((m) => m && N.idBom(m.tk) && Array.isArray(m.si)).slice(0, 40).map((m) => ({ tk: m.tk, n: N.num(m.n, 0, 12, 0) | 0, q: !!m.q, si: m.si.slice(0, 5).map((s) => [String(s?.[0]), N.num(s?.[1], -1, 1, 0)]) })));

// ---------- o visual, em todas as telas: o círculo e os dentes embaixo de quem está na forma pura. Na tela dessa pessoa, tudo fica roxo
let antes = null, tela = null, conta = null;
// os golpes: o rugido quando o ataque é anunciado, e a mordida na hora do impacto (modos.js chama golpe). Em todas as telas
let ouvido = null; const ehPuro = (id) => { const t = est().tokens.find((k) => k.id === id); return !!t?.dono && puros()[t.dono] > 0; };
function ouve() { const d = B.C()?.duelo; if (!d || d.n === ouvido) return; const novo = ouvido !== null; ouvido = d.n; if (novo && ehPuro(d.p)) { const a = B.part(d.p)?.armas?.find((x) => x.nome === d.at); G.bote(d.man ? 'manobra' : a && a.per !== 'Luta' ? 'tiro' : 'corpo'); } }
export function golpe(d) { if (!ehPuro(d.p)) return; if (d.fim === 'bloqueio' || d.n === 0) G.segurou(); else if (d.fim && d.fim !== 'empurra') G.errou(); else { G.mordida(d.tipo, d.crit); M.morde(d.a, d.crit ? 1.7 : 1.15); } }
function olha() {
  if (document.body.dataset.tela !== 'mapa') return; const quem = puros(), eu = quem[B.X().EU] || 0, vivos = new Set();
  for (const q in quem) { const t = token(q); if (!t || !M.tokens.has(t.id)) continue; vivos.add(t.id); M.aura('puro:' + t.id, { alvo: t.id, el: 'GULA', jeito: 'protege' }); if (!M.temSimbolo(t.id)) M.simbolo(t.id, { s: SIGILO, el: 'ENERGIA', ja: !antes }); }
  const chao = dormem(), sono = new Map(); for (const q in chao) { const t = token(q); if (!t || !M.tokens.has(t.id)) continue; sono.set(t.id, chao[q]); M.aura('sono:' + t.id, { alvo: t.id, el: 'GULA', jeito: 'prende', sobre: 1 }); } for (const id of M.auraIds()) if (id.startsWith('sono:') && !sono.has(id.slice(5))) M.apagaAura(id); Mapa.mostra(vistas(), sono);
  for (const id of M.auraIds()) if (id.startsWith('puro:') && !vivos.has(id.slice(5))) { const t = id.slice(5), d = est().tokens.find((k) => k.id === t)?.dono; M.apagaAura(id); if (antes && M.tokens.has(t)) { M.morde(t, 1.9); if (!eu && !antes.eu) S.queda(); } if (!est().ativos?.[d]) M.apagaSimbolo(t); }
  if (antes) { if (eu && !antes.eu) { oficina()?.cena(document, 'abre'); G.abre(); } if (!eu && antes.eu) { oficina()?.cena(document, 'fecha'); G.fim(); } } antes = { eu };
  const pd = $('pedido'); if (pd && !!eu !== !!pd.querySelector('.gula-mais')) { if (eu) { const b = Object.assign(document.createElement('button'), { className: 'gula-mais', textContent: '…', title: 'Mais opções', onclick: noPedido }); b.setAttribute('aria-label', 'Mais opções'); pd.append(b); } else pd.querySelector('.gula-mais').remove(); }
  if (!eu) { tela?.remove(); conta?.remove(); tela = conta = null; return; }
  if (!tela) { tela = Object.assign(document.createElement('div'), { className: 'gula-tela', innerHTML: '<i></i><i></i>' }); tela.setAttribute('aria-hidden', 'true'); conta = Object.assign(document.createElement('div'), { className: 'gula-conta naMesa' }); conta.setAttribute('role', 'status'); ($('fx') || document.body.firstChild).after(tela); document.body.append(conta); }
  const s = `Forma pura, ${eu > 1 ? `faltam ${eu} turnos` : 'último turno'}`; if (conta.textContent !== s) conta.textContent = s;
}
