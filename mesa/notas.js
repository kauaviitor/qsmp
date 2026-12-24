// Notas do grupo: todos leem as mesmas, cada um mexe nas suas e o mestre em todas. Ficam em est.quadro.itens, no PC do mestre, junto das que foram escritas no antigo quadro de pistas.
import * as N from './rede.js';
const MAX = 90, TXT = 400, $ = (i) => document.getElementById(i), limpo = (s) => String(s ?? '').slice(0, TXT); let X, certeza = '', tCerteza = 0, rascunho = '';
const pasta = () => X.est().quadro ||= { itens: [], fios: [], guard: [] }, minha = (id, q = X.EU) => q === 'mestre' || id.startsWith('n' + q.slice(0, 14)); // o começo do id diz quem escreveu
export const lista = () => X.mestre() ? pasta().itens.filter((i) => i.tipo === 'nota' && i.txt?.trim()).map(({ id, por, cor, txt }) => ({ id, por, cor, txt })) : X.est().notas || [];
export const vista = () => ({ notas: lista() });

// ---------- as mudanças: o mestre confere antes de guardar, e no jogador o que ele acabou de fazer vale mais que uma notícia atrasada
function guarda(id, txt, q) {
  const I = pasta().itens, n = I.find((i) => i.id === id && i.tipo === 'nota'); if (!N.idBom(id) || !minha(id, q)) return; txt = limpo(txt); if (!txt.trim()) return;
  if (n) n.txt = txt; else { if (lista().length >= MAX) return; const t = q !== 'mestre' && X.est().tokens.find((k) => k.dono === q); I.push({ id, tipo: 'nota', por: t ? t.nome : 'Mestre', cor: N.corBoa(t && t.cor), txt, x: 800, y: 200, g: 0 }); } X.salva(); }
function apaga(id, q) { const Q = pasta(); if (!N.idBom(id) || !minha(id, q)) return; Q.itens = Q.itens.filter((i) => i.id !== id); Q.fios = (Q.fios || []).filter((f) => f.a !== id && f.b !== id); X.salva(); }
export const doJogador = { nota: (d, q) => { guarda(d.id, d.txt, q); pinta(); }, notaX: (d, q) => { apaga(d.id, q); pinta(); } };
const recentes = new Map(); let ultimo = [], tConf = 0;
function funde() { const l = ultimo.map((n) => ({ ...n })); for (const [id, r] of recentes) { if (r.ate < Date.now()) { recentes.delete(id); continue; } const i = l.findIndex((n) => n.id === id); if (r.txt === null) { if (i >= 0) l.splice(i, 1); } else if (i >= 0) l[i].txt = r.txt; else l.push(r.n); } X.est().notas = l; }
export function antes(p) { if (!('notas' in p)) return; ultimo = (Array.isArray(p.notas) ? p.notas : []).filter((n) => n && N.idBom(n.id)).slice(0, MAX).map((n) => ({ id: n.id, por: N.limpaNome(n.por), cor: N.corBoa(n.cor), txt: limpo(n.txt) })); funde(); p.notas = X.est().notas; }
function faz(id, txt) { // txt null apaga
  if (X.mestre()) { if (txt === null) apaga(id, 'mestre'); else guarda(id, txt, 'mestre'); return; }
  const t = X.meu(), v = lista().find((n) => n.id === id); recentes.set(id, { txt, ate: Date.now() + 2500, n: { id, por: v?.por || t?.nome || '', cor: v?.cor || N.corBoa(t?.cor), txt } }); funde(); N.pede(txt === null ? { t: 'notaX', id } : { t: 'nota', id, txt }); clearTimeout(tConf); tConf = setTimeout(() => { funde(); pinta(); }, 2600); }

// ---------- o painel
const cabe = (t) => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; };
export function pinta() {
  const c = $('notas'); if (!X || c.hidden) return; const T = X.texto, l = lista();
  if (!c.firstChild) { c.innerHTML = `<h3>Notas do grupo</h3><div id="n-lista"></div><form><textarea id="n-nova" rows="2" maxlength="${TXT}" placeholder="Escreva uma nota" aria-label="Nova nota"></textarea><button class="cheio">Guardar</button></form>`; $('n-nova').value = rascunho; }
  const L = $('n-lista'), tem = new Map([...L.children].map((e) => [e.dataset.id, e])); for (const [id, e] of tem) if (!l.some((n) => n.id === id)) e.remove();
  for (const n of l) { let e = tem.get(n.id); if (!e) { e = document.createElement('div'); e.className = 'nota'; e.dataset.id = n.id; const pode = minha(n.id); e.innerHTML = `<small></small>${pode ? `<button type="button" class="so" data-nx aria-label="Apagar a nota">${X.svg('x')}</button>` : ''}<textarea rows="1" maxlength="${TXT}" aria-label="Nota de ${T(n.por)}"${pode ? '' : ' readonly'}></textarea>`; L.append(e); } e.style.setProperty('--c', n.cor); e.firstChild.textContent = n.por; const t = e.querySelector('textarea'); if (t !== document.activeElement && t.value !== n.txt) t.value = n.txt; cabe(t); }
  L.dataset.vazia = l.length ? '' : 'Nenhuma nota ainda.'; }
export function liga(ctx) {
  X = ctx; const c = $('notas'); let espera = 0; const manda = (t) => { clearTimeout(espera); espera = 0; const id = t.closest('.nota')?.dataset.id, n = id && lista().find((q) => q.id === id); if (n && t.value.trim() && t.value !== n.txt) faz(id, t.value); };
  c.addEventListener('input', (e) => { const t = e.target; if (t.id === 'n-nova') { rascunho = t.value; return; } cabe(t); clearTimeout(espera); espera = setTimeout(() => manda(t), 350); });
  c.addEventListener('focusout', (e) => { const t = e.target; if (!t.closest('.nota') || t.tagName !== 'TEXTAREA' || t.readOnly) return; manda(t); if (!t.value.trim()) setTimeout(pinta); }); // nota esvaziada volta ao que era; para apagar existe o x
  c.addEventListener('submit', (e) => { e.preventDefault(); const t = $('n-nova'), v = t.value.trim(); if (!v) return t.focus(); if (lista().length >= MAX) return X.avisa('Já são muitas notas. Apague alguma primeiro.'); faz('n' + X.EU.slice(0, 14) + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), v); t.value = rascunho = ''; X.S.folha(); pinta(); $('n-lista').lastElementChild?.scrollIntoView({ block: 'nearest' }); });
  c.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); e.target.blur?.(); X.fecha(); } else if (e.key === 'Enter' && e.target.id === 'n-nova' && !e.shiftKey && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } });
  c.addEventListener('click', (e) => { const b = e.target.closest('[data-nx]'); if (!b) return; const id = b.closest('.nota').dataset.id; if (certeza !== id) { certeza = id; b.classList.add('certo'); b.textContent = 'Apagar'; b.setAttribute('aria-label', 'Clique de novo para apagar'); clearTimeout(tCerteza); tCerteza = setTimeout(() => { certeza = ''; b.classList.remove('certo'); b.innerHTML = X.svg('x'); b.setAttribute('aria-label', 'Apagar a nota'); }, 4000); return; } clearTimeout(tCerteza); certeza = ''; clearTimeout(espera); faz(id, null); X.S.folha(); pinta(); });
}
