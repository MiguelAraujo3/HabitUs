import supabase from '../lib/supabase';

export interface SessaoUsuario {
  userId: string;
  email: string | null;
}

export async function obterSessao(): Promise<SessaoUsuario | null> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    throw error;
  }

  return data.session
    ? { userId: data.session.user.id,
        email: data.session.user.email ?? null,
     }
    : null;
}

export async function encerrarSessao(): Promise<void> {
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}