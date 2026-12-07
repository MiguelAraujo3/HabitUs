import supabase from '../lib/supabase'
import {
  getUserById,
  type Usuario,
  type ErroComCodigo,
} from './users';

import {  obterSessao,  encerrarSessao, type SessaoUsuario } from './session';

export interface PerfilPublico {
  id: string;
  name: string;
  username: string;
  email: string;
  profileDescription: string;
  createdAt: string;
}
function criarErro(mensagem: string, codigo: string): ErroComCodigo {
  const erro: ErroComCodigo = new Error(mensagem);
  erro.code = codigo;
  return erro
}
export async function entrar(email: string, password: string): Promise<PerfilPublico> {
  if (
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    !password
  ) {
    throw criarErro('Informe o usuário ou e-mail e a senha.', 'VALIDATION_ERROR');
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) {
    if (error.code === 'invalid_credentials'){
      throw criarErro('E-mail ou senha incorretos', 'UNAUTHORIZED');
    }
    if (error.code === 'email_not_confirmed') {
      throw criarErro('Confirme seu e-mail antes de entrar.', 'UNAUTHORIZED');
    }
    throw criarErro(error.message, 'AUTH_ERROR');
  }

  const usuario = await getUserById(data.user.id);
  if (!usuario) {
    await encerrarSessao();
    throw criarErro('Perfil não encontrado para esta conta.', 'NOT_FOUND');
  }

  return perfilPublico({...usuario, email: data.user.email ?? usuario.email })
}

function perfilPublico(usuario: Usuario): PerfilPublico {
  return {
    id: usuario.id,
    name: usuario.name,
    username: usuario.username,
    email: usuario.email,
    profileDescription: usuario.profileDescription,
    createdAt: usuario.createdAt,
  };
}

export async function obterUsuarioAtual(
  sessaoRecebida?: SessaoUsuario | null
): Promise<PerfilPublico | null> {
  const sessao =
    sessaoRecebida === undefined ? await obterSessao() : sessaoRecebida;

  if (!sessao) return null;

  const usuario = await getUserById(sessao.userId, sessao.email);

  if (!usuario) {
    await encerrarSessao();
    return null;
  }

  return perfilPublico({
    ...usuario,
    email: sessao.email ?? usuario.email,
  });
}