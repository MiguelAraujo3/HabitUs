// Arquivo: página da rota /convite no App Router para entrada em grupo via link ou código.
// Task: C-2 (tela de convite em React) e S1-54 (entrada no grupo por convite).
// Rubrica: Arquitetura Next.js/TS e Componentes React.

// Marcada como Client Component para compor a árvore interativa da tela de convite no navegador.
'use client';

import { Suspense } from 'react';
import { TelaConvite } from '../../components/grupos/TelaConvite';

// Envolve TelaConvite em <Suspense> porque TelaConvite chama useSearchParams() para ler ?codigo=.
// No Next.js App Router, qualquer leitura de query string precisa estar dentro de um limite Suspense
// para não falhar durante o pré-render de build, exibindo o fallback até a URL estar pronta no cliente.
export default function PaginaConvite() {
  return (
    <div className="min-h-dvh bg-bg font-sans">
      <main id="app">
        <Suspense
          fallback={
            <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
              <div className="w-full max-w-[420px] rounded-[22px] bg-surface p-6 text-center shadow-[0_2px_12px_rgb(0_0_0/0.06)]">
                <p className="text-[16px] text-ink-2">Carregando convite...</p>
              </div>
            </div>
          }
        >
          <TelaConvite />
        </Suspense>
      </main>
    </div>
  );
}
