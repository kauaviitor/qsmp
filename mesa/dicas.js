// A ajuda da vez: com que chance cada ataque acerta e o que vale a pena fazer agora. Só contas, feitas no PC do mestre, que conhece a Defesa de todos.
// O jogador recebe a chance em palavras, ou em número se o mestre deixar, e nunca a Defesa nem a vida da criatura.
import * as R from './regras.js';
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
// chance de o teste chegar em alvo. t: { n, modo, bonus }. O 20 natural sempre acerta, então nunca é zero
export const chance = (t, alvo) => { const um = lim((21 - (alvo - t.bonus)) / 20, .05, 1); return t.modo === 'maior' ? 1 - (1 - um) ** t.n : um ** t.n; };
export const danoMedio = (at) => { const m = (g, b) => g.reduce((s, [n, l]) => s + n * (l + 1) / 2, b); return m(at.g, at.b) + (at.ex || []).reduce((s, [d]) => { const q = /^(\d*)d(\d+)$/.exec(d); return s + (q ? (+q[1] || 1) * (+q[2] + 1) / 2 : 0); }, 0); };
export const DICA = { faixa: 'Em palavras', numero: 'Com a porcentagem', nada: 'Sem ajuda' };
const FAIXAS = [[.75, 'chance alta'], [.5, 'boa chance'], [.3, 'arriscado'], [0, 'chance baixa']];
export const diz = (v, jeito) => (jeito === 'numero' ? `${Math.round(v * 100)}% de acertar` : FAIXAS.find(([m]) => v >= m)[1]);
export const nivel = (v) => FAIXAS.findIndex(([m]) => v >= m); // 0 é o melhor
// um ataque contra um alvo, antes da reação dele
export function golpe(p, a, at, v) { const t = R.teste(p, at.per, v.mais || 0, at), c = chance(t, R.defesa(a, at.per === 'Luta')), bruto = Math.max(1, danoMedio(at)), leva = Math.max(0, R.reduz(a, bruto, at.tipo, 0, at.fura || 0).n) * (a.meia ? .5 : 1); return { c, bruto, vale: c * Math.min(leva, a.pv) * (leva >= a.pv ? 1.5 : 1) }; }
// o que chega do mestre, conferido
export const dicasBoas = (d) => (d && typeof d === 'object' ? { l: (Array.isArray(d.l) ? d.l : []).slice(0, 4).map((q) => ({ k: ['atk', 'socorre', 'faz', 'afasta'].includes(q?.k) ? q.k : 'afasta', x: String(q?.x ?? '').slice(0, 40), n: String(q?.n || '').slice(0, 90), s: String(q?.s || '').slice(0, 120), perto: !!q?.perto })), g: Object.fromEntries(Object.entries(d.g || {}).slice(0, 40).map(([id, m]) => [id, Object.fromEntries(Object.entries(m || {}).slice(0, 20).map(([i, q]) => [i, [String(q?.[0] || '').slice(0, 30), lim(+q?.[1] || 0, 0, 3)]]))])) } : undefined);
