import { z } from 'zod';
import { CATEGORIAS } from '../data/categorias';

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

export const schemaAtividade = z.object({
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

export const schemaNovoGrupo = z
  .object({
    nome: z
      .string({ error: 'Nome do grupo é obrigatório' })
      .trim()
      .min(3, 'Nome do grupo deve ter pelo menos 3 caracteres')
      .max(50, 'Nome do grupo deve ter no máximo 50 caracteres'),
    categoria: z
      .string({ error: 'Categoria é obrigatória' })
      .min(1, 'Categoria é obrigatória')
      .refine((valor) => CATEGORIAS.includes(valor), {
        message: 'Selecione uma categoria válida',
      }),
    descricao: z
      .string()
      .max(200, 'Descrição deve ter no máximo 200 caracteres')
      .optional(),
    dataInicio: z
      .string({ error: 'Data de início é obrigatória' })
      .regex(REGEX_DATA, 'Data de início deve estar no formato AAAA-MM-DD'),
    dataFim: z
      .string({ error: 'Data de término é obrigatória' })
      .regex(REGEX_DATA, 'Data de término deve estar no formato AAAA-MM-DD'),
    atividades: z
      .array(schemaAtividade, { error: 'Adicione pelo menos uma atividade' })
      .min(1, 'Adicione pelo menos uma atividade')
      .max(10, 'Máximo de 10 atividades por grupo'),
  })
  .refine((dados) => dados.dataFim >= dados.dataInicio, {
    message: 'Data de término deve ser igual ou posterior à data de início',
    path: ['dataFim'],
  });

export type NovoGrupo = z.infer<typeof schemaNovoGrupo>;
