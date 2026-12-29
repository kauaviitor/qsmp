// As frases do combate. Cada acontecimento tem algumas, para a cena não repetir. Nada aqui revela número que o jogador não pode saber.
const ult = new Map(), uma = (k, l) => { let i = Math.floor(Math.random() * l.length); if (l.length > 1 && ult.get(k) === i) i = (i + 1) % l.length; ult.set(k, i); return l[i]; };
const JEITO = { Corte: 'corte', Perfuração: 'fura', Impacto: 'bate', Balístico: 'tiro' };
const FALAS = {
  vaiPerto: (p, a, w) => [`${p} avança contra ${a}: ${w}.`, `${p} fecha a distância e parte para cima de ${a}. ${w}.`, `${p} escolhe ${a} e ataca. ${w}.`],
  vaiLonge: (p, a, w) => [`${p} aponta para ${a}. ${w}.`, `${p} põe ${a} na mira. ${w}.`, `${p} trava a respiração e mira em ${a}. ${w}.`],
  investe: (p, a, w) => [`${p} dispara em linha reta contra ${a}. ${w}.`, `${p} corre com tudo para cima de ${a}. ${w}.`],
  outra: (p, a) => [`${p} não para: mais um golpe em ${a}.`, `${p} emenda outro ataque em ${a}.`],
  errouPerto: (p, a) => [`O golpe de ${p} passa rente e só encontra ar.`, `${a} sai do caminho a tempo.`, `${p} erra por um palmo.`, `O golpe não encontra ${a}.`],
  errouLonge: (p, a) => [`O tiro passa ao lado de ${a}.`, `O disparo de ${p} se perde na parede.`, `${p} erra. O estampido ainda ecoa.`],
  encoberto: (p, a) => [`${p} acerta só a sombra: não era ${a}.`],
  semDefesa: (p, a) => [`${a} não tem como reagir.`, `${a} só percebe tarde demais.`],
  tenta: { esquiva: (a) => [`${a} se joga para o lado.`, `${a} tenta sair da frente.`], bloqueio: (a) => [`${a} firma os pés e levanta a guarda.`, `${a} se prepara para aguentar.`], revide: (a) => [`${a} não recua e devolve o golpe.`, `${a} entra no golpe para revidar.`] },
  esquiva: (p, a) => [`${a} escapa por muito pouco.`, `${a} gira o corpo e o ataque passa.`], bloqueio: (p, a) => [`${a} segura o golpe inteiro.`, `O golpe para na guarda de ${a}.`], revide: (p, a) => [`${a} vira o jogo contra ${p}.`, `${p} abre a guarda, e ${a} aproveita.`],
  corte: (p, a) => [`O corte abre em ${a}.`, `A lâmina de ${p} encontra ${a}.`], fura: (p, a) => [`A ponta entra em ${a}.`, `${p} crava o golpe em ${a}.`], bate: (p, a) => [`O impacto faz ${a} recuar.`, `${p} acerta ${a} em cheio.`], tiro: (p, a) => [`O tiro acerta ${a}.`, `${a} sente a bala entrar.`], outro: (p, a) => [`O golpe pega ${a}.`, `O ataque de ${p} atravessa a defesa de ${a}.`],
  critico: (p, a) => [`Crítico! ${p} acha o ponto exato, e ${a} sente tudo.`, `Crítico! Por um instante, só existe o golpe de ${p}.`],
  nada: (p, a) => [`${a} nem parece sentir.`, `O golpe acerta, mas ${a} aguenta tudo.`], fraqueza: (p, a) => [`${a} grita: esse dano dói em dobro.`],
  caiJog: (a) => [`${a} cai e está morrendo.`, `${a} vai ao chão. Alguém precisa chegar lá.`], caiIni: (a) => [`${a} cai e não levanta mais.`, `${a} desaba.`], apaga: (a) => [`${a} apaga, mas ainda respira.`],
  massivo: (a) => [`O estrago foi grande demais: ${a} não aguenta.`], aguenta: (a) => [`Era para ${a} cair, mas ${a} continua de pé.`],
  morrendo: (a, n) => [`${a} está morrendo, ${n} de 3.`], morreu: (a) => [`${a} morreu.`], salvou: (p, a) => [`${p} estanca o pior. ${a} volta a si.`], naoSalvou: (p, a) => [`${p} tenta, mas ${a} continua morrendo.`],
  agarrar: (p, a) => [`${p} prende ${a}.`], derrubar: (p, a) => [`${p} joga ${a} no chão.`], empurrar: (p, a) => [`${p} empurra ${a} para trás.`], desarmar: (p, a, w) => [`${p} arranca a arma da mão de ${a}: ${w}.`], falhou: (p, a) => [`${a} resiste a ${p}.`, `${p} tenta, mas ${a} não cede.`],
  tentaMan: (p, a, w) => [`${p} vai para o corpo a corpo com ${a}: ${w}.`], finta: (p, a) => [`${p} engana ${a}, que abre a guarda.`], fintaNao: (p, a) => [`${a} não cai na finta de ${p}.`],
  soltou: (p) => [`${p} se solta.`], naoSoltou: (p) => [`${p} se debate, mas não se solta.`], levanta: (p) => [`${p} se levanta.`], deita: (p) => [`${p} se joga no chão.`], mira: (p) => [`${p} para e faz mira.`], apaga2: (p) => [`${p} apaga o fogo.`], pega: (p) => [`${p} recupera a arma.`],
  prepara: (p) => [`${p} espera o momento certo.`], dispara: (p) => [`${p} estava esperando por isso!`], atrasa: (p, a) => [`${p} segura a vez até depois de ${a}.`],
  dorme: (p) => [`${p} segue sem acordar.`, `${p} não reage, e a vez passa.`],
  semVez: (p, w) => [`${p} perde a vez: ${w}.`], fogo: (p) => [`O fogo ainda queima ${p}.`], sangue: (p) => [`${p} continua sangrando.`], estanca: (p) => [`O sangramento de ${p} para.`],
  ritual: (p, a, w) => [`${p} usa ${w}.`], resistiu: (p, a, w) => [`${a} resiste (${w}).`], naoResistiu: (p, a, w) => [`${a} não resiste (${w}).`], venceu: () => ['O silêncio volta. A luta acabou.'], perdeu: () => ['O grupo caiu.'], fimDuelo: (p) => [`${p} está de pé. A luta acabou.`],
};
export const frase = (k, ...v) => { const [a, b] = k.split('.'), f = b ? FALAS[a][b] : FALAS[a]; return uma(k, f(...v)); };
export const golpeDe = (tipo) => JEITO[tipo] || 'outro';
export const FEZ = { pensa: 'está decidindo o que fazer', mira: 'está mirando', ataca: 'está atacando', anda: 'está andando', manobra: 'está preparando uma manobra', ritual: 'está escolhendo um ritual', outra: 'está descrevendo a ação', reage: 'está reagindo' };
