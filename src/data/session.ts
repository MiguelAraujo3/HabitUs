import supabase from '../lib/supabase';

export interface SessaoUsuario {
  userId: string;
}
export async function obterSessao(): Promise<SessaoUsuario | null> {
  const { data } = await supabase.auth.getSession();
  return data.session ? { userId: data.session.user.id } : null;
} 

export async function encerrarSessao(): Promise<void> {
  await supabase.auth.signOut();
}