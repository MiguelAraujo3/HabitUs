// Testes US21 / Task #81 — ranking puro (src/rules/ranking.ts).
import { somarPontosPorMembro, ordenarRanking, atribuirPosicoes, calcularRanking, calcularPosicoes } from '../../src/rules/ranking.js';

let erros = 0;
function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) { console.log(`  NOT OK: ${nome} ${mensagem}`); erros++; }
  else { console.log(`  OK: ${nome}`); }
}

const membros = [
  { membroId: 'u1', nome: 'Ana' },
  { membroId: 'u2', nome: 'Bruno' },
  { membroId: 'u3', nome: 'Carla' },
];
const atividades = [{ id: 'a1', pontos: 5 }, { id: 'a2', pontos: 3 }];

export async function executarRanking(): Promise<number> {
  erros = 0;

  // somarPontosPorMembro usa reduce; membros sem conclusão -> 0
  const conclusoes = [
    { idUsuario: 'u1', idAtividade: 'a1', idGrupo: 'g1' }, // +5
    { idUsuario: 'u1', idAtividade: 'a2', idGrupo: 'g1' }, // +3
    { idUsuario: 'u2', idAtividade: 'a1', idGrupo: 'g1' }, // +5
    { idUsuario: 'u2', idAtividade: 'a1', idGrupo: 'OUTRO' }, // ignorado por idGrupo
    { idUsuario: 'uX', idAtividade: 'a1', idGrupo: 'g1' }, // não-membro ignorado (não está na base)
  ];
  const somado = somarPontosPorMembro(membros, conclusoes, atividades, 'g1');
  testar('u1 soma 5+3=8', somado.find((m) => m.membroId === 'u1')?.pontos === 8);
  testar('u2 só conta grupo atual -> 5', somado.find((m) => m.membroId === 'u2')?.pontos === 5);
  testar('membro sem conclusão -> 0', somado.find((m) => m.membroId === 'u3')?.pontos === 0);
  testar('não muta membros', membros.length === 3);

  // pontos da conclusão, se vierem
  const somadoExplicito = somarPontosPorMembro([{ membroId: 'u1', nome: 'Ana' }], [{ idUsuario: 'u1', pontos: 7, idGrupo: 'g1' }], [], 'g1');
  testar('usa conclusao.pontos se informado', somadoExplicito[0].pontos === 7);

  // ordenarRanking: pontos desc; desempate alfabético SÓ exibição; não muta
  const lista = [{ nome: 'Carla', pontos: 10 }, { nome: 'Ana', pontos: 10 }, { nome: 'Bruno', pontos: 8 }];
  const ord = ordenarRanking(lista);
  testar('ordena por pontos desc', ord[2].pontos === 8);
  testar('empate: nome alfabético só exibição', ord[0].nome === 'Ana' && ord[1].nome === 'Carla');
  testar('não muta lista', lista[0].nome === 'Carla');

  // atribuirPosicoes: empate DENSO 1,1,2
  const p = atribuirPosicoes([{ pontos: 10 }, { pontos: 10 }, { pontos: 8 }] as Array<{ pontos: number }>);
  testar('10,10,8 -> 1,1,2', p[0].posicao === 1 && p[1].posicao === 1 && p[2].posicao === 2);
  // todos empatados -> todos 1
  const todos = atribuirPosicoes([{ pontos: 3 }, { pontos: 3 }, { pontos: 3 }] as Array<{ pontos: number }>);
  testar('todos empatados -> todos 1º', todos.every((x) => x.posicao === 1));
  // todos 0 -> todos 1
  const zeros = atribuirPosicoes([{ pontos: 0 }, { pontos: 0 }] as Array<{ pontos: number }>);
  testar('membros sem pontos -> todos 1º', zeros.every((x) => x.posicao === 1));

  // calcularRanking integra
  const ranking = calcularRanking(membros, conclusoes, atividades, 'g1');
  testar('calcularRanking 8,5,0 -> 1,2,3', ranking[0].posicao === 1 && ranking[1].posicao === 2 && ranking[2].posicao === 3);
  testar('calcularRanking u1 1º', ranking[0].membroId === 'u1' && ranking[0].pontos === 8);

  // calcularPosicoes (US19) continua
  testar('calcularPosicoes denso', calcularPosicoes([{ pontos: 1 }, { pontos: 1 }, { pontos: 0 }]).map((x) => x.posicao).join(',') === '1,1,2');

  // S1-49: excluir uma conclusão desconta pontos sozinho (ranking derivado); testa remoção de conclusão.
  {
    const comExclusao = somarPontosPorMembro(membros, conclusoes, atividades, 'g1');
    const conclusaoRemovida = conclusoes.find((c) => c.idUsuario === 'u1' && c.idAtividade === 'a1')!;
    const semExclusao = somarPontosPorMembro(membros, conclusoes.filter((c) => c !== conclusaoRemovida), atividades, 'g1');
    const pontosCom = comExclusao.find((m) => m.membroId === 'u1')?.pontos ?? 0;
    const pontosSem = semExclusao.find((m) => m.membroId === 'u1')?.pontos ?? 0;
    testar('remover conclusao desconta pontos sozinho', pontosSem === pontosCom - 5);
  }

  return erros;
}
