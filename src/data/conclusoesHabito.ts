import { supabase } from '../lib/supabase';
import type { ConclusaoHabito } from '../types/habito';
import { criarConclusaoHabito } from './modelo';
import { erroDoBanco, type ErroSupabase } from './erroBanco';
import { hoje, paraChave } from '../utils/datas';

export interface DadosNovaConclusaoHabito {
  id?: string;
  idHabito: string;
  data?: string;
}

export interface ResultadoAlternarConclusao {
  marcado: boolean;
  conclusao: ConclusaoHabito;
}

// Linha da tabela conclusoes_habito (supabase/migrations/002_habitos.sql).
// A tabela tem UNIQUE (id_habito, data): no máximo uma conclusão por hábito por dia.
interface ConclusaoLinha {
  id: string;
  id_habito: string;
  data: string;
}

interface ConclusaoLinhaAtualizacao {
  id_habito?: string;
  data?: string;
}

function linhaParaConclusao(linha: ConclusaoLinha): ConclusaoHabito {
  return {
    id: linha.id,
    idHabito: linha.id_habito,
    data: linha.data,
  };
}

function conclusaoParaLinha(conclusao: ConclusaoHabito): ConclusaoLinha {
  return {
    id: conclusao.id,
    id_habito: conclusao.idHabito,
    data: conclusao.data,
  };
}

function dadosParaLinhaAtualizacao(
  dados: Partial<Omit<ConclusaoHabito, 'id'>>
): ConclusaoLinhaAtualizacao {
  const linha: ConclusaoLinhaAtualizacao = {};
  if (dados.idHabito !== undefined) linha.id_habito = dados.idHabito;
  if (dados.data !== undefined) linha.data = dados.data;
  return linha;
}

// O Supabase devolve no máximo 1000 linhas por consulta. Para listar tudo (as conclusões
// crescem todo dia e a sequência/recorde dependem de todas), buscamos página por página.
const TAMANHO_PAGINA = 1000;

type RespostaPagina = PromiseLike<{ data: ConclusaoLinha[] | null; error: ErroSupabase | null }>;

async function buscarTodasAsPaginas(
  montarConsulta: (de: number, ate: number) => RespostaPagina,
  acao: string
): Promise<ConclusaoHabito[]> {
  const conclusoes: ConclusaoHabito[] = [];

  for (let de = 0; ; de += TAMANHO_PAGINA) {
    const { data, error } = await montarConsulta(de, de + TAMANHO_PAGINA - 1);
    if (error) {
      throw erroDoBanco(error, acao);
    }
    const linhas = data ?? [];
    conclusoes.push(...linhas.map(linhaParaConclusao));
    if (linhas.length < TAMANHO_PAGINA) break;
  }

  return conclusoes;
}

export async function criar(dados: DadosNovaConclusaoHabito): Promise<ConclusaoHabito> {
  const conclusao = criarConclusaoHabito(dados);
  const { data, error } = await supabase
    .from('conclusoes_habito')
    .insert(conclusaoParaLinha(conclusao))
    .select()
    .single();

  if (error) {
    throw erroDoBanco(error, 'registrar a conclusão do hábito');
  }

  return linhaParaConclusao(data as ConclusaoLinha);
}

export async function listar(): Promise<ConclusaoHabito[]> {
  return buscarTodasAsPaginas(
    (de, ate) =>
      supabase
        .from('conclusoes_habito')
        .select('*')
        .order('data', { ascending: true })
        .order('id', { ascending: true })
        .range(de, ate),
    'listar as conclusões'
  );
}

// Conclusões de vários hábitos de uma vez (usado para carregar a tela Hábitos e o painel)
export async function listarPorHabitos(idsHabitos: string[]): Promise<ConclusaoHabito[]> {
  if (idsHabitos.length === 0) return [];

  return buscarTodasAsPaginas(
    (de, ate) =>
      supabase
        .from('conclusoes_habito')
        .select('*')
        .in('id_habito', idsHabitos)
        .order('data', { ascending: true })
        .order('id', { ascending: true })
        .range(de, ate),
    'listar as conclusões dos hábitos'
  );
}

