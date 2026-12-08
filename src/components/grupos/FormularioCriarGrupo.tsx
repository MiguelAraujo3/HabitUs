// Arquivo: formulário completo de criação de grupo com React Hook Form, Zod e lista dinâmica de atividades.
// Task: C-1 (conversão da tela Criar Grupo para React) e S1-37 (validação e salvamento do grupo).
// Rubrica: Formulários e validação, Componentes React e Gerência de estado.

// Client Component pois usa hooks (useState, useEffect, useForm, useFieldArray, Controller, useAutenticacao)
// e redireciona o navegador após salvar no Supabase.
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm, type FieldErrors } from 'react-hook-form';
import { useAutenticacao } from '../../contexts/AuthContext';
import { schemaNovoGrupo, type NovoGrupo } from '../../schemas/grupo';
import { criarNovoGrupo } from '../../services/grupos';
import { hoje, paraChave } from '../../utils/datas';
import { appPath } from '../../utils/appPath';
import { CLASSE_INPUT, juntar } from '../ui';
import { GradeCategorias } from './GradeCategorias';
import { Icone } from './Icone';
import { StepperPontos } from './StepperPontos';

const PONTOS_INICIAIS = 3;
const CLASSE_ERRO = 'mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-danger';

// Percorre a estrutura de erros do React Hook Form (campos simples + array de atividades)
// e devolve uma lista plana de textos para exibir o alerta de resumo no topo do formulário.
function coletarMensagensErro(errors: FieldErrors<NovoGrupo>): string[] {
  const mensagens: string[] = [];

  if (errors.nome?.message) mensagens.push(errors.nome.message);
  if (errors.categoria?.message) mensagens.push(errors.categoria.message);
  if (errors.dataInicio?.message) mensagens.push(errors.dataInicio.message);
  if (errors.dataFim?.message) mensagens.push(errors.dataFim.message);
  if (errors.descricao?.message) mensagens.push(errors.descricao.message);

  const erroListaAtividades = errors.atividades?.message ?? errors.atividades?.root?.message;
  if (erroListaAtividades) mensagens.push(erroListaAtividades);

  if (Array.isArray(errors.atividades)) {
    for (let i = 0; i < errors.atividades.length; i++) {
      const item = errors.atividades[i];
      if (!item) continue;
      if (item.nome?.message) mensagens.push(`Atividade ${i + 1}: ${item.nome.message}`);
      if (item.pontos?.message) mensagens.push(`Atividade ${i + 1}: ${item.pontos.message}`);
    }
  }

  return mensagens;
}

