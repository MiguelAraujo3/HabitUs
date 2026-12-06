import { supabase } from '../lib/supabase';
import { criarComentario } from './modelo';

export interface Comentario {
  id: string;
  idPostagem: string | null;
  idConclusaoGrupo: string | null;
  idUsuario: string;
  texto: string;
  dataHora: string;
}

export interface DadosNovoComentario {
  id?: string;
  idPostagem?: string | null;
  idConclusaoGrupo?: string | null;
  idUsuario: string;
  texto: string;
  dataHora?: string;
}

interface ComentarioLinha {
  id: string;
  id_postagem: string | null;
  id_conclusao_grupo: string | null;
  id_usuario: string;
  texto: string;
  data_hora: string;
}

interface ComentarioLinhaAtualizacao {
  id_postagem?: string | null;
  id_conclusao_grupo?: string | null;
  id_usuario?: string;
  texto?: string;
  data_hora?: string;
}

function linhaParaComentario(linha: ComentarioLinha): Comentario {
  return {
    id: linha.id,
    idPostagem: linha.id_postagem ?? null,
    idConclusaoGrupo: linha.id_conclusao_grupo ?? null,
    idUsuario: linha.id_usuario,
    texto: linha.texto,
    dataHora: linha.data_hora,
  };
}

function comentarioParaLinha(comentario: Comentario): ComentarioLinha {
  return {
    id: comentario.id,
    id_postagem: comentario.idPostagem,
    id_conclusao_grupo: comentario.idConclusaoGrupo,
    id_usuario: comentario.idUsuario,
    texto: comentario.texto,
    data_hora: comentario.dataHora,
  };
}

function dadosParaLinhaAtualizacao(
  dados: Partial<Omit<Comentario, 'id'>>
): ComentarioLinhaAtualizacao {
  const linha: ComentarioLinhaAtualizacao = {};
  if (dados.idPostagem !== undefined) linha.id_postagem = dados.idPostagem;
  if (dados.idConclusaoGrupo !== undefined) linha.id_conclusao_grupo = dados.idConclusaoGrupo;
  if (dados.idUsuario !== undefined) linha.id_usuario = dados.idUsuario;
  if (dados.texto !== undefined) linha.texto = dados.texto;
  if (dados.dataHora !== undefined) linha.data_hora = dados.dataHora;
  return linha;
}

export async function criar(dados: DadosNovoComentario): Promise<Comentario> {
  const textoLimpo = dados.texto.trim();
  if (!textoLimpo) {
    throw new Error('O texto do comentário não pode estar vazio.');
  }

  const comentario: Comentario = criarComentario({
    ...dados,
    texto: textoLimpo,
  });
  const linha = comentarioParaLinha(comentario);
  const { data, error } = await supabase
    .from('comentarios')
    .insert(linha)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return linhaParaComentario(data as ComentarioLinha);
}

export async function listar(): Promise<Comentario[]> {
  const { data, error } = await supabase
    .from('comentarios')
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as ComentarioLinha[];
  return linhas.map(linhaParaComentario);
}

export async function listarPorPostagem(idPostagem: string): Promise<Comentario[]> {
  const { data, error } = await supabase
    .from('comentarios')
    .select('*')
    .eq('id_postagem', idPostagem)
    .order('data_hora', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as ComentarioLinha[];
  return linhas.map(linhaParaComentario);
}

export async function listarPorConclusaoGrupo(idConclusaoGrupo: string): Promise<Comentario[]> {
  const { data, error } = await supabase
    .from('comentarios')
    .select('*')
    .eq('id_conclusao_grupo', idConclusaoGrupo)
    .order('data_hora', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as ComentarioLinha[];
  return linhas.map(linhaParaComentario);
}

export async function buscarPorId(id: string): Promise<Comentario | null> {
  const { data, error } = await supabase
    .from('comentarios')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaComentario(data as ComentarioLinha);
}

export async function atualizar(
  id: string,
  dados: Partial<Omit<Comentario, 'id'>>
): Promise<Comentario | null> {
  const linhaAtualizacao = dadosParaLinhaAtualizacao(dados);
  const { data, error } = await supabase
    .from('comentarios')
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

  return linhaParaComentario(data as ComentarioLinha);
}

export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('comentarios')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
