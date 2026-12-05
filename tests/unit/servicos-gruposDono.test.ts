// Testes dos serviços de gestão do dono e saída do grupo (src/services/gruposDono.ts) com mocks.

import type { Atividade, ConclusaoGrupo, Grupo, Membro } from '../../src/data/modelo.js';
import type { EdicaoGrupo } from '../../src/schemas/edicaoGrupo.js';
import {
  editarGrupo,
  excluirGrupo,
  removerMembro,
  sairDoGrupo,
  type RepositoriosGruposDono,
} from '../../src/services/gruposDono.js';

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
  atividades: Atividade[];
  membros: Membro[];
  conclusoes: ConclusaoGrupo[];
  logOperacoes: string[];
  mutacoes: number;
}

function criarGrupoBase(overrides: Partial<Grupo> = {}): Grupo {
  return {
    id: 'g1',
    nome: 'Grupo Foco',
    categoria: 'Saúde',
    descricao: '',
    dataInicio: '2026-12-01',
    dataFim: '2026-12-31',
    idDono: 'u-dono',
    codigoConvite: 'AB23CD45',
    encerrado: false,
    rankingFinal: null,
    ...overrides,
  };
}

function criarAtividadeBase(overrides: Partial<Atividade> = {}): Atividade {
  return {
    id: 'a1',
    idGrupo: 'g1',
    nome: 'Corrida',
    pontos: 5,
    ...overrides,
  };
}

function criarMembroBase(overrides: Partial<Membro> = {}): Membro {
  return {
    id: 'm1',
    idGrupo: 'g1',
    idUsuario: 'u1',
    dataEntrada: '2026-12-02T10:00:00',
    bloqueado: false,
    ...overrides,
  };
}

function criarConclusaoBase(overrides: Partial<ConclusaoGrupo> = {}): ConclusaoGrupo {
  return {
    id: 'c1',
    idGrupo: 'g1',
    idAtividade: 'a1',
    idUsuario: 'u1',
    data: '2026-12-03',
    foto: null,
    texto: '',
    ...overrides,
  };
}

function criarMockRepositorios(opcoes?: {
  grupos?: Grupo[];
  atividades?: Atividade[];
  membros?: Membro[];
  conclusoes?: ConclusaoGrupo[];
  falharAoExcluirConclusao?: boolean;
}): { repositorios: RepositoriosGruposDono; estado: EstadoMock } {
  const estado: EstadoMock = {
    grupos: opcoes?.grupos ? opcoes.grupos.map((g) => ({ ...g })) : [],
    atividades: opcoes?.atividades ? opcoes.atividades.map((a) => ({ ...a })) : [],
    membros: opcoes?.membros ? opcoes.membros.map((m) => ({ ...m })) : [],
    conclusoes: opcoes?.conclusoes ? opcoes.conclusoes.map((c) => ({ ...c })) : [],
    logOperacoes: [],
    mutacoes: 0,
  };

  const repositorios: RepositoriosGruposDono = {
    grupos: {
      async buscarPorId(id) {
        return estado.grupos.find((g) => g.id === id) ?? null;
      },
      async atualizar(id, dados) {
        estado.mutacoes++;
        estado.logOperacoes.push(`grupos.atualizar:${id}`);
        const grupo = estado.grupos.find((g) => g.id === id);
        if (!grupo) return null;
        Object.assign(grupo, dados);
        return grupo;
      },
      async excluir(id) {
        estado.mutacoes++;
        estado.logOperacoes.push(`grupos.excluir:${id}`);
        estado.grupos = estado.grupos.filter((g) => g.id !== id);
      },
    },
    atividades: {
      async listarPorGrupo(idGrupo) {
        return estado.atividades.filter((a) => a.idGrupo === idGrupo);
      },
      async atualizar(id, dados) {
        estado.mutacoes++;
        estado.logOperacoes.push(`atividades.atualizar:${id}`);
        const atividade = estado.atividades.find((a) => a.id === id);
        if (!atividade) return null;
        Object.assign(atividade, dados);
        return atividade;
      },
    },
    membros: {
      async buscarPorId(id) {
        return estado.membros.find((m) => m.id === id) ?? null;
      },
      async listarPorGrupo(idGrupo) {
        return estado.membros.filter((m) => m.idGrupo === idGrupo);
      },
      async atualizar(id, dados) {
        estado.mutacoes++;
        estado.logOperacoes.push(`membros.atualizar:${id}`);
        const membro = estado.membros.find((m) => m.id === id);
        if (!membro) return null;
        Object.assign(membro, dados);
        return membro;
      },
      async excluir(id) {
        estado.mutacoes++;
        estado.logOperacoes.push(`membros.excluir:${id}`);
        estado.membros = estado.membros.filter((m) => m.id !== id);
      },
    },
    conclusoesGrupo: {
      async listarPorGrupoEUsuario(idGrupo, idUsuario) {
        return estado.conclusoes.filter(
          (c) => c.idGrupo === idGrupo && c.idUsuario === idUsuario,
        );
      },
      async excluir(id) {
        estado.mutacoes++;
        estado.logOperacoes.push(`conclusoesGrupo.excluir:${id}`);
        if (opcoes?.falharAoExcluirConclusao) {
          throw new Error('falha simulada ao excluir conclusão');
        }
        estado.conclusoes = estado.conclusoes.filter((c) => c.id !== id);
      },
    },
  };

  return { repositorios, estado };
}

