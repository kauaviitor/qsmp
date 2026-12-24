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
function campo(rotulo, valor, o = {}) {
  const id = 'ed-' + ++ids;
  const e = el(o.linhas ? 'textarea' : 'input', { id, value: valor == null ? '' : String(valor), ...(o.linhas ? { rows: o.linhas } : { type: 'text', autocomplete: 'off' }), placeholder: o.dica || '', maxLength: o.max || (o.linhas ? 6000 : 80), style: CAMPO + (o.linhas ? 'padding:10px 12px;line-height:1.55;resize:vertical' : 'height:42px') });
  if (o.numero) e.inputMode = 'numeric';
  return { e, caixa: el('div', { style: 'display:flex;flex-direction:column;gap:6px;min-width:0;' + (o.style || '') }, el('label', { htmlFor: id, style: F + 'font-size:12.5px;color:#A1A1A1' }, rotulo), e), get v() { return e.value; }, set v(x) { e.value = x; } };
}
const estiloChip = (on) => F + 'min-height:34px;padding:0 13px;border-radius:999px;font-size:13px;cursor:pointer;border:1px solid ' + (on ? '#E6E6E6;background:#E6E6E6;color:#0A0A0A' : '#2E2E2E;background:transparent;color:#BDBDBD');
// escolha com botões. varios: marca e desmarca vários; senão, um só
function escolha(rotulo, opcoes, valor, o = {}) {
  let v = o.varios ? new Set(valor) : valor;
  const bs = opcoes.map(([k, n]) => el('button', { type: 'button', onclick: () => { if (o.varios) { if (v.has(k)) v.delete(k); else v.add(k); } else v = k; pinta(); if (o.muda) o.muda(o.varios ? [...v] : v); } }, n));
  const pinta = () => bs.forEach((b, i) => { const on = o.varios ? v.has(opcoes[i][0]) : v === opcoes[i][0]; b.style.cssText = estiloChip(on); b.setAttribute('aria-pressed', String(on)); });
  pinta();
  return { caixa: el('div', { role: 'group', 'aria-label': rotulo, style: 'display:flex;flex-direction:column;gap:7px' }, el('span', { style: F + 'font-size:12.5px;color:#A1A1A1' }, rotulo), el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px' }, ...bs)), get v() { return o.varios ? [...v] : v; }, set v(x) { v = o.varios ? new Set(x) : x; pinta(); } };
}
function marca(rotulo, valor) {
  const e = el('input', { type: 'checkbox', checked: !!valor, style: 'width:18px;height:18px;margin:0;flex:none;accent-color:#EDEDED' });
  return { caixa: el('label', { style: F + 'display:flex;align-items:center;gap:10px;min-height:36px;font-size:13.5px;line-height:1.45;color:#D4D4D4;cursor:pointer' }, e, el('span', {}, rotulo)), get v() { return e.checked; }, set v(x) { e.checked = x; } };
}
const lado = (...x) => el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px' }, ...x);
const titulo = (t) => el('h3', { style: F + 'margin:8px 0 0;font-size:14px;font-weight:600;color:#EDEDED' }, t);
const leve = (t, f, cor) => el('button', { type: 'button', onclick: f, style: F + 'min-height:44px;padding:0 6px;border:0;background:transparent;font-size:13.5px;cursor:pointer;text-decoration:underline;text-underline-offset:3px;color:' + (cor || '#A1A1A1') }, t);
const rodape = (esq, ...dir) => el('div', { style: 'display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;position:sticky;bottom:-26px;margin:8px -26px -26px;padding:14px 26px;background:#111;border-top:1px solid #222' }, ...esq.filter(Boolean), el('div', { style: 'display:flex;gap:8px;margin-left:auto' }, ...dir));

function abre(nome, corpo, largura, aoEsc) {
  const j = janela(nome, corpo, aoEsc || (() => j.fechar())); j.corpo.style.width = (largura || 560) + 'px'; return j;
}
// janela com campos. salva() devolve o texto do erro, ou nada quando deu certo. Sair com mudança não salva pede um segundo clique
function formulario(nome, corpo, salva, esq = []) {
  const erro = texto(''); erro.setAttribute('role', 'alert'); erro.style.color = '#F0A3A3'; erro.hidden = true;
  let mudou = false, avisou = false;
  const sai = () => { if (mudou && !avisou) { avisou = true; cancela.textContent = 'Sair sem salvar'; return; } j.fechar(); };
  const cancela = botao('Cancelar', sai);
  const ok = () => { const e = salva(); if (e) { erro.textContent = e; erro.hidden = false; erro.scrollIntoView({ block: 'nearest' }); return; } j.fechar(); };
  const j = abre(nome, [...corpo, erro, rodape(esq.map(([t, f, cor]) => leve(t, () => { if (f() !== false) j.fechar(); }, cor)), cancela, botao('Salvar', ok, true))], 560, sai);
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
    const f = daFicha(app, id), p = acha(), g = D.grauDe(f, n), b = g * 5 + D.outrosDe(f, n), o = D.origemDe(f), daO = o && o.per.includes(n), dados = Math.max(0, +(f.attrs || {})[p.attr.toLowerCase()] || 0);
    total.textContent = (dados > 0 ? dados + 'd20' : '2d20, fica o menor') + (b ? (b > 0 ? ' + ' : ' − ') + Math.abs(b) : '');
    nota.textContent = [daO && 'Vem da origem ' + o.nome + '.', p.treinada && (g ? 'Só funciona com treino, e você tem.' : 'Só funciona com treino, e você ainda não tem.'), p.carga && 'Sofre a penalidade de carga.', p.kit && 'Alguns testes pedem um kit: sem ele, −5.'].filter(Boolean).join(' '); nota.hidden = !nota.textContent;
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
  const p = { pericias: { ...obj(f.pericias), [n]: g } }, o = D.origemDe(f);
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
  const nome = campo('Nome', p.nome, { max: 40, dica: 'ex.: Culinária' }), attr = escolha('Atributo', D.ATRS_PER.map((a) => [a, ATR[a]]), p.attr), desc = campo('Descrição', p.desc, { linhas: 3, dica: 'o que esta perícia faz' });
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

// ---------- origem
export function origem(app, id, D) {
  const f0 = daFicha(app, id), o = D.origemDe(f0), livro = (b) => D.ORIGENS.find((x) => x.nome === b);
  let base = o ? o.base : '';
  const troca = el('select', { 'aria-label': 'Origem do livro', style: CAMPO + 'height:42px' }, ...[['', 'Criar do zero']].concat(D.ORIGENS.map((x) => [x.nome, x.nome])).map(([v, t]) => el('option', { value: v }, t))); troca.value = base;
  const nome = campo('Nome', o ? o.nome : '', { max: 60 }), desc = campo('História da origem', o ? o.desc : '', { linhas: 3 }), poder = campo('Habilidade da origem', o ? o.poder : '', { dica: 'deixe em branco para não ter' }), ptxt = campo('O que ela faz', o ? o.poderTxt : '', { linhas: 4 });
  const lista = D.periciasDe(f0, true).filter((p) => !p.fora), nomes = new Map(lista.map((p) => [p.n, p.nome])), pers = escolha('Perícias que ela dá', lista.map((p) => [p.n, p.nome]), o ? o.per : [], { varios: true });
  const auto = marca('', o ? o.auto : true), rot = auto.caixa.lastChild;
  const pinta = () => { const a = D.AUTO_ORIGEM[base]; auto.caixa.style.display = a ? 'flex' : 'none'; rot.textContent = a ? 'Somar sozinho na ficha: ' + a : ''; };
  troca.addEventListener('change', () => { base = troca.value; const x = livro(base) || { nome: '', desc: '', per: [], poder: '', poderTxt: '' }; nome.v = x.nome; desc.v = x.desc; pers.v = x.per; poder.v = x.poder; ptxt.v = x.poderTxt; auto.v = true; pinta(); });
  pinta();
  formulario(o ? 'Editar origem' : 'Escolher origem', [
    el('div', { style: 'display:flex;flex-direction:column;gap:6px' }, el('span', { style: F + 'font-size:12.5px;color:#A1A1A1' }, 'Partir de uma origem do livro'), troca), nome.caixa, desc.caixa, pers.caixa, poder.caixa, ptxt.caixa, auto.caixa], () => {
    const L = livro(base), e = { nome: limpo(nome.v, 60), desc: desc.v.trim(), per: pers.v, poder: limpo(poder.v), poderTxt: ptxt.v.trim(), auto: !!L && auto.v && !!(limpo(poder.v) || ptxt.v.trim()) };
    if (!e.nome) return 'A origem precisa de um nome.';
    // perícia que está fora da ficha continua na origem, só não aparece aqui
    e.per = e.per.concat((o && o.base === base ? o.per : L ? L.per : []).filter((n) => !nomes.has(n) && !e.per.includes(n)));
    const mesma = L && e.nome === L.nome && e.desc === L.desc.trim() && igual([...e.per].sort(), [...L.per].sort()) && e.poder === L.poder && e.poderTxt === L.poderTxt.trim() && (e.auto || !D.AUTO_ORIGEM[base]);
    app.setFicha(id, { origem: base, origemEd: mesma ? null : e });
  }, [o && ['Tirar a origem', () => comVolta(app, id, 'A origem ' + o.nome + ' saiu da ficha.', { origem: '', origemEd: null }), '#F0A3A3'], o && o.editada && o.base && ['Voltar ao original', () => comVolta(app, id, 'A origem voltou ao original.', { origemEd: null })]].filter(Boolean));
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
  const era = h.hab, nome = campo('Nome', h.nome), src = campo('De onde vem', h.src, { max: 60, dica: 'ex.: ORIGEM, TRILHA, PRÓPRIA' }), txt = campo('O que ela faz', h.txt, { linhas: 8 });
  const base = h.de === 'lista' ? era.base || era.nome : '', efeito = D.AUTO_HAB[Object.keys(D.AUTO_HAB).find((k) => chave(k) === chave(base))], auto = marca('Somar sozinho no combate: ' + efeito, true);
  formulario('Editar habilidade', [nome.caixa, h.de === 'lista' && src.caixa, txt.caixa, efeito && auto.caixa], () => {
    const n = limpo(nome.v), t = txt.v.trim(); if (!n) return 'A habilidade precisa de um nome.';
    if (h.de === 'origem') app.setFicha(id, (f) => ({ origemEd: { ...obj(f.origemEd), poder: n, poderTxt: t } }));
    else if (h.de === 'classe') app.setFicha(id, (f) => daClasse(D, f, (l) => l.map((x, i) => (i === h.idx ? { ...x, nome: n, txt: t } : x))));
    // sem o efeito automático, a base fica vazia de propósito: assim o nome original também não conta mais
    else guardaNaLista(app, id, 'habilidades', h.idx, era, { ...era, nome: n, txt: t, src: limpo(src.v, 60) || 'PRÓPRIA', base: efeito && !auto.v ? '-' : base });
  });
}
export function tiraHabilidade(app, id, D, h) {
  if (h.de === 'lista') return tiraDaLista(app, id, 'habilidades', h.idx);
  comVolta(app, id, h.nome + ' saiu da ficha.', (f) => h.de === 'origem' ? { origemEd: { ...obj(f.origemEd), poder: '', poderTxt: '', auto: false } } : daClasse(D, f, (l) => l.filter((_, i) => i !== h.idx)));
}

// ---------- ritual
export function ritual(app, id, D, i) {
  const r = (daFicha(app, id).rituais || [])[i]; if (!r) return;
  const nome = campo('Nome', r.nome), circ = escolha('Círculo', [1, 2, 3, 4].map((c) => [c, c + 'º']), +r.circ || 1), els = escolha('Elemento', D.RIT_EL, r.el), txt = campo('Execução, alcance, alvo, duração e efeito', r.txt, { linhas: 10 });
  const b = r.base || (D.RITUAIS.some((x) => x.nome === r.nome) ? r.nome : ''), orig = b && D.RITUAIS.find((x) => x.nome === b);
  formulario('Editar ritual', [nome.caixa, circ.caixa, els.caixa, txt.caixa], () => {
    const n = limpo(nome.v); if (!n) return 'O ritual precisa de um nome.';
    const x = { ...r, nome: n, circ: circ.v, el: els.v || 'VARIA', txt: txt.v.trim() }; if (b) x.base = b;
    guardaNaLista(app, id, 'rituais', i, r, x);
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
  formulario(i == null ? 'Novo item' : 'Editar item', [nome.caixa, cat.caixa, esp.caixa, txt.caixa, els.caixa, titulo('Números, se for arma ou proteção'), lado(...ns.map((x) => x.caixa)), per.caixa], () => {
    const n = limpo(nome.v), e = parseInt(esp.v, 10), dano = ns[0].v.trim(); if (!n) return 'O item precisa de um nome.';
    if (dano && !dano.split('/').every((d) => /^\s*\d{0,2}d\d{1,3}\s*([+-]\s*\d{1,3})?\s*$/i.test(d))) return 'O dano precisa ser escrito em dados, como 1d8 ou 2d6+3.';
    const stats = NUMEROS.map((k, q) => [k, ns[q].v.trim()]).filter((x) => x[1]).concat(st.filter((x) => !NUMEROS.includes(x[0])));
    const x = { ...it, nome: n, esp: isNaN(e) ? 1 : e, cat: cat.v, el: els.v, stats, txt: txt.v.trim() }; if (b) x.base = b; if (dano) x.per = per.v; else delete x.per;
    guardaNaLista(app, id, 'inventario', i, i == null ? null : it, x);
  }, [it.base && orig && ['Voltar ao original', () => comVolta(app, id, orig.nome + ' voltou ao original.', (f) => ({ inventario: f.inventario.map((x, k) => (k === i ? { nome: orig.nome, cat: orig.cat, esp: parseInt(orig.esp, 10) || 0, el: orig.el || '', stats: orig.stats || [], txt: orig.txt } : x)) }))]].filter(Boolean));
}

window.QSMP_PERICIAS = PERICIAS;
window.QSMP_EDITOR = { pericia, novaPericia, foraDaFicha, origem, personagem, habilidade, tiraHabilidade, ritual, item, tiraDaLista };
