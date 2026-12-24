// Alguém caiu: continua chamando até a pessoa voltar. O Trystero chama algumas vezes logo após a queda e
// depois só a cada 60 s, então quem não conseguia de primeira ficava até um minuto de fora.
// room.chamar() é um acréscimo nosso em vendor/trystero.mjs: manda um único aviso de "estou aqui".
// Se o Trystero for trocado por outra versão, sem o acréscimo, isto só deixa de ajudar.
const PERTO = 6000, LONGE = 20000, DEPOIS = 2 * 60000, ATE = 10 * 60000;

export function religar(room) {
  const faltam = new Map();   // peerId -> quando caiu
  let t = 0;
  const marcar = () => {
    clearTimeout(t); t = 0;
    const agora = Date.now();
    for (const [id, em] of faltam) if (agora - em > ATE) faltam.delete(id);
    if (!faltam.size) return;
    const ultima = Math.max(...faltam.values());
    t = setTimeout(() => { if (room.chamar) room.chamar(); marcar(); }, agora - ultima < DEPOIS ? PERTO : LONGE);
  };
  return {
    caiu(id) { faltam.set(id, Date.now()); if (!t) marcar(); },
    voltou(id) { if (faltam.delete(id) && !faltam.size) marcar(); },
    parar() { faltam.clear(); clearTimeout(t); t = 0; },
  };
}
