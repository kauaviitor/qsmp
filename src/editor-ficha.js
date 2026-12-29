// As janelas que editam a ficha: ver uma perícia com os testes dela, mudar, criar e remover origem, classe, perícia,
// habilidade, ritual e item. Main.dc.html chama e passa em D as tabelas do livro e as contas da ficha (o formato do que
// é guardado está explicado lá, em cima de origemDe). Tudo passa por app.setFicha, então vale também para o mestre
// editando a ficha de um jogador. Remover mostra um aviso com "Desfazer".
import { el, janela, texto, botao, linha, faixa } from './janela.js';
import { PERICIAS } from './pericias.js';

const F = 'font-family:Inter,system-ui,sans-serif;', GRAUS = ['Destreinado', 'Treinado', 'Veterano', 'Expert'];
const ATR = { AGI: 'Agilidade', FOR: 'Força', INT: 'Intelecto', PRE: 'Presença', VIG: 'Vigor' };
const CAMPO = F + 'width:100%;box-sizing:border-box;padding:0 12px;border:1px solid #2A2A2A;border-radius:10px;background:#0C0C0C;color:#EDEDED;font-size:14px;';
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b), chave = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const limpo = (s, n) => String(s || '').trim().slice(0, n || 80);

// ---------- peças
let ids = 0;
export function campo(rotulo, valor, o = {}) {
  const id = 'ed-' + ++ids;
  const e = el(o.linhas ? 'textarea' : 'input', { id, value: valor == null ? '' : String(valor), ...(o.linhas ? { rows: o.linhas } : { type: 'text', autocomplete: 'off' }), placeholder: o.dica || '', maxLength: o.max || (o.linhas ? 6000 : 80), style: CAMPO + (o.linhas ? 'padding:10px 12px;line-height:1.55;resize:vertical' : 'height:42px') });
  if (o.numero) e.inputMode = 'numeric';
  return { e, caixa: el('div', { style: 'display:flex;flex-direction:column;gap:6px;min-width:0;' + (o.style || '') }, el('label', { htmlFor: id, style: F + 'font-size:12.5px;color:#A1A1A1' }, rotulo), e), get v() { return e.value; }, set v(x) { e.value = x; } };
}
const estiloChip = (on) => F + 'min-height:34px;padding:0 13px;border-radius:999px;font-size:13px;cursor:pointer;border:1px solid ' + (on ? '#E6E6E6;background:#E6E6E6;color:#0A0A0A' : '#2E2E2E;background:transparent;color:#BDBDBD');
// escolha com botões. varios: marca e desmarca vários; senão, um só
export function escolha(rotulo, opcoes, valor, o = {}) {
  let v = o.varios ? new Set(valor) : valor;
  const bs = opcoes.map(([k, n]) => el('button', { type: 'button', onclick: () => { if (o.varios) { if (v.has(k)) v.delete(k); else v.add(k); } else v = k; pinta(); if (o.muda) o.muda(o.varios ? [...v] : v); } }, n));
  const pinta = () => bs.forEach((b, i) => { const on = o.varios ? v.has(opcoes[i][0]) : v === opcoes[i][0]; b.style.cssText = estiloChip(on); b.setAttribute('aria-pressed', String(on)); });
  pinta();
  return { caixa: el('div', { role: 'group', 'aria-label': rotulo, style: 'display:flex;flex-direction:column;gap:7px' }, el('span', { style: F + 'font-size:12.5px;color:#A1A1A1' }, rotulo), el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px' }, ...bs)), get v() { return o.varios ? [...v] : v; }, set v(x) { v = o.varios ? new Set(x) : x; pinta(); } };
}
export function marca(rotulo, valor) {
  const e = el('input', { type: 'checkbox', checked: !!valor, style: 'width:18px;height:18px;margin:0;flex:none;accent-color:#EDEDED' });
  return { caixa: el('label', { style: F + 'display:flex;align-items:center;gap:10px;min-height:36px;font-size:13.5px;line-height:1.45;color:#D4D4D4;cursor:pointer' }, e, el('span', {}, rotulo)), get v() { return e.checked; }, set v(x) { e.checked = x; } };
}
export const lado = (...x) => el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px' }, ...x);
const titulo = (t) => el('h3', { style: F + 'margin:8px 0 0;font-size:14px;font-weight:600;color:#EDEDED' }, t);
const leve = (t, f, cor) => el('button', { type: 'button', onclick: f, style: F + 'min-height:44px;padding:0 6px;border:0;background:transparent;font-size:13.5px;cursor:pointer;text-decoration:underline;text-underline-offset:3px;color:' + (cor || '#A1A1A1') }, t);
const rodape = (esq, ...dir) => el('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;position:sticky;bottom:-26px;margin:8px -26px -26px;padding:14px 26px;background:#111;border-top:1px solid #222' }, ...esq.filter(Boolean), el('div', { style: 'display:flex;gap:8px;margin-left:auto' }, ...dir));

function abre(nome, corpo, largura, aoEsc) {
  const j = janela(nome, corpo, aoEsc || (() => j.fechar())); j.corpo.style.width = (largura || 560) + 'px'; return j;
}
// janela com campos. salva() devolve o texto do erro, ou nada quando deu certo. Sair com mudança não salva pede um segundo clique
export function formulario(nome, corpo, salva, esq = [], o = {}) { // o.ok: o nome do botão. o.fechou: chamado quando a janela some
  const erro = texto(''); erro.setAttribute('role', 'alert'); erro.style.color = '#F0A3A3'; erro.hidden = true;
  let mudou = false, avisou = false;
  const sai = () => { if (mudou && !avisou) { avisou = true; cancela.textContent = 'Sair sem salvar'; return; } j.fechar(); };
  const cancela = botao('Cancelar', sai);
  const ok = () => { const e = salva(); if (e) { erro.textContent = e; erro.hidden = false; erro.scrollIntoView({ block: 'nearest' }); return; } j.fechar(); };
  const j = abre(nome, [...corpo, erro, rodape(esq.map(([t, f, cor]) => leve(t, () => { if (f() !== false) j.fechar(); }, cor)), cancela, botao(o.ok || 'Salvar', ok, true))], 560, sai);
  if (o.fechou) { const f = j.fechar; j.fechar = () => { f(); o.fechou(); }; }
  const toca = () => { mudou = true; if (avisou) { avisou = false; cancela.textContent = 'Cancelar'; } };
  j.corpo.addEventListener('input', toca); j.corpo.addEventListener('click', (e) => { if (e.target.closest('[aria-pressed]')) toca(); });
  j.corpo.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type === 'text') { e.preventDefault(); ok(); } });
  return j;
}

// ---------- gravar
const daFicha = (app, id) => (app.charDe(id) || {}).ficha || {}, obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
let avisoT;
// muda a ficha e deixa desfazer: volta só os campos mexidos, e só se a mesma ficha ainda estiver aberta
function comVolta(app, id, msg, patch) {
  const quem = app.charDe(id); if (!quem) return;
  const p = typeof patch === 'function' ? patch(daFicha(app, id)) : patch, antes = {};
  Object.keys(p).forEach((k) => { const v = daFicha(app, id)[k]; antes[k] = v != null ? v : k === 'pericias' || k === 'outrosPer' ? {} : k === 'origem' ? '' : null; });
  app.setFicha(id, p); clearTimeout(avisoT);
  const f = faixa('qsmp-desfazer', msg, [botao('Desfazer', () => { clearTimeout(avisoT); f.remove(); const c = app.charDe(id); if (c && c.id === quem.id) app.setFicha(id, antes); })]);
  Object.assign(f.style, { top: 'auto', bottom: '20px', width: 'max-content', flexWrap: 'nowrap' }); f.firstChild.style.flex = '1 1 auto';
  avisoT = setTimeout(() => f.remove(), 8000);
}
// troca um item da lista. Se a lista mudou enquanto a janela estava aberta, acha o item pelo conteúdo
function naLista(l, i, era) { return igual(l[i], era) ? i : l.findIndex((x) => igual(x, era)); }
function guardaNaLista(app, id, k, i, era, novo) {
  app.setFicha(id, (f) => { const l = (f[k] || []).slice(), n = era ? naLista(l, i, era) : -1; if (n < 0) l.push(novo); else l[n] = novo; return { [k]: l }; });
}
export function tiraDaLista(app, id, k, i) {
  const x = (daFicha(app, id)[k] || [])[i]; if (!x) return;
  comVolta(app, id, x.nome + ' saiu da ficha.', (f) => ({ [k]: f[k].filter((_, n) => n !== i) }));
}

