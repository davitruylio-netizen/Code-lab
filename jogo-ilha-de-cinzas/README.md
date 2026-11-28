# Ilha de Cinzas

Jogo 3D de sobrevivência no navegador (three.js r158, um único arquivo `index.html`).

Seu avião caiu numa ilha vulcânica. Encontre as 4 peças do rádio, peça resgate na cabine e sobreviva à chuva de bombas vulcânicas até o helicóptero pousar na praia sinalizada.

- **Controles:** WASD para andar, Shift para correr, Espaço para pular, E para usar e arrastar o mouse para olhar. No celular há joystick e botões.
- **Mundo procedural:** relevo com vulcão e cratera, rio de lava animado, oceano com ondas e espuma, palmeiras com folhas recortadas, rochas, avião partido em chamas, fumaça e cinzas.
- **Imagem:** pós-processamento com bloom HDR, ACES, vinheta e granulação.
- **Som:** todo procedural (WebAudio): vento, mar, ronco do vulcão, fogo, explosões e helicóptero.
- **Para gravar o trailer:** defina `window.__CAPTURE = true` (passo de tempo controlado por fora) e `window.__HQ = true` (qualidade alta) antes de carregar a página. Use `window.__game` para mover a câmera e o personagem.
