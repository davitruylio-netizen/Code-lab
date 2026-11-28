# Ilha de Cinzas

Jogo 3D de sobrevivência no navegador (three.js r158, um único arquivo `index.html`).

Seu avião caiu numa ilha vulcânica. Encontre as 4 peças do rádio, peça resgate na cabine e sobreviva à chuva de bombas vulcânicas até o helicóptero pousar na praia sinalizada.

- **Controles:** WASD para andar, Shift para correr, Espaço para pular, E para usar e arrastar o mouse para olhar. No celular há joystick e botões.
- **Mundo procedural:** relevo com vulcão e cratera, rio de lava animado, oceano com ondas e espuma, palmeiras com folhas recortadas, rochas, avião partido em chamas, fumaça e cinzas.
- **Imagem:** pós-processamento com bloom HDR, ACES, vinheta e granulação.
- **Som:** todo procedural (WebAudio): vento, mar, ronco do vulcão, fogo, explosões e helicóptero.
- **Para gravar o trailer:** defina `window.__CAPTURE = true` (passo de tempo controlado por fora) e `window.__HQ = true` (qualidade alta) antes de carregar a página. Use `window.__game` para mover a câmera e o personagem.

## Personagem e animações
- **Personagem:** baseado no design do dono do canal (cabelo castanho bagunçado, barba, camiseta escura, colete marrom com capuz, cinto, jeans e botas). Montado sobre o manequim com esqueleto do Mesh2Motion: a pintura é feita por região, a partir do osso dominante de cada vértice, e cabelo, barba, colete, capuz e fivela ficam presos aos ossos.
- **Animações de captura de movimento:** idle, idle-hurt, walk, jog, sprint, jump-start/air/land, pick-up, interact, hit-chest, death-a e victory. A fase do passo é guiada pela distância percorrida, para o pé não deslizar.
- **Arquivos:** o modelo e os clipes ficam em `assets/personagem-pack.json` (GLBs em base64, porque o artefato não serve `.glb`). Os originais estão em `assets/personagem.glb` e `assets/anim/`.
- **Créditos:** Mesh2Motion (mesh2motion.org), arte CC0 (veja `assets/LICENCA-MESH2MOTION-CC0.md`). Os clipes derivados do CMU têm dados obtidos em mocap.cs.cmu.edu.
