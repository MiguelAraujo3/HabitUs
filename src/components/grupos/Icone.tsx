// Arquivo: componente adaptador que exibe nos componentes React os ícones SVG de src/components/icones.ts.
// Task: C-1 (base de componentes React para telas de grupos).
// Rubrica: Componentes React e Arquitetura Next.js/TS.

// Requer 'use client' por utilizar useRef e useEffect para manipular o DOM no navegador.
'use client';

import { useEffect, useRef } from 'react';
import { icone, type OpcoesIcone } from '../icones';

export interface IconeProps extends OpcoesIcone {
  nome: string;
}

// Renderiza um <span> vazio no pré-render e só chama icone() dentro do useEffect:
// 1. icone() usa document.createElementNS, que não existe quando o Next.js pré-renderiza no servidor.
// 2. Após montar no navegador, useEffect gera o elemento <svg> e faz replaceChildren no span do useRef,
//    atualizando o ícone sempre que nome, tamanho, classe, espessura ou preencher mudarem.
export function Icone({ nome, tamanho, classe, espessura, preencher }: IconeProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const svg = icone(nome, { tamanho, classe, espessura, preencher });
    container.replaceChildren(svg);
  }, [nome, tamanho, classe, espessura, preencher]);

  return <span ref={ref} className="inline-flex items-center" />;
}
