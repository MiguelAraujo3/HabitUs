'use client';

// Painel lateral "Hábitos de hoje": marca e desmarca os hábitos do dia em qualquer página.
// A página só precisa de um <aside> (que controla a posição e quando o painel aparece) com este
// componente dentro. Não mostra nada se não houver usuário logado.
import { useId } from 'react';
import Link from 'next/link';
import { useAutenticacao } from '../../contexts/AuthContext';
import { useHabitos } from '../../hooks/useHabitos';
import { conclusaoDoDia } from '../../rules/habitosDoDia';
import { formatarSequencia } from '../../utils/sequencia';
import type { ConclusaoHabito, Habito } from '../../types/habito';
import { sequenciaDoHabito } from './apresentacao';
import { IconeSvg } from './IconeSvg';

// Classes do Tailwind (strings fixas, escritas por extenso para o Tailwind encontrá-las)
const CLASSE_CHECK =
  'grid size-6 shrink-0 cursor-pointer place-items-center rounded-full border-2 p-0 ' +
  'text-gray-900 transition-colors';
const CLASSE_CHECK_FEITO = `${CLASSE_CHECK} border-lime-400 bg-lime-400`;
const CLASSE_CHECK_PENDENTE = `${CLASSE_CHECK} border-blue-600 bg-transparent hover:bg-blue-50`;
const CLASSE_LINK = 'text-xs font-semibold text-blue-600 transition-colors hover:text-blue-800';
const CLASSE_MENSAGEM = 'mt-3 text-sm text-gray-500';

interface ItemPainelProps {
  habito: Habito;
  conclusoes: ConclusaoHabito[];
  chaveHoje: string;
  aoAlternar: (idHabito: string) => void;
}

function ItemPainel({ habito, conclusoes, chaveHoje, aoAlternar }: ItemPainelProps) {
  const feito = conclusaoDoDia(habito, conclusoes, chaveHoje) !== null;
  // O número da chama é sempre a sequência em dias (nos hábitos semanais, a soma das metas)
  const sequencia = sequenciaDoHabito(habito, conclusoes, chaveHoje);
  const rotuloSequencia = `Sequência atual: ${formatarSequencia(sequencia.atual)}`;

  return (
    <li className="flex items-center gap-3 py-2.5" data-id={habito.id}>
      <button
        type="button"
        className={feito ? CLASSE_CHECK_FEITO : CLASSE_CHECK_PENDENTE}
        aria-pressed={feito}
        aria-label={`${feito ? 'Desmarcar' : 'Concluir'} ${habito.nome}`}
        onClick={() => aoAlternar(habito.id)}
      >
        <IconeSvg nome="check" className={feito ? 'size-3.5 opacity-100' : 'size-3.5 opacity-0'} />
      </button>

      <span
        className={`min-w-0 flex-1 truncate text-sm ${feito ? 'text-gray-400' : 'text-gray-900'}`}
        title={habito.nome}
      >
        {habito.nome}
      </span>

      <span
        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-red-700"
        role="img"
        title={rotuloSequencia}
        aria-label={rotuloSequencia}
      >
        <IconeSvg nome="chama" className="size-3" />
        <span aria-hidden="true">{sequencia.atual}</span>
      </span>
    </li>
  );
}

export function PainelHabitosDeHoje() {
  const idTitulo = useId();
  const { usuario } = useAutenticacao();
  const { carregando, falhouAoCarregar, chaveHoje, habitos, conclusoes, deHoje, feitos, alternar } = useHabitos();

  if (!usuario) return null;

  const semHabitos = !falhouAoCarregar && habitos.length === 0;

  function conteudo() {
    if (carregando) {
      return (
        <p className={CLASSE_MENSAGEM} role="status">
          Carregando hábitos…
        </p>
      );
    }
    if (falhouAoCarregar) return <p className={CLASSE_MENSAGEM}>Não foi possível carregar seus hábitos.</p>;
    if (habitos.length === 0) return <p className={CLASSE_MENSAGEM}>Você ainda não tem hábitos.</p>;
    if (deHoje.length === 0) return <p className={CLASSE_MENSAGEM}>Nenhum hábito programado para hoje.</p>;

    // Mostra todos os hábitos do dia; se forem muitos, a lista rola dentro do painel
    return (
      <ul className="mt-2 max-h-[60vh] divide-y divide-gray-100 overflow-y-auto">
        {deHoje.map((habito) => (
          <ItemPainel
            key={habito.id}
            habito={habito}
            conclusoes={conclusoes}
            chaveHoje={chaveHoje}
            aoAlternar={alternar}
          />
        ))}
      </ul>
    );
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm" aria-labelledby={idTitulo}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={idTitulo} className="text-sm font-semibold text-gray-900">
          Hábitos de hoje
        </h2>
        {!carregando && deHoje.length > 0 && (
          <span className="text-xs text-gray-500" aria-live="polite">
            {feitos} de {deHoje.length}
          </span>
        )}
      </div>

      {conteudo()}

      <div className="mt-3 text-center">
        <Link href="/habitos" className={CLASSE_LINK}>
          {semHabitos && !carregando ? 'Criar hábito' : 'Abrir Hoje'}
        </Link>
      </div>
    </section>
  );
}
