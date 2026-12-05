import type { Atividade, ConclusaoGrupo, Grupo, Membro } from '../data/modelo';
import {
  decidirSaida,
  podeGerenciar,
  podeRemoverMembro,
  type DecisaoSaida,
} from '../rules/donoGrupo';
import { criarSchemaEdicao, type EdicaoGrupo } from '../schemas/edicaoGrupo';
import { hoje, paraChave } from '../utils/datas';

export interface RepositoriosGruposDono {
  grupos: {
    buscarPorId: (id: string) => Promise<Grupo | null>;
    atualizar: (id: string, dados: Partial<Omit<Grupo, 'id'>>) => Promise<Grupo | null>;
    excluir: (id: string) => Promise<void>;
  };
  atividades: {
    listarPorGrupo: (idGrupo: string) => Promise<Atividade[]>;
    atualizar: (id: string, dados: Partial<Omit<Atividade, 'id'>>) => Promise<Atividade | null>;
  };
  membros: {
    buscarPorId: (id: string) => Promise<Membro | null>;
    listarPorGrupo: (idGrupo: string) => Promise<Membro[]>;
    atualizar: (id: string, dados: Partial<Omit<Membro, 'id'>>) => Promise<Membro | null>;
    excluir: (id: string) => Promise<void>;
  };
  conclusoesGrupo: {
    listarPorGrupoEUsuario: (idGrupo: string, idUsuario: string) => Promise<ConclusaoGrupo[]>;
    excluir: (id: string) => Promise<void>;
  };
}

async function obterRepositoriosPadrao(): Promise<RepositoriosGruposDono> {
  const [repoGrupos, repoAtividades, repoMembros, repoConclusoesGrupo] = await Promise.all([
    import('../data/grupos'),
    import('../data/atividades'),
    import('../data/membros'),
    import('../data/conclusoesGrupo'),
  ]);

  return {
    grupos: {
      buscarPorId: repoGrupos.buscarPorId,
      atualizar: repoGrupos.atualizar,
      excluir: repoGrupos.excluir,
    },
    atividades: {
      listarPorGrupo: repoAtividades.listarPorGrupo,
      atualizar: repoAtividades.atualizar,
    },
    membros: {
      buscarPorId: repoMembros.buscarPorId,
      listarPorGrupo: repoMembros.listarPorGrupo,
      atualizar: repoMembros.atualizar,
      excluir: repoMembros.excluir,
    },
    conclusoesGrupo: {
      listarPorGrupoEUsuario: repoConclusoesGrupo.listarPorGrupoEUsuario,
      excluir: repoConclusoesGrupo.excluir,
    },
  };
}

function motivoRecusaGerenciamento(grupo: Grupo, idUsuario: string): string {
  if (grupo.encerrado) {
    return 'Não é possível editar um grupo que já foi encerrado.';
  }
  if (idUsuario !== grupo.idDono) {
    return 'Apenas o dono pode editar as configurações do grupo.';
  }
  return 'Você não tem permissão para gerenciar este grupo.';
}

function motivoRecusaRemocao(grupo: Grupo, idUsuario: string, membroAlvo: Membro): string {
  if (grupo.encerrado) {
    return 'Não é possível remover membros de um grupo encerrado.';
  }
  if (idUsuario !== grupo.idDono) {
    return 'Apenas o dono do grupo pode remover membros.';
  }
  if (membroAlvo.idUsuario === idUsuario || membroAlvo.idUsuario === grupo.idDono) {
    return 'O dono não pode remover a si mesmo do grupo.';
  }
  if (membroAlvo.bloqueado) {
    return 'Este membro já está bloqueado no grupo.';
  }
  return 'Não foi possível remover este membro.';
}

