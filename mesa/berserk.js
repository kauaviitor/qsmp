// A forma pura do Oráculo da Gula (berserk) dentro da mesa: as 2 ações, a escolha dos dados, o desacordado no fim, o que o Oráculo muda em
// uma criatura e o visual. Os números da forma e a conta dos turnos moram em src/oraculo.js; quem chama as funções daqui são modos.js e magia.js.
import * as M from './mesa.js'; import * as S from './som.js'; import * as N from './rede.js'; import * as R from './regras.js'; import { FICHAS, PERICIAS } from './dados.js';
const SIGILO = '1c943bd1e3abbfa396575da60865e34c', ATR = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' }, $ = (i) => document.getElementById(i), int = (v) => Math.round(+v) || 0;
let B = null; // o que modos.js empresta: { X, C, pede, narra, guardaPv, mudou }
const est = () => B.X().est(), mestre = () => B.X().mestre(), token = (q) => est().tokens.find((t) => t.dono === q), oficina = () => { try { return parent.QSMP_ORACULO; } catch { return null; } };
export function liga(o) { B = o; setInterval(olha, 450); }
// quem está na forma pura e quantos turnos faltam. O mestre lê das fichas e manda para todos (vista, em app.js)
export const puros = () => (mestre() ? Object.fromEntries(Object.entries(FICHAS).filter(([, f]) => f?.puro > 0).map(([q, f]) => [q, f.puro])) : Object.fromEntries(Object.entries(est().puros || {}).filter(([q, n]) => N.idBom(q) && n > 0).slice(0, 12).map(([q, n]) => [q, N.num(n, 1, 99, 1) | 0])));

// ---------- (mestre) os turnos
function dorme(p, n) { // desacordado: pula a vez e deita o token, em modos.js. falta: só para mostrar quantos turnos ainda perde
  if (n > 0) { (p.cond ||= {}).inconsciente = { ate: 'cena', ora: 1, falta: n - 1 }; p.oraDes = n; } else if (p.oraDes) { p.oraDes = 0; R.perde(p, 'inconsciente'); B.narra(`${p.nome} acorda.`, 'bom'); } }
export function comeco(p) { // no começo da vez, depois de p.xp voltar a 0: um turno a menos em tudo o que é do Oráculo
  if (!p.dono || B.C()?.regras?.treino) return; const r = B.X().passou(p.dono) || []; p.oraT = Date.now();
  for (const n of r) B.narra(`Acabou o Oráculo da Gula de ${p.nome}: ${N.limpaNome(n)}.`);
  if (r.puro) p.xp = (p.xp || 0) + 1; if (r.fim) { B.narra(`A forma pura de ${p.nome} acabou e cobrou seu preço.`, 'forte'); if (p.pv > 1) { p.pv = 1; B.guardaPv(p); } } dorme(p, r.dorme || 0); }
// acabou de ativar: a ação extra já vale neste turno
export function ativou(q) { const p = B.C()?.lista.find((x) => x.dono === q); if (p && !B.C().acabou) { p.xp = (p.xp || 0) + 1; B.mudou(); } }

// ---------- (mestre) a manipulação de dados: quem está na forma pura escolhe o que saiu, ou deixa rolar
// null: a pessoa desistiu da ação. undefined: rola como sempre. Senão, o que entra na rolagem (e a pergunta de rolar não precisa aparecer)
export async function dado(p, t) {
  gastaTeste(p, t); if (!p.dono || !(FICHAS[p.dono]?.puro > 0)) return undefined; const l = t.grupos.flatMap(([n, d]) => Array.from({ length: n }, () => d)).slice(0, 20), soma = t.modo !== 'maior' && t.modo !== 'menor', min = soma ? l.length : 1, max = soma ? l.reduce((a, d) => a + d, 0) : l[0];
  const v = await B.pede({ de: N.naMesa(p.dono) ? p.dono : 'mestre', tipo: 'dado', p: p.id, a: p.id, at: t.rotulo, ops: [['ok', max, min, int(t.bonus)], ['rola']] }); if (!v) return null; if (v === 'rola') return {};
  const n = Math.min(max, Math.max(min, int(String(v).split(':')[1]))), sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); if (!soma) { const i = sorte(0, l.length - 1); return { valores: l.map((d, k) => (k === i ? n : t.modo === 'maior' ? sorte(1, n) : sorte(n, d))) }; }
  const x = l.map(() => 1); for (let falta = n - l.length, volta = 0; falta > 0 && volta < 5000; volta++) { const i = sorte(0, l.length - 1); if (x[i] < l[i]) { x[i]++; falta--; } } return { valores: x };
}
export function pergunta(w) { const T = B.X().texto, [, max, min, bonus] = (w.ops || []).find((o) => o[0] === 'ok') || [], a = int(max), b = int(min), m = int(bonus); return `<p>Forma pura: <b>${T(String(w.at || 'os dados'))}</b><small>Escolha o que sai nos dados, de ${b} a ${a}${m ? `. Depois entra ${m > 0 ? '+' : '−'}${Math.abs(m)}` : ''}.</small></p><div class="quanto"><button data-q="-1" aria-label="Menos um">−</button><input type="number" min="${b}" max="${a}" value="${a}" aria-label="Valor dos dados"><button data-q="1" aria-label="Mais um">+</button></div><div><button data-v="ok" class="cheio">Usar esse valor</button><button data-v="rola">Deixar rolar</button></div>`; }

