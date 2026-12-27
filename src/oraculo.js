// Oráculo da Gula: ritual criado pela campanha, que muda as regras de outro ritual ou dá um efeito por 3 turnos.
// Aqui ficam o custo, os limites, a janela que pergunta o que muda e o que é guardado. A ficha (Main.dc.html) e a mesa
// (pela ponte de mesa.js) usam o mesmo código. O texto do ritual está em mesa/rituais-novos.js.
// Cada condição ligada é um efeito em ficha.ativos com "or":
//   { oid, circ, pago, turnos, para }  condição de quem usou o ritual. pago: a Sanidade gasta, para poder reverter
//   { oid, alvo: 1 }                   o mesmo efeito, na ficha de outra pessoa. Acaba junto com a condição de quem usou
//   { espera: 1, turnos }              depois de reverter, o tempo até poder usar de novo
import { el, texto } from './janela.js';
import { campo, escolha, marca, formulario, lado } from './editor-ficha.js';

export const NOME = 'Oráculo da Gula', PE = [1, 3, 6, 10], TURNOS = 3, ESPERA = 2;
const ATR = { agi: 'Agilidade', for: 'Força', int: 'Intelecto', pre: 'Presença', vig: 'Vigor' }, lista = (v) => (Array.isArray(v) ? v : []), limpo = (t, n = 200) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
export const eh = (r) => !!r && [r.nome, r.base, r.n, r.b].some((n) => simples(n) === simples(NOME));
// metade da Sanidade atual, para baixo, e nunca menos de 1. Sem Sanidade, o preço é outro sacrifício
export const custoSan = (san) => (san > 0 ? Math.max(1, Math.floor(san / 2)) : 0);
export const daFicha = (f) => lista(f && f.ativos).filter((a) => a && a.or);
export const condicoes = (f) => daFicha(f).filter((a) => a.or.oid && !a.or.alvo);
export const espera = (f) => (daFicha(f).find((a) => a.or.espera) || { or: {} }).or.turnos || 0;
// por que não dá para usar agora, ou nada
export function impede(f, circ) {
  const e = espera(f), n = condicoes(f).length; if (e) return `Você reverteu o ${NOME}. Espere mais ${e} ${e > 1 ? 'rodadas' : 'rodada'} para usar de novo.`;
  return n >= circ ? `O ${circ}º círculo aguenta ${circ} ${circ > 1 ? 'condições ativas' : 'condição ativa'} e você já tem ${n}. Encerre uma ou use um círculo maior.` : '';
}

