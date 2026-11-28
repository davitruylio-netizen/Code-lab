# Automação diária — @davitruylio "contos das estrelas"

Este é o roteiro de trabalho que a tarefa diária agendada segue. Cada execução começa num container novo.

## Canal
- TikTok **@davitruylio** ("contos das estrelas"): historinhas curtas sobre o cosmos para todas as idades.
- Metricool: brand `8296266` (blogId), fuso `America/Sao_Paulo`.
- Windsor.ai: conector `tiktok_organic` (o teste gratuito só lê os últimos 30 dias).
- Formato: vertical 1080×1920, de **20 a 35 s**, voz Kokoro `pm_alex` (pt-BR, speed 1.05), legendas de até 3 palavras, trilha ambiente baixa.

## Passo a passo
1. **Preparar o container**
   ```bash
   git clone https://github.com/davitruylio-netizen/Code-lab code-lab && cd code-lab
   git checkout ccr-0a082c34-u0g2z0   # branch do projeto (é aqui que se faz o push)
   bash tiktok/tools/setup.sh          # Kokoro + skills HyperFrames
   HF="node $HOME/.claude/skills/hyperframes/scripts/plugin-cli.mjs"
   ```
2. **Medir**: ler no Windsor (`tiktok_organic`, últimos 30 dias) os campos `video_id, video_create_datetime, video_caption, video_duration, video_views_count, video_likes, video_comments, video_shares, video_favorites, video_new_followers, video_average_time_watched, video_full_watched_rate`. Ligar cada vídeo ao `historico.json` pela legenda ou pela data e gravar as métricas lá.
3. **Aprender**: comparar os vídeos (retenção = tempo médio ÷ duração, curtidas/views, comentários, seguidores novos). Escrever em `aprendizados.md` **uma entrada datada**: o que funcionou, o que piorou e **uma hipótese para testar hoje**. Mudar uma variável por vez (gancho, tema, duração, estilo visual, CTA).
4. **Escolher o tema**: usar `ideias.md` e os aprendizados. Não repetir um tema do `historico.json`. Pedidos que aparecerem nos comentários têm prioridade.
5. **Roteiro**: criar `tiktok/videos/vNN-slug/roteiro.json` (veja o da v01). Regras:
   - A **frase 1 é o gancho** e precisa surpreender sozinha, sem introdução.
   - Frases curtas, 7 a 10 frases, de 20 a 35 s no total.
   - A última frase é uma **pergunta para comentar**.
   - Os fatos precisam estar corretos (é um canal educativo); na dúvida, não afirme.
6. **Voz**: `cd tiktok/videos/vNN-slug && python3 ../../tools/narrar.py roteiro.json assets`
7. **Estilo**: alternar e comparar os 3 estilos (veja `historico.json`, campo `estilo`):
   - **2D brilho**: `tools/template_v01.html` + `videos/v01-*/build.py` (canvas, glow, partículas)
   - **2D chapado**: `tools/template_v02_2d.html` + `videos/v02-*/build.py` (ilustração flat, cores sólidas)
   - **3D (preferir este caminho)**: `tools/montar3d.py` + `tools/template_3d.html` + `tools/base3d.js` (helpers: `B3.setup`, `planetTex`, `glow`, `stars`, `toWorld`, `noise`). Cada vídeo tem só `build.py` (cenas HTML + animações de texto) e `cena3d.js` (função `render(t)`). Exemplos: v04 (Terra/Lua/eclipse), v05 (Saturno/banheira), v06 (paisagem com céu em shader). three.js fica local em `tools/lib/`, porque o CDN dele é bloqueado; o montador copia o arquivo para `assets/`. O v03 usa um modelo 3D antigo e independente.
   - **Historinha 3D** (v07, v08): igual ao 3D, usando `B3.character(cor, "r,g,b", tamanho)`, uma bolinha com olhos que piscam e sorriso (`update(t, cam, {wide, happy})`), e `B3.kid()` para a silhueta de criança. Roteiro em tom de conto ("Era uma vez…"), de 35 a 40 s, com final que liga a história ao espectador.
   - **3D cinema** (v09): `videos/v09-terra-com-aneis/cena3d.js` tem um pipeline próprio. A cena é renderizada em HDR (render target com MSAA), depois passa por bloom em 3 níveis, tonemapping ACES, vinheta, granulação e aberração cromática. A Terra é procedural (ruído 3D esférico deformado, luzes das cidades só no lado da noite, nuvens, atmosfera), os anéis têm sombra física da Terra, e o céu visto do chão usa a geometria real (`sunHour(H)` posiciona o Sol pelo ângulo horário). Use para temas "uau". Cada vídeo leva cerca de 2× mais tempo para renderizar. O v10 acrescenta **água com reflexo planar** (câmera espelhada no plano y=0 e `renderer.clippingPlanes`) e planetas com shader próprio. Depois do render, **reencode** com `ffmpeg -c:v libx264 -preset slow -crf 20 -maxrate 12M -bufsize 24M`, porque a granulação de filme deixa o arquivo com mais de 100 MB e o GitHub recusa. Não use comentários `/* */` no JS: eles quebram o parser de CSS do HyperFrames, e as fontes caem para serifada.
   - Legendas sempre via `tools/legendas.py`. No roteiro, use `"legenda"` com algarismos quando a fala tiver números por extenso.
8. **Vídeo**: carregar a skill `/hyperframes`. Partir do template e do `build.py` do estilo escolhido, mas **criar visuais próprios para o tema** (sementes fixas, cenas por frase; recursos externos ficam em `assets/`, porque CDNs além do gsap podem estar bloqueados). O quadro 0 já mostra o gancho. Texto dentro da área segura (x 120–888, e até 780 abaixo de y 840; legenda em y 1100–1230). Depois:
   - `$HF check --json` → zero erros
   - `$HF snapshot --at ...` → olhar o contact sheet
   - `$HF render --output ../../publicados/vNN-slug.mp4`
9. **Publicar o arquivo**: `git add` (sem os .wav) → commit → `git push origin ccr-0a082c34-u0g2z0`. O link público do vídeo fica em:
   `https://raw.githubusercontent.com/davitruylio-netizen/Code-lab/ccr-0a082c34-u0g2z0/tiktok/publicados/vNN-slug.mp4`
10. **Agendar no Metricool** (`createScheduledPost`), blogId `8296266`, às **18:00 America/Sao_Paulo** do dia, providers `[{"network":"tiktok"}]`, `media` = link acima, `tiktokData` com `isAigc: true` (voz e visual gerados), `privacyOption: PUBLIC_TO_EVERYONE`. Por enquanto vai **`draft: true`** (rascunho), para o dono aprovar. Legenda: frase-gancho + 1 linha + 5 hashtags (#astronomia #espaço #universo #ciencia #curiosidades + 1 do tema).
11. **Registrar**: adicionar a entrada em `historico.json` (versão, data, tema, gancho, hipótese testada, duração, arquivo, link do Metricool) → commit → push.
12. **Avisar o dono** com um resumo curto: tema, gancho, hipótese, link do rascunho e o que os números de ontem ensinaram. Se algo travar (falta de acesso, erro no Metricool, fato duvidoso), avisar e **não publicar**.

## Regras fixas
- Nunca publicar direto (`draft: false`) enquanto o dono não autorizar.
- Nunca inventar métricas. Sem dados novos, escrever "sem dados novos".
- Nada de marcas, personagens ou músicas de terceiros.
