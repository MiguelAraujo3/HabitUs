// Arquivo: fábrica de schema Zod para validar a edição das configurações do grupo pelo dono.
// Task: S1-47 (gerenciar grupo: alterar data de término e atividades).
// Rubrica: Formulários e validação e Arquitetura Next.js/TS.

import { z } from 'zod';

const REGEX_DATA = /^\d{4}-\d{2}-\d{2}$/;

// Na edição, cada atividade precisa manter seu id original para atualizar a linha existente no banco.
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

// Foi criada como função fábrica (em vez de constante estática) porque os limites válidos de dataFim
// dependem de dois dados dinâmicos: dataInicio do próprio grupo e a data de hoje.
// Receber "hoje" por parâmetro mantém a validação pura e determinística nos testes unitários:
// 1. Confere o formato AAAA-MM-DD.
// 2. Garante que dataFim não seja anterior ao início do grupo.
// 3. Garante que dataFim não seja anterior a hoje (impede encerrar o grupo no passado).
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

// Extrai o tipo TypeScript a partir do retorno da fábrica criarSchemaEdicao.
export type EdicaoGrupo = z.infer<ReturnType<typeof criarSchemaEdicao>>;
