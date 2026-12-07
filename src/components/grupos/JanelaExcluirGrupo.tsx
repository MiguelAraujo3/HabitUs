// Arquivo: modal de confirmação para exclusão permanente do grupo pelo dono.
// Task: S1-51 (excluir grupo com confirmação explícita).
// Rubrica: Componentes React e Gerência de estado.

// Client Component pois consome useAutenticacao e aciona o fluxo assíncrono de confirmação.
'use client';

import { useAutenticacao } from '../../contexts/AuthContext';
import { excluirGrupo } from '../../services/gruposDono';
import { JanelaConfirmacaoGrupo } from './JanelaConfirmacaoGrupo';

// Recebe os dados necessários (grupo e quantidadeMembros) e os callbacks por props em vez de
// inspecionar a página diretamente, desacoplando a confirmação da tela onde ela é aberta.
export interface JanelaExcluirGrupoProps {
  aberta: boolean;
  aoFechar: () => void;
  aoConcluir: () => void;
  grupo: { id: string; nome: string };
  quantidadeMembros: number;
}

// Especializa JanelaConfirmacaoGrupo para o caso de exclusão do grupo:
// 1. No clique em "Excluir grupo", confirmar() valida a presença de usuario no AuthContext.
// 2. Chama o serviço excluirGrupo (erros lançados são capturados e exibidos por JanelaConfirmacaoGrupo).
// 3. Notifica aoConcluir() para que o chamador redirecione ou atualize a tela.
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
