// Arquivo: selo visual do status do período do grupo (Em andamento, Não iniciado, Encerrado).
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import type { StatusPeriodo } from '../../utils/periodo';
import { juntar } from '../ui';
import { Icone } from './Icone';

export interface SeloStatusProps {
  status: StatusPeriodo;
}

const STATUS_VISUAL: Record<StatusPeriodo, { rotulo: string; classe: string }> = {
  andamento: { rotulo: 'Em andamento', classe: 'bg-[#e3f4ea] text-ok' },
  'nao-iniciado': { rotulo: 'Não iniciado', classe: 'bg-[#fbf0c9] text-warn-ink' },
  encerrado: { rotulo: 'Encerrado', classe: 'bg-surface-2 text-closed' },
};

// Exibe o selo colorido e o ícone correspondente ao estado atual do período do grupo.
export function SeloStatus({ status }: SeloStatusProps) {
  const selo = STATUS_VISUAL[status];

  return (
    <span
      className={juntar(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
        selo.classe,
      )}
    >
      {status === 'andamento' && <span className="size-1.5 rounded-full bg-ok" />}
      {status === 'nao-iniciado' && <Icone nome="Clock" tamanho={12} />}
      {status === 'encerrado' && <Icone nome="Lock" tamanho={12} />}
      <span>{selo.rotulo}</span>
    </span>
  );
}
