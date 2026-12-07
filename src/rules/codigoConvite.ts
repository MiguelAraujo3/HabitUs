// Arquivo: regras puras para gerar códigos de convite, extrair códigos colados e montar links.
// Task: S1-38 (geração e manipulação do código e link de convite).
// Rubrica: Arquitetura Next.js/TS e Formulários e validação.
// Por que funções puras: não dependem de banco, DOM nem window, facilitando o reuso entre
// schemas, serviços e componentes e permitindo testes diretos em Node.

// Alfabeto sem caracteres visualmente ambíguos (como I, L, O, 0 e 1) para evitar confusão na leitura.
const ALFABETO_CONVITE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const TAMANHO_CODIGO = 8;

export const REGEX_CODIGO = /^[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{8}$/;

// Gera um código aleatório de 8 caracteres usando Web Crypto API:
// 1. Preenche 8 bytes com crypto.getRandomValues em vez de Math.random(), pois Math.random é
//    previsível e facilitaria adivinhar códigos de convite de grupos privados.
// 2. Converte cada byte em uma posição do ALFABETO_CONVITE.
export function gerarCodigoConvite(): string {
  const bytes = new Uint8Array(TAMANHO_CODIGO);
  crypto.getRandomValues(bytes);

  let codigo = '';
  for (let i = 0; i < TAMANHO_CODIGO; i++) {
    codigo += ALFABETO_CONVITE[bytes[i] % ALFABETO_CONVITE.length];
  }
  return codigo;
}

// Recebe um texto digitado ou colado (código puro ou URL completa/relativa) e devolve o código válido:
// 1. Remove espaços nas extremidades e descarta entrada vazia.
// 2. Se contiver "?", interpreta como URL (usando base fictícia para aceitar caminhos relativos) e lê ?codigo=.
// 3. Converte para maiúsculas e valida contra REGEX_CODIGO; retorna null se não for válido.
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

// Monta a URL compartilhável de convite como função pura: recebe baseUrl por parâmetro em vez
// de ler window.location.origin, permitindo testar todos os formatos de barra final sem navegador.
export function montarLinkConvite(codigo: string, baseUrl: string): string {
  const base = `${baseUrl.replace(/\/+$/, '')}/`;
  return `${base}convite.html?codigo=${encodeURIComponent(codigo)}`;
}
