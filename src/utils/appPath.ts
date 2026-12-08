export const APP_BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH ?? '').replace(/\/+$/, '');

export function appPath(path: string): string {
  const caminho = path.startsWith('/') ? path : `/${path}`;
  return `${APP_BASE_PATH}${caminho}`;
}
