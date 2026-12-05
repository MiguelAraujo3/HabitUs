import type { DadosNovoMembro } from '../data/membros';
import { criarMembro, type Grupo, type Membro } from '../data/modelo';
import { extrairCodigo } from '../rules/codigoConvite';
import { decidirEstadoConvite, type EstadoConvite } from '../rules/convite';

export interface RepositoriosConvite {
  grupos: {
    buscarPorCodigo: (codigo: string) => Promise<Grupo | null>;
  };
  membros: {
    buscarPorGrupoEUsuario: (idGrupo: string, idUsuario: string) => Promise<Membro | null>;
    criar: (dados: DadosNovoMembro) => Promise<Membro>;
  };
}

async function obterRepositoriosPadrao(): Promise<RepositoriosConvite> {
  const [repoGrupos, repoMembros] = await Promise.all([
    import('../data/grupos'),
    import('../data/membros'),
  ]);

  return {
    grupos: {
      buscarPorCodigo: repoGrupos.buscarPorCodigo,
    },
    membros: {
      buscarPorGrupoEUsuario: repoMembros.buscarPorGrupoEUsuario,
      criar: repoMembros.criar,
    },
  };
}

const MENSAGENS_BLOQUEIO_ENTRADA: Record<Exclude<EstadoConvite, 'entrar'>, string> = {
  invalido: 'Convite inválido. Verifique o link ou peça um novo código.',
  encerrado: 'Este grupo já foi encerrado e não aceita novos membros.',
  bloqueado: 'Você não pode entrar neste grupo porque foi removido pelo dono.',
  'ja-membro': 'Você já participa deste grupo.',
};

export async function consultarConvite(
  codigoBruto: string,
  idUsuario: string,
  repositorios?: RepositoriosConvite,
): Promise<{ estado: EstadoConvite; grupo: Grupo | null }> {
  const codigo = extrairCodigo(codigoBruto);
  if (!codigo) {
    return { estado: 'invalido', grupo: null };
  }

  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const grupo = await repos.grupos.buscarPorCodigo(codigo);
  const membro = grupo
    ? await repos.membros.buscarPorGrupoEUsuario(grupo.id, idUsuario)
    : null;
  const estado = decidirEstadoConvite({ grupo, membro });

  return { estado, grupo };
}

export async function entrarNoGrupo(
  codigoBruto: string,
  idUsuario: string,
  repositorios?: RepositoriosConvite,
): Promise<Grupo> {
  const { estado, grupo } = await consultarConvite(codigoBruto, idUsuario, repositorios);
  if (estado !== 'entrar' || !grupo) {
    const estadoErro: Exclude<EstadoConvite, 'entrar'> =
      estado === 'entrar' ? 'invalido' : estado;
    throw new Error(MENSAGENS_BLOQUEIO_ENTRADA[estadoErro]);
  }

  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const novoMembro = criarMembro({
    idGrupo: grupo.id,
    idUsuario,
    dataEntrada: new Date().toISOString(),
    bloqueado: false,
  });
  await repos.membros.criar(novoMembro);

  return grupo;
}
