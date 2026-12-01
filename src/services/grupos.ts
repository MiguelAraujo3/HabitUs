import type { DadosNovaAtividade } from '../data/atividades';
import type { DadosNovoGrupo } from '../data/grupos';
import type { DadosNovoMembro } from '../data/membros';
import {
  criarAtividade,
  criarGrupo,
  criarMembro,
  type Atividade,
  type Grupo,
  type Membro,
} from '../data/modelo';
import { gerarCodigoConvite } from '../rules/codigoConvite';
import { schemaNovoGrupo, type NovoGrupo } from '../schemas/grupo';

const MAX_TENTATIVAS_CODIGO = 3;

export interface RepositoriosGrupo {
  grupos: {
    criar: (dados: DadosNovoGrupo) => Promise<Grupo>;
    excluir: (id: string) => Promise<void>;
  };
  atividades: {
    criar: (dados: DadosNovaAtividade) => Promise<Atividade>;
    excluir: (id: string) => Promise<void>;
  };
  membros: {
    criar: (dados: DadosNovoMembro) => Promise<Membro>;
    excluir: (id: string) => Promise<void>;
  };
}

async function obterRepositoriosPadrao(): Promise<RepositoriosGrupo> {
  const [repoGrupos, repoAtividades, repoMembros] = await Promise.all([
    import('../data/grupos'),
    import('../data/atividades'),
    import('../data/membros'),
  ]);

  return {
    grupos: {
      criar: repoGrupos.criar,
      excluir: repoGrupos.excluir,
    },
    atividades: {
      criar: repoAtividades.criar,
      excluir: repoAtividades.excluir,
    },
    membros: {
      criar: repoMembros.criar,
      excluir: repoMembros.excluir,
    },
  };
}

function mensagemErro(erro: unknown): string {
  if (erro instanceof Error && erro.message.trim().length > 0) {
    return erro.message;
  }
  return 'erro inesperado';
}

function ehErroCodigoDuplicado(erro: unknown): boolean {
  if (!(erro instanceof Error)) return false;
  const msg = erro.message.toLowerCase();
  return (
    msg.includes('codigo_convite') ||
    msg.includes('duplicate') ||
    msg.includes('duplicad') ||
    msg.includes('unique') ||
    msg.includes('23505')
  );
}

async function salvarGrupoComCodigoUnico(
  dados: NovoGrupo,
  idDono: string,
  gruposRepo: RepositoriosGrupo['grupos'],
): Promise<Grupo> {
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_CODIGO; tentativa++) {
    const codigoConvite = gerarCodigoConvite();
    const grupoMontado = criarGrupo({
      nome: dados.nome,
      categoria: dados.categoria,
      descricao: dados.descricao,
      dataInicio: dados.dataInicio,
      dataFim: dados.dataFim,
      idDono,
      codigoConvite,
    });

    try {
      return await gruposRepo.criar(grupoMontado);
    } catch (erro) {
      if (ehErroCodigoDuplicado(erro)) {
        if (tentativa < MAX_TENTATIVAS_CODIGO) {
          continue;
        }
        throw new Error('Não foi possível gerar um código de convite único. Tente novamente.');
      }
      throw new Error(`Não foi possível criar o grupo: ${mensagemErro(erro)}`);
    }
  }

  throw new Error('Não foi possível gerar um código de convite único. Tente novamente.');
}

async function desfazerCriacaoGrupo(
  idGrupo: string,
  atividadesSalvas: Atividade[],
  membroSalvo: Membro | null,
  repositorios: RepositoriosGrupo,
): Promise<void> {
  if (membroSalvo) {
    try {
      await repositorios.membros.excluir(membroSalvo.id);
    } catch {
      // Ignora erro secundário para tentar concluir o restante da limpeza.
    }
  }

  for (const atividade of atividadesSalvas) {
    try {
      await repositorios.atividades.excluir(atividade.id);
    } catch {
      // Ignora erro secundário para tentar concluir o restante da limpeza.
    }
  }

  try {
    await repositorios.grupos.excluir(idGrupo);
  } catch {
    // Ignora erro secundário para preservar o erro original.
  }
}

export async function criarNovoGrupo(
  dados: NovoGrupo,
  idDono: string,
  repositorios?: RepositoriosGrupo,
): Promise<Grupo> {
  const validado = schemaNovoGrupo.parse(dados);
  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const grupoCriado = await salvarGrupoComCodigoUnico(validado, idDono, repos.grupos);

  const atividadesSalvas: Atividade[] = [];
  let membroSalvo: Membro | null = null;

  try {
    for (const item of validado.atividades) {
      const atividade = criarAtividade({
        idGrupo: grupoCriado.id,
        nome: item.nome,
        pontos: item.pontos,
      });
      const salva = await repos.atividades.criar(atividade);
      atividadesSalvas.push(salva);
    }

    const membroDono = criarMembro({
      idGrupo: grupoCriado.id,
      idUsuario: idDono,
      dataEntrada: new Date().toISOString(),
      bloqueado: false,
    });
    membroSalvo = await repos.membros.criar(membroDono);

    return grupoCriado;
  } catch (erro) {
    await desfazerCriacaoGrupo(grupoCriado.id, atividadesSalvas, membroSalvo, repos);
    throw new Error(`Não foi possível concluir a criação do grupo: ${mensagemErro(erro)}`);
  }
}
