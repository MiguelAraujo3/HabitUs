'use client';

import { conclusaoDoDia } from '../../rules/habitosDoDia';
import { rotuloFrequencia } from '../../rules/frequencia';
import { ROTULOS_CATEGORIA, chaveCategoria } from '../../rules/habito';
import { formatarSequencia } from '../../utils/sequencia';
import type { ConclusaoHabito, Habito } from '../../types/habito';
import { sequenciaDoHabito, textoStatus } from './apresentacao';
import { CLASSE_CHECK_FEITO, CLASSE_CHECK_PENDENTE, CLASSE_ITEM, CLASSE_ITEM_FEITO, CORES_CATEGORIA } from './estilos';
import { IconeSvg } from './IconeSvg';

interface ItemHabitoProps {
  habito: Habito;
  conclusoes: ConclusaoHabito[];
  chaveHoje: string;
  aoAlternar: (idHabito: string) => void;
}

// Hábito de hoje: botão de marcar, nome, sequência, etiquetas e status
export function ItemHabito({ habito, conclusoes, chaveHoje, aoAlternar }: ItemHabitoProps) {
  const feito = conclusaoDoDia(habito, conclusoes, chaveHoje) !== null;
  const chaveCat = chaveCategoria(habito.categoria);
  const cor = CORES_CATEGORIA[chaveCat] ?? CORES_CATEGORIA.outros;
  const seq = sequenciaDoHabito(habito, conclusoes, chaveHoje);
  const rotuloSequencia = `Sequência atual: ${formatarSequencia(seq.atual)}`;

  return (
    <li className={feito ? CLASSE_ITEM_FEITO : CLASSE_ITEM} data-id={habito.id}>
      <button
        type="button"
        className={feito ? CLASSE_CHECK_FEITO : CLASSE_CHECK_PENDENTE}
        aria-pressed={feito}
        aria-label={`${feito ? 'Desmarcar' : 'Concluir'} ${habito.nome}`}
        onClick={() => aoAlternar(habito.id)}
      >
        <IconeSvg nome="check" className={feito ? 'size-5.5 opacity-100' : 'size-5.5 opacity-0'} />
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-3">
          <h3 className="min-w-0 flex-1 break-words text-lg font-semibold tracking-tight">{habito.nome}</h3>
          <span
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--chama-bg) px-3 py-1 text-sm font-semibold text-(--chama-ink)"
            role="img"
            title={rotuloSequencia}
            aria-label={rotuloSequencia}
          >
            <IconeSvg nome="chama" className="size-3.5" />
            <span aria-hidden="true">{seq.atual}</span>
          </span>
        </div>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${cor}`}>
            <IconeSvg nome={chaveCat} className="size-3.5" />
            <span>{ROTULOS_CATEGORIA[chaveCat]}</span>
          </span>
          {/* A frequência ("Todos os dias", "Seg, Qua, Sex", "4x por semana") fica visível no cartão */}
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700"
            data-frequencia={habito.frequencia.tipo}
          >
            <IconeSvg nome="calendario" className="size-3.5" />
            <span>{rotuloFrequencia(habito.frequencia)}</span>
          </span>
        </div>

        <p className="mt-2 text-sm text-brand-light-gray">
          {textoStatus(habito, seq, feito, conclusoes, chaveHoje)}
        </p>

        {habito.descricao && (
          <p className="mt-2.5 break-words text-sm leading-snug text-brand-light-gray">{habito.descricao}</p>
        )}
      </div>
    </li>
  );
}
