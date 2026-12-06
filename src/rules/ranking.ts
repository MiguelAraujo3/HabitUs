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

// ---------------------------------------------------------------------------
// US21 / Task #81 — Ranking. Funções puras pequenas; nenhuma toca DOM/storage.
//
// Conflito repo vs pedido (honesto): `conclusoes_grupo` NÃO tem `pontos`;
// pontos vêm de `atividades.pontos`. `membros` NÃO tem `nome`;
// nome pode vir resolvido (`nome`) ou via getUserById -> PessoaGrupo.
// `idGrupo` filtra só conclusões do grupo atual (?id=).

export interface MembroRanking {
  membroId: string;
  nome: string;
  pontos?: number;
  usuario?: string; // @ para exibição/link (opcional; repo resolve via getUserById)
  voce?: boolean; // destaque da linha do usuário atual
  idGrupo?: string;
}

// Conclusão mínima aceita por somarPontosPorMembro (repo `conclusoes_grupo` + extensões).
export interface ConclusaoRanking {
  idUsuario: string;
  idAtividade?: string | null;
  idGrupo?: string | null;
  pontos?: number; // se vier; senão usa atividades[].pontos
}

export interface AtividadeRanking {
  id: string;
  pontos: number;
  idGrupo?: string | null;
}

// somarPontosPorMembro(membros, conclusoes, atividades?, idGrupo?) -> [{membroId,nome,pontos}]
// Usa `reduce`. Membros sem conclusão -> 0. Filtra conclusões do grupo atual (`idGrupo`).
// Pontos = soma `atividade.pontos` (ou `conclusao.pontos` se informado). Não muta entrada.
export function somarPontosPorMembro(
  membros: MembroRanking[],
  conclusoes: ConclusaoRanking[],
  atividades: AtividadeRanking[] = [],
  idGrupo?: string | null
): Array<{ membroId: string; nome: string; pontos: number; usuario?: string; voce?: boolean }> {
  const pontosPorAtividade = new Map<string, number>(atividades.map((a) => [a.id, a.pontos]));

  const conclusoesFiltradas = conclusoes.filter((c) => {
    if (idGrupo != null && c.idGrupo != null) return c.idGrupo === idGrupo;
    return true; // sem idGrupo na conclusão: não descartar (chamador pode pré-filtrar)
  });

  const porMembro = conclusoesFiltradas.reduce<Map<string, number>>((acc, c) => {
    const pontos = c.pontos ?? (c.idAtividade ? pontosPorAtividade.get(c.idAtividade) ?? 0 : 0);
    acc.set(c.idUsuario, (acc.get(c.idUsuario) ?? 0) + pontos);
    return acc;
  }, new Map<string, number>());

  // Usa a lista ORIGINAL `membros` (não reconstruir com pontos:0).
  // pontos = pontos iniciais do membro (se houver) + soma das conclusões. Membro sem conclusão -> inicial ou 0.
  return membros.map((m) => ({
    membroId: m.membroId,
    nome: m.nome,
    pontos: (m.pontos ?? 0) + (porMembro.get(m.membroId) ?? 0),
    usuario: m.usuario,
    voce: m.voce,
  }));
}

// ordenarRanking(lista) -> pontos desc. DESEMPATE DE EXIBIÇÃO por nome (alfabético pt-BR).
// NÃO altera posição; `atribuirPosicoes` decide empate. Não muta.
export function ordenarRanking<T extends { pontos: number; nome: string }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => b.pontos - a.pontos || a.nome.localeCompare(b.nome, 'pt-BR'));
}

// atribuirPosicoes(listaOrdenada) -> empate DENSO: mesmos pontos mesma posição; próximo sem pular (10,10,8 -> 1,1,2).
// Não muta.
export function atribuirPosicoes<T extends { pontos: number }>(listaOrdenada: T[]): Array<T & { posicao: number }> {
  let posicao = 0;
  let anterior: number | null = null;
  return listaOrdenada.map((item) => {
    if (item.pontos !== anterior) {
      posicao += 1;
      anterior = item.pontos;
    }
    return { ...item, posicao };
  });
}

// Atalho: somar + ordenar + atribuir.
export function calcularRanking(
  membros: MembroRanking[],
  conclusoes: ConclusaoRanking[],
  atividades: AtividadeRanking[] = [],
  idGrupo?: string | null
): Array<{ membroId: string; nome: string; pontos: number; usuario?: string; voce?: boolean; posicao: number }> {
  return atribuirPosicoes(ordenarRanking(somarPontosPorMembro(membros, conclusoes, atividades, idGrupo)));
}
