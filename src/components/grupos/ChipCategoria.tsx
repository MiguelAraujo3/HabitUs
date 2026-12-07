// Arquivo: chip visual de categoria do grupo (ícone, cor da família e rótulo).
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import { visualDaCategoria } from '../categoriasVisual';
import { FAMILIAS, juntar } from '../ui';
import { Icone } from './Icone';

export interface ChipCategoriaProps {
  categoria: string;
}

// Reaproveita o mapa visualDaCategoria e a tabela FAMILIAS para exibir categoria com ícone e cor.
export function ChipCategoria({ categoria }: ChipCategoriaProps) {
  const visualCategoria = visualDaCategoria(categoria);

  return (
    <span
      className={juntar(
        'inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-4 font-medium',
        FAMILIAS[visualCategoria.familia],
      )}
    >
      <Icone nome={visualCategoria.icone} tamanho={13} classe="shrink-0" />
      <span>{visualCategoria.rotulo}</span>
    </span>
  );
}
