// NEXUS AI — versão para GitHub Pages (100% no navegador).
// Fala direto com a API da Anthropic usando a chave que a pessoa salva neste navegador.
// Ferramentas: execução de código no sandbox da Anthropic (Python, JS, bash...) e leitura
// de qualquer repositório público do GitHub (feita aqui no navegador).
import Anthropic from "https://cdn.jsdelivr.net/npm/@anthropic-ai/sdk@1.14.0/+esm";

// ---------- Utilidades ----------
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
};
const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + "M" : n >= 1e3 ? (n / 1e3).toFixed(1) + "k" : String(n));

// ---------- Configurações ----------
const settings = Object.assign(
  { apiKey: "", model: "claude-opus-5-5", effort: "high", ghToken: "" },
  store.get("nexus.settings", {}),
);
function saveSettings() { store.set("nexus.settings", settings); updateKeyBadge(); }
function updateKeyBadge() {
  $("#keyDot").className = "dot " + (settings.apiKey ? "ok" : "err");
  $("#keyText").textContent = settings.apiKey ? settings.model.replace("claude-", "").replace(/-(\d)-(\d)$/, " $1.$2") : "Sem chave — toque em ⚙";
}
function openSettings() {
  $("#apiKey").value = settings.apiKey;
  $("#model").value = settings.model;
  $("#effort").value = settings.effort;
  $("#ghToken").value = settings.ghToken;
  $("#settingsDialog").showModal();
}
$("#settingsDialog").addEventListener("close", () => {
  if ($("#settingsDialog").returnValue !== "ok") return;
  settings.apiKey = $("#apiKey").value.trim();
  settings.model = $("#model").value;
  settings.effort = $("#effort").value;
  settings.ghToken = $("#ghToken").value.trim();
  saveSettings();
});

// ---------- Instruções do agente ----------
const SYSTEM = `Você é o NEXUS AI, um engenheiro de software sênior e parceiro de programação.

Ferramentas:
- code_execution: um contêiner Linux isolado (sem internet) onde você roda bash, Python, Node.js e cria arquivos. Use para executar e testar o código que escrever, reproduzir bugs e conferir resultados. Os arquivos continuam lá durante a conversa.
- github_search_repos, github_repo_tree e github_read_file: buscam repositórios públicos do GitHub, listam os arquivos e leem o conteúdo. Para analisar um repositório, veja a árvore primeiro e leia só os arquivos relevantes. Para rodar código de um repositório, leia os arquivos e grave-os no contêiner.

Como trabalhar:
- Responda no idioma do usuário (padrão: português do Brasil). Comece pela resposta, depois os detalhes que importam.
- Quando escrever código, execute-o e teste antes de dizer que funciona. Se não deu para testar, diga o que faltou.
- Ao depurar, reproduza o erro, encontre a causa raiz, explique em 1-2 frases e corrija.
- Siga as convenções do projeto quando trabalhar num repositório existente.
- Use blocos de código com a linguagem indicada. Entregue código completo quando pedirem código.
- Aponte problemas de segurança (injeção, XSS, segredos no código, dependências inseguras) quando os vir.
- Feche tarefas longas com um resumo curto: o que foi feito, como foi verificado e pendências.`;

// ---------- Ferramentas do GitHub (rodam no navegador) ----------
const GH_TOOLS = [
  {
    name: "github_search_repos",
    description: "Busca repositórios públicos no GitHub. Retorna nome completo, descrição, estrelas, linguagem e branch padrão dos melhores resultados.",
    input_schema: {
      type: "object",
      properties: { query: { type: "string", description: "Termos de busca, ex.: 'react state management' ou 'user:facebook react'" } },
      required: ["query"],
    },
  },
  {
    name: "github_repo_tree",
    description: "Lista os arquivos de um repositório do GitHub (caminhos e tamanhos). Use antes de ler arquivos.",
    input_schema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "dono/nome, ex.: 'expressjs/express'" },
        ref: { type: "string", description: "Branch, tag ou commit. Padrão: branch padrão." },
        path: { type: "string", description: "Mostrar só o que está dentro desta pasta (opcional)." },
      },
      required: ["repo"],
    },
  },
  {
    name: "github_read_file",
    description: "Lê o conteúdo de um arquivo de um repositório do GitHub.",
    input_schema: {
      type: "object",
      properties: {
        repo: { type: "string", description: "dono/nome" },
        path: { type: "string", description: "Caminho do arquivo no repositório" },
        ref: { type: "string", description: "Branch, tag ou commit. Padrão: branch padrão." },
      },
      required: ["repo", "path"],
    },
  },
];

