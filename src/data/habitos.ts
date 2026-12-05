import { supabase } from '../lib/supabase';
import type { Frequencia, Habito } from '../types/habito';
import { criarHabito } from './modelo';
import { erroDoBanco } from './erroBanco';

export interface DadosNovoHabito {
  id?: string;
  idUsuario: string;
  nome: string;
  categoria: string;
  descricao?: string;
  frequencia: Frequencia;
}

// Linha da tabela habitos (supabase/migrations/003_habitos.sql), com as colunas em snake_case.
// A coluna criado_em só ordena a lista (ordem de criação) e não faz parte do Habito.
interface HabitoLinha {
  id: string;
  id_usuario: string;
  nome: string;
  categoria: string;
  descricao: string;
  frequencia: Frequencia;
  data_criacao: string;
  ativo: boolean;
}

interface HabitoLinhaAtualizacao {
  id_usuario?: string;
  nome?: string;
  categoria?: string;
  descricao?: string;
  frequencia?: Frequencia;
  data_criacao?: string;
  ativo?: boolean;
}

function linhaParaHabito(linha: HabitoLinha): Habito {
  return {
    id: linha.id,
    idUsuario: linha.id_usuario,
    nome: linha.nome,
    categoria: linha.categoria,
    descricao: linha.descricao ?? '',
    frequencia: linha.frequencia,
    dataCriacao: linha.data_criacao,
    ativo: linha.ativo,
  };
}

function habitoParaLinha(habito: Habito): HabitoLinha {
  return {
    id: habito.id,
    id_usuario: habito.idUsuario,
    nome: habito.nome,
    categoria: habito.categoria,
    descricao: habito.descricao,
    frequencia: habito.frequencia,
    data_criacao: habito.dataCriacao,
    ativo: habito.ativo,
  };
}

// Só entram na atualização os campos informados (undefined = não mexe na coluna)
function dadosParaLinhaAtualizacao(dados: Partial<Omit<Habito, 'id'>>): HabitoLinhaAtualizacao {
  const linha: HabitoLinhaAtualizacao = {};
  if (dados.idUsuario !== undefined) linha.id_usuario = dados.idUsuario;
  if (dados.nome !== undefined) linha.nome = dados.nome;
  if (dados.categoria !== undefined) linha.categoria = dados.categoria;
  if (dados.descricao !== undefined) linha.descricao = dados.descricao;
  if (dados.frequencia !== undefined) linha.frequencia = dados.frequencia;
  if (dados.dataCriacao !== undefined) linha.data_criacao = dados.dataCriacao;
  if (dados.ativo !== undefined) linha.ativo = dados.ativo;
  return linha;
}

export async function criar(dados: DadosNovoHabito): Promise<Habito> {
  const habito = criarHabito(dados);
  const { data, error } = await supabase
    .from('habitos')
    .insert(habitoParaLinha(habito))
    .select()
    .single();

  if (error) {
    throw erroDoBanco(error, 'criar o hábito');
  }

  return linhaParaHabito(data as HabitoLinha);
}

// Todos os hábitos, na ordem de criação
export async function listar(): Promise<Habito[]> {
  const { data, error } = await supabase
    .from('habitos')
    .select('*')
    .order('criado_em', { ascending: true });

  if (error) {
    throw erroDoBanco(error, 'listar os hábitos');
  }

  const linhas = (data ?? []) as HabitoLinha[];
  return linhas.map(linhaParaHabito);
}

// Hábitos de um usuário, na ordem de criação (a ordem em que a tela Hábitos e o painel mostram)
export async function listarPorUsuario(idUsuario: string): Promise<Habito[]> {
  const { data, error } = await supabase
    .from('habitos')
    .select('*')
    .eq('id_usuario', idUsuario)
    .order('criado_em', { ascending: true });

  if (error) {
    throw erroDoBanco(error, 'listar os hábitos do usuário');
  }

  const linhas = (data ?? []) as HabitoLinha[];
  return linhas.map(linhaParaHabito);
}

export async function buscarPorId(id: string): Promise<Habito | null> {
  const { data, error } = await supabase
    .from('habitos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw erroDoBanco(error, 'buscar o hábito');
  }

  if (!data) {
    return null;
  }

  return linhaParaHabito(data as HabitoLinha);
}

export async function atualizar(
  id: string,
  dados: Partial<Omit<Habito, 'id'>>
): Promise<Habito | null> {
  const linha = dadosParaLinhaAtualizacao(dados);

  // Nada para mudar: devolve o hábito como está (um update sem colunas daria erro no banco)
  if (Object.keys(linha).length === 0) {
    return buscarPorId(id);
  }

  const { data, error } = await supabase
    .from('habitos')
    .update(linha)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    throw erroDoBanco(error, 'atualizar o hábito');
  }

  if (!data) {
    return null;
  }

  return linhaParaHabito(data as HabitoLinha);
}

// As conclusões do hábito são apagadas junto, pelo ON DELETE CASCADE da tabela conclusoes_habito
export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('habitos')
    .delete()
    .eq('id', id);

  if (error) {
    throw erroDoBanco(error, 'excluir o hábito');
  }
}

export async function getHabitsByUser(userId: string): Promise<Habito[]> {
  // Do mais recente ao mais antigo; no mesmo dia, a ordem de criação
  const { data, error } = await supabase
    .from('habitos')
    .select('*')
    .eq('id_usuario', userId)
    .order('data_criacao', { ascending: false })
    .order('criado_em', { ascending: true });

  if (error) {
    throw erroDoBanco(error, 'listar os hábitos do usuário');
  }

  const linhas = (data ?? []) as HabitoLinha[];
  return linhas.map(linhaParaHabito);
}
