const { getSupabaseClient } = require('../lib/supabase');
const { isValidUuid } = require('../middlewares/auth.middleware');
const {
  createTransactionSchema,
  updateTransactionSchema,
  parsePdfStatementSchema,
  batchCreateTransactionsSchema,
  listTransactionsQuerySchema,
  sanitizeTransaction
} = require('../schemas/transactions.schema');
const { parsePdfStatement } = require('../services/pdfParser.service');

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

/**
 * SEC-06 (Anti-IDOR cross-tenant):
 * Garante que todos os `category_id` informados pertençam ao usuário autenticado
 * (`user_id = req.user.id`) ou sejam categorias compartilhadas do sistema (`user_id IS NULL`).
 */
async function assertAccessibleCategories(supabase, userId, categoryIds = []) {
  const uniqueIds = [...new Set(categoryIds.filter(Boolean))];
  if (uniqueIds.length === 0) {
    return { ok: true };
  }

  let catQuery = supabase
    .from('categories')
    .select('id, user_id');

  if (typeof catQuery.in === 'function') {
    catQuery = catQuery.in('id', uniqueIds);
  }

  const { data, error } = typeof catQuery.or === 'function'
    ? await catQuery.or(`user_id.is.null,user_id.eq.${userId}`)
    : await catQuery.eq('user_id', userId);

  if (error) {
    return { ok: false, status: 500, message: error.message };
  }

  const accessibleIds = new Set(
    (data || [])
      .filter(cat => cat && (cat.user_id === null || cat.user_id === undefined || cat.user_id === userId))
      .map(cat => cat.id)
  );

  const forbiddenIds = uniqueIds.filter(cid => !accessibleIds.has(cid));
  if (forbiddenIds.length > 0) {
    return {
      ok: false,
      status: 403,
      message: 'Categoria não encontrada ou sem permissão de acesso para o usuário autenticado'
    };
  }

  return { ok: true };
}

