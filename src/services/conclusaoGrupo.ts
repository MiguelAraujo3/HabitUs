// postarConclusao (US20 / Task #78-79): valida + salva a conclusão + ponto conta na hora.
// Fonte REAL neste repo: Supabase `conclusoes_grupo` (repoConclusoesGrupo.criar); `foto` = data URL reduzida (TEXT).
// Pontos NÃO são persistidos; quem chama recalcula (calcularPosicoes+calcularPontos) e re-renderiza.
// `salvar` injetável (testes). Espelho localStorage protegido (salvarListaSegura / QuotaExceededError).
import { criarConclusaoGrupo, type ConclusaoGrupo } from '../data/modelo';
import type { DadosNovaConclusaoGrupo } from '../data/conclusoesGrupo';
import { lerLista, salvarListaSegura } from '../data/storage';
import { ErroCotaArmazenamento, isQuotaExceededError } from '../utils/armazenamento';
import {
  podePostar,
  chaveDia,
  type AtividadeParaPontuar,
  type PeriodoAtividade,
  type UsuarioParaPontuar,
} from '../rules/conclusaoGrupo';


export const CONCLUSOES_LOCAL_KEY = 'conclusoesGrupo';

export interface DadosPostarConclusao {
  idGrupo: string;
  idAtividade?: string; // default atividade.id
  foto: string; // data URL reduzida (obrigatória)
  texto?: string; // opcional
}

export type SalvarConclusaoGrupo = (dados: DadosNovaConclusaoGrupo) => Promise<ConclusaoGrupo>;

// `await import` dinâmico: `data/conclusoesGrupo` (-> lib/supabase) só carrega ao salvar de verdade.
// `postarConclusao` testável sem NEXT_PUBLIC_*; `salvar` injetável. (lib/supabase lança no import se faltar env.)
const salvarNoSupabase: SalvarConclusaoGrupo = async (dados) => {
  const repoConclusoesGrupo = await import('../data/conclusoesGrupo');
  return repoConclusoesGrupo.criar(dados);
};

// postarConclusao(usuario, atividade, agora, dados, conclusoesExistentes, periodo, salvar)
// Valida (podePostar + foto), monta ConclusaoGrupo, salva; espelho localStorage seguro; devolve salva.
export async function postarConclusao(
  usuario: UsuarioParaPontuar,
  atividade: AtividadeParaPontuar,
  agora: Date | string | number,
  dados: DadosPostarConclusao,
  conclusoesExistentes: ConclusaoGrupo[] = [],
  periodo?: PeriodoAtividade | null,
  salvar: SalvarConclusaoGrupo = salvarNoSupabase
): Promise<ConclusaoGrupo> {
  const check = podePostar(usuario, atividade, agora, conclusoesExistentes, periodo);
  if (!check.permitido) throw new Error(check.motivo ?? 'Não é permitido postar.');

  const foto = (dados.foto ?? '').trim();
  if (!foto) throw new Error('Foto não anexada (obrigatória).');

  const conclusaoEntrada = criarConclusaoGrupo({
    idGrupo: dados.idGrupo,
    idAtividade: dados.idAtividade ?? atividade.id,
    idUsuario: usuario.id,
    data: chaveDia(agora),
    foto,
    texto: (dados.texto ?? '').trim(),
  });

  const salva = await salvar(conclusaoEntrada);

  // Espelho opcional p/ quota local (não é a fonte da verdade; NÃO quebra se cota estourar).
  try {
    const lista = lerLista<ConclusaoGrupo>(CONCLUSOES_LOCAL_KEY);
    salvarListaSegura(CONCLUSOES_LOCAL_KEY, [...lista, salva]);
  } catch {
    // espelho local falhou; a fonte real (Supabase) já gravou. Sem quebrar.
  }

  return salva;
}

// Variante que persiste NO LocalStorage (US original) com setItem em try/catch + QuotaExceededError.
// NÃO é usada como fonte pela US19; mantida p/ contrato/cenário local. `salvar` injetável não se aplica.
export async function postarConclusaoLocalStorage(
  usuario: UsuarioParaPontuar,
  atividade: AtividadeParaPontuar,
  agora: Date | string | number,
  dados: DadosPostarConclusao,
  conclusoesExistentes: ConclusaoGrupo[] = [],
  periodo?: PeriodoAtividade | null
): Promise<ConclusaoGrupo> {
  const check = podePostar(usuario, atividade, agora, conclusoesExistentes, periodo);
  if (!check.permitido) throw new Error(check.motivo ?? 'Não é permitido postar.');
  const foto = (dados.foto ?? '').trim();
  if (!foto) throw new Error('Foto não anexada (obrigatória).');

  const conclusao: ConclusaoGrupo = criarConclusaoGrupo({
    idGrupo: dados.idGrupo,
    idAtividade: dados.idAtividade ?? atividade.id,
    idUsuario: usuario.id,
    data: chaveDia(agora),
    foto,
    texto: (dados.texto ?? '').trim(),
  });

  const lista = lerLista<ConclusaoGrupo>(CONCLUSOES_LOCAL_KEY);
  const ok = salvarListaSegura(CONCLUSOES_LOCAL_KEY, [...lista, conclusao]);
  if (!ok) {
    throw new ErroCotaArmazenamento(
      'Não foi possível salvar: armazenamento local cheio. Remova dados ou use uma imagem menor.'
    );
  }
  return conclusao;
}

// Helper p/ converter qualquer erro em mensagem amigável (quota etc.).
export function mensagemErroConclusao(erro: unknown): string {
  if (isQuotaExceededError(erro)) return 'Armazenamento cheio. Tente uma foto menor.';
  if (erro instanceof Error && erro.message.trim()) return erro.message;
  return 'Não foi possível publicar. Tente novamente.';
}