// ---------- o que dá para escolher. em: para quem serve. c: a partir de qual círculo
const TIPOS = [
  { k: 'dados', n: 'Dados de atributo', c: 1 }, { k: 'teste', n: 'Bônus em um teste', c: 1 }, { k: 'dano', n: 'Dano', c: 1 }, { k: 'ritual', n: 'Mudar um ritual', c: 1 },
  { k: 'alvo', n: 'Mudar o alvo de um ritual', c: 2 }, { k: 'passa', n: 'Passar uma condição para outra pessoa', c: 2 }, { k: 'resiste', n: 'Ganhar resistência', c: 2, em: 'eu' },
  { k: 'troca', n: 'Trocar ou anular um efeito', c: 3 }, { k: 'lugar', n: 'Mudar alguém de lugar', c: 3 }, { k: 'cria', n: 'Criar um objeto', c: 4 }, { k: 'invoca', n: 'Invocar uma criatura', c: 4 },
];
const ESCRITO = { ritual: 'Qual ritual, e o que muda nele', alvo: 'Qual ritual, e quem passa a ser o alvo', passa: 'Qual condição, e para quem ela vai', troca: 'Qual ritual, e qual efeito é trocado ou anulado', lugar: 'Quem muda, e para onde vai', cria: 'O que aparece', invoca: 'Qual criatura aparece' };
const DANOS = { eu: ['+5', '+1d8'], outro: ['+3', '+1d4', '-3', '-1d4'] }, menos = (t) => String(t).replace('-', '−'), nivel = (c) => Math.min(4, Math.max(1, Math.round(+c.circ) || 1));
const dadosDe = (c) => Object.keys(ATR).map((a) => [a, Math.round(+(c.dados || {})[a]) || 0]).filter((x) => x[1]);
// confere a escolha. Devolve o que está errado, ou nada. A mesa do mestre usa a mesma conta no que chega do jogador
export function erroDe(c) {
  const eu = c.em === 'eu', t = TIPOS.find((x) => x.k === c.k); if (!t || t.c > nivel(c) || (t.em && t.em !== c.em)) return 'Escolha um efeito que este círculo permite.';
  if (!eu && c.em !== 'outro') return 'Diga em quem é o efeito.'; if (!eu && !limpo(c.nome)) return 'Escreva em quem é o efeito.';
  if (c.k === 'dados') { const d = dadosDe(c), soma = d.reduce((s, x) => s + Math.abs(x[1]), 0), max = eu ? 3 : 2; if (!soma) return 'Escolha pelo menos um dado de atributo.'; if (soma > max) return `São no máximo ${max} dados somando tudo.`; if (d.some((x) => (eu ? x[1] < 0 : Math.abs(x[1]) > 1))) return eu ? 'Em você, os dados só somam.' : 'Em outra pessoa, é no máximo 1 dado em cada atributo.'; }
  if (c.k === 'dano' && !DANOS[eu ? 'eu' : 'outro'].includes(c.dano)) return 'Escolha o dano.';
  if (c.k === 'resiste' && !(+c.rd > 0 && +c.rd <= 100)) return 'Escreva quanto de resistência o mestre liberou.';
  return ESCRITO[c.k] && !limpo(c.txt) ? 'Escreva o que muda, com poucas palavras.' : '';
}
// transforma a escolha no efeito que fica guardado: { n, dur, ef }
export function monta(c, sorteia = (n) => 1 + Math.floor(Math.random() * n)) {
  const eu = c.em === 'eu', sinal = (v) => (v > 0 ? '+' : '−') + Math.abs(v);
  if (c.k === 'dados') { const d = dadosDe(c); return { n: d.map(([a, v]) => `${sinal(v)}d20 de ${ATR[a]}`).join(', '), dur: 'cena', ef: d.map(([a, v]) => ['dadoTeste', v, '@' + a]) }; }
  if (c.k === 'teste') { const v = eu ? 10 : c.ruim ? -5 : 5, per = limpo(c.per, 40); return { n: `${sinal(v)} em um teste${per ? ' de ' + (ATR[per.slice(1)] || per) : ''}`, dur: 'teste', ef: [per && per[0] !== '@' ? ['per', v, per] : ['teste', v, per || 'todas']] }; }
  if (c.k === 'dano') { const m = /^([+-])(\d+)(?:d(\d+))?$/.exec(c.dano), saiu = m[3] && m[1] === '-' ? sorteia(+m[3]) : 0; return { n: `${menos(c.dano)} de dano${saiu ? ` (saiu ${saiu})` : ''}`, dur: 'cena', ef: [m[3] && !saiu ? ['extra', m[2] + 'd' + m[3], 'todas'] : ['dano', saiu ? -saiu : +c.dano, 'todas']] }; }
  if (c.k === 'resiste') return { n: `Resistência a ${limpo(c.tipo, 30) || 'dano'} ${Math.round(+c.rd)}`, dur: 'cena', ef: [['rd', Math.round(+c.rd), limpo(c.tipo, 30) || 'Tudo']] };
  return { n: `${TIPOS.find((t) => t.k === c.k).n}: ${limpo(c.txt)}${c.k === 'ritual' && c.menos5 ? '. −5 no dano dele' : ''}`, dur: 'cena', ef: [] };
}
// liga a condição na ficha de quem usou. Em outra pessoa, aqui fica só a anotação: o efeito vai para a ficha dela
export function poe(f, c, m, pago, oid) {
  const outro = c.em !== 'eu'; return lista(f.ativos).concat([{ id: oid, n: m.n, dur: outro ? 'cena' : m.dur, ef: outro ? [] : m.ef, or: { oid, circ: nivel(c), pago, turnos: TURNOS, ...(outro ? { para: limpo(c.nome, 60) } : {}) } }]).slice(-30);
}
export const poeNoAlvo = (f, m, oid) => lista(f.ativos).concat([{ id: oid + 'a', n: m.n, dur: m.dur, ef: m.ef, or: { oid, alvo: 1 } }]).slice(-30);
export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
// começou a vez da pessoa: um turno a menos. acabou: os nomes do que terminou. null quando nada muda
export function passa(f) {
  const acabou = []; let mudou = false; const ativos = lista(f.ativos).map((a) => { if (!a || !a.or || !a.or.turnos) return a; mudou = true; const turnos = a.or.turnos - 1; if (turnos < 1) { if (!a.or.espera) acabou.push(a.n); return null; } return { ...a, or: { ...a.or, turnos } }; }).filter(Boolean);
  return mudou ? { ativos, acabou } : null;
}
// encerrar antes da hora. Cancelar não devolve nada; reverter devolve metade do que foi pago e cobra a espera
export function encerra(f, oid, reverte) {
  const a = condicoes(f).find((x) => x.or.oid === oid); if (!a) return null; let ativos = lista(f.ativos).filter((x) => !(x && x.or && x.or.oid === oid));
  if (reverte) ativos = ativos.filter((x) => !(x.or && x.or.espera)).concat([{ id: novoId(), n: NOME + ', esperando', dur: 'cena', ef: [], or: { espera: 1, turnos: ESPERA } }]);
  return { ativos, volta: reverte ? Math.floor((+a.or.pago || 0) / 2) : 0 };
}
// tira da ficha de outra pessoa o efeito cuja condição já acabou. vale: os oid que continuam de pé
export function limpa(f, vale) { const l = lista(f && f.ativos), r = l.filter((a) => !(a && a.or && a.or.alvo && !vale.has(a.or.oid))); return r.length < l.length ? { ativos: r } : null; }
export const faltam = (a) => { const t = a.or.turnos; return !t ? 'até acabar para quem usou' : t > 1 ? `faltam ${t} turnos` : 'último turno'; };

