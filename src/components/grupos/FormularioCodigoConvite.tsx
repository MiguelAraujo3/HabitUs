// Arquivo: formulário compacto na página de grupos para entrar usando código ou link de convite.
// Task: C-3 (lista de grupos em React com campo de código) e S1-54 (entrada por convite).
// Rubrica: Formulários e validação, Componentes React e Gerência de estado.

// Client Component pois usa useForm, zodResolver, watch e redirecionamento por window.location.
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { extrairCodigo } from '../../rules/codigoConvite';
import { appPath } from '../../utils/appPath';
import { schemaCodigoConvite, type CodigoConviteForm } from '../../schemas/convite';
import { CLASSE_INPUT, classeBotao } from '../ui';
import { Icone } from './Icone';

// Valida o código/link digitado antes de navegar para a tela de convite:
// 1. Conecta schemaCodigoConvite ao useForm via zodResolver.
// 2. Observa o campo com watch('codigo') para manter o botão "Entrar" desabilitado enquanto vazio.
// 3. No submit aprovado (handleSubmit -> aoEnviar), normaliza com extrairCodigo e abre a rota de convite.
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

  // Handler do submit: extrai apenas os 8 caracteres normalizados mesmo se o usuário colou um link inteiro.
  function aoEnviar(dados: CodigoConviteForm): void {
    const codigo = extrairCodigo(dados.codigo);
    if (codigo) {
      window.location.href = appPath(`/convite/?codigo=${encodeURIComponent(codigo)}`);
    }
  }

  return (
    // Evento submit tratado por handleSubmit(aoEnviar); se inválido, errors.codigo exibe o alerta abaixo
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