// ---------- perícia
const chip = (t) => el('span', { style: F + 'font-size:12.5px;color:#A1A1A1' }, t);
export function pericia(app, id, D, n, rola) {
  const acha = () => D.periciasDe(daFicha(app, id)).find((p) => p.n === n); if (!acha()) return;
  const total = el('b', { style: "font-family:Caveat,'Segoe Print',cursive;font-size:34px;line-height:1;color:#EDEDED" }), nota = texto('', true), testes = el('div', { style: 'display:flex;flex-direction:column' });
  const p0 = acha(), rolar = (t) => { j.fechar(); rola(acha(), t && t.nome + (/^\d+$/.test(t.dt) ? ' (dificuldade ' + t.dt + ')' : '')); };
  const mostra = () => {
    const f = daFicha(app, id), p = acha(), g = D.grauDe(f, n), b = g * 5 + D.outrosDe(f, n), o = D.origemDe(f), daO = o && o.per.includes(n), [dados, modo] = D.dadosDe(D.EFE.soma(f).attrs[p.attr.toLowerCase()] || 0, D.EFE.dadoSoma(f, n)), som = D.EFE.fontesDe(f, 'per:' + n);
    total.textContent = dados + 'd20' + (modo === 'lo' ? ', fica o menor' : '') + (b ? (b > 0 ? ' + ' : ' − ') + Math.abs(b) : '');
    nota.textContent = [daO && 'Vem da origem ' + o.nome + '.', som.length && 'Soma sozinho: ' + som.map(([q, v]) => q + ' (' + (typeof v === 'number' ? (v > 0 ? '+' : '−') + Math.abs(v) : v) + ')').join(', ') + '.', p.treinada && (g ? 'Só funciona com treino, e você tem.' : 'Só funciona com treino, e você ainda não tem.'), p.carga && 'Sofre a penalidade de carga.', p.kit && 'Alguns testes pedem um kit: sem ele, −5.'].filter(Boolean).join(' '); nota.hidden = !nota.textContent;
    testes.replaceChildren(...(p.testes.length ? p.testes.map((t) => {
      const falta = t.grau > g;
      return el('div', { style: 'display:flex;gap:14px;align-items:flex-start;padding:12px 0;border-top:1px solid #222' },
        el('div', { style: F + 'flex:1;min-width:0;font-size:13.5px;line-height:1.5;color:#A8A8A8' },
          el('div', { style: 'display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline' }, el('b', { style: 'font-size:14.5px;font-weight:600;color:' + (falta ? '#A1A1A1' : '#EDEDED') }, t.nome), t.dt && el('span', { style: 'color:#D9B878' }, (/^\d/.test(t.dt) ? 'dificuldade ' : '') + t.dt)),
          t.txt && el('div', { style: 'margin-top:3px;white-space:pre-line' }, t.txt),
          t.grau ? el('div', { style: 'margin-top:3px;font-size:12.5px;color:' + (falta ? '#F0A3A3' : '#8F8F8F') }, falta ? 'Você precisa ser ' + GRAUS[t.grau].toLowerCase() + '.' : 'Pede ' + GRAUS[t.grau].toLowerCase() + '.') : null),
        el('button', { type: 'button', onclick: () => rolar(t), 'aria-label': 'Rolar ' + p.nome + ', ' + t.nome, style: F + 'flex:none;min-height:36px;padding:0 14px;border:1px solid #333;border-radius:999px;background:transparent;color:#D4D4D4;font-size:13px;cursor:pointer' }, 'Rolar'));
    }) : [texto('Nenhum teste escrito ainda. Clique em Editar para criar.', true)]));
  };
  const grau = escolha('Treino', GRAUS.map((x, i) => [i, x + (i ? ' +' + i * 5 : '')]), D.grauDe(daFicha(app, id), n), { muda: (g) => { app.setFicha(id, (f) => poeGrau(D, f, n, g)); depois(); } });
  const outros = campo('Outros bônus', (daFicha(app, id).outrosPer || {})[n] || '', { dica: '0', max: 4, style: 'width:110px;flex:none' });
  outros.e.addEventListener('input', () => { const v = parseInt(outros.v, 10); app.setFicha(id, (f) => { const o = { ...obj(f.outrosPer) }; if (isNaN(v)) delete o[n]; else o[n] = v; return { outrosPer: o }; }); depois(); });
  const depois = () => setTimeout(mostra, 60);
  const j = abre(p0.nome, [chip(ATR[p0.attr] + (p0.minha ? ', criada por você' : '')), p0.desc && texto(p0.desc),
    el('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px;padding:12px 16px;border-radius:12px;background:#0B0B0B' }, total, el('div', { style: 'margin-left:auto' }, botao('Rolar', () => rolar(), true))),
    nota, el('div', { style: 'display:flex;flex-wrap:wrap;gap:12px 20px;align-items:flex-end' }, grau.caixa, outros.caixa), titulo('Testes que dá para fazer'), testes,
    rodape([leve('Tirar da ficha', () => { j.fechar(); tiraPericia(app, id, D, n); }, '#F0A3A3'), leve('Editar', () => { j.fechar(); editaPericia(app, id, D, n); }, '#EDEDED')], botao('Fechar', () => j.fechar()))]);
  mostra();
}
// destreinar uma perícia que vem da origem tira ela da origem
function poeGrau(D, f, n, g) {
  const p = { pericias: { ...obj(f.pericias), [n]: Math.max(0, g - (D.EFE.soma(f).mais[n] || 0)) } }, o = D.origemDe(f); // o grau que um poder dá continua por cima
  if (!g && o && o.per.includes(n)) p.origemEd = { ...obj(f.origemEd), per: o.per.filter((x) => x !== n) };
  return p;
}
function tiraPericia(app, id, D, n) {
  const p = D.periciasDe(daFicha(app, id), true).find((x) => x.n === n); if (!p) return;
  comVolta(app, id, p.nome + ' saiu da ficha.', (f) => p.minha ? { perMinhas: (f.perMinhas || []).filter((x) => x.nome !== n) } : { perEd: { ...obj(f.perEd), [n]: { ...obj(obj(f.perEd)[n]), fora: true } } });
}
export function foraDaFicha(app, id, D) {
  const lugar = el('div', { style: 'display:flex;flex-direction:column' });
  const mostra = () => {
    const l = D.periciasDe(daFicha(app, id), true).filter((p) => p.fora); if (!l.length) { j.fechar(); return; }
    lugar.replaceChildren(...l.map((p) => el('div', { style: F + 'display:flex;align-items:center;min-height:52px;border-top:1px solid #222;font-size:14px;color:#D4D4D4' }, el('span', { style: 'flex:1' }, p.nome), botao('Trazer de volta', () => {
      app.setFicha(id, (f) => { const e = { ...obj(f.perEd) }, x = { ...obj(e[p.n]) }; delete x.fora; if (Object.keys(x).length) e[p.n] = x; else delete e[p.n]; return { perEd: e }; }); setTimeout(mostra, 60);
    }))));
  };
  const j = abre('Perícias fora da ficha', [texto('Voltam com o treino que tinham.', true), lugar, linha(botao('Fechar', () => j.fechar()))], 440); mostra();
}
export const novaPericia = (app, id, D) => editaPericia(app, id, D, null);
function editaPericia(app, id, D, n) {
  const p = n == null ? { nome: '', attr: 'INT', desc: '', testes: [], minha: true } : D.periciasDe(daFicha(app, id), true).find((x) => x.n === n); if (!p) return;
  const nome = campo('Nome', p.nome, { max: 40, dica: 'ex.: Culinária' }), attr = escolha('Atributo', D.ATRS_PER.map((a) => [a, ATR[a]]), p.attrFicha || p.attr), desc = campo('Descrição', p.desc, { linhas: 3, dica: 'o que esta perícia faz' });
  const linhas = [], lugar = el('div', { style: 'display:flex;flex-direction:column;gap:12px' });
  const poe = (t, foco) => {
    const a = campo('Teste', t.nome, { dica: 'ex.: Cozinhar' }), b = campo('Dificuldade', t.dt, { dica: 'ex.: 20, ou contra Vontade', max: 120 }), c = campo('Como funciona', t.txt, { linhas: 2 }), g = escolha('Quem pode', [[0, 'Qualquer um'], [1, 'Treinado'], [2, 'Veterano'], [3, 'Expert']], t.grau || 0);
    const x = { a, b, c, g }, cx = el('div', { style: 'display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:12px;background:#0B0B0B' }, lado(a.caixa, b.caixa), c.caixa, g.caixa, el('div', { style: 'display:flex;justify-content:flex-end;margin:-6px 0 -8px' }, leve('Remover teste', () => { linhas.splice(linhas.indexOf(x), 1); cx.remove(); lugar.dispatchEvent(new Event('input', { bubbles: true })); }, '#F0A3A3')));
    linhas.push(x); lugar.append(cx); if (foco) a.e.focus();
  };
  p.testes.forEach((t) => poe(t));
  formulario(n == null ? 'Nova perícia' : 'Editar ' + p.nome, [nome.caixa, attr.caixa, desc.caixa, titulo('Testes'), lugar, el('div', {}, botao('Adicionar teste', () => poe({ nome: '', dt: '', txt: '', grau: 0 }, true)))], () => {
    const nm = limpo(nome.v, 40); if (!nm) return 'A perícia precisa de um nome.';
    if (D.periciasDe(daFicha(app, id), true).some((x) => x.n !== n && (chave(x.nome) === chave(nm) || chave(x.n) === chave(nm)))) return 'Já existe uma perícia com esse nome.';
    const ts = linhas.map((x) => ({ nome: limpo(x.a.v), dt: limpo(x.b.v, 120), txt: x.c.v.trim(), grau: x.g.v })).filter((t) => t.nome || t.txt);
    if (ts.some((t) => !t.nome)) return 'Um dos testes está sem nome.';
    const novo = { nome: nm, attr: attr.v, desc: desc.v.trim(), testes: ts };
    if (p.minha) app.setFicha(id, (f) => {
      const l = (f.perMinhas || []).slice(), i = l.findIndex((x) => x.nome === n), r = {}; if (i < 0) l.push(novo); else l[i] = novo; r.perMinhas = l;
      if (n != null && nm !== n) { // o treino e a origem seguem o nome novo
        for (const k of ['pericias', 'outrosPer']) { const o = { ...obj(f[k]) }; if (n in o) { o[nm] = o[n]; delete o[n]; } r[k] = o; }
        const o = D.origemDe(f); if (o && o.per.includes(n)) r.origemEd = { ...obj(f.origemEd), per: o.per.map((x) => (x === n ? nm : x)) };
      }
      return r;
    });
    else app.setFicha(id, (f) => {
      const e = { ...obj(f.perEd) }, x = {}, livro = PERICIAS[n] || { desc: '', testes: [] }, tl = livro.testes.map((t) => ({ nome: t[0], dt: t[1], txt: t[2], grau: t[3] || 0 }));
      if (obj(e[n]).fora) x.fora = true; if (nm !== n) x.nome = nm; if (attr.v !== p.attrLivro) x.attr = attr.v; if (novo.desc !== livro.desc) x.desc = novo.desc; if (!igual(ts, tl)) x.testes = ts;
      if (Object.keys(x).length) e[n] = x; else delete e[n]; return { perEd: e };
    });
  }, [p.editada && ['Voltar ao original', () => { comVolta(app, id, p.nome + ' voltou ao original.', (f) => { const e = { ...obj(f.perEd) }; delete e[n]; return { perEd: e }; }); }]].filter(Boolean));
}

