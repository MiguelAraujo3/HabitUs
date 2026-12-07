// Arquivo: seletor numérico controlado (- / +) para definir a pontuação de uma atividade (1 a 10).
// Task: C-1 (componentes do formulário de criar grupo, reutilizado em S1-37 e S1-47).
// Rubrica: Componentes React e Gerência de estado.

// Client Component para responder aos eventos de clique (onClick) nos botões de ajuste.
'use client';

import { Icone } from './Icone';

export interface StepperPontosProps {
  valor: number;
  min: number;
  max: number;
  aoMudar: (valor: number) => void;
  rotulo: string;
}

const CLASSE_STEPPER =
  'press flex size-11 items-center justify-center rounded-full bg-surface-2 text-ink hover:bg-[#e6e6e3] disabled:opacity-35';

// Componente controlado: não mantém estado interno com useState; recebe "valor" e devolve o novo
// número pelo callback "aoMudar" (conectado ao Controller do React Hook Form no formulário pai).
export function StepperPontos({ valor, min, max, aoMudar, rotulo }: StepperPontosProps) {
  // Garante que o valor calculado nunca ultrapasse o intervalo [min, max] antes de notificar o pai.
  function mudar(passo: number): void {
    aoMudar(Math.min(max, Math.max(min, valor + passo)));
  }

  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={rotulo}>
      {/* Clique em "-" chama mudar(-1) e trava via disabled ao atingir o mínimo */}
      <button
        type="button"
        className={CLASSE_STEPPER}
        aria-label="Diminuir pontos"
        disabled={valor <= min}
        onClick={() => mudar(-1)}
      >
        <Icone nome="Minus" tamanho={18} />
      </button>
      <output className="tnum min-w-14 text-center text-[17px] font-semibold" aria-live="polite">
        {valor}
      </output>
      {/* Clique em "+" chama mudar(1) e trava via disabled ao atingir o máximo */}
      <button
        type="button"
        className={CLASSE_STEPPER}
        aria-label="Aumentar pontos"
        disabled={valor >= max}
        onClick={() => mudar(1)}
      >
        <Icone nome="Plus" tamanho={18} />
      </button>
    </div>
  );
}
