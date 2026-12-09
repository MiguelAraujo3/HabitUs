// Arquivo: tela principal do grupo em React (cabeçalho, resumo, abas e estados de carregamento/erro).
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Arquitetura Next.js/TS, Componentes React e Gerência de estado.

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAutenticacao } from '../../contexts/AuthContext';
import type { PessoaGrupo } from '../../data/consultasGrupos';
import type { Atividade } from '../../data/modelo';
import { useGrupoCompleto } from '../../hooks/useGrupoCompleto';
import { decidirSaida, podeGerenciar } from '../../rules/donoGrupo';
import { grupoEncerrado } from '../../rules/encerramento';
import { appPath } from '../../utils/appPath';
import type { StatusPeriodo } from '../../utils/periodo';
import { classeBotao } from '../ui';
import { AbasGrupo, type OpcaoAbaGrupo } from './AbasGrupo';
import { CabecalhoPagina } from './CabecalhoPagina';
import { EstadoVazio } from './EstadoVazio';
import { Icone } from './Icone';
import { JanelaGerenciarGrupo } from './JanelaGerenciarGrupo';
import { JanelaPostarConclusao } from './JanelaPostarConclusao';
import { JanelaRemoverMembro } from './JanelaRemoverMembro';
import { JanelaSairDoGrupo } from './JanelaSairDoGrupo';
import { PainelAtividades } from './PainelAtividades';
import { PainelFeed } from './PainelFeed';
import { PainelMembros } from './PainelMembros';
import { PainelRanking } from './PainelRanking';
import { ResumoGrupo } from './ResumoGrupo';

type AbaGrupo = 'feed' | 'ranking' | 'atividades' | 'membros';

type JanelaAtiva =
  | { tipo: 'nenhuma' }
  | { tipo: 'gerenciar' }
  | { tipo: 'postar' }
  | { tipo: 'sair' }
  | { tipo: 'remover'; pessoa: PessoaGrupo };

const OPCOES_ABAS: ReadonlyArray<OpcaoAbaGrupo<AbaGrupo>> = [
  { id: 'feed', rotulo: 'Feed' },
  { id: 'ranking', rotulo: 'Ranking' },
  { id: 'atividades', rotulo: 'Atividades' },
  { id: 'membros', rotulo: 'Membros' },
];

const ABAS_VALIDAS: ReadonlyArray<AbaGrupo> = ['feed', 'ranking', 'atividades', 'membros'];

function lerAbaValida(valor: string | null): AbaGrupo {
  if (valor && (ABAS_VALIDAS as ReadonlyArray<string>).includes(valor)) {
    return valor as AbaGrupo;
  }
  return 'feed';
}

