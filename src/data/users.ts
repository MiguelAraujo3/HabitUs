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

export interface UsuarioBusca {
  id: string;
  name: string;
  username: string;
  profileDescription: string;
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
// Linha mínima para a busca de usuários no Feed (componente remoto BuscaUsuarios).
interface LinhaBusca {
  id: string;
  nome: string;
  username: string;
  descricao: string;
}

const COLUNAS_BUSCA = 'id, nome, username, descricao';

function linhaParaBusca(linha: LinhaBusca): UsuarioBusca {
  return {
    id: linha.id,
    name: linha.nome,
    username: linha.username,
    profileDescription: linha.descricao ?? '',
  };
}

// Busca por @usuário ou nome (ILIKE), retorna lista pronta em camelCase. Não inclui dados privados (e-mail/senha).
export async function buscarUsuarios(termo: string, limite = 20): Promise<UsuarioBusca[]> {
  const limpo = termo.trim().replace(/^@+/, '');
  if (!limpo) return [];

  const padrao = `%${limpo}%`;

  // Duas consultas paralelas evitam `.or()` com escape frágil; merge por id.
  const [porUsername, porNome] = await Promise.all([
    supabase.from('perfis').select(COLUNAS_BUSCA).ilike('username', padrao).limit(limite),
    supabase.from('perfis').select(COLUNAS_BUSCA).ilike('nome', padrao).limit(limite),
  ]);

  if (porUsername.error) throw erroDoBanco(porUsername.error, 'buscar usuários por nome de usuário');
  if (porNome.error) throw erroDoBanco(porNome.error, 'buscar usuários por nome');

  const porId = new Map<string, UsuarioBusca>();
  for (const linha of (porUsername.data ?? []) as LinhaBusca[]) porId.set(linha.id, linhaParaBusca(linha));
  for (const linha of (porNome.data ?? []) as LinhaBusca[]) porId.set(linha.id, linhaParaBusca(linha));

  return [...porId.values()].slice(0, limite);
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

  // 1. Validação dos dados
  const mensagem = validarCadastro(dados);

  if (mensagem) {
    throw criarErro(mensagem, 'VALIDATION_ERROR');
  }

  // 2. Verifica se o username está disponível
  const { data: livre, error: erroDisponibilidade } =
    await supabase.rpc('username_disponivel', {
      p_username: dados.username,
    });

  if (erroDisponibilidade) {
    throw erroDoBanco(
      erroDisponibilidade,
      'verificar o nome de usuário'
    );
  }

  if (!livre) {
    throw criarErro(
      'Esse nome de usuário já está cadastrado.',
      'ALREADY_EXISTS'
    );
  }

  // 3. Cria a conta no Supabase Auth
  const { data, error } = await supabase.auth.signUp({
    email: dados.email!,
    password: dados.password!,
    options: {
      data: {
        name: dados.name,
        username: dados.username,
      },
    },
  });

  // 4. Tratamento de erros
  if (error) {
    if (
      error.code === 'user_already_exists' ||
      /already registered/i.test(error.message)
    ) {
      throw criarErro(
        'Esse e-mail já está cadastrado.',
        'ALREADY_EXISTS'
      );
    }

    if (error.code === '23505') {
      throw criarErro(
        'Esse nome de usuário já está cadastrado.',
        'ALREADY_EXISTS'
      );
    }

    throw criarErro(
      'Não foi possível criar a conta. Tente novamente.',
      'AUTH_ERROR'
    );
  }

  // 5. Verifica se o usuário foi criado
  const user = data.user;

  if (!user || user.identities?.length === 0) {
    throw criarErro(
      'Não foi possível criar a conta.',
      'ALREADY_EXISTS'
    );
  }

  // 6. Retorna os dados do usuário
  return {
    id: user.id,
    name: dados.name!,
    username: dados.username!,
    email: dados.email!,
    profileDescription: '',
    createdAt: user.created_at,
  };
}

export async function getUserById(
  userId: string,
  emailDaSessao?: string | null
): Promise<Usuario | null> {
  const { data, error } = await supabase
    .from('perfis')
    .select(COLUNAS_PERFIL)
    .eq('id', userId)
    .maybeSingle();

  if (error) throw erroDoBanco(error, 'buscar o usuário');
  if (!data) return null;

  let email = emailDaSessao ?? '';

  if (emailDaSessao === undefined) {
    const { data: dadosSessao, error: erroSessao } =
      await supabase.auth.getSession();

    if (erroSessao) throw erroSessao;

    if (dadosSessao.session?.user.id === userId) {
      email = dadosSessao.session.user.email ?? '';
    }
  }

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
