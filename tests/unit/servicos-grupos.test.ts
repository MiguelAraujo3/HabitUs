// Testes do serviço criarNovoGrupo (src/services/grupos.ts) com repositórios mockados.

import { criarGrupo, criarAtividade, criarMembro, type Atividade, type Grupo, type Membro } from '../../src/data/modelo.js';
import { REGEX_CODIGO } from '../../src/rules/codigoConvite.js';
import type { NovoGrupo } from '../../src/schemas/grupo.js';
import { criarNovoGrupo, type RepositoriosGrupo } from '../../src/services/grupos.js';

let erros = 0;

function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) {
    console.log(`  NOT OK: ${nome} ${mensagem}`);
    erros++;
  } else {
    console.log(`  OK: ${nome}`);
  }
}

function dadosValidos(): NovoGrupo {
  return {
    nome: 'Desafio 30 Dias',
    categoria: 'Saúde',
    descricao: 'Beber água e caminhar',
    dataInicio: '2026-12-01',
    dataFim: '2026-12-30',
    atividades: [
      { nome: 'Beber 2L de água', pontos: 3 },
      { nome: 'Caminhar 30 min', pontos: 5 },
    ],
  };
}

interface EstadoMock {
  grupos: Grupo[];
  atividades: Atividade[];
  membros: Membro[];
  gruposExcluidos: string[];
  atividadesExcluidas: string[];
  membrosExcluidos: string[];
  chamadasCriarGrupo: number;
  chamadasCriarAtividade: number;
  chamadasCriarMembro: number;
}

function criarMockRepositorios(opcoes?: {
  falharAtividadeNaChamada?: number;
}): { repositorios: RepositoriosGrupo; estado: EstadoMock } {
  const estado: EstadoMock = {
    grupos: [],
    atividades: [],
    membros: [],
    gruposExcluidos: [],
    atividadesExcluidas: [],
    membrosExcluidos: [],
    chamadasCriarGrupo: 0,
    chamadasCriarAtividade: 0,
    chamadasCriarMembro: 0,
  };

  const repositorios: RepositoriosGrupo = {
    grupos: {
      async criar(dados) {
        estado.chamadasCriarGrupo++;
        const grupo = criarGrupo(dados);
        estado.grupos.push(grupo);
        return grupo;
      },
      async excluir(id) {
        estado.gruposExcluidos.push(id);
        estado.grupos = estado.grupos.filter((g) => g.id !== id);
      },
    },
    atividades: {
      async criar(dados) {
        estado.chamadasCriarAtividade++;
        if (
          opcoes?.falharAtividadeNaChamada !== undefined &&
          estado.chamadasCriarAtividade === opcoes.falharAtividadeNaChamada
        ) {
          throw new Error('falha simulada ao salvar atividade');
        }
        const atividade = criarAtividade(dados);
        estado.atividades.push(atividade);
        return atividade;
      },
      async excluir(id) {
        estado.atividadesExcluidas.push(id);
        estado.atividades = estado.atividades.filter((a) => a.id !== id);
      },
    },
    membros: {
      async criar(dados) {
        estado.chamadasCriarMembro++;
        const membro = criarMembro(dados);
        estado.membros.push(membro);
        return membro;
      },
      async excluir(id) {
        estado.membrosExcluidos.push(id);
        estado.membros = estado.membros.filter((m) => m.id !== id);
      },
    },
  };

  return { repositorios, estado };
}

export async function executarServicosGrupos(): Promise<number> {
  erros = 0;

  // 1. Caminho feliz
  {
    const { repositorios, estado } = criarMockRepositorios();
    const dados = dadosValidos();
    const grupo = await criarNovoGrupo(dados, 'usuario-1', repositorios);

    testar('caminho feliz: salva exatamente 1 grupo', estado.grupos.length === 1);
    testar(
      'caminho feliz: grupo retornado tem idDono, encerrado false e codigoConvite válido',
      grupo.idDono === 'usuario-1' &&
        grupo.encerrado === false &&
        REGEX_CODIGO.test(grupo.codigoConvite),
    );
    testar(
      'caminho feliz: salva todas as N atividades vinculadas ao grupo',
      estado.atividades.length === dados.atividades.length &&
        estado.atividades.every((a) => a.idGrupo === grupo.id),
    );
    testar(
      'caminho feliz: salva 1 membro dono não bloqueado',
      estado.membros.length === 1 &&
        estado.membros[0].idGrupo === grupo.id &&
        estado.membros[0].idUsuario === 'usuario-1' &&
        estado.membros[0].bloqueado === false,
    );
  }

  // 2. Falha ao salvar atividade: desfaz o grupo (e atividades já salvas) e propaga erro
  {
    const { repositorios, estado } = criarMockRepositorios({
      falharAtividadeNaChamada: 2,
    });
    let erroCapturado: Error | null = null;

    try {
      await criarNovoGrupo(dadosValidos(), 'usuario-1', repositorios);
    } catch (erro) {
      erroCapturado = erro instanceof Error ? erro : new Error(String(erro));
    }

    testar(
      'falha na atividade: propaga erro com mensagem em português',
      erroCapturado !== null &&
        erroCapturado.message.includes('Não foi possível concluir a criação do grupo'),
    );
    testar(
      'falha na atividade: desfaz o grupo criado e a atividade anterior',
      estado.grupos.length === 0 &&
        estado.gruposExcluidos.length === 1 &&
        estado.atividades.length === 0 &&
        estado.atividadesExcluidas.length === 1 &&
        estado.membros.length === 0,
    );
  }

  // 3. Dados inválidos: lança erro e não chama nenhum repositório
  {
    const { repositorios, estado } = criarMockRepositorios();
    const invalidos: NovoGrupo = {
      ...dadosValidos(),
      nome: 'AB',
    };
    let lancouErro = false;

    try {
      await criarNovoGrupo(invalidos, 'usuario-1', repositorios);
    } catch {
      lancouErro = true;
    }

    testar('dados inválidos: lança erro de validação', lancouErro);
    testar(
      'dados inválidos: não chama nenhum repositório',
      estado.chamadasCriarGrupo === 0 &&
        estado.chamadasCriarAtividade === 0 &&
        estado.chamadasCriarMembro === 0,
    );
  }

  return erros;
}
