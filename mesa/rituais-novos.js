// Rituais de Sobrevivendo ao Horror e Arquivos Secretos, com as nossas palavras, e os criados pela campanha, no fim. A mesa, a ficha e o guia usam esta mesma lista, no formato de rituais.js, mais "f": o livro e a página.
const CUSTO = [1, 1, 3, 6, 10], S = (p) => `Sobrevivendo ao Horror, p. ${p}`, A = (p) => `Arquivos Secretos, p. ${p}`;
// r(nome, elemento, círculo, fonte, [execução, alcance, alvo (com o nome da linha), duração, resistência], texto, dado, [[forma, PE a mais, texto, dado]])
const r = (n, e, c, f, [exec, alc, alvo, dur, res = ''], txt, dado, formas = []) => ({
  n, e, c, s: '', d: dur, r: res, f,
  v: [['Normal', CUSTO[c], dado || null], ...formas.map(([k, pe, , d]) => [k, CUSTO[c] + pe, d || null])],
  t: `Execução: ${exec}\nAlcance: ${alc}\n${alvo}\nDuração: ${dur}${res ? `\nResistência: ${res}` : ''}\n\n${txt}${formas.map(([k, pe, x]) => `\n\n${k} (+${pe} PE): ${x}`).join('')}`,
});
const D = 'Discente', V = 'Verdadeiro';
export const NOVOS = [
  r('Esfolar', 'SANGUE', 1, S(48), ['padrão', 'curto', 'Alvo: 1 ser', 'instantânea', 'Reflexos parcial'], 'Garras de Sangue que ninguém vê abrem a pele do alvo. Ele sofre 3d4+3 pontos de dano de corte e fica sangrando. Se passar em Reflexos, sofre metade do dano e não fica sangrando.', ['3d4+3', 'dano'], [
    [D, 2, 'muda o alcance para “médio”, o alvo para “área: esfera com 6m de raio” e o dano para 5d4+5. Requer 2º círculo.', ['5d4+5', 'dano']],
    [V, 5, 'muda o alcance para “longo”, o alvo para “área: esfera com 6m de raio” e o dano para 10d4+10. Passar em Reflexos não evita o sangramento. Requer 3º círculo.', ['10d4+10', 'dano']]]),
  r('Sede de Adrenalina', 'SANGUE', 2, S(49), ['reação', 'pessoal', 'Alvo: você', 'instantânea'], 'Uma vez por rodada, o Sangue empurra o seu corpo além do limite. Ao falhar em um teste de Acrobacia ou Atletismo, role de novo usando Presença. Ou, ao sofrer dano de impacto, diminua esse dano em 20. Depois de segurar o impacto, você fica atordoado por 1 rodada.', null, [
    [D, 3, 'a redução do impacto passa para 40.'], [V, 7, 'a redução do impacto passa para 70. Requer 4º círculo e afinidade.']]),
  r('Odor da Caçada', 'SANGUE', 3, S(49), ['padrão', 'pessoal', 'Alvo: você', 'cena'], 'Seu olfato vira o de um predador: você recebe faro e +5 em Atletismo durante perseguições. Quando o ritual acaba, você sente uma fome violenta e precisa comer logo.', null, [
    [D, 4, 'muda o alcance para “toque” e o alvo para “1 ser”.'], [V, 9, 'muda o alcance para “curto” e o alvo para “até 5 seres”. Requer afinidade.']]),
  r('Martírio de Sangue', 'SANGUE', 4, S(50), ['padrão', 'pessoal', 'Alvo: você', 'cena'], 'Você entrega a sua humanidade ao Sangue. Até o fim da cena, recebe +10 em ataques e dano corpo a corpo e na Defesa, cura acelerada 10 e 30 PV temporários, além de faro e visão no escuro, mas sofre –3d20 em testes sociais e não consegue conjurar nem se concentrar. Quando a cena termina, você vira uma criatura de Sangue para sempre e perde o personagem.', null, [
    [D, 5, 'os bônus passam para +20 e os PV temporários para 50. Requer afinidade.']]),
  r('Apagar as Luzes', 'MORTE', 1, S(50), ['padrão', 'pessoal', 'Alvo: você', 'instantânea'], 'Todas as luzes em alcance curto se apagam, e você enxerga no escuro até o fim da cena.', null, [
    [D, 2, 'as luzes se apagam em alcance longo. Requer 2º círculo.'], [V, 5, 'como discente, e até 5 seres à sua escolha também enxergam no escuro. Requer 3º círculo.']]),
  r('Língua Morta', 'MORTE', 2, S(51), ['padrão', 'toque', 'Alvo: 1 cadáver', 'sustentada'], 'O Lodo empresta voz a um morto. Ele responde a três perguntas com o que sabia em vida. Depois da última, o corpo se levanta como um esqueleto de Lodo e ataca.', null, [
    [D, 3, 'são quatro perguntas, e o corpo se levanta como enraizado.'], [V, 7, 'são cinco perguntas, e o corpo se levanta como marionete. Requer 4º círculo e afinidade.']]),
  r('Fedor Pútrido', 'MORTE', 3, S(52), ['padrão', 'pessoal', 'Alvo: você', 'sustentada'], 'Seu corpo passa por morto. Você recebe +5 em Furtividade e +10 em Enganação para se fingir de morto, mas sofre –3d20 em Diplomacia e 1d4 pontos de dano de Morte por rodada, que nada reduz.', null, [
    [D, 4, 'muda o alcance para “toque” e o alvo para “1 ser voluntário”.'], [V, 9, 'muda o alcance para “curto” e o alvo para “até 5 seres voluntários”. Requer afinidade.']]),
  r('Singularidade Temporal', 'MORTE', 4, S(52), ['padrão', 'curto', 'Alvo: 1 objeto Médio ou menor', 'instantânea', 'Fortitude anula (objeto em uso)'], 'O tempo do objeto passa inteiro em um instante, e ele vira pó. Se alguém estiver segurando ou vestindo o objeto, pode fazer Fortitude para evitar.', null, [
    [D, 5, 'afeta um objeto Grande.'], [V, 10, 'afeta um objeto Enorme.']]),
  r('Desfazer Sinapses', 'CONHECIMENTO', 1, S(53), ['padrão', 'curto', 'Alvo: 1 ser', 'instantânea', 'Vontade parcial'], 'Você desmancha ligações na mente do alvo. Ele sofre 2d6+2 pontos de dano de Conhecimento e fica frustrado por 1 rodada. Se passar em Vontade, sofre metade e não fica frustrado.', ['2d6+2', 'dano'], [
    [D, 2, 'muda o alcance para “longo”, o alvo para “até 5 seres” e o dano para 3d6+3. Requer 2º círculo.', ['3d6+3', 'dano']],
    [V, 5, 'muda o alcance para “extremo” e o dano para 8d6+8, e o alvo fica esmorecido em vez de frustrado. Requer 3º círculo.', ['8d6+8', 'dano']]]),
  r('Aurora da Verdade', 'CONHECIMENTO', 2, S(53), ['padrão', 'curto', 'Área: esfera com 3m de raio', 'sustentada', 'Vontade parcial'], 'Uma luz de Conhecimento toma o lugar. Quem está nela só consegue falar a verdade, e o que estava escondido aparece. Quem passa em Vontade pode ficar calado, mas não mentir.', null, [
    [D, 3, 'muda o alcance para “médio” e a área para 9m de raio, e você não é afetado.'], [V, 7, 'como discente, com alcance para “longo” e duração cena, e você ouve tudo o que é dito na área. Requer 4º círculo e afinidade.']]),
  r('Relembrar Fragmento', 'CONHECIMENTO', 3, S(54), ['padrão', 'toque', 'Alvo: 1 objeto', 'instantânea'], 'Um texto estragado volta a ficar inteiro enquanto você tocar nele, desde que reste um pedacinho. Não funciona com o que foi destruído pelo paranormal.', null, [
    [D, 4, 'o texto continua inteiro até o fim da missão.'], [V, 9, 'em vez disso, você muda o que está escrito sem ninguém perceber, até o fim da missão. Requer afinidade.']]),
  r('Pronunciar Sigilo', 'CONHECIMENTO', 4, S(54), ['padrão', 'curto', 'Alvo: 1 ser', 'instantânea', 'Vontade parcial'], 'Você diz um sigilo proibido e escolhe o efeito. \n\nEsquecer: o alvo fica atordoado por 1d4+1 rodadas (passando em Vontade, desprevenido por 1d4). Uma vez por cena.\nCegar: o alvo fica cego (passando, ofuscado por 1d4 rodadas).\nInexistir: o alvo some do mundo por 1d4+1 rodadas (passando, por 1). Uma vez por cena.', null, [
    [D, 5, 'muda o alcance para “extremo”.'], [V, 10, 'muda o alvo para “até 5 seres”. Requer afinidade.']]),
  r('Overclock', 'ENERGIA', 1, S(55), ['reação', 'pessoal', 'Alvo: você', 'instantânea'], 'Depois de um teste de Tecnologia com um aparelho, tente arrancar a informação de outro jeito: um jogo de estátua. O mestre toca uma música e para quando quiser, e você para junto. Sem errar até o fim, a informação é sua. Depois disso, o aparelho fica inutilizado.', null, [
    [D, 2, 'você pode errar 2 vezes. Requer 2º círculo.'], [V, 5, 'você pode errar 3 vezes. Requer 3º círculo.']]),
  r('Tremeluzir', 'ENERGIA', 2, S(55), ['padrão', 'pessoal', 'Alvo: você', 'sustentada'], 'Seu corpo pisca entre aqui e lugar nenhum. Com uma ação de movimento você tenta atravessar um objeto sólido, com 75% de chance de conseguir. Sofre 1d4 pontos de dano de Energia por rodada, que nada reduz, e mais 1d4 se terminar a rodada dentro de algo.', null, [
    [D, 3, 'muda o alcance para “toque” e o alvo para “1 ser voluntário”.'], [V, 7, 'muda o alcance para “curto” e o alvo para “até 5 seres voluntários”. Requer 4º círculo.']]),
  r('Mutar', 'ENERGIA', 3, S(56), ['padrão', 'pessoal', 'Alvo: você', 'cena'], 'Nenhum som sai de você nem chega até você. Você recebe +10 em Furtividade. Se falar na mesa sem o mestre deixar, o ritual acaba.', null, [
    [D, 4, 'muda o alcance para “toque” e o alvo para “1 ser”.'], [V, 9, 'muda o alcance para “curto” e o alvo para “até 5 seres”. Requer afinidade.']]),
  r('Milagre Ionizante', 'ENERGIA', 3, S(56), ['completa', 'toque', 'Alvo: 1 ser', 'instantânea'], 'Uma descarga limpa o corpo do alvo e cura uma condição, doença ou veneno. Em troca, ele faz Fortitude (DT 30) e, se falhar, vira um infecticídio.'),
  r('Passagem de Conhecimento', 'CONHECIMENTO', 2, A(48), ['completa', 'toque', 'Alvo: 1 pessoa', 'cena', 'Vontade anula'], 'Elementos: Sangue e Conhecimento. Sua mente passa para o corpo de outra pessoa. Você escolhe se toma o corpo dela ou se vocês trocam de lugar.', null, [
    [D, 3, 'muda o alcance para “curto” e a duração para 1 dia.'], [V, 7, 'muda o alcance para “médio” e a duração para permanente. Requer 4º círculo e afinidade.']]),
  r('Passagem de Conhecimento Expandido', 'CONHECIMENTO', 4, A(50), ['1 dia', 'curto', 'Alvo: até 10 pessoas, em número par', 'permanente'], 'Elementos: Sangue e Conhecimento. Só para quem já conjura Passagem de Conhecimento. As mentes de dois grupos do mesmo tamanho trocam de corpo aos pares, e cada pessoa passa a usar os atributos e as habilidades do corpo novo. Só dá para desfazer repetindo o ritual com todos presentes.'),
  // criado pela campanha, um só ritual para os quatro círculos ("cs"). O custo, os limites e a janela estão em src/oraculo.js. "breve": na mesa o símbolo some logo, e quem conta os 3 turnos é a ficha
  { n: 'Oráculo da Gula', e: 'ENERGIA', c: 1, cs: [1, 2, 3, 4], breve: 1, s: '0d399010965c12ca04bb04b7d63caeab', d: '3 turnos', r: '', f: 'Criação da campanha', v: [['1º círculo', 1, null], ['2º círculo', 3, null], ['3º círculo', 6, null], ['4º círculo', 10, null], ['Forma pura', 0, null]],
    t: `Execução: padrão
Alcance: curto
Alvo: você ou 1 ser
Duração: 3 turnos

O QUE FAZ
Você reescreve um pedaço da realidade: dá ou tira números de alguém, ou muda as regras de um ritual. O mestre precisa aprovar a mudança.

PARA USAR EM VOCÊ
1. Tire 20 no dado em um teste de Presença, Intelecto ou Reflexos.
2. Use em você um ritual que tenha efeito sobre você.
3. Pague o custo.

PARA USAR EM OUTRA PESSOA
1. Tire 20 no dado em um teste contra ela.
2. Um ritual dela precisa ter afetado você, antes ou depois de marcar.
3. Pague o custo.

Só vale o 20 natural. Um teste contra um grupo marca todos na mesma sala, ou até 10 m em lugar aberto.

CUSTO
Metade da Sanidade atual, arredondada para baixo (mínimo 1), mais os PE do círculo. Sem Sanidade, o mestre escolhe outro sacrifício.

PONTOS
Você tem 3 pontos quando o efeito é em você e 2 quando é em outra pessoa. Misture como quiser. Pode sobrar ponto.

EM VOCÊ
• +1 dado em um atributo: 1 ponto cada.
• +5 em uma perícia: 1 ponto cada.
• Crítico 1 número mais fácil: 1 ponto cada, até 2.
• +10 em um teste só: 2 pontos.
• +5 ou +1d8 de dano com armas: 2 pontos.
• Resistência a dano, a partir do 2º círculo: 2 pontos. O mestre diz quanto.

EM OUTRA PESSOA, AJUDANDO OU ATRAPALHANDO
• 1 dado em um atributo, no máximo 1 em cada: 1 ponto cada.
• 5 em uma perícia ou em um teste só: 1 ponto cada.
• Crítico 1 número mais fácil: 1 ponto cada, até 2.
• +3, +1d4, −3 ou −1d4 de dano com armas: 1 ponto.

NOS DOIS
• Mudar um ritual: 2 pontos. A mudança nunca aumenta nem anula o dano dele. No dano, o máximo é diminuir 5.
• Condicionar a habilidade: 1 ponto. O efeito fica guardado e só começa quando acontecer o que você escreveu.

CÍRCULOS, CADA UM INCLUI OS ANTERIORES
1º círculo (1 PE, 1 condição ativa): bônus, penalidades e mudanças simples.
2º círculo (3 PE, 2 condições ativas): mudar o alvo de um ritual, passar uma condição para outra pessoa ou ganhar resistência.
3º círculo (6 PE, 3 condições ativas): trocar ou anular um efeito do ritual que não seja dano, ou mudar alguém de lugar.
4º círculo (10 PE, 4 condições ativas): criar objetos ou invocar criaturas.

ENCERRAR ANTES
Cancelar não devolve nada. Reverter devolve metade da Sanidade paga, e você espera 2 rodadas para usar de novo.

FORMA PURA
Cumpra as três condições mais uma vez e entregue o corpo ao ritual por 6 turnos. O turno em que você ativa conta como o primeiro.
• Vida, Sanidade e esforço voltam ao máximo, que ainda sobe 2 de vida, 10 de Sanidade e 5 de esforço.
• 2 ações por rodada, 16 m de deslocamento e +5 no acerto.
• Você escolhe o valor dos seus dados na luta.
• O Oráculo não pede mais as três condições. Gastando uma ação e o custo normal, você edita a sua ficha ou a do alvo, seja jogador ou criatura, com uma mudança para cada círculo.
Quando acaba, você fica com 1 de vida, 1 de Sanidade e 4 turnos desacordado. Encerrar antes cobra o mesmo preço.

LIMITES
Cada condição nova paga o custo inteiro. A condição não fere outra pessoa nem a deixa totalmente incapaz de agir. Não muda as regras do próprio Oráculo.` },
];
