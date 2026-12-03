'use client';

import { rotuloFrequencia } from '../../rules/frequencia';
import type { ConclusaoHabito, Habito } from '../../types/habito';
import { AcoesHabito } from './AcoesHabito';
import { sequenciaDoHabito, textoSequencia } from './apresentacao';

interface ItemNaoHojeProps {
  habito: Habito;
  conclusoes: ConclusaoHabito[];
  chaveHoje: string;
  aoEditar: (habito: Habito) => void;
  aoExcluir: (habito: Habito) => void;
}

// Hábito de "dias da semana" que não é de hoje: aparece sem o botão de marcar
export function ItemNaoHoje({ habito, conclusoes, chaveHoje, aoEditar, aoExcluir }: ItemNaoHojeProps) {
  const seq = sequenciaDoHabito(habito, conclusoes, chaveHoje);

  return (
    <div className="flex items-center gap-3 border-b border-(--line) px-4 py-4 last:border-b-0">
      <div className="min-w-0 flex-1">
        <h3 className="break-words text-base font-medium">{habito.nome}</h3>
        <p className="mt-1 text-sm text-brand-light-gray">
          Dias: {rotuloFrequencia(habito.frequencia)} · {textoSequencia(seq)}
        </p>
      </div>
      <AcoesHabito habito={habito} aoEditar={aoEditar} aoExcluir={aoExcluir} />
      <span className="hidden whitespace-nowrap text-sm font-medium text-brand-light-gray sm:inline">
        Não é hoje
      </span>
    </div>
  );
}
