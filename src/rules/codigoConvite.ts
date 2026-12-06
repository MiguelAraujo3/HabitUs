const ALFABETO_CONVITE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TAMANHO_CODIGO = 8;

export const REGEX_CODIGO = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;

export function gerarCodigoConvite(): string {
  const bytes = new Uint8Array(TAMANHO_CODIGO);
  crypto.getRandomValues(bytes);

  let codigo = '';
  for (let i = 0; i < TAMANHO_CODIGO; i++) {
    codigo += ALFABETO_CONVITE[bytes[i] % ALFABETO_CONVITE.length];
  }
  return codigo;
}

export function extrairCodigo(entrada: string): string | null {
  const limpo = entrada.trim();
  if (!limpo) return null;

  let candidato: string | null = limpo;
  if (limpo.includes('?')) {
    try {
      const url = new URL(limpo, 'https://habitus.local');
      candidato = url.searchParams.get('codigo');
    } catch {
      return null;
    }
  }

  if (!candidato) return null;
  const normalizado = candidato.trim().toUpperCase();
  return REGEX_CODIGO.test(normalizado) ? normalizado : null;
}

export function montarLinkConvite(codigo: string, baseUrl: string): string {
  const base = `${baseUrl.replace(/\/+$/, '')}/`;
  return `${base}convite.html?codigo=${encodeURIComponent(codigo)}`;
}
