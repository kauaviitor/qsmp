// As regras do combate, só contas: nada de tela aqui. As páginas são do livro de regras, versão 1.3.
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
export const ATR = { Luta: 'for', Pontaria: 'agi', Iniciativa: 'agi', Reflexos: 'agi', Fortitude: 'vig', Vontade: 'pre', Medicina: 'int', 'Enganação': 'pre' }, PERS = Object.keys(ATR);
export const TIPOS = ['Balístico', 'Corte', 'Impacto', 'Perfuração', 'Fogo', 'Frio', 'Químico', 'Eletricidade', 'Mental', 'Sangue', 'Morte', 'Conhecimento', 'Energia', 'Medo'];

// ---------- condições (p. 310 e 311). ataque e tudo: dados a mais ou a menos; def: na Defesa; desl: multiplica o deslocamento
export const COND = {
  abalado: { nome: 'Abalado', tudo: -1, vira: 'apavorado' }, apavorado: { nome: 'Apavorado', tudo: -2 },
  agarrado: { nome: 'Agarrado', desprevenido: 1, desl: 0, ataque: -1 }, agarrando: { nome: 'Agarrando', desl: 0 },
  atordoado: { nome: 'Atordoado', desprevenido: 1, sem: 1 }, caido: { nome: 'Caído', luta: -2, defPerto: -5, defLonge: 5, rasteja: 1 },
  cego: { nome: 'Cego', desprevenido: 1, desl: .5, agi: -2, for: -2 }, debilitado: { nome: 'Debilitado', agi: -2, for: -2, vig: -2, vira: 'inconsciente' },
  desprevenido: { nome: 'Desprevenido', desprevenido: 1 }, chamas: { nome: 'Em chamas' }, enjoado: { nome: 'Enjoado', uma: 1 },
  enredado: { nome: 'Enredado', desl: .5, def: -2, ataque: -1 }, exausto: { nome: 'Exausto', agi: -2, for: -2, vig: -2, desl: .5, def: -2, vira: 'inconsciente' },
  fatigado: { nome: 'Fatigado', agi: -1, for: -1, vig: -1, def: -2, vira: 'exausto' }, fraco: { nome: 'Fraco', agi: -1, for: -1, vig: -1, vira: 'debilitado' },
  imovel: { nome: 'Imóvel', desl: 0 }, inconsciente: { nome: 'Desacordado', indefeso: 1, sem: 1 }, lento: { nome: 'Lento', desl: .5 },
  ofuscado: { nome: 'Ofuscado', ataque: -1 }, paralisado: { nome: 'Paralisado', indefeso: 1, desl: 0, sem: 1 }, pasmo: { nome: 'Pasmo', sem: 1 },
  folego: { nome: 'Sem fôlego', tudo: -1 }, sangrando: { nome: 'Sangrando' }, erosao: { nome: 'Em erosão' }, surpreendido: { nome: 'Surpreendido', desprevenido: 1, sem: 1 }, vulneravel: { nome: 'Vulnerável', def: -2 },
  cobertura: { nome: 'Com cobertura', def: 5, lugar: 1 }, camuflado: { nome: 'Camuflado', falha: 20, lugar: 1 }, alto: { nome: 'Em lugar alto', ataque: 1, lugar: 1 },
  investiu: { nome: 'Investiu', def: -5, oculta: 1 }, mirou: { nome: 'Mirando', oculta: 1 },
};
export const temCond = (p, k) => !!p?.cond?.[k];
export function efeito(p) { // tudo o que as condições somam agora
  const e = { tudo: 0, ataque: 0, luta: 0, agi: 0, for: 0, int: 0, pre: 0, vig: 0, def: 0, defPerto: 0, defLonge: 0, desl: 1, falha: 0, desprevenido: false, indefeso: false, sem: false, uma: false, rasteja: false };
  for (const k in p.cond || {}) { const c = COND[k]; if (!c) continue; for (const i of ['tudo', 'ataque', 'luta', 'def', 'defPerto', 'defLonge']) e[i] += c[i] || 0; for (const i of ['agi', 'for', 'int', 'pre', 'vig']) e[i] = Math.min(e[i], c[i] || 0); if (c.desl !== undefined) e.desl = Math.min(e.desl, c.desl); e.falha = Math.max(e.falha, c.falha || 0); for (const i of ['desprevenido', 'indefeso', 'sem', 'uma', 'rasteja']) if (c[i]) e[i] = true; }
  e.def += e.indefeso ? -10 : e.desprevenido ? -5 : 0; return e; }
