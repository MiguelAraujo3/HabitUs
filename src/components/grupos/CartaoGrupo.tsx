// Arquivo: item de lista clicável que resume um grupo do usuário (categoria, status, prazo e posição).
// Task: C-3 (conversão da lista de grupos para React).
// Rubrica: Componentes React.

// Client Component por utilizar o componente Icone na montagem dos selos e setas.
'use client';

import type { MeuGrupo } from '../../data/consultasGrupos';
import { formatarDia, type StatusPeriodo } from '../../utils/periodo';
import { visualDaCategoria } from '../categoriasVisual';
import { textoMembros } from '../grupos';
import { FAMILIAS, juntar } from '../ui';
import { Icone } from './Icone';

export interface CartaoGrupoProps {
  grupo: MeuGrupo;
  status: StatusPeriodo;
}

const STATUS_VISUAL: Record<StatusPeriodo, { rotulo: string; classe: string }> = {
  andamento: { rotulo: 'Em andamento', classe: 'bg-[#e3f4ea] text-ok' },
  'nao-iniciado': { rotulo: 'Não iniciado', classe: 'bg-[#fbf0c9] text-warn-ink' },
  encerrado: { rotulo: 'Encerrado', classe: 'bg-surface-2 text-closed' },
};

// Formata a frase de prazo de acordo com a fase atual do período do grupo.
function textoPrazo(grupo: MeuGrupo, status: StatusPeriodo): string {
  if (status === 'nao-iniciado') {
    return `Começa em ${formatarDia(grupo.dataInicio)}`;
  }
  if (status === 'encerrado') {
    return `Encerrado em ${formatarDia(grupo.dataFim)}`;
  }
  return `Até ${formatarDia(grupo.dataFim)}`;
}

// Componente apresentacional controlado por props: recebe o resumo MeuGrupo e o status da seção,
// montando o link direto para grupo.html?id=... e ocultando o ranking enquanto o grupo não começou.
export function CartaoGrupo({ grupo, status }: CartaoGrupoProps) {
  const visualCategoria = visualDaCategoria(grupo.categoria);
  const selo = STATUS_VISUAL[status];
  const prazo = textoPrazo(grupo, status);

  return (
    <li>
      <a
        href={`grupo.html?id=${encodeURIComponent(grupo.id)}`}
        className="flex items-center gap-3 p-4 hover:bg-surface-2"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-[17px] leading-[22px] font-semibold">{grupo.nome}</p>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={juntar(
                'inline-flex max-w-full items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-4 font-medium',
                FAMILIAS[visualCategoria.familia],
              )}
            >
              <Icone nome={visualCategoria.icone} tamanho={13} classe="shrink-0" />
              <span>{visualCategoria.rotulo}</span>
            </span>

            <span
              className={juntar(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold',
                selo.classe,
              )}
            >
              {status === 'andamento' && <span className="size-1.5 rounded-full bg-ok" />}
              {status === 'nao-iniciado' && <Icone nome="Clock" tamanho={12} />}
              {status === 'encerrado' && <Icone nome="Lock" tamanho={12} />}
              <span>{selo.rotulo}</span>
            </span>
          </div>

          <p className="text-[13px] text-ink-2">
            {`${textoMembros(grupo.quantidadeMembros)} · ${prazo}`}
          </p>
        </div>

        {/* Só exibe a colocação quando o grupo já iniciou e há posição válida calculada */}
        {grupo.minhaPosicao !== null && grupo.minhaPosicao > 0 && status !== 'nao-iniciado' && (
          <div className="text-center">
            <p className="tnum text-[26px] leading-7 font-bold">{`${grupo.minhaPosicao}º`}</p>
            <p className="text-[11px] font-medium text-ink-2">
              {status === 'encerrado' ? 'final' : 'posição'}
            </p>
          </div>
        )}

        <Icone nome="ChevronRight" tamanho={18} classe="shrink-0 text-ink-2" />
      </a>
    </li>
  );
}
