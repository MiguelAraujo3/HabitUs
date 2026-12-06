// Arquivo: repositório de acesso à tabela "membros" no Supabase (vínculo N:N entre usuários e grupos).
// Task: S1-60 (repositórios no Supabase), S1-54 (busca por grupo e usuário) e S1-48/50 (listagem por grupo).
// Rubrica: Supabase e Arquitetura Next.js/TS.
// Observação: opera com anon key pública sob políticas RLS provisórias (dev_*) enquanto o login é local.

import { supabase } from '../lib/supabase';
import { criarMembro, type Membro } from './modelo';

export type { Membro };

export interface DadosNovoMembro {
  id?: string;
  idGrupo: string;
  idUsuario: string;
  dataEntrada?: string;
  bloqueado?: boolean;
}

// Linha da tabela SQL "membros": guarda data_entrada (critério de antiguidade na sucessão do dono)
// e bloqueado (permite manter histórico de expulsão para impedir reentrada por convite).
interface MembroLinha {
  id: string;
  id_grupo: string;
  id_usuario: string;
  data_entrada: string;
  bloqueado: boolean;
}

// Campos opcionais em snake_case para UPDATE parcial na tabela "membros".
interface MembroLinhaAtualizacao {
  id_grupo?: string;
  id_usuario?: string;
  data_entrada?: string;
  bloqueado?: boolean;
}

// Converte linha SQL (snake_case) para o modelo Membro do domínio (camelCase).
function linhaParaMembro(linha: MembroLinha): Membro {
  return {
    id: linha.id,
    idGrupo: linha.id_grupo,
    idUsuario: linha.id_usuario,
    dataEntrada: linha.data_entrada,
    bloqueado: linha.bloqueado,
  };
}

// Converte o modelo Membro (camelCase) para linha SQL (snake_case) usada no INSERT.
function membroParaLinha(membro: Membro): MembroLinha {
  return {
    id: membro.id,
    id_grupo: membro.idGrupo,
    id_usuario: membro.idUsuario,
    data_entrada: membro.dataEntrada,
    bloqueado: membro.bloqueado,
  };
}

// Monta objeto de atualização apenas com chaves definidas (!== undefined).
function dadosParaLinhaAtualizacao(dados: Partial<Omit<Membro, 'id'>>): MembroLinhaAtualizacao {
  const linha: MembroLinhaAtualizacao = {};
  if (dados.idGrupo !== undefined) linha.id_grupo = dados.idGrupo;
  if (dados.idUsuario !== undefined) linha.id_usuario = dados.idUsuario;
  if (dados.dataEntrada !== undefined) linha.data_entrada = dados.dataEntrada;
  if (dados.bloqueado !== undefined) linha.bloqueado = dados.bloqueado;
  return linha;
}

// CRUD - Criação:
// 1. Cria a entidade Membro com id, dataEntrada e bloqueado padrão (false).
// 2. Converte para snake_case e faz INSERT na tabela "membros" (que possui UNIQUE(id_grupo, id_usuario)).
// 3. Retorna o registro gravado já mapeado para o modelo Membro.
export async function criar(dados: DadosNovoMembro): Promise<Membro> {
  const membro = criarMembro(dados);
  const linha = membroParaLinha(membro);
  const { data, error } = await supabase
    .from('membros')
    .insert(linha)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return linhaParaMembro(data as MembroLinha);
}

// CRUD - Leitura geral: busca todos os vínculos e usa .map(linhaParaMembro) para converter ao modelo.
export async function listar(): Promise<Membro[]> {
  const { data, error } = await supabase
    .from('membros')
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as MembroLinha[];
  return linhas.map(linhaParaMembro);
}

// CRUD - Leitura por grupo: traz todos os membros (ativos e bloqueados) de um grupo específico
// e converte cada linha com .map(linhaParaMembro). Usada na saída do grupo e sucessão do dono.
export async function listarPorGrupo(idGrupo: string): Promise<Membro[]> {
  const { data, error } = await supabase
    .from('membros')
    .select('*')
    .eq('id_grupo', idGrupo);

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as MembroLinha[];
  return linhas.map(linhaParaMembro);
}

// CRUD - Busca por id do vínculo: retorna null via .maybeSingle() se o membro não existir.
export async function buscarPorId(id: string): Promise<Membro | null> {
  const { data, error } = await supabase
    .from('membros')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaMembro(data as MembroLinha);
}

// CRUD - Busca pelo par único (id_grupo, id_usuario): descobre na tela de convite se a pessoa
// ainda não participa (null), já é membro ativo ou foi bloqueada pelo dono.
export async function buscarPorGrupoEUsuario(
  idGrupo: string,
  idUsuario: string
): Promise<Membro | null> {
  const { data, error } = await supabase
    .from('membros')
    .select('*')
    .eq('id_grupo', idGrupo)
    .eq('id_usuario', idUsuario)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaMembro(data as MembroLinha);
}

// CRUD - Atualização parcial: usada principalmente em removerMembro para gravar bloqueado: true
// sem apagar a linha (assim o bloqueio continua valendo se a pessoa tentar usar um link de convite).
export async function atualizar(
  id: string,
  dados: Partial<Omit<Membro, 'id'>>
): Promise<Membro | null> {
  const linhaAtualizacao = dadosParaLinhaAtualizacao(dados);
  const { data, error } = await supabase
    .from('membros')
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

  return linhaParaMembro(data as MembroLinha);
}

// CRUD - Exclusão: usada quando a própria pessoa sai voluntariamente do grupo (apaga o vínculo,
// permitindo que ela volte depois por convite, diferente da remoção pelo dono que bloqueia).
export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('membros')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
