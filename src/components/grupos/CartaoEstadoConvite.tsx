// Arquivo: cartão apresentacional que padroniza o layout de todos os estados da tela de convite.
// Task: C-2 (tela de convite em React) e S1-54 (fluxo de entrada por convite).
// Rubrica: Componentes React.

// Client Component pois utiliza o componente Icone para desenhar os SVGs no cliente.
'use client';

import type { ReactNode } from 'react';
import { formatarDia } from '../../utils/periodo';
import { visualDaCategoria } from '../categoriasVisual';
import { FAMILIAS, juntar } from '../ui';
import { Icone } from './Icone';

export type TomConvite = 'neutro' | 'lima' | 'perigo' | 'acao' | 'encerrado';

export interface MetaConviteProps {
  categoria: string;
  dataInicio: string;
  dataFim: string;
}

export interface CartaoEstadoConviteProps {
  iconeNome: string;
  tom: TomConvite;
  titulo: string;
  texto: string;
  meta?: MetaConviteProps;
  erro?: string | null;
  children?: ReactNode;
}

const TONS_CONVITE: Record<TomConvite, string> = {
  neutro: 'bg-surface-2 text-ink-2',
  lima: 'bg-lime text-black',
  perigo: 'bg-danger-tint text-danger',
  acao: 'bg-action-tint text-action',
  encerrado: 'bg-surface-2 text-closed',
};

// Componente puramente visual (sem estado nem acesso a serviços): recebe por props o ícone,
// a cor semântica (tom), textos, metadados opcionais do grupo, erro e ações (children),
// evitando duplicar marcação nos vários cenários decididos em TelaConvite.
export function CartaoEstadoConvite({
  iconeNome,
  tom,
  titulo,
  texto,
  meta,
  erro,
  children,
}: CartaoEstadoConviteProps) {
  const visualCategoria = meta ? visualDaCategoria(meta.categoria) : null;

  return (
    <div className="w-full max-w-[420px] rounded-[22px] bg-surface p-6 text-center shadow-[0_2px_12px_rgb(0_0_0/0.06)]">
      <span
        className={juntar(
          'mx-auto flex size-16 items-center justify-center rounded-full',
          TONS_CONVITE[tom],
        )}
      >
        {/* Quando o ícone é Loader2 (estado carregando), aplica rotação contínua animate-spin */}
        <Icone
          nome={iconeNome}
          tamanho={30}
          classe={iconeNome === 'Loader2' ? 'animate-spin' : undefined}
        />
      </span>

      <h1 className="mt-5 text-[26px] leading-8 font-bold tracking-[-0.02em]">{titulo}</h1>
      <p className="mt-2 text-[16px] leading-[22px] text-ink-2">{texto}</p>

      {meta && visualCategoria && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-[14px] bg-surface-2 p-3 text-[13px] text-ink-2">
          <span
            className={juntar(
              'inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium leading-4',
              FAMILIAS[visualCategoria.familia],
            )}
          >
            <Icone nome={visualCategoria.icone} tamanho={13} classe="shrink-0" />
            <span>{visualCategoria.rotulo}</span>
          </span>
          <span>
            {formatarDia(meta.dataInicio)} – {formatarDia(meta.dataFim)}
          </span>
        </div>
      )}

      {erro && (
        <div
          role="alert"
          className="mt-4 flex items-center justify-center gap-2 rounded-[12px] bg-danger-tint px-3.5 py-2.5 text-[14px] font-medium text-danger"
        >
          <Icone nome="AlertCircle" tamanho={16} classe="shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {children && <div className="mt-6 flex flex-col gap-2">{children}</div>}
    </div>
  );
}
