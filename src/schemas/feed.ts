import { z } from 'zod';

export const TAMANHO_MAX_POSTAGEM = 500;
export const TAMANHO_MAX_COMENTARIO = 300;

const REGEX_CONTEUDO_VISIVEL = /\S/;

export const schemaNovaPostagem = z.object({
  idHabito: z
    .string({ error: 'Escolha um hábito.' })
    .trim()
    .min(1, 'Escolha um hábito.'),
  texto: z
    .string({ error: 'Escreva o texto da postagem.' })
    .trim()
    .min(1, 'Escreva o texto da postagem.')
    .max(
      TAMANHO_MAX_POSTAGEM,
      `O texto da postagem deve ter no máximo ${TAMANHO_MAX_POSTAGEM} caracteres.`
    )
    .regex(REGEX_CONTEUDO_VISIVEL, 'Escreva o texto da postagem.'),
});

export const schemaEditarPostagem = z.object({
  texto: z
    .string({ error: 'O texto da postagem não pode estar vazio.' })
    .trim()
    .min(1, 'O texto da postagem não pode estar vazio.')
    .max(
      TAMANHO_MAX_POSTAGEM,
      `O texto da postagem deve ter no máximo ${TAMANHO_MAX_POSTAGEM} caracteres.`
    )
    .regex(REGEX_CONTEUDO_VISIVEL, 'O texto da postagem não pode estar vazio.'),
});

export const schemaNovoComentario = z.object({
  texto: z
    .string({ error: 'Escreva um comentário.' })
    .trim()
    .min(1, 'Escreva um comentário.')
    .max(
      TAMANHO_MAX_COMENTARIO,
      `O comentário deve ter no máximo ${TAMANHO_MAX_COMENTARIO} caracteres.`
    )
    .regex(REGEX_CONTEUDO_VISIVEL, 'Escreva um comentário.'),
});

export type DadosNovaPostagemForm = z.infer<typeof schemaNovaPostagem>;
export type DadosEditarPostagemForm = z.infer<typeof schemaEditarPostagem>;
export type DadosNovoComentarioForm = z.infer<typeof schemaNovoComentario>;
