# ⬡ NEXUS AI

Assistente de programação que **escreve, executa, depura e revisa código de verdade**, com acesso a **qualquer repositório do GitHub**.

O NEXUS AI não só sugere código: ele roda tudo num contêiner Linux isolado (bash, arquivos, npm/pip/cargo/go…), confere o resultado e só então responde. Por baixo, é um agente da [Claude Platform](https://platform.claude.com) (Claude Managed Agents) usando o modelo `claude-opus-5-5`, com uma interface web própria.

## O que ele faz

| | |
|---|---|
| ⚡ **Gera código** | Escreve, executa e testa antes de entregar |
| 🐞 **Depura** | Reproduz o erro, acha a causa raiz e corrige |
| 🌐 **Trabalha em repositórios do GitHub** | Anexe qualquer repo público (ou privado, com token) e ele é clonado no sandbox |
| 🧪 **Cria testes** | Unitários, com casos de borda, rodados na hora |
| 🔒 **Revisa segurança** | Injeção, XSS, segredos expostos, dependências |
| 🚀 **Cria projetos inteiros** | Estrutura, README, testes e um `.zip` para baixar |
| 🔎 **Consulta documentação** | Pesquisa na web em sites oficiais (MDN, docs.python.org, etc.) |

Na interface:
- Respostas aparecem **em tempo real**, com destaque de sintaxe e botão de copiar.
- Cada ação do agente (comando no terminal, arquivo editado, busca) aparece como um cartão expansível com entrada e saída.
- Ações que o servidor considera arriscadas **pedem sua aprovação** antes de rodar.
- Anexe arquivos de código ou **imagens** (prints de erro, telas) — arraste, cole ou use 📎.
- Arquivos gerados pelo agente ficam disponíveis para download em 📁.
- Histórico de conversas, botão de parar (ou `Esc`), `Ctrl+K` para nova conversa, tema claro/escuro e layout para celular.

## Como rodar

Requisitos: Node.js 20.12+ e uma chave de API da Claude Platform.

```bash
cd nexus-ai
npm install
cp .env.example .env        # coloque sua ANTHROPIC_API_KEY
npm run setup               # cria o ambiente (sandbox) e o agente — só uma vez
npm start                   # abre em http://127.0.0.1:3000
```

Rode `npm run setup` de novo sempre que mudar o prompt (`agent/system-prompt.md`) ou as configurações: ele **atualiza** o mesmo agente (criando uma nova versão) em vez de criar outro. Os IDs ficam em `nexus.config.json`.

### Configurações (`.env`)

| Variável | Para quê |
|---|---|
| `ANTHROPIC_API_KEY` | **Obrigatória.** |
| `GITHUB_TOKEN` | Abrir repositórios **privados**. Use um token fine-grained com `Contents: Read`. Ele nunca entra no contêiner. |
| `NEXUS_SESSION_BUDGET_USD` | Teto de gasto por conversa (ex.: `5.00`). |
| `NEXUS_MODEL` / `NEXUS_EFFORT` | Modelo e nível de esforço (`high` por padrão). |
| `NEXUS_NETWORK` | `limited` (padrão): o sandbox acessa GitHub, registros de pacotes e sites de documentação. `unrestricted`: internet aberta — mais flexível, porém o código que roda no sandbox pode acessar qualquer site. |
| `HOST`, `PORT`, `NEXUS_ACCESS_TOKEN` | Para expor o servidor na rede: defina `HOST=0.0.0.0` **e** um `NEXUS_ACCESS_TOKEN`, e abra `http://host:porta/?token=...`. |

## Arquitetura

```
Navegador (public/)  ──HTTP/SSE──▶  server.js (Express)  ──SDK──▶  Claude Managed Agents
  chat, cartões de ferramentas,       guarda a chave da API,          agente NEXUS AI (claude-opus-5-5)
  aprovações, anexos, arquivos        repassa eventos em tempo real   + contêiner isolado por conversa
```

- `setup.js` — cria/atualiza o **ambiente** (rede do sandbox) e o **agente** (modelo, prompt, ferramentas).
- `server.js` — cada conversa é uma **sessão**. O servidor cria sessões (anexando repositórios do GitHub), envia mensagens, aprovações e interrupções, e repassa o stream de eventos ao navegador. A chave nunca sai do servidor.
- `public/` — interface (HTML/CSS/JS puro, sem build). Ao reconectar, o front busca o histórico e descarta eventos repetidos, então nada se perde se a conexão cair.
- `agent/system-prompt.md` — a "personalidade" e o método de trabalho do NEXUS AI.

## Custos e privacidade

- Você paga pelos tokens do modelo e pelo tempo de execução do sandbox na sua conta da Claude Platform. O total de tokens da conversa aparece no topo da tela; use `NEXUS_SESSION_BUDGET_USD` para limitar.
- Managed Agents está em beta. O histórico das sessões fica na sua conta até você apagar a conversa (✕ na lista lateral).
