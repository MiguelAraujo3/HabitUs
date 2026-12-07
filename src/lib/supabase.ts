import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl) {
  throw new Error('A variável de ambiente NEXT_PUBLIC_SUPABASE_URL não foi definida.');
}

if (!supabaseAnonKey) {
  throw new Error('A variável de ambiente NEXT_PUBLIC_SUPABASE_ANON_KEY não foi definida.');
}
// guardando a sessão em cookies, para proteção de rotas no servidor
export const supabase: SupabaseClient = createBrowserClient(supabaseUrl, supabaseAnonKey);
export default supabase;