// Coordena leitura de ?id e ?aba, carregamento via useGrupoCompleto, troca de abas e modais do grupo.
export function TelaGrupo() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  const abaParam = searchParams.get('aba');

  const { usuario } = useAutenticacao();
  const { estado, recarregar } = useGrupoCompleto(id);
  const [abaAtual, setAbaAtual] = useState<AbaGrupo>(() => lerAbaValida(abaParam));
  const [janela, setJanela] = useState<JanelaAtiva>({ tipo: 'nenhuma' });

  useEffect(() => {
    if (abaParam !== null) {
      setAbaAtual(lerAbaValida(abaParam));
    }
  }, [abaParam]);

  useEffect(() => {
    if (estado.tipo === 'pronto') {
      document.title = `${estado.dados.grupo.nome} - HabitUs`;
      return;
    }
    if (estado.tipo === 'sem-id') {
      document.title = 'Grupo não informado - HabitUs';
      return;
    }
    if (estado.tipo === 'nao-encontrado') {
      document.title = 'Grupo não encontrado - HabitUs';
      return;
    }
    if (estado.tipo === 'erro') {
      document.title = 'Não foi possível carregar o grupo - HabitUs';
      return;
    }
    document.title = 'Grupo - HabitUs';
  }, [estado]);

  function trocarAba(novaAba: AbaGrupo): void {
    setAbaAtual(novaAba);
    // Preserva ?id= e demais parâmetros na URL sem empilhar nova entrada no histórico.
    const url = new URL(window.location.href);
    url.searchParams.set('aba', novaAba);
    window.history.replaceState(null, '', url);
  }

  if (estado.tipo === 'carregando') {
    return (
      <>
        <CabecalhoPagina titulo="Grupo" voltarPara="/grupos/" />
        <div className="mt-4 flex items-center justify-center gap-2 rounded-[18px] bg-surface px-6 py-12 text-[15px] text-ink-2">
          <Icone nome="Loader2" tamanho={20} classe="animate-spin" />
          <span>Carregando grupo...</span>
        </div>
      </>
    );
  }

  if (estado.tipo === 'sem-id') {
    return (
      <>
        <CabecalhoPagina titulo="Grupo" voltarPara="/grupos" />
        <div className="mt-4">
          <EstadoVazio
            iconeNome="CircleHelp"
            titulo="Grupo não informado"
            texto="Falta o parâmetro ?id= na URL. Volte para a lista de grupos e escolha um grupo."
            acao={
              <a href={appPath('/grupos/')} className={classeBotao('primary', 'padrao')}>
                Voltar para Grupos
              </a>
            }
          />
        </div>
      </>
    );
  }

  if (estado.tipo === 'nao-encontrado') {
    return (
      <>
        <CabecalhoPagina titulo="Grupo" voltarPara="/grupos/" />
        <div className="mt-4">
          <EstadoVazio
            iconeNome="CircleHelp"
            titulo="Grupo não encontrado"
            texto="Esse grupo não existe ou você não tem acesso. Volte para a lista de grupos."
            acao={
              <a href={appPath('/grupos/')} className={classeBotao('primary', 'padrao')}>
                Voltar para Grupos
              </a>
            }
          />
        </div>
      </>
    );
  }

  if (estado.tipo === 'erro') {
    return (
      <>
        <CabecalhoPagina titulo="Grupo" voltarPara="/grupos/" />
        <div role="alert" className="mt-4">
          <EstadoVazio
            iconeNome="CircleHelp"
            titulo="Não foi possível carregar o grupo"
            texto="Tente novamente em instantes ou volte para a lista de grupos."
            acao={
              <>
                <button
                  type="button"
                  onClick={recarregar}
                  className={classeBotao('primary', 'padrao')}
                >
                  Tentar de novo
                </button>
                <a href={appPath('/grupos/')} className={classeBotao('secondary', 'padrao')}>
                  Voltar para Grupos
                </a>
              </>
            }
          />
        </div>
      </>
    );
  }

  const { dados, postagens } = estado;
  const encerrado = grupoEncerrado(dados.grupo) || dados.status === 'encerrado';
  const status: StatusPeriodo = encerrado ? 'encerrado' : dados.status;
  const idUsuarioAtual = usuario?.id ?? '';
  const meusPontos = dados.pessoas.find((p) => p.voce)?.pontos ?? 0;
  const mostrarGerenciar = !encerrado && podeGerenciar(dados.grupo, idUsuarioAtual);

  const atividadesModelo: Atividade[] = dados.atividades.map((atividade) => ({
    id: atividade.id,
    idGrupo: dados.grupo.id,
    nome: atividade.nome,
    pontos: atividade.pontos,
  }));

  const decisaoSaida = decidirSaida(dados.grupo, dados.membros, idUsuarioAtual);
  const nomeSucessor =
    decisaoSaida.tipo === 'transferir'
      ? dados.pessoas.find((p) => p.idUsuario === decisaoSaida.idNovoDono)?.nome
      : undefined;

  function fecharJanela(): void {
    setJanela({ tipo: 'nenhuma' });
  }

  function abrirPostar(): void {
    if (!encerrado && status === 'andamento') {
      setJanela({ tipo: 'postar' });
    }
  }

  return (
    <>
      <CabecalhoPagina
        titulo={dados.grupo.nome}
        voltarPara="/grupos/"
        direita={
          mostrarGerenciar ? (
            <button
              type="button"
              aria-label="Gerenciar grupo"
              onClick={() => setJanela({ tipo: 'gerenciar' })}
              className="press flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium text-action hover:bg-action-tint"
            >
              <Icone nome="Settings" tamanho={18} />
              <span className="hidden sm:inline">Gerenciar</span>
            </button>
          ) : undefined
        }
      />

      <ResumoGrupo dados={dados} meusPontos={meusPontos} aoPostar={abrirPostar} />

      <div className="sticky top-14 z-10 -mx-4 bg-bg/92 px-4 py-2 backdrop-blur-lg md:mx-0">
        <AbasGrupo
          rotulo="Seções do grupo"
          rolagem
          valor={abaAtual}
          aoMudar={trocarAba}
          opcoes={OPCOES_ABAS}
        />
      </div>

      <div className="mt-3" role="tabpanel">
        {abaAtual === 'feed' && (
          <PainelFeed
            postagens={postagens}
            encerrado={encerrado}
            status={status}
            aoPostar={abrirPostar}
            podeExcluir={dados.souDono && !encerrado}
            aoConcluir={recarregar}
          />
        )}
        {abaAtual === 'ranking' && <PainelRanking dados={dados} />}
        {abaAtual === 'atividades' && <PainelAtividades atividades={dados.atividades} />}
        {abaAtual === 'membros' && (
          <PainelMembros
            dados={dados}
            aoRemover={(pessoa) => setJanela({ tipo: 'remover', pessoa })}
            aoSair={() => setJanela({ tipo: 'sair' })}
          />
        )}
      </div>

      <JanelaPostarConclusao
        aberta={janela.tipo === 'postar'}
        aoFechar={fecharJanela}
        grupo={dados.grupo}
        atividades={dados.atividades}
        conclusoes={dados.conclusoes}
        aoPublicar={recarregar}
      />

      <JanelaGerenciarGrupo
        aberta={janela.tipo === 'gerenciar'}
        aoFechar={fecharJanela}
        grupo={dados.grupo}
        atividades={atividadesModelo}
        quantidadeMembros={dados.quantidadeMembros}
        aoConcluir={recarregar}
        aoExcluido={() => router.push('/grupos')}
      />

      <JanelaSairDoGrupo
        aberta={janela.tipo === 'sair'}
        aoFechar={fecharJanela}
        aoConcluir={() => {
          fecharJanela();
          router.push('/grupos');
        }}
        grupo={dados.grupo}
        membros={dados.membros}
        nomeSucessor={nomeSucessor}
        meusPontos={meusPontos}
      />

      <JanelaRemoverMembro
        aberta={janela.tipo === 'remover'}
        aoFechar={fecharJanela}
        aoConcluir={() => {
          fecharJanela();
          recarregar();
        }}
        idGrupo={dados.grupo.id}
        membro={
          janela.tipo === 'remover'
            ? { id: janela.pessoa.idMembro, nome: janela.pessoa.nome }
            : { id: '', nome: '' }
        }
      />
    </>
  );
}
