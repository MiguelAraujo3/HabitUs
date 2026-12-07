// Arquivo: regras puras de permissão do dono (gerenciar e remover membro) e de decisão ao sair do grupo.
// Task: S1-47/48/50/51 (gerenciamento do dono, remoção de membro, saída/sucessão e exclusão).
// Rubrica: Arquitetura Next.js/TS.
// Por que regras puras: permitem testar todos os cenários de borda em memória (Node assert) e
// reaproveitar exatamente a mesma decisão na UI (JanelaSairDoGrupo) e no serviço (gruposDono).

import type { Grupo, Membro } from '../data/modelo';

export type DecisaoSaida =
  | { tipo: 'sair' }
  | { tipo: 'transferir'; idNovoDono: string }
  | { tipo: 'excluir-grupo' };

// Comparação ASCII simples (sem localeCompare) para ordenação determinística de datas ISO e IDs
// em qualquer sistema operacional ou idioma do navegador.
function compararTexto(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

// Só permite abrir/salvar edições se o usuário for o dono atual e o grupo ainda estiver ativo.
export function podeGerenciar(grupo: Grupo, idUsuario: string): boolean {
  return idUsuario === grupo.idDono && !grupo.encerrado;
}

// Verifica se a remoção e bloqueio de um participante é permitida:
// 1. Grupo encerrado não aceita alterações na lista de membros.
// 2. Apenas o dono do grupo tem autoridade para remover alguém.
// 3. O dono não pode remover a si mesmo (para sair, deve usar o fluxo de saída/transferência).
// 4. Membro já bloqueado não pode ser removido novamente.
export function podeRemoverMembro(
  grupo: Grupo,
  idUsuario: string,
  membroAlvo: Membro,
): boolean {
  if (grupo.encerrado) return false;
  if (idUsuario !== grupo.idDono) return false;
  if (membroAlvo.idUsuario === idUsuario || membroAlvo.idUsuario === grupo.idDono) {
    return false;
  }
  if (membroAlvo.bloqueado) return false;
  return true;
}

// Decide o efeito da saída de um integrante sobre o grupo:
// 1. Se quem está saindo não é o dono, faz apenas a saída individual ('sair').
// 2. Se é o dono, usa .filter() para separar os membros ativos (não bloqueados) diferentes dele.
// 3. Se não restar nenhum outro membro ativo, o grupo não deve ficar vazio e será apagado ('excluir-grupo').
// 4. Se houver candidatos, usa .reduce() para encontrar o membro mais antigo (menor dataEntrada,
//    desempatando pelo menor id) e transferir a liderança ('transferir') para ele.
export function decidirSaida(
  grupo: Grupo,
  membros: Membro[],
  idUsuario: string,
): DecisaoSaida {
  if (idUsuario !== grupo.idDono) {
    return { tipo: 'sair' };
  }

  const candidatos = membros.filter(
    (membro) => !membro.bloqueado && membro.idUsuario !== idUsuario,
  );

  if (candidatos.length === 0) {
    return { tipo: 'excluir-grupo' };
  }

  const sucessor = candidatos.reduce((maisAntigo, atual) => {
    const compData = compararTexto(atual.dataEntrada, maisAntigo.dataEntrada);
    if (compData < 0) return atual;
    if (compData === 0 && compararTexto(atual.id, maisAntigo.id) < 0) return atual;
    return maisAntigo;
  });

  return { tipo: 'transferir', idNovoDono: sucessor.idUsuario };
}
