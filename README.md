# QSMP

Site de mesa de RPG para um grupo de amigos: intro com o d20, criar conta, lado do Mestre (campanhas, jogadores, sessão) e lado do Jogador (personagens, fichas, inventário).

No ar em https://kauaviitor.github.io/qsmp/

## Como a mesa funciona entre PCs

Não tem servidor, banco de dados nem conta em serviço nenhum. Os PCs se conectam direto (WebRTC):

- **Campanhas**: ficam no PC do mestre. O jogador entra com o código (`QSMP-XXXX`) ou com o link de convite (`.../qsmp/#c=QSMP-XXXX`) e escolhe o personagem. Para isso o mestre precisa estar com o site aberto. Depois, cada jogador guarda uma cópia da campanha no próprio navegador.
- **Sessão ao vivo**: quando o mestre inicia a sessão, os jogadores da campanha veem o aviso "está ao vivo" e entram.
- **Voz, câmera e tela**: vão direto de PC para PC (voz 64 kbps, câmera 720p, tela até 1080p 30 fps). A supressão de ruído por IA (DeepFilterNet3, ou RNNoise em PC mais fraco) roda no próprio PC. Funciona melhor com até umas 6 pessoas.
- Para os PCs se acharem, usamos relays Nostr públicos (via Trystero) e servidores STUN públicos. Eles só trocam o "aperto de mão" inicial, criptografado com o código da mesa.

Limitações: dados ficam no navegador de cada um (limpar os dados do site apaga tudo, por isso existe o backup no perfil); algumas redes muito fechadas (alguns 4G ou redes de empresa) podem bloquear a conexão direta.

## Como rodar no seu PC

Sem build. Sirva a pasta com qualquer servidor estático (ex.: `npx serve .`) e abra o endereço.

## Organização

- `index.html` — entrada e importmap.
- `src/main.js` — abre a tela principal e lê o link de convite.
- `src/dc-lite.js` — motor que transforma as telas `.dc.html` em componentes React.
- `src/telas/Main.dc.html` — o app inteiro (template + lógica).
- `src/rede.js` — sincroniza campanhas entre os PCs.
- `src/voz.js` — voz, câmera, tela e supressão de ruído.
- `src/espacial.js` e `mesa/voz3.js` — áudio 3D: a mesa calcula a distância, a parede e o lado de cada token, e o site toca a voz assim. O mestre liga em Som ou no botão direito do chão ("Som deste lugar"), escolhe até onde a voz chega e o ambiente (normal, movimentado, caverna), no mapa todo ou só dentro de um círculo. Mestre e espectador ouvem todos. O mesmo arquivo da mesa tem o medidor de barulho: 50% é a fala normal da própria pessoa, aprendida na call.
- `src/trilha.js` — trilha sonora da sessão: cenas, ambientes, intensidade em 3 níveis, 24 efeitos com direção (um por vez), som abafado, som de enlouquecendo, dado e sincronização com os jogadores. Também o que cada personagem ouve no próprio PC: desacordado (vozes como debaixo da água), vida com 30% ou menos (vozes distantes e apito) e sanidade com 30% ou menos (violino desafinado e sussurros).
- `src/preparo.js` — a tela da campanha do mestre antes da sessão: os agentes com vida, carga e situação, o convite, a janela de equipar (a mesma lista de itens e as mesmas contas da ficha; o jogador também usa) e a aba Cenas e efeitos, que explica cada cena e deixa ver antes. O visual fica em `src/preparo.css`.
- `src/atmosfera.js` — luz de fundo da call que muda com a cena, a intensidade e o silêncio da trilha.
- `src/mesa.js` — liga a mesa de mapas à chamada, às fichas, às pistas e às lanternas.
- `mesa/` — a mesa de mapas, que abre num quadro dentro da call. `app.js` junta tudo, `rede.js` cuida do que cada jogador recebe, `mesa.js` desenha o mapa, `modos.js` cuida do combate, `notas.js` são as notas do grupo, `vivo.js` tem portas e pistas, `magia.js` os rituais. O PC do mestre decide tudo: sorteia os dados e nunca manda aos jogadores o que é secreto. Tudo o que o próprio mestre rola é secreto, no mapa e na ficha. O estado do mapa fica no navegador do mestre.
- `mesa/criaturas.js` — as criaturas, pessoas e animais dos três livros, com os números da ficha e as habilidades com as nossas palavras; o formato de cada linha está no começo do arquivo. `mesa/bestiario.js` é a tela que mostra as fichas, põe na mesa e cria as do mestre. As artes dos livros nunca entram no repositório: o mestre traz do próprio computador, num arquivo `.qsmp`, e elas ficam só no navegador dele.
- `mesa/sangue.js` — símbolos e manchas de sangue no chão do mapa: o mestre põe pela aba Sangue da gaveta, ativa, invoca criaturas e recebe o aviso de quem pisou; os desenhos são pintados em `mesa/sangue-desenhos.js`.
- `mesa/mestre.js` — o painel do mestre: vida, Sanidade, esforço, estados, testes, sons, recados, pistas e câmera de cada jogador. As dificuldades e os resultados secretos ficam só no PC do mestre. O estilo dele e o das cenas está em `mesa/mestre.css`.
- `mesa/roteiro.js` — as cenas planejadas, passo a passo. Outro arquivo cria um tipo de passo com `registra`; o formato está no começo do arquivo.
- `mesa/encena.js` — o que uma cena faz na tela dos jogadores: câmera, tela escura, clarão, tremor, título, narração e recado secreto.
- Espectador: quem entra na campanha só para assistir fica em `membros` com `espectador: true` e sem personagem. Ouve a call, vê o mapa e não mexe em nada.
- `src/celular.js` — celular dos jogadores e tablet do mestre: guarda tudo (IndexedDB `qsmp-celular`), manda a cada jogador só o que é dele e cuida das ligações durante a sessão.
- `src/redes.js` — publicações, comentários, curtidas e reposts do YouTube, TikTok, Instagram e Twitter do celular, e a memória de cada jogador (histórico, inscrições e contas). Só o mestre recebe quem publicou de verdade; os jogadores recebem a publicação sem o dono.
- `celular/` — as telas do celular e do tablet, que abrem num quadro por cima do site.
  - `celular.js` é o aparelho (bloqueio, início, avisos, ligação e deitar), `cara.js` os ícones, fundos e capinhas, `ajustes.js` a personalização, `fotos.js` a galeria.
  - `zap.js`, `conversa.js` e `status.js` são o WhatsApp.
  - `redes.js` tem o que as quatro redes dividem (link colado, conta que publica, comentários), `video.js` toca os vídeos, e `youtube.js`, `tiktok.js`, `insta.js` e `twitter.js` são as telas.
  - `tablet.js` é o lado do mestre e `espelho.js` mostra a tela de um jogador ao vivo. Na sessão, o tablet abre estreito, ao lado do mapa.
