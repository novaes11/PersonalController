# Relatório Executivo de Status Arquitetural (Architecture Status Report)

**Documento:** Arquitetura do Sistema — Estado Atual e Decisões Técnicas  
**Público-alvo:** Tech Leads, Staff Engineers e Arquitetos de Soluções  
**Autor:** Document Generator (`specialized-document-generator` — Código 16.45)  
**Versão:** 2.0.0 (MVP Concluído — Transição para V2)  
**Data:** 22 de Dezembro de 2026  
**Status do Sistema:** Operacional em Produção (`https://personalcontroller.vercel.app`)  

---

## 1. Sumário Executivo (Executive Summary)

O **PersonalController** é um **Monolito Modular Serverless** de gestão financeira pessoal e consolidação de portfólio de investimentos (B3, FIIs, Criptoativos e Câmbio), projetado sob a premissa de **custo zero de infraestrutura ($0/mês)** e **segurança defensiva em profundidade**.

Nesta fase do projeto, o sistema concluiu o **MVP Técnico completo (Épicos 01 a 07 + Trilhas `SEC-01` a `SEC-06`, `AUTH-02/03` e `DX-01`)**:
* A esteira de CI/CD, CodeQL (SAST), Cron de Cotações e sincronização Notion ↔ GitHub está 100% automatizada.
* Backend REST, SPA isomórfica Mobile-First e documentação Swagger/OpenAPI (`/api/docs`) operam juntos na nuvem global da Vercel via função serverless Express 5.
* O banco relacional PostgreSQL 17 (Supabase) possui 5 tabelas versionadas com **Row Level Security (RLS)** auditado e endurecido (`SEC-06`), além de validação `.strict()` (`SEC-04`) e Rate Limiting (`SEC-05`).
* A suíte automatizada conta com **27 suítes e 224+ testes passando** (100% determinísticos).

Este documento formaliza o estado técnico real do projeto, o estilo arquitetural adotado (**Monolito Modular Serverless + Camadas/MVC**, evoluindo incrementalmente para `controller → service → repository` na V2), as ADRs e o plano de evolução.

---

## 2. Topologia do Sistema e Diagramas Arquiteturais

### 2.1. Diagrama de Contêineres e Infraestrutura (C4 Nível 2)

```mermaid
flowchart TD
    subgraph Clients["Camada de Apresentação (Ativa)"]
        SPA["SPA Isomórfica Mobile-First (HTML5 + Tailwind CDN + Design Tokens)\n[Servida pela Vercel]"]
    end

    subgraph Edge["Camada de Borda & Roteamento (Ativa)"]
        Proxy["Vercel Edge Network / Reverse Proxy\n[Regras: vercel.json]"]
    end

    subgraph Backend["Monolito Modular Serverless (Ativo)"]
        API["Node.js Express 5.x (API REST + SSR/SPA + Swagger UI)\n[Entrypoint: api/index.js & server.js]"]
    end

    subgraph DataLayer["Camada de Dados & Segurança (Ativa)"]
        SupaAuth["Supabase Auth Engine\n[JWT Issuer & Sessões]"]
        PG["PostgreSQL 17 Database\n[users, categories, transactions, assets, portfolio_positions / RLS SEC-06]"]
    end

    subgraph ExternalAPIs["Provedores Externos de Mercado (Ativos)"]
        Brapi["Brapi.dev API\n[Ações & FIIs B3]"]
        Awesome["AwesomeAPI\n[Câmbio Fiat & Criptoativos]"]
    end

    subgraph DevOps["Esteira de Engenharia & Governança (Ativa)"]
        GHA["GitHub Actions Runners\n[CI Jest + CodeQL + CD Vercel + Quotes Cron + Notion Sync]"]
        Notion["Notion API\n[Backlog & Task Board]"]
    end

    SPA -->|HTTPS / JSON + HTML| Proxy
    Proxy -->|"Rewrites /(.*)"| API
    API -->|PostgREST / Supabase Client| PG
    API -->|Validação de JWT| SupaAuth
    API -->|Cotações com Cache 30m| Brapi
    API -->|Cotações com Cache 30m| Awesome
    GHA -->|Deploy Automático na main| Proxy
    GHA -->|Cron /cron/quotes| Proxy
    GHA -->|Sync de Tarefas| Notion
```

---

### 2.2. Topologia de Diretórios do Repositório

O projeto adota uma estrutura modular organizada por responsabilidades estritas:

