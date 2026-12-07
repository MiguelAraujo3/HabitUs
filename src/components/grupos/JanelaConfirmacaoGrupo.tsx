// Arquivo: modal genérica de confirmação para ações críticas em grupos (excluir, sair e remover membro).
// Task: S1-48/50/51 (janelas de confirmação de ações do dono e saída do grupo).
// Rubrica: Componentes React e Gerência de estado.

// Client Component pois controla estados locais de envio/erro (useState) e eventos de clique (onClick).
'use client';

import { useState, type ReactNode } from 'react';
import { JanelaModal } from '../habitos/JanelaModal';
import { classeBotao } from '../ui';

// Por que recebe tudo por props em vez de ler o DOM da tela: mantém a janela reutilizável e
// previsível (cada caso de uso injeta título, texto e a Promise aoConfirmar sem acoplar à página).
interface JanelaConfirmacaoGrupoProps {
  aberta: boolean;
  aoFechar: () => void;
  titulo: string;
  textoConfirmar: string;
  aoConfirmar: () => Promise<void>;
  children: ReactNode;
}

// Separado em subcomponente interno porque JanelaModal só renderiza children enquanto "aberta" é true:
// assim, ao fechar e abrir novamente, enviando e erro começam limpos sem precisar de useEffect de reset.
function ConteudoConfirmacaoGrupo({
  aoFechar,
  textoConfirmar,
  aoConfirmar,
  children,
}: Omit<JanelaConfirmacaoGrupoProps, 'aberta' | 'titulo'>) {
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  // Handler do clique no botão de confirmação:
  // 1. Ignora cliques repetidos enquanto a operação assíncrona está em andamento.
  // 2. Aguarda aoConfirmar(); se lançar exceção, captura a mensagem e exibe o alerta na própria modal.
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
        {/* data-foco-inicial coloca o foco automático em "Cancelar" (e não no botão destrutivo) */}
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

// Empacota ConteudoConfirmacaoGrupo dentro do <dialog> nativo de JanelaModal sem o botão "x" do topo.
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