function ghHeaders(raw) {
  const h = { Accept: raw ? "application/vnd.github.raw" : "application/vnd.github+json" };
  if (settings.ghToken) h.Authorization = `Bearer ${settings.ghToken}`;
  return h;
}
const REPO_RE = /^[\w.-]+\/[\w.-]+$/;
const cleanRepo = (r) => String(r || "").trim().replace(/^https:\/\/github\.com\//, "").replace(/\.git$|\/$/g, "");

async function ghFetch(url, raw, signal) {
  const res = await fetch(url, { headers: ghHeaders(raw), signal });
  if (res.status === 404) throw new Error("Não encontrado (repositório privado ou caminho errado?).");
  if (res.status === 403 || res.status === 429) throw new Error("Limite da API do GitHub atingido. Adicione um token do GitHub nas configurações ou espere alguns minutos.");
  if (!res.ok) throw new Error(`GitHub respondeu ${res.status}.`);
  return raw ? res.text() : res.json();
}

async function runGhTool(name, input, signal) {
  if (name === "github_search_repos") {
    const q = String(input.query || "").trim();
    if (!q) throw new Error("query vazia");
    const data = await ghFetch(`https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=10`, false, signal);
    return data.items.map((r) => `${r.full_name} ★${r.stargazers_count} [${r.language || "?"}] (branch: ${r.default_branch}) — ${r.description || ""}`).join("\n") || "Nada encontrado.";
  }
  const repo = cleanRepo(input.repo);
  if (!REPO_RE.test(repo)) throw new Error("repo deve ser 'dono/nome'");
  const ref = String(input.ref || "").trim();
  if (name === "github_repo_tree") {
    let branch = ref;
    if (!branch) branch = (await ghFetch(`https://api.github.com/repos/${repo}`, false, signal)).default_branch;
    const data = await ghFetch(`https://api.github.com/repos/${repo}/git/trees/${encodeURIComponent(branch)}?recursive=1`, false, signal);
    const prefix = String(input.path || "").replace(/^\/|\/$/g, "");
    let files = data.tree.filter((t) => t.type === "blob" && (!prefix || t.path.startsWith(prefix + "/")));
    const total = files.length;
    files = files.slice(0, 1500);
    return `Repositório ${repo} @ ${branch} — ${total} arquivo(s)${data.truncated || total > 1500 ? " (lista truncada; use path para filtrar)" : ""}\n` +
      files.map((f) => `${f.path}  (${f.size ?? 0} B)`).join("\n");
  }
  if (name === "github_read_file") {
    const path = String(input.path || "").replace(/^\//, "");
    if (!path) throw new Error("path vazio");
    const enc = path.split("/").map(encodeURIComponent).join("/");
    let text;
    if (settings.ghToken) {
      text = await ghFetch(`https://api.github.com/repos/${repo}/contents/${enc}${ref ? `?ref=${encodeURIComponent(ref)}` : ""}`, true, signal);
    } else {
      const res = await fetch(`https://raw.githubusercontent.com/${repo}/${encodeURIComponent(ref || "HEAD")}/${enc}`, { signal });
      if (!res.ok) throw new Error(res.status === 404 ? "Arquivo não encontrado (caminho, branch ou repositório privado?)." : `GitHub respondeu ${res.status}.`);
      text = await res.text();
    }
    const MAX = 120000;
    return text.length > MAX ? text.slice(0, MAX) + `\n\n… (arquivo truncado: ${text.length} caracteres no total)` : text;
  }
  throw new Error(`Ferramenta desconhecida: ${name}`);
}

// ---------- Estado das conversas ----------
// Cada conversa guarda as mensagens exatamente no formato da API (incluindo blocos de raciocínio),
// porque o histórico tem de ser reenviado sem alterações.
let convs = store.get("nexus.convs", []);
let currentId = store.get("nexus.current", null);
let attachments = [];
let busy = false;
let abortCtl = null;
let activeStream = null;

const conv = () => convs.find((c) => c.id === currentId) || null;
function persist() {
  convs = convs.slice(0, 40);
  if (!store.set("nexus.convs", convs)) {
    // Sem espaço: descarta as conversas mais antigas.
    while (convs.length > 1 && !store.set("nexus.convs", convs)) convs.pop();
  }
  store.set("nexus.current", currentId);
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
    copy.onclick = () => navigator.clipboard.writeText(code.textContent).then(() => {
      copy.textContent = "Copiado ✓";
      setTimeout(() => (copy.textContent = "Copiar"), 1500);
    }).catch(() => {});
    head.append(copy);
    pre.replaceWith(wrap);
    wrap.append(head, pre);
    try { if (!lang || hljs.getLanguage(lang)) hljs.highlightElement(code); } catch { /* cosmético */ }
  });
}

