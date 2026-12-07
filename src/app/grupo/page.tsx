// Arquivo: página da rota /grupo no App Router que organiza o layout e envolve TelaGrupo em Suspense.
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Arquitetura Next.js/TS e Componentes React.

'use client';

import { Suspense } from 'react';
import { MenuPrincipal } from '../../components/MenuPrincipal';
import { TelaGrupo } from '../../components/grupos/TelaGrupo';
import { PainelHabitosDeHoje } from '../../components/habitos/PainelHabitosDeHoje';

// Mantém o esqueleto de layout das telas de grupos e envolve TelaGrupo em <Suspense>
// porque TelaGrupo chama useSearchParams() para ler ?id= e ?aba=.
export default function PaginaGrupo() {
  return (
    <div className="flex h-screen overflow-hidden bg-bg font-sans">
      <MenuPrincipal />
      <main id="app" className="no-scrollbar min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1060px] justify-center gap-8 px-4 md:px-6 lg:px-8">
          <div id="conteudo" className="min-w-0 max-w-[680px] flex-1 pb-28 md:pb-16">
            <Suspense
              fallback={
                <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
                  <div className="w-full max-w-[420px] rounded-[22px] bg-surface p-6 text-center shadow-[0_2px_12px_rgb(0_0_0/0.06)]">
                    <p className="text-[16px] text-ink-2">Carregando grupo...</p>
                  </div>
                </div>
              }
            >
              <TelaGrupo />
            </Suspense>
          </div>
          <aside className="hidden w-72 shrink-0 self-start pt-6 lg:sticky lg:top-0 lg:block">
            <PainelHabitosDeHoje />
          </aside>
        </div>
      </main>
    </div>
  );
}
