'use client';

import { useAutenticacao } from '../../contexts/AuthContext';
import { excluirGrupo } from '../../services/gruposDono';
import { JanelaConfirmacaoGrupo } from './JanelaConfirmacaoGrupo';

export interface JanelaExcluirGrupoProps {
  aberta: boolean;
  aoFechar: () => void;
  aoConcluir: () => void;
  grupo: { id: string; nome: string };
  quantidadeMembros: number;
}

export function JanelaExcluirGrupo({
  aberta,
  aoFechar,
  aoConcluir,
  grupo,
  quantidadeMembros,
}: JanelaExcluirGrupoProps) {
  const { usuario } = useAutenticacao();

  async function confirmar(): Promise<void> {
    if (!usuario) {
      throw new Error('Você precisa estar conectado para excluir o grupo.');
    }
    await excluirGrupo(grupo.id, usuario.id);
    aoConcluir();
  }

  return (
    <JanelaConfirmacaoGrupo
      aberta={aberta}
      aoFechar={aoFechar}
      titulo="Excluir este grupo?"
      textoConfirmar="Excluir grupo"
      aoConfirmar={confirmar}
    >
      <p>
        Essa ação é <strong className="font-semibold text-ink">permanente</strong>.{' '}
        {quantidadeMembros} membros perdem o acesso a {grupo.nome}.
      </p>
    </JanelaConfirmacaoGrupo>
  );
}
