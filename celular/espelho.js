// O celular de um jogador visto pelo mestre: o mesmo aparelho, dentro de um quadro, só para olhar. Acompanha a tela do jogador enquanto estiver ao vivo.
import * as D from './dados.js'; import { S } from './dados.js'; import { h } from './base.js';
const telaDe = (k) => (D.online(k) ? S.telas[k] || null : null);
export function fazendo(k) {
  const a = S.d.ag[k], t = telaDe(k); if (!D.online(k)) return 'Fora do site'; if (a.bat <= 0) return 'Sem bateria'; if (!t || !t.ab) return 'Celular guardado'; if (S.lig && S.lig.ag === k) return S.lig.st === 'fala' ? 'Em ligação com ' + D.nomeTh(S.lig.th) : 'Celular tocando'; if (!t.aceso) return 'Tela apagada'; if (t.preso) return 'Na tela de bloqueio';
  if (t.app === 'zap') { if (t.th && D.agsDe(t.th).includes(k) && (t.th === D.GRUPO || S.d.p[D.partes(t.th)[0]])) return (D.digita(t.th).includes(k) ? 'Escrevendo para ' : 'Na conversa com ') + D.nomeTh(t.th); return { conversas: 'Na lista de conversas', status: 'Vendo os status', ligacoes: 'Vendo as ligações' }[t.aba]; }
  return { fotos: 'Olhando as fotos', ajustes: 'Nos ajustes do celular', yt: t.p ? 'Assistindo a um vídeo no YouTube' : 'No YouTube', tt: 'No TikTok', ig: 'No Instagram', tw: t.p ? 'Lendo uma conversa no Twitter' : 'No Twitter' }[t.app] || 'Na tela de início';
}
export function espelho(k, mexe) {
  let vivo = true, c = null; const q = h('iframe', { title: 'Celular de ' + D.quem(k).nome, src: 'index.html#ver=' + encodeURIComponent(k), tabIndex: mexe ? 0 : -1 }), E = { el: h('div.esp' + (mexe ? '.mexe' : ''), null, q), aoVivo: () => vivo, vivo(v) { vivo = v; if (v) segue(); E.mudou && E.mudou(); } };
  const segue = () => { if (c && vivo && D.agsDe) c.segue(telaDe(k) || { ab: true, aceso: true, preso: true }); };
  // a página avisa quando terminou de montar; se o quadro mudar de lugar, ela monta de novo
  q.addEventListener('pronto', () => { c = q.contentWindow.espelho; segue(); if (mexe) q.contentDocument.addEventListener('pointerdown', () => { if (vivo) E.vivo(false); }, true); });
  q.addEventListener('esc', () => q.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  const larga = D.escuta((e) => { if (E.usado && !q.isConnected && !document.contains(E.el)) { if (mexe) larga(); return; } if (q.isConnected) E.usado = true; if (e.t === 'tela' && e.ag === k) segue(); }); return E;
}
