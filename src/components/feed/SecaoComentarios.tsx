'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  schemaNovoComentario,
  TAMANHO_MAX_COMENTARIO,
  type DadosNovoComentarioForm,
} from '../../schemas/feed';
import type { ComentarioFeed } from '../../hooks/useFeed';
import { obterIniciais } from '../../utils/usuario';
import { Icone } from '../grupos/Icone';
import { formatarTempo } from './formatarTempo';

export interface SecaoComentariosProps {
  comentarios: ComentarioFeed[];
  idUsuarioAtual: string | null;
  idAutorPostagem: string;
  aoAdicionar: (texto: string) => Promise<void>;
  aoExcluir: (idComentario: string) => Promise<void>;
  permitirExcluir?: boolean;
}

export function SecaoComentarios({
  comentarios,
  idUsuarioAtual,
  idAutorPostagem,
  aoAdicionar,
  aoExcluir,
  permitirExcluir = true,
}: SecaoComentariosProps) {
  const [confirmandoId, setConfirmandoId] = useState<string | null>(null);
  const [excluindoId, setExcluindoId] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DadosNovoComentarioForm>({
    resolver: zodResolver(schemaNovoComentario),
    defaultValues: { texto: '' },
  });

  async function aoEnviar(dados: DadosNovoComentarioForm): Promise<void> {
    setErroAcao(null);
    try {
      await aoAdicionar(dados.texto);
      reset();
    } catch (erro) {
      setErroAcao(erro instanceof Error ? erro.message : 'Não foi possível enviar o comentário.');
    }
  }

  async function confirmarExclusao(idComentario: string): Promise<void> {
    setErroAcao(null);
    setExcluindoId(idComentario);
    try {
      await aoExcluir(idComentario);
      setConfirmandoId(null);
    } catch (erro) {
      setErroAcao(erro instanceof Error ? erro.message : 'Não foi possível excluir o comentário.');
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t border-gray-100 pt-3">
      {comentarios.length === 0 ? (
        <p className="text-xs text-gray-500">
          Nenhum comentário ainda. Seja a primeira pessoa a comentar!
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {comentarios.map((comentario) => {
            const nomeAutor = comentario.autor?.name ?? 'Usuário';
            const usernameAutor = comentario.autor?.username ?? 'usuario';
            const podeExcluir = Boolean(
              permitirExcluir &&
                idUsuarioAtual &&
                (comentario.idUsuario === idUsuarioAtual || idAutorPostagem === idUsuarioAtual)
            );
            const emConfirmacao = confirmandoId === comentario.id;
            const estaExcluindo = excluindoId === comentario.id;

            return (
              <li
                key={comentario.id}
                className="flex items-start gap-2.5 rounded-lg bg-gray-50 p-2.5"
              >
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-800">
                  {obterIniciais(comentario.autor)}
                </div>

                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="text-xs font-semibold text-gray-900">{nomeAutor}</span>
                      <span className="text-[11px] text-gray-500">
                        @{usernameAutor} · {formatarTempo(comentario.dataHora)}
                      </span>
                    </div>

                    {podeExcluir && !emConfirmacao && (
                      <button
                        type="button"
                        onClick={() => setConfirmandoId(comentario.id)}
                        aria-label="Excluir comentário"
                        className="inline-flex shrink-0 cursor-pointer items-center rounded-full p-1 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
                      >
                        <Icone nome="Trash2" tamanho={13} />
                      </button>
                    )}
                  </div>

                  <p className="text-xs wrap-break-word text-gray-800">{comentario.texto}</p>

                  {podeExcluir && emConfirmacao && (
                    <div className="mt-1.5 flex items-center gap-2 rounded-md bg-red-50 px-2.5 py-1.5 text-[11px] text-red-700">
                      <span className="flex-1 font-medium">Excluir este comentário?</span>
                      <button
                        type="button"
                        disabled={estaExcluindo}
                        onClick={() => confirmarExclusao(comentario.id)}
                        className="cursor-pointer rounded bg-red-600 px-2 py-0.5 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {estaExcluindo ? 'Excluindo...' : 'Excluir'}
                      </button>
                      <button
                        type="button"
                        disabled={estaExcluindo}
                        onClick={() => setConfirmandoId(null)}
                        className="cursor-pointer rounded border border-red-200 bg-white px-2 py-0.5 font-medium text-gray-700 hover:bg-gray-100"
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {erroAcao && (
        <p role="alert" className="text-xs text-red-700">
          {erroAcao}
        </p>
      )}

      <form onSubmit={handleSubmit(aoEnviar)} noValidate className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <input
            type="text"
            maxLength={TAMANHO_MAX_COMENTARIO}
            placeholder="Escreva um comentário..."
            aria-label="Escreva um comentário"
            {...register('texto')}
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isSubmitting}
            className="shrink-0 cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Enviando...' : 'Enviar'}
          </button>
        </div>
        {errors.texto && (
          <p role="alert" className="text-xs text-red-700">
            {errors.texto.message}
          </p>
        )}
      </form>
    </div>
  );
}
