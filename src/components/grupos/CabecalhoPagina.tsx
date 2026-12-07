// Arquivo: cabeçalho superior fixo (sticky) reutilizável para subpáginas de grupos.
// Task: C-1 (conversão do cabeçalho de criar-grupo para React e remoção das views antigas).
// Rubrica: Componentes React.

// Client Component por renderizar o componente Icone (que injeta o SVG em useEffect).
'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Icone } from './Icone';

export interface CabecalhoPaginaProps {
  titulo: string;
  voltarPara: string;
  direita?: ReactNode;
}

const CLASSE_VOLTAR =
  'press flex min-h-11 items-center gap-1 rounded-full px-3 text-[16px] font-medium text-action hover:bg-action-tint';

// Recebe destino de retorno, título central e um slot opcional à direita via props,
// mantendo o cabeçalho desacoplado de qualquer página específica.
export function CabecalhoPagina({ titulo, voltarPara, direita }: CabecalhoPaginaProps) {
  const conteudoVoltar = (
    <>
      <Icone nome="ArrowLeft" tamanho={20} />
      <span className="hidden sm:inline">Voltar</span>
    </>
  );

  return (
    <header className="sticky top-0 z-20 -mx-4 flex min-h-14 items-center gap-1 border-b border-line/70 bg-bg/92 px-2 backdrop-blur-lg md:mx-0 md:rounded-b-[14px] md:px-2">
      {voltarPara.startsWith('/') ? (
        <Link href={voltarPara} aria-label="Voltar" className={CLASSE_VOLTAR}>
          {conteudoVoltar}
        </Link>
      ) : (
        <a href={voltarPara} aria-label="Voltar" className={CLASSE_VOLTAR}>
          {conteudoVoltar}
        </a>
      )}
      <h1 className="flex-1 truncate text-center text-[17px] leading-[22px] font-semibold">
        {titulo}
      </h1>
      <div className="flex min-w-11 justify-end">{direita}</div>
    </header>
  );
}