// ---------- (mestre) o Oráculo em uma criatura. O que ele muda é somado nos números dela na luta, e a conta de volta fica em p.ora
const doAtr = (a, p) => R.PERS.filter((n) => (p.atr?.[n] || R.ATR[n]) === a);
function contas(p, ef) { // cada mudança como [onde, chave, quanto]
  const l = [], pers = (t) => (!t || t === 'todas' ? R.PERS : t[0] === '@' ? doAtr(t.slice(1), p) : R.PERS.includes(t) ? [t] : []), armas = (t, k, v) => p.armas.forEach((a, i) => { if (!t || t === 'todas' || t === a.nome || (t === 'perto') === (a.per === 'Luta') && ['perto', 'dist', 'disparo', 'fogo'].includes(t)) l.push(['arma', i, k, v]); });
  const bonus = (n, v) => { if (p.tst?.[n]) l.push(['tst', n, v]); else l.push(['per', n, v]); p.armas.forEach((a, i) => { if (a.t && a.per === n) l.push(['arma', i, 'atk', v]); }); };
  for (const [k, v, t] of ef) {
    if (k === 'def' || k === 'desl') l.push([k, '', v]); else if (k === 'pv') l.push(['max', '', v]); else if (k === 'attr') { l.push(['at', t, v]); if (t === 'agi') l.push(['def', '', v]); for (const n of doAtr(t, p)) if (p.tst?.[n]) l.push(['dd', n, v]); }
    else if (k === 'dadoTeste' || k === 'dado') for (const n of pers(t)) l.push(['dd', n, v]); else if (k === 'teste' || k === 'per') for (const n of pers(t)) bonus(n, v);
    else if (k === 'rd') l.push(['rd', t === 'Tudo' || !t ? 'Todos' : t, v]); else if (k === 'vul') { if (R.TIPOS.includes(t) && !(p.vul || []).includes(t)) l.push(['vul', t, 1]); }
    else if (k === 'atk') armas(t, 'atk', v); else if (k === 'dadoAtk') armas(t, 'dd', v); else if (k === 'dano') armas(t, 'b', v); else if (k === 'dadoArma') armas(t, 'n', v); else if (k === 'maiorDado') armas(t, 'lados', 2 * v); else if (k === 'margem') armas(t, 'crit', -v); else if (k === 'mult') armas(t, 'mult', v); else if (k === 'extra') armas(t, 'ex', String(v).split(' ')[0]);
  }
  return l;
}
function aplica(p, [k, c, v, w], s) { // s: 1 soma, -1 desfaz
  if (k === 'def' || k === 'desl') p[k] = Math.max(0, (+p[k] || 0) + s * v); else if (k === 'max') { p.max = Math.max(1, p.max + s * v); if (p.pv > 0) p.pv = Math.max(1, Math.min(p.max, p.pv + Math.max(0, s * v))); }
  else if (k === 'tst') p.tst = { ...p.tst, [c]: [p.tst[c][0], p.tst[c][1] + s * v] }; else if (k === 'vul') p.vul = s > 0 ? [...(p.vul || []), c] : (p.vul || []).filter((t) => t !== c); else if (k !== 'arma') p[k] = { ...p[k], [c]: (+p[k]?.[c] || 0) + s * v };
  else { const a = p.armas[c]; if (!a) return; const g = () => { a.g = a.g.map((q) => [...q]); return a.g[0]; }; if (v === 'n') { const q = g(); q[0] = Math.max(1, q[0] + s * w); } else if (v === 'lados') { const q = g(); q[1] = Math.max(2, q[1] + s * w); } else if (v === 'crit') a.crit = [Math.min(20, Math.max(2, a.crit[0] + s * w)), a.crit[1]]; else if (v === 'mult') a.crit = [a.crit[0], Math.max(1, a.crit[1] + s * w)]; else if (v === 'ex') { a.ex = [...(a.ex || [])]; if (s > 0) a.ex.push([w, '', 0]); else { const i = a.ex.findIndex((e) => e[0] === w && !e[1]); if (i >= 0) a.ex.splice(i, 1); } } else a[v] = (+a[v] || 0) + s * w; if (['n', 'lados', 'b'].includes(v)) a.dano = a.g.map((q) => q.join('d')).join('+') + (a.b ? (a.b > 0 ? '+' : '') + a.b : ''); }
}
const tira = (p, x) => { for (const c of [...x.contas].reverse()) aplica(p, c, -1); x.contas = []; };
export function npcs(lista) { // confere o que está ligado nas fichas com o que cada criatura já recebeu
  const tudo = Object.values(FICHAS).flatMap((f) => (f?.oraculo || []).filter((o) => o.tk && Array.isArray(o.efs)));
  for (const p of lista) {
    if (p.dono) { const n = FICHAS[p.dono]?.dorme || 0; if (n !== (p.oraDes || 0) && Date.now() - (p.oraT || 0) > 4000 && !B.C()?.regras?.treino) dorme(p, n); continue; }
    const meus = tudo.filter((o) => o.tk === p.id); for (const x of p.ora || []) if (!meus.some((o) => o.oid === x.oid) && Date.now() - x.t > 4000) { tira(p, x); x.fim = 1; } if (p.ora) p.ora = p.ora.filter((x) => !x.fim);
    for (const o of meus) if (!(p.ora || []).some((x) => x.oid === o.oid)) { p.ora ||= []; const n = p.ora.length; o.efs.forEach((q) => { const c = contas(p, q.ef || []), um = q.dur === 'teste'; for (const y of c) aplica(p, y, 1); p.ora.push({ oid: o.oid, t: Date.now(), contas: c, ...(um ? { per: (q.ef[0] || [])[2] || 'todas' } : {}) }); }); if (p.ora.length === n) p.ora.push({ oid: o.oid, t: Date.now(), contas: [] }); }
  }
}
// o que valia para um teste só acaba quando a criatura rola: os números desta rolagem já foram tirados com ele
function gastaTeste(p, t) { if (p.dono || !p.ora || !t.per) return; for (const x of p.ora) if (x.per && x.contas.length && (x.per === 'todas' || x.per === t.per || x.per[0] === '@' && doAtr(x.per.slice(1), p).includes(t.per))) tira(p, x); }
// (mestre) os números de quem vai ser editado, para a janela da forma pura
export function numerosDe(t, q) {
  const rd = (r) => Object.entries(r || {}).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join(', '), at = (a) => Object.keys(ATR).map((k) => `${k.toUpperCase()} ${a?.[k] ?? 0}`).join('  '), n = [], poe = (k, v) => { if (v !== undefined && v !== '' && v !== null) n.push([k, String(v).slice(0, 90)]); };
  if (t.dono) { const f = FICHAS[t.dono] || {}; poe('Vida', `${f.pv} de ${f.pvMax}`); poe('Sanidade', `${f.san} de ${f.sanMax}`); poe('Esforço', `${f.pe} de ${f.peMax}`); poe('Defesa', f.defesa); poe('Deslocamento', `${f.desl || 9} m`); poe('Atributos', at(f.attrs)); poe('Resistências', rd(f.rd)); poe('Ataques', (f.armas || []).map((a) => `${a.nome} ${a.dano}`).join(', ')); }
  else { const p = B.C()?.lista.find((x) => x.id === t.id), c = t.comb || {}; poe('Vida', p ? `${p.pv} de ${p.max}` : c.pv); poe('Defesa', p ? p.def : c.def); if (p) { poe('Deslocamento', `${p.desl} m`); poe('Atributos', at(p.at)); poe('Resistências', rd(p.rd)); poe('Fraquezas', (p.vul || []).join(', ')); poe('Ataques', p.armas.map((a) => `${a.nome} ${a.dano}`).join(', ')); } else poe('Dano', c.dano); }
  return { eu: t.dono === q, nome: N.limpaNome(t.nome), nums: n };
}

