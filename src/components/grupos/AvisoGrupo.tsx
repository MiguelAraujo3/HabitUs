// Arquivo: faixa de aviso semântico (info, warn, danger) equivalente a criarAviso de ui.ts.
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import type { ReactNode } from 'react';
import { juntar, type TomAviso } from '../ui';
import { Icone } from './Icone';

export interface AvisoGrupoProps {
  tom: TomAviso;
  iconeNome?: string;
  children: ReactNode;
}

const AVISO_TONS: Record<TomAviso, string> = {
  info: 'bg-action-tint text-[#1e3a8a]',
  warn: 'bg-[#fbf0c9] text-warn-ink',
  danger: 'bg-danger-tint text-danger',
};

// Exibe uma mensagem destacada com cor semântica e ícone opcional à esquerda.
export function AvisoGrupo({ tom, iconeNome, children }: AvisoGrupoProps) {
  return (
    <div
      className={juntar(
        'flex items-start gap-2.5 rounded-[12px] px-3.5 py-3 text-[14px] leading-5 font-medium',
        AVISO_TONS[tom],
      )}
    >
      {iconeNome && <Icone nome={iconeNome} tamanho={18} classe="mt-px shrink-0" />}
      <div>{children}</div>
    </div>
  );
}
