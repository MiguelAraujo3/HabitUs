// Ícone SVG do catálogo ICONES (utils/dom.ts). O conteúdo vem dessa constante, nunca de dados do usuário.
import { ICONES } from '../../utils/dom';

export function IconeSvg({ nome, className }: { nome: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={nome === 'check' ? 2.8 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      dangerouslySetInnerHTML={{ __html: ICONES[nome] ?? ICONES.outros }}
    />
  );
}