export async function buscarPorId(id: string): Promise<ConclusaoHabito | null> {
  const { data, error } = await supabase
    .from('conclusoes_habito')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) {
    throw erroDoBanco(error, 'buscar a conclusão');
  }

  if (!data) {
    return null;
  }

  return linhaParaConclusao(data as ConclusaoLinha);
}

export async function atualizar(
  id: string,
  dados: Partial<Omit<ConclusaoHabito, 'id'>>
): Promise<ConclusaoHabito | null> {
  const linha = dadosParaLinhaAtualizacao(dados);

  // Nada para mudar: devolve a conclusão como está (um update sem colunas daria erro no banco)
  if (Object.keys(linha).length === 0) {
    return buscarPorId(id);
  }

  const { data, error } = await supabase
    .from('conclusoes_habito')
    .update(linha)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error) {
    throw erroDoBanco(error, 'atualizar a conclusão');
  }

  if (!data) {
    return null;
  }

  return linhaParaConclusao(data as ConclusaoLinha);
}

export async function excluir(id: string): Promise<void> {
  const { error } = await supabase
    .from('conclusoes_habito')
    .delete()
    .eq('id', id);

  if (error) {
    throw erroDoBanco(error, 'excluir a conclusão');
  }
}

// Conclusões de um hábito, da mais recente para a mais antiga
export async function getCompletionsByHabit(habitId: string): Promise<ConclusaoHabito[]> {
  return buscarTodasAsPaginas(
    (de, ate) =>
      supabase
        .from('conclusoes_habito')
        .select('*')
        .eq('id_habito', habitId)
        .order('data', { ascending: false })
        .order('id', { ascending: true })
        .range(de, ate),
    'listar as conclusões do hábito'
  );
}

// Conclusão do hábito em um dia, ou null se não houver
async function buscarDoDia(idHabito: string, chave: string): Promise<ConclusaoHabito | null> {
  const { data, error } = await supabase
    .from('conclusoes_habito')
    .select('*')
    .eq('id_habito', idHabito)
    .eq('data', chave)
    .maybeSingle();

  if (error) {
    throw erroDoBanco(error, 'buscar a conclusão do dia');
  }

  return data ? linhaParaConclusao(data as ConclusaoLinha) : null;
}

// Marca ou desmarca o hábito HOJE. A tabela só aceita uma conclusão por hábito por dia
// (UNIQUE), então a ordem é: tenta apagar a de hoje; se não havia, cria.
// Devolve { marcado, conclusao }: marcado = true se agora está feito; conclusao = a criada
// (ao marcar) ou a removida (ao desmarcar).
export async function alternarConclusaoHoje(idHabito: string): Promise<ResultadoAlternarConclusao> {
  const chave = paraChave(hoje());

  const { data: removidas, error: erroRemover } = await supabase
    .from('conclusoes_habito')
    .delete()
    .eq('id_habito', idHabito)
    .eq('data', chave)
    .select();

  if (erroRemover) {
    throw erroDoBanco(erroRemover, 'desmarcar o hábito');
  }

  const linhasRemovidas = (removidas ?? []) as ConclusaoLinha[];
  if (linhasRemovidas.length > 0) {
    return { marcado: false, conclusao: linhaParaConclusao(linhasRemovidas[0]) };
  }

  const conclusao = criarConclusaoHabito({ idHabito, data: chave });
  const { error: erroCriar } = await supabase
    .from('conclusoes_habito')
    .insert(conclusaoParaLinha(conclusao));

  if (erroCriar) {
    // Duas marcações ao mesmo tempo (ex.: dois cliques ou duas abas): a outra chegou primeiro
    // e o UNIQUE barrou esta. Na prática o hábito já está marcado hoje.
    if (erroCriar.code === '23505') {
      const existente = await buscarDoDia(idHabito, chave);
      if (existente) return { marcado: true, conclusao: existente };
    }
    throw erroDoBanco(erroCriar, 'marcar o hábito');
  }

  return { marcado: true, conclusao };
}
