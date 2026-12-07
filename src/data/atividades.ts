// Arquivo: repositório de acesso à tabela "atividades" no Supabase (atividades pontuadas dos grupos).
// Task: S1-60 (repositórios no Supabase) e S1-47 (listagem e edição de atividades por grupo).
// Rubrica: Supabase e Arquitetura Next.js/TS.
// Observação: usa o cliente com anon key pública sob políticas RLS provisórias (dev_*) enquanto o login é local.

import { supabase } from '../lib/supabase';
import { criarAtividade, type Atividade } from './modelo';

export type { Atividade };

export interface DadosNovaAtividade {
  id?: string;
  idGrupo: string;
  nome: string;
  pontos: number;
}

// Representação da linha na tabela SQL "atividades" (id_grupo em snake_case).
interface AtividadeLinha {
  id: string;
  id_grupo: string;
  nome: string;
  pontos: number;
}

// Formato parcial em snake_case para operações de UPDATE.
interface AtividadeLinhaAtualizacao {
  id_grupo?: string;
  nome?: string;
  pontos?: number;
}

// Converte a linha do banco (snake_case) para o modelo Atividade da aplicação (camelCase).
function linhaParaAtividade(linha: AtividadeLinha): Atividade {
  return {
    id: linha.id,
    idGrupo: linha.id_grupo,
    nome: linha.nome,
    pontos: linha.pontos,
  };
}

// Converte o modelo Atividade (camelCase) para a linha SQL esperada no INSERT.
function atividadeParaLinha(atividade: Atividade): AtividadeLinha {
  return {
    id: atividade.id,
    id_grupo: atividade.idGrupo,
    nome: atividade.nome,
    pontos: atividade.pontos,
  };
}

// Filtra apenas os campos definidos (!== undefined) para montar um UPDATE parcial seguro.
function dadosParaLinhaAtualizacao(dados: Partial<Omit<Atividade, 'id'>>): AtividadeLinhaAtualizacao {
  const linha: AtividadeLinhaAtualizacao = {};
  if (dados.idGrupo !== undefined) linha.id_grupo = dados.idGrupo;
  if (dados.nome !== undefined) linha.nome = dados.nome;
  if (dados.pontos !== undefined) linha.pontos = dados.pontos;
  return linha;
}

// CRUD - Criação:
// 1. Monta a entidade com id gerado via criarAtividade.
// 2. Converte para snake_case (atividadeParaLinha).
// 3. Faz INSERT com .select().single() e devolve o modelo convertido.
export async function criar(dados: DadosNovaAtividade): Promise<Atividade> {
  const atividade = criarAtividade(dados);
  const linha = atividadeParaLinha(atividade);
  const { data, error } = await supabase
    .from('atividades')
    .insert(linha)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return linhaParaAtividade(data as AtividadeLinha);
}

// CRUD - Leitura geral: retorna todas as atividades cadastradas, convertendo cada linha com .map(linhaParaAtividade).
export async function listar(): Promise<Atividade[]> {
  const { data, error } = await supabase
    .from('atividades')
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as AtividadeLinha[];
  return linhas.map(linhaParaAtividade);
}

// CRUD - Leitura filtrada por grupo: busca apenas na coluna indexada id_grupo no Postgres
// (evitando trazer todas as linhas para filtrar no cliente) e mapeia com .map(linhaParaAtividade).
export async function listarPorGrupo(idGrupo: string): Promise<Atividade[]> {
  const { data, error } = await supabase
    .from('atividades')
    .select('*')
    .eq('id_grupo', idGrupo);

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as AtividadeLinha[];
  return linhas.map(linhaParaAtividade);
}

// CRUD - Busca por id: usa .maybeSingle() para retornar null quando o registro não existe.
export async function buscarPorId(id: string): Promise<Atividade | null> {
  const { data, error } = await supabase
    .from('atividades')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaAtividade(data as AtividadeLinha);
}

// CRUD - Atualização parcial (usada pelo dono para editar nome e pontos da atividade):
// traduz os campos alterados para snake_case, aplica UPDATE por id e retorna o modelo atualizado ou null.
export async function atualizar(
  id: string,
  dados: Partial<Omit<Atividade, 'id'>>
): Promise<Atividade | null> {
  const linhaAtualizacao = dadosParaLinhaAtualizacao(dados);
  const { data, error } = await supabase
    .from('atividades')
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

  return linhaParaAtividade(data as AtividadeLinha);
}

// CRUD - Exclusão por id (usada também no rollback de criarNovoGrupo caso alguma etapa posterior falhe).
export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('atividades')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
