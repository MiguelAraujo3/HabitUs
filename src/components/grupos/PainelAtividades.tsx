// Arquivo: painel da aba Atividades do grupo (lista somente leitura de atividades e pontos).
// Task: Etapa 2 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import type { AtividadeGrupo } from '../../data/consultasGrupos';
import { LinhaAtividadeGrupo } from './LinhaAtividadeGrupo';

export interface PainelAtividadesProps {
  atividades: AtividadeGrupo[];
}

// Renderiza a lista de atividades configuradas para o grupo com pontos e selo "Feito hoje".
export function PainelAtividades({ atividades }: PainelAtividadesProps) {
  return (
    <ul className="divide-y divide-line/70 overflow-hidden rounded-[18px] bg-surface">
      {atividades.map((atividade) => (
        <LinhaAtividadeGrupo
          key={atividade.id}
          nome={atividade.nome}
          pontos={atividade.pontos}
          feitoHoje={atividade.feitoHoje}
        />
      ))}
    </ul>
  );
}
