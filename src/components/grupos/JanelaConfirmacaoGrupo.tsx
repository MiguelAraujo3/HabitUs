'use client';

import { useState, type ReactNode } from 'react';
import { JanelaModal } from '../habitos/JanelaModal';
import { classeBotao } from '../ui';

interface JanelaConfirmacaoGrupoProps {
  aberta: boolean;
  aoFechar: () => void;
  titulo: string;
  textoConfirmar: string;
  aoConfirmar: () => Promise<void>;
  children: ReactNode;
}

function ConteudoConfirmacaoGrupo({
  aoFechar,
  textoConfirmar,
  aoConfirmar,
  children,
}: Omit<JanelaConfirmacaoGrupoProps, 'aberta' | 'titulo'>) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  async function confirmar(): Promise<void> {
    if (enviando) return;
    setEnviando(true);
    setErro('');
    try {
      await aoConfirmar();
    } catch (e: unknown) {
      const mensagem =
        e instanceof Error && e.message.trim().length > 0
          ? e.message
          : 'Não foi possível concluir a ação. Tente novamente.';
      setErro(mensagem);
      setEnviando(false);
    }
  }

  return (
    <>
      <div className="space-y-3 text-[16px] leading-[22px] text-ink-2">{children}</div>
      {erro && (
        <p
          className="rounded-[12px] border border-danger/30 bg-danger-tint px-3.5 py-2.5 text-[14px] font-medium text-danger"
          role="alert"
        >
          {erro}
        </p>
      )}
      <div className="mt-2 flex flex-col gap-2">
        <button
          type="button"
          className={classeBotao('dangerSolid', 'padrao', 'w-full')}
          disabled={enviando}
          onClick={confirmar}
        >
          {enviando ? '...' : textoConfirmar}
        </button>
        <button
          type="button"
          className={classeBotao('secondary', 'padrao', 'w-full')}
          disabled={enviando}
          onClick={aoFechar}
          data-foco-inicial
        >
          Cancelar
        </button>
      </div>
    </>
  );
}

export function JanelaConfirmacaoGrupo({
  aberta,
  aoFechar,
  titulo,
  textoConfirmar,
  aoConfirmar,
  children,
}: JanelaConfirmacaoGrupoProps) {
  return (
    <JanelaModal aberto={aberta} aoFechar={aoFechar} titulo={titulo} comBotaoFechar={false} estreita>
      <ConteudoConfirmacaoGrupo
        aoFechar={aoFechar}
        textoConfirmar={textoConfirmar}
        aoConfirmar={aoConfirmar}
      >
        {children}
      </ConteudoConfirmacaoGrupo>
    </JanelaModal>
  );
}
