// Oráculo da Gula: ritual criado pela campanha, que muda as regras de outro ritual ou dá efeitos por 3 turnos.
// Aqui ficam o custo, os limites, a janela de escolha e o que é guardado. A ficha (Main.dc.html) e a mesa (pela ponte de
// mesa.js) usam o mesmo código. O texto do ritual está em mesa/rituais-novos.js, o visual em src/gula.css e mesa/berserk.js.
// Cada condição ligada é um efeito em ficha.ativos com "or":
//   { oid, circ, pago, turnos, para }  condição de quem usou o ritual. pago: a Sanidade gasta, para poder reverter
//   { oid, …, quando, guarda }         a mesma, esperando o gatilho: os efeitos ficam em guarda e os turnos ainda não contam
//   { oid, parte: 1 }                  outro efeito da mesma condição, que dura de outro jeito (vale para um teste só)
//   { oid, alvo: 1 }                   o efeito na ficha de outra pessoa. Acaba junto com a condição de quem usou
//   { espera: 1, turnos }              depois de reverter, o tempo até poder usar de novo
//   { puro: 1, turnos }                a forma pura (berserk)          { dorme: 1, turnos }  desacordado, depois dela
import { el, texto, janela, botao } from './janela.js';
import { construtor } from './editor-ficha.js';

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

