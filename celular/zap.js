// O Zap: lista de conversas, conversa aberta e ajustes do aparelho. A Ordem é uma conversa daqui, sempre no topo.
import * as D from './dados.js'; import { S } from './dados.js';
import { h, ic, lista, avatar, calmo, decifra } from './base.js';
import { balao, assina, balaoDigita, abreMidia, gravaVoz, recebeFotos } from './conversa.js'; import { toca } from './som.js';

const cresce = (t) => { t.style.height = 'auto'; t.style.height = Math.min(110, t.scrollHeight) + 'px'; };
const escreve = (rot, envia, aoDigitar) => { const t = h('textarea', { rows: 1, placeholder: rot, 'aria-label': rot, maxLength: 1500, oninput: () => { cresce(t); aoDigitar && aoDigitar(!!t.value.trim()); }, onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); vai(); } } }), vai = () => { const v = t.value.trim(); if (!v) return; t.value = ''; cresce(t); envia(v); }; return { t, vai }; };
// fotos que já passaram pelas conversas deste celular
const galeria = (ag) => { const v = []; for (const [k, l] of Object.entries(S.d.th)) if (D.agsDe(k).includes(ag)) for (const m of l) if (m.tipo === 'img' && !(m.sumiu && m.sumiu[ag]) && !m.some && D.tem(m.midia)) v.push([m.em, m.midia]); return [...new Set(v.sort((a, b) => b[0] - a[0]).map((x) => x[1]))].slice(0, 60); };
function folha(pai, titulo, ...f) { // sobe de baixo
  const p = h('div.folha', { role: 'dialog', 'aria-label': titulo }, h('header', null, h('b', null, titulo), h('button', { 'aria-label': 'Fechar', onclick: () => sai() }, ic('fecha', 22))), ...f), v = h('div.veu', { onclick: (e) => { if (e.target === v) sai(); } }, p), sai = () => { v.classList.add('sai'); setTimeout(() => v.remove(), 240); v.remove2 && v.remove2(); }; pai.append(v); v.sai = sai; return v;
}
function escolheFoto(pai, ag, depois) {
  const arq = h('input', { type: 'file', accept: 'image/*,video/*', hidden: true, onchange: async () => { const f = arq.files[0]; if (!f) return; er.textContent = 'Preparando…'; try { const m = await D.subir(f); v.sai(); depois(m); } catch (e) { er.textContent = e.message; } } }), er = h('p.erro', { role: 'alert' });
  const v = folha(pai, 'Mandar foto ou vídeo', h('div.grade3', null, h('button.nova', { onclick: () => arq.click() }, ic('mais', 28), 'Do seu PC'), galeria(ag).map((m) => h('button', { 'aria-label': 'Usar esta de novo', onclick: () => { v.sai(); depois(m); } }, D.tipoDe(m) === 'video' ? h('video', { src: D.capaDe(m), muted: true, preload: 'metadata' }) : h('img', { src: D.capaDe(m), alt: '' })))), er, arq);
}