export function ganha(p, k, ate) { // a mesma condição outra vez pode virar uma pior
  p.cond ||= {}; const c = COND[k]; if (!c) return null; if (p.cond[k] && c.vira) { delete p.cond[k]; return ganha(p, c.vira, ate); } p.cond[k] = ate || { ate: 'cena' }; return k; }
// a queda da forma pura do Oráculo (ora) só sai com true no fim: perde(p, 'inconsciente', true)
export const perde = (p, ...l) => { const todos = l.at(-1) === true; for (const k of l) if (k !== true && p.cond?.[k] && (todos || !p.cond[k].ora)) delete p.cond[k]; };
// { ate: 'fim' | 'ini', de: quem, falta: n }: acaba no fim ou no começo de um turno daquela pessoa
export function passaTempo(lista, quando, de) { for (const p of lista) for (const k in p.cond || {}) { const c = p.cond[k]; if (c?.ate !== quando || c.de !== de) continue; if (c.falta > 0) c.falta--; else delete p.cond[k]; } }

// ---------- dados. Com penalidade que passa do atributo, rola a mais e fica com o pior (p. 11)
export function dados(atr, mais = 0) { const v = atr + mais; if (v >= 1) return { n: Math.min(v, 12), modo: 'maior' }; const n = atr >= 1 ? atr + Math.abs(mais) : 2 + Math.max(0, -mais); return { n: lim(n, 2, 12), modo: 'menor' }; }
export function atributo(p, per, arma) { if (arma?.t) return arma.t[0]; if (p.tst?.[per]) return p.tst[per][0]; const a = p.at || {}; return arma?.agil ? Math.max(a.for || 0, a.agi || 0) : a[p.atr?.[per] || ATR[per]] || 0; }
export const bonus = (p, per, arma) => (arma?.t ? arma.t[1] : p.tst?.[per] ? p.tst[per][1] : p.per?.[per] || 0) + (arma?.atk || 0);
export function teste(p, per, mais = 0, arma) { const e = efeito(p), a = p.atr?.[per] || ATR[per], at = arma?.agil && (p.at.agi || 0) > (p.at.for || 0) ? 'agi' : a, soma = mais + (p.dd?.[per] || 0) + e.tudo + (e[at] || 0) + (per === 'Reflexos' && e.desprevenido ? -1 : 0); return { ...dados(atributo(p, per, arma), soma), bonus: bonus(p, per, arma), per }; }
export const media = (t) => { let s = 0; for (let k = 1; k <= 20; k++) s += t.modo === 'maior' ? 1 - ((k - 1) / 20) ** t.n : ((21 - k) / 20) ** t.n; return s + t.bonus; };

// ---------- o turno (p. 84 a 87): uma padrão e um movimento, em qualquer ordem. A padrão pode virar movimento
export const andaPor = (p) => { const e = efeito(p); return e.desl === 0 ? 0 : e.rasteja ? 1.5 : (p.desl || 9) * e.desl * (p.carga ? .5 : 1); }; // carga: está levando alguém nos braços
export function turno(p, dist = 0) { // dist: quanto já saiu do lugar em que começou o turno
  const e = efeito(p), passo = andaPor(p), pads = 1 + (p.xp || 0), movs = 1 + (p.xm || 0), pad = p.pad || 0, andou = dist > .4 ? Math.max(1, Math.ceil((dist - .05) / Math.max(p.passo || passo || 9, .1))) : 0, mov = (p.mov || 0) + andou;
  if (e.sem) return { passo, padrao: false, mov: 0, completa: false, max: 0, andou, sem: true };
  const uma = e.uma && !(p.xp || p.xm), padrao = pad < pads && (uma ? mov === 0 : mov <= movs + pads - pad - 1), sobra = uma ? (pad || mov ? 0 : 1) : Math.max(0, movs + pads - pad - mov);
  return { passo, padrao, mov: sobra, completa: !uma && !pad && !mov, max: passo * Math.max(0, uma ? (pad ? 0 : 1) - (p.mov || 0) : movs + pads - pad - (p.mov || 0)), andou, uma }; }

