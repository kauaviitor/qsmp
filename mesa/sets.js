// Sets do token: até três conjuntos de imagens (em pé, sentado e deitado) no mesmo personagem, trocados a qualquer momento, também no meio da luta.
// O conjunto em uso fica nos campos de sempre do token (idb, figura, alt, redondo, poses). Os outros ficam em t.sets, e t.set diz qual está em uso.
export const TOTAL = 3;
export const arte = (t) => ({ idb: t.idb, figura: t.figura, alt: t.alt, redondo: !!t.redondo, poses: t.poses });
export const emUso = (t) => t.set || 0;
export const todos = (t) => Array.from({ length: TOTAL }, (_, i) => i === emUso(t) ? arte(t) : t.sets?.[i] || null);
export const quantos = (t) => todos(t).filter(Boolean).length;
const poe = (t, l, i) => { Object.assign(t, arte(l[i]), { set: i || undefined, sets: l.some((s, k) => s && k !== i) ? l.map((s, k) => k === i ? null : s) : undefined }); return true; };
// põe o set i (0, 1 ou 2) no token. A posição (sentado, deitado) não muda: cada set tem a própria imagem dela. Devolve se trocou
export function usa(t, i) { const l = todos(t); return i !== emUso(t) && !!l[i] && poe(t, l, i); }
// troca os três de uma vez
export const guarda = (t, l, i) => !!l[i] && poe(t, l, i);
export const imagens = (t) => todos(t).filter(Boolean).flatMap((s) => [s.idb, ...Object.values(s.poses || {}).map((p) => p.idb)]).filter(Boolean);
export const chave = (o) => o ? [o.idb, o.idb ? '' : o.figura, ...['senta', 'deita'].map((k) => o.poses?.[k]?.idb)].join() : '';
