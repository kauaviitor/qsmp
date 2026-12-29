// Guia de regras: combate, rituais e consulta rápida, para abrir no meio da sessão.
// Os textos ficam em textos.js e magias.js. A lista de rituais é a mesma da mesa (mesa/rituais.js).
import { LUTA, ATAQUE, ACOES, SITUACOES, FERIDO, RITO, NOSITE, LUTASITE, ALCANCES, OPRIME, CONDICOES, PERICIAS, CONSULTA } from './textos.js';
import { RESUMOS } from './magias.js';
import { RITUAIS } from '../mesa/rituais.js';

const $ = (id) => document.getElementById(id), corpo = $('corpo'), campo = $('q');
const P = (() => { try { return parent !== window && parent.QSMP_GUIA ? parent.QSMP_GUIA.ponte : null; } catch (e) { return null; } })();
const CUSTO = { padrao: 'Ação padrão', movimento: 'Ação de movimento', completa: 'Ação completa', livre: 'Ação livre', reacao: 'Reação' };
const ELEM = { SANGUE: 'Sangue', MORTE: 'Morte', CONHECIMENTO: 'Conhecimento', ENERGIA: 'Energia', MEDO: 'Medo', VARIA: 'Você escolhe' };
const plano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/<[^>]*>/g, ' ').toLowerCase();
const pag = (p) => (p ? `<small class="pag">p. ${p}</small>` : '');

// ---------- o que fica guardado neste navegador ----------
const G = { aba: 'combate', nex: 5, pre: 1, custo: '', el: '', circ: 0 };
try { Object.assign(G, JSON.parse(localStorage.getItem('qsmp.guia') || '{}')); } catch (e) {}
const guarda = () => { try { localStorage.setItem('qsmp.guia', JSON.stringify(G)); } catch (e) {} };
const limite = () => (G.nex >= 99 ? 20 : Math.round(G.nex / 5)), dt = () => 10 + limite() + G.pre;

