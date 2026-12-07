// Testes das regras de dono do grupo (src/rules/donoGrupo.ts) e schema de edição (src/schemas/edicaoGrupo.ts).

import type { Grupo, Membro } from '../../src/data/modelo.js';
import {
  decidirSaida,
  podeGerenciar,
  podeRemoverMembro,
} from '../../src/rules/donoGrupo.js';
import { criarSchemaEdicao, type EdicaoGrupo } from '../../src/schemas/edicaoGrupo.js';

let erros = 0;

function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) {
    console.log(`  NOT OK: ${nome} ${mensagem}`);
    erros++;
  } else {
    console.log(`  OK: ${nome}`);
  }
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

function criarEdicaoValida(overrides: Partial<EdicaoGrupo> = {}): EdicaoGrupo {
  return {
    dataFim: '2026-12-31',
    atividades: [{ id: 'a1', nome: 'Corrida', pontos: 5 }],
    ...overrides,
  };
}

export async function executarDonoGrupo(): Promise<number> {
  erros = 0;

  const grupoAtivo = criarGrupoBase({ encerrado: false });
  const grupoEncerrado = criarGrupoBase({ encerrado: true });

  // --- podeGerenciar ---
  testar(
    'podeGerenciar retorna true para o dono em grupo ativo',
    podeGerenciar(grupoAtivo, 'u-dono') === true,
  );
  testar(
    'podeGerenciar retorna false para quem não é o dono',
    podeGerenciar(grupoAtivo, 'u-comum') === false,
  );
  testar(
    'podeGerenciar bloqueia gerenciamento em grupo encerrado',
    podeGerenciar(grupoEncerrado, 'u-dono') === false,
  );

  // --- podeRemoverMembro ---
  const membroDono = criarMembroBase({ id: 'm-dono', idUsuario: 'u-dono' });
  const membroAtivo = criarMembroBase({ id: 'm-alvo', idUsuario: 'u-alvo', bloqueado: false });
  const membroBloqueado = criarMembroBase({ id: 'm-bloq', idUsuario: 'u-bloq', bloqueado: true });

  testar(
    'podeRemoverMembro permite que o dono remova outro membro ativo',
    podeRemoverMembro(grupoAtivo, 'u-dono', membroAtivo) === true,
  );
  testar(
    'podeRemoverMembro impede que o dono remova a si mesmo',
    podeRemoverMembro(grupoAtivo, 'u-dono', membroDono) === false,
  );
  testar(
    'podeRemoverMembro impede que não-dono remova outro membro',
    podeRemoverMembro(grupoAtivo, 'u-comum', membroAtivo) === false,
  );
  testar(
    'podeRemoverMembro impede remover membro já bloqueado',
    podeRemoverMembro(grupoAtivo, 'u-dono', membroBloqueado) === false,
  );
  testar(
    'podeRemoverMembro impede remoção em grupo encerrado',
    podeRemoverMembro(grupoEncerrado, 'u-dono', membroAtivo) === false,
  );

  // --- decidirSaida ---
  testar(
    'decidirSaida retorna sair quando usuário não é dono',
    decidirSaida(grupoAtivo, [membroDono, membroAtivo], 'u-alvo').tipo === 'sair',
  );

  const decisaoDonoSozinho = decidirSaida(grupoAtivo, [membroDono], 'u-dono');
  testar(
    'decidirSaida retorna excluir-grupo quando dono está sozinho',
    decisaoDonoSozinho.tipo === 'excluir-grupo',
  );

  const decisaoSoComBloqueado = decidirSaida(grupoAtivo, [membroDono, membroBloqueado], 'u-dono');
  testar(
    'decidirSaida retorna excluir-grupo quando só há outros membros bloqueados',
    decisaoSoComBloqueado.tipo === 'excluir-grupo',
  );

  const decisaoUmOutro = decidirSaida(grupoAtivo, [membroDono, membroAtivo], 'u-dono');
  testar(
    'decidirSaida retorna transferir quando dono tem 1 outro membro ativo',
    decisaoUmOutro.tipo === 'transferir' && decisaoUmOutro.idNovoDono === 'u-alvo',
  );

  const membroMaisRecente = criarMembroBase({
    id: 'm2',
    idUsuario: 'u-recente',
    dataEntrada: '2026-12-05T09:00:00',
    bloqueado: false,
  });
  const membroMaisAntigo = criarMembroBase({
    id: 'm3',
    idUsuario: 'u-antigo',
    dataEntrada: '2026-12-02T09:00:00',
    bloqueado: false,
  });
  const membroBloqueadoMaisAntigo = criarMembroBase({
    id: 'm0',
    idUsuario: 'u-bloq-antigo',
    dataEntrada: '2026-12-01T08:00:00',
    bloqueado: true,
  });

  const decisaoMaisAntigo = decidirSaida(
    grupoAtivo,
    [membroDono, membroMaisRecente, membroBloqueadoMaisAntigo, membroMaisAntigo],
    'u-dono',
  );
  testar(
    'decidirSaida escolhe o membro ativo mais antigo (e não o primeiro do array) e ignora bloqueado',
    decisaoMaisAntigo.tipo === 'transferir' && decisaoMaisAntigo.idNovoDono === 'u-antigo',
  );

  const empateIdMaior = criarMembroBase({
    id: 'm-b',
    idUsuario: 'u-b',
    dataEntrada: '2026-12-03T12:00:00',
    bloqueado: false,
  });
  const empateIdMenor = criarMembroBase({
    id: 'm-a',
    idUsuario: 'u-a',
    dataEntrada: '2026-12-03T12:00:00',
    bloqueado: false,
  });
  const decisaoEmpate = decidirSaida(
    grupoAtivo,
    [membroDono, empateIdMaior, empateIdMenor],
    'u-dono',
  );
  testar(
    'decidirSaida desempata dataEntrada igual pelo menor id de membro',
    decisaoEmpate.tipo === 'transferir' && decisaoEmpate.idNovoDono === 'u-a',
  );

  // --- criarSchemaEdicao ---
  const schema = criarSchemaEdicao('2026-12-01', '2026-12-05');

  const edicaoOk = schema.safeParse(
    criarEdicaoValida({
      dataFim: '2026-12-05',
      atividades: [{ id: 'a1', nome: '  Meditar  ', pontos: 10 }],
    }),
  );
  testar(
    'criarSchemaEdicao aceita dataFim igual a hoje e faz trim do nome',
    edicaoOk.success && edicaoOk.data.atividades[0].nome === 'Meditar',
  );

  const fimAntesHoje = schema.safeParse(criarEdicaoValida({ dataFim: '2026-12-04' }));
  testar(
    'criarSchemaEdicao rejeita dataFim anterior a hoje com erro em dataFim',
    !fimAntesHoje.success &&
      fimAntesHoje.error.issues.some((issue) => issue.path.includes('dataFim')),
  );

  const schemaInicioFuturo = criarSchemaEdicao('2026-12-10', '2026-12-05');
  const fimAntesInicio = schemaInicioFuturo.safeParse(
    criarEdicaoValida({ dataFim: '2026-12-08' }),
  );
  testar(
    'criarSchemaEdicao rejeita dataFim anterior a dataInicio com erro em dataFim',
    !fimAntesInicio.success &&
      fimAntesInicio.error.issues.some((issue) => issue.path.includes('dataFim')),
  );

  const formatoInvalido = schema.safeParse(criarEdicaoValida({ dataFim: '31/12/2026' }));
  testar(
    'criarSchemaEdicao rejeita dataFim fora do formato AAAA-MM-DD',
    !formatoInvalido.success,
  );

  const semAtividades = schema.safeParse(criarEdicaoValida({ atividades: [] }));
  testar(
    'criarSchemaEdicao rejeita lista de atividades vazia',
    !semAtividades.success,
  );

  const nomeSoEspacos = schema.safeParse(
    criarEdicaoValida({ atividades: [{ id: 'a1', nome: '   ', pontos: 3 }] }),
  );
  testar(
    'criarSchemaEdicao rejeita atividade com nome vazio após trim',
    !nomeSoEspacos.success,
  );

  const nomeLongo = schema.safeParse(
    criarEdicaoValida({ atividades: [{ id: 'a1', nome: 'a'.repeat(61), pontos: 3 }] }),
  );
  testar(
    'criarSchemaEdicao rejeita atividade com nome acima de 60 caracteres',
    !nomeLongo.success,
  );

  const pontosInvalidos = schema.safeParse(
    criarEdicaoValida({ atividades: [{ id: 'a1', nome: 'Ler', pontos: 11 }] }),
  );
  const pontosDecimais = schema.safeParse(
    criarEdicaoValida({ atividades: [{ id: 'a1', nome: 'Ler', pontos: 2.5 }] }),
  );
  testar(
    'criarSchemaEdicao rejeita pontos fora de 1-10 ou não inteiros',
    !pontosInvalidos.success && !pontosDecimais.success,
  );

  return erros;
}
