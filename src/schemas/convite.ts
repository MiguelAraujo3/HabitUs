// Arquivo: schema Zod para validação do campo de código ou link de convite na listagem de grupos.
// Task: C-3 (lista de grupos em React com campo de código) e S1-54 (entrada por convite).
// Rubrica: Formulários e validação.

import { z } from 'zod';
import { extrairCodigo } from '../rules/codigoConvite';

// Reaproveita a regra pura extrairCodigo dentro de .refine para aceitar tanto o código puro
// de 8 caracteres quanto uma URL completa de convite colada pelo usuário, sem duplicar regex.
export const schemaCodigoConvite = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, 'Cole um link ou código de convite válido')
    .refine((valor) => extrairCodigo(valor) !== null, {
      message: 'Cole um link ou código de convite válido',
    }),
});

// Tipo inferido do schema usado para tipar o useForm em FormularioCodigoConvite.
export type CodigoConviteForm = z.infer<typeof schemaCodigoConvite>;
