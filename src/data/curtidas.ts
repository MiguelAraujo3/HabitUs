import { supabase } from '../lib/supabase';
import { criarCurtida } from './modelo';

export interface Curtida {
  id: string;
  idPostagem: string | null;
  idConclusaoGrupo: string | null;
  idUsuario: string;
}

export interface DadosNovaCurtida {
  id?: string;
  idPostagem?: string | null;
  idConclusaoGrupo?: string | null;
  idUsuario: string;
}

export interface ResultadoAlternarCurtida {
  curtiu: boolean;
  total: number;
}

interface CurtidaLinha {
  id: string;
  id_postagem: string | null;
  id_conclusao_grupo: string | null;
  id_usuario: string;
}

interface CurtidaLinhaAtualizacao {
  id_postagem?: string | null;
  id_conclusao_grupo?: string | null;
  id_usuario?: string;
}

function linhaParaCurtida(linha: CurtidaLinha): Curtida {
  return {
    id: linha.id,
    idPostagem: linha.id_postagem ?? null,
    idConclusaoGrupo: linha.id_conclusao_grupo ?? null,
    idUsuario: linha.id_usuario,
  };
}

function curtidaParaLinha(curtida: Curtida): CurtidaLinha {
  return {
    id: curtida.id,
    id_postagem: curtida.idPostagem,
    id_conclusao_grupo: curtida.idConclusaoGrupo,
    id_usuario: curtida.idUsuario,
  };
}

function dadosParaLinhaAtualizacao(
  dados: Partial<Omit<Curtida, 'id'>>
): CurtidaLinhaAtualizacao {
  const linha: CurtidaLinhaAtualizacao = {};
  if (dados.idPostagem !== undefined) linha.id_postagem = dados.idPostagem;
  if (dados.idConclusaoGrupo !== undefined) linha.id_conclusao_grupo = dados.idConclusaoGrupo;
  if (dados.idUsuario !== undefined) linha.id_usuario = dados.idUsuario;
  return linha;
}

export async function criar(dados: DadosNovaCurtida): Promise<Curtida> {
  const curtida: Curtida = criarCurtida({ id: dados.id, ...dados });
  const linha = curtidaParaLinha(curtida);
  const { data, error } = await supabase
    .from('curtidas')
    .insert(linha)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return linhaParaCurtida(data as CurtidaLinha);
}

export async function listar(): Promise<Curtida[]> {
  const { data, error } = await supabase
    .from('curtidas')
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as CurtidaLinha[];
  return linhas.map(linhaParaCurtida);
}

export async function listarPorPostagem(idPostagem: string): Promise<Curtida[]> {
  const { data, error } = await supabase
    .from('curtidas')
    .select('*')
    .eq('id_postagem', idPostagem);

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as CurtidaLinha[];
  return linhas.map(linhaParaCurtida);
}

export async function listarPorConclusaoGrupo(idConclusaoGrupo: string): Promise<Curtida[]> {
  const { data, error } = await supabase
    .from('curtidas')
    .select('*')
    .eq('id_conclusao_grupo', idConclusaoGrupo);

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as CurtidaLinha[];
  return linhas.map(linhaParaCurtida);
}

export async function alternarCurtida(
  idPostagem: string,
  idUsuario: string
): Promise<ResultadoAlternarCurtida> {
  const { data: existente, error: erroBusca } = await supabase
    .from('curtidas')
    .select('id')
    .eq('id_postagem', idPostagem)
    .eq('id_usuario', idUsuario)
    .maybeSingle();

  if (erroBusca) {
    throw new Error(erroBusca.message);
  }

  if (existente) {
    const { error: erroExclusao } = await supabase
      .from('curtidas')
      .delete()
      .eq('id', (existente as { id: string }).id);

    if (erroExclusao) {
      throw new Error(erroExclusao.message);
    }

    const restantes = await listarPorPostagem(idPostagem);
    return { curtiu: false, total: restantes.length };
  }

  await criar({ idPostagem, idUsuario });
  const atualizadas = await listarPorPostagem(idPostagem);
  return { curtiu: true, total: atualizadas.length };
}

export async function alternarCurtidaConclusaoGrupo(
  idConclusaoGrupo: string,
  idUsuario: string
): Promise<ResultadoAlternarCurtida> {
  const { data: existente, error: erroBusca } = await supabase
    .from('curtidas')
    .select('id')
    .eq('id_conclusao_grupo', idConclusaoGrupo)
    .eq('id_usuario', idUsuario)
    .maybeSingle();

  if (erroBusca) {
    throw new Error(erroBusca.message);
  }

  if (existente) {
    const { error: erroExclusao } = await supabase
      .from('curtidas')
      .delete()
      .eq('id', (existente as { id: string }).id);

    if (erroExclusao) {
      throw new Error(erroExclusao.message);
    }

    const restantes = await listarPorConclusaoGrupo(idConclusaoGrupo);
    return { curtiu: false, total: restantes.length };
  }

  await criar({ idConclusaoGrupo, idUsuario });
  const atualizadas = await listarPorConclusaoGrupo(idConclusaoGrupo);
  return { curtiu: true, total: atualizadas.length };
}

export async function buscarPorId(id: string): Promise<Curtida | null> {
  const { data, error } = await supabase
    .from('curtidas')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaCurtida(data as CurtidaLinha);
}

export async function atualizar(
  id: string,
  dados: Partial<Omit<Curtida, 'id'>>
): Promise<Curtida | null> {
  const linhaAtualizacao = dadosParaLinhaAtualizacao(dados);
  const { data, error } = await supabase
    .from('curtidas')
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

  return linhaParaCurtida(data as CurtidaLinha);
}

export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('curtidas')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
