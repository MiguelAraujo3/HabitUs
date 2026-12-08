'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAutenticacao } from '../../contexts/AuthContext';
import {
  encerrarSessao,
  getHabitStreak,
  getHabitsByUser,
  getUserByEmailOrUsername,
  getUserById,
  getPostsByUser,
  type SequenciaHabito,
  type Usuario,
  updateUser,
} from '../../data';
import * as repoCurtidas from '../../data/curtidas';
import * as repoComentarios from '../../data/comentarios';
import * as repoPostagens from '../../data/postagens';
import type { ComentarioFeed, PostagemFeed } from '../../hooks/useFeed';
import type { Habito } from '../../types/habito';
import { formatarSequencia } from '../../utils/sequencia';
import { obterIniciais } from '../../utils/usuario';
import { CartaoPostagem } from '../feed/CartaoPostagem';

type HabitoComSequencia = Habito & {
  sequencia: SequenciaHabito;
};

interface DadosCarregadosPerfil {
  idUsuario: string;
  perfil: Usuario;
  habitos: HabitoComSequencia[];
  postagens: PostagemFeed[];
}

export function Perfil() {
  const { usuario, carregando: carregandoUsuario, recarregar } = useAutenticacao();
  const router = useRouter();
  const searchParams = useSearchParams();
  const usernameParametro = searchParams.get('usuario')?.trim().toLowerCase() ?? '';
  const [dadosPerfil, setDadosPerfil] = useState<DadosCarregadosPerfil | null>(null);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState('');
  const [username, setUsername] = useState('');
  const [descricao, setDescricao] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  useEffect(() => {
    if (carregandoUsuario) return;

    if (!usuario && !usernameParametro) {
      setDadosPerfil(null);
      setErro('Não há usuário autenticado para carregar este perfil.');
      setCarregandoDados(false);
      return;
    }

    const usuarioAtual = usuario;
    let ativo = true;
    setCarregandoDados(true);
    setDadosPerfil(null);
    setErro(null);

    async function carregarDados(): Promise<void> {
      try {
        const perfil =
          usernameParametro
            ? await getUserByEmailOrUsername(usernameParametro)
            : usuarioAtual;

        if (!perfil) {
          throw new Error('Usuário não encontrado.');
        }

        const [habitos, postagens] = await Promise.all([
          getHabitsByUser(perfil.id),
          getPostsByUser(perfil.id),
        ]);
        const [habitosComSequencia, postagensComDetalhes] = await Promise.all([
          Promise.all(
            habitos.map(async (habito) => ({
              ...habito,
              sequencia: await getHabitStreak(habito.id),
            }))
          ),
          Promise.all(
            postagens.map(async (postagem): Promise<PostagemFeed> => {
              const [curtidas, comentarios] = await Promise.all([
                repoCurtidas.listarPorPostagem(postagem.id),
                repoComentarios.listarPorPostagem(postagem.id),
              ]);
              const comentariosComAutor: ComentarioFeed[] = await Promise.all(
                comentarios.map(async (comentario) => ({
                  ...comentario,
                  autor:
                    comentario.idUsuario === perfil.id
                      ? perfil
                      : comentario.idUsuario === usuarioAtual?.id
                      ? usuarioAtual
                      : await getUserById(comentario.idUsuario),
                }))
              );
              const habito = habitos.find(
                (item) => item.id === postagem.idHabito
              );

              return {
                ...postagem,
                autor: perfil,
                habito: habito
                  ? {
                      id: habito.id,
                      nome: habito.nome,
                      categoria: habito.categoria,
                    }
                  : null,
                curtidas: curtidas.length,
                curtiu: curtidas.some(
                  (curtida) => curtida.idUsuario === usuarioAtual?.id
                ),
                comentarios: comentariosComAutor,
              };
            })
          ),
        ]);

        if (ativo) {
          setDadosPerfil({
            idUsuario: perfil.id,
            perfil,
            habitos: habitosComSequencia,
            postagens: postagensComDetalhes,
          });
        }
      } catch (erro: unknown) {
        if (ativo) {
          setErro(
            erro instanceof Error
              ? erro.message
              : 'Ocorreu um erro inesperado ao carregar o perfil.'
          );
        }
      } finally {
        if (ativo) setCarregandoDados(false);
      }
    }

    void carregarDados();

    return () => {
      ativo = false;
    };
  }, [carregandoUsuario, usuario, usernameParametro]);

  if (carregandoUsuario || carregandoDados) {
    return (
      <p className="text-sm text-brand-light-gray" role="status">
        Carregando os dados do perfil...
      </p>
    );
  }

  if (erro) {
    return (
      <p className="text-sm text-red-700" role="alert">
        Não foi possível carregar os dados do perfil: {erro}
      </p>
    );
  }

  if (!dadosPerfil) {
    return (
      <p className="text-sm text-brand-light-gray" role="status">
        Carregando os dados do perfil...
      </p>
    );
  }

  const perfilAtual = dadosPerfil.perfil;
  const ehPerfilProprio = Boolean(usuario && usuario.id === perfilAtual.id);

  const habitosAtivos = dadosPerfil.habitos.filter((habito) => habito.ativo);
  const recordista = dadosPerfil.habitos.reduce<HabitoComSequencia | null>(
    (melhor, habito) => {
      if (!melhor) return habito;

      const sequenciaAtual = habito.sequencia;
      const sequenciaRecordista = melhor.sequencia;

      if (sequenciaAtual.longest > sequenciaRecordista.longest) {
        return habito;
      }

      const empate = sequenciaAtual.longest === sequenciaRecordista.longest;
      const dataAtual = sequenciaAtual.longestAchievedAt || '';
      const dataRecordista = sequenciaRecordista.longestAchievedAt || '';

      return empate && dataAtual > dataRecordista ? habito : melhor;
    },
    null
  );
  const maiorSequencia =
    recordista && recordista.sequencia.longest > 0
      ? formatarSequencia(recordista.sequencia.longest, recordista.frequencia)
      : formatarSequencia(0, { tipo: 'diaria' });
  const nomeRecordista =
    recordista && recordista.sequencia.longest > 0
      ? recordista.nome
      : 'Conclua um hábito para começar.';

  function abrirEdicao(): void {
    setNome(perfilAtual.name);
    setUsername(perfilAtual.username);
    setDescricao(perfilAtual.profileDescription || '');
    setErroAcao(null);
    setEditando(true);
  }

  function cancelarEdicao(): void {
    setErroAcao(null);
    setEditando(false);
  }

  async function salvarPerfil(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    setErroAcao(null);
    setSalvando(true);

    let perfilSalvo = false;

    try {
      await updateUser(perfilAtual.id, {
        name: nome,
        username,
        profileDescription: descricao,
      });
      perfilSalvo = true;
      await recarregar();
      setEditando(false);
    } catch (erro: unknown) {
      const mensagem =
        erro instanceof Error ? erro.message : 'Ocorreu um erro inesperado.';
      setErroAcao(
        perfilSalvo
          ? `Perfil salvo, mas não foi possível atualizar os dados exibidos: ${mensagem}`
          : `Não foi possível salvar o perfil: ${mensagem}`
      );
    } finally {
      setSalvando(false);
    }
  }

  async function sair(): Promise<void> {
    setErroAcao(null);
    setSaindo(true);

    try {
      await encerrarSessao();
      router.replace('/login');
    } catch (erro: unknown) {
      setErroAcao(
        erro instanceof Error
          ? `Não foi possível encerrar a sessão: ${erro.message}`
          : 'Não foi possível encerrar a sessão.'
      );
      setSaindo(false);
    }
  }

  async function alternarCurtida(idPostagem: string): Promise<void> {
    if (!usuario) throw new Error('Entre na sua conta para curtir esta postagem.');
    const resultado = await repoCurtidas.alternarCurtida(idPostagem, usuario.id);
    setDadosPerfil((atual) =>
      atual
        ? {
            ...atual,
            postagens: atual.postagens.map((postagem) =>
              postagem.id === idPostagem
                ? {
                    ...postagem,
                    curtiu: resultado.curtiu,
                    curtidas: resultado.total,
                  }
                : postagem
            ),
          }
        : atual
    );
  }

  async function editarPostagem(idPostagem: string, texto: string): Promise<void> {
    const atualizada = await repoPostagens.atualizar(idPostagem, { texto });
    const textoFinal = atualizada?.texto ?? texto.trim();

    setDadosPerfil((atual) =>
      atual
        ? {
            ...atual,
            postagens: atual.postagens.map((postagem) =>
              postagem.id === idPostagem
                ? { ...postagem, texto: textoFinal }
                : postagem
            ),
          }
        : atual
    );
  }

  async function excluirPostagem(idPostagem: string): Promise<void> {
    await repoPostagens.excluir(idPostagem);
    setDadosPerfil((atual) =>
      atual
        ? {
            ...atual,
            postagens: atual.postagens.filter(
              (postagem) => postagem.id !== idPostagem
            ),
          }
        : atual
    );
  }

  async function adicionarComentario(
    idPostagem: string,
    texto: string
  ): Promise<void> {
    if (!usuario) throw new Error('Entre na sua conta para comentar.');
    const comentario = await repoComentarios.criar({
      idPostagem,
      idUsuario: usuario.id,
      texto,
    });
    const comentarioComAutor: ComentarioFeed = {
      ...comentario,
      autor: {
        id: usuario.id,
        name: usuario.name,
        username: usuario.username,
      },
    };

    setDadosPerfil((atual) =>
      atual
        ? {
            ...atual,
            postagens: atual.postagens.map((postagem) =>
              postagem.id === idPostagem
                ? {
                    ...postagem,
                    comentarios: [...postagem.comentarios, comentarioComAutor],
                  }
                : postagem
            ),
          }
        : atual
    );
  }

  async function excluirComentario(
    idPostagem: string,
    idComentario: string
  ): Promise<void> {
    await repoComentarios.excluir(idComentario);
    setDadosPerfil((atual) =>
      atual
        ? {
            ...atual,
            postagens: atual.postagens.map((postagem) =>
              postagem.id === idPostagem
                ? {
                    ...postagem,
                    comentarios: postagem.comentarios.filter(
                      (comentario) => comentario.id !== idComentario
                    ),
                  }
                : postagem
            ),
          }
        : atual
    );
  }

  return (
    <section
      className="w-full overflow-hidden rounded-3xl border border-(--line) bg-white shadow-[0_12px_40px_#00000006] max-[700px]:rounded-[18px]"
      aria-labelledby="titulo-perfil"
    >
      <div className="min-h-35 bg-(--lima) px-9 py-7 text-[11px] font-extrabold tracking-[.16em] max-[700px]:min-h-30 max-[700px]:px-5 max-[700px]:py-6">
        <span>{ehPerfilProprio ? 'HABITUS · SEU ESPAÇO' : 'HABITUS · PERFIL PÚBLICO'}</span>
      </div>

      <div className="px-9 pb-9 max-[700px]:px-5 max-[700px]:pb-6">
        <div
          className="relative -mt-10.5 mb-6 grid size-22 place-items-center rounded-3xl border-[5px] border-white bg-brand-dark text-[28px] font-extrabold text-(--lima)"
          aria-hidden="true"
        >
          {obterIniciais(perfilAtual)}
        </div>

        <p className="mb-2 text-[13px] text-brand-light-gray">
          Cada hábito conta uma história
        </p>

        <h1
          id="titulo-perfil"
          className="mb-6 text-[clamp(26px,4vw,34px)] font-extrabold tracking-[-.04em]"
        >
          {ehPerfilProprio ? 'Meu perfil' : 'Perfil'}
        </h1>

        <h2 className="text-[22px] font-bold">{perfilAtual.name}</h2>
        <p className="mt-1 text-sm text-brand-blue">@{perfilAtual.username}</p>
        <p className="mt-4.5 mb-6 leading-[1.7] whitespace-pre-wrap text-brand-light-gray">
          {perfilAtual.profileDescription ||
            (ehPerfilProprio
              ? 'Você ainda não adicionou uma descrição.'
              : 'Este usuário ainda não adicionou uma descrição.')}
        </p>

        <div className="mb-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-(--line) bg-brand-ice p-5">
            <p className="text-sm text-brand-light-gray">Hábitos ativos</p>
            <p className="mt-1 text-3xl font-bold">{habitosAtivos.length}</p>
          </div>

          <div className="rounded-xl border border-(--line) bg-brand-ice p-5">
            <p className="text-sm text-brand-light-gray">Maior sequência</p>
            <p className="mt-1 text-2xl font-bold">{maiorSequencia}</p>
            <p className="mt-1 text-sm text-brand-light-gray">{nomeRecordista}</p>
          </div>
        </div>

        {ehPerfilProprio && (
          <div className="flex flex-wrap items-center gap-2.5">
            {!editando && (
              <button
                type="button"
                onClick={abrirEdicao}
                disabled={saindo || salvando}
                className="cursor-pointer rounded-[10px] border border-(--line) bg-brand-dark px-5 py-2.75 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                Editar perfil
              </button>
            )}
            <button
              type="button"
              onClick={sair}
              disabled={saindo || salvando}
              className="cursor-pointer rounded-[10px] bg-(--chama-ink) px-5 py-2.75 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saindo ? 'Saindo...' : 'Sair'}
            </button>
          </div>
        )}

        {erroAcao && (
          <p role="alert" className="mt-4 rounded-lg bg-(--chama-bg) p-3 text-sm text-(--chama-ink)">
            {erroAcao}
          </p>
        )}

        {editando && (
          <form onSubmit={salvarPerfil} className="mt-7 border-t border-(--line) pt-7">
            <h3 className="text-xl font-bold">Editar meus dados</h3>
            <p className="mt-1.5 mb-6 text-sm text-brand-light-gray">
              Deixe seu perfil com a sua cara.
            </p>

            <div className="mb-4.5">
              <label htmlFor="editar-nome" className="mb-1.75 block text-sm font-semibold">
                Nome
              </label>
              <input
                id="editar-nome"
                name="name"
                value={nome}
                onChange={(evento) => setNome(evento.target.value)}
                maxLength={100}
                required
                disabled={salvando || saindo}
                className="block w-full rounded-[10px] border border-[#d9d9d4] bg-brand-ice px-3.5 py-3 focus:border-brand-blue focus:bg-white disabled:opacity-60"
              />
            </div>

            <div className="mb-4.5">
              <label htmlFor="editar-username" className="mb-1.75 block text-sm font-semibold">
                Nome de usuário
              </label>
              <input
                id="editar-username"
                name="username"
                value={username}
                onChange={(evento) => setUsername(evento.target.value)}
                minLength={3}
                maxLength={30}
                pattern="[a-zA-Z0-9_]{3,30}"
                required
                disabled={salvando || saindo}
                className="block w-full rounded-[10px] border border-[#d9d9d4] bg-brand-ice px-3.5 py-3 focus:border-brand-blue focus:bg-white disabled:opacity-60"
              />
            </div>

            <div className="mb-4.5">
              <label htmlFor="editar-descricao" className="mb-1.75 block text-sm font-semibold">
                Descrição
              </label>
              <textarea
                id="editar-descricao"
                name="profileDescription"
                value={descricao}
                onChange={(evento) => setDescricao(evento.target.value)}
                maxLength={500}
                disabled={salvando || saindo}
                className="block min-h-30 w-full resize-y rounded-[10px] border border-[#d9d9d4] bg-brand-ice px-3.5 py-3 focus:border-brand-blue focus:bg-white disabled:opacity-60"
              />
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="submit"
                disabled={salvando || saindo}
                className="cursor-pointer rounded-[10px] border border-brand-blue bg-brand-blue px-5 py-2.75 text-sm font-semibold text-white transition-colors hover:bg-(--azul-escuro) disabled:cursor-wait disabled:opacity-60"
              >
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </button>
              <button
                type="button"
                onClick={cancelarEdicao}
                disabled={salvando || saindo}
                className="cursor-pointer rounded-[10px] border border-(--line) bg-white px-5 py-2.75 text-sm font-semibold transition-colors hover:bg-brand-ice disabled:cursor-not-allowed disabled:opacity-60"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        <section
          className="mt-8 border-t border-(--line) pt-6"
          aria-labelledby="titulo-habitos"
        >
          <h3 id="titulo-habitos" className="mb-4 text-xl font-bold">
            Hábitos
          </h3>
          {dadosPerfil.habitos.length === 0 ? (
            <p className="text-sm text-brand-light-gray">
              {ehPerfilProprio
                ? 'Você ainda não criou hábitos.'
                : 'Este usuário ainda não criou hábitos.'}
            </p>
          ) : (
            <ul className="space-y-3">
              {dadosPerfil.habitos.map((habito) => (
                <li
                  key={habito.id}
                  className="rounded-xl border border-(--line) bg-brand-ice p-4"
                >
                  <h4 className="font-semibold wrap-anywhere">{habito.nome}</h4>
                  <p className="mt-1 text-sm text-brand-light-gray">
                    Sequência atual:{' '}
                    {formatarSequencia(habito.sequencia.current, habito.frequencia)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section
          className="mt-8 border-t border-(--line) pt-6"
          aria-labelledby="titulo-postagens"
        >
          <h3 id="titulo-postagens" className="mb-4 text-xl font-bold">
            Postagens
          </h3>
          {dadosPerfil.postagens.length === 0 ? (
            <p className="text-sm text-brand-light-gray">
              {ehPerfilProprio
                ? 'Você ainda não publicou nenhuma postagem.'
                : 'Este usuário ainda não publicou nenhuma postagem.'}
            </p>
          ) : (
            <ul className="space-y-4">
              {dadosPerfil.postagens.map((postagem) => (
                <CartaoPostagem
                  key={postagem.id}
                  postagem={postagem}
                  idUsuarioAtual={usuario?.id ?? null}
                  aoCurtir={alternarCurtida}
                  aoEditar={editarPostagem}
                  aoExcluir={excluirPostagem}
                  aoComentar={adicionarComentario}
                  aoExcluirComentario={excluirComentario}
                  permitirExcluirPostagem={false}
                  permitirExcluirComentario={false}
                />
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
