// Oráculo da Gula: ritual criado pela campanha, que muda as regras de outro ritual ou dá efeitos por 3 turnos.
// Aqui ficam o custo, os limites, a janela de escolha e o que é guardado. A ficha (Main.dc.html) e a mesa (pela ponte de
// mesa.js) usam o mesmo código. O texto do ritual está em mesa/rituais-novos.js, o visual em src/gula.css e mesa/berserk.js.
// Cada condição ligada é um efeito em ficha.ativos com "or":
//   { oid, circ, pago, turnos, para }  condição de quem usou o ritual. pago: a Sanidade gasta, para poder reverter
//   { oid, …, quando, guarda }         a mesma, esperando o gatilho: os efeitos ficam em guarda e os turnos ainda não contam
//   { oid, parte: 1 }                  outro efeito da mesma condição, que dura de outro jeito (vale para um teste só)
//   { oid, alvo: 1 }                   o efeito na ficha de outra pessoa. Acaba junto com a condição de quem usou
//   { espera: 1, turnos }              depois de reverter, o tempo até poder usar de novo
//   { puro: 1, turnos }                a forma pura (berserk)
//   { dorme: 1, turnos, novo }         desacordado, depois dela. novo: caiu fora da própria vez, então a primeira vez perdida ainda está por vir
import { el } from './janela.js';
import { escolhe as janelaDe } from './oraculo-janela.js';
import { lampejo } from './oraculo-visual.js';

export const NOME = 'Oráculo da Gula', PE = [1, 3, 6, 10], TURNOS = 3, ESPERA = 2, SIGILO = '0d399010965c12ca04bb04b7d63caeab';
// a forma pura, em um lugar só, para a mesa mudar quando quiser. cobra: editar nela ainda custa os PE e metade da Sanidade
export const PURA = { nome: 'Forma pura', circ: 5, turnos: 6, san: 10, pe: 5, pv: 2, desl: 16, atk: 5, acoes: 2, dorme: 4, cobra: true };
// quantos pontos a pessoa tem para montar o efeito, em si e em outra pessoa
export const PONTOS = { eu: 3, outro: 2 };
const ATR = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' }, lista = (v) => (Array.isArray(v) ? v : []), limpo = (t, n = 200) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
export const eh = (r) => !!r && [r.nome, r.base, r.n, r.b].some((n) => simples(n) === simples(NOME));
// metade da Sanidade atual, para baixo, e nunca menos de 1. Sem Sanidade, o preço é outro sacrifício
export const custoSan = (san) => (san > 0 ? Math.max(1, Math.floor(san / 2)) : 0);
export const daFicha = (f) => lista(f && f.ativos).filter((a) => a && a.or && !a.or.parte);
export const condicoes = (f) => daFicha(f).filter((a) => a.or.oid && !a.or.alvo);
const turnosDe = (f, k) => (daFicha(f).find((a) => a.or[k]) || { or: {} }).or.turnos || 0;
export const espera = (f) => turnosDe(f, 'espera'), puro = (f) => turnosDe(f, 'puro'), dorme = (f) => turnosDe(f, 'dorme');
// por que não dá para usar agora, ou nada
export function impede(f, circ) {
  const d = dorme(f), e = espera(f), n = condicoes(f).length; if (d) return `Você está desacordado. ${d > 1 ? `Faltam ${d} turnos` : 'Falta 1 turno'} para acordar.`;
  if (circ === PURA.circ) return puro(f) ? 'A forma pura já está ativa.' : ''; if (e && !puro(f)) return `Você reverteu o ${NOME}. Espere mais ${plural(e, 'rodada', 'rodadas')} para usar de novo.`;
  return n >= circ ? `O ${circ}º círculo aguenta ${plural(circ, 'condição ativa', 'condições ativas')} e você já tem ${n}. Encerre uma ou use um círculo maior.` : '';
}

