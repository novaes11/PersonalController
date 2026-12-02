const { getSupabaseClient } = require('../lib/supabase');

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value) {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

/**
 * Middleware para proteger rotas autenticadas.
 * Valida o JWT enviado no cabeçalho Authorization com o Supabase Auth
 * e assegura que o identificador do usuário autenticado seja um UUID íntegro (SEC-06).
 */
async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        status: 'error',
        message: 'Token de autenticação ausente ou inválido. Formato esperado: Bearer <jwt>'
      });
    }

    const jwt = authHeader.slice(7).trim();
    if (!jwt) {
      return res.status(401).json({
        status: 'error',
        message: 'Token de autenticação não fornecido'
      });
    }

    const supabase = getSupabaseClient(req);
    const authRes = await supabase.auth.getUser(jwt);
    const user = authRes?.data?.user;
    const error = authRes?.error;

    if (error || !user || !isValidUuid(user.id)) {
      return res.status(401).json({
        status: 'error',
        message: 'Sessão expirada ou token inválido'
      });
    }

    req.user = user;
    req.userId = user.id;

    // SEC-06: Impede cache compartilhado em proxies/CDNs (Vercel Edge) de respostas privadas por usuário
    if (typeof res.setHeader === 'function') {
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Vary', 'Authorization');
    }

    return next();
  } catch (err) {
    return res.status(500).json({
      status: 'error',
      message: 'Erro interno ao validar credenciais de autenticação'
    });
  }
}

/**
 * Middleware de Autorização (AuthZ) baseado em Roles (RBAC).
 * Exige que req.user esteja autenticado e contenha uma das roles permitidas
 * exclusivamente em `app_metadata` (controlado pelo servidor; nunca `user_metadata`).
 * @param {string|string[]} roles 
 */
function requireRole(roles = []) {
  const allowed = Array.isArray(roles) ? roles : [roles];
  return (req, res, next) => {
    if (!req.user || !isValidUuid(req.user.id)) {
      return res.status(401).json({
        status: 'error',
        message: 'Autenticação necessária para esta operação'
      });
    }

    // SEC-06: Nunca confiar em user_metadata.role (editável pelo próprio cliente no Supabase Auth)
    const userRole = req.user.app_metadata?.role || 'user';
    if (!allowed.includes(userRole)) {
      return res.status(403).json({
        status: 'error',
        message: 'Acesso negado: permissões insuficientes para este recurso'
      });
    }

    return next();
  };
}

/**
 * Middleware opcional de autenticação.
 * Não bloqueia caso o token não exista, mas popula req.user se um JWT válido for enviado.
 */
async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const jwt = authHeader.slice(7).trim();
      if (jwt) {
        const supabase = getSupabaseClient(req);
        const authRes = await supabase.auth.getUser(jwt);
        const user = authRes?.data?.user;
        if (user && isValidUuid(user.id)) {
          req.user = user;
          req.userId = user.id;
        }
      }
    }
    return next();
  } catch {
    return next();
  }
}

module.exports = {
  requireAuth,
  requireRole,
  optionalAuth,
  isValidUuid
};
