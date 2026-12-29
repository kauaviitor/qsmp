// O catálogo de habilidades para as criaturas do mestre: as das criaturas dos livros, os rituais, e os poderes de classe, trilha, gerais, de origem e paranormais.
// Os poderes vêm das tabelas da ficha (src/livros.js guarda a referência). Fora do site, sem a ficha por perto, ficam só as criaturas e os rituais.
import { RITUAIS } from './rituais.js'; import { CRIATURAS, LIVROS, chaveDe } from './criaturas.js';
const EL = { SANGUE: 'Sangue', MORTE: 'Morte', CONHECIMENTO: 'Conhecimento', ENERGIA: 'Energia', MEDO: 'Medo' }, porNome = (a, b) => a.n.localeCompare(b.n, 'pt');
export const ABAS = [['criaturas', 'Criaturas'], ['rituais', 'Rituais'], ['combatente', 'Combatente'], ['especialista', 'Especialista'], ['ocultista', 'Ocultista'], ['gerais', 'Gerais'], ['origens', 'Origens'], ['paranormal', 'Paranormais']];
// quanto custa usar, pelo que o texto diz. Quem não fala de ação nenhuma vale sempre
const custo = (t) => (/a[çc][ãa]o completa/i.test(t) ? 'C' : /a[çc][ãa]o padr[ãa]o/i.test(t) ? 'P' : /a[çc][ãa]o de movimento/i.test(t) ? 'M' : /uma rea[çc][ãa]o|como rea[çc][ãa]o/i.test(t) ? 'R' : /a[çc][ãa]o livre/i.test(t) ? 'L' : '');
function ficha() { for (const w of [() => parent, () => opener]) try { const c = w()?.QSMP_LIVROS?.catalogo; if (c) return c; } catch (e) { /* outra origem */ } return null; }

function deCriaturas() { const m = new Map(); for (const [grupo, l] of CRIATURAS) for (const b of l) for (const h of b.hab) { const k = `${h.n}|${h.a}|${h.t}|${JSON.stringify(h.r)}`, x = m.get(k); if (x) { if (!x.quem.includes(b.nome)) x.quem.push(b.nome); } else m.set(k, { id: `c:${chaveDe(b)}:${h.n}`, aba: 'criaturas', sub: grupo, n: h.n, quem: [b.nome], v: [{ a: h.a, t: h.t, r: h.r }], fonte: b.livro ? `${LIVROS[b.livro]}, página ${b.pag}` : '' }); }
  return [...m.values()].map(({ quem, ...x }) => ({ ...x, nota: quem.join(', ') })).sort((a, b) => porNome(a, b) || a.nota.localeCompare(b.nota, 'pt')); }
// cada versão do ritual vira uma escolha, com o texto só dela
function deRituais() { const nomes = /^(Discente|Verdadeiro)\b/; return RITUAIS.map((r) => { const [cab, ...ps] = r.t.split('\n\n'), exe = /Execução:\s*(\S+)/.exec(cab)?.[1] || '', a = /^rea/.test(exe) ? 'R' : /^livre/.test(exe) ? 'L' : /^mov/.test(exe) ? 'M' : /^comp/.test(exe) ? 'C' : 'P', linhas = cab.split('\n').filter((l) => !/^(Execução|Resistência):/.test(l)).join('. ');
  return { id: 'r:' + r.n, aba: 'rituais', sub: EL[r.e] || r.e, c: r.c, n: r.n, nota: `${EL[r.e] || r.e}, ${r.c}º círculo`, fonte: r.f || LIVROS.op, v: r.v.map(([nome, , d], i) => { const dela = i ? ps.find((p) => p.startsWith(nome)) || '' : '', cura = d?.[1] === 'cura', dado = d && !cura ? d[0] : '', per = /resistência para .?nenhuma/i.test(dela) ? '' : /Fortitude|Reflexos|Vontade/.exec(r.r)?.[0] || '';
    return { nome, a, t: [linhas + '.', ...ps.filter((p) => !nomes.test(p)), dela].filter(Boolean).join('\n\n'), ...(cura ? { cura: d[0] } : {}), r: dado || per ? { d: dado, tipo: EL[r.e] || 'Energia', per, dt: 0, metade: /metade|parcial/i.test(r.r), cond: [] } : null }; }) }; }).sort(porNome); }
const poder = (aba, sub, x, nota) => ({ id: `${aba}:${sub}:${x.nome}`, aba, sub, n: x.nome, nota, fonte: x.fonte || LIVROS.op, v: [{ a: custo(x.txt || ''), t: x.txt || '', r: null }] });
let feito = null;
export function catalogo() { if (feito) return feito; const f = ficha(), l = [...deCriaturas(), ...deRituais()];
  if (f) for (const c of f.HABCAT) if (Array.isArray(c.subs)) for (const s of c.subs) l.push(...s.items.map((x) => poder(c.key, s.nome, x, x.nex && x.nex !== '—' ? (/%/.test(x.nex) ? 'NEX ' : '') + x.nex : ''))); else l.push(...f.ORIGENS.filter((o) => o.poder).map((o) => poder(c.key, 'Poderes de origem', { nome: o.poder, txt: o.poderTxt, fonte: o.fonte }, o.nome)));
  if (f) feito = l; return l; }