// ---------- o que o Oráculo muda. Um catálogo só, para o estado normal e para a forma pura (a janela está em src/oraculo-janela.js)
// g: a aba. p: pontos, em você e em outra pessoa (0: não dá). c: a partir de qual círculo. eu e outro: os valores no estado normal
// pura: [mínimo, máximo, passo] na forma pura, onde não há pontos e cada mudança ocupa uma das que o círculo permite. cada: o preço vale por este tanto
// de: o que falta escolher (atributo, perícia, teste, tipo de dano, arma ou condição). t: texto livre, que o mestre aplica
export const GRUPOS = [['testes', 'Testes'], ['ataque', 'Ataque e dano'], ['corpo', 'Corpo e defesa'], ['acoes', 'Ações'], ['regras', 'Rituais e regras'], ['quando', 'Quando e quanto tempo']];
export const CONDS = { abalado: 'Abalado', caido: 'Caído', cego: 'Cego', chamas: 'Em chamas', enjoado: 'Enjoado', enredado: 'Enredado', fraco: 'Fraco', lento: 'Lento', ofuscado: 'Ofuscado', sangrando: 'Sangrando', vulneravel: 'Vulnerável' };
const q20 = (v) => `${sinal(v)}d20`;
export const OPCOES = {
  dado: { g: 'testes', n: 'Dados de um atributo', d: 'Rola mais ou menos d20 em tudo o que usa o atributo', p: [1, 1], cada: 1, eu: [1, 2, 3], outro: [-1, 1], pura: [-3, 3, 1], de: 'atr', f: (i, v) => `${q20(v)} de ${ATR[i.a]}`, ef: (i, v) => ['dadoTeste', v, '@' + i.a] },
  attr: { g: 'testes', n: 'Valor de um atributo', d: 'Muda o próprio atributo, e tudo o que depende dele', p: [0, 0], pura: [-3, 3, 1], de: 'atr', f: (i, v) => `${sinal(v)} de ${ATR[i.a]}`, ef: (i, v) => ['attr', v, i.a] },
  pericia: { g: 'testes', n: 'Bônus em uma perícia', d: 'Vale em todos os testes dela', p: [1, 1], max: 3, eu: [5], outro: [-5, 5], pura: [-10, 10, 5], de: 'per', f: (i, v) => `${sinal(v)} em ${i.per}`, ef: (i, v) => ['per', v, i.per] },
  dadoPer: { g: 'testes', n: 'Dados em uma perícia', d: 'Rola mais ou menos d20 só nela', p: [0, 0], pura: [-3, 3, 1], de: 'per', f: (i, v) => `${q20(v)} em ${i.per}`, ef: (i, v) => ['dado', v, i.per] },
  teste: { g: 'testes', n: 'Um teste só', d: 'Muda muito um teste, e some depois de usar', p: [2, 1], eu: [10], outro: [-5, 5], pura: [-10, 10, 5], de: 'teste', um: 1, f: (i, v) => `${sinal(v)} em um teste${i.per ? ' de ' + (ATR[i.per.slice(1)] || i.per) : ''}`, ef: (i, v) => (i.per && i.per[0] !== '@' ? ['per', v, i.per] : ['teste', v, i.per || 'todas']) },
  todos: { g: 'testes', n: 'Todos os testes', d: 'Um pouco em tudo o que a pessoa rolar', p: [2, 2], eu: [2], outro: [-2, 2], pura: [-10, 10, 1], f: (i, v) => `${sinal(v)} em todos os testes`, ef: (i, v) => ['teste', v, 'todas'] },
  dt: { pj: 1, g: 'testes', n: 'DT de rituais e habilidades', d: 'Quem resiste a eles precisa tirar mais, ou menos', p: [1, 1], c: 2, eu: [2], outro: [-2, 2], pura: [-10, 10, 1], f: (i, v) => `${sinal(v)} na DT de rituais e habilidades`, ef: (i, v) => ['dt', v, ''] },
  acerto: { g: 'ataque', n: 'Bônus para acertar', d: 'Em ataques com arma', p: [1, 1], eu: [2], outro: [-2, 2], pura: [-10, 10, 1], de: 'arma', f: (i, v) => `${sinal(v)} para acertar${comArma(i)}`, ef: (i, v) => ['atk', v, i.arma || 'todas'] },
  dadoAtk: { g: 'ataque', n: 'Dados para acertar', d: 'Rola mais ou menos d20 no ataque', p: [2, 2], c: 2, eu: [1], outro: [-1, 1], pura: [-3, 3, 1], de: 'arma', f: (i, v) => `${q20(v)} no ataque${comArma(i)}`, ef: (i, v) => ['dadoAtk', v, i.arma || 'todas'] },
  critico: { g: 'ataque', n: 'Acerto crítico', d: 'Quantos números a mais no dado valem crítico', p: [1, 1], cada: 1, eu: [1, 2], outro: [1, 2], pura: [-5, 5, 1], de: 'arma', f: (i, v) => `crítico ${Math.abs(v) > 1 ? Math.abs(v) + ' números' : '1 número'} mais ${v > 0 ? 'fácil' : 'difícil'}${comArma(i)}`, ef: (i, v) => ['margem', v, i.arma || 'todas'] },
  mult: { g: 'ataque', n: 'Multiplicador do crítico', d: 'De x2 para x3, por exemplo', p: [0, 0], pura: [-2, 2, 1], de: 'arma', f: (i, v) => `${sinal(v)} no multiplicador do crítico${comArma(i)}`, ef: (i, v) => ['mult', v, i.arma || 'todas'] },
  dano: { g: 'ataque', n: 'Dano', d: 'Em ataques com arma. Dano de ritual não muda', p: [2, 1], danos: { eu: ['+5', '+1d8'], outro: ['+3', '+1d4', '-3', '-1d4'], pura: ['+5', '+10', '+1d8', '+2d8', '+3d8', '+3d12', '-5', '-10', '-1d8', '-2d8'] }, de: 'arma' },
  passo: { g: 'ataque', n: 'Tamanho do dado de dano', d: 'd6 vira d8, d8 vira d10, e assim por diante', p: [1, 1], c: 2, eu: [1], outro: [-1, 1], pura: [-3, 3, 1], de: 'arma', f: (i, v) => `dado de dano ${Math.abs(v)} ${Math.abs(v) > 1 ? 'tamanhos' : 'tamanho'} ${v > 0 ? 'maior' : 'menor'}${comArma(i)}`, ef: (i, v) => ['maiorDado', v, i.arma || 'todas'] },
  maisDado: { g: 'ataque', n: 'Quantos dados de dano', d: '1d10 vira 2d10, por exemplo', p: [0, 0], pura: [-3, 3, 1], de: 'arma', f: (i, v) => `${sinal(v)} ${Math.abs(v) > 1 ? 'dados' : 'dado'} de dano${comArma(i)}`, ef: (i, v) => ['dadoArma', v, i.arma || 'todas'] },
  defesa: { g: 'corpo', n: 'Defesa', d: 'O número que os ataques precisam alcançar', p: [1, 1], eu: [3], outro: [-3, 3], pura: [-10, 10, 1], f: (i, v) => `${sinal(v)} de Defesa`, ef: (i, v) => ['def', v, ''] },
  vida: { g: 'corpo', n: 'Vida máxima', d: 'A vida atual sobe junto. Ao acabar, o que sobrar some', p: [1, 0], eu: [10], pura: [-30, 30, 5], f: (i, v) => `${sinal(v)} de vida máxima`, ef: (i, v) => ['pv', v, ''] },
  sanidade: { pj: 1, g: 'corpo', n: 'Sanidade máxima', d: 'Quanto ela aguenta ver', p: [0, 0], pura: [-10, 10, 1], f: (i, v) => `${sinal(v)} de Sanidade máxima`, ef: (i, v) => ['san', v, ''] },
  esforco: { pj: 1, g: 'corpo', n: 'PE máximos', d: 'O esforço que ela tem para gastar', p: [0, 0], pura: [-10, 10, 1], f: (i, v) => `${sinal(v)} PE no máximo`, ef: (i, v) => ['pe', v, ''] },
  resiste: { g: 'corpo', n: 'Resistência a dano', d: 'O mestre diz quanto', p: [2, 0], c: 2, livre: 100, eu: [], pura: [1, 20, 1], de: 'tipo', f: (i, v) => `resistência ${v} a ${i.tipo === 'Tudo' ? 'todo dano' : i.tipo}`, ef: (i, v) => ['rd', v, i.tipo] },
  fraqueza: { g: 'corpo', n: 'Fraqueza a um dano', d: 'Recebe o dobro desse tipo', p: [0, 2], c: 3, outro: [1], pura: [1, 1, 1], de: 'tipo', semTudo: 1, liga: 1, f: (i) => `fraqueza a ${i.tipo}`, ef: (i) => ['vul', 1, i.tipo] },
  desl: { g: 'acoes', n: 'Deslocamento', d: 'Quantos metros a pessoa anda por ação', p: [1, 1], cada: 3, un: ' m', eu: [3, 6, 9], outro: [-6, -3, 3, 6], pura: [-15, 15, 3], f: (i, v) => `${sinal(v)} m de deslocamento`, ef: (i, v) => ['desl', v, ''] },
  acao: { g: 'acoes', n: 'Ações por rodada', d: 'Uma ação padrão a mais, ou a menos, em cada turno', p: [3, 2], c: 3, eu: [1], outro: [-1], pura: [-1, 1, 1], f: (i, v) => `${v > 0 ? 'uma ação a mais' : 'uma ação a menos'} por rodada`, ef: (i, v) => ['acao', v, ''] },
  limite: { pj: 1, g: 'acoes', n: 'PE por turno', d: 'O limite de esforço em cada turno', p: [1, 1], c: 2, eu: [2], outro: [-2, 2], pura: [-10, 10, 1], f: (i, v) => `${sinal(v)} PE por turno`, ef: (i, v) => ['limPe', v, ''] },
  marca: { pj: 1, g: 'acoes', n: 'Condição ao acertar', d: 'Quem for acertado pela arma fica com a condição', p: [0, 0], pura: [1, 1, 1], de: 'cond', liga: 1, f: (i) => `quem for acertado fica ${CONDS[i.cond].toLowerCase()}`, ef: (i) => ['bate', null, i.cond] },
  mudaAcao: { g: 'acoes', n: 'Mudar o que uma ação faz', p: [2, 2], t: 'Qual ação, e o que muda nela' },
  habilidade: { g: 'regras', n: 'Mudar uma habilidade', p: [2, 2], t: 'Qual habilidade, e o que muda nela' },
  ritual: { g: 'regras', n: 'Mudar um ritual', p: [2, 2], t: 'Qual ritual, e o que muda nele', menos5: 1 },
  alvo: { g: 'regras', n: 'Mudar o alvo de um ritual', p: [2, 2], c: 2, t: 'Qual ritual, e quem passa a ser o alvo' },
  passa: { g: 'regras', n: 'Passar uma condição', p: [2, 2], c: 2, t: 'Qual condição, e para quem ela vai' },
  troca: { g: 'regras', n: 'Trocar ou anular um efeito', p: [2, 2], c: 3, t: 'Qual ritual, e qual efeito é trocado ou anulado' },
  lugar: { g: 'regras', n: 'Mudar alguém de lugar', p: [2, 2], c: 3, t: 'Quem muda, e para onde vai' },
  cria: { g: 'regras', n: 'Criar um objeto', p: [2, 2], c: 4, t: 'O que aparece' },
  invoca: { g: 'regras', n: 'Invocar uma criatura', p: [2, 2], c: 4, t: 'Qual criatura aparece' },
  tempo: { g: 'quando', n: 'Durar mais', d: `Além dos ${TURNOS} turnos de sempre`, p: [1, 1], c: 2, cada: 1, un: ' turno', eu: [1], outro: [1], pura: [1, 3, 1], dura: 1, f: (i, v) => `dura mais ${v > 1 ? v + ' turnos' : '1 turno'}` },
};
export const GATILHO = 1; // pontos para guardar o efeito até um momento. Na forma pura não custa nada
const menos = (t) => String(t).replace('-', '−'), nivel = (c) => Math.min(4, Math.max(1, Math.round(+c.circ) || 1)), sinal = (v) => (v > 0 ? '+' : '−') + Math.abs(v), int = (v) => Math.round(+v) || 0, comArma = (i) => (i.arma && i.arma !== 'todas' ? ' com ' + ({ perto: 'armas de perto', dist: 'armas de longe' }[i.arma] || i.arma.replace(/^=/, '')) : '');
export const opcao = (k) => (Object.hasOwn(OPCOES, k) ? OPCOES[k] : null);
// os valores que cabem: no estado normal, os da lista; na forma pura, a escala inteira
export const valoresDaOpcao = (k, c) => { const x = opcao(k); if (!x || x.t || x.danos) return []; if (!c.livre) return x[c.em] || []; const [a, b, p] = x.pura || [1, 0, 1], l = []; for (let v = a; v <= b; v += p) if (v) l.push(v); return l; };
export const danosDe = (c) => OPCOES.dano.danos[c.livre ? 'pura' : c.em] || [];
export const podeOpcao = (k, c) => { const x = opcao(k); return !!x && (c.livre ? !!(x.pura || x.danos || x.t) : x.p[c.em === 'eu' ? 0 : 1] > 0 && (x.c || 1) <= nivel(c)); };
export const custoDe = (i, em) => { const x = opcao(i.k); return x ? x.p[em === 'eu' ? 0 : 1] * (x.cada ? Math.max(1, Math.abs(int(i.v)) / x.cada) : 1) : 0; };
// quanto já foi usado e quanto há: pontos no estado normal, mudanças na forma pura
export const gasto = (c) => (c.livre ? lista(c.itens).length : lista(c.itens).reduce((s, i) => s + custoDe(i, c.em), 0) + (limpo(c.quando) ? GATILHO : 0));
export const tetoDe = (c) => (c.livre ? nivel(c) : PONTOS[c.em] || 0);
const chaveDe = (i) => i.k + '|' + ({ atr: i.a, per: i.per, teste: i.per, tipo: i.tipo, arma: i.arma, cond: i.cond }[(opcao(i.k) || {}).de] || '');
// confere a escolha. Devolve o que está errado, ou nada. A mesa do mestre usa a mesma conta no que chega do jogador
export function erroDe(c, f) {
  if (!c || typeof c !== 'object') return 'Escolha um efeito.'; if (c.puro) return ''; const eu = c.em === 'eu'; if (!eu && c.em !== 'outro') return 'Diga em quem é o efeito.'; if (!eu && !limpo(c.nome)) return 'Escreva em quem é o efeito.';
  if (c.livre && f && !puro(f)) return 'A edição livre só existe na forma pura.'; const l = lista(c.itens), ja = new Set(); if (!l.length) return c.livre ? 'Escolha pelo menos uma mudança.' : 'Escolha pelo menos um efeito.'; if (l.every((i) => i && i.k === 'tempo')) return 'Durar mais só vale junto de outro efeito.';
  for (const i of l) {
    const x = i && opcao(i.k); if (!x || !podeOpcao(i.k, c)) return `${x ? x.n + ' não vale' : 'Um dos efeitos não vale'} aqui.`; const v = i.v, ch = chaveDe(i); if (ja.has(ch)) return `${x.n}: o mesmo efeito foi escolhido duas vezes.`; ja.add(ch);
    if (x.t) { if (!limpo(i.txt)) return `${x.n}: escreva o que muda, com poucas palavras.`; continue; }
    if (x.danos ? !danosDe(c).includes(i.dano) : x.livre && !c.livre ? !(Number.isInteger(v) && v > 0 && v <= x.livre) : !valoresDaOpcao(i.k, c).includes(v)) return x.livre ? `${x.n}: escreva quanto o mestre liberou.` : `${x.n}: escolha quanto muda.`;
    if (x.de === 'atr' && !Object.hasOwn(ATR, i.a)) return `${x.n}: escolha o atributo.`; if (x.de === 'per' && !limpo(i.per, 40)) return `${x.n}: escolha a perícia.`; if (x.de === 'tipo' && (!limpo(i.tipo, 30) || x.semTudo && i.tipo === 'Tudo')) return `${x.n}: escolha o tipo de dano.`; if (x.de === 'cond' && !Object.hasOwn(CONDS, i.cond)) return `${x.n}: escolha a condição.`;
    if (!c.livre && x.max && l.filter((q) => q && q.k === i.k).length > x.max) return `${x.n}: no máximo ${x.max} de cada vez.`;
  }
  const g = gasto(c), max = tetoDe(c); return g <= max ? '' : c.livre ? `O ${max}º círculo permite ${plural(max, 'mudança', 'mudanças')}, e você escolheu ${g}.` : `São ${max} pontos, e a sua escolha custa ${g}.`;
}
const arruma = (i) => ({ k: i.k, v: int(i.v), a: i.a, per: limpo(i.per, 40), tipo: limpo(i.tipo, 30), arma: limpo(i.arma, 60), cond: limpo(i.cond, 30), dano: i.dano, txt: limpo(i.txt), menos5: !!i.menos5 });
// uma mudança em palavras, igual na janela, no aviso e na ficha
export function falaDe(i0, saiu) { const i = arruma(i0), x = OPCOES[i.k]; if (x.t) return `${x.n.toLowerCase()}: ${i.txt}${x.menos5 && i.menos5 ? '. −5 no dano dele' : ''}`; if (x.danos) return `${menos(i.dano)} de dano${saiu ? ` (saiu ${saiu})` : ''}${comArma(i)}`; return x.f(i, i.v); }
// transforma a escolha nos efeitos que ficam guardados: { n, partes: [{ dur, ef }], mais, sinais }. sinais: o que o visual mostra em cima do alvo
export function monta(c, sorteia = (n) => 1 + Math.floor(Math.random() * n)) {
  const fica = [], um = [], n = [], sinais = []; let mais = 0;
  for (const i0 of c.itens) {
    const i = arruma(i0), x = OPCOES[i.k]; let saiu = 0;
    if (x.danos) { const m = /^([+-])(\d+)(?:d(\d+))?$/.exec(i.dano), alvo = i.arma || 'todas'; if (m[3] && m[1] === '-') for (let k = 0; k < +m[2]; k++) saiu += sorteia(+m[3]); fica.push(m[3] && !saiu ? ['extra', m[2] + 'd' + m[3], alvo] : ['dano', saiu ? -saiu : +i.dano, alvo]); }
    else if (x.dura) mais += i.v; else if (x.ef) (x.um ? um : fica).push(x.ef(i, i.v));
    const t = falaDe(i0, saiu); n.push(t); sinais.push([x.g, x.liga ? (i.k === 'fraqueza' ? -1 : 1) : x.danos ? (i.dano[0] === '-' ? -1 : 1) : x.t ? 0 : Math.sign(i.v), t.slice(0, 60)]);
  }
  const t = n.join(', '), partes = [...(fica.length ? [{ dur: 'cena', ef: fica }] : []), ...(um.length ? [{ dur: 'teste', ef: um }] : [])]; return { n: limpo(t[0].toUpperCase() + t.slice(1), 300), partes: partes.length ? partes : [{ dur: 'cena', ef: [] }], mais, sinais };
}
export const temEfeito = (m) => m.partes.some((p) => p.ef.length);
const poePartes = (n, partes, or, id) => partes.map((p, k) => ({ id: id + (k || ''), n, dur: p.dur, ef: p.ef, or: k ? { oid: or.oid, parte: 1 } : or }));
// liga a condição na ficha de quem usou. Em outra pessoa, aqui fica só a anotação: o efeito vai para a ficha dela
// onde: { tk, bicho } do mapa. O que afeta uma criatura fica em efs, e a mesa do mestre aplica no combate (mesa/berserk.js)
export function poe(f, c, m, pago, oid, onde) {
  const outro = c.em !== 'eu', quando = limpo(c.quando, 120), or = { oid, circ: nivel(c), pago, ...(m.sinais && m.sinais.length ? { si: m.sinais } : {}), ...(outro ? { para: limpo(c.nome, 60), ...(onde && onde.tk ? { tk: onde.tk, ...(onde.bicho ? { bicho: 1, ...(quando ? {} : { efs: m.partes }) } : {}) } : {}) } : {}), ...(quando ? { quando, guarda: m.partes, ...(m.mais ? { mais: m.mais } : {}) } : { turnos: TURNOS + (m.mais || 0) }) };
  return lista(f.ativos).concat(outro || quando ? [{ id: oid, n: m.n, dur: 'cena', ef: [], or }] : poePartes(m.n, m.partes, or, oid)).slice(-30);
}
export const poeNoAlvo = (f, m, oid) => lista(f.ativos).filter((a) => !(a && a.or && a.or.alvo && a.or.oid === oid)).concat(m.partes.filter((p) => p.ef.length).map((p, k) => ({ id: oid + 'a' + k, n: m.n, dur: p.dur, ef: p.ef, or: { oid, alvo: 1 } }))).slice(-30);
// aconteceu o que a pessoa escreveu no gatilho: o efeito começa agora, e os turnos também. Devolve { ativos, m, tk }. tk: o token de quem recebe
export function dispara(f, oid) {
  const a = condicoes(f).find((x) => x.or.oid === oid && x.or.guarda); if (!a) return null; const { guarda, quando, mais, ...or } = a.or, m = { n: a.n, partes: lista(guarda), sinais: lista(or.si) }; void quando; or.turnos = TURNOS + (mais || 0); if (or.bicho) or.efs = m.partes;
  return { ativos: lista(f.ativos).flatMap((x) => (x !== a ? [x] : or.para ? [{ ...a, or }] : poePartes(a.n, m.partes, or, a.id))), m, tk: or.bicho ? '' : or.tk || '', para: or.para || '' };
}
export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- a forma pura (berserk)
export const ligaPura = (f) => lista(f.ativos).filter((a) => !(a && a.or && (a.or.puro || a.or.espera))).concat([{ id: novoId(), n: `${PURA.nome} do ${NOME}`, dur: 'cena', ef: [['san', PURA.san], ['pe', PURA.pe], ['pv', PURA.pv], ['deslMin', PURA.desl], ['atk', PURA.atk, 'todas']], or: { puro: 1, turnos: PURA.turnos } }]).slice(-30);
// novo: a queda não foi no começo da vez da pessoa, então nenhuma vez foi perdida ainda. São sempre PURA.dorme vezes inteiras no chão
const apaga = (l, novo) => l.filter((a) => !(a && a.or && a.or.puro)).concat([{ id: novoId(), n: 'Desacordado', dur: 'cena', ef: [], or: { dorme: 1, turnos: PURA.dorme, ...(novo ? { novo: 1 } : {}) } }]);
// o mestre acorda a pessoa antes da hora
export const acorda = (f) => (dorme(f) ? lista(f.ativos).filter((a) => !(a && a.or && a.or.dorme)) : null);
// a luta acabou, ou a pessoa saiu dela: a forma pura acaba na hora, com o mesmo preço
export const acabaPura = (f) => (puro(f) ? { ativos: apaga(lista(f.ativos), 1) } : null);
// encerrar a forma pura antes da hora cobra o mesmo preço, também no fim do turno
export const fimPura = (f) => (puro(f) ? lista(f.ativos).map((a) => { if (!a || !a.or || !a.or.puro) return a; const { fim, ...or } = a.or; return { ...a, or: fim ? or : { ...or, fim: 1 } }; }) : null);
// o preço no fim: 1 de vida e 1 de Sanidade. Quem já estava com 0 de vida continua com 0
export const preco = (at, st) => ({ ...at, pv: st && st.pv > 0 ? 1 : 0, san: 1, pvx: 0 });
// começou a vez da pessoa: um turno a menos. acabou: os nomes do que terminou. fim: a forma pura acabou agora. null quando nada muda
export function passa(f, naMao) { // naMao: fora da luta, quem conta é uma pessoa, e cada aperto é um turno inteiro
  const acabou = [], fora = new Set(); let mudou = false, fim = false, acordou = false;
  let ativos = lista(f.ativos).map((a) => { if (!a || !a.or || !a.or.turnos) return a; mudou = true; if (a.or.novo && !naMao) { const { novo, ...or } = a.or; void novo; return { ...a, or }; } const turnos = a.or.turnos - 1; if (turnos < 1) { if (a.or.puro) fim = true; else if (a.or.dorme) acordou = true; else if (!a.or.espera) acabou.push(a.n); if (a.or.oid) fora.add(a.or.oid); return null; } return { ...a, or: { ...a.or, turnos } }; }).filter(Boolean);
  if (!mudou) return null; ativos = ativos.filter((a) => !(a.or && a.or.parte && fora.has(a.or.oid))); if (fim) ativos = apaga(ativos); return { ativos, acabou, fim, acordou };
}
// encerrar antes da hora só vale no fim do turno: até lá o efeito continua, e aqui fica só a marca (or.fim). Chamar de novo com a mesma escolha desiste.
// Cancelar (1) não devolve nada; reverter (2) devolve metade do que foi pago e cobra a espera
export function encerra(f, oid, reverte) {
  const a = condicoes(f).find((x) => x.or.oid === oid), q = reverte ? 2 : 1; if (!a) return null;
  return { ativos: lista(f.ativos).map((x) => { if (x !== a) return x; const { fim, ...or } = x.or; return { ...x, or: fim && (fim === q || reverte == null) ? or : { ...or, fim: q } }; }) };
}
export const acabando = (f) => daFicha(f).some((a) => a.or.fim);
// o fim do turno: sai o que foi marcado. Devolve { ativos, acabou, volta, fim }. fim: a forma pura acabou agora. null quando nada estava marcado
export function fimTurno(f) {
  const l = daFicha(f).filter((a) => a.or.fim); if (!l.length) return null; const fora = new Set(l.map((a) => a.or.oid).filter(Boolean)), fim = l.some((a) => a.or.puro), rev = l.filter((a) => a.or.fim === 2);
  let ativos = lista(f.ativos).filter((x) => !(x && x.or && x.or.oid && !x.or.alvo && fora.has(x.or.oid))); if (fim) ativos = apaga(ativos, 1);
  if (rev.length) ativos = ativos.filter((x) => !(x && x.or && x.or.espera)).concat([{ id: novoId(), n: NOME + ', esperando', dur: 'cena', ef: [], or: { espera: 1, turnos: ESPERA } }]);
  return { ativos, acabou: l.filter((a) => a.or.oid).map((a) => a.n), volta: rev.reduce((s, a) => s + Math.floor((+a.or.pago || 0) / 2), 0), fim };
}
// Dados da gula: a pessoa escolhe o valor de um dado só, e o resto rola. Quando vale o maior dado, os outros saem menores que a escolha, e quando vale o pior, maiores:
// assim o resultado é o escolhido, e nunca aparecem três 20 iguais. No dano, os outros dados rolam sem nenhuma ajuda
export const limites = (l, modo) => { const d = modo === 'soma' ? Math.max(...l) : l[0], varios = l.length > 1; return [varios && modo === 'maior' ? 2 : 1, varios && modo === 'menor' ? d - 1 : d]; };
export function valoresDe(l, modo, v) {
  const [min, max] = limites(l, modo), n = Math.min(max, Math.max(min, int(v))), sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), servem = l.map((d, k) => k).filter((k) => (modo === 'soma' ? l[k] === Math.max(...l) : true)), i = servem[sorte(0, servem.length - 1)];
  return l.map((d, k) => (k === i ? n : modo === 'maior' ? sorte(1, n - 1) : modo === 'menor' ? sorte(n + 1, d) : sorte(1, d)));
}
// tira da ficha de outra pessoa o efeito cuja condição já acabou. vale: os oid que continuam de pé
export function limpa(f, vale) { const l = lista(f && f.ativos), r = l.filter((a) => !(a && a.or && a.or.alvo && !vale.has(a.or.oid))); return r.length < l.length ? { ativos: r } : null; }
export const faltam = (a) => { const t = a.or.turnos; return a.or.fim ? 'acaba no fim do turno' : a.or.quando ? `esperando: ${a.or.quando}` : !t ? 'até acabar para quem usou' : t > 1 ? `faltam ${t} turnos` : 'último turno'; };