export async function editarGrupo(
  idGrupo: string,
  dados: EdicaoGrupo,
  idUsuario: string,
  repositorios?: RepositoriosGruposDono,
  hojeComoTexto: string = paraChave(hoje()),
): Promise<void> {
  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const grupo = await repos.grupos.buscarPorId(idGrupo);
  if (!grupo) {
    throw new Error('Grupo não encontrado.');
  }

  if (!podeGerenciar(grupo, idUsuario)) {
    throw new Error(motivoRecusaGerenciamento(grupo, idUsuario));
  }

  const validacao = criarSchemaEdicao(grupo.dataInicio, hojeComoTexto).safeParse(dados);
  if (!validacao.success) {
    throw new Error(validacao.error.issues[0]?.message ?? 'Dados inválidos para editar o grupo.');
  }

  const validado = validacao.data;
  const atividadesDoGrupo = await repos.atividades.listarPorGrupo(idGrupo);
  const idsAtividadesDoGrupo = new Set(atividadesDoGrupo.map((a) => a.id));

  await repos.grupos.atualizar(idGrupo, { dataFim: validado.dataFim });

  for (const atividade of validado.atividades) {
    if (!idsAtividadesDoGrupo.has(atividade.id)) {
      continue;
    }
    await repos.atividades.atualizar(atividade.id, {
      nome: atividade.nome,
      pontos: atividade.pontos,
    });
  }
}

export async function removerMembro(
  idGrupo: string,
  idMembro: string,
  idUsuario: string,
  repositorios?: RepositoriosGruposDono,
): Promise<void> {
  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const grupo = await repos.grupos.buscarPorId(idGrupo);
  if (!grupo) {
    throw new Error('Grupo não encontrado.');
  }

  const membroAlvo = await repos.membros.buscarPorId(idMembro);
  if (!membroAlvo || membroAlvo.idGrupo !== idGrupo) {
    throw new Error('Membro não encontrado neste grupo.');
  }

  if (!podeRemoverMembro(grupo, idUsuario, membroAlvo)) {
    throw new Error(motivoRecusaRemocao(grupo, idUsuario, membroAlvo));
  }

  await repos.membros.atualizar(membroAlvo.id, { bloqueado: true });

  const conclusoes = await repos.conclusoesGrupo.listarPorGrupoEUsuario(
    idGrupo,
    membroAlvo.idUsuario,
  );
  for (const conclusao of conclusoes) {
    await repos.conclusoesGrupo.excluir(conclusao.id);
  }
}

export async function sairDoGrupo(
  idGrupo: string,
  idUsuario: string,
  repositorios?: RepositoriosGruposDono,
): Promise<DecisaoSaida> {
  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const grupo = await repos.grupos.buscarPorId(idGrupo);
  if (!grupo) {
    throw new Error('Grupo não encontrado.');
  }

  const membrosGrupo = await repos.membros.listarPorGrupo(idGrupo);
  const meuMembro = membrosGrupo.find((m) => m.idUsuario === idUsuario && !m.bloqueado);
  if (!meuMembro) {
    throw new Error('Você não é um membro ativo deste grupo.');
  }

  const decisao = decidirSaida(grupo, membrosGrupo, idUsuario);
  if (decisao.tipo === 'excluir-grupo') {
    await repos.grupos.excluir(idGrupo);
    return decisao;
  }

  if (decisao.tipo === 'transferir') {
    await repos.grupos.atualizar(idGrupo, { idDono: decisao.idNovoDono });
  }

  const conclusoes = await repos.conclusoesGrupo.listarPorGrupoEUsuario(idGrupo, idUsuario);
  for (const conclusao of conclusoes) {
    await repos.conclusoesGrupo.excluir(conclusao.id);
  }

  await repos.membros.excluir(meuMembro.id);
  return decisao;
}

export async function excluirGrupo(
  idGrupo: string,
  idUsuario: string,
  repositorios?: RepositoriosGruposDono,
): Promise<void> {
  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const grupo = await repos.grupos.buscarPorId(idGrupo);
  if (!grupo) {
    throw new Error('Grupo não encontrado.');
  }

  if (idUsuario !== grupo.idDono) {
    throw new Error('Apenas o dono pode excluir o grupo.');
  }

  await repos.grupos.excluir(idGrupo);
}
