'use client';

import { useEffect, useMemo, useState } from 'react';
import { exigirLogin } from '../../components/auth';
import { MenuPrincipal } from '../../components/MenuPrincipal';
import { PainelHabitosDeHoje } from '../../components/habitos/PainelHabitosDeHoje';
import { CartaoPostagem } from '../../components/feed/CartaoPostagem';
import { FormularioNovaPostagem } from '../../components/feed/FormularioNovaPostagem';
import { useFeed } from '../../hooks/useFeed';

export default function PaginaFeed() {
  const {
    usuario,
    carregando,
    erro,
    postagens,
    habitosUsuario,
    criarPostagem,
    editarPostagem,
    excluirPostagem,
    alternarCurtida,
    adicionarComentario,
    excluirComentario,
  } = useFeed();

  const [autorizado, setAutorizado] = useState(false);
  const [criandoPostagem, setCriandoPostagem] = useState(false);
  const [busca, setBusca] = useState('');

  useEffect(() => {
    exigirLogin().then((ok) => {
      if (ok) setAutorizado(true);
    });
  }, []);

  const postagensFiltradas = useMemo(() => {
    const termo = busca.trim().replace(/^@/, '').toLowerCase();
    if (!termo) return postagens;
    return postagens.filter((postagem) => {
      const username = postagem.autor?.username.toLowerCase() ?? '';
      const nome = postagem.autor?.name.toLowerCase() ?? '';
      return username.includes(termo) || nome.includes(termo);
    });
  }, [busca, postagens]);

  if (!autorizado) {
    return null;
  }

  return (
    <div className="flex h-screen flex-row overflow-hidden bg-brand-ice font-sans">
      <MenuPrincipal />
      <div className="flex min-w-0 flex-1 overflow-y-auto">
        <main className="min-w-0 flex-1 p-4 pb-24 md:pb-6">
          {criandoPostagem ? (
            <FormularioNovaPostagem
              habitos={habitosUsuario}
              aoPublicar={criarPostagem}
              aoVoltar={() => setCriandoPostagem(false)}
            />
          ) : (
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
              <header className="flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-bold">Feed</h1>
                  <p className="text-sm">O que está acontecendo nos hábitos de todo mundo.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setCriandoPostagem(true)}
                  className="shrink-0 cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  + Nova postagem
                </button>
              </header>

              <input
                type="search"
                value={busca}
                onChange={(evento) => setBusca(evento.target.value)}
                aria-label="Buscar por nome de usuário"
                placeholder="Buscar por @usuário"
                className="w-full rounded-lg bg-black/5 px-4 py-2.5 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />

              {erro && (
                <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                  {erro}
                </p>
              )}

              {carregando ? (
                <p className="rounded-xl bg-white p-6 text-center text-sm text-gray-500">
                  Carregando postagens...
                </p>
              ) : postagensFiltradas.length === 0 ? (
                <p className="rounded-xl bg-white p-6 text-center text-sm text-gray-600">
                  {busca.trim()
                    ? 'Nenhuma postagem encontrada para essa busca.'
                    : 'Ainda não há postagens. Que tal ser a primeira pessoa a postar?'}
                </p>
              ) : (
                <ul className="flex flex-col gap-4">
                  {postagensFiltradas.map((postagem) => (
                    <CartaoPostagem
                      key={postagem.id}
                      postagem={postagem}
                      idUsuarioAtual={usuario?.id ?? null}
                      aoCurtir={alternarCurtida}
                      aoEditar={editarPostagem}
                      aoExcluir={excluirPostagem}
                      aoComentar={adicionarComentario}
                      aoExcluirComentario={excluirComentario}
                    />
                  ))}
                </ul>
              )}
            </div>
          )}
        </main>
        <aside className="sticky top-0 hidden w-72 shrink-0 self-start py-4 pr-4 lg:block">
          <PainelHabitosDeHoje />
        </aside>
      </div>
    </div>
  );
}