// ---------- a janela, em src/oraculo-janela.js
const cls = (tag, c, o, ...f) => el(tag, { className: c, ...o }, ...f), but = (c, t, onclick, o = {}) => cls('button', c, { type: 'button', onclick, ...o }, t);
export const escolhe = (o) => janelaDe(o);
// a ficha de quem vai ser mudado, do jeito que a janela desenha. F: a ficha que a mesa já conhece (fichaParaMesa). pers: [[perícia, atributo]]
export const vistaDe = (F, nome, pers) => ({ nome: limpo(nome, 60), sub: [F.classe && F.classe[0].toUpperCase() + F.classe.slice(1), F.nex && `NEX ${F.nex}%`].filter(Boolean).join(', '), pv: [F.pv, F.pvMax], san: [F.san, F.sanMax], pe: [F.pe, F.peMax], def: F.defesa, desl: F.desl, dt: F.dt, limPe: F.limPe, at: F.attrs, rd: F.rd || {}, vul: F.vul || [],
  armas: lista(F.armas).map((a) => [a.nome, a.dano, a.crit]), pers: pers.concat(F.maisPer || []).map(([n, a]) => { const q = (F.atrPer || {})[n] || a; return [n, (F.nomePer || {})[n] || n, ((F.attrs || {})[q] || 0) + ((F.dados || {})[n] || 0), ((F.graus || {})[n] || 0) * 5 + ((F.outros || {})[n] || 0), q]; }) });
