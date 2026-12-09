// Arquivo: cartão de conclusão do grupo (feed do grupo) com curtida otimista e comentários.
// Task: Etapa 4a de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React, Gerência de estado e Supabase.

'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { criar as criarComentario } from '../../data/comentarios';
import { alternarCurtidaConclusaoGrupo } from '../../data/curtidas';
import * as repoConclusoesGrupo from '../../data/conclusoesGrupo';
import { JanelaConfirmacaoGrupo } from './JanelaConfirmacaoGrupo';
import { formatarTempo } from '../feed/formatarTempo';
import type { ComentarioConclusaoGrupo, DadosPostagemGrupo } from '../grupos';
import { classeBotao, juntar, mostrarToast } from '../ui';
import { AvatarIniciais } from './AvatarIniciais';
import { Icone } from './Icone';
import { appPath } from '../../utils/appPath';

export interface CartaoPostagemGrupoProps {
  post: DadosPostagemGrupo;
  // S1-49: só dono + grupo aberto; quem chama passa dados.souDono && !encerrado.
  podeExcluir?: boolean;
  // Chamado após excluir (recarregar); ranking/feed recalculados das conclusões.
  aoConcluir?: () => void;
}

// Equivalente React de criarCartaoPostagem (src/components/grupos.ts) para ConclusaoGrupo:
// mantém curtida otimista com reversão em falha e comentários persistidos por idConclusaoGrupo.
export function CartaoPostagemGrupo({ post, podeExcluir = false, aoConcluir }: CartaoPostagemGrupoProps) {
  const destino = appPath(
    post.voce ? '/perfil/' : `/perfil/?usuario=${encodeURIComponent(post.usuario)}`,
  );
  // US20/S1-45: curtidas + comentários persistidos por idConclusaoGrupo.

  const [curtidas, setCurtidas] = useState<number>(post.curtidas ?? 0);
  const [curtiu, setCurtiu] = useState<boolean>(Boolean(post.curtiu));
  const [curtindo, setCurtindo] = useState(false);
  const [erroCurtida, setErroCurtida] = useState('');

  const [comentarios, setComentarios] = useState<ComentarioConclusaoGrupo[]>(() => [
    ...(post.listaComentarios ?? []),
  ]);
  const [totalComentarios, setTotalComentarios] = useState<number>(() =>
    post.listaComentarios ? post.listaComentarios.length : (post.comentarios ?? 0),
  );
  const [comentariosAbertos, setComentariosAbertos] = useState(false);
  const [textoComentario, setTextoComentario] = useState('');
  const [enviandoComentario, setEnviandoComentario] = useState(false);
  const [erroComentario, setErroComentario] = useState('');
  // S1-49: janela de confirmação + exclusão real da conclusão.
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  const inputComentarioRef = useRef<HTMLInputElement>(null);

  // Sincronização pós-recarregar (S1-45): props atualizadas sobrescrevem cache local; otimista local permanece até props mudarem.
  useEffect(() => {
    setCurtidas(post.curtidas ?? 0);
  }, [post.curtidas]);

  useEffect(() => {
    setCurtiu(Boolean(post.curtiu));
  }, [post.curtiu]);

  useEffect(() => {
    const novos = post.listaComentarios ?? [];
    setComentarios([...novos]);
    setTotalComentarios(post.listaComentarios ? novos.length : (post.comentarios ?? 0));
  }, [post.listaComentarios, post.comentarios]);

  useEffect(() => {
    if (comentariosAbertos) {
      inputComentarioRef.current?.focus();
    }
  }, [comentariosAbertos]);

  // S1-49: exclusão real da conclusão. Pontos descontam sozinhos (ranking é derivado), pai recarrega.
  async function confirmarExclusao(): Promise<void> {
    if (!post.id) throw new Error('Conclusão sem identificador; não é possível excluir.');
    await repoConclusoesGrupo.excluir(post.id);
    aoConcluir?.();
    setConfirmandoExclusao(false);
  }

  async function aoCurtir(): Promise<void> {
    if (curtindo) return;
    setErroCurtida('');

    const idUsuario = post.idUsuarioAtual ?? post.usuarioAtual?.id;

    // Não permite estado local enganoso quando não há como persistir.
    if (!post.id || !idUsuario) {
      const mensagem = 'Faça login novamente para curtir/comentar.';
      setErroCurtida(mensagem);
      mostrarToast(mensagem);
      return;
    }

    const curtiuAnterior = curtiu;
    const curtidasAnterior = curtidas;
    const proximoCurtiu = !curtiuAnterior;
    const proximoCurtidas = Math.max(0, curtidasAnterior + (proximoCurtiu ? 1 : -1));

    // Atualização otimista imediata; em caso de falha na persistência, reverte abaixo.
    setCurtiu(proximoCurtiu);
    setCurtidas(proximoCurtidas);

    setCurtindo(true);
    try {
      const resultado = await alternarCurtidaConclusaoGrupo(post.id, idUsuario);
      setCurtiu(resultado.curtiu);
      setCurtidas(resultado.total);
    } catch (erro: unknown) {
      setCurtiu(curtiuAnterior);
      setCurtidas(curtidasAnterior);
      const mensagem =
        erro instanceof Error ? erro.message : 'Não foi possível atualizar a curtida.';
      setErroCurtida(mensagem);
      mostrarToast(mensagem);
    } finally {
      setCurtindo(false);
    }
  }

  async function aoEnviarComentario(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (enviandoComentario) return;

    const texto = textoComentario.trim();
    if (!texto) return;

    const idUsuario = post.idUsuarioAtual ?? post.usuarioAtual?.id;
    const nomeAutor = post.usuarioAtual?.name ?? 'Você';
    const usernameAutor = post.usuarioAtual?.username ?? 'voce';

    setErroComentario('');

    // Não permite comentário local enganoso quando não há como persistir.
    if (!post.id || !idUsuario) {
      const mensagem = 'Faça login novamente para curtir/comentar.';
      setErroComentario(mensagem);
      mostrarToast(mensagem);
      return;
    }

    setEnviandoComentario(true);
    try {
      const criado = await criarComentario({
        idConclusaoGrupo: post.id,
        idUsuario,
        texto,
      });
      const novoItem: ComentarioConclusaoGrupo = {
        id: criado.id,
        nome: nomeAutor,
        usuario: usernameAutor,
        texto: criado.texto,
        dataHora: criado.dataHora,
      };
      setComentarios((atual) => [...atual, novoItem]);
      setTotalComentarios((atual) => atual + 1);
      setTextoComentario('');
    } catch (erro: unknown) {
      const mensagem =
        erro instanceof Error ? erro.message : 'Não foi possível publicar o comentário.';
      setErroComentario(mensagem);
      mostrarToast(mensagem);
    } finally {
      setEnviandoComentario(false);
    }
  }

  return (
    <article className="rounded-[14px] bg-surface">
      <div className="flex items-center gap-3 p-4 pb-3">
        <a href={destino}>
          <AvatarIniciais nome={post.nome} tamanho={40} />
        </a>
        <div className="min-w-0 flex-1 leading-5">
          <a href={destino} className="block truncate text-[16px] font-semibold hover:underline">
            {post.nome}
          </a>
          <p className="truncate text-[13px] text-ink-2">{`@${post.usuario} · ${post.quando}`}</p>
        </div>
        {podeExcluir && post.id && (
          <button
            type="button"
            onClick={() => setConfirmandoExclusao(true)}
            className="press flex size-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-danger-tint hover:text-danger"
            aria-label="Excluir conclusão"
            title="Excluir conclusão"
          >
            <Icone nome="Trash2" tamanho={19} />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 px-4">
        <span className="inline-flex items-center rounded-full bg-black px-2.5 py-1 text-xs font-semibold text-white">
          {post.grupo}
        </span>
        <span className="rounded-full bg-lime px-2.5 py-1 text-xs font-semibold text-black">
          {`${post.atividade} · +${post.pontos} pts`}
        </span>
      </div>

      <p className="px-4 pt-3 text-[17px] leading-6">{post.texto}</p>

      {post.foto && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={post.foto}
          alt={`Foto de ${post.nome}: ${post.texto.slice(0, 60)}`}
          loading="lazy"
          className="mt-3 aspect-[4/3] w-full bg-surface-2 object-cover"
        />
      )}

      <div className="flex items-center gap-1 p-2">
        <button
          type="button"
          disabled={curtindo}
          aria-pressed={curtiu}
          aria-label={curtiu ? 'Descurtir conclusão' : 'Curtir conclusão'}
          onClick={() => void aoCurtir()}
          className={juntar(
            'press flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[15px] font-medium hover:bg-surface-2 disabled:opacity-60',
            curtiu ? 'text-coral-ink' : 'text-ink-2',
          )}
        >
          <Icone nome="Heart" tamanho={20} preencher={curtiu} />
          <span className="tnum">{curtidas}</span>
          <span>Curtir</span>
        </button>

        <button
          type="button"
          aria-expanded={comentariosAbertos}
          onClick={() => setComentariosAbertos((aberto) => !aberto)}
          className={juntar(
            'press flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[15px] font-medium hover:bg-surface-2',
            comentariosAbertos ? 'text-action' : 'text-ink-2',
          )}
        >
          <Icone nome="MessageCircle" tamanho={20} />
          <span className="tnum">{totalComentarios}</span>
          Comentar
        </button>
      </div>

      {erroCurtida && (
        <p role="alert" className="px-4 pb-2 text-[13px] font-medium text-danger">
          {erroCurtida}
        </p>
      )}

      {comentariosAbertos && (
        <div className="flex flex-col gap-3 border-t border-line/60 px-4 pt-3 pb-4">
          {comentarios.length === 0 && (
            <p className="text-[13px] text-ink-2">
              Nenhum comentário ainda. Seja a primeira pessoa a comentar!
            </p>
          )}

          {comentarios.length > 0 && (
            <ul className="flex flex-col gap-2">
              {comentarios.map((comentario) => (
                <li
                  key={comentario.id}
                  className="flex items-start gap-2.5 rounded-[12px] bg-surface-2 px-3 py-2.5"
                >
                  <AvatarIniciais nome={comentario.nome} tamanho={28} />
                  <div className="min-w-0 flex-1 leading-snug">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="text-[13px] font-semibold text-ink">
                        {comentario.nome}
                      </span>
                      <span className="text-[12px] text-ink-2">
                        {`@${comentario.usuario} · ${formatarTempo(comentario.dataHora)}`}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[14px] text-ink break-words">{comentario.texto}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {erroComentario && (
            <p role="alert" className="text-[13px] font-medium text-danger">
              {erroComentario}
            </p>
          )}

          <form onSubmit={(e) => void aoEnviarComentario(e)} className="flex items-center gap-2">
            <input
              ref={inputComentarioRef}
              type="text"
              value={textoComentario}
              onChange={(e) => setTextoComentario(e.target.value)}
              placeholder="Escreva um comentário..."
              aria-label="Escreva um comentário"
              className="min-w-0 flex-1 rounded-[10px] border border-line bg-surface px-3 py-2 text-[14px] text-ink placeholder:text-[#8a8a86] focus:border-action focus:outline-none"
            />
            <button
              type="submit"
              disabled={enviandoComentario}
              className={classeBotao('primary', 'p', 'shrink-0')}
            >
              Enviar
            </button>
          </form>
        </div>
      )}

      {/* S1-49: confirmação; excluir conclusão recalcula pontos; ranking é derivado. */}
      <JanelaConfirmacaoGrupo
        aberta={confirmandoExclusao}
        aoFechar={() => setConfirmandoExclusao(false)}
        titulo="Excluir conclusão?"
        textoConfirmar="Excluir conclusão"
        aoConfirmar={confirmarExclusao}
      >
        <p>
          Os <strong className="font-semibold text-ink">{post.pontos} pontos</strong> desta conclusão
          saem do ranking. Essa ação é permanente.
        </p>
      </JanelaConfirmacaoGrupo>
    </article>
  );
}
