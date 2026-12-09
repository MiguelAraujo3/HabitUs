// Arquivo: item de lista de um membro do grupo com selo de dono e botão opcional de remoção.
// Task: Etapa 2 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

'use client';

import { AvatarIniciais } from './AvatarIniciais';
import { Icone } from './Icone';
import { appPath } from '../../utils/appPath';

export interface LinhaMembroProps {
  nome: string;
  usuario: string;
  voce?: boolean;
  dono?: boolean;
  podeRemover?: boolean;
  aoRemover?: () => void;
}

// Equivalente React de criarLinhaMembro (components/grupos.ts): exibe avatar, nome/arroba com link
// para o perfil, coroa quando é dono e botão "Remover" apenas quando podeRemover for verdadeiro.
export function LinhaMembro({
  nome,
  usuario,
  voce,
  dono,
  podeRemover,
  aoRemover,
}: LinhaMembroProps) {
  const destinoPerfil = appPath(
    voce ? '/perfil/' : `/perfil/?usuario=${encodeURIComponent(usuario)}`,
  );

  return (
    <li className="flex items-center gap-3 px-4 py-3">
      <AvatarIniciais nome={nome} tamanho={40} />

      <a href={destinoPerfil} className="min-w-0 flex-1 leading-5">
        <b className="block truncate text-[16px] font-semibold">
          {voce ? `${nome} (você)` : nome}
        </b>
        <span className="text-[13px] text-ink-2">{`@${usuario}`}</span>
      </a>

      {dono && (
        <span className="inline-flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-xs font-semibold text-white">
          <Icone nome="Crown" tamanho={12} />
          Dono
        </span>
      )}

      {podeRemover && aoRemover && (
        <button
          type="button"
          onClick={aoRemover}
          className="press min-h-11 rounded-full px-3 text-[14px] font-semibold text-danger hover:bg-danger-tint"
        >
          Remover
        </button>
      )}
    </li>
  );
}
