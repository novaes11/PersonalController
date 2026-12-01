-- ============================================================
-- SEC-06 — Auditoria e Hardening de Isolamento Multi-Tenant (RLS & Anti-IDOR)
-- ============================================================
-- Objetivo:
--   1. Garantir Row Level Security (RLS) 100% ativo em TODAS as tabelas do schema public:
--      `users`, `categories`, `transactions`, `assets` e `portfolio_positions`.
--   2. Reforçar isolamento estrito por usuário com `(select auth.uid())` em todas
--      as políticas de SELECT, INSERT, UPDATE e DELETE.
--   3. Garantir que categorias padrão do sistema (`user_id IS NULL`) tenham
--      estritamente permissão de leitura (SELECT) e bloqueio explícito de
--      INSERT, UPDATE e DELETE para usuários regulares (`authenticated` e `anon`).
--   4. Prevenir IDOR cross-tenant via chave estrangeira (`category_id`) na tabela
--      `transactions`: um usuário só pode vincular transações a categorias do
--      sistema (`user_id IS NULL`) ou às suas próprias categorias customizadas.
--   5. Endurecer o catálogo global `public.assets` como somente-leitura para
--      `anon` e `authenticated`, removendo política permissiva de INSERT
--      (`assets_insert_authenticated`), restringindo escritas ao `service_role`.
-- ============================================================

-- ------------------------------------------------------------
-- 1. AUDITORIA E HARDENING — `public.users`
-- ------------------------------------------------------------
alter table public.users enable row level security;

drop policy if exists "users_select_own_profile" on public.users;
drop policy if exists "users_insert_own_profile" on public.users;
drop policy if exists "users_update_own_profile" on public.users;
drop policy if exists "users_delete_own_profile" on public.users;

create policy "users_select_own_profile"
  on public.users
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy "users_insert_own_profile"
  on public.users
  for insert
  to authenticated
  with check ((select auth.uid()) = id);

create policy "users_update_own_profile"
  on public.users
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "users_delete_own_profile"
  on public.users
  for delete
  to authenticated
  using ((select auth.uid()) = id);


-- ------------------------------------------------------------
-- 2. AUDITORIA E HARDENING — `public.categories`
--    * Categorias do sistema (`user_id IS NULL`): estritamente SELECT
--    * Categorias customizadas: isolamento estrito `user_id = (select auth.uid())`
-- ------------------------------------------------------------
alter table public.categories enable row level security;

drop policy if exists "categories_select_system_public" on public.categories;
drop policy if exists "categories_select_system_or_own" on public.categories;
drop policy if exists "categories_insert_own" on public.categories;
drop policy if exists "categories_update_own" on public.categories;
drop policy if exists "categories_delete_own" on public.categories;

-- Leitura pública (anon): exclusivamente categorias padrão do sistema (user_id IS NULL)
create policy "categories_select_system_public"
  on public.categories
  for select
  to anon
  using (user_id is null);

-- Leitura autenticada: categorias do sistema (user_id IS NULL) ou próprias do usuário
create policy "categories_select_system_or_own"
  on public.categories
  for select
  to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

-- Inserção: usuário autenticado só cria categorias próprias (proibido inserir user_id NULL ou de terceiros)
create policy "categories_insert_own"
  on public.categories
  for insert
  to authenticated
  with check (user_id is not null and (select auth.uid()) = user_id);

-- Atualização: somente categorias customizadas do próprio usuário (categorias do sistema são imutáveis)
create policy "categories_update_own"
  on public.categories
  for update
  to authenticated
  using (user_id is not null and (select auth.uid()) = user_id)
  with check (user_id is not null and (select auth.uid()) = user_id);

-- Exclusão: somente categorias customizadas do próprio usuário (categorias do sistema são imutáveis)
create policy "categories_delete_own"
  on public.categories
  for delete
  to authenticated
  using (user_id is not null and (select auth.uid()) = user_id);


-- ------------------------------------------------------------
-- 3. AUDITORIA E HARDENING — `public.transactions`
--    * Isolamento estrito de user_id + proteção anti-IDOR em category_id
-- ------------------------------------------------------------
alter table public.transactions enable row level security;

drop policy if exists "transactions_select_own" on public.transactions;
drop policy if exists "transactions_insert_own" on public.transactions;
drop policy if exists "transactions_update_own" on public.transactions;
drop policy if exists "transactions_delete_own" on public.transactions;

create policy "transactions_select_own"
  on public.transactions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "transactions_insert_own"
  on public.transactions
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1
        from public.categories c
        where c.id = category_id
          and (c.user_id is null or c.user_id = (select auth.uid()))
      )
    )
  );

create policy "transactions_update_own"
  on public.transactions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      category_id is null
      or exists (
        select 1
        from public.categories c
        where c.id = category_id
          and (c.user_id is null or c.user_id = (select auth.uid()))
      )
    )
  );

create policy "transactions_delete_own"
  on public.transactions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- ------------------------------------------------------------
-- 4. AUDITORIA E HARDENING — `public.portfolio_positions`
-- ------------------------------------------------------------
alter table public.portfolio_positions enable row level security;

drop policy if exists "portfolio_positions_select_own" on public.portfolio_positions;
drop policy if exists "portfolio_positions_insert_own" on public.portfolio_positions;
drop policy if exists "portfolio_positions_update_own" on public.portfolio_positions;
drop policy if exists "portfolio_positions_delete_own" on public.portfolio_positions;

create policy "portfolio_positions_select_own"
  on public.portfolio_positions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "portfolio_positions_insert_own"
  on public.portfolio_positions
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "portfolio_positions_update_own"
  on public.portfolio_positions
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "portfolio_positions_delete_own"
  on public.portfolio_positions
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);


-- ------------------------------------------------------------
-- 5. AUDITORIA E HARDENING — `public.assets` (Catálogo Global Somente-Leitura)
--    * Remove política permissiva de INSERT por usuários autenticados.
--    * Escritas/atualizações de cotações ocorrem exclusivamente via `service_role`.
-- ------------------------------------------------------------
alter table public.assets enable row level security;

drop policy if exists "assets_select_all" on public.assets;
drop policy if exists "assets_insert_authenticated" on public.assets;

create policy "assets_select_all"
  on public.assets
  for select
  to authenticated, anon
  using (true);
