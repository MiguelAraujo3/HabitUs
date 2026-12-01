// Textos e cálculos de exibição dos hábitos (usam as regras de rules/, sem acessar o relógio).
import { calcularSequencia } from '../../rules/streak';
import { contarNaSemana } from '../../rules/habitosDoDia';
import { formatarSequencia } from '../../utils/sequencia';
import type { ConclusaoHabito, Habito, Sequencia } from '../../types/habito';

export function sequenciaDoHabito(habito: Habito, conclusoes: ConclusaoHabito[], chaveHoje: string): Sequencia {
  const datas = conclusoes.filter((c) => c.idHabito === habito.id).map((c) => c.data);
  return calcularSequencia(habito.frequencia, datas, chaveHoje);
}

// A sequência aparece sempre em dias (nos hábitos semanais, a soma das metas das semanas cumpridas)
export function textoSequencia(seq: Sequencia): string {
  return `Sequência: ${formatarSequencia(seq.atual)} · Recorde: ${formatarSequencia(seq.maior)}`;
}

// Linha de status do cartão: "Feito hoje · 2 de 4 esta semana · Sequência: 8 dias · Recorde: 8 dias"
export function textoStatus(
  habito: Habito,
  seq: Sequencia,
  feito: boolean,
  conclusoes: ConclusaoHabito[],
  chaveHoje: string
): string {
  const partes: string[] = [];
  if (feito) partes.push('Feito hoje');

  // Hábito "X vezes por semana": mostra o andamento da semana (domingo a sábado)
  if (habito.frequencia.tipo === 'vezes-semana') {
    const meta = habito.frequencia.vezes;
    const naSemana = contarNaSemana(habito, conclusoes, chaveHoje);
    partes.push(
      naSemana >= meta
        ? `Meta cumprida: ${naSemana} de ${meta} esta semana`
        : `${naSemana} de ${meta} esta semana`
    );
  }

  partes.push(textoSequencia(seq));
  return partes.join(' · ');
}
