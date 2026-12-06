// Arquivo: página da rota /grupos no App Router que organiza o layout da listagem de grupos.
// Task: C-3 (conversão da lista de grupos para React).
// Rubrica: Arquitetura Next.js/TS e Componentes React.

// Client Component pois compõe MenuPrincipal, TelaGrupos e PainelHabitosDeHoje, que usam hooks e estado.
'use client';

import { MenuPrincipal } from '../../components/MenuPrincipal';
import { TelaGrupos } from '../../components/grupos/TelaGrupos';
import { PainelHabitosDeHoje } from '../../components/habitos/PainelHabitosDeHoje';

// Mantém o page.tsx responsável apenas pelo esqueleto de layout (menu lateral, coluna central
// e barra lateral de hábitos), delegando busca de dados, estados e guarda de sessão para TelaGrupos.
export default function PaginaGrupos() {
  return (
    <div className="flex h-screen overflow-hidden bg-bg font-sans">
      <MenuPrincipal />
      <main id="app" className="no-scrollbar min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1060px] justify-center gap-8 px-4 md:px-6 lg:px-8">
          <div id="conteudo" className="min-w-0 max-w-[680px] flex-1 pb-28 md:pb-16">
            <TelaGrupos />
          </div>
          <aside className="hidden w-72 shrink-0 self-start pt-6 lg:sticky lg:top-0 lg:block">
            <PainelHabitosDeHoje />
          </aside>
        </div>
      </main>
    </div>
  );
}
