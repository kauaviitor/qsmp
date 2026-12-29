// O que a mesa sabe de saída: cores, silhuetas, o mapa da base e a lista de perícias. Jogadores e fichas vêm da campanha.
export const CORES = ['#e0483e', '#e8a13a', '#4fa36b', '#3f8fd0', '#9a6ad0', '#d86a9a', '#45b3a8', '#d9d4c8'];
// altura no chão, em metros
export const FIGURAS = { masculina: { nome: 'Silhueta masculina', alt: 1.85 }, feminina: { nome: 'Silhueta feminina', alt: 1.7 }, lampiao: { nome: 'Lampião', alt: .75 },
  // os tokens desenhados para a campanha: só o mestre escolhe. ficha: a criatura do bestiário que vale para ele
  sobretudo: { nome: 'Sobretudo', alt: 1.8, pronto: true }, garota: { nome: 'Garota', alt: 1.64, pronto: true }, grisalho: { nome: 'Grisalho', alt: 1.76, pronto: true }, espadachim: { nome: 'Espadachim', alt: 1.74, pronto: true }, cacador: { nome: 'Caçador', alt: 1.88, pronto: true }, padre: { nome: 'Padre', alt: 1.82, pronto: true },
  zumbi: { nome: 'Zumbi de Sangue', alt: 1.98, pronto: true, ficha: 'zumbi-de-sangue' }, rastejante: { nome: 'Rastejante', alt: 1.45, pronto: true, ficha: 'zumbi-de-sangue-bestial' }, aberracao: { nome: 'Aberração', alt: 3.3, pronto: true } };
export const NPCS = ['masculina', 'feminina'], PRONTOS = ['grisalho', 'padre']; // na gaveta só estes dois. Os outros desenhos continuam em FIGURAS: o bestiário, os símbolos e as mesas já salvas usam
export const MAPAS = {
  base: { nome: 'Base da Ordo Realitas', w: 38.462, h: 22.731, img: 'img/base.webp', mini: 'img/base-mini.webp', dados: 'img/base.json', cor: 'img/base-cor.webp', altura: 'img/base-alt.webp', luzes: 'img/base-luzes.webp', som: 'casa', trancadas: [21, 25],
    entrada: [[21.4, 12.7], [23.1, 13.2], [24.8, 12.9], [21.8, 11.4], [26.4, 13.4], [23.4, 11.6], [25.2, 11.5]] },
  // esta tem relevo: o mestre abre em 3D (tres.js). As paredes de furna.json vêm do chão da cena
  furna: { nome: 'Furna das Almas', w: 54, h: 76, img: 'img/furna-grande.webp', mini: 'img/furna-mini.webp', dados: 'img/furna.json', som: 'casa', trancadas: [], entrada: [[27, 53.4], [26, 54.3], [28, 54.3], [27, 55.3], [26.1, 55.6], [27.9, 55.6], [27, 52.2]] },
};
export const ATRIBUTOS = [['agi', 'Agilidade'], ['for', 'Força'], ['int', 'Intelecto'], ['pre', 'Presença'], ['vig', 'Vigor']];
export const PERICIAS = [['Acrobacia', 'agi'], ['Adestramento', 'pre'], ['Artes', 'pre'], ['Atletismo', 'for'], ['Atualidades', 'int'], ['Ciências', 'int'], ['Crime', 'agi'], ['Diplomacia', 'pre'], ['Enganação', 'pre'], ['Fortitude', 'vig'], ['Furtividade', 'agi'], ['Iniciativa', 'agi'], ['Intimidação', 'pre'], ['Intuição', 'pre'], ['Investigação', 'int'], ['Luta', 'for'], ['Medicina', 'int'], ['Ocultismo', 'int'], ['Percepção', 'pre'], ['Pilotagem', 'agi'], ['Pontaria', 'agi'], ['Profissão', 'int'], ['Reflexos', 'agi'], ['Religião', 'pre'], ['Sobrevivência', 'int'], ['Tática', 'int'], ['Tecnologia', 'int'], ['Vontade', 'pre']];
// preenchidos quando a mesa abre: [{ id, email (só no PC do mestre), nome, cor }] e id -> ficha
export const JOGADORES = [], FICHAS = {};
