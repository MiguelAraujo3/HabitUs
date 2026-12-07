// Arquivo: serviço de aplicação para consultar a situação de um convite e registrar entrada no grupo.
// Task: S1-54 (validação de convite e entrada de novos membros).
// Rubrica: Supabase e Arquitetura Next.js/TS.

import type { DadosNovoMembro } from '../data/membros';
import { criarMembro, type Grupo, type Membro } from '../data/modelo';
import { extrairCodigo } from '../rules/codigoConvite';
import { decidirEstadoConvite, type EstadoConvite } from '../rules/convite';

// Interface injetável para desacoplar o serviço do Supabase nos testes unitários.
export interface RepositoriosConvite {
  grupos: {
    buscarPorCodigo: (codigo: string) => Promise<Grupo | null>;
  };
  membros: {
    buscarPorGrupoEUsuario: (idGrupo: string, idUsuario: string) => Promise<Membro | null>;
    criar: (dados: DadosNovoMembro) => Promise<Membro>;
  };
}

// Importa os repositórios concretos sob demanda apenas quando nenhum dublê foi injetado.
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

// Consulta sem efeitos colaterais qual estado a tela de convite deve exibir:
// 1. Limpa e valida o formato com extrairCodigo; se malformado, devolve 'invalido' sem ir ao banco.
// 2. Busca o grupo pelo código e, se encontrado, busca eventual vínculo anterior do usuário em "membros".
// 3. Aplica a regra pura decidirEstadoConvite para classificar o resultado.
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

// Efetiva a entrada do usuário no grupo:
// 1. Reexecuta consultarConvite antes de gravar (revalidação no serviço: o grupo pode ter sido
//    encerrado/excluído ou o usuário bloqueado depois que a tela abriu).
// 2. Se o estado atual não permitir entrada, lança erro com a mensagem específica do bloqueio.
// 3. Cria o vínculo ativo na tabela "membros" com carimbo dataEntrada atual e retorna o grupo.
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
