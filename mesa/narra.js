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
  folego: (a) => [`O golpe tira o ar de ${a}: um dado a menos nos testes por 2 turnos.`, `${a} perde o fôlego com a pancada: um dado a menos nos testes por 2 turnos.`],
  firme: (a) => [`${a} balança, mas não perde os sentidos.`, `${a} range os dentes e fica firme.`], atordoou: (a) => [`${a} fica atordoado. O mundo gira.`, `A cabeça de ${a} zumbe, e o corpo não obedece.`],
  recuperou: (a) => [`${a} sacode a cabeça e volta para a luta.`, `O zumbido passa, e ${a} recupera o foco.`],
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

// ---------- o lance: a frase grande que diz quem faz o quê, contra quem, e no que deu. {p}: quem age. {a}: o outro. [com {w}] só aparece para quem conhece o golpe.
// tom: rola (dado para girar), golpe, bom (a defesa deu certo), ruim (falhou), crit
const LANCES = {
  parte: ['golpe', ['{p} parte para cima de {a}[ com {w}]', '{p} avança contra {a}[ com {w}]', '{p} escolheu {a} como alvo[: {w}]']],
  aponta: ['golpe', ['{p} põe {a} na mira[ com {w}]', '{p} aponta direto para {a}[ com {w}]', '{p} trava a respiração e mira em {a}[ com {w}]']],
  corre: ['golpe', ['{p} dispara em linha reta contra {a}[ com {w}]', '{p} investe com tudo sobre {a}[ com {w}]']],
  devolve: ['golpe', ['{p} devolve o golpe em {a}[ com {w}]', '{p} aproveita a brecha e revida {a}[ com {w}]']],
  rolaAtaque: ['rola', ['{p} gira o dado para acertar {a}[ com {w}]', '{p} rola o ataque contra {a}[ com {w}]']],
  passou: ['golpe', ['{p} passou da guarda de {a}', 'O golpe de {p} vai pegar em {a}', '{p} achou uma abertura em {a}']],
  naoPassou: ['ruim', ['{p} não passou da Defesa de {a}', 'O ataque de {p} não vai chegar em {a}']],
  desastre: ['ruim', ['{p} tirou 1 no dado: falha feia!', 'Tudo dá errado para {p}: 1 no dado!']],
  critou: ['crit', ['{p} critou!', 'CRÍTICO! {p} acertou em cheio', '{p} critou em cima de {a}!', 'Que golpe! {p} tirou um crítico']],
  semDefesa: ['ruim', ['{a} não tem como reagir ao golpe de {p}', '{a} só percebe tarde demais']],
  gira: { esquiva: ['rola', ['{p} gira Reflexos para desviar de {a}', '{p} se joga para o lado: Reflexos contra {a}']], bloqueio: ['rola', ['{p} gira Fortitude para segurar o golpe de {a}', '{p} levanta a guarda: Fortitude contra {a}']], revide: ['rola', ['{p} gira Luta para contra-atacar {a}', '{p} não recua: Luta contra o golpe de {a}']] },
  fez: { esquiva: ['bom', ['{p} conseguiu desviar!', '{p} escapou do golpe de {a} por um triz', '{p} sumiu da frente de {a} a tempo']], bloqueio: ['bom', ['{p} segurou o golpe de {a}!', 'Bloqueio perfeito de {p}!', '{a} bateu na guarda de {p}']], revide: ['bom', ['{p} virou o jogo: contra-ataque em {a}!', '{p} leu o golpe e contra-ataca {a}!']] },
  naoFez: { esquiva: ['ruim', ['{p} tentou desviar, mas não deu tempo', '{p} foi para o lado errado']], bloqueio: ['ruim', ['A guarda de {p} não aguentou', '{p} bloqueou só uma parte do golpe']], revide: ['ruim', ['{p} tentou revidar e levou a pior', '{a} foi mais rápido que o contra-ataque de {p}']] },
  dano: ['rola', ['{p} rola o dano em {a}', 'Quanto dói? {p} rola o dano em {a}']], danoCrit: ['rola', ['Dano crítico: {p} rola tudo em {a}', '{p} vai fazer {a} sentir esse crítico']],
  acertou: ['golpe', ['{p} acertou {a}[ com {w}]', '{a} sentiu o golpe de {p}', '{p} feriu {a}[ com {w}]']], acertouCrit: ['crit', ['{p} acertou o crítico em {a}!', '{a} levou o crítico de {p}!']], semDano: ['ruim', ['{p} acertou, mas {a} nem sentiu']],
  errou: ['ruim', ['{p} errou {a}', '{p} atacou e só achou o vazio', '{a} saiu ileso do ataque de {p}']], sumiu: ['ruim', ['{p} acertou só a sombra de {a}']],
  caiu: ['crit', ['{p} caiu!', '{a} derrubou {p}!', '{p} vai ao chão']],
  massivo: ['rola', ['{p} gira Fortitude para aguentar o estrago', 'Golpe enorme: {p} gira Fortitude para ficar de pé']],
  atordoa: ['rola', ['{p} gira Vontade para não ficar atordoado', 'O mundo gira: {p} rola Vontade para se manter firme']], recupera: ['rola', ['{p} está atordoado e gira Vontade para se recuperar']],
  firme: ['bom', ['{p} continua firme!', '{p} balança, mas não apaga']], atordoou: ['ruim', ['{p} ficou atordoado!', '{p} perdeu o rumo: atordoado']], recuperou: ['bom', ['{p} se recuperou e volta para a luta!', '{p} sacode a cabeça e está de volta']], tonto: ['ruim', ['{p} segue atordoado e perde a vez']],
  tenta: ['rola', ['{p} tenta {w} {a}', '{p} gira o dado para {w} {a}']], resiste: ['rola', ['{p} gira o dado para resistir a {a}', '{p} faz força contra {a}']], venceu: ['golpe', ['{p} levou a melhor sobre {a}']], segurou: ['bom', ['{a} resistiu a {p}!', '{a} não cedeu para {p}']],
  cuida: ['rola', ['{p} gira Medicina para salvar {a}']], salvou: ['bom', ['{p} trouxe {a} de volta!', '{a} voltou a respirar graças a {p}']], naoSalvou: ['ruim', ['{p} não conseguiu estancar {a}']],
  ajuda: ['rola', ['{p} tenta trazer {a} de volta a si']], ajudou: ['bom', ['{p} trouxe {a} de volta para a luta!']], naoAjudou: ['ruim', ['{a} ainda não reage a {p}']],
  aguenta: ['rola', ['{p} gira o dado para resistir[: {w}]']], aguentou: ['bom', ['{p} resistiu!', '{p} aguentou firme']], cedeu: ['ruim', ['{p} não resistiu', '{p} falhou no teste[ de {w}]']],
  item: ['golpe', ['{p} usa {w}']], testa: ['rola', ['{p} gira o dado[: {w}]']], rola: ['rola', ['{p} rola os dados[: {w}]']],
};
export const fraseLance = (k) => { const [a, b] = k.split('.'), v = b ? LANCES[a]?.[b] : LANCES[a]; return Array.isArray(v) ? [v[0], uma('l:' + k, v[1])] : null; };
