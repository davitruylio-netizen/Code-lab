/* NEXUS AI — interface do chat.
 * Fala só com o servidor local (/api/...). O servidor repassa o stream de eventos da sessão do agente
 * via SSE; aqui cada evento é desenhado: texto (com prévia ao vivo), ferramentas, aprovações e status.
 */
(() => {
  "use strict";

  // ---------- Utilidades ----------
  const $ = (sel) => document.querySelector(sel);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch { /* sem storage */ } },
  };

  const urlToken = new URLSearchParams(location.search).get("token");
  if (urlToken) store.set("nexus_token", urlToken);
  const TOKEN = urlToken || store.get("nexus_token") || "";

  async function api(path, opts = {}) {
    const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
    if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
    const res = await fetch(path, { ...opts, headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
    return data;
  }

  // ---------- Markdown ----------
  marked.setOptions({ gfm: true, breaks: false });

  function renderMarkdown(target, text) {
    target.innerHTML = DOMPurify.sanitize(marked.parse(text || ""));
    target.querySelectorAll("a").forEach((a) => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
    target.querySelectorAll("pre > code").forEach((code) => {
      const pre = code.parentElement;
      const lang = (code.className.match(/language-([\w+#-]+)/) || [])[1] || "";
      const wrap = el("div", "codeblock");
      const head = el("div", "cb-head");
      head.append(el("span", null, lang || "código"));
      const copy = el("button", null, "Copiar");
      copy.type = "button";
      copy.onclick = () => {
        navigator.clipboard.writeText(code.textContent).then(() => {
          copy.textContent = "Copiado ✓";
          setTimeout(() => (copy.textContent = "Copiar"), 1500);
        });
      };
      head.append(copy);
      pre.replaceWith(wrap);
      wrap.append(head, pre);
      try {
        if (lang && hljs.getLanguage(lang)) hljs.highlightElement(code);
        else if (!lang) hljs.highlightElement(code);
      } catch { /* destaque é cosmético */ }
    });
  }

  // ---------- Estado ----------
  const state = {
    sessionId: null,
    es: null,
    ready: null,          // Promise resolvida quando o stream está aberto
    seen: new Set(),      // ids de eventos já desenhados
    previews: new Map(),  // event_id -> { node, text, raf }
    tools: new Map(),     // tool_use_id -> { card, stateEl, body }
    turn: null,           // bolha do assistente atual
    loadingHistory: false,
    queue: [],
    usage: { input: 0, output: 0, cacheRead: 0 },
    pendingRepos: [],
    attachments: [],      // { kind: 'image'|'file', name, media_type?, data?, content? }
    running: false,
    interrupted: false,
  };

  const messagesEl = $("#messages");
  const welcomeEl = $("#welcome");
  const inputEl = $("#input");
  const statusPill = $("#statusPill");

  // ---------- Modos (atalhos) ----------
  const MODES = [
    { ico: "⚡", title: "Gerar código", desc: "Do zero, testado e pronto para usar.",
      text: "Crie em <linguagem> um(a) <o que você precisa>.\nRequisitos:\n- \n\nExecute o código para verificar que funciona e me mostre como usar." },
    { ico: "🐞", title: "Depurar erro", desc: "Reproduz, acha a causa raiz e corrige.",
      text: "Estou com este erro:\n\n```\n<cole o erro / stack trace>\n```\n\nCódigo relevante:\n\n```\n<cole o código>\n```\n\nReproduza, encontre a causa raiz e corrija." },
    { ico: "📖", title: "Explicar código", desc: "Entenda o que o código faz, linha a linha.",
      text: "Explique o que este código faz, passo a passo, e aponte pontos de atenção:\n\n```\n<cole o código>\n```" },
    { ico: "♻️", title: "Refatorar", desc: "Mais limpo e legível, mesmo comportamento.",
      text: "Refatore este código para ficar mais legível e fácil de manter, sem mudar o comportamento. Escreva testes antes para garantir isso:\n\n```\n<cole o código>\n```" },
    { ico: "🧪", title: "Criar testes", desc: "Testes unitários cobrindo casos de borda.",
      text: "Escreva testes unitários completos (incluindo casos de borda e de erro) para o código abaixo, rode-os e me mostre o resultado:\n\n```\n<cole o código>\n```" },
    { ico: "🔒", title: "Revisão de segurança", desc: "Vulnerabilidades, bugs e más práticas.",
      text: "Faça uma revisão de código focada em bugs e segurança (injeção, XSS, segredos expostos, validação de entrada, dependências). Liste os problemas por gravidade, com a correção de cada um:\n\n```\n<cole o código>\n```" },
    { ico: "🌐", title: "Analisar repositório", desc: "Qualquer repo do GitHub: arquitetura e melhorias.",
      repo: true,
      text: "Analise este repositório: explique a arquitetura, como rodar o projeto, a qualidade do código e as 5 melhorias mais importantes." },
    { ico: "🚀", title: "Criar projeto", desc: "Projeto completo com estrutura, README e testes.",
      text: "Crie um projeto completo de <descrição> usando <stack>. Inclua estrutura de pastas, README com instruções, testes e um script para rodar. Salve um .zip do projeto em /mnt/session/outputs/ para eu baixar." },
  ];

  function renderModes() {
    const grid = $("#modeGrid");
    grid.innerHTML = "";
    for (const m of MODES) {
      const card = el("button", "mode-card");
      card.type = "button";
      card.append(el("div", "ico", m.ico), el("strong", null, m.title), el("small", null, m.desc));
      card.onclick = () => {
        inputEl.value = m.text;
        autosize();
        if (m.repo && state.pendingRepos.length === 0) openRepoDialog();
        inputEl.focus();
        const i = inputEl.value.indexOf("<");
        if (i >= 0) inputEl.setSelectionRange(i, inputEl.value.indexOf(">", i) + 1);
      };
      grid.append(card);
    }
  }

  // ---------- Status ----------
  function setStatus(kind, label) {
    statusPill.dataset.state = kind;
    statusPill.textContent = label;
    const running = kind === "running";
    state.running = running;
    $("#stopBtn").classList.toggle("hidden", !running);
    if (!running) hideThinking();
  }

  function updateUsage() {
    const u = state.usage;
    const total = u.input + u.output + u.cacheRead;
    $("#usage").textContent = total ? `${fmt(u.input + u.cacheRead)} in · ${fmt(u.output)} out` : "";
  }
  const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(n));

  // ---------- Desenho das mensagens ----------
  function scrollDown(force) {
    const nearBottom = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 160;
    if (force || nearBottom) messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function clearMessages() {
    messagesEl.querySelectorAll(":scope > :not(#welcome)").forEach((n) => n.remove());
    welcomeEl.classList.remove("hidden");
    state.turn = null;
    state.previews.clear();
    state.tools.clear();
    state.seen.clear();
    state.usage = { input: 0, output: 0, cacheRead: 0 };
    updateUsage();
  }

  function addUserMessage(content, pending) {
    welcomeEl.classList.add("hidden");
    hideThinking();
    const msg = el("div", "msg user");
    if (pending) msg.dataset.pending = "1";
    const bubble = el("div", "bubble");
    for (const b of content || []) {
      if (b.type === "image" && b.source?.type === "base64") {
        const img = el("img");
        img.src = `data:${b.source.media_type};base64,${b.source.data}`;
        img.alt = "imagem anexada";
        bubble.append(img);
      } else if (b.type === "text") {
        bubble.append(document.createTextNode(collapseFiles(b.text)));
      }
    }
    msg.append(el("div", "avatar", "👤"), bubble);
    messagesEl.append(msg);
    state.turn = null;
    scrollDown(true);
  }
  // Arquivos anexados aparecem como "📄 nome" em vez do conteúdo inteiro.
  const collapseFiles = (t) => String(t).replace(/<arquivo nome="([^"]*)">[\s\S]*?<\/arquivo>/g, "📄 $1");

  function getTurn() {
    hideThinking();
    if (state.turn && state.turn.isConnected && messagesEl.lastElementChild === state.turn.closest(".msg")) return state.turn;
    welcomeEl.classList.add("hidden");
    const msg = el("div", "msg assistant");
    const bubble = el("div", "bubble");
    msg.append(el("div", "avatar", "N"), bubble);
    messagesEl.append(msg);
    state.turn = bubble;
    return bubble;
  }

  let thinkingEl = null;
  function showThinking(label = "Pensando") {
    if (!thinkingEl) {
      thinkingEl = el("div", "thinking");
      thinkingEl.append(el("i"), el("i"), el("i"), el("span"));
    }
    thinkingEl.querySelector("span").textContent = label;
    messagesEl.append(thinkingEl);
    scrollDown();
  }
  function hideThinking() { thinkingEl?.remove(); }

  function addNote(text, isErr) {
    hideThinking();
    messagesEl.append(el("div", "note" + (isErr ? " err" : ""), text));
    state.turn = null;
    scrollDown();
  }

  // Prévia ao vivo do texto (event_start / event_delta) — substituída pelo agent.message final.
  function previewFor(eventId) {
    let p = state.previews.get(eventId);
    if (!p) {
      const node = el("div", "md cursor");
      getTurn().append(node);
      p = { node, text: "", raf: 0 };
      state.previews.set(eventId, p);
    }
    return p;
  }
  function schedulePreview(p) {
    if (p.raf) return;
    p.raf = requestAnimationFrame(() => {
      p.raf = 0;
      renderMarkdown(p.node, p.text);
      scrollDown();
    });
  }

  function textOf(content) {
    return (content || []).filter((b) => b.type === "text").map((b) => b.text).join("\n\n");
  }

  // ---------- Ferramentas ----------
  const TOOL_INFO = {
    bash: { ico: "⌘", label: "Terminal", sum: (i) => i.command },
    read: { ico: "📄", label: "Ler", sum: (i) => i.file_path || i.path },
    write: { ico: "✏️", label: "Criar arquivo", sum: (i) => i.file_path || i.path },
    edit: { ico: "🛠", label: "Editar", sum: (i) => i.file_path || i.path },
    glob: { ico: "🗂", label: "Buscar arquivos", sum: (i) => i.pattern },
    grep: { ico: "🔎", label: "Buscar no código", sum: (i) => i.pattern },
    web_search: { ico: "🌐", label: "Pesquisar", sum: (i) => i.query },
    web_fetch: { ico: "🔗", label: "Abrir página", sum: (i) => i.url },
  };

  function toolInputText(name, input) {
    if (name === "bash" && input?.command) return input.command;
    if (name === "write" && input?.content != null) return `# ${input.file_path || input.path}\n\n${input.content}`;
    if (name === "edit" && input?.old_string != null) {
      return `# ${input.file_path || input.path}\n\n--- antes\n${input.old_string}\n\n+++ depois\n${input.new_string}`;
    }
    return JSON.stringify(input, null, 2);
  }

  function addToolUse(ev) {
    hideThinking();
    const info = TOOL_INFO[ev.name] || { ico: "🔧", label: ev.name, sum: (i) => JSON.stringify(i) };
    const card = el("details", "tool");
    const summary = el("summary");
    const stateEl = el("span", "t-state pending");
    summary.append(
      el("span", "t-ico", info.ico),
      el("span", "t-name", info.label),
      el("span", "t-sum", String(info.sum(ev.input || {}) ?? "").split("\n")[0].slice(0, 200)),
      stateEl,
    );
    const body = el("div", "t-body");
    body.append(el("div", "t-label", "entrada"));
    const pre = el("pre");
    pre.textContent = toolInputText(ev.name, ev.input).slice(0, 30000);
    body.append(pre);
    card.append(summary, body);

    let activity = getTurn().lastElementChild;
    if (!activity || !activity.classList.contains("activity")) {
      activity = el("div", "activity");
      getTurn().append(activity);
    }
    activity.append(card);
    const entry = { card, stateEl, body, approval: null };
    state.tools.set(ev.id, entry);

    if (ev.evaluated_permission === "ask") askApproval(ev, entry);
    else if (ev.evaluated_permission === "deny") setToolState(entry, "err", "bloqueado");
    scrollDown();
  }

  function setToolState(entry, kind, label) {
    entry.stateEl.className = "t-state " + kind;
    entry.stateEl.textContent = label || "";
  }

  function askApproval(ev, entry) {
    setToolState(entry, "ask", "aguardando aprovação");
    entry.card.open = true;
    const bar = el("div", "approval");
    bar.append(el("span", null, "O NEXUS AI quer executar esta ação. Permitir?"));
    const deny = el("button", "btn", "Negar");
    const allow = el("button", "btn primary", "Permitir");
    deny.type = allow.type = "button";
    const decide = async (result) => {
      allow.disabled = deny.disabled = true;
      try {
        await api(`/api/sessions/${state.sessionId}/confirm`, {
          method: "POST",
          body: { tool_use_id: ev.id, result, deny_message: result === "deny" ? "O usuário negou esta ação." : undefined },
        });
        resolveApproval(ev.id, result);
      } catch (e) {
        allow.disabled = deny.disabled = false;
        addNote("Falha ao enviar decisão: " + e.message, true);
      }
    };
    deny.onclick = () => decide("deny");
    allow.onclick = () => decide("allow");
    bar.append(deny, allow);
    entry.card.append(bar);
    entry.approval = bar;
    setStatus("action", "Aguardando você");
  }

  function resolveApproval(toolUseId, result) {
    const entry = state.tools.get(toolUseId);
    if (!entry?.approval) return;
    entry.approval.remove();
    entry.approval = null;
    if (result === "deny") setToolState(entry, "err", "negado");
    else setToolState(entry, "pending", "");
  }

  function addToolResult(ev) {
    const entry = state.tools.get(ev.tool_use_id);
    if (!entry) return;
    if (entry.approval) resolveApproval(ev.tool_use_id, "allow");
    const out = (ev.content || [])
      .map((b) => (b.type === "text" ? b.text : `[${b.type}]`))
      .join("\n");
    setToolState(entry, ev.is_error ? "err" : "ok", ev.is_error ? "erro" : "✓");
    entry.body.append(el("div", "t-label", "saída"));
    const pre = el("pre");
    pre.textContent = out.length > 20000 ? out.slice(0, 20000) + "\n… (saída truncada)" : out || "(sem saída)";
    entry.body.append(pre);
  }

  // ---------- Processamento de eventos ----------
  function handleEvent(ev, live) {
    // Prévias não têm id próprio.
    if (ev.type === "event_start") {
      if (ev.event?.type === "agent.message") { hideThinking(); previewFor(ev.event.id); }
      else if (ev.event?.type === "agent.thinking") showThinking("Pensando");
      return;
    }
    if (ev.type === "event_delta") {
      const c = ev.delta?.content;
      if (c?.type === "text") {
        const p = previewFor(ev.event_id);
        p.text += c.text;
        schedulePreview(p);
      }
      return;
    }

    if (ev.id) {
      if (state.seen.has(ev.id)) return;
      state.seen.add(ev.id);
    }

    switch (ev.type) {
      case "user.message": {
        const pending = messagesEl.querySelector('.msg.user[data-pending="1"]');
        if (pending) pending.remove();
        addUserMessage(ev.content);
        break;
      }
      case "agent.message": {
        hideThinking();
        const p = state.previews.get(ev.id);
        const text = textOf(ev.content);
        if (p) {
          cancelAnimationFrame(p.raf);
          p.node.classList.remove("cursor");
          renderMarkdown(p.node, text);
          state.previews.delete(ev.id);
        } else {
          const node = el("div", "md");
          renderMarkdown(node, text);
          getTurn().append(node);
        }
        scrollDown();
        break;
      }
      case "agent.thinking":
        if (live && state.running) showThinking("Pensando");
        break;
      case "agent.tool_use":
      case "agent.mcp_tool_use":
        addToolUse(ev);
        break;
      case "agent.tool_result":
      case "agent.mcp_tool_result":
        addToolResult(ev);
        if (live && state.running) showThinking("Analisando resultado");
        break;
      case "user.tool_confirmation":
        resolveApproval(ev.tool_use_id, ev.result);
        break;
      case "user.interrupt":
        addNote("⏹ Interrompido pelo usuário.");
        break;
      case "agent.thread_context_compacted":
        addNote("🗜 Contexto longo resumido automaticamente para continuar a conversa.");
        break;
      case "span.model_request_start":
        if (live) showThinking("Pensando");
        break;
      case "span.model_request_end": {
        const u = ev.model_usage || {};
        state.usage.input += (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0);
        state.usage.output += u.output_tokens || 0;
        state.usage.cacheRead += u.cache_read_input_tokens || 0;
        updateUsage();
        // Fecha prévias que não receberam o evento final (erro/interrupção).
        for (const [id, p] of state.previews) {
          p.node.classList.remove("cursor");
          state.previews.delete(id);
        }
        break;
      }
      case "session.status_running":
        setStatus("running", "Trabalhando…");
        if (live) showThinking("Pensando");
        break;
      case "session.status_rescheduled":
        setStatus("running", "Reconectando…");
        break;
      case "session.status_idle": {
        const reason = ev.stop_reason?.type;
        if (reason === "requires_action") setStatus("action", "Aguardando você");
        else setStatus("idle", "Pronto");
        if (reason === "budget_reached") addNote("💰 Limite de gasto desta sessão atingido.", true);
        if (live && reason !== "requires_action") { refreshFiles(); refreshSessions(); }
        break;
      }
      case "session.status_terminated":
        setStatus("terminated", "Encerrada");
        addNote("Sessão encerrada.");
        state.es?.close();
        break;
      case "session.error": {
        const e = ev.error || {};
        addNote(`⚠ ${e.message || e.type || "Erro na sessão"}`, true);
        break;
      }
      default:
        break;
    }
  }

  // ---------- Conexão (SSE + reconciliação com o histórico) ----------
  function connect(sessionId) {
    state.es?.close();
    let resolveReady;
    state.ready = new Promise((r) => (resolveReady = r));
    const q = TOKEN ? `?token=${encodeURIComponent(TOKEN)}` : "";
    const es = new EventSource(`/api/sessions/${sessionId}/stream${q}`);
    state.es = es;

    es.addEventListener("ready", async () => {
      // A cada (re)conexão: busca o histórico e descarta duplicados por id.
      state.loadingHistory = true;
      try {
        const { data } = await api(`/api/sessions/${sessionId}/events`);
        if (state.sessionId !== sessionId) return;
        for (const ev of data) handleEvent(ev, false);
        markUnresolvedApprovals();
      } catch (e) {
        addNote("Não consegui carregar o histórico: " + e.message, true);
      } finally {
        state.loadingHistory = false;
        const queued = state.queue.splice(0);
        for (const ev of queued) handleEvent(ev, true);
        resolveReady();
      }
    });
    es.onmessage = (msg) => {
      if (state.sessionId !== sessionId) return;
      let ev;
      try { ev = JSON.parse(msg.data); } catch { return; }
      if (state.loadingHistory) state.queue.push(ev);
      else handleEvent(ev, true);
    };
    es.addEventListener("stream_error", (msg) => {
      try { console.warn("stream:", JSON.parse(msg.data).message); } catch { /* ignore */ }
    });
    es.onerror = () => {
      if (es.readyState === EventSource.CLOSED) setStatus("error", "Desconectado");
    };
  }

  // Aprovações vindas do histórico que ainda não foram respondidas continuam com botões.
  function markUnresolvedApprovals() {
    for (const entry of state.tools.values()) {
      if (entry.approval) entry.card.open = true;
    }
  }

  // ---------- Sessões ----------
  async function refreshSessions() {
    try {
      const { data } = await api("/api/sessions");
      const list = $("#sessionList");
      list.innerHTML = "";
      if (!data.length) list.append(el("li", "s-empty", "Nenhuma conversa ainda"));
      for (const s of data) {
        const li = el("li");
        if (s.id === state.sessionId) li.classList.add("active");
        li.append(el("span", "s-dot" + (s.status === "running" ? " running" : "")), el("span", "s-title", s.title || "Sem título"));
        const del = el("button", "s-del", "✕");
        del.title = "Apagar conversa";
        del.onclick = async (e) => {
          e.stopPropagation();
          if (!confirm(`Apagar "${s.title || "Sem título"}"? Isso não pode ser desfeito.`)) return;
          await api(`/api/sessions/${s.id}`, { method: "DELETE" }).catch((err) => alert(err.message));
          if (s.id === state.sessionId) newChat();
          refreshSessions();
        };
        li.append(del);
        li.onclick = () => openSession(s.id);
        list.append(li);
      }
    } catch { /* sem configuração ainda */ }
  }

  async function openSession(id) {
    closeSidebar();
    if (id === state.sessionId) return;
    state.sessionId = id;
    store.set("nexus_last_session", id);
    clearMessages();
    welcomeEl.classList.add("hidden");
    state.pendingRepos = [];
    renderRepoChips([]);
    setStatus("none", "Carregando…");
    $("#chatTitle").disabled = false;
    refreshSessions();
    try {
      const s = await api(`/api/sessions/${id}`);
      $("#chatTitle").value = s.title || "Sem título";
      renderRepoChips((s.resources || []).filter((r) => r.type === "github_repository").map((r) => ({ url: r.url })), true);
      setStatus(
        s.status === "running" ? "running" : s.status === "terminated" ? "terminated" : "idle",
        s.status === "running" ? "Trabalhando…" : s.status === "terminated" ? "Encerrada" : "Pronto",
      );
    } catch (e) {
      store.set("nexus_last_session", "");
      addNote(e.message, true);
      setStatus("error", "Erro");
      return;
    }
    connect(id);
    refreshFiles();
  }

  function newChat() {
    state.es?.close();
    state.es = null;
    state.sessionId = null;
    store.set("nexus_last_session", "");
    clearMessages();
    $("#chatTitle").value = "Nova conversa";
    $("#chatTitle").disabled = true;
    setStatus("none", "—");
    renderRepoChips(state.pendingRepos);
    $("#filesPanel").classList.add("hidden");
    refreshSessions();
    closeSidebar();
    inputEl.focus();
  }

  // ---------- Enviar ----------
  async function send() {
    const text = inputEl.value.trim();
    if (!text && state.attachments.length === 0) return;
    const sendBtn = $("#sendBtn");
    sendBtn.disabled = true;

    const images = state.attachments.filter((a) => a.kind === "image").map((a) => ({ media_type: a.media_type, data: a.data }));
    const files = state.attachments.filter((a) => a.kind === "file").map((a) => ({ name: a.name, content: a.content }));
    const preview = [
      ...images.map((i) => ({ type: "image", source: { type: "base64", media_type: i.media_type, data: i.data } })),
      { type: "text", text: text + files.map((f) => `\n📄 ${f.name}`).join("") },
    ];

    try {
      if (!state.sessionId) {
        const title = (text || files[0]?.name || "Nova conversa").replace(/\s+/g, " ").slice(0, 60);
        setStatus("running", "Preparando ambiente…");
        const s = await api("/api/sessions", { method: "POST", body: { title, repos: state.pendingRepos } });
        state.sessionId = s.id;
        store.set("nexus_last_session", s.id);
        $("#chatTitle").value = s.title;
        $("#chatTitle").disabled = false;
        renderRepoChips(state.pendingRepos, true);
        state.pendingRepos = [];
        connect(s.id);
        refreshSessions();
      }
      await state.ready; // stream aberto antes de enviar
      addUserMessage(preview, true);
      inputEl.value = "";
      autosize();
      state.attachments = [];
      renderAttachments();
      state.interrupted = false;
      await api(`/api/sessions/${state.sessionId}/messages`, { method: "POST", body: { text, images, files } });
      setStatus("running", "Trabalhando…");
      showThinking("Pensando");
    } catch (e) {
      setStatus("error", "Erro");
      addNote("⚠ " + e.message, true);
    } finally {
      sendBtn.disabled = false;
    }
  }

  async function stop() {
    if (!state.sessionId) return;
    state.interrupted = true;
    try { await api(`/api/sessions/${state.sessionId}/interrupt`, { method: "POST" }); }
    catch (e) { addNote(e.message, true); }
  }

  // ---------- Anexos ----------
  const TEXT_EXT = /\.(txt|md|json|ya?ml|toml|ini|env\.example|csv|tsv|xml|html?|css|scss|less|js|mjs|cjs|jsx|ts|tsx|vue|svelte|py|rb|php|java|kt|kts|scala|go|rs|c|h|cc|cpp|hpp|cs|swift|m|mm|dart|lua|r|jl|sh|bash|zsh|ps1|bat|sql|graphql|proto|gradle|dockerfile|makefile|lock|gitignore|log)$/i;

  async function addFiles(fileList) {
    for (const f of fileList) {
      if (/^image\/(png|jpeg|gif|webp)$/.test(f.type)) {
        if (f.size > 5 * 1024 * 1024) { alert(`${f.name}: imagem acima de 5 MB.`); continue; }
        const data = await new Promise((res) => {
          const r = new FileReader();
          r.onload = () => res(String(r.result).split(",")[1]);
          r.readAsDataURL(f);
        });
        state.attachments.push({ kind: "image", name: f.name, media_type: f.type, data });
      } else if (f.type.startsWith("text/") || TEXT_EXT.test(f.name) || /^(Dockerfile|Makefile)$/i.test(f.name)) {
        if (f.size > 1024 * 1024) { alert(`${f.name}: arquivo acima de 1 MB — prefira anexar o repositório.`); continue; }
        state.attachments.push({ kind: "file", name: f.name, content: await f.text() });
      } else {
        alert(`${f.name}: tipo não suportado. Anexe código/texto ou imagens.`);
      }
    }
    renderAttachments();
  }

  function renderAttachments() {
    const box = $("#attachments");
    box.innerHTML = "";
    state.attachments.forEach((a, i) => {
      const chip = el("span", "chip", (a.kind === "image" ? "🖼 " : "📄 ") + a.name);
      const x = el("button", null, "✕");
      x.type = "button";
      x.onclick = () => { state.attachments.splice(i, 1); renderAttachments(); };
      chip.append(x);
      box.append(chip);
    });
  }

  // ---------- Repositórios ----------
  function renderRepoChips(repos, locked) {
    const box = $("#repoChips");
    box.innerHTML = "";
    repos.forEach((r, i) => {
      const name = r.url.replace(/^https:\/\/github\.com\//, "");
      const chip = el("span", "chip", "⎇ " + name + (r.branch ? `@${r.branch}` : ""));
      if (!locked) {
        const x = el("button", null, "✕");
        x.type = "button";
        x.onclick = () => { state.pendingRepos.splice(i, 1); renderRepoChips(state.pendingRepos); };
        chip.append(x);
      }
      box.append(chip);
    });
  }

  function openRepoDialog() {
    $("#repoUrl").value = "";
    $("#repoBranch").value = "";
    $("#repoDialog").showModal();
  }

  $("#repoDialog").addEventListener("close", () => {
    if ($("#repoDialog").returnValue !== "ok") return;
    let url = $("#repoUrl").value.trim();
    const branch = $("#repoBranch").value.trim();
    if (!url) return;
    if (/^[\w.-]+\/[\w.-]+$/.test(url)) url = `https://github.com/${url}`; // aceita "dono/repo"
    url = url.replace(/\.git$|\/$/, "");
    if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(url)) { alert("Use uma URL do GitHub, ex.: https://github.com/dono/repo"); return; }

    if (state.sessionId) {
      // Conversa em andamento: pede ao agente para clonar (funciona para repositórios públicos).
      const cmd = `Clone o repositório ${url}${branch ? ` (branch ${branch})` : ""} em /workspace e `;
      inputEl.value = cmd + inputEl.value;
      autosize();
      inputEl.focus();
      inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
    } else {
      state.pendingRepos.push({ url, branch: branch || undefined });
      renderRepoChips(state.pendingRepos);
    }
  });

  // ---------- Arquivos gerados ----------
  async function refreshFiles() {
    if (!state.sessionId) return;
    try {
      const { data } = await api(`/api/sessions/${state.sessionId}/files`);
      $("#filesBtn").textContent = data.length ? `📁 ${data.length}` : "📁";
      const list = $("#filesList");
      list.innerHTML = "";
      if (!data.length) list.append(el("li", null, "Nenhum arquivo ainda. Peça ao NEXUS para salvar em /mnt/session/outputs/."));
      for (const f of data) {
        const li = el("li");
        const a = el("a", null, f.filename);
        a.href = `/api/files/${f.id}${TOKEN ? `?token=${encodeURIComponent(TOKEN)}` : ""}`;
        a.download = f.filename;
        li.append(a, el("span", "muted", fmtBytes(f.size)));
        list.append(li);
      }
    } catch { /* lista é opcional */ }
  }
  const fmtBytes = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : b > 1e3 ? (b / 1e3).toFixed(1) + " KB" : b + " B");

  // ---------- Saúde ----------
  async function checkHealth() {
    try {
      const h = await api("/api/health");
      $("#healthDot").className = "dot " + (h.configured ? "ok" : "err");
      $("#healthText").textContent = h.configured ? `Online · ${h.model}` : "Não configurado: rode npm run setup";
      return h.configured;
    } catch (e) {
      $("#healthDot").className = "dot err";
      $("#healthText").textContent = e.message;
      return false;
    }
  }

  // ---------- Entrada ----------
  function autosize() {
    inputEl.style.height = "auto";
    inputEl.style.height = Math.min(inputEl.scrollHeight, 240) + "px";
  }
  inputEl.addEventListener("input", autosize);
  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); }
  });
  inputEl.addEventListener("paste", (e) => {
    const imgs = [...(e.clipboardData?.files || [])].filter((f) => f.type.startsWith("image/"));
    if (imgs.length) { e.preventDefault(); addFiles(imgs); }
  });
  document.addEventListener("dragover", (e) => e.preventDefault());
  document.addEventListener("drop", (e) => { e.preventDefault(); if (e.dataTransfer?.files?.length) addFiles(e.dataTransfer.files); });

  $("#sendBtn").onclick = send;
  $("#stopBtn").onclick = stop;
  $("#newChatBtn").onclick = newChat;
  $("#repoBtn").onclick = openRepoDialog;
  $("#fileInput").onchange = (e) => { addFiles(e.target.files); e.target.value = ""; };
  $("#filesBtn").onclick = () => { $("#filesPanel").classList.toggle("hidden"); refreshFiles(); };
  $("#closeFiles").onclick = () => $("#filesPanel").classList.add("hidden");
  $("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");
  function closeSidebar() { $("#sidebar").classList.remove("open"); }

  $("#chatTitle").addEventListener("change", async (e) => {
    if (!state.sessionId) return;
    try { await api(`/api/sessions/${state.sessionId}`, { method: "PATCH", body: { title: e.target.value } }); refreshSessions(); }
    catch (err) { addNote(err.message, true); }
  });

  // Atalhos: Ctrl/Cmd+K nova conversa, Esc para parar.
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); newChat(); }
    if (e.key === "Escape" && state.running && !$("#repoDialog").open) stop();
  });

  // ---------- Início ----------
  renderModes();
  checkHealth().then((ok) => {
    refreshSessions();
    const last = store.get("nexus_last_session");
    if (ok && last) openSession(last);
  });
})();
