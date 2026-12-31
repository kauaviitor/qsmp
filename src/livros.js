// O que entra na ficha além do livro básico: origens, poderes, trilhas, itens e itens amaldiçoados de Sobrevivendo ao Horror e Arquivos Secretos.
// Tudo com as nossas palavras e com o livro e a página em "fonte", que aparece na tela. Os rituais novos ficam em mesa/rituais-novos.js, porque a mesa também usa.
// O que cada coisa soma sozinha na ficha está em src/efeitos.js, pelo mesmo nome.
import { NOVOS } from '../mesa/rituais-novos.js';
export const SAH = 'Sobrevivendo ao Horror', ARQ = 'Arquivos Secretos', FORA = 'Fora do livro básico', CASEIRO = 'Homebrew';
const s = (p) => `${SAH}, p. ${p}`, a = (p) => `${ARQ}, p. ${p}`;

// origens que já estavam no site e não aparecem no livro básico. O suplemento exato não foi conferido, por isso o nome genérico
export const ORIGENS_FORA = ['Cientista Forense', 'Dublê', 'Escritor', 'Gaudério Abutre', 'Ginasta', 'Jornalista', 'Professor', 'Revoltado'];

const o = (nome, fonte, per, desc, poder, poderTxt, icon, perTxt) => ({ nome, fonte, desc, per, perTxt: perTxt || per.join(' e ') + '.', poder, poderTxt, icon });
export const ORIGENS = [
  o('Amigo dos Animais', s(7), ['Adestramento', 'Percepção'], 'Bichos sempre fizeram mais sentido para você do que gente. Você cresceu ao lado de um companheiro de quatro patas e aprendeu com ele a notar o que os outros deixam passar.', 'Companheiro Animal', 'Você entende o que um animal sente e quer, e pode usar Adestramento para mudar a atitude dele. Seu melhor amigo é um aliado que dá +2 em uma perícia à sua escolha. Em NEX 35% ele também dá o bônus de um tipo de aliado, e em NEX 70% a habilidade desse tipo. Se ele morrer, você perde 10 de Sanidade para sempre e fica perturbado até o fim da cena.', 'M20 38 C20 28 44 28 44 38 C44 48 36 50 32 50 C28 50 20 48 20 38 Z M16 28 a4 5 0 1 0 .1 0 Z M26 20 a4 5 0 1 0 .1 0 Z M38 20 a4 5 0 1 0 .1 0 Z M48 28 a4 5 0 1 0 .1 0 Z'),
  o('Astronauta', s(8), ['Ciências', 'Fortitude'], 'Você treinou anos para sair do planeta e se acostumou a ter a vida dos colegas nas mãos. Foi lá em cima, no escuro, que descobriu que não estamos sozinhos.', 'Acostumado ao Extremo', 'Ao sofrer dano de fogo, frio ou mental, você pode gastar 1 PE para diminuir esse dano em 5. Cada novo uso na mesma cena custa 1 PE a mais.', 'M32 8 a17 17 0 1 0 .1 0 Z M22 22 H42 Q46 22 46 27 Q46 34 32 34 Q18 34 18 27 Q18 22 22 22 Z M18 40 L12 58 H52 L46 40 M26 48 H38'),
  o('Chef do Outro Lado', s(8), ['Ocultismo', 'Profissão'], 'Na cozinha comum você nunca brilhou. Depois de encontrar o paranormal, descobriu um talento proibido: preparar e comer o que não deveria existir.', 'Fome do Outro Lado', 'Partes de criaturas viram ingredientes (categoria I, meio espaço; uma criatura Pequena ou maior rende 1). Com uma ação de interlúdio e um ingrediente, faça Profissão (DT 15 + 1d20 rolado pelo mestre em segredo). Se passar, quem come recebe resistência 10 ao elemento da criatura; se falhar, fica vulnerável a ele. Dura até o fim da próxima cena. Cada refeição custa 1 ponto de Sanidade para sempre.', 'M12 32 H52 Q50 52 32 52 Q14 52 12 32 Z M22 26 Q18 20 22 14 M32 26 Q28 19 32 11 M42 26 Q38 20 42 14 M26 40 a3 3 0 1 0 .1 0 M38 40 a3 3 0 1 0 .1 0', 'Ocultismo e Profissão (cozinheiro).'),
  o('Colegial', s(9), ['Atualidades', 'Tecnologia'], 'Provas, amizades e dramas: essa era a sua vida até o paranormal aparecer. Você tem pouca estrada, mas aprendeu que a sua força está em quem anda com você.', 'Poder da Amizade', 'Escolha um personagem como melhor amigo. Em alcance médio dele, e trocando ao menos olhares, você recebe +2 em todos os testes de perícia. Se ele morrer, seu total de PE cai 1 para cada 5% de NEX até o fim da missão. Na próxima você pode escolher outro amigo.', 'M16 24 Q16 14 32 14 Q48 14 48 24 V54 H16 Z M24 14 Q24 7 32 7 Q40 7 40 14 M22 36 H42 V46 H22 Z M22 26 H42 M32 36 V40'),
  o('Cosplayer', s(9), ['Artes', 'Vontade'], 'Você dedicou a vida a criar a fantasia perfeita e aprendeu a seguir em frente quando ninguém entendia. Agora essa arte trabalha para a Ordem.', 'Não É Fantasia, É Cosplay!', 'Você pode usar Artes no lugar de Enganação para se disfarçar. Se o cosplay que está vestindo combina com o que você vai fazer, receba +2 no teste.', 'M14 18 Q32 26 50 18 Q52 42 32 54 Q12 42 14 18 Z M22 30 Q26 27 29 31 M35 31 Q38 27 42 30 M25 40 Q32 46 39 40'),
  o('Diplomata', s(9), ['Atualidades', 'Diplomacia'], 'Você vivia de conversa, acordo e bons contatos, até conhecer algo com que não dá para negociar. Hoje a sua agenda serve para combater o Outro Lado.', 'Conexões', 'Você recebe +2 em Diplomacia. Se puder falar com um conhecido que ajude, gaste 10 minutos e 2 PE para trocar um teste de uma perícia que ele domine por um de Diplomacia, até o fim da cena.', 'M8 30 L20 20 L32 26 L44 20 L56 30 M20 20 L16 40 L30 50 L34 46 M44 20 L48 40 L36 50 L24 40 M32 26 L24 34 Q28 38 34 33 L46 42'),
  o('Explorador', s(9), ['Fortitude', 'Sobrevivência'], 'História e geografia tiraram você de casa e puseram na trilha. O corpo endureceu com cada viagem, até a que cruzou com o paranormal.', 'Manual do Sobrevivente', 'Em testes para resistir a armadilhas, clima, doença, fome, sede, fumaça, sono, sufocamento ou veneno, inclusive paranormais, você pode gastar 2 PE para receber +5. No interlúdio, dormir em condição precária conta como normal para você.', 'M32 8 a24 24 0 1 0 .1 0 Z M42 22 L36 36 L22 42 L28 28 Z M32 12 V16 M32 48 V52 M12 32 H16 M48 32 H52'),
  o('Experimento', s(9), ['Atletismo', 'Fortitude'], 'Voluntário ou não, você foi cobaia. O que fizeram com o seu corpo não volta atrás: trouxe força, e também marcas que afastam as pessoas.', 'Mutação', 'Você recebe resistência a dano 2 e +2 em uma perícia à sua escolha que seja de Força, Agilidade ou Vigor. Em troca, sofre –1d20 em Diplomacia.', 'M24 8 H40 M27 8 V26 L14 50 Q12 56 18 56 H46 Q52 56 50 50 L37 26 V8 M20 40 H44 M27 47 a2 2 0 1 0 .1 0 M36 49 a2 2 0 1 0 .1 0'),
  o('Fanático por Criaturas', s(10), ['Investigação', 'Ocultismo'], 'Desde criança você procura os monstros dos documentários ruins. Um dia encontrou um de verdade, ou foi ele que encontrou você.', 'Conhecimento Oculto', 'Você pode identificar uma criatura com Ocultismo a partir de uma foto, um rastro ou outra pista. Se passar, descobre as características dela, mas não qual é. Sempre que identificar uma criatura, receba +2 em todos os testes contra ela até o fim da missão.', 'M26 10 a16 16 0 1 0 .1 0 Z M38 38 L54 54 M18 24 L22 20 L26 24 L30 20 L34 24 M20 32 Q26 36 32 32'),
  o('Fotógrafo', s(10), ['Artes', 'Percepção'], 'Você sempre viu o mundo por um visor, atrás do ângulo que ninguém viu. Numa das fotos apareceu algo que não estava lá.', 'Através da Lente', 'Em testes de Investigação, Percepção ou para achar pistas feitos por uma câmera ou analisando fotos, gaste 2 PE para receber +5. Andando com o olho na lente, seu deslocamento cai à metade.', 'M8 20 H20 L25 12 H39 L44 20 H56 V50 H8 Z M32 25 a10 10 0 1 0 .1 0 Z M48 26 H50'),
  o('Inventor Paranormal', s(10), ['Profissão', 'Vontade'], 'Chamaram você de cientista louco mais de uma vez. O Outro Lado virou o ingrediente que faltava nas suas máquinas.', 'Invenção Paranormal', 'Escolha um ritual de 1º círculo. Você tem um invento (categoria 0, 1 espaço) que faz esse ritual. Para ativar, use uma ação padrão (ou a do ritual, se for maior) e passe em Profissão, DT 15, +5 por uso na mesma missão. Se passar, o ritual sai na forma básica, sem gastar PE. Se falhar, o invento enguiça até você gastar uma ação de interlúdio consertando, o que também volta a DT para 15. O ritual pode mudar no começo de cada missão.', 'M32 20 a12 12 0 1 0 .1 0 Z M32 8 V16 M32 48 V56 M8 32 H16 M48 32 H56 M15 15 L21 21 M43 43 L49 49 M49 15 L43 21 M21 43 L15 49 M34 26 L29 33 H35 L30 39', 'Profissão (engenheiro) e Vontade.'),
  o('Jovem Místico', s(11), ['Ocultismo', 'Religião'], 'Fé, astros ou energia do universo: você enxerga o mundo por uma ligação que os outros não têm. Foi ela que abriu a porta para o paranormal.', 'A Culpa é das Estrelas', 'Escolha um número da sorte de 1 a 6. No começo de cada cena, você pode gastar 1 PE e rolar 1d6. Se sair o seu número, receba +2 em testes de perícia até o fim da cena. Se não sair, escolha mais um número para a próxima vez. Quando acertar, volta a ter um só.', 'M32 6 L38 24 L57 24 L42 35 L48 54 L32 42 L16 54 L22 35 L7 24 L26 24 Z M32 26 a5 5 0 1 0 .1 0'),
  o('Legista do Turno da Noite', s(11), ['Ciências', 'Medicina'], 'Quando todos vão embora, o necrotério é seu. Você aprendeu a ignorar os barulhos, até o dia em que um deles respondeu.', 'Luto Habitual', 'Cenas da rotina de um legista (ver uma morte, um cadáver, órgãos) causam só metade do dano mental em você. Em testes de Medicina para primeiros socorros ou necropsia, gaste 2 PE para receber +5.', 'M8 40 H56 M12 40 V52 M52 40 V52 M14 40 Q16 30 26 32 Q44 34 50 40 M16 30 a4 4 0 1 0 .1 0 M44 10 a8 8 0 1 0 6 13 a7 7 0 0 1 -6 -13'),
  o('Mateiro', s(12), ['Percepção', 'Sobrevivência'], 'Guia, biólogo de campo ou só alguém que prefere o mato. A natureza sempre foi a sua casa, e foi nela que o Outro Lado apareceu.', 'Mapa Celeste', 'Vendo o céu, você sempre sabe as direções e volta sem se perder a qualquer lugar em que já esteve. Em um teste de Sobrevivência, gaste 2 PE para rolar de novo e ficar com o melhor. No interlúdio, dormir em condição precária conta como normal.', 'M32 6 L18 26 H26 L14 42 H28 V56 H36 V42 H50 L38 26 H46 Z'),
  o('Mergulhador', s(12), ['Atletismo', 'Fortitude'], 'Por trabalho ou por gosto, você desceu mais fundo do que quase todo mundo. Um dia olhou para o abismo e ele olhou de volta.', 'Fôlego de Nadador', 'Você recebe +5 PV e segura a respiração por o dobro do seu Vigor em rodadas. Ao passar em Atletismo para nadar, avança o deslocamento inteiro, não a metade.', 'M12 20 H52 Q54 36 42 36 Q36 36 32 30 Q28 36 22 36 Q10 36 12 20 Z M52 22 V8 M18 26 H24 M20 46 a3 3 0 1 0 .1 0 M30 50 a4 4 0 1 0 .1 0 M42 44 a3 3 0 1 0 .1 0'),
  o('Motorista', s(13), ['Pilotagem', 'Reflexos'], 'Caminhão, aplicativo, moto, ambulância ou pista: você ganhava a vida dirigindo, até uma viagem terminar no lugar errado.', 'Mãos no Volante', 'Estar em um veículo em movimento não atrapalha os seus ataques. Pilotando, gaste 2 PE para receber +5 em um teste de Pilotagem ou de resistência.', 'M32 8 a24 24 0 1 0 .1 0 Z M32 26 a6 6 0 1 0 .1 0 Z M9 28 Q20 24 26 30 M55 28 Q44 24 38 30 M32 38 V56'),
  o('Nerd Entusiasta', s(13), ['Ciências', 'Tecnologia'], 'Jogos, RPG, ficção: quando um assunto pega você, só para depois de saber tudo. Essa teimosia chamou a atenção de quem estuda o paranormal.', 'O Inteligentão', 'O bônus que você recebe pela ação de interlúdio ler ganha mais um dado: de +1d6 para +2d6.', 'M8 26 H26 V38 Q17 44 8 38 Z M38 26 H56 V38 Q47 44 38 38 Z M26 30 H38 M14 14 H50 M20 14 V8 M44 14 V8 M22 52 H42'),
  o('Profetizado', s(13), ['Vontade'], 'Você sabe como vai morrer. A visão veio em sonhos, em sinais soltos, e nunca mais foi embora. Longe deles, nada assusta você.', 'Luta ou Fuga', 'Você recebe +2 em Vontade. Quando algo lembra a sua premonição, receba também 2 PE temporários até o fim da cena.', 'M8 32 Q32 8 56 32 Q32 56 8 32 Z M32 22 a10 10 0 1 0 .1 0 Z M32 26 V32 L36 35 M32 6 V10 M14 12 L17 16 M50 12 L47 16', 'Vontade e mais uma, ligada à sua premonição.'),
  o('Psicólogo', s(13), ['Intuição', 'Profissão'], 'Você estudou a mente para ajudar pessoas e descobriu que algumas aflições não nascem dentro delas.', 'Terapia', 'Você pode usar Profissão no lugar de Diplomacia. Uma vez por rodada, quando você ou um aliado em alcance curto falha ao resistir a um efeito que causa dano mental, gaste 2 PE para fazer um teste de Profissão e usar esse resultado no lugar.', 'M44 54 V44 Q54 38 54 26 Q52 8 32 8 Q12 8 12 28 L7 38 H13 V46 Q14 50 22 48 V54 M26 22 Q32 16 38 22 Q42 28 34 31 V35 M34 40 V41', 'Intuição e Profissão (psicólogo).'),
  o('Repórter Investigativo', s(13), ['Atualidades', 'Investigação'], 'Você corre atrás de histórias que valem ser contadas, confere cada fonte e não desiste. Uma dessas pautas não podia ser publicada.', 'Encontrar a Verdade', 'Você pode usar Investigação no lugar de Diplomacia para persuadir e mudar a atitude de alguém. Em um teste de Investigação, gaste 2 PE para receber +5.', 'M32 6 Q40 6 40 14 V28 Q40 36 32 36 Q24 36 24 28 V14 Q24 6 32 6 Z M16 26 Q16 44 32 44 Q48 44 48 26 M32 44 V56 M22 56 H42'),
  o('Ferido por Ritual', a(43), ['Ocultismo'], 'Sua vida era comum até um ritual atingir você. Do ferimento ficou uma marca, e a marca responde quando você chama.', 'Mácula Ritualística', 'Escolha o elemento do ritual que feriu você. Você aprende um ritual de 1º círculo desse elemento, que não conta no seu limite, e uma vez por cena pode conjurá-lo sem gastar PE (só a forma básica). Em troca, sofre –1d20 em testes de resistência contra efeitos desse elemento.', 'M32 6 L56 48 H8 Z M32 18 L26 32 L36 34 L30 46 M14 56 H50', 'Ocultismo e mais uma, pelo elemento: Fortitude (Sangue), Vontade (Morte ou Conhecimento) ou Reflexos (Energia).'),
  o('Transtornado Arrependido', a(43), ['Luta', 'Ocultismo'], 'Você andou com os Transtornados e acreditou que dor era caminho. Algo quebrou esse encanto, mas o Sangue ainda sussurra na sua carne.', 'Sofrimento de Sangue', 'Você recebe resistência a dano mental 2, mais 1 para cada dois rituais ou poderes de Sangue que tiver. As lembranças trazem pesadelos: sua condição de descanso é sempre um passo pior.', 'M32 6 Q48 28 48 40 Q48 56 32 56 Q16 56 16 40 Q16 28 32 6 Z M24 36 L40 50 M40 36 L24 50'),
];

