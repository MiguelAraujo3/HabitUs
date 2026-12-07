// Arquivo: regra pura que determina o estado do convite conforme o grupo e o vínculo do usuário.
// Task: S1-54 (validação de convite e entrada em grupo).
// Rubrica: Arquitetura Next.js/TS.

import type { Grupo, Membro } from '../data/modelo';

export type EstadoConvite = 'invalido' | 'encerrado' | 'bloqueado' | 'ja-membro' | 'entrar';

// Por que função pura e nessa ordem: recebe os dados já buscados (sem tocar no Supabase) e avalia
// bloqueado e ja-membro antes de grupo.encerrado. Assim, quem já era membro continua podendo abrir
// um grupo encerrado para ver o ranking final, e quem foi expulso continua vendo o aviso de bloqueio.
/**
 * Decide o estado da tela de convite a partir do grupo e do vínculo do usuário.
 *
 * Ordem de decisão (prioridade):
 * 1. grupo null -> 'invalido'
 * 2. membro existe e bloqueado -> 'bloqueado'
 * 3. membro existe -> 'ja-membro'
 * 4. grupo.encerrado -> 'encerrado'
 * 5. caso contrário -> 'entrar'
 */
export function decidirEstadoConvite(entrada: {
  grupo: Grupo | null;
  membro: Membro | null;
}): EstadoConvite {
  const { grupo, membro } = entrada;
  if (!grupo) return 'invalido';
  if (membro?.bloqueado) return 'bloqueado';
  if (membro) return 'ja-membro';
  if (grupo.encerrado) return 'encerrado';
  return 'entrar';
}
