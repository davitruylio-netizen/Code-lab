// NEXUS AI — setup único: cria (ou atualiza) o ambiente e o agente na Claude Platform
// e grava os IDs em nexus.config.json. Rode de novo sempre que mudar o prompt ou as ferramentas.
//
//   npm run setup
//
import Anthropic from "@anthropic-ai/sdk";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
try { process.loadEnvFile(path.join(here, ".env")); } catch { /* .env é opcional */ }

const CONFIG_PATH = path.join(here, "nexus.config.json");
const MODEL = process.env.NEXUS_MODEL || "claude-opus-5-5";
const EFFORT = process.env.NEXUS_EFFORT || "high";
const NETWORK = process.env.NEXUS_NETWORK || "limited"; // "limited" (recomendado) ou "unrestricted"

// Hosts liberados com rede "limited": GitHub (clonar qualquer repo público) + documentação técnica
// para web_search / web_fetch. Registros de pacotes (npm, PyPI...) já são liberados por allow_package_managers.
const ALLOWED_HOSTS = [
  "github.com", "api.github.com", "raw.githubusercontent.com", "codeload.github.com",
  "objects.githubusercontent.com", "gist.github.com", "gist.githubusercontent.com",
  "developer.mozilla.org", "docs.python.org", "nodejs.org", "www.typescriptlang.org",
  "react.dev", "nextjs.org", "vuejs.org", "angular.dev", "svelte.dev", "tailwindcss.com",
  "go.dev", "pkg.go.dev", "doc.rust-lang.org", "docs.rs", "crates.io",
  "learn.microsoft.com", "docs.oracle.com", "kotlinlang.org", "developer.android.com",
  "developer.apple.com", "docs.docker.com", "kubernetes.io", "www.postgresql.org",
  "dev.mysql.com", "www.mongodb.com", "redis.io", "fastapi.tiangolo.com",
  "docs.djangoproject.com", "flask.palletsprojects.com", "expressjs.com", "pypi.org",
  "www.npmjs.com", "stackoverflow.com", "en.wikipedia.org", "pt.wikipedia.org",
  "docs.github.com", "git-scm.com", "www.php.net", "ruby-doc.org", "cppreference.com",
  "en.cppreference.com", "docs.unity3d.com", "docs.godotengine.org", "platform.claude.com",
];

const client = new Anthropic();
const config = fs.existsSync(CONFIG_PATH) ? JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8")) : {};

const networking =
  NETWORK === "unrestricted"
    ? { type: "unrestricted" }
    : { type: "limited", allow_package_managers: true, allow_mcp_servers: true, allowed_hosts: ALLOWED_HOSTS };

const agentBody = {
  name: "NEXUS AI",
  description: "Assistente de programação: escreve, executa, depura e revisa código em qualquer repositório do GitHub.",
  model: { id: MODEL, effort: EFFORT },
  system: fs.readFileSync(path.join(here, "agent", "system-prompt.md"), "utf8"),
  tools: [
    {
      type: "agent_toolset_20260401",
      // "auto": o servidor avalia cada chamada; as que ficarem indeterminadas pausam e a
      // interface pede sua aprovação.
      default_config: { enabled: true, permission_policy: { type: "auto" } },
      configs: [
        { name: "web_search", enabled: true },
        { name: "web_fetch", enabled: true },
      ],
    },
  ],
};

async function main() {
  // 1. Ambiente (contêiner onde o código roda)
  if (config.environment_id) {
    await client.beta.environments.update(config.environment_id, { config: { type: "cloud", networking } });
    console.log(`✔ Ambiente atualizado: ${config.environment_id} (rede: ${NETWORK})`);
  } else {
    const env = await client.beta.environments.create({
      name: "nexus-ai-sandbox",
      config: { type: "cloud", networking },
    });
    config.environment_id = env.id;
    console.log(`✔ Ambiente criado: ${env.id} (rede: ${NETWORK})`);
  }

  // 2. Agente (versionado: atualizar cria uma nova versão, sessões antigas continuam na delas)
  if (config.agent_id) {
    const agent = await client.beta.agents.update(config.agent_id, agentBody);
    config.agent_version = agent.version;
    console.log(`✔ Agente atualizado: ${agent.id} (versão ${agent.version})`);
  } else {
    const agent = await client.beta.agents.create(agentBody);
    config.agent_id = agent.id;
    config.agent_version = agent.version;
    console.log(`✔ Agente criado: ${agent.id} (versão ${agent.version})`);
  }

  config.model = MODEL;
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + "\n");
  console.log(`\nConfiguração salva em ${path.relative(process.cwd(), CONFIG_PATH) || CONFIG_PATH}.`);
  console.log("Agora rode: npm start");
}

main().catch((err) => {
  if (err instanceof Anthropic.AuthenticationError) {
    console.error("✖ Chave inválida ou ausente. Defina ANTHROPIC_API_KEY no arquivo .env.");
  } else if (err instanceof Anthropic.APIError) {
    console.error(`✖ Erro da API (${err.status}): ${err.message}`);
  } else if (err instanceof Anthropic.AnthropicError) {
    console.error(`✖ ${err.message}\n  Crie o arquivo .env com ANTHROPIC_API_KEY=... (veja .env.example).`);
  } else {
    console.error(err);
  }
  process.exit(1);
});
