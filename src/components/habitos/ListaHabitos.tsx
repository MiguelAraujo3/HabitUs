'use client';

import { useState } from 'react';
import type { ConclusaoHabito, Habito } from '../../types/habito';
import { CLASSE_BTN_NOVO } from './estilos';
import { IconeSvg } from './IconeSvg';
import { ItemHabito } from './ItemHabito';
import { ItemNaoHoje } from './ItemNaoHoje';

interface ListaHabitosProps {
  total: number; // todos os hábitos do usuário (0 = estado vazio)
  deHoje: Habito[];
  foraHoje: Habito[];
  conclusoes: ConclusaoHabito[];
  chaveHoje: string;
  carregando: boolean;
  aoAlternar: (idHabito: string) => void;
  aoNovoHabito: () => void;
  aoEditar: (habito: Habito) => void;
  aoExcluir: (habito: Habito) => void;
}

export function ListaHabitos({
  total,
  deHoje,
  foraHoje,
  conclusoes,
  chaveHoje,
  carregando,
  aoAlternar,
  aoNovoHabito,
  aoEditar,
  aoExcluir,
}: ListaHabitosProps) {
  const [naoHojeAberto, setNaoHojeAberto] = useState(true);

  if (carregando) {
    return (
      <p className="py-8 text-center text-base text-brand-light-gray" role="status">
        Carregando hábitos…
      </p>
    );
  }

  // Estado vazio (nenhum hábito cadastrado)
  if (total === 0) {
    return (
      <section className="rounded-2xl bg-white px-6 py-12 text-center">
        <div className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-(--lima-suave)">
          <IconeSvg nome="check" className="size-7.5" />
        </div>
        <h2 className="mb-2 text-xl font-bold">Nenhum hábito ainda</h2>
        <p className="mx-auto mb-5 max-w-sm text-base leading-normal text-brand-light-gray">
          Crie o seu primeiro hábito e comece a construir uma sequência.
        </p>
        <button type="button" className={CLASSE_BTN_NOVO} onClick={aoNovoHabito}>
          <IconeSvg nome="mais" className="size-4.5" />
          Novo hábito
        </button>
      </section>
    );
  }

  return (
    <>
      <section className="overflow-hidden rounded-2xl bg-white" aria-label="Hábitos de hoje">
        <ul>
          {deHoje.length === 0 ? (
            <li className="px-5 py-7 text-center text-base text-brand-light-gray">
              Nenhum hábito programado para hoje.
            </li>
          ) : (
            deHoje.map((habito) => (
              <ItemHabito
                key={habito.id}
                habito={habito}
                conclusoes={conclusoes}
                chaveHoje={chaveHoje}
                aoAlternar={aoAlternar}
                aoEditar={aoEditar}
                aoExcluir={aoExcluir}
              />
            ))
          )}
        </ul>
      </section>

      {/* Hábitos que não são de hoje */}
      {foraHoje.length > 0 && (
        <section className="mt-3">
          <button
            type="button"
            className="group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-base font-semibold text-brand-light-gray"
            aria-expanded={naoHojeAberto}
            aria-controls="lista-nao-hoje"
            onClick={() => setNaoHojeAberto((aberto) => !aberto)}
          >
            <span>Não é hoje ({foraHoje.length})</span>
            <IconeSvg
              nome="seta-cima"
              className="size-4.5 transition-transform duration-200 group-aria-[expanded=false]:rotate-180"
            />
          </button>
          <div id="lista-nao-hoje" className="mt-2.5 overflow-hidden rounded-2xl bg-white" hidden={!naoHojeAberto}>
            {foraHoje.map((habito) => (
              <ItemNaoHoje
                key={habito.id}
                habito={habito}
                conclusoes={conclusoes}
                chaveHoje={chaveHoje}
                aoEditar={aoEditar}
                aoExcluir={aoExcluir}
              />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