// ---------- rituais: junta a lista da mesa com o nosso resumo ----------
const RIT = RITUAIS.map((r) => {
  const t = r.t.replace(/\s+/g, ' '), m = /^Execução: (.+?) Alcance: (.+?) (?:Alvo|Área|Efeito)/.exec(t) || [], p = r.t.split('\n\n').slice(1), s = RESUMOS[r.n] || [p[0], ...['Discente', 'Verdadeiro'].map((q) => (p.find((x) => x.startsWith(q)) || '').replace(/^.*?: /, ''))]; // sem resumo nosso, vale o texto da ficha, que já é curto
  const pede = (v) => { const i = t.search(new RegExp(v + ' ?\\(')), j = v === 'Discente' ? t.search(/Verdadeiro ?\(/) : -1, x = i < 0 ? null : /Requer (\d)º círculo( e afinidade)?|Requer (afinidade)/.exec(t.slice(i, j > i ? j : undefined)); return !x ? '' : x[3] ? 'com afinidade' : `com ${x[1]}º círculo${x[2] ? ' e afinidade' : ''}`; };
  return { ...r, acao: m[1] || '', alcance: m[2] || '', versoes: r.v.map(([nome, pe]) => ({ nome, pe, txt: s[{ Normal: 0, Discente: 1, Verdadeiro: 2 }[nome] ?? r.v.findIndex((x) => x[0] === nome)] || '', pede: nome === 'Normal' ? '' : pede(nome) })), acha: plano([r.n, ELEM[r.e], s.join(' '), 'ritual'].join(' ')) };
});
const ritual = (r) => `<details class="rit" name="rit" style="--c:var(--${r.e.toLowerCase()})">
<summary>${r.s ? `<img src="../rituais/${r.s}.png" alt="" width="44" height="44" loading="lazy">` : '<i class="sem"></i>'}<span><b>${r.n}</b><small><i></i>${ELEM[r.e]}, ${r.cs ? `${r.cs[0]}º ao ${r.cs[r.cs.length - 1]}` : r.c}º círculo</small></span><span class="res">${r.versoes[0].txt}</span></summary>
<dl><div><dt>Ação</dt><dd>${r.acao}</dd></div><div><dt>Alcance</dt><dd>${r.alcance}</dd></div><div><dt>Dura</dt><dd>${r.d || 'na hora'}</dd></div><div><dt>Resistência</dt><dd>${r.r ? `${r.r}, DT ${dt()}` : 'não tem'}</dd></div></dl>
<ol>${r.versoes.map((v) => `<li${v.pe > limite() ? ' class="alto"' : ''}><h4>${v.nome} <em>${v.pe} PE</em></h4><p>${v.txt}</p><small>${[v.pe > limite() ? `Passa do seu limite de ${limite()} PE` : '', v.pede && 'Só ' + v.pede, r.e === 'MEDO' ? `Preço: ${v.pe} de Sanidade, e ${{ Normal: 1, Discente: 2, Verdadeiro: 3 }[v.nome]} para sempre` : `Preço: Ocultismo DT ${20 + v.pe}`].filter(Boolean).join('. ')}</small></li>`).join('')}</ol></details>`;
const filtrados = () => RIT.filter((r) => (!G.el || r.e === G.el) && (!G.circ || (r.cs || [r.c]).includes(G.circ))).sort((a, b) => a.c - b.c || a.n.localeCompare(b.n, 'pt'));

// ---------- peças ----------
const passos = (l) => `<ol class="passos">${l.map((x) => `<li><h3>${x.t}${pag(x.p)}</h3>${x.h}</li>`).join('')}</ol>`;
const acao = (a) => `<article class="acao"><h4>${a.n}${pag(a.p)}</h4>${a.r ? `<p class="rola-isso">${a.r}</p>` : ''}<p>${a.h}${a.ir ? ` <button type="button" class="lig" data-ir="${a.ir}">Ver rituais</button>` : ''}</p></article>`;
const cond = ([n, h, tipo]) => `<div class="cond" id="c-${plano(n).replace(/\s+/g, '-')}"><dt>${n}${tipo ? `<small>${tipo}</small>` : ''}</dt><dd>${h}</dd></div>`;
const per = ([n, at, tr, ca, kit, h]) => `<tr><th scope="row">${n}</th><td>${at}</td><td>${h}</td><td>${[tr && 'só treinado', ca && 'sofre carga', kit && 'pede kit'].filter(Boolean).join(', ')}</td></tr>`;
const tabPer = (l) => `<div class="rola"><table class="pers"><thead><tr><th>Perícia</th><th>Atributo</th><th>Serve para</th><th>Atenção</th></tr></thead><tbody>${l.map(per).join('')}</tbody></table></div>`;
const bloco = (x, aberto) => `<details class="bloco" id="b-${x.id}"${aberto ? ' open' : ''}><summary>${x.t}${pag(x.p)}</summary><div>${x.h}</div></details>`;
const chips = (nome, l, on) => `<div class="chips" role="group" aria-label="${nome}">${l.map(([v, t, c]) => `<button type="button" data-${nome.split(' ')[0].toLowerCase()}="${v}" aria-pressed="${String(v) === String(on)}"${c ? ` style="--c:var(--${c})"` : ''}>${c ? '<i></i>' : ''}${t}</button>`).join('')}</div>`;

const listaAcoes = () => Object.keys(CUSTO).filter((c) => !G.custo || c === G.custo).map((c) => `<section class="grupo"><h3>${CUSTO[c]}</h3>${c === 'reacao' ? '<p class="nota">No livro, só <b>uma</b> destas três por rodada, e bloquear e esquivar não são rolados. <b>Regra da nossa mesa:</b> no mapa do site, quem é atacado rola para reagir, sempre. O mestre pode mudar isso ao preparar a luta.</p>' : ''}<div class="acoes">${ACOES.filter((a) => a.c === c).map(acao).join('')}</div></section>`).join('');
const TELA = {
  combate: () => `<nav class="saltos" aria-label="Partes do combate"><a href="#luta">Ordem da luta</a><a href="#ataque">Um ataque</a><a href="#acoes">O que dá para fazer</a><a href="#situacoes">Vantagens</a><a href="#ferido">Feridos</a><a href="#no-mapa">No mapa do site</a></nav>
<div class="duas"><section id="luta"><h2>A ordem da luta</h2>${passos(LUTA)}</section><section id="ataque"><h2>Um ataque, do começo ao fim</h2>${passos(ATAQUE)}</section></div>
<section id="acoes"><h2>O que dá para fazer na sua vez</h2>${chips('Custo da ação', [['', 'Tudo'], ...Object.entries(CUSTO).map(([k, v]) => [k, v.replace(/^Ação (de )?/, '').replace(/^./, (x) => x.toUpperCase())])], G.custo)}<div id="l-acoes">${listaAcoes()}</div></section>
<section id="situacoes"><h2>Quem está em vantagem</h2><div class="duas">${SITUACOES.map(([t, l]) => `<table><caption>${t}</caption><tbody>${l.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>`).join('')}</div></section>
<section id="ferido"><h2>Quando alguém se machuca</h2><ol class="escada">${FERIDO.map((x) => `<li><small>${x.t}</small><h3>${x.n}</h3><p>${x.h}</p></li>`).join('')}</ol></section>
<section id="no-mapa"><h2>No mapa do site</h2><div class="duas">${LUTASITE.map(([t, l]) => `<table><caption>${t}</caption><tbody>${l.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table>`).join('')}</div></section>`,
  rituais: () => `<nav class="saltos" aria-label="Partes dos rituais"><a href="#passo">Passo a passo</a><a href="#lista">Lista de rituais</a><a href="#elementos">Elementos e alcances</a></nav>
<section id="passo"><h2>Como fazer um ritual</h2>${passos(RITO)}<div class="nota"><h3>No mapa do site</h3>${NOSITE}</div></section>
<section id="lista"><h2>Lista de rituais</h2><form id="eu" class="eu"><label>Seu NEX<select id="nex">${[...Array(19)].map((_, i) => (i + 1) * 5).concat(99).map((n) => `<option value="${n}"${n === G.nex ? ' selected' : ''}>${n}%</option>`).join('')}</select></label><label>Sua Presença<select id="pre">${[0, 1, 2, 3, 4, 5].map((n) => `<option${n === G.pre ? ' selected' : ''}>${n}</option>`).join('')}</select></label><p id="contas" aria-live="polite"></p></form>
${chips('Elemento', [['', 'Todos'], ...['SANGUE', 'MORTE', 'CONHECIMENTO', 'ENERGIA', 'MEDO', 'VARIA'].map((e) => [e, ELEM[e], e.toLowerCase()])], G.el)}${chips('Círculo', [[0, 'Todos'], [1, '1º'], [2, '2º'], [3, '3º'], [4, '4º']], G.circ)}<div id="l-rit"></div></section>
<section id="elementos"><h2>Elementos e alcances</h2><div class="duas"><div>${OPRIME}</div><table><tbody>${ALCANCES.map(([a, b]) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`).join('')}</tbody></table></div></section>`,
  consulta: () => `<nav class="saltos" aria-label="Partes da consulta"><a href="#condicoes">Condições</a><a href="#regras">Outras regras</a><a href="#pericias">Perícias</a></nav>
<section id="condicoes"><h2>Condições</h2><p class="abre">Quando nada diz o contrário, elas acabam no fim da cena.</p><dl class="conds">${CONDICOES.map(cond).join('')}</dl></section>
<section id="regras"><h2>Outras regras</h2>${CONSULTA.map((x) => bloco(x)).join('')}</section>
<section id="pericias"><h2>Perícias</h2><p class="abre">Sem o kit, −5 no teste.</p>${tabPer(PERICIAS)}</section>`,
};

// ---------- busca ----------
const quais = (q) => { const l = plano(q).split(/\s+/).filter(Boolean); return (t) => l.every((x) => t.includes(x)); };
function resultados(q) {
  const v = quais(q), nome = (t) => plano(t).startsWith(plano(q).trim()), ord = (f) => (a, b) => nome(f(b)) - nome(f(a));
  const c = CONDICOES.filter((x) => v(plano(x.join(' ') + ' condicao'))).sort(ord((x) => x[0])), a = ACOES.filter((x) => v(plano([x.n, x.h, x.r, x.k || '', CUSTO[x.c]].join(' ')))).sort(ord((x) => x.n)), r = RIT.filter((x) => v(x.acha)).sort(ord((x) => x.n)), p = PERICIAS.filter((x) => v(plano(x[0] + ' ' + x[5] + ' pericia'))), b = CONSULTA.filter((x) => v(plano([x.t, x.k, x.h].join(' ')))), s = [...LUTA, ...ATAQUE, ...RITO].filter((x) => v(plano(x.t + ' ' + x.h)));
  const parte = (t, n, h) => (n ? [t, `<section><h2>${t} <small>${n}</small></h2>${h()}</section>`] : null);
  const l = [parte('Condições', c.length, () => `<dl class="conds">${c.map(cond).join('')}</dl>`), parte('Ações', a.length, () => `<div class="acoes">${a.map((x) => acao({ ...x, n: `${x.n} <small>${CUSTO[x.c].toLowerCase()}</small>` })).join('')}</div>`), parte('Rituais', r.length, () => r.map(ritual).join('')), parte('Regras', b.length, () => b.map((x) => bloco(x, b.length === 1)).join('')), parte('Passo a passo', s.length, () => `<div class="soltos">${s.map((x) => `<article><h3>${x.t}${pag(x.p)}</h3>${x.h}</article>`).join('')}</div>`), parte('Perícias', p.length, () => tabPer(p))].filter(Boolean);
  // primeiro o grupo que tem algo com esse nome
  const peso = { Condições: c[0] && nome(c[0][0]), Ações: a[0] && nome(a[0].n), Rituais: r[0] && nome(r[0].n), Perícias: p[0] && nome(p[0][0]) };
  l.sort((x, y) => !!peso[y[0]] - !!peso[x[0]]);
  return l.length ? l.map((x) => x[1]).join('') : `<div class="nada"><p>Nada com “${q.replace(/[<>&]/g, '')}”.</p><button type="button" id="limpa">Limpar a busca</button></div>`;
}

// ---------- tela ----------
function numeros() { const c = $('contas'); if (!c) return; c.innerHTML = `Você gasta até <b>${limite()} PE</b> por turno. O alvo resiste com <b>DT ${dt()}</b>.`; $('l-rit').innerHTML = filtrados().map(ritual).join('') || '<p class="abre">Nenhum ritual com esses filtros.</p>'; }
function pinta(topo = true) {
  const q = campo.value.trim(); document.body.classList.toggle('buscando', !!q);
  for (const b of $('abas').children) { const on = !q && b.dataset.aba === G.aba; b.setAttribute('aria-selected', on); b.tabIndex = b.dataset.aba === G.aba ? 0 : -1; }
  corpo.setAttribute('aria-labelledby', 'aba-' + G.aba); corpo.innerHTML = q ? resultados(q) : TELA[G.aba](); numeros(); if (topo) corpo.scrollTop = 0;
}
const vai = (aba) => { if (TELA[aba]) G.aba = aba; campo.value = ''; guarda(); pinta(); };

$('abas').onclick = (e) => { const b = e.target.closest('[data-aba]'); if (b) vai(b.dataset.aba); };
$('abas').onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; const l = [...$('abas').children], n = l[(l.findIndex((x) => x.dataset.aba === G.aba) + d + l.length) % l.length]; vai(n.dataset.aba); n.focus(); };
campo.oninput = () => pinta();
corpo.onclick = (e) => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, marca = () => { for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); guarda(); };
  if (b.hash) { e.preventDefault(); document.querySelector(b.hash)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
  else if (d.c) { campo.value = d.c; pinta(); } else if (d.ir) vai(d.ir); else if (b.id === 'limpa') { campo.value = ''; pinta(); campo.focus(); }
  else if ('custo' in d) { G.custo = d.custo; marca(); $('l-acoes').innerHTML = listaAcoes(); }
  else if ('elemento' in d) { G.el = d.elemento; marca(); numeros(); } else if ('círculo' in d) { G.circ = +d['círculo']; marca(); numeros(); }
};
corpo.onchange = (e) => { if (e.target.id === 'nex' || e.target.id === 'pre') { G[e.target.id] = +e.target.value; guarda(); numeros(); } };
corpo.onsubmit = (e) => e.preventDefault();

// ---------- dentro do site ----------
if (P) { $('fechar').hidden = false; $('fechar').onclick = P.fechar; }
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (campo.value) { campo.value = ''; pinta(); } else if (P) P.fechar(); }
  else if (e.key === '/' && e.target !== campo) { e.preventDefault(); campo.focus(); campo.select(); }
});
// a tecla de falar na sessão continua valendo com o guia aberto
for (const t of ['keydown', 'keyup']) addEventListener(t, (e) => { if (P && e.key.toLowerCase() === 'v' && !e.ctrlKey && !e.repeat && (t === 'keyup' || !e.target.matches?.('input,select'))) P.tecla(t); });

const h = location.hash.slice(1); if (TELA[h]) G.aba = h; else if (!TELA[G.aba]) G.aba = 'combate';
pinta(); if (P) P.pronto();
