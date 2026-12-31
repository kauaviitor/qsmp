// A tela da campanha do mestre, antes da sessão: os agentes que vão jogar, o que cada um leva e as cenas que o mestre pode soltar.
// Main.dc.html chama vals() e encaixa os pedaços prontos (campAbas, campPainel, pcEquipar e preparoJanelas). As contas e a lista de
// itens são as mesmas da ficha (sheetVals), então item novo no catálogo aparece aqui sozinho.
// Guardado em app.state: prepAba (aba), prepConvida (convite aberto), equipa (quem está sendo equipado) e prepJanela (cenas ou textos).
import React from 'react';

const h = React.createElement, { useEffect, useRef } = React;
const folha = document.createElement('link'); folha.rel = 'stylesheet'; folha.href = new URL('./preparo.css', import.meta.url).href; document.head.appendChild(folha);
const TRACO = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };
const icone = (d, t = 16) => h('svg', { 'aria-hidden': true, width: t, height: t, viewBox: '0 0 24 24', ...TRACO }, h('path', { d }));
const MOCHILA = 'M6 9a6 6 0 0 1 12 0v11H6zM9 9V6a3 3 0 0 1 6 0M9 14h6v6', FICHA = 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11', MAIS = 'M12 5v14M5 12h14', VER = 'M7 4.5v15l12.5-7.5z';
const bt = (txt, onClick, o = {}) => h('button', { type: 'button', onClick, className: 'pp-bt' + (o.forte ? ' forte' : '') + (o.leve ? ' leve' : ''), disabled: o.nao, title: o.dica, 'aria-label': o.rotulo }, o.ic ? icone(o.ic) : null, txt);
const plural = (n, um, varios) => n + ' ' + (n === 1 ? um : varios), virg = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

// ---------- janela por cima da tela: Esc fecha, Tab fica dentro e o foco volta para onde estava ----------
function Janela({ nome, fecha, classe, children }) {
  const cx = useRef(null);
  useEffect(() => { const antes = document.activeElement; if (cx.current) cx.current.focus(); return () => { if (antes && antes.isConnected && antes.focus) antes.focus(); }; }, []);
  const tecla = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); fecha(); return; }
    if (e.key !== 'Tab') return;
    const f = [...cx.current.querySelectorAll('button:not([disabled]),input,a[href]')].filter((x) => x.offsetParent), i = f.indexOf(document.activeElement);
    if (f.length && (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
  };
  return h('div', { className: 'pp-fundo', onMouseDown: (e) => { if (e.target === e.currentTarget) fecha(); } },
    h('section', { ref: cx, role: 'dialog', 'aria-modal': true, 'aria-label': nome, tabIndex: -1, className: 'pp-janela ' + (classe || ''), onKeyDown: tecla }, children));
}
const topo = (tit, sub, fecha, extra) => h('header', { className: 'pp-topo' }, h('div', null, h('h2', null, tit), sub ? h('p', null, sub) : null), extra, h('button', { type: 'button', className: 'pp-x', onClick: fecha, 'aria-label': 'Fechar' }, '×'));