// ---------- a janela. o: { circ, pe, san, ficha, pericias: [[valor, nome]], tipos: [tipos de dano], regra }. Devolve a escolha, ou null se a pessoa desistiu
export function escolhe(o) {
  return new Promise((ok) => {
    let feito = null; const eu = () => em.v === 'eu', perde = custoSan(o.san), n = condicoes(o.ficha).length;
    const sel = (rotulo, ops) => { const c = campo(rotulo, ''), s = el('select', { id: c.e.id, style: c.e.style.cssText }, ...ops.map(([v, t]) => el('option', { value: v }, t))); c.e.replaceWith(s); return { caixa: c.caixa, get v() { return s.value; } }; };
    const grupo = (...f) => el('div', { style: 'display:flex;flex-direction:column;gap:12px' }, ...f);
    const nome = campo('Em quem', '', { dica: 'nome da pessoa ou criatura', max: 60 }), em = escolha('O efeito é', [['eu', 'Em mim'], ['outro', 'Em outra pessoa']], 'eu', { muda: () => { k.v = 'dados'; pinta(); } });
    const tirei = marca('', false), usou = marca('', false), mestre = marca('O mestre aprovou esta mudança.', false);
    const tipos = el('div'), corpo = grupo(); let k = { v: 'dados' };
    const dEu = Object.keys(ATR).map((a) => [a, escolha(ATR[a], [0, 1, 2, 3].map((x) => [x, x ? '+' + x : '0']), 0)]), dOutro = Object.keys(ATR).map((a) => [a, escolha(ATR[a], [[-1, '−1'], [0, '0'], [1, '+1']], 0)]);
    const per = sel('Em qual teste', [['', 'O próximo, seja qual for'], ...Object.entries(ATR).map(([a, x]) => ['@' + a, 'Qualquer um de ' + x]), ...o.pericias]), sinal = escolha('O teste', [['', '+5'], ['1', '−5']], ''), danoEu = escolha('Quanto', DANOS.eu.map((x) => [x, x]), '+5'), danoOutro = escolha('Quanto', DANOS.outro.map((x) => [x, menos(x)]), '+3');
    const rd = campo('Quanto o mestre liberou', '', { numero: 1, max: 3, dica: 'ex.: 5' }), tipo = sel('Contra', [['Tudo', 'Qualquer dano'], ...o.tipos.map((x) => [x, x])]), txt = campo('O que muda', '', { linhas: 2, max: 200 }), menos5 = marca('Diminuir em 5 o dano desse ritual.', false);
    const semDano = () => texto('Vale para ataques com arma. Dano de ritual não muda.', true);
    function pinta() {
      nome.caixa.hidden = eu(); nome.caixa.style.display = eu() ? 'none' : 'flex';
      tirei.caixa.lastChild.textContent = eu() ? 'Tirei 20 no dado em um teste de Presença, Intelecto ou Reflexos.' : 'Tirei 20 no dado em um teste contra essa pessoa.';
      usou.caixa.lastChild.textContent = eu() ? 'Usei em mim um ritual que tem efeito sobre mim.' : 'Um ritual dessa pessoa já me afetou.';
      const cabe = TIPOS.filter((t) => t.c <= o.circ && (!t.em || t.em === em.v)), era = k.v; k = escolha('Qual efeito', cabe.map((t) => [t.k, t.n]), cabe.some((t) => t.k === era) ? era : 'dados', { muda: dentro }); tipos.replaceChildren(k.caixa); dentro();
    }
    function dentro() {
      if (ESCRITO[k.v]) txt.caixa.firstChild.textContent = ESCRITO[k.v];
      corpo.replaceChildren(...{
        dados: () => [texto(eu() ? 'Até 3 dados no total, divididos como quiser.' : 'Até 2 dados no total, no máximo 1 em cada atributo.', true), lado(...(eu() ? dEu : dOutro).map((x) => x[1].caixa))],
        teste: () => (eu() ? [texto('+10 no teste. Some depois de usar.', true), per.caixa] : [sinal.caixa, per.caixa]), dano: () => [(eu() ? danoEu : danoOutro).caixa, semDano()],
        ritual: () => [txt.caixa, menos5.caixa, texto('A mudança nunca aumenta nem anula o dano. No dano, o máximo é diminuir 5.' + (o.circ < 2 ? ' Mudar o alvo pede o 2º círculo.' : ''), true)], resiste: () => [lado(rd.caixa, tipo.caixa)],
        troca: () => [txt.caixa, texto('O efeito não pode ser o dano.', true)],
      }[k.v]?.() || [txt.caixa]);
    }
    const sacr = campo('Você está sem Sanidade. Qual é o outro sacrifício?', '', { dica: 'o mestre escolhe', max: 120 });
    pinta();
    formulario(`${NOME}, ${o.circ}º círculo`, [
      texto(`Custa ${o.pe} PE${perde ? ` e ${perde} de Sanidade, metade da sua` : ''}. Dura ${TURNOS} turnos. Condições ativas: ${n} de ${o.circ}.${o.regra ? ' Depois, você testa Ocultismo pela regra da campanha.' : ''}`), em.caixa, nome.caixa, tipos, corpo, ...(perde ? [] : [sacr.caixa]),
      el('div', { role: 'group', 'aria-label': 'Antes de usar', style: 'display:flex;flex-direction:column;border-top:1px solid #232323;padding-top:8px' }, tirei.caixa, usou.caixa, mestre.caixa),
    ], () => {
      const c = { circ: o.circ, em: em.v, nome: eu() ? '' : limpo(nome.v, 60), k: k.v }; if (k.v === 'dados') c.dados = Object.fromEntries((eu() ? dEu : dOutro).map(([a, x]) => [a, x.v])); if (k.v === 'teste') Object.assign(c, { per: per.v, ruim: !eu() && !!sinal.v }); if (k.v === 'dano') c.dano = (eu() ? danoEu : danoOutro).v;
      if (k.v === 'resiste') Object.assign(c, { rd: parseInt(rd.v, 10), tipo: tipo.v }); if (ESCRITO[k.v]) c.txt = limpo(txt.v); if (k.v === 'ritual') c.menos5 = menos5.v;
      const e = erroDe(c); if (e) return e; if (!perde && !limpo(sacr.v)) return 'Escreva o sacrifício que o mestre escolheu.'; if (!tirei.v || !usou.v || !mestre.v) return 'Marque as três condições. Sem elas, o ritual não pode ser usado.';
      if (!perde) c.sacr = limpo(sacr.v, 120); feito = c; return '';
    }, [], { ok: 'Usar o ritual', fechou: () => ok(feito) });
  });
}

if (typeof window !== 'undefined') window.QSMP_ORACULO = { NOME, PE, eh, custoSan, daFicha, condicoes, espera, impede, erroDe, monta, poe, poeNoAlvo, novoId, passa, encerra, limpa, faltam, escolhe };