// ---------- habilidades: [nome, texto] ou [nome, texto, nex]
const lst = (fonte, l) => l.map(([nome, txt, nex, af, el]) => ({ nome, nex: nex || '', txt, ...(af ? { af } : {}), ...(el ? { el } : {}), fonte }));
const treina = (per, mais, pre) => `Você passa a ser treinado em ${per}. Se já era, recebe +2 nela. ${mais ? mais + ' ' : ''}Pré-requisito: ${pre}.`;
export const HABS = {
  combatente: {
    'Poderes de Combatente': [
      ...lst(s(14), [
        ['Apego Angustiado', 'Morrendo, você não desmaia. Mas cada rodada terminada consciente nesse estado custa 2 pontos de Sanidade.'],
        ['Caminho para Forca', 'Ao usar sacrifício em uma perseguição, gaste 1 PE para dar +1d20 a mais aos outros. Ao chamar atenção em uma cena de furtividade, gaste 1 PE para baixar a visibilidade dos aliados próximos em 2, e não em 1.'],
        ['Ciente das Cicatrizes', 'Para achar pistas sobre armas ou ferimentos, inclusive em necropsias, você pode usar Luta ou Pontaria no lugar da perícia pedida. Pré-requisito: treinado em Luta ou Pontaria.'],
        ['Correria Desesperada', 'Seu deslocamento aumenta 3 m e você recebe +1d20 em testes para fugir em uma perseguição.'],
        ['Engolir o Choro', 'Condições não atrapalham os seus testes de Furtividade nem os de perícia para fugir.'],
        ['Instinto de Fuga', 'Quando começa uma perseguição ou cena parecida, você recebe +2 em todos os testes de perícia até o fim dela. Pré-requisito: treinado em Intuição.'],
        ['Mochileiro', 'Sua carga aumenta em 5 espaços e você aproveita uma vestimenta a mais. Pré-requisito: Vig 2.'],
      ]),
      ...lst(s(15), [
        ['Paranoia Defensiva', 'Uma vez por cena, gaste uma rodada e 3 PE. Você e cada aliado presente escolhem: +5 na Defesa contra o próximo ataque ou +5 em um teste de perícia até o fim da cena.'],
        ['Sacrificar os Joelhos', 'Uma vez por perseguição, ao fazer esforço extra, gaste 2 PE para passar no teste sem rolar. Pré-requisito: treinado em Atletismo.'],
        ['Sem Tempo, Irmão', 'Uma vez por cena de investigação, ao facilitar a investigação, você passa sem rolar, mas o mestre rola mais uma vez na tabela de eventos.'],
        ['Valentão', 'Você usa Força no lugar de Presença em Intimidação. Uma vez por cena, gaste 1 PE para assustar como ação livre.'],
      ]),
    ],
    'Agente Secreto': [
      ...lst(s(15), [['Carteirada', 'Escolha Diplomacia ou Enganação: você passa a ser treinado nela ou, se já era, recebe +2. No começo de cada missão você ganha documentos que abrem portas, permitem portar arma e assumir investigações. Eles não ocupam espaço.', '10%']]),
      ...lst(s(16), [['O Sorriso', 'Você recebe +2 em Diplomacia e Enganação. Se falhar em uma delas, gaste 2 PE para rolar de novo, uma vez por teste, e fique com o novo resultado. Uma vez por cena, você pode acalmar a si mesmo com Diplomacia.', '40%'], ['Método Investigativo', 'As investigações em que você está ganham 1 rodada de urgência. Quando o mestre rola um evento, gaste 2 PE para virar “sem evento”. Cada novo uso na cena custa 2 PE a mais.', '65%'], ['Multifacetado', 'Uma vez por cena, gaste 5 de Sanidade para ter até o fim dela todas as habilidades de até NEX 65% de uma trilha de combatente ou especialista. Não repita a trilha na mesma missão. Essa Sanidade só volta no fim da missão.', '99%']]),
    ],
    'Caçador': [
      ...lst(s(16), [['Rastrear o Paranormal', 'Você passa a ser treinado em Sobrevivência ou, se já era, recebe +2. Pode usar essa perícia no lugar de Ocultismo para identificar criaturas, e de Investigação e Percepção para achar rastros e pistas paranormais.', '10%'], ['Estudar Fraquezas', 'Com uma ação de interlúdio e uma pista ligada a um ser, você descobre uma informação útil sobre ele. Cada pista também dá +1 em testes de perícia contra ele até o fim da missão.', '40%']]),
      ...lst(s(17), [['Atacar das Sombras', 'Andar no deslocamento normal não atrapalha a sua Furtividade. Com arma silenciosa, atacar na mesma rodada custa só –1d20. Em cenas de furtividade, sua visibilidade começa 1 ponto abaixo.', '65%'], ['Estudar a Presa', 'Ao estudar as fraquezas de uma criatura ou cultista, torne esse tipo de ser a sua presa. Contra ele, você recebe +1d20 em testes de perícia, +1 na margem de ameaça e no multiplicador, e resistência a dano 5. Só uma presa por vez.', '99%']]),
    ],
    'Monstruoso': [
      ...lst(s(17), [['Ser Amaldiçoado', 'Você passa a ser treinado em Ocultismo ou, se já era, recebe +2. Escolha um elemento e cumpra uma etapa ritualística dele por dia; sem isso, sofre de fome e sede.\n\nSangue: resistência 5 a balístico e Sangue, faro e Vigor no dano do contra-ataque; –1d20 em Ciências e Intuição.\nMorte: resistência 5 a perfuração e Morte, imune a fadiga e Força somada nos PV; –1d20 em Diplomacia e Enganação.\nConhecimento: resistência 5 a balístico e Conhecimento, visão no escuro e Intelecto na Defesa; –1d20 em Atletismo e Acrobacia.\nEnergia: resistência 5 a corte, eletricidade, fogo e Energia, e Agilidade na resistência do bloqueio; –1d20 em Investigação e Percepção.', '10%']]),
      ...lst(s(18), [['Ser Macabro', 'A resistência da sua etapa sobe para 10 e a penalidade nas perícias para –2d20.\n\nSangue: Força pode calcular seus PE; ação de movimento e PE (até a sua Força) para recuperar 1d8 PV por PE.\nMorte: +1d20 em Intimidação, Vigor pode calcular seus PE, e você só morre no quarto turno morrendo.\nConhecimento: +1 em Intelecto, que pode calcular seus PE e servir para Enganação.\nEnergia: Agilidade pode calcular seus PE; ao acertar corpo a corpo, gaste PE (até a sua Agilidade) para +1d6 de Energia por PE.', '40%']]),
      ...lst(s(19), [['Ser Assustador', 'A resistência sobe para 15 e sua Presença cai 1 para sempre.\n\nSangue: 50% de chance de ignorar o dano extra de críticos e ataques furtivos, e uma mordida (1d8, perfuração), que pode dar um ataque extra por 1 PE.\nMorte: morrendo, teste de Vigor (DT 15) no começo do turno para acordar com 1 PV; crítico ou derrubar um inimigo devolve 2 PE.\nConhecimento: abra mão de uma perícia treinada para ganhar dados de bônus iguais ao seu Intelecto, um por teste, até o fim da cena.\nEnergia: a resistência vale também para químico, e você tira PE de fontes elétricas (1d4, 2d4 ou 4d4).', '65%']]),
      ...lst(s(20), [['Ser Aterrorizante', 'Os efeitos da etapa ficam permanentes, a resistência sobe para 20 e você conta como criatura paranormal.\n\nSangue: –1 em Intelecto, +1 em Força, a mordida cura 5 PV e você aprende Forma Monstruosa.\nMorte: –1 em Presença, +1 em Vigor, imune a dano de Morte, volta à vida no dia seguinte (menos se cair por fogo ou Energia) e aprende Fim Inevitável.\nConhecimento: –1 em Força, +1 em Intelecto, Percepção às Cegas e um ritual de Conhecimento de 4º círculo.\nEnergia: –1 em Força, +1 em Agilidade, paira com 12 m de deslocamento, atravessa frestas e aprende Deflagração de Energia, mas não usa mais itens vestidos.', '99%']]),
    ],
  },
  especialista: {
    'Poderes de Especialista': [
      ...lst(s(22), [
        ['Acolher o Terror', 'Você pode se entregar ao medo uma vez a mais por sessão.'],
        ['Contatos Oportunos', 'Com uma ação de interlúdio, chame um contato local: um aliado do tipo que quiser, até o fim da missão. Um por vez. Pré-requisito: treinado em Crime.'],
        ['Disfarce Sutil', 'Ao se disfarçar com Enganação, gaste 1 PE para fazer em uma ação completa e sem kit. Com o kit, receba +5. Pré-requisitos: Pre 2, treinado em Enganação.'],
        ['Esconderijo Desesperado', 'Andar no deslocamento normal não atrapalha a sua Furtividade. Em cenas de furtividade, passar no teste para se esconder baixa a sua visibilidade em 2.'],
        ['Especialista Diletante', 'Aprenda um poder de outra classe, menos de trilha ou paranormal, cumprindo os pré-requisitos. Pré-requisito: NEX 30%.'],
        ['Flashback', 'Escolha uma origem que não seja a sua. Você recebe o poder dela. Pegue o poder na aba Origens da lista.'],
        ['Leitura Fria', 'Uma vez por interlúdio, observe uma pessoa por alguns minutos e faça três perguntas pessoais sobre ela. Cada uma que o mestre não responder dá 2 PE temporários até o fim da missão. Uma vez por pessoa. Pré-requisito: treinado em Intuição.'],
        ['Mãos Firmes', 'Em testes de Furtividade para se esconder ou mexer em algo sem ser notado, gaste 2 PE para receber +1d20. Pré-requisito: treinado em Furtividade.'],
      ]),
      ...lst(s(23), [
        ['Plano de Fuga', 'Você usa Intelecto no lugar de Força para criar obstáculos em uma perseguição. Uma vez por cena, gaste 2 PE para conseguir sem rolar.'],
        ['Remoer Memórias', 'Uma vez por cena, em um teste de Intelecto ou Presença, gaste 2 PE para trocá-lo por um teste de Intelecto com DT 15. Pré-requisito: Int 1.'],
        ['Resistir à Pressão', 'Uma vez por cena de investigação, gaste 5 PE: a urgência ganha 1 rodada e, nela, todos recebem +2 em testes de perícia. Pré-requisito: treinado em Investigação.'],
      ]),
    ],
    'Bibliotecário': lst(s(23), [
      ['Conhecimento Prático', 'Em um teste de perícia, menos Luta e Pontaria, gaste 2 PE para usar Intelecto como atributo. Se você já tem Conhecimento Aplicado, ele passa a custar 1 PE a menos.', '10%'],
      ['Leitor Contumaz', 'Os dados do bônus da ação ler viram d8 e valem para qualquer perícia. Ao usar esse bônus, gaste 2 PE para somar mais um dado.', '40%'],
      ['Rato de Biblioteca', 'Em um lugar cheio de livros, gaste alguns minutos (ou uma rodada de investigação) para receber os benefícios de ler ou revisar caso. Uma vez por cena.', '65%'],
      ['A Força do Saber', 'Seu Intelecto aumenta 1 e é somado no seu total de PE. Escolha uma perícia: ela passa a usar Intelecto.', '99%'],
    ]),
    'Perseverante': lst(s(24), [
      ['Soluções Improvisadas', 'Gaste 2 PE para rolar de novo um dos dados de um teste que acabou de fazer e ficar com o melhor. Uma vez por teste.', '10%'],
      ['Fuga Obstinada', 'Você recebe +1d20 em testes para fugir de um inimigo. Sendo a presa em uma perseguição, aguenta até 4 falhas.', '40%'],
      ['Determinação Inquestionável', 'Uma vez por cena, com uma ação padrão e 5 PE, livre-se de uma condição de medo, mental ou de paralisia.', '65%'],
      ['Só Mais um Passo...', 'Uma vez por rodada, quando um dano levaria você a 0 PV, gaste 5 PE para ficar com 1 PV. Não vale contra dano massivo.', '99%'],
    ]),
    'Muambeiro': lst(s(25), [
      ['Mascate', 'Você passa a ser treinado em Profissão (armeiro, engenheiro ou químico) e carrega 5 espaços a mais. A DT para fabricar itens improvisados cai 10, e não 5.', '10%'],
      ['Fabricação Própria', 'Você fabrica itens mundanos na metade do tempo: uma ação de manutenção rende duas munições, explosivos ou consumíveis, ou uma arma, proteção ou equipamento geral.', '40%'],
      ['Laboratório de Campo', 'Você passa a ser treinado em Profissão (armeiro, engenheiro ou químico) ou, se já era, recebe +5. Pode fabricar e consertar itens paranormais em campo, com três ações de interlúdio.', '65%'],
      ['Achado Conveniente', 'Com uma ação completa e 5 PE, tire da mochila um item de até categoria III que não seja paranormal. Ele funciona até o fim da cena.', '99%'],
    ]),
  },
  ocultista: {
    'Poderes de Ocultista': [
      ...lst(s(26), [
        ['Deixe os Sussurros Guiarem', 'Uma vez por cena, gaste 2 PE e uma rodada para receber +2 em testes de perícia de investigação até o fim da cena. Enquanto durar, cada teste de perícia que falhar custa 1 de Sanidade.'],
        ['Domínio Esotérico', 'Ao conjurar, você pode usar dois catalisadores diferentes no mesmo ritual. Pré-requisito: Int 3.'],
        ['Estalos Macabros', 'Para distrair alguém ou fintar, gaste 1 PE para usar Ocultismo no lugar da perícia pedida. Contra pessoa ou animal, receba +5.'],
        ['Minha Dor me Impulsiona', 'Tendo perdido ao menos 5 PV, gaste 1 PE para somar 1d6 em um teste de Acrobacia, Atletismo ou Furtividade. Pré-requisito: Vig 2.'],
        ['Nos Olhos do Monstro', 'Gaste uma rodada e 3 PE encarando uma criatura paranormal para receber +5 em testes contra ela, menos de ataque, até o fim da cena.'],
        ['Olhar Sinistro', 'Você usa Presença no lugar de Intelecto em Ocultismo e pode coagir com essa perícia. Pré-requisito: Pre 1.'],
        ['Sentido Premonitório', 'Gaste 3 PE, e 1 PE por rodada para manter, para sentir o que vai acontecer uma rodada antes: o fim da urgência, os eventos da investigação e as ações dos inimigos em furtividade e perseguição. Não funciona em combate.'],
        ['Sincronia Paranormal', 'Com uma ação padrão e 2 PE, ligue sua mente a pessoas em alcance médio que já sobreviveram ao paranormal com você. A cada rodada, distribua entre elas dados de bônus iguais à sua Presença, para perícias de Intelecto ou Presença. Manter custa 1 PE por rodada. Pré-requisito: Pre 2.'],
      ]),
      ...lst(s(27), [['Traçado Conjuratório', 'Com 1 PE e uma ação completa, desenhe um símbolo no chão (1,5 m). Dentro dele, você recebe +2 em Ocultismo, em testes de resistência e na DT dos seus rituais. Dura até o fim da cena.']]),
      ...lst(a(44), [
        ['Acostumado à Maldição de <Elemento>', 'Escolha um elemento, menos Medo. Falhar em testes por causa do preço de itens amaldiçoados dele não custa mais Sanidade. Pré-requisitos: Int 2 e conjurar ritual de 2º círculo do elemento.'],
        ['Ritual Intenso', 'Você soma a sua Presença no dano e na cura dos seus rituais. Pré-requisito: Pre 2.'],
        ['Saúde Sobrenatural', 'Uma vez por cena, com uma ação de movimento e 3 PE, receba PV temporários iguais a 10 vezes a sua Presença até o fim da cena. Pré-requisitos: Int 2, Pre 2 e conjurar ritual de 1º círculo.'],
        ['Reter Ritual de Combate', 'Um ritual com duração retida que atrapalha um alvo pode virar “cena” quando ele sai da linha de efeito. Se uma condição faria você parar de reter, gaste uma reação e 1 PE por ritual para o mesmo. Só com a regra opcional de reter rituais. Pré-requisitos: Int 2 e conjurar ritual de 1º círculo.'],
      ]),
    ],
    'Exorcista': [
      ...lst(s(27), [['Revelação do Mal', 'Você passa a ser treinado em Religião ou, se já era, recebe +2. Pode usar essa perícia no lugar de Ocultismo, e de Investigação e Percepção para notar seres e pistas paranormais.', '10%'], ['Poder da Fé', 'Você passa a ser veterano em Religião ou, se já era, recebe +1d20 nela. Ao falhar em um teste de resistência, gaste 2 PE para repetir com Religião e fique com o novo resultado.', '40%'], ['Parareligiosidade', 'Ao conjurar, gaste 2 PE a mais para somar o efeito de um catalisador à sua escolha.', '65%']]),
      ...lst(s(28), [['Chagas da Resistência', 'Quando a sua Sanidade chegaria a 0, gaste 10 PV para ficar com 1.', '99%']]),
    ],
    'Possuído': lst(s(28), [
      ['Poder Não Desejado', 'Todo poder de ocultista que você receberia vira Transcender. Em troca, você tem pontos de possessão (PP): 3, mais 2 por Transcender. Por turno, pode gastar até a sua Presença em PP; cada um devolve 10 PV ou 2 PE. Dormir no interlúdio recupera 1 PP.', '10%'],
      ['As Sombras Dentro de Mim', 'Dormir recupera 2 PP. Gaste 2 PE para deixar a Entidade mover o seu corpo: +1d20 em Acrobacia, Atletismo e Furtividade por uma rodada e menos visibilidade em cenas de furtividade.', '40%'],
      ['Ele Me Ensina', 'Escolha: transcender ou receber o primeiro poder de outra trilha de ocultista.', '65%'],
      ['Tornamo-nos Um', 'Conforme o elemento da sua afinidade, por 6 PE.\n\nSangue: uma vez por rodada, recupera 50 PV; até o próximo turno, o treino em perícias de Força e Vigor e em Intimidação vira +35, e o das outras de Presença vira –10.\nMorte: uma vez por rodada, ganha um turno extra no fim da rodada.\nConhecimento: uma vez por cena, ganha um poder qualquer até o fim dela, com teste de Vontade para não perder Sanidade.\nEnergia: uma vez por rodada, teletransporta-se em alcance médio.', '99%'],
    ]),
    'Parapsicólogo': lst(s(29), [
      ['Terapia', 'Você pode usar Profissão no lugar de Diplomacia. Uma vez por rodada, quando você ou um aliado em alcance curto falha ao resistir a dano mental, gaste 2 PE para usar um teste de Profissão no lugar. Se você já tinha essa habilidade, ela custa 1 PE a menos e dá +2 em Profissão. Para esta trilha é preciso ser treinado em Profissão (psicólogo).', '10%'],
      ['Palavras-chave', 'Ao passar em um teste para acalmar, gaste PE até o seu limite: a pessoa recupera 1 de Sanidade por PE.', '40%'],
      ['Reprogramação Mental', 'Com 5 PE e uma ação de interlúdio sua e da outra pessoa, ela recebe até o próximo interlúdio um poder geral, da própria classe ou o primeiro de outra trilha.', '65%'],
      ['A Sanidade Está Lá Fora', 'Com uma ação de movimento e 5 PE, tire todas as condições de medo e mentais de alguém ao seu lado, ou de você.', '99%'],
    ]),
    'Maledictólogo': lst(a(45), [
      ['Identificação Macabra', 'Em testes para identificar rituais ou itens amaldiçoados, gaste 1 PE para somar 1d10. Identificar um item em uma ação completa custa só –1d20.', '10%'],
      ['Compreensão de Maldições', 'Com uma ação de interlúdio e 3 PE, estude um item amaldiçoado e teste Ocultismo (DT 10 + 5 por categoria). Se falhar, perde 2d4+2 de Sanidade e não tenta de novo com ele. Se passar, perde 1d4+1 e o item é consumido: você aprende o ritual dele ou passa as maldições para outro item ou para uma tatuagem.', '40%'],
      ['Reproduzir Maldição', 'Com uma ação de interlúdio e 3 PE você memoriza uma maldição que conhece. Com outra, e mais 3 PE, tenta colocá-la em um item: Ocultismo (DT 10 + 5 por categoria). Se falhar, perde 2d8+2 de Sanidade; se passar, perde 1d8+1 e a maldição dura até o fim da missão.', '65%'],
      ['Maldição Suprema', 'Ao reproduzir uma maldição, trate o item como se fosse três categorias abaixo.', '99%'],
    ]),
  },
  gerais: [
    ...lst(s(33), [
      ['Acrobático', treina('Acrobacia', 'Terreno difícil não reduz o seu deslocamento nem impede investidas.', 'Agi 2')],
      ['Ás do Volante', treina('Pilotagem', 'Uma vez por rodada, quando o veículo que você pilota sofre dano, passe em Pilotagem contra o ataque ou a DT para evitar.', 'Agi 2')],
      ['Atlético', treina('Atletismo', 'Seu deslocamento aumenta 3 m.', 'For 2')],
      ['Atraente', 'Você recebe +5 em Artes, Diplomacia, Enganação e Intimidação contra quem possa se sentir atraído por você. Pré-requisito: Pre 2.'],
      ['Dedos Ágeis', treina('Crime', 'Você arromba com uma ação padrão, furta com uma ação livre (uma vez por rodada) e sabota com uma ação completa.', 'Agi 2')],
      ['Detector de Mentiras', treina('Intuição', 'Quem tenta mentir para você sofre –10 em Enganação.', 'Pre 2')],
      ['Especialista em Emergências', treina('Medicina', 'Você aplica cicatrizantes e medicamentos com uma ação de movimento e, uma vez por rodada, saca um deles como ação livre.', 'Int 2')],
      ['Estigmado', 'Quando um efeito de medo causa dano mental, você pode perder a mesma quantidade em PV no lugar.'],
      ['Foco em Perícia', 'Escolha uma perícia, menos Luta e Pontaria. Você rola +1d20 nela. Pode pegar de novo para outras. Pré-requisito: treinado na perícia.'],
      ['Inventário Organizado', 'Você soma o Intelecto no limite de espaços, e itens de meio espaço ocupam só um quarto. Pré-requisito: Int 2.'],
    ]),
    ...lst(s(34), [
      ['Informado', treina('Atualidades', 'Com o aval do mestre, pode usar Atualidades no lugar de outra perícia em testes sobre informação.', 'Int 2')],
      ['Interrogador', treina('Intimidação', 'Você coage com uma ação padrão, uma vez por cena por pessoa.', 'For 2')],
      ['Mentiroso Nato', treina('Enganação', 'A penalidade por mentiras absurdas cai para –1d20.', 'Pre 2')],
      ['Observador', treina('Investigação', 'Você soma o Intelecto em Intuição.', 'Int 2')],
      ['Pai de Pet', treina('Adestramento', 'Seu bicho de estimação é um aliado que dá +2 em duas perícias à sua escolha, menos Luta e Pontaria.', 'Pre 2')],
    ]),
    ...lst(s(35), [
      ['Palavras de Devoção', treina('Religião', 'Uma vez por cena, com 3 PE e uma ação completa, faça uma oração com até o dobro da sua Presença em pessoas: todas recebem resistência a dano mental 5 até o fim da cena.', 'Pre 2')],
      ['Persuasivo', treina('Diplomacia', 'A penalidade por pedir algo custoso ou perigoso diminui 5.', 'Pre 2')],
      ['Parceiro', 'Você tem um amigo fiel que é um aliado do tipo que quiser. Se perder o parceiro, precisa de uma folga da Ordem para ter outro. Pré-requisitos: treinado em Diplomacia, NEX 30%.'],
      ['Pensamento Tático', treina('Tática', 'Ao passar em um teste para analisar terreno, você e os aliados em alcance médio ganham uma ação de movimento a mais na primeira rodada do próximo combate ali.', 'Int 2')],
      ['Personalidade Esotérica', treina('Ocultismo', 'Você também recebe +3 PE.', 'Int 2')],
      ['Pesquisador Científico', treina('Ciências', 'Pode usar Ciências para identificar criaturas e animais.', 'Int 2')],
      ['Proativo', treina('Iniciativa', 'Tirando 19 ou 20 em um dado da Iniciativa, você ganha uma ação padrão a mais no primeiro turno.', 'Agi 2')],
      ['Provisões de Emergência', 'Uma vez por missão, com uma ação de interlúdio, busque seu esconderijo e receba equipamentos novos conforme a sua patente.'],
      ['Racionalidade Inflexível', 'Você usa Intelecto no lugar de Presença em Vontade e no cálculo dos PE. Pré-requisito: Int 3.'],
    ]),
    ...lst(s(36), [
      ['Rato de Computador', treina('Tecnologia', 'Você hackeia, localiza arquivo ou opera dispositivo com uma ação completa. Uma vez por cena de investigação, com um computador, procura pistas sem gastar a rodada.', 'Int 2')],
      ['Resposta Rápida', treina('Reflexos', 'Ao falhar em Percepção para não ficar desprevenido, gaste 2 PE para tentar de novo com Reflexos.', 'Agi 2')],
      ['Talentoso', treina('Artes', 'Ao impressionar com Artes, o bônus cresce 1 para cada 5 pontos acima da DT.', 'Pre 2')],
      ['Teimosia Obstinada', treina('Vontade', 'Contra condições mentais ou algo que mude a sua atitude, gaste 2 PE para receber +5.', 'Pre 2')],
      ['Tenacidade', treina('Fortitude', 'Morrendo, mas consciente, faça Fortitude (DT 20, +10 por teste na cena) como ação livre para deixar de morrer.', 'Vig 2')],
      ['Sentidos Aguçados', treina('Percepção', 'Você não fica desprevenido contra quem não vê e, ao errar por camuflagem, rola de novo a chance de falha.', 'Pre 2')],
      ['Sobrevivencialista', treina('Sobrevivência', 'Você recebe +2 para resistir ao clima, e terreno difícil natural não atrapalha.', 'Int 2')],
      ['Sorrateiro', treina('Furtividade', 'Mover-se normalmente ou seguir alguém em lugar aberto não penaliza a sua Furtividade.', 'Agi 2')],
      ['Vitalidade Reforçada', 'Você recebe +1 PV para cada 5% de NEX e +2 em Fortitude. Pré-requisito: Vig 2.'],
      ['Vontade Inabalável', 'Você recebe +1 PE para cada 10% de NEX e +2 em Vontade. Pré-requisito: Pre 2.'],
    ]),
    ...lst(a(46), [
      ['<Habilidade> Aprimorada', 'Escolha uma habilidade ou um ritual com DT: a DT aumenta 2. Pode pegar duas vezes para o mesmo, somando 5.'],
      ['Cicatrizes Expostas', 'Com uma ação de movimento você mostra a sua cicatriz. Até o fim da cena, causa +1d8 de dano do mesmo tipo, mas sofre –1d20 em Vontade e no que pede calma. Vale também se outra pessoa mostrar. Pré-requisito: ter cicatrizes.'],
      ['Instintos Urbanos', treina('Crime', 'Ao entrar em um lugar fechado, faça Crime (DT 20) para achar a melhor saída: ao fugir por ela, você ganha uma ação de movimento no primeiro turno e +2 na Defesa. Se não houver saída, receba +2 na Defesa ali dentro.', 'Agi 2')],
      ['Curiosidade Oculta', treina('Ocultismo', 'Em um teste de Vontade, gaste 2 PE para usar Ocultismo.', 'Int 2')],
      ['Especialista Esotérico', 'Ao conjurar, você pode usar três catalisadores diferentes no mesmo ritual. Pré-requisitos: Int 3, conjurar ritual de 2º círculo e Domínio Esotérico.'],
    ]),
  ],
  paranormal: {
    Sangue: [
      ...lst(s(46), [['Espreitar da Besta', 'Você se move como um predador: +5 em Furtividade. Caçando em uma perseguição, pode usar Furtividade no lugar de Atletismo. Em cenas de furtividade, ações discretas não custam –1d20.', '', 'o bônus em Furtividade sobe para +10.', 'SANGUE'], ['Instintos Sanguinários', 'Você recebe visão no escuro e faro.', '', 'você não pode ser flanqueado nem fica desprevenido, e recebe +5 para resistir a armadilhas.', 'SANGUE']]),
      ...lst(a(47), [
        ['Ferro Maculado', 'Ao atacar com arma de disparo ou de fogo, gaste 2 PV para amaldiçoar a munição: +1d6 de dano de Sangue, que também multiplica no crítico.', '', 'o dano vira +1d8.', 'SANGUE'],
        ['Sangue Corrosivo', 'Com uma ação de movimento e 1 PE, até o fim da cena, quem machucar você de perto sofre 1d10 de dano de Sangue.', '', 'o dano vira 2d10.', 'SANGUE'],
        ['Placas Sanguinolentas', 'Ao conjurar um ritual de Sangue, receba na Defesa um bônus igual ao círculo dele até o seu próximo turno. Pré-requisito: conjurar ritual de Sangue.', '', 'o bônus é o círculo +2.', 'SANGUE'],
        ['Sangue Prazeroso', 'Enquanto estiver machucado, você recebe resistência a dano 5. Pré-requisito: Sangue 1.', '', 'uma vez por cena, machucado, receba também 20 PV temporários.', 'SANGUE'],
      ]),
    ],
    Morte: lst(s(46), [
      ['Antecipar Vitalidade', 'Em um teste, acumule uma carga para somar +1d20. O máximo de cargas é o seu Vigor. Enquanto tiver cargas, dormir no interlúdio tira uma delas em vez de recuperar PV.', '', 'o limite aumenta 2 e dormir tira 2 cargas.', 'MORTE'],
      ['Aura de Pavor', 'Com uma ação de movimento e 2 PE, deixe uma pessoa ou animal em alcance médio apavorado (Vontade reduz para abalado) até o fim da cena. Uma vez por dia em cada alvo.', '', 'a DT aumenta 5 e você escolhe quantos alvos quiser.', 'MORTE'],
    ]),
    Conhecimento: lst(s(46), [
      ['Absorver Conhecimento', 'Segurando uma fonte escrita, gaste 1 PE e uma ação completa para fazer uma pergunta a ela. Se a resposta estiver lá, você descobre. Junto da ação ler, o dado de bônus sobe um passo.', '', 'rituais de Conhecimento em uma pessoa que você possa tocar custam 1 PE a menos.', 'CONHECIMENTO'],
      ['Apatia Herege', 'Em um teste contra uma condição de medo, gaste 2 PE para rolar de novo e fique com o segundo resultado. Pré-requisito: Conhecimento 1.', '', 'use depois de saber se passou e fique com o melhor.', 'CONHECIMENTO'],
    ]),
    Energia: lst(s(47), [
      ['Conexão Empática', 'Com uma ação completa e 2 PE, toque um aparelho ligado e converse com ele até o fim da cena. Ele só conhece o que tem registrado, e dá para convencê-lo com Diplomacia. Pré-requisito: Energia 1.', '', '+5 em perícias de Intelecto ou Presença com o aparelho.', 'ENERGIA'],
      ['Valer-se do Caos', 'Em um teste, receba +1d20. Se falhar, ou se esse dado extra tirar 5 ou menos, você perde 1d4 de Sanidade.', '', 'só perde se falhar ou se o dado extra tirar 1 ou 2.', 'ENERGIA'],
    ]),
  },
};

