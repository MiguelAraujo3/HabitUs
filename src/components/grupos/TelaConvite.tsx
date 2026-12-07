// Arquivo: tela principal de convite que lê ?codigo= na URL, consulta o estado e registra a entrada.
// Task: C-2 (tela de convite em React) e S1-54 (validação de convite e entrada no grupo).
// Rubrica: Componentes React, Gerência de estado e Supabase.

// Client Component pois usa useSearchParams, useAutenticacao, useState, useEffect, localStorage e window.
'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAutenticacao } from '../../contexts/AuthContext';
import { comBasePath } from '../../lib/basePath';
import type { Grupo } from '../../data/modelo';
import type { EstadoConvite } from '../../rules/convite';
import { consultarConvite, entrarNoGrupo } from '../../services/convites';
import { classeBotao } from '../ui';
import { CartaoEstadoConvite } from './CartaoEstadoConvite';

// União discriminada da tela: garante que carregamento, falha de rede e estado pronto sejam mutuamente exclusivos.
type EstadoTela =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'pronto'; estado: EstadoConvite; grupo: Grupo | null };

// Coordena o fluxo de abertura e aceite do convite:
// 1. Lê ?codigo= da URL com useSearchParams() (exige o <Suspense> definido em convite/page.tsx).
// 2. Aguarda a autenticação; se anônimo, salva a URL em 'destinoLogin' e envia ao login para retomar depois.
// 3. Consulta o serviço consultarConvite em useEffect com flag de cancelamento contra condições de corrida.
// 4. Exibe o CartaoEstadoConvite adequado e, no clique em "Entrar no grupo", chama entrarNoGrupo.
export function TelaConvite() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const codigo = searchParams.get('codigo');
  const { usuario, carregando: carregandoAuth } = useAutenticacao();

  const [estadoTela, setEstadoTela] = useState<EstadoTela>({ tipo: 'carregando' });
  // Contador incrementado pelo botão "Tentar de novo" para forçar nova execução do useEffect.
  const [tentativa, setTentativa] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [erroEntrada, setErroEntrada] = useState<string | null>(null);

  useEffect(() => {
    if (carregandoAuth) return;

    if (!usuario) {
      localStorage.setItem('destinoLogin', pathname + window.location.search);
      window.location.href = comBasePath('/index.html');
      return;
    }

    // Evita atualizar estado se o usuário navegar para fora ou mudar o código antes da resposta chegar.
    let cancelado = false;
    setEstadoTela({ tipo: 'carregando' });
    setErroEntrada(null);

    consultarConvite(codigo ?? '', usuario.id)
      .then((resultado) => {
        if (cancelado) return;
        setEstadoTela({
          tipo: 'pronto',
          estado: resultado.estado,
          grupo: resultado.grupo,
        });
      })
      .catch((erro: unknown) => {
        if (cancelado) return;
        const mensagem =
          erro instanceof Error && erro.message.trim().length > 0
            ? erro.message
            : 'Não foi possível verificar o convite. Tente novamente.';
        setEstadoTela({ tipo: 'erro', mensagem });
      });

    return () => {
      cancelado = true;
    };
  }, [carregandoAuth, usuario, codigo, tentativa, pathname]);

  // Handler do clique em "Entrar no grupo":
  // 1. Evita submissão duplicada se já estiver enviando.
  // 2. Chama entrarNoGrupo (que revalida o convite no serviço antes de gravar o membro).
  // 3. Redireciona para a página do grupo criado o vínculo ou exibe erroEntrada no próprio cartão.
  async function aoEntrar(): Promise<void> {
    if (!usuario || !codigo || enviando) return;
    setErroEntrada(null);
    setEnviando(true);

    try {
      const grupo = await entrarNoGrupo(codigo, usuario.id);
      window.location.assign(`grupo.html?id=${encodeURIComponent(grupo.id)}`);
    } catch (erro: unknown) {
      const mensagem =
        erro instanceof Error && erro.message.trim().length > 0
          ? erro.message
          : 'Não foi possível entrar no grupo. Tente novamente.';
      setErroEntrada(mensagem);
      setEnviando(false);
    }
  }

  // Escolhe qual variação de CartaoEstadoConvite renderizar de acordo com estadoTela e EstadoConvite.
  function renderizarCartao() {
    if (estadoTela.tipo === 'carregando') {
      return (
        <CartaoEstadoConvite
          iconeNome="Loader2"
          tom="neutro"
          titulo="Verificando convite..."
          texto="Aguarde um instante enquanto conferimos os dados do grupo."
        />
      );
    }

    if (estadoTela.tipo === 'erro') {
      return (
        <CartaoEstadoConvite
          iconeNome="AlertCircle"
          tom="perigo"
          titulo="Não foi possível carregar o convite"
          texto="Ocorreu uma falha de conexão ao buscar os dados do grupo."
          erro={estadoTela.mensagem}
        >
          {/* Clique incrementa "tentativa" para reexecutar a busca no useEffect */}
          <button
            type="button"
            className={classeBotao('primary', 'padrao', 'w-full')}
            onClick={() => setTentativa((atual) => atual + 1)}
          >
            Tentar de novo
          </button>
        </CartaoEstadoConvite>
      );
    }

    const { estado, grupo } = estadoTela;
    const meta = grupo
      ? {
          categoria: grupo.categoria,
          dataInicio: grupo.dataInicio,
          dataFim: grupo.dataFim,
        }
      : undefined;

    if (estado === 'invalido' || !grupo) {
      return (
        <CartaoEstadoConvite
          iconeNome="CircleHelp"
          tom="neutro"
          titulo="Convite inválido"
          texto="Esse link não leva a nenhum grupo. Peça um novo link a quem convidou você."
        >
          <a href="grupos.html" className={classeBotao('primary', 'padrao', 'w-full')}>
            Ir para Grupos
          </a>
        </CartaoEstadoConvite>
      );
    }

    if (estado === 'bloqueado') {
      return (
        <CartaoEstadoConvite
          iconeNome="Ban"
          tom="perigo"
          titulo="Você não pode entrar neste grupo"
          texto="O dono do grupo removeu você, e o acesso não pode ser recuperado por convite."
        >
          <a href="grupos.html" className={classeBotao('secondary', 'padrao', 'w-full')}>
            Voltar para Grupos
          </a>
        </CartaoEstadoConvite>
      );
    }

    if (estado === 'ja-membro') {
      return (
        <CartaoEstadoConvite
          iconeNome="UserCheck"
          tom="acao"
          titulo="Você já está neste grupo"
          texto={`Você já participa de ${grupo.nome}.`}
          meta={meta}
        >
          <a
            href={`grupo.html?id=${encodeURIComponent(grupo.id)}`}
            className={classeBotao('primary', 'padrao', 'w-full')}
          >
            Abrir grupo
          </a>
        </CartaoEstadoConvite>
      );
    }

    if (estado === 'encerrado') {
      return (
        <CartaoEstadoConvite
          iconeNome="CalendarX2"
          tom="encerrado"
          titulo="Convites encerrados"
          texto={`${grupo.nome} terminou e não aceita novos membros.`}
          meta={meta}
        >
          <a href="grupos.html" className={classeBotao('secondary', 'padrao', 'w-full')}>
            Voltar para Grupos
          </a>
        </CartaoEstadoConvite>
      );
    }

    return (
      <CartaoEstadoConvite
        iconeNome="PartyPopper"
        tom="lima"
        titulo={`Entrar em ${grupo.nome}?`}
        texto={grupo.descricao || 'Você recebeu um convite para participar deste grupo.'}
        meta={meta}
        erro={erroEntrada}
      >
        <button
          type="button"
          disabled={enviando}
          className={classeBotao('primary', 'padrao', 'w-full')}
          onClick={() => void aoEntrar()}
        >
          {enviando ? 'Entrando...' : 'Entrar no grupo'}
        </button>
      </CartaoEstadoConvite>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <a href="habitos.html" className="mb-8">
        <img
          src={comBasePath('/images/logo.png')}
          alt="HabitUs"
          className="block h-auto w-[154px] max-w-full"
        />
      </a>
      {renderizarCartao()}
    </div>
  );
}