// ---------- o que dá para comprar. p: pontos, em você e em outra pessoa. c: a partir de qual círculo. t: texto livre
const LOJA = {
  dado: { n: 'Dados de atributo', p: [1, 1] }, pericia: { n: 'Perícia', p: [1, 1] }, teste: { n: 'Um teste só', p: [2, 1] }, critico: { n: 'Acerto crítico', p: [1, 1] }, dano: { n: 'Dano', p: [2, 1] }, resiste: { n: 'Resistência', p: [2, 0], c: 2 },
  ritual: { n: 'Mudar um ritual', p: [2, 2], t: 'Qual ritual, e o que muda nele' }, alvo: { n: 'Mudar o alvo de um ritual', p: [2, 2], c: 2, t: 'Qual ritual, e quem passa a ser o alvo' }, passa: { n: 'Passar uma condição', p: [2, 2], c: 2, t: 'Qual condição, e para quem ela vai' },
  troca: { n: 'Trocar ou anular um efeito', p: [2, 2], c: 3, t: 'Qual ritual, e qual efeito é trocado ou anulado' }, lugar: { n: 'Mudar alguém de lugar', p: [2, 2], c: 3, t: 'Quem muda, e para onde vai' }, cria: { n: 'Criar um objeto', p: [2, 2], c: 4, t: 'O que aparece' }, invoca: { n: 'Invocar uma criatura', p: [2, 2], c: 4, t: 'Qual criatura aparece' },
  gatilho: { n: 'Condicionar a habilidade', p: [1, 1] },
};
const DANOS = { eu: ['+5', '+1d8'], outro: ['+3', '+1d4', '-3', '-1d4'] }, menos = (t) => String(t).replace('-', '−'), nivel = (c) => Math.min(4, Math.max(1, Math.round(+c.circ) || 1)), sinal = (v) => (v > 0 ? '+' : '−') + Math.abs(v), int = (v) => Math.round(+v) || 0;
const VALOR = { eu: { pericia: 5, teste: 10 }, outro: { pericia: 5, teste: 5 } }, MAX = { critico: 2, pericia: 3 };
export const custoDe = (i, em) => { const x = Object.hasOwn(LOJA, i.k) ? LOJA[i.k] : null, p = x ? x.p[em === 'eu' ? 0 : 1] : 0; return p * (i.k === 'dado' || i.k === 'critico' ? Math.abs(int(i.v)) : 1); };
export const gasto = (c) => lista(c.itens).reduce((s, i) => s + custoDe(i, c.em), 0) + (limpo(c.quando) ? LOJA.gatilho.p[0] : 0);
// na forma pura, a edição é livre: uma mudança para cada círculo, com estes tetos
const TETO = { attr: 3, dadoTeste: 3, dado: 3, dadoAtk: 3, dadoArma: 3, maiorDado: 3, mult: 2, margem: 5, rd: 20, pv: 30, desl: 15 }, LIVRE = ['attr', 'dadoTeste', 'teste', 'per', 'dado', 'def', 'rd', 'vul', 'desl', 'pv', 'san', 'pe', 'atk', 'dadoAtk', 'dano', 'extra', 'dadoArma', 'maiorDado', 'margem', 'mult', 'dt', 'bate'];
function erroLivre(c) {
  const l = lista(c.ef), max = nivel(c); if (!l.length) return 'Adicione pelo menos uma mudança.'; if (l.length > max) return `O ${max}º círculo permite ${plural(max, 'mudança', 'mudanças')}.`;
  for (const e of l) { if (!Array.isArray(e) || !LIVRE.includes(e[0])) return 'Uma das mudanças não vale para o Oráculo.'; const [k, v] = e, t = TETO[k] || 10; if (k === 'extra') { const m = /^(\d{0,2})d(\d{1,3})( .{1,20})?$/.exec(String(v)); if (!m || (+m[1] || 1) > 3 || +m[2] > 12) return 'O dano extra vai até 3d12.'; } else if (k !== 'vul' && k !== 'bate' && (typeof v !== 'number' || !Number.isInteger(v) || !v || Math.abs(v) > t)) return `Uma das mudanças passa do limite, que é ${t}.`; }
  return '';
}
// confere a escolha. Devolve o que está errado, ou nada. A mesa do mestre usa a mesma conta no que chega do jogador
export function erroDe(c, f) {
  if (!c || typeof c !== 'object') return 'Escolha um efeito.'; if (c.puro) return ''; const eu = c.em === 'eu'; if (!eu && c.em !== 'outro') return 'Diga em quem é o efeito.'; if (!eu && !limpo(c.nome)) return 'Escreva em quem é o efeito.';
  if (c.livre) return f && !puro(f) ? 'A edição livre só existe na forma pura.' : erroLivre(c);
  const l = lista(c.itens), max = PONTOS[c.em]; if (!l.length) return 'Escolha pelo menos um efeito.'; const ja = new Set(), pers = l.filter((i) => i && i.k === 'pericia');
  for (const i of l) {
    const x = i && Object.hasOwn(LOJA, i.k) ? LOJA[i.k] : null; if (!x || i.k === 'gatilho' || (x.c || 1) > nivel(c) || !custoDe(i, c.em)) return 'Um dos efeitos não vale neste círculo.'; const v = int(i.v), chave = i.k + (i.k === 'dado' ? i.a : i.k === 'pericia' ? i.per : ''); if (ja.has(chave)) return 'O mesmo efeito foi escolhido duas vezes.'; ja.add(chave);
    if (i.k === 'dado' && (!ATR[i.a] || (eu ? v < 1 : Math.abs(v) !== 1))) return eu ? 'Em você, os dados só somam.' : 'Em outra pessoa, é no máximo 1 dado em cada atributo.';
    if (i.k === 'pericia' && (!limpo(i.per, 40) || pers.length > MAX.pericia)) return 'Escolha a perícia.'; if (i.k === 'critico' && (v < 1 || v > MAX.critico)) return `O acerto crítico melhora no máximo ${MAX.critico}.`;
    if (i.k === 'dano' && !DANOS[c.em].includes(i.dano)) return 'Escolha o dano.'; if (i.k === 'resiste' && !(int(i.rd) > 0 && int(i.rd) <= 100)) return 'Escreva quanto de resistência o mestre liberou.'; if (x.t && !limpo(i.txt)) return `${x.n}: escreva o que muda, com poucas palavras.`;
  }
  const g = gasto(c); return g > max ? `São ${max} pontos, e a sua escolha custa ${g}.` : '';
}
// transforma a escolha nos efeitos que ficam guardados: { n, partes: [{ dur, ef }] }
export function monta(c, diz = () => '', sorteia = (n) => 1 + Math.floor(Math.random() * n)) {
  if (c.livre) { const ef = c.ef.map((e) => e.slice(0, 3)); return { n: limpo(diz(ef), 160) || 'Edição livre', partes: [{ dur: 'cena', ef }] }; }
  const eu = c.em === 'eu', V = VALOR[c.em], fica = [], um = [], n = [];
  for (const i of c.itens) {
    const v = int(i.v), per = limpo(i.per, 40), s = i.ruim && !eu ? -1 : 1;
    if (i.k === 'dado') { n.push(`${sinal(v)}d20 de ${ATR[i.a]}`); fica.push(['dadoTeste', v, '@' + i.a]); }
    else if (i.k === 'pericia') { n.push(`${sinal(s * V.pericia)} em ${per}`); fica.push(['per', s * V.pericia, per]); }
    else if (i.k === 'teste') { const x = s * V.teste; n.push(`${sinal(x)} em um teste${per ? ' de ' + (ATR[per.slice(1)] || per) : ''}`); um.push(per && per[0] !== '@' ? ['per', x, per] : ['teste', x, per || 'todas']); }
    else if (i.k === 'critico') { n.push(`crítico ${v > 1 ? v + ' números' : '1 número'} mais fácil`); fica.push(['margem', v, 'todas']); }
    else if (i.k === 'dano') { const m = /^([+-])(\d+)(?:d(\d+))?$/.exec(i.dano), saiu = m[3] && m[1] === '-' ? sorteia(+m[3]) : 0; n.push(`${menos(i.dano)} de dano${saiu ? ` (saiu ${saiu})` : ''}`); fica.push(m[3] && !saiu ? ['extra', m[2] + 'd' + m[3], 'todas'] : ['dano', saiu ? -saiu : +i.dano, 'todas']); }
    else if (i.k === 'resiste') { const t = limpo(i.tipo, 30) || 'Tudo'; n.push(`resistência ${int(i.rd)} a ${t === 'Tudo' ? 'todo dano' : t}`); fica.push(['rd', int(i.rd), t]); }
    else n.push(`${LOJA[i.k].n.toLowerCase()}: ${limpo(i.txt)}${i.k === 'ritual' && i.menos5 ? '. −5 no dano dele' : ''}`);
  }
  const t = n.join(', '), partes = [...(fica.length ? [{ dur: 'cena', ef: fica }] : []), ...(um.length ? [{ dur: 'teste', ef: um }] : [])]; return { n: t[0].toUpperCase() + t.slice(1), partes: partes.length ? partes : [{ dur: 'cena', ef: [] }] };
}
const temEfeito = (m) => m.partes.some((p) => p.ef.length);
const poePartes = (n, partes, or, id) => partes.map((p, k) => ({ id: id + (k || ''), n, dur: p.dur, ef: p.ef, or: k ? { oid: or.oid, parte: 1 } : or }));
// liga a condição na ficha de quem usou. Em outra pessoa, aqui fica só a anotação: o efeito vai para a ficha dela
// onde: { tk, bicho } do mapa. O que afeta uma criatura fica em efs, e a mesa do mestre aplica no combate (mesa/berserk.js)
export function poe(f, c, m, pago, oid, onde) {
  const outro = c.em !== 'eu', quando = limpo(c.quando, 120), or = { oid, circ: nivel(c), pago, ...(outro ? { para: limpo(c.nome, 60), ...(onde && onde.tk ? { tk: onde.tk, ...(onde.bicho ? { bicho: 1, ...(quando ? {} : { efs: m.partes }) } : {}) } : {}) } : {}), ...(quando ? { quando, guarda: m.partes } : { turnos: TURNOS }) };
  return lista(f.ativos).concat(outro || quando ? [{ id: oid, n: m.n, dur: 'cena', ef: [], or }] : poePartes(m.n, m.partes, or, oid)).slice(-30);
}
export const poeNoAlvo = (f, m, oid) => lista(f.ativos).filter((a) => !(a && a.or && a.or.alvo && a.or.oid === oid)).concat(m.partes.filter((p) => p.ef.length).map((p, k) => ({ id: oid + 'a' + k, n: m.n, dur: p.dur, ef: p.ef, or: { oid, alvo: 1 } }))).slice(-30);
// aconteceu o que a pessoa escreveu no gatilho: o efeito começa agora, e os turnos também. Devolve { ativos, m, tk }. tk: o token de quem recebe
export function dispara(f, oid) {
  const a = condicoes(f).find((x) => x.or.oid === oid && x.or.guarda); if (!a) return null; const { guarda, quando, ...or } = a.or, m = { n: a.n, partes: lista(guarda) }; void quando; or.turnos = TURNOS; if (or.bicho) or.efs = m.partes;
  return { ativos: lista(f.ativos).flatMap((x) => (x !== a ? [x] : or.para ? [{ ...a, or }] : poePartes(a.n, m.partes, or, a.id))), m, tk: or.bicho ? '' : or.tk || '', para: or.para || '' };
}
export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// ---------- a forma pura (berserk)
export const ligaPura = (f) => lista(f.ativos).filter((a) => !(a && a.or && (a.or.puro || a.or.espera))).concat([{ id: novoId(), n: `${PURA.nome} do ${NOME}`, dur: 'cena', ef: [['san', PURA.san], ['pe', PURA.pe], ['pv', PURA.pv], ['deslMin', PURA.desl], ['atk', PURA.atk, 'todas']], or: { puro: 1, turnos: PURA.turnos } }]).slice(-30);
const apaga = (l) => l.filter((a) => !(a && a.or && a.or.puro)).concat([{ id: novoId(), n: 'Desacordado', dur: 'cena', ef: [], or: { dorme: 1, turnos: PURA.dorme } }]);
// encerrar a forma pura antes da hora cobra o mesmo preço, também no fim do turno
export const fimPura = (f) => (puro(f) ? lista(f.ativos).map((a) => { if (!a || !a.or || !a.or.puro) return a; const { fim, ...or } = a.or; return { ...a, or: fim ? or : { ...or, fim: 1 } }; }) : null);
// o preço no fim: 1 de vida e 1 de Sanidade. Quem já estava com 0 de vida continua com 0
export const preco = (at, st) => ({ ...at, pv: st && st.pv > 0 ? 1 : 0, san: 1, pvx: 0 });
// começou a vez da pessoa: um turno a menos. acabou: os nomes do que terminou. fim: a forma pura acabou agora. null quando nada muda
export function passa(f) {
  const acabou = [], fora = new Set(); let mudou = false, fim = false, acordou = false;
  let ativos = lista(f.ativos).map((a) => { if (!a || !a.or || !a.or.turnos) return a; mudou = true; const turnos = a.or.turnos - 1; if (turnos < 1) { if (a.or.puro) fim = true; else if (a.or.dorme) acordou = true; else if (!a.or.espera) acabou.push(a.n); if (a.or.oid) fora.add(a.or.oid); return null; } return { ...a, or: { ...a.or, turnos } }; }).filter(Boolean);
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
  let ativos = lista(f.ativos).filter((x) => !(x && x.or && x.or.oid && !x.or.alvo && fora.has(x.or.oid))); if (fim) ativos = apaga(ativos);
  if (rev.length) ativos = ativos.filter((x) => !(x && x.or && x.or.espera)).concat([{ id: novoId(), n: NOME + ', esperando', dur: 'cena', ef: [], or: { espera: 1, turnos: ESPERA } }]);
  return { ativos, acabou: l.filter((a) => a.or.oid).map((a) => a.n), volta: rev.reduce((s, a) => s + Math.floor((+a.or.pago || 0) / 2), 0), fim };
}
// Dados da gula: a pessoa escolheu quanto os dados mostram. Devolve um valor para cada dado, sorteados em volta da escolha, para parecer uma rolagem comum
export const limites = (l, modo) => (modo === 'maior' || modo === 'menor' ? [1, l[0]] : [l.length, l.reduce((a, d) => a + d, 0)]);
export function valoresDe(l, modo, v) {
  const [min, max] = limites(l, modo), n = Math.min(max, Math.max(min, int(v))), sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  if (modo === 'maior' || modo === 'menor') { const i = sorte(0, l.length - 1); return l.map((d, k) => (k === i ? n : modo === 'maior' ? sorte(1, n) : sorte(n, d))); }
  const x = l.map(() => 1); for (let falta = n - l.length, volta = 0; falta > 0 && volta < 5000; volta++) { const i = sorte(0, l.length - 1); if (x[i] < l[i]) { x[i]++; falta--; } } return x;
}
// tira da ficha de outra pessoa o efeito cuja condição já acabou. vale: os oid que continuam de pé
export function limpa(f, vale) { const l = lista(f && f.ativos), r = l.filter((a) => !(a && a.or && a.or.alvo && !vale.has(a.or.oid))); return r.length < l.length ? { ativos: r } : null; }
export const faltam = (a) => { const t = a.or.turnos; return a.or.fim ? 'acaba no fim do turno' : a.or.quando ? `esperando: ${a.or.quando}` : !t ? 'até acabar para quem usou' : t > 1 ? `faltam ${t} turnos` : 'último turno'; };

