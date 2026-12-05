'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAutenticacao } from '../../contexts/AuthContext';
import type { Grupo } from '../../data/modelo';
import type { EstadoConvite } from '../../rules/convite';
import { consultarConvite, entrarNoGrupo } from '../../services/convites';
import { classeBotao } from '../ui';
import { CartaoEstadoConvite } from './CartaoEstadoConvite';

type EstadoTela =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'pronto'; estado: EstadoConvite; grupo: Grupo | null };

export function TelaConvite() {
  const searchParams = useSearchParams();
  const codigo = searchParams.get('codigo');
  const { usuario, carregando: carregandoAuth } = useAutenticacao();

  const [estadoTela, setEstadoTela] = useState<EstadoTela>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const [erroEntrada, setErroEntrada] = useState<string | null>(null);

  useEffect(() => {
    if (carregandoAuth) return;

    if (!usuario) {
      localStorage.setItem('destinoLogin', window.location.href);
      window.location.href = '/index.html';
      return;
    }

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
  }, [carregandoAuth, usuario, codigo, tentativa]);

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
          src="/images/logo.png"
          alt="HabitUs"
          className="block h-auto w-[154px] max-w-full"
        />
      </a>
      {renderizarCartao()}
    </div>
  );
}
