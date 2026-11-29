// Testes das regras do hábito (src/rules/habito.ts) — executados pelo tests/test-runner.js.
// São funções puras: não usam relógio, localStorage nem Supabase (a data de hoje entra como argumento).

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CATEGORIA_PADRAO,
  ROTULOS_CATEGORIA,
  TAMANHO_MAX_DESCRICAO,
  TAMANHO_MAX_NOME,
  categoriaValida,
  chaveCategoria,
  montarAlteracoesDeEdicao,
  validarCampos,
} from '../../src/rules/habito.js';

let erros = 0;

function testar(nome, condicao, mensagem = '') {
  if (!condicao) {
    console.log(`  NOT OK: ${nome} ${mensagem}`);
    erros++;
  } else {
    console.log(`  OK: ${nome}`);
  }
}

const HOJE = '2026-11-28';
const ONTEM = '2026-11-27';

// Hábito de exemplo (os campos que não importam ao teste ficam fixos)
function criarHabitoDeTeste(frequencia, extras = {}) {
  return {
    id: 'h1',
    idUsuario: 'u1',
    nome: 'Beber água',
    categoria: 'saude',
    descricao: 'Dois litros',
    frequencia,
    dataCriacao: '2026-11-01',
    ativo: true,
    ...extras,
  };
}

const DIARIA = { tipo: 'diaria' };
const SEG_QUA_SEX = { tipo: 'dias-semana', dias: [1, 3, 5] };

// ---------- validarCampos ----------
function testarValidarCampos() {
  console.log('--- validarCampos ---');
  const valido = { nome: 'Correr', categoria: 'esportes', descricao: 'Cinco km' };

  testar('campos válidos não geram erro', Object.keys(validarCampos(valido)).length === 0);
  testar('descrição vazia é válida', Object.keys(validarCampos({ ...valido, descricao: '' })).length === 0);

  testar('nome vazio gera erro', typeof validarCampos({ ...valido, nome: '' }).nome === 'string');
  testar(
    `nome com ${TAMANHO_MAX_NOME} caracteres é válido`,
    validarCampos({ ...valido, nome: 'a'.repeat(TAMANHO_MAX_NOME) }).nome === undefined
  );
  const erroNomeGrande = validarCampos({ ...valido, nome: 'a'.repeat(TAMANHO_MAX_NOME + 1) }).nome;
  testar(
    `nome com ${TAMANHO_MAX_NOME + 1} caracteres gera erro com o limite`,
    typeof erroNomeGrande === 'string' && erroNomeGrande.includes(String(TAMANHO_MAX_NOME))
  );

  testar('categoria vazia gera erro', typeof validarCampos({ ...valido, categoria: '' }).categoria === 'string');
  testar('categoria fora da lista gera erro', typeof validarCampos({ ...valido, categoria: 'viagens' }).categoria === 'string');
  testar(
    'categoria "constructor" (propriedade herdada) gera erro',
    typeof validarCampos({ ...valido, categoria: 'constructor' }).categoria === 'string'
  );
  testar(
    'rótulo no lugar da chave gera erro',
    typeof validarCampos({ ...valido, categoria: 'Saúde' }).categoria === 'string'
  );

  testar(
    `descrição com ${TAMANHO_MAX_DESCRICAO} caracteres é válida`,
    validarCampos({ ...valido, descricao: 'a'.repeat(TAMANHO_MAX_DESCRICAO) }).descricao === undefined
  );
  testar(
    `descrição com ${TAMANHO_MAX_DESCRICAO + 1} caracteres gera erro`,
    typeof validarCampos({ ...valido, descricao: 'a'.repeat(TAMANHO_MAX_DESCRICAO + 1) }).descricao === 'string'
  );

  const varios = validarCampos({ nome: '', categoria: '', descricao: 'a'.repeat(TAMANHO_MAX_DESCRICAO + 1) });
  testar(
    'vários campos inválidos geram um erro para cada um',
    Object.keys(varios).sort().join(',') === 'categoria,descricao,nome'
  );
}