// ---------- a janela
const cls = (tag, c, o, ...f) => el(tag, { className: c, ...o }, ...f), but = (c, t, onclick, o = {}) => cls('button', c, { type: 'button', onclick, ...o }, t);
const entrada = (rotulo, o = {}) => { const e = o.linhas ? cls('textarea', 'og-in', { rows: 2, maxLength: 200, placeholder: o.dica || '' }) : cls('input', 'og-in', { type: 'text', maxLength: o.max || 60, placeholder: o.dica || '', autocomplete: 'off' }); if (o.numero) e.inputMode = 'numeric'; e.setAttribute('aria-label', rotulo); return e; };
const seletor = (rotulo, ops, muda) => { const e = cls('select', 'og-in', { onchange: () => muda && muda(e.value) }, ...ops.map(([v, t]) => el('option', { value: v }, t))); e.setAttribute('aria-label', rotulo); return e; };
const olho = (on) => cls('i', 'og-olho' + (on ? ' on' : ''), {});
function abre(titulo, filhos, desiste) { const j = janela(titulo, filhos, desiste); j.corpo.classList.add('og'); j.corpo.style.cssText = ''; j.corpo.parentElement.classList.add('og-fundo'); j.corpo.querySelector('h2').style.cssText = ''; return j; }
// o: { circ, pe, san, ficha, pericias: [[valor, nome]], tipos: [tipos de dano], regra, D, ve }. ve: { eu, nome, criatura, nums: [[rótulo, valor]] }, o alvo já escolhido no mapa.
// Devolve a escolha, ou null se a pessoa desistiu
export function escolhe(o) { return o.circ === PURA.circ ? janelaPura(o) : puro(o.ficha) ? janelaLivre(o) : janelaCompra(o); }
const condicoesDeUso = (eu) => [eu ? 'Tirei 20 no dado em um teste de Presença, Intelecto ou Reflexos.' : 'Tirei 20 no dado em um teste contra essa pessoa.', eu ? 'Usei em mim um ritual que tem efeito sobre mim.' : 'Um ritual dessa pessoa já me afetou.', 'O mestre aprovou esta mudança.'];
function tresCondicoes(feitas, muda) { // os três olhos que precisam abrir
  const bs = [0, 1, 2].map((i) => { const b = but('og-cond', '', () => { feitas[i] = !feitas[i]; pinta(); muda && muda(); }); return b; }); let eu = true;
  const pinta = () => condicoesDeUso(eu).forEach((t, i) => { bs[i].replaceChildren(olho(feitas[i]), el('span', {}, t)); bs[i].setAttribute('aria-pressed', String(!!feitas[i])); });
  pinta(); return { caixa: cls('div', 'og-conds', { role: 'group', 'aria-label': 'Condições para usar' }, ...bs), pinta: (v) => { eu = v; pinta(); } };
}
const custos = (o, perde) => cls('p', 'og-custo', {}, el('b', {}, `${o.pe} PE`), perde ? el('b', {}, `${perde} de Sanidade`) : null, el('span', {}, `Dura ${TURNOS} turnos. Condições ativas: ${condicoes(o.ficha).length} de ${o.circ}.${o.regra ? ' Depois, você testa Ocultismo pela regra da campanha.' : ''}`));
const rodape = (erro, nao, sim, nome, resumo) => cls('div', 'og-pe', {}, erro, resumo, botao('Desistir', nao), but('og-vai', nome, sim));
const aviso = () => { const e = cls('p', 'og-erro', { hidden: true }); e.setAttribute('role', 'alert'); return { e, diz: (t) => { e.textContent = t; e.hidden = !t; } }; };

