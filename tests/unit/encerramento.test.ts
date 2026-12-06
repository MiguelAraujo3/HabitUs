// Testes US22 / Task #83 — grupoEncerrado + rankingFinalSalvo + reuso US21.
import { grupoEncerrado, rankingFinalSalvo, MSG_DESAFIO_ENCERRADO } from '../../src/rules/encerramento.js';
import { atribuirPosicoes, ordenarRanking } from '../../src/rules/ranking.js';
import { podePostar } from '../../src/rules/conclusaoGrupo.js';

let erros = 0;
function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) { console.log(`  NOT OK: ${nome} ${mensagem}`); erros++; }
  else { console.log(`  OK: ${nome}`); }
}

export async function executarEncerramento(): Promise<number> {
  erros = 0;

  // grupoEncerrado
  testar('grupo null -> false', grupoEncerrado(null) === false);
  testar('encerrado explicito -> true', grupoEncerrado({ encerrado: true }) === true);
  testar('data final no mesmo dia -> ainda NAO encerrado (fim do dia)', grupoEncerrado({ dataFim: '2026-12-05' }, '2026-12-05') === false);
  testar('data final no mesmo dia com horario -> ainda NAO encerrado', grupoEncerrado({ dataFim: '2026-12-05' }, '2026-12-05T23:30:00') === false);
  testar('depois da data final -> encerrado', grupoEncerrado({ dataFim: '2026-12-05' }, '2026-12-06') === true);
  testar('data final passada -> encerrado', grupoEncerrado({ dataInicio: '2026-12-01', dataFim: '2026-12-04' }, '2026-12-05') === true);
  testar('antes do inicio/fim -> nao encerrado', grupoEncerrado({ dataInicio: '2026-12-01', dataFim: '2026-12-31' }, '2026-12-05') === false);
  testar('sem data final -> nao encerra por data', grupoEncerrado({ dataFim: null }, '2027-01-01') === false);
  testar('sem data final vazia -> nao encerra por data', grupoEncerrado({ dataFim: '' }, '2027-01-01') === false);
  testar('encerrado explicito + sem dataFim -> true', grupoEncerrado({ encerrado: true }, '2026-12-05') === true);

  // resultado salvo definitivo
  const salvo = [{ membroId: 'u1', nome: 'Ana', pontos: 10, posicao: 1 }];
  testar('rankingFinalSalvo devolve salvo', rankingFinalSalvo({ rankingFinal: salvo }) === salvo);
  testar('rankingFinalSalvo null -> null', rankingFinalSalvo({ rankingFinal: null }) === null);
  testar('MSG_DESAFIO_ENCERRADO', MSG_DESAFIO_ENCERRADO === 'Este desafio já foi encerrado');

  // reuso US21: empate denso + desempate nome só exibição; todos empatados -> todos 1
  const ranking = atribuirPosicoes(ordenarRanking([{ nome: 'Carla', pontos: 10 }, { nome: 'Ana', pontos: 10 }, { nome: 'Bruno', pontos: 8 }]));
  testar('empate no 1o: 1,1,2', ranking[0].posicao === 1 && ranking[1].posicao === 1 && ranking[2].posicao === 2);
  testar('desempate nome só exibição', ranking[0].nome === 'Ana' && ranking[1].nome === 'Carla');
  const todos = atribuirPosicoes([{ pontos: 0 }, { pontos: 0 }] as Array<{ pontos: number }>);
  testar('grupo sem conclusoes/membros pontos 0 -> todos 1 / vazio ok', todos.every((x) => x.posicao === 1) && atribuirPosicoes([]).length === 0);

  // US20 podePostar integracao US22
  const periodo = { dataInicio: '2026-12-01', dataFim: '2026-12-31', encerrado: true };
  const check = podePostar({ id: 'u1' }, { id: 'a1' }, '2026-12-05', [], periodo);
  testar('podePostar bloqueia grupo encerrado', !check.permitido && check.motivo === MSG_DESAFIO_ENCERRADO);
  const checkFim = podePostar({ id: 'u1' }, { id: 'a1' }, '2026-12-31', [], { dataInicio: '2026-12-01', dataFim: '2026-12-31' });
  testar('dia final ainda aceita postagem', checkFim.permitido === true);
  const checkApos = podePostar({ id: 'u1' }, { id: 'a1' }, '2027-01-01', [], { dataInicio: '2026-12-01', dataFim: '2026-12-31' });
  testar('depois do fim bloqueia', !checkApos.permitido);

  return erros;
}
