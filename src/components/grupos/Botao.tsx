// Botão React base (N-02). Reusa classeBotao/juntar de components/ui (mesmas classes Tailwind)
// e preserva props nativas. Não duplica lógica. type="button" padrão (não envia formulário por acidente).
'use client';

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { classeBotao, juntar, type TamanhoBotao, type VarianteBotao } from '../ui';

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: VarianteBotao | string; // padrão dos componentes existentes aceitam string
  tamanho?: TamanhoBotao | string;
  extra?: string; // classes extras
  icone?: ReactNode; // opcional (ex.: <Icone .../>); entra antes do texto
}

export function Botao({
  variante = 'primary',
  tamanho = 'padrao',
  extra = '',
  icone,
  children,
  className,
  type = 'button',
  ...resto
}: BotaoProps) {
  return (
    <button
      type={type}
      className={juntar(classeBotao(variante, tamanho, extra), className)}
      {...resto}
    >
      {icone}
      {children}
    </button>
  );
}