// ---------- itens
const arma = (nome, sub, cat, esp, dano, crit, alc, tipo, mun, txt, fonte = s(37), mais = []) => ({ nome, stats: [['Dano', dano], ['Crítico', crit], ...(alc ? [['Alcance', alc]] : []), ['Tipo', tipo], ...(mun ? [['Munição', mun]] : []), ...mais], sub, cat, esp: String(esp), txt, fonte });
const it = (nome, sub, cat, esp, txt, fonte, el) => ({ nome, stats: [], sub, cat, esp: String(esp), txt, ...(el ? { el } : {}), fonte });
const caseiro = (nome, sub, cat, esp, txt) => it(nome, sub, cat, esp, 'Item homebrew, criado para esta campanha. Não é de nenhum livro.\n\n' + txt, CASEIRO);
const AC = 'Acessórios', OPR = 'Itens Operacionais', EX = 'Explosivos', PAR = 'Itens Paranormais', MED = 'Medicamentos';
const cata = (nome, txt) => it(`Catalisador ${nome}`, PAR, 'I', 0.5, `Componente alterado pelo Outro Lado, feito para um elemento. Precisa estar empunhado e é gasto ao conjurar. Só um por ritual.\n\n${txt}`, s(44));
const remedio = (nome, txt) => it(nome, MED, 'I', 0.5, `Uma ação padrão para aplicar em você ou em alguém ao lado.\n\n${txt}`, s(43));
export const ITENS = {
  armas: [
    arma('Pregador Pneumático', 'Armas Simples - Arma de Disparo - Uma Mão, conta como arma de fogo', '0', 1, '1d4', 'x4', 'Curto', 'Perfuração', '', 'Ferramenta que dispara pregos sob pressão. Conta como arma de fogo para os seus poderes. O rolo de pregos dura a missão inteira.'),
    arma('Estilingue', 'Armas Simples - Arma de Disparo - Duas Mãos', '0', 1, '1d4', 'x2', 'Curto', 'Impacto', '', 'Soma a Força no dano. As bolinhas duram a missão inteira. Também lança granadas em alcance longo.'),
    arma('Revólver Compacto', 'Armas Simples - Arma de Fogo - Leve', 'I', 1, '2d4', '19/x3', 'Curto', 'Balístico', 'Balas Curtas', 'Pequeno e fácil de esconder. Para quem é treinado em Crime, não ocupa espaço.'),
    arma('Baioneta', 'Armas Táticas - Corpo a Corpo - Leve', '0', 1, '1d4', '19', '', 'Perfuração', '', 'Com uma ação de movimento, prenda em uma arma de fogo de duas mãos: vira uma arma ágil de duas mãos com dano 1d6, e os tiros sofrem –1d20.'),
    arma('Faca Tática', 'Armas Táticas - Corpo a Corpo - Leve', 'I', 1, '1d6', '19', 'Curto', 'Corte', '', 'Ágil e boa de arremessar. Dá +2 no ataque do contra-ataque. Ao bloquear, gaste 2 PE e quebre a faca para segurar mais 20 de dano.'),
    arma('Gancho de Carne', 'Armas Táticas - Corpo a Corpo - Leve', '0', 1, '1d4', 'x4', '', 'Perfuração', '', 'Preso a uma corda ou corrente, alcança 4,5 m e passa a ocupar 2 espaços.'),
    arma('Bastão Policial', 'Armas Táticas - Corpo a Corpo - Uma Mão', 'I', 1, '1d6', 'x2', '', 'Impacto', '', 'Ágil. Ao usar a esquiva com ele, você recebe +1 na Defesa.'),
    arma('Picareta', 'Armas Táticas - Corpo a Corpo - Uma Mão', '0', 1, '1d6', 'x4', '', 'Perfuração', '', 'Ferramenta de mineração que também fura gente.'),
    arma('Shuriken', 'Armas Táticas - Arma de Arremesso', 'I', 0.5, '1d4', 'x2', 'Curto', 'Perfuração', '', 'Um pacote dura duas cenas. Para veteranos em Pontaria: uma vez por rodada, 1 PE por um ataque a mais no mesmo alvo.'),
    arma('Pistola Pesada', 'Armas Táticas - Arma de Fogo - Uma Mão', 'I', 1, '2d8', '18', 'Curto', 'Balístico', 'Balas Curtas', 'Calibre maior e coice forte. Com uma mão só, –1d20 no ataque.'),
    arma('Espingarda de Cano Duplo', 'Armas Táticas - Arma de Fogo - Duas Mãos', 'II', 2, '4d6', 'x3', 'Curto', 'Balístico', 'Cartuchos', 'Dois canos, dois gatilhos. Disparando os dois no mesmo alvo, –1d20 no ataque e 6d6 de dano. Recarregar custa uma ação de movimento.'),
  ],
  geral: [
    // criados pela mesa, fora de qualquer livro. O texto diz isso e a etiqueta também
    caseiro('Pastilhas Calmantes', MED, '0', 1, 'Pastilhas de efeito calmante distribuídas aos agentes da Ordem para aliviar pequenas perturbações mentais e ajudar a recuperar a compostura.\n\nConsumível. Ação de movimento: recupera 1d3+1 de Sanidade.\n\nSó servem para manter a calma em situações complicadas. Não tiram ninguém do “enlouquecendo”.\n\nNo máximo 2 por cena. Depois da segunda, só voltam a fazer efeito em um interlúdio em que o personagem descanse.'),
    caseiro('Calmante Médio', MED, 'I', 1, 'Medicamento desenvolvido pela Ordo Realitas para amenizar os efeitos psicológicos da exposição ao paranormal. Estabiliza o estado emocional do agente e reduz pânico, pensamentos intrusivos e perturbações mentais.\n\nItem operacional, consumível. Ação padrão, alcance pessoal ou toque, instantâneo: recupera 2d4+2 de Sanidade e tira quem recebe do “enlouquecendo”. Também pode ser dado a um aliado ao lado, mesmo que ele esteja enlouquecendo.\n\nSó uma vez por cena.\n\nEfeito colateral: quando a cena acaba, –1d20 em testes de precisão (Pontaria) e em testes de Força, até o fim da cena seguinte.'),
    caseiro('Calmante Pesado', MED, 'III', 2, 'Uma seringa com uma substância estranha, esverdeada e amarela, feita pela Ordem para os agentes que mais se perdem no meio do caos.\n\nConsumível. Ação padrão, alcance pessoal ou toque, instantâneo: recupera 2d12+5 de Sanidade e tira quem recebe do “enlouquecendo”.\n\nSó uma vez por cena, e depois é preciso um interlúdio em que o personagem descanse.\n\nImunidade: o corpo se acostuma. Depois de 3 usos, o calmante para de fazer efeito nessa pessoa.\n\nEfeitos colaterais: –2d20 e –5 em testes físicos (Força, Agilidade e Vigor) e de precisão até o fim da cena. No fim do dia, a pessoa fica exausta: debilitada, lenta e vulnerável.'),
    caseiro('Aplicador de Adrenalina', MED, 'I', 1, 'Medicamento consumível. Ação padrão, em você ou em um ser ao lado. Até o fim da cena: 2d8+2 PV temporários, +3 m de deslocamento e +2 em testes de Força, Agilidade e Vigor.\n\nEfeito colateral: quando o efeito termina, a pessoa fica fatigada durante uma cena, ou seja, fraca e vulnerável.'),
    caseiro('Lampião Antigo', OPR, '0', 1, 'Lampião de metal com proteção de vidro, alimentado por óleo. A chama amarelada ajuda a explorar e investigar lugares abandonados.\n\nAção de movimento para acender. Ilumina 9 m de raio na escuridão comum, mas não dissipa escuridão paranormal. Ocupa uma mão enquanto é carregado, ou pode ficar no chão. O óleo dura três cenas. Defesa do lampião: 10.\n\nExplosão: se for atingido por um disparo enquanto está aceso, é destruído em uma pequena explosão. Em 1,5 m de raio, 2d4 de fogo (Reflexos DT 15 reduz à metade). Quem falhar fica em chamas: 1d6 de fogo por rodada até apagar com uma ação padrão. Apagado, ele é destruído sem explodir.'),
    it('Amuleto Sagrado', AC, '0', 1, 'Um objeto da sua fé. +2 em Religião e Vontade.', s(39)),
    it('Celular', AC, '0', 1, 'Foto, vídeo, internet e ligação. Com internet, +2 em testes para conseguir informação. Ilumina um cone de 4,5 m.', s(39)),
    it('Chave de Fenda Universal', AC, '0', 1, '+2 em testes para criar ou consertar objetos, ou quando ela ajudar no que você faz.', s(39)),
    it('Chaves', AC, '0', 1, 'Jogar o molho para distrair alguém dá +2 em Furtividade na mesma rodada.', s(39)),
    it('Documentos Falsos', AC, 'I', 1, '+2 em Diplomacia, Enganação e Intimidação para se passar pela pessoa dos documentos.', s(39)),
    it('Manual Operacional', AC, 'I', 1, 'Existe um para cada perícia. Lendo no interlúdio, você usa a perícia como treinado até o próximo. Com a modificação Aprimorado, dá +5. Um manual por vez.', s(39)),
    it('Notebook', AC, '0', 2, 'Com internet, +2 em testes para conseguir informação. Ao relaxar no interlúdio, recupera 1 de Sanidade a mais.', s(39)),
    it('Dinamite', EX, 'I', 1, 'Ação padrão para acender e jogar em alcance médio. Em 6 m de raio, 4d6 de impacto e 4d6 de fogo, e todos ficam em chamas (Reflexos DT Agi: metade e sem chamas).', s(41)),
    it('Explosivo Plástico', EX, 'I', 1, 'Duas rodadas para instalar, ação livre para detonar de até alcance longo. Em 3 m de raio, 16d6 de impacto (Reflexos DT Int: metade). Nas mãos de quem entende, dobra contra objetos e ignora a resistência deles.', s(41)),
    it('Galão Vermelho', EX, '0', 2, 'Explode ao sofrer dano de fogo ou balístico. Em 6 m de raio, 12d6 de fogo e todos em chamas (Reflexos DT 25: metade e sem chamas). O lugar continua queimando: 1d6 por rodada.', s(41)),
    it('Granada de Gás Sonífero', EX, 'I', 1, 'Nuvem de 6 m de raio por 2 rodadas. Quem começa o turno nela cai inconsciente ou, em combate, fica exausto por 1 rodada e depois fatigado (Fortitude DT Agi: só fatigado por 1d4 rodadas).', s(41)),
    it('Granada de PEM', EX, 'I', 1, 'Desliga tudo o que é elétrico em 18 m de raio até o fim da cena. Criaturas de Energia sofrem 6d6 de impacto e ficam paralisadas por 1 rodada (Fortitude DT Agi: metade e sem a condição).', s(41)),
    it('Alarme de Movimento', OPR, '0', 1, 'Ação completa para armar. Avisa no celular, ou com barulho, quando algo se move em um cone de 30 m.', s(42)),
    it('Alimento Energético', OPR, 'II', 1, 'Ação padrão para consumir e recuperar 1d4 PE.', s(42)),
    it('Aplicador de Medicamentos', OPR, 'I', 1, 'Preso ao braço ou à perna, guarda três doses e aplica cada uma com uma ação de movimento.', s(42)),
    it('Braçadeira Reforçada', OPR, 'I', 1, 'Ao bloquear, você segura mais 2 de dano.', s(42)),
    it('Cão Adestrado', OPR, 'I', 0, 'Um aliado para quem é treinado em Adestramento: +2 em Investigação e Percepção. Por 1 PE ele protege você: +2 na Defesa por 1 rodada.', s(42)),
    it('Coldre Saque Rápido', OPR, 'I', 1, 'Uma vez por rodada, saque ou guarde uma arma de fogo leve como ação livre.', s(42)),
    it('Equipamento de Escuta', OPR, 'I', 1, 'Um receptor (90 m) e três transmissores que ouvem em 9 m. Instalar pede Crime DT 20, e o resultado é a DT para acharem a escuta.', s(42)),
    it('Estrepes', OPR, '0', 1, 'Ação padrão para cobrir um quadrado de 1,5 m. Quem pisa sofre 1d4 de perfuração e fica lento por um dia (Reflexos DT Agi evita).', s(42)),
    it('Faixa de Pregos', OPR, 'I', 2, 'Como os estrepes, mas em uma linha de 9 m. Fura pneus e corta o deslocamento do veículo à metade.', s(42)),
    it('Isqueiro', OPR, '0', 0.5, 'Ação de movimento para acender. Ilumina 3 m e põe fogo no que queima.', s(43)),
    it('Óculos Escuros', OPR, '0', 1, 'Usando, você não pode ficar ofuscado.', s(43)),
    it('Óculos de Visão Noturna', OPR, 'I', 1, 'Você enxerga no escuro, mas sofre –1d20 para resistir a ofuscamento e efeitos de luz.', s(43)),
    it('Pá', OPR, '0', 2, '+5 em testes de Força para cavar e mover entulho. Serve de bastão em combate.', s(43)),
    it('Paraquedas', OPR, 'I', 2, 'Anula o dano de queda. Sem ser veterano em uma perícia que ajude, ou em queda curta, faça Reflexos (DT 20); se falhar, só reduz à metade.', s(43)),
    it('Traje de Mergulho', OPR, 'I', 2, 'Uma hora de oxigênio, +5 para resistir ao ambiente e resistência a químico 5. Conta como vestimenta.', s(44)),
    it('Traje Espacial', OPR, 'II', 5, 'Oito horas de água e oxigênio, +10 para resistir ao ambiente e resistência a químico 20. Conta como vestimenta.', s(44)),
    remedio('Antibiótico', '+5 no próximo teste de Fortitude contra doença até o fim do dia.'), remedio('Antídoto', '+5 no próximo teste de Fortitude contra veneno até o fim do dia. Feito para um veneno específico, tira o veneno de vez.'),
    remedio('Antiemético', 'Tira a condição enjoado e dá +5 para não ficar assim até o fim da cena.'), remedio('Anti-histamínico', '+5 no próximo teste contra alergia até o fim do dia.'),
    remedio('Anti-inflamatório', 'Dá 1d8+2 PV temporários.'), remedio('Antitérmico', 'Permite um novo teste contra uma condição mental. Uma vez por cena.'),
    remedio('Broncodilatador', '+5 para não ficar asfixiado ou fatigado até o fim do dia.'), remedio('Coagulante', '+5 para estancar sangramento até o fim do dia, e no teste de Medicina de quem socorre alguém morrendo.'),
    cata('Ampliador', 'O alcance do ritual sobe um passo ou a área dobra.'), cata('Perturbador', 'A DT para resistir ao ritual aumenta 2.'), cata('Potencializador', 'O dano do ritual ganha mais um dado do mesmo tipo.'), cata('Prolongador', 'A duração dobra. Não vale para rituais instantâneos ou sustentados.'),
    it('Ligação Direta Infernal', PAR, 'II', 1, 'Ação completa para ligar qualquer veículo. Ele recebe resistência a dano 20 e imunidade a Sangue, e você +5 em Pilotagem, mas toda falha sai muito pior.', s(44)),
    it('Medidor de Condição Vertebral', PAR, 'II', 1, 'Encaixado na coluna, com dor: +2 em Fortitude, luzes que mostram a sua saúde e +5 em Medicina para quem trata você. Conta como vestimenta.', s(44)),
    it('Pé de Morto', PAR, 'II', 1, 'Botas silenciosas de pele amaldiçoada: +5 em Furtividade, e mover-se chama menos atenção em cenas de furtividade.', s(45)),
    it('Pen Drive Selado', PAR, 'II', 0.5, 'Sigilos de Conhecimento protegem os arquivos de rituais, seres e efeitos de Energia.', s(45)),
    it('Valete da Salvação', PAR, 'I', 0.5, 'Ação padrão para jogar a carta: ela aponta a melhor fuga em alcance médio e some. Em perseguição, você corta caminho sem rolar.', s(45)),
    it('Agrupador Ritualístico', PAR, 'II', 1, 'Prende até quatro componentes ou catalisadores. Segurando o agrupador, todos contam como empunhados.', a(54)),
    it('Amuleto Sinalizador de <Elemento>', PAR, 'II', 1, 'Escolha um elemento, menos Medo. O amuleto dá um sinal discreto quando uma criatura dele entra em alcance longo, mesmo atrás de paredes.', a(54)),
    it('Rubra', PAR, 'II', 1, 'Droga paranormal para passar em uma ferida (ação de movimento): +5 em testes de Força, Agilidade e Vigor e 10 PV temporários até o fim da cena. Depois, sem outra dose, você perde 1d3 pontos nesses atributos até dormir. A cada uso, Vontade (DT 15, +2 por uso anterior) para não ficar insano por 1d3 rodadas; falhar por 10 ou mais destrói a mente.', a(54)),
  ],
  amald: [
    it('Conector de Membros', '', 'III', 1, 'Ação padrão para religar um braço, uma perna ou a cabeça perdidos há até três rodadas. Quem estava morrendo ou morto fica inconsciente com 1 PV. Há 25% de chance de a parte ganhar vontade própria.', s(57), 'SANGUE'),
    it('Dose d’A Praga', '', 'III', 1, 'Ação padrão: você ou alguém ao lado recebe Arma de Sangue, Sangue de Ferro e Sangue Vivo até o fim da cena. Depois, Fortitude (DT 20, +5 por dose) ou sofre 2d4 de dano mental e segue com tudo na próxima cena, sob Ódio Incontrolável.', s(57), 'SANGUE'),
    it('Mandíbula Agonizante', '', 'II', 1, 'Ação padrão para jogar em alcance médio. Ela grita e cobre qualquer som em 30 m até o fim da cena, e atrai criaturas de Sangue (Vontade DT 35). Em cena de furtividade, distrai sem rolar. Depois, descansa uma cena.', s(57), 'SANGUE'),
    it('Retalho Tenebroso', '', 'II', 1, 'Colado no rosto: faro, visão no escuro e +1 no dano por dia seguido de uso, mas vulnerável a Morte e –2d20 em interação social. Todo dia, Fortitude (DT 15, +5 por dia) ou perde 1d6 PV. Tirar também pede esse teste.', s(57), 'SANGUE'),
    it('Ampulheta do Tempo Sofrido', '', 'II', 1, 'Empunhada, gaste 5 PE para receber na hora os benefícios de uma ação de interlúdio. Para usar de novo, devolva esse tempo gastando uma ação de interlúdio.', s(58), 'MORTE'),
    it('Injeção de Lodo', '', 'II', 0.5, 'Ação padrão em você ou em um voluntário ao lado. Até o fim da cena, fica vulnerável a balístico e Energia, mas a próxima queda a 0 PV para em 1 PV.', s(59), 'MORTE'),
    it('Instantâneo Mortal', '', 'II', 0.5, 'Foto de alguém pouco antes de morrer. Procurando pistas com uma perícia ligada a essa morte, gaste 1 PE para receber +1d20.', s(59), 'MORTE'),
    it('Projétil de Lodo, curto', 'Munições', 'I', 1, 'Balas curtas. Todo o dano da arma vira Morte. No fim da cena, a arma se desfaz.', s(59), 'MORTE'),
    it('Projétil de Lodo, longo', 'Munições', 'II', 1, 'Balas longas. Todo o dano da arma vira Morte. No fim da cena, a arma se desfaz.', s(59), 'MORTE'),
    it('Rádio Chiador', '', 'II', 1, 'Ligado, chia quando há criatura em alcance extremo, mais alto quanto mais perto. Elas também podem ouvir.', s(59), 'MORTE'),
    it('Câmera Obscura', '', 'III', 1, 'Câmera de aura com lente de revelação. Por 1 PE, fotografe uma criatura em alcance curto: ela perde camuflagem e invisibilidade até o fim da cena e, falhando em Vontade (DT Pre +10), sofre 6d6 de frio.', s(59), 'CONHECIMENTO'),
    it('Enxame Fantasmagórico', '', 'III', 1, 'Vestido, deixa você invisível. Em troca, 1 de dano mental no começo de cada turno, que nada reduz.', s(60), 'CONHECIMENTO'),
    it('Repositório do Fracasso', '', 'II', 1, 'Guarda uma carga (até 6) para cada 1 que uma criatura em alcance médio tira nos d20. Uma vez por rodada, gaste uma carga para recuperar 1d4 PE; cada vez dá –1 em Vontade até o próximo interlúdio.', s(60), 'CONHECIMENTO'),
    it('Tábula do Saber Custoso', '', 'II', 1, 'Empunhada, você conta como treinado em uma perícia por um teste. O preço é perder Sanidade igual ao atributo da perícia.', s(60), 'CONHECIMENTO'),
    it('Arreio Neural', '', 'II', 1, 'Preso à cabeça: ao sofrer 5 ou mais de dano de eletricidade ou Energia, recupere 1 PE, até o dobro do seu Vigor por dia.', s(60), 'ENERGIA'),
    it('Centrifugador Existencial', '', 'III', 1, 'Ação padrão e 3 PE: você ganha um turno extra no fim da rodada, em dois lugares ao mesmo tempo. A cada uso, Ocultismo (DT 15, +5 por uso no dia) ou perde metade dos atributos, que voltam 1 por interlúdio.', s(60), 'ENERGIA'),
    it('Espelho Refletor', '', 'II', 1, 'Ação de movimento para olhar um ponto fora da sua visão em alcance médio, com +1d20 em Percepção. Ao sofrer dano de Energia, sacrifique o espelho para devolvê-lo.', s(61), 'ENERGIA'),
    { ...arma('Fuzil Alheio', 'Armas Táticas - Arma de Fogo - Duas Mãos', 'IV', 2, '2d10', '17/x3', 'Extremo', 'Energia', '', 'Fuzil de precisão de outro mundo, já com mira telescópica e mira laser nos números. Causa Energia e não precisa de munição.', s(61)), el: 'ENERGIA' },
    it('A Primeira Adaga', '', 'III', 1, 'A primeira lâmina usada em um ritual. Como componente, soma os quatro catalisadores e o ritual sai em 1 rodada. O preço é metade dos seus PV totais, que conta como dano massivo.', s(61), 'MEDO'),
    { ...arma('Arpão do Pescador', 'Armas Simples - Corpo a Corpo - Uma Mão', 'III', 1, '1d8', 'x3', 'Curto', 'Perfuração', '', 'Acertando um arremesso, o alvo fica lento até arrancar o arpão (ação padrão e Atletismo, DT For).', a(55), [['Dano extra', '1d12 Sangue']]), el: 'SANGUE' },
    it('Combustível de Sangue', 'Munições', 'III', 1, 'Munição de lança-chamas, ou para encher galões. O dano vira Sangue e cada dado sobe um passo: d6 vira d8.', a(55), 'SANGUE'),
    { ...arma('Marreta Transtornada', 'Armas Táticas - Corpo a Corpo - Duas Mãos', 'IV', 2, '2d10', 'x4', '', 'Impacto', '', 'Cada ataque custa 1d6 PV a quem usa. No crítico, o alvo faz Fortitude (DT For) ou fica fraco até receber cuidados; de novo, debilitado.', a(55), [['Dano extra', '2d12 Sangue']]), el: 'SANGUE' },
  ],
};

