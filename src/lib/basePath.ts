// Prefixo de caminho usado quando o site é publicado em subdiretório (ex.: /HabitUs no GitHub Pages).
// Em desenvolvimento local (sem NEXT_PUBLIC_BASE_PATH), permanece vazio ('').
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

// Prefixa um caminho da aplicação com o basePath, normalizando a barra inicial.
// O segundo parâmetro permite testar diferentes prefixos em função pura, sem depender de env.
export function comBasePath(caminho: string, base: string = BASE_PATH): string {
  const baseLimpa = base.replace(/\/+$/, '');
  const normalizado = caminho.startsWith('/') ? caminho : `/${caminho}`;
  return `${baseLimpa}${normalizado}`;
}
