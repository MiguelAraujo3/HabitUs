'use client';

import { DIAS_ABREV, DIAS_NOME, META_MAXIMA, META_MINIMA } from '../../rules/frequencia';
import type { TipoFrequencia } from '../../types/habito';
import { CLASSE_CHIP, CLASSE_ERRO, CLASSE_OPCAO_FREQ } from './estilos';

interface SeletorFrequenciaProps {
  tipo: TipoFrequencia;
  aoMudarTipo: (tipo: TipoFrequencia) => void;
  dias: number[]; // 0 = domingo ... 6 = sábado
  aoMudarDias: (dias: number[]) => void;
  vezes: number;
  aoMudarVezes: (vezes: number) => void;
  // Edição de um hábito de "dias da semana": só os dias aparecem, para trocar por outros
  // (nesta quantidade). Sem isso, é a escolha completa de frequência de um hábito novo.
  quantidadeParaTrocar?: number;
  aviso: string; // aviso de "equivale a todos os dias" (vazio = sem aviso)
  erro?: string;
  idErro: string;
}

const OPCOES_VEZES = Array.from({ length: META_MAXIMA - META_MINIMA + 1 }, (_, i) => META_MINIMA + i);

// Escolha da frequência: todos os dias, dias da semana (um botão por dia) ou vezes por semana (1 a 7).
// É controlado: quem usa guarda a escolha e valida (rules/frequencia.ts).
export function SeletorFrequencia({
  tipo,
  aoMudarTipo,
  dias,
  aoMudarDias,
  vezes,
  aoMudarVezes,
  quantidadeParaTrocar,
  aviso,
  erro,
  idErro,
}: SeletorFrequenciaProps) {
  function alternarDia(dia: number): void {
    aoMudarDias(dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia]);
  }

  // Os botões de dia (um por dia da semana), iguais ao criar e ao trocar os dias
  const botoesDeDia = (
    <div role="group" aria-label="Dias da semana" className="flex flex-wrap gap-2">
      {DIAS_ABREV.map((abreviado, dia) => (
        <label key={dia} className="cursor-pointer">
          <input
            type="checkbox"
            name="dia"
            value={dia}
            aria-label={DIAS_NOME[dia]}
            checked={dias.includes(dia)}
            onChange={() => alternarDia(dia)}
            className="peer sr-only"
          />
          <span className={CLASSE_CHIP}>{abreviado}</span>
        </label>
      ))}
    </div>
  );

  if (quantidadeParaTrocar !== undefined) {
    return (
      <fieldset className="min-w-0 border-0 p-0" aria-describedby={erro ? idErro : undefined}>
        <legend className="mb-2 block p-0 text-[15px] font-semibold">Dias da semana</legend>
        <p className="mb-2 text-sm text-brand-light-gray">
          {`Troque os dias, mantendo ${quantidadeParaTrocar} ${quantidadeParaTrocar === 1 ? 'dia' : 'dias'}. ` +
            'A mudança vale a partir de hoje e não altera o histórico.'}
        </p>
        {botoesDeDia}
        {erro && (
          <p id={idErro} className={CLASSE_ERRO} role="alert">
            {erro}
          </p>
        )}
      </fieldset>
    );
  }

  return (
    <fieldset className="min-w-0 border-0 p-0" aria-describedby={erro ? idErro : undefined}>
      <legend className="mb-2 block p-0 text-[15px] font-semibold">Frequência</legend>

      <div className="flex flex-col gap-2">
        <label className={CLASSE_OPCAO_FREQ}>
          <input
            type="radio"
            name="frequencia"
            value="diaria"
            checked={tipo === 'diaria'}
            onChange={() => aoMudarTipo('diaria')}
            className="size-4.5 accent-brand-blue"
          />
          Todos os dias
        </label>

        <label className={CLASSE_OPCAO_FREQ}>
          <input
            type="radio"
            name="frequencia"
            value="dias-semana"
            checked={tipo === 'dias-semana'}
            onChange={() => aoMudarTipo('dias-semana')}
            className="size-4.5 accent-brand-blue"
          />
          Dias da semana
        </label>
        {tipo === 'dias-semana' && (
          <div className="px-1 pb-1">
            <p className="mb-2 text-sm text-brand-light-gray">
              Em quais dias? Nos outros dias o hábito fica em &quot;Não é hoje&quot;.
            </p>
            {botoesDeDia}
          </div>
        )}

        <label className={CLASSE_OPCAO_FREQ}>
          <input
            type="radio"
            name="frequencia"
            value="vezes-semana"
            checked={tipo === 'vezes-semana'}
            onChange={() => aoMudarTipo('vezes-semana')}
            className="size-4.5 accent-brand-blue"
          />
          Vezes por semana
        </label>
        {tipo === 'vezes-semana' && (
          <div className="px-1 pb-1">
            <p className="mb-2 text-sm text-brand-light-gray">
              Quantas vezes por semana? A semana vai de domingo a sábado.
            </p>
            <div role="radiogroup" aria-label="Quantas vezes por semana" className="flex flex-wrap gap-2">
              {OPCOES_VEZES.map((n) => (
                <label key={n} className="cursor-pointer">
                  <input
                    type="radio"
                    name="vezes"
                    value={n}
                    aria-label={n === 1 ? '1 vez por semana' : `${n} vezes por semana`}
                    checked={vezes === n}
                    onChange={() => aoMudarVezes(n)}
                    className="peer sr-only"
                  />
                  <span className={CLASSE_CHIP}>{n}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {aviso && (
        <p className="mt-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-900" role="status">
          {aviso}
        </p>
      )}
      {erro && (
        <p id={idErro} className={CLASSE_ERRO} role="alert">
          {erro}
        </p>
      )}
    </fieldset>
  );
}
