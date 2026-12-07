// Arquivo: serviço de aplicação responsável pelo caso de uso de criação de um novo grupo.
// Task: S1-37 (validar e salvar novo grupo) e S1-38 (gerar código de convite único).
// Rubrica: Supabase, Formulários e validação e Arquitetura Next.js/TS.

import type { DadosNovaAtividade } from '../data/atividades';
import type { DadosNovoGrupo } from '../data/grupos';
import type { DadosNovoMembro } from '../data/membros';
import {
  criarAtividade,
  criarGrupo,
  criarMembro,
  type Atividade,
  type Grupo,
  type Membro,
} from '../data/modelo';
import { gerarCodigoConvite } from '../rules/codigoConvite';
import { schemaNovoGrupo, type NovoGrupo } from '../schemas/grupo';

const MAX_TENTATIVAS_CODIGO = 3;

// Contrato mínimo dos repositórios aceito por injeção de dependência para permitir testes
// unitários em memória sem exigir conexão nem variáveis de ambiente do Supabase.
export interface RepositoriosGrupo {
  grupos: {
    criar: (dados: DadosNovoGrupo) => Promise<Grupo>;
    excluir: (id: string) => Promise<void>;
  };
  atividades: {
    criar: (dados: DadosNovaAtividade) => Promise<Atividade>;
    excluir: (id: string) => Promise<void>;
  };
  membros: {
    criar: (dados: DadosNovoMembro) => Promise<Membro>;
    excluir: (id: string) => Promise<void>;
  };
}

// Carrega os repositórios reais do Supabase sob demanda via import() dinâmico apenas em produção,
// evitando que a simples importação deste serviço em Node dispare a checagem de variáveis de ambiente.
async function obterRepositoriosPadrao(): Promise<RepositoriosGrupo> {
  const [repoGrupos, repoAtividades, repoMembros] = await Promise.all([
    import('../data/grupos'),
    import('../data/atividades'),
    import('../data/membros'),
  ]);

  return {
    grupos: {
      criar: repoGrupos.criar,
      excluir: repoGrupos.excluir,
    },
    atividades: {
      criar: repoAtividades.criar,
      excluir: repoAtividades.excluir,
    },
    membros: {
      criar: repoMembros.criar,
      excluir: repoMembros.excluir,
    },
  };
}

// Extrai uma mensagem legível de uma exceção desconhecida capturada em catch.
function mensagemErro(erro: unknown): string {
  if (erro instanceof Error && erro.message.trim().length > 0) {
    return erro.message;
  }
  return 'erro inesperado';
}

// Detecta colisão na restrição UNIQUE de codigo_convite (código SQLSTATE 23505 no Postgres
// ou termos equivalentes na mensagem de erro retornada pelo banco/dublê de teste).
function ehErroCodigoDuplicado(erro: unknown): boolean {
  if (!(erro instanceof Error)) return false;
  const msg = erro.message.toLowerCase();
  return (
    msg.includes('codigo_convite') ||
    msg.includes('duplicate') ||
    msg.includes('duplicad') ||
    msg.includes('unique') ||
    msg.includes('23505')
  );
}

