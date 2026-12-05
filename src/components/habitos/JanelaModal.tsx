'use client';

import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { CLASSE_MODAL } from './estilos';

interface JanelaModalProps {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  // Janelas de confirmação não têm o "×": o foco inicial fica no botão Cancelar
  comBotaoFechar?: boolean;
  estreita?: boolean;
  children: ReactNode;
}

// Base das janelas da página Hábitos (novo/editar hábito e confirmar exclusão).
// Usa o <dialog> nativo, que já traz: foco preso dentro da janela, resto da página inerte,
// Esc para fechar e o fundo escurecido (::backdrop). O conteúdo só existe enquanto a janela
// está aberta, então cada abertura começa do zero (formulário vazio, sem erro antigo).
// O elemento com data-foco-inicial recebe o foco ao abrir.
export function JanelaModal({
  aberto,
  aoFechar,
  titulo,
  comBotaoFechar = true,
  estreita = false,
  children,
}: JanelaModalProps) {
  const idTitulo = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialogo = dialogRef.current;
    if (!dialogo) return;

    if (aberto && !dialogo.open) {
      dialogo.showModal();
      // Sem isso, o navegador foca o primeiro botão da janela (o "×")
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
      className={estreita ? `${CLASSE_MODAL} max-w-md` : CLASSE_MODAL}
      aria-labelledby={idTitulo}
      onClose={aoFechar}
      onClick={aoClicar}
    >
      {aberto && (
        <div className="flex flex-col gap-4 px-6 pt-5 pb-6">
          <div className="flex items-center justify-between">
            <h2 id={idTitulo} className="text-xl font-bold">
              {titulo}
            </h2>
            {comBotaoFechar && (
              <button
                type="button"
                aria-label="Fechar"
                className="cursor-pointer rounded-lg px-2 text-3xl leading-none text-brand-light-gray hover:text-brand-dark"
                onClick={aoFechar}
              >
                &times;
              </button>
            )}
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