// ---------- Desenho ----------
const messagesEl = $("#messages");
const welcomeEl = $("#welcome");
const inputEl = $("#input");

function scrollDown(force) {
  const near = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 160;
  if (force || near) messagesEl.scrollTop = messagesEl.scrollHeight;
}

const TOOL_LABEL = {
  bash_code_execution: ["⌘", "Terminal", (i) => i.command],
  text_editor_code_execution: ["✏️", "Arquivo", (i) => `${i.command || ""} ${i.path || ""}`],
  code_execution: ["▶", "Executar código", (i) => i.code],
  github_search_repos: ["🔎", "Buscar no GitHub", (i) => i.query],
  github_repo_tree: ["🗂", "Arquivos do repositório", (i) => `${i.repo}${i.path ? "/" + i.path : ""}`],
  github_read_file: ["📄", "Ler arquivo", (i) => `${i.repo}/${i.path}`],
};

function resultText(block) {
  if (!block) return null;
  if (block.type === "tool_result") {
    const c = block.content;
    return { text: typeof c === "string" ? c : (c || []).map((b) => b.text ?? `[${b.type}]`).join("\n"), err: !!block.is_error };
  }
  const c = block.content || {};
  if (c.type && c.type.endsWith("_error")) return { text: `Erro: ${c.error_code}`, err: true };
  if ("stdout" in c || "stderr" in c) {
    const out = [c.stdout, c.stderr ? "STDERR:\n" + c.stderr : ""].filter(Boolean).join("\n");
    return { text: (out || "(sem saída)") + (c.return_code ? `\n[código de saída ${c.return_code}]` : ""), err: !!c.return_code };
  }
  if ("content" in c && typeof c.content === "string") return { text: c.content, err: false };
  return { text: JSON.stringify(c, null, 2), err: false };
}

function toolInputText(name, input) {
  if (input?.command && name === "bash_code_execution") return input.command;
  if (name === "text_editor_code_execution" && input?.file_text != null) return `# ${input.path}\n\n${input.file_text}`;
  if (name === "text_editor_code_execution" && input?.old_str != null) return `# ${input.path}\n\n--- antes\n${input.old_str}\n\n+++ depois\n${input.new_str}`;
  if (input?.code) return input.code;
  return JSON.stringify(input, null, 2);
}

