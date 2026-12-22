# Backlog & Roadmap de Evolução — PersonalController

## 1. Status dos Épicos e Trilhas Concluídos (MVP Técnico)

- **Épico 01 — Fundação Arquitetural & Banco de Dados (Supabase & RLS)**: Concluído ✅
- **Épico 02 — Gestão Transacional & Regras de Negócio (Categorias e Transações)**: Concluído ✅
- **Épico 03 — Inteligência de Mercado & Portfólio Consolidado**: Concluído ✅
  - `E03.T01`: Schemas e Migrações de Ativos / Carteira.
  - `E03.T02`: Worker de Cotações de Mercado (Brapi / AwesomeAPI).
  - `E03.T03`: Endpoint de Portfólio Consolidado (`GET /portfolio/consolidated`).
- **Épico 04 — Componentes Analíticos e Visualização Frontend**: Concluído ✅
  - `E04.T01`: Formulário de Input Manual de Transação.
  - `E04.T02`: Tabela de Transações Recentes com Paginação e Exclusão.
  - `SEC-05`: Implementação de Rate Limiting.
  - `E04.T03`: Cards de KPIs (Liquidez e Burn Rate).
  - `E04.T04`: Gráfico Donut de Distribuição de Ativos.
- **Épico 05 — Design System & Interface Visual Mobile-First**: Concluído ✅
  - `E05.T01`: Fundações do Design System e Tokens CSS Mobile-First (3 camadas).
  - `E05.T02`: App Shell Responsivo: Bottom Nav (Mobile) e Sidebar (Desktop).
  - `E05.T03`: Tela de Autenticação (`/login`, `/signup`) e Acesso Demo.
  - `E05.T04`: Integração da View Principal do Dashboard e Rota Visual (`/dashboard`).
  - `E05.T05`: Experiência Mobile de Transações (Bottom Sheet / Modal + Lista Responsiva).
  - `E05.T06`: View Dedicada de Carteira de Investimentos & Sincronização de Cotações.
- **Épico 06 — Paridade de Tema, Interatividade Global & Sincronização Real Supabase**: Concluído ✅
  - `E06.T01`: Auditoria e Paridade Global de Tema (Dark & Light Mode).
  - `E06.T02`: Ativação Funcional de Todos os Botões, Header, Sidebar e Abas Dinâmicas.
  - `E06.T03`: Transição de Dados Mockados (Demo) para Dados Reais da API Supabase.
- **Épico 07 — Importação e Conciliação de Extratos e Faturas PDF**: Concluído ✅
  - `E07.T01`: Parser e Extrator de Transações em Extratos e Faturas PDF (`POST /transactions/parse-pdf`, `POST /transactions/batch`).
  - `E07.T02`: Interface Mobile-First de Upload, Conciliação e Confirmação em Lote de PDF.
- **Trilha de Autenticação, Segurança & Developer Experience**: Concluída ✅
  - `AUTH-02`: Fluxo Real de Sign Up, Sign In, Gestão de Sessão, CORS Preview e Dev Fallback (`PR #76`).
  - `UI-01` & `AUTH-03`: Refinamento de UX no Formulário de Auth e Login Demo via Credenciais (`PR #80`).
  - `DX-01`: Configuração do Swagger UI e OpenAPI 3.0.3 (`/api/docs` e `/api/docs.json`) (`PR #81`).
  - `SEC-06`: Auditoria e Garantia de Isolamento Estrito de Dados por Usuário — RLS & Anti-IDOR (`PR #84`).
  - `UI-02`: Disponibilização Global do Alternador Dark/Light Mode no App Shell (`PR #90` em revisão).

---

## 2. Próxima Onda (V2 — Produto de Uso Diário Completo, Custo $0/mês)

> **Diretriz Arquitetural:** Manter o **Monolito Modular Serverless** (Express 5 na Vercel + Supabase PostgreSQL/RLS) evoluindo incrementalmente os novos módulos para o fluxo `controller (HTTP fino) → service (regra pura) → repository (acesso Supabase)`.

### Épico 08 — Gestão Completa de Carteira e Categorias no App
- `E08.T01`: CRUD Backend de Posições de Carteira (`POST/PUT/DELETE /api/portfolio/positions`) + Catálogo de Ativos (`GET /api/portfolio/assets`) com `portfolio.repository.js` & `portfolio.service.js`. ⏳ Planejada
- `E08.T02`: Interface Mobile-First de Gestão de Posições na Carteira (`PortfolioView.js`). ⏳ Planejada
- `E08.T03`: CRUD de Categorias Customizadas na tela de Configurações (`SettingsView.js`) respeitando imutabilidade das categorias padrão (`user_id IS NULL`). ⏳ Planejada

### Épico 09 — Inteligência Contábil & Planejamento Financeiro (`fintech-domain-free-tier`)
- `E09.T01`: Deduplicação Idempotente de Importação PDF via `import_fingerprint` por `(user_id, import_fingerprint)`. ⏳ Planejada
- `E09.T02`: Orçamentos Mensais por Categoria (`public.budgets` com RLS) conectados ao card de **Burn Rate Mensal**. ⏳ Planejada
- `E09.T03`: Contas Fixas & Transações Recorrentes (`public.recurring_transactions` com RLS) alimentando a **Liquidez de Curto Prazo (15 dias)**. ⏳ Planejada
- `E09.T04`: Suporte a Transferências entre Contas Próprias (sem inflar receitas/despesas) e filtros avançados no Fluxo de Caixa. ⏳ Planejada

### Épico 10 — Experiência Fricção Zero & Evolução Arquitetural
- `E10.T01`: Comando Rápido (`Cmd/Ctrl + K`) e Entrada Rápida por Linguagem Natural. ⏳ Planejada
- `E10.T02`: Alertas Reais no `Inbox / Produtividade` (estouro de orçamento, vencimentos em 15 dias e desvio de alocação). ⏳ Planejada
- `E10.T03`: Modularização progressiva do runtime frontend (`renderAppPage.js`) e extração de `services/`/`repositories/` para controllers legados. ⏳ Planejada

---

## 3. Roadmap da Esteira de Automação Cloud-Native

- **Fase 1 — Preparação do Repositório**: `.github/copilot-instructions.md`, `.ai-context/`, catálogo `.agents/skills/` e secret scanning no CI. ✅
- **Fase 2 — GitHub Issues como Fonte**: Issue Templates em `.github/ISSUE_TEMPLATE/`. ✅
- **Fase 3 — Adoção do Copilot Coding Agent**: Execução de tarefas na nuvem via Issues/PRs. ✅
- **Fase 4 — Revisão Automatizada com CodeQL**: SAST ativo nos Pull Requests. ✅
- **Fase 5 & 6 — Integração Notion ↔ GitHub**: Workflow `.github/workflows/notion-sync.yml` + `scripts/notion-github-sync.js`. ✅
- **Fase 7 — Fluxo Cloud-Native Completo**: Operação ponta a ponta com aprovação e merge manual exclusivo de `@novaes11`. ✅
