import type { Grupo, Membro } from '../data/modelo';

export type EstadoConvite = 'invalido' | 'encerrado' | 'bloqueado' | 'ja-membro' | 'entrar';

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
