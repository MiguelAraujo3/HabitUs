// Testes da regra pura podePostar + postarConclusao (US20 / Task #79) — sem Supabase real.
import type { ConclusaoGrupo } from '../../src/data/modelo.js';
import { chaveDia, podePostar } from '../../src/rules/conclusaoGrupo.js';
import { postarConclusao } from '../../src/services/conclusaoGrupo.js';
import { isQuotaExceededError } from '../../src/utils/armazenamento.js';
import { validarFoto } from '../../src/utils/imagem.js';

let erros = 0;
function testar(nome: string, condicao: boolean, mensagem = ''): void {
  if (!condicao) { console.log(`  NOT OK: ${nome} ${mensagem}`); erros++; }
  else { console.log(`  OK: ${nome}`); }
}

const usuario = { id: 'u1' };
const atividade = { id: 'a1', pontos: 5 };
const periodo = { dataInicio: '2026-12-01', dataFim: '2026-12-31' };

function conclusao(parcial: Partial<ConclusaoGrupo>): ConclusaoGrupo {
  return {
    id: 'c1', idGrupo: 'g1', idAtividade: 'a1', idUsuario: 'u1',
    data: '2026-12-05', foto: null, texto: '', ...parcial,
  };
}

export async function executarConclusaoGrupo(): Promise<number> {
  erros = 0;

  // chaveDia local (AAAA-MM-DD), NÃO intervalo de 24h
  testar('chaveDia usa data local AAAA-MM-DD', chaveDia('2026-12-05T23:30:00') === '2026-12-05');
  testar(
    'mesmo dia local (23:59 e 00:01) -> mesma chave, não 24h',
    chaveDia('2026-12-05T23:59:00') === chaveDia('2026-12-05T00:01:00'),
  );

  // podePostar permitido dentro do período e sem concluir hoje
  testar('dentro do período e não concluída hoje -> permitido', podePostar(usuario, atividade, '2026-12-05', [], periodo).permitido);

  // não antes do início
  testar('antes do início -> não permitido', podePostar(usuario, atividade, '2026-11-30', [], periodo).codigo === 'ATIVIDADE_NAO_COMECOU');
  // não depois do fim
  testar('depois do fim -> não permitido', podePostar(usuario, atividade, '2027-01-01', [], periodo).codigo === 'ATIVIDADE_TERMINOU');
  // primeiro e último dia valem
  testar('no dia de início -> permitido', podePostar(usuario, atividade, '2026-12-01', [], periodo).permitido);
  testar('no dia de fim -> permitido', podePostar(usuario, atividade, '2026-12-31', [], periodo).permitido);

  // uma vez por dia por atividade por usuário (data local)
  const jaFeito = [conclusao({ data: '2026-12-05', idAtividade: 'a1', idUsuario: 'u1' })];
  testar('já concluída hoje por este usuário -> não permitido', podePostar(usuario, atividade, '2026-12-05', jaFeito, periodo).codigo === 'ATIVIDADE_JA_CONCLUIDA_HOJE');
  testar('já concluída hoje mas OUTRO dia -> permitido', podePostar(usuario, atividade, '2026-12-06', jaFeito, periodo).permitido);
  testar('já concluída hoje mas OUTRO usuário -> permitido', podePostar({ id: 'u2' }, atividade, '2026-12-05', jaFeito, periodo).permitido);
  testar('já concluída hoje mas OUTRA atividade -> permitido', podePostar(usuario, { id: 'a2' }, '2026-12-05', jaFeito, periodo).permitido);
  testar('mesma chave local mesmo com horário diferente -> não permitido', podePostar(usuario, atividade, '2026-12-05T23:00:00', [conclusao({ data: '2026-12-05' })], periodo).codigo === 'ATIVIDADE_JA_CONCLUIDA_HOJE');

  // usuário/atividade
  testar('sem usuário -> não permitido', podePostar(null, atividade, '2026-12-05', [], periodo).codigo === 'USUARIO_NAO_LOGADO');
  testar('atividade inexistente -> não permitido', podePostar(usuario, null, '2026-12-05', [], periodo).codigo === 'ATIVIDADE_NAO_ENCONTRADA');

  // postarConclusao: valida + salva (salvar injetado) + ponto conta na hora por recalcular no caller
  let salvou: ConclusaoGrupo | null = null;
  const salva = await postarConclusao(
    usuario, atividade, '2026-12-05',
    { idGrupo: 'g1', idAtividade: 'a1', foto: 'data:image/jpeg;base64,XXX', texto: '  feito  ' },
    [], periodo,
    async (dados) => { salvou = { ...dados, foto: dados.foto ?? null, texto: dados.texto ?? '' } as ConclusaoGrupo; return salvou; },
  );
  testar('postarConclusao salva conclusão', salva.idAtividade === 'a1' && salva.idUsuario === 'u1');
  testar('data local AAAA-MM-DD', salva.data === '2026-12-05');
  testar('foto obrigatória (data URL)', salva.foto === 'data:image/jpeg;base64,XXX');
  testar('texto opcional trim', salva.texto === 'feito');
  testar('chamou salvar', salvou !== null);

  // erros claros
  let erroFoto = '';
  try { await postarConclusao(usuario, atividade, '2026-12-05', { idGrupo: 'g1', foto: '' }, [], periodo, async (d) => d as ConclusaoGrupo); }
  catch (e) { erroFoto = e instanceof Error ? e.message : ''; }
  testar('foto não anexada -> erro', erroFoto.includes('Foto não anexada'));

  let erroDia = '';
  try { await postarConclusao(usuario, atividade, '2026-12-05', { idGrupo: 'g1', foto: 'x' }, jaFeito, periodo, async (d) => d as ConclusaoGrupo); }
  catch (e) { erroDia = e instanceof Error ? e.message : ''; }
  testar('já concluída hoje -> erro', erroDia.includes('já concluída hoje'));

  let erroInicio = '';
  try { await postarConclusao(usuario, atividade, '2026-11-30', { idGrupo: 'g1', foto: 'x' }, [], periodo, async (d) => d as ConclusaoGrupo); }
  catch (e) { erroInicio = e instanceof Error ? e.message : ''; }
  testar('antes do início -> erro', erroInicio.includes('ainda não começou'));

  let erroFim = '';
  try { await postarConclusao(usuario, atividade, '2027-01-01', { idGrupo: 'g1', foto: 'x' }, [], periodo, async (d) => d as ConclusaoGrupo); }
  catch (e) { erroFim = e instanceof Error ? e.message : ''; }
  testar('depois do fim -> erro', erroFim.includes('já terminou'));

  // validarFoto: obrigatória + não-imagem
  testar('sem arquivo -> foto obrigatória', !validarFoto(null).ok);
  testar('não-imagem -> erro', !validarFoto({ type: 'application/pdf' } as File).ok);
  testar('imagem -> ok', validarFoto({ type: 'image/png' } as File).ok);

  // isQuotaExceededError
  testar('QuotaExceededError detectado', isQuotaExceededError({ name: 'QuotaExceededError' }) && isQuotaExceededError({ code: 22 }));

  return erros;
}