// ---------- efeitos que a pessoa cria: linhas de [o que, quanto, em quê]. O formato e a conta estão em efeitos.js
const lista1 = (rotulo, ops, v, muda) => { const e = el('select', { 'aria-label': rotulo, onchange: () => { e.dispatchEvent(new Event('input', { bubbles: true })); if (muda) muda(e.value); }, style: CAMPO + 'height:42px;min-width:0' }, ...ops.map(([k, n]) => (Array.isArray(n) ? el('optgroup', { label: k }, ...n.map((o) => el('option', { value: o[0] }, o[1]))) : el('option', { value: k }, n)))); e.value = v; if (e.selectedIndex < 0) e.selectedIndex = 0; return e; };
export function construtor(D, f, ef) {
  const E = D.EFE, linhas = [], lugar = el('div', { style: 'display:flex;flex-direction:column;gap:10px' }), pers = D.periciasDe(f, true).map((p) => [p.n, p.nome]);
  const alvos = (t) => (t === 'pericia' ? E.ALVOS.grupo.concat(pers) : t === 'periciaSo' ? pers : t === 'tipoSo' ? E.ALVOS.tipo.slice(2) : E.ALVOS[t] || null);
  // penalidade tem '-' na frente aqui dentro. A pessoa escreve quanto perde, e o número vai negativo para a ficha
  const nomes = (l, p) => l.map((c) => [p + c[0], c[1]]), MUDA = [['Bônus', nomes(E.CRIAR, '')], ['Penalidades', nomes(E.PIORAR, '-')]], avisa = () => lugar.dispatchEvent(new Event('input', { bubbles: true }));
  const poe = (e) => {
    const pior = E.ruim(e) && E.PIORAR.some((c) => c[0] === e[0]), x = {}, cx = el('div', { style: 'display:grid;grid-template-columns:minmax(0,1.9fr) 66px minmax(0,1.3fr) 44px;gap:8px;align-items:center' });
    const monta = (k, v, a) => {
      const ruim = k[0] === '-', T = ruim ? E.PIORAR : E.CRIAR, C = T.find((c) => c[0] === (ruim ? k.slice(1) : k)) || T[0], ops = alvos(C[2]), sel = lista1('O que muda', MUDA, (ruim ? '-' : '') + C[0], (q) => { monta(q); x.a?.focus(); }); x.k = C[0]; x.ruim = ruim; if (ruim) sel.style.color = '#F0A3A3';
      x.v = C[3] === null ? null : el('input', { type: 'text', 'aria-label': ruim ? 'Quanto perde' : 'Quanto', value: v == null ? C[3] : v, maxLength: 7, style: CAMPO + 'height:42px;padding:0 8px;text-align:center' }); x.a = ops ? lista1('Em quê', ops, a) : null;
      cx.replaceChildren(sel, x.v || el('span'), x.a || el('span'), el('button', { type: 'button', 'aria-label': 'Remover efeito', onclick: () => { linhas.splice(linhas.indexOf(x), 1); cx.remove(); avisa(); }, style: F + 'width:44px;height:42px;border:0;background:transparent;color:#F0A3A3;font-size:20px;cursor:pointer' }, '×'));
    };
    monta((pior ? '-' : '') + e[0], pior ? (E.ruim([e[0], e[1]]) ? String(e[1]).replace(/^[-−]/, '') : e[1]) : e[1], e[2]); linhas.push(x); lugar.append(cx);
  };
  (ef || []).forEach(poe);
  return { caixa: el('div', { style: 'display:flex;flex-direction:column;gap:10px' }, lugar, el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' }, ...[['Adicionar efeito', ['per', 2, 'todas']], ['Adicionar penalidade', ['teste', -5, 'todas']]].map(([t, e]) => botao(t, () => { poe(e); avisa(); lugar.lastChild.querySelector('select').focus(); })))),
    get v() { return linhas.map((x) => { const bruto = x.v ? x.v.value.trim() : 1, rod = /Rod$/.test(x.k), atr = !x.ruim && Object.keys(ATR).find((a) => chave(a) === chave(bruto) || chave(ATR[a]) === chave(bruto)), v = x.k === 'extra' ? String(bruto) : rod ? String(bruto).toLowerCase().replace(/^[-−]\s*/, '') : x.ruim && x.v ? -Math.abs(parseInt(String(bruto).replace('−', '-'), 10)) : atr ? atr.toLowerCase() : parseInt(String(bruto).replace('−', '-'), 10); return x.a ? [x.k, v, x.a.value] : [x.k, v]; }); },
    get erro() { return this.v.some(([k, v]) => (k === 'extra' ? !/^\d{0,2}d\d{1,3}( .+)?$/.test(v) : /Rod$/.test(k) ? !/^(\d{1,3}|\d{0,2}d\d{1,3}([+-]\d{1,3})?)$/.test(v) : typeof v === 'number' && isNaN(v))) ? 'Um dos efeitos está sem o número. Use um número, o nome de um atributo ou, no dano extra e na perda por rodada, dados como 1d6.' : ''; } };
}
// botões que gastam PE, Sanidade, vida ou o próprio item (ou nada) e valem para um teste ou para a cena
function construtorUsos(D, f, usos, deItem) {
  const linhas = [], lugar = el('div', { style: 'display:flex;flex-direction:column;gap:12px' });
  const poe = (u) => {
    const n = campo('Nome do botão', u.n, { max: 50, dica: 'ex.: Foco total' }), pe = campo('Gastar PE', u.pe == null ? 1 : u.pe, { max: 2, numero: true }), san = campo('Gastar Sanidade', u.san || 0, { max: 2, numero: true }), pv = campo('Gastar vida (PV)', u.pv || 0, { max: 3, numero: true }), max = campo('Limite por cena', u.max || '', { max: 2, numero: true, dica: 'sem limite' }), tira = deItem && marca('Gasta o item ao usar', u.tira), dur = escolha('Vale por', [['teste', 'Um teste'], ['cena', 'A cena toda']], u.dur || 'teste'), ef = construtor(D, f, u.ef), x = { n, pe, san, pv, max, tira, dur, ef };
    const cx = el('div', { style: 'display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:12px;background:#0B0B0B' }, n.caixa, lado(pe.caixa, san.caixa, pv.caixa, max.caixa), ...(tira ? [tira.caixa] : []), dur.caixa, ef.caixa, el('div', { style: 'display:flex;justify-content:flex-end;margin:-6px 0 -8px' }, leve('Remover botão', () => { linhas.splice(linhas.indexOf(x), 1); cx.remove(); lugar.dispatchEvent(new Event('input', { bubbles: true })); }, '#F0A3A3')));
    linhas.push(x); lugar.append(cx);
  };
  (usos || []).forEach(poe);
  return { caixa: el('div', { style: 'display:flex;flex-direction:column;gap:12px' }, lugar, el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' }, ...[['Adicionar botão de usar', { n: '', pe: 2, ef: [['per', 5, 'todas']] }], ['Adicionar botão de aumentar o dano', { n: 'Aumentar o dano', pe: 2, ef: [['dadoArma', 1, 'todas']] }]].map(([t, u]) => botao(t, () => { poe(u); lugar.lastChild.querySelector('input').focus(); })))),
    get v() { const num = (c) => Math.max(0, parseInt(c.v, 10) || 0); return linhas.map((x) => ({ n: limpo(x.n.v, 50), pe: num(x.pe), ...(num(x.san) ? { san: num(x.san) } : {}), ...(num(x.pv) ? { pv: num(x.pv) } : {}), ...(num(x.max) ? { max: num(x.max) } : {}), ...(x.tira && x.tira.v ? { tira: 1 } : {}), dur: x.dur.v, ef: x.ef.v })); }, get erro() { return linhas.some((x) => !limpo(x.n.v)) ? 'Um dos botões de usar está sem nome.' : (linhas.find((x) => x.ef.erro) || { ef: {} }).ef.erro || ''; } };
}
const paraGuardar = (l) => (l.length ? l : null);

// ---------- origem
export function origem(app, id, D) {
  const f0 = daFicha(app, id), o = D.zero && f0.origem ? null : D.origemDe(f0), livro = (b) => D.ORIGENS.find((x) => x.nome === b), ed0 = o ? obj(f0.origemEd) : {};
  let base = o ? o.base : '';
  const troca = el('select', { 'aria-label': 'Origem do livro', style: CAMPO + 'height:42px' }, ...[['', 'Criar do zero']].concat(D.ORIGENS.map((x) => [x.nome, x.nome + (x.fonte ? ' (' + x.fonte.replace(/, p\..*/, '') + ')' : '')])).map(([v, t]) => el('option', { value: v }, t))); troca.value = base;
  const nome = campo('Nome', o ? o.nome : '', { max: 60, dica: 'ex.: Taxista da madrugada' }), desc = campo('História da origem', o ? o.desc : '', { linhas: 3, dica: 'quem a pessoa era antes do paranormal' }), poder = campo('Habilidade da origem', o ? o.poder : '', { dica: 'deixe em branco para não ter' }), ptxt = campo('O que ela faz', o ? o.poderTxt : '', { linhas: 4 });
  const lista = D.periciasDe(f0, true).filter((p) => !p.fora), nomes = new Map(lista.map((p) => [p.n, p.nome])), pers = escolha('Perícias que ela dá (o livro dá duas)', lista.map((p) => [p.n, p.nome]), o ? o.per : [], { varios: true });
  const auto = marca('', o ? o.auto : true), rot = auto.caixa.lastChild, meus = Array.isArray(ed0.ef);
  // origem criada do zero tem os próprios efeitos; a do livro usa os dela, a não ser que a pessoa peça para montar outros
  const efs = construtor(D, f0, meus ? ed0.ef : []), usos = construtorUsos(D, f0, Array.isArray(ed0.usos) ? ed0.usos : []), monta = marca('Trocar o efeito do livro pelos meus', meus), caixaEf = el('div', { style: 'display:flex;flex-direction:column;gap:12px' }, titulo('O que soma sozinho na ficha'), efs.caixa, titulo('O que dá para usar'), texto('Vira um botão na habilidade: gasta os PE e soma sozinho no teste.', true), usos.caixa);
  const pinta = () => { const a = D.AUTO_ORIGEM[base], proprio = !base || monta.v; monta.caixa.style.display = base ? 'flex' : 'none'; caixaEf.style.display = proprio ? 'flex' : 'none'; auto.caixa.style.display = a && !proprio ? 'flex' : 'none'; rot.textContent = a ? 'Somar sozinho na ficha: ' + a : ''; };
  monta.caixa.addEventListener('change', pinta);
  troca.addEventListener('change', () => { base = troca.value; const x = livro(base) || { nome: '', desc: '', per: [], poder: '', poderTxt: '' }; nome.v = x.nome; desc.v = x.desc; pers.v = x.per; poder.v = x.poder; ptxt.v = x.poderTxt; auto.v = true; monta.v = false; pinta(); });
  pinta();
  formulario(o ? 'Editar origem' : 'Escolher origem', [
    el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, el('span', { style: F + 'font-size:12.5px;color:#A1A1A1' }, 'Partir de uma origem do livro'), troca), nome.caixa, desc.caixa, pers.caixa, poder.caixa, ptxt.caixa, auto.caixa, monta.caixa, caixaEf], () => {
    const L = livro(base), e = { nome: limpo(nome.v, 60), desc: desc.v.trim(), per: pers.v, poder: limpo(poder.v), poderTxt: ptxt.v.trim(), auto: !!L && auto.v && !!(limpo(poder.v) || ptxt.v.trim()) }, proprio = !base || monta.v;
    if (!e.nome) return 'A origem precisa de um nome.';
    if (proprio) { if (efs.erro || usos.erro) return efs.erro || usos.erro; e.ef = efs.v; e.usos = usos.v; if ((e.ef.length || e.usos.length) && !e.poder) e.poder = 'Habilidade de ' + e.nome; }
    // perícia que está fora da ficha continua na origem, só não aparece aqui
    e.per = e.per.concat((o && o.base === base ? o.per : L ? L.per : []).filter((n) => !nomes.has(n) && !e.per.includes(n)));
    const mesma = L && !proprio && e.nome === L.nome && e.desc === L.desc.trim() && igual([...e.per].sort(), [...L.per].sort()) && e.poder === L.poder && e.poderTxt === L.poderTxt.trim() && (e.auto || !D.AUTO_ORIGEM[base]);
    app.setFicha(id, (f) => ({ origem: base, origemEd: mesma ? null : e, ...(o && o.base === base ? {} : { origemEsc: null }) }));
  }, [o && ['Tirar a origem', () => comVolta(app, id, 'A origem ' + o.nome + ' saiu da ficha.', { origem: '', origemEd: null, origemEsc: null }), '#F0A3A3'], o && o.editada && o.base && ['Voltar ao original', () => comVolta(app, id, 'A origem voltou ao original.', { origemEd: null })]].filter(Boolean));
}

// ---------- nome, classe e proficiências
export function personagem(app, id, D) {
  const f0 = daFicha(app, id), ch = app.charDe(id), remota = id === 'remoto', C = (k) => D.CLASSES.find((c) => c.key === k), txt = (v) => (typeof v === 'string' ? v : '');
  const quem = obj(f0.desc).jogador != null ? obj(f0.desc).jogador : remota ? (app.state.fichaRemota || {}).jogador || '' : app.state.name;
  const nome = campo('Nome do personagem', ch.nome, { max: 120 }), jog = campo('Jogador', quem, { max: 60 });
  const prof = campo('Proficiências', txt(f0.prof) || (C(f0.classe) || {}).prof || '', { linhas: 2 });
  let antes = C(f0.classe);
  const classe = escolha('Classe', D.CLASSES.filter((c) => D.OP.classes[c.key]).map((c) => [c.key, c.nome]), f0.classe, { muda: (k) => { if (!antes || prof.v.trim() === antes.prof || !prof.v.trim()) prof.v = C(k).prof; antes = C(k); } });
  const mudadas = Array.isArray(obj(f0.classeEd)[f0.classe]);
  formulario('Editar personagem', [!remota && nome.caixa, jog.caixa, classe.caixa, texto('Trocar a classe refaz vida, esforço e sanidade, menos os máximos que você escreveu à mão.', true), prof.caixa], () => {
    const nm = nome.v.trim(); if (!remota && !nm) return 'O personagem precisa de um nome.';
    if (!remota && nm !== ch.nome) app.setState((s) => { const chars = s.chars.map((c) => (c.id === id ? { ...c, nome: nm } : c)); app.save('qsmp.personagens.' + s.email, chars); return { chars }; });
    const p = prof.v.trim(), K = C(classe.v);
    app.setFicha(id, (f) => ({ classe: classe.v || '', prof: !p || (K && p === K.prof) ? null : p, ...(jog.v !== quem ? { desc: { ...obj(f.desc), jogador: jog.v.trim() } } : {}) }));
  }, [mudadas && ['Voltar as habilidades da classe', () => comVolta(app, id, 'As habilidades da classe voltaram ao original.', (f) => { const e = { ...obj(f.classeEd) }; delete e[f.classe]; return { classeEd: e }; })]].filter(Boolean));
}

// ---------- habilidade: a da origem, as da classe e as da lista
const daClasse = (D, f, muda) => { const l = D.habsDaClasse(f); return { classeEd: { ...obj(f.classeEd), [f.classe]: muda(l) } }; };
export function habilidade(app, id, D, h) {
  const nova = !h; if (nova) h = { nome: '', src: 'PRÓPRIA', txt: '', de: 'lista', idx: null, hab: { nome: '', a: 1 } };
  const era = h.hab, nome = campo('Nome', h.nome), src = campo('De onde vem', h.src, { max: 60, dica: 'ex.: ORIGEM, TRILHA, PRÓPRIA' }), txt = campo('O que ela faz', h.txt, { linhas: 8 });
  const base = h.de === 'lista' && !nova ? era.base || era.nome : '', efeito = D.AUTO_HAB[base && Object.keys(D.AUTO_HAB).find((k) => chave(k) === chave(base))], auto = marca('Somar sozinho: ' + efeito, true), daLista = h.de === 'lista', efs = daLista && construtor(D, daFicha(app, id), era.ef), usos = daLista && construtorUsos(D, daFicha(app, id), era.usos);
  formulario(nova ? 'Criar habilidade' : 'Editar habilidade', [nome.caixa, daLista && src.caixa, txt.caixa, efeito && auto.caixa, ...(daLista ? [titulo('Efeitos que você criou'), texto('Somam sozinhos na ficha e no combate' + (efeito ? ', além do efeito do livro.' : '.'), true), efs.caixa, titulo('Botões de usar'), usos.caixa] : [])], () => {
    const n = limpo(nome.v), t = txt.v.trim(); if (!n) return 'A habilidade precisa de um nome.'; if (daLista && (efs.erro || usos.erro)) return efs.erro || usos.erro;
    if (h.de === 'origem') app.setFicha(id, (f) => ({ origemEd: { ...obj(f.origemEd), poder: n, poderTxt: t } }));
    else if (h.de === 'classe') app.setFicha(id, (f) => daClasse(D, f, (l) => l.map((x, i) => (i === h.idx ? { ...x, nome: n, txt: t } : x))));
    // sem o efeito automático, a base fica vazia de propósito: assim o nome original também não conta mais
    else guardaNaLista(app, id, 'habilidades', h.idx, nova ? null : era, { ...era, nome: n, txt: t, src: limpo(src.v, 60) || 'PRÓPRIA', base: efeito && !auto.v ? '-' : nova ? '-' : base, ef: paraGuardar(efs.v), usos: paraGuardar(usos.v) });
  });
}
export function tiraHabilidade(app, id, D, h) {
  if (h.de === 'lista') return tiraDaLista(app, id, 'habilidades', h.idx);
  comVolta(app, id, h.nome + ' saiu da ficha.', (f) => h.de === 'origem' ? { origemEd: { ...obj(f.origemEd), poder: '', poderTxt: '', auto: false, ...(obj(f.origemEd).ef ? { ef: [], usos: [] } : {}) } } : daClasse(D, f, (l) => l.filter((_, i) => i !== h.idx)));
}

// ---------- ritual: criar e editar por partes. "det" guarda as partes e "txt" sai pronto delas, no formato do livro, que a mesa sabe ler
const CUSTO = [1, 1, 3, 6, 10], EXEC = ['livre', 'reação', 'movimento', 'padrão', 'completa'], ALC = [['pessoal', 'Pessoal'], ['toque', 'Toque'], ['curto', 'Curto, 9 m'], ['médio', 'Médio, 18 m'], ['longo', 'Longo, 36 m'], ['extremo', 'Extremo, 90 m']], DUR = ['instantânea', 'cena', 'sustentada', '1 rodada', '1 dia', 'permanente'];
const TIPOS_DANO = ['Sangue', 'Morte', 'Conhecimento', 'Energia', 'Fogo', 'Frio', 'Químico', 'Eletricidade', 'Mental', 'Corte', 'Impacto', 'Perfuração', 'Balístico', 'Medo'], DADO = /^\d{1,2}d\d{1,3}([+-]\d{1,3})?$/i, FORMAS = ['Discente', 'Verdadeiro'];
const plural = (n) => (n > 1 ? `até ${n} seres` : '1 ser');
export function textoRitual(d) {
  const a = d.alvo, l = ['Execução: ' + d.exec, 'Alcance: ' + d.alc, a.t === 'area' ? `Área: ${a.forma} com ${a.raio}m de raio` : (a.t === 'texto' && a.rot || 'Alvo') + ': ' + (a.t === 'voce' ? 'você' : a.t === 'ser' ? plural(a.n) : a.txt), 'Duração: ' + d.dur];
  if (d.res) l.push('Resistência: ' + d.res.per + ' ' + d.res.ef);
  const e = d.dado && !d.desc.includes(d.dado) ? (d.faz === 'cura' ? `Cura ${d.dado} pontos de vida.` : `Causa ${d.dado} pontos de dano de ${d.tipo}.`) : '';
  const f = d.formas.map((x) => { const m = [x.alc && `o alcance para “${x.alc}”`, x.raio ? `a área para “${a.forma || 'esfera'} com ${x.raio}m de raio”` : x.n && `o alvo para “${plural(x.n)}”`, x.dado && !x.txt.includes(x.dado) && `${d.faz === 'cura' ? 'a cura' : 'o dano'} para ${x.dado}`].filter(Boolean), r = [x.circ && x.circ + 'º círculo', x.afin && 'afinidade'].filter(Boolean).join(' e '); return `\n\n${x.forma} (+${x.pe} PE): ${[m.length && 'muda ' + m.join(' e ') + '.', x.txt, r && `Requer ${r}.`].filter(Boolean).join(' ')}`; });
  return l.join('\n') + '\n\n' + [d.desc, e].filter(Boolean).join('\n\n') + f.join('');
}
// parte um texto no formato do livro. O que não der para reconhecer continua na descrição
export function parteRitual(r, v) {
  let t = String(r.txt || ''); const pega = (k) => { const m = new RegExp('^' + k + ': *(.+)$', 'm').exec(t); if (!m) return ''; t = t.replace(m[0], ''); return m[1].trim(); };
  const d = { exec: pega('Execução') || 'padrão', alc: pega('Alcance') || 'curto', formas: [] }, alvo0 = pega('Alvo'), efeito = alvo0 ? '' : pega('Efeito'), alvo = alvo0 || efeito, area = pega('Área'); d.dur = pega('Duração') || 'instantânea'; const lr = pega('Resistência'), res = /^(Fortitude|Reflexos|Vontade)\b *(.*)$/.exec(lr); d.res = res ? { per: res[1], ef: res[2] || 'parcial' } : null; if (lr && !res) t = '\nResistência: ' + lr + '\n' + t;
  const raio = /([\d,]+) ?m de raio/.exec(area), ser = /^(?:até )?(\d+) seres?$/.exec(alvo); d.alvo = raio && /^(esfera|círculo|nuvem|explosão|cubo)? ?(com )?[\d,]+ ?m de raio$/i.test(area) ? { t: 'area', forma: (/^\S+/.exec(area) || ['esfera'])[0], raio: parseFloat(raio[1].replace(',', '.')) } : /^você$/i.test(alvo) ? { t: 'voce' } : ser ? { t: 'ser', n: +ser[1] } : { t: 'texto', txt: area || alvo || '1 ser', ...(area || efeito ? { rot: area ? 'Área' : 'Efeito' } : {}) };
  const n0 = (v || []).find((q) => q[0] === 'Normal'), normal = n0 && n0[2] ? n0[2][0] : '';
  for (const nome of FORMAS) { const m = new RegExp('\\n+' + nome + ' ?\\(\\+ *(\\d+) *PE\\):? *([\\s\\S]*?)(?=\\n+(?:Discente|Verdadeiro) ?\\(|$)').exec(t); if (!m) continue; t = t.replace(m[0], ''); const rolo = (v || []).find((q) => q[0] === nome); d.formas.push({ forma: nome, pe: +m[1], dado: rolo && rolo[2] && rolo[2][0] !== normal ? rolo[2][0] : '', alc: '', n: 0, raio: 0, circ: 0, afin: false, txt: m[2].trim() }); }
  d.desc = t.trim(); const n = n0; d.dado = (n && n[2] && n[2][0]) || ''; d.faz = n && n[2] ? (/cura/.test(n[2][1]) ? 'cura' : 'dano') : 'efeito'; d.tipo = { SANGUE: 'Sangue', MORTE: 'Morte', CONHECIMENTO: 'Conhecimento', ENERGIA: 'Energia', MEDO: 'Medo' }[r.el] || 'Energia'; return d;
}
export async function ritual(app, id, D, i) {
  const r = i == null ? { nome: '', circ: 1, el: 'SANGUE', txt: '' } : (daFicha(app, id).rituais || [])[i]; if (!r) return;
  const b = r.base || (D.RITUAIS.some((x) => x.nome === r.nome) ? r.nome : ''), orig = b && D.RITUAIS.find((x) => x.nome === b);
  let v = null; if (b && !r.det) try { v = ((await import('../mesa/rituais.js')).RITUAIS.find((x) => x.n === b) || {}).v; } catch (e) { /* sem os dados do livro, a pessoa preenche */ }
  const d = r.det ? JSON.parse(JSON.stringify(r.det)) : i == null ? { exec: 'padrão', alc: 'curto', alvo: { t: 'ser', n: 1 }, dur: 'instantânea', res: null, faz: 'dano', dado: '', tipo: 'Sangue', desc: '', formas: [] } : parteRitual(r, v);
  const antes = r.det && !r.det.le ? '' : JSON.stringify([d.alc, d.alvo]);
  const nome = campo('Nome', r.nome, { dica: 'ex.: Névoa Rubra' }), circ = escolha('Círculo', [1, 2, 3, 4].map((c) => [c, `${c}º, ${CUSTO[c]} PE`]), +r.circ || 1), els = escolha('Elemento', D.RIT_EL, r.el, { muda: (k) => { const n = (D.RIT_EL.find((x) => x[0] === k) || [])[1]; if (tipo && TIPOS_DANO.includes(n)) tipo.value = n; } });
  const comOutro = (rot, ops, valor, dica) => { const tem = ops.some((o) => o[0] === valor), livre = campo('Escreva', tem ? '' : valor, { dica }), e = escolha(rot, ops.concat([['', 'Outro']]), tem ? valor : '', { muda: () => pinta() }), pinta = () => { livre.caixa.style.display = e.v ? 'none' : 'flex'; }; pinta(); return { caixa: el('div', { style: 'display:flex;flex-direction:column;gap:8px' }, e.caixa, livre.caixa), get v() { return e.v || livre.v.trim(); } }; };
  const cap = (x) => [x, x[0].toUpperCase() + x.slice(1)], exec = comOutro('Execução', EXEC.map(cap), d.exec, 'ex.: 1 minuto'), alc = comOutro('Alcance', ALC, d.alc, 'ex.: 100 m'), dur = comOutro('Duração', DUR.map(cap), d.dur, 'ex.: 1d4 rodadas');
  const a = d.alvo, quem = escolha('Alvo ou área', [['ser', 'Seres'], ['voce', 'Você'], ['area', 'Área'], ['texto', 'Outro']], a.t, { muda: () => pinta() }), qtd = campo('Até quantos', a.n || 1, { max: 2, numero: true }), forma = campo('Forma', a.forma || 'esfera', { max: 20 }), raio = campo('Raio, em metros', a.raio || 6, { max: 4, numero: true }), alvoTxt = campo('Qual alvo', a.txt || '', { max: 120, dica: 'ex.: 1 objeto' });
  const res = escolha('Quem resiste testa', [['', 'Ninguém resiste'], ['Fortitude', 'Fortitude'], ['Reflexos', 'Reflexos'], ['Vontade', 'Vontade']], d.res ? d.res.per : '', { muda: () => pinta() }), efR = escolha('Se passar', [['anula', 'Anula'], ['reduz à metade', 'Metade do dano'], ['parcial', 'Efeito parcial']], d.res ? ['anula', 'reduz à metade', 'parcial'].find((x) => d.res.ef.startsWith(x)) || 'parcial' : 'reduz à metade');
  const ef0 = efR.v;
  const faz = escolha('O que faz', [['dano', 'Dano'], ['cura', 'Cura'], ['efeito', 'Só efeito']], d.faz, { muda: () => pinta() }), dado = campo('Dados', d.dado, { dica: 'ex.: 3d6+3', max: 12 }), tipo = lista1('Tipo de dano', TIPOS_DANO.map((x) => [x, x]), d.tipo), tipoC = el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, el('span', { style: F + 'font-size:12.5px;color:#A1A1A1' }, 'Tipo de dano'), tipo), desc = campo('O que acontece', d.desc, { linhas: 5, dica: 'conte o efeito com as suas palavras' });
  const caixaN = lado(dado.caixa, tipoC), caixaArea = lado(forma.caixa, raio.caixa), formas = FORMAS.map((n) => {
    const x = d.formas.find((q) => q.forma === n) || {}, on = marca('Tem forma ' + n.toLowerCase(), !!x.forma), pe = campo('PE a mais', x.pe || (n === 'Discente' ? 2 : 5), { max: 2, numero: true }), dd = campo('Dados', x.dado || '', { dica: 'igual', max: 12 }), al = lista1('Alcance', [['', 'Mesmo alcance']].concat(ALC), x.alc || ''), q = campo('Até quantos seres', x.n || '', { dica: 'igual', max: 2, numero: true }), ra = campo('Raio, em metros', x.raio || '', { dica: 'igual', max: 4, numero: true }), ci = escolha('Círculo exigido', [[0, 'Nenhum'], [2, '2º'], [3, '3º'], [4, '4º']], x.circ || 0), af = marca('Exige afinidade', x.afin), tx = campo('O que muda', x.txt || '', { linhas: 2 });
    const dentro = el('div', { style: 'display:flex;flex-direction:column;gap:12px' }, lado(pe.caixa, dd.caixa, q.caixa, ra.caixa), el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, el('span', { style: F + 'font-size:12.5px;color:#A1A1A1' }, 'Alcance'), al), ci.caixa, af.caixa, tx.caixa), ve = () => { dentro.style.display = on.v ? 'flex' : 'none'; }; on.caixa.addEventListener('change', ve); ve();
    return { n, on, dd, caixa: el('div', { style: 'display:flex;flex-direction:column;gap:12px;padding:12px 14px;border-radius:12px;background:#0B0B0B' }, on.caixa, dentro), get v() { return { forma: n, pe: Math.max(0, parseInt(pe.v, 10) || 0), dado: dd.v.replace(/\s/g, ''), alc: al.value, n: parseInt(q.v, 10) || 0, raio: parseFloat(ra.v.replace(',', '.')) || 0, circ: ci.v, afin: af.v, txt: tx.v.trim() }; } };
  });
  function pinta() { const t = quem.v; qtd.caixa.style.display = t === 'ser' ? 'flex' : 'none'; caixaArea.style.display = t === 'area' ? 'grid' : 'none'; alvoTxt.caixa.style.display = t === 'texto' ? 'flex' : 'none'; efR.caixa.style.display = res.v ? 'flex' : 'none'; caixaN.style.display = faz.v === 'efeito' ? 'none' : 'grid'; tipoC.style.display = faz.v === 'dano' ? 'flex' : 'none'; }
  pinta();
  formulario(i == null ? 'Criar ritual' : 'Editar ritual', [nome.caixa, els.caixa, circ.caixa, titulo('Como se usa'), exec.caixa, alc.caixa, quem.caixa, qtd.caixa, caixaArea, alvoTxt.caixa, dur.caixa, titulo('Resistência'), res.caixa, efR.caixa, titulo('Efeito'), faz.caixa, caixaN, desc.caixa, titulo('Formas mais fortes'), ...formas.map((x) => x.caixa)], () => {
    const n = limpo(nome.v); if (!n) return 'O ritual precisa de um nome.'; if (!exec.v || !alc.v || !dur.v) return 'Falta escrever a execução, o alcance ou a duração.';
    if ((daFicha(app, id).rituais || []).some((x, k) => k !== i && chave(x.nome) === chave(n))) return 'Já tem um ritual com esse nome na ficha.';
    const rola = faz.v !== 'efeito', q = quem.v, dd = dado.v.replace(/\s/g, ''), fs = formas.filter((x) => x.on.v).map((x) => x.v); if (rola && dd && !DADO.test(dd) || fs.some((x) => x.dado && !DADO.test(x.dado))) return 'Os dados precisam ser escritos como 3d6 ou 2d8+4.'; if ([dd, ...fs.map((x) => x.dado)].some((x) => parseInt(x, 10) > 12)) return 'A mesa rola até 12 dados por ritual.'; if (q === 'texto' && !alvoTxt.v.trim()) return 'Falta dizer qual é o alvo.';
    const det = { exec: exec.v, alc: alc.v, alvo: q === 'ser' ? { t: q, n: Math.min(20, Math.max(1, parseInt(qtd.v, 10) || 1)) } : q === 'area' ? { t: q, forma: limpo(forma.v, 20) || 'esfera', raio: Math.min(30, parseFloat(raio.v.replace(',', '.')) || 6) } : q === 'texto' ? { t: q, txt: alvoTxt.v.trim(), ...(a.rot ? { rot: a.rot } : {}) } : { t: q }, dur: dur.v, res: res.v ? { per: res.v, ef: d.res && efR.v === ef0 ? d.res.ef : efR.v } : null, faz: faz.v, dado: rola ? dd : '', tipo: tipo.value, desc: desc.v.trim(), formas: fs };
    if (b && antes === JSON.stringify([det.alc, det.alvo])) det.le = 1; // alvo do livro sem mudar: a mesa continua lendo do texto, que trata os casos especiais
    const x = { ...r, nome: n, circ: circ.v, el: els.v || 'VARIA', det, txt: textoRitual(det) }; if (b) x.base = b;
    guardaNaLista(app, id, 'rituais', i, i == null ? null : r, x);
  }, [r.base && orig && ['Voltar ao original', () => comVolta(app, id, orig.nome + ' voltou ao original.', (f) => ({ rituais: f.rituais.map((x, k) => (k === i ? { nome: orig.nome, circ: orig.c, el: orig.el, txt: orig.txt } : x)) }))]].filter(Boolean));
}