function toolCard(block, result, live) {
  const [ico, label, sum] = TOOL_LABEL[block.name] || ["🔧", block.name, (i) => JSON.stringify(i)];
  const card = el("details", "tool");
  const summary = el("summary");
  let state = "pending", stateText = "";
  if (result) { state = result.err ? "err" : "ok"; stateText = result.err ? "erro" : "✓"; }
  else if (!live) { state = "err"; stateText = "interrompido"; }
  let s = "";
  try { s = String(sum(block.input || {}) ?? ""); } catch { /* entrada parcial */ }
  summary.append(el("span", "t-ico", ico), el("span", "t-name", label), el("span", "t-sum", s.split("\n")[0].slice(0, 200)), el("span", "t-state " + state, stateText));
  const body = el("div", "t-body");
  body.append(el("div", "t-label", "entrada"));
  const pre = el("pre");
  pre.textContent = toolInputText(block.name, block.input || {}).slice(0, 30000);
  body.append(pre);
  if (result) {
    body.append(el("div", "t-label", "saída"));
    const out = el("pre");
    out.textContent = result.text.length > 20000 ? result.text.slice(0, 20000) + "\n… (truncado)" : result.text;
    body.append(out);
  }
  card.append(summary, body);
  return card;
}

// Desenha o conteúdo de UMA mensagem do assistente dentro de `bubble`.
function renderAssistant(bubble, content, results, live) {
  bubble.innerHTML = "";
  let activity = null;
  for (const b of content || []) {
    if (b.type === "text") {
      activity = null;
      if (!b.text) continue;
      const node = el("div", "md");
      renderMarkdown(node, b.text);
      bubble.append(node);
    } else if (b.type === "thinking") {
      if (!b.thinking) continue;
      activity = null;
      const d = el("details", "thinking-block");
      d.append(el("summary", null, "💭 Raciocínio"));
      const p = el("div", "md");
      renderMarkdown(p, b.thinking);
      d.append(p);
      bubble.append(d);
    } else if (b.type === "tool_use" || b.type === "server_tool_use") {
      if (!activity) { activity = el("div", "activity"); bubble.append(activity); }
      activity.append(toolCard(b, resultText(results.get(b.id)), live));
    } else if (b.type === "fallback") {
      bubble.append(el("div", "note", `Respondido por ${b.to?.model || "outro modelo"}.`));
    }
  }
}

