const { getSupabaseClient } = require('../lib/supabase');
const { isValidUuid } = require('../middlewares/auth.middleware');
const {
  createCategorySchema,
  updateCategorySchema,
  listCategoriesQuerySchema,
  sanitizeCategory
} = require('../schemas/categories.schema');

function getAuthenticatedUserId(req) {
  const userId = req?.user?.id;
  return isValidUuid(userId) ? userId.trim() : null;
}

function formatZodIssues(issues) {
  return issues.map(i => {
    if (i.code === 'unrecognized_keys') {
      return {
        field: i.keys.join(', '),
        message: `Campos não permitidos (Mass Assignment detectado): ${i.keys.join(', ')}`
      };
    }
    return { field: i.path.join('.'), message: i.message };
  });
}

async function listCategories(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const queryValidation = listCategoriesQuerySchema.safeParse(req.query || {});
    if (!queryValidation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Parâmetros de consulta inválidos',
        errors: formatZodIssues(queryValidation.error.issues)
      });
    }

    const supabase = getSupabaseClient(req);
    // AuthZ (SEC-06): Lista exclusivamente categorias de sistema (user_id IS NULL) e do usuário autenticado
    let query = supabase
      .from('categories')
      .select('*')
      .or(`user_id.is.null,user_id.eq.${userId}`);

    if (queryValidation.data.type) {
      const type = queryValidation.data.type.toUpperCase();
      if (!['INCOME', 'EXPENSE'].includes(type)) {
        return res.status(400).json({
          status: 'error',
          message: "Parâmetro 'type' deve ser 'INCOME' ou 'EXPENSE'"
        });
      }
      query = query.eq('type', type);
    }

    const { data, error } = await query.order('name', { ascending: true });

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    const sanitized = (data || [])
      .filter(cat => cat && (cat.user_id === null || cat.user_id === undefined || cat.user_id === userId))
      .map(sanitizeCategory);
    return res.status(200).json({ status: 'ok', count: sanitized.length, data: sanitized });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function getCategoryById(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ status: 'error', message: 'Identificador (id) da categoria deve ser um UUID válido' });
    }

    const supabase = getSupabaseClient(req);

    // AuthZ (SEC-06): Permite consultar exclusivamente categorias do sistema ou do próprio usuário
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .eq('id', id)
      .or(`user_id.is.null,user_id.eq.${userId}`)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    if (!data || (data.user_id !== null && data.user_id !== undefined && data.user_id !== userId)) {
      return res.status(404).json({ status: 'error', message: 'Categoria não encontrada' });
    }

    return res.status(200).json({ status: 'ok', data: sanitizeCategory(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function createCategory(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const validation = createCategorySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Dados inválidos para criação da categoria',
        errors: formatZodIssues(validation.error.issues)
      });
    }

    const supabase = getSupabaseClient(req);
    // AuthZ (SEC-06): Categoria customizada pertence estritamente ao req.user.id autenticado
    const payload = {
      ...validation.data,
      user_id: userId
    };

    const { data, error } = await supabase
      .from('categories')
      .insert([payload])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    return res.status(201).json({ status: 'ok', data: sanitizeCategory(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function updateCategory(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ status: 'error', message: 'Identificador (id) da categoria deve ser um UUID válido' });
    }

    const validation = updateCategorySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Dados inválidos para atualização da categoria',
        errors: formatZodIssues(validation.error.issues)
      });
    }

    if (Object.keys(validation.data).length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'Nenhum campo fornecido para atualização'
      });
    }

    const supabase = getSupabaseClient(req);

    // AuthZ (SEC-06): Impede edição de categorias do sistema (user_id IS NULL) ou de terceiros
    const { data, error } = await supabase
      .from('categories')
      .update(validation.data)
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    if (!data) {
      return res.status(404).json({ status: 'error', message: 'Categoria não encontrada ou você não tem permissão para editá-la' });
    }

    return res.status(200).json({ status: 'ok', data: sanitizeCategory(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function deleteCategory(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ status: 'error', message: 'Identificador (id) da categoria deve ser um UUID válido' });
    }

    const supabase = getSupabaseClient(req);

    // AuthZ (SEC-06): Impede exclusão de categorias do sistema (user_id IS NULL) ou de terceiros
    const { data, error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    if (!data) {
      return res.status(404).json({ status: 'error', message: 'Categoria não encontrada ou você não tem permissão para excluí-la' });
    }

    return res.status(200).json({ status: 'ok', message: 'Categoria excluída com sucesso', data: sanitizeCategory(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

module.exports = {
  listCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory
};