```text
PersonalController/
├── .github/
│   └── workflows/
│       ├── ci.yml                 # Pipeline de CI: Build e Jest em Pull Requests para main
│       ├── deploy.yml             # Pipeline de CD: Build, Vercel Deploy e Health Check na main
│       └── ai-review.yml          # AI Squad Orchestrator: Triagem via DAG com Gemini e Notion
├── .githooks/
│   └── pre-commit                 # AppSec Hook: Bloqueio estático de .env, JWTs e cloud keys
├── .squad/
│   ├── squad-config.yml           # Manifesto SHA-256 e limites operacionais dos agentes
│   └── agents/                    # Catálogo de agentes especialistas (PM, Security, QA, Docs)
├── .agents/
│   └── skills/                    # Habilidades complementares do Antigravity (UI, Design System)
├── api/
│   └── index.js                   # Adaptador Serverless: exporta o app Express para a Vercel
├── docs/
│   ├── architecture-spec.md       # Especificação conceitual do produto e domínios de negócio
│   ├── audit-report.md            # Relatório de auditoria arqueológica da base de código
│   └── architecture-status.md     # Este documento (Status oficial da arquitetura técnica)
├── supabase/
│   ├── config.toml                # Configuração do Supabase CLI local
│   └── migrations/
│       └── 20261008230000_create_users_table.sql # DDL de users (1:1 com auth.users, RLS on)
├── .env.example                   # Template sanitizado de variáveis de ambiente do projeto
├── .gitattributes                 # Normalização de line endings (LF para shell scripts)
├── .gitignore                     # Exclusão estrita de segredos, caches e build artifacts
├── package.json                   # Dependências, metadados e scripts de teste
├── server.js                      # Core da API Express (Roteador, normalização de paths, /health)
├── server.test.js                 # Testes unitários e de integração com Supertest e Jest
└── vercel.json                    # Configuração de proxy e rewrites para serverless functions
```

---

## 3. Registro de Decisões de Arquitetura (ADRs - Architecture Decision Records)

### ADR-01: Adoção de Serverless na Vercel para a API Core
* **Contexto:** A especificação original planejava containers Docker no Render. O plano gratuito do Render possui "cold sleep" severo (inatividade congela o serviço e a reativação demora de 50 a 90 segundos), prejudicando a experiência de consumo da API.
* **Decisão:** Hospedar a API inicial em funções Serverless na Vercel (`api/index.js` + `server.js`).
* **Consequências Positivas:**
  * Latência zero de reativação com CDN global Anycast.
  * Preview Deployments automáticos gerados a cada Pull Request aberto.
  * Custo $0 garantido dentro do generous tier da Vercel.
* **Consequências Negativas (Trade-offs):**
  * O runtime serverless é *stateless* e tem limite de execução de 10-15s por requisição.
  * Workers contínuos em background (como Celery beat) não podem rodar dentro da mesma instância e demandarão cron jobs via Vercel Cron ou mensageria externa (ex: Upstash QStash).

---

### ADR-02: Segurança Centrada no Banco de Dados via Supabase RLS
* **Contexto:** Em aplicações financeiras, a maior vulnerabilidade é a visualização indevida de transações de terceiros (falhas de *Broken Object Level Authorization* / BOLA).
* **Decisão:** O banco de dados PostgreSQL é a autoridade suprema de autorização. Toda tabela de domínio possui `ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`. A tabela `public.users` não gera UUID arbitrário; sua chave primária herda diretamente o `id` da tabela `auth.users` (`REFERENCES auth.users(id) ON DELETE CASCADE`).
* **Consequências:**
  * Mesmo que uma query no backend esqueça de filtrar `WHERE user_id = :id`, o PostgreSQL bloqueia a leitura no nível do motor.
  * Simplificação de políticas RLS: `USING (auth.uid() = id)`.

---

### ADR-03: Segregação Estrita de Ambientes via GitHub Environments
* **Contexto:** Garantir que deploys de produção só ocorram a partir de código aprovado e testado.
* **Decisão:** Criação do Environment `production` no GitHub com a regra de proteção *Deployment Branch Policy* restrita à branch `main`.
* **Consequências:**
  * Nenhuma branch de feature ou pull request tem acesso aos secrets de produção nem pode disparar alterações no domínio público.
  * Rastreabilidade total com registro de histórico em `https://github.com/novaes11/PersonalController/deployments`.

---

### ADR-04: Normalização de Paths no Express para Compatibilidade Serverless
* **Contexto:** Ao usar funções serverless com Express na Vercel, o proxy reverso reescreve requisições com o path físico (`/api/index.js`), o que causava erro `404 Cannot GET /api/index.js` no roteador do Express.
* **Decisão:** Implementação de um middleware de normalização e montagem dual do roteador:
  ```javascript
  app.use((req, res, next) => {
    if (req.url.startsWith('/api/index.js')) {
      req.url = req.url.replace('/api/index.js', '') || '/';
    }
    next();
  });
  app.use('/', router);
  app.use('/api', router);
  ```
* **Consequências:** Paridade absoluta: o mesmo código responde perfeitamente nos testes unitários locais (`npm test` via Supertest), em chamadas diretas (`/health`) e sob o proxy da Vercel (`/api/health`).

---