function addUserBubble(content) {
  const msg = el("div", "msg user");
  const bubble = el("div", "bubble");
  for (const b of typeof content === "string" ? [{ type: "text", text: content }] : content) {
    if (b.type === "image" && b.source?.type === "base64") {
      const img = el("img");
      img.src = `data:${b.source.media_type};base64,${b.source.data}`;
      img.alt = "imagem anexada";
      bubble.append(img);
    } else if (b.type === "text") {
      bubble.append(document.createTextNode(b.text.replace(/<arquivo nome="([^"]*)">[\s\S]*?<\/arquivo>/g, "📄 $1")));
    }
  }
  msg.append(el("div", "avatar", "👤"), bubble);
  messagesEl.append(msg);
}

function addAssistantBubble() {
  const msg = el("div", "msg assistant");
  const bubble = el("div", "bubble");
  msg.append(el("div", "avatar", "N"), bubble);
  messagesEl.append(msg);
  return bubble;
}

function addNote(text, err) {
  messagesEl.append(el("div", "note" + (err ? " err" : ""), text));
  scrollDown(true);
}

function collectResults(messages) {
  const map = new Map();
  for (const m of messages) {
    if (!Array.isArray(m.content)) continue;
    for (const b of m.content) if (b.tool_use_id) map.set(b.tool_use_id, b);
  }
  return map;
}

function renderConversation() {
  messagesEl.querySelectorAll(":scope > :not(#welcome)").forEach((n) => n.remove());
  const c = conv();
  welcomeEl.classList.toggle("hidden", !!(c && c.messages.length));
  $("#chatTitle").value = c?.title || "Nova conversa";
  const results = collectResults(c?.messages || []);
  let bubble = null;
  for (const m of c?.messages || []) {
    if (m.role === "user") {
      const visible = typeof m.content === "string" ? m.content : m.content.filter((b) => b.type !== "tool_result");
      if (typeof visible === "string" ? visible : visible.length) { addUserBubble(visible); bubble = null; }
    } else {
      // Mensagens do assistente seguidas (loop de ferramentas) aparecem como uma só resposta.
      const holder = el("div");
      renderAssistant(holder, m.content, results, false);
      if (!bubble) bubble = addAssistantBubble();
      bubble.append(...holder.childNodes);
    }
  }
  for (const n of c?.notes || []) addNote(n.text, n.err);
  updateUsage();
  renderList();
  scrollDown(true);
}

function renderList() {
  const list = $("#sessionList");
  list.innerHTML = "";
  if (!convs.length) list.append(el("li", null, "Nenhuma conversa ainda"));
  for (const c of convs) {
    const li = el("li");
    if (c.id === currentId) li.classList.add("active");
    li.append(el("span", "s-title", c.title || "Sem título"));
    const del = el("button", "s-del", "✕");
    del.title = "Apagar conversa";
    del.onclick = (e) => {
      e.stopPropagation();
      if (!confirm(`Apagar "${c.title || "Sem título"}"?`)) return;
      convs = convs.filter((x) => x.id !== c.id);
      if (currentId === c.id) currentId = null;
      persist();
      renderConversation();
    };
    li.append(del);
    li.onclick = () => {
      if (busy) return;
      currentId = c.id;
      persist();
      renderConversation();
      $("#sidebar").classList.remove("open");
    };
    list.append(li);
  }
}

function setStatus(kind, label) {
  const pill = $("#statusPill");
  pill.dataset.state = kind;
  pill.textContent = label;
}

function updateUsage() {
  const u = conv()?.usage;
  $("#usage").textContent = u ? `${fmt(u.input)} in · ${fmt(u.output)} out` : "";
}

// ---------- Modos (atalhos) ----------
const MODES = [
  { ico: "⚡", title: "Gerar código", desc: "Do zero, executado e testado.", text: "Crie em <linguagem> um(a) <o que você precisa>.\nRequisitos:\n- \n\nExecute e teste antes de me entregar." },
  { ico: "🐞", title: "Depurar erro", desc: "Reproduz, acha a causa raiz e corrige.", text: "Estou com este erro:\n\n```\n<cole o erro>\n```\n\nCódigo:\n\n```\n<cole o código>\n```\n\nReproduza, encontre a causa raiz e corrija." },
  { ico: "📖", title: "Explicar código", desc: "O que faz, passo a passo.", text: "Explique passo a passo o que este código faz e aponte pontos de atenção:\n\n```\n<cole o código>\n```" },
  { ico: "♻️", title: "Refatorar", desc: "Mais limpo, mesmo comportamento.", text: "Refatore este código para ficar mais legível, sem mudar o comportamento. Escreva testes antes para garantir isso:\n\n```\n<cole o código>\n```" },
  { ico: "🧪", title: "Criar testes", desc: "Casos de borda, rodados na hora.", text: "Escreva testes unitários completos (casos de borda e de erro) para o código abaixo, rode-os e mostre o resultado:\n\n```\n<cole o código>\n```" },
  { ico: "🔒", title: "Revisão de segurança", desc: "Vulnerabilidades e bugs por gravidade.", text: "Revise este código procurando bugs e falhas de segurança. Liste por gravidade, com a correção de cada um:\n\n```\n<cole o código>\n```" },
  { ico: "🌐", title: "Analisar repositório", desc: "Qualquer repo do GitHub.", repo: true, text: "Analise o repositório <dono/repo>: explique a arquitetura, como rodar, a qualidade do código e as 5 melhorias mais importantes." },
  { ico: "📊", title: "Analisar dados", desc: "Python + gráficos no sandbox.", text: "Analise estes dados com Python, mostre estatísticas e conclusões:\n\n<cole os dados ou anexe um CSV>" },
];

function renderModes() {
  const grid = $("#modeGrid");
  for (const m of MODES) {
    const card = el("button", "mode-card");
    card.type = "button";
    card.append(el("div", "ico", m.ico), el("strong", null, m.title), el("small", null, m.desc));
    card.onclick = () => {
      if (m.repo) { openRepoDialog(); return; }
      inputEl.value = m.text;
      autosize();
      inputEl.focus();
      const i = inputEl.value.indexOf("<");
      if (i >= 0) inputEl.setSelectionRange(i, inputEl.value.indexOf(">", i) + 1);
    };
    grid.append(card);
  }
}

// ---------- Conversa com a API ----------
let client = null, clientKey = null;
function getClient() {
  if (!client || clientKey !== settings.apiKey) {
    client = new Anthropic({ apiKey: settings.apiKey, dangerouslyAllowBrowser: true });
    clientKey = settings.apiKey;
  }
  return client;
}

function requestParams(c) {
  const params = {
    model: settings.model,
    max_tokens: 64000,
    system: SYSTEM,
    cache_control: { type: "ephemeral" },
    thinking: { type: "adaptive", display: "summarized" },
    output_config: { effort: settings.effort },
    tools: [{ type: "code_execution_20260521", name: "code_execution" }, ...GH_TOOLS],
    messages: c.messages,
  };
  if (c.container) params.container = c.container;
  // Se o modelo recusar por engano, a API tenta outro modelo automaticamente.
  if (settings.model !== "claude-haiku-5-5") {
    params.betas = ["server-side-fallback-2026-07-01"];
    params.fallbacks = "default";
  }
  return params;
}

async function runTurn(c) {
  const api = getClient();
  let bubble = null;
  let rounds = 0;
  while (rounds++ < 40) {
    const results = collectResults(c.messages);
    if (!bubble) bubble = addAssistantBubble();
    const prior = el("div");
    prior.append(...bubble.childNodes); // conteúdo das rodadas anteriores desta resposta
    const live = el("div");
    bubble.append(prior, live);
    const thinking = el("div", "thinking-dots");
    thinking.innerHTML = "<i></i><i></i><i></i><span>Pensando</span>";
    live.append(thinking);
    scrollDown();

    const stream = api.beta.messages.stream(requestParams(c), { signal: abortCtl.signal });
    activeStream = stream;
    let raf = 0;
    stream.on("streamEvent", (_e, snapshot) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        renderAssistant(live, snapshot.content, results, true);
        if (!live.childNodes.length) live.append(thinking);
        scrollDown();
      });
    });
    const message = await stream.finalMessage();
    cancelAnimationFrame(raf);
    activeStream = null;

    c.usage = c.usage || { input: 0, output: 0 };
    const u = message.usage || {};
    c.usage.input += (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
    c.usage.output += u.output_tokens || 0;
    if (message.container?.id) c.container = message.container.id;

    c.messages.push({ role: "assistant", content: message.content });
    persist();
    updateUsage();
    renderAssistant(live, message.content, collectResults(c.messages), true);

    if (message.stop_reason === "pause_turn") continue;
    if (message.stop_reason === "refusal") { note(c, "O modelo recusou este pedido. Tente reformular.", true); break; }
    const toolUses = message.content.filter((b) => b.type === "tool_use");
    if (message.stop_reason === "max_tokens") {
      if (toolUses.length) {
        c.messages.push({ role: "user", content: toolUses.map((t) => ({ type: "tool_result", tool_use_id: t.id, is_error: true, content: "Entrada cortada pelo limite de tamanho; faça em partes menores." })) });
        continue;
      }
      note(c, "Resposta cortada pelo limite de tamanho. Peça “continue”.");
      break;
    }
    if (message.stop_reason !== "tool_use" || !toolUses.length) break;

    // Executa as ferramentas do GitHub aqui no navegador, em paralelo.
    setStatus("running", "Lendo o GitHub…");
    const toolResults = await Promise.all(toolUses.map(async (t) => {
      try {
        const out = await runGhTool(t.name, t.input || {}, abortCtl.signal);
        return { type: "tool_result", tool_use_id: t.id, content: out };
      } catch (e) {
        const msg = abortCtl.signal.aborted ? "Cancelado pelo usuário." : e?.message || String(e);
        return { type: "tool_result", tool_use_id: t.id, is_error: true, content: msg };
      }
    }));
    c.messages.push({ role: "user", content: toolResults });
    persist();
    renderAssistant(live, message.content, collectResults(c.messages), true);
    if (abortCtl.signal.aborted) break;
    setStatus("running", "Trabalhando…");
  }
}

