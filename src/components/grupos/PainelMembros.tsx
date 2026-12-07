// Arquivo: painel da aba Membros do grupo (lista de participantes, remoção pelo dono e saída).
// Task: Etapa 2 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React e Regras de negócio.

'use client';

import type { GrupoCompleto, PessoaGrupo } from '../../data/consultasGrupos';
import { podeRemoverMembro } from '../../rules/donoGrupo';
import { grupoEncerrado } from '../../rules/encerramento';
import { classeBotao } from '../ui';
import { LinhaMembro } from './LinhaMembro';

export interface PainelMembrosProps {
  dados: GrupoCompleto;
  aoRemover: (pessoa: PessoaGrupo) => void;
  aoSair: () => void;
}

// Lista os membros ativos do grupo usando podeRemoverMembro para autorizar a remoção pelo dono
// e exibe o botão "Sair do grupo" abaixo da lista.
export function PainelMembros({ dados, aoRemover, aoSair }: PainelMembrosProps) {
  const encerrado = grupoEncerrado(dados.grupo) || dados.status === 'encerrado';
  const idUsuarioAtual = dados.pessoas.find((p) => p.voce)?.idUsuario ?? '';
  const membroPorId = new Map(dados.membros.map((m) => [m.id, m]));

  return (
    <div>
      <ul className="divide-y divide-line/70 overflow-hidden rounded-[18px] bg-surface">
        {dados.pessoas.map((pessoa) => {
          const membroAlvo = membroPorId.get(pessoa.idMembro);
          const podeRemover =
            !encerrado &&
            (membroAlvo
              ? podeRemoverMembro(dados.grupo, idUsuarioAtual, membroAlvo)
              : dados.souDono && !pessoa.voce);

          return (
            <LinhaMembro
              key={pessoa.idUsuario}
              nome={pessoa.nome}
              usuario={pessoa.usuario}
              voce={pessoa.voce}
              dono={pessoa.dono}
              podeRemover={podeRemover}
              aoRemover={() => aoRemover(pessoa)}
            />
          );
        })}
      </ul>

      <button
        type="button"
        onClick={aoSair}
        className={classeBotao('danger', 'padrao', 'mt-6 w-full')}
      >
        Sair do grupo
      </button>
    </div>
  );
}
