'use client';

import { Suspense } from 'react';
import { TelaConvite } from '../../components/grupos/TelaConvite';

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
