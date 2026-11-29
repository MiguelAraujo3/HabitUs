// Regras puras do hábito: validação dos campos (nome, categoria, descrição) e o que pode mudar
// na edição. Nada aqui lê o relógio (a data de hoje entra como argumento) nem mexe no DOM,
// no localStorage ou no Supabase. A validação da frequência fica em rules/frequencia.ts.
import type { Habito } from '../types/habito';
import { trocarDiasDaSemana, validarTrocaDeDias } from './frequencia';

export const TAMANHO_MAX_NOME = 60;
export const TAMANHO_MAX_DESCRICAO = 200;
export const CATEGORIA_PADRAO = 'outros';

// Lista fixa de categorias: chave (o que é gravado no hábito) -> rótulo (o que aparece na tela).
// A ordem é a do select do formulário. As mesmas chaves estão no CHECK da tabela habitos
// (supabase/migrations/002_habitos.sql): ao criar uma categoria, atualize os dois lugares.
export const ROTULOS_CATEGORIA: Readonly<Record<string, string>> = {
  saude: 'Saúde',
  esportes: 'Esportes e exercícios',
  estudos: 'Estudos',
  leitura: 'Leitura',
  alimentacao: 'Alimentação',
  sono: 'Sono',
  mental: 'Bem-estar mental',
  financas: 'Finanças',
  organizacao: 'Organização e produtividade',
  hobbies: 'Hobbies e criatividade',
  outros: 'Outros',
};

export type CampoComErro = 'nome' | 'categoria' | 'descricao';
export type ErrosCampos = Partial<Record<CampoComErro, string>>;

// Na edição, só estes campos podem mudar. A frequência só muda nos hábitos de "dias da semana",
// e só os dias (na mesma quantidade): "dias" são os dias novos.
export interface DadosEdicao {
  nome?: string;
  categoria?: string;
  descricao: string;
  dias?: number[];
}

export type AlteracoesHabito = Partial<Pick<Habito, 'nome' | 'categoria' | 'descricao' | 'frequencia'>>;

// Ou a mensagem de erro, ou as alterações que devem ser gravadas.
export type ResultadoEdicao = { erro: string } | { alteracoes: AlteracoesHabito };

// A chave é de uma categoria da lista fixa?
export function categoriaValida(categoria: unknown): boolean {
  return typeof categoria === 'string' && Object.hasOwn(ROTULOS_CATEGORIA, categoria);
}

// Categoria válida (um valor estranho, vindo do storage ou do banco, cai em "outros").
export function chaveCategoria(categoria: unknown): string {
  return typeof categoria === 'string' && categoriaValida(categoria) ? categoria : CATEGORIA_PADRAO;
}

// Valida nome, categoria e descrição. Devolve { campo: mensagem } (vazio = tudo certo).
// A frequência é validada à parte, por validarFrequencia (src/rules/frequencia.ts).
export function validarCampos({
  nome,
  categoria,
  descricao,
}: {
  nome: string;
  categoria: string;
  descricao: string;
}): ErrosCampos {
  const erros: ErrosCampos = {};
  if (!nome) {
    erros.nome = 'Informe o nome do hábito.';
  } else if (nome.length > TAMANHO_MAX_NOME) {
    erros.nome = `O nome deve ter até ${TAMANHO_MAX_NOME} caracteres.`;
  }
  if (!categoriaValida(categoria)) {
    erros.categoria = 'Escolha uma categoria.';
  }
  if (descricao.length > TAMANHO_MAX_DESCRICAO) {
    erros.descricao = `A descrição deve ter até ${TAMANHO_MAX_DESCRICAO} caracteres.`;
  }
  return erros;
}

// Decide o que a edição grava, a partir do hábito salvo e do recorde dele:
// - A descrição sempre pode mudar.
// - Se o hábito já tem recorde (maior que zero), nome e categoria não mudam.
// - Os dias só podem ser trocados por outros, na mesma quantidade, nos hábitos de "dias da
//   semana", e a troca vale a partir de hoje (veja trocarDiasDaSemana em rules/frequencia.ts).
// Não altera o hábito recebido. Quem chama busca o hábito e o recorde e grava o resultado.
export function montarAlteracoesDeEdicao(
  habito: Habito,
  recorde: number,
  { nome, categoria, descricao, dias }: DadosEdicao,
  chaveHoje: string
): ResultadoEdicao {
  const alteracoes: AlteracoesHabito = { descricao };

  if (recorde === 0) {
    alteracoes.nome = nome ?? habito.nome;
    alteracoes.categoria = chaveCategoria(categoria ?? habito.categoria);
  }

  if (dias !== undefined) {
    if (habito.frequencia.tipo !== 'dias-semana') {
      return { erro: 'Só os hábitos de "dias da semana" têm dias para trocar.' };
    }
    const erroDias = validarTrocaDeDias(habito.frequencia, dias);
    if (erroDias) return { erro: erroDias };
    alteracoes.frequencia = trocarDiasDaSemana(habito.frequencia, dias, chaveHoje);
  }

  return { alteracoes };
}
