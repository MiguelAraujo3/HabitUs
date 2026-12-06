// Arquivo: cartão de estado vazio ou erro amigável equivalente a criarVazio de ui.ts.
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import type { ReactNode } from 'react';
import { Icone } from './Icone';

export interface EstadoVazioProps {
  iconeNome?: string;
  titulo: string;
  texto?: string;
  acao?: ReactNode;
}

// Renderiza o bloco tracejado centralizado com ícone, título, descrição opcional e slot de ações.
export function EstadoVazio({
  iconeNome = 'Clock',
  titulo,
  texto,
  acao,
}: EstadoVazioProps) {
  return (
    <div className="flex flex-col items-center rounded-[18px] border border-dashed border-line bg-surface px-6 py-12 text-center">
      <span className="flex size-14 items-center justify-center rounded-full bg-surface-2 text-ink-2">
        <Icone nome={iconeNome} tamanho={26} />
      </span>
      <h2 className="mt-4 text-[20px] leading-[26px] font-bold">{titulo}</h2>
      {texto && (
        <p className="mt-1 max-w-[34ch] text-[16px] leading-[22px] text-ink-2">{texto}</p>
      )}
      {acao && <div className="mt-5 flex flex-wrap justify-center gap-2">{acao}</div>}
    </div>
  );
}