// ---------- agentes ----------
function retrato(foto, nome) { return h('span', { className: 'pp-foto' }, foto ? h('img', { src: foto, alt: '' }) : h('i', null, (nome || '?').charAt(0).toUpperCase())); }
function agente(app, D, oc, m) {
  const R = app.rede, x = R && R.fichaDe(oc.codigo, m.email), serve = x && x.charId === m.charId && x.char, quem = m.jogador || 'O jogador', on = !!(R && R.jogadorOnline && R.jogadorOnline(oc.codigo, m.email));
  const a = { m, on, quem, f: null, falta: '' };
  if (m.charId == null) { a.falta = 'personagem'; return a; }
  if (!serve) { a.falta = 'chegar'; return a; }
  if (!serve.ficha || !serve.ficha.classe) { a.falta = 'ficha'; a.temFicha = !!serve.ficha; return a; }
  const f = a.f = Object.assign(D.OP.novaFicha(), serve.ficha), n = a.n = D.EFE.numeros(f), at = f.atual || {}, meio = D.EFE.soma(f).meio;
  a.itens = (f.inventario || []).filter(Boolean);
  a.carga = a.itens.reduce((t, i) => { const e = D.EFE.numerosDoItem(i, f).esp; return t + (meio && e === 0.5 ? 0.25 : e); }, 0);
  a.nums = [['PV', at.pv, n.pvMax], ['SAN', at.san, n.sanMax], ['PE', at.pe, n.peMax]].map(([k, v, max]) => [k, (v == null ? max : v) + '/' + max]).concat([['DEF', n.defesa]]);
  if (!a.itens.length) a.falta = 'itens';
  return a;
}
const RECADO = {
  personagem: () => 'Já está na campanha. Falta escolher com quem vai jogar.',
  chegar: (a) => 'A ficha aparece aqui quando ' + a.quem + ' abrir o site com você conectado.',
  ficha: (a) => (a.temFicha ? 'A ficha foi começada, mas ainda não tem classe.' : a.quem + ' ainda não fez a ficha.'),
  itens: () => 'Ainda não leva nada na mochila.',
};
function cartao(app, oc, a) {
  const { m } = a, pede = app.state.mRemove === m.email, semP = m.charId == null, nome = semP ? a.quem : m.nome;
  const tira = () => { if (!pede) { app.setState({ mRemove: m.email }); return; } app.updCamp(app.state.email, oc.id, (c) => Object.assign(c, { membros: (c.membros || []).filter((x) => x.email !== m.email) })); app.setState({ mRemove: null }); };
  return h('li', { key: m.email, className: 'pp-agente' + (a.falta ? ' falta' : '') },
    h('div', { className: 'pp-quem' }, retrato(!semP && m.foto, nome),
      h('div', null, h('h3', null, nome), h('p', null, semP ? 'sem personagem' : m.sub || 'sem ficha'), h('p', { className: 'pp-jog' + (a.on ? ' on' : '') }, h('i', { 'aria-hidden': true }), (semP ? '' : a.quem + ' · ') + (a.on ? 'com o site aberto' : 'fora do site')))),
    a.nums ? h('dl', { className: 'pp-nums' }, a.nums.map(([k, v]) => h('div', { key: k }, h('dt', null, k), h('dd', null, v)))) : null,
    a.falta ? h('p', { className: 'pp-recado' }, RECADO[a.falta](a)) : h('p', { className: 'pp-leva' }, a.itens.slice(0, 3).map((i) => i.nome).join(', ') + (a.itens.length > 3 ? ' e mais ' + (a.itens.length - 3) : ''), h('span', { className: a.carga > a.n.carga ? 'passou' : '' }, virg(a.carga) + ' de ' + a.n.carga + ' espaços')),
    h('div', { className: 'pp-acoes' },
      a.f ? bt('Equipar', () => abreEquipar(app, oc.codigo, m), { ic: MOCHILA, forte: a.falta === 'itens', rotulo: 'Equipar ' + nome }) : null,
      a.f || a.temFicha ? bt('Ficha', () => app.abrirFichaRemota(oc.codigo, m.email, a.quem), { ic: FICHA, rotulo: 'Abrir e editar a ficha de ' + nome }) : null,
      bt(pede ? 'Confirmar' : 'Remover', tira, { leve: true, rotulo: (pede ? 'Confirmar: remover ' : 'Remover ') + nome + ' da campanha' })));
}
function convite(app, oc, vazio) {
  const cod = oc.codigo || app.state.inviteCode, copiou = app.state.linkCopied;
  const copia = async (qual, txt) => { try { await navigator.clipboard.writeText(txt); app.setState({ linkCopied: qual }); } catch (e) { app.setState({ linkCopied: 'erro' }); } setTimeout(() => app.setState({ linkCopied: false }), 2200); };
  const link = location.origin + location.pathname + '#c=' + cod;
  return h('section', { className: 'pp-convite', 'aria-label': 'Adicionar agente' },
    h('header', null, h('h3', null, vazio ? 'Chame o primeiro agente' : 'Adicionar agente'), vazio ? null : h('button', { type: 'button', className: 'pp-x', 'aria-label': 'Fechar o convite', onClick: () => app.setState({ prepConvida: false }) }, '×')),
    h('ol', null,
      h('li', null, h('b', null, 'Mande o convite'), h('span', null, 'Cada agente é de um jogador. Mande o link, ou passe o código ', h('strong', null, cod), '.'),
        h('div', { className: 'pp-acoes' }, bt(copiou === 'link' ? 'Link copiado' : 'Copiar link', () => copia('link', link), { forte: true }), bt(copiou === 'cod' ? 'Código copiado' : 'Copiar código', () => copia('cod', cod))),
        copiou === 'erro' ? h('span', { role: 'alert' }, 'Não deu para copiar. O link é ', h('strong', { className: 'pp-link' }, link)) : null),
      h('li', null, h('b', null, 'O jogador escolhe o personagem'), h('span', null, 'Ele entra na conta dele e escolhe um personagem, ou cria um na hora.')),
      h('li', null, h('b', null, 'O agente aparece aqui'), h('span', null, 'Aí é só clicar em Equipar. Deixe esta página aberta enquanto eles entram.'))));
}
function agentes(app, D, oc) {
  const ms = oc.membros || [], vendo = ms.filter((m) => m.charId == null && m.espectador), lista = ms.filter((m) => !vendo.includes(m)), aberto = !lista.length || app.state.prepConvida;
  const abre = () => app.setState({ prepConvida: true, inviteCode: app.campCode() });
  return h('div', { role: 'tabpanel', 'aria-label': 'Agentes', className: 'pp-painel' },
    aberto ? convite(app, oc.codigo ? oc : { ...oc, codigo: app.state.inviteCode }, !lista.length) : null,
    lista.length ? h('ul', { className: 'pp-agentes' }, lista.map((m) => cartao(app, oc, agente(app, D, oc, m))),
      aberto ? null : h('li', { className: 'pp-mais' }, h('button', { type: 'button', onClick: abre }, icone(MAIS, 22), h('b', null, 'Adicionar agente'), h('span', null, 'convide um jogador pelo link')))) : null,
    vendo.length ? h('div', { className: 'pp-vendo' }, h('span', null, 'Só assistindo:'), vendo.map((m) => { const pede = app.state.mRemove === m.email; return h('span', { key: m.email }, m.jogador || 'alguém', ' ', bt(pede ? 'confirmar' : 'remover', () => { if (!pede) app.setState({ mRemove: m.email }); else { app.updCamp(app.state.email, oc.id, (c) => Object.assign(c, { membros: (c.membros || []).filter((x) => x.email !== m.email) })); app.setState({ mRemove: null }); } }, { leve: true, rotulo: (pede ? 'Confirmar: remover ' : 'Remover ') + (m.jogador || 'alguém') })); })) : null);
}
function situacao(app, D, oc) {
  const ms = (oc.membros || []).filter((m) => !(m.charId == null && m.espectador)); if (!ms.length) return 'Ainda não há agentes. Dá para abrir a sala e esperar por eles lá dentro.';
  const l = ms.map((m) => agente(app, D, oc, m)), prontos = l.filter((a) => !a.falta).length, sem = l.filter((a) => a.falta === 'itens').length, resto = l.length - prontos - sem;
  return [prontos === l.length ? (l.length === 1 ? 'O agente está pronto' : 'Os ' + l.length + ' agentes estão prontos') : prontos ? plural(prontos, 'agente pronto', 'agentes prontos') + ' de ' + l.length : 'Nenhum agente pronto ainda', sem ? sem + ' sem equipamento' : '', resto ? resto + ' sem ficha pronta' : ''].filter(Boolean).join(' · ');
}

