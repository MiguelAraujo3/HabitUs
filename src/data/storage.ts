import { setItemSeguro } from '../utils/armazenamento';

export function lerLista<T = unknown>(chave: string): T[] {
  const dados = localStorage.getItem(chave);
  if (dados === null) return [];
  try {
    return JSON.parse(dados) as T[];
  } catch (erro) {
    return [];
  }
}

export function salvarLista<T>(chave: string, lista: T[]): void {
  localStorage.setItem(chave, JSON.stringify(lista));
}

// salvarLista com cota protegida (US20): retorna false em QuotaExceededError, sem quebrar.
export function salvarListaSegura<T>(chave: string, lista: T[]): boolean {
  return setItemSeguro(chave, JSON.stringify(lista));
}
