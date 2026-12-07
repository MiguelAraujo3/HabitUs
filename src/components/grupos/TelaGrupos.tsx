// Arquivo: tela principal de Grupos que verifica sessão, carrega os grupos do usuário e junta lista + convite.
// Task: C-3 (conversão da lista de grupos para React com campo de código de convite).
// Rubrica: Componentes React, Gerência de estado e Supabase.

// Client Component pois usa useAutenticacao, useState, useEffect, localStorage e window.location.
'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAutenticacao } from '../../contexts/AuthContext';
import { listarMeusGrupos, type MeuGrupo } from '../../data/consultasGrupos';
import { comBasePath } from '../../lib/basePath';
import { classeBotao } from '../ui';
import { FormularioCodigoConvite } from './FormularioCodigoConvite';
import { Icone } from './Icone';
import { ListaGrupos } from './ListaGrupos';

// União discriminada para representar carregamento, erro de rede ou lista pronta sem estados ambíguos.
type EstadoListaGrupos =
  | { tipo: 'carregando' }
  | { tipo: 'erro'; mensagem: string }
  | { tipo: 'pronto'; grupos: MeuGrupo[] };

// Coordena o carregamento dos grupos do usuário logado:
// 1. Espera o AuthContext terminar de carregar; se não houver sessão, grava 'destinoLogin' e envia ao login.
// 2. Chama listarMeusGrupos(usuario.id) dentro de useEffect com limpeza (cancelado = true) ao desmontar.
// 3. Permite repetir a consulta incrementando o estado "tentativa" no clique em "Tentar de novo".
// 4. Mantém FormularioCodigoConvite sempre abaixo da lista para entrada rápida em novos grupos.
export function TelaGrupos() {
  const pathname = usePathname();
  const { usuario, carregando: carregandoAuth } = useAutenticacao();
  const [estado, setEstado] = useState<EstadoListaGrupos>({ tipo: 'carregando' });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    if (carregandoAuth) return;

    if (!usuario) {
      localStorage.setItem('destinoLogin', pathname + window.location.search);
      window.location.href = comBasePath('/index.html');
      return;
    }

    let cancelado = false;
    setEstado({ tipo: 'carregando' });

    listarMeusGrupos(usuario.id)
      .then((grupos) => {
        if (cancelado) return;
        setEstado({ tipo: 'pronto', grupos });
      })
      .catch((erro: unknown) => {
        if (cancelado) return;
        const mensagem =
          erro instanceof Error && erro.message.trim().length > 0
            ? erro.message
            : 'Não foi possível carregar seus grupos.';
        setEstado({ tipo: 'erro', mensagem });
      });

    return () => {
      cancelado = true;
    };
  }, [carregandoAuth, usuario, tentativa, pathname]);

  return (
    <>
      <div className="flex items-end justify-between gap-3 pt-6 pb-4 md:pt-8">
        <div className="min-w-0">
          <h1 className="text-[34px] leading-[41px] font-bold tracking-[-0.02em]">Grupos</h1>
        </div>
        <a href="criar-grupo.html" className={classeBotao('primary', 'm')}>
          <Icone nome="Plus" tamanho={18} />
          <span>Criar grupo</span>
        </a>
      </div>

      {estado.tipo === 'carregando' && (
        <div className="flex items-center justify-center gap-2 rounded-[18px] bg-surface px-6 py-12 text-[15px] text-ink-2">
          <Icone nome="Loader2" tamanho={20} classe="animate-spin" />
          <span>Carregando grupos...</span>
        </div>
      )}

      {estado.tipo === 'erro' && (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-[18px] bg-danger-tint px-4 py-4 text-[14px] font-medium text-danger"
        >
          <div className="flex items-start gap-2.5">
            <Icone nome="AlertCircle" tamanho={18} classe="mt-px shrink-0" />
            <div>
              <p>Não foi possível carregar seus grupos.</p>
              <p className="mt-0.5 text-[13px] font-normal opacity-90">{estado.mensagem}</p>
            </div>
          </div>
          {/* Clique incrementa "tentativa" e dispara nova busca no useEffect */}
          <button
            type="button"
            className={classeBotao('secondary', 'm')}
            onClick={() => setTentativa((atual) => atual + 1)}
          >
            Tentar de novo
          </button>
        </div>
      )}

      {estado.tipo === 'pronto' && <ListaGrupos grupos={estado.grupos} />}

      <FormularioCodigoConvite />
    </>
  );
}
