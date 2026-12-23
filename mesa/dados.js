// O que a mesa sabe de saída: cores, silhuetas, o mapa da base e a lista de perícias. Jogadores e fichas vêm da campanha.
export const CORES = ['#e0483e', '#e8a13a', '#4fa36b', '#3f8fd0', '#9a6ad0', '#d86a9a', '#45b3a8', '#d9d4c8'];
// altura no chão, em metros
export const FIGURAS = { masculina: { nome: 'Silhueta masculina', alt: 1.85 }, feminina: { nome: 'Silhueta feminina', alt: 1.7 } };
export const NPCS = ['masculina', 'feminina'];
export const MAPAS = {
  base: { nome: 'Base da Ordo Realitas', w: 38.462, h: 22.731, img: 'img/base.webp', mini: 'img/base-mini.webp', dados: 'img/base.json', cor: 'img/base-cor.webp', altura: 'img/base-alt.webp', luzes: 'img/base-luzes.webp', som: 'casa', trancadas: [21, 25],
    entrada: [[21.4, 12.7], [23.1, 13.2], [24.8, 12.9], [21.8, 11.4], [26.4, 13.4], [23.4, 11.6], [25.2, 11.5]] },
};
export const ATRIBUTOS = [['agi', 'Agilidade'], ['for', 'Força'], ['int', 'Intelecto'], ['pre', 'Presença'], ['vig', 'Vigor']];
export const PERICIAS = [['Acrobacia', 'agi'], ['Adestramento', 'pre'], ['Artes', 'pre'], ['Atletismo', 'for'], ['Atualidades', 'int'], ['Ciências', 'int'], ['Crime', 'agi'], ['Diplomacia', 'pre'], ['Enganação', 'pre'], ['Fortitude', 'vig'], ['Furtividade', 'agi'], ['Iniciativa', 'agi'], ['Intimidação', 'pre'], ['Intuição', 'pre'], ['Investigação', 'int'], ['Luta', 'for'], ['Medicina', 'int'], ['Ocultismo', 'int'], ['Percepção', 'pre'], ['Pilotagem', 'agi'], ['Pontaria', 'agi'], ['Profissão', 'int'], ['Reflexos', 'agi'], ['Religião', 'pre'], ['Sobrevivência', 'int'], ['Tática', 'int'], ['Tecnologia', 'int'], ['Vontade', 'pre']];
// preenchidos quando a mesa abre: [{ id, email (só no PC do mestre), nome, cor }] e id -> ficha
export const JOGADORES = [], FICHAS = {};
