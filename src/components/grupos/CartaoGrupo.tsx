// Arquivo: item de lista clicável que resume um grupo do usuário (categoria, status, prazo e posição).
// Task: C-3 (conversão da lista de grupos para React).
// Rubrica: Componentes React.

// Client Component por utilizar o componente Icone na montagem dos selos e setas.
'use client';

import type { MeuGrupo } from '../../data/consultasGrupos';
import { appPath } from '../../utils/appPath';
import { formatarDia, type StatusPeriodo } from '../../utils/periodo';
import { textoMembros } from '../grupos';
import { ChipCategoria } from './ChipCategoria';
import { Icone } from './Icone';
import { SeloStatus } from './SeloStatus';

export interface CartaoGrupoProps {
  grupo: MeuGrupo;
  status: StatusPeriodo;
}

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
// montando o link direto para o grupo e ocultando o ranking enquanto o grupo não começou.
export function CartaoGrupo({ grupo, status }: CartaoGrupoProps) {
  const prazo = textoPrazo(grupo, status);

  return (
    <li>
      <a
        href={appPath(`/grupo/?id=${encodeURIComponent(grupo.id)}`)}
        className="flex items-center gap-3 p-4 hover:bg-surface-2"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-[17px] leading-[22px] font-semibold">{grupo.nome}</p>

          <div className="flex flex-wrap items-center gap-2">
            <ChipCategoria categoria={grupo.categoria} />
            <SeloStatus status={status} />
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