// ---------- categorias ----------
function testarCategorias() {
  console.log('--- categorias ---');
  const chaves = Object.keys(ROTULOS_CATEGORIA);

  testar('a lista tem 11 categorias', chaves.length === 11, `tem ${chaves.length}`);
  testar('"outros" é a última categoria (a do select) e a padrão', chaves.at(-1) === CATEGORIA_PADRAO);
  testar('todo rótulo é um texto não vazio', Object.values(ROTULOS_CATEGORIA).every((r) => typeof r === 'string' && r.length > 0));

  testar('categoriaValida aceita uma chave da lista', categoriaValida('sono'));
  testar('categoriaValida recusa texto fora da lista', !categoriaValida('viagens'));
  testar('categoriaValida recusa valor que não é texto', !categoriaValida(undefined) && !categoriaValida(3) && !categoriaValida(null));

  testar('chaveCategoria mantém uma chave válida', chaveCategoria('financas') === 'financas');
  testar('chaveCategoria troca chave desconhecida por "outros"', chaveCategoria('viagens') === 'outros');
  testar('chaveCategoria troca valor que não é texto por "outros"', chaveCategoria(undefined) === 'outros' && chaveCategoria(42) === 'outros');
  testar('chaveCategoria não aceita propriedade herdada ("toString")', chaveCategoria('toString') === 'outros');

  // O CHECK do banco precisa ter as mesmas chaves e os mesmos limites do código.
  const sql = readFileSync(join(import.meta.dirname, '../../supabase/migrations/002_habitos.sql'), 'utf-8');
  const trecho = sql.match(/ck_habitos_categoria CHECK \(categoria IN \(([^)]*)\)/);
  const chavesNoSql = trecho ? [...trecho[1].matchAll(/'([^']+)'/g)].map((m) => m[1]) : [];
  testar(
    'as categorias do CHECK do SQL 002 são as mesmas de ROTULOS_CATEGORIA',
    chavesNoSql.slice().sort().join(',') === chaves.slice().sort().join(','),
    `SQL: ${chavesNoSql.join(',')}`
  );
  testar('o limite do nome no SQL 002 é o mesmo do código', sql.includes(`char_length(nome) <= ${TAMANHO_MAX_NOME}`));
  testar('o limite da descrição no SQL 002 é o mesmo do código', sql.includes(`char_length(descricao) <= ${TAMANHO_MAX_DESCRICAO}`));
}

// ---------- montarAlteracoesDeEdicao ----------
function testarEdicaoSemRecorde() {
  console.log('--- edição: hábito sem recorde ---');
  const habito = criarHabitoDeTeste(DIARIA);
  const r = montarAlteracoesDeEdicao(
    habito,
    0,
    { nome: 'Beber mais água', categoria: 'alimentacao', descricao: 'Três litros' },
    HOJE
  );

  testar('não devolve erro', !('erro' in r));
  const a = r.alteracoes ?? {};
  testar('muda o nome', a.nome === 'Beber mais água');
  testar('muda a categoria', a.categoria === 'alimentacao');
  testar('muda a descrição', a.descricao === 'Três litros');
  testar('não mexe na frequência quando não há dias', !('frequencia' in a));

  const semNome = montarAlteracoesDeEdicao(habito, 0, { descricao: 'x' }, HOJE).alteracoes ?? {};
  testar('sem nome informado, mantém o nome do hábito', semNome.nome === 'Beber água');
  testar('sem categoria informada, mantém a categoria do hábito', semNome.categoria === 'saude');

  const categoriaRuim = montarAlteracoesDeEdicao(habito, 0, { nome: 'N', categoria: 'viagens', descricao: '' }, HOJE).alteracoes ?? {};
  testar('categoria desconhecida vira "outros"', categoriaRuim.categoria === 'outros');
}

function testarEdicaoComRecorde() {
  console.log('--- edição: hábito com recorde ---');
  const habito = criarHabitoDeTeste(DIARIA);
  const r = montarAlteracoesDeEdicao(
    habito,
    5,
    { nome: 'Outro nome', categoria: 'estudos', descricao: 'Nova descrição' },
    HOJE
  );

  testar('não devolve erro', !('erro' in r));
  const a = r.alteracoes ?? {};
  testar('só a descrição muda', Object.keys(a).join(',') === 'descricao' && a.descricao === 'Nova descrição');
  testar('nome e categoria não entram nas alterações', !('nome' in a) && !('categoria' in a));
}

