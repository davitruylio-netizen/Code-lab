# Sombras do Norte

Jogo original de ação e furtividade em mundo aberto, ambientado em Hálogaland (norte da Noruega) no ano de 872. A protagonista é **Eira Ulfsdóttir**, uma skjaldmær que caça os membros de uma ordem secreta mascarada, os Sem-Rosto.

Esta pasta contém o **menu principal** do jogo. A jogabilidade ainda não foi construída.

## Como abrir

Abra `index.html` em qualquer navegador moderno. Não precisa de servidor nem de instalação.

## O que o menu tem

- **Cenário animado em canvas:** fiorde à noite com aurora boreal, lua na fase real do dia, montanhas com reflexo na água, navios com lanternas, vila com fogueiras, neblina, neve, braseiro com fagulhas e Eira no penhasco. A câmera muda de enquadramento entre a tela de título, o menu e os submenus.
- **Trilha sonora gerada em tempo real (Web Audio):** zumbido grave, lira de arco em Ré dórico, tambor de moldura, vento, mar e fogo crepitando, além dos sons de interface e da trompa de conquista.
- **Abertura, tela de título e menu principal**, com cartão do último salvamento, notícias e dicas.
- **Novo jogo:** três dificuldades, modo de exploração, foco da progressão, opção de prólogo e morte permanente.
- **Carregar jogo:** espaços de salvamento com miniatura, detalhes e opção de apagar. Os salvamentos são de demonstração.
- **Opções em 5 abas:** Jogo, Controles (com troca de teclas), Gráficos, Áudio e Acessibilidade. As opções marcadas "ao vivo" mudam o menu na hora: qualidade, FPS, brilho, aurora, neblina, neve, volumes, tamanho da interface, alto contraste, correção para daltonismo, reduzir movimento e narrador.
- **Códice:** personagens (Eira com visualizador de 360°), mapa de Hálogaland desenhado em código, inimigos, arsenal e glossário nórdico.
- **Conquistas:** 24 runas. Algumas são de demonstração e 8 podem ser desbloqueadas no próprio menu.
- **Créditos** com rolagem, **tela de carregamento** e **prólogo** com menu de pausa.
- **Entrada:** teclado (setas/WASD, Enter, Esc, Q/E, R), mouse, toque e controle (gamepad). As dicas de comando no rodapé mudam conforme o dispositivo usado.
- **Modo cinema:** depois de 45 segundos sem mexer no menu principal, a interface some e fica só o cenário.

Opções, salvamentos e conquistas ficam guardados no navegador (`localStorage`).

## Arquivos

- `index.html`: estrutura das telas
- `menu.css`: visual
- `menu.js`: cenário, áudio, navegação e todas as telas
- `assets/eira/`: cinco ângulos da Eira, recortados do modelo de referência
- `assets/navio/`: dois lados do navio, recortados na linha d'água

## Créditos de arte

O modelo 3D de referência da Eira foi criado por BGLowMC na comunidade do Tripo 3D. O navio também foi gerado no Tripo 3D. Antes de publicar ou vender o jogo, confira a licença desse modelo ou gere um modelo próprio.
