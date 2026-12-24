// Personagem num arquivo só: baixa a ficha inteira (foto, recorte e tudo que estiver guardado no personagem) e
// traz de volta em qualquer conta ou PC. O arquivo leva todos os campos do personagem, inclusive os que ainda
// não existiam quando este código foi escrito. O que não pertence ao personagem (e-mail, campanhas) fica de fora.
import { el, janela, texto, botao, linha } from './janela.js';

const VERSAO = 1, MAXIMO = 5 * 1024 * 1024;
const IMAGEM = /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const objeto = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const tipo = (v) => (Array.isArray(v) ? 'lista' : v === null ? 'nada' : typeof v);

function criar(ch) {
  return new Blob([JSON.stringify({ qsmp: 'personagem', v: VERSAO, em: Date.now(), personagem: ch })], { type: 'application/json' });
}
// nome do arquivo sem o que o Windows recusa
const nomeArq = (nome) => (String(nome || '').replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/\.+$/, '').slice(0, 60) || 'personagem') + '.ficha';
function baixar(ch) {
  const u = URL.createObjectURL(criar(ch)), a = el('a', { href: u, download: nomeArq(ch.nome) });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  return a.download;
}

// a ficha pode ter campos novos; os que o site já conhece precisam ter o formato certo, senão a tela quebra
function arrumarFicha(f, OP) {
  const nova = OP.novaFicha(), o = Object.assign({}, f);
  for (const k of Object.keys(nova)) if (tipo(o[k]) !== tipo(nova[k])) o[k] = nova[k];
  o.attrs = Object.assign({}, o.attrs);
  for (const k of Object.keys(nova.attrs)) if (!Number.isFinite(o.attrs[k])) o.attrs[k] = nova.attrs[k];
  if (o.classe && !Object.prototype.hasOwnProperty.call(OP.classes, o.classe)) o.classe = '';
  return o;
}
async function ler(arquivo, OP) {
  const nao = { erro: 'Esse arquivo não é uma ficha do QSMP, ou está incompleto.' };
  if (arquivo.size > MAXIMO) return { erro: 'Esse arquivo é grande demais para ser uma ficha.' };
  const ini = new Uint8Array(await arquivo.slice(0, 2).arrayBuffer());
  if (ini[0] === 0x1f && ini[1] === 0x8b) return { erro: 'Esse arquivo parece um backup da conta inteira. Para usar um backup, abra o seu perfil e clique em Backup.' };
  let d; try { d = JSON.parse(await arquivo.text()); } catch (e) { return nao; }
  if (!objeto(d) || d.qsmp !== 'personagem' || !objeto(d.personagem)) return nao;
  if (d.v > VERSAO) return { erro: 'Essa ficha é de uma versão mais nova do site. Recarregue a página e tente de novo.' };
  const p = Object.assign({}, d.personagem);
  p.nome = (typeof p.nome === 'string' ? p.nome.trim() : '').slice(0, 120) || 'Sem nome';
  p.sistema = typeof p.sistema === 'string' ? p.sistema : '';
  // a foto só entra se estiver dentro do arquivo: um endereço de fora seria aberto por todos da mesa
  for (const k of ['foto', 'recorte']) p[k] = typeof p[k] === 'string' && IMAGEM.test(p[k]) ? p[k] : '';
  if (!Number.isFinite(p.criado)) p.criado = Date.now();
  if (!Number.isSafeInteger(p.id) || p.id <= 0) p.id = null;
  if (objeto(p.ficha)) p.ficha = arrumarFicha(p.ficha, OP); else delete p.ficha;
  return { personagem: p, em: Number.isFinite(d.em) ? d.em : 0 };
}

