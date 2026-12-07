// Arquivo: bloco de resumo do cabeçalho do grupo (chips, título, período, link de convite e ação principal).
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import type { GrupoCompleto } from '../../data/consultasGrupos';
import { grupoEncerrado } from '../../rules/encerramento';
import { formatarDia, type StatusPeriodo } from '../../utils/periodo';
import { textoMembros, textoPeriodo } from '../grupos';
import { classeBotao } from '../ui';
import { AvisoGrupo } from './AvisoGrupo';
import { CaixaLinkConvite } from './CaixaLinkConvite';
import { ChipCategoria } from './ChipCategoria';
import { Icone } from './Icone';
import { SeloStatus } from './SeloStatus';

export interface ResumoGrupoProps {
  dados: GrupoCompleto;
  meusPontos: number;
  aoPostar: () => void;
}

// Equivalente React de criarResumoDoGrupo: deriva status e encerrado diretamente de dados.grupo e dados.status.
export function ResumoGrupo({ dados, meusPontos, aoPostar }: ResumoGrupoProps) {
  const { grupo } = dados;
  const encerrado = grupoEncerrado(grupo) || dados.status === 'encerrado';
  const status: StatusPeriodo = encerrado ? 'encerrado' : dados.status;

  return (
    <section className="pt-5 pb-4">
      <div className="flex flex-wrap items-center gap-2">
        <ChipCategoria categoria={grupo.categoria} />
        <SeloStatus status={status} />
      </div>

      <h2 className="mt-3 text-[28px] leading-[34px] font-bold tracking-[-0.02em]">
        {grupo.nome}
      </h2>

      {grupo.descricao && (
        <p className="mt-1 text-[16px] leading-[22px] text-ink-2">{grupo.descricao}</p>
      )}

      <p className="tnum mt-2 text-[14px] text-ink-2">
        {`${textoPeriodo(grupo.dataInicio, grupo.dataFim)} · ${textoMembros(dados.pessoas.length)}`}
        {!encerrado && status !== 'nao-iniciado' && (
          <>
            {' · Você: '}
            <b className="text-ink">{`${meusPontos} pts`}</b>
          </>
        )}
      </p>

      {!encerrado && <CaixaLinkConvite codigo={grupo.codigoConvite} />}

      {encerrado ? (
        <div className="mt-4">
          <AvisoGrupo tom="info" iconeNome="Lock">
            {`Grupo encerrado em ${formatarDia(grupo.dataFim, true)}. Ranking final salvo. Convites encerrados.`}
          </AvisoGrupo>
        </div>
      ) : status === 'nao-iniciado' ? (
        <div className="mt-4">
          <AvisoGrupo tom="warn" iconeNome="Info">
            {`Este grupo começa em ${formatarDia(grupo.dataInicio, true)}. Você poderá postar conclusões a partir daí.`}
          </AvisoGrupo>
        </div>
      ) : (
        <button
          type="button"
          onClick={aoPostar}
          className={classeBotao('primary', 'padrao', 'mt-4 w-full')}
        >
          <Icone nome="Camera" tamanho={19} />
          <span>Postar conclusão</span>
        </button>
      )}
    </section>
  );
}
