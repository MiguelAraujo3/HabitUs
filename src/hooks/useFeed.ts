'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAutenticacao } from '../contexts/AuthContext';
import { getHabitsByUser, getUserById } from '../data/index';
import * as repoPostagens from '../data/postagens';
import * as repoHabitos from '../data/habitos';
import * as repoCurtidas from '../data/curtidas';
import * as repoComentarios from '../data/comentarios';
import type { Postagem } from '../data/postagens';
import type { Comentario } from '../data/comentarios';
import type { Habito } from '../types/habito';

export interface AutorFeed {
  id?: string;
  name: string;
  username: string;
}

export interface HabitoFeed {
  id: string;
  nome: string;
  categoria: string;
}

export interface ComentarioFeed extends Comentario {
  autor: AutorFeed | null;
}

export interface PostagemFeed extends Postagem {
  autor: AutorFeed | null;
  habito: HabitoFeed | null;
  curtidas: number;
  curtiu: boolean;
  comentarios: ComentarioFeed[];
}

export function useFeed() {
  const { usuario, carregando: carregandoUsuario } = useAutenticacao();
  const idUsuario = usuario?.id ?? null;

  const [postagens, setPostagens] = useState<PostagemFeed[]>([]);
  const [habitosUsuario, setHabitosUsuario] = useState<Habito[]>([]);
  const [carregandoDados, setCarregandoDados] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregarPostagens = useCallback(async (idAtual: string | null): Promise<PostagemFeed[]> => {
    const lista = await repoPostagens.listar();
    const ordenadas = [...lista].sort(
      (a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()
    );

    return Promise.all(
      ordenadas.map(async (postagem) => {
        const [autor, habito, listaCurtidas, listaComentarios] = await Promise.all([
          getUserById(postagem.idUsuario),
          repoHabitos.buscarPorId(postagem.idHabito),
          repoCurtidas.listarPorPostagem(postagem.id),
          repoComentarios.listarPorPostagem(postagem.id),
        ]);

        const comentarios: ComentarioFeed[] = await Promise.all(
          listaComentarios.map(async (comentario) => ({
            ...comentario,
            autor: await getUserById(comentario.idUsuario),
          }))
        );

        return {
          ...postagem,
          autor,
          habito: habito
            ? { id: habito.id, nome: habito.nome, categoria: habito.categoria }
            : null,
          curtidas: listaCurtidas.length,
          curtiu: Boolean(idAtual && listaCurtidas.some((c) => c.idUsuario === idAtual)),
          comentarios,
        };
      })
    );
  }, []);

  const recarregar = useCallback(async (): Promise<void> => {
    if (!idUsuario) return;
    setErro(null);
    try {
      const [dadosPostagens, habitos] = await Promise.all([
        carregarPostagens(idUsuario),
        getHabitsByUser(idUsuario),
      ]);
      setPostagens(dadosPostagens);
      setHabitosUsuario(habitos);
    } catch (e) {
      console.error('Não foi possível carregar o feed:', e);
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar o feed.');
    } finally {
      setCarregandoDados(false);
    }
  }, [carregarPostagens, idUsuario]);

  useEffect(() => {
    if (carregandoUsuario) return;
    if (!idUsuario) {
      setCarregandoDados(false);
      return;
    }
    recarregar();
  }, [carregandoUsuario, idUsuario, recarregar]);

  const criarPostagem = useCallback(
    async (idHabito: string, texto: string): Promise<void> => {
      if (!usuario) return;
      await repoPostagens.criar({
        idUsuario: usuario.id,
        idHabito,
        texto,
        imagem: null,
      });
      await recarregar();
    },
    [usuario, recarregar]
  );

  const editarPostagem = useCallback(async (idPostagem: string, texto: string): Promise<void> => {
    const atualizada = await repoPostagens.atualizar(idPostagem, { texto });
    const textoFinal = atualizada?.texto ?? texto.trim();
    setPostagens((atuais) =>
      atuais.map((p) => (p.id === idPostagem ? { ...p, texto: textoFinal } : p))
    );
  }, []);

  const excluirPostagem = useCallback(async (idPostagem: string): Promise<void> => {
    await repoPostagens.excluir(idPostagem);
    setPostagens((atuais) => atuais.filter((p) => p.id !== idPostagem));
  }, []);

  const alternarCurtida = useCallback(
    async (idPostagem: string): Promise<void> => {
      if (!idUsuario) return;
      const resultado = await repoCurtidas.alternarCurtida(idPostagem, idUsuario);
      setPostagens((atuais) =>
        atuais.map((p) =>
          p.id === idPostagem
            ? { ...p, curtiu: resultado.curtiu, curtidas: resultado.total }
            : p
        )
      );
    },
    [idUsuario]
  );

  const adicionarComentario = useCallback(
    async (idPostagem: string, texto: string): Promise<void> => {
      if (!usuario) return;
      const novo = await repoComentarios.criar({
        idPostagem,
        idUsuario: usuario.id,
        texto,
      });
      const comentarioComAutor: ComentarioFeed = {
        ...novo,
        autor: {
          id: usuario.id,
          name: usuario.name,
          username: usuario.username,
        },
      };
      setPostagens((atuais) =>
        atuais.map((p) =>
          p.id === idPostagem
            ? { ...p, comentarios: [...p.comentarios, comentarioComAutor] }
            : p
        )
      );
    },
    [usuario]
  );

  const excluirComentario = useCallback(
    async (idPostagem: string, idComentario: string): Promise<void> => {
      await repoComentarios.excluir(idComentario);
      setPostagens((atuais) =>
        atuais.map((p) =>
          p.id === idPostagem
            ? { ...p, comentarios: p.comentarios.filter((c) => c.id !== idComentario) }
            : p
        )
      );
    },
    []
  );

  return {
    usuario,
    carregandoUsuario,
    carregando: carregandoUsuario || carregandoDados,
    erro,
    postagens,
    habitosUsuario,
    recarregar,
    criarPostagem,
    editarPostagem,
    excluirPostagem,
    alternarCurtida,
    adicionarComentario,
    excluirComentario,
  };
}
