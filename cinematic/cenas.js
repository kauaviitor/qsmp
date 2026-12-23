// As duas cenas. Cada uma diz, para um instante t, o que a luz está fazendo. Nada aqui depende da campanha.
import { giro } from './motor.js';
export const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), R = (t, a, b) => lim((t - a) / (b - a)), S = (t, a, b) => { const k = R(t, a, b); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
const solta = (x, f) => (x < 0 ? 0 : Math.exp(-x * f)), chega = (x, d) => 1 - (1 - lim(x / d)) ** 3;

const BATE = 5.6; // o dado para no 20 e a luz abre
export const abertura = {
  nome: 'Abertura', resumo: 'O dado acende e a luz abre no nome da campanha.', dur: 12.4, capa: 8.6,
  textos: (d) => ({ titulo: d.campanha, linhas: [/^\d+$/.test(d.ep.trim()) ? `Episódio ${d.ep.trim()}` : d.ep.trim(), d.titulo.trim()] }),
  volume: [[0, 0], [2.5, .7], [BATE, 1], [10, 1], [12.3, 0]], // para quando a música é do mestre
  call: (t) => ({ some: S(t, 0, 1.1), cinza: 0, escuro: 0 }), faixas: (t) => S(t, 0, 1.2) * (1 - S(t, 11.7, 12.4)),
  quadro(t, calmo) {
    const x = t - BATE, foi = x >= 0, p = 1 - (1 - lim(t / 5.35)) ** 2.4, vai = 1 - S(t, 10.7, 11.9), respira = 1 - .55 * S(t, 5.15, 5.55), forte = calmo ? .35 : 1;
    return { q: giro(3.1 * (1 - p), 3.9 * (1 - p)), esc: mix(.235, .285, S(t, .6, 5.6)) * (1 + 4.5 * chega(x, 1.9)),
      fio: lim(mix(R(t, .9, 4.1), S(t, .9, 4.1), .6)), contorno: S(t, .8, 1.2) * (foi ? 1.3 * forte * solta(x, 9) : mix(1.35, .6, S(t, 3.4, 4.8)) * respira), largura: foi ? .0014 + .034 * chega(x, 1.2) : .0014, halo: 1,
      corpo: foi ? 1.8 * solta(x, 9) * (1 - S(x, .08, .3)) : 1.8 * S(t, 2.2, 4.5) * respira, acende: foi ? 4 * forte * solta(x, 7) * (1 - S(x, .08, .34)) : .7 * S(t, 4.75, 5.2) * mix(1, .8, S(t, 5.2, 5.55)),
      clarao: [foi ? (11 * forte * solta(x, 9) + .9 * forte * solta(x, 2.2)) : .035 * S(t, 4.7, 5.5), foi ? 1.25 * forte * chega(x, .12) * solta(x - .1, 2.4) : 0, (.035 * S(t, 1.5, 5) * (foi ? solta(x, 1) : 1) + .13 * S(x, 0, 1.4)) * vai, 0],
      veu: 4.2 * forte * S(x, .04, .18) * (1 - S(x, .18, .6)),
      textos: [{ tx: 'titulo', raio: 1, brilho: foi ? (.92 + 2.1 * forte * solta(x, 2.1)) * S(x, .16, .7) * vai : 0, abre: 1.8 * chega(x - .15, 1.9) + .05, zoom: mix(1.09, 1, chega(x, 2.6)) + .004 * Math.max(0, x), varre: mix(-1.1, 1.3, S(x, 1.9, 5.2)) }, { tx: 'linhas', brilho: .6 * S(x, 1.7, 2.9) * vai, zoom: 1 + .002 * Math.max(0, x) }],
      sombra: .7 * S(x, .2, .8), raios: foi ? (1.7 * forte * solta(x, 1.25) + .15) * S(x, .1, .5) * vai : 0, foco: [.5 + .05 * Math.sin(x * .35), .505], po: (.35 * S(t, 2, 5) + .5 * S(x, 0, .8)) * vai, luz: 1 };
  },
};

const CORTA = 2.4, NOTA = 3.5, APAGA = 8.8; // corte para o preto, primeira nota, a vela se apaga
export const fim = {
  nome: 'Fim de episódio', resumo: 'A call perde a cor, corta para o preto e a luz se apaga.', dur: 11.4, capa: 6.6,
  textos: (d) => ({ titulo: /^\d+$/.test(d.ep.trim()) ? `Fim do episódio ${d.ep.trim()}` : 'Fim do episódio', linhas: [d.frase.trim()], menor: true }),
  volume: [[0, .1], [2.37, .7], [2.4, 0], [3.4, 0], [4.4, .8], [8.8, .7], [11, 0]],
  call: (t) => ({ some: t >= CORTA ? 1 : 0, cinza: S(t, 0, 1.7), escuro: S(t, .3, CORTA) }), faixas: (t) => S(t, 0, 2.1) * (1 - S(t, 10.7, 11.4)),
  quadro(t, calmo) {
    const x = t - CORTA; if (x < 0) return { q: giro(0, 0), luz: 0 };
    const y = t - APAGA, treme = calmo ? 1 : 1 - .10 * Math.max(0, Math.sin(t * 9.1) * Math.sin(t * 5.3)) - S(t, 7.7, 8.8) * (.22 * (.5 + .5 * Math.sin(t * 23)) + .16 * (.5 + .5 * Math.sin(t * 37 + 1)));
    const vela = treme * (y < 0 ? 1 : Math.max(0, 1 - y / .75) ** 2.2), texto = (y < .15 ? mix(1, treme, .55) : mix(1, treme, .55) * Math.exp(-(y - .15) * 3.6)) * (1 - S(t, 10.1, 10.5));
    return { q: giro(.42 - t * .035, .75 - t * .05), esc: .335 + .006 * (t - NOTA), pos: [0, .015], fio: 1, contorno: .32 * S(t, 3.2, 5.4) * vela, largura: .0016, halo: .9, num: 0, sombra: S(t, NOTA, NOTA + 1), corpo: .55 * S(t, 3.4, 5.6) * vela, acende: 0,
      clarao: [y > 0 ? .10 * Math.exp(-y * 2.6) * (1 - S(t, 10, 10.5)) : 0, 0, .12 * S(t, 3.3, 5.2) * vela, 0], posClarao: [0, .015],
      textos: [{ tx: 'titulo', raio: 1, brilho: .95 * S(t, NOTA - .1, NOTA + 1.3) * texto, abre: 1.7 * chega(t - NOTA + .1, 2.4) + .1, zoom: mix(1.03, 1, chega(t - NOTA, 3)) + .003 * (t - NOTA) }, { tx: 'linhas', brilho: .62 * S(t, NOTA + 1.5, NOTA + 2.7) * texto, zoom: 1 + .002 * (t - NOTA) }],
      raios: .17 * S(t, NOTA, NOTA + 1.6) * texto, foco: [.5, .505], po: .5 * S(t, 3.4, 5.4) * vela, luz: 1, grao: .05 };
  },
};
export const CENAS = { abertura, fim };
export const MUSICAS = [['sombria', 'Sombria', 'terror, investigação'], ['epica', 'Épica', 'fantasia, aventura'], ['misteriosa', 'Misteriosa', 'mistério, ficção'], ['', 'Só as batidas', 'sem música']];
export const LETRAS = { marcellus: ['Clássica', 'Marcellus', 400, 1, .10], jost: ['Moderna', 'Jost', 500, 1, .22], oswald: ['Cartaz', 'Oswald', 500, 1, .06], caveat: ['À mão', 'Caveat', 700, 0, 0], elite: ['Máquina', 'Special Elite', 400, 0, .01] }; // nome, família, peso, tudo maiúsculo, espaço
export const CORES = [['#ffffff', 'Branca'], ['#ffb45e', 'Âmbar'], ['#ff3b2e', 'Vermelha'], ['#5fa8ff', 'Azul'], ['#4fe0a0', 'Verde'], ['#b07bff', 'Roxa']];
