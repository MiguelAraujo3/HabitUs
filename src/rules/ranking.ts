// Regra pura de ranking (função funcional: não lê dados, não altera nada).
// Extraída de src/components/grupos.ts para ser reutilizada pela camada de dados
// (src/data/consultasGrupos.ts) sem criar ciclo entre data e components.

export interface PessoaComPontos {
  pontos: number;
}

export type PessoaComPosicao<T extends PessoaComPontos> = T & {
  posicao: number;
};

// Ranking com empate na mesma posição, sem pular (1º, 1º, 2º).
// A posição só muda quando os pontos mudam. Não muta a lista recebida.
export function calcularPosicoes<T extends PessoaComPontos>(pessoas: T[]): Array<PessoaComPosicao<T>> {
  const ordenadas = [...pessoas].sort((a, b) => b.pontos - a.pontos);
  let posicao = 0;
  let anterior: number | null = null;
  return ordenadas.map((pessoa) => {
    if (pessoa.pontos !== anterior) {
      posicao += 1;
      anterior = pessoa.pontos;
    }
    return { ...pessoa, posicao };
  });
}