// ---------- ataque (p. 82, 85, 89 e 90)
export function modAtaque(p, a, at, o = {}) { // o: longe, engajado, flanco, investe
  const e = efeito(p), perto = at.per === 'Luta', l = [], poe = (n, s) => { if (n) l.push([n, s]); };
  if (!perto) { poe(o.longe ? -1 : 0, 'além do alcance'); poe(o.engajado && !temCond(p, 'mirou') && !at.certeiro ? -1 : 0, 'alvo em luta corpo a corpo'); } else { poe(o.flanco ? 1 : 0, 'flanqueando'); poe(e.luta, 'caído'); }
  poe(o.investe ? 1 : 0, 'investida'); poe(at.semProf ? -2 : 0, 'não sabe usar a arma'); poe(at.dd || 0, 'pela arma'); for (const k in p.cond || {}) if (COND[k]?.ataque) poe(COND[k].ataque, COND[k].nome.toLowerCase()); const GERAL = ['apavorado', 'abalado', 'folego'].filter((k) => temCond(p, k)); if (e.tudo) l.push([e.tudo, GERAL.map((k) => COND[k].nome.toLowerCase()).join(' e ') || 'abalado', 1]);
  const mais = l.reduce((s, [n, , geral]) => s + (geral ? 0 : n), 0); return { mais, motivos: l.map(([n, m]) => `${m} ${n > 0 ? '+' : '−'}${Math.abs(n)}d`) }; }
export function defesa(a, perto) { const e = efeito(a); return a.def + e.def + (perto ? e.defPerto : e.defLonge); }
// dois aliados em lados opostos do alvo
export const flanco = (p, a, q) => { const x = Math.atan2(p.y - a.y, p.x - a.x) - Math.atan2(q.y - a.y, q.x - a.x); return Math.abs(Math.atan2(Math.sin(x), Math.cos(x))) > Math.PI * .72; };
export function reduz(a, n, tipo, tirar = 0, fura = 0) { // o que sobra do dano depois da resistência. Vulnerável dobra (p. 180). fura: quanto da resistência a arma ignora
  if (a.imune?.includes(tipo)) return { n: 0, rd: n, imune: true, res: 0, blo: 0 }; const v = a.vul?.includes(tipo), t = v ? n * 2 : n, res = Math.min(t, Math.max(0, Math.max(a.rd?.[tipo] || 0, a.rd?.Todos || 0) - fura)), blo = Math.min(t - res, tirar); return { n: t - res - blo, rd: res + blo, vul: v, res, blo }; }
// a conta do dano por extenso, como '12 de Corte − 5 de resistência = 7'. partes: [{ tipo, n, ...o que reduz() deu }]. Vazia quando nada mudou o dano
export function contaDano(partes, o = {}) { // o.meia: enxame; o.vira: o mestre trocou o número
  const l = partes.filter((q) => q.bruto > 0), foi = l.reduce((s, q) => s + q.n, 0), fim = o.meia ? Math.floor(foi / 2) : foi, mudou = o.vira !== undefined && o.vira !== fim; if (!l.length || !(l.some((q) => q.rd || q.vul) || o.meia || mudou)) return '';
  const s = l.map((q) => `${q.bruto} de ${q.tipo || 'dano'}${q.imune ? ' (imune)' : `${q.vul ? ' × 2' : ''}${q.res ? ` − ${q.res} de resistência` : ''}${q.blo ? ` − ${q.blo} do bloqueio` : ''}`}`).join(' + ');
  return `${s} = ${foi}${o.meia ? `, metade = ${fim}` : ''}${mudou ? `, e o mestre deixou ${o.vira}` : ''}`; }
export const massivo = (a, n) => (n >= Math.ceil(a.max / 2) ? 15 + 2 * Math.floor(n / 10) : 0); // DT da Fortitude, ou 0 (p. 88)
// o golpe que atordoa (regra desta mesa): 70% da vida total em um ataque só. Vontade contra esta DT evita, e o Vigor fica com um dado a menos por 2 turnos
export const DT_ATORDOA = 18, pancada = (a, n) => n >= Math.ceil(a.max * .7);
export const dtMedicina = (a) => 20 + 5 * (a.salvo || 0); // p. 46

// ---------- manobras (p. 85): Luta contra Luta
export const MANOBRAS = { agarrar: ['Agarrar', 'prende o alvo'], derrubar: ['Derrubar', 'joga no chão'], empurrar: ['Empurrar', '1,5 m ou mais'], desarmar: ['Desarmar', 'a arma cai'] };
export const passos = (dif) => 1.5 * (1 + Math.floor(Math.max(0, dif) / 5));
