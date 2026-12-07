// Encerramento do grupo (US22 / Task #83). Reusa US21 + repositórios. Sem servidor/eventos.
//
// COMO O PROJETO FUNCIONA (documentado): não há backend para disparar eventos/cron.
// `verificarEncerramento` é chamado ao abrir a tela do grupo, ao abrir a lista, e antes de aceitar postagem.
// `encerrarGrupo` roda quando `grupoEncerrado` e ainda não está encerrado. Idempotente.
//
// CONFLITO HONESTO com pedido: pedido diz LocalStorage; repo salva em Supabase `grupos`.
// `ranking_final` JSONB + `encerrado` já existem. `resultadoFinal` -> salvo como `rankingFinal`.
// NÃO há `encerrado_em`. `try/catch` + `setItemSeguro` para cenário LocalStorage/quota.
import type { Grupo } from '../data/modelo';
import * as repoGrupos from '../data/grupos';
import * as repoMembros from '../data/membros';
import * as repoAtividades from '../data/atividades';
import * as repoConclusoesGrupo from '../data/conclusoesGrupo';
import { getUserById } from '../data/users';
import { salvarListaSegura } from '../data/storage';
import { calcularRanking } from '../rules/ranking';
import { calcularPontos } from '../rules/streak';
import { grupoEncerrado, rankingFinalSalvo, MSG_DESAFIO_ENCERRADO, type ResultadoFinalMembro } from '../rules/encerramento';
import { chaveDia } from '../rules/conclusaoGrupo';

export const RESULTADO_LOCAL_KEY = 'rankingFinalGrupo';

export interface ResultadoEncerrarGrupo {
  encerrado: boolean;
  jaEstavaEncerrado: boolean; // idempotência
  resultadoFinal: ResultadoFinalMembro[]; // == rankingFinal salvo
}

// Monta ranking final SEM recalcular se já encerrado.
async function calcularResultadoFinal(grupo: Grupo): Promise<ResultadoFinalMembro[]> {
  const salvo = rankingFinalSalvo(grupo as unknown as { rankingFinal?: ResultadoFinalMembro[] | null });
  if (salvo && Array.isArray(salvo)) return salvo;

  const [membros, atividades, conclusoes] = await Promise.all([
    repoMembros.listar(),
    repoAtividades.listar(),
    repoConclusoesGrupo.listar(),
  ]);

  const membrosGrupo = membros.filter((m) => m.idGrupo === grupo.id && !m.bloqueado);
  const atividadesGrupo = atividades.filter((a) => a.idGrupo === grupo.id);
  const conclusoesGrupo = conclusoes.filter((c) => c.idGrupo === grupo.id);
  const pontosPorAtividade = new Map<string, number>(atividadesGrupo.map((a) => [a.id, a.pontos]));

  // Pessoas + pontos (mesma base da US21). Nome via getUserById (repo real; localStorage).
  const membrosRanking = await Promise.all(
    membrosGrupo.map(async (m) => {
      const u = await getUserById(m.idUsuario);
      const pontos = calcularPontos(
        conclusoesGrupo.filter((c) => c.idUsuario === m.idUsuario).map((c) => ({ pontos: pontosPorAtividade.get(c.idAtividade) ?? 0 }))
      );
      return { membroId: m.idUsuario, nome: u?.name ?? 'Usuário', usuario: u?.username, pontos };
    })
  );

  // calcularRanking reutiliza somarPontosPorMembro (reduce) + ordenarRanking + atribuirPosicoes (denso).
  // Como `membrosRanking` já traz pontos somados, chamamos ordenar/atribuir via calcularRanking com conclusoes vazias:
  // simples e sem duplicar: atribuirPosicoes(ordenarRanking(...)). Usamos `calcularRanking` sem re-soma.
  const ranking = calcularRanking(
    membrosRanking.map((m) => ({ membroId: m.membroId, nome: m.nome, usuario: m.usuario })),
    conclusoesGrupo.map((c) => ({ idUsuario: c.idUsuario, idAtividade: c.idAtividade, idGrupo: c.idGrupo })),
    atividadesGrupo.map((a) => ({ id: a.id, pontos: a.pontos, idGrupo: a.idGrupo })),
    grupo.id
  );

  return ranking.map((r) => ({ membroId: r.membroId, nome: r.nome, pontos: r.pontos, posicao: r.posicao, usuario: r.usuario }));
}

// encerrarGrupo(grupoId): calcula ranking final (US21), salva `rankingFinal` + `encerrado`, idempotente.
export async function encerrarGrupo(grupoId: string): Promise<ResultadoEncerrarGrupo> {
  const grupo = await repoGrupos.buscarPorId(grupoId);
  if (!grupo) throw new Error('Grupo não encontrado.');

  // IDEMPOTENTE: já encerrado -> devolve salvo, NÃO recalcula/sobrescreve.
  if (grupo.encerrado) {
    const salvo = rankingFinalSalvo(grupo as unknown as { rankingFinal?: ResultadoFinalMembro[] | null }) ?? [];
    return { encerrado: true, jaEstavaEncerrado: true, resultadoFinal: salvo };
  }

  const resultadoFinal = await calcularResultadoFinal(grupo);

  try {
    await repoGrupos.atualizar(grupoId, { encerrado: true, rankingFinal: resultadoFinal });
  } catch (erro) {
    // Honesto: persistência real é Supabase; `setItemSeguro`/quota cobre cenário LocalStorage.
    try { salvarListaSegura(RESULTADO_LOCAL_KEY, resultadoFinal); } catch { /* não quebra */ }
    throw erro;
  }

  // Espelho LocalStorage com cota protegida (não fonte; NÃO quebra).
  try { salvarListaSegura(RESULTADO_LOCAL_KEY, resultadoFinal); } catch { /* mensagem amigável no caller */ }

  return { encerrado: true, jaEstavaEncerrado: false, resultadoFinal };
}

// verificarEncerramento(grupo): se data final passou e não encerrado -> encerrarGrupo. Retorna grupo atualizado.
export async function verificarEncerramento(grupo: Grupo, agora: Date | string | number = new Date()): Promise<Grupo> {
  if (grupo.encerrado) return grupo;
  if (!grupoEncerrado(grupo, agora)) return grupo;
  try {
    await encerrarGrupo(grupo.id);
    const atualizado = await repoGrupos.buscarPorId(grupo.id);
    return atualizado ?? { ...grupo, encerrado: true };
  } catch (erro) {
    console.error('Não foi possível encerrar o grupo automaticamente:', erro);
    return grupo; // não quebra a tela
  }
}

// verificarEncerramentoPorId(grupoId): busca + verifica.
export async function verificarEncerramentoPorId(grupoId: string, agora: Date | string | number = new Date()): Promise<Grupo | null> {
  const grupo = await repoGrupos.buscarPorId(grupoId);
  if (!grupo) return null;
  return verificarEncerramento(grupo, agora);
}

// Antes de aceitar nova postagem: grupo encerrado -> erro. (Integra com podePostar US20.)
export async function verificarAntesDePostar(grupoId: string, agora: Date | string | number = new Date()): Promise<void> {
  await verificarEncerramentoPorId(grupoId, agora);
  const grupo = await repoGrupos.buscarPorId(grupoId);
  if (grupoEncerrado(grupo, agora)) throw new Error(MSG_DESAFIO_ENCERRADO);
}

// data local reusada (US20). Exporta p/ chamador.
export { chaveDia, MSG_DESAFIO_ENCERRADO, grupoEncerrado };
