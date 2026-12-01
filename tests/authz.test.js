const supabaseLib = require('../src/lib/supabase');
const { requireAuth, requireRole, optionalAuth, isValidUuid } = require('../src/middlewares/auth.middleware');

describe('Middleware de Autenticação e Autorização (SEC-03 & SEC-06)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('requireAuth', () => {
    let req, res, next;

    beforeEach(() => {
      req = {
        headers: {}
      };
      res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      next = jest.fn();
    });

    it('deve retornar 401 quando o cabeçalho Authorization estiver ausente', async () => {
      await requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        status: 'error',
        message: expect.stringContaining('ausente ou inválido')
      }));
      expect(next).not.toHaveBeenCalled();
    });

    it('deve retornar 401 quando o cabeçalho não começar com "Bearer "', async () => {
      req.headers.authorization = 'Basic dXNlcjpwYXNz';
      await requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('deve retornar 401 quando o token após Bearer estiver em branco', async () => {
      req.headers.authorization = 'Bearer   ';
      await requireAuth(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        status: 'error',
        message: expect.stringContaining('não fornecido')
      }));
      expect(next).not.toHaveBeenCalled();
    });

    it('deve retornar 401 quando o JWT retornar user.id inválido/malformado (prevenção de injeção PostgREST — SEC-06)', async () => {
      jest.spyOn(supabaseLib, 'getSupabaseClient').mockReturnValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: '11111111-1111-4111-8111-111111111111,id.neq.0', email: 'attacker@exemplo.com' } },
            error: null
          })
        }
      });

      req.headers.authorization = 'Bearer forged_filter_token'; // allowlist-secret
      await requireAuth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
      expect(req.user).toBeUndefined();
    });

    it('deve retornar 401 com segurança caso getUser retorne data nulo sem lançar exceção 500 (SEC-06)', async () => {
      jest.spyOn(supabaseLib, 'getSupabaseClient').mockReturnValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: null,
            error: null
          })
        }
      });

      req.headers.authorization = 'Bearer null_data_token'; // allowlist-secret
      await requireAuth(req, res, next);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });
  });

  describe('requireRole (RBAC AuthZ)', () => {
    let req, res, next;

    beforeEach(() => {
      req = {};
      res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis()
      };
      next = jest.fn();
    });

    it('deve retornar 401 se req.user não existir', () => {
      const middleware = requireRole('admin');
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('deve retornar 401 se req.user.id não for um UUID válido (SEC-06)', () => {
      req.user = {
        id: 'not-a-uuid',
        app_metadata: { role: 'admin' }
      };
      const middleware = requireRole('admin');
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(next).not.toHaveBeenCalled();
    });

    it('deve retornar 403 se o usuário não tiver a role exigida', () => {
      req.user = {
        id: '11111111-1111-1111-1111-111111111111',
        app_metadata: { role: 'user' }
      };
      const middleware = requireRole('admin');
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        status: 'error',
        message: expect.stringContaining('Acesso negado: permissões insuficientes')
      }));
      expect(next).not.toHaveBeenCalled();
    });

    it('deve bloquear escalada de privilégio via user_metadata.role (editável pelo cliente — SEC-06)', () => {
      req.user = {
        id: '11111111-1111-1111-1111-111111111111',
        app_metadata: {},
        user_metadata: { role: 'admin' }
      };
      const middleware = requireRole('admin');
      middleware(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
      expect(next).not.toHaveBeenCalled();
    });

    it('deve chamar next() se o usuário tiver a role permitida em app_metadata', () => {
      req.user = {
        id: '11111111-1111-1111-1111-111111111111',
        app_metadata: { role: 'admin' }
      };
      const middleware = requireRole(['admin', 'superadmin']);
      middleware(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(res.status).not.toHaveBeenCalled();
    });
  });

  describe('optionalAuth & isValidUuid', () => {
    let req, res, next;

    beforeEach(() => {
      req = { headers: {} };
      res = {};
      next = jest.fn();
    });

    it('deve chamar next() e prosseguir normalmente se não houver cabeçalho Authorization', async () => {
      await optionalAuth(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(req.user).toBeUndefined();
    });

    it('não deve popular req.user se o token retornar user.id inválido (SEC-06)', async () => {
      jest.spyOn(supabaseLib, 'getSupabaseClient').mockReturnValue({
        auth: {
          getUser: jest.fn().mockResolvedValue({
            data: { user: { id: 'malicious,filter', email: 'x@exemplo.com' } },
            error: null
          })
        }
      });

      req.headers.authorization = 'Bearer suspicious_token'; // allowlist-secret
      await optionalAuth(req, res, next);
      expect(next).toHaveBeenCalledTimes(1);
      expect(req.user).toBeUndefined();
      expect(isValidUuid('11111111-1111-1111-1111-111111111111')).toBe(true);
      expect(isValidUuid('malicious,filter')).toBe(false);
    });
  });
});
