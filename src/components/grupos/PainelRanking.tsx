// Arquivo: painel da aba Ranking do grupo (ranking salvo congelado em US22 ou calculado ao vivo).
// Task: Etapa 2 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React e Regras de negócio (US21/US22).

'use client';

import type { GrupoCompleto } from '../../data/consultasGrupos';
import { grupoEncerrado, rankingFinalSalvo } from '../../rules/encerramento';
import { calcularPosicoes } from '../../rules/ranking';
import { EstadoVazio } from './EstadoVazio';
import { LinhaRanking } from './LinhaRanking';

export interface PainelRankingProps {
  dados: GrupoCompleto;
}

interface ItemRankingRender {
  idChave: string;
  posicao: number;
  nome: string;
  usuario: string;
  pontos: number;
  voce: boolean;
}

// Regra US22: se o grupo estiver encerrado e possuir rankingFinal salvo, renderiza o ranking salvo
// sem recalcular; caso contrário, calcula posições com empate denso via calcularPosicoes.
export function PainelRanking({ dados }: PainelRankingProps) {
  const encerrado = grupoEncerrado(dados.grupo) || dados.status === 'encerrado';
  const salvo = dados.grupo.encerrado ? rankingFinalSalvo(dados.grupo) : null;
  const idUsuarioAtual = dados.pessoas.find((p) => p.voce)?.idUsuario ?? null;

  const itens: ItemRankingRender[] =
    salvo !== null
      ? salvo.map((item) => ({
          idChave: item.membroId,
          posicao: item.posicao,
          nome: item.nome,
          usuario: item.usuario ?? 'usuario',
          pontos: item.pontos,
          voce: idUsuarioAtual !== null && item.membroId === idUsuarioAtual,
        }))
      : calcularPosicoes(dados.pessoas).map((pessoa) => ({
          idChave: pessoa.idUsuario,
          posicao: pessoa.posicao,
          nome: pessoa.nome,
          usuario: pessoa.usuario,
          pontos: pessoa.pontos,
          voce: pessoa.voce,
        }));

  return (
    <div>
      {(encerrado || salvo !== null) && (
        <p className="mb-2 px-1 text-[17px] font-semibold">Ranking final</p>
      )}

      {itens.length === 0 ? (
        <EstadoVazio
          iconeNome="Users"
          titulo="Sem membros ou conclusões"
          texto="Ainda não há pontos para montar o ranking."
        />
      ) : (
        <ol className="divide-y divide-line/70 overflow-hidden rounded-[18px] bg-surface">
          {itens.map((item) => (
            <LinhaRanking
              key={item.idChave}
              posicao={item.posicao}
              nome={item.nome}
              usuario={item.usuario}
              pontos={item.pontos}
              voce={item.voce}
            />
          ))}
        </ol>
      )}
    </div>
  );
}
