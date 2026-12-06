// Regra PURA da conclusão de atividade de grupo (US20 / Task #79).
// "Cada pessoa só pontua uma vez por atividade por dia."
// "Não permitir postar antes do início da atividade nem depois do fim."
// Data LOCAL 'AAAA-MM-DD' (paraChave), NÃO intervalo de 24h. Nada aqui toca DOM/storage/relógio escondido.
import type { ConclusaoGrupo } from '../data/modelo';
import { paraChave } from '../utils/datas';
import { statusDoPeriodo } from '../utils/periodo';

const RE_DIA_LOCAL = /^\d{4}-\d{2}-\d{2}$/;

export interface UsuarioParaPontuar {
  id: string;
}

export interface AtividadeParaPontuar {
  id: string;
  idGrupo?: string;
  pontos?: number;
  // Opcional por atividade; repo real não tem por atividade -> cai no período do grupo.
  dataInicio?: string | null;
  dataFim?: string | null;
}

export interface PeriodoAtividade {
  dataInicio?: string | null; // do GRUPO (repo tem só no grupo)
  dataFim?: string | null;
  encerrado?: boolean | null; // US22: grupo já encerrado -> bloqueia
}

export type CodigoPodePostar =
  | 'USUARIO_NAO_LOGADO'
  | 'ATIVIDADE_NAO_ENCONTRADA'
  | 'ATIVIDADE_NAO_COMECOU'
  | 'ATIVIDADE_TERMINOU'
  | 'ATIVIDADE_JA_CONCLUIDA_HOJE'
  | 'FOTO_NAO_ANEXADA';

export interface ResultadoPodePostar {
  permitido: boolean;
  motivo?: string; // mensagem clara p/ usuário
  codigo?: CodigoPodePostar;
}

// Chave do dia local (AAAA-MM-DD). Reusa utils/datas (NÃO toISOString; fuso/DST local).
export function chaveDia(agora: Date | string | number = new Date()): string {
  // Número / Date -> data local. `paraChave` usa getters locais (NÃO toISOString).
  if (typeof agora !== 'string') return paraChave(new Date(agora));

  const s = agora.trim();
  // String que JÁ é dia local AAAA-MM-DD: NÃO reinterpretar como UTC (`new Date('AAAA-MM-DD')` = UTC 00:00).
  if (RE_DIA_LOCAL.test(s)) return s;

  // ISO com hora / Z / offset (ex.: '2026-12-05T23:30:00', '2026-12-05T00:00:00.000Z'): converte p/ data LOCAL.
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return paraChave(d);

  return s; // fallback honesto
}

// `agora` -> chave local; `dataInicio/dataFim` em AAAA-MM-DD comparável como texto.
function dataInicioDe(atividade: AtividadeParaPontuar, periodo?: PeriodoAtividade | null): string | null {
  return atividade.dataInicio ?? periodo?.dataInicio ?? null;
}
function dataFimDe(atividade: AtividadeParaPontuar, periodo?: PeriodoAtividade | null): string | null {
  return atividade.dataFim ?? periodo?.dataFim ?? null;
}

// podePostar(usuario, atividade, agora, ...) -> { permitido, motivo }.
// - usuário logado; atividade existe;
// - NÃO antes do início; NÃO depois do fim (atividade ?? período do grupo; statusDoPeriodo);
// - NÃO já concluída hoje por este usuário nesta atividade (data LOCAL AAAA-MM-DD).
// `conclusoesExistentes` = conclusoes_grupo (já persistidas). `periodo` = grupo.
// (foto é validada à parte em validarFoto/postarConclusao.)
export function podePostar(
  usuario: UsuarioParaPontuar | null | undefined,
  atividade: AtividadeParaPontuar | null | undefined,
  agora: Date | string | number,
  conclusoesExistentes: ConclusaoGrupo[] = [],
  periodo?: PeriodoAtividade | null
): ResultadoPodePostar {
  if (!usuario || !usuario.id) {
    return { permitido: false, motivo: 'Você precisa estar conectado.', codigo: 'USUARIO_NAO_LOGADO' };
  }
  if (!atividade || !atividade.id) {
    return { permitido: false, motivo: 'Atividade não encontrada.', codigo: 'ATIVIDADE_NAO_ENCONTRADA' };
  }

  const hoje = chaveDia(agora);
  const inicio = dataInicioDe(atividade, periodo);
  const fim = dataFimDe(atividade, periodo);

  // Não postar antes do início
  if (inicio && hoje < inicio) {
    return { permitido: false, motivo: 'Atividade ainda não começou.', codigo: 'ATIVIDADE_NAO_COMECOU' };
  }
  // US22: grupo já encerrado -> "Este desafio já foi encerrado"
  if (periodo?.encerrado || (atividade as { encerrado?: boolean }).encerrado) {
    return { permitido: false, motivo: 'Este desafio já foi encerrado', codigo: 'ATIVIDADE_TERMINOU' };
  }
  // Não postar depois do fim
  if (fim && hoje > fim) {
    return { permitido: false, motivo: 'Atividade já terminou.', codigo: 'ATIVIDADE_TERMINOU' };
  }
  // Reforço por status do período (mesma função do app) quando há início+fim
  if (inicio && fim) {
    const status = statusDoPeriodo(inicio, fim, hoje);
    if (status === 'nao-iniciado') return { permitido: false, motivo: 'Atividade ainda não começou.', codigo: 'ATIVIDADE_NAO_COMECOU' };
    if (status === 'encerrado') return { permitido: false, motivo: 'Atividade já terminou.', codigo: 'ATIVIDADE_TERMINOU' };
  }

  // Uma vez por dia (LOCAL): mesmo usuário + mesma atividade + mesma data local
  const jaConcluiu = conclusoesExistentes.some(
    (c) => c.idAtividade === atividade.id && c.idUsuario === usuario.id && c.data === hoje
  );
  if (jaConcluiu) {
    return { permitido: false, motivo: 'Atividade já concluída hoje por este usuário.', codigo: 'ATIVIDADE_JA_CONCLUIDA_HOJE' };
  }

  return { permitido: true };
}
