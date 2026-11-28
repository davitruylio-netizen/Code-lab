/* Sombras do Norte — menu principal
   Cenário em canvas, áudio sintetizado (Web Audio), navegação por teclado,
   mouse, toque e controle. Nada depende de servidor: tudo roda no navegador. */
(() => {
  'use strict';

  /* ================= utilidades ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const root = $('#root');

  const store = {
    get(k, d) { try { const v = localStorage.getItem('sdn.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('sdn.' + k, JSON.stringify(v)); } catch (e) { /* armazenamento indisponível */ } },
    del(k) { try { localStorage.removeItem('sdn.' + k); } catch (e) { /* idem */ } },
  };

  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
  function noise1(seed) {
    const r = rng(seed); const p = Array.from({ length: 512 }, r);
    return (x) => { const i = Math.floor(x), f = x - i, a = p[i & 511], b = p[(i + 1) & 511], u = f * f * (3 - 2 * f); return a + (b - a) * u; };
  }

  const RUNES = { a: 'ᚨ', b: 'ᛒ', c: 'ᚲ', d: 'ᛞ', e: 'ᛖ', f: 'ᚠ', g: 'ᚷ', h: 'ᚺ', i: 'ᛁ', j: 'ᛃ', k: 'ᚲ', l: 'ᛚ', m: 'ᛗ', n: 'ᚾ', o: 'ᛟ', p: 'ᛈ', q: 'ᚲ', r: 'ᚱ', s: 'ᛊ', t: 'ᛏ', u: 'ᚢ', v: 'ᚹ', w: 'ᚹ', x: 'ᚲᛊ', y: 'ᛃ', z: 'ᛉ', 'þ': 'ᚦ', 'ð': 'ᚦ', 'æ': 'ᚨ', 'ø': 'ᛟ', 'ǫ': 'ᛟ' };
  const toRunes = (s) => s.toLowerCase().replace(/ð/g, 'þ').normalize('NFD').replace(/[̀-ͯ]/g, '')
    .split('').map((c) => (c === ' ' ? ' ' : RUNES[c] || '')).join('');

  const FUTHARK = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ';

  /* ================= configurações ================= */
  const reducePref = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const OPTION_TABS = [
    { id: 'jogo', label: 'Jogo' },
    { id: 'controles', label: 'Controles' },
    { id: 'graficos', label: 'Gráficos' },
    { id: 'audio', label: 'Áudio' },
    { id: 'acess', label: 'Acessibilidade' },
  ];

  const OPTIONS = [
    // ---- Jogo
    { tab: 'jogo', group: 'Idioma e legendas' },
    { tab: 'jogo', id: 'lang', label: 'Idioma do texto', type: 'select', options: ['Português (Brasil)', 'English', 'Español', 'Norsk bokmål'], def: 0, desc: 'Idioma dos menus, do diário e das legendas.', note: 'Nesta versão só o português está traduzido.' },
    { tab: 'jogo', id: 'voice', label: 'Idioma das vozes', type: 'select', options: ['Nórdico antigo', 'Português (Brasil)', 'English'], def: 0, desc: 'As falas em nórdico antigo foram pensadas para jogar com legendas ligadas. Mais imersivo, mais lento de ler em combate.' },
    { tab: 'jogo', id: 'subs', label: 'Legendas', type: 'toggle', def: true, desc: 'Mostra as falas de personagens e as conversas que Eira ouve escondida.', preview: 'subs' },
    { tab: 'jogo', id: 'subSize', label: 'Tamanho das legendas', type: 'select', options: ['Pequeno', 'Médio', 'Grande', 'Enorme'], def: 1, desc: 'Tamanho do texto das legendas durante o jogo.', preview: 'subs' },
    { tab: 'jogo', id: 'subBg', label: 'Fundo das legendas', type: 'slider', min: 0, max: 100, step: 5, def: 45, unit: '%', desc: 'Opacidade da faixa escura atrás das legendas. Ajuda a ler contra neve e fogo.', preview: 'subs' },
    { tab: 'jogo', id: 'speaker', label: 'Nome de quem fala', type: 'toggle', def: true, desc: 'Mostra o nome do personagem antes de cada fala.', preview: 'subs' },
    { tab: 'jogo', group: 'Jogabilidade' },
    { tab: 'jogo', id: 'difficulty', label: 'Dificuldade', type: 'select', options: ['Caminhante', 'Saqueadora', 'Lenda das Sagas'], def: 1, desc: 'Pode ser trocada a qualquer momento, exceto em partidas com morte permanente.' },
    { tab: 'jogo', id: 'detection', label: 'Indicador de detecção', type: 'select', options: ['Completo', 'Só quando notada', 'Desligado'], def: 0, desc: 'Um olho sobre a cabeça do inimigo enche conforme ele percebe Eira. Branco: desconfiado. Vermelho: alerta total.' },
    { tab: 'jogo', id: 'wolfSense', label: 'Sentidos do Lobo', type: 'select', options: ['Toque para ativar', 'Manter pressionado'], def: 0, desc: 'Revela inimigos, rastros e pontos de escalada através de paredes por alguns segundos.' },
    { tab: 'jogo', id: 'tutorials', label: 'Dicas de tutorial', type: 'toggle', def: true, desc: 'Mostra dicas na primeira vez que uma mecânica aparece.' },
    { tab: 'jogo', id: 'autosave', label: 'Salvamento automático', type: 'select', options: ['A cada 5 minutos', 'A cada 10 minutos', 'Só em fogueiras'], def: 0, desc: 'Fogueiras de acampamento sempre salvam, independentemente desta opção.' },
    { tab: 'jogo', group: 'Interface na tela' },
    { tab: 'jogo', id: 'hudPreset', label: 'Predefinição', type: 'select', options: ['Completa', 'Mínima', 'Imersiva (sem interface)', 'Personalizada'], def: 0, desc: 'A imersiva esconde tudo: guie-se pelo sol, pelo vento e pelos corvos.' },
    { tab: 'jogo', id: 'hudCompass', label: 'Bússola', type: 'toggle', def: true, desc: 'Faixa no topo da tela com pontos cardeais e marcadores.' },
    { tab: 'jogo', id: 'hudHealth', label: 'Vida e vigor', type: 'toggle', def: true, desc: 'Barras de vida e de vigor no canto inferior esquerdo.' },
    { tab: 'jogo', id: 'hudMarkers', label: 'Marcadores de missão', type: 'toggle', def: true, desc: 'Mostra o próximo objetivo no mundo. Desligue para seguir só as pistas do diário.' },
    { tab: 'jogo', id: 'hudDamage', label: 'Números de dano', type: 'toggle', def: false, desc: 'Mostra o dano causado em cada golpe.' },

    // ---- Controles
    { tab: 'controles', group: 'Câmera' },
    { tab: 'controles', id: 'sensX', label: 'Sensibilidade horizontal', type: 'slider', min: 1, max: 10, step: 1, def: 5, desc: 'Velocidade da câmera para os lados.' },
    { tab: 'controles', id: 'sensY', label: 'Sensibilidade vertical', type: 'slider', min: 1, max: 10, step: 1, def: 5, desc: 'Velocidade da câmera para cima e para baixo.' },
    { tab: 'controles', id: 'invertY', label: 'Inverter eixo vertical', type: 'toggle', def: false, desc: 'Empurrar para cima faz a câmera olhar para baixo, como num avião.' },
    { tab: 'controles', id: 'invertX', label: 'Inverter eixo horizontal', type: 'toggle', def: false, desc: 'Inverte o giro da câmera para os lados.' },
    { tab: 'controles', id: 'shake', label: 'Tremor de câmera', type: 'slider', min: 0, max: 100, step: 10, def: 70, unit: '%', desc: 'Intensidade do tremor em impactos, quedas e trovões. Diminua se sentir enjoo.' },
    { tab: 'controles', group: 'Controle (gamepad)' },
    { tab: 'controles', id: 'vibration', label: 'Vibração', type: 'toggle', def: true, desc: 'Vibra ao bloquear golpes, ao ser detectada e a cada batida do coração em furtividade.' },
    { tab: 'controles', id: 'vibStrength', label: 'Força da vibração', type: 'slider', min: 0, max: 100, step: 10, def: 80, unit: '%', desc: 'Intensidade dos motores de vibração.' },
    { tab: 'controles', id: 'aimAssist', label: 'Assistência de mira', type: 'select', options: ['Desligada', 'Leve', 'Forte'], def: 1, desc: 'Ajuda a mirar arremessos de machado e flechas.' },
    { tab: 'controles', id: 'sprintMode', label: 'Correr', type: 'select', options: ['Manter pressionado', 'Alternar'], def: 0, desc: 'Como o botão de correr funciona.' },
    { tab: 'controles', group: 'Teclado e mouse', keys: true },

    // ---- Gráficos
    { tab: 'graficos', group: 'Tela' },
    { tab: 'graficos', id: 'display', label: 'Modo de exibição', type: 'select', options: ['Janela', 'Tela cheia'], def: 0, live: true, desc: 'Tela cheia esconde as barras do navegador. Alguns aplicativos não permitem.' },
    { tab: 'graficos', id: 'quality', label: 'Qualidade de imagem', type: 'select', options: ['Baixa', 'Média', 'Alta', 'Épica'], def: 2, live: true, desc: 'Resolução interna do cenário. Baixe em aparelhos que esquentam ou travam.', preview: 'quality' },
    { tab: 'graficos', id: 'fps', label: 'Limite de quadros', type: 'select', options: ['30 FPS', '60 FPS', 'Sem limite'], def: 1, live: true, desc: '30 FPS economiza bateria em tablets e celulares.', preview: 'quality' },
    { tab: 'graficos', id: 'fov', label: 'Campo de visão', type: 'slider', min: 60, max: 110, step: 1, def: 80, unit: '°', desc: 'Quanto do mundo cabe na tela. Valores altos ajudam em telas largas.' },
    { tab: 'graficos', id: 'brightness', label: 'Brilho', type: 'slider', min: 0, max: 100, step: 2, def: 50, live: true, desc: 'Ajuste até que a runa da esquerda fique quase invisível e a da direita bem nítida.', preview: 'calib' },
    { tab: 'graficos', group: 'Atmosfera' },
    { tab: 'graficos', id: 'aurora', label: 'Aurora boreal', type: 'toggle', def: true, live: true, desc: 'As luzes do norte no céu noturno.' },
    { tab: 'graficos', id: 'fog', label: 'Neblina', type: 'select', options: ['Desligada', 'Leve', 'Volumétrica'], def: 2, live: true, desc: 'Neblina sobre os fiordes. Em jogo, a neblina densa também esconde Eira dos inimigos.' },
    { tab: 'graficos', id: 'snow', label: 'Densidade da neve', type: 'slider', min: 0, max: 100, step: 5, def: 60, unit: '%', live: true, desc: 'Quantidade de flocos caindo.', preview: 'quality' },
    { tab: 'graficos', id: 'embers', label: 'Brasas e fagulhas', type: 'toggle', def: true, live: true, desc: 'Fagulhas que sobem dos braseiros.' },
    { tab: 'graficos', id: 'grain', label: 'Granulação de filme', type: 'toggle', def: true, live: true, desc: 'Textura sutil de película sobre a imagem.' },
    { tab: 'graficos', id: 'shadows', label: 'Sombras', type: 'select', options: ['Baixas', 'Médias', 'Altas', 'Ultra'], def: 2, desc: 'Qualidade das sombras projetadas pelas tochas e pela lua.' },
    { tab: 'graficos', id: 'motionBlur', label: 'Desfoque de movimento', type: 'toggle', def: false, desc: 'Desfoca a imagem em giros rápidos de câmera.' },
    { tab: 'graficos', id: 'dof', label: 'Profundidade de campo', type: 'toggle', def: true, desc: 'Desfoca o fundo em conversas e na mira.' },

    // ---- Áudio
    { tab: 'audio', group: 'Volume' },
    { tab: 'audio', id: 'volMaster', label: 'Volume geral', type: 'slider', min: 0, max: 100, step: 5, def: 80, unit: '%', live: true, desc: 'Controla todos os sons do jogo.' },
    { tab: 'audio', id: 'volMusic', label: 'Música', type: 'slider', min: 0, max: 100, step: 5, def: 65, unit: '%', live: true, desc: 'Lira de arco, tambor de moldura e zumbido grave do tema principal.' },
    { tab: 'audio', id: 'volSfx', label: 'Efeitos', type: 'slider', min: 0, max: 100, step: 5, def: 80, unit: '%', live: true, desc: 'Sons de interface, golpes, passos e portas.' },
    { tab: 'audio', id: 'volAmb', label: 'Ambiente', type: 'slider', min: 0, max: 100, step: 5, def: 70, unit: '%', live: true, desc: 'Vento, fogo crepitando e mar ao fundo.' },
    { tab: 'audio', id: 'volVoice', label: 'Vozes', type: 'slider', min: 0, max: 100, step: 5, def: 90, unit: '%', desc: 'Falas de personagens e narração.' },
    { tab: 'audio', group: 'Saída' },
    { tab: 'audio', id: 'output', label: 'Saída de áudio', type: 'select', options: ['Alto-falantes', 'Fones de ouvido (3D)', 'Surround 5.1'], def: 1, desc: 'Com fones em modo 3D, passos de guardas soam na direção certa.' },
    { tab: 'audio', id: 'range', label: 'Faixa dinâmica', type: 'select', options: ['Noturna', 'Padrão', 'Ampla'], def: 1, live: true, desc: 'A noturna comprime os sons altos para não acordar ninguém.' },
    { tab: 'audio', id: 'muteBlur', label: 'Silenciar fora de foco', type: 'toggle', def: true, live: true, desc: 'Pausa o som quando você troca de aba ou de aplicativo.' },
    { tab: 'audio', id: 'testSound', label: 'Testar som', type: 'button', button: 'Tocar trompa', desc: 'Toca a trompa de guerra para conferir volume e canais.' },

    // ---- Acessibilidade
    { tab: 'acess', group: 'Visão' },
    { tab: 'acess', id: 'uiScale', label: 'Tamanho da interface', type: 'slider', min: 80, max: 140, step: 5, def: 100, unit: '%', live: true, desc: 'Aumenta textos e botões de todos os menus.' },
    { tab: 'acess', id: 'highContrast', label: 'Alto contraste', type: 'toggle', def: false, live: true, desc: 'Fundos mais escuros e textos brancos puros nos menus.' },
    { tab: 'acess', id: 'colorblind', label: 'Correção para daltonismo', type: 'select', options: ['Desligada', 'Protanopia', 'Deuteranopia', 'Tritanopia'], def: 0, live: true, desc: 'Ajusta as cores para separar melhor vermelho, verde e azul. Afeta o cenário e a interface.', preview: 'colors' },
    { tab: 'acess', id: 'reduceMotion', label: 'Reduzir movimento', type: 'toggle', def: reducePref, live: true, desc: 'Desliga animações de tela, neve e partículas.' },
    { tab: 'acess', group: 'Leitura e controles' },
    { tab: 'acess', id: 'narrator', label: 'Narrador de menus', type: 'toggle', def: false, live: true, desc: 'Lê em voz alta o item selecionado. Usa a voz do seu sistema.' },
    { tab: 'acess', id: 'qte', label: 'Eventos de botão', type: 'select', options: ['Pressionar repetidamente', 'Manter pressionado'], def: 0, desc: 'Troca sequências de toques rápidos por segurar o botão.' },
    { tab: 'acess', id: 'combatSlow', label: 'Câmera lenta ao mirar', type: 'toggle', def: false, desc: 'Desacelera o tempo enquanto você mira um arremesso.' },
    { tab: 'acess', group: 'Dados' },
    { tab: 'acess', id: 'resetAll', label: 'Restaurar todas as opções', type: 'button', button: 'Restaurar', danger: true, desc: 'Volta todas as abas para os valores de fábrica. Salvamentos e conquistas não são afetados.' },
    { tab: 'acess', id: 'wipe', label: 'Apagar dados deste navegador', type: 'button', button: 'Apagar', danger: true, desc: 'Remove salvamentos, conquistas e opções guardados neste navegador.' },
  ];

  const ACTIONS = [
    { id: 'fwd', label: 'Andar para frente', def: 'KeyW', pad: 'LS ↑', desc: 'Movimento básico.' },
    { id: 'bwd', label: 'Andar para trás', def: 'KeyS', pad: 'LS ↓', desc: 'Movimento básico.' },
    { id: 'lft', label: 'Andar para a esquerda', def: 'KeyA', pad: 'LS ←', desc: 'Movimento básico.' },
    { id: 'rgt', label: 'Andar para a direita', def: 'KeyD', pad: 'LS →', desc: 'Movimento básico.' },
    { id: 'jump', label: 'Saltar e escalar', def: 'Space', pad: 'A', desc: 'Segure perto de paredes de pedra, mastros e telhados para escalar.' },
    { id: 'crouch', label: 'Furtividade', def: 'KeyC', pad: 'B', desc: 'Agacha e abafa os passos. Na neve funda, Eira fica quase invisível.' },
    { id: 'sprint', label: 'Correr', def: 'ShiftLeft', pad: 'LS ●', desc: 'Gasta vigor e faz barulho.' },
    { id: 'attack', label: 'Golpe de machado', def: 'Mouse0', pad: 'RB', desc: 'Golpe rápido. Encadeie até três.' },
    { id: 'heavy', label: 'Golpe pesado', def: 'KeyR', pad: 'RT', desc: 'Lento, mas quebra a guarda de escudos.' },
    { id: 'block', label: 'Erguer escudo', def: 'Mouse2', pad: 'LB', desc: 'Bloqueia golpes. No momento exato, desequilibra o inimigo.' },
    { id: 'assassinate', label: 'Assassinato silencioso', def: 'KeyF', pad: 'X', desc: 'Só funciona com o alvo desatento. Por trás, por cima ou de dentro de um esconderijo.' },
    { id: 'throw', label: 'Arremessar machado', def: 'KeyQ', pad: 'LT + RT', desc: 'Arremessa o machado. Ele volta só se você for buscar.' },
    { id: 'sense', label: 'Sentidos do Lobo', def: 'KeyV', pad: 'RS ●', desc: 'Revela inimigos e rastros por alguns segundos.' },
    { id: 'whistle', label: 'Assobiar', def: 'KeyG', pad: '✚ ↓', desc: 'Atrai o guarda mais próximo até a sua posição.' },
    { id: 'interact', label: 'Interagir e saquear', def: 'KeyE', pad: 'X', desc: 'Abrir portas, saquear baús, falar.' },
    { id: 'smoke', label: 'Bafo de Niflheim', def: 'Digit1', pad: '✚ →', desc: 'Bomba de fumaça que cega quem estiver por perto.' },
    { id: 'map', label: 'Mapa', def: 'KeyM', pad: 'View', desc: 'Abre o mapa de Hálogaland.' },
    { id: 'journal', label: 'Diário de sagas', def: 'KeyJ', pad: 'Menu', desc: 'Missões, alvos e anotações de Eira.' },
  ];

  const DEFAULTS = {};
  OPTIONS.forEach((o) => { if (o.id && 'def' in o) DEFAULTS[o.id] = o.def; });
  const settings = Object.assign({}, DEFAULTS, store.get('settings', {}));
  const binds = Object.assign(Object.fromEntries(ACTIONS.map((a) => [a.id, a.def])), store.get('binds', {}));

  let saveTimer = 0;
  function persistSettings() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { store.set('settings', settings); store.set('binds', binds); showSaving(); }, 350);
  }

  /* ================= dados do jogo ================= */
  const DEMO_SAVES = [
    { id: 'auto', kind: 'Automático', ch: 'Capítulo III', title: 'O Fiorde Sangrento', loc: 'Fiorde Sangrento · Hálogaland', lvl: 23, time: 52320, pct: 47, date: '2026-11-27T23:41:00', seed: 7, pal: 'dusk', kills: 61, ghosts: 18, silver: 1240,
      recap: 'Anteriormente: Gunnvor revelou que o jarl Hrafn esconde uma lista com os nomes dos Sem-Rosto. A lista está num drakkar ancorado no Fiorde Sangrento, guardado por huskarls e por uma arqueira que nunca erra.' },
    { id: 'm1', kind: 'Manual 1', ch: 'Capítulo III', title: 'O Fiorde Sangrento', loc: 'Hof de Gunnvor', lvl: 22, time: 50110, pct: 45, date: '2026-11-27T21:05:00', seed: 3, pal: 'aurora', kills: 58, ghosts: 17, silver: 980,
      recap: 'Anteriormente: Eira chegou ao templo de Gunnvor seguindo os corvos. A vidente aceitou ensinar o resto dos Sentidos do Lobo em troca de um favor que ainda não disse qual é.' },
    { id: 'm2', kind: 'Manual 2', ch: 'Capítulo II', title: 'Juramento de Sangue', loc: 'Ulfheim (ruínas)', lvl: 15, time: 29140, pct: 28, date: '2026-11-20T19:12:00', seed: 11, pal: 'ember', kills: 31, ghosts: 9, silver: 410,
      recap: 'Anteriormente: entre as cinzas de Ulfheim, Eira encontrou uma máscara de bétula e o machado do pai. Jurou sobre o fogo que nenhum Sem-Rosto veria o próximo inverno.' },
    { id: 'm3', empty: true, kind: 'Manual 3' },
  ];
  let saves = store.get('saves', null) || JSON.parse(JSON.stringify(DEMO_SAVES));
  const persistSaves = () => { store.set('saves', saves); showSaving(); };
  const latestSave = () => saves.filter((s) => !s.empty).sort((a, b) => b.date.localeCompare(a.date))[0];

  const fmtTime = (sec) => `${Math.floor(sec / 3600)}h ${String(Math.floor((sec % 3600) / 60)).padStart(2, '0')}min`;
  const fmtDate = (iso) => {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  };

  const TIPS = [
    'Guardas com tochas enxergam mais longe, mas ficam cegos para o que está fora da luz.',
    'Neve funda abafa os passos. Pedra e madeira, não.',
    'Assobie atrás de uma parede para atrair um sentinela até você.',
    'Berserkers não sentem medo: não adianta assustá-los com corpos.',
    'Corvos circulando sobre um lugar indicam segredos. Siga-os.',
    'O escudo de tília racha. Conserte-o em qualquer fogueira.',
    'Lobos de guerra farejam contra o vento. Aproxime-se a favor dele.',
    'Um machado arremessado não volta sozinho. Lembre-se de buscá-lo.',
    'Sentidos do Lobo mostram rastros recentes em vermelho e antigos em cinza.',
    'Quem morre em silêncio não dá alarme. Quem grita, sim.',
    'Fumaça de Niflheim também apaga tochas próximas.',
    'No Þing, as armas ficam do lado de fora. Os segredos, não.',
  ];

  const NEWS = [
    { t: 'v0.1.0 · Menu principal', d: 'Opções completas, Códice, mapa, conquistas e trilha sonora gerada em tempo real.' },
    { t: 'Próxima etapa', d: 'Protótipo de furtividade em terceira pessoa: telhados de Ulfheim e o primeiro alvo.' },
    { t: 'Eira ganhou forma', d: 'Modelo de referência importado do Tripo 3D, com cinco ângulos no Códice.' },
  ];

  const ACH = [
    { id: 'a1', rune: 'ᚠ', name: 'Cinzas e Juramento', desc: 'Conclua o prólogo em Ulfheim.', at: '2026-11-02' },
    { id: 'a2', rune: 'ᚢ', name: 'Pés de Lince', desc: 'Atravesse uma vila inteira sem ser vista.', at: '2026-11-04' },
    { id: 'a3', rune: 'ᚦ', name: 'O Primeiro Nome', desc: 'Elimine o primeiro alvo dos Sem-Rosto.', at: '2026-11-08' },
    { id: 'a4', rune: 'ᚨ', name: 'Fala Mansa', desc: 'Resolva uma disputa no Þing sem sacar o machado.', at: '2026-11-09' },
    { id: 'a5', rune: 'ᚲ', name: 'Mestre das Tochas', desc: 'Apague 25 tochas com fumaça ou neve.', at: '2026-11-15' },
    { id: 'a6', rune: 'ᚷ', name: 'Presente dos Corvos', desc: 'Encontre o primeiro segredo marcado por corvos.', at: '2026-11-15' },
    { id: 'a7', rune: 'ᚺ', name: 'Tempestade de Granizo', desc: 'Derrube três inimigos com um único machado arremessado.', at: '2026-11-20' },
    { id: 'a8', rune: 'ᚾ', name: 'Juramento de Sangue', desc: 'Conclua o Capítulo II.', at: '2026-11-20' },
    { id: 'a9', rune: 'ᛃ', name: 'Fantasma do Fiorde', desc: 'Conclua 15 missões sem disparar alarmes.', at: '2026-11-26' },
    { id: 'a10', rune: 'ᛈ', name: 'Caçadora de Jarls', desc: 'Elimine os sete jarls ligados aos Sem-Rosto.', progress: [3, 7] },
    { id: 'a11', rune: 'ᛉ', name: 'Pele de Lobo', desc: 'Atinja o nível 30.', progress: [23, 30] },
    { id: 'a12', rune: 'ᛊ', name: 'Todas as Pedras Rúnicas', desc: 'Leia as 40 pedras rúnicas de Hálogaland.', progress: [17, 40] },
    { id: 'a13', rune: 'ᛏ', name: 'Holmgang', desc: 'Vença um duelo formal sem usar o escudo.' },
    { id: 'a14', rune: 'ᛒ', name: 'O Lobo Não Ruge', desc: 'Conclua o jogo em Lenda das Sagas sem ser detectada.' },
    { id: 'a15', rune: 'ᛖ', name: 'Fim da Lista', desc: 'Descubra quem está por trás das máscaras.' },
    { id: 'a16', rune: 'ᛗ', name: 'Irmão Perdido', desc: '???', secret: true },
    // conquistas que podem ser liberadas neste menu
    { id: 'tinker', rune: 'ᛁ', name: 'Mãos de Ferreira', desc: 'Mude qualquer opção.', live: true },
    { id: 'listener', rune: 'ᛚ', name: 'Ouvido de Lobo', desc: 'Ligue o som e ajuste o volume da música.', live: true },
    { id: 'scholar', rune: 'ᛜ', name: 'Leitora de Runas', desc: 'Abra o Códice.', live: true },
    { id: 'spin', rune: 'ᚹ', name: 'Olhar em Volta', desc: 'Gire Eira uma volta completa no Códice.', live: true },
    { id: 'carto', rune: 'ᛞ', name: 'Cartógrafa', desc: 'Examine todos os lugares do mapa.', live: true, progress: [0, 8] },
    { id: 'credits', rune: 'ᛟ', name: 'Nomes nas Pedras', desc: 'Assista aos créditos até o fim.', live: true },
    { id: 'binder', rune: 'ᛇ', name: 'Do Seu Jeito', desc: 'Troque a tecla de uma ação.', live: true },
    { id: 'night', rune: 'ᛋ', name: 'Insônia no Norte', desc: 'Abra o menu entre meia-noite e cinco da manhã.', live: true },
  ];
  const achState = store.get('ach', {});
  const visitedPlaces = new Set(store.get('visited', []));

  const CHARACTERS = [
    { id: 'eira', name: 'Eira Ulfsdóttir', kicker: 'Protagonista', icon: 'ᛖ', viewer: true,
      bio: 'Filha do caçador Ulf, Eira cresceu entre os fiordes do norte aprendendo a seguir rastros na neve e a esperar em silêncio. Quando os Sem-Rosto queimaram Ulfheim e levaram seu irmão, ela pegou o machado do pai e um escudo rachado e jurou caçar cada mascarado da ordem, um de cada vez, sem que eles a vissem chegar.',
      quote: 'O lobo não ruge antes de morder.',
      facts: [['Idade', '24 invernos'], ['Origem', 'Ulfheim, Hálogaland'], ['Arma', 'Mordida do Inverno'], ['Escudo', 'Ylfa'], ['Estilo', 'Emboscada e furtividade'], ['Pintura', 'Sangue de amora']] },
    { id: 'hrafn', name: 'Hrafn, o Pálido', kicker: 'Antagonista', icon: 'ᚺ',
      bio: 'Jarl de Skíringssal e a mão visível dos Sem-Rosto. Fala manso, paga bem os escaldos e nunca suja as próprias mãos. Ninguém lembra de vê-lo perder a calma, nem no dia em que mandou afogar três irmãos no fiorde.',
      quote: 'Um rei precisa de muitos braços. Eu só preciso dos que não fazem perguntas.',
      facts: [['Título', 'Jarl de Skíringssal'], ['Guarda', '40 huskarls'], ['Fraqueza', 'Vaidade'], ['Visto pela última vez', 'Salão de Skíringssal']] },
    { id: 'gunnvor', name: 'Gunnvor Seiðkona', kicker: 'Mentora', icon: 'ᛊ',
      bio: 'Vidente que vive num hof isolado nas montanhas. Foi ela quem ensinou a Eira os Sentidos do Lobo, a arte de ouvir o que a neve conta. Gunnvor sabe mais sobre os Sem-Rosto do que admite, e cobra caro por cada verdade.',
      quote: 'As nornas tecem. Eu só leio o fio de trás para frente.',
      facts: [['Ofício', 'Seiðr (profecia)'], ['Morada', 'Hof nas montanhas'], ['Aliada desde', 'Capítulo II']] },
    { id: 'bjarki', name: 'Bjarki Ulfsson', kicker: 'Irmão desaparecido', icon: 'ᛒ',
      bio: 'Irmão mais novo de Eira, levado vivo na noite do ataque a Ulfheim. Ninguém sabe por que os Sem-Rosto pouparam um menino de quinze anos.',
      quote: 'Você volta antes do degelo, não volta?',
      facts: [['Idade', '15 invernos'], ['Paradeiro', 'Desconhecido']] },
    { id: 'faceless', name: 'Os Sem-Rosto', kicker: 'Facção', icon: 'ᛗ',
      bio: 'Ordem secreta que usa máscaras de casca de bétula. Compram jarls, calam escaldos e queimam vilas que se recusam a jurar. O objetivo declarado é unir o norte sob um único rei. O verdadeiro, ninguém de fora sabe.',
      quote: 'Sem rosto, sem nome, sem fim.',
      facts: [['Membros conhecidos', '7 de 12'], ['Símbolo', 'Máscara de bétula'], ['Ponto fraco', 'A lista de nomes']] },
  ];

  const ENEMIES = [
    { id: 'sentinela', name: 'Sentinela', icon: 'ᛚ', threat: 1, bio: 'Vigia com tocha e trompa. Se soprar a trompa, a vila inteira acorda.', facts: [['Percepção', '20 passos'], ['Vida', 'Baixa'], ['Fraqueza', 'Assobio e escuridão']], tactics: 'Apague a tocha mais próxima e espere ele ir verificar.' },
    { id: 'huskarl', name: 'Huskarl', icon: 'ᚺ', threat: 2, bio: 'Guarda pessoal de um jarl. Escudo pesado, cota de malha, paciência infinita.', facts: [['Percepção', '25 passos'], ['Vida', 'Alta'], ['Fraqueza', 'Golpe pesado quebra a guarda']], tactics: 'Nunca enfrente dois de frente. Separe-os com um assobio.' },
    { id: 'arqueira', name: 'Arqueira Sem-Rosto', icon: 'ᛉ', threat: 3, bio: 'Fica nos telhados e nos mastros. Vê longe e dispara antes de gritar.', facts: [['Percepção', '40 passos'], ['Vida', 'Média'], ['Fraqueza', 'Fumaça e combate corpo a corpo']], tactics: 'Prioridade número um em qualquer infiltração.' },
    { id: 'berserker', name: 'Berserker', icon: 'ᛒ', threat: 4, bio: 'Veste pele de urso e luta em transe. Não sente dor nem medo.', facts: [['Percepção', '15 passos'], ['Vida', 'Muito alta'], ['Fraqueza', 'Não percebe ataques por cima']], tactics: 'Não pode ser assassinado de frente. Salte sobre ele de um telhado.' },
    { id: 'seidmadr', name: 'Seiðmaðr', icon: 'ᛊ', threat: 4, bio: 'Feiticeiro dos Sem-Rosto. Cria névoa ilusória e percebe quando os Sentidos do Lobo estão ativos.', facts: [['Percepção', 'Especial'], ['Vida', 'Baixa'], ['Fraqueza', 'Machado arremessado']], tactics: 'Desligue os Sentidos do Lobo perto dele e ataque à distância.' },
    { id: 'lobo', name: 'Lobo de Guerra', icon: 'ᚹ', threat: 3, bio: 'Criado para caçar pessoas. Fareja Eira mesmo escondida na neve funda.', facts: [['Percepção', 'Faro: 30 passos'], ['Vida', 'Média'], ['Fraqueza', 'Carne envenenada']], tactics: 'Aproxime-se sempre a favor do vento.' },
  ];

  const ARSENAL = [
    { id: 'axe', name: 'Mordida do Inverno', icon: 'ᚦ', kicker: 'Machado barbado', bio: 'O machado de caça de Ulf. A lâmina em forma de barba prende escudos e puxa a guarda do inimigo para baixo.', stats: [['Dano', 72], ['Velocidade', 64], ['Silêncio', 58], ['Alcance', 40]] },
    { id: 'shield', name: 'Ylfa', icon: 'ᛟ', kicker: 'Escudo redondo de tília', bio: 'Leve e barato, racha fácil. A pintura azul é da mãe de Eira, que morreu antes do ataque.', stats: [['Defesa', 74], ['Peso', 35], ['Durabilidade', 52], ['Desequilíbrio', 66]] },
    { id: 'knife', name: 'Presa', icon: 'ᛇ', kicker: 'Faca de osso', bio: 'Esculpida de um dente de baleia. Não brilha na luz da lua, por isso é a favorita para assassinatos.', stats: [['Dano', 38], ['Velocidade', 92], ['Silêncio', 96], ['Alcance', 12]] },
    { id: 'bow', name: 'Arco de Teixo', icon: 'ᛃ', kicker: 'Arco curto de caça', bio: 'Curto o bastante para usar agachada. As flechas de penas de corvo assobiam menos.', stats: [['Dano', 55], ['Velocidade', 48], ['Silêncio', 80], ['Alcance', 90]] },
    { id: 'smoke', name: 'Bafo de Niflheim', icon: 'ᚾ', kicker: 'Bomba de fumaça', bio: 'Pote de barro com cinza, enxofre e musgo seco. Cega, faz tossir e apaga tochas.', stats: [['Raio', 60], ['Duração', 45], ['Silêncio', 70], ['Carga máx.', 30]] },
  ];

  const GLOSSARY = [
    ['Drengr', 'Pessoa de honra e coragem. O maior elogio que um nórdico pode receber.'],
    ['Skjaldmær', 'Donzela do escudo: mulher que luta como guerreira.'],
    ['Jarl', 'Senhor de uma região, abaixo apenas do rei. Comanda huskarls e cobra tributos.'],
    ['Huskarl', 'Guerreiro da guarda pessoal de um jarl, pago e alimentado no salão dele.'],
    ['Þing', 'Assembleia de homens livres onde se resolvem disputas e se fazem leis. Armas ficam do lado de fora.'],
    ['Holmgang', 'Duelo formal num espaço demarcado. Quem sai do limite perde.'],
    ['Wergild', 'O preço de um homem: multa paga à família de quem foi morto para evitar vingança.'],
    ['Seiðr', 'Magia de profecia e de influência, ligada às videntes.'],
    ['Nornas', 'As três fiandeiras que tecem o destino de deuses e mortais.'],
    ['Fylgja', 'Espírito que acompanha uma pessoa, muitas vezes em forma de animal.'],
    ['Drakkar', 'Navio longo de guerra, com proa em forma de dragão ou serpente.'],
    ['Rǫst', 'Medida de distância, mais ou menos o quanto se anda entre dois descansos. Usada no mapa.'],
  ];

  const PLACES = [
    { id: 'ulfheim', name: 'Ulfheim', x: 0.60, y: 0.17, kicker: 'Vila natal · ruínas', bio: 'Vila de caçadores e pescadores no extremo norte. Queimada pelos Sem-Rosto na noite do prólogo.', facts: [['Capítulo', 'I e II'], ['Perigo', 'Baixo'], ['Segredos', '3 de 5']] },
    { id: 'kjolen', name: 'Montes Kjölen', x: 0.87, y: 0.25, kicker: 'Cordilheira', bio: 'A espinha de pedra que separa o norte do leste. Passagens só abrem no verão.', facts: [['Capítulo', 'V'], ['Perigo', 'Alto'], ['Segredos', '0 de 6']] },
    { id: 'hof', name: 'Hof de Gunnvor', x: 0.71, y: 0.36, kicker: 'Templo', bio: 'Templo de madeira escondido entre pinheiros, onde a vidente Gunnvor recebe quem os corvos guiam.', facts: [['Capítulo', 'II e III'], ['Perigo', 'Nenhum'], ['Segredos', '2 de 2']] },
    { id: 'corvos', name: 'Ilha dos Corvos', x: 0.20, y: 0.36, kicker: 'Ilha', bio: 'Rocha nua no mar, cheia de ninhos. Dizem que os mortos sem enterro moram ali.', facts: [['Capítulo', 'IV'], ['Perigo', 'Médio'], ['Segredos', '1 de 4']] },
    { id: 'fiorde', name: 'Fiorde Sangrento', x: 0.53, y: 0.42, kicker: 'Fiorde', bio: 'O fiorde mais fundo de Hálogaland. A água fica vermelha ao pôr do sol por causa do ferro nas pedras, ou do que se conta sobre ele.', facts: [['Capítulo', 'III'], ['Perigo', 'Alto'], ['Segredos', '1 de 6']] },
    { id: 'myrk', name: 'Myrkviðr', x: 0.78, y: 0.57, kicker: 'Floresta escura', bio: 'Floresta tão fechada que é noite ao meio-dia. Lobos de guerra são treinados ali.', facts: [['Capítulo', 'IV'], ['Perigo', 'Muito alto'], ['Segredos', '0 de 5']] },
    { id: 'skiringssal', name: 'Skíringssal', x: 0.58, y: 0.79, kicker: 'Salão do jarl', bio: 'Sede do poder de Hrafn, o Pálido. Um salão comprido com quarenta huskarls e nenhuma janela.', facts: [['Capítulo', 'VI'], ['Perigo', 'Extremo'], ['Segredos', '0 de 4']] },
    { id: 'kaupang', name: 'Kaupang', x: 0.70, y: 0.89, kicker: 'Mercado', bio: 'Cidade de comércio onde se vende de tudo: prata, peles, escravos e informação.', facts: [['Capítulo', 'V'], ['Perigo', 'Médio'], ['Segredos', '0 de 7']] },
  ];

  /* ================= áudio sintetizado ================= */
  const Sound = {
    ctx: null, muted: store.get('muted', false), lastTick: 0, timers: [],
    init() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try { this.ctx = new AC(); } catch (e) { return; }
      const c = this.ctx;
      this.out = c.createGain(); this.out.gain.value = 0;
      this.comp = c.createDynamicsCompressor();
      this.out.connect(this.comp); this.comp.connect(c.destination);
      this.bus = {};
      ['music', 'sfx', 'amb'].forEach((k) => { const g = c.createGain(); g.connect(this.out); this.bus[k] = g; });
      this.rev = c.createConvolver(); this.rev.buffer = this.impulse(3.4, 2.6);
      const rg = c.createGain(); rg.gain.value = 0.32; this.rev.connect(rg); rg.connect(this.out);
      this.noise = this.makeNoise(2.5);
      this.apply();
      this.ambient(); this.music();
    },
    impulse(sec, decay) {
      const c = this.ctx, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
      return b;
    },
    makeNoise(sec) {
      const c = this.ctx, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return b;
    },
    apply() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime, s = settings;
      this.out.gain.setTargetAtTime(this.muted ? 0 : s.volMaster / 100, t, 0.15);
      this.bus.music.gain.setTargetAtTime(s.volMusic / 100, t, 0.1);
      this.bus.sfx.gain.setTargetAtTime(s.volSfx / 100, t, 0.1);
      this.bus.amb.gain.setTargetAtTime(s.volAmb / 100, t, 0.1);
      const r = [[-30, 8], [-18, 3], [-8, 1.5]][s.range];
      this.comp.threshold.value = r[0]; this.comp.ratio.value = r[1];
    },
    setMuted(m) { this.muted = m; store.set('muted', m); this.apply(); },
    ambient() {
      const c = this.ctx;
      // vento: ruído filtrado com rajadas lentas
      const src = c.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 0.8;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.06; const lg = c.createGain(); lg.gain.value = 340; lfo.connect(lg); lg.connect(bp.frequency);
      const g = c.createGain(); g.gain.value = 0.18;
      const lfo2 = c.createOscillator(); lfo2.frequency.value = 0.11; const lg2 = c.createGain(); lg2.gain.value = 0.1; lfo2.connect(lg2); lg2.connect(g.gain);
      src.connect(bp); bp.connect(g); g.connect(this.bus.amb);
      // mar ao longe: ruído grave
      const sea = c.createBufferSource(); sea.buffer = this.noise; sea.loop = true; sea.playbackRate.value = 0.5;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
      const sg = c.createGain(); sg.gain.value = 0.12;
      const lfo3 = c.createOscillator(); lfo3.frequency.value = 0.09; const lg3 = c.createGain(); lg3.gain.value = 0.08; lfo3.connect(lg3); lg3.connect(sg.gain);
      sea.connect(lp); lp.connect(sg); sg.connect(this.bus.amb);
      [src, lfo, lfo2, sea, lfo3].forEach((n) => n.start());
      // fogo crepitando
      const crackle = () => {
        if (!this.ctx) return;
        const t = c.currentTime, s = c.createBufferSource(); s.buffer = this.noise;
        const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1400 + Math.random() * 2400;
        const cg = c.createGain(); const v = 0.02 + Math.random() * 0.07;
        cg.gain.setValueAtTime(v, t); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + Math.random() * 0.05);
        s.connect(hp); hp.connect(cg); cg.connect(this.bus.amb);
        s.start(t, Math.random() * 2, 0.1);
        this.timers.push(setTimeout(crackle, 40 + Math.random() * (Math.random() < 0.2 ? 900 : 260)));
        if (this.timers.length > 50) this.timers.splice(0, 40);
      };
      crackle();
    },
    music() {
      const c = this.ctx;
      // zumbido grave em Ré
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240; lp.Q.value = 2;
      const dg = c.createGain(); dg.gain.value = 0.06;
      const lfo = c.createOscillator(); lfo.frequency.value = 0.05; const lg = c.createGain(); lg.gain.value = 120; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
      [[73.42, -6], [73.42, 7], [110, 0], [36.71, 0]].forEach(([f, det]) => {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; o.connect(lp); o.start();
      });
      lp.connect(dg); dg.connect(this.bus.music); dg.connect(this.rev);
      // melodia em Ré dórico (lira de arco)
      const scale = [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33];
      let idx = 4, step = 0;
      const phrase = () => {
        if (!this.ctx) return;
        const t = c.currentTime + 0.05;
        if (step % 16 === 0 || step % 16 === 8) this.drum(t, step % 16 === 0 ? 1 : 0.6);
        if (step % 16 === 4) this.drum(t, 0.35);
        if (Math.random() < 0.72 && step % 2 === 0) {
          idx = clamp(idx + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)], 0, scale.length - 1);
          const dur = Math.random() < 0.3 ? 2.6 : 1.4;
          this.lyre(t, scale[idx] / (Math.random() < 0.25 ? 2 : 1), dur);
        }
        step++;
        this.timers.push(setTimeout(phrase, 400));
      };
      setTimeout(phrase, 1800);
    },
    lyre(t, f, dur) {
      const c = this.ctx;
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const o2 = c.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2.003;
      const vib = c.createOscillator(); vib.frequency.value = 5.2; const vg = c.createGain(); vg.gain.value = f * 0.006; vib.connect(vg); vg.connect(o.frequency);
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 3;
      const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const g2 = c.createGain(); g2.gain.value = 0.3;
      o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(this.bus.music); g.connect(this.rev);
      [o, o2, vib].forEach((n) => { n.start(t); n.stop(t + dur + 0.1); });
    },
    drum(t, v) {
      const c = this.ctx;
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.32 * v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
      o.connect(g); g.connect(this.bus.music); g.connect(this.rev); o.start(t); o.stop(t + 0.8);
      const n = c.createBufferSource(); n.buffer = this.noise; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
      const ng = c.createGain(); ng.gain.setValueAtTime(0.12 * v, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      n.connect(lp); lp.connect(ng); ng.connect(this.bus.music); n.start(t, Math.random(), 0.2);
    },
    tick() {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime;
      if (t - this.lastTick < 0.045) return; this.lastTick = t;
      const n = c.createBufferSource(); n.buffer = this.noise;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 4;
      const g = c.createGain(); g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      n.connect(bp); bp.connect(g); g.connect(this.bus.sfx); n.start(t, Math.random(), 0.06);
    },
    select() {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime;
      [[392, 0.18], [392 * 2.76, 0.06], [392 * 5.4, 0.025]].forEach(([f, v]) => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        const g = c.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        o.connect(g); g.connect(this.bus.sfx); g.connect(this.rev); o.start(t); o.stop(t + 1.5);
      });
      this.drum(t, 0.45);
    },
    back() {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime;
      const n = c.createBufferSource(); n.buffer = this.noise;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(200, t + 0.3);
      const g = c.createGain(); g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.32);
      n.connect(lp); lp.connect(g); g.connect(this.bus.sfx); n.start(t, Math.random(), 0.4);
    },
    whoosh() {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime;
      const n = c.createBufferSource(); n.buffer = this.noise;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(300, t); bp.frequency.exponentialRampToValueAtTime(2200, t + 0.25); bp.frequency.exponentialRampToValueAtTime(400, t + 0.7);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.75);
      n.connect(bp); bp.connect(g); g.connect(this.bus.sfx); g.connect(this.rev); n.start(t, Math.random(), 0.8);
    },
    horn() {
      if (!this.ctx) return;
      const c = this.ctx, t = c.currentTime;
      const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(250, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.45); lp.frequency.linearRampToValueAtTime(700, t + 2);
      const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + 0.3); g.gain.setValueAtTime(0.14, t + 1.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      [146.83, 220.0, 293.66].forEach((f, i) => {
        const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.97, t); o.frequency.linearRampToValueAtTime(f, t + 0.25); o.detune.value = i * 3;
        o.connect(lp); o.start(t); o.stop(t + 2.5);
      });
      lp.connect(g); g.connect(this.bus.sfx); g.connect(this.rev);
    },
    boom() {
      if (!this.ctx) return;
      const t = this.ctx.currentTime; this.drum(t, 1.4); this.drum(t + 0.35, 1); this.whoosh();
    },
  };

  /* ================= narrador ================= */
  function narrate(text) {
    if (!settings.narrator || !text) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/\s+/g, ' ').trim()); u.lang = 'pt-BR'; u.rate = 1.05;
      speechSynthesis.speak(u);
    } catch (e) { /* sem síntese de voz */ }
  }

  /* ================= imagens da Eira ================= */
  const VIEWS = ['frente', 'tres_quartos', 'lado_dir', 'costas', 'lado_esq'];
  const VIEW_NAMES = ['Frente', 'Três quartos', 'Perfil direito', 'Costas', 'Perfil esquerdo'];
  const IMGS = {};
  VIEWS.forEach((v) => { const i = new Image(); i.decoding = 'async'; i.src = `assets/eira/${v}.webp`; IMGS[v] = i; });
  // navio: lado_a tem a proa à esquerda, lado_b tem a proa à direita
  const SHIP_IMGS = {};
  ['lado_a', 'lado_b'].forEach((v) => { const i = new Image(); i.decoding = 'async'; i.src = `assets/navio/${v}.webp`; SHIP_IMGS[v] = i; });

  /* ================= cenário ================= */
  const Scene = {
    t: 0, px: 0, tpx: 0, cam: 0.12, camT: 0.12, last: 0, fc: 0,
    init() {
      this.cv = $('#scene'); this.ctx = this.cv.getContext('2d');
      const ready = () => { this.prepEira(); };
      if (IMGS.costas.complete) ready(); else IMGS.costas.addEventListener('load', ready);
      Object.values(SHIP_IMGS).forEach((i) => { if (!i.complete) i.addEventListener('load', () => this.prepShips()); });
      let rt = 0;
      addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => this.resize(), 120); });
      addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.tpx = e.clientX / innerWidth - 0.5; }, { passive: true });
      this.resize();
      this.frame = this.frame.bind(this);
      requestAnimationFrame(this.frame);
    },
    setMode(m) { this.camT = { title: 0.12, black: 0.12, menu: 0, sub: -0.05 }[m] ?? 0; },
    mk(w, h) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * this.dpr)); c.height = Math.max(1, Math.ceil(h * this.dpr));
      c.cw = w; c.ch = h; const x = c.getContext('2d'); x.scale(this.dpr, this.dpr); c.x = x; return c;
    },
    resize() {
      const q = [0.6, 1, 1.5, 2][settings.quality];
      const W = innerWidth, H = innerHeight;
      let dpr = Math.min(devicePixelRatio || 1, q);
      const maxPx = 3.6e6;
      if (W * H * dpr * dpr > maxPx) dpr = Math.sqrt(maxPx / (W * H));
      this.dpr = dpr; this.W = W; this.H = H;
      this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.build();
    },
    build() {
      const { W, H, ctx } = this;
      const narrow = W < 760;
      this.narrow = narrow;
      this.hz = H * (narrow ? 0.44 : 0.6);
      this.feetY = narrow ? H * 0.5 : H * 0.87;
      this.eiraH = narrow ? H * 0.3 : H * 0.56;
      this.eiraX = narrow ? W * 0.68 : W * 0.6;
      this.M = Math.round(W * 0.22) + 40;
      const M = this.M, hz = this.hz;

      const sky = ctx.createLinearGradient(0, 0, 0, hz);
      sky.addColorStop(0, '#03060a'); sky.addColorStop(0.5, '#0a1420'); sky.addColorStop(1, '#1f3040');
      this.skyG = sky;
      const wat = ctx.createLinearGradient(0, hz, 0, H);
      wat.addColorStop(0, '#16222f'); wat.addColorStop(1, '#04070b');
      this.waterG = wat;

      const r = rng(5);
      this.stars = Array.from({ length: Math.round((W * hz) / 3200) }, () => ({ x: r() * (W + 2 * M) - M, y: r() * hz * 0.92, s: r() * 1.2 + 0.4, p: r() * 6.28, f: 0.4 + r() * 2.2 }));

      this.far = this.mountains(3, hz, H * (narrow ? 0.2 : 0.3), 170, ['#3b4f66', '#19232f'], 0.5);
      this.mid = this.mountains(17, hz + 1, H * (narrow ? 0.1 : 0.15), 90, ['#1b2836', '#0c131b'], 0.16);
      this.cliff = this.makeCliff();
      this.moon = this.makeMoon();

      this.glow = this.sprite(128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,170,90,1)'); g.addColorStop(0.35, 'rgba(255,120,50,.35)'); g.addColorStop(1, 'rgba(255,90,30,0)'); return g; });
      this.flame = this.sprite(64, (x, s) => { const g = x.createRadialGradient(s / 2, s * 0.7, 0, s / 2, s * 0.6, s / 2); g.addColorStop(0, 'rgba(255,245,200,1)'); g.addColorStop(0.3, 'rgba(255,190,80,.9)'); g.addColorStop(0.7, 'rgba(230,90,30,.35)'); g.addColorStop(1, 'rgba(200,50,20,0)'); return g; });
      this.fogS = this.sprite(128, (x, s) => { const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(175,195,215,1)'); g.addColorStop(1, 'rgba(175,195,215,0)'); return g; });

      // colunas da aurora
      this.col = {};
      [['g', ['rgba(110,255,180,0)', 'rgba(110,255,180,.25)', 'rgba(120,255,190,.95)']], ['t', ['rgba(150,110,255,0)', 'rgba(90,220,230,.3)', 'rgba(140,255,220,.8)']]].forEach(([k, st]) => {
        const c = document.createElement('canvas'); c.width = 1; c.height = 64; const x = c.getContext('2d');
        const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, st[0]); g.addColorStop(0.75, st[1]); g.addColorStop(0.97, st[2]); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, 1, 64); this.col[k] = c;
      });
      this.aur = document.createElement('canvas'); this.aur.width = Math.ceil((W + 2 * M) / 4); this.aur.height = Math.ceil(hz / 4);

      const rv = rng(23);
      const vx0 = narrow ? W * 0.12 : W * 0.4, vx1 = narrow ? W * 0.5 : W * 0.6;
      this.houses = Array.from({ length: narrow ? 6 : 10 }, (_, i) => {
        const w = 10 + rv() * 16; return { x: vx0 + ((vx1 - vx0) * i) / (narrow ? 6 : 10) + rv() * 8, w, h: 6 + rv() * 6, win: rv() < 0.7, ph: rv() * 6 };
      });
      this.fires = [{ x: vx0 + (vx1 - vx0) * 0.3, r: 18 }, { x: vx0 + (vx1 - vx0) * 0.72, r: 24 }, { x: vx1 + 14, r: 12 }];
      this.ships = [
        { img: 'lado_b', x: W * (narrow ? 0.3 : 0.38), y: hz + H * 0.03, w: W * (narrow ? 0.26 : 0.11), v: 3.5, ph: 0, fog: 0.35 },
        { img: 'lado_a', x: W * (narrow ? 0.62 : 0.24), y: hz + H * (narrow ? 0.09 : 0.1), w: W * (narrow ? 0.42 : 0.2), v: -2.2, ph: 2, fog: 0.15 },
      ];
      this.prepShips();
      const rf = rng(9);
      this.fogs = Array.from({ length: 8 }, (_, i) => ({ x: rf() * (W + 2 * M) - M, y: hz + (rf() - 0.6) * H * 0.12, w: W * (0.35 + rf() * 0.4), h: H * (0.06 + rf() * 0.07), v: 6 + rf() * 10, a: 0.05 + rf() * 0.06, d: i < 4 ? 0.3 : 0.6 }));
      this.initParticles();
      this.prepEira();
    },
    sprite(s, grad) { const c = document.createElement('canvas'); c.width = c.height = s; const x = c.getContext('2d'); x.fillStyle = grad(x, s); x.fillRect(0, 0, s, s); return c; },
    mountains(seed, base, amp, scale, colors, snow) {
      const w = this.W + 2 * this.M, hgt = base + 4;
      const c = this.mk(w, hgt), x = c.x, n = noise1(seed);
      const ridge = (u) => { let v = 0, a = 0.55, f = 1; for (let o = 0; o < 5; o++) { v += a * (1 - Math.abs(2 * n(u * f + o * 13) - 1)); a *= 0.5; f *= 2.05; } return v / 1.05; };
      x.beginPath(); x.moveTo(0, hgt);
      for (let i = 0; i <= w; i += 3) x.lineTo(i, base - amp * (0.15 + 0.85 * Math.pow(ridge(i / scale), 1.6)));
      x.lineTo(w, hgt); x.closePath();
      const g = x.createLinearGradient(0, base - amp, 0, base); g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
      x.fillStyle = g; x.fill();
      x.save(); x.clip();
      const sg = x.createLinearGradient(0, base - amp, 0, base - amp * 0.3);
      sg.addColorStop(0, `rgba(215,230,245,${snow})`); sg.addColorStop(1, 'rgba(215,230,245,0)');
      x.fillStyle = sg; x.fillRect(0, 0, w, base);
      // faces iluminadas pela lua
      x.globalAlpha = snow * 0.35; x.strokeStyle = '#dbe8f5'; x.lineWidth = 1;
      const r = rng(seed + 1);
      for (let k = 0; k < w / 14; k++) { const sx = r() * w, sy = base - amp * r() * 0.9; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + 6 + r() * 10, sy + 8 + r() * 20); x.stroke(); }
      x.restore();
      return c;
    },
    makeCliff() {
      const { W, H, M } = this; const w = W + 2 * M; const top = this.feetY; const y0 = top - H * 0.05; const hgt = H - y0;
      const c = this.mk(w, hgt), x = c.x, n = noise1(31), ex = this.eiraX + M;
      const pts = [[ex - W * 0.36, hgt + 2], [ex - W * 0.3, top - y0 + H * 0.09], [ex - W * 0.22, top - y0 + H * 0.035], [ex - W * 0.12, top - y0 + H * 0.01], [ex - W * 0.04, top - y0], [ex + W * 0.1, top - y0 - H * 0.004], [w, top - y0 - H * 0.025], [w, hgt + 2]];
      const edge = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1], steps = Math.max(2, Math.round(Math.hypot(bx - ax, by - ay) / 6));
        for (let s = 0; s < steps; s++) { const u = s / steps, px = ax + (bx - ax) * u, py = ay + (by - ay) * u; const j = i > 0 && i < pts.length - 2 ? (n(px / 22) - 0.5) * H * 0.012 : 0; edge.push([px, py + j]); }
      }
      x.beginPath(); edge.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.lineTo(w, hgt + 2); x.closePath();
      const g = x.createLinearGradient(0, 0, 0, hgt); g.addColorStop(0, '#1a232e'); g.addColorStop(0.25, '#0a0f15'); g.addColorStop(1, '#020305');
      x.fillStyle = g; x.fill();
      x.save(); x.clip();
      const r = rng(77); x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = 1.2;
      for (let k = 0; k < 40; k++) { const sx = ex - W * 0.3 + r() * (w - ex + W * 0.3), sy = top - y0 + r() * hgt; x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + (r() - 0.5) * 30, sy + 10 + r() * 40); x.stroke(); }
      x.restore();
      // neve na borda
      x.strokeStyle = 'rgba(210,225,240,.38)'; x.lineWidth = 2.2; x.beginPath();
      edge.slice(1, -1).forEach(([px, py], i) => (i ? x.lineTo(px, py + 1) : x.moveTo(px, py + 1))); x.stroke();
      c.y0 = y0;
      return c;
    },
    makeMoon() {
      const R = Math.max(10, this.H * 0.032), s = R * 9, c = this.mk(s, s), x = c.x, cx = s / 2;
      const p = moonPhase();
      const ill = 0.5 - 0.5 * Math.cos(2 * Math.PI * p);
      const g = x.createRadialGradient(cx, cx, R * 0.8, cx, cx, s / 2);
      g.addColorStop(0, `rgba(190,215,235,${0.1 + 0.2 * ill})`); g.addColorStop(1, 'rgba(190,215,235,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      const dark = '#16212c', lit = '#e8eef0';
      x.fillStyle = dark; x.beginPath(); x.arc(cx, cx, R, 0, Math.PI * 2); x.fill();
      const waxing = p < 0.5, k = Math.cos(2 * Math.PI * p);
      x.fillStyle = lit; x.beginPath(); x.arc(cx, cx, R, -Math.PI / 2, Math.PI / 2, !waxing); x.fill();
      x.fillStyle = k > 0 ? dark : lit; x.beginPath(); x.ellipse(cx, cx, Math.abs(k) * R + 0.01, R, 0, 0, Math.PI * 2); x.fill();
      // crateras discretas
      x.save(); x.beginPath(); x.arc(cx, cx, R, 0, Math.PI * 2); x.clip();
      x.fillStyle = 'rgba(120,135,150,.22)';
      [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.16], [-0.05, 0.35, 0.12], [0.35, -0.3, 0.1]].forEach(([a, b, rr]) => { x.beginPath(); x.arc(cx + a * R, cx + b * R, rr * R, 0, Math.PI * 2); x.fill(); });
      x.restore();
      c.R = R;
      return c;
    },
    prepEira() {
      const img = IMGS.costas;
      if (!img.complete || !img.naturalWidth || !this.dpr) return;
      const hh = this.eiraH, ww = hh * img.naturalWidth / img.naturalHeight;
      const c = this.mk(ww, hh), x = c.x;
      x.drawImage(img, 0, 0, ww, hh);
      x.globalCompositeOperation = 'source-atop';
      x.fillStyle = 'rgba(10,18,30,.42)'; x.fillRect(0, 0, ww, hh);
      const g = x.createLinearGradient(0, 0, ww, 0); g.addColorStop(0, 'rgba(255,150,80,.32)'); g.addColorStop(0.55, 'rgba(255,150,80,0)');
      x.fillStyle = g; x.fillRect(0, 0, ww, hh);
      const g2 = x.createLinearGradient(0, 0, 0, hh); g2.addColorStop(0, 'rgba(180,205,235,.12)'); g2.addColorStop(0.5, 'rgba(0,0,0,0)');
      x.fillStyle = g2; x.fillRect(0, 0, ww, hh);
      this.eira = c;
    },
    initParticles() {
      const { W, H } = this; const n = Math.round((settings.snow / 100) * 520 * Math.min(1.6, (W * H) / (1400 * 850)));
      const r = Math.random;
      this.snow = Array.from({ length: n }, () => ({ x: r() * W, y: r() * H, z: 0.35 + r() * 1.3, p: r() * 6.28 }));
      this.embers = this.embers || [];
    },
    frame(now) {
      requestAnimationFrame(this.frame);
      const cap = [30, 60, 0][settings.fps];
      if (cap && this.last && now - this.last < 1000 / cap - 3) return;
      const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.frames = (this.frames || 0) + 1;
      Pad.poll(now);
      if (document.hidden) return;
      const rm = settings.reduceMotion;
      this.t += rm ? dt * 0.1 : dt; const t = this.t;
      this.px += (this.tpx - this.px) * Math.min(1, dt * 2.5);
      this.cam += (this.camT - this.cam) * Math.min(1, dt * (rm ? 6 : 1.1));
      const { ctx, W, H, hz, M } = this;
      const sh = (d) => (this.cam * W + this.px * 50) * d;

      // céu
      ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
      ctx.fillStyle = this.skyG; ctx.fillRect(0, 0, W, hz + 2);
      ctx.fillStyle = '#e2ebf3';
      const so = sh(0.05);
      for (const s of this.stars) { ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * s.f + s.p)); ctx.fillRect(s.x - so, s.y, s.s, s.s); }
      ctx.globalAlpha = 1;
      const mx = W * (this.narrow ? 0.22 : 0.8) - sh(0.08), my = H * (this.narrow ? 0.12 : 0.17);
      ctx.drawImage(this.moon, mx - this.moon.cw / 2, my - this.moon.ch / 2, this.moon.cw, this.moon.ch);

      // aurora
      if (settings.aurora) {
        if ((this.fc++ & 1) === 0 || rm) this.drawAurora(t);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.6;
        ctx.drawImage(this.aur, -M - sh(0.1), 0, W + 2 * M, hz); ctx.restore();
      }

      // montanhas
      ctx.drawImage(this.far, -M - sh(0.15), 0, this.far.cw, this.far.ch);
      ctx.drawImage(this.mid, -M - sh(0.3), 0, this.mid.cw, this.mid.ch);

      // água e reflexos
      ctx.fillStyle = this.waterG; ctx.fillRect(0, hz, W, H - hz);
      ctx.save(); ctx.beginPath(); ctx.rect(0, hz, W, H - hz); ctx.clip();
      ctx.translate(0, 2 * hz); ctx.scale(1, -1);
      ctx.globalAlpha = 0.16; ctx.drawImage(this.far, -M - sh(0.15), 0, this.far.cw, this.far.ch);
      ctx.globalAlpha = 0.3; ctx.drawImage(this.mid, -M - sh(0.3), 0, this.mid.cw, this.mid.ch);
      ctx.restore();
      ctx.fillStyle = '#d3e2ee';
      for (let i = 0; i < 28; i++) {
        const yy = hz + 3 + i * i * 0.32 * (H / 900);
        if (yy > H) break;
        const w = this.moon.R * (2.2 - i * 0.05) * (0.45 + 0.55 * Math.abs(Math.sin(t * 1.3 + i * 1.9)));
        ctx.globalAlpha = 0.28 * (1 - i / 28); ctx.fillRect(mx + Math.sin(t + i) * 3 - w / 2, yy, w, 1.4);
      }
      ctx.globalAlpha = 1;

      // vila na margem
      const vo = sh(0.3);
      ctx.fillStyle = '#080d13';
      for (const hs of this.houses) {
        const x0 = hs.x - vo, y0 = hz + 1;
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 - hs.h); ctx.lineTo(x0 + hs.w / 2, y0 - hs.h - hs.w * 0.45); ctx.lineTo(x0 + hs.w, y0 - hs.h); ctx.lineTo(x0 + hs.w, y0); ctx.fill();
      }
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (const hs of this.houses) {
        if (!hs.win) continue;
        ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3 + hs.ph); ctx.fillStyle = '#ffb066';
        ctx.fillRect(hs.x - vo + hs.w * 0.4, hz - hs.h * 0.55, 1.6, 1.6);
      }
      for (const f of this.fires) {
        const fl = 0.75 + 0.25 * Math.sin(t * 9 + f.x) * Math.sin(t * 5.3);
        ctx.globalAlpha = 0.55 * fl; const rr = f.r * (0.9 + 0.2 * fl);
        ctx.drawImage(this.glow, f.x - vo - rr, hz - rr - 2, rr * 2, rr * 2);
        ctx.globalAlpha = 0.2 * fl; ctx.drawImage(this.glow, f.x - vo - rr * 0.6, hz + 2, rr * 1.2, rr * 2.4);
      }
      ctx.restore();

      // neblina distante
      const fogK = [0, 0.6, 1][settings.fog];
      if (fogK) this.drawFog(dt, 0.3, fogK, sh);

      // navios
      for (const s of this.ships) {
        if (!rm) s.x += s.v * dt;
        const m = s.w * 0.6 + M;
        if (s.x > W + m) s.x = -m; else if (s.x < -m) s.x = W + m;
        this.drawShip(s, s.x - sh(s.fog > 0.3 ? 0.35 : 0.5), s.y + Math.sin(t * 0.8 + s.ph) * s.w * 0.006, t);
      }

      if (fogK) this.drawFog(dt, 0.6, fogK, sh);

      // penhasco, braseiro e Eira
      const co = sh(1);
      ctx.drawImage(this.cliff, -M - co, this.cliff.y0, this.cliff.cw, this.cliff.ch);
      const ex = this.eiraX - co, fy = this.feetY;
      const bx = ex - this.eiraH * 0.42, by = fy - this.eiraH * 0.01, bowlY = by - this.eiraH * 0.34;
      const fl = 0.8 + 0.2 * Math.sin(t * 11) * Math.sin(t * 6.7 + 1);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const gr = this.eiraH * 0.9 * (0.95 + 0.08 * fl);
      ctx.globalAlpha = 0.33 * fl; ctx.drawImage(this.glow, bx - gr, bowlY - gr, gr * 2, gr * 2);
      ctx.restore();
      if (this.eira) {
        const br = 1 + 0.006 * Math.sin(t * 1.7);
        const ew = this.eira.cw, eh = this.eira.ch * br;
        ctx.drawImage(this.eira, ex - ew / 2, fy - eh + this.eiraH * 0.015, ew, eh);
      }
      this.drawBrazier(bx, by, fl, t);
      if (settings.embers && !rm) this.drawEmbers(dt, bx, bowlY - this.eiraH * 0.05);

      // neve na frente de tudo
      if (!rm && this.snow.length) this.drawSnow(dt, t);
    },
    drawAurora(t) {
      const a = this.aur, x = a.getContext('2d'), w = a.width, hh = a.height;
      x.clearRect(0, 0, w, hh);
      const ribbons = [{ b: 0.42, a: 0.1, l: 0.42, s: 0.22, p: 0, c: 'g' }, { b: 0.3, a: 0.07, l: 0.3, s: 0.15, p: 2.1, c: 't' }];
      for (const r of ribbons) {
        for (let i = 0; i < w; i++) {
          const u = i / w;
          const y = hh * (r.b + r.a * Math.sin(u * 6 + t * r.s + r.p) + r.a * 0.5 * Math.sin(u * 15 - t * r.s * 1.7));
          const L = hh * r.l * (0.55 + 0.45 * Math.sin(u * 23 + t * 0.7 + r.p));
          x.globalAlpha = 0.25 + 0.75 * Math.max(0, Math.sin(u * 3.3 + t * 0.08 + r.p));
          x.drawImage(this.col[r.c], i, y - L, 1.3, L * 1.1);
        }
      }
      x.globalAlpha = 1;
    },
    drawFog(dt, depth, k, sh) {
      const { ctx, W, M } = this;
      ctx.save();
      for (const f of this.fogs) {
        if (f.d !== depth) continue;
        if (!settings.reduceMotion) f.x += f.v * dt;
        if (f.x - f.w / 2 > W + M) f.x = -M - f.w / 2;
        ctx.globalAlpha = f.a * k * (depth > 0.5 ? 0.8 : 1);
        ctx.drawImage(this.fogS, f.x - sh(f.d) - f.w / 2, f.y - f.h / 2, f.w, f.h);
      }
      ctx.restore();
    },
    prepShips() {
      if (!this.dpr) return;
      this.shipC = this.shipC || {};
      for (const k in SHIP_IMGS) {
        const img = SHIP_IMGS[k];
        if (!img.complete || !img.naturalWidth) continue;
        const ww = Math.max(...this.ships.map((s) => s.w)), hh = ww * img.naturalHeight / img.naturalWidth;
        const c = this.mk(ww, hh), x = c.x;
        x.drawImage(img, 0, 0, ww, hh);
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = 'rgba(8,14,24,.58)'; x.fillRect(0, 0, ww, hh);
        const g = x.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, 'rgba(170,200,230,.10)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.25)');
        x.fillStyle = g; x.fillRect(0, 0, ww, hh);
        this.shipC[k] = c;
      }
    },
    drawShip(s, x, y, t) {
      const c = this.shipC && this.shipC[s.img]; if (!c) return;
      const ctx = this.ctx, w = s.w, h = w * c.ch / c.cw;
      const roll = Math.sin(t * 0.6 + s.ph) * 0.012;
      ctx.save(); ctx.translate(x, y);
      // reflexo na água
      ctx.save(); ctx.globalAlpha = 0.2; ctx.scale(1, -0.55); ctx.rotate(-roll); ctx.drawImage(c, -w / 2, -h, w, h); ctx.restore();
      // casco e mastros
      ctx.save(); ctx.rotate(roll); ctx.drawImage(c, -w / 2, -h, w, h);
      ctx.restore();
      // espuma na linha d'água
      ctx.fillStyle = 'rgba(205,220,235,.28)'; ctx.fillRect(-w * 0.4, -1, w * 0.8, Math.max(1, w * 0.004));
      // lanterna na popa
      const sx = (s.img === 'lado_a' ? 1 : -1) * w * 0.4, sy = -h * 0.3;
      const fl = 0.8 + 0.2 * Math.sin(t * 7 + s.ph * 3);
      ctx.globalCompositeOperation = 'lighter';
      const r = w * 0.07 * fl;
      ctx.globalAlpha = 0.8; ctx.drawImage(this.glow, sx - r, sy - r, r * 2, r * 2);
      ctx.globalAlpha = 0.35; ctx.drawImage(this.glow, sx - r * 0.5, 2, r, r * 3);
      ctx.restore();
    },
    drawBrazier(bx, by, fl, t) {
      const c = this.ctx, s = this.eiraH / 400;
      c.save(); c.translate(bx, by); c.scale(s, s);
      c.strokeStyle = '#07090c'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(-20, 0); c.lineTo(-7, -132); c.moveTo(20, 0); c.lineTo(7, -132); c.moveTo(0, 3); c.lineTo(0, -132); c.stroke();
      c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -40); c.lineTo(16, -40); c.stroke();
      c.fillStyle = '#0d0f12'; c.beginPath(); c.ellipse(0, -136, 30, 11, 0, 0, Math.PI); c.fill();
      c.fillStyle = '#3a2314'; c.fillRect(-30, -140, 60, 4);
      c.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const w = 22 + 9 * Math.sin(t * 7 + i * 2), hgt = (62 + 26 * Math.sin(t * 9 + i * 1.3)) * fl;
        c.globalAlpha = 0.55; c.drawImage(this.flame, -w / 2 + Math.sin(t * 5 + i) * 7, -140 - hgt * 0.92, w, hgt);
      }
      c.restore();
    },
    drawEmbers(dt, x, y) {
      const { ctx } = this, s = this.eiraH / 600;
      if (this.embers.length < 70 && Math.random() < dt * 22) this.embers.push({ x: x + (Math.random() - 0.5) * 30 * s, y, vx: (Math.random() - 0.3) * 20, vy: -(40 + Math.random() * 60) * s * 1.5, life: 0, max: 1.5 + Math.random() * 2.5 });
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffa24a';
      this.embers = this.embers.filter((e) => {
        e.life += dt; e.x += (e.vx + Math.sin(e.life * 4 + e.max) * 18) * dt; e.y += e.vy * dt;
        const k = 1 - e.life / e.max; if (k <= 0) return false;
        ctx.globalAlpha = k * 0.9; ctx.fillRect(e.x, e.y, 2, 2);
        return true;
      });
      ctx.restore();
    },
    drawSnow(dt, t) {
      const { ctx, W, H } = this; const wind = 18 + 14 * Math.sin(t * 0.25);
      ctx.save(); ctx.fillStyle = '#eef4f8';
      for (const p of this.snow) {
        p.y += (16 + 30 * p.z) * dt; p.x += (wind * p.z + Math.sin(t + p.p) * 8) * dt;
        if (p.y > H + 4) { p.y = -4; p.x = Math.random() * W; }
        if (p.x > W + 4) p.x = -4; else if (p.x < -4) p.x = W + 4;
        const sz = p.z * 1.7;
        ctx.globalAlpha = 0.35 + 0.35 * p.z;
        ctx.fillRect(p.x, p.y, sz, sz);
      }
      ctx.restore();
    },
  };

  function moonPhase(d = new Date()) {
    const ref = Date.UTC(2000, 0, 6, 18, 14);
    const days = (d.getTime() - ref) / 86400000;
    return ((days / 29.530588) % 1 + 1) % 1;
  }
  function moonName(p) {
    const n = ['Lua nova', 'Lua crescente', 'Quarto crescente', 'Lua gibosa crescente', 'Lua cheia', 'Lua gibosa minguante', 'Quarto minguante', 'Lua minguante'];
    return n[Math.round(p * 8) % 8];
  }

  /* ================= miniaturas de salvamento ================= */
  const PALS = { dusk: ['#1d1a2c', '#7a4a52', '#2a3242'], aurora: ['#061019', '#1b4148', '#1a2a33'], ember: ['#170c0a', '#6a2f1a', '#2a1a16'] };
  function drawThumb(cv, save) {
    const W = 320, H = 200; cv.width = W; cv.height = H;
    const x = cv.getContext('2d'), p = PALS[save.pal] || PALS.dusk, n = noise1(save.seed || 1);
    const g = x.createLinearGradient(0, 0, 0, H * 0.62); g.addColorStop(0, p[0]); g.addColorStop(1, p[1]);
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    [[0.62, 70, p[2], 60], [0.64, 40, '#0b1118', 35]].forEach(([b, a, col, sc]) => {
      x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= W; i += 4) x.lineTo(i, H * b - a * Math.pow(1 - Math.abs(2 * n(i / sc + b * 10) - 1), 1.5));
      x.lineTo(W, H); x.fillStyle = col; x.fill();
    });
    x.fillStyle = '#070b10'; x.fillRect(0, H * 0.64, W, H);
    x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 12; i++) x.fillRect(W * 0.2 + i * 9, H * 0.7 + i * 3, 30 - i * 2, 1);
    x.fillStyle = '#020305'; x.beginPath(); x.moveTo(W * 0.5, H); x.lineTo(W * 0.62, H * 0.86); x.lineTo(W, H * 0.84); x.lineTo(W, H); x.fill();
    const img = IMGS.costas;
    const put = () => { const hh = H * 0.42, ww = hh * img.naturalWidth / img.naturalHeight; x.globalAlpha = 0.9; x.drawImage(img, W * 0.75 - ww / 2, H * 0.86 - hh, ww, hh); x.globalAlpha = 1; };
    if (img.complete && img.naturalWidth) put(); else img.addEventListener('load', put, { once: true });
  }

  /* ================= navegação ================= */
  let inputMode = 'mouse';
  function setInput(m) {
    if (m === inputMode) return;
    inputMode = m; root.dataset.input = m; renderHints();
  }

  const Nav = {
    cur: null,
    scope() { return $('#modal-host .modal') || $('#scr-' + UI.cur); },
    items() { const sc = this.scope(); if (!sc) return []; return $$('[data-nav]', sc).filter((el) => !el.disabled && el.offsetParent !== null && !el.closest('[hidden]')); },
    focus(el, opt = {}) {
      if (!el) return;
      if (el === this.cur) return;
      if (this.cur) this.cur.classList.remove('is-focus');
      this.cur = el; el.classList.add('is-focus');
      try { el.focus({ preventScroll: true }); } catch (e) { /* ok */ }
      if (opt.scroll !== false) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      if (!opt.silent) Sound.tick();
      el.dispatchEvent(new CustomEvent('navfocus'));
      if (!opt.silent) narrate(el.dataset.say || el.getAttribute('aria-label') || el.innerText);
    },
    first() { const it = this.items(); const pref = it.find((e) => e.dataset.autofocus != null); this.focus(pref || it[0], { silent: true }); },
    move(dx, dy) {
      const items = this.items();
      if (!items.length) return;
      if (!this.cur || !items.includes(this.cur)) { this.focus(items[0]); return; }
      const a = this.cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
      let best = null, bs = Infinity;
      for (const el of items) {
        if (el === this.cur) continue;
        const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
        const vx = bx - ax, vy = by - ay;
        const along = dx ? vx * dx : vy * dy;
        if (along <= 2) continue;
        const gap = dx ? Math.max(0, dx > 0 ? b.left - a.right : a.left - b.right) : Math.max(0, dy > 0 ? b.top - a.bottom : a.top - b.bottom);
        const overlap = dx ? !(b.bottom < a.top || b.top > a.bottom) : !(b.right < a.left || b.left > a.right);
        const perp = dx ? Math.abs(vy) : Math.abs(vx);
        const s = gap + along * 0.2 + perp * (overlap ? 0.4 : 2.5);
        if (s < bs) { bs = s; best = el; }
      }
      if (!best && dy) best = dy > 0 ? items[0] : items[items.length - 1];
      if (best) this.focus(best);
    },
  };

  const Input = {
    dir(dx, dy) {
      idleReset();
      const c = Nav.cur;
      if (dx && c && c._adjust && Nav.items().includes(c)) { c._adjust(dx); return; }
      Nav.move(dx, dy);
    },
    ok() {
      idleReset();
      const c = Nav.cur;
      if (!c || !Nav.items().includes(c)) { Nav.first(); return; }
      if (c._activate) c._activate(); else c.click();
    },
    back() { idleReset(); UI.back(); },
    tab(d) { idleReset(); const s = SCREENS[UI.cur]; if (!Modal.open && s.tab) { s.tab(d); } },
    alt() { idleReset(); const s = SCREENS[UI.cur]; if (!Modal.open && s.alt) s.alt(); },
  };

  // teclado
  addEventListener('keydown', (e) => {
    if (Keybind.listening) { Keybind.capture(e); return; }
    setInput('kb');
    const s = SCREENS[UI.cur];
    if (s && s.anyKey) { e.preventDefault(); s.anyKey(); return; }
    if (e.repeat && ['Enter', ' ', 'Escape'].includes(e.key)) return;
    const k = e.key;
    let used = true;
    if (k === 'ArrowUp' || k === 'w' || k === 'W') Input.dir(0, -1);
    else if (k === 'ArrowDown' || k === 's' || k === 'S') Input.dir(0, 1);
    else if (k === 'ArrowLeft' || k === 'a' || k === 'A') Input.dir(-1, 0);
    else if (k === 'ArrowRight' || k === 'd' || k === 'D') Input.dir(1, 0);
    else if (k === 'Enter' || k === ' ') Input.ok();
    else if (k === 'Escape' || k === 'Backspace') Input.back();
    else if (k === 'q' || k === 'Q' || k === 'PageUp') Input.tab(-1);
    else if (k === 'e' || k === 'E' || k === 'PageDown') Input.tab(1);
    else if (k === 'r' || k === 'R') Input.alt();
    else if (k === 'Tab') { Input.dir(0, e.shiftKey ? -1 : 1); }
    else used = false;
    if (used) e.preventDefault();
  });

  // mouse e toque
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.target.closest && e.target.closest('[data-nav]');
    if (inputMode !== 'mouse' && Math.abs(e.movementX) + Math.abs(e.movementY) > 2) setInput('mouse');
    if (el && el !== Nav.cur && Nav.items().includes(el)) Nav.focus(el, { scroll: false });
    idleReset();
  }, { passive: true });
  let swallowUntil = 0;
  document.addEventListener('click', (e) => { if (performance.now() < swallowUntil) { e.stopPropagation(); e.preventDefault(); } }, true);
  addEventListener('pointerdown', (e) => {
    setInput(e.pointerType === 'touch' ? 'touch' : 'mouse');
    idleReset();
    const s = SCREENS[UI.cur];
    if (s && s.anyKey) { swallowUntil = performance.now() + 500; s.anyKey(); return; }
    const el = e.target.closest && e.target.closest('[data-nav]');
    if (el && Nav.items().includes(el)) Nav.focus(el, { scroll: false, silent: true });
  });

  // controle (gamepad)
  const Pad = {
    prev: {}, rep: {},
    poll(now) {
      let gps; try { gps = navigator.getGamepads ? navigator.getGamepads() : null; } catch (e) { return; }
      if (!gps) return;
      const gp = [...gps].find(Boolean); if (!gp) return;
      const b = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      const dirs = { up: b(12) || ay < -0.55, down: b(13) || ay > 0.55, left: b(14) || ax < -0.55, right: b(15) || ax > 0.55 };
      const vec = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      for (const d in dirs) {
        if (dirs[d]) {
          if (!this.rep[d]) { this.fire(() => Input.dir(...vec[d])); this.rep[d] = now + 380; }
          else if (now > this.rep[d]) { this.fire(() => Input.dir(...vec[d])); this.rep[d] = now + 110; }
        } else this.rep[d] = 0;
      }
      const map = { 0: () => Input.ok(), 1: () => Input.back(), 3: () => Input.alt(), 4: () => Input.tab(-1), 5: () => Input.tab(1), 9: () => Input.ok() };
      for (const i in map) { const p = b(+i); if (p && !this.prev[i]) this.fire(map[i]); this.prev[i] = p; }
    },
    fire(fn) {
      setInput('pad');
      const s = SCREENS[UI.cur];
      if (s && s.anyKey) { s.anyKey(); return; }
      fn();
    },
  };

  /* ================= dicas de comandos ================= */
  const HINT_SETS = {
    nav: { kb: ['↑', '↓'], pad: ['✚'], label: 'Navegar' },
    adjust: { kb: ['←', '→'], pad: ['✚'], label: 'Ajustar' },
    ok: { kb: ['Enter'], pad: ['A'], label: 'Selecionar', act: 'ok' },
    back: { kb: ['Esc'], pad: ['B'], label: 'Voltar', act: 'back' },
    tabs: { kb: ['Q', 'E'], pad: ['LB', 'RB'], label: 'Abas' },
    reset: { kb: ['R'], pad: ['Y'], label: 'Restaurar aba', act: 'alt' },
    del: { kb: ['R'], pad: ['Y'], label: 'Apagar', act: 'alt' },
    rotate: { kb: ['←', '→'], pad: ['✚'], label: 'Girar' },
    fast: { kb: ['Enter'], pad: ['A'], label: 'Segure para acelerar' },
  };
  function keyChip(k) {
    if (inputMode === 'pad') {
      const cls = { A: 'a', B: 'b', X: 'x', Y: 'y' }[k];
      return cls ? `<span class="kbd pad ${cls}">${k}</span>` : `<span class="kbd">${k}</span>`;
    }
    return `<kbd>${esc(k)}</kbd>`;
  }
  function renderHints() {
    const s = SCREENS[UI.cur]; if (!s) return;
    const set = Modal.open ? ['nav', 'ok', 'back'] : (s.hints || ['nav', 'ok', 'back']);
    const touch = inputMode === 'touch';
    const html = set.map((id) => {
      const d = HINT_SETS[id];
      if (touch && !d.act) return '';
      const keys = touch ? '' : (inputMode === 'pad' ? d.pad : d.kb).map(keyChip).join('');
      return `<span class="hint${['nav', 'adjust', 'tabs'].includes(id) ? ' hide-sm' : ''}"${d.act ? ` data-act="${d.act}" role="button" tabindex="-1"` : ''}>${keys}<span>${d.label}</span></span>`;
    }).join('');
    $$('[data-hints]').forEach((f) => {
      f.innerHTML = `<div class="hint-keys">${html}</div><span class="version">${inputMode === 'pad' ? 'Controle conectado · ' : ''}v0.1.0</span>`;
    });
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'ok') Input.ok(); else if (act === 'back') Input.back(); else if (act === 'alt') Input.alt();
    else if (act === 'mute') toggleMute(); else if (act === 'fullscreen') toggleFullscreen();
  });

  function toggleMute() {
    Sound.init(); Sound.setMuted(!Sound.muted); updateMuteIcons();
    toast(Sound.muted ? 'Som desligado' : 'Som ligado', Sound.muted ? 'ᛁ' : 'ᛚ', 'Áudio');
  }
  function updateMuteIcons() { $$('[data-act="mute"] use').forEach((u) => u.setAttribute('href', Sound.muted ? '#i-mute' : '#i-sound')); }
  function toggleFullscreen(force) {
    const d = document, on = !!(d.fullscreenElement || d.webkitFullscreenElement);
    const want = force == null ? !on : force;
    try {
      const p = want ? (d.documentElement.requestFullscreen || d.documentElement.webkitRequestFullscreen).call(d.documentElement) : (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      if (p && p.catch) p.catch(() => toast('Este aplicativo não permite tela cheia', 'ᛁ', 'Tela'));
    } catch (e) { toast('Este aplicativo não permite tela cheia', 'ᛁ', 'Tela'); }
  }

  /* ================= avisos ================= */
  function toast(text, rune = 'ᚱ', kicker = 'Aviso') {
    const el = h(`<div class="toast"><span class="ic">${rune}</span><div><small>${esc(kicker)}</small><b>${esc(text)}</b></div></div>`);
    $('#toasts').appendChild(el); setTimeout(() => el.remove(), 4300);
  }
  let savingT = 0;
  function showSaving() { const s = $('#saving'); s.hidden = false; clearTimeout(savingT); savingT = setTimeout(() => { s.hidden = true; }, 1500); }

  function unlock(id) {
    if (achState[id]) return;
    const a = ACH.find((x) => x.id === id); if (!a) return;
    achState[id] = new Date().toISOString().slice(0, 10); store.set('ach', achState);
    Sound.horn(); toast(a.name, a.rune, 'Conquista desbloqueada');
    const el = $(`.ach[data-id="${id}"]`); if (el) { renderAch(); }
  }

  /* ================= modal ================= */
  const Modal = {
    open: false, prev: null, onClose: null,
    show({ title, text = '', body = '', actions = [], focus = 0, onClose = null }) {
      this.prev = Nav.cur; this.onClose = onClose;
      const host = $('#modal-host');
      host.innerHTML = `<div class="modal-back"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-t"><h3 id="modal-t">${esc(title)}</h3>${text ? `<p>${text}</p>` : ''}${body}<div class="actions">${actions.map((a, i) => `<button class="btn ${a.kind || ''}" data-nav data-i="${i}" ${i === focus ? 'data-autofocus' : ''}>${esc(a.label)}</button>`).join('')}</div></div></div>`;
      $$('.actions .btn', host).forEach((b) => b.addEventListener('click', () => { const a = actions[+b.dataset.i]; this.close(true); Sound.select(); a.act && a.act(); }));
      host.querySelector('.modal-back').addEventListener('click', (e) => { if (e.target.classList.contains('modal-back')) this.close(); });
      this.open = true; Nav.cur = null; Nav.first(); Sound.whoosh(); renderHints();
      return host.querySelector('.modal');
    },
    close(silent) {
      $('#modal-host').innerHTML = ''; this.open = false;
      if (!silent) Sound.back();
      if (this.prev && document.contains(this.prev)) Nav.focus(this.prev, { silent: true, scroll: false }); else { Nav.cur = null; Nav.first(); }
      const cb = this.onClose; this.onClose = null; if (cb) cb();
      renderHints();
    },
  };

  /* ================= roteador de telas ================= */
  const UI = {
    cur: null, stack: [],
    go(name, params = {}, push = true) {
      const def = SCREENS[name];
      if (this.cur && this.cur !== name) {
        $('#scr-' + this.cur).hidden = true;
        const old = SCREENS[this.cur]; old.leave && old.leave();
        if (push) this.stack.push(this.cur);
      }
      this.cur = name;
      root.dataset.mode = def.mode; Scene.setMode(def.mode);
      const el = $('#scr-' + name);
      el.hidden = false; el.style.animation = 'none'; void el.offsetHeight; el.style.animation = '';
      Nav.cur = null;
      def.enter && def.enter(el, params);
      renderHints();
      if (!def.noFocus && !Nav.cur) Nav.first();
    },
    back() {
      if (Modal.open) { Modal.close(); return; }
      const def = SCREENS[this.cur];
      if (def.back) { def.back(); return; }
      const prev = this.stack.pop();
      if (prev) { Sound.back(); this.go(prev, { returning: true }, false); }
    },
    home() { this.stack = []; this.go('main', { returning: true }, false); },
  };

  function subHead(title, { tabs, badge } = {}) {
    return `<header class="sub-head">
      <div class="sub-title">
        <button class="back-btn" data-act="back" aria-label="Voltar"><svg width="16" height="16"><use href="#i-back"/></svg>Voltar</button>
        <div><h2>${esc(title)}</h2><span class="runes" aria-hidden="true">${toRunes(title)}</span></div>
      </div>
      ${badge ? `<span class="demo-badge">${badge}</span>` : ''}
      ${tabs ? `<div class="tabs" role="tablist">${tabs.map((t, i) => `<button class="tab" role="tab" data-tab="${i}" data-nav aria-selected="false">${esc(t.label)}</button>`).join('')}</div>` : ''}
    </header>`;
  }
  function bindTabs(el, fn) {
    $$('.tab', el).forEach((b) => { b.addEventListener('click', () => fn(+b.dataset.tab, true)); });
  }
  function markTabs(el, i) { $$('.tab', el).forEach((b, j) => b.setAttribute('aria-selected', String(i === j))); }

  /* ================= telas ================= */
  const SCREENS = {};

  // ---------- abertura
  SCREENS.splash = {
    mode: 'black', noFocus: true,
    enter() {
      this.step = 0; this.next = () => {
        this.step++;
        $$('.splash-step').forEach((s, i) => { s.hidden = i !== this.step; });
        if (this.step > 2) { clearTimeout(this.t); UI.go('title', {}, false); return; }
        this.t = setTimeout(this.next, 2600);
      };
      this.t = setTimeout(this.next, 2600);
    },
    anyKey() { clearTimeout(this.t); this.step = 2; this.next(); },
  };

  // ---------- título
  SCREENS.title = {
    mode: 'title', noFocus: true, hints: [],
    enter() {
      $('#press-any').textContent = matchMedia('(pointer: coarse)').matches ? 'Toque para começar' : 'Pressione qualquer tecla';
      this.ready = false; setTimeout(() => { this.ready = true; }, 500);
    },
    anyKey() {
      if (!this.ready) return;
      Sound.init(); Sound.select();
      const h = new Date().getHours(); if (h >= 0 && h < 5) setTimeout(() => unlock('night'), 2500);
      UI.go('main', {}, false);
    },
  };

  // ---------- menu principal
  const MAIN = [
    { id: 'continue', label: 'Continuar', rune: 'ᚱ' },
    { id: 'new', label: 'Novo jogo', rune: 'ᚾ', desc: 'Comece a saga de Eira desde o prólogo. Seus salvamentos atuais continuam guardados.' },
    { id: 'load', label: 'Carregar jogo', rune: 'ᛚ', desc: 'Escolha um salvamento manual ou automático.' },
    { sep: true },
    { id: 'options', label: 'Opções', rune: 'ᛖ', desc: 'Jogo, controles, gráficos, áudio e acessibilidade. Várias opções mudam este menu ao vivo.' },
    { id: 'codex', label: 'Códice', rune: 'ᚲ', desc: 'Personagens, mapa de Hálogaland, inimigos, arsenal e glossário nórdico.' },
    { id: 'ach', label: 'Conquistas', rune: 'ᚷ' },
    { id: 'credits', label: 'Créditos', rune: 'ᚦ', desc: 'Quem gravou as runas deste jogo.' },
    { sep: true },
    { id: 'quit', label: 'Sair', rune: 'ᛁ', desc: 'Volta para a tela de título.' },
  ];
  function achCount() { return ACH.filter((a) => a.at || achState[a.id]).length; }

  SCREENS.main = {
    mode: 'menu', last: 'continue',
    enter(el, p) {
      const list = $('#main-menu'); list.innerHTML = '';
      const ls = latestSave();
      MAIN.forEach((m) => {
        if (m.sep) { list.appendChild(h('<li class="menu-sep" aria-hidden="true"></li>')); return; }
        let sub = '';
        if (m.id === 'continue' && ls) sub = `${ls.ch} · ${ls.title}`;
        if (m.id === 'ach') sub = `${achCount()} / ${ACH.length}`;
        const li = h(`<li><button class="menu-item" data-nav data-id="${m.id}" data-rune="${m.rune}" data-say="${esc(m.label)}">${esc(m.label)}<span class="sub">${esc(sub)}</span></button></li>`);
        const b = li.firstElementChild;
        if (m.id === 'continue' && !ls) b.disabled = true;
        b.addEventListener('click', () => this.activate(m.id));
        b.addEventListener('navfocus', () => this.describe(m.id));
        list.appendChild(li);
      });
      $('#main-right').dataset.ctx = '';
      this.renderRight('continue');
      if (!this.tipT) this.tipT = setInterval(() => this.rotateTip(), 7000);
      const target = $(`.menu-item[data-id="${p.returning ? this.last : (ls ? 'continue' : 'new')}"]`);
      Nav.focus(target && !target.disabled ? target : $('.menu-item:not([disabled])'), { silent: true });
      updateClock();
      updateMuteIcons();
    },
    describe(id) {
      this.last = id;
      const m = MAIN.find((x) => x.id === id);
      const ls = latestSave();
      let d = m.desc || '';
      if (id === 'continue') d = ls ? `Retome de <span class="k">${esc(ls.loc)}</span>, salvo em ${esc(fmtDate(ls.date))}.` : 'Nenhum salvamento encontrado.';
      if (id === 'ach') d = `${achCount()} de ${ACH.length} runas gravadas. Algumas podem ser conquistadas aqui mesmo no menu.`;
      $('#main-desc').innerHTML = d;
      this.renderRight(id);
    },
    renderRight(id) {
      const box = $('#main-right');
      const ls = latestSave();
      let ctxCard = '';
      if ((id === 'continue' || id === 'load') && ls) {
        ctxCard = `<div class="card"><h3>Último salvamento</h3><div class="save-card"><canvas class="save-thumb" data-thumb="${ls.id}"></canvas><div class="save-info"><span class="ch">${esc(ls.ch)} · ${esc(ls.title)}</span><span class="loc">${esc(ls.loc)}</span><span class="meta"><span>Nível ${ls.lvl}</span><span>${fmtTime(ls.time)}</span><span>${ls.pct}%</span></span><div class="progress"><i style="width:${ls.pct}%"></i></div></div></div></div>`;
      } else if (id === 'codex') {
        ctxCard = `<div class="card"><h3>Nova entrada no Códice</h3><div class="news-item"><b>Gunnvor Seiðkona</b><span>Mentora · desbloqueada no Capítulo II</span></div></div>`;
      } else if (id === 'ach') {
        const n = achCount();
        ctxCard = `<div class="card"><h3>Runas gravadas</h3><div class="save-info"><span class="ch">${n} de ${ACH.length}</span><div class="progress"><i style="width:${(n / ACH.length) * 100}%"></i></div></div></div>`;
      }
      if (box.dataset.ctx !== id || !box.children.length) {
        box.dataset.ctx = id;
        box.innerHTML = `${ctxCard}<div class="card"><h3>Notícias do Norte</h3>${NEWS.map((n) => `<div class="news-item"><b>${esc(n.t)}</b><span>${esc(n.d)}</span></div>`).join('')}</div><div class="card"><div class="tip-line" id="tip-line"><span class="tag">Dica</span>${esc(TIPS[this.tipI || 0])}</div></div>`;
        $$('canvas[data-thumb]', box).forEach((c) => drawThumb(c, saves.find((s) => s.id === c.dataset.thumb)));
      }
    },
    rotateTip() {
      const el = $('#tip-line'); if (!el || UI.cur !== 'main') return;
      this.tipI = ((this.tipI || 0) + 1) % TIPS.length;
      el.style.opacity = 0;
      setTimeout(() => { el.innerHTML = `<span class="tag">Dica</span>${esc(TIPS[this.tipI])}`; el.style.opacity = 1; }, 500);
    },
    activate(id) {
      Sound.select();
      if (id === 'continue') { const ls = latestSave(); if (ls) startGame(ls); }
      else if (id === 'quit') confirmQuit();
      else UI.go(id);
    },
    back() { confirmQuit(); },
  };

  function confirmQuit() {
    Modal.show({
      title: 'Sair para a tela de título?', text: 'O progresso já está salvo. A neve continua caindo enquanto você estiver fora.',
      actions: [{ label: 'Ficar' }, { label: 'Sair', kind: 'danger', act: () => { UI.stack = []; UI.go('title', {}, false); } }],
    });
  }

  function updateClock() {
    const el = $('#world-clock'); if (!el) return;
    const now = new Date();
    el.innerHTML = `<b>${moonName(moonPhase(now))} · Inverno de 872</b>${now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  setInterval(updateClock, 20000);

  // ---------- novo jogo
  const DIFFS = [
    { name: 'Caminhante', rune: 'ᚹ', desc: 'Para quem quer a história. Inimigos distraídos e recursos de sobra.', stats: [2, 2, 5] },
    { name: 'Saqueadora', rune: 'ᚱ', desc: 'A experiência pensada para o jogo. Erros custam caro, mas têm conserto.', stats: [3, 3, 3] },
    { name: 'Lenda das Sagas', rune: 'ᛏ', desc: 'Guardas atentos, cura rara e nenhum marcador. Para quem já é uma sombra.', stats: [5, 5, 1] },
  ];
  const NEW_OPTS = [
    { id: 'explore', label: 'Modo de exploração', type: 'select', options: ['Guiado', 'Explorador'], def: 1, desc: 'No modo Explorador, os objetivos vêm como pistas no diário em vez de marcadores no mapa.' },
    { id: 'style', label: 'Foco da progressão', type: 'select', options: ['Equilibrado', 'Furtividade', 'Combate'], def: 0, desc: 'Define quais habilidades aparecem primeiro na árvore do Lobo.' },
    { id: 'prologue', label: 'Prólogo', type: 'select', options: ['Jogar o prólogo', 'Começar no Capítulo I'], def: 0, desc: 'O prólogo ensina os controles básicos em cerca de 20 minutos.' },
    { id: 'permadeath', label: 'Morte permanente', type: 'toggle', def: false, desc: 'Se Eira morrer, o salvamento é apagado. Só disponível em Lenda das Sagas.' },
  ];
  SCREENS.new = {
    mode: 'sub', hints: ['nav', 'adjust', 'ok', 'back'],
    enter(el) {
      this.state = { diff: settings.difficulty, explore: 1, style: 0, prologue: 0, permadeath: false };
      el.innerHTML = `${subHead('Novo jogo')}
        <div class="new-layout">
          <div class="new-left scroll">
            <div class="opt-group">Dificuldade</div>
            <div class="diff-grid" role="radiogroup" aria-label="Dificuldade">${DIFFS.map((d, i) => `
              <button class="diff" role="radio" data-nav data-i="${i}" aria-checked="false" data-say="${esc(d.name)}. ${esc(d.desc)}">
                <span class="rn" aria-hidden="true">${d.rune}</span><span class="nm">${esc(d.name)}</span><span class="ds">${esc(d.desc)}</span>
                <span class="stats">${['Dano recebido', 'Atenção inimiga', 'Recursos'].map((l, k) => `<span class="stat"><span>${l}</span><span class="pips">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= d.stats[k] ? 'on' : ''}"></i>`).join('')}</span></span>`).join('')}</span>
              </button>`).join('')}</div>
            <div class="opt-group">Saga</div>
            <div id="new-opts"></div>
            <div class="foot-actions"><button class="btn primary" data-nav id="start-btn">Começar a saga</button></div>
          </div>
          <div class="hero-portrait"><img src="assets/eira/frente.webp" alt="Eira Ulfsdóttir de frente, com machado e escudo"><div class="hero-caption"><b>Eira Ulfsdóttir</b><span id="new-caption"></span></div></div>
        </div>
        <footer class="hints" data-hints></footer>`;
      $$('.diff', el).forEach((b) => b.addEventListener('click', () => { this.state.diff = +b.dataset.i; Sound.select(); this.sync(); }));
      const box = $('#new-opts', el);
      NEW_OPTS.forEach((o) => box.appendChild(optRow(o, () => this.state[o.id], (v) => { this.state[o.id] = v; this.sync(); }, () => o.id === 'permadeath' && this.state.diff !== 2)));
      $('#start-btn', el).addEventListener('click', () => this.start());
      this.sync();
      const sel = $(`.diff[data-i="${this.state.diff}"]`, el); sel.dataset.autofocus = '';
    },
    sync() {
      const el = $('#scr-new');
      $$('.diff', el).forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.i === this.state.diff)));
      if (this.state.diff !== 2 && this.state.permadeath) this.state.permadeath = false;
      $$('#new-opts .opt', el).forEach((r) => r._refresh && r._refresh());
      $('#new-caption', el).textContent = `${DIFFS[this.state.diff].name} · ${NEW_OPTS[0].options[this.state.explore]} · ${this.state.permadeath ? 'Morte permanente' : 'Salvamentos normais'}`;
    },
    start() {
      const go = () => {
        settings.difficulty = this.state.diff; persistSettings();
        const s = { id: 'auto', kind: 'Automático', ch: this.state.prologue ? 'Capítulo I' : 'Prólogo', title: 'Cinzas em Ulfheim', loc: 'Ulfheim · Hálogaland', lvl: 1, time: 0, pct: 0, date: new Date().toISOString().slice(0, 19), seed: 19, pal: 'ember', kills: 0, ghosts: 0, silver: 12, fresh: true,
          recap: 'Naquela noite a neve caiu cinzenta. Os homens de máscara de bétula subiram o fiorde sem acender tochas, e quando Ulfheim acordou, já ardia. Eu tinha um machado de lenha, um escudo rachado e o nome do meu irmão na boca. Hoje tenho uma lista.' };
        saves = saves.map((x) => (x.id === 'auto' ? s : x)); persistSaves();
        startGame(s);
      };
      if (this.state.permadeath) {
        Modal.show({ title: 'Morte permanente', text: 'Se Eira cair uma única vez, este salvamento será apagado para sempre. Os outros salvamentos não são afetados.', actions: [{ label: 'Voltar' }, { label: 'Aceito o risco', kind: 'danger', act: go }] });
      } else go();
    },
  };

  // ---------- carregar
  SCREENS.load = {
    mode: 'sub', hints: ['nav', 'ok', 'del', 'back'],
    enter(el) {
      el.innerHTML = `${subHead('Carregar jogo', { badge: 'Salvamentos de demonstração' })}
        <div class="sub-body"><div class="slots scroll" id="slots"></div><div class="detail side" id="slot-detail"></div></div>
        <footer class="hints" data-hints></footer>`;
      this.render();
    },
    render() {
      const box = $('#slots');
      box.innerHTML = '';
      saves.forEach((s) => {
        const b = s.empty
          ? h(`<button class="slot empty" data-nav data-id="${s.id}">${esc(s.kind)} · vazio</button>`)
          : h(`<button class="slot" data-nav data-id="${s.id}" data-say="${esc(s.kind)}. ${esc(s.ch)}, ${esc(s.title)}"><canvas class="save-thumb"></canvas><div class="save-info"><span class="kind">${esc(s.kind)}</span><span class="ch">${esc(s.ch)} · ${esc(s.title)}</span><span class="loc">${esc(s.loc)}</span><span class="meta"><span>Nível ${s.lvl}</span><span>${fmtTime(s.time)}</span><span>${s.pct}%</span></span></div><span class="when">${esc(fmtDate(s.date))}</span></button>`);
        if (!s.empty) drawThumb($('canvas', b), s);
        b.addEventListener('navfocus', () => this.detail(s));
        b.addEventListener('click', () => { if (s.empty) { Sound.back(); toast('Este espaço está vazio. Salve o jogo numa fogueira para usá-lo.', 'ᛁ', 'Espaço vazio'); return; } Sound.select(); startGame(s); });
        box.appendChild(b);
      });
    },
    detail(s) {
      const d = $('#slot-detail');
      if (s.empty) { d.innerHTML = `<h4>${esc(s.kind)}</h4><p>Espaço livre. Em jogo, salve em qualquer fogueira de acampamento.</p>`; return; }
      d.innerHTML = `<canvas class="save-thumb"></canvas><div><div class="kicker" style="font-size:.72rem;letter-spacing:.2em;color:var(--gold);text-transform:uppercase">${esc(s.kind)} · ${esc(fmtDate(s.date))}</div><h4>${esc(s.ch)} · ${esc(s.title)}</h4></div><p>${esc(s.recap || '')}</p>
        <dl class="stat-table"><dt>Local</dt><dd>${esc(s.loc)}</dd><dt>Nível</dt><dd>${s.lvl}</dd><dt>Tempo de jogo</dt><dd>${fmtTime(s.time)}</dd><dt>Progresso</dt><dd>${s.pct}%</dd><dt>Abates</dt><dd>${s.kills}</dd><dt>Missões sem alarme</dt><dd>${s.ghosts}</dd><dt>Prata</dt><dd>${s.silver} peças</dd></dl>
        <div class="foot-actions"><button class="btn danger" data-nav id="del-btn">Apagar</button><button class="btn primary" data-nav id="load-btn">Carregar</button></div>`;
      drawThumb($('canvas', d), s);
      $('#load-btn', d).addEventListener('click', () => { Sound.select(); startGame(s); });
      $('#del-btn', d).addEventListener('click', () => this.del(s));
    },
    alt() { const c = Nav.cur; if (c && c.classList.contains('slot')) { const s = saves.find((x) => x.id === c.dataset.id); if (s && !s.empty) this.del(s); } },
    del(s) {
      Modal.show({ title: `Apagar ${s.kind}?`, text: `${esc(s.ch)} · ${esc(s.title)}, ${fmtTime(s.time)} de jogo. Isto não pode ser desfeito.`, actions: [{ label: 'Cancelar' }, { label: 'Apagar', kind: 'danger', act: () => {
        saves = saves.map((x) => (x.id === s.id ? { id: s.id, kind: s.kind, empty: true } : x)); persistSaves(); this.render(); Nav.cur = null; Nav.first();
        toast('Salvamento apagado', 'ᛁ', s.kind);
      } }] });
    },
  };

  // ---------- opções
  function optRow(def, get, set, isDisabled) {
    const el = h(`<div class="opt" data-nav tabindex="-1" role="group" aria-label="${esc(def.label)}"><div class="lbl"><span>${esc(def.label)}</span>${def.live ? '<span class="live" title="Muda este menu na hora">ao vivo</span>' : ''}</div><div class="ctl"></div></div>`);
    const ctl = $('.ctl', el);
    const disabled = () => (isDisabled ? isDisabled() : false);
    const say = () => { const v = get(); let t = def.label + ': '; if (def.type === 'select') t += def.options[v]; else if (def.type === 'toggle') t += v ? 'ligado' : 'desligado'; else if (def.type === 'slider') t += v + (def.unit || ''); el.dataset.say = t; };
    if (def.type === 'select') {
      ctl.className = 'ctl ctl-select';
      ctl.innerHTML = `<button tabindex="-1" aria-label="Anterior">◂</button><div><div class="val"></div><div class="dots">${def.options.map(() => '<i></i>').join('')}</div></div><button tabindex="-1" aria-label="Próximo">▸</button>`;
      const [prev, , next] = ctl.children;
      el._refresh = () => { const v = get(); $('.val', ctl).textContent = def.options[v]; $$('.dots i', ctl).forEach((d, i) => d.classList.toggle('on', i === v)); el.style.opacity = disabled() ? 0.45 : ''; say(); };
      el._adjust = (d) => { if (disabled()) { Sound.back(); return; } const n = def.options.length; set((get() + d + n) % n); el._refresh(); Sound.tick(); };
      el._activate = () => el._adjust(1);
      prev.addEventListener('click', (e) => { e.stopPropagation(); Nav.focus(el, { silent: true, scroll: false }); el._adjust(-1); });
      next.addEventListener('click', (e) => { e.stopPropagation(); Nav.focus(el, { silent: true, scroll: false }); el._adjust(1); });
    } else if (def.type === 'toggle') {
      ctl.className = 'ctl ctl-toggle';
      ctl.innerHTML = '<span class="st"></span><span class="switch" aria-hidden="true"></span>';
      el._refresh = () => { const v = get(); ctl.classList.toggle('on', !!v); $('.st', ctl).textContent = v ? 'Ligado' : 'Desligado'; el.style.opacity = disabled() ? 0.45 : ''; el.setAttribute('aria-pressed', String(!!v)); say(); };
      el._activate = () => { if (disabled()) { Sound.back(); toast('Disponível só em Lenda das Sagas', 'ᛁ', def.label); return; } set(!get()); el._refresh(); Sound.tick(); };
      el._adjust = (d) => { if (disabled()) return; const want = d > 0; if (!!get() !== want) { set(want); el._refresh(); Sound.tick(); } };
    } else if (def.type === 'slider') {
      ctl.className = 'ctl ctl-slider';
      ctl.innerHTML = '<div class="track" role="slider"><span class="fill"></span><span class="knob"></span></div><span class="num"></span>';
      const track = $('.track', ctl);
      track.setAttribute('aria-valuemin', def.min); track.setAttribute('aria-valuemax', def.max); track.setAttribute('aria-label', def.label);
      el._refresh = () => { const v = get(), p = ((v - def.min) / (def.max - def.min)) * 100; $('.fill', ctl).style.width = p + '%'; $('.knob', ctl).style.left = p + '%'; $('.num', ctl).textContent = v + (def.unit || ''); track.setAttribute('aria-valuenow', v); say(); };
      el._adjust = (d) => { const v = clamp(Math.round((get() + d * def.step) / def.step) * def.step, def.min, def.max); if (v !== get()) { set(v); el._refresh(); Sound.tick(); } };
      const fromX = (cx) => { const r = track.getBoundingClientRect(); const u = clamp((cx - r.left) / r.width, 0, 1); const v = clamp(Math.round((def.min + u * (def.max - def.min)) / def.step) * def.step, def.min, def.max); if (v !== get()) { set(v); el._refresh(); Sound.tick(); } };
      track.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); Nav.focus(el, { silent: true, scroll: false }); track.setPointerCapture(e.pointerId); fromX(e.clientX); const mv = (ev) => fromX(ev.clientX); const up = () => { track.removeEventListener('pointermove', mv); track.removeEventListener('pointerup', up); track.removeEventListener('pointercancel', up); }; track.addEventListener('pointermove', mv); track.addEventListener('pointerup', up); track.addEventListener('pointercancel', up); });
      el._activate = () => {};
    } else if (def.type === 'button') {
      ctl.className = 'ctl';
      ctl.innerHTML = `<button class="ctl-action${def.danger ? ' danger' : ''}" tabindex="-1">${esc(def.button)}</button>`;
      el._refresh = () => {};
      el._activate = () => def.act && def.act();
      $('button', ctl).addEventListener('click', (e) => { e.stopPropagation(); Nav.focus(el, { silent: true, scroll: false }); el._activate(); });
    }
    el.addEventListener('click', () => { if (def.type !== 'slider') el._activate(); });
    el._refresh();
    el._def = def;
    return el;
  }

  function setSetting(id, v) {
    settings[id] = v;
    applySettings(id);
    persistSettings();
    unlock('tinker');
    if (id === 'volMusic' && Sound.ctx && !Sound.muted) unlock('listener');
  }

  function applySettings(changed) {
    const s = settings;
    document.documentElement.style.setProperty('--ui-scale', s.uiScale / 100);
    const f = [];
    if (s.brightness !== 50) f.push(`brightness(${(0.7 + (s.brightness / 100) * 0.6).toFixed(3)})`);
    if (s.colorblind) f.push(`url(#cb-${['', 'protan', 'deutan', 'tritan'][s.colorblind]})`);
    root.style.filter = f.join(' ');
    root.classList.toggle('hc', !!s.highContrast);
    root.classList.toggle('rm', !!s.reduceMotion);
    $('#grain').hidden = !s.grain;
    if (changed === 'quality') Scene.resize();
    if (changed === 'snow') Scene.initParticles();
    if (changed === 'display') toggleFullscreen(s.display === 1);
    if (changed === 'narrator' && s.narrator) narrate('Narrador ligado');
    if (changed === 'uiScale') setTimeout(() => { const c = Nav.cur; if (c) c.scrollIntoView({ block: 'nearest' }); }, 50);
    Sound.apply();
  }

  // ações de botão das opções
  OPTIONS.find((o) => o.id === 'testSound').act = () => { Sound.init(); if (Sound.muted) toast('O som está desligado no ícone do alto-falante', 'ᛁ', 'Áudio'); Sound.horn(); };
  OPTIONS.find((o) => o.id === 'resetAll').act = () => Modal.show({
    title: 'Restaurar todas as opções?', text: 'Todas as abas voltam aos valores de fábrica, inclusive as teclas.',
    actions: [{ label: 'Cancelar' }, { label: 'Restaurar', kind: 'danger', act: () => { Object.assign(settings, DEFAULTS); ACTIONS.forEach((a) => { binds[a.id] = a.def; }); applySettings('quality'); Scene.initParticles(); persistSettings(); SCREENS.options.renderTab(); toast('Opções restauradas', 'ᛖ', 'Opções'); } }],
  });
  OPTIONS.find((o) => o.id === 'wipe').act = () => Modal.show({
    title: 'Apagar dados deste navegador?', text: 'Salvamentos, conquistas e opções guardados aqui serão removidos. Os salvamentos de demonstração voltam ao estado original.',
    actions: [{ label: 'Cancelar' }, { label: 'Apagar tudo', kind: 'danger', act: () => {
      ['settings', 'binds', 'saves', 'ach', 'visited', 'muted'].forEach((k) => store.del(k));
      Object.assign(settings, DEFAULTS); ACTIONS.forEach((a) => { binds[a.id] = a.def; });
      saves = JSON.parse(JSON.stringify(DEMO_SAVES)); Object.keys(achState).forEach((k) => delete achState[k]); visitedPlaces.clear();
      applySettings('quality'); Scene.initParticles(); SCREENS.options.renderTab(); toast('Dados apagados', 'ᛁ', 'Navegador');
    } }],
  });

  const KEY_NAMES = { Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dir.', AltLeft: 'Alt', AltRight: 'Alt Gr', Tab: 'Tab', CapsLock: 'Caps', Enter: 'Enter', Backquote: '`', Mouse0: 'Mouse esq.', Mouse1: 'Mouse meio', Mouse2: 'Mouse dir.', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };
  const keyName = (code) => KEY_NAMES[code] || code.replace(/^Key/, '').replace(/^Digit/, '').replace(/^Numpad/, 'Num ');

  const Keybind = {
    listening: null,
    row(a) {
      const el = h(`<div class="opt" data-nav tabindex="-1" role="group" aria-label="${esc(a.label)}"><div class="lbl"><span>${esc(a.label)}</span></div><div class="ctl ctl-key"><span class="kbd k"></span><span class="kbd pad-k" title="Controle"></span></div></div>`);
      el._refresh = () => { $('.k', el).textContent = keyName(binds[a.id]); $('.pad-k', el).textContent = a.pad; el.dataset.say = `${a.label}: ${keyName(binds[a.id])}`; };
      el._activate = () => this.listen(a, el);
      el._def = { label: a.label, desc: a.desc + ' Selecione e pressione a nova tecla. Esc cancela.', keybind: a };
      el.addEventListener('click', () => el._activate());
      el._refresh();
      return el;
    },
    listen(a, el) {
      if (inputMode === 'touch' || inputMode === 'pad') { toast('Conecte um teclado para trocar as teclas', 'ᛁ', 'Teclas'); return; }
      this.listening = { a, el };
      const k = $('.k', el); k.textContent = 'Pressione…'; k.classList.add('listening');
      Sound.select();
      setTimeout(() => {
        this.mouse = (e) => { if (!this.listening) return; e.preventDefault(); e.stopPropagation(); this.assign('Mouse' + e.button); };
        addEventListener('mousedown', this.mouse, true);
        addEventListener('contextmenu', this.ctxm = (e) => { if (this.listening) e.preventDefault(); }, true);
      }, 50);
    },
    capture(e) {
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Escape') { this.stop(); Sound.back(); return; }
      this.assign(e.code);
    },
    assign(code) {
      const { a } = this.listening;
      const other = ACTIONS.find((x) => x.id !== a.id && binds[x.id] === code);
      if (other) { binds[other.id] = binds[a.id]; toast(`“${other.label}” agora usa ${keyName(binds[other.id])}`, 'ᛇ', 'Teclas trocadas'); }
      binds[a.id] = code;
      this.stop(); persistSettings(); unlock('binder'); unlock('tinker'); Sound.tick();
      $$('#scr-options .opt').forEach((r) => r._refresh && r._refresh());
    },
    stop() {
      if (!this.listening) return;
      const { el } = this.listening; $('.k', el).classList.remove('listening');
      this.listening = null;
      removeEventListener('mousedown', this.mouse, true); removeEventListener('contextmenu', this.ctxm, true);
      el._refresh();
    },
  };

  SCREENS.options = {
    mode: 'sub', hints: ['nav', 'adjust', 'tabs', 'reset', 'back'], tabI: 0,
    enter(el) {
      el.innerHTML = `${subHead('Opções', { tabs: OPTION_TABS })}
        <div class="sub-body"><div class="scroll" id="opt-list"></div><div class="detail side" id="opt-detail"></div></div>
        <footer class="hints" data-hints></footer>`;
      bindTabs(el, (i) => this.setTab(i));
      this.renderTab();
    },
    leave() { Keybind.stop(); },
    tab(d) { this.setTab((this.tabI + d + OPTION_TABS.length) % OPTION_TABS.length); },
    setTab(i) { if (i === this.tabI && $('#opt-list').children.length) return; this.tabI = i; Sound.whoosh(); this.renderTab(); Nav.cur = null; Nav.focus($('#opt-list .opt'), { silent: true }); },
    renderTab() {
      const el = $('#scr-options'); if (!el || !$('#opt-list')) return;
      markTabs(el, this.tabI);
      const tab = OPTION_TABS[this.tabI].id, list = $('#opt-list');
      list.innerHTML = '';
      OPTIONS.filter((o) => o.tab === tab).forEach((o) => {
        if (o.group) {
          list.appendChild(h(`<div class="opt-group">${esc(o.group)}</div>`));
          if (o.keys) {
            ACTIONS.forEach((a) => { const r = Keybind.row(a); r.addEventListener('navfocus', () => this.detail(r._def)); list.appendChild(r); });
            const rb = optRow({ label: 'Restaurar teclas padrão', type: 'button', button: 'Restaurar', desc: 'Volta todas as teclas para o padrão.', act: () => { ACTIONS.forEach((a) => { binds[a.id] = a.def; }); persistSettings(); this.renderTab(); toast('Teclas restauradas', 'ᛇ', 'Controles'); } }, () => 0, () => {});
            rb.addEventListener('navfocus', () => this.detail(rb._def));
            list.appendChild(rb);
          }
          return;
        }
        const r = optRow(o, () => settings[o.id], (v) => setSetting(o.id, v));
        r.addEventListener('navfocus', () => this.detail(o));
        list.appendChild(r);
      });
      const first = $('.opt', list); if (first) this.detail(first._def);
      renderHints();
    },
    detail(def) {
      const d = $('#opt-detail'); if (!d) return;
      const pills = [];
      if (def.live) pills.push('<span class="pill live">Muda este menu na hora</span>');
      if (def.note) pills.push(`<span class="pill warn">${esc(def.note)}</span>`);
      if (def.keybind) pills.push(`<span class="pill">Teclado: ${esc(keyName(binds[def.keybind.id]))}</span><span class="pill">Controle: ${esc(def.keybind.pad)}</span>`);
      let prev = '';
      if (def.preview === 'subs') prev = `<div class="preview-box"><small style="color:var(--fog)">Prévia</small>${this.subPreview()}</div>`;
      if (def.preview === 'calib') prev = `<div class="preview-box"><div class="calib"><div><span style="color:#0d0d0d">ᚠ</span><small>quase invisível</small></div><div><span style="color:#5a5a5a">ᚢ</span><small>visível</small></div><div><span style="color:#e8e8e8">ᚦ</span><small>nítida</small></div></div></div>`;
      if (def.preview === 'colors') prev = `<div class="preview-box"><small style="color:var(--fog)">Cores do jogo</small><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:.4rem;text-align:center;font-size:.75rem">${[['#b8382c', 'Alerta'], ['#5f9b54', 'Aliado'], ['#e2893c', 'Objetivo'], ['#4a78b8', 'Segredo']].map(([c, l]) => `<div><div style="height:2.2rem;background:${c}"></div>${l}</div>`).join('')}</div></div>`;
      if (def.preview === 'quality') prev = `<div class="preview-box" id="perf-box"></div>`;
      d.innerHTML = `<div><div class="kicker" style="font-size:.72rem;letter-spacing:.2em;color:var(--gold);text-transform:uppercase">${esc(OPTION_TABS[this.tabI].label)}</div><h4>${esc(def.label)}</h4></div><p>${esc(def.desc || '')}</p>${pills.length ? `<div class="affects">${pills.join('')}</div>` : ''}${prev}`;
      if (def.preview === 'quality') this.perf();
    },
    subPreview() {
      const s = settings;
      if (!s.subs) return '<p style="text-align:center;color:var(--fog);font-style:italic">Legendas desligadas</p>';
      const size = ['0.85rem', '1.05rem', '1.3rem', '1.65rem'][s.subSize];
      return `<div style="position:relative;height:7rem;background:linear-gradient(180deg,#30404f,#0b1118);display:flex;align-items:flex-end;justify-content:center;padding-bottom:.8rem"><div class="sub-preview" style="font-size:${size};background:rgba(0,0,0,${s.subBg / 100})">${s.speaker ? '<span class="who">Gunnvor:</span> ' : ''}A neve conta tudo, criança. Basta ouvir.</div></div>`;
    },
    perf() {
      const b = $('#perf-box'); if (!b) return;
      const px = Math.round(Scene.cv.width * Scene.cv.height / 1000) / 1000;
      b.innerHTML = `<dl class="stat-table"><dt>Resolução do cenário</dt><dd>${Scene.cv.width} × ${Scene.cv.height}</dd><dt>Pixels por quadro</dt><dd>${px.toFixed(2)} milhões</dd><dt>Escala interna</dt><dd>${Scene.dpr.toFixed(2)}×</dd><dt>Flocos de neve</dt><dd>${Scene.snow.length}</dd><dt>Quadros por segundo</dt><dd id="fps-live">…</dd></dl>`;
    },
    alt() {
      const tab = OPTION_TABS[this.tabI];
      Modal.show({ title: `Restaurar a aba ${tab.label}?`, text: 'Só as opções desta aba voltam ao padrão.', actions: [{ label: 'Cancelar' }, { label: 'Restaurar', kind: 'danger', act: () => {
        OPTIONS.filter((o) => o.tab === tab.id && o.id && 'def' in o).forEach((o) => { settings[o.id] = o.def; });
        if (tab.id === 'controles') ACTIONS.forEach((a) => { binds[a.id] = a.def; });
        applySettings('quality'); Scene.initParticles(); persistSettings(); this.renderTab(); Nav.cur = null; Nav.first();
        toast(`Aba ${tab.label} restaurada`, 'ᛖ', 'Opções');
      } }] });
    },
  };
  // atualiza prévias de legenda quando as opções mudam
  const _setSetting = setSetting;
  setSetting = function (id, v) { _setSetting(id, v); const d = Nav.cur && Nav.cur._def; if (UI.cur === 'options' && d && d.preview) SCREENS.options.detail(d); };

  // medidor de FPS para a prévia de desempenho
  (() => { let f0 = 0, t0 = performance.now(); setInterval(() => { const t = performance.now(), f = Scene.frames || 0; const el = $('#fps-live'); if (el) el.textContent = Math.round(((f - f0) * 1000) / (t - t0)); f0 = f; t0 = t; }, 1000); })();

  // ---------- códice
  const CODEX_TABS = [{ label: 'Personagens' }, { label: 'Mundo' }, { label: 'Inimigos' }, { label: 'Arsenal' }, { label: 'Glossário' }];
  SCREENS.codex = {
    mode: 'sub', tabI: 0, hints: ['nav', 'ok', 'tabs', 'back'],
    enter(el) {
      unlock('scholar');
      el.innerHTML = `${subHead('Códice', { tabs: CODEX_TABS })}<div class="sub-body codex-body" id="codex-body"></div><footer class="hints" data-hints></footer>`;
      bindTabs(el, (i) => this.setTab(i));
      this.render();
    },
    tab(d) { this.setTab((this.tabI + d + CODEX_TABS.length) % CODEX_TABS.length); },
    setTab(i) { if (i === this.tabI) return; this.tabI = i; Sound.whoosh(); this.render(); },
    render() {
      const el = $('#scr-codex'); markTabs(el, this.tabI);
      const body = $('#codex-body');
      const tab = this.tabI;
      if (tab === 1) { this.renderMap(body); return; }
      const data = tab === 0 ? CHARACTERS : tab === 2 ? ENEMIES : tab === 3 ? ARSENAL : GLOSSARY.map(([n, d]) => ({ id: n, name: n, icon: toRunes(n).slice(0, 1), bio: d, gloss: true }));
      body.innerHTML = `<div class="codex-list scroll" id="cx-list"></div><div class="codex-detail scroll" id="cx-detail"></div>`;
      const list = $('#cx-list');
      data.forEach((it, i) => {
        const sub = it.kicker || (it.threat ? `<span class="threat">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= it.threat ? '' : 'off'}">ᛉ</span>`).join('')}</span>` : '');
        const b = h(`<button class="codex-entry" data-nav data-i="${i}" data-say="${esc(it.name)}"><span class="ic" aria-hidden="true">${it.icon}</span><span><span style="display:block">${esc(it.name)}</span><small style="color:var(--fog);font-size:.78rem">${sub}</small></span>${i === 2 && tab === 0 ? '<span class="nw">Novo</span>' : ''}</button>`);
        b.addEventListener('navfocus', () => this.detail(it));
        b.addEventListener('click', () => { this.detail(it); if (inputMode === 'touch' && innerWidth < 900) $('#cx-detail').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
        list.appendChild(b);
      });
      this.detail(data[0]);
      Nav.cur = null; Nav.focus($('.codex-entry', list), { silent: true });
      renderHints();
    },
    detail(it) {
      const d = $('#cx-detail'); if (!d) return;
      $$('.codex-entry').forEach((e) => e.removeAttribute('aria-current'));
      const cur = $$('.codex-entry').find((e) => e.dataset.say === it.name); if (cur) cur.setAttribute('aria-current', 'true');
      const facts = it.facts ? `<div class="facts">${it.facts.map(([k, v]) => `<div class="fact"><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join('')}</div>` : '';
      const stats = it.stats ? `<div class="bars">${it.stats.map(([k, v]) => `<div class="bar"><span>${esc(k)}</span><span class="b"><i style="width:${v}%"></i></span><span class="v">${v}</span></div>`).join('')}</div>` : '';
      const threat = it.threat ? `<div><span class="kicker">Ameaça</span> <span class="threat" style="font-size:1.1rem">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= it.threat ? '' : 'off'}">ᛉ</span>`).join('')}</span></div>` : '';
      d.innerHTML = `${it.viewer ? this.viewerHtml() : ''}<div><div class="kicker">${esc(it.kicker || (it.gloss ? 'Glossário' : it.threat ? 'Inimigo' : ''))}</div><h4>${esc(it.name)}</h4><div class="rn" aria-hidden="true">${toRunes(it.name)}</div></div>${threat}<p>${esc(it.bio)}</p>${it.quote ? `<blockquote>«${esc(it.quote)}»</blockquote>` : ''}${it.tactics ? `<p><b style="color:var(--ember-hi);font-weight:500">Tática:</b> ${esc(it.tactics)}</p>` : ''}${facts}${stats}`;
      if (it.viewer) this.bindViewer();
    },
    viewerHtml() {
      return `<div class="viewer" id="viewer" data-nav tabindex="-1" aria-label="Eira em 360 graus. Arraste ou use as setas para girar." data-say="Visualizador 360 graus. Use as setas para girar."><div class="floor"></div><img id="viewer-img" src="${IMGS.frente.src}" alt="Eira, vista de frente"></div><div class="viewer-ui"><span>◂</span><span class="dial">${VIEWS.map(() => '<i></i>').join('')}</span><span>▸</span><span id="viewer-lbl">Frente</span></div>`;
    },
    bindViewer() {
      const v = $('#viewer'), img = $('#viewer-img');
      let idx = 0, total = 0, seen = new Set([0]);
      const set = (i, dir) => {
        idx = (i + VIEWS.length) % VIEWS.length; img.src = IMGS[VIEWS[idx]].src; img.alt = `Eira, vista: ${VIEW_NAMES[idx]}`;
        $('#viewer-lbl').textContent = VIEW_NAMES[idx];
        $$('.viewer-ui .dial i').forEach((d, j) => d.classList.toggle('on', j === idx));
        if (dir) { total += dir; seen.add(idx); Sound.tick(); if (seen.size === VIEWS.length && Math.abs(total) >= VIEWS.length) unlock('spin'); }
      };
      set(0);
      v._adjust = (d) => set(idx + d, d);
      v._activate = () => set(idx + 1, 1);
      let sx = null, acc = 0;
      v.addEventListener('pointerdown', (e) => { sx = e.clientX; acc = 0; v.setPointerCapture(e.pointerId); });
      v.addEventListener('pointermove', (e) => { if (sx == null) return; acc += e.clientX - sx; sx = e.clientX; const step = 70; while (Math.abs(acc) > step) { const d = acc > 0 ? -1 : 1; set(idx + d, d); acc -= Math.sign(acc) * step; } });
      const end = () => { sx = null; };
      v.addEventListener('pointerup', end); v.addEventListener('pointercancel', end);
    },
    renderMap(body) {
      body.innerHTML = `<div class="scroll" style="display:flex;flex-direction:column;gap:.6rem"><div class="map-wrap" id="map-wrap" style="aspect-ratio:4/3;width:100%"><canvas id="map-cv"></canvas></div><small style="color:var(--fog)">Lugares examinados: <b id="map-count" style="color:var(--bone)"></b> de ${PLACES.length}</small></div><div class="codex-detail scroll" id="cx-detail"></div>`;
      const wrap = $('#map-wrap');
      PLACES.forEach((p) => {
        const b = h(`<button class="map-pin${visitedPlaces.has(p.id) ? ' visited' : ''}" data-nav data-id="${p.id}" style="left:${p.x * 100}%;top:${p.y * 100}%" aria-label="${esc(p.name)}"><span class="nm">${esc(p.name)}</span></button>`);
        b.addEventListener('navfocus', () => this.place(p, b));
        b.addEventListener('click', () => this.place(p, b));
        wrap.appendChild(b);
      });
      requestAnimationFrame(() => drawMap($('#map-cv')));
      this.mapCount();
      this.place(PLACES[0], $('.map-pin', wrap), true);
      Nav.cur = null; Nav.focus($('.map-pin', wrap), { silent: true });
      renderHints();
    },
    mapCount() { const c = $('#map-count'); if (c) c.textContent = visitedPlaces.size; },
    place(p, btn, quiet) {
      $$('.map-pin').forEach((e) => e.removeAttribute('aria-current')); btn.setAttribute('aria-current', 'true');
      if (!quiet) {
        visitedPlaces.add(p.id); store.set('visited', [...visitedPlaces]); btn.classList.add('visited'); this.mapCount();
        const a = ACH.find((x) => x.id === 'carto'); a.progress = [visitedPlaces.size, PLACES.length];
        if (visitedPlaces.size >= PLACES.length) unlock('carto');
      }
      const d = $('#cx-detail');
      d.innerHTML = `<div><div class="kicker">${esc(p.kicker)}</div><h4>${esc(p.name)}</h4><div class="rn" aria-hidden="true">${toRunes(p.name)}</div></div><p>${esc(p.bio)}</p><div class="facts">${p.facts.map(([k, v]) => `<div class="fact"><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join('')}</div><p style="font-size:.85rem;color:var(--fog)">Distância de Ulfheim: ${Math.round(Math.hypot(p.x - PLACES[0].x, (p.y - PLACES[0].y) * 0.75) * 40)} rastas</p>`;
    },
  };
  addEventListener('resize', () => { const c = $('#map-cv'); if (c && UI.cur === 'codex') drawMap(c); });

  // mapa de Hálogaland
  const FJORDS = [{ y: 0.22, w: 0.012, len: 0.1 }, { y: 0.42, w: 0.017, len: 0.15 }, { y: 0.58, w: 0.01, len: 0.08 }, { y: 0.7, w: 0.013, len: 0.11 }, { y: 0.88, w: 0.022, len: 0.07 }];
  function coastX(y) {
    let x = 0.38 + 0.06 * Math.sin(y * 4.6 + 0.4) + 0.03 * Math.sin(y * 12.7 + 1.1) + 0.012 * Math.sin(y * 37);
    for (const f of FJORDS) { const d = Math.abs(y - f.y); if (d < f.w) x += f.len * Math.pow(1 - d / f.w, 0.7); }
    return x;
  }
  function drawMap(cv) {
    if (!cv) return;
    const r = cv.getBoundingClientRect(); if (!r.width) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    const x = cv.getContext('2d'); x.scale(dpr, dpr);
    const W = r.width, H = r.height, R = rng(42), N = noise1(8);
    x.fillStyle = '#c9b486'; x.fillRect(0, 0, W, H);
    // ondas do mar
    x.strokeStyle = 'rgba(55,65,72,.25)'; x.lineWidth = 0.8;
    for (let yy = 6; yy < H; yy += 9) { x.beginPath(); for (let xx = 0; xx <= W * 0.62; xx += 5) x.lineTo(xx, yy + Math.sin(xx * 0.09 + yy) * 1.3); x.stroke(); }
    // terra
    x.beginPath(); x.moveTo(W + 2, -2);
    for (let y = 0; y <= 1.0001; y += 0.003) x.lineTo(coastX(y) * W + (N(y * 60) - 0.5) * 3, y * H);
    x.lineTo(W + 2, H + 2); x.closePath();
    x.save(); x.fillStyle = '#e4d3a8'; x.shadowColor = 'rgba(60,40,15,.35)'; x.shadowBlur = 8; x.fill(); x.restore();
    x.strokeStyle = '#3b2a18'; x.lineWidth = 1.4; x.stroke();
    x.save(); x.clip(); x.globalAlpha = 0.5;
    // manchas do pergaminho sobre a terra
    for (let i = 0; i < 14; i++) { const cx = R() * W, cy = R() * H, rr = 20 + R() * 70; const g = x.createRadialGradient(cx, cy, 0, cx, cy, rr); g.addColorStop(0, 'rgba(150,110,55,.18)'); g.addColorStop(1, 'rgba(150,110,55,0)'); x.fillStyle = g; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2); }
    x.restore();
    // ilhas
    [[0.2, 0.36, 0.04], [0.14, 0.6, 0.022], [0.25, 0.74, 0.016], [0.28, 0.13, 0.02], [0.31, 0.52, 0.012]].forEach(([ix, iy, ir]) => {
      x.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.2) { const rr = ir * W * (0.75 + 0.5 * N(a * 3 + ix * 50)); x.lineTo(ix * W + Math.cos(a) * rr, iy * H + Math.sin(a) * rr * 0.8); }
      x.closePath(); x.fillStyle = '#e4d3a8'; x.fill(); x.strokeStyle = '#3b2a18'; x.lineWidth = 1.2; x.stroke();
    });
    // montanhas
    x.strokeStyle = '#4a3520'; x.lineWidth = 1.1;
    for (let i = 0; i < 70; i++) {
      const my = 0.04 + R() * 0.92, cx0 = coastX(my);
      const mx = cx0 + 0.07 + R() * (0.98 - cx0 - 0.07);
      if (mx > 0.97 || (Math.hypot(mx - 0.78, my - 0.57) < 0.09)) continue;
      const big = mx > 0.8 ? 1.4 : 1, s = (6 + R() * 5) * big;
      const px = mx * W, py = my * H;
      x.beginPath(); x.moveTo(px - s, py); x.lineTo(px, py - s * 1.2); x.lineTo(px + s, py); x.stroke();
      x.beginPath(); x.moveTo(px, py - s * 1.2); x.lineTo(px + s * 0.3, py); x.stroke();
    }
    // floresta de Myrkviðr
    x.fillStyle = 'rgba(55,70,40,.55)';
    for (let i = 0; i < 55; i++) { const a = R() * Math.PI * 2, d = Math.sqrt(R()) * 0.08; const px = (0.78 + Math.cos(a) * d) * W, py = (0.57 + Math.sin(a) * d * 0.9) * H; x.beginPath(); x.arc(px, py, 2.6, 0, Math.PI * 2); x.fill(); }
    // rios
    x.strokeStyle = 'rgba(60,80,95,.7)'; x.lineWidth = 1.2;
    [[0.86, 0.3, 0.42], [0.82, 0.66, 0.7], [0.74, 0.8, 0.88]].forEach(([sx, sy, ey]) => {
      x.beginPath(); x.moveTo(sx * W, sy * H);
      for (let k = 1; k <= 20; k++) { const u = k / 20, yy = sy + (ey - sy) * u, xx = sx + (coastX(ey) + 0.005 - sx) * u + Math.sin(u * 9) * 0.012; x.lineTo(xx * W, yy * H); }
      x.stroke();
    });
    // rosa dos ventos
    const cx = W * 0.12, cy = H * 0.86, cr = Math.min(W, H) * 0.07;
    x.save(); x.translate(cx, cy); x.strokeStyle = '#3b2a18'; x.fillStyle = '#3b2a18'; x.lineWidth = 1;
    x.beginPath(); x.arc(0, 0, cr, 0, Math.PI * 2); x.stroke();
    for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, -cr * 1.15); x.lineTo(cr * 0.16, 0); x.lineTo(-cr * 0.16, 0); x.closePath(); k % 2 ? x.stroke() : x.fill(); }
    x.restore();
    x.font = `${Math.max(9, cr * 0.32)}px "Marcellus SC", serif`; x.textAlign = 'center'; x.fillStyle = '#3b2a18';
    x.fillText('N', cx, cy - cr * 1.3);
    // título e escala
    x.font = `${Math.max(12, W * 0.03)}px "Marcellus SC", serif`; x.textAlign = 'left';
    x.fillText('HÁLOGALAND', W * 0.04, H * 0.07);
    x.font = `${Math.max(9, W * 0.016)}px "Noto Sans Runic", serif`; x.fillText(toRunes('halogaland'), W * 0.04, H * 0.07 + Math.max(12, W * 0.022));
    const sx0 = W * 0.7, sy0 = H * 0.965, sw = W * 0.2;
    x.fillRect(sx0, sy0, sw / 2, 3); x.strokeRect(sx0 + sw / 2, sy0, sw / 2, 3);
    x.font = `${Math.max(8, W * 0.014)}px "Alegreya Sans", sans-serif`; x.fillText('0', sx0 - 2, sy0 - 4); x.textAlign = 'right'; x.fillText('10 rastas', sx0 + sw + 2, sy0 - 4);
    // moldura
    x.strokeStyle = '#3b2a18'; x.lineWidth = 2; x.strokeRect(5, 5, W - 10, H - 10); x.lineWidth = 0.7; x.strokeRect(9, 9, W - 18, H - 18);
  }

  // ---------- conquistas
  function renderAch() {
    const box = $('#ach-grid'); if (!box) return;
    const carto = ACH.find((x) => x.id === 'carto'); carto.progress = [visitedPlaces.size, PLACES.length];
    const n = achCount();
    $('#ach-sum').innerHTML = `<div class="ach-big">${n}<small> / ${ACH.length} runas</small></div><div style="flex:1;min-width:12rem"><div class="progress" style="height:5px"><i style="width:${(n / ACH.length) * 100}%"></i></div><small style="color:var(--fog)">${ACH.filter((a) => a.live).length} delas podem ser conquistadas aqui no menu.</small></div>`;
    const keep = Nav.cur && Nav.cur.dataset.id;
    box.innerHTML = '';
    ACH.forEach((a) => {
      const got = a.at || achState[a.id];
      const prog = !got && a.progress ? `<div class="progress"><i style="width:${(a.progress[0] / a.progress[1]) * 100}%"></i></div><span class="when" style="color:var(--fog)">${a.progress[0]} / ${a.progress[1]}</span>` : '';
      const when = got ? `<span class="when">Gravada em ${new Date(got + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}</span>` : '';
      const b = h(`<button class="ach${got ? '' : ' locked'}${achState[a.id] && !a.at ? ' fresh' : ''}" data-nav data-id="${a.id}" data-say="${esc(a.name)}. ${got ? 'Desbloqueada' : 'Bloqueada'}. ${esc(a.secret && !got ? 'Conquista secreta' : a.desc)}"><span class="ic" aria-hidden="true">${a.rune}</span><span><b>${esc(a.secret && !got ? 'Conquista secreta' : a.name)}</b><span>${esc(a.secret && !got ? 'Continue a saga para revelar.' : a.desc)}</span>${a.live && !got ? '<span class="when" style="color:var(--frost)">Pode ser feita no menu</span>' : ''}${when}${prog}</span></button>`);
      box.appendChild(b);
    });
    if (UI.cur === 'ach' && !Modal.open) { const k = keep && $(`.ach[data-id="${keep}"]`); Nav.cur = null; Nav.focus(k || $('.ach', box), { silent: true, scroll: !!k }); }
  }
  SCREENS.ach = {
    mode: 'sub',
    enter(el) {
      el.innerHTML = `${subHead('Conquistas', { badge: 'Parte das runas é de demonstração' })}<div class="ach-summary" id="ach-sum"></div><div class="ach-grid scroll" id="ach-grid"></div><footer class="hints" data-hints></footer>`;
      renderAch();
    },
  };

  // ---------- créditos
  const CREDITS = [
    ['', [['<span class="big">Sombras do Norte</span>', '']]],
    ['Ideia e direção', [['Você', 'quem sonhou com uma skjaldmær nos telhados']]],
    ['Programação e menu', [['Claude', 'Code Lab']]],
    ['Personagem', [['Eira Ulfsdóttir', 'modelo de referência de BGLowMC, comunidade Tripo 3D']]],
    ['Navio', [['Navio de dois mastros', 'modelo gerado no Tripo 3D']]],
    ['Tipografia', [['Marcellus SC', 'Astigmatic'], ['Alegreya Sans', 'Huerta Tipográfica'], ['Noto Sans Runic', 'Google Fonts']]],
    ['Música e efeitos', [['Gerados ao vivo', 'lira de arco, tambor de moldura, vento e fogo com Web Audio']]],
    ['Cenário', [['Fiorde, aurora e neve', 'desenhados quadro a quadro em canvas']]],
    ['Consultoria nórdica', [['As nornas', 'que se recusaram a revelar o final']]],
    ['Agradecimentos', [['A todos que jogam com o som ligado', ''], ['E a quem lê os créditos até o fim', '']]],
    ['', [['<span class="big" style="font-size:1.3rem">ᛞᚱᛖᚾᚷᚱ</span>', 'Obrigado por jogar']]],
  ];
  SCREENS.credits = {
    mode: 'sub', noFocus: true, hints: ['fast', 'back'],
    enter(el) {
      el.innerHTML = `${subHead('Créditos')}<div class="credits-view" id="cred-view"><div class="credits-roll" id="cred-roll">${CREDITS.map(([t, rows]) => `<section>${t ? `<h5>${esc(t)}</h5>` : ''}${rows.map(([a, b]) => `<p>${a}${b ? `<small>${esc(b)}</small>` : ''}</p>`).join('')}</section>`).join('')}</div></div><footer class="hints" data-hints></footer>`;
      const view = $('#cred-view'), roll = $('#cred-roll');
      let y = view.clientHeight, last = performance.now(), fast = false;
      const kd = (e) => { if (e.key === 'Enter' || e.key === ' ') fast = true; };
      const ku = (e) => { if (e.key === 'Enter' || e.key === ' ') fast = false; };
      const pd = (e) => { if (e.target.closest('#cred-view')) fast = true; };
      const pu = () => { fast = false; };
      addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('pointerdown', pd); addEventListener('pointerup', pu);
      const step = (t) => {
        if (UI.cur !== 'credits') return;
        const dt = Math.min(0.05, (t - last) / 1000); last = t;
        let pad = false; try { const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); pad = !!(gp && gp.buttons[0] && gp.buttons[0].pressed); } catch (e) { /* ok */ }
        y -= dt * (fast || pad ? 220 : 42);
        roll.style.transform = `translateY(${y}px)`;
        if (y < -roll.offsetHeight) { unlock('credits'); setTimeout(() => { if (UI.cur === 'credits') UI.back(); }, 1200); return; }
        this.raf = requestAnimationFrame(step);
      };
      this.raf = requestAnimationFrame(step);
      this.cleanup = () => { removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('pointerdown', pd); removeEventListener('pointerup', pu); cancelAnimationFrame(this.raf); };
    },
    leave() { this.cleanup && this.cleanup(); },
  };

  // ---------- carregando e prólogo
  const LOAD_LINES = ['Afiando a Mordida do Inverno…', 'Acendendo os braseiros de Ulfheim…', 'Consultando as nornas…', 'Contando os huskarls do jarl…', 'Pintando o escudo Ylfa…', 'Ouvindo o que a neve conta…'];
  let gameSave = null;
  function startGame(save) { gameSave = save; Sound.boom(); UI.go('loading', { save }); }

  SCREENS.loading = {
    mode: 'black', noFocus: true, hints: [],
    enter(el, { save }) {
      this.done = false;
      el.innerHTML = `<img class="load-art" src="${IMGS.tres_quartos.src}" alt="">
        <div class="load-box"><span class="kicker">${esc(save.ch)}</span><h3>${esc(save.title)}</h3><p>${esc(save.recap || '')}</p>
        <p class="tip-line" id="load-tip"><span class="tag">Dica</span>${esc(TIPS[Math.floor(Math.random() * TIPS.length)])}</p>
        <div class="load-runes" id="load-runes" aria-hidden="true">${FUTHARK.split('').map((r) => `<span>${r}</span>`).join('')}</div>
        <div class="load-bar"><span class="b"><i id="load-fill" style="width:0"></i></span><span id="load-pct">0%</span></div>
        <span class="tip-line" id="load-line" style="min-height:auto;color:var(--fog)">${LOAD_LINES[0]}</span></div>`;
      let p = 0, li = 0;
      const runes = $$('#load-runes span');
      this.iv = setInterval(() => {
        p = Math.min(100, p + 1 + Math.random() * 4.5 * (p > 80 ? 0.5 : 1));
        $('#load-fill').style.width = p + '%'; $('#load-pct').textContent = Math.floor(p) + '%';
        runes.forEach((r, i) => r.classList.toggle('lit', i < Math.floor((p / 100) * runes.length)));
        if (Math.random() < 0.08) { li = (li + 1) % LOAD_LINES.length; $('#load-line').textContent = LOAD_LINES[li]; }
        if (p >= 100) {
          clearInterval(this.iv); this.done = true;
          $('#load-line').innerHTML = inputMode === 'touch' ? 'Toque para continuar' : inputMode === 'pad' ? 'Pressione <span class="kbd pad a">A</span> para continuar' : 'Pressione qualquer tecla para continuar';
          $('#load-line').style.color = 'var(--bone)'; $('#load-line').style.animation = 'pulse 2.4s ease-in-out infinite';
        }
      }, 90);
    },
    anyKey() { if (this.done) { Sound.select(); UI.go('prologue', {}, false); } },
    leave() { clearInterval(this.iv); },
    back() {},
  };

  SCREENS.prologue = {
    mode: 'black', hints: ['nav', 'ok', 'back'],
    enter(el) {
      const s = gameSave || latestSave();
      const date = s.ch === 'Capítulo III' ? 'Hálogaland · Fim do inverno de 872' : s.ch === 'Capítulo II' ? 'Ulfheim · Meio do inverno de 872' : 'Hálogaland · Início do inverno de 872';
      el.innerHTML = `<div class="pro-date">${esc(date)}</div><h2 class="pro-title">${esc(s.ch)} <span style="color:var(--ember)">·</span> ${esc(s.title)}</h2>
        <p class="pro-text" id="pro-text"></p>
        <p class="pro-note">Daqui em diante começa a jogabilidade, que ainda não foi construída. Esta versão é o menu do jogo. Próximo passo sugerido: Eira em terceira pessoa nos telhados de Ulfheim, com furtividade e o primeiro alvo.</p>
        <div class="pro-actions"><button class="btn" data-nav id="pro-pause">Pausar</button><button class="btn primary" data-nav data-autofocus id="pro-menu">Voltar ao menu</button></div>`;
      const txt = s.recap || '';
      let i = 0; const out = $('#pro-text');
      clearInterval(this.iv);
      this.iv = setInterval(() => { i = Math.min(txt.length, i + 2); out.innerHTML = esc(txt.slice(0, i)) + (i < txt.length ? '<span class="caret">▍</span>' : ''); if (i >= txt.length) clearInterval(this.iv); }, settings.reduceMotion ? 1 : 28);
      $('#pro-menu', el).addEventListener('click', () => { Sound.back(); UI.home(); });
      $('#pro-pause', el).addEventListener('click', () => this.pause());
    },
    leave() { clearInterval(this.iv); },
    back() { this.pause(); },
    pause() {
      const m = Modal.show({ title: 'Pausa', body: '<div class="pause-list" id="pause-list"></div>', actions: [] });
      const list = $('#pause-list', m);
      [['Continuar', () => Modal.close()], ['Opções', () => { Modal.close(true); UI.go('options'); }], ['Códice', () => { Modal.close(true); UI.go('codex'); }], ['Sair para o menu principal', () => {
        Modal.close(true);
        Modal.show({ title: 'Sair para o menu principal?', text: 'O progresso até a última fogueira está salvo.', actions: [{ label: 'Cancelar' }, { label: 'Sair', kind: 'danger', act: () => UI.home() }] });
      }]].forEach(([label, fn], i) => {
        const b = h(`<button class="menu-item" data-nav data-rune="${['ᚱ', 'ᛖ', 'ᚲ', 'ᛁ'][i]}"${i === 0 ? ' data-autofocus' : ''}>${esc(label)}</button>`);
        b.addEventListener('click', () => { Sound.select(); fn(); });
        list.appendChild(b);
      });
      Nav.cur = null; Nav.first();
    },
  };

  /* ================= modo cinema (ocioso) ================= */
  let idleT = 0;
  function idleReset() {
    if (root.classList.contains('idle')) root.classList.remove('idle');
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (UI.cur === 'main' && !Modal.open && !settings.reduceMotion) root.classList.add('idle'); }, 45000);
  }
  ['keydown', 'pointerdown', 'wheel'].forEach((ev) => addEventListener(ev, idleReset, { passive: true }));

  /* ================= foco e visibilidade ================= */
  document.addEventListener('visibilitychange', () => {
    if (!Sound.ctx) return;
    if (document.hidden && settings.muteBlur) Sound.ctx.suspend(); else if (!document.hidden) Sound.ctx.resume();
  });

  /* ================= início ================= */
  root.dataset.input = inputMode;
  applySettings();
  Scene.init();
  UI.go('splash', {}, false);
})();
