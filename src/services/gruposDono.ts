// Arquivo: serviço de aplicação para ações do dono (editar, remover membro, excluir) e saída do grupo.
// Task: S1-47/48/50/51 (gerenciar grupo, remover e bloquear membro, sair/transferir e excluir grupo).
// Rubrica: Supabase, Formulários e validação e Arquitetura Next.js/TS.

import type { Atividade, ConclusaoGrupo, Grupo, Membro } from '../data/modelo';
import {
  decidirSaida,
  podeGerenciar,
  podeRemoverMembro,
  type DecisaoSaida,
} from '../rules/donoGrupo';
import { criarSchemaEdicao, type EdicaoGrupo } from '../schemas/edicaoGrupo';
import { hoje, paraChave } from '../utils/datas';

// Dependências injetáveis para testar todos os fluxos administrativos em memória sem banco real.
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

// Carrega sob demanda os repositórios reais do Supabase quando o serviço roda na aplicação.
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

// Traduz a recusa de podeGerenciar em mensagem específica sobre o motivo (encerrado vs não dono).
function motivoRecusaGerenciamento(grupo: Grupo, idUsuario: string): string {
  if (grupo.encerrado) {
    return 'Não é possível editar um grupo que já foi encerrado.';
  }
  if (idUsuario !== grupo.idDono) {
    return 'Apenas o dono pode editar as configurações do grupo.';
  }
  return 'Você não tem permissão para gerenciar este grupo.';
}

// Traduz a recusa de podeRemoverMembro explicando exatamente qual regra impediu a expulsão.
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

// Edita data de término e atividades existentes do grupo (S1-47):
// 1. Confere existência do grupo e autorização do dono com podeGerenciar.
// 2. Revalida no serviço com criarSchemaEdicao(...).safeParse(dados) (mesmo após o formulário
//    validar no cliente, impedindo chamadas diretas inválidas ou datas vencidas).
// 3. Usa .map((a) => a.id) para montar um Set com os IDs das atividades reais daquele grupo,
//    ignorando qualquer ID estranho que não pertença ao grupo.
// 4. Atualiza dataFim em "grupos" e atualiza nome e pontos de cada atividade pertencente ao grupo.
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

// Remove e bloqueia permanentemente um participante do grupo (S1-48):
// 1. Busca o grupo e confere que o membro alvo realmente pertence a esse idGrupo.
// 2. Valida autoridade e regras de negócio com podeRemoverMembro.
// 3. Ordem intencional ("bloquear antes de apagar conclusões"): grava bloqueado: true primeiro
//    e só depois exclui as conclusões em "conclusoes_grupo". Assim, se a rede falhar no meio da
//    exclusão das conclusões, o membro já está bloqueado e impedido de voltar ou pontuar.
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

// Executa a saída voluntária de um integrante (comum ou dono) do grupo (S1-50):
// 1. Busca o grupo e usa .find() nos membros para localizar o vínculo ativo de quem quer sair.
// 2. Calcula a ação com a regra pura decidirSaida ('sair', 'transferir' ou 'excluir-grupo').
// 3. Se for o único membro ativo ('excluir-grupo'), apaga o grupo inteiro e retorna.
// 4. Se for o dono com sucessores ('transferir'), atualiza idDono antes de apagar o vínculo antigo.
// 5. Exclui todas as conclusões do usuário no grupo e exclui sua linha em "membros"
//    (permitindo reentrada futura por convite, pois não fica marcado como bloqueado).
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

// Exclui permanentemente o grupo por ação explícita do dono na zona de perigo (S1-51):
// 1. Verifica se o grupo existe.
// 2. Confere se quem pediu é o idDono (permitido inclusive em grupos já encerrados).
// 3. Remove o grupo do repositório (atividades, membros e conclusões caem em cascata no banco).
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