// os rituais novos no formato da ficha
export const RITUAIS = NOVOS.map((r) => ({ nome: r.n, el: r.e, c: r.c, ...(r.cs ? { cs: r.cs } : {}), txt: r.t, fonte: r.f }));

// ---------- junta com as tabelas do livro básico, que ficam em Main.dc.html. Lista em ordem alfabética, e cada coisa nova com a fonte
const ordem = (x, y) => x.nome.localeCompare(y.nome, 'pt');
export function junta({ ORIGENS: O, ITENS: I, HABCAT: H }) {
  if (typeof window !== 'undefined' && window.QSMP_LIVROS) window.QSMP_LIVROS.catalogo = { HABCAT: H, ORIGENS: O }; // o mestre escolhe daqui as habilidades das criaturas dele (mesa/catalogo.js)
  for (const x of O) if (ORIGENS_FORA.includes(x.nome)) x.fonte = FORA;
  O.push(...ORIGENS); O.sort(ordem);
  for (const g of I) if (ITENS[g.key]) g.items = g.items.concat(ITENS[g.key]).sort(ordem);
  const grupo = (k) => H.find((c) => c.key === k);
  for (const k of ['combatente', 'especialista', 'ocultista', 'paranormal']) for (const [nome, items] of Object.entries(HABS[k])) {
    const c = grupo(k), sub = c.subs.find((q) => q.nome === nome);
    if (sub) sub.items = sub.items.concat(items).sort(ordem); else c.subs.push({ nome, trilha: true, items });
  }
  H.splice(H.findIndex((c) => c.key === 'origens'), 0, { key: 'gerais', nome: 'Gerais', subs: [{ nome: 'Poderes gerais', items: HABS.gerais }] });
  // de onde veio cada coisa, pelo nome original
  const de = new Map(); const poe = (t, l) => l.forEach((x) => { if (x.fonte) de.set(t + x.nome, x.fonte); });
  poe('o', O); poe('r', RITUAIS); I.forEach((g) => poe('i', g.items)); H.forEach((c) => Array.isArray(c.subs) && c.subs.forEach((q) => poe('h', q.items))); O.forEach((x) => x.fonte && !de.has('h' + x.poder) && de.set('h' + x.poder, x.fonte));
  return (tipo, nome) => de.get(tipo + nome) || '';
}

