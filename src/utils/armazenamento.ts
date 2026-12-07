// localStorage seguro: não quebra em cota estourada (QuotaExceededError).
// US20 / Task #77-78. (Conclusões da US20 vão para Supabase; isto é utilitário + espelho/local.)

export class ErroCotaArmazenamento extends Error {
  constructor(message = 'Armazenamento local cheio.') {
    super(message);
    this.name = 'QuotaExceededError';
  }
}

// Navegadores variam: DOMException name 'QuotaExceededError', code 22/1014, mensagens.
export function isQuotaExceededError(erro: unknown): boolean {
  if (!erro || typeof erro !== 'object') return false;
  const e = erro as { name?: unknown; code?: unknown; message?: unknown };
  if (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED') return true;
  if (e.code === 22 || e.code === 1014) return true;
  const msg = typeof e.message === 'string' ? e.message.toLowerCase() : '';
  return msg.includes('quota') || msg.includes('exceeded') || msg.includes('storage full');
}

// `localStorage.setItem` com tratamento. Retorna true se gravou; false se cota/erro (não lança por cota).
export function setItemSeguro(chave: string, valor: string): boolean {
  try {
    localStorage.setItem(chave, valor);
    return true;
  } catch (erro) {
    if (isQuotaExceededError(erro)) {
      return false; // quem chama mostra mensagem amigável; NÃO quebra o app
    }
    throw erro;
  }
}

// Versão que também não quebra em outros erros de storage (mensagem amigável no caller).
export function setItemSeguroSilencioso(chave: string, valor: string): boolean {
  try {
    localStorage.setItem(chave, valor);
    return true;
  } catch {
    return false;
  }
}
