// Arquivo: cliente compartilhado de conexão com o banco de dados no Supabase.
// Task: S1-60 (configuração do cliente Supabase, tabelas e repositórios de grupos).
// Rubrica: Supabase e Arquitetura Next.js/TS.

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// No Next.js, o prefixo NEXT_PUBLIC_ é obrigatório para variáveis lidas no navegador
// (Client Components). A chave usada aqui é a anon key pública (e nunca a service_role):
// ela pode ir ao bundle do front-end porque o controle de acesso real fica no Postgres via
// Row Level Security (RLS). Enquanto o login do HabitUs ainda é local e não usa Supabase Auth,
// as tabelas operam com políticas RLS provisórias (dev_*) liberadas para o papel anon.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Falha logo na carga do módulo com erro explícito se o .env.local não estiver configurado,
// evitando falhas silenciosas ou erros genéricos de rede durante o uso das telas.
if (!supabaseUrl) {
  throw new Error('A variável de ambiente NEXT_PUBLIC_SUPABASE_URL não foi definida.');
}

if (!supabaseAnonKey) {
  throw new Error('A variável de ambiente NEXT_PUBLIC_SUPABASE_ANON_KEY não foi definida.');
}

// Instância única reutilizada por todos os repositórios em src/data/.
export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);
export default supabase;