// ---------- equipar ----------
function abreEquipar(app, codigo, m) {
  const x = app.rede && app.rede.fichaDe(codigo, m.email); if (!x || !x.char || !x.char.ficha) return;
  app.frAtual = { codigo, email: m.email, jogador: m.jogador || '', char: x.char };
  app.setState({ fichaRemota: app.frAtual, equipa: { id: 'remoto' }, icQ: '', icC: '', icOpen: null, invOpen: null, icTab: 'armas' });
}
const TIPOS = [['Arma', 'armas', ['perto', 'disparo', 'fogo']], ['Munição', 'mun', ['mun']], ['Proteção', 'prot', ['leve', 'pesada', 'escudo']]];
function Equipar({ app, D }) {
  const { id } = app.state.equipa, ch = app.charDe(id), f = Object.assign(D.OP.novaFicha(), ch.ficha), v = app.sheetVals(ch, f, id), remoto = id === 'remoto';
  const fecha = () => { const d = document.getElementById('qsmp-desfazer'); if (d) d.remove(); if (remoto) app.frAtual = null; app.setState({ equipa: null, fichaRemota: remoto ? null : app.state.fichaRemota, icQ: '', icOpen: null, invOpen: null }); };
  const inv = (f.inventario || []).filter(Boolean), tem = (cs) => inv.filter((i) => D.EFE.classeItem(i).some((c) => cs.includes(c))), pedeMun = tem(['disparo', 'fogo']).length > 0;
  const guarda = (i, usa) => { const cru = (f.inventario || []).indexOf(inv[i]); app.setFicha(id, (q) => ({ inventario: (q.inventario || []).map((x, j) => (j === cru ? Object.assign({}, x, { usa }) : x)) })); };
  const noSite = remoto && app.rede && app.rede.jogadorOnline(app.frAtual.codigo, app.frAtual.email), n = D.EFE.numeros(f);
  const ficha = () => { const velha = !remoto && (!f.etapa || f.etapa === 'pronta'); app.setState({ equipa: null, shTab: 'inv', invAba: 'itens', wizId: velha ? null : id, fichaId: velha ? id : null }); };
  return h(Janela, { nome: 'Equipar ' + ch.nome, fecha, classe: 'pp-equipa' },
    topo('Equipar ' + ch.nome, remoto ? (noSite ? 'O jogador vê cada mudança na hora.' : 'O jogador está fora do site. As mudanças chegam quando ele abrir.') : 'O que você puser aqui já vale na ficha.', fecha, bt('Ficha completa', ficha, { ic: FICHA })),
    h('div', { className: 'pp-duas' },
      h('div', { className: 'pp-bolsa' },
        h('ul', { className: 'pp-tipos', 'aria-label': 'O que já tem' }, TIPOS.filter((t) => t[1] !== 'mun' || pedeMun).map(([nome, tab, cs]) => { const l = tem(cs); return h('li', { key: tab }, h('button', { type: 'button', className: l.length ? 'ok' : '', onClick: () => app.setState({ icTab: tab, icQ: '', icC: '', icOpen: null }) }, h('b', null, nome), h('span', null, l.length ? l.map((i) => i.nome).join(', ') : 'nenhuma ainda, escolher'))); })),
        h('div', { className: 'pp-carga' }, h('span', null, 'Carga ', h('b', { style: { color: v.cargaColor } }, v.cargaUsed + ' de ' + v.cargaMax)), h('span', null, 'Defesa ', h('b', null, n.defesa)), h('span', null, v.invPatente), h('div', { 'aria-hidden': true }, h('i', { style: { width: Math.min(100, parseFloat(String(v.cargaUsed).replace(',', '.')) / Math.max(1, +v.cargaMax) * 100) + '%', background: v.cargaColor } }))),
        v.invWarn ? h('p', { role: 'status', className: 'pp-aviso' }, v.invWarn) : null,
        h('h3', null, 'Na mochila'),
        inv.length ? h('ul', { className: 'pp-itens' }, v.items.map((it, i) => h('li', { key: i + it.nome, className: it.guardado ? 'guardado' : '' },
          h('button', { type: 'button', className: 'pp-nome', onClick: it.toggle, 'aria-expanded': it.open }, h('b', null, it.nome), h('span', null, it.meta)),
          h('button', { type: 'button', className: 'pp-usa', role: 'switch', 'aria-checked': !it.guardado, 'aria-label': it.nome + ' em uso', title: it.guardado ? 'Guardado: não soma nada na ficha' : 'Em uso: soma na ficha', onClick: () => guarda(i, it.guardado) }, it.guardado ? 'guardado' : 'em uso'),
          h('button', { type: 'button', className: 'pp-x', onClick: it.del, 'aria-label': 'Tirar ' + it.nome }, '×'),
          it.open ? h('div', { className: 'pp-det' }, it.stats ? h('p', null, it.stats) : null, h('p', null, it.txt), it.semProf ? h('p', { className: 'pp-aviso' }, it.semProf) : null, it.podeMod ? bt(it.modLab, it.modifica) : null) : null)))
          : h('p', { className: 'pp-vazio' }, 'Mochila vazia. Escolha algo na lista e clique em Pôr.')),
      h('div', { className: 'pp-cat' },
        h('label', { className: 'pp-busca' }, icone('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5'), h('span', { className: 'sr' }, 'Procurar item'), h('input', { type: 'text', value: v.icQ, onChange: v.setIcQ, placeholder: 'Procurar item pelo nome', autoComplete: 'off' })),
        h('div', { className: 'tr-chips', role: 'group', 'aria-label': 'Tipo de item' }, v.icTabs.map((t) => h('button', { key: t.nome, type: 'button', onClick: () => { app.setState({ icQ: '' }); t.pick(); }, 'aria-pressed': !!(t.on && !v.icHasQ), className: 'tr-chip' + (t.on && !v.icHasQ ? ' on' : '') }, t.nome + ' ' + t.n))),
        v.icEmpty ? h('p', { className: 'pp-vazio' }, v.icVazio) : h('ul', { className: 'pp-itens', key: v.icHasQ ? 'q' : (v.icTabs.find((t) => t.on) || {}).nome }, v.icItems.map((it, i) => h('li', { key: it.nome + i },
          h('button', { type: 'button', className: 'pp-nome', onClick: it.toggle, 'aria-expanded': it.open }, h('b', null, it.nome), h('span', null, [it.el, it.meta].filter(Boolean).join(' · '))),
          bt(it.addStyle ? it.addLabel : 'Pôr', it.add, { rotulo: 'Pôr ' + it.nome + ' na mochila' }),
          it.open ? h('div', { className: 'pp-det' }, it.stats ? h('p', null, it.stats) : null, h('p', null, it.txt), it.semProf ? h('p', { className: 'pp-aviso' }, it.semProf) : null) : null))),
        bt('Criar um item novo', v.novoItem, { ic: MAIS, leve: true }))));
}

