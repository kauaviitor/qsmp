// O que cada perícia faz e os testes que dá para fazer com ela, escrito com palavras nossas (o site é público).
// Cada teste: [nome, dificuldade, como funciona, grau mínimo]. Grau: 0 qualquer um, 1 treinado, 2 veterano.
// treinada: só usa quem tem treino. carga: sofre a penalidade de quem carrega peso demais. kit: sem ele, −5.
const P = {
  'Acrobacia': { carga: 1, desc: 'Equilíbrio, agilidade e jogo de corpo.', testes: [
    ['Equilibrar-se', '10 piso molhado · 15 beirada estreita · 20 corda', 'Andar por onde é fácil cair. Se passar, anda metade do deslocamento. Se falhar por 5 ou mais, cai. Com −1d20, dá para andar o deslocamento todo.'],
    ['Passar por um inimigo', 'contra Acrobacia, Iniciativa ou Luta dele', 'Atravessar o espaço onde o inimigo está, durante o seu movimento. Se falhar, o movimento acaba ali.'],
    ['Escapar de amarras', '30 algemas · cordas: Agilidade de quem amarrou +10', 'Soltar-se quando está preso. Gasta a ação completa.'],
    ['Levantar rápido', '20', 'Ficar de pé sem gastar ação. Se falhar, gasta o movimento e continua no chão.', 1],
    ['Passar por um aperto', '25', 'Espremer o corpo num vão em que mal passa a cabeça. Gasta a ação completa e anda metade.', 1],
    ['Amortecer a queda', '15', 'Reação ao cair: tira 1d6 do dano, e mais 1d6 a cada 5 pontos acima da dificuldade. Se zerar o dano, cai de pé.', 2]] },
  'Adestramento': { treinada: 1, desc: 'Lidar com animais: acalmar, comandar e montar.', testes: [
    ['Acalmar um animal', '25', 'Controlar um bicho assustado ou agressivo, como um cão de guarda. Gasta a ação completa.'],
    ['Dar um comando', '15', 'Fazer o animal cumprir algo que ele já foi treinado para fazer, ou guiar uma carroça. Gasta o movimento.'],
    ['Cavalgar', '15 terreno ruim · 20 terreno muito ruim', 'Em terreno plano não precisa de teste. Se falhar, cai da montaria e sofre 1d6.'],
    ['Montar depressa', '20', 'Subir na montaria sem gastar ação. Se falhar por 5 ou mais, cai.'],
    ['Galopar', 'sem dificuldade', 'Ação completa, em linha reta: anda em quadrados o deslocamento da montaria mais o resultado do teste.']] },
  'Artes': { treinada: 1, desc: 'Música, atuação, escrita, dança, pintura e outras formas de se expressar.', testes: [
    ['Impressionar', 'contra Vontade', 'Se passar, ganha +2 nas perícias de Presença com essa pessoa até o fim da cena. Se falhar, fica com −2 e não pode repetir. Leva de minutos a horas.']] },
  'Atletismo': { desc: 'Força e fôlego: correr, escalar, nadar e saltar.', testes: [
    ['Correr', 'sem dificuldade', 'Ação completa, em linha reta: anda em quadrados o seu deslocamento mais o resultado do teste. Aguenta rodadas iguais ao Vigor; depois, precisa de Fortitude.'],
    ['Escalar', '10 barranco · 15 portão ou árvore · 20 muro com apoio · 25 parede lisa', 'Gasta o movimento e sobe metade do deslocamento. Se falhar por 5 ou mais, cai. Com −1d20, sobe o deslocamento todo.'],
    ['Segurar quem está caindo', 'a da superfície +5', 'Pegar alguém ao seu lado que caiu durante a escalada. Se falhar por 5 ou mais, você cai junto.'],
    ['Nadar', '10 água calma · 15 agitada · 20 ou mais tempestade', 'Um teste por rodada, com penalidade de carga. Se passar, avança metade do deslocamento. Se falhar por 5 ou mais, afunda.'],
    ['Saltar para longe', '5 para cada 1,5 m', 'Por exemplo, 10 para 3 m. Sem 6 m de corrida antes, a dificuldade sobe 5.'],
    ['Saltar para o alto', '15 para cada 1,5 m', 'Alcançar algo elevado. Sem 6 m de corrida antes, a dificuldade sobe 5.']] },
  'Atualidades': { desc: 'O que acontece no mundo: política, esporte, entretenimento, notícias.', testes: [
    ['Lembrar uma informação', '15 comum · 20 específica · 25 quase ninguém sabe', 'De quem escreveu um livro conhecido até uma lenda urbana esquecida.']] },
  'Ciências': { treinada: 1, desc: 'Matemática, física, química, biologia e outras áreas de estudo.', testes: [
    ['Responder uma questão', '20 complexa · 30 experimental', 'Explicar um procedimento, uma substância ou um fenômeno. O que é simples não precisa de teste.']] },
  'Crime': { treinada: 1, carga: 1, kit: 1, desc: 'Abrir o que está trancado, pegar sem ser visto e estragar mecanismos.', testes: [
    ['Arrombar', '20 porta comum · 25 reforçada · 30 cofre', 'Abrir uma fechadura. Gasta a ação completa e pede o kit.'],
    ['Furtar', '20', 'Tirar ou plantar um objeto em alguém. Gasta a ação padrão. A vítima rola Percepção contra o seu resultado para notar, mesmo se você falhar.'],
    ['Esconder um objeto', 'contra Percepção', 'Guardar algo em você sem que vejam. Quem revistar você ganha +10. Gasta a ação padrão.'],
    ['Sabotar', '20 simples · 30 complexo', 'Desativar um alarme ou fazer uma arma falhar. Leva 1d4+1 ações completas, ou uma só com −1d20. Se falhar por 5 ou mais, dá errado. Pede o kit.', 2]] },
  'Diplomacia': { desc: 'Convencer com conversa, argumento e simpatia.', testes: [
    ['Persuadir', '20', 'Conseguir uma resposta ou um favor. Se custar caro para a pessoa, −5. Se for perigoso, −10 ou nem dá. Leva um minuto ou mais.'],
    ['Mudar a atitude', 'contra Vontade', 'Deixar alguém um passo mais amigável ou mais hostil, ou dois passos se passar por 10. Se falhar por 5 ou mais, piora. Uma vez por dia com cada pessoa. Leva um minuto, ou uma ação completa com −2d20.'],
    ['Acalmar', '20, +5 a cada vez na mesma cena', 'Tirar alguém ao seu lado de enlouquecendo, com 1 de Sanidade. Gasta a ação padrão.', 1]] },
  'Enganação': { kit: 1, desc: 'Blefar, mentir, se disfarçar e falsificar.', testes: [
    ['Mentir', 'contra Intuição', 'Fazer alguém acreditar em você. Uma história absurda sofre −2d20.'],
    ['Passar uma mensagem escondida', '20', 'Falar para uma pessoa sem que as outras entendam. Quem estiver por perto pode rolar Intuição contra o seu resultado.'],
    ['Espalhar um boato', '20 · 30 se for improvável', 'Leva pelo menos um dia. Quem investigar pode chegar até você.'],
    ['Disfarçar', 'contra Percepção', 'Mudar a aparência, sua ou de outra pessoa. Leva dez minutos e pede o kit. Quem conhece a pessoa imitada ganha +10.', 1],
    ['Fintar', 'contra Reflexos', 'Ação padrão, em alcance curto: o alvo fica desprevenido contra o seu próximo ataque, até o fim do seu próximo turno.', 1],
    ['Falsificar um documento', 'contra Percepção', 'Quem examinar o papel rola contra você. Com assinatura ou carimbo específico, −2d20.', 2]] },
  'Fortitude': { desc: 'A resistência do corpo.', testes: [
    ['Resistir', 'a do efeito', 'Aguentar veneno, doença e outros efeitos que atacam a saúde.'],
    ['Manter o fôlego', '5, +5 por teste já feito', 'Continuar correndo ou sem respirar depois de rodadas iguais ao seu Vigor.'],
    ['Aguentar um golpe pesado', '15, +2 a cada 10 de dano', 'Quando perde de uma vez metade da vida total ou mais. Se falhar, cai com 0 PV.'],
    ['Bloquear', 'veja o combate', 'Quem bloqueia um golpe usa o bônus de Fortitude para segurar o dano.']] },
  'Furtividade': { carga: 1, desc: 'Não ser visto nem ouvido.', testes: [
    ['Esconder-se', 'contra Percepção', 'Ação livre no fim do turno, num lugar que dê para se esconder. Se andou mais que metade, −1d20. Se atacou ou chamou atenção, −3d20.'],
    ['Seguir alguém', 'contra Percepção', 'Ir atrás sem ser notado. Em lugar aberto ou vazio, −5. Quem se cuida ganha +5 para perceber você.']] },
  'Iniciativa': { desc: 'A rapidez para reagir quando a ação começa.', testes: [
    ['Entrar em ação', 'sem dificuldade', 'Todos rolam no começo da luta. Quem tira mais age primeiro.']] },
  'Intimidação': { desc: 'Ameaçar e assustar. Tudo aqui conta como efeito de medo.', testes: [
    ['Coagir', 'contra Vontade', 'Obrigar uma pessoa ao seu lado a obedecer uma ordem. Se for algo perigoso, ela ganha +5 ou resiste direto. Leva um minuto ou mais, e ela fica hostil.'],
    ['Assustar', 'contra Vontade', 'Ação padrão, em alcance curto: a pessoa fica abalada até o fim da cena. Se passar por 10, antes disso ela fica apavorada por uma rodada.', 1]] },
  'Intuição': { desc: 'Empatia e sexto sentido.', testes: [
    ['Perceber uma mentira', 'contra Enganação', 'Notar que alguém não está falando a verdade.'],
    ['Pressentir', '20', 'Sentir o caráter de uma pessoa, ou que há algo errado numa situação. Não diz o motivo: isso é com Investigação.', 1]] },
  'Investigação': { desc: 'Achar pistas e descobrir informações.', testes: [
    ['Procurar', '15 discreto · 20 escondido · 30 muito bem escondido', 'Examinar um lugar. Vai de uma ação completa, para uma mesa, até um dia, para uma biblioteca.'],
    ['Interrogar', '20 restrita · 30 confidencial', 'Perguntar por aí e ouvir conversas. O que todo mundo sabe não precisa de teste. Leva de uma hora a um dia.']] },
  'Luta': { desc: 'Brigar de perto, com arma ou com as mãos.', testes: [
    ['Atacar corpo a corpo', 'a Defesa do alvo', 'Se acertar, causa o dano da arma.'],
    ['Fazer uma manobra', 'contra Luta', 'Agarrar, derrubar, desarmar ou empurrar, no lugar do ataque.']] },
  'Medicina': { kit: 1, desc: 'Tratar ferimentos, doenças e venenos. Em você mesmo, −1d20.', testes: [
    ['Primeiros socorros', '20, +5 a cada vez na mesma cena', 'Quem está morrendo ao seu lado acorda com 1 PV. Gasta a ação padrão.'],
    ['Tratar', 'a da doença ou do veneno', 'Ação completa: o paciente ganha +5 no próximo teste de Fortitude contra o efeito.', 1],
    ['Fazer uma necropsia', '20 · 30 se a causa for rara', 'Descobrir a causa e a hora aproximada da morte. Leva dez minutos.', 1],
    ['Cuidados prolongados', '20', 'No descanso, trata uma pessoa por ponto de Intelecto. Elas recuperam o dobro de PV ao dormir.', 2]] },
  'Ocultismo': { treinada: 1, desc: 'O que se sabe do Outro Lado, dos rituais e das criaturas.', testes: [
    ['Identificar uma criatura', 'a da Presença Perturbadora dela', 'Ação completa: descobre uma característica, e mais uma a cada 5 pontos acima. Se falhar por 5 ou mais, conclui errado.'],
    ['Identificar um ritual', '10, +5 por círculo', 'Reação, ao ver alguém conjurar.'],
    ['Identificar um item amaldiçoado', '20', 'Usa uma ação de descanso, ou uma ação completa com −2d20.'],
    ['Responder uma questão', '20 complexa · 30 mistério', 'Saber sobre símbolos, profecias e fenômenos paranormais. O que é simples não precisa de teste.']] },
  'Percepção': { desc: 'Notar as coisas com os sentidos.', testes: [
    ['Observar', '15 discreto · até 30 quase invisível', 'Para alguém ou algo escondido, a dificuldade é o resultado de Furtividade ou Crime de quem escondeu.'],
    ['Ler lábios', '20', 'Entender uma conversa sem ouvir.'],
    ['Ouvir', '15 sussurro · +5 atrás de uma porta', 'Conversa normal por perto não precisa de teste. Dormindo, −2d20, e passar acorda você.'],
    ['Notar quem não dá para ver', '20, ou a Furtividade dele +10', 'Vale a dificuldade maior. Você sabe onde está, mas ainda luta sem enxergar.']] },
  'Pilotagem': { treinada: 1, desc: 'Dirigir carros, motos e barcos. Veterano também pilota avião e helicóptero.', testes: [
    ['Dirigir em situação ruim', '15 por turno', 'Estrada de terra no escuro, chuva forte, vento. Em situação normal não precisa de teste.'],
    ['Dirigir em situação terrível', '25 por turno', 'Terreno acidentado ou tempestade.'],
    ['Pilotar uma aeronave', 'a da situação', 'As mesmas dificuldades, no ar.', 2]] },
  'Pontaria': { desc: 'Atirar e arremessar.', testes: [
    ['Atacar à distância', 'a Defesa do alvo', 'Se acertar, causa o dano da arma.']] },
  'Profissão': { treinada: 1, desc: 'Um ofício à sua escolha, combinado com o mestre. Também dá um item a mais por missão: categoria I se for treinado, II se veterano, III se expert.', testes: [
    ['Usar o ofício', 'o mestre decide', 'Um advogado discute com a polícia, um administrador entende os papéis de uma empresa. Edite esta perícia para escrever a sua profissão e os testes dela.']] },
  'Reflexos': { desc: 'Reagir num piscar de olhos.', testes: [
    ['Resistir', 'a do efeito', 'Escapar de explosões, armadilhas e outros perigos repentinos.'],
    ['Perceber uma finta', 'contra Enganação', 'Não cair no truque de quem tenta abrir a sua guarda.'],
    ['Esquivar', 'veja o combate', 'Quem esquiva de um ataque soma o bônus de Reflexos na Defesa.']] },
  'Religião': { treinada: 1, desc: 'Crenças, símbolos e textos sagrados do mundo todo.', testes: [
    ['Acalmar', '20, +5 a cada vez na mesma cena', 'Tirar alguém ao seu lado de enlouquecendo, com 1 de Sanidade. Gasta a ação padrão.'],
    ['Responder uma questão', '10 simples · 20 complexa · 30 mistério', 'Saber sobre mitos, profecias e relíquias.'],
    ['Conduzir um rito', '20', 'Fazer uma cerimônia, como um casamento ou um funeral.', 2]] },
  'Sobrevivência': { desc: 'Virar-se na natureza.', testes: [
    ['Orientar-se', '15 campo · 20 mata fechada · 25 região extrema', 'Um teste por dia de viagem. Se falhar, anda metade. Se falhar por 5 ou mais, se perde.'],
    ['Acampar', '15 campo · 20 mata fechada · 25 região extrema', 'Achar abrigo e comida, para o grupo poder dormir e comer ao relento. Clima ruim, −5.', 1],
    ['Rastrear', '15 lama ou neve · 20 terra · 25 chão duro', 'Seguir rastros com metade do deslocamento. A dificuldade sobe 1 por dia. No escuro ou na chuva, −1d20.', 1],
    ['Identificar um animal', '20', 'Reconhecer um bicho exótico. Gasta a ação completa.', 1]] },
  'Tática': { treinada: 1, desc: 'Ler o campo de batalha e comandar.', testes: [
    ['Analisar o terreno', '20', 'Gasta o movimento e descobre uma vantagem no lugar, se houver: cobertura, camuflagem ou ponto alto.'],
    ['Plano de ação', '20', 'Ação padrão: um aliado em alcance médio ganha +5 na Iniciativa. Se ele passar você e ainda não tiver agido, age logo depois.', 2]] },
  'Tecnologia': { treinada: 1, kit: 1, desc: 'Eletrônica e informática avançadas. O uso do dia a dia não precisa de teste.', testes: [
    ['Hackear', '15 pessoal · 20 profissional · 25 grande servidor', 'Leva 1d4+1 ações completas, ou uma só com −1d20. Se falhar, só tenta de novo com uma informação nova. Se falhar por 5 ou mais, pode ser rastreado.'],
    ['Localizar um arquivo', '15 pessoal · 20 rede pequena · 25 rede grande', 'Em um sistema que você já consegue acessar. Quanto maior, mais demora.'],
    ['Operar um aparelho', '15 comum · 20 profissional · 25 protegido', 'Câmeras, travas eletrônicas, alarmes. Leva 1d4+1 ações completas, ou uma só com −1d20. Pede o kit.'],
    ['Falsificar um arquivo', 'contra Percepção', 'Como falsificar um documento, só que eletrônico.', 2]] },
  'Vontade': { desc: 'Determinação e força da mente.', testes: [
    ['Resistir', 'a do efeito', 'Aguentar intimidação, medo e rituais que mexem com a mente.'],
    ['Conjurar sob pressão', 'veja os rituais', 'Manter a concentração para fazer um ritual em má condição.']] },
};
export const PERICIAS = P;
