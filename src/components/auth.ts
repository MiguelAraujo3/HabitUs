import { obterUsuarioAtual } from '../data/index';
import { appPath } from '../utils/appPath';

export async function exigirLogin(): Promise<boolean> {
  const usuario = await obterUsuarioAtual();

  if (usuario) {
    return true;
  }

  localStorage.setItem('destinoLogin', window.location.href);
  window.location.href = appPath('/login/');

  return false;
}