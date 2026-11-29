// Converte o erro devolvido pelo Supabase em um Error com mensagem em português e código,
// no mesmo estilo dos erros de data/users.ts (ErroComCodigo).
import type { ErroComCodigo } from './users';

// Só o que usamos do erro do Supabase (PostgrestError tem esses campos).
export interface ErroSupabase {
  message: string;
  code?: string;
}

// Códigos do Postgres que costumam aparecer: https://www.postgresql.org/docs/current/errcodes-appendix.html
const ERROS_CONHECIDOS: Record<string, { codigo: string; mensagem: string }> = {
  '23505': { codigo: 'CONFLICT', mensagem: 'Este registro já existe.' },
  '23503': { codigo: 'NOT_FOUND', mensagem: 'Um registro relacionado não foi encontrado.' },
  '23502': { codigo: 'VALIDATION_ERROR', mensagem: 'Falta um dado obrigatório.' },
  '23514': { codigo: 'VALIDATION_ERROR', mensagem: 'Os dados não passaram nas regras de validação do banco.' },
  '42501': { codigo: 'FORBIDDEN', mensagem: 'Sem permissão para esta operação (confira o RLS e as policies da tabela).' },
};

// "acao" completa a frase "Não foi possível ...", por exemplo: "criar o hábito".
export function erroDoBanco(erro: ErroSupabase, acao: string): ErroComCodigo {
  const conhecido = erro.code ? ERROS_CONHECIDOS[erro.code] : undefined;
  const detalhe = conhecido?.mensagem ?? 'Falha ao acessar o banco de dados.';
  const resultado: ErroComCodigo = new Error(
    `Não foi possível ${acao}. ${detalhe} (${erro.message})`,
    { cause: erro }
  );
  resultado.code = conhecido?.codigo ?? 'DATABASE_ERROR';
  return resultado;
}
