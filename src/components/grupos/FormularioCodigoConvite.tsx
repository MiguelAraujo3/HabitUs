'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { extrairCodigo } from '../../rules/codigoConvite';
import { schemaCodigoConvite, type CodigoConviteForm } from '../../schemas/convite';
import { CLASSE_INPUT, classeBotao } from '../ui';
import { Icone } from './Icone';

export function FormularioCodigoConvite() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<CodigoConviteForm>({
    resolver: zodResolver(schemaCodigoConvite),
    defaultValues: { codigo: '' },
  });

  const codigoAtual = watch('codigo');
  const vazio = codigoAtual.trim() === '';

  function aoEnviar(dados: CodigoConviteForm): void {
    const codigo = extrairCodigo(dados.codigo);
    if (codigo) {
      window.location.href = `convite.html?codigo=${encodeURIComponent(codigo)}`;
    }
  }

  return (
    <form className="mt-4 flex flex-col gap-2" onSubmit={handleSubmit(aoEnviar)} noValidate>
      <div className="flex gap-2">
        <label htmlFor="codigo-convite" className="sr-only">
          Código de convite
        </label>
        <input
          id="codigo-convite"
          type="text"
          placeholder="Tenho um código de convite"
          autoCapitalize="none"
          aria-invalid={Boolean(errors.codigo)}
          className={CLASSE_INPUT}
          {...register('codigo')}
        />
        <button
          type="submit"
          disabled={vazio}
          className={classeBotao('secondary', 'padrao', 'shrink-0')}
        >
          Entrar
        </button>
      </div>

      {errors.codigo?.message && (
        <p role="alert" className="flex items-center gap-1.5 text-[13px] font-medium text-danger">
          <Icone nome="AlertCircle" tamanho={15} />
          <span>{errors.codigo.message}</span>
        </p>
      )}
    </form>
  );
}