async function listTransactions(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const queryValidation = listTransactionsQuerySchema.safeParse(req.query || {});
    if (!queryValidation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Parâmetros de consulta inválidos',
        errors: formatZodIssues(queryValidation.error.issues)
      });
    }

    const { start_date, end_date, category_id, limit: rawLimit, offset: rawOffset } = queryValidation.data;
    const supabase = getSupabaseClient(req);
    let query = supabase
      .from('transactions')
      .select('*, category:categories(id, name, type, color, icon)')
      .eq('user_id', userId);

    // Filtros por período
    if (start_date) {
      query = query.gte('date', start_date);
    }
    if (end_date) {
      query = query.lte('date', end_date);
    }

    // Filtro por categoria
    if (category_id) {
      query = query.eq('category_id', category_id);
    }

    // Paginação
    const limit = Math.min(rawLimit ?? 50, 100);
    const offset = Math.max(rawOffset ?? 0, 0);

    query = query
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error } = await query;

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    const sanitized = (data || [])
      .filter(tx => tx && (!tx.user_id || tx.user_id === userId))
      .map(sanitizeTransaction);
    return res.status(200).json({
      status: 'ok',
      count: sanitized.length,
      limit,
      offset,
      data: sanitized
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function getTransactionById(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ status: 'error', message: 'Identificador (id) da transação deve ser um UUID válido' });
    }

    const supabase = getSupabaseClient(req);

    const { data, error } = await supabase
      .from('transactions')
      .select('*, category:categories(id, name, type, color, icon)')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    if (!data || (data.user_id && data.user_id !== userId)) {
      return res.status(404).json({ status: 'error', message: 'Transação não encontrada' });
    }

    return res.status(200).json({ status: 'ok', data: sanitizeTransaction(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function createTransaction(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const validation = createTransactionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Dados inválidos para criação da transação',
        errors: formatZodIssues(validation.error.issues)
      });
    }

    const supabase = getSupabaseClient(req);

    // AuthZ (SEC-06): Valida propriedade da categoria (sistema ou do próprio usuário)
    if (validation.data.category_id) {
      const catCheck = await assertAccessibleCategories(supabase, userId, [validation.data.category_id]);
      if (!catCheck.ok) {
        return res.status(catCheck.status).json({ status: 'error', message: catCheck.message });
      }
    }

    // AuthZ (SEC-06): Vincula estritamente a transação ao req.user.id autenticado
    const payload = {
      ...validation.data,
      user_id: userId
    };

    const { data, error } = await supabase
      .from('transactions')
      .insert([payload])
      .select('*, category:categories(id, name, type, color, icon)')
      .single();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    return res.status(201).json({ status: 'ok', data: sanitizeTransaction(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

/**
 * POST /transactions/parse-pdf (E07.T01)
 * Extrai e classifica transações de um Extrato Bancário ou Fatura de Cartão em PDF,
 * vinculando automaticamente às categorias do usuário autenticado (req.user.id).
 */
async function parsePdfTransactions(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const validation = parsePdfStatementSchema.safeParse(req.body || {});

    if (!validation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Dados inválidos para extração de PDF',
        errors: formatZodIssues(validation.error.issues)
      });
    }

    const { pdf_base64, raw_text } = validation.data;
    if ((!pdf_base64 || !String(pdf_base64).trim()) && (!raw_text || !String(raw_text).trim())) {
      return res.status(400).json({
        status: 'error',
        message: 'É necessário fornecer pdf_base64 ou raw_text para extração de transações'
      });
    }

    let userCategories = [];
    try {
      const supabase = getSupabaseClient(req);
      const catQuery = supabase
        .from('categories')
        .select('id, name, type, user_id');
      const { data: cats } = typeof catQuery.or === 'function'
        ? await catQuery.or(`user_id.is.null,user_id.eq.${userId}`)
        : await catQuery.eq('user_id', userId);
      if (Array.isArray(cats)) {
        userCategories = cats.filter(
          c => c && (c.user_id === null || c.user_id === undefined || c.user_id === userId)
        );
      }
    } catch (_) {
      userCategories = [];
    }

    const parsedData = parsePdfStatement(validation.data, { userCategories });

    return res.status(200).json({
      status: 'ok',
      data: parsedData
    });
  } catch (err) {
    const statusCode = err.status || 400;
    return res.status(statusCode).json({
      status: 'error',
      message: err.message || 'Falha ao processar o arquivo PDF'
    });
  }
}

/**
 * POST /transactions/batch (E07.T01)
 * Persiste em lote uma lista de transações extraídas/conciliadas para o usuário autenticado (req.user.id).
 */
async function createBatchTransactions(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const validation = batchCreateTransactionsSchema.safeParse(req.body || {});

    if (!validation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Dados inválidos para importação em lote de transações',
        errors: formatZodIssues(validation.error.issues)
      });
    }

    const supabase = getSupabaseClient(req);

    // AuthZ (SEC-06): Bloqueia atomicamente o lote se qualquer item referenciar categoria de terceiro
    const categoryIds = validation.data.transactions.map(tx => tx.category_id).filter(Boolean);
    if (categoryIds.length > 0) {
      const catCheck = await assertAccessibleCategories(supabase, userId, categoryIds);
      if (!catCheck.ok) {
        return res.status(catCheck.status).json({ status: 'error', message: catCheck.message });
      }
    }

    const rowsToInsert = validation.data.transactions.map(tx => ({
      ...tx,
      is_automated: tx.is_automated !== undefined ? tx.is_automated : true,
      user_id: userId
    }));

    const insertQuery = supabase
      .from('transactions')
      .insert(rowsToInsert)
      .select('*, category:categories(id, name, type, color, icon)');

    const result = typeof insertQuery.single === 'function' && rowsToInsert.length === 1
      ? await insertQuery.single()
      : await insertQuery;

    if (result.error) {
      return res.status(500).json({ status: 'error', message: result.error.message });
    }

    const rawRows = Array.isArray(result.data)
      ? result.data
      : (result.data ? [result.data] : rowsToInsert);

    const sanitized = rawRows.map(sanitizeTransaction);

    return res.status(201).json({
      status: 'ok',
      count: sanitized.length,
      data: sanitized
    });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function updateTransaction(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ status: 'error', message: 'Identificador (id) da transação deve ser um UUID válido' });
    }

    const validation = updateTransactionSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        status: 'error',
        message: 'Dados inválidos para atualização da transação',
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

    // AuthZ (SEC-06): Valida propriedade da categoria caso esteja sendo alterada
    if (validation.data.category_id) {
      const catCheck = await assertAccessibleCategories(supabase, userId, [validation.data.category_id]);
      if (!catCheck.ok) {
        return res.status(catCheck.status).json({ status: 'error', message: catCheck.message });
      }
    }

    // AuthZ (SEC-06): Atualiza somente transação do usuário autenticado
    const { data, error } = await supabase
      .from('transactions')
      .update(validation.data)
      .eq('id', id)
      .eq('user_id', userId)
      .select('*, category:categories(id, name, type, color, icon)')
      .maybeSingle();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    if (!data) {
      return res.status(404).json({ status: 'error', message: 'Transação não encontrada para atualização' });
    }

    return res.status(200).json({ status: 'ok', data: sanitizeTransaction(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

async function deleteTransaction(req, res) {
  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return res.status(401).json({ status: 'error', message: 'Usuário não autenticado' });
    }

    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({ status: 'error', message: 'Identificador (id) da transação deve ser um UUID válido' });
    }

    const supabase = getSupabaseClient(req);

    // AuthZ (SEC-06): Exclui somente transação do usuário autenticado
    const { data, error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .maybeSingle();

    if (error) {
      return res.status(500).json({ status: 'error', message: error.message });
    }

    if (!data) {
      return res.status(404).json({ status: 'error', message: 'Transação não encontrada para exclusão' });
    }

    return res.status(200).json({ status: 'ok', message: 'Transação excluída com sucesso', data: sanitizeTransaction(data) });
  } catch (err) {
    return res.status(500).json({ status: 'error', message: err.message });
  }
}

module.exports = {
  listTransactions,
  getTransactionById,
  createTransaction,
  parsePdfTransactions,
  createBatchTransactions,
  updateTransaction,
  deleteTransaction
};
