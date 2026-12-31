// A janela do Oráculo da Gula: à esquerda, a ficha de quem vai ser mudado, desenhada como a ficha do site; à direita, o que a pessoa montou e o catálogo.
// As regras (custo, limites e o que cada opção faz) estão em src/oraculo.js. Tocar em um número da ficha já põe a mudança dele na lista.
import { el, janela, botao } from './janela.js';
import { NOME, PURA, TURNOS, GRUPOS, OPCOES, CONDS, GATILHO, condicoes, puro, custoSan, custoDe, gasto, tetoDe, erroDe, falaDe, valoresDaOpcao, danosDe, podeOpcao, olhoDe } from './oraculo.js';
import { icone } from './oraculo-visual.js';

const ATR = { agi: ['AGI', 'Agilidade', 130, 26], int: ['INT', 'Intelecto', 222, 92], vig: ['VIG', 'Vigor', 187, 200], pre: ['PRE', 'Presença', 73, 200], for: ['FOR', 'Força', 38, 92] };
const cls = (tag, c, o, ...f) => el(tag, { className: c, ...o }, ...f), but = (c, t, onclick, o = {}) => cls('button', c, { type: 'button', onclick, ...o }, t), svg = (h, c = '') => { const s = document.createElement('span'); s.className = c; s.setAttribute('aria-hidden', 'true'); s.innerHTML = h; return s; };
const limpo = (t, n = 200) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n), plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`, sinal = (v) => (v > 0 ? '+' : '−') + Math.abs(v), menos = (t) => String(t).replace('-', '−');
const entrada = (rotulo, o = {}) => { const e = o.linhas ? cls('textarea', 'og-in', { rows: 2, maxLength: 200, placeholder: o.dica || '' }) : cls('input', 'og-in', { type: 'text', maxLength: o.max || 60, placeholder: o.dica || '', autocomplete: 'off' }); if (o.numero) e.inputMode = 'numeric'; if (o.valor) e.value = o.valor; e.setAttribute('aria-label', rotulo); return e; };
const seletor = (rotulo, ops, valor, muda) => { const e = cls('select', 'og-in', { onchange: () => muda(e.value) }, ...ops.map(([v, t]) => el('option', { value: v }, t))); e.setAttribute('aria-label', rotulo); e.value = valor; return e; };
const olho = (on) => cls('i', 'og-olho' + (on ? ' on' : ''), {});
function abre(titulo, filhos, desiste) { const j = janela(titulo, filhos, desiste); j.corpo.classList.add('og'); j.corpo.style.cssText = ''; j.corpo.parentElement.classList.add('og-fundo'); j.corpo.querySelector('h2').style.cssText = ''; return j; }
const condicoesDeUso = (eu) => [eu ? 'Tirei 20 no dado em um teste de Presença, Intelecto ou Reflexos.' : 'Tirei 20 no dado em um teste contra essa pessoa.', eu ? 'Usei em mim um ritual que tem efeito sobre mim.' : 'Um ritual dessa pessoa já me afetou.', 'O mestre aprovou esta mudança.'];
function tresCondicoes(feitas) { // os três olhos que precisam abrir
  const bs = [0, 1, 2].map((i) => { const b = but('og-cond', '', () => { feitas[i] = !feitas[i]; pinta(); }); return b; }); let eu = true;
  const pinta = () => condicoesDeUso(eu).forEach((t, i) => { bs[i].replaceChildren(olho(feitas[i]), el('span', {}, t)); bs[i].setAttribute('aria-pressed', String(!!feitas[i])); });
  pinta(); return { caixa: cls('div', 'og-conds', { role: 'group', 'aria-label': 'Condições para usar' }, ...bs), pinta: (v) => { eu = v; pinta(); } };
}
const custos = (o, perde) => cls('p', 'og-custo', {}, el('b', {}, `${o.pe} PE`), perde ? el('b', {}, `${perde} de Sanidade`) : null, el('span', {}, `Dura ${TURNOS} turnos. Condições ativas: ${condicoes(o.ficha).length} de ${o.circ}.${o.regra ? ' Depois, você testa Ocultismo pela regra da campanha.' : ''}`));
const rodape = (erro, nao, sim, nome, resumo) => cls('div', 'og-pe', {}, erro, resumo, botao('Desistir', nao), but('og-vai', nome, sim));
const aviso = () => { const e = cls('p', 'og-erro', { hidden: true }); e.setAttribute('role', 'alert'); return { e, diz: (t) => { e.textContent = t; e.hidden = !t; } }; };

// o: { circ, pe, san, ficha, pericias: [[valor, nome]], tipos: [tipos de dano], regra, mapa, minha, ve }. minha: a ficha de quem usa. ve: a do alvo já escolhido no mapa (forma pura).
// As duas são o que vistaDe devolve, em src/oraculo.js. Devolve a escolha, ou null se a pessoa desistiu
export function escolhe(o) { return o.circ === PURA.circ ? janelaPura(o) : janelaMonta(o); }

function janelaMonta(o) {
  return new Promise((ok) => {
    const livre = puro(o.ficha) > 0, ve = livre ? o.ve : null, feitas = [], perde = livre && !PURA.cobra ? 0 : custoSan(o.san), er = aviso(), conds = livre ? null : tresCondicoes(feitas); let em = ve && !ve.eu ? 'outro' : 'eu', itens = [], aba = 'testes', guarda = false, cont = 0, feito = null, novo = 0;
    const nome = entrada('Em quem', { dica: o.mapa ? 'Você escolhe o alvo no mapa' : 'Nome da pessoa ou criatura' }), quando = entrada('Quando o efeito começa', { max: 120, dica: 'Ex.: quando eu cair abaixo de 10 de vida' }), sacr = entrada('O sacrifício', { max: 120, dica: 'O mestre escolhe' });
    const eu = () => em === 'eu', alvo = () => ve || (eu() ? o.minha : null), base = () => ({ circ: o.circ, em, ...(livre ? { livre: 1 } : {}) });
    const escolha = () => ({ ...base(), nome: eu() ? '' : ve ? ve.nome : limpo(nome.value, 60) || (o.mapa ? 'o alvo' : ''), itens: itens.map(({ id, ...i }) => i), ...(guarda ? { quando: limpo(quando.value, 120) || '…' } : {}) });
    const resta = () => tetoDe(base()) - gasto(escolha()), preco = (i) => (livre ? 1 : custoDe(i, em)), serve = (k) => podeOpcao(k, base()) && !(OPCOES[k].pj && ve && ve.bicho);

    // ---------- pôr, mudar e tirar
    const armas = () => [['todas', 'Qualquer ataque'], ['perto', 'Armas de perto'], ['dist', 'Armas de longe'], ...[...new Set(((alvo() || {}).armas || []).map((a) => a[0].replace(/, (duas mãos|arremesso)$/, '')))].map((n) => ['=' + n, n])];
    const deQue = { atr: () => ['a', 'Atributo', Object.entries(ATR).map(([a, x]) => [a, x[1]])], per: () => ['per', 'Perícia', o.pericias], teste: () => ['per', 'Em qual teste', [['', 'O próximo, seja qual for'], ...Object.entries(ATR).map(([a, x]) => ['@' + a, 'Qualquer um de ' + x[1]]), ...o.pericias]], tipo: (x) => ['tipo', 'Contra qual dano', [...(x.semTudo ? [] : [['Tudo', 'Qualquer dano']]), ...o.tipos.map((t) => [t, t])]], arma: () => ['arma', 'Com qual arma', armas()], cond: () => ['cond', 'Qual condição', Object.entries(CONDS)] };
    const primeiro = (k, menor) => { const l = valoresDaOpcao(k, base()), s = l.filter((v) => (menor ? v < 0 : v > 0)); return (s.length ? s : l).reduce((a, v) => (Math.abs(v) < Math.abs(a) ? v : a), (s.length ? s : l)[0]); };
    // a mesma opção pode entrar de novo, com outro atributo, outra perícia ou outra arma
    function faz(k, mais = {}) {
      const x = OPCOES[k], i = { id: ++cont, k, v: x.livre && !livre ? 5 : primeiro(k, mais.menor) ?? 0 }; if (x.t) i.txt = ''; if (x.danos) i.dano = danosDe(base())[0]; if (!livre && x.livre) i.v = 5; if (x.livre && livre) i.v = 5;
      if (x.de) { const [campo, , ops] = deQue[x.de](x), ja = itens.filter((q) => q.k === k).map((q) => q[campo]); const v = mais[campo] !== undefined ? mais[campo] : (ops.find((q) => !ja.includes(q[0])) || [])[0]; if (v === undefined || ja.includes(v)) return null; i[campo] = v; } else if (itens.some((q) => q.k === k)) return null;
      return i;
    }
    const cabe = (i) => !!i && resta() >= preco(i) && !(!livre && OPCOES[i.k].max && itens.filter((q) => q.k === i.k).length >= OPCOES[i.k].max);
    function poe(k, mais) {
      const campo = OPCOES[k].de && deQue[OPCOES[k].de](OPCOES[k])[0], ja = itens.find((q) => q.k === k && (!campo || !mais || mais[campo] === undefined || q[campo] === mais[campo])); if (ja && (!campo || mais && mais[campo] !== undefined)) { aba = OPCOES[k].g; return acende(ja.id); } // já está na lista: mostra onde
      const i = faz(k, mais); if (!i) return; if (!serve(k)) return er.diz(`${OPCOES[k].n} não vale ${eu() ? 'em você' : 'em outra pessoa'} neste círculo.`); if (!cabe(i)) return er.diz(livre ? `O ${o.circ}º círculo permite ${plural(o.circ, 'mudança', 'mudanças')}. Tire uma para pôr outra.` : `Faltam pontos: isso custa ${plural(preco(i), 'ponto', 'pontos')}.`);
      itens.push(i); aba = OPCOES[k].g; novo = i.id; pinta(); acende(i.id, OPCOES[k].t);
    }
    const acende = (id, foco) => { pintaCat(); const e = lista.querySelector(`[data-id="${id}"]`); if (!e) return; e.classList.remove('nova'); void e.offsetWidth; e.classList.add('nova'); e.scrollIntoView({ block: 'nearest' }); if (foco) e.querySelector('textarea')?.focus(); };

    // ---------- a ficha
    const fic = cls('section', 'og-ficha', { ariaLabel: 'Ficha do alvo' }), muda = (k, campo, v) => itens.filter((i) => i.k === k && (!campo || i[campo] === v)).reduce((s, i) => s + i.v, 0);
    const novoN = (a, d) => (d ? [el('s', {}, String(a)), cls('b', d > 0 ? 'sobe' : 'cai', {}, String(Math.max(0, a + d)))] : [el('b', {}, a === undefined ? '?' : String(a))]);
    const toque = (c, rotulo, faz, ...f) => { const b = but('og-t ' + c, '', faz); b.replaceChildren(...f); b.setAttribute('aria-label', rotulo); b.title = 'Tocar para mudar'; return b; };
    const barra = (n, p, k, cor, d) => { const [a, m] = p || [], t = [cls('span', 'og-rot', {}, n), cls('span', 'og-val', {}, a === undefined ? '?' : String(a), ' / ', ...novoN(m, d))], tr = cls('i', '', { style: `--v:${m ? Math.max(0, Math.min(1, a / m)) : 0};--cor:${cor}` }); return serve(k) ? toque('og-barra', `Mudar ${n}`, () => poe(k, { menor: !eu() }), ...t, tr) : cls('div', 'og-barra', {}, ...t, tr); };
    function pintaFicha() {
      const F = alvo(), A = (F && F.at) || {}, m = !eu(); if (!F) { fic.className = 'og-ficha vazia'; fic.replaceChildren(olhoDe(document), el('p', {}, limpo(nome.value) || 'Outra pessoa'), cls('p', 'og-dica', {}, `Você não vê a ficha de quem vai receber o efeito. Isso só acontece na ${PURA.nome.toLowerCase()}. Monte a condição ao lado.`)); return; }
      fic.className = 'og-ficha' + (livre ? ' pura' : '');
      const roda = cls('div', 'og-roda', {}, svg('<svg viewBox="0 0 260 244"><g fill="none" stroke="currentColor"><circle cx="130" cy="122" r="56" stroke-width="3" opacity=".9"/><circle cx="130" cy="122" r="63" stroke-width="1.2" opacity=".6"/><circle cx="130" cy="122" r="69" stroke-width="4" opacity=".9"/></g></svg>'), olhoDe(document),
        ...Object.entries(ATR).map(([a, [ab, n, x, y]]) => { const v = muda('attr', 'a', a), d = muda('dado', 'a', a), b = toque('og-atr' + (v || d ? ' on' : ''), `Mudar ${n}`, () => poe(livre && itens.some((i) => i.k === 'dado' && i.a === a) ? 'attr' : 'dado', { a, menor: m }), cls('span', 'n', {}, ...novoN(A[a], v)), cls('span', 'ab', {}, ab), ...(d ? [cls('em', d > 0 ? 'sobe' : 'cai', {}, `${sinal(d)}d20`)] : [])); b.style.cssText = `left:${x / 2.6}%;top:${y / 2.44}%`; return b; }));
      const num = (k, r, v, un = '') => { const d = muda(k), f = [cls('span', 'og-val', {}, ...novoN(v, d), v === undefined ? '' : un), cls('span', 'og-rot', {}, r)]; return serve(k) ? toque('og-num' + (d ? ' on' : ''), `Mudar ${r}`, () => poe(k, { menor: m }), ...f) : cls('div', 'og-num', {}, ...f); };
      const rd = Object.entries(F.rd || {}), novas = itens.filter((i) => i.k === 'resiste' || i.k === 'fraqueza'), todos = muda('todos');
      const armasV = (F.armas || []).map(([n, dano, crit]) => { const meu = (i) => !i.arma || i.arma === 'todas' || i.arma === '=' + n || n.startsWith(i.arma.slice(1) + ','), l = itens.filter((i) => OPCOES[i.k].de === 'arma' && (meu(i) || i.arma === 'perto' || i.arma === 'dist')), puros = l.filter(meu); return toque('og-arma' + (puros.length ? ' on' : ''), `Mudar os ataques com ${n}`, () => { aba = 'ataque'; poe(livre ? 'dano' : 'acerto', { arma: livre ? '=' + n.replace(/, (duas mãos|arremesso)$/, '') : 'todas', menor: m }); }, el('span', {}, n), el('b', {}, dano || ''), el('small', {}, crit && crit[0] ? `${crit[0] < 20 ? crit[0] + '/' : ''}x${crit[1]}` : ''), ...(puros.length ? [el('em', {}, puros.map((i) => falaDe(i).replace(/ com .*$/, '')).join(', '))] : [])); });
      const pers = (F.pers || []).map(([n, nm, d, b, a]) => { const mb = muda('pericia', 'per', n) + todos, md = muda('dadoPer', 'per', n) + muda('dado', 'a', a) + muda('attr', 'a', a), t = d + md; return toque('og-per' + (mb || md ? ' on' : ''), `Mudar ${nm}`, () => poe('pericia', { per: n, menor: m }), el('span', {}, nm), el('small', {}, `${t < 1 ? 2 - t : t}d20${t < 1 ? ' pior' : ''}`), el('b', {}, b + mb ? sinal(b + mb) : '0')); });
      fic.replaceChildren(cls('header', '', {}, el('b', {}, F.nome || 'Você'), F.sub ? el('small', {}, F.sub) : '', cls('small', 'dica', {}, 'Toque em um número para mudar')),
        cls('div', 'og-corpo', {}, roda, cls('div', 'og-lados', {}, barra('Vida', F.pv, 'vida', '#d8d8d8', muda('vida')), ...(F.san ? [barra('Sanidade', F.san, 'sanidade', '#8f9fd0', muda('sanidade'))] : []), ...(F.pe ? [barra('Esforço', F.pe, 'esforco', '#d0b27a', muda('esforco'))] : []),
          cls('div', 'og-nums', {}, num('defesa', 'Defesa', F.def), num('desl', 'Desloc.', F.desl, ' m'), ...(F.dt !== undefined ? [num('dt', 'DT', F.dt)] : []), ...(F.limPe !== undefined ? [num('limite', 'PE/turno', F.limPe)] : [])),
          ...(serve('acao') ? [toque('og-linha' + (muda('acao') ? ' on' : ''), 'Mudar as ações por rodada', () => poe('acao', { menor: m }), el('span', {}, 'Ações padrão'), el('b', {}, String(Math.max(0, 1 + (F.eu !== false && livre && eu() ? 1 : 0) + muda('acao')))))] : []),
          toque('og-linha' + (novas.length ? ' on' : ''), 'Mudar resistências', () => { aba = 'corpo'; if (serve('resiste')) poe('resiste'); else if (serve('fraqueza')) poe('fraqueza'); else er.diz('Resistência e fraqueza pedem um círculo maior.'); }, el('span', {}, 'Resistências'), el('b', {}, rd.length ? rd.map(([k, v]) => `${k} ${v}`).slice(0, 6).join(', ') : 'nenhuma'), ...(novas.length ? [el('em', {}, novas.map((i) => falaDe(i)).join(', '))] : []), ...((F.vul || []).length ? [el('small', {}, 'Fraqueza: ' + F.vul.join(', '))] : [])))),
        ...(armasV.length ? [cls('h4', '', {}, 'Ataques'), cls('div', 'og-armas', {}, ...armasV)] : []), ...(pers.length ? [cls('h4', '', {}, 'Perícias'), cls('div', 'og-pers', {}, ...pers)] : []));
    }

    // ---------- a lista do que foi montado
    const lista = cls('div', 'og-lista', {}), cat = cls('div', 'og-cat', {}), abas = cls('div', 'og-abas', { role: 'tablist' }), topo = cls('div', 'og-topo', {}), resumo = cls('p', 'og-resumo', { 'aria-live': 'polite' });
    function carta(i) {
      const x = OPCOES[i.k], b = base(), dentro = [], outros = (c, v) => itens.some((q) => q !== i && q.k === i.k && q[c] === v);
      if (x.de) { const [campo, r, ops] = deQue[x.de](x); dentro.push(seletor(r, ops.filter(([v]) => v === i[campo] || !outros(campo, v)), i[campo], (v) => { i[campo] = v; pinta(); })); }
      if (x.t) { const e = entrada(x.t, { linhas: 1, dica: x.t, valor: i.txt }); e.oninput = () => { i.txt = e.value; diz(); }; dentro.push(e); if (x.menos5) dentro.push(but('og-chip', 'Diminuir em 5 o dano desse ritual', () => { i.menos5 = !i.menos5; pinta(); }, { ariaPressed: String(!!i.menos5) })); }
      else if (x.danos) dentro.push(cls('div', 'og-chips', { role: 'group', 'aria-label': 'Quanto de dano' }, ...danosDe(b).map((d) => but('og-chip', menos(d), () => { i.dano = d; pinta(); }, { ariaPressed: String(i.dano === d) }))));
      else if (x.livre && !livre) { const e = entrada('Quanto', { numero: 1, max: 3, dica: 'Quanto', valor: i.v ? String(i.v) : '' }); e.classList.add('curto'); e.oninput = () => { i.v = parseInt(e.value, 10) || 0; pintaFicha(); diz(); }; dentro.push(e); }
      else if (!x.liga) {
        const l = valoresDaOpcao(i.k, b); if (l.length > 1) { const n = l.indexOf(i.v), vai = (d) => { const v = l[n + d], c = livre ? 0 : custoDe({ ...i, v }, em) - custoDe(i, em), e = but('og-mm', d > 0 ? '+' : '−', () => { i.v = v; pinta(); lista.querySelector(`[data-id="${i.id}"] .og-mm${d > 0 ? ':last-child' : ''}`)?.focus(); }, { disabled: v === undefined || c > resta() }); e.setAttribute('aria-label', d > 0 ? 'Mais' : 'Menos'); return e; }; dentro.push(cls('div', 'og-passo', {}, vai(-1), el('b', {}, sinal(i.v) + (x.un || (/^dado/.test(i.k) ? 'd20' : ''))), vai(1))); } else dentro.push(cls('b', 'og-so', {}, sinal(i.v) + (x.un || (/^dado/.test(i.k) ? 'd20' : ''))));
      }
      const ruim = x.danos ? i.dano[0] === '-' : i.k === 'fraqueza' || i.v < 0, tira = but('og-x', '×', () => { itens = itens.filter((q) => q !== i); pinta(); }); tira.setAttribute('aria-label', `Tirar ${x.n}`);
      const e = cls('article', 'og-item' + (ruim ? ' ruim' : ''), {}, cls('header', '', {}, icone(x.g), el('b', {}, x.n), el('small', {}, livre ? '' : plural(custoDe(i, em), 'ponto', 'pontos')), tira), cls('div', 'og-ctl', {}, ...dentro)); e.dataset.id = i.id; if (i.id === novo) { e.classList.add('nova'); novo = 0; } return e;
    }
    function pintaCat() {
      const gs = GRUPOS.filter(([g]) => g === 'quando' || Object.values(OPCOES).some((x) => x.g === g)); abas.replaceChildren(...gs.map(([g, n]) => { const b = but('og-aba', '', () => { aba = g; pintaCat(); }); b.append(icone(g), el('span', {}, n)); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(aba === g)); return b; }));
      const l = Object.entries(OPCOES).filter(([k, x]) => x.g === aba && (livre ? podeOpcao(k, base()) : x.p[eu() ? 0 : 1] > 0) && !(x.pj && ve && ve.bicho));
      cat.replaceChildren(...l.map(([k, x]) => { const i = faz(k, { menor: !eu() }), cedo = !livre && (x.c || 1) > o.circ, b = but('og-op', '', () => poe(k, { menor: !eu() }), { disabled: cedo || !cabe(i) }); b.append(el('b', {}, x.n), el('small', {}, x.t || x.d), cls('i', '', {}, cedo ? `${x.c}º círculo` : livre ? '+' : `${plural(custoDe({ k, v: x.cada || 1 }, em), 'ponto', 'pontos')}${x.cada && valoresDaOpcao(k, base()).some((v) => Math.abs(v) > x.cada) ? ' cada' : ''}`)); return b; }),
        ...(aba === 'quando' ? [(() => { const b = but('og-op' + (guarda ? ' on' : ''), '', () => { guarda = !guarda; pinta(); if (guarda) quando.focus(); }, { disabled: !guarda && !livre && resta() < GATILHO, ariaPressed: String(guarda) }); b.append(el('b', {}, 'Guardar para um momento'), el('small', {}, `O efeito fica guardado, e os turnos só contam a partir do que você escrever`), cls('i', '', {}, livre ? 'de graça' : '1 ponto')); return b; })()] : []));
    }
    function pinta() {
      const c = base(), max = tetoDe(c), r = max - gasto(escolha());
      topo.replaceChildren(ve ? cls('p', 'og-alvo', {}, 'Quem você reescreve: ', el('b', {}, ve.eu ? 'você' : ve.nome)) : cls('div', 'og-quem', { role: 'group', 'aria-label': 'Em quem é o efeito' }, ...[['eu', 'Em mim'], ['outro', 'Em outra pessoa']].map(([v, t]) => but('og-chip', t, () => { if (em === v) return; em = v; itens = []; guarda = false; conds?.pinta(v === 'eu'); pinta(); }, { ariaPressed: String(em === v) }))), eu() || ve ? '' : o.mapa ? cls('p', 'og-dica', {}, 'Você escolhe o alvo no mapa.') : nome,
        cls('div', 'og-pontos', { role: 'status' }, ...Array.from({ length: max }, (_, i) => olho(i < r)), el('span', {}, livre ? (r > 0 ? `${plural(r, 'mudança livre', 'mudanças livres')} de ${max}` : 'Todas as mudanças usadas') : r > 0 ? `${plural(r, 'ponto livre', 'pontos livres')} de ${max}` : 'Todos os pontos usados')));
      lista.replaceChildren(...(itens.length ? itens.map(carta) : [cls('p', 'og-vazio', {}, alvo() ? 'Toque em um número da ficha, ou escolha uma mudança abaixo.' : 'Escolha uma mudança abaixo.')]), ...(guarda ? [cls('article', 'og-item', {}, cls('header', '', {}, icone('quando'), el('b', {}, 'Só começa quando'), but('og-x', '×', () => { guarda = false; pinta(); }, { ariaLabel: 'Tirar o momento' })), cls('div', 'og-ctl', {}, quando))] : []));
      pintaCat(); pintaFicha(); diz();
    }
    function diz() { const t = itens.map((i) => { try { return falaDe(i); } catch { return ''; } }).filter(Boolean).join(', '), q = guarda && limpo(quando.value); resumo.textContent = t ? t[0].toUpperCase() + t.slice(1) + '.' + (q ? ` Começa ${/^quando/i.test(q) ? '' : 'quando: '}${q}.` : '') : ''; er.diz(''); }
    const sai = () => { j.fechar(); ok(feito); }, sim = () => {
      const c = escolha(); if (guarda && !limpo(quando.value)) return er.diz('Escreva o momento em que o efeito começa.'); const e = erroDe(c); if (e) return er.diz(e); if (!perde && !livre && !limpo(sacr.value)) return er.diz('Escreva o sacrifício que o mestre escolheu.');
      if (!livre && ![0, 1, 2].every((i) => feitas[i])) return er.diz('Marque as três condições. Sem elas, o ritual não pode ser usado.'); if (!perde && !livre) c.sacr = limpo(sacr.value, 120); feito = c; sai(); };
    const j = abre(livre ? `${PURA.nome}: reescrever a ficha` : `${NOME}, ${o.circ}º círculo`, [custos(o, perde), topo, cls('div', 'og-mesa', {}, fic, cls('div', 'og-monta', {}, el('h3', {}, livre ? 'O que muda' : 'Sua condição'), lista, abas, cat)), ...(perde || livre ? [] : [cls('p', 'og-dica', {}, 'Você está sem Sanidade. Qual é o outro sacrifício?'), sacr]), livre ? cls('p', 'og-dica', {}, 'As três condições não valem durante a forma pura.') : conds.caixa, rodape(er.e, sai, sim, livre ? 'Reescrever' : 'Usar o ritual', resumo)], sai);
    j.corpo.classList.add('og-ampla'); if (livre) j.corpo.classList.add('og-pura'); nome.oninput = () => { er.diz(''); pintaFicha(); }; quando.oninput = diz; pinta();
  });
}
function janelaPura(o) {
  return new Promise((ok) => {
    const feitas = [], er = aviso(), P = PURA; let feito = null; const conds = tresCondicoes(feitas), sai = () => { j.fechar(); ok(feito); }, sim = () => { if (![0, 1, 2].every((i) => feitas[i])) return er.diz('Marque as três condições. Depois de ativar, elas deixam de valer.'); feito = { puro: 1, circ: P.circ, em: 'eu' }; sai(); }, li = (...l) => el('ul', {}, ...l.map((t) => el('li', {}, t)));
    const j = abre(`${NOME}, ${P.nome.toLowerCase()}`, [Object.assign(olhoDe(document), { className: 'gula-olho og-sigilo', ariaHidden: 'true' }), cls('div', 'og-dois', {},
      cls('section', 'og-carta on', {}, el('h3', {}, `Por ${P.turnos} turnos`), li(`Vida, Sanidade e esforço cheios, com +${P.pv}, +${P.san} e +${P.pe} no máximo`, `${P.acoes} ações por rodada e ${P.desl} m de deslocamento`, `+${P.atk} no acerto`, 'Você escolhe em segredo o valor de um dos seus dados, no botão … ao lado de Rolar', 'Reescreve a sua ficha ou a do alvo, sem as três condições')),
      cls('section', 'og-carta og-preco', {}, el('h3', {}, 'Quando acaba'), li('Você fica com 1 de vida e 1 de Sanidade', `Fica ${P.dorme} turnos desacordado, e ninguém consegue acordar você antes. Só o mestre`, 'Ganhar, perder ou sair do combate também acaba com a forma pura e cobra o preço', 'Encerrar antes cobra o mesmo preço'))), conds.caixa, rodape(er.e, sai, sim, 'Ativar a forma pura')], sai); j.corpo.classList.add('og-pura');
  });
}

