// Arquivo: modal de confirmação de saída do grupo com aviso dinâmico (sair, transferir ou excluir).
// Task: S1-50 (sair do grupo com transferência automática de liderança ao membro mais antigo).
// Rubrica: Componentes React e Gerência de estado.

// Client Component pois usa useAutenticacao e dispara a confirmação assíncrona.
'use client';

import { useAutenticacao } from '../../contexts/AuthContext';
import type { Grupo, Membro } from '../../data/modelo';
import { decidirSaida, type DecisaoSaida } from '../../rules/donoGrupo';
import { sairDoGrupo } from '../../services/gruposDono';
import { JanelaConfirmacaoGrupo } from './JanelaConfirmacaoGrupo';

// Recebe grupo, membros, nomeSucessor e meusPontos por props em vez de buscar no DOM da tela,
// mantendo a modal determinística e fácil de reutilizar.
export interface JanelaSairDoGrupoProps {
  aberta: boolean;
  aoFechar: () => void;
  aoConcluir: (tipo: DecisaoSaida['tipo']) => void;
  grupo: Grupo;
  membros: Membro[];
  nomeSucessor?: string;
  meusPontos: number;
}

// Antecipa e confirma a saída do usuário do grupo:
// 1. Reutiliza a regra pura decidirSaida na renderização para descobrir se a saída será comum,
//    com transferência de dono ou com exclusão do grupo (ajustando título, botão e texto de alerta).
// 2. Ao confirmar, chama sairDoGrupo no serviço (que recalcula a mesma regra com dados atuais do banco).
// 3. Devolve resultado.tipo em aoConcluir para que a página pai saiba para onde redirecionar.
export function JanelaSairDoGrupo({
  aberta,
  aoFechar,
  aoConcluir,
  grupo,
  membros,
  nomeSucessor,
  meusPontos,
}: JanelaSairDoGrupoProps) {
  const { usuario } = useAutenticacao();
  const decisao = decidirSaida(grupo, membros, usuario?.id ?? '');

  async function confirmar(): Promise<void> {
    if (!usuario) {
      throw new Error('Você precisa estar conectado para sair do grupo.');
    }
    const resultado = await sairDoGrupo(grupo.id, usuario.id);
    aoConcluir(resultado.tipo);
  }

  let titulo = 'Sair do grupo?';
  let textoConfirmar = 'Sair do grupo';

  if (decisao.tipo === 'transferir') {
    titulo = 'Sair e transferir o grupo?';
    textoConfirmar = 'Sair e transferir grupo';
  } else if (decisao.tipo === 'excluir-grupo') {
    titulo = 'Sair e excluir o grupo?';
    textoConfirmar = 'Sair e excluir grupo';
  }

  return (
    <JanelaConfirmacaoGrupo
      aberta={aberta}
      aoFechar={aoFechar}
      titulo={titulo}
      textoConfirmar={textoConfirmar}
      aoConfirmar={confirmar}
    >
      {decisao.tipo === 'sair' && (
        <>
          <p>
            Você perde os <strong className="font-semibold text-ink">{meusPontos} pontos</strong>{' '}
            que acumulou em {grupo.nome}.
          </p>
          <p>Se o grupo ainda aceitar membros, você pode voltar pelo link de convite.</p>
        </>
      )}

      {decisao.tipo === 'transferir' && (
        <>
          <p>
            <strong className="font-semibold text-ink">{nomeSucessor ?? 'Outro membro'}</strong>{' '}
            passa a ser a pessoa dona do grupo.
          </p>
          <p>Você perde seus pontos e pode voltar pelo link de convite.</p>
        </>
      )}

      {decisao.tipo === 'excluir-grupo' && (
        <>
          <p>Você é a única pessoa do grupo. Sair exclui o grupo.</p>
          <p>
            Essa ação é <strong className="font-semibold text-ink">permanente</strong> e apaga{' '}
            {grupo.nome}.
          </p>
        </>
      )}
    </JanelaConfirmacaoGrupo>
  );
}
