// Testes unitários do utilitário de prefixo de caminho (src/lib/basePath.ts).

import { BASE_PATH, comBasePath } from '../../src/lib/basePath.js';

let erros = 0;

function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) {
    console.log(`  NOT OK: ${nome} ${mensagem}`);
    erros++;
  } else {
    console.log(`  OK: ${nome}`);
  }
}

export async function executarBasePath(): Promise<number> {
  erros = 0;

  testar(
    'sem prefixo mantém caminho com barra inicial',
    comBasePath('/images/logo.png', '') === '/images/logo.png'
  );
  testar(
    'sem prefixo adiciona barra inicial quando ausente',
    comBasePath('images/logo.png', '') === '/images/logo.png'
  );
  testar(
    'com prefixo /HabitUs adiciona basePath ao caminho',
    comBasePath('/images/logo.png', '/HabitUs') === '/HabitUs/images/logo.png'
  );
  testar(
    'com prefixo /HabitUs normaliza ausência de barra inicial',
    comBasePath('images/logo.png', '/HabitUs') === '/HabitUs/images/logo.png'
  );
  testar(
    'remove barra final redundante do basePath',
    comBasePath('/index.html', '/HabitUs/') === '/HabitUs/index.html'
  );
  testar(
    'remove múltiplas barras finais do basePath',
    comBasePath('/images/favicon.png', '/HabitUs///') === '/HabitUs/images/favicon.png'
  );
  testar(
    'mantém raiz com basePath',
    comBasePath('/', '/HabitUs') === '/HabitUs/'
  );
  testar(
    'normaliza caminho vazio para raiz com basePath',
    comBasePath('', '/HabitUs') === '/HabitUs/'
  );
  testar(
    'usa BASE_PATH do ambiente por padrão',
    comBasePath('/habitos') === `${BASE_PATH}/habitos`
  );

  return erros;
}