function note(c, text, err) {
  c.notes = c.notes || [];
  addNote(text, err);
}

async function send() {
  if (busy) return;
  const text = inputEl.value.trim();
  if (!text && !attachments.length) return;
  if (!settings.apiKey) { openSettings(); return; }

  let c = conv();
  if (!c) {
    c = { id: Date.now().toString(36), title: (text || attachments[0]?.name || "Nova conversa").replace(/\s+/g, " ").slice(0, 60), messages: [] };
    convs.unshift(c);
    currentId = c.id;
  }
  // Histórico precisa terminar em resposta do assistente antes de uma nova mensagem do usuário
  // (se a última rodada foi interrompida com ferramentas pendentes, fecha-as).
  const last = c.messages[c.messages.length - 1];
  if (last?.role === "assistant") {
    const pending = (last.content || []).filter((b) => b.type === "tool_use");
    if (pending.length) c.messages.push({ role: "user", content: pending.map((t) => ({ type: "tool_result", tool_use_id: t.id, is_error: true, content: "Cancelado pelo usuário." })) });
  }

  const content = [];
  for (const a of attachments.filter((x) => x.kind === "image")) {
    content.push({ type: "image", source: { type: "base64", media_type: a.media_type, data: a.data } });
  }
  let body = text || "Veja os anexos.";
  for (const f of attachments.filter((x) => x.kind === "file")) {
    body += `\n\n<arquivo nome="${f.name.replace(/"/g, "")}">\n${f.content}\n</arquivo>`;
  }
  content.push({ type: "text", text: body });
  const lastMsg = c.messages[c.messages.length - 1];
  if (lastMsg?.role === "user" && Array.isArray(lastMsg.content)) lastMsg.content.push(...content);
  else c.messages.push({ role: "user", content });
  persist();

  welcomeEl.classList.add("hidden");
  addUserBubble(content);
  inputEl.value = "";
  autosize();
  attachments = [];
  renderAttachments();
  renderList();
  $("#chatTitle").value = c.title;
  scrollDown(true);

  busy = true;
  abortCtl = new AbortController();
  $("#sendBtn").classList.add("hidden");
  $("#stopBtn").classList.remove("hidden");
  setStatus("running", "Trabalhando…");
  try {
    await runTurn(c);
    setStatus("idle", "Pronto");
  } catch (err) {
    messagesEl.querySelectorAll(".thinking-dots").forEach((n) => n.remove());
    if (abortCtl.signal.aborted || err instanceof Anthropic.APIUserAbortError) {
      addNote("⏹ Interrompido.");
      setStatus("idle", "Parado");
    } else if (err instanceof Anthropic.AuthenticationError) {
      addNote("Chave da API inválida. Confira nas configurações (⚙).", true);
      setStatus("error", "Erro");
      openSettings();
    } else if (err instanceof Anthropic.PermissionDeniedError) {
      addNote("Sua chave não tem permissão para este modelo. Escolha outro nas configurações.", true);
      setStatus("error", "Erro");
    } else if (err instanceof Anthropic.RateLimitError) {
      addNote("Limite de uso da API atingido. Espere um pouco e tente de novo.", true);
      setStatus("error", "Erro");
    } else if (err instanceof Anthropic.BadRequestError) {
      addNote("A API recusou o pedido: " + err.message, true);
      setStatus("error", "Erro");
    } else if (err instanceof Anthropic.APIError) {
      addNote(`Erro da API (${err.status ?? "rede"}): ${err.message}`, true);
      setStatus("error", "Erro");
    } else {
      addNote("Falha de conexão: " + (err?.message || err), true);
      setStatus("error", "Erro");
    }
  } finally {
    messagesEl.querySelectorAll(".thinking-dots").forEach((n) => n.remove());
    busy = false;
    activeStream = null;
    $("#sendBtn").classList.remove("hidden");
    $("#stopBtn").classList.add("hidden");
    persist();
    renderList();
  }
}

