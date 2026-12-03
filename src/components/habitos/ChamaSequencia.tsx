'use client';

// Chama com o número da sequência atual (em dias). Usada no cartão do hábito (página Hábitos)
// e no painel lateral "Hábitos de hoje": a variante só muda o tamanho e as cores.
import { formatarSequencia } from '../../utils/sequencia';
import { IconeSvg } from './IconeSvg';

type VarianteChama = 'cartao' | 'painel';

// Classes do Tailwind por variante (strings fixas, escritas por extenso para o Tailwind encontrá-las)
const CLASSES: Record<VarianteChama, { chama: string; icone: string }> = {
  cartao: {
    chama:
      'inline-flex shrink-0 items-center gap-1.5 rounded-full bg-(--chama-bg) px-3 py-1 text-sm font-semibold text-(--chama-ink)',
    icone: 'size-3.5',
  },
  painel: {
    chama: 'inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-red-700',
    icone: 'size-3',
  },
};

interface ChamaSequenciaProps {
  dias: number; // sequência atual, sempre em dias
  variante?: VarianteChama;
}

export function ChamaSequencia({ dias, variante = 'cartao' }: ChamaSequenciaProps) {
  const rotulo = `Sequência atual: ${formatarSequencia(dias)}`;
  const classes = CLASSES[variante];

  return (
    <span className={classes.chama} role="img" title={rotulo} aria-label={rotulo}>
      <IconeSvg nome="chama" className={classes.icone} />
      <span aria-hidden="true">{dias}</span>
    </span>
  );
}
