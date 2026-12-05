'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  schemaNovaPostagem,
  TAMANHO_MAX_POSTAGEM,
  type DadosNovaPostagemForm,
} from '../../schemas/feed';
import type { Habito } from '../../types/habito';

export interface FormularioNovaPostagemProps {
  habitos: Habito[];
  aoPublicar: (idHabito: string, texto: string) => Promise<void>;
  aoVoltar: () => void;
}

export function FormularioNovaPostagem({
  habitos,
  aoPublicar,
  aoVoltar,
}: FormularioNovaPostagemProps) {
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<DadosNovaPostagemForm>({
    resolver: zodResolver(schemaNovaPostagem),
    defaultValues: { idHabito: '', texto: '' },
  });

  const textoDigitado = watch('texto') ?? '';

  async function aoEnviar(dados: DadosNovaPostagemForm): Promise<void> {
    setErroEnvio(null);
    try {
      await aoPublicar(dados.idHabito, dados.texto);
      aoVoltar();
    } catch (erro) {
      console.error(erro);
      const mensagem =
        erro instanceof Error && erro.message.trim().length > 0
          ? erro.message
          : 'Não foi possível publicar. Tente novamente.';
      setErroEnvio(mensagem);
    }
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div className="relative flex items-center justify-center rounded-xl bg-white px-4 py-3 shadow-sm">
        <button
          type="button"
          onClick={aoVoltar}
          className="absolute left-4 cursor-pointer text-base font-medium text-blue-600 hover:underline"
        >
          ← Voltar
        </button>
        <h2 className="text-sm font-semibold">Nova postagem</h2>
      </div>

      <form onSubmit={handleSubmit(aoEnviar)} noValidate className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="campo-habito" className="text-sm font-medium">
            Hábito
          </label>
          <select
            id="campo-habito"
            {...register('idHabito')}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          >
            <option value="">Selecione um hábito</option>
            {habitos.map((habito) => (
              <option key={habito.id} value={habito.id}>
                {habito.nome}
              </option>
            ))}
          </select>
          {errors.idHabito && (
            <p role="alert" className="text-sm text-red-700">
              {errors.idHabito.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="campo-texto" className="text-sm font-medium">
              Texto
            </label>
            <span className="text-xs tabular-nums text-gray-500">
              {textoDigitado.length}/{TAMANHO_MAX_POSTAGEM}
            </span>
          </div>
          <textarea
            id="campo-texto"
            rows={5}
            maxLength={TAMANHO_MAX_POSTAGEM}
            placeholder="Como foi hoje?"
            {...register('texto')}
            className="w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
          {errors.texto && (
            <p role="alert" className="text-sm text-red-700">
              {errors.texto.message}
            </p>
          )}
        </div>

        <p className="rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
          Postar não marca o hábito como cumprido. Para registrar, vá em{' '}
          <Link href="/habitos" className="underline">
            Hábitos
          </Link>
          .
        </p>

        {erroEnvio && (
          <p role="alert" className="text-sm text-red-700">
            {erroEnvio}
          </p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full cursor-pointer rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-60"
        >
          {isSubmitting ? 'Publicando...' : 'Publicar'}
        </button>
      </form>
    </section>
  );
}
