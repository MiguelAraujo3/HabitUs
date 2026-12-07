// Arquivo: item de lista de exibição (somente leitura) de uma atividade do grupo com selo "Feito hoje".
// Task: Etapa 2 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import { Icone } from './Icone';

export interface LinhaAtividadeGrupoProps {
  nome: string;
  pontos: number;
  feitoHoje?: boolean;
}

// Equivalente React de criarLinhaAtividade (components/grupos.ts), distinta de LinhaAtividade.tsx
// (que é a linha editável usada no formulário de criação de grupo).
export function LinhaAtividadeGrupo({ nome, pontos, feitoHoje }: LinhaAtividadeGrupoProps) {
  return (
    <li className="flex items-center gap-3 px-4 py-3.5">
      <span className="min-w-0 flex-1 text-[16px] font-medium">{nome}</span>
      {feitoHoje && (
        <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-xs font-semibold text-black">
          <Icone nome="Check" tamanho={12} espessura={3} />
          Feito hoje
        </span>
      )}
      <span className="tnum rounded-full bg-surface-2 px-2.5 py-1 text-[13px] font-semibold">
        {`+${pontos} pts`}
      </span>
    </li>
  );
}
