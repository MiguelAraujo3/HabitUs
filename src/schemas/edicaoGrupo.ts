import { z } from 'zod';

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

const schemaAtividadeEdicao = z.object({
  id: z.string({ error: 'ID da atividade é obrigatório' }),
  nome: z
    .string({ error: 'Nome da atividade é obrigatório' })
    .trim()
    .min(1, 'Nome da atividade é obrigatório')
    .max(60, 'Nome da atividade deve ter no máximo 60 caracteres'),
  pontos: z
    .number({ error: 'Pontuação deve ser um número inteiro de 1 a 10' })
    .int('Pontuação deve ser um número inteiro')
    .min(1, 'Pontuação deve ser no mínimo 1')
    .max(10, 'Pontuação deve ser no máximo 10'),
});

export function criarSchemaEdicao(dataInicio: string, hoje: string) {
  return z.object({
    dataFim: z
      .string({ error: 'Data de término é obrigatória' })
      .regex(REGEX_DATA, 'Data de término deve estar no formato AAAA-MM-DD')
      .refine((dataFim) => dataFim >= dataInicio, {
        message: 'Data de término deve ser igual ou posterior à data de início',
      })
      .refine((dataFim) => dataFim >= hoje, {
        message: 'Data de término não pode ser anterior a hoje',
      }),
    atividades: z
      .array(schemaAtividadeEdicao, { error: 'Adicione pelo menos uma atividade' })
      .min(1, 'Adicione pelo menos uma atividade'),
  });
}

export type EdicaoGrupo = z.infer<ReturnType<typeof criarSchemaEdicao>>;
