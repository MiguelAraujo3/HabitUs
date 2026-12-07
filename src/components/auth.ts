import { obterUsuarioAtual } from '../data/index';
import { BASE_PATH, comBasePath } from '../lib/basePath';

export async function exigirLogin(): Promise<boolean> {
  const usuario = await obterUsuarioAtual();

  if (usuario) {
    return true;
  }

  // Remove o basePath (se houver) para manter o destino compatível com router.replace no login.
  const caminhoAtual =
    BASE_PATH && window.location.pathname.startsWith(BASE_PATH)
      ? window.location.pathname.slice(BASE_PATH.length) || '/'
      : window.location.pathname;
  localStorage.setItem('destinoLogin', caminhoAtual + window.location.search);
  window.location.href = comBasePath('/index.html');

  return false;
}