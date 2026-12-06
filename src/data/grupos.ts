// Arquivo: repositório de acesso à tabela "grupos" no Supabase (isolamento da camada de dados).
// Task: S1-60 (repositórios no Supabase) e S1-54 (busca de grupo por código de convite).
// Rubrica: Supabase e Arquitetura Next.js/TS.
// Observação de segurança: opera com a anon key pública sob políticas RLS provisórias (dev_*)
// enquanto a sessão do usuário ainda é gerenciada localmente fora do Supabase Auth.

import { supabase } from '../lib/supabase';
import { criarGrupo, type Grupo } from './modelo';

export type { Grupo };

export interface DadosNovoGrupo {
  id?: string;
  nome: string;
  categoria: string;
  descricao?: string;
  dataInicio: string;
  dataFim: string;
  idDono: string;
  codigoConvite: string;
}

// Formato exato da linha na tabela SQL "grupos" (colunas em snake_case do PostgreSQL).
interface GrupoLinha {
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  data_inicio: string;
  data_fim: string;
  id_dono: string;
  codigo_convite: string;
  encerrado: boolean;
  ranking_final: unknown[] | null;
}

// Subconjunto opcional em snake_case usado apenas em comandos UPDATE parciais.
interface GrupoLinhaAtualizacao {
  nome?: string;
  categoria?: string;
  descricao?: string;
  data_inicio?: string;
  data_fim?: string;
  id_dono?: string;
  codigo_convite?: string;
  encerrado?: boolean;
  ranking_final?: unknown[] | null;
}

// Converte uma linha vinda do Postgres (snake_case) para o modelo de domínio (camelCase).
// Isso preserva o mesmo contrato da Entrega 1 para que regras, serviços e componentes
// não precisem conhecer nomes de colunas do banco.
function linhaParaGrupo(linha: GrupoLinha): Grupo {
  return {
    id: linha.id,
    nome: linha.nome,
    categoria: linha.categoria,
    descricao: linha.descricao,
    dataInicio: linha.data_inicio,
    dataFim: linha.data_fim,
    idDono: linha.id_dono,
    codigoConvite: linha.codigo_convite,
    encerrado: linha.encerrado,
    rankingFinal: linha.ranking_final,
  };
}

// Converte o modelo de domínio (camelCase) para o formato esperado no INSERT da tabela "grupos".
function grupoParaLinha(grupo: Grupo): GrupoLinha {
  return {
    id: grupo.id,
    nome: grupo.nome,
    categoria: grupo.categoria,
    descricao: grupo.descricao,
    data_inicio: grupo.dataInicio,
    data_fim: grupo.dataFim,
    id_dono: grupo.idDono,
    codigo_convite: grupo.codigoConvite,
    encerrado: grupo.encerrado,
    ranking_final: grupo.rankingFinal,
  };
}

// Monta o objeto de atualização incluindo só os campos realmente informados (!== undefined),
// evitando sobrescrever outras colunas do grupo no banco durante um UPDATE parcial.
function dadosParaLinhaAtualizacao(dados: Partial<Omit<Grupo, 'id'>>): GrupoLinhaAtualizacao {
  const linha: GrupoLinhaAtualizacao = {};
  if (dados.nome !== undefined) linha.nome = dados.nome;
  if (dados.categoria !== undefined) linha.categoria = dados.categoria;
  if (dados.descricao !== undefined) linha.descricao = dados.descricao;
  if (dados.dataInicio !== undefined) linha.data_inicio = dados.dataInicio;
  if (dados.dataFim !== undefined) linha.data_fim = dados.dataFim;
  if (dados.idDono !== undefined) linha.id_dono = dados.idDono;
  if (dados.codigoConvite !== undefined) linha.codigo_convite = dados.codigoConvite;
  if (dados.encerrado !== undefined) linha.encerrado = dados.encerrado;
  if (dados.rankingFinal !== undefined) linha.ranking_final = dados.rankingFinal;
  return linha;
}

// CRUD - Criação:
// 1. Preenche id e valores padrão (encerrado: false, rankingFinal: null) com criarGrupo.
// 2. Converte o objeto para snake_case (grupoParaLinha).
// 3. Insere no Supabase encadeando .select().single() para receber a linha gravada na mesma chamada.
// 4. Converte a linha retornada de volta para o modelo Grupo.
export async function criar(dados: DadosNovoGrupo): Promise<Grupo> {
  const grupo = criarGrupo(dados);
  const linha = grupoParaLinha(grupo);
  const { data, error } = await supabase
    .from('grupos')
    .insert(linha)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return linhaParaGrupo(data as GrupoLinha);
}

// CRUD - Leitura geral: busca todas as linhas de "grupos" e usa .map(linhaParaGrupo)
// para transformar cada registro SQL em um objeto Grupo do domínio.
export async function listar(): Promise<Grupo[]> {
  const { data, error } = await supabase
    .from('grupos')
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as GrupoLinha[];
  return linhas.map(linhaParaGrupo);
}

// CRUD - Busca por chave primária: usa .maybeSingle() (em vez de .single()) porque
// a ausência do grupo é um resultado válido que deve devolver null sem disparar erro.
export async function buscarPorId(id: string): Promise<Grupo | null> {
  const { data, error } = await supabase
    .from('grupos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaGrupo(data as GrupoLinha);
}

// CRUD - Busca pelo código único de convite (coluna UNIQUE codigo_convite).
// Usada na consulta e entrada por convite; retorna null com .maybeSingle() se o código não existir.
export async function buscarPorCodigo(codigo: string): Promise<Grupo | null> {
  const { data, error } = await supabase
    .from('grupos')
    .select('*')
    .eq('codigo_convite', codigo)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaGrupo(data as GrupoLinha);
}

// CRUD - Atualização parcial (ex.: alterar dataFim, transferir idDono ou encerrar grupo):
// 1. Traduz apenas os campos enviados para snake_case.
// 2. Executa UPDATE filtrado por id com .select().maybeSingle().
// 3. Retorna o Grupo atualizado ou null caso o id não exista no banco.
export async function atualizar(
  id: string,
  dados: Partial<Omit<Grupo, 'id'>>
): Promise<Grupo | null> {
  const linhaAtualizacao = dadosParaLinhaAtualizacao(dados);
  const { data, error } = await supabase
    .from('grupos')
    .update(linhaAtualizacao)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaGrupo(data as GrupoLinha);
}

// CRUD - Exclusão por id: apaga a linha em "grupos". No schema SQL (001_grupos.sql),
// atividades, membros e conclusoes_grupo têm ON DELETE CASCADE e são removidos juntos pelo Postgres.
export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('grupos')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
