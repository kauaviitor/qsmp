// O som da cena: a música e as batidas são dois arquivos do mesmo tamanho dela, então dá para começar de qualquer ponto.
// Segue o volume geral, o "ensurdecer" e a saída de som que a pessoa escolheu na call.
const NIVEL = .72; let ac = null, geral = null, volta = null, vivos = []; const canais = {}, guarda = new Map(), minhas = new Map();
function mesa() {
  if (!ac) { ac = new AudioContext({ latencyHint: 'playback' }); const c = ac.createDynamicsCompressor(); c.threshold.value = -6; c.ratio.value = 8; c.attack.value = .002; c.connect(ac.destination); geral = ac.createGain(); geral.connect(c); volta = ac.createGain(); volta.connect(geral); for (const k of ['musica', 'efeitos']) { canais[k] = ac.createGain(); canais[k].connect(volta); } }
  if (ac.state === 'suspended') ac.resume().catch(() => {}); return ac;
}
export function carregar(nome) { if (guarda.has(nome)) return guarda.get(nome); const p = fetch(new URL(`som/${nome}.mp3`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(nome); return r.arrayBuffer(); }).then((b) => mesa().decodeAudioData(b)); guarda.set(nome, p); p.catch(() => guarda.delete(nome)); return p; }

// ---------- a música do mestre ----------
// Vai para os jogadores só o pedaço que a cena usa, em 32 kHz. Os 4 primeiros bytes são o número dela.
const HZ = 32000, SEG = 13;
export async function empacotar(arquivo) {
  const b = await mesa().decodeAudioData(arquivo), off = new OfflineAudioContext(2, HZ * SEG, HZ), n = off.createBufferSource(); n.buffer = b; n.connect(off.destination); n.start(); const r = await off.startRendering();
  const d = new DataView(new ArrayBuffer(4 + HZ * SEG * 4)), id = (Math.random() * 2 ** 32) >>> 0, [L, R] = [0, 1].map((k) => r.getChannelData(k)), q = (x) => Math.max(-1, Math.min(1, x)) * 32767; d.setUint32(0, id, true); for (let i = 0; i < L.length; i++) { d.setInt16(4 + i * 4, q(L[i]), true); d.setInt16(6 + i * 4, q(R[i]), true); } return d.buffer;
}
export function guardarMinha(pcm) { // devolve o número dela, ou 0 se não tiver cara de música
  if (!(pcm instanceof ArrayBuffer) || pcm.byteLength !== 4 + HZ * SEG * 4) return 0; const d = new DataView(pcm), id = d.getUint32(0, true); if (!minhas.has(id)) { const b = mesa().createBuffer(2, HZ * SEG, HZ), [L, R] = [0, 1].map((k) => b.getChannelData(k)); for (let i = 0; i < L.length; i++) { L[i] = d.getInt16(4 + i * 4, true) / 32768; R[i] = d.getInt16(6 + i * 4, true) / 32768; } if (minhas.size > 3) minhas.delete(minhas.keys().next().value); minhas.set(id, b); } return id;
}
export const temMinha = (id) => minhas.has(id);
export const preparar = (cena, d) => Promise.all([carregar(`${cena}-efeitos`), d.musica && d.musica !== 'minha' ? carregar(`${cena}-${d.musica}`) : null].map((p) => p && p.catch((e) => { console.warn('QSMP: som da cena', e); return null; })));

// ---------- tocar ----------
let saidaAtual = '';
export function volume(s) { if (!ac) return; const v = s.surdo ? 0 : s.geral; if (Math.abs(v - (geral.alvo ?? -1)) > .001) { geral.alvo = v; geral.gain.setTargetAtTime(v, ac.currentTime, .03); } const o = s.saida && s.saida !== 'default' ? s.saida : ''; if (o !== saidaAtual && ac.setSinkId) { saidaAtual = o; ac.setSinkId(o).catch(() => {}); } }
export async function tocar(cena, d, curva, dur, agora) { // agora() diz em que segundo a cena está
  mesa(); const [ef, mu] = await preparar(cena, d), minha = d.musica === 'minha' ? minhas.get(d.minhaId) : null; parar(.05); const de = Math.max(0, agora()), t0 = ac.currentTime + .03, ini = de + .03; if (ini >= dur) return;
  canais.musica.gain.value = d.volMus / 85; canais.efeitos.gain.value = d.volEf / 85; volta.gain.cancelScheduledValues(0); volta.gain.setValueAtTime(0, ac.currentTime); volta.gain.setValueAtTime(0, t0); volta.gain.linearRampToValueAtTime(NIVEL, t0 + (de > .3 ? .2 : .005));
  for (const [b, k] of [[ef, 'efeitos'], [minha || mu, 'musica']]) { if (!b) continue; const n = ac.createBufferSource(); n.buffer = b; let para = canais[k];
    if (b === minha) { const g = ac.createGain(), v = (t) => { for (let i = 1; i < curva.length; i++) if (t <= curva[i][0]) { const [a, x] = curva[i - 1], [c, y] = curva[i]; return x + (y - x) * Math.max(0, (t - a) / (c - a)); } return 0; }; g.gain.setValueAtTime(v(ini), t0); for (const [t, x] of curva) if (t > ini) g.gain.linearRampToValueAtTime(x, t0 + t - ini); g.connect(para); para = g; }
    n.connect(para); if (ini < b.duration) { n.start(t0, ini); n.stop(t0 + dur - ini + .3); vivos.push(n); } }
}
export function parar(d = .5) { if (!ac || !vivos.length) return; const v = vivos, a = ac.currentTime; vivos = []; volta.gain.cancelScheduledValues(a); volta.gain.setValueAtTime(volta.gain.value, a); volta.gain.linearRampToValueAtTime(0, a + d); for (const n of v) try { n.stop(a + d + .02); } catch { /* já parou */ } }
export const medir = () => ({ ctx: ac && ac.state, vivos: vivos.length, minhas: minhas.size });
