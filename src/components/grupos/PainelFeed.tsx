// Arquivo: painel da aba Feed do grupo (lista de conclusões publicadas ou estado vazio).
// Task: Etapa 4a de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import type { StatusPeriodo } from '../../utils/periodo';
import type { DadosPostagemGrupo } from '../grupos';
import { classeBotao } from '../ui';
import { CartaoPostagemGrupo } from './CartaoPostagemGrupo';
import { EstadoVazio } from './EstadoVazio';
import { Icone } from './Icone';

export interface PainelFeedProps {
  postagens: DadosPostagemGrupo[];
  encerrado: boolean;
  status: StatusPeriodo;
  aoPostar: () => void;
  // S1-49: só dono + grupo aberto; PainelFeed repassa às CartaoPostagemGrupo.
  podeExcluir?: boolean;
  aoConcluir?: () => void;
}

// Equivalente React de criarPainelFeed (src/views/grupo.ts): exibe EstadoVazio quando não há
// conclusões (com botão "Postar conclusão" só quando em andamento) ou a lista de CartaoPostagemGrupo.
export function PainelFeed({ postagens, encerrado, status, aoPostar, podeExcluir = false, aoConcluir }: PainelFeedProps) {
  if (postagens.length === 0) {
    const podePostarAqui = !encerrado && status === 'andamento';
    return (
      <EstadoVazio
        iconeNome="Camera"
        titulo="Nenhuma conclusão ainda"
        texto={
          encerrado
            ? 'Este grupo encerrou sem conclusões publicadas.'
            : 'Seja a primeira pessoa a postar uma conclusão.'
        }
        acao={
          podePostarAqui ? (
            <button type="button" onClick={aoPostar} className={classeBotao('primary', 'padrao')}>
              <Icone nome="Camera" tamanho={19} />
              <span>Postar conclusão</span>
            </button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="space-y-3">
      {postagens.map((post) => (
        <CartaoPostagemGrupo
          key={post.id ?? `${post.usuario}-${post.quando}-${post.atividade}`}
          post={post}
          podeExcluir={podeExcluir && post.id !== undefined}
          aoConcluir={aoConcluir}
        />
      ))}
    </div>
  );
}