// Gerencia estado, validação e envio da criação de grupo:
// 1. Conecta schemaNovoGrupo ao useForm via zodResolver (mode: 'onTouched' valida ao sair do campo).
// 2. Controla a lista dinâmica de atividades com useFieldArray (append/remove sem perder textos digitados).
// 3. Preenche dataInicio como hoje dentro de useEffect para evitar erro de hidratação SSR vs cliente.
// 4. No submit validado (handleSubmit -> aoEnviar), chama criarNovoGrupo e navega para a página do grupo.
export function FormularioCriarGrupo() {
  const { usuario } = useAutenticacao();
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setFocus,
    watch,
    formState: { errors },
  } = useForm<NovoGrupo>({
    resolver: zodResolver(schemaNovoGrupo),
    mode: 'onTouched',
    defaultValues: {
      nome: '',
      categoria: '',
      descricao: '',
      dataInicio: '',
      dataFim: '',
      atividades: [{ nome: '', pontos: PONTOS_INICIAIS }],
    },
  });

  // useFieldArray gera um id único por linha (field.id) e expõe append/remove sincronizados ao form.
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'atividades',
  });

  // Define a data local apenas após montar no cliente: se paraChave(hoje()) rodasse em defaultValues,
  // o servidor (em UTC) e o navegador (em fuso local) poderiam gerar datas diferentes na hidratação.
  useEffect(() => {
    setValue('dataInicio', paraChave(hoje()), { shouldValidate: false });
  }, [setValue]);

  // watch observa dataInicio em tempo real para atualizar o atributo min do campo "Fim".
  const dataInicioAtual = watch('dataInicio');
  const mensagensResumo = coletarMensagensErro(errors);
  const erroAtividades = errors.atividades?.message ?? errors.atividades?.root?.message;

  // Handler do clique em "Adicionar atividade":
  // 1. Insere nova linha com pontuação inicial padrão (3) via append.
  // 2. Usa setTimeout(..., 0) para aguardar o React montar o novo <input> antes de chamar setFocus.
  function adicionarAtividade(): void {
    const novoIndice = fields.length;
    append({ nome: '', pontos: PONTOS_INICIAIS });
    setTimeout(() => {
      setFocus(`atividades.${novoIndice}.nome`);
    }, 0);
  }

  // Handler do submit (só é chamado por handleSubmit depois que o zodResolver aprova todos os campos):
  // 1. Confere se há usuário autenticado no AuthContext.
  // 2. Trava o botão via estado "enviando" e chama o serviço criarNovoGrupo.
  // 3. Em caso de sucesso, redireciona para a página do grupo; se falhar, exibe erroEnvio.
  async function aoEnviar(dados: NovoGrupo): Promise<void> {
    setErroEnvio(null);

    if (!usuario) {
      setErroEnvio('Você precisa estar conectado para criar um grupo.');
      return;
    }

    setEnviando(true);
    try {
      const grupoCriado = await criarNovoGrupo(dados, usuario.id);
      window.location.assign(appPath(`/grupo/?id=${encodeURIComponent(grupoCriado.id)}`));
    } catch (erro) {
      const mensagem =
        erro instanceof Error && erro.message.trim().length > 0
          ? erro.message
          : 'Não foi possível criar o grupo. Tente novamente.';
      setErroEnvio(mensagem);
    } finally {
      setEnviando(false);
    }
  }

  return (
    // Evento submit passa por handleSubmit(aoEnviar); noValidate desliga balões nativos do navegador
    <form id="form-grupo" className="mt-5 space-y-6" noValidate onSubmit={handleSubmit(aoEnviar)}>
      {mensagensResumo.length > 0 && (
        <div
          id="resumo-erros"
          role="alert"
          className="rounded-[12px] border border-danger/30 bg-danger-tint p-3.5 text-[14px] text-danger"
        >
          <p className="flex items-center gap-2 font-semibold">
            <Icone nome="AlertCircle" tamanho={16} />
            Revise os campos antes de continuar:
          </p>
          <ul className="mt-1.5 list-disc space-y-0.5 pl-5 text-[13px]">
            {/* .map() renderiza cada mensagem consolidada de validação */}
            {mensagensResumo.map((mensagem, indice) => (
              <li key={`${indice}-${mensagem}`}>{mensagem}</li>
            ))}
          </ul>
        </div>
      )}

      {erroEnvio && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[12px] border border-danger/30 bg-danger-tint p-3.5 text-[14px] font-medium text-danger"
        >
          <Icone nome="AlertCircle" tamanho={16} />
          <span>{erroEnvio}</span>
        </div>
      )}

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="nome-grupo" className="text-[15px] font-medium">
            Nome do grupo
          </label>
        </div>
        <input
          id="nome-grupo"
          type="text"
          className={juntar(CLASSE_INPUT, errors.nome && 'border-danger')}
          placeholder="Ex.: Movimento 30 Dias"
          aria-invalid={Boolean(errors.nome)}
          {...register('nome')}
        />
        {errors.nome?.message && (
          <p role="alert" className={CLASSE_ERRO}>
            <Icone nome="AlertCircle" tamanho={15} />
            {errors.nome.message}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="mb-2 text-[15px] font-medium">Categoria</legend>
        <div id="grade-categorias" aria-invalid={Boolean(errors.categoria)}>
          {/* Controller adapta GradeCategorias (botões customizados sem input nativo) ao React Hook Form */}
          <Controller
            control={control}
            name="categoria"
            render={({ field }) => (
              <GradeCategorias
                valor={field.value}
                aoMudar={(rotulo) => {
                  field.onChange(rotulo);
                  field.onBlur();
                }}
              />
            )}
          />
        </div>
        {errors.categoria?.message && (
          <p role="alert" className={CLASSE_ERRO}>
            <Icone nome="AlertCircle" tamanho={15} />
            {errors.categoria.message}
          </p>
        )}
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="inicio" className="text-[15px] font-medium">
              Início
            </label>
          </div>
          <input
            id="inicio"
            type="date"
            className={juntar(CLASSE_INPUT, errors.dataInicio && 'border-danger')}
            aria-invalid={Boolean(errors.dataInicio)}
            {...register('dataInicio')}
          />
          {errors.dataInicio?.message && (
            <p role="alert" className={CLASSE_ERRO}>
              <Icone nome="AlertCircle" tamanho={15} />
              {errors.dataInicio.message}
            </p>
          )}
        </div>
        <div className="space-y-1.5">
          <div className="flex items-baseline justify-between">
            <label htmlFor="fim" className="text-[15px] font-medium">
              Fim
            </label>
          </div>
          <input
            id="fim"
            type="date"
            className={juntar(CLASSE_INPUT, errors.dataFim && 'border-danger')}
            min={dataInicioAtual || undefined}
            aria-invalid={Boolean(errors.dataFim)}
            {...register('dataFim')}
          />
          {errors.dataFim?.message && (
            <p role="alert" className={CLASSE_ERRO}>
              <Icone nome="AlertCircle" tamanho={15} />
              {errors.dataFim.message}
            </p>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="descricao" className="text-[15px] font-medium">
            Descrição (opcional)
          </label>
        </div>
        <textarea
          id="descricao"
          rows={3}
          className={juntar(CLASSE_INPUT, 'py-3 leading-6', errors.descricao && 'border-danger')}
          aria-invalid={Boolean(errors.descricao)}
          {...register('descricao')}
        />
        {errors.descricao?.message && (
          <p role="alert" className={CLASSE_ERRO}>
            <Icone nome="AlertCircle" tamanho={15} />
            {errors.descricao.message}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="mb-2 text-[15px] font-medium">Atividades e pontos</legend>
        <ul id="lista-atividades" className="space-y-2">
          {/* fields.map() renderiza cada atividade usando key={field.id} (e NUNCA o índice):
              se a key fosse o índice, apagar uma linha do meio faria o React reaproveitar o DOM
              errado e misturar valores/foco entre as atividades restantes */}
          {fields.map((field, indice) => {
            const erroNome = errors.atividades?.[indice]?.nome?.message;
            const erroPontos = errors.atividades?.[indice]?.pontos?.message;
            return (
              <li key={field.id} className="rounded-[14px] bg-surface p-3">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    className={juntar(CLASSE_INPUT, erroNome && 'border-danger')}
                    placeholder="Ex.: Treino de 30 min"
                    aria-label={`Nome da atividade ${indice + 1}`}
                    aria-invalid={Boolean(erroNome)}
                    {...register(`atividades.${indice}.nome`)}
                  />
                  {/* Só permite remover quando há mais de 1 atividade; clique chama remove(indice) */}
                  {fields.length > 1 && (
                    <button
                      type="button"
                      className="press flex size-11 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-danger-tint hover:text-danger"
                      aria-label={`Remover atividade ${indice + 1}`}
                      onClick={() => remove(indice)}
                    >
                      <Icone nome="Trash2" tamanho={18} />
                    </button>
                  )}
                </div>
                {erroNome && (
                  <p role="alert" className={CLASSE_ERRO}>
                    <Icone nome="AlertCircle" tamanho={15} />
                    {erroNome}
                  </p>
                )}
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-[14px] text-ink-2">Pontos por conclusão</span>
                  {/* Controller liga StepperPontos ao campo numérico atividades.${indice}.pontos */}
                  <Controller
                    control={control}
                    name={`atividades.${indice}.pontos`}
                    render={({ field: campoPontos }) => (
                      <StepperPontos
                        valor={campoPontos.value}
                        min={1}
                        max={10}
                        rotulo="pontos"
                        aoMudar={(novoValor) => {
                          campoPontos.onChange(novoValor);
                          campoPontos.onBlur();
                        }}
                      />
                    )}
                  />
                </div>
                {erroPontos && (
                  <p role="alert" className={CLASSE_ERRO}>
                    <Icone nome="AlertCircle" tamanho={15} />
                    {erroPontos}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
        {erroAtividades && (
          <p id="erro-atividades" role="alert" className={CLASSE_ERRO}>
            <Icone nome="AlertCircle" tamanho={15} />
            {erroAtividades}
          </p>
        )}
        <button
          id="adicionar-atividade"
          type="button"
          className="press inline-flex items-center justify-center gap-2 rounded-[12px] font-semibold disabled:cursor-not-allowed disabled:opacity-45 text-action hover:bg-action-tint mt-2 min-h-11 w-full px-5 text-[16px]"
          onClick={adicionarAtividade}
        >
          <Icone nome="Plus" tamanho={18} />
          Adicionar atividade
        </button>
      </fieldset>

      <button
        type="submit"
        disabled={enviando}
        className="press inline-flex items-center justify-center gap-2 rounded-[12px] font-semibold disabled:cursor-not-allowed disabled:opacity-45 bg-action text-white hover:bg-action-press min-h-[50px] w-full px-5 text-[16px]"
      >
        {enviando ? 'Criando...' : 'Criar grupo'}
      </button>
    </form>
  );
}
