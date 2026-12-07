// Arquivo: caixa do link de convite do grupo com cópia para a área de transferência.
// Task: Etapa 1 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React e Gerência de estado.

'use client';

import { useEffect, useRef, useState } from 'react';
import { BASE_PATH } from '../../lib/basePath';
import { montarLinkConvite } from '../../rules/codigoConvite';
import { copiarTexto } from '../grupos';
import { classeBotao } from '../ui';
import { Icone } from './Icone';

export interface CaixaLinkConviteProps {
  codigo: string;
}

// Monta a URL completa de convite no cliente (via useEffect para não quebrar pré-render SSR),
// copia reutilizando copiarTexto de src/components/grupos.ts e sinaliza "Copiado" por 2 segundos.
export function CaixaLinkConvite({ codigo }: CaixaLinkConviteProps) {
  const [link, setLink] = useState('');
  const [copiado, setCopiado] = useState(false);
  const temporizadorRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setLink(montarLinkConvite(codigo, window.location.origin + BASE_PATH));
  }, [codigo]);

  useEffect(() => {
    return () => {
      if (temporizadorRef.current !== null) {
        clearTimeout(temporizadorRef.current);
      }
    };
  }, []);

  async function aoCopiar(): Promise<void> {
    if (!link) return;
    const ok = await copiarTexto(link);
    if (!ok) return;

    setCopiado(true);
    if (temporizadorRef.current !== null) {
      clearTimeout(temporizadorRef.current);
    }
    temporizadorRef.current = setTimeout(() => {
      setCopiado(false);
      temporizadorRef.current = null;
    }, 2000);
  }

  return (
    <div className="mt-4 flex items-center gap-2 rounded-[12px] bg-surface p-2 pl-3.5">
      <span className="min-w-0 flex-1 truncate text-[14px] text-ink-2">
        {link.replace(/^https?:\/\//, '')}
      </span>
      <button
        type="button"
        disabled={!link}
        onClick={() => void aoCopiar()}
        className={classeBotao('secondary', 'p')}
      >
        <Icone nome={copiado ? 'Check' : 'Copy'} tamanho={15} />
        <span>{copiado ? 'Copiado' : 'Copiar'}</span>
      </button>
    </div>
  );
}
