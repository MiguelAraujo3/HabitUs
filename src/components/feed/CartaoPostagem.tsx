'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  schemaEditarPostagem,
  TAMANHO_MAX_POSTAGEM,
  type DadosEditarPostagemForm,
} from '../../schemas/feed';
import type { PostagemFeed } from '../../hooks/useFeed';
import { obterIniciais } from '../../utils/usuario';
import { Icone } from '../grupos/Icone';
import { SecaoComentarios } from './SecaoComentarios';
import { formatarTempo } from './formatarTempo';

export interface CartaoPostagemProps {
  postagem: PostagemFeed;
  idUsuarioAtual: string | null;
  aoCurtir: (idPostagem: string) => Promise<void>;
  aoEditar: (idPostagem: string, texto: string) => Promise<void>;
  aoExcluir: (idPostagem: string) => Promise<void>;
  aoComentar: (idPostagem: string, texto: string) => Promise<void>;
  aoExcluirComentario: (idPostagem: string, idComentario: string) => Promise<void>;
  permitirExcluirPostagem?: boolean;
  permitirExcluirComentario?: boolean;
}

export function CartaoPostagem({
  postagem,
  idUsuarioAtual,
  aoCurtir,
  aoEditar,
  aoExcluir,
  aoComentar,
  aoExcluirComentario,
  permitirExcluirPostagem = true,
  permitirExcluirComentario = true,
}: CartaoPostagemProps) {
  const [editando, setEditando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [excluindo, setExcluindo] = useState(false);
  const [curtindo, setCurtindo] = useState(false);
  const [comentariosAbertos, setComentariosAbertos] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const nomeAutor = postagem.autor?.name ?? 'Usuário';
  const usernameAutor = postagem.autor?.username ?? 'usuario';
  const ehAutor = Boolean(idUsuarioAtual && postagem.idUsuario === idUsuarioAtual);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DadosEditarPostagemForm>({
    resolver: zodResolver(schemaEditarPostagem),
    defaultValues: { texto: postagem.texto },
  });

  function abrirEdicao(): void {
    setErroAcao(null);
    setConfirmandoExclusao(false);
    reset({ texto: postagem.texto });
    setEditando(true);
  }

  function cancelarEdicao(): void {
    setErroAcao(null);
    setEditando(false);
  }

  async function salvarEdicao(dados: DadosEditarPostagemForm): Promise<void> {
    setErroAcao(null);
    try {
      await aoEditar(postagem.id, dados.texto);
      setEditando(false);
    } catch (erro) {
      setErroAcao(erro instanceof Error ? erro.message : 'Não foi possível salvar a edição.');
    }
  }

  async function confirmarExclusaoPostagem(): Promise<void> {
    setErroAcao(null);
    setExcluindo(true);
    try {
      await aoExcluir(postagem.id);
    } catch (erro) {
      setErroAcao(erro instanceof Error ? erro.message : 'Não foi possível excluir a postagem.');
      setExcluindo(false);
    }
  }

  async function clicarCurtir(): Promise<void> {
    if (!idUsuarioAtual || curtindo) return;
    setErroAcao(null);
    setCurtindo(true);
    try {
      await aoCurtir(postagem.id);
    } catch (erro) {
      setErroAcao(erro instanceof Error ? erro.message : 'Não foi possível atualizar a curtida.');
    } finally {
      setCurtindo(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-800">
          {obterIniciais(postagem.autor)}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            href={
              ehAutor
                ? '/perfil'
                : `/perfil?usuario=${encodeURIComponent(usernameAutor)}`
            }
            className="truncate text-sm font-semibold text-gray-900 hover:text-blue-700 hover:underline"
          >
            {nomeAutor}
          </Link>
          <span className="text-xs text-gray-500">
            @{usernameAutor} · {formatarTempo(postagem.dataHora)}
          </span>
        </div>

        {ehAutor && !editando && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={abrirEdicao}
              aria-label="Editar postagem"
              className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-blue-600"
            >
              <Icone nome="Pencil" tamanho={14} />
              <span>Editar</span>
            </button>
            {permitirExcluirPostagem && (
              <button
                type="button"
                onClick={() => {
                  setErroAcao(null);
                  setConfirmandoExclusao((atual) => !atual);
                }}
                aria-label="Excluir postagem"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-red-50 hover:text-red-600"
              >
                <Icone nome="Trash2" tamanho={14} />
                <span>Excluir</span>
              </button>
            )}
          </div>
        )}
      </div>

      {ehAutor && permitirExcluirPostagem && confirmandoExclusao && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          <span>
            Excluir esta postagem? Curtidas e comentários vinculados também serão removidos.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={excluindo}
              onClick={confirmarExclusaoPostagem}
              className="cursor-pointer rounded-md bg-red-600 px-3 py-1 font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-50"
            >
              {excluindo ? 'Excluindo...' : 'Confirmar'}
            </button>
            <button
              type="button"
              disabled={excluindo}
              onClick={() => setConfirmandoExclusao(false)}
              className="cursor-pointer rounded-md border border-red-200 bg-white px-3 py-1 font-medium text-gray-700 transition-colors hover:bg-gray-100"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 text-xs">
        {postagem.habito ? (
          <>
            <span className="rounded-full bg-purple-100 px-2 py-0.5 font-medium capitalize text-purple-800">
              {postagem.habito.categoria}
            </span>
            <span className="text-gray-600">{postagem.habito.nome}</span>
          </>
        ) : (
          <span className="text-gray-500">Hábito removido</span>
        )}
      </div>

      {editando ? (
        <form onSubmit={handleSubmit(salvarEdicao)} noValidate className="flex flex-col gap-2">
          <textarea
            rows={3}
            maxLength={TAMANHO_MAX_POSTAGEM}
            aria-label="Editar texto da postagem"
            {...register('texto')}
            className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
          {errors.texto && (
            <p role="alert" className="text-xs text-red-700">
              {errors.texto.message}
            </p>
          )}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={cancelarEdicao}
              className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="cursor-pointer rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar'}
            </button>
          </div>
        </form>
      ) : (
        <p className="text-sm whitespace-pre-wrap wrap-break-word">{postagem.texto}</p>
      )}

      {postagem.imagem && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={postagem.imagem}
          alt={`Imagem da postagem de ${nomeAutor}`}
          className="max-h-96 w-full rounded-lg object-cover"
        />
      )}

      {erroAcao && (
        <p role="alert" className="text-xs text-red-700">
          {erroAcao}
        </p>
      )}

      <div className="flex items-center gap-2 border-t border-gray-100 pt-2">
        <button
          type="button"
          disabled={curtindo}
          onClick={clicarCurtir}
          aria-pressed={postagem.curtiu}
          aria-label={postagem.curtiu ? 'Descurtir postagem' : 'Curtir postagem'}
          className={
            postagem.curtiu
              ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-60'
              : 'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 disabled:opacity-60'
          }
        >
          <Icone nome="Heart" tamanho={16} preencher={postagem.curtiu} />
          <span className="tabular-nums">{postagem.curtidas}</span>
          <span>Curtir</span>
        </button>

        <button
          type="button"
          onClick={() => setComentariosAbertos((aberto) => !aberto)}
          aria-expanded={comentariosAbertos}
          className={
            comentariosAbertos
              ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-100'
              : 'inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100'
          }
        >
          <Icone nome="MessageCircle" tamanho={16} />
          <span className="tabular-nums">{postagem.comentarios.length}</span>
          <span>Comentar</span>
        </button>
      </div>

      {comentariosAbertos && (
        <SecaoComentarios
          comentarios={postagem.comentarios}
          idUsuarioAtual={idUsuarioAtual}
          idAutorPostagem={postagem.idUsuario}
          permitirExcluir={permitirExcluirComentario}
          aoAdicionar={(texto) => aoComentar(postagem.id, texto)}
          aoExcluir={(idComentario) => aoExcluirComentario(postagem.id, idComentario)}
        />
      )}
    </li>
  );
}
