// Arquivo: controle de abas segmentadas equivalente a criarAbas de ui.ts.
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import { juntar } from '../ui';

export interface OpcaoAbaGrupo<T extends string = string> {
  id: T;
  rotulo: string;
}

export interface AbasGrupoProps<T extends string = string> {
  valor: T;
  aoMudar: (id: T) => void;
  opcoes: ReadonlyArray<OpcaoAbaGrupo<T>>;
  rotulo?: string;
  rolagem?: boolean;
}

const ABA_BASE =
  'press min-h-10 flex-1 rounded-[9px] px-3 text-[15px] font-medium whitespace-nowrap';
const ABA_ATIVA = 'bg-surface text-ink shadow-[0_1px_3px_rgb(0_0_0/0.12)]';
const ABA_INATIVA = 'text-ink-2 hover:text-ink';

// Componente controlado de abas com semântica role="tablist" e botões role="tab" com aria-selected.
export function AbasGrupo<T extends string = string>({
  valor,
  aoMudar,
  opcoes,
  rotulo = 'Seções do grupo',
  rolagem = true,
}: AbasGrupoProps<T>) {
  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className={juntar(
        'flex gap-1 rounded-[12px] bg-surface-2 p-1',
        rolagem && 'no-scrollbar overflow-x-auto',
      )}
    >
      {opcoes.map((opcao) => {
        const ativa = opcao.id === valor;
        return (
          <button
            key={opcao.id}
            type="button"
            role="tab"
            aria-selected={ativa}
            onClick={() => aoMudar(opcao.id)}
            className={juntar(ABA_BASE, ativa ? ABA_ATIVA : ABA_INATIVA)}
          >
            {opcao.rotulo}
          </button>
        );
      })}
    </div>
  );
}
