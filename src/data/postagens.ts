import { supabase } from '../lib/supabase';
import { criarPostagem } from './modelo';

export interface Postagem {
  id: string;
  idUsuario: string;
  idHabito: string;
  texto: string;
  imagem: string | null;
  dataHora: string;
}

export interface DadosNovaPostagem {
  id?: string;
  idUsuario: string;
  idHabito: string;
  texto: string;
  imagem: string | null;
  dataHora?: string;
}

interface PostagemLinha {
  id: string;
  id_usuario: string;
  id_habito: string;
  texto: string;
  imagem: string | null;
  data_hora: string;
}

interface PostagemLinhaAtualizacao {
  id_usuario?: string;
  id_habito?: string;
  texto?: string;
  imagem?: string | null;
  data_hora?: string;
}

function linhaParaPostagem(linha: PostagemLinha): Postagem {
  return {
    id: linha.id,
    idUsuario: linha.id_usuario,
    idHabito: linha.id_habito,
    texto: linha.texto,
    imagem: linha.imagem,
    dataHora: linha.data_hora,
  };
}

function postagemParaLinha(postagem: Postagem): PostagemLinha {
  return {
    id: postagem.id,
    id_usuario: postagem.idUsuario,
    id_habito: postagem.idHabito,
    texto: postagem.texto,
    imagem: postagem.imagem,
    data_hora: postagem.dataHora,
  };
}

function dadosParaLinhaAtualizacao(
  dados: Partial<Omit<Postagem, 'id'>>
): PostagemLinhaAtualizacao {
  const linha: PostagemLinhaAtualizacao = {};
  if (dados.idUsuario !== undefined) linha.id_usuario = dados.idUsuario;
  if (dados.idHabito !== undefined) linha.id_habito = dados.idHabito;
  if (dados.texto !== undefined) linha.texto = dados.texto;
  if (dados.imagem !== undefined) linha.imagem = dados.imagem;
  if (dados.dataHora !== undefined) linha.data_hora = dados.dataHora;
  return linha;
}

export async function criar(dados: DadosNovaPostagem): Promise<Postagem> {
  const postagem: Postagem = criarPostagem({ id: dados.id, ...dados });
  const linha = postagemParaLinha(postagem);
  const { data, error } = await supabase
    .from('postagens')
    .insert(linha)
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return linhaParaPostagem(data as PostagemLinha);
}

export async function listar(): Promise<Postagem[]> {
  const { data, error } = await supabase
    .from('postagens')
    .select('*');

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as PostagemLinha[];
  return linhas.map(linhaParaPostagem);
}

export async function getPostsByUser(userId: string): Promise<Postagem[]> {
  const { data, error } = await supabase
    .from('postagens')
    .select('*')
    .eq('id_usuario', userId)
    .order('data_hora', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  const linhas = (data ?? []) as PostagemLinha[];
  return linhas.map(linhaParaPostagem);
}

export async function buscarPorId(id: string): Promise<Postagem | null> {
  const { data, error } = await supabase
    .from('postagens')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  return linhaParaPostagem(data as PostagemLinha);
}

export async function atualizar(
  id: string,
  dados: Partial<Omit<Postagem, 'id'>>
): Promise<Postagem | null> {
  const dadosTratados: Partial<Omit<Postagem, 'id'>> = { ...dados };
  if (dadosTratados.texto !== undefined) {
    const textoLimpo = dadosTratados.texto.trim();
    if (!textoLimpo) {
      throw new Error('O texto da postagem não pode estar vazio.');
    }
    dadosTratados.texto = textoLimpo;
  }

  const linhaAtualizacao = dadosParaLinhaAtualizacao(dadosTratados);
  const { data, error } = await supabase
    .from('postagens')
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

  return linhaParaPostagem(data as PostagemLinha);
}

export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('postagens')
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}
