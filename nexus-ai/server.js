// NEXUS AI — servidor: serve a interface e faz a ponte com as sessões do agente.
// A chave da API fica só aqui, nunca vai para o navegador.
import Anthropic from "@anthropic-ai/sdk";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(here, ".env")); } catch { /* .env é opcional */ }

const CONFIG_PATH = path.join(here, "nexus.config.json");
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || "127.0.0.1";
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || ""; // opcional: repositórios privados
const BUDGET_USD = process.env.NEXUS_SESSION_BUDGET_USD || ""; // opcional: teto de gasto por sessão
const ACCESS_TOKEN = process.env.NEXUS_ACCESS_TOKEN || ""; // opcional: protege a interface se exposta na rede

function loadConfig() {
  if (!fs.existsSync(CONFIG_PATH)) return null;
  return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
}

const client = new Anthropic();
const app = express();
app.use(express.json({ limit: "25mb" }));

// Autenticação simples opcional (Bearer ou ?token=) para quando o servidor não estiver só em localhost.
app.use("/api", (req, res, next) => {
  if (!ACCESS_TOKEN) return next();
  const given = req.get("authorization")?.replace(/^Bearer\s+/i, "") || req.query.token;
  if (given === ACCESS_TOKEN) return next();
  res.status(401).json({ error: "Token de acesso inválido." });
});

app.use(express.static(path.join(here, "public")));
// Bibliotecas do front servidas localmente (sem depender de CDN).
const VENDOR = {
  "marked.umd.js": "node_modules/marked/lib/marked.umd.js",
  "purify.min.js": "node_modules/dompurify/dist/purify.min.js",
  "highlight.min.js": "node_modules/@highlightjs/cdn-assets/highlight.min.js",
  "github-dark.min.css": "node_modules/@highlightjs/cdn-assets/styles/github-dark.min.css",
};
app.get("/vendor/:file", (req, res) => {
  const rel = VENDOR[req.params.file];
  if (!rel) return res.status(404).end();
  res.sendFile(path.join(here, rel), { maxAge: "7d" });
});

const wrap = (fn) => (req, res) =>
  fn(req, res).catch((err) => {
    let status = 500;
    let message = err?.message || String(err);
    if (err instanceof Anthropic.AuthenticationError) {
      status = 401;
      message = "ANTHROPIC_API_KEY inválida ou ausente no servidor.";
    } else if (err instanceof Anthropic.NotFoundError) {
      status = 404;
      message = "Sessão ou recurso não encontrado.";
    } else if (err instanceof Anthropic.RateLimitError) {
      status = 429;
      message = "Limite de requisições atingido. Tente de novo em instantes.";
    } else if (err instanceof Anthropic.APIError) {
      status = err.status || 502;
    }
    console.error(`[${req.method} ${req.path}]`, message);
    if (!res.headersSent) res.status(status).json({ error: message });
  });

const GITHUB_URL = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+?(\.git)?\/?$/;

// ---------- Status ----------
app.get("/api/health", (req, res) => {
  const cfg = loadConfig();
  res.json({
    configured: Boolean(cfg?.agent_id && cfg?.environment_id),
    model: cfg?.model || null,
    privateRepos: Boolean(GITHUB_TOKEN),
    budget: BUDGET_USD || null,
  });
});

// ---------- Sessões ----------
app.get("/api/sessions", wrap(async (req, res) => {
  const cfg = loadConfig();
  if (!cfg) return res.json({ data: [] });
  const page = await client.beta.sessions.list({ agent_id: cfg.agent_id, order: "desc", limit: 40 });
  res.json({
    data: page.data.map((s) => ({
      id: s.id, title: s.title, status: s.status, created_at: s.created_at, updated_at: s.updated_at,
    })),
  });
}));

app.post("/api/sessions", wrap(async (req, res) => {
  const cfg = loadConfig();
  if (!cfg) return res.status(503).json({ error: "NEXUS AI não configurado. Rode `npm run setup`." });

  const { title, repos = [] } = req.body || {};
  const resources = [];
  for (const r of repos.slice(0, 5)) {
    const url = String(r.url || "").trim();
    if (!GITHUB_URL.test(url)) return res.status(400).json({ error: `URL de repositório inválida: ${url}` });
    const resource = { type: "github_repository", url: url.replace(/\.git\/?$|\/$/, "") };
    if (r.branch) resource.checkout = { type: "branch", name: String(r.branch) };
    if (GITHUB_TOKEN) resource.authorization_token = GITHUB_TOKEN;
    resources.push(resource);
  }

  const params = {
    agent: cfg.agent_id, // sempre a versão mais recente do agente
    environment_id: cfg.environment_id,
    title: (title || "Nova conversa").slice(0, 120),
    resources,
  };
  if (BUDGET_USD) params.budget = { type: "limit", max_list_cost: { amount: BUDGET_USD, currency: "USD" } };

  const session = await client.beta.sessions.create(params);
  res.json({ id: session.id, title: session.title, status: session.status });
}));

app.get("/api/sessions/:id", wrap(async (req, res) => {
  const s = await client.beta.sessions.retrieve(req.params.id);
  res.json({
    id: s.id, title: s.title, status: s.status, usage: s.usage, stats: s.stats,
    resources: (s.resources || []).map((r) => ({ type: r.type, url: r.url, mount_path: r.mount_path })),
  });
}));

