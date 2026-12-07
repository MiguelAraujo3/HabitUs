import { z } from 'zod';

export const schemaLogin = z.object({
  email: z.email('e-mail inválido.'),
  senha: z.string().min(1, 'Informe sua senha.'),
});

export const schemaCadastro = z
  .object({
    name: z.string().trim().min(1, 'Informe seu nome.').max(100, 'O nome deve ter no máximo 100 caracteres.'),
    email: z.email('E-mail inválido.'),
    username: z
      .string()
      .min(3, 'O usuário precisa ter pelo menos 3 caracteres.')
      .max(30, 'O usuário pode ter no máximo 30 caracteres.')
      .regex(/^[a-zA-Z0-9_]+$/, 'Use apenas letras, números ou _.'),
    password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres.'),
    confirmacao: z.string(),
  })
  .refine((d) => d.password === d.confirmacao, {
    message: 'As senhas não coincidem.',
    path: ['confirmacao'],
  });

export type DadosLogin = z.infer<typeof schemaLogin>;
export type DadosCadastro = z.infer<typeof schemaCadastro>;