### ADR-05: AppSec "Shift-Left" via Git Hooks e Auditoria Estática
* **Contexto:** Prevenir vazamento acidental de chaves de API, credenciais de banco e tokens de nuvem no controle de versão.
* **Decisão:** Criação de um pre-commit hook customizado em `.githooks/pre-commit` com varredura por regex de chaves de provedores (AWS, Google, PEM, JWTs, Supabase keys) e bloqueio obrigatório de qualquer arquivo `.env` staged.
* **Consequências:** Nenhum segredo atinge o histórico do Git, evitando a necessidade de rotação de credenciais de emergência.

---

## 4. Stack Tecnológico Consolidado (Tecnologias em Uso)

| Camada | Tecnologia | Versão | Função na Arquitetura |
| :--- | :--- | :---: | :--- |
| **Runtime de Execução** | Node.js | `20.x` / `24.x` | Ambiente de execução JavaScript server-side |
| **Framework HTTP** | Express.js | `^5.2.1` | API Gateway, roteamento HTTP e health checks |
| **Hospedagem & CDN** | Vercel Serverless | — | Edge Network, DNS, SSL automático e Serverless Compute |
| **Banco de Dados** | PostgreSQL | `17` | Armazenamento relacional ACID (hospedado no Supabase) |
| **Mecanismo de Auth** | Supabase Auth | — | Autenticação gerenciada, emissão de JWTs e RLS context |
| **Testes Unitários/API** | Jest + Supertest | `30.5.2` / `7.3.1` | Execução de testes de integração e asserções HTTP |
| **Esteira de CI/CD** | GitHub Actions | Ubuntu Latest | Automação de testes em PRs e deploy contínuo na main |
| **Segurança Estática** | Git Hooks (Shell) | POSIX | Barreira pré-commit contra vazamento de credenciais |
| **APIs de Cotações** | Brapi, AwesomeAPI | REST | Integrações de mercado para B3, moedas fiat e cripto |
| **Orquestrador de IA** | Gemini 2.5 + Notion | SDK 0.8.3 / v2.5 | Automação autônoma de especificações e tarefas do time |

---

## 5. Padrões de Projeto e Arquitetura de Software

1. **Shared-Nothing Stateless Architecture:**  
   O backend não armazena nenhuma sessão ou estado em memória local. Toda requisição é auto-contida, permitindo escala horizontal instantânea entre instâncias serverless.
2. **Tracer Bullet Pattern:**  
   Em vez de implementar toda a modelagem de dados e endpoints no escuro, construiu-se uma fatia vertical completa (Git -> CI -> Testes -> CD -> Vercel -> Health Check -> Produção ativa). Com a esteira comprovada, novos módulos de negócio são plugados com risco de infraestrutura zero.
3. **Database-Driven Authorization (Defense in Depth):**  
   A segurança da aplicação não confia unicamente na camada de aplicação. Mesmo em cenários onde endpoints públicos são expostos, o motor de RLS do PostgreSQL assegura a privacidade dos registros de cada usuário.

---

## 6. Plano de Evolução Técnica (V2) & Decisão Arquitetural (ADR-06)

### ADR-06: Consolidação do Monolito Modular Serverless (Evolução Incremental vs Hexagonal Pura)
* **Contexto:** O MVP foi consolidado em Node.js/Express 5 (arquitetura em camadas / MVC adaptado para API REST + SPA isomórfica) com custo $0/mês na Vercel + Supabase Free Tier.
* **Decisão:** Oficializar o **Node.js/Express 5 como Monolito Modular Serverless** (encerrando a ambiguidade histórica com Python/FastAPI/Celery) e evoluir **incrementalmente** os novos módulos da V2 para o padrão `controller (HTTP fino) → service (regras puras) → repository (acesso Supabase)`, sem rewrite big-bang para microsserviços ou Hexagonal completa.
* **Consequências:** Preserva custo $0/mês, cold start mínimo e velocidade de entrega, enquanto desacopla regras financeiras complexas de `req`/`res`.

### Próximos Épicos Planejados (V2)
1. **Épico 08 — Gestão Completa de Carteira e Categorias no App:**
   * CRUD completo de posições (`POST/PUT/DELETE /api/portfolio/positions`) + catálogo de ativos (`GET /api/portfolio/assets`) com `portfolio.repository.js` e `portfolio.service.js`.
   * Gestão de posições na `PortfolioView` e CRUD de categorias customizadas na `SettingsView`.
2. **Épico 09 — Inteligência Contábil & Planejamento Financeiro (`fintech-domain-free-tier`):**
   * Deduplicação idempotente na importação de PDFs via `import_fingerprint`.
   * Tabelas `public.budgets` e `public.recurring_transactions` com RLS alimentando Burn Rate e Liquidez de 15 dias reais.
   * Separação de transferências entre contas próprias.
3. **Épico 10 — Experiência Fricção Zero & Modularização Frontend:**
   * Comando rápido (`Cmd/Ctrl + K`), alertas reais no `Inbox / Produtividade` e modularização progressiva do runtime de `renderAppPage.js`.

---

*Documento atualizado em conformidade com o planejamento V2 aprovado em 22/12/2026.*
