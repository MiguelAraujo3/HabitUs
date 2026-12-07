'use client';

// Navegação principal da aplicação (todas as páginas).
// Desktop: menu lateral fixo à esquerda. Mobile: barra inferior fixa.
// Os ids do cartão do usuário (card-usuario, usuario-avatar, usuario-nome, usuario-username)
// são usados por views/perfil.ts para atualizar o cartão depois de salvar o perfil.
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAutenticacao } from '../contexts/AuthContext';
import { comBasePath } from '../lib/basePath';
import { obterIniciais } from '../utils/usuario';
import { Icone } from './grupos/Icone';

interface ItemMenu {
  texto: string;
  destino: string;
  icone: string;
  tambemEm?: string[]; // páginas filhas que mantêm o item em destaque (ex.: grupo)
}

const ITENS: ItemMenu[] = [
  { texto: 'Hábitos', destino: '/habitos', icone: 'Home' },
  { texto: 'Feed', destino: '/feed', icone: 'Newspaper' },
  { texto: 'Grupos', destino: '/grupos', icone: 'Users', tambemEm: ['/grupo', '/criar-grupo'] },
  { texto: 'Perfil', destino: '/perfil', icone: 'UserRound' },
];

// Classes do Tailwind escritas por extenso para o Tailwind encontrá-las.
const CLASSE_ITEM_ATIVO =
  'flex items-center gap-3 rounded-xl bg-brand-dark px-4 py-2 text-sm font-semibold text-white ' +
  'transition-all duration-300 ease-in-out active:scale-95';
const CLASSE_ITEM_INATIVO =
  'flex items-center gap-3 rounded-xl px-4 py-2 text-sm font-medium text-slate-600 ' +
  'transition-all duration-300 ease-in-out hover:bg-slate-100 hover:text-slate-900 active:scale-95';
const CLASSE_ITEM_BAIXO =
  'flex flex-1 flex-col items-center gap-1 rounded-xl px-2 py-1 text-xs font-medium ' +
  'transition-all duration-300 ease-in-out active:scale-95';
const CLASSE_CAIXA_ICONE_ATIVO =
  'inline-flex items-center justify-center rounded-full bg-(--lima) p-2 text-black';
const CLASSE_CAIXA_ICONE_INATIVO =
  'inline-flex items-center justify-center rounded-full p-2 text-slate-600';

// O item fica ativo na própria página e nas páginas filhas declaradas em "tambemEm".
function ehPaginaAtual(item: ItemMenu, caminho: string): boolean {
  return caminho === item.destino || (item.tambemEm ?? []).includes(caminho);
}

export function MenuPrincipal() {
  const caminho = usePathname() ?? '';
  const { usuario } = useAutenticacao();

  return (
    <>
      {/* Menu lateral (desktop) */}
      <header className="hidden h-screen w-64 shrink-0 flex-col bg-white px-6 py-8 shadow-md md:flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={comBasePath('/images/logo.png')} alt="HabitUs" className="mb-10 block h-auto w-full" />

        <nav className="flex flex-col gap-2" aria-label="Navegação principal">
          {ITENS.map((item) => {
            const ativo = ehPaginaAtual(item, caminho);
            return (
              <Link
                key={item.destino}
                href={item.destino}
                className={ativo ? CLASSE_ITEM_ATIVO : CLASSE_ITEM_INATIVO}
                aria-current={ativo ? 'page' : undefined}
              >
                <Icone nome={item.icone} tamanho={20} classe="shrink-0" />
                <span>{item.texto}</span>
              </Link>
            );
          })}
        </nav>

        {/* Rodapé do menu: cartão do usuário (leva ao perfil) ou convite para entrar */}
        <div className="mt-auto">
          {usuario ? (
            <Link
              id="card-usuario"
              href="/perfil"
              className="flex items-center gap-3 rounded-lg p-2 transition-colors duration-300 ease-in-out hover:bg-gray-100 active:scale-95"
            >
              <span
                id="usuario-avatar"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600"
              >
                {obterIniciais(usuario)}
              </span>
              <span className="flex min-w-0 flex-col">
                <span id="usuario-nome" className="truncate text-sm font-bold text-gray-900">
                  {usuario.name}
                </span>
                <span id="usuario-username" className="truncate text-xs text-slate-500">
                  @{usuario.username}
                </span>
              </span>
            </Link>
          ) : (
            <Link
              href="/"
              className="flex items-center gap-3 rounded-lg p-2 text-sm font-medium text-slate-600 transition-colors duration-300 ease-in-out hover:bg-gray-100 active:scale-95"
            >
              Cadastro/Login
            </Link>
          )}
        </div>
      </header>

      {/* Barra inferior (mobile) */}
      <nav
        className="fixed right-0 bottom-0 left-0 z-50 flex items-stretch justify-around gap-1 border-t border-slate-200 bg-white px-2 py-2 shadow-[0_-4px_16px_rgb(0_0_0/0.06)] md:hidden"
        aria-label="Navegação principal"
      >
        {ITENS.map((item) => {
          const ativo = ehPaginaAtual(item, caminho);
          return (
            <Link
              key={item.destino}
              href={item.destino}
              className={`${CLASSE_ITEM_BAIXO} ${ativo ? 'text-brand-dark' : 'text-slate-500'}`}
              aria-current={ativo ? 'page' : undefined}
            >
              {/* No mobile só o ícone ativo ganha o fundo arredondado colorido */}
              <span className={ativo ? CLASSE_CAIXA_ICONE_ATIVO : CLASSE_CAIXA_ICONE_INATIVO}>
                <Icone nome={item.icone} tamanho={22} classe="shrink-0" />
              </span>
              <span>{item.texto}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
