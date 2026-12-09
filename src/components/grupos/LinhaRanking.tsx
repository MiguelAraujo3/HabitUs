// Arquivo: item de lista do ranking de membros do grupo.
// Task: Etapa 2 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

import { juntar } from '../ui';
import { appPath } from '../../utils/appPath';
import { AvatarIniciais } from './AvatarIniciais';

export interface LinhaRankingProps {
  posicao: number;
  nome: string;
  usuario: string;
  pontos: number;
  voce?: boolean;
}

// Equivalente React de criarLinhaRanking (components/grupos.ts): destaca a linha do usuário atual,
// exibe posição (1º, 2º...), avatar de iniciais, link para o perfil e pontuação acumulada.
export function LinhaRanking({ posicao, nome, usuario, pontos, voce }: LinhaRankingProps) {
  const destinoPerfil = appPath(
    voce ? '/perfil/' : `/perfil/?usuario=${encodeURIComponent(usuario)}`,
  );

  return (
    <li className={juntar('relative flex items-center gap-3 px-4 py-3', voce && 'bg-action-tint')}>
      {voce && (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-action" />
      )}
      <span
        className={juntar(
          'tnum w-9 text-center',
          posicao <= 3 ? 'text-[20px] font-bold' : 'text-[16px] font-medium text-ink-2',
        )}
      >
        <span className="sr-only">Posição </span>
        {`${posicao}º`}
      </span>

      <AvatarIniciais nome={nome} tamanho={38} />

      <a
        href={destinoPerfil}
        className="min-w-0 flex-1 truncate text-[16px] font-semibold hover:underline"
      >
        {nome}
        {voce && (
          <span className="ml-2 rounded-full bg-action px-2 py-0.5 align-middle text-[11px] font-semibold text-white">
            Você
          </span>
        )}
      </a>

      <span className="tnum text-[17px] font-bold">
        {pontos}
        <span className="ml-1 text-[12px] font-medium text-ink-2">pts</span>
      </span>
    </li>
  );
}