app.patch("/api/sessions/:id", wrap(async (req, res) => {
  const title = String(req.body?.title || "").slice(0, 120);
  if (!title) return res.status(400).json({ error: "Título vazio." });
  const s = await client.beta.sessions.update(req.params.id, { title });
  res.json({ id: s.id, title: s.title });
}));

app.delete("/api/sessions/:id", wrap(async (req, res) => {
  await client.beta.sessions.delete(req.params.id);
  res.json({ ok: true });
}));

// Histórico completo (para reabrir uma conversa e para reconciliar após reconexão).
app.get("/api/sessions/:id/events", wrap(async (req, res) => {
  const events = [];
  for await (const ev of client.beta.sessions.events.list(req.params.id, { order: "asc", limit: 100 })) {
    events.push(ev);
    if (events.length >= 5000) break;
  }
  res.json({ data: events });
}));

// Stream ao vivo (SSE). O navegador abre isto ANTES de enviar a mensagem.
app.get("/api/sessions/:id/stream", wrap(async (req, res) => {
  const stream = await client.beta.sessions.events.stream(req.params.id, {
    event_deltas: ["agent.message", "agent.thinking"],
  });

  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no",
  });
  res.write("event: ready\ndata: {}\n\n");

  const keepAlive = setInterval(() => res.write(": ping\n\n"), 15000);
  req.on("close", () => {
    clearInterval(keepAlive);
    stream.controller.abort();
  });

  try {
    for await (const event of stream) {
      res.write(`data: ${JSON.stringify(event)}\n\n`);
    }
  } catch (err) {
    if (!stream.controller.signal.aborted) {
      res.write(`event: stream_error\ndata: ${JSON.stringify({ message: err?.message || "stream falhou" })}\n\n`);
    }
  } finally {
    clearInterval(keepAlive);
    res.end();
  }
}));

// Mensagem do usuário (texto + imagens + arquivos de texto anexados)
app.post("/api/sessions/:id/messages", wrap(async (req, res) => {
  const { text = "", images = [], files = [] } = req.body || {};
  const content = [];
  for (const img of images.slice(0, 10)) {
    if (!/^image\/(png|jpeg|gif|webp)$/.test(img.media_type) || typeof img.data !== "string") continue;
    content.push({ type: "image", source: { type: "base64", media_type: img.media_type, data: img.data } });
  }
  let body = String(text);
  for (const f of files.slice(0, 20)) {
    body += `\n\n<arquivo nome="${String(f.name).replace(/"/g, "")}">\n${String(f.content)}\n</arquivo>`;
  }
  if (!body.trim() && content.length === 0) return res.status(400).json({ error: "Mensagem vazia." });
  content.push({ type: "text", text: body.trim() || "(veja a imagem anexada)" });

  await client.beta.sessions.events.send(req.params.id, { events: [{ type: "user.message", content }] });
  res.json({ ok: true });
}));

app.post("/api/sessions/:id/interrupt", wrap(async (req, res) => {
  await client.beta.sessions.events.send(req.params.id, { events: [{ type: "user.interrupt" }] });
  res.json({ ok: true });
}));

// Aprovação de ferramentas que o servidor deixou para o usuário decidir.
app.post("/api/sessions/:id/confirm", wrap(async (req, res) => {
  const { tool_use_id, result, deny_message } = req.body || {};
  if (!tool_use_id || !["allow", "deny"].includes(result)) return res.status(400).json({ error: "Parâmetros inválidos." });
  const event = { type: "user.tool_confirmation", tool_use_id, result };
  if (result === "deny" && deny_message) event.deny_message = String(deny_message);
  await client.beta.sessions.events.send(req.params.id, { events: [event] });
  res.json({ ok: true });
}));

// Arquivos que o agente salvou em /mnt/session/outputs/
app.get("/api/sessions/:id/files", wrap(async (req, res) => {
  const page = await client.beta.files.list({ scope_id: req.params.id, betas: ["managed-agents-2026-04-01"] });
  res.json({ data: page.data.map((f) => ({ id: f.id, filename: f.filename, size: f.size_bytes })) });
}));

app.get("/api/files/:fileId", wrap(async (req, res) => {
  const meta = await client.beta.files.retrieveMetadata(req.params.fileId);
  const resp = await client.beta.files.download(req.params.fileId);
  const buf = Buffer.from(await resp.arrayBuffer());
  res.setHeader("Content-Type", meta.mime_type || "application/octet-stream");
  res.setHeader("Content-Disposition", `attachment; filename="${encodeURIComponent(meta.filename)}"`);
  res.send(buf);
}));

app.listen(PORT, HOST, () => {
  const cfg = loadConfig();
  console.log(`\n  ⬡ NEXUS AI rodando em http://${HOST === "0.0.0.0" ? "localhost" : HOST}:${PORT}`);
  if (!cfg) console.log("  ⚠ Ainda não configurado: rode `npm run setup` primeiro.");
  if (HOST !== "127.0.0.1" && HOST !== "localhost" && !ACCESS_TOKEN) {
    console.log("  ⚠ Servidor exposto na rede sem NEXUS_ACCESS_TOKEN — qualquer um poderá usar sua chave.");
  }
  console.log("");
});