// ---------- o visual, em todas as telas: o círculo e os dentes embaixo de quem está na forma pura. Na tela dessa pessoa, tudo fica roxo
let antes = null, tela = null, conta = null;
function olha() {
  if (!B?.X() || document.body.dataset.tela !== 'mapa') return; const quem = puros(), eu = quem[B.X().EU] || 0, vivos = new Set();
  for (const q in quem) { const t = token(q); if (!t || !M.tokens.has(t.id)) continue; vivos.add(t.id); M.aura('puro:' + t.id, { alvo: t.id, el: 'GULA', jeito: 'protege' }); if (!M.temSimbolo(t.id)) M.simbolo(t.id, { s: SIGILO, el: 'ENERGIA', ja: !antes }); }
  for (const id of M.auraIds()) if (id.startsWith('puro:') && !vivos.has(id.slice(5))) { const t = id.slice(5), d = est().tokens.find((k) => k.id === t)?.dono; M.apagaAura(id); if (!est().ativos?.[d]) M.apagaSimbolo(t); }
  if (antes) { if (eu && !antes.eu) { oficina()?.cena(document, 'abre'); S.ritual('ENERGIA'); } if (!eu && antes.eu) { oficina()?.cena(document, 'fecha'); S.queda(); } } antes = { eu };
  if (!eu) { tela?.remove(); conta?.remove(); tela = conta = null; return; }
  if (!tela) { tela = Object.assign(document.createElement('div'), { className: 'gula-tela' }); tela.setAttribute('aria-hidden', 'true'); conta = Object.assign(document.createElement('div'), { className: 'gula-conta naMesa' }); conta.setAttribute('role', 'status'); ($('fx') || document.body.firstChild).after(tela); document.body.append(conta); }
  const s = `Forma pura, ${eu > 1 ? `faltam ${eu} turnos` : 'último turno'}`; if (conta.textContent !== s) conta.textContent = s;
}
