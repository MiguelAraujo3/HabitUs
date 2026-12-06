// Testes dos serviços consultarConvite e entrarNoGrupo (src/services/convites.ts) com mocks.

import { criarMembro, type Grupo, type Membro } from '../../src/data/modelo.js';
import {
  consultarConvite,
  entrarNoGrupo,
  type RepositoriosConvite,
} from '../../src/services/convites.js';

let erros = 0;

function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) {
    console.log(`  NOT OK: ${nome} ${mensagem}`);
    erros++;
  } else {
    console.log(`  OK: ${nome}`);
  }
}

interface EstadoMock {
  grupos: Grupo[];
  membros: Membro[];
  chamadasBuscarPorCodigo: number;
  chamadasBuscarMembro: number;
  chamadasCriarMembro: number;
}

function criarGrupoBase(overrides: Partial<Grupo> = {}): Grupo {
  return {
    id: 'g1',
    nome: 'Movimento 30 Dias',
    categoria: 'Esportes e exercícios',
    descricao: '',
    dataInicio: '2026-12-01',
    dataFim: '2026-12-31',
    idDono: 'u-dono',
    codigoConvite: 'ABCD2345',
    encerrado: false,
    rankingFinal: null,
    ...overrides,
  };
}

function criarMockRepositorios(
  gruposIniciais: Grupo[] = [],
  membrosIniciais: Membro[] = [],
): { repositorios: RepositoriosConvite; estado: EstadoMock } {
  const estado: EstadoMock = {
    grupos: [...gruposIniciais],
    membros: [...membrosIniciais],
    chamadasBuscarPorCodigo: 0,
    chamadasBuscarMembro: 0,
    chamadasCriarMembro: 0,
  };

  const repositorios: RepositoriosConvite = {
    grupos: {
      async buscarPorCodigo(codigo) {
        estado.chamadasBuscarPorCodigo++;
        return estado.grupos.find((g) => g.codigoConvite === codigo) ?? null;
      },
    },
    membros: {
      async buscarPorGrupoEUsuario(idGrupo, idUsuario) {
        estado.chamadasBuscarMembro++;
        return (
          estado.membros.find((m) => m.idGrupo === idGrupo && m.idUsuario === idUsuario) ?? null
        );
      },
      async criar(dados) {
        estado.chamadasCriarMembro++;
        const membro = criarMembro(dados);
        estado.membros.push(membro);
        return membro;
      },
    },
  };

  return { repositorios, estado };
}

