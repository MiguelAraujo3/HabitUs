'use client';

import { useAutenticacao } from '../../contexts/AuthContext';
import { removerMembro } from '../../services/gruposDono';
import { JanelaConfirmacaoGrupo } from './JanelaConfirmacaoGrupo';

export interface JanelaRemoverMembroProps {
  aberta: boolean;
  aoFechar: () => void;
  aoConcluir: () => void;
  idGrupo: string;
  membro: { id: string; nome: string };
}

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