export function zap(cel, arg) {
  const ag = S.eu, l = h('div.rola'), linha = h('p.semlinha', { role: 'status' }), el = h('div.app.zap', null, h('header.tt', null, h('h2', null, 'Zap'), h('button.v', { 'aria-label': 'Ajustes do aparelho', title: 'Ajustes do aparelho', onclick: () => mexe() }, ic('ajustes', 23))), linha, l); let c = null, aj = null; const sumindo = new Set();
  const conversas = () => { const x = D.doZap(ag), o = 'ordem|' + ag; return x.includes(o) ? [o, ...x.filter((k) => k !== o)] : x; };
  const entra = (v) => { if (!calmo()) v.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.2,.9,.25,1)' }); }, sai = (v) => { v.style.pointerEvents = 'none'; if (calmo()) v.remove(); else v.animate([{ transform: 'none' }, { transform: 'translateX(100%)' }], { duration: 240, easing: 'ease-in' }).onfinish = () => v.remove(); };
  function mexe() { aj = ajustes(ag, () => { const x = aj; aj = null; if (x) sai(x.el); }); el.append(aj.el); entra(aj.el); }
  const pinta = () => { const x = conversas(), fora = !D.ligado(); linha.hidden = !fora; linha.textContent = S.d.ag[ag].sinal ? 'Sem conexão. O que você mandar chega quando o mestre abrir a campanha.' : 'Sem sinal. O que você mandar chega quando o sinal voltar.'; lista(l, x.length ? x : ['nada'], (k) => k, (k) => { if (k === 'nada') return ''; const m = D.chegaram(k, ag).at(-1); return [D.nomeTh(k), D.quem(D.partes(k)[0]).foto, D.tem(D.quem(D.partes(k)[0]).foto), m && m.id, m && m.conf, m && D.quando(m.em), D.novas(k, ag), D.digita(k, ag).length, m && m.sumiu && m.sumiu[ag]].join(); }, (k) => {
    if (k === 'nada') return h('p.nada', null, 'Nenhuma conversa ainda. Quando alguém escrever para você, aparece aqui.');
    const ordem = k === 'ordem|' + ag, m = D.chegaram(k, ag).at(-1), n = D.novas(k, ag), d = D.digita(k, ag);
    return h('button.linha' + (ordem ? '.lordem' : ''), { onclick: () => abre(k) }, avatar(k === D.GRUPO ? 'grupo' : D.partes(k)[0], 52), h('span.meio', null, h('b', null, D.nomeTh(k)), h('span.res' + (d.length ? '.dg' : ''), null, d.length ? 'digitando…' : ordem && n > 0 ? 'Nova ordem para você' : m ? (m.de === ag ? 'Você: ' : k === D.GRUPO && m.tipo !== 'sis' ? D.primeiro(D.quem(m.de).nome) + ': ' : '') + (m.sumiu && m.sumiu[ag] ? 'Mensagem apagada' : m.some && m.de !== ag ? 'Mensagem que some ao ler' : D.resumo(m)) : '')), h('span.lado', null, h('small', null, m ? D.quando(m.em) : ''), n > 0 && h('i.n', null, n)));
  }); };
  function abre(k, seco) {
    if (c) c.el.remove(); const p = D.partes(k)[0], grupo = k === D.GRUPO, ordem = p === 'ordem', corpo = h('div.rola.conv', { role: 'log', 'aria-label': 'Conversa com ' + D.nomeTh(k) }), nome = h('b', null, D.nomeTh(k)), sub = h('small'), foto = h('span'), aviso = h('p.cav', { role: 'alert' }); let td = 0, primeira = true, tA = 0;
    const avisa = (t) => { aviso.textContent = t; clearTimeout(tA); tA = setTimeout(() => { aviso.textContent = ''; }, 5000); }, manda = (x) => { D.mandar(k, ag, x); toca('manda'); };
    const e = escreve('Mensagem', (t) => { delete D.rascunho[k]; manda({ txt: t }); troca(); }, (tem) => { troca(); D.rascunho[k] = e.t.value; D.digitar(k, ag, tem); clearTimeout(td); td = setTimeout(() => D.digitar(k, ag, false), 3000); });
    const mic = h('button.env', { 'aria-label': 'Gravar mensagem de voz', title: 'Gravar mensagem de voz', onclick: () => gravaVoz(baixo, manda, avisa) }, ic('mic', 22)), env = h('button.env', { 'aria-label': 'Enviar', hidden: true, onclick: e.vai }, ic('envia', 22, 1)), troca = () => { const t = !!e.t.value.trim(); env.hidden = !t; mic.hidden = t; };
    const baixo = h('div.escreve', null, h('button.v', { 'aria-label': 'Mandar foto ou vídeo', onclick: () => escolheFoto(v, ag, (m) => manda({ tipo: 'img', midia: m })) }, ic('camera', 25)), e.t, mic, env);
    const v = h('div.app.conversa' + (ordem ? '.cordem' : ''), null, h('header', null, h('button.v', { 'aria-label': 'Voltar', onclick: () => fecha() }, ic('volta', 26)), foto, h('span.meio', null, nome, sub), !grupo && !ordem && h('button.v', { 'aria-label': 'Ligar', onclick: () => { if (D.podeLigar() && D.ligado()) D.ligar(k, ag); else avisa('Dá para ligar durante a sessão, com a voz ligada e com sinal.'); } }, ic('fone', 23))), corpo, aviso, baixo);
    recebeFotos(v, manda, avisa); if (D.rascunho[k]) { e.t.value = D.rascunho[k]; troca(); }
    // a ordem que acabou de ser vista se decifra na tela
    const novo = (b, m) => { if (ordem && m.de === 'ordem' && !m.vis[ag] && S.vendo === k) { const t = b.querySelector('.t'); toca('ordem'); if (t) decifra(t, m.txt, Math.min(2600, 700 + m.txt.length * 16)); } return b; };
    const pintaC = () => {
      const perto = corpo.scrollHeight - corpo.scrollTop - corpo.clientHeight < 160, d = D.digita(k, ag), itens = D.chegaram(k, ag), a = assina(k, ag);
      foto.replaceChildren(avatar(grupo ? 'grupo' : p, 40)); if (!nome.dataset.troca) nome.textContent = D.nomeTh(k); sub.textContent = d.length ? (grupo ? D.primeiro(D.quem(d[0]).nome) + ' está digitando…' : 'digitando…') : grupo ? D.ags().map((x) => D.primeiro(D.quem(x).nome)).join(', ') : ordem ? 'canal da Ordem' : D.quem(p).era ? D.quem(p).era : D.quem(p).tipo === 'desc' ? 'fora dos seus contatos' : 'online'; sub.className = d.length ? 'dg' : '';
      lista(corpo, d.length ? [...itens, { id: 'dig' }] : itens, (m) => m.id, (m) => (m.id === 'dig' ? '' : a(m)), (m) => (m.id === 'dig' ? balaoDigita('digitando') : novo(balao(k, m, ag, (x) => abreMidia(v, x), !grupo && m.pedeConf && !m.conf ? (y) => { toca('confirma'); D.confirmar(k, y); } : null), m)));
      if (perto || primeira) corpo.scrollTop = 1e6; primeira = false;
      itens.filter((m) => m.some && m.de !== ag && !(m.sumiu && m.sumiu[ag])).forEach((m) => { if (!sumindo.has(m.id) && S.vendo === k) { sumindo.add(m.id); setTimeout(() => dissolve(k, m, corpo), Math.max(6500, (m.seg || 0) * 1000 + 4000)); const b = corpo.querySelector(`[data-k="${m.id}"]`); b && b.classList.add('vai-sumir'); } });
    };
    c = { k, el: v, pinta: pintaC, nome, foca: () => e.t.focus({ preventScroll: true }) }; el.append(v); cresce(e.t); cel.vendo(k); pintaC(); if (S.vendo === k) D.ler(k, ag); requestAnimationFrame(() => { corpo.scrollTop = 1e6; });
    if (!seco) entra(v); c.foca();
  }
  function dissolve(k, m, corpo) {
    const b = corpo.querySelector(`[data-k="${m.id}"] p.t`), fim = () => D.sumir(k, m); if (!b || calmo()) { fim(); return; }
    const t = b.textContent; b.replaceChildren(...[...t].map((x) => h('span.letra', { style: `--x:${Math.random() * 40 - 20}px;--y:${-10 - Math.random() * 40}px;--a:${Math.random() * .6}s` }, x))); setTimeout(fim, 1500);
  }
  function fecha() { if (aj) { const x = aj; aj = null; sai(x.el); return true; } if (!c) return false; const x = c; D.digitar(x.k, ag, false); c = null; cel.vendo(null); pinta(); sai(x.el); return true; }
  pinta(); if (arg && arg.th) abre(arg.th, true);
  return { el, volta: fecha, vai: (a) => a && a.th && (!c || c.k !== a.th) && abre(a.th), voltou() { if (c) { cel.vendo(c.k); c.pinta(); if (S.vendo) D.ler(c.k, ag); c.foca(); } }, ev(e) {
    if (e.t === 'ap' && aj) aj.pinta();
    if (['msg', 'dig', 'leu', 'gente', 'revelou', 'sumiu', 'apagou', 'conf', 'midia', 'tudo', 'linha', 'ap'].includes(e.t)) { pinta(); if (c && (!e.th || e.th === c.k)) c.pinta(); }
    if (e.t === 'revelou' && c && D.partes(c.k)[0] === e.p) { const n = c.nome; n.dataset.troca = 1; decifra(n, D.nomeTh(c.k), 1500, '0123456789()-').then(() => { delete n.dataset.troca; }); toca('confirma'); }
  } };
}

