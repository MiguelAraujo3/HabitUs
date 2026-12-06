'use client';

import type { DadosEdicao } from '../../rules/habito';
import type { DadosFormularioHabito, Habito } from '../../types/habito';
import { FormularioHabito } from './FormularioHabito';
import { JanelaModal } from './JanelaModal';

interface ModalHabitoProps {
  aberto: boolean;
  habito: Habito | null; // null = novo hábito; um hábito = edição dele
  recorde: number; // maior sequência do hábito em edição (com recorde, só a descrição e os dias mudam)
  aoFechar: () => void;
  aoCriar: (dados: DadosFormularioHabito) => Promise<unknown>;
  aoEditar: (idHabito: string, dados: DadosEdicao) => Promise<unknown>;
}

// Janela de "Novo hábito" e "Editar hábito": o mesmo formulário, em dois modos
export function ModalHabito({ aberto, habito, recorde, aoFechar, aoCriar, aoEditar }: ModalHabitoProps) {
  return (
    <JanelaModal aberto={aberto} aoFechar={aoFechar} titulo={habito ? 'Editar hábito' : 'Novo hábito'}>
      <FormularioHabito
        habito={habito}
        recorde={recorde}
        aoCriar={aoCriar}
        aoEditar={aoEditar}
        aoCancelar={aoFechar}
      />
    </JanelaModal>
  );
}
