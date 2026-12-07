'use client';

import { useEffect, useState } from 'react';
import { obterUsuarioAtual, type PerfilPublico } from '../services/index';
import supabase from '../lib/supabase';

export function useUsuarioAtual() {
  const [usuario, setUsuario] = useState<PerfilPublico | null>(null);
  const [carregando, setCarregando] = useState(true);

  async function recarregar(): Promise<void> {
    setCarregando(true);

    try {
      const atual = await obterUsuarioAtual();
      setUsuario(atual);
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    let ativo = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_evento, sessao) => {

      // Se não existir sessão, não existe usuário autenticado.
      if (!sessao) {
        if (ativo) {
          setUsuario(null);
          setCarregando(false);
        }
        return;
      }

      // Busca os dados do perfil quando existe uma sessão.
      // O queueMicrotask evita executar operações assíncronas
      // diretamente dentro do callback de autenticação.
      queueMicrotask(async () => {
        if (!ativo) return;

        try {
          const atual = await obterUsuarioAtual();

          if (ativo) {
            setUsuario(atual);
          }
        } catch (erro) {
          console.error('Erro ao atualizar usuário:', erro);

          if (ativo) {
            setUsuario(null);
          }
        } finally {
          if (ativo) {
            setCarregando(false);
          }
        }
      });
    });

    // Encerra a inscrição quando o componente é desmontado.
    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  return { usuario, carregando, recarregar };
}