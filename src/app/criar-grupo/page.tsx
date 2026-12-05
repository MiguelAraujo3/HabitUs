'use client';

import { useEffect } from 'react';
import { MenuPrincipal } from '../../components/MenuPrincipal';
import { CabecalhoPagina } from '../../components/grupos/CabecalhoPagina';
import { FormularioCriarGrupo } from '../../components/grupos/FormularioCriarGrupo';
import { PainelHabitosDeHoje } from '../../components/habitos/PainelHabitosDeHoje';
import { useAutenticacao } from '../../contexts/AuthContext';

export default function PaginaCriarGrupo() {
  const { usuario, carregando } = useAutenticacao();

  useEffect(() => {
    if (carregando || usuario) return;
    localStorage.setItem('destinoLogin', window.location.href);
    window.location.href = '/index.html';
  }, [carregando, usuario]);

  return (
    <div className="flex h-screen overflow-hidden bg-bg font-sans">
      <MenuPrincipal />
      <main id="app" className="no-scrollbar min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1060px] justify-center gap-8 px-4 md:px-6 lg:px-8">
          <div id="conteudo" className="min-w-0 max-w-[680px] flex-1 pb-28 md:pb-16">
            {!carregando && usuario && (
              <>
                <CabecalhoPagina titulo="Criar grupo" voltarPara="grupos.html" />
                <FormularioCriarGrupo />
              </>
            )}
          </div>
          <aside className="hidden w-72 shrink-0 self-start pt-6 lg:sticky lg:top-0 lg:block">
            <PainelHabitosDeHoje />
          </aside>
        </div>
      </main>
    </div>
  );
}