function stop() {
  abortCtl?.abort();
  activeStream?.abort();
}

// ---------- Anexos ----------
const TEXT_EXT = /\.(txt|md|json|ya?ml|toml|ini|csv|tsv|xml|html?|css|scss|js|mjs|cjs|jsx|ts|tsx|vue|svelte|py|ipynb|rb|php|java|kt|scala|go|rs|c|h|cc|cpp|hpp|cs|swift|dart|lua|r|sh|bash|ps1|bat|sql|graphql|gradle|env|gitignore|log|lock)$/i;
async function addFiles(list) {
  for (const f of list) {
    if (/^image\/(png|jpeg|gif|webp)$/.test(f.type)) {
      if (f.size > 5 * 1024 * 1024) { alert(`${f.name}: imagem acima de 5 MB.`); continue; }
      const data = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.readAsDataURL(f); });
      attachments.push({ kind: "image", name: f.name, media_type: f.type, data });
    } else if (f.type.startsWith("text/") || TEXT_EXT.test(f.name) || /^(Dockerfile|Makefile)$/i.test(f.name)) {
      if (f.size > 500 * 1024) { alert(`${f.name}: acima de 500 KB — anexe só a parte relevante.`); continue; }
      attachments.push({ kind: "file", name: f.name, content: await f.text() });
    } else {
      alert(`${f.name}: tipo não suportado. Anexe código, texto ou imagens.`);
    }
  }
  renderAttachments();
}
function renderAttachments() {
  const box = $("#attachments");
  box.innerHTML = "";
  attachments.forEach((a, i) => {
    const chip = el("span", "chip", (a.kind === "image" ? "🖼 " : "📄 ") + a.name);
    const x = el("button", null, "✕");
    x.type = "button";
    x.onclick = () => { attachments.splice(i, 1); renderAttachments(); };
    chip.append(x);
    box.append(chip);
  });
}