// ---------- item, com os números de arma quando houver. i nulo cria um novo
const NUMEROS = ['Dano', 'Crítico', 'Alcance', 'Tipo', 'Munição', 'Defesa'], EXEMPLO = { Dano: 'ex.: 1d8', 'Crítico': 'ex.: 19/x2', Alcance: 'ex.: Curto', Tipo: 'ex.: Corte', 'Munição': 'ex.: Flechas', Defesa: 'ex.: +5' };
export function item(app, id, D, i) {
  const it = i == null ? { nome: '', esp: 1, cat: '0', el: '', stats: [], txt: '' } : (daFicha(app, id).inventario || [])[i]; if (!it) return;
  const catalogo = [].concat(...D.ITENS.map((t) => t.items)), b = it.base || (catalogo.some((x) => x.nome === it.nome) ? it.nome : ''), orig = b && catalogo.find((x) => x.nome === b);
  const st = (Array.isArray(it.stats) ? it.stats : []).filter(Array.isArray), nome = campo('Nome', it.nome), esp = campo('Espaços', it.esp == null ? 1 : it.esp, { max: 4 }), cat = escolha('Categoria', ['0', 'I', 'II', 'III', 'IV'].map((c) => [c, c]), String(it.cat || '0'));
  const els = escolha('Elemento', [['', 'Nenhum']].concat(D.ELS_COMP.map((e) => [e.toUpperCase(), e])), String(it.el || '').toUpperCase()), txt = campo('Descrição', it.txt, { linhas: 4 });
  const ns = NUMEROS.map((k) => campo(k, (st.find((x) => x[0] === k) || [])[1], { dica: EXEMPLO[k], max: 30 })), per = escolha('Ataca com', [['Luta', 'Luta, de perto'], ['Pontaria', 'Pontaria, de longe']], it.per || (orig && /disparo|fogo/i.test(orig.sub || '') ? 'Pontaria' : 'Luta'));
  const arma = () => { per.caixa.style.display = ns[0].v.trim() ? 'flex' : 'none'; }; ns[0].e.addEventListener('input', arma); arma();
  const efs = construtor(D, daFicha(app, id), it.ef), usos = construtorUsos(D, daFicha(app, id), it.usos, true);
  formulario(i == null ? 'Novo item' : 'Editar item', [nome.caixa, cat.caixa, esp.caixa, txt.caixa, els.caixa, titulo('Números, se for arma ou proteção'), lado(...ns.map((x) => x.caixa)), per.caixa, titulo('Efeitos enquanto está em uso'), texto('Bônus e penalidades entram sozinhos na ficha e no combate. Na penalidade, escreva só quanto perde.', true), efs.caixa, titulo('Botões de usar'), usos.caixa], () => {
    const n = limpo(nome.v), e = parseFloat(esp.v.replace(',', '.')), dano = ns[0].v.trim(); if (!n) return 'O item precisa de um nome.'; if (efs.erro || usos.erro) return efs.erro || usos.erro;
    if (dano && !dano.split('/').every((d) => /^\s*\d{0,2}d\d{1,3}\s*([+-]\s*\d{1,3})?\s*$/i.test(d))) return 'O dano precisa ser escrito em dados, como 1d8 ou 2d6+3.';
    const stats = NUMEROS.map((k, q) => [k, ns[q].v.trim()]).filter((x) => x[1]).concat(st.filter((x) => !NUMEROS.includes(x[0])));
    const x = { ...it, nome: n, esp: isNaN(e) ? 1 : e, cat: cat.v, el: els.v, stats, txt: txt.v.trim(), ef: paraGuardar(efs.v), usos: paraGuardar(usos.v), ...(i == null || (efs.v.length && !(D.EFE.doItem(it) || {}).ef) ? { a: 1 } : {}) }; if (b) x.base = b; if (dano) x.per = per.v; else delete x.per;
    guardaNaLista(app, id, 'inventario', i, i == null ? null : it, x);
  }, [it.base && orig && ['Voltar ao original', () => comVolta(app, id, orig.nome + ' voltou ao original.', (f) => ({ inventario: f.inventario.map((x, k) => (k === i ? { nome: orig.nome, cat: orig.cat, esp: parseFloat(orig.esp) || 0, a: 1, el: orig.el || '', stats: orig.stats || [], txt: orig.txt } : x)) }))]].filter(Boolean));
}

