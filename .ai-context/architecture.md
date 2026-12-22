# Arquitetura do Sistema — PersonalController

## 1. Visão Geral & Estilo Arquitetural

O **PersonalController** é uma plataforma modular de gestão financeira pessoal e consolidação de carteira de investimentos (Ações B3, Fundos Imobiliários, Criptoativos e Câmbio), com foco em **custo zero de infraestrutura ($0/mês)** e segurança em profundidade.

- **Topologia de Deploy:** **Monolito Modular Serverless** — uma única Serverless Function Express 5 na Vercel (`api/index.js → server.js`) servindo a API REST, a SPA isomórfica e o Swagger UI, apoiada por **Supabase (PostgreSQL 17 + Auth + RLS)** e **GitHub Actions Cron** (`quotes-cron.yml`).
- **Estilo Interno:** **Arquitetura em Camadas / MVC adaptado para API REST + SPA** (`routes → middlewares → controllers → schemas/services → lib/supabase`). A partir dos novos épicos da V2 (Épicos 08–10), o projeto adota evolução incremental para **Monolito Modular Limpo** (`controller HTTP fino → service puro → repository Supabase`), obtendo os benefícios de desacoplamento e testabilidade sem o custo de um rewrite completo para Hexagonal ou microsserviços.

```text
┌────────────────────────────────────────────────────────┐
│                   Cliente / Navegador                  │
│   SPA Isomórfica Mobile-First (Tailwind + Tokens CSS)  │
└───────────────────────────┬────────────────────────────┘
                            │ HTTPS / REST + HTML
                            ▼
┌────────────────────────────────────────────────────────┐
│     Monolito Modular Serverless (Express 5 / Vercel)   │
│  - Entrypoint: api/index.js -> server.js               │
│  - Middlewares: CORS, RateLimit (SEC-05), Auth (SEC-06)│
│  - Routes & Controllers + Zod Schemas (.strict() SEC04)│
│  - Services & Workers: pdfParser, quotes, supabase     │
│  - OpenAPI 3.0 & Swagger UI: /api/docs, /api/docs.json │
└──────────────┬─────────────────────────┬───────────────┘
               │                         │
               ▼                         ▼
┌─────────────────────────────┐ ┌────────────────────────┐
│     Supabase PostgreSQL 17  │ │      APIs de Cotações  │
│  - Tabelas: users,          │ │  - Brapi.dev (B3)      │
│    categories, transactions,│ │  - AwesomeAPI (Câmbio  │
│    assets,                  │ │    e Criptoativos)     │
│    portfolio_positions      │ └────────────────────────┘
│  - RLS 100% ativo (SEC-06): │
│    (SELECT auth.uid())      │
└─────────────────────────────┘
```

---

## 2. Camadas do Sistema

### A. Frontend (Mobile-First SPA Isomórfica)
- **Localização:** `src/frontend/`
- **Componentes:**
  - `styles/design-tokens.css` & `styles/designSystem.js`: Design System em 3 camadas (Primitive, Semantic e Component) com suporte a Dark/Light Mode e breakpoints mobile-first.
  - `components/AppShell.js`: App Shell adaptativo com Top Header enxuto, alternador global Dark/Light Mode, Bottom Navigation Bar fixa no mobile (`h-16 md:hidden`) com botão central `+ Nova Transação` (`>= 48px`), Sidebar no desktop (`hidden md:flex md:w-64`) e divisor da Área Experimental (`Inbox / Produtividade`).
  - `components/DashboardView.js`, `KpiCards.js`, `AssetAllocationChart.js`, `RecentTransactionsTable.js`, `TransactionForm.js`: 1ª e 2ª dobras do dashboard financeiro.
  - `components/CashflowView.js`, `PortfolioView.js`, `SettingsView.js`, `InboxView.js`, `AuthView.js`: Views dedicadas de fluxo de caixa, carteira, configurações, importação/conciliação PDF e autenticação.
  - `pages/renderAppPage.js` & `pages/renderLandingPage.js`: Documentos HTML5 completos servidos em `/dashboard`, `/app`, `/portfolio`, `/login`, `/signup` e `/`.

### B. Backend API & Services (Node.js Express 5)
- **Servidor:** `server.js` e entrypoint serverless `api/index.js`.
- **Rotas (montadas em `/` e `/api`):**
  - `/auth`: Signup, Login (incluindo conta Demo via credenciais — `AUTH-03`), Logout e `/auth/me` integrados ao Supabase Auth (`AUTH-02`).
  - `/categories`: CRUD de categorias customizadas + leitura de categorias padrão do sistema (`user_id IS NULL`).
  - `/transactions`: CRUD de transações, extração de extratos/faturas PDF (`POST /transactions/parse-pdf`) e importação em lote (`POST /transactions/batch` — `E07.T01`).
  - `/portfolio`: Consolidação patrimonial (`GET /portfolio/consolidated`).
  - `/cron`: Worker agendado de atualização de cotações (`GET/POST /cron/quotes`).
  - `/docs` e `/docs.json`: Documentação interativa Swagger UI e especificação OpenAPI 3.0.3 (`DX-01`).
- **Serviços & Infra:** `src/services/pdfParser.service.js`, `src/services/quotes.service.js`, `src/services/supabase.service.js`, `src/workers/quotes.worker.js` e `src/lib/supabase.js` (com fallback local em memória com paridade RLS).

### C. Banco de Dados & Segurança (Supabase PostgreSQL 17)
- **Migrações:** `supabase/migrations/` (5 migrations versionadas, incluindo hardening `SEC-06`).
- **Isolamento Multi-Tenant (`SEC-06`):** RLS habilitado em 100% das tabelas (`users`, `categories`, `transactions`, `portfolio_positions`, `assets`), validação de posse cross-tenant de `category_id`, `Cache-Control: private, no-store` em rotas autenticadas e `app_metadata.role` exclusivo para RBAC.
