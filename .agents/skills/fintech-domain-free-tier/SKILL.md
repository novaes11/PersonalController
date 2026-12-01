---
name: fintech-domain-free-tier
description: Diretrizes de domínio financeiro pessoal (inspiradas no Firefly III) e governança de infraestrutura $0/mês e APIs gratuitas (inspiradas em free-for-dev e public-apis) para o PersonalController. Use ao modelar regras de negócio financeiras (orçamentos, recorrências, metas, conciliação, fluxo de caixa) ou ao escolher serviços/APIs mantendo custo zero.
---

# FinTech Domain & Free-Tier Governance (PersonalController)

Esta skill consolida referências práticas dos repositórios bônus **Firefly III** (`firefly-iii/firefly-iii`), **free-for-dev** (`ripienaar/free-for-dev`) e **public-apis** (`public-apis/public-apis`), adaptadas à arquitetura do **PersonalController** (Express serverless na Vercel + Supabase PostgreSQL com RLS + SPA Vanilla JS/Tailwind CDN).

---

## 1. Modelagem de Domínio Financeiro (Referência: Firefly III)

Ao projetar ou evoluir funcionalidades de finanças pessoais, aplique estes princípios para evitar inconsistências contábeis:

### 1.1 Separação Clara de Tipos de Movimentação
- **Receita (`income`):** Entrada de capital externa (salário, dividendos, proventos, reembolsos).
- **Despesa (`expense`):** Saída de capital para terceiros (moradia, alimentação, assinaturas).
- **Transferência (`transfer`):** Movimentação entre contas próprias (ex.: conta corrente → corretora). **Regra de ouro:** transferências não devem inflar receitas nem despesas no cálculo de *Burn Rate*.

### 1.2 Orçamentos, Recorrências e Metas (Evolução do MVP)
- **Orçamentos (*Budgets*):** Definir limites mensais por categoria e comparar gasto realizado + despesas agendadas nos próximos 15 dias contra o teto (alinhado à métrica acionável de *Liquidez de Curto Prazo*).
- **Transações Recorrentes (*Bills / Subscriptions*):** Modelar periodicidade (`monthly`, `weekly`, `yearly`), data de vencimento e projeção futura sem duplicar lançamentos efetivados.
- **Conciliação e Deduplicação (*Import / Inbox*):** Ao importar extratos/PDFs (como em `/api/transactions/parse-pdf` e `/api/transactions/batch`), gerar chave de idempotência ou hash determinístico `(user_id, date, amount, description)` para evitar lançamentos duplicados.
- **Precisão Monetária:** Nunca acumular erros de ponto flutuante sem arredondamento controlado (`NUMERIC` no PostgreSQL e centavos/arredondamento explícito em JS).

### 1.3 Segurança e Isolamento (PostgreSQL + Supabase RLS)
- Toda nova tabela de domínio financeiro (`budgets`, `recurring_transactions`, `goals`, `accounts`) **deve** ter `user_id UUID NOT NULL REFERENCES auth.users(id)` e políticas RLS explícitas usando `(SELECT auth.uid()) = user_id`.
- Toda entrada de API deve ser validada com schemas Zod `.strict()` (`SEC-04`).

---

## 2. Governança de Custo Zero ($0/mês) (Referência: free-for-dev)

Antes de introduzir qualquer novo serviço, banco, fila, monitoramento ou ferramenta, valide contra os limites gratuitos da stack atual:

| Camada | Serviço Atual | Limite Free Tier a Respeitar | Alternativas / Boas Práticas ($0/mês) |
| :--- | :--- | :--- | :--- |
| **Frontend + API Serverless** | Vercel Hobby | Limite de invocações, duração de função e bandwidth | Manter *zero build step* leve, cachear respostas HTTP quando seguro e evitar polling excessivo no cliente. |
| **Banco + Auth** | Supabase Free | 500 MB de banco, pausa após inatividade | Evitar armazenar blobs/PDFs pesados no banco; manter índices enxutos e queries paginadas (`limit`/`offset`). |
| **CI/CD + Cron** | GitHub Actions | Minutos gratuitos em repositórios públicos/privados | Rodar cron de cotações (`quotes-cron.yml`) apenas em janelas úteis (ex.: horário de pregão B3) e com cache. |
| **Observabilidade / Logs** | Console / Vercel Logs | Retenção curta no free tier | Estruturar logs JSON sem vazar dados sensíveis/PII; considerar Sentry Free Tier apenas se necessário. |

### Checklist Obrigatório para Novas Dependências
1. **Exige cartão de crédito ou plano pago em produção?** Se sim, rejeitar ou propor alternativa gratuita.
2. **Aumenta o *cold start* serverless?** Preferir APIs nativas do Node.js 24 (`fetch`, `crypto`) e manter `dependencies` mínimas.
3. **Pode ser resolvido com a stack atual (Express + Supabase + GitHub Actions)?** Sempre priorizar reutilização antes de adicionar um novo provedor.

---

## 3. Catálogo de APIs Gratuitas para Finanças (Referência: public-apis)

Ao integrar ou criar *fallbacks* para cotações e dados econômicos:

- **Ações e FIIs (B3):** `brapi.dev` (atual — token gratuito com rate limit; sempre implementar cache no banco e fallback gracioso).
- **Câmbio / Moedas Fiat:** `AwesomeAPI` (`economia.awesomeapi.com.br`, pública e sem chave) ou `Frankfurter API` (`api.frankfurter.app`, open-source/ECB, sem chave).
- **Criptoativos:** `CoinGecko API` (plano Demo gratuito) ou `Binance Public Market Data` (endpoints públicos de ticker sem autenticação).
- **Indicadores Brasileiros (Selic, IPCA, CDI):** API de Dados Abertos do Banco Central do Brasil (`api.bcb.gov.br/dados/serie/bcdata.sgs.<codigo>/dados/ultimos/1?formato=json`, pública e gratuita).

### Boas Práticas de Consumo de APIs Gratuitas
- **Cache-first:** Nunca chamar API externa de cotação a cada pageview do usuário; persistir cotações no Supabase via worker/cron e servir do banco.
- **Resiliência:** Definir *timeout* explícito em chamadas `fetch`, tratar HTTP `429` (Rate Limit) e exibir a última cotação conhecida com timestamp em caso de indisponibilidade.
- **Segurança:** Nunca expor chaves de API no frontend; toda chamada autenticada deve passar pelo backend Express usando variáveis de ambiente.
