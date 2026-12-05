import { z } from 'zod';
import { extrairCodigo } from '../rules/codigoConvite';

export const schemaCodigoConvite = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, 'Cole um link ou código de convite válido')
    .refine((valor) => extrairCodigo(valor) !== null, {
      message: 'Cole um link ou código de convite válido',
    }),
});

export type CodigoConviteForm = z.infer<typeof schemaCodigoConvite>;
