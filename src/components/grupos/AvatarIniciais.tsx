// Arquivo: avatar circular com iniciais do nome e cor determinística por família.
// Task: Etapa 2 de 5 da conversão da tela do grupo para React.
// Rubrica: Componentes React.

import type { FamiliaCor } from '../categoriasVisual';
import { FAMILIAS, juntar } from '../ui';

const FAMILIAS_AVATAR: FamiliaCor[] = ['blue', 'coral', 'violet', 'cyan', 'lime'];

export interface AvatarIniciaisProps {
  nome: string;
  tamanho?: number;
  familia?: FamiliaCor;
}

// Equivalente React de criarAvatarIniciais (ui.ts): extrai primeira e última inicial e escolhe
// a família de cor de forma determinística pela soma dos códigos das letras (ou usa a prop familia).
export function AvatarIniciais({ nome, tamanho = 40, familia }: AvatarIniciaisProps) {
  const partes = nome.trim().split(/\s+/);
  const primeira = partes[0] ? partes[0][0] : '?';
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : '';
  const iniciais = (primeira + ultima).toUpperCase();

  const soma = [...nome].reduce((total, letra) => total + letra.charCodeAt(0), 0);
  const corFamilia = familia ?? FAMILIAS_AVATAR[soma % FAMILIAS_AVATAR.length];

  return (
    <span
      aria-hidden="true"
      className={juntar(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none',
        FAMILIAS[corFamilia],
      )}
      style={{
        width: `${tamanho}px`,
        height: `${tamanho}px`,
        fontSize: `${tamanho * 0.38}px`,
      }}
    >
      {iniciais}
    </span>
  );
}