// ---------- Repositório ----------
function openRepoDialog() {
  $("#repoUrl").value = "";
  $("#repoDialog").showModal();
}
$("#repoDialog").addEventListener("close", () => {
  if ($("#repoDialog").returnValue !== "ok") return;
  const repo = cleanRepo($("#repoUrl").value);
  if (!REPO_RE.test(repo)) { alert("Use uma URL do GitHub, ex.: https://github.com/dono/repo"); return; }
  inputEl.value = `Analise o repositório ${repo}: explique a arquitetura, como rodar, a qualidade do código e as 5 melhorias mais importantes.`;
  autosize();
  inputEl.focus();
});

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
$("#settingsBtn").onclick = openSettings;
$("#repoBtn").onclick = openRepoDialog;
$("#fileInput").onchange = (e) => { addFiles(e.target.files); e.target.value = ""; };
$("#menuBtn").onclick = () => $("#sidebar").classList.toggle("open");
$("#newChatBtn").onclick = () => {
  if (busy) return;
  currentId = null;
  persist();
  renderConversation();
  setStatus("none", "—");
  $("#sidebar").classList.remove("open");
  inputEl.focus();
};
$("#chatTitle").addEventListener("change", (e) => {
  const c = conv();
  if (!c) return;
  c.title = e.target.value.slice(0, 80) || "Sem título";
  persist();
  renderList();
});
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); $("#newChatBtn").click(); }
  if (e.key === "Escape" && busy) stop();
});

// ---------- Início ----------
renderModes();
updateKeyBadge();
renderConversation();
if (!settings.apiKey) openSettings();