// a mesma ficha quando vem de outra tela: só passa o que tem a forma certa
export function limpaVista(v) {
  if (!v || typeof v !== 'object') return null; const n = (x) => (Number.isFinite(x) ? Math.max(-999, Math.min(99999, x)) : undefined), t = (x, k = 60) => limpo(typeof x === 'string' ? x : '', k), par = (x) => (Array.isArray(x) && n(x[0]) !== undefined ? [n(x[0]), n(x[1])] : undefined), at = {}; for (const k in ATR) at[k] = n((v.at || {})[k]);
  return { eu: !!v.eu, bicho: !!v.bicho, nome: t(v.nome), sub: t(v.sub), pv: par(v.pv), san: par(v.san), pe: par(v.pe), def: n(v.def), desl: n(v.desl), dt: n(v.dt), limPe: n(v.limPe), at, rd: Object.fromEntries(Object.entries(v.rd || {}).slice(0, 20).map(([k, x]) => [t(k, 20), n(x)]).filter((x) => x[1])), vul: lista(v.vul).slice(0, 20).map((x) => t(x, 20)),
    armas: lista(v.armas).slice(0, 14).map((a) => [t(a && a[0]), t(a && a[1], 40), Array.isArray(a && a[2]) ? [n(a[2][0]), n(a[2][1])] : undefined]), pers: lista(v.pers).slice(0, 60).map((p) => [t(p && p[0], 40), t(p && p[1], 40), n(p && p[2]), n(p && p[3]), t(p && p[4], 3)]) };
}
// a tela de quem entra na forma pura (o olho abre) e de quem sai dela (as pálpebras fecham). doc: o do site ou o da mesa
export const olhoDe = (doc, ...mais) => { const o = doc.createElement('div'); o.className = 'gula-olho'; for (const c of ['anel', 'iris', 'baixo', 'cima', ...mais]) { const i = doc.createElement('i'); i.className = c; o.append(i); } return o; };
export function cena(doc, qual) {
  for (const e of doc.querySelectorAll('.gula-abre,.gula-fecha')) e.remove(); const d = doc.createElement('div'), t = doc.createElement('b'), abre = qual === 'abre'; d.className = 'gula-' + qual; d.setAttribute('aria-hidden', 'true');
  if (abre) { t.textContent = PURA.nome; d.append(olhoDe(doc), t); } else { const s = doc.createElement('small'), n = doc.createElement('div'); n.className = 'noite'; t.textContent = 'A gula cobrou o preço'; s.textContent = `1 de vida, 1 de Sanidade, ${PURA.dorme} turnos desacordado`; t.append(s); d.append(olhoDe(doc, ...[0, 1, 2, 3, 4, 5].map((i) => 'caco c' + i)), n, t); }
  doc.body.append(d); setTimeout(() => d.remove(), abre ? 4300 : 6600);
}

