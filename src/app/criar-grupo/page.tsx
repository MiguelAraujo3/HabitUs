// Arquivo: página da rota /criar-grupo no App Router, com guarda de sessão e formulário de criação.
// Task: C-1 (conversão da página Criar Grupo e do cabeçalho para componentes React).
// Rubrica: Arquitetura Next.js/TS, Componentes React e Gerência de estado.

// 'use client' é necessário porque a rota lê o contexto de autenticação (useAutenticacao)
// e usa useEffect com localStorage e window.location no navegador.
'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { MenuPrincipal } from '../../components/MenuPrincipal';
import { CabecalhoPagina } from '../../components/grupos/CabecalhoPagina';
import { FormularioCriarGrupo } from '../../components/grupos/FormularioCriarGrupo';
import { PainelHabitosDeHoje } from '../../components/habitos/PainelHabitosDeHoje';
import { useAutenticacao } from '../../contexts/AuthContext';
import { comBasePath } from '../../lib/basePath';

// Monta o layout da tela de criação de grupo e protege a rota contra acesso anônimo:
// 1. Consome { usuario, carregando } do AuthContext via hook useAutenticacao.
// 2. Em useEffect, espera a leitura da sessão terminar; se não houver usuário, salva a URL
//    atual em localStorage ('destinoLogin') e redireciona para a tela de login.
// 3. Só renderiza CabecalhoPagina e FormularioCriarGrupo quando a sessão está confirmada.
export default function PaginaCriarGrupo() {
  const { usuario, carregando } = useAutenticacao();
  const pathname = usePathname();

  useEffect(() => {
    if (carregando || usuario) return;
    localStorage.setItem('destinoLogin', pathname + window.location.search);
    window.location.href = comBasePath('/index.html');
  }, [carregando, usuario, pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-bg font-sans">
      <MenuPrincipal />
      <main id="app" className="no-scrollbar min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-[1060px] justify-center gap-8 px-4 md:px-6 lg:px-8">
          <div id="conteudo" className="min-w-0 max-w-[680px] flex-1 pb-28 md:pb-16">
            {/* Evita exibir o formulário rapidamente antes do redirecionamento de quem não está logado */}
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