// Grava o grupo tratando a rara possibilidade de colisão de código de convite:
// 1. Sorteia um código de 8 caracteres com gerarCodigoConvite() e monta o objeto Grupo.
// 2. Tenta inserir na tabela "grupos".
// 3. Se o banco acusar código duplicado, tenta novamente com novo código (até 3 tentativas);
//    qualquer outro erro de banco interrompe imediatamente sem novas tentativas.
async function salvarGrupoComCodigoUnico(
  dados: NovoGrupo,
  idDono: string,
  gruposRepo: RepositoriosGrupo['grupos'],
): Promise<Grupo> {
  for (let tentativa = 1; tentativa <= MAX_TENTATIVAS_CODIGO; tentativa++) {
    const codigoConvite = gerarCodigoConvite();
    const grupoMontado = criarGrupo({
      nome: dados.nome,
      categoria: dados.categoria,
      descricao: dados.descricao,
      dataInicio: dados.dataInicio,
      dataFim: dados.dataFim,
      idDono,
      codigoConvite,
    });

    try {
      return await gruposRepo.criar(grupoMontado);
    } catch (erro) {
      if (ehErroCodigoDuplicado(erro)) {
        if (tentativa < MAX_TENTATIVAS_CODIGO) {
          continue;
        }
        throw new Error('Não foi possível gerar um código de convite único. Tente novamente.');
      }
      throw new Error(`Não foi possível criar o grupo: ${mensagemErro(erro)}`);
    }
  }

  throw new Error('Não foi possível gerar um código de convite único. Tente novamente.');
}

// Compensação manual (rollback): como o cliente HTTP do Supabase faz inserções separadas em
// três tabelas sem transação SQL única no navegador, caso falhe ao criar uma atividade ou o
// membro dono, removemos na ordem inversa (membro -> atividades -> grupo) para não deixar
// registros órfãos ou grupo sem dono no banco.
async function desfazerCriacaoGrupo(
  idGrupo: string,
  atividadesSalvas: Atividade[],
  membroSalvo: Membro | null,
  repositorios: RepositoriosGrupo,
): Promise<void> {
  if (membroSalvo) {
    try {
      await repositorios.membros.excluir(membroSalvo.id);
    } catch {
      // Ignora erro secundário para tentar concluir o restante da limpeza.
    }
  }

  for (const atividade of atividadesSalvas) {
    try {
      await repositorios.atividades.excluir(atividade.id);
    } catch {
      // Ignora erro secundário para tentar concluir o restante da limpeza.
    }
  }

  try {
    await repositorios.grupos.excluir(idGrupo);
  } catch {
    // Ignora erro secundário para preservar o erro original.
  }
}

// Fluxo completo de criação de grupo:
// 1. Revalida os dados com schemaNovoGrupo.parse(dados): mesmo que o formulário já valide na UI,
//    o serviço não confia cegamente no chamador (defesa em profundidade para chamadas diretas/testes
//    e aplicação garantida do .trim()).
// 2. Insere o grupo com código de convite único (salvarGrupoComCodigoUnico).
// 3. Insere cada atividade vinculada ao id do grupo recém-criado, acumulando as salvas.
// 4. Insere o criador como primeiro membro ativo do grupo.
// 5. Se falhar nas etapas 3 ou 4, executa desfazerCriacaoGrupo (rollback) e relança erro amigável.
export async function criarNovoGrupo(
  dados: NovoGrupo,
  idDono: string,
  repositorios?: RepositoriosGrupo,
): Promise<Grupo> {
  const validado = schemaNovoGrupo.parse(dados);
  const repos = repositorios ?? (await obterRepositoriosPadrao());
  const grupoCriado = await salvarGrupoComCodigoUnico(validado, idDono, repos.grupos);

  const atividadesSalvas: Atividade[] = [];
  let membroSalvo: Membro | null = null;

  try {
    for (const item of validado.atividades) {
      const atividade = criarAtividade({
        idGrupo: grupoCriado.id,
        nome: item.nome,
        pontos: item.pontos,
      });
      const salva = await repos.atividades.criar(atividade);
      atividadesSalvas.push(salva);
    }

    const membroDono = criarMembro({
      idGrupo: grupoCriado.id,
      idUsuario: idDono,
      dataEntrada: new Date().toISOString(),
      bloqueado: false,
    });
    membroSalvo = await repos.membros.criar(membroDono);

    return grupoCriado;
  } catch (erro) {
    await desfazerCriacaoGrupo(grupoCriado.id, atividadesSalvas, membroSalvo, repos);
    throw new Error(`Não foi possível concluir a criação do grupo: ${mensagemErro(erro)}`);
  }
}