function janelaCompra(o) {
  return new Promise((ok) => {
    const st = { em: 'eu', dado: {}, critico: 0, pers: [], ruimPer: false, teste: false, ruimTeste: false, dano: '', resiste: false, abertos: new Set(), menos5: false, gatilho: false }, feitas = [], perde = custoSan(o.san), eu = () => st.em === 'eu', er = aviso();
    const nome = entrada('Em quem', { dica: o.mapa ? 'Você escolhe o alvo no mapa' : 'Nome da pessoa ou criatura' }), per = seletor('Em qual teste', [['', 'O próximo, seja qual for'], ...Object.entries(ATR).map(([a, x]) => ['@' + a, 'Qualquer um de ' + x]), ...o.pericias]), rd = entrada('Quanto de resistência', { numero: 1, max: 3, dica: 'Quanto' }), tipo = seletor('Contra qual dano', [['Tudo', 'Qualquer dano'], ...o.tipos.map((x) => [x, x])]), quando = entrada('Quando o efeito começa', { max: 120, dica: 'Ex.: quando eu cair abaixo de 10 de vida' }), sacr = entrada('O sacrifício', { max: 120, dica: 'O mestre escolhe' });
    const txt = Object.fromEntries(Object.entries(LOJA).filter(([, x]) => x.t).map(([k, x]) => [k, entrada(x.t, { linhas: 1, dica: x.t })])), nomePer = (v) => (o.pericias.find((x) => x[0] === v) || [v, v])[1];
    const mais = seletor('Escolher uma perícia', [['', 'Escolher perícia'], ...o.pericias], (v) => { if (v && !st.pers.includes(v)) st.pers.push(v); mais.value = ''; pinta(); });
    const escolha = () => { const itens = []; for (const [a, v] of Object.entries(st.dado)) if (v) itens.push({ k: 'dado', a, v }); if (st.critico) itens.push({ k: 'critico', v: st.critico }); for (const p of st.pers) itens.push({ k: 'pericia', per: p, ruim: !eu() && st.ruimPer }); if (st.teste) itens.push({ k: 'teste', per: per.value, ruim: !eu() && st.ruimTeste }); if (st.dano) itens.push({ k: 'dano', dano: st.dano }); if (st.resiste && eu()) itens.push({ k: 'resiste', rd: parseInt(rd.value, 10), tipo: tipo.value }); for (const k of st.abertos) itens.push({ k, txt: limpo(txt[k].value), ...(k === 'ritual' ? { menos5: st.menos5 } : {}) }); return { circ: o.circ, em: st.em, nome: eu() ? '' : limpo(nome.value, 60) || (o.mapa ? 'o alvo' : ''), itens, ...(st.gatilho ? { quando: limpo(quando.value, 120) || '…' } : {}) }; };
    const topo = cls('div', 'og-topo', {}), corpo = cls('div', 'og-grade', {}), resumo = cls('p', 'og-resumo', { 'aria-live': 'polite' }), conds = tresCondicoes(feitas);
    const resta = () => PONTOS[st.em] - gasto(escolha()), cabe = (k, n = 1) => resta() >= LOJA[k].p[eu() ? 0 : 1] * n;
    const chip = (t, on, faz, pode = true, dica) => but('og-chip', t, () => { faz(); pinta(); }, { ariaPressed: String(!!on), disabled: !on && !pode, ...(dica ? { title: dica } : {}) });
    const passo = (rotulo, v, min, max, poe, k) => { const b = (d, s) => { const n = v + d; return but('og-mm', s, () => { poe(n); pinta(); foca(rotulo + d); }, { ariaLabel: `${rotulo}, ${d > 0 ? 'mais' : 'menos'} um`, disabled: n < min || n > max || (Math.abs(n) > Math.abs(v) && !cabe(k)) }); }; const m = b(-1, '−'), p = b(1, '+'); m.dataset.f = rotulo + -1; p.dataset.f = rotulo + 1; return cls('div', 'og-passo' + (v ? ' on' : ''), {}, el('span', {}, rotulo), m, el('b', {}, v ? menos(v > 0 ? '+' + v : String(v)) : '0'), p); };
    const foca = (f) => { const e = [...corpo.querySelectorAll('[data-f]')].find((x) => x.dataset.f === f); if (e && !e.disabled) e.focus(); };
    const carta = (k, titulo, linha, on, ...dentro) => cls('section', 'og-carta' + (on ? ' on' : ''), { ariaLabel: titulo }, el('h3', {}, titulo, cls('small', '', {}, plural(LOJA[k].p[eu() ? 0 : 1], 'ponto', 'pontos') + (['dado', 'critico', 'pericia'].includes(k) ? ' cada' : ''))), linha ? cls('p', 'og-dica', {}, linha) : null, ...dentro);
    const tipoSinal = (k) => (eu() ? [] : [cls('div', 'og-chips', {}, chip('Ajudar, +5', !st[k], () => { st[k] = false; }), chip('Atrapalhar, −5', st[k], () => { st[k] = true; }))]);
    function pinta() {
      const max = PONTOS[st.em], r = resta(), V = VALOR[st.em];
      topo.replaceChildren(cls('div', 'og-quem', { role: 'group', 'aria-label': 'Em quem é o efeito' }, ...[['eu', 'Em mim'], ['outro', 'Em outra pessoa']].map(([v, t]) => but('og-chip', t, () => { if (st.em === v) return; Object.assign(st, { em: v, dado: {}, critico: 0, pers: [], teste: false, dano: '', resiste: false, gatilho: false }); st.abertos.clear(); conds.pinta(v === 'eu'); pinta(); }, { ariaPressed: String(st.em === v) }))), eu() ? '' : o.mapa ? cls('p', 'og-dica', {}, 'Você escolhe o alvo no mapa.') : nome,
        cls('div', 'og-pontos', { role: 'status' }, ...Array.from({ length: max }, (_, i) => olho(i < r)), el('span', {}, r > 0 ? `${plural(r, 'ponto livre', 'pontos livres')} de ${max}` : 'Todos os pontos usados')));
      const nivelDe = (k) => (LOJA[k].c || 1) <= o.circ;
      corpo.replaceChildren(
        carta('dado', LOJA.dado.n, eu() ? 'Rola mais d20 nos testes do atributo.' : 'Dá ou tira 1 dado em cada atributo.', Object.values(st.dado).some(Boolean), ...Object.entries(ATR).map(([a, n]) => passo(n, st.dado[a] || 0, eu() ? 0 : -1, eu() ? 3 : 1, (v) => { st.dado[a] = v; }, 'dado'))),
        cls('div', 'og-col', {},
          carta('critico', LOJA.critico.n, `O crítico sai com ${plural(Math.max(1, st.critico), 'número', 'números')} a menos no dado, em qualquer ataque.`, st.critico, passo('Margem', st.critico, 0, MAX.critico, (v) => { st.critico = v; }, 'critico')),
          carta('dano', LOJA.dano.n, 'Em ataques com arma. Dano de ritual não muda.', st.dano, cls('div', 'og-chips', {}, ...DANOS[st.em].map((d) => chip(menos(d), st.dano === d, () => { st.dano = st.dano === d ? '' : d; }, !!st.dano || cabe('dano'))))),
          ...(eu() && nivelDe('resiste') ? [carta('resiste', LOJA.resiste.n, '', st.resiste, cls('div', 'og-chips', {}, chip('Ganhar resistência', st.resiste, () => { st.resiste = !st.resiste; }, cabe('resiste'))), ...(st.resiste ? [cls('div', 'og-lado', {}, rd, tipo)] : []))] : [])),
        cls('div', 'og-col', {},
          carta('pericia', LOJA.pericia.n, `${eu() ? '+' : '±'}${V.pericia} em uma perícia, pelos ${TURNOS} turnos.`, st.pers.length, ...(st.pers.length ? [cls('div', 'og-chips', {}, ...st.pers.map((p) => chip(nomePer(p) + ' ×', true, () => { st.pers = st.pers.filter((q) => q !== p); })))] : []), ...(st.pers.length ? tipoSinal('ruimPer') : []), ...(cabe('pericia') && st.pers.length < MAX.pericia ? [mais] : [])),
          carta('teste', LOJA.teste.n, `${eu() ? '+' : '±'}${V.teste}, e some depois de usar.`, st.teste, cls('div', 'og-chips', {}, chip(eu() ? `+${V.teste} em um teste` : 'Mudar um teste', st.teste, () => { st.teste = !st.teste; }, cabe('teste'))), ...(st.teste ? [...tipoSinal('ruimTeste'), per] : []))),
        cls('section', 'og-carta og-larga' + (st.abertos.size ? ' on' : ''), { ariaLabel: 'Mudar as regras' }, el('h3', {}, 'Mudar as regras', cls('small', '', {}, '2 pontos')), cls('div', 'og-chips', {}, ...Object.entries(LOJA).filter(([, x]) => x.t).map(([k, x]) => chip(nivelDe(k) ? x.n : `${x.n} (${x.c}º círculo)`, st.abertos.has(k), () => { if (st.abertos.has(k)) st.abertos.delete(k); else st.abertos.add(k); }, nivelDe(k) && cabe(k)))),
          ...[...st.abertos].flatMap((k) => [txt[k], ...(k === 'ritual' ? [cls('div', 'og-chips', {}, chip('Diminuir em 5 o dano desse ritual', st.menos5, () => { st.menos5 = !st.menos5; }))] : [])]), ...(st.abertos.size ? [cls('p', 'og-dica', {}, 'A mudança nunca aumenta nem anula o dano de um ritual.')] : [])),
        cls('section', 'og-carta og-larga' + (st.gatilho ? ' on' : ''), { ariaLabel: LOJA.gatilho.n }, el('h3', {}, LOJA.gatilho.n, cls('small', '', {}, '1 ponto')), cls('p', 'og-dica', {}, `O efeito fica guardado e só começa quando acontecer o que você escrever. Os ${TURNOS} turnos contam a partir daí.`), cls('div', 'og-chips', {}, chip('Guardar para um momento', st.gatilho, () => { st.gatilho = !st.gatilho; }, cabe('gatilho'))), ...(st.gatilho ? [quando] : [])));
      diz();
    }
    function diz() { const c = escolha(); let t = ''; try { const m = c.itens.length ? monta(c) : null; t = m ? m.n.replace(/ \(saiu \d+\)/, '') + (c.quando && c.quando !== '…' ? `. Começa ${/^quando/i.test(c.quando) ? '' : 'quando: '}${c.quando}` : '') : ''; } catch { t = ''; } resumo.textContent = t || 'Monte o efeito. Você pode misturar as opções e deixar ponto sem usar.'; resumo.classList.toggle('vazio', !t); er.diz(''); }
    let feito = null; const sai = () => { j.fechar(); ok(feito); }, sim = () => {
      const c = escolha(); if (st.gatilho && !limpo(quando.value)) return er.diz('Escreva o momento em que o efeito começa.'); const e = erroDe(c); if (e) return er.diz(e); if (!perde && !limpo(sacr.value)) return er.diz('Escreva o sacrifício que o mestre escolheu.'); if (![0, 1, 2].every((i) => feitas[i])) return er.diz('Marque as três condições. Sem elas, o ritual não pode ser usado.');
      if (!perde) c.sacr = limpo(sacr.value, 120); feito = c; sai(); };
    const j = abre(`${NOME}, ${o.circ}º círculo`, [custos(o, perde), topo, corpo, ...(perde ? [] : [cls('p', 'og-dica', {}, 'Você está sem Sanidade. Qual é o outro sacrifício?'), sacr]), conds.caixa, rodape(er.e, sai, sim, 'Usar o ritual', resumo)], sai); j.corpo.addEventListener('input', diz); pinta();
  });
}
// dentro da forma pura: escolhe o alvo, vê os números dele e muda o que quiser
function janelaLivre(o) {
  return new Promise((ok) => {
    const ve = o.ve, perde = PURA.cobra ? custoSan(o.san) : 0, er = aviso(), E = o.D.EFE, so = (l) => l.filter((x) => LIVRE.includes(x[0])), nome = entrada('Em quem', { dica: 'Nome da pessoa ou criatura' }); let em = ve ? (ve.eu ? 'eu' : 'outro') : 'eu', feito = null;
    const ed = construtor({ ...o.D, EFE: { ...E, CRIAR: so(E.CRIAR), PIORAR: so(E.PIORAR) } }, o.ficha, [['teste', 5, 'todas']]), quem = cls('div', 'og-topo', {}), n = (ve && ve.nums) || [];
    const pinta = () => quem.replaceChildren(...(ve ? [cls('p', 'og-alvo', {}, 'Alvo: ', el('b', {}, ve.eu ? 'você' : ve.nome))] : [cls('div', 'og-quem', { role: 'group', 'aria-label': 'Em quem é o efeito' }, ...[['eu', 'Em mim'], ['outro', 'Em outra pessoa']].map(([v, t]) => but('og-chip', t, () => { em = v; pinta(); }, { ariaPressed: String(em === v) }))), em === 'eu' ? '' : nome])); pinta();
    const sai = () => { j.fechar(); ok(feito); }, sim = () => { if (ed.erro) return er.diz(ed.erro); const c = { livre: 1, circ: o.circ, em, nome: em === 'eu' ? '' : ve ? ve.nome : limpo(nome.value, 60), ef: ed.v }, e = erroDe(c); if (e) return er.diz(e); feito = c; sai(); };
    const j = abre(`${PURA.nome}: editar ficha`, [custos(o, perde), quem, ...(n.length ? [cls('dl', 'og-nums', {}, ...n.map(([k, v]) => el('div', {}, el('dt', {}, k), el('dd', {}, String(v)))))] : []), texto(`Com o ${o.circ}º círculo você faz até ${plural(o.circ, 'mudança', 'mudanças')}. As três condições não valem durante a forma pura.`), cls('div', 'og-ed', {}, ed.caixa), rodape(er.e, sai, sim, 'Reescrever')], sai); j.corpo.classList.add('og-pura'); j.corpo.addEventListener('input', () => er.diz(''));
  });
}
function janelaPura(o) {
  return new Promise((ok) => {
    const feitas = [], er = aviso(), P = PURA; let feito = null; const conds = tresCondicoes(feitas), sai = () => { j.fechar(); ok(feito); }, sim = () => { if (![0, 1, 2].every((i) => feitas[i])) return er.diz('Marque as três condições. Depois de ativar, elas deixam de valer.'); feito = { puro: 1, circ: P.circ, em: 'eu' }; sai(); }, li = (...l) => el('ul', {}, ...l.map((t) => el('li', {}, t)));
    const j = abre(`${NOME}, ${P.nome.toLowerCase()}`, [Object.assign(olhoDe(document), { className: 'gula-olho og-sigilo', ariaHidden: 'true' }), cls('div', 'og-dois', {},
      cls('section', 'og-carta on', {}, el('h3', {}, `Por ${P.turnos} turnos`), li(`Vida, Sanidade e esforço cheios, com +${P.pv}, +${P.san} e +${P.pe} no máximo`, `${P.acoes} ações por rodada e ${P.desl} m de deslocamento`, `+${P.atk} no acerto`, 'Você escolhe o valor dos seus dados em segredo, no botão … ao lado de Rolar', 'Edita a sua ficha ou a do alvo, sem as três condições')),
      cls('section', 'og-carta og-preco', {}, el('h3', {}, 'Quando acaba'), li('Você fica com 1 de vida e 1 de Sanidade', `Fica ${P.dorme} turnos desacordado`, 'Encerrar antes cobra o mesmo preço'))), conds.caixa, rodape(er.e, sai, sim, 'Ativar a forma pura')], sai); j.corpo.classList.add('og-pura');
  });
}
export { temEfeito };
// a tela de quem entra na forma pura (o olho abre) e de quem sai dela (as pálpebras fecham). doc: o do site ou o da mesa
const olhoDe = (doc, ...mais) => { const o = doc.createElement('div'); o.className = 'gula-olho'; for (const c of ['anel', 'iris', 'baixo', 'cima', ...mais]) { const i = doc.createElement('i'); i.className = c; o.append(i); } return o; };
export function cena(doc, qual) {
  for (const e of doc.querySelectorAll('.gula-abre,.gula-fecha')) e.remove(); const d = doc.createElement('div'), t = doc.createElement('b'), abre = qual === 'abre'; d.className = 'gula-' + qual; d.setAttribute('aria-hidden', 'true');
  if (abre) { t.textContent = PURA.nome; d.append(olhoDe(doc), t); } else { const s = doc.createElement('small'), n = doc.createElement('div'); n.className = 'noite'; t.textContent = 'A gula cobrou o preço'; s.textContent = `1 de vida, 1 de Sanidade, ${PURA.dorme} turnos desacordado`; t.append(s); d.append(olhoDe(doc, ...[0, 1, 2, 3, 4, 5].map((i) => 'caco c' + i)), n, t); }
  doc.body.append(d); setTimeout(() => d.remove(), abre ? 4300 : 6600);
}

