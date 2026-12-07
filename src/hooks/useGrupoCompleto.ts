// Arquivo: hook React para carregar um grupo completo, suas postagens e verificar encerramento automático.
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Gerência de estado, Hooks customizados e Supabase.

'use client';

import { useCallback, useEffect, useState } from 'react';
import type { DadosPostagemGrupo } from '../components/grupos';
import { useAutenticacao } from '../contexts/AuthContext';
import {
  carregarConclusoesDoGrupo,
  carregarGrupoCompleto,
  type GrupoCompleto,
} from '../data/consultasGrupos';
import { grupoEncerrado } from '../rules/encerramento';
import { verificarEncerramento } from '../services/encerramentoGrupo';
import type { StatusPeriodo } from '../utils/periodo';

// União discriminada que representa todos os estados possíveis do carregamento da tela do grupo.
export type EstadoGrupoCompleto =
  | { tipo: 'carregando' }
  | { tipo: 'sem-id' }
  | { tipo: 'nao-encontrado' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'pronto'; dados: GrupoCompleto; postagens: DadosPostagemGrupo[] };

export interface RetornoGrupoCompleto {
  estado: EstadoGrupoCompleto;
  recarregar: () => void;
}

// Busca o grupo completo + feed de conclusões apenas após a sessão estar resolvida no AuthContext:
// 1. Se o id estiver ausente ou vazio, entra direto em 'sem-id'.
// 2. Aguarda carregando === false e usuario != null para evitar souDono/voce/feitoHoje falsos.
// 3. Se dataFim já passou e grupo.encerrado ainda for false, dispara verificarEncerramento e recarrega uma vez.
// 4. Usa flag "cancelado" no cleanup e contador "tentativa" para suportar recarregamento seguro.
export function useGrupoCompleto(id: string | null): RetornoGrupoCompleto {
  const { usuario, carregando: carregandoAuth } = useAutenticacao();
  const [estado, setEstado] = useState<EstadoGrupoCompleto>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);

  const recarregar = useCallback(() => {
    setTentativa((atual) => atual + 1);
  }, []);

  useEffect(() => {
    const idLimpo = id?.trim() ?? '';
    if (!idLimpo) {
      setEstado({ tipo: 'sem-id' });
      return;
    }

    if (carregandoAuth || !usuario) return;

    let cancelado = false;
    // Mantém os dados já carregados do mesmo grupo visíveis durante recarregar(), sem piscar a tela.
    setEstado((atual) =>
      atual.tipo === 'pronto' && atual.dados.grupo.id === idLimpo
        ? atual
        : { tipo: 'carregando' },
    );

    const usuarioAtual = usuario;

    async function buscar(): Promise<void> {
      try {
        let completo = await carregarGrupoCompleto(idLimpo, usuarioAtual.id);
        if (cancelado) return;

        if (!completo) {
          setEstado({ tipo: 'nao-encontrado' });
          return;
        }

        // Se o prazo final já passou mas o grupo ainda não está marcado como encerrado no banco,
        // congela o ranking final (idempotente) e recarrega os dados uma única vez.
        if (!completo.grupo.encerrado && grupoEncerrado(completo.grupo)) {
          await verificarEncerramento(completo.grupo);
          if (cancelado) return;

          const recarregado = await carregarGrupoCompleto(idLimpo, usuarioAtual.id);
          if (cancelado) return;
          if (recarregado) {
            completo = recarregado;
          }
        }

        const statusAtual: StatusPeriodo = grupoEncerrado(completo.grupo)
          ? 'encerrado'
          : completo.status;

        const postagens = await carregarConclusoesDoGrupo(
          {
            id: completo.grupo.id,
            nome: completo.grupo.nome,
            atividades: completo.atividades,
          },
          statusAtual,
          usuarioAtual.id,
          {
            id: usuarioAtual.id,
            name: usuarioAtual.name,
            username: usuarioAtual.username,
          },
        );
        if (cancelado) return;

        setEstado({ tipo: 'pronto', dados: completo, postagens });
      } catch (erro: unknown) {
        if (cancelado) return;
        const mensagem =
          erro instanceof Error && erro.message.trim().length > 0
            ? erro.message
            : 'Tente novamente em instantes ou volte para a lista de grupos.';
        setEstado({ tipo: 'erro', mensagem });
      }
    }

    void buscar();

    return () => {
      cancelado = true;
    };
  }, [id, carregandoAuth, usuario, tentativa]);

  return { estado, recarregar };
}
