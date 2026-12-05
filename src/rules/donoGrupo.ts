import type { Grupo, Membro } from '../data/modelo';

export type DecisaoSaida =
  | { tipo: 'sair' }
  | { tipo: 'transferir'; idNovoDono: string }
  | { tipo: 'excluir-grupo' };

function compararTexto(a: string, b: string): number {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

export function podeGerenciar(grupo: Grupo, idUsuario: string): boolean {
  return idUsuario === grupo.idDono && !grupo.encerrado;
}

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
