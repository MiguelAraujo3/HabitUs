// Arquivo: modal de confirmação para o dono remover e bloquear permanentemente um membro do grupo.
// Task: S1-48 (remover membro do grupo com bloqueio permanente e perda dos pontos).
// Rubrica: Componentes React e Gerência de estado.

// Client Component pois lê o usuário autenticado via useAutenticacao e aciona confirmação por clique.
'use client';

import { useAutenticacao } from '../../contexts/AuthContext';
import { removerMembro } from '../../services/gruposDono';
import { JanelaConfirmacaoGrupo } from './JanelaConfirmacaoGrupo';

// Recebe idGrupo, dados do membro alvo e callbacks via props (sem ler dados da tela diretamente).
export interface JanelaRemoverMembroProps {
  aberta: boolean;
  aoFechar: () => void;
  aoConcluir: () => void;
  idGrupo: string;
  membro: { id: string; nome: string };
}

// Especializa JanelaConfirmacaoGrupo para expulsão e bloqueio de membro:
// 1. Extrai o primeiro nome do membro para compor o título curto da janela.
// 2. Ao clicar em "Remover e bloquear", confirmar() verifica a sessão e chama o serviço removerMembro
//    (que marca bloqueado: true antes de apagar as conclusões do usuário no grupo).
// 3. Chama aoConcluir() para atualizar o ranking e a lista de membros na tela pai.
export function JanelaRemoverMembro({
  aberta,
  aoFechar,
  aoConcluir,
  idGrupo,
  membro,
}: JanelaRemoverMembroProps) {
  const { usuario } = useAutenticacao();
  const primeiroNome = membro.nome.trim().split(/\s+/)[0] || membro.nome;

  async function confirmar(): Promise<void> {
    if (!usuario) {
      throw new Error('Você precisa estar conectado para remover membros.');
    }
    await removerMembro(idGrupo, membro.id, usuario.id);
    aoConcluir();
  }

  return (
    <JanelaConfirmacaoGrupo
      aberta={aberta}
      aoFechar={aoFechar}
      titulo={`Remover ${primeiroNome}?`}
      textoConfirmar="Remover e bloquear"
      aoConfirmar={confirmar}
    >
      <p>
        <strong className="font-semibold text-ink">{membro.nome}</strong> perde todos os pontos
        neste grupo.
      </p>
      <p>
        A pessoa fica{' '}
        <strong className="font-semibold text-ink">bloqueada permanentemente</strong> e não poderá
        voltar nem por convite.
      </p>
    </JanelaConfirmacaoGrupo>
  );
}