// modo 'trocar': fica no lugar do que tem o mesmo id. Senão entra como mais um personagem
function guardar(app, p, modo) {
  const chars = app.state.chars, tem = p.id != null && chars.some((c) => c.id === p.id);
  let id = p.id;
  if (id == null || (tem && modo !== 'trocar')) { id = Date.now(); while (chars.some((c) => c.id === id)) id++; }
  const novo = Object.assign({}, p, { id }), lista = tem && modo === 'trocar' ? chars.map((c) => (c.id === id ? novo : c)) : chars.concat([novo]);
  if (!app.save('qsmp.personagens.' + app.state.email, lista)) return false;
  app.setState({ chars: lista, focusId: null, charError: '' });
  return true;
}

const dia = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function resumo(p, OP) {
  const f = p.ficha; if (!f) return 'Sem ficha ainda';
  return [f.classe && OP.classes[f.classe].label, (objeto(f.origemEd) && typeof f.origemEd.nome === 'string' && f.origemEd.nome) || f.origem, 'NEX ' + f.nex + '%'].filter(Boolean).join(' · ');
}
function abrirImportar(app, OP) {
  const estado = texto('Escolha um arquivo .ficha, baixado pelo botão “exportar” de um personagem.'); estado.setAttribute('role', 'status');
  // sem filtro de tipo: no celular, o filtro esconderia os arquivos .ficha
  const arq = el('input', { type: 'file', 'aria-label': 'Arquivo da ficha', style: 'display:none', onchange: () => { const f = arq.files[0]; arq.value = ''; if (f) escolheu(f); } });
  const lugar = el('div'), fechar = () => j.fechar();
  const inicio = () => linha(botao('Cancelar', fechar), botao('Escolher arquivo', () => arq.click(), true));
  let botoes = inicio(); const trocar = (n) => { botoes.replaceWith(n); botoes = n; };
  async function escolheu(f) {
    lugar.replaceChildren(); trocar(inicio()); estado.textContent = 'Lendo o arquivo…';
    let r; try { r = await ler(f, OP); } catch (e) { console.error(e); r = { erro: 'Não deu para ler esse arquivo. Tente de novo.' }; }
    if (r.erro) { estado.textContent = r.erro; return; }
    const p = r.personagem, aqui = app.state.chars.find((c) => c.id === p.id);
    lugar.replaceChildren(el('div', { style: 'display:flex;align-items:center;gap:14px;padding:12px;border:1px solid #2A2A2A;border-radius:12px;font-family:Inter,system-ui,sans-serif' },
      p.foto && el('img', { src: p.foto, alt: '', style: 'width:56px;height:56px;flex:none;object-fit:cover;border-radius:8px' }),
      el('div', { style: 'min-width:0' }, el('div', { style: 'font-size:16px;font-weight:600;color:#EDEDED;overflow-wrap:anywhere' }, p.nome), el('div', { style: 'margin-top:3px;font-size:13px;color:#A1A1A1' }, resumo(p, OP)), r.em && el('div', { style: 'margin-top:3px;font-size:12px;color:#8F8F8F' }, 'Arquivo de ' + dia(r.em)))));
    const por = (modo) => () => {
      if (guardar(app, p, modo)) fechar();
      else estado.textContent = 'Não coube no espaço do site neste navegador. Nada foi mudado.';
    };
    if (aqui) {
      estado.textContent = 'Você já tem esse personagem' + (aqui.nome !== p.nome ? ', com o nome ' + aqui.nome : '') + '. Substituir troca a ficha atual pela do arquivo, e o que mudou depois dele se perde.';
      trocar(linha(botao('Cancelar', fechar), botao('Substituir', por('trocar')), botao('Adicionar como outro', por('novo'), true)));
    } else {
      estado.textContent = 'Este personagem vai entrar no seu baralho.';
      trocar(linha(botao('Cancelar', fechar), botao('Adicionar', por('novo'), true)));
    }
  }
  const j = janela('importar ficha', [estado, lugar, arq, botoes], fechar);
}
export const Personagem = { baixar, criar, ler, guardar, importar: abrirImportar };
window.QSMP_PERSONAGEM = Personagem;
