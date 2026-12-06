// Consultas compostas da camada de dados para as telas de grupos (US19).
// Junta repositórios (grupos, membros, atividades, conclusões) num único objeto
// pronto para a UI. Regra de ranking é pura (src/rules/ranking.ts). Sem lógica de UI.
import type { Atividade, ConclusaoGrupo, Grupo, Membro } from './modelo';
import * as repoGrupos from './grupos';
import * as repoMembros from './membros';
import * as repoAtividades from './atividades';
import * as repoConclusoesGrupo from './conclusoesGrupo';
import { getUserById } from './users';
import { calcularPosicoes } from '../rules/ranking';
import { calcularPontos } from '../rules/streak';
import { statusDoPeriodo, type StatusPeriodo } from '../utils/periodo';
import { grupoEncerrado } from '../rules/encerramento';
import { hoje, paraChave } from '../utils/datas';

// Pessoa do grupo com pontos; "voce"/"dono" facilitam a UI. "posicao" é preenchida no ranking.
export interface PessoaGrupo {
  idUsuario: string;
  nome: string;
  usuario: string;
  pontos: number;
  voce: boolean;
  dono: boolean;
}

// Atividade do grupo + se o usuário atual já a concluiu hoje.
export interface AtividadeGrupo {
  id: string;
  nome: string;
  pontos: number;
  feitoHoje: boolean;
}

// Cartão da lista "meus grupos" (Task #73): nome, categoria, minha posição, prazo.
export interface MeuGrupo {
  id: string;
  nome: string;
  categoria: string;
  dataInicio: string;
  dataFim: string;
  quantidadeMembros: number;
  minhaPosicao: number | null;
  status: StatusPeriodo;
}

// Tela do grupo (Task #74/#75).
export interface GrupoCompleto {
  grupo: Grupo;
  atividades: AtividadeGrupo[];
  pessoas: PessoaGrupo[];
  conclusoes: ConclusaoGrupo[];
  quantidadeMembros: number;
  souDono: boolean;
  souMembro: boolean;
  donoUsername: string;
  donoNome: string;
  status: StatusPeriodo;
}

// Usuário mínimo para nomear; cai em rótulos neutros quando o usuário não existe no localStorage.
async function nomearUsuario(idUsuario: string): Promise<{ nome: string; usuario: string }> {
  const usuario = await getUserById(idUsuario);
  return {
    nome: usuario?.name ?? 'Usuário',
    usuario: usuario?.username ?? `usuario-${idUsuario.slice(0, 8)}`,
  };
}

// Monta as pessoas do grupo (membros não bloqueados) com pontos somados das conclusões.
async function montarPessoas(
  membrosGrupo: Membro[],
  atividadesGrupo: Atividade[],
  conclusoesGrupo: ConclusaoGrupo[],
  idDono: string,
  idUsuarioAtual: string | null
): Promise<PessoaGrupo[]> {
  const pontosPorAtividade = new Map<string, number>(atividadesGrupo.map((a) => [a.id, a.pontos]));

  return Promise.all(
    membrosGrupo
      .filter((m) => !m.bloqueado)
      .map(async (m) => {
        const { nome, usuario } = await nomearUsuario(m.idUsuario);
        const pontos = calcularPontos(
          conclusoesGrupo
            .filter((c) => c.idUsuario === m.idUsuario)
            .map((c) => ({ pontos: pontosPorAtividade.get(c.idAtividade) ?? 0 }))
        );
        return {
          idUsuario: m.idUsuario,
          nome,
          usuario,
          pontos,
          voce: idUsuarioAtual !== null && m.idUsuario === idUsuarioAtual,
          dono: m.idUsuario === idDono,
        };
      })
  );
}

// Posição no ranking (com empate, sem pular) da pessoa informada; null se não há como posicionar.
function posicaoDaPessoa(pessoas: PessoaGrupo[], idUsuario: string | null): number | null {
  if (idUsuario === null) return null;
  const ranqueadas = calcularPosicoes(pessoas);
  const eu = ranqueadas.find((p) => p.idUsuario === idUsuario);
  return eu ? eu.posicao : null;
}

