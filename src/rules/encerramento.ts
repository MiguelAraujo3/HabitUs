// Regra PURA de encerramento do grupo (US22 / Task #83). Nada toca DOM/storage/relógio escondido.
// Reusa US21 (ranking) + US20 (chaveDia local) + utils/periodo (statusDoPeriodo). Não duplicar.
import { chaveDia } from './conclusaoGrupo';
import { statusDoPeriodo } from '../utils/periodo';

export interface GrupoParaEncerrar {
  id?: string;
  encerrado?: boolean | null;
  dataInicio?: string | null; // 'AAAA-MM-DD'
  dataFim?: string | null; // 'AAAA-MM-DD'; sem data final -> não encerra por data
  rankingFinal?: unknown[] | ResultadoFinalMembro[] | null; // repo `ranking_final`; ver adaptador
  resultadoFinal?: ResultadoFinalMembro[] | null; // alias documentado (pedido); persistência real: rankingFinal
}

// Fonte só do que `grupoEncerrado` precisa (não exigir Grupo inteiro).
export type GrupoEncerramento = Pick<GrupoParaEncerrar, 'encerrado' | 'dataInicio' | 'dataFim'>;

export interface ResultadoFinalMembro {
  membroId: string;
  nome: string;
  pontos: number;
  posicao: number;
  usuario?: string;
}

// grupoEncerrado(grupo, agora) -> true se `encerrado` OU data final já passou.
// DIA FINAL: `agora` na `dataFim` (AAAA-MM-DD local) AINDA NÃO está encerrado; encerra ao virar o dia (chaveDia > dataFim).
// `dataFim` ausente/vazia -> não encerra por data (só `encerrado` explícito). Reusa chaveDia (US20, data local).
export function grupoEncerrado(grupo: GrupoEncerramento | null | undefined, agora: Date | string | number = new Date()): boolean {
  if (!grupo) return false;
  if (grupo.encerrado) return true;

  const fim = grupo.dataFim;
  if (!fim || !fim.trim()) return false; // sem data final definida -> não encerra por data

  const hoje = chaveDia(agora);
  // mesma regra do app: encerrado só quando hoje > dataFim
  if (hoje > fim) return true;
  // reforço statusDoPeriodo quando há início+fim
  if (grupo.dataInicio && statusDoPeriodo(grupo.dataInicio, fim, hoje) === 'encerrado') return true;

  return false;
}

// Resultado salvo é DEFINITIVO. Se já encerrado com ranking, devolve o salvo (não recalcula).
export function rankingFinalSalvo(
  grupo: { rankingFinal?: unknown[] | ResultadoFinalMembro[] | null; resultadoFinal?: ResultadoFinalMembro[] | null } | null | undefined
): ResultadoFinalMembro[] | null {
  const salvo = grupo?.rankingFinal ?? grupo?.resultadoFinal ?? null;
  return salvo ? (salvo as ResultadoFinalMembro[]) : null;
}

// Mensagem única de bloqueio (US20 integração).
export const MSG_DESAFIO_ENCERRADO = 'Este desafio já foi encerrado';