- `src/volta.js` — a sessão aguenta queda: quem recarrega a página volta para onde estava, e os jogadores esperam o mestre por 10 minutos.
- `src/editor-ficha.js` — as janelas que editam, removem e criam qualquer parte da ficha: origem, classe, perícias, habilidades, rituais e itens. Remover sempre dá para desfazer. `src/pericias.js` tem a descrição e os testes de cada perícia.
- `src/livros.js` — o que entra além do livro básico: origens, poderes, trilhas, itens e itens amaldiçoados de Sobrevivendo ao Horror e Arquivos Secretos, com as nossas palavras. O campo `fonte` diz o livro e a página e aparece na tela. Os rituais novos ficam em `mesa/rituais-novos.js`.
- `src/oraculo.js` — o Oráculo da Gula, ritual da campanha: custo, pontos, limites, a janela de escolha, a forma pura (`PURA`) e as condições em `ficha.ativos` com `or`. A ficha e a mesa usam o mesmo código. O visual da janela e da tela roxa fica em `src/gula.css`
- `mesa/berserk.js` — a forma pura dentro da luta: 2 ações, escolha dos dados, desacordado no fim, efeitos em criaturas e o visual no mapa
- `src/efeitos.js` — o que cada origem, poder, item, modificação e maldição soma sozinho. As tabelas ligam o nome a uma lista de `[o que, quanto, em quê]`; o formato está explicado no começo do arquivo. Para automatizar algo novo, basta uma linha na tabela certa. A ficha guarda só as escolhas (`mods`, `mald`, `esc`, `ativos`), nunca o resultado da conta. Penalidade é número negativo, `vul`, `pvRod` ou `sanRod`: `PIORAR` lista as que a pessoa pode criar. O que só o combate sabe cumprir vai para a mesa em `marcas`, `limRit` e `rodada`.
- `src/loja.js` — o dinheiro dos personagens (`ficha.dinheiro` e o extrato `ficha.dinHist`) e as lojas dos NPCs: o painel do mestre, a loja na tela do jogador e a conferência de cada compra, sempre no PC do mestre. Cada mudança tem um nome único, então uma queda não perde nem repete dinheiro. O visual fica em `src/loja.css`.
- `src/backup.js` — baixa e restaura tudo da conta num arquivo `.qsmp`. `src/espaco.js` avisa quando o navegador fica sem espaço. `src/janela.js` tem as janelas dos três.
- `src/personagem.js` — exporta e importa um personagem num arquivo `.ficha`. Leva todos os campos do personagem, então o que for dele deve ficar guardado no próprio personagem.
- `mesa/tres.js` — o mapa em 3D: a planta da mesa ganha relevo na tela de todos quando o mestre abre. O motor da cena fica em `mesa/furna/` (a pedra em `furna.bin`, as texturas em `tex/`, os tokens com relevo em `img/`) e só é baixado no mapa da Furna. As paredes do 2D estão em `mesa/img/furna.json`.
- `trilhas/` — músicas de Kevin MacLeod (CC BY 4.0) e, em `trilhas/sons/`, gravações do BigSoundBank e do Freesound (CC0). Ver `trilhas/CREDITOS.md`.
- `vendor/` — cópias locais do React, do Trystero, do RNNoise e do DeepFilterNet3 (`vendor/dfn`, 22 MB, baixado só quando alguém abre o microfone) (assim o site não depende de CDN).
- `design/Estetica.dc.html` — referência da estética.

A capa do Caderno do Mestre fica em `src/capa.js`, com o nosso desenho em `src/capa/`. A arte do livro oficial não entra no repositório: o mestre traz de um arquivo `.qsmp`, e ela fica só no navegador dele.
