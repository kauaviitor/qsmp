# QSMP

Site de mesa de RPG para um grupo de amigos: intro com o d20, criar conta, lado do Mestre (campanhas, jogadores, sessão) e lado do Jogador (personagens, fichas, inventário).

## Como rodar no seu PC

O site não precisa de build. Basta servir a pasta com qualquer servidor estático, por exemplo:

```
npx serve .
```

e abrir o endereço que aparecer (normalmente http://localhost:3000).

## Como está organizado

- `index.html` — página de entrada; carrega o React pelo esm.sh.
- `src/main.js` — abre a tela principal.
- `src/dc-lite.js` — pequeno motor que transforma as telas `.dc.html` em componentes React.
- `src/telas/Main.dc.html` — o app inteiro (template + lógica), vindo do protótipo.
- `design/Estetica.dc.html` — referência da estética (cores, fonte, botões).

## Estado atual

Por enquanto tudo fica salvo no `localStorage` de cada navegador, então cada pessoa vê só os próprios dados.
Próximos passos para jogar junto:

1. Hospedar de graça na Vercel ou Netlify (importar este repositório, sem configuração de build).
2. Trocar o `localStorage` pelo Supabase (plano grátis) para contas, campanhas e fichas compartilhadas e rolagens em tempo real.
3. Voz: usar o Discord junto.
