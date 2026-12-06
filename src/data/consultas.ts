import type { ConclusaoHabito, Habito } from '../types/habito';
import { atualizar as atualizarHabito, buscarPorId, excluir as excluirHabito, listarPorUsuario } from './habitos';
import { getCompletionsByHabit, listarPorHabitos } from './conclusoesHabito';
import { calcularSequencia, calcularDataRecorde } from '../rules/streak';
import { montarAlteracoesDeEdicao, type DadosEdicao } from '../rules/habito';
import type { ErroComCodigo } from './users';

export interface SequenciaHabito {
  current: number;
  longest: number;
  longestAchievedAt: string | null;
  unit: 'week_equivalents' | 'days';
}

export interface HabitosEConclusoesUsuario {
  habitos: Habito[];
  conclusoes: ConclusaoHabito[];
}

export async function getHabitStreak(habitId: string): Promise<SequenciaHabito> {
  const habito = await buscarPorId(habitId);

  if (!habito) {
    const erro: ErroComCodigo = new Error('Hábito não encontrado');
    erro.code = 'NOT_FOUND';
    throw erro;
  }
  const conclusoes = await getCompletionsByHabit(habitId);
  const datas = conclusoes.map((conclusao) => conclusao.data);

  const sequencia = calcularSequencia(habito.frequencia, datas);

  return {
    current: sequencia.atual,
    longest: sequencia.maior,
    longestAchievedAt: calcularDataRecorde(habito.frequencia, datas),
    unit: habito.frequencia.tipo === 'vezes-semana' ? 'week_equivalents' : 'days',
  };
}

// Hábitos ativos do usuário e as conclusões deles (usado pela página Hábitos e pelo painel lateral)
export async function carregarHabitosDoUsuario(idUsuario: string): Promise<HabitosEConclusoesUsuario> {
  // O banco já devolve só os hábitos (e as conclusões) deste usuário, em vez de a tela baixar tudo e filtrar
  const doUsuario = await listarPorUsuario(idUsuario);
  const habitos = doUsuario.filter((h) => h.ativo !== false);

  const conclusoes = await listarPorHabitos(habitos.map((h) => h.id));

  return { habitos, conclusoes };
}

// Garante que o hábito existe e pertence ao usuário logado
async function buscarHabitoDoUsuario(idUsuario: string, id: string): Promise<Habito> {
  const habito = await buscarPorId(id);
  if (!habito || habito.idUsuario !== idUsuario) {
    throw new Error('Hábito não encontrado para este usuário.');
  }
  return habito;
}

// Edita nome, categoria, descrição e, nos hábitos de "dias da semana", os dias.
// Busca o hábito e o recorde SALVOS, aplica as regras de rules/habito.ts e grava. A conferência não
// usa o que a tela mostra, porque a tela pode estar desatualizada (ou ter sido adulterada).
export async function editarHabitoDoUsuario(
  idUsuario: string,
  id: string,
  dados: DadosEdicao,
  chaveHoje: string
): Promise<Habito> {
  const habito = await buscarHabitoDoUsuario(idUsuario, id);
  const conclusoes = await getCompletionsByHabit(id);
  const datas = conclusoes.map((conclusao) => conclusao.data);
  const recorde = calcularSequencia(habito.frequencia, datas, chaveHoje).maior;

  // O que pode mudar (com ou sem recorde) e a troca de dias ficam em rules/habito.ts
  const resultado = montarAlteracoesDeEdicao(habito, recorde, dados, chaveHoje);
  if ('erro' in resultado) throw new Error(resultado.erro);

  const atualizado = await atualizarHabito(id, resultado.alteracoes);
  if (!atualizado) throw new Error('Hábito não encontrado.');
  return atualizado;
}

// Exclusão real: apaga o hábito e, junto, as conclusões dele (ON DELETE CASCADE no banco)
export async function excluirHabitoDoUsuario(idUsuario: string, id: string): Promise<void> {
  await buscarHabitoDoUsuario(idUsuario, id);
  await excluirHabito(id);
}