// a ficha de quem está na forma pura deixa a página roxa. A ficha só põe a marca, porque uma camada dentro dela não cobriria a tela toda
function roxo() {
  if (armado && Date.now() - armouEm > VALE) armado = 0;
  const m = document.querySelector('.gula-marca'), t = document.querySelector('.gula-site'); if (!m) { armado = 0; return t && t.remove(); } const s = m.textContent + (armado ? `. Um dado da próxima rolagem: ${armado}` : '');
  if (t) { const p = t.querySelector('.gula-conta span'); if (p.textContent !== s) p.textContent = s; return; }
  document.body.append(cls('div', 'gula-site', {}, cls('div', 'gula-tela', { 'aria-hidden': 'true' }, el('i'), el('i')), cls('div', 'gula-conta', {}, el('span', { role: 'status' }, s), but('gula-mais', '…', armar, { ariaLabel: 'Mais opções', title: 'Mais opções' }))));
}
// Dados da gula na ficha: a pessoa escolhe em segredo quanto sai em um dado da próxima rolagem. Só fica nesta tela, e quem recebe a rolagem vê uma igual às outras.
// Sem escolha, a ficha rola normal. A escolha vale para uma rolagem, e some sozinha depois de um minuto, para não estragar uma rolagem que era para ser normal
let armado = 0, armouEm = 0; const VALE = 60000;
function armar() {
  document.querySelector('.gula-dados')?.remove(); const n = el('input', { type: 'number', min: '1', max: '999', placeholder: '20', value: armado ? String(armado) : '' }), val = () => Math.min(999, Math.max(0, int(n.value))), poe = (d) => { n.value = String(Math.min(999, Math.max(1, (val() || 20) + d))); }, sai = (v) => { if (v != null) { armado = v; armouEm = Date.now(); roxo(); } c.remove(); }, usa = () => { if (val()) sai(val()); else n.focus(); };
  n.setAttribute('aria-label', 'Quanto sai em um dos dados'); const c = cls('div', 'gula-dados', { role: 'dialog', ariaLabel: 'Dados da gula' }, el('h3', {}, 'Dados da gula'), el('p', {}, 'Quanto sai em um dos dados da próxima rolagem?', el('small', {}, 'Só você sabe desta escolha. Os outros dados rolam sozinhos. Se passar do máximo do dado, vale o máximo.')), cls('div', 'quanto', {}, but('', '−', () => poe(-1), { ariaLabel: 'Menos um' }), n, but('', '+', () => poe(1), { ariaLabel: 'Mais um' })), cls('div', 'fim', {}, but('cheio', 'Usar', usa), but('normal', 'Rolar normal', () => sai(0))));
  c.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && e.target === n) usa(); if (e.key === 'Escape') sai(null); }; document.querySelector('.gula-site').append(c); n.focus(); n.select();
}
// a ficha chama ao rolar: devolve os valores escolhidos, uma vez só, ou null
export function usaArmado(l, modo) { if (!armado || !document.querySelector('.gula-marca')) return null; const v = armado; armado = 0; if (Date.now() - armouEm > VALE) return null; roxo(); return valoresDe(l, modo, v); }
if (typeof document !== 'undefined') setInterval(roxo, 500);
if (typeof document !== 'undefined') document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('gula.css', import.meta.url).href }));
if (typeof window !== 'undefined') window.QSMP_ORACULO = { usaArmado, acabando, fimTurno, limites, valoresDe, NOME, PE, PURA, PONTOS, SIGILO, eh, custoSan, daFicha, condicoes, espera, puro, dorme, impede, erroDe, gasto, monta, temEfeito, poe, poeNoAlvo, dispara, novoId, ligaPura, fimPura, preco, passa, encerra, limpa, faltam, escolhe, cena, acorda, acabaPura, vistaDe, limpaVista, falaDe, lampejo };
