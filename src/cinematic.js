// Cinematic: o mestre solta a abertura ou o fim de episódio e a cena toca junta na tela de todo mundo da call.
// O palco, o som e o painel ficam na pasta cinematic/ e só são carregados quando alguém usa.
import { Voz } from './voz.js';
import { Rede } from './rede.js';

const palco = () => import('../cinematic/palco.js'), som = () => import('../cinematic/som.js');
let vez = 0, doMestre = 0;
const opcoes = (extra) => ({
  saida: () => Voz.saidaSom,
  vivo: () => Voz.on,
  antes: () => { Voz.baixarVozes(true); if (window.QSMP_TRILHA) window.QSMP_TRILHA.cinema(true); },
  depois: () => { Voz.baixarVozes(false); if (window.QSMP_TRILHA) window.QSMP_TRILHA.cinema(false); },
  ...extra,
});

export const Cine = {
  // ---------- mestre ----------
  async painel(el, codigo, fechar) {
    const minha = ++vez;
    if (!el) { if (Cine.desmontar) Cine.desmontar(); Cine.desmontar = null; return; }
    try {
      const { montar } = await import('../cinematic/painel.js');
      if (minha !== vez || !el.isConnected) return;
      const c = Rede.campanha(codigo) || {};
      Cine.desmontar = montar(el, { codigo, dono: Rede.eu(), nome: c.nome || '', sessao: (c.sessoes || 0) + 1, aoVivo: c.aoVivo || null, Voz, fechar, soltar: Cine.soltar, verAntes: Cine.verAntes });
    } catch (e) { console.error(e); el.textContent = 'O Cinematic não abriu. Confira a internet e tente de novo.'; }
  },
  async soltar(d) {
    if (!Voz.souMestre) return;
    const p = await palco(); await p.preparar(d); if (!Voz.souMestre) return;
    const n = Date.now(); Voz.mandarCine({ t: 'toca', n, d });
    await p.tocar(d, opcoes({ rotulo: 'Pular para todos', pular: () => { Voz.mandarCine({ t: 'pula', n }); p.parar(); } }));
  },
  async verAntes(d) { const p = await palco(); await p.tocar(d, opcoes({ vivo: () => true, rotulo: 'Fechar', pular: () => p.parar() })); },
  // a cena com o que o mestre já preparou nesta campanha, sem abrir o painel e só na tela dele
  async mostrar(codigo, cena) { const { lidos } = await import('../cinematic/painel.js'), c = Rede.campanha(codigo) || {}, { d } = lidos({ codigo, dono: Rede.eu(), nome: c.nome || '', sessao: (c.sessoes || 0) + 1, aoVivo: c.aoVivo || null }); await Cine.verAntes((await palco()).limpar({ ...d, cena })); },
  prontos: null, // o painel ouve aqui quem já carregou

  // ---------- jogador ----------
  async receber(d, peerId) {
    const chegou = performance.now();
    if (d.t === 'pula') { if (d.n === doMestre) { doMestre = 0; (await palco()).parar(); } return; }
    const p = await palco(), c = p.limpar(d.d); if (!c) return;
    if (d.t === 'prep') {
      await p.preparar(c); const s = await som();
      if (c.musica !== 'minha' || s.temMinha(c.minhaId)) Voz.mandarCine({ t: 'ok', k: String(d.k).slice(0, 40) }, peerId);
    } else if (d.t === 'toca' && typeof d.n === 'number') { doMestre = d.n; await p.tocar(c, opcoes({ vivo: () => Voz.on && doMestre === d.n }), chegou); }
  },
  async musica(pcm, peerId) { const b = pcm instanceof ArrayBuffer ? pcm : ArrayBuffer.isView(pcm) ? pcm.buffer.slice(pcm.byteOffset, pcm.byteOffset + pcm.byteLength) : null, id = b && (await som()).guardarMinha(b); if (id) Voz.mandarCine({ t: 'ok', k: 'minha-' + id }, peerId); },
  async acabou() { doMestre = 0; if (document.getElementById('qsmp-cinematic')) (await palco()).parar(.4); },
};
Voz.ligarCine({ receber: (d, p) => Cine.receber(d, p).catch((e) => console.error(e)), musica: (b, p) => Cine.musica(b, p).catch((e) => console.error(e)), resposta: (d, p) => { if (d.t === 'ok' && Cine.prontos) Cine.prontos(p, String(d.k)); }, acabou: () => Cine.acabou().catch(() => {}) });
window.QSMP_CINE = Cine;
