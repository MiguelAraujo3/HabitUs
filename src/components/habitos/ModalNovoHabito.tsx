'use client';

import { useEffect, useId, useRef, type MouseEvent } from 'react';
import type { DadosFormularioHabito } from '../../types/habito';
import { CLASSE_MODAL } from './estilos';
import { FormularioNovoHabito } from './FormularioNovoHabito';

interface ModalNovoHabitoProps {
  aberto: boolean;
  aoFechar: () => void;
  aoSalvar: (dados: DadosFormularioHabito) => Promise<unknown>;
}

// Janela do "Novo hábito". Usa o <dialog> nativo, que já traz: foco preso dentro da janela,
// resto da página inerte, Esc para fechar e o fundo escurecido (::backdrop).
// O formulário só existe enquanto a janela está aberta, então cada abertura começa do zero.
export function ModalNovoHabito({ aberto, aoFechar, aoSalvar }: ModalNovoHabitoProps) {
  const idTitulo = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = dialogRef.current;
    if (!dialogo) return;

    if (aberto && !dialogo.open) {
      dialogo.showModal();
      // O cursor começa no nome (sem isso, o navegador foca o primeiro botão: o "×")
      dialogo.querySelector<HTMLElement>('[data-foco-inicial]')?.focus();
    } else if (!aberto && dialogo.open) {
      dialogo.close();
    }
  }, [aberto]);

  // Clique no fundo escuro (no próprio <dialog>, fora do conteúdo) fecha a janela
  function aoClicar(evento: MouseEvent<HTMLDialogElement>): void {
    if (evento.target === evento.currentTarget) aoFechar();
  }

  return (
    // onClose cobre o Esc: o navegador fecha o <dialog> e avisamos a página
    <dialog
      ref={dialogRef}
      className={CLASSE_MODAL}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={aoClicar}
    >
      {aberto && (
        <div className="flex flex-col gap-4 px-6 pt-5 pb-6">
          <div className="flex items-center justify-between">
            <h2 id={idTitulo} className="text-xl font-bold">
              Novo hábito
            </h2>
            <button
              type="button"
              aria-label="Fechar"
              className="cursor-pointer rounded-lg px-2 text-3xl leading-none text-brand-light-gray hover:text-brand-dark"
              onClick={aoFechar}
            >
              &times;
            </button>
          </div>
          <FormularioNovoHabito aoSalvar={aoSalvar} aoCancelar={aoFechar} />
        </div>
      )}
    </dialog>
  );
}
