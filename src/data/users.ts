import supabase from '../lib/supabase';
import { erroDoBanco } from './erroBanco';
import { validarCadastro, validarPerfil, type DadosCadastro, type DadosPerfil } from '../rules/validation';
export interface Usuario {
  id: string;
  name: string;
  username: string;
  email: string;
  profileDescription: string;
  createdAt: string;
}

export interface ErroComCodigo extends Error {
  code?: string;
}

function criarErro(mensagem: string, codigo: string): ErroComCodigo {
  const erro: ErroComCodigo = new Error(mensagem);
  erro.code = codigo;
  return erro;
}

const COLUNAS_PERFIL = 'id, nome, username, descricao, criado_em';
interface LinhaPerfil {
  id: string;
  nome: string;
  username: string;
  descricao: string;
  criado_em: string;
}
function linhaParaUsuario(linha: LinhaPerfil, email = ''): Usuario {
  return { 
    id: linha.id,
    name: linha.nome,
    username: linha.username, 
    email,
    profileDescription: linha.descricao,
    createdAt: linha.criado_em,
  }
}

export async function getUserByEmailOrUsername(identifier: string): Promise<Usuario | null> {
  const identificador = identifier.trim().toLowerCase();
  const { data, error } = await supabase
  .from('perfis')
  .select(COLUNAS_PERFIL)
  .eq('username', identificador)
  .maybeSingle();

  if (error) throw erroDoBanco(error, 'buscar o usuário');
  return data ? linhaParaUsuario( data as LinhaPerfil) : null;

}

export async function createUser(userData: DadosCadastro): Promise<Usuario> {
  const dados = {
    name: userData.name?.trim(),
    username: userData.username?.trim().toLowerCase(),
    email: userData.email?.trim().toLowerCase(),
    password: userData.password,
  };

  const mensagem = validarCadastro(dados);
  if (mensagem) {
    throw criarErro(mensagem, 'VALIDATION_ERROR');
  }
  const { data: livre, error: erroDisponibilidade } = await supabase.rpc('username_disponivel', {
    p_username: dados.username,
  });
  if (erroDisponibilidade) throw erroDoBanco(erroDisponibilidade, 'verificar o nome de usuário');
  if (!livre) {
    throw criarErro('Esse nome de usuário já está cadastrado.', 'ALREADY_EXISTS');
  }

  const { data, error } = await supabase.auth.signUp({
    email: dados.email!,
    password: dados.password!,
    options: {data: {name: dados.name, username: dados.username } },
  });

  if (error) {
    if (error.code === 'user_already_exists' || /already registered/i.test(error.message)) {
      throw criarErro('Esse e-mail já está cadastrado', 'ALREADY_EXISTS');
    }
    throw criarErro(error.message, 'AUTH_ERROR');
  }

  const user = data.user;
  if (!user || user.identities?.length === 0) {
    throw criarErro('Esse e-mail já está cadastrado.', 'ALREADY_EXISTS');
  }

  return { 
    id: user.id, 
    name: dados.name!,
    username: dados.username!,
    email: dados.email!,
    profileDescription: '',
    createdAt: user.created_at,
  }
}

export async function getUserById(userId: string): Promise<Usuario | null> {
  const { data, error } = await supabase
  .from('perfis')
  .select(COLUNAS_PERFIL)
  .eq('id', userId)
  .maybeSingle();

  if (error) throw erroDoBanco(error, 'buscar o usuário');
  if (!data) return null;
  const { data: sessao } = await supabase.auth.getSession();
  const email = sessao.session?.user.id === userId ? (sessao.session.user.email ?? '') : '';

  return linhaParaUsuario(data as LinhaPerfil, email);
}

export async function updateUser(id: string, data: DadosPerfil): Promise<Usuario> {
  const usuario = await getUserById(id);
  if (!usuario) {
    throw criarErro('Usuário não encontrado.', 'NOT_FOUND');
  }

  const atualizado: Usuario = {
    ...usuario,
    name: data.name !== undefined ? data.name.trim() : usuario.name,
    username: data.username !== undefined ? data.username.trim().toLowerCase() : usuario.username,
    profileDescription:
      data.profileDescription !== undefined ? data.profileDescription.trim() : usuario.profileDescription,
  };
  const mensagem = validarPerfil(atualizado);
  if (mensagem){
    throw criarErro(mensagem, 'VALIDATION_ERROR');
  }
  const { error } = await supabase
  .from('perfis')
  .update({
    nome: atualizado.name,
    username: atualizado.username,
    descricao: atualizado.profileDescription,
  })
  .eq('id', id);
  if (error) {
    if (error.code === '23505') {
      throw criarErro('Esse nome de usuário já está.', 'ALREADY_EXISTS');
    }
    throw erroDoBanco(error, 'atualizar o perfil');
  }
  return atualizado;
}