// os itens da campanha mudaram de nome e de números em 30/12. Quem já tinha a versão antiga na ficha recebe a nova. Item que a pessoa editou fica como está
const TROCADOS = { 'Pastilha Calmante': 'Pastilhas Calmantes', 'Calmante Leve': 'Calmante Médio', 'Lampião': 'Lampião Antigo', 'Calmante Pesado': 'Calmante Pesado', 'Aplicador de Adrenalina': 'Aplicador de Adrenalina' };
export function atualiza(chars) {
  if (!Array.isArray(chars)) return chars; const novo = (x) => { const n = x && !x.base && Object.hasOwn(TROCADOS, x.nome) && /^Item homebrew/.test(x.txt || '') && ITENS.geral.find((q) => q.nome === TROCADOS[x.nome]); return n && n.txt !== x.txt ? { ...x, nome: n.nome, sub: n.sub, cat: n.cat, esp: n.esp, txt: n.txt } : x; };
  return chars.map((c) => { const l = c && c.ficha && c.ficha.inventario, r = Array.isArray(l) && l.map(novo); return r && r.some((x, i) => x !== l[i]) ? { ...c, ficha: { ...c.ficha, inventario: r } } : c; });
}

if (typeof window !== 'undefined') window.QSMP_LIVROS = { junta, RITUAIS, atualiza };
