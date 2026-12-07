// Testes da decisão de estado do convite (src/rules/convite.ts).

import type { Grupo, Membro } from '../../src/data/modelo.js';
import { decidirEstadoConvite } from '../../src/rules/convite.js';
import { schemaCodigoConvite } from '../../src/schemas/convite.js';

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
    nome: 'Grupo de Corrida',
    categoria: 'Esportes e exercícios',
    descricao: '',
    dataInicio: '2026-12-01',
    dataFim: '2026-12-31',
    idDono: 'u-dono',
    codigoConvite: 'ABC123',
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
    dataEntrada: '2026-12-01',
    bloqueado: false,
    ...overrides,
  };
}

export async function executarConvite(): Promise<number> {
  erros = 0;

  const grupoAtivo = criarGrupoBase({ encerrado: false });
  const grupoEncerrado = criarGrupoBase({ encerrado: true });
  const membroAtivo = criarMembroBase({ bloqueado: false });
  const membroBloqueado = criarMembroBase({ bloqueado: true });

  // Estados individuais
  testar(
    'grupo null retorna invalido',
    decidirEstadoConvite({ grupo: null, membro: null }) === 'invalido'
  );
  testar(
    'grupo ativo e sem membro retorna entrar',
    decidirEstadoConvite({ grupo: grupoAtivo, membro: null }) === 'entrar'
  );
  testar(
    'grupo encerrado e sem membro retorna encerrado',
    decidirEstadoConvite({ grupo: grupoEncerrado, membro: null }) === 'encerrado'
  );
  testar(
    'membro ativo em grupo ativo retorna ja-membro',
    decidirEstadoConvite({ grupo: grupoAtivo, membro: membroAtivo }) === 'ja-membro'
  );
  testar(
    'membro bloqueado em grupo ativo retorna bloqueado',
    decidirEstadoConvite({ grupo: grupoAtivo, membro: membroBloqueado }) === 'bloqueado'
  );

  // Prioridades
  testar(
    'prioridade: grupo null vence mesmo com membro ativo',
    decidirEstadoConvite({ grupo: null, membro: membroAtivo }) === 'invalido'
  );
  testar(
    'prioridade: grupo null vence mesmo com membro bloqueado',
    decidirEstadoConvite({ grupo: null, membro: membroBloqueado }) === 'invalido'
  );
  testar(
    'prioridade: membro bloqueado em grupo encerrado retorna bloqueado',
    decidirEstadoConvite({ grupo: grupoEncerrado, membro: membroBloqueado }) === 'bloqueado'
  );
  testar(
    'prioridade: membro ativo em grupo encerrado retorna ja-membro',
    decidirEstadoConvite({ grupo: grupoEncerrado, membro: membroAtivo }) === 'ja-membro'
  );

  // Schema do código de convite
  testar(
    'schemaCodigoConvite aceita código puro válido',
    schemaCodigoConvite.safeParse({ codigo: 'ABCD2345' }).success
  );
  testar(
    'schemaCodigoConvite aceita link completo com ?codigo=',
    schemaCodigoConvite.safeParse({
      codigo: 'https://habitus.app/convite.html?codigo=ABCD2345',
    }).success
  );
  testar(
    'schemaCodigoConvite aceita código em minúsculas',
    schemaCodigoConvite.safeParse({ codigo: 'abcd2345' }).success
  );

  const vazio = schemaCodigoConvite.safeParse({ codigo: '   ' });
  testar(
    'schemaCodigoConvite rejeita código vazio com mensagem esperada',
    !vazio.success &&
      vazio.error.issues[0]?.message === 'Cole um link ou código de convite válido'
  );

  const invalido = schemaCodigoConvite.safeParse({ codigo: 'invalido!!' });
  testar(
    'schemaCodigoConvite rejeita código inválido com mensagem esperada',
    !invalido.success &&
      invalido.error.issues[0]?.message === 'Cole um link ou código de convite válido'
  );

  return erros;
}
