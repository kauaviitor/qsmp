// A ligação com o site: os dados e a rede ficam em src/celular.js, do lado de fora do quadro. Aqui só dá nome a eles.
export const P = parent.QSMP_CELULAR.ponte, N = P.n, S = N.S;
const soltas = []; export const escuta = (f) => { const x = N.escuta(f); soltas.push(x); return x; };
P.larga = () => { soltas.forEach((f) => f()); soltas.length = 0; };
export const { rascunho, apagar, editar, melhor, GRUPO, id, mudou, ags, ehAg, quem, partes, agsDe, nomeTh, primeiro, chegaram, noMestre, doZap, novas, novasMestre, naoLidas, tipoDe, capaDe, tem, resumo, subir, mandar, ler, sumir, confirmar, digitar, digita, limpaNotif, novoNpc, novoNumero, revelar, aparelho, efeito, mudaHora, online, alcanca, ligar, atender, desligar, podeLigar, ligado, hora, agora, quando, faz } = N;
