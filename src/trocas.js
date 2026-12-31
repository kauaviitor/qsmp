// Um item que muda de mão entre dois personagens da campanha. A mesa pede e o PC do mestre faz: tira de um inventário e põe no outro.
// A chave de um item é o lugar dele na lista mais o nome: se a lista mudou no meio do caminho, vale o primeiro com o mesmo nome.
const EFE = () => window.QSMP_EFEITOS, norm = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim(), inv = (f) => (f && Array.isArray(f.inventario) ? f.inventario : []);
const acha = (f, k) => { const m = /^(\d{1,4})\|(.+)$/.exec(String(k || '')), l = inv(f); if (!m) return -1; return l[+m[1]] && norm(l[+m[1]].nome) === m[2] ? +m[1] : l.findIndex((x) => x && norm(x.nome) === m[2]); };
export const lista = (f) => inv(f).map((x, i) => x && x.nome && { k: i + '|' + norm(x.nome), nome: String(x.nome).slice(0, 80), esp: +x.esp || 0, cat: String(x.cat || '0'), uso: x.usa !== false }).filter(Boolean);
// { de, para, item }: o que muda em cada ficha, ou null se o item não está mais lá
export function passa(de, para, k) {
  const i = acha(de, k); if (i < 0 || !para) return null; const it = inv(de)[i], resto = inv(de).filter((x, j) => j !== i), n = norm(it.nome), L = EFE() && EFE().LUME, a = { inventario: resto };
  if (/^lampiao/.test(norm(it.base || it.nome)) && !resto.some((x) => x && /^lampiao/.test(norm(x.base || x.nome)))) a.ativos = (de.ativos || []).filter((x) => x && x.n !== L); // aceso, ele apaga ao mudar de mão
  if ((de.ataques || []).some((x) => x && norm(x.nome) === n) && !resto.some((x) => x && norm(x.nome) === n)) a.ataques = de.ataques.filter((x) => !x || norm(x.nome) !== n); // a arma foi embora: o ataque com ela também
  const cl = EFE() ? EFE().classeItem(it) : [], novo = { ...it }; if (cl.some((c) => ['leve', 'pesada', 'escudo', 'acess'].includes(c))) novo.usa = false; else delete novo.usa; // proteção chega na mochila, não vestida
  return { de: a, para: { inventario: inv(para).concat([novo]) }, item: String(it.nome) };
}
export function troca(app, codigo, a, b, k) { // a entrega para b
  if (a === b) return ''; const r = passa(app.fichaNaMesa(codigo, a), app.fichaNaMesa(codigo, b), k); if (!r) return ''; app.mudaDaMesa(codigo, a, () => r.de); app.mudaDaMesa(codigo, b, () => r.para); return r.item;
}
