// Testes da sincronização entre abas (src/utils/sincronizacaoHabitos.ts) — executados pelo tests/test-runner.js.
// O Node tem BroadcastChannel, então duas "abas" são dois canais do mesmo nome.

import { criarSincronizacaoDeHabitos } from '../../src/utils/sincronizacaoHabitos.js';

let erros = 0;

function testar(nome, condicao, mensagem = '') {
  if (!condicao) {
    console.log(`  NOT OK: ${nome} ${mensagem}`);
    erros++;
  } else {
    console.log(`  OK: ${nome}`);
  }
}

// A entrega do BroadcastChannel é assíncrona: espera um instante antes de conferir.
const esperar = (ms = 50) => new Promise((resolve) => setTimeout(resolve, ms));

export async function executarSincronizacao() {
  erros = 0;

  let avisosA = 0;
  let avisosB = 0;
  const abaA = criarSincronizacaoDeHabitos(() => avisosA++);
  const abaB = criarSincronizacaoDeHabitos(() => avisosB++);

  abaA.avisar();
  await esperar();
  testar('a outra aba é avisada', avisosB === 1, `avisosB=${avisosB}`);
  testar('quem avisou não é avisado de volta', avisosA === 0, `avisosA=${avisosA}`);

  abaB.avisar();
  await esperar();
  testar('o aviso também funciona no sentido contrário', avisosA === 1, `avisosA=${avisosA}`);

  abaB.encerrar();
  abaA.avisar();
  await esperar();
  testar('aba encerrada não recebe mais avisos', avisosB === 1, `avisosB=${avisosB}`);

  abaA.encerrar();
  return erros;
}
