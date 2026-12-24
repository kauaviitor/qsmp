// Números de algumas ameaças do livro, para o mestre pôr em combate sem digitar nada. Só os números: a descrição e as habilidades especiais ficam no livro, na página indicada.
// nome, página, VD, vida, Defesa, deslocamento, atributos [agi, for, int, pre, vig], testes { Reflexos, Fortitude, Vontade, Iniciativa: [dados, bônus] },
// ataques [nome, per, dados, bônus, dano, tipo, crítico, alcance, quantas vezes por ação], redução de dano por tipo, vulnerável a, imune a
const L = 'Luta', P = 'Pontaria', t = (r, f, v, i) => ({ Reflexos: r, Fortitude: f, Vontade: v, Iniciativa: i }), rd = (n, ...l) => Object.fromEntries(l.map((k) => [k, n]));
const A = (nome, per, d, b, dano, tipo, crit = [20, 2], alc = 9, vezes = 1) => ({ nome, per, t: [d, b], dano, tipo, crit, alc, vezes });
export const CRIATURAS = [
  ['Pessoas', [
    ['Bandido', 284, 10, 8, 14, 9, [2, 2, 1, 1, 1], t([2, 5], [1, 0], [1, 0], [2, 5]), [A('Faca', L, 2, 5, '1d4+2', 'Perfuração')]],
    ['Capanga', 284, 20, 17, 13, 9, [1, 2, 1, 1, 2], t([1, 5], [2, 5], [1, 0], [1, 5]), [A('Bastão', L, 2, 5, '1d8+7', 'Impacto'), A('Revólver', P, 1, 5, '2d6+5', 'Balístico', [19, 3])]],
    ['Cultista iniciado', 286, 20, 15, 16, 9, [1, 1, 2, 2, 1], t([1, 0], [1, 0], [2, 5], [1, 0]), [A('Faca', L, 1, 0, '1d4+1', 'Corte', [19, 2])]],
    ['Policial', 287, 20, 15, 19, 9, [2, 2, 1, 1, 2], t([2, 5], [2, 5], [1, 0], [2, 5]), [A('Bastão', L, 2, 5, '1d8+7', 'Impacto'), A('Pistola', P, 2, 5, '1d12+5', 'Balístico', [18, 2])]],
    ['Cultista investido', 286, 40, 35, 17, 9, [2, 1, 2, 2, 1], t([2, 0], [1, 0], [2, 5], [2, 0]), [A('Faca', L, 2, 5, '1d4+1', 'Corte', [19, 2]), A('Revólver', P, 2, 0, '2d6', 'Balístico', [19, 3])]],
    ['Policial de elite', 287, 60, 40, 27, 6, [3, 3, 1, 1, 3], t([3, 10], [3, 10], [1, 10], [3, 15]), [A('Bastão', L, 3, 10, '1d8+13', 'Impacto', [20, 2], 9, 2), A('Fuzil de assalto', P, 3, 10, '2d8+13', 'Balístico', [17, 3], 18)], rd(5, 'Balístico', 'Corte', 'Impacto', 'Perfuração')],
    ['Assassino', 285, 80, 90, 26, 9, [4, 2, 3, 3, 2], t([4, 10], [2, 5], [3, 10], [4, 15]), [A('Faca', L, 4, 17, '1d4+11', 'Corte', [19, 2], 9, 2), A('Pistola', P, 4, 15, '1d12+14', 'Balístico', [16, 4], 9, 2)]],
  ]],
  ['Animais', [
    ['Cão de guarda', 288, 10, 12, 14, 12, [2, 2, 0, 1, 2], t([2, 5], [2, 5], [1, 0], [2, 5]), [A('Mordida', L, 2, 5, '1d6+2', 'Corte')]],
  ]],
  ['Sangue', [
    ['Zumbi de Sangue', 202, 20, 45, 17, 9, [2, 2, 0, 1, 2], t([2, 5], [2, 5], [1, 5], [2, 5]), [A('Garras', L, 2, 5, '1d6+5', 'Corte', [20, 2], 9, 2)], { ...rd(5, 'Balístico', 'Impacto', 'Perfuração'), Sangue: 10 }, ['Morte']],
    ['Aberração de Carne', 182, 40, 70, 19, 9, [1, 3, 0, 1, 3], t([1, 0], [3, 10], [1, 0], [1, 0]), [A('Pancada', L, 3, 10, '2d6+6', 'Impacto', [20, 2], 9, 2)], { ...rd(5, 'Balístico', 'Impacto', 'Perfuração'), Sangue: 10 }, ['Morte']],
    ['Zumbi de Sangue bestial', 203, 100, 200, 23, 12, [2, 3, 0, 2, 3], t([2, 5], [3, 10], [2, 5], [2, 15]), [A('Mordida', L, 3, 15, '2d10+5', 'Perfuração'), A('Garras', L, 3, 15, '2d6+5', 'Corte', [20, 2], 9, 2)], { ...rd(5, 'Balístico', 'Impacto', 'Perfuração'), Sangue: 10 }, ['Morte']],
  ]],
  ['Morte', [
    ['Esqueleto de Lodo', 217, 20, 40, 14, 6, [2, 2, 0, 1, 1], t([2, 5], [1, 0], [1, 0], [2, 0]), [A('Garras', L, 2, 5, '2d6+2', 'Corte', [20, 2], 9, 2)], { ...rd(5, 'Corte', 'Impacto', 'Perfuração'), Morte: 10 }, ['Energia']],
    ['Enraizado', 214, 120, 140, 28, 9, [3, 3, 0, 1, 3], t([3, 10], [3, 10], [1, 5], [3, 10]), [A('Punho espinhento', L, 3, 15, '2d8+8+2d12', 'Impacto', [20, 2], 9, 2)], { ...rd(10, 'Corte', 'Impacto', 'Perfuração'), Morte: 20 }, ['Energia']],
  ]],
  ['Conhecimento', [
    ['Existido', 242, 20, 36, 13, 9, [1, 1, 1, 2, 2], t([1, 0], [2, 0], [2, 10], [1, 0]), [A('Pancada', L, 1, 5, '1d4+1', 'Impacto')], { ...rd(5, 'Balístico', 'Corte', 'Impacto'), Conhecimento: 10 }, ['Sangue']],
    ['Vulto', 251, 40, 60, 19, 12, [4, 1, 2, 2, 1], t([4, 5], [1, 0], [2, 5], [4, 5]), [A('Toque macabro', L, 4, 10, '2d6', 'Conhecimento', [20, 2], 9, 2)], { ...rd(5, 'Balístico', 'Corte', 'Perfuração'), Conhecimento: 10 }, ['Sangue']],
    ['Rastejador sombrio', 248, 180, 330, 41, 12, [4, 4, 2, 3, 3], t([4, 15], [3, 15], [3, 10], [4, 15]), [A('Toque da dor', L, 4, 20, '4d8+5', 'Conhecimento', [20, 2], 9, 3)], { ...rd(10, 'Balístico', 'Corte', 'Impacto'), Conhecimento: 20 }, ['Sangue']],
  ]],
  ['Energia', [
    ['Perturbado de Energia', 268, 40, 60, 19, 9, [4, 2, 0, 0, 0], t([4, 10], [0, 0], [0, 0], [4, 10]), [A('Toque plasmático', L, 4, 10, '2d12', 'Energia', [20, 2], 9, 2)], { ...rd(5, 'Balístico', 'Corte', 'Perfuração'), Energia: 10 }, ['Conhecimento']],
    ['Ciborgue', 265, 80, 160, 25, 9, [3, 3, 2, 2, 3], t([3, 5], [3, 10], [2, 0], [3, 10]), [A('Braço laminado', L, 3, 10, '1d12+10', 'Corte', [18, 2], 9, 2), A('Punho energizado', L, 3, 10, '2d8+10', 'Impacto'), A('Raio energético', P, 3, 10, '4d12+5', 'Energia', [20, 2], 36)], { ...rd(10, 'Balístico', 'Corte', 'Perfuração'), Energia: 20 }, ['Conhecimento']],
    ['Anárquico descontrolado', 259, 120, 120, 28, 12, [4, 4, 1, 2, 3], t([4, 10], [3, 10], [2, 5], [4, 10]), [A('Pancada energética', L, 4, 15, '4d12', 'Impacto', [20, 2], 9, 2)], { ...rd(10, 'Balístico', 'Corte', 'Perfuração'), Energia: 20 }, ['Conhecimento']],
  ]],
].map(([grupo, l]) => [grupo, l.map(([nome, pag, vd, pv, def, desl, [agi, forca, int, pre, vig], tst, armas, red = {}, vul = [], imune = []]) => ({ nome, pag, vd, pv, def, desl, at: { agi, for: forca, int, pre, vig }, tst, armas, rd: red, vul, imune }))]);
export const criatura = (nome) => CRIATURAS.flatMap((g) => g[1]).find((c) => c.nome === nome);
