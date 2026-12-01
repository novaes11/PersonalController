const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../server');
const {
  resetLocalDevStore,
  getLocalDevStore,
  getSupabaseClient,
  getSupabaseAdminClient
} = require('../src/lib/supabase');
const { resetRateLimitStores } = require('../src/middlewares/rateLimit.middleware');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'supabase', 'migrations');
const SEC06_MIGRATION_FILE = '20261201120000_sec06_audit_and_harden_rls_isolation.sql';

const SYSTEM_CAT_FOOD_ID = '00000000-0000-4000-8000-000000000101';
const SYSTEM_CAT_SALARY_ID = '00000000-0000-4000-8000-000000000102';
const ASSET_PETR4_ID = '44444444-4444-4444-8444-444444444401';
const ASSET_HGLG11_ID = '44444444-4444-4444-8444-444444444402';

describe('SEC-06 — Auditoria RLS e Isolamento Estrito Multi-Tenant (Anti-IDOR)', () => {
  describe('1. Auditoria Estática de Migrations SQL e Políticas RLS no Supabase', () => {
    const migrationFiles = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();
    const allSql = migrationFiles
      .map(file => fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8'))
      .join('\n')
      .toLowerCase();
    const sec06Sql = fs
      .readFileSync(path.join(MIGRATIONS_DIR, SEC06_MIGRATION_FILE), 'utf8')
      .toLowerCase();

    it('deve habilitar Row Level Security (RLS) em 100% das tabelas criadas no schema public', () => {
      const createdTables = [...allSql.matchAll(/create\s+table\s+(?:if\s+not\s+exists\s+)?public\.([a-z0-9_]+)/g)]
        .map(m => m[1]);
      const uniqueTables = [...new Set(createdTables)];

      expect(uniqueTables).toEqual(
        expect.arrayContaining(['users', 'categories', 'transactions', 'assets', 'portfolio_positions'])
      );

      for (const table of uniqueTables) {
        const enablePattern = new RegExp(`alter\\s+table\\s+public\\.${table}\\s+enable\\s+row\\s+level\\s+security;`);
        expect(sec06Sql).toMatch(enablePattern);
      }
    });

    it('deve impor (select auth.uid()) em todas as políticas SELECT, INSERT, UPDATE e DELETE das tabelas de usuário', () => {
      const userTables = [
        { name: 'users', col: 'id' },
        { name: 'transactions', col: 'user_id' },
        { name: 'portfolio_positions', col: 'user_id' }
      ];

      for (const { name, col } of userTables) {
        for (const op of ['select', 'insert', 'update', 'delete']) {
          const policyRegex = new RegExp(
            `create\\s+policy\\s+"${name}_${op}_[^"]+"\\s+on\\s+public\\.${name}\\s+for\\s+${op}\\s+to\\s+authenticated[\\s\\S]*?\\(select\\s+auth\\.uid\\(\\)\\)\\s*=\\s*${col}`,
            'i'
          );
          expect(sec06Sql).toMatch(policyRegex);
        }
      }
    });

    it('deve restringir categorias compartilhadas do sistema (user_id IS NULL) exclusivamente a SELECT', () => {
      // SELECT público (anon) apenas para user_id is null
      expect(sec06Sql).toMatch(
        /create\s+policy\s+"categories_select_system_public"\s+on\s+public\.categories\s+for\s+select\s+to\s+anon\s+using\s*\(user_id\s+is\s+null\)/
      );
      // SELECT autenticado para sistema (user_id is null) ou próprias
      expect(sec06Sql).toMatch(
        /create\s+policy\s+"categories_select_system_or_own"\s+on\s+public\.categories\s+for\s+select\s+to\s+authenticated\s+using\s*\(user_id\s+is\s+null\s+or\s+\(select\s+auth\.uid\(\)\)\s*=\s*user_id\)/
      );
      // INSERT/UPDATE/DELETE exigem user_id is not null and (select auth.uid()) = user_id
      expect(sec06Sql).toMatch(
        /create\s+policy\s+"categories_insert_own"\s+on\s+public\.categories\s+for\s+insert\s+to\s+authenticated\s+with\s+check\s*\(user_id\s+is\s+not\s+null\s+and\s+\(select\s+auth\.uid\(\)\)\s*=\s*user_id\)/
      );
      expect(sec06Sql).toMatch(
        /create\s+policy\s+"categories_update_own"\s+on\s+public\.categories\s+for\s+update\s+to\s+authenticated\s+using\s*\(user_id\s+is\s+not\s+null\s+and\s+\(select\s+auth\.uid\(\)\)\s*=\s*user_id\)\s+with\s+check\s*\(user_id\s+is\s+not\s+null\s+and\s+\(select\s+auth\.uid\(\)\)\s*=\s*user_id\)/
      );
      expect(sec06Sql).toMatch(
        /create\s+policy\s+"categories_delete_own"\s+on\s+public\.categories\s+for\s+delete\s+to\s+authenticated\s+using\s*\(user_id\s+is\s+not\s+null\s+and\s+\(select\s+auth\.uid\(\)\)\s*=\s*user_id\)/
      );
    });

    it('deve validar posse de category_id nas políticas INSERT/UPDATE de transactions (Anti-IDOR via FK)', () => {
      const fkGuardRegex = /category_id\s+is\s+null\s+or\s+exists\s*\(\s*select\s+1\s+from\s+public\.categories\s+c\s+where\s+c\.id\s*=\s*category_id\s+and\s+\(c\.user_id\s+is\s+null\s+or\s+c\.user_id\s*=\s*\(select\s+auth\.uid\(\)\)\)\s*\)/g;
      const matches = sec06Sql.match(fkGuardRegex) || [];
      expect(matches.length).toBeGreaterThanOrEqual(2);
    });

    it('deve remover política permissiva de INSERT em public.assets deixando catálogo somente-leitura para usuários', () => {
      expect(sec06Sql).toMatch(/drop\s+policy\s+if\s+exists\s+"assets_insert_authenticated"\s+on\s+public\.assets;/);
      expect(sec06Sql).toMatch(/create\s+policy\s+"assets_select_all"\s+on\s+public\.assets\s+for\s+select\s+to\s+authenticated,\s*anon\s+using\s*\(true\);/);
      expect(sec06Sql).not.toMatch(/create\s+policy\s+"assets_insert_authenticated"/);
    });
  });

  describe('2. Isolamento Multi-Tenant Ponta a Ponta (Usuário A vs Usuário B — Zero IDOR)', () => {
    let userA;
    let tokenA;
    let userB;
    let tokenB;
    let catA;
    let catB;
    let txA;
    let txB;

    beforeEach(async () => {
      resetLocalDevStore();
      resetRateLimitStores();

      // Semeia categorias padrão do sistema (user_id IS NULL) via admin store
      const store = getLocalDevStore();
      store.tables.categories.push(
        {
          id: SYSTEM_CAT_FOOD_ID,
          user_id: null,
          name: 'Alimentação',
          type: 'EXPENSE',
          color: '#EF4444',
          icon: 'utensils',
          created_at: '2026-10-01T00:00:00.000Z'
        },
        {
          id: SYSTEM_CAT_SALARY_ID,
          user_id: null,
          name: 'Salário',
          type: 'INCOME',
          color: '#10B981',
          icon: 'briefcase',
          created_at: '2026-10-01T00:00:00.000Z'
        }
      );

      // Cadastra Usuário A e Usuário B reais
      const signupA = await request(app)
        .post('/api/auth/signup')
        .send({ email: 'usuario.a@personalcontroller.app', password: 'UserASecret#2026' }); // allowlist-secret
      expect(signupA.statusCode).toBe(201);
      userA = signupA.body.user;
      tokenA = signupA.body.token; // allowlist-secret

      const signupB = await request(app)
        .post('/api/auth/signup')
        .send({ email: 'usuario.b@personalcontroller.app', password: 'UserBSecret#2026' }); // allowlist-secret
      expect(signupB.statusCode).toBe(201);
      userB = signupB.body.user;
      tokenB = signupB.body.token; // allowlist-secret

      expect(userA.id).not.toBe(userB.id);

      // Cada usuário cria sua categoria customizada
      const resCatA = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ name: 'Viagens Privadas A', type: 'EXPENSE', color: '#3B82F6' });
      expect(resCatA.statusCode).toBe(201);
      catA = resCatA.body.data;

      const resCatB = await request(app)
        .post('/api/categories')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ name: 'Reserva Secreta B', type: 'EXPENSE', color: '#8B5CF6' });
      expect(resCatB.statusCode).toBe(201);
      catB = resCatB.body.data;

      // Cada usuário cria sua transação
      const resTxA = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          amount: 150.0,
          date: '2026-11-15',
          category_id: catA.id,
          description: 'Despesa exclusiva do Usuário A'
        });
      expect(resTxA.statusCode).toBe(201);
      txA = resTxA.body.data;

      const resTxB = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${tokenB}`)
        .send({
          amount: 999.9,
          date: '2026-11-16',
          category_id: catB.id,
          description: 'Despesa confidencial do Usuário B'
        });
      expect(resTxB.statusCode).toBe(201);
      txB = resTxB.body.data;

      // Semeia posições de carteira distintas para Usuário A (PETR4) e Usuário B (HGLG11)
      store.tables.portfolio_positions.push(
        {
          id: 'aaaa1111-1111-4111-8111-111111111111',
          user_id: userA.id,
          asset_id: ASSET_PETR4_ID,
          quantity: 100,
          average_price: 35.0,
          notes: 'Custódia A',
          updated_at: '2026-11-15T12:00:00.000Z'
        },
        {
          id: 'bbbb2222-2222-4222-8222-222222222222',
          user_id: userB.id,
          asset_id: ASSET_HGLG11_ID,
          quantity: 50,
          average_price: 155.0,
          notes: 'Custódia B',
          updated_at: '2026-11-16T12:00:00.000Z'
        }
      );
    });

    it('deve impedir que Usuário A leia, altere ou exclua transações do Usuário B (IDOR em /transactions)', async () => {
      // Listagem retorna exclusivamente transações do Usuário A
      const listA = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(listA.statusCode).toBe(200);
      expect(listA.body.data).toHaveLength(1);
      expect(listA.body.data[0].id).toBe(txA.id);
      expect(listA.body.data[0].user_id).toBe(userA.id);

      // Tentativa de spoofing via query ?user_id=<userB> bloqueada com 400
      const spoofedQuery = await request(app)
        .get(`/api/transactions?user_id=${userB.id}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(spoofedQuery.statusCode).toBe(400);

      // GET /transactions/:txB como Usuário A -> 404
      const getForeign = await request(app)
        .get(`/api/transactions/${txB.id}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(getForeign.statusCode).toBe(404);

      // PUT /transactions/:txB como Usuário A -> 404
      const putForeign = await request(app)
        .put(`/api/transactions/${txB.id}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ amount: 1.0, description: 'Adulterado por A' });
      expect(putForeign.statusCode).toBe(404);

      // DELETE /transactions/:txB como Usuário A -> 404
      const delForeign = await request(app)
        .delete(`/api/transactions/${txB.id}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(delForeign.statusCode).toBe(404);

      // Confirma que a transação do Usuário B permanece íntegra
      const verifyB = await request(app)
        .get(`/api/transactions/${txB.id}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(verifyB.statusCode).toBe(200);
      expect(verifyB.body.data.amount).toBe(999.9);
      expect(verifyB.body.data.description).toBe('Despesa confidencial do Usuário B');
    });

    it('deve bloquear IDOR cross-tenant de category_id em POST, PUT e POST /batch de transações', async () => {
      // Usuário A tentando criar transação apontando para categoria customizada do Usuário B -> 403
      const createWithForeignCat = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          amount: 50.0,
          date: '2026-11-17',
          category_id: catB.id,
          description: 'Tentativa IDOR category_id'
        });
      expect(createWithForeignCat.statusCode).toBe(403);

      // Usuário A tentando alterar sua própria transação para a categoria do Usuário B -> 403
      const updateWithForeignCat = await request(app)
        .put(`/api/transactions/${txA.id}`)
        .set('Authorization', `Bearer ${tokenA}`)
        .send({ category_id: catB.id });
      expect(updateWithForeignCat.statusCode).toBe(403);

      // Usuário A tentando importar lote contendo categoria do Usuário B -> 403 atômico (zero inserções)
      const batchWithForeignCat = await request(app)
        .post('/api/transactions/batch')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          transactions: [
            { amount: 40.0, date: '2026-11-17', category_id: SYSTEM_CAT_FOOD_ID, description: 'IFOOD OK' },
            { amount: 60.0, date: '2026-11-17', category_id: catB.id, description: 'IDOR LOTE' }
          ]
        });
      expect(batchWithForeignCat.statusCode).toBe(403);

      // Garante que nenhuma linha do lote rejeitado foi gravada
      const listAAfterBatch = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(listAAfterBatch.body.data).toHaveLength(1);

      // Usuário A PODE criar transação vinculada a categoria compartilhada do sistema (user_id IS NULL)
      const createWithSystemCat = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          amount: 75.5,
          date: '2026-11-18',
          category_id: SYSTEM_CAT_FOOD_ID,
          description: 'Restaurante'
        });
      expect(createWithSystemCat.statusCode).toBe(201);
      expect(createWithSystemCat.body.data.user_id).toBe(userA.id);
      expect(createWithSystemCat.body.data.category.name).toBe('Alimentação');
    });

    it('deve impedir que Usuário A acesse/modifique categorias do Usuário B ou altere/exclua categorias do sistema', async () => {
      // Listagem do Usuário A vê categorias do sistema + catA, mas NUNCA catB
      const listCatA = await request(app)
        .get('/api/categories')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(listCatA.statusCode).toBe(200);
      const idsA = listCatA.body.data.map(c => c.id);
      expect(idsA).toContain(SYSTEM_CAT_FOOD_ID);
      expect(idsA).toContain(SYSTEM_CAT_SALARY_ID);
      expect(idsA).toContain(catA.id);
      expect(idsA).not.toContain(catB.id);

      // Query spoofing ?user_id=<userB> rejeitada com 400
      const spoofedCatQuery = await request(app)
        .get(`/api/categories?user_id=${userB.id}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(spoofedCatQuery.statusCode).toBe(400);

      // GET / PUT / DELETE em categoria privada do Usuário B -> 404
      expect(
        (await request(app).get(`/api/categories/${catB.id}`).set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(404);
      expect(
        (await request(app).put(`/api/categories/${catB.id}`).set('Authorization', `Bearer ${tokenA}`).send({ name: 'Hack' })).statusCode
      ).toBe(404);
      expect(
        (await request(app).delete(`/api/categories/${catB.id}`).set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(404);

      // Categorias compartilhadas do sistema (user_id IS NULL): leitura permitida (200), edição/exclusão bloqueadas (404)
      expect(
        (await request(app).get(`/api/categories/${SYSTEM_CAT_FOOD_ID}`).set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(200);
      expect(
        (await request(app).put(`/api/categories/${SYSTEM_CAT_FOOD_ID}`).set('Authorization', `Bearer ${tokenA}`).send({ name: 'Adulterada' })).statusCode
      ).toBe(404);
      expect(
        (await request(app).delete(`/api/categories/${SYSTEM_CAT_FOOD_ID}`).set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(404);

      // Tentativa de forjar user_id no corpo de POST /categories -> 400
      expect(
        (await request(app)
          .post('/api/categories')
          .set('Authorization', `Bearer ${tokenA}`)
          .send({ name: 'Fake Global', type: 'EXPENSE', user_id: null })).statusCode
      ).toBe(400);

      // Confirma que categoria do sistema e catB seguem intactas
      const verifySystem = await request(app)
        .get(`/api/categories/${SYSTEM_CAT_FOOD_ID}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(verifySystem.statusCode).toBe(200);
      expect(verifySystem.body.data.name).toBe('Alimentação');

      const verifyCatB = await request(app)
        .get(`/api/categories/${catB.id}`)
        .set('Authorization', `Bearer ${tokenB}`);
      expect(verifyCatB.statusCode).toBe(200);
      expect(verifyCatB.body.data.name).toBe('Reserva Secreta B');
    });

    it('deve garantir isolamento estrito no portfólio consolidado (/portfolio/consolidated) e no parser de PDF', async () => {
      // Portfólio do Usuário A contém apenas PETR4
      const portA = await request(app)
        .get('/api/portfolio/consolidated')
        .set('Authorization', `Bearer ${tokenA}`);
      expect(portA.statusCode).toBe(200);
      expect(portA.body.data.user_id).toBe(userA.id);
      expect(portA.body.data.positions_count).toBe(1);
      expect(portA.body.data.positions[0].ticker).toBe('PETR4');

      // Portfólio do Usuário B contém apenas HGLG11
      const portB = await request(app)
        .get('/api/portfolio/consolidated')
        .set('Authorization', `Bearer ${tokenB}`);
      expect(portB.statusCode).toBe(200);
      expect(portB.body.data.user_id).toBe(userB.id);
      expect(portB.body.data.positions_count).toBe(1);
      expect(portB.body.data.positions[0].ticker).toBe('HGLG11');

      // Tentativa de spoofing ?user_id=<userB> -> 400
      const spoofedPort = await request(app)
        .get(`/api/portfolio/consolidated?user_id=${userB.id}`)
        .set('Authorization', `Bearer ${tokenA}`);
      expect(spoofedPort.statusCode).toBe(400);

      // Parser PDF como Usuário A utiliza categorias do sistema/próprias e jamais expõe categoria de B
      const pdfRes = await request(app)
        .post('/api/transactions/parse-pdf')
        .set('Authorization', `Bearer ${tokenA}`)
        .send({
          raw_text: '05/11/2026 IFOOD *RESTAURANTE -49,90',
          document_type: 'BANK_STATEMENT',
          reference_year: 2026
        });
      expect(pdfRes.statusCode).toBe(200);
      expect(pdfRes.body.data.transactions).toHaveLength(1);
      expect(pdfRes.body.data.transactions[0].suggested_category_id).toBe(SYSTEM_CAT_FOOD_ID);
      expect(pdfRes.body.data.transactions[0].suggested_category_id).not.toBe(catB.id);
    });

    it('deve aplicar RLS diretamente na camada do cliente Supabase mesmo sem filtros explícitos de controller', async () => {
      const clientA = getSupabaseClient({ headers: { authorization: `Bearer ${tokenA}` } });
      const adminClient = getSupabaseAdminClient();

      // 1. users: Cliente A vê apenas seu próprio perfil e não consegue sobrescrever perfil de B
      const { data: visibleUsers } = await clientA.from('users').select('*');
      expect(visibleUsers.every(u => u.id === userA.id)).toBe(true);
      expect(visibleUsers.find(u => u.id === userB.id)).toBeUndefined();

      const { error: upsertForeignUserErr } = await clientA
        .from('users')
        .upsert({ id: userB.id, email: 'hacked@personalcontroller.app' }, { onConflict: 'id' });
      expect(upsertForeignUserErr?.code).toBe('42501');

      // 2. categories: Cliente A não pode inserir categoria global (user_id: null) nem alterar/excluir sistema ou catB
      const { error: insertSystemCatErr } = await clientA
        .from('categories')
        .insert([{ user_id: null, name: 'Sistema Forjado', type: 'EXPENSE' }]);
      expect(insertSystemCatErr?.code).toBe('42501');

      const { data: deletedSystemCat } = await clientA
        .from('categories')
        .delete()
        .eq('id', SYSTEM_CAT_FOOD_ID);
      expect(deletedSystemCat).toEqual([]);

      // 3. transactions: Cliente A não vê nem exclui txB, e não pode inserir para userB ou com catB
      const { data: allVisibleTx } = await clientA.from('transactions').select('*');
      expect(allVisibleTx.every(t => t.user_id === userA.id)).toBe(true);

      const { error: insertForBErr } = await clientA
        .from('transactions')
        .insert([{ user_id: userB.id, amount: 100, date: '2026-11-20' }]);
      expect(insertForBErr?.code).toBe('42501');

      const { error: insertWithForeignCatErr } = await clientA
        .from('transactions')
        .insert([{ user_id: userA.id, category_id: catB.id, amount: 100, date: '2026-11-20' }]);
      expect(insertWithForeignCatErr?.code).toBe('42501');

      // 4. portfolio_positions: Cliente A vê apenas suas próprias posições e não pode inserir para userB
      const { data: visiblePositions } = await clientA.from('portfolio_positions').select('*');
      expect(visiblePositions).toHaveLength(1);
      expect(visiblePositions[0].user_id).toBe(userA.id);

      const { error: insertForeignPosErr } = await clientA
        .from('portfolio_positions')
        .insert([{ user_id: userB.id, asset_id: ASSET_PETR4_ID, quantity: 999, average_price: 1 }]);
      expect(insertForeignPosErr?.code).toBe('42501');

      // 5. assets: leitura permitida para Cliente A; mutação bloqueada para Cliente A e permitida ao service_role (admin)
      const { data: assetsList } = await clientA.from('assets').select('*');
      expect(assetsList.length).toBeGreaterThanOrEqual(2);

      const { error: insertAssetUserErr } = await clientA
        .from('assets')
        .insert([{ ticker: 'FAKE4', name: 'Fake', asset_type: 'STOCK', current_price: 1 }]);
      expect(insertAssetUserErr?.code).toBe('42501');

      const { error: updateAssetAdminErr } = await adminClient
        .from('assets')
        .update({ current_price: 41.25 })
        .eq('id', ASSET_PETR4_ID);
      expect(updateAssetAdminErr).toBeNull();
    });

    it('deve retornar 400 para identificadores (:id) fora do padrão UUID evitando vazamento de erros de banco', async () => {
      expect(
        (await request(app).get('/api/transactions/not-a-valid-uuid').set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(400);
      expect(
        (await request(app).put('/api/transactions/not-a-valid-uuid').set('Authorization', `Bearer ${tokenA}`).send({ amount: 10 })).statusCode
      ).toBe(400);
      expect(
        (await request(app).delete('/api/transactions/not-a-valid-uuid').set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(400);
      expect(
        (await request(app).get('/api/categories/not-a-valid-uuid').set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(400);
      expect(
        (await request(app).put('/api/categories/not-a-valid-uuid').set('Authorization', `Bearer ${tokenA}`).send({ name: 'X' })).statusCode
      ).toBe(400);
      expect(
        (await request(app).delete('/api/categories/not-a-valid-uuid').set('Authorization', `Bearer ${tokenA}`)).statusCode
      ).toBe(400);
    });

    it('deve emitir cabeçalhos Cache-Control: private, no-store e Vary: Authorization em endpoints autenticados', async () => {
      const endpoints = [
        '/api/auth/me',
        '/api/categories',
        '/api/transactions',
        '/api/portfolio/consolidated'
      ];

      for (const endpoint of endpoints) {
        const res = await request(app)
          .get(endpoint)
          .set('Authorization', `Bearer ${tokenA}`);
        expect(res.statusCode).toBe(200);
        expect(res.headers['cache-control']).toBe('private, no-store');
        expect(String(res.headers['vary'] || '')).toContain('Authorization');
      }
    });
  });
});
