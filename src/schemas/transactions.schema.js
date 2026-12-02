const { z } = require('zod');

// Schema estrito de criação de transação (SEC-04: Mass Assignment Protection)
// O campo user_id foi intencionalmente removido do input do cliente para evitar spoofing.
const createTransactionSchema = z.object({
  category_id: z.string().uuid('category_id deve ser um UUID válido').optional().nullable(),
  amount: z.coerce.number({ required_error: 'O valor da transação (amount) é obrigatório' })
    .positive('O valor da transação deve ser positivo e maior que zero'),
  date: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'A data deve estar no formato AAAA-MM-DD')
    .optional(),
  description: z.string().max(255, 'A descrição deve ter no máximo 255 caracteres').optional().nullable(),
  is_automated: z.boolean().optional().default(false)
}).strict({
  message: 'Campos adicionais não permitidos na criação de transação (Mass Assignment bloqueado)'
});

// Schema estrito de atualização de transação (SEC-04: Mass Assignment Protection)
const updateTransactionSchema = z.object({
  category_id: z.string().uuid('category_id deve ser um UUID válido').optional().nullable(),
  amount: z.coerce.number()
    .positive('O valor da transação deve ser positivo e maior que zero')
    .optional(),
  date: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'A data deve estar no formato AAAA-MM-DD')
    .optional(),
  description: z.string().max(255, 'A descrição deve ter no máximo 255 caracteres').optional().nullable(),
  is_automated: z.boolean().optional()
}).strict({
  message: 'Campos adicionais não permitidos na atualização de transação (Mass Assignment bloqueado)'
});

// Schema estrito para extração de transações de Extrato/Fatura em PDF (E07.T01 & SEC-04)
const parsePdfStatementSchema = z.object({
  pdf_base64: z.string().max(7_000_000, 'Payload Base64 excede o tamanho máximo permitido').optional().nullable(),
  raw_text: z.string().max(1_000_000, 'Texto bruto excede o tamanho máximo permitido').optional().nullable(),
  file_name: z.string().max(120, 'O nome do arquivo deve ter no máximo 120 caracteres').optional().default('extrato.pdf'),
  document_type: z.enum(['AUTO', 'BANK_STATEMENT', 'CREDIT_CARD_INVOICE']).optional().default('AUTO'),
  reference_year: z.coerce.number().int().min(2000).max(2100).optional()
}).strict({
  message: 'Campos adicionais não permitidos no parser de PDF (Mass Assignment bloqueado)'
});

// Schema estrito de item individual em importação em lote de PDF (is_automated = true por padrão)
const batchTransactionItemSchema = createTransactionSchema.extend({
  is_automated: z.boolean().optional().default(true)
}).strict({
  message: 'Campos adicionais não permitidos no item de transação em lote (Mass Assignment bloqueado)'
});

// Schema estrito para confirmação e criação em lote de transações extraídas de PDF (E07.T01 & SEC-04)
const batchCreateTransactionsSchema = z.object({
  transactions: z.array(batchTransactionItemSchema)
    .min(1, 'A lista de transações para importação em lote não pode estar vazia')
    .max(200, 'O limite máximo por lote de importação é de 200 transações')
}).strict({
  message: 'Campos adicionais não permitidos na importação em lote (Mass Assignment bloqueado)'
});

// Schema estrito para parâmetros de consulta na listagem de transações (SEC-04 & SEC-06)
// Rejeita tentativa de spoofing via ?user_id=... ou parâmetros arbitrários.
const listTransactionsQuerySchema = z.object({
  start_date: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'start_date deve estar no formato AAAA-MM-DD')
    .optional(),
  end_date: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'end_date deve estar no formato AAAA-MM-DD')
    .optional(),
  category_id: z.string().uuid('category_id deve ser um UUID válido').optional(),
  limit: z.coerce.number().int().min(1, 'limit deve ser um inteiro positivo').optional(),
  offset: z.coerce.number().int().min(0, 'offset deve ser um inteiro maior ou igual a zero').optional()
}).strict({
  message: 'Parâmetros de consulta não permitidos na listagem de transações (Mass Assignment bloqueado)'
});

// Sanitizador de resposta de transação para evitar vazamento de metadados internos
function sanitizeTransaction(tx) {
  if (!tx) return null;
  return {
    id: tx.id,
    user_id: tx.user_id,
    category_id: tx.category_id ?? null,
    amount: tx.amount,
    date: tx.date,
    description: tx.description ?? null,
    is_automated: tx.is_automated ?? false,
    created_at: tx.created_at,
    category: tx.category ? {
      id: tx.category.id,
      name: tx.category.name,
      type: tx.category.type,
      color: tx.category.color ?? null,
      icon: tx.category.icon ?? null
    } : null
  };
}

module.exports = {
  createTransactionSchema,
  updateTransactionSchema,
  parsePdfStatementSchema,
  batchCreateTransactionsSchema,
  listTransactionsQuerySchema,
  sanitizeTransaction
};
