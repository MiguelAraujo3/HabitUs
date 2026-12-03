'use client';

import { useState } from 'react';
import type { Habito } from '../../types/habito';
import { CLASSE_BTN_PERIGO, CLASSE_BTN_SECUNDARIO, CLASSE_ERRO } from './estilos';
import { JanelaModal } from './JanelaModal';

interface ModalConfirmarExclusaoProps {
  habito: Habito | null; // null = janela fechada
  aoFechar: () => void;
  aoConfirmar: (habito: Habito) => Promise<void>; // lança erro se não conseguir excluir
}

// Conteúdo separado para o erro e o "excluindo..." começarem do zero a cada abertura
function ConteudoConfirmacao({
  habito,
  aoFechar,
  aoConfirmar,
}: {
  habito: Habito;
  aoFechar: () => void;
  aoConfirmar: (habito: Habito) => Promise<void>;
}) {
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState('');

  async function confirmar(): Promise<void> {
    setExcluindo(true);
    setErro('');
    try {
      await aoConfirmar(habito); // se deu certo, a página fecha a janela
    } catch (e) {
      console.error(e);
      setErro('Não foi possível excluir o hábito. Tente novamente.');
      setExcluindo(false);
    }
  }

  return (
    <>
      <p className="leading-normal text-brand-light-gray">
        {`Tem certeza que deseja excluir "${habito.nome}"? ` +
          'O histórico de conclusões e o recorde deste hábito também serão apagados. ' +
          'Essa ação não pode ser desfeita.'}
      </p>
      {erro && (
        <p className={CLASSE_ERRO} role="alert">
          {erro}
        </p>
      )}
      <div className="flex justify-end gap-3">
        {/* O foco começa em "Cancelar": o caminho seguro */}
        <button type="button" className={CLASSE_BTN_SECUNDARIO} onClick={aoFechar} data-foco-inicial>
          Cancelar
        </button>
        <button type="button" className={CLASSE_BTN_PERIGO} disabled={excluindo} onClick={confirmar}>
          Excluir
        </button>
      </div>
    </>
  );
}

export function ModalConfirmarExclusao({ habito, aoFechar, aoConfirmar }: ModalConfirmarExclusaoProps) {
  return (
    <JanelaModal aberto={habito !== null} aoFechar={aoFechar} titulo="Excluir hábito?" comBotaoFechar={false} estreita>
      {habito && <ConteudoConfirmacao habito={habito} aoFechar={aoFechar} aoConfirmar={aoConfirmar} />}
    </JanelaModal>
  );
}
