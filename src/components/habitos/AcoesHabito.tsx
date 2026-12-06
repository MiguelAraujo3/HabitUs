'use client';

import type { Habito } from '../../types/habito';
import { CLASSE_BTN_ACAO, CLASSE_BTN_ACAO_PERIGO } from './estilos';
import { IconeSvg } from './IconeSvg';

interface AcoesHabitoProps {
  habito: Habito;
  aoEditar: (habito: Habito) => void;
  aoExcluir: (habito: Habito) => void;
}

// Botões de editar e excluir (iguais no cartão do dia e em "Não é hoje")
export function AcoesHabito({ habito, aoEditar, aoExcluir }: AcoesHabitoProps) {
  return (
    <div className="ml-auto flex shrink-0 gap-1">
      <button
        type="button"
        className={CLASSE_BTN_ACAO}
        aria-label={`Editar ${habito.nome}`}
        title="Editar"
        onClick={() => aoEditar(habito)}
      >
        <IconeSvg nome="lapis" className="size-4.5" />
      </button>
      <button
        type="button"
        className={CLASSE_BTN_ACAO_PERIGO}
        aria-label={`Excluir ${habito.nome}`}
        title="Excluir"
        onClick={() => aoExcluir(habito)}
      >
        <IconeSvg nome="lixeira" className="size-4.5" />
      </button>
    </div>
  );
}