// ---------- cenas e efeitos: o que o mestre pode soltar ----------
// aba: onde fica no livro do mestre, dentro da sessão
const CENAS = [
  ['Na tela de todos', [
    { k: 'abertura', nome: 'Abertura de episódio', txt: 'O dado acende e a luz abre no nome da campanha, com música. Dura 12 segundos.', aba: 'cine', onde: 'cinematic', cine: 'abertura' },
    { k: 'fim', nome: 'Fim de episódio', txt: 'A chamada perde a cor, corta para o preto e a luz se apaga com a sua frase final.', aba: 'cine', onde: 'cinematic', cine: 'fim' },
    { k: 'pausa', nome: 'Telas de pausa', txt: 'Intervalo, Sinal perdido ou Ritual em andamento. Cobrem a tela de todos até você tirar.', aba: 'tela', onde: 'tela' },
    { k: 'mapa', nome: 'Mapa', txt: 'Tokens, luzes, portas e combate. É nele que ficam as introduções de criaturas e NPCs e as cenas que você planeja.', aba: 'mapa', onde: 'mapa' },
    { k: 'pista', nome: 'Pistas em 3D', txt: 'Cartas, fotos e objetos que o jogador gira na mão. Você cria antes e mostra na hora certa.', onde: 'pistas', pistas: true },
    { k: 'loja', nome: 'Lojas e dinheiro', txt: 'Abre a loja de um NPC na tela dos jogadores e cuida do dinheiro de cada um.', onde: 'lojas', loja: true },
  ]],
  ['Som e voz', [
    { k: 'trilha', nome: 'Trilha sonora', txt: 'Músicas por tipo de cena, com três intensidades. A luz de fundo da sala acompanha.', aba: 'trilha', onde: 'trilha sonora' },
    { k: 'som', nome: 'Efeitos sonoros', txt: 'Passos, sussurros e outros sons. Você escolhe quem ouve e de que lado vem.', aba: 'sound', onde: 'soundboard' },
    { k: 'voz', nome: 'Mudar a voz', txt: 'Sua voz vira monstro, fantasma ou rádio, e todos na chamada ouvem assim.', aba: 'voz', onde: 'voz' },
    { k: 'cel', nome: 'Celulares', txt: 'Mensagens, fotos e ligações que chegam no celular de cada personagem.', onde: 'celulares', cel: true },
  ]],
  ['Acontecem sozinhas', [
    { k: 'morte', nome: 'Está morrendo', txt: 'Quando a vida de alguém chega a 0, a tela de todos pulsa em vermelho com o nome.', fx: ['tf-bg-morte', 'tf-morte', 'está morrendo'] },
    { k: 'louco', nome: 'Está enlouquecendo', txt: 'Quando a sanidade chega a 0, a tela de todos treme em azul com o nome.', fx: ['tf-bg-louco', 'tf-louco', 'está enlouquecendo'] },
  ]],
];
let tFx = 0;
function verFx(app, fx) { clearTimeout(tFx); app.setState({ prepFx: null }, () => app.setState({ prepFx: { fx, n: Date.now() } })); tFx = setTimeout(() => app.setState({ prepFx: null }), 3200); }
async function verCine(app, codigo, cena) {
  if (app.state.prepCarrega) return; app.setState({ prepCarrega: cena, prepErro: '' });
  try { await window.QSMP_CINE.mostrar(codigo, cena); } catch (e) { console.error(e); app.setState({ prepErro: 'A cena não carregou. Confira a internet e tente de novo.' }); }
  app.setState({ prepCarrega: '' });
}
function cenas(app, codigo, vivo) {
  const livro = (aba) => app.setState({ prepJanela: null, livroOpen: true, livroAba: aba });
  const acoes = (c) => [
    c.cine ? bt(app.state.prepCarrega === c.cine ? 'Carregando' : 'Ver antes', () => verCine(app, codigo, c.cine), { key: 'v', ic: VER, rotulo: 'Ver antes, só você: ' + c.nome }) : null,
    c.fx ? bt('Ver antes', () => verFx(app, c.fx), { ic: VER, rotulo: 'Ver antes, só você: ' + c.nome }) : null,
    c.cine && !vivo ? bt('Preparar', () => app.setState({ prepJanela: 'textos' }), { rotulo: 'Preparar textos, cor e música' }) : null,
    c.pistas ? bt(vivo ? 'Abrir' : 'Criar pistas', () => { app.setState({ prepJanela: null, livroOpen: false }); app.abrirPistas(codigo); }) : null,
    c.cel ? bt('Abrir', () => { app.setState({ prepJanela: null, livroOpen: false }); app.valsCelular(codigo).abrir(); }, { rotulo: 'Abrir os celulares' }) : null,
    c.loja ? bt(vivo ? 'Abrir' : 'Montar lojas', () => { app.setState({ prepJanela: null, livroOpen: false }); app.abrirLojas(codigo); }, { rotulo: 'Abrir as lojas' }) : null,
    c.aba && vivo ? bt('Abrir', () => livro(c.aba), { forte: true, rotulo: 'Abrir ' + c.nome }) : null,
  ].filter(Boolean);
  return [h('p', { key: 'd', className: 'pp-dica' }, vivo ? 'Ver antes aparece só para você.' : ['Durante a sessão, tudo isto fica no ', h('b', { key: 'b' }, 'livro do mestre'), ', o botão de livro no canto de cima da tela. Ver antes aparece só para você.']),
    app.state.prepErro ? h('p', { key: 'e', role: 'alert', className: 'pp-aviso' }, app.state.prepErro) : null,
    ...CENAS.map(([tit, l]) => h('section', { key: tit, className: 'pp-grupo' }, h('h3', null, tit), h('ul', null, l.map((c) => h('li', { key: c.k },
      h('div', { className: 'pp-mini m-' + c.k, 'aria-hidden': true }, h('i'), h('i'), h('i'), h('i'), h('i')),
      h('div', { className: 'pp-cena' }, h('h4', null, c.nome), h('p', null, c.txt), h('div', { className: 'pp-acoes' }, ...acoes(c), c.onde && !vivo ? h('span', { className: 'pp-onde' }, 'livro › ' + c.onde) : null)))))))];
}
function Textos({ app, codigo }) {
  const lugar = useRef(null), fecha = () => app.setState({ prepJanela: null });
  useEffect(() => { const C = window.QSMP_CINE; if (C) C.painel(lugar.current, codigo, fecha); return () => { if (C) C.painel(null); }; }, []);
  return h(Janela, { nome: 'Preparar abertura e fim', fecha, classe: 'pp-textos' }, topo('abertura e fim', 'Fica guardado para a próxima sessão.', fecha), h('div', { ref: lugar }));
}