// Task #72/#73: grupos dos quais sou membro (não bloqueado), com minha posição e prazo.
export async function listarMeusGrupos(idUsuario: string | null): Promise<MeuGrupo[]> {
  if (idUsuario === null) return [];

  const [grupos, membros, atividades, conclusoes] = await Promise.all([
    repoGrupos.listar(),
    repoMembros.listar(),
    repoAtividades.listar(),
    repoConclusoesGrupo.listar(),
  ]);

  const meusIds = new Set(
    membros
      .filter((m) => m.idUsuario === idUsuario && !m.bloqueado)
      .map((m) => m.idGrupo)
  );

  let meusGrupos = grupos.filter((g) => meusIds.has(g.id));

  // US22: sem servidor/eventos -> verificar encerramento ao abrir a lista (data final passou -> encerrarGrupo, idempotente).
  try {
    const { verificarEncerramento } = await import('../services/encerramentoGrupo');
    meusGrupos = await Promise.all(meusGrupos.map((g) => verificarEncerramento(g)));
  } catch (erro) {
    console.error('Não foi possível verificar encerramento dos grupos:', erro);
  }

  const cartas = await Promise.all(
    meusGrupos.map(async (grupo): Promise<MeuGrupo> => {
      const membrosGrupo = membros.filter((m) => m.idGrupo === grupo.id);
      const atividadesGrupo = atividades.filter((a) => a.idGrupo === grupo.id);
      const conclusoesGrupo = conclusoes.filter((c) => c.idGrupo === grupo.id);

      const pessoas = await montarPessoas(membrosGrupo, atividadesGrupo, conclusoesGrupo, grupo.idDono, idUsuario);

      return {
        id: grupo.id,
        nome: grupo.nome,
        categoria: grupo.categoria,
        dataInicio: grupo.dataInicio,
        dataFim: grupo.dataFim,
        quantidadeMembros: membrosGrupo.filter((m) => !m.bloqueado).length,
        minhaPosicao: posicaoDaPessoa(pessoas, idUsuario),
        status: grupoEncerrado(grupo) ? 'encerrado' : statusDoPeriodo(grupo.dataInicio, grupo.dataFim),
      };
    })
  );

  return cartas;
}

// Task #74/#75: grupo completo por id + membros + atividades + ranking + conclusões. null se não existe.
export async function carregarGrupoCompleto(
  idGrupo: string,
  idUsuarioAtual: string | null
): Promise<GrupoCompleto | null> {
  const grupo = await repoGrupos.buscarPorId(idGrupo);
  if (!grupo) return null;

  const [membros, atividades, conclusoes] = await Promise.all([
    repoMembros.listar(),
    repoAtividades.listar(),
    repoConclusoesGrupo.listar(),
  ]);

  const membrosGrupo = membros.filter((m) => m.idGrupo === idGrupo);
  const atividadesGrupo = atividades.filter((a) => a.idGrupo === idGrupo);
  const conclusoesGrupo = conclusoes.filter((c) => c.idGrupo === idGrupo);

  const pessoas = await montarPessoas(membrosGrupo, atividadesGrupo, conclusoesGrupo, grupo.idDono, idUsuarioAtual);

  const chaveHoje = paraChave(hoje());
  const atividadesUI: AtividadeGrupo[] = atividadesGrupo.map((a) => ({
    id: a.id,
    nome: a.nome,
    pontos: a.pontos,
    feitoHoje:
      idUsuarioAtual !== null &&
      conclusoesGrupo.some(
        (c) => c.idAtividade === a.id && c.idUsuario === idUsuarioAtual && c.data === chaveHoje
      ),
  }));

  const membrosAtivos = membrosGrupo.filter((m) => !m.bloqueado);
  const dono = await nomearUsuario(grupo.idDono);

  return {
    grupo,
    atividades: atividadesUI,
    pessoas,
    conclusoes: conclusoesGrupo,
    quantidadeMembros: membrosAtivos.length,
    souDono: idUsuarioAtual !== null && grupo.idDono === idUsuarioAtual,
    souMembro:
      idUsuarioAtual !== null && membrosAtivos.some((m) => m.idUsuario === idUsuarioAtual),
    donoUsername: dono.usuario,
    donoNome: dono.nome,
    status: grupoEncerrado(grupo) ? 'encerrado' : statusDoPeriodo(grupo.dataInicio, grupo.dataFim),
  };
}