async function capturarErro(fn: () => Promise<unknown>): Promise<Error | null> {
  try {
    await fn();
    return null;
  } catch (erro) {
    return erro instanceof Error ? erro : new Error(String(erro));
  }
}

export async function executarServicosGruposDono(): Promise<number> {
  erros = 0;

  // --- 1. editarGrupo ---
  {
    const grupo = criarGrupoBase();
    const ativ1 = criarAtividadeBase({ id: 'a1', nome: 'Corrida', pontos: 3 });
    const ativ2 = criarAtividadeBase({ id: 'a2', nome: 'Leitura', pontos: 4 });
    const ativOutroGrupo = criarAtividadeBase({
      id: 'a-outro',
      idGrupo: 'g-outro',
      nome: 'Não mexer',
      pontos: 9,
    });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      atividades: [ativ1, ativ2, ativOutroGrupo],
    });

    const dados: EdicaoGrupo = {
      dataFim: '2027-01-15',
      atividades: [
        { id: 'a1', nome: '  Corrida 5km  ', pontos: 8 },
        { id: 'a-outro', nome: 'Invasão', pontos: 1 },
      ],
    };

    await editarGrupo('g1', dados, 'u-dono', repositorios, '2026-12-05');

    testar(
      'editarGrupo: caminho feliz atualiza dataFim do grupo e atividades do grupo (ignorando id externo)',
      estado.grupos[0].dataFim === '2027-01-15' &&
        estado.atividades.find((a) => a.id === 'a1')?.nome === 'Corrida 5km' &&
        estado.atividades.find((a) => a.id === 'a1')?.pontos === 8 &&
        estado.atividades.find((a) => a.id === 'a-outro')?.nome === 'Não mexer' &&
        !estado.logOperacoes.includes('atividades.atualizar:a-outro'),
    );
  }

  {
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [criarGrupoBase()],
      atividades: [criarAtividadeBase()],
    });
    const erro = await capturarErro(() =>
      editarGrupo(
        'g1',
        { dataFim: '2026-12-20', atividades: [{ id: 'a1', nome: 'Corrida', pontos: 5 }] },
        'u-comum',
        repositorios,
        '2026-12-05',
      ),
    );
    testar(
      'editarGrupo: recusa não-dono sem fazer mutações',
      erro !== null && estado.mutacoes === 0,
    );
  }

  {
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [criarGrupoBase({ encerrado: true })],
      atividades: [criarAtividadeBase()],
    });
    const erro = await capturarErro(() =>
      editarGrupo(
        'g1',
        { dataFim: '2026-12-20', atividades: [{ id: 'a1', nome: 'Corrida', pontos: 5 }] },
        'u-dono',
        repositorios,
        '2026-12-05',
      ),
    );
    testar(
      'editarGrupo: recusa grupo encerrado sem fazer mutações',
      erro !== null && estado.mutacoes === 0,
    );
  }

  {
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [criarGrupoBase()],
      atividades: [criarAtividadeBase()],
    });
    const erro = await capturarErro(() =>
      editarGrupo(
        'g1',
        { dataFim: '2026-12-04', atividades: [{ id: 'a1', nome: 'Corrida', pontos: 5 }] },
        'u-dono',
        repositorios,
        '2026-12-05',
      ),
    );
    testar(
      'editarGrupo: recusa dataFim anterior a hoje sem fazer mutações',
      erro !== null && estado.mutacoes === 0,
    );
  }

  // --- 2. removerMembro ---
  {
    const grupo = criarGrupoBase();
    const membroAlvo = criarMembroBase({ id: 'm-alvo', idUsuario: 'u-alvo', bloqueado: false });
    const c1 = criarConclusaoBase({ id: 'c1', idGrupo: 'g1', idUsuario: 'u-alvo' });
    const c2 = criarConclusaoBase({ id: 'c2', idGrupo: 'g1', idUsuario: 'u-alvo' });
    const cOutroGrupo = criarConclusaoBase({
      id: 'c-outro',
      idGrupo: 'g-outro',
      idUsuario: 'u-alvo',
    });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [membroAlvo],
      conclusoes: [c1, c2, cOutroGrupo],
    });

    await removerMembro('g1', 'm-alvo', 'u-dono', repositorios);

    testar(
      'removerMembro: caminho feliz bloqueia membro ANTES de excluir conclusões dele no grupo',
      estado.membros[0].bloqueado === true &&
        estado.conclusoes.length === 1 &&
        estado.conclusoes[0].id === 'c-outro' &&
        estado.logOperacoes[0] === 'membros.atualizar:m-alvo' &&
        estado.logOperacoes[1] === 'conclusoesGrupo.excluir:c1' &&
        estado.logOperacoes[2] === 'conclusoesGrupo.excluir:c2',
    );
  }

  {
    const grupo = criarGrupoBase();
    const membroAlvo = criarMembroBase({ id: 'm-alvo', idUsuario: 'u-alvo' });
    const c1 = criarConclusaoBase({ id: 'c1', idGrupo: 'g1', idUsuario: 'u-alvo' });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [membroAlvo],
      conclusoes: [c1],
      falharAoExcluirConclusao: true,
    });

    const erro = await capturarErro(() =>
      removerMembro('g1', 'm-alvo', 'u-dono', repositorios),
    );
    testar(
      'removerMembro: propaga erro na exclusão de conclusões mantendo membro bloqueado',
      erro !== null &&
        erro.message.includes('falha simulada') &&
        estado.membros[0].bloqueado === true &&
        estado.logOperacoes[0] === 'membros.atualizar:m-alvo',
    );
  }

  {
    const grupo = criarGrupoBase();
    const membroAlvo = criarMembroBase({ id: 'm-alvo', idUsuario: 'u-alvo' });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [membroAlvo],
    });
    const erro = await capturarErro(() =>
      removerMembro('g1', 'm-alvo', 'u-comum', repositorios),
    );
    testar(
      'removerMembro: recusa não-dono sem fazer mutações',
      erro !== null && estado.mutacoes === 0,
    );
  }

  {
    const grupo = criarGrupoBase({ encerrado: true });
    const membroAlvo = criarMembroBase({ id: 'm-alvo', idUsuario: 'u-alvo' });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [membroAlvo],
    });
    const erro = await capturarErro(() =>
      removerMembro('g1', 'm-alvo', 'u-dono', repositorios),
    );
    testar(
      'removerMembro: recusa grupo encerrado sem fazer mutações',
      erro !== null && estado.mutacoes === 0,
    );
  }

  {
    const grupo = criarGrupoBase();
    const membroDono = criarMembroBase({ id: 'm-dono', idUsuario: 'u-dono' });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [membroDono],
    });
    const erro = await capturarErro(() =>
      removerMembro('g1', 'm-dono', 'u-dono', repositorios),
    );
    testar(
      'removerMembro: recusa remover a si mesmo sem fazer mutações',
      erro !== null && estado.mutacoes === 0,
    );
  }

  // --- 3. sairDoGrupo ---
  {
    const grupo = criarGrupoBase();
    const mDono = criarMembroBase({ id: 'm-dono', idUsuario: 'u-dono' });
    const mComum = criarMembroBase({ id: 'm-comum', idUsuario: 'u-comum' });
    const cComum = criarConclusaoBase({ id: 'c-comum', idGrupo: 'g1', idUsuario: 'u-comum' });
    const cDono = criarConclusaoBase({ id: 'c-dono', idGrupo: 'g1', idUsuario: 'u-dono' });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [mDono, mComum],
      conclusoes: [cComum, cDono],
    });

    const res = await sairDoGrupo('g1', 'u-comum', repositorios);
    testar(
      'sairDoGrupo (sair): exclui conclusões do membro e a linha de membro, mantendo grupo e dono',
      res.tipo === 'sair' &&
        estado.grupos.length === 1 &&
        estado.grupos[0].idDono === 'u-dono' &&
        estado.membros.length === 1 &&
        estado.membros[0].id === 'm-dono' &&
        estado.conclusoes.length === 1 &&
        estado.conclusoes[0].id === 'c-dono',
    );
  }

  {
    const grupo = criarGrupoBase();
    const mDono = criarMembroBase({
      id: 'm-dono',
      idUsuario: 'u-dono',
      dataEntrada: '2026-12-01T08:00:00',
    });
    const mRecente = criarMembroBase({
      id: 'm-rec',
      idUsuario: 'u-rec',
      dataEntrada: '2026-12-05T10:00:00',
    });
    const mBloq = criarMembroBase({
      id: 'm-bloq',
      idUsuario: 'u-bloq',
      dataEntrada: '2026-12-01T09:00:00',
      bloqueado: true,
    });
    const mAntigo = criarMembroBase({
      id: 'm-ant',
      idUsuario: 'u-antigo',
      dataEntrada: '2026-12-02T10:00:00',
    });
    const cDono = criarConclusaoBase({ id: 'c-dono', idGrupo: 'g1', idUsuario: 'u-dono' });
    const cRecente = criarConclusaoBase({ id: 'c-rec', idGrupo: 'g1', idUsuario: 'u-rec' });

    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [mDono, mRecente, mBloq, mAntigo],
      conclusoes: [cDono, cRecente],
    });

    const res = await sairDoGrupo('g1', 'u-dono', repositorios);
    testar(
      'sairDoGrupo (transferir): transfere para o membro ativo mais antigo ANTES de excluir conclusões e membro',
      res.tipo === 'transferir' &&
        res.idNovoDono === 'u-antigo' &&
        estado.grupos[0].idDono === 'u-antigo' &&
        !estado.membros.some((m) => m.idUsuario === 'u-dono') &&
        !estado.conclusoes.some((c) => c.idUsuario === 'u-dono') &&
        estado.conclusoes.some((c) => c.id === 'c-rec') &&
        estado.logOperacoes[0] === 'grupos.atualizar:g1' &&
        estado.logOperacoes[1] === 'conclusoesGrupo.excluir:c-dono' &&
        estado.logOperacoes[2] === 'membros.excluir:m-dono',
    );
  }

  {
    const grupo = criarGrupoBase();
    const mDono = criarMembroBase({ id: 'm-dono', idUsuario: 'u-dono' });
    const mBloq = criarMembroBase({ id: 'm-bloq', idUsuario: 'u-bloq', bloqueado: true });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [mDono, mBloq],
    });

    const res = await sairDoGrupo('g1', 'u-dono', repositorios);
    testar(
      'sairDoGrupo (excluir-grupo): dono sem outros membros ativos exclui o grupo',
      res.tipo === 'excluir-grupo' &&
        estado.grupos.length === 0 &&
        estado.logOperacoes.length === 1 &&
        estado.logOperacoes[0] === 'grupos.excluir:g1',
    );
  }

  {
    const grupo = criarGrupoBase();
    const mDono = criarMembroBase({ id: 'm-dono', idUsuario: 'u-dono' });
    const { repositorios, estado } = criarMockRepositorios({
      grupos: [grupo],
      membros: [mDono],
    });
    const erro = await capturarErro(() => sairDoGrupo('g1', 'u-estranho', repositorios));
    testar(
      'sairDoGrupo: recusa usuário que não é membro ativo sem fazer mutações',
      erro !== null && estado.mutacoes === 0,
    );
  }

  // --- 4. excluirGrupo ---
  {
    const grupo = criarGrupoBase();
    const { repositorios, estado } = criarMockRepositorios({ grupos: [grupo] });

    await excluirGrupo('g1', 'u-dono', repositorios);
    testar(
      'excluirGrupo: dono consegue excluir o grupo',
      estado.grupos.length === 0 && estado.logOperacoes[0] === 'grupos.excluir:g1',
    );
  }

  {
    const grupo = criarGrupoBase();
    const { repositorios, estado } = criarMockRepositorios({ grupos: [grupo] });
    const erro = await capturarErro(() => excluirGrupo('g1', 'u-comum', repositorios));
    testar(
      'excluirGrupo: recusa não-dono sem excluir o grupo',
      erro !== null && estado.grupos.length === 1 && estado.mutacoes === 0,
    );
  }

  return erros;
}