// ---------- o que a tela usa ----------
export const Preparo = {
  vals(app, D, oc) {
    const s = app.state, vivo = s.session === 'live', aba = s.prepAba === 'cenas' ? 'cenas' : 'agentes', out = {};
    if (oc && s.inCamp && !vivo) {
      const n = (oc.membros || []).filter((m) => !(m.charId == null && m.espectador)).length;
      out.campSituacao = situacao(app, D, oc);
      out.campAbas = [['agentes', 'Agentes', n], ['cenas', 'Cenas e efeitos', '']].map(([k, nome, q]) => h('button', { key: k, type: 'button', role: 'tab', 'aria-selected': aba === k, className: 'pp-aba', onClick: () => app.setState({ prepAba: k }) }, nome, q === '' ? null : h('span', null, ' ' + q)));
      out.campPainel = aba === 'cenas' ? h('div', { role: 'tabpanel', 'aria-label': 'Cenas e efeitos', className: 'pp-painel' }, ...cenas(app, oc.codigo || app.state.inviteCode, false)) : agentes(app, D, oc);
    }
    const cod = vivo ? app.vozCodigo : oc && oc.codigo, eq = s.equipa && app.charDe(s.equipa.id), J = [];
    if (eq && eq.ficha) J.push(h(Equipar, { key: 'eq', app, D }));
    if (s.prepJanela === 'textos' && !vivo && cod) J.push(h(Textos, { key: 'tx', app, codigo: cod }));
    if (s.prepJanela === 'cenas' && vivo && !s.liveKey) J.push(h(Janela, { key: 'cn', nome: 'O que cada botão faz', fecha: () => app.setState({ prepJanela: null }) }, topo('o que cada botão faz', '', () => app.setState({ prepJanela: null })), ...cenas(app, cod, true)));
    if (s.prepFx) J.push(h('div', { key: 'fx' + s.prepFx.n, className: 'pp-fx', role: 'status' }, h('span', { className: s.prepFx.fx[0], 'aria-hidden': true }), h('div', { className: 'tf-txt' }, h('span', { className: 'tf-nome' }, 'Nome do agente'), h('span', { className: 'tf-frase ' + s.prepFx.fx[1] }, s.prepFx.fx[2]), h('span', { className: 'tf-linha' }))));
    out.preparoJanelas = J.length ? h(React.Fragment, null, J) : null;
    out.verCenas = () => app.setState({ prepJanela: 'cenas', livroOpen: false });
    return out;
  },
  // (jogador) o botão ao lado do personagem dele, na campanha
  botaoJogador(app, ch) { return ch && ch.ficha && ch.ficha.classe ? h('button', { type: 'button', className: 'lnk', onClick: () => app.setState({ equipa: { id: ch.id }, icQ: '', icC: '', icOpen: null, invOpen: null, icTab: 'armas' }) }, 'equipar') : null; },
};
window.QSMP_PREPARO = Preparo;