function testarEdicaoDosDias() {
  console.log('--- edição: troca de dias ---');
  const habito = criarHabitoDeTeste(SEG_QUA_SEX);

  const troca = montarAlteracoesDeEdicao(habito, 0, { descricao: 'd', dias: [5, 2, 0] }, HOJE);
  testar('troca por 3 dias diferentes é aceita', !('erro' in troca));
  const freq = troca.alteracoes?.frequencia;
  testar('os dias novos ficam em ordem', freq?.tipo === 'dias-semana' && freq.dias.join(',') === '0,2,5');
  testar(
    'os dias antigos viram um período do histórico valendo até ontem',
    freq?.historico?.length === 1 && freq.historico[0].ate === ONTEM && freq.historico[0].dias.join(',') === '1,3,5'
  );

  const comRecorde = montarAlteracoesDeEdicao(habito, 7, { descricao: 'd', dias: [0, 2, 4] }, HOJE);
  testar(
    'com recorde, os dias ainda podem ser trocados',
    !('erro' in comRecorde) && comRecorde.alteracoes?.frequencia?.dias?.join(',') === '0,2,4'
  );
  testar('com recorde, nome e categoria continuam fora', !('nome' in (comRecorde.alteracoes ?? {})));

  const igual = montarAlteracoesDeEdicao(habito, 0, { descricao: 'd', dias: [5, 3, 1] }, HOJE);
  testar(
    'dias iguais aos atuais (em outra ordem) não criam histórico',
    !('erro' in igual) && igual.alteracoes?.frequencia === habito.frequencia
  );

  const quantidade = montarAlteracoesDeEdicao(habito, 0, { descricao: 'd', dias: [1, 2] }, HOJE);
  testar(
    'quantidade diferente de dias gera erro',
    'erro' in quantidade && quantidade.erro.includes('exatamente 3 dias'),
    JSON.stringify(quantidade)
  );

  const repetidos = montarAlteracoesDeEdicao(habito, 0, { descricao: 'd', dias: [1, 1, 2] }, HOJE);
  testar('dias repetidos geram erro', 'erro' in repetidos);

  const foraDoIntervalo = montarAlteracoesDeEdicao(habito, 0, { descricao: 'd', dias: [1, 2, 7] }, HOJE);
  testar('dia fora de 0 a 6 gera erro', 'erro' in foraDoIntervalo);

  const diaria = montarAlteracoesDeEdicao(criarHabitoDeTeste(DIARIA), 0, { descricao: 'd', dias: [1, 2, 3] }, HOJE);
  testar(
    'hábito diário não tem dias para trocar',
    'erro' in diaria && diaria.erro.includes('dias da semana'),
    JSON.stringify(diaria)
  );

  const vezes = montarAlteracoesDeEdicao(criarHabitoDeTeste({ tipo: 'vezes-semana', vezes: 3 }), 0, { descricao: 'd', dias: [1, 2, 3] }, HOJE);
  testar('hábito de vezes por semana não tem dias para trocar', 'erro' in vezes);
}

function testarEdicaoNaoAlteraOHabito() {
  console.log('--- edição: não altera o hábito recebido ---');
  const habito = criarHabitoDeTeste({ tipo: 'dias-semana', dias: [1, 3, 5] });
  const antes = JSON.stringify(habito);
  montarAlteracoesDeEdicao(habito, 0, { nome: 'Novo', categoria: 'sono', descricao: 'd', dias: [0, 2, 4] }, HOJE);
  testar('o objeto do hábito continua igual', JSON.stringify(habito) === antes);
}

// Executa todos os testes acima.
export async function executarHabito() {
  testarValidarCampos();
  testarCategorias();
  testarEdicaoSemRecorde();
  testarEdicaoComRecorde();
  testarEdicaoDosDias();
  testarEdicaoNaoAlteraOHabito();
  return erros;
}