// ---------- modificações e maldições de um item: marca e já vale
export function modifica(app, id, D, i) {
  const E = D.EFE, nome = ((daFicha(app, id).inventario || [])[i] || {}).nome, acha = () => (daFicha(app, id).inventario || [])[i]; if (!nome) return;
  const lugar = el('div', { style: 'display:flex;flex-direction:column' }), nota = texto('', true);
  const guarda = (fn) => { app.setFicha(id, (f) => ({ inventario: f.inventario.map((x, k) => (k === i && x.nome === nome ? fn(x) : x)) })); setTimeout(mostra, 60); };
  const linha1 = (x, lig, extra) => { const m = marca('', x.on), t = m.caixa.lastChild; t.replaceChildren(el('b', { style: 'font-weight:600;color:' + (x.nao && !x.on ? '#8F8F8F' : '#EDEDED') }, x.n), x.el ? el('span', { style: 'color:#C9AF7C' }, ' · ' + x.el) : '', el('span', { style: 'display:block;color:#A1A1A1' }, x.nao && !x.on ? 'Não dá: ' + x.nao : x.txt), x.fonte ? el('span', { style: 'display:block;font-size:12px;color:#C9AF7C' }, x.fonte) : ''); const c = m.caixa.querySelector('input'); c.disabled = !!x.nao && !x.on; c.addEventListener('change', () => lig(c.checked)); m.caixa.style.cssText += ';align-items:flex-start;padding:10px 0;border-top:1px solid #222'; return el('div', {}, m.caixa, extra || null); };
  const mostra = () => {
    const it = acha(); if (!it || it.nome !== nome) { j.fechar(); return; } const c = E.cabem(it), n = E.numerosDoItem(it, daFicha(app, id));
    nota.textContent = `Categoria ${n.cat}${n.passou ? ', e passou do limite do livro' : ''}, ${String(n.esp).replace('.', ',')} ${Math.abs(n.esp) === 1 ? 'espaço' : 'espaços'}. Cada modificação sobe a categoria em I. A primeira maldição sobe em II, e as outras em I.${n.por.length ? ` ${n.por.join(' e ')} já está na conta.` : ''}`;
    const preco = [...new Set((it.mald || []).map((m) => E.PRECO[m.el || (E.MALD[m.n] || {}).el]).filter(Boolean))];
    lugar.replaceChildren(...(c.mods.length ? [titulo('Modificações'), ...c.mods.map((x) => linha1(x, (on) => guarda((q) => ({ ...q, a: 1, mods: on ? [...(q.mods || []), x.n] : (q.mods || []).filter((y) => y !== x.n) }))))] : []),
      ...(c.mald.length ? [titulo('Maldições'), texto(preco.length ? `Preço: com este item, falhar em um teste de ${preco.join(' ou ')} custa 2 de Sanidade por maldição.` : 'Só agente especial ou patente maior pode pedir item amaldiçoado. Cada maldição cobra Sanidade quando você falha em testes do atributo ligado a ela.', true), ...c.mald.map((x) => linha1(x, (on) => guarda((q) => ({ ...q, a: 1, mald: on ? [...(q.mald || []), { n: x.n, ...(x.esc ? { el: 'Sangue' } : {}) }] : (q.mald || []).filter((y) => y.n !== x.n) })),
        x.on && x.esc ? el('div', { style: 'padding:0 0 12px 28px' }, escolha('Elemento', E.ELS.map((e) => [e, e]), x.alvo, { muda: (e) => guarda((q) => ({ ...q, mald: q.mald.map((y) => (y.n === x.n ? { ...y, el: e } : y)) })) }).caixa) : null))] : []));
  };
  const j = abre(nome, [nota, lugar, rodape([], botao('Pronto', () => j.fechar(), true))]); mostra();
}

window.QSMP_PERICIAS = PERICIAS;
window.QSMP_EDITOR = { pericia, novaPericia, foraDaFicha, origem, personagem, habilidade, tiraHabilidade, ritual, item, modifica, tiraDaLista };
