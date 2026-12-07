'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { buscarUsuarios, type UsuarioBusca } from '../../data/index';
import { obterIniciais } from '../../utils/usuario';
import { Icone } from '../grupos/Icone';

export interface BuscaUsuariosProps {
  valor: string;
  aoMudar: (novoValor: string) => void;
  idUsuarioAtual: string | null;
}

export function BuscaUsuarios({ valor, aoMudar, idUsuarioAtual }: BuscaUsuariosProps) {
  const [resultados, setResultados] = useState<UsuarioBusca[]>([]);
  const [buscando, setBuscando] = useState(false);

  const termoLimpo = valor.trim().replace(/^@+/, '');

  useEffect(() => {
    if (!termoLimpo) {
      setResultados([]);
      setBuscando(false);
      return;
    }

    let cancelado = false;
    setBuscando(true);

    buscarUsuarios(termoLimpo)
      .then((lista) => {
        if (!cancelado) {
          setResultados(lista);
        }
      })
      .catch((erro: unknown) => {
        console.error('Erro ao buscar usuários:', erro);
        if (!cancelado) {
          setResultados([]);
        }
      })
      .finally(() => {
        if (!cancelado) {
          setBuscando(false);
        }
      });

    return () => {
      cancelado = true;
    };
  }, [termoLimpo]);

  return (
    <div className="flex flex-col gap-2">
      <div className="relative flex items-center">
        <span className="pointer-events-none absolute left-3.5 text-gray-500">
          <Icone nome="Search" tamanho={16} />
        </span>

        <input
          type="search"
          value={valor}
          onChange={(evento) => aoMudar(evento.target.value)}
          aria-label="Buscar por nome de usuário ou nome"
          placeholder="Buscar por @usuário ou nome"
          className="w-full rounded-lg bg-black/5 py-2.5 pr-10 pl-10 text-sm placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        {valor && (
          <button
            type="button"
            onClick={() => aoMudar('')}
            aria-label="Limpar busca"
            className="absolute right-2.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-black/10 hover:text-gray-800"
          >
            <Icone nome="X" tamanho={14} />
          </button>
        )}
      </div>

      {termoLimpo && (
        <section
          aria-label="Resultados da busca de usuários"
          className="rounded-xl bg-white p-3 shadow-sm"
        >
          <p className="mb-2 text-xs font-semibold tracking-wide text-gray-500 uppercase">
            Usuários encontrados
          </p>

          {buscando ? (
            <p className="py-2 text-xs text-gray-500">Buscando usuários...</p>
          ) : resultados.length === 0 ? (
            <p className="py-2 text-xs text-gray-500">
              Nenhum usuário encontrado para &ldquo;{valor.trim()}&rdquo;.
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {resultados.map((usuario) => {
                const ehVoce = Boolean(idUsuarioAtual && usuario.id === idUsuarioAtual);
                const destinoPerfil = ehVoce
                  ? '/perfil'
                  : `/perfil?usuario=${encodeURIComponent(usuario.username)}`;

                return (
                  <li
                    key={usuario.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">
                        {obterIniciais(usuario)}
                      </div>
                      <div className="flex min-w-0 flex-col">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-sm font-semibold text-gray-900">
                            {usuario.name}
                          </span>
                          {ehVoce && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                              Você
                            </span>
                          )}
                        </div>
                        <span className="truncate text-xs text-gray-500">@{usuario.username}</span>
                        {usuario.profileDescription && (
                          <p className="truncate text-xs text-gray-600">
                            {usuario.profileDescription}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => aoMudar(`@${usuario.username}`)}
                        className="cursor-pointer rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-200"
                      >
                        Filtrar posts
                      </button>
                      <Link
                        href={destinoPerfil}
                        className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
                      >
                        Ver perfil
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