// ---------- ajustes ----------
const FUNDOS = { 'cor:noite': 'linear-gradient(200deg,#4a4e57,#16171a 70%)', 'cor:mata': 'linear-gradient(190deg,#2c4433,#0d1510 75%)', 'cor:mar': 'linear-gradient(170deg,#0d2a3a,#2e6a73 55%,#d9b38a)', 'cor:vinho': 'radial-gradient(120% 80% at 70% 10%,#7a2430,#2a0d14 70%)' };
export const fundoDe = (f) => FUNDOS[f] || `linear-gradient(rgba(0,0,0,.18),rgba(0,0,0,.4)),url("${D.capaDe(f)}")`;
const CAPAS = [['#1c1c1e', 'Preta'], ['#d8d5cd', 'Branca'], ['#5a1f22', 'Vinho'], ['#24384a', 'Azul'], ['#4d5a3c', 'Verde'], ['#c98a2b', 'Mostarda']];
function ajustes(ag, sai) {
  const a = () => S.d.ag[ag], cp = h('div.capas'), fd = h('div.grade3'), er = h('p.erro', { role: 'alert' }), arq = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const f = arq.files[0]; arq.value = ''; if (!f) return; er.textContent = ''; try { D.aparelho(ag, { fundo: await D.subir(f) }); } catch (e) { er.textContent = e.message; } } }), sm = h('button.chave', { role: 'switch', onclick: () => D.aparelho(ag, { som: a().som ? 0 : 1 }) }, 'Som de notificação', h('i'));
  const pinta = () => { const x = a(); sm.setAttribute('aria-checked', !!x.som); cp.replaceChildren(...CAPAS.map(([c, n]) => h('button', { 'aria-label': 'Capinha ' + n, 'aria-pressed': x.capa === c, style: `background:${c}`, onclick: () => D.aparelho(ag, { capa: c }) }))); fd.replaceChildren(h('button.nova', { onclick: () => arq.click() }, ic('mais', 28), 'Sua foto'), ...[...new Set([x.fundo, ...Object.keys(FUNDOS)])].map((f) => h('button', { 'aria-label': 'Usar este fundo', 'aria-pressed': x.fundo === f, style: `background-image:${fundoDe(f)}`, onclick: () => D.aparelho(ag, { fundo: f }) }))); };
  pinta(); return { pinta, el: h('div.app.ajustes', null, h('header', null, h('button.v', { 'aria-label': 'Voltar', onclick: sai }, ic('volta', 26)), h('h2', null, 'Ajustes')), h('div.rola', null, h('div.dono', null, avatar(ag, 62), h('div', null, h('b', null, a().nome), h('small', null, 'Este aparelho é seu até o fim da campanha'))), h('h3', null, 'Capinha'), cp, h('h3', null, 'Papel de parede'), fd, er, sm, arq)) };
}
export const ZAP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.500a8 8 0 1 1-3.8 15L4.2 20.500l1-3.800A8 8 0 0 1 12 4.500z" fill="#fff"/><path d="M13 8l-4 5h3l-.7 3.700L15.5 11.500h-3z" fill="#14a05a"/></svg>';
export const icone = (n) => { if (n && D.quem(n.de).tipo === 'ordem' && n.th !== D.GRUPO) return avatar('ordem', 38); const e = h('span.ico.i-zap'); e.innerHTML = ZAP; return e; };
