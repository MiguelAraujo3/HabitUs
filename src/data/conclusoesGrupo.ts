// Arquivo: repositório de acesso à tabela "conclusoes_grupo" no Supabase (registros de atividades concluídas).
// Task: S1-60 (repositórios no Supabase) e S1-48/50 (listagem e limpeza de conclusões por grupo e usuário).
// Rubrica: Supabase e Arquitetura Next.js/TS.
// Observação: opera com anon key pública sob políticas RLS provisórias (dev_*) enquanto o login é local.

import { supabase } from '../lib/supabase';
import { criarConclusaoGrupo, type ConclusaoGrupo } from './modelo';

export type { ConclusaoGrupo };

export interface DadosNovaConclusaoGrupo {
  id?: string;
  idGrupo: string;
  idAtividade: string;
  idUsuario: string;
  data?: string;
  foto?: string | null;
  texto?: string;
}

// Linha da tabela SQL "conclusoes_grupo" (chaves estrangeiras em snake_case).
interface ConclusaoGrupoLinha {
  id: string;
  id_grupo: string;
  id_atividade: string;
  id_usuario: string;
  data: string;
  foto: string | null;
  texto: string;
}

// Campos opcionais em snake_case para UPDATE parcial de uma conclusão.
interface ConclusaoGrupoLinhaAtualizacao {
  id_grupo?: string;
  id_atividade?: string;
  id_usuario?: string;
  data?: string;
  foto?: string | null;
  texto?: string;
}

// Converte uma linha vinda do Postgres (snake_case) para o modelo ConclusaoGrupo (camelCase).
function linhaParaConclusaoGrupo(linha: ConclusaoGrupoLinha): ConclusaoGrupo {
  return {
    id: linha.id,
    idGrupo: linha.id_grupo,
    idAtividade: linha.id_atividade,
    idUsuario: linha.id_usuario,
    data: linha.data,
    foto: linha.foto,
    texto: linha.texto,
  };
}

// Converte o modelo ConclusaoGrupo (camelCase) para a linha SQL esperada no INSERT.
function conclusaoGrupoParaLinha(conclusao: ConclusaoGrupo): ConclusaoGrupoLinha {
  return {
    id: conclusao.id,
    id_grupo: conclusao.idGrupo,
    id_atividade: conclusao.idAtividade,
    id_usuario: conclusao.idUsuario,
    data: conclusao.data,
    foto: conclusao.foto,
    texto: conclusao.texto,
  };
}

// Copia apenas os campos definidos (!== undefined) para não sobrescrever colunas não enviadas no UPDATE.
function dadosParaLinhaAtualizacao(
  dados: Partial<Omit<ConclusaoGrupo, 'id'>>
): ConclusaoGrupoLinhaAtualizacao {
  const linha: ConclusaoGrupoLinhaAtualizacao = {};
  if (dados.idGrupo !== undefined) linha.id_grupo = dados.idGrupo;
  if (dados.idAtividade !== undefined) linha.id_atividade = dados.idAtividade;
  if (dados.idUsuario !== undefined) linha.id_usuario = dados.idUsuario;
  if (dados.data !== undefined) linha.data = dados.data;
  if (dados.foto !== undefined) linha.foto = dados.foto;
  if (dados.texto !== undefined) linha.texto = dados.texto;
  return linha;
}

// CRUD - Criação:
// 1. Gera a entidade completa (id, data padrão, foto/texto padrão) via criarConclusaoGrupo.
// 2. Converte para snake_case (conclusaoGrupoParaLinha).
// 3. Insere em "conclusoes_grupo" com .select().single() e converte a resposta para o modelo.
export async function criar(dados: DadosNovaConclusaoGrupo): Promise<ConclusaoGrupo> {
  const conclusao = criarConclusaoGrupo(dados);
  const linha = conclusaoGrupoParaLinha(conclusao);
  const { data, error } = await supabase
    .from('conclusoes_grupo')
    .insert(linha)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return linhaParaConclusaoGrupo(data as ConclusaoGrupoLinha);
}

// CRUD - Leitura geral: lista todos os registros da tabela e converte cada linha com .map(linhaParaConclusaoGrupo).
export async function listar(): Promise<ConclusaoGrupo[]> {
  const { data, error } = await supabase
    .from('conclusoes_grupo')
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as ConclusaoGrupoLinha[];
  return linhas.map(linhaParaConclusaoGrupo);
}

// CRUD - Leitura filtrada por grupo e usuário: busca no banco apenas as conclusões daquele membro
// naquele grupo e mapeia com .map(linhaParaConclusaoGrupo). Usada para zerar os pontos ao sair ou ser removido.
export async function listarPorGrupoEUsuario(
  idGrupo: string,
  idUsuario: string,
): Promise<ConclusaoGrupo[]> {
  const { data, error } = await supabase
    .from('conclusoes_grupo')
    .select('*')
    .eq('id_grupo', idGrupo)
    .eq('id_usuario', idUsuario);

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as ConclusaoGrupoLinha[];
  return linhas.map(linhaParaConclusaoGrupo);
}

// CRUD - Busca por id: usa .maybeSingle() para retornar null quando o id não é encontrado.
export async function buscarPorId(id: string): Promise<ConclusaoGrupo | null> {
  const { data, error } = await supabase
    .from('conclusoes_grupo')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaConclusaoGrupo(data as ConclusaoGrupoLinha);
}

// CRUD - Atualização parcial: aplica apenas os campos informados na linha de id correspondente.
export async function atualizar(
  id: string,
  dados: Partial<Omit<ConclusaoGrupo, 'id'>>
): Promise<ConclusaoGrupo | null> {
  const linhaAtualizacao = dadosParaLinhaAtualizacao(dados);
  const { data, error } = await supabase
    .from('conclusoes_grupo')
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

  return linhaParaConclusaoGrupo(data as ConclusaoGrupoLinha);
}

// CRUD - Exclusão por id: remove o registro de conclusão (zerando os pontos correspondentes no ranking).
export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('conclusoes_grupo')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