// a ficha de quem está na forma pura deixa a página roxa. A ficha só põe a marca, porque uma camada dentro dela não cobriria a tela toda
function roxo() {
  const m = document.querySelector('.gula-marca'), t = document.querySelector('.gula-site'); if (!m) { armado = 0; return t && t.remove(); } const s = m.textContent + (armado ? `. Próxima rolagem: ${armado}` : '');
  if (t) { const p = t.querySelector('.gula-conta span'); if (p.textContent !== s) p.textContent = s; return; }
  document.body.append(cls('div', 'gula-site', {}, cls('div', 'gula-tela', { 'aria-hidden': 'true' }, el('i'), el('i')), cls('div', 'gula-conta', {}, el('span', { role: 'status' }, s), but('gula-mais', '…', armar, { ariaLabel: 'Mais opções', title: 'Mais opções' }))));
}
// Dados da gula na ficha: a pessoa escolhe em segredo quanto sai na próxima rolagem. Só fica nesta tela, e quem recebe a rolagem vê uma igual às outras
let armado = 0;
function armar() {
  document.querySelector('.gula-dados')?.remove(); const n = el('input', { type: 'number', min: '1', max: '999', value: String(armado || 20) }), poe = (d) => { n.value = String(Math.min(999, Math.max(1, (int(n.value) || 1) + d))); }, sai = (v) => { if (v != null) { armado = v; roxo(); } c.remove(); };
  n.setAttribute('aria-label', 'Quanto sai nos dados'); const c = cls('div', 'gula-dados', { role: 'dialog', ariaLabel: 'Dados da gula' }, el('h3', {}, 'Dados da gula'), el('p', {}, 'Quanto sai na sua próxima rolagem?', el('small', {}, 'Só você sabe desta escolha. Se passar do máximo dos dados, vale o máximo. O bônus entra depois.')), cls('div', 'quanto', {}, but('', '−', () => poe(-1), { ariaLabel: 'Menos um' }), n, but('', '+', () => poe(1), { ariaLabel: 'Mais um' })), cls('div', 'fim', {}, but('cheio', 'Usar', () => sai(Math.min(999, Math.max(1, int(n.value) || 1)))), but('fraco', armado ? 'Tirar a escolha' : 'Cancelar', () => sai(0))));
  c.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && e.target === n) sai(Math.min(999, Math.max(1, int(n.value) || 1))); if (e.key === 'Escape') sai(null); }; document.querySelector('.gula-site').append(c); n.focus(); n.select();
}
// a ficha chama ao rolar: devolve os valores escolhidos, uma vez só, ou null
export function usaArmado(l, modo) { if (!armado || !document.querySelector('.gula-marca')) return null; const v = armado; armado = 0; roxo(); return valoresDe(l, modo, v); }
if (typeof document !== 'undefined') setInterval(roxo, 500);
if (typeof document !== 'undefined') document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('gula.css', import.meta.url).href }));
if (typeof window !== 'undefined') window.QSMP_ORACULO = { usaArmado, acabando, fimTurno, limites, valoresDe, NOME, PE, PURA, PONTOS, SIGILO, eh, custoSan, daFicha, condicoes, espera, puro, dorme, impede, erroDe, gasto, monta, temEfeito, poe, poeNoAlvo, dispara, novoId, ligaPura, fimPura, preco, passa, encerra, limpa, faltam, escolhe, cena };