export async function executarServicosConvites(): Promise<number> {
  erros = 0;

  // --- consultarConvite ---
  {
    const { repositorios, estado } = criarMockRepositorios([criarGrupoBase()]);
    const res = await consultarConvite('codigo-invalido!!', 'u1', repositorios);
    testar(
      'consultarConvite: código malformado retorna invalido e grupo null',
      res.estado === 'invalido' && res.grupo === null,
    );
    testar(
      'consultarConvite: código malformado não chama nenhum repositório',
      estado.chamadasBuscarPorCodigo === 0 &&
        estado.chamadasBuscarMembro === 0 &&
        estado.chamadasCriarMembro === 0,
    );
  }

  {
    const { repositorios, estado } = criarMockRepositorios([criarGrupoBase()]);
    const res = await consultarConvite('WXYZ6789', 'u1', repositorios);
    testar(
      'consultarConvite: código inexistente retorna invalido e grupo null',
      res.estado === 'invalido' &&
        res.grupo === null &&
        estado.chamadasBuscarPorCodigo === 1 &&
        estado.chamadasBuscarMembro === 0,
    );
  }

  {
    const grupo = criarGrupoBase({ encerrado: false });
    const { repositorios } = criarMockRepositorios([grupo]);
    const res = await consultarConvite('abcd2345', 'u1', repositorios);
    testar(
      'consultarConvite: grupo ativo sem membro retorna entrar (normalizando minúsculas)',
      res.estado === 'entrar' && res.grupo?.id === grupo.id,
    );
  }

  {
    const grupo = criarGrupoBase({ encerrado: true });
    const { repositorios } = criarMockRepositorios([grupo]);
    const res = await consultarConvite('ABCD2345', 'u1', repositorios);
    testar(
      'consultarConvite: grupo encerrado sem membro retorna encerrado',
      res.estado === 'encerrado' && res.grupo?.id === grupo.id,
    );
  }

  {
    const grupo = criarGrupoBase();
    const membro = criarMembro({ idGrupo: grupo.id, idUsuario: 'u1', bloqueado: false });
    const { repositorios } = criarMockRepositorios([grupo], [membro]);
    const res = await consultarConvite('ABCD2345', 'u1', repositorios);
    testar(
      'consultarConvite: membro existente não bloqueado retorna ja-membro',
      res.estado === 'ja-membro' && res.grupo?.id === grupo.id,
    );
  }

  {
    const grupo = criarGrupoBase();
    const membro = criarMembro({ idGrupo: grupo.id, idUsuario: 'u1', bloqueado: true });
    const { repositorios } = criarMockRepositorios([grupo], [membro]);
    const res = await consultarConvite('ABCD2345', 'u1', repositorios);
    testar(
      'consultarConvite: membro bloqueado retorna bloqueado',
      res.estado === 'bloqueado' && res.grupo?.id === grupo.id,
    );
  }

  // --- entrarNoGrupo ---
  {
    const grupo = criarGrupoBase();
    const { repositorios, estado } = criarMockRepositorios([grupo]);
    const retornado = await entrarNoGrupo('https://exemplo.com/convite?codigo=ABCD2345', 'u2', repositorios);
    testar(
      'entrarNoGrupo: caminho feliz cria exatamente 1 membro e retorna o grupo',
      retornado.id === grupo.id &&
        estado.chamadasCriarMembro === 1 &&
        estado.membros.length === 1 &&
        estado.membros[0].idGrupo === grupo.id &&
        estado.membros[0].idUsuario === 'u2' &&
        estado.membros[0].bloqueado === false,
    );
  }

  {
    const grupo = criarGrupoBase();
    const membro = criarMembro({ idGrupo: grupo.id, idUsuario: 'u1', bloqueado: false });
    const { repositorios, estado } = criarMockRepositorios([grupo], [membro]);
    let erroLancado: unknown = null;
    try {
      await entrarNoGrupo('ABCD2345', 'u1', repositorios);
    } catch (erro) {
      erroLancado = erro;
    }
    testar(
      'entrarNoGrupo: em ja-membro lança erro e NÃO cria membro',
      erroLancado instanceof Error &&
        erroLancado.message.length > 0 &&
        estado.chamadasCriarMembro === 0,
    );
  }

  {
    const grupo = criarGrupoBase();
    const membro = criarMembro({ idGrupo: grupo.id, idUsuario: 'u1', bloqueado: true });
    const { repositorios, estado } = criarMockRepositorios([grupo], [membro]);
    let erroLancado: unknown = null;
    try {
      await entrarNoGrupo('ABCD2345', 'u1', repositorios);
    } catch (erro) {
      erroLancado = erro;
    }
    testar(
      'entrarNoGrupo: em bloqueado lança erro e NÃO cria membro',
      erroLancado instanceof Error &&
        erroLancado.message.length > 0 &&
        estado.chamadasCriarMembro === 0,
    );
  }

  {
    const grupo = criarGrupoBase({ encerrado: true });
    const { repositorios, estado } = criarMockRepositorios([grupo]);
    let erroLancado: unknown = null;
    try {
      await entrarNoGrupo('ABCD2345', 'u1', repositorios);
    } catch (erro) {
      erroLancado = erro;
    }
    testar(
      'entrarNoGrupo: em encerrado lança erro e NÃO cria membro',
      erroLancado instanceof Error &&
        erroLancado.message.length > 0 &&
        estado.chamadasCriarMembro === 0,
    );
  }

  return erros;
}
