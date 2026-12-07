// Arquivo: modal do dono para editar data de encerramento e atividades do grupo e abrir exclusão.
// Task: S1-47 (gerenciar configurações do grupo) e S1-51 (zona de perigo para excluir grupo).
// Rubrica: Formulários e validação, Componentes React e Gerência de estado.

// Client Component pois usa useState, useEffect, useAutenticacao, useForm, useFieldArray e Controller.
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { useAutenticacao } from '../../contexts/AuthContext';
import type { Atividade, Grupo } from '../../data/modelo';
import { criarSchemaEdicao, type EdicaoGrupo } from '../../schemas/edicaoGrupo';
import { editarGrupo } from '../../services/gruposDono';
import { hoje, paraChave } from '../../utils/datas';
import { JanelaModal } from '../habitos/JanelaModal';
import { CLASSE_INPUT, classeBotao, juntar } from '../ui';
import { Icone } from './Icone';
import { JanelaExcluirGrupo } from './JanelaExcluirGrupo';
import { StepperPontos } from './StepperPontos';

// Recebe grupo, atividades e callbacks por props em vez de consultar o DOM da página:
// os dados fluem de cima para baixo e aoConcluir avisa a tela pai para recarregar o estado.
export interface JanelaGerenciarGrupoProps {
  aberta: boolean;
  aoFechar: () => void;
  grupo: Grupo;
  atividades: Atividade[];
  quantidadeMembros: number;
  aoConcluir: () => void;
  aoExcluido?: () => void;
}

const CLASSE_ERRO = 'mt-1.5 flex items-center gap-1.5 text-[13px] font-medium text-danger';

interface FormularioGerenciarProps {
  grupo: Grupo;
  atividades: Atividade[];
  aoFechar: () => void;
  aoConcluir: () => void;
  aoSolicitarExclusao: () => void;
}

// Subcomponente montado apenas quando a modal está aberta (garantindo defaultValues sempre frescos):
// 1. Calcula hojeTexto em useEffect no cliente para evitar divergência de data na hidratação.
// 2. Valida com zodResolver(criarSchemaEdicao(grupo.dataInicio, hojeTexto)) e mode: 'onTouched'.
// 3. Usa atividades.map() para preencher os valores iniciais mantendo o id de cada atividade.
// 4. No submit (handleSubmit -> aoEnviar), chama editarGrupo, notifica aoConcluir() e fecha a modal.
function FormularioGerenciarGrupo({
  grupo,
  atividades,
  aoFechar,
  aoConcluir,
  aoSolicitarExclusao,
}: FormularioGerenciarProps) {
  const { usuario } = useAutenticacao();
  const [hojeTexto, setHojeTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');

  useEffect(() => {
    setHojeTexto(paraChave(hoje()));
  }, []);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<EdicaoGrupo>({
    resolver: zodResolver(criarSchemaEdicao(grupo.dataInicio, hojeTexto)),
    mode: 'onTouched',
    defaultValues: {
      dataFim: grupo.dataFim,
      atividades: atividades.map((atividade) => ({
        id: atividade.id,
        nome: atividade.nome,
        pontos: atividade.pontos,
      })),
    },
  });

  const { fields } = useFieldArray({
    control,
    name: 'atividades',
  });

  // Handler do submit: envia os dados validados ao serviço editarGrupo (que revalida permissões e datas).
  async function aoEnviar(dados: EdicaoGrupo): Promise<void> {
    if (enviando) return;
    setErroEnvio('');

    if (!usuario) {
      setErroEnvio('Você precisa estar conectado para editar o grupo.');
      return;
    }

    setEnviando(true);
    try {
      await editarGrupo(grupo.id, dados, usuario.id);
      aoConcluir();
      aoFechar();
    } catch (erro: unknown) {
      const mensagem =
        erro instanceof Error && erro.message.trim().length > 0
          ? erro.message
          : 'Não foi possível salvar as alterações. Tente novamente.';
      setErroEnvio(mensagem);
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-6">
      <form className="space-y-5" noValidate onSubmit={handleSubmit(aoEnviar)}>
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
          <label htmlFor="gerenciar-fim" className="block text-[15px] font-medium">
            Encerra em
          </label>
          <input
            id="gerenciar-fim"
            type="date"
            className={juntar(CLASSE_INPUT, errors.dataFim && 'border-danger')}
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

        <div className="space-y-2">
          <p className="text-[15px] font-medium">Atividades</p>
          <ul className="space-y-2">
            {/* fields.map() usa key={field.id} gerada pelo useFieldArray (estável, diferente do índice)
                e preserva o id real do banco em um input hidden para atualizar a linha correta */}
            {fields.map((field, indice) => {
              const erroNome = errors.atividades?.[indice]?.nome?.message;
              const erroPontos = errors.atividades?.[indice]?.pontos?.message;

              return (
                <li key={field.id} className="rounded-[14px] bg-surface p-3">
                  <input type="hidden" {...register(`atividades.${indice}.id`)} />
                  <input
                    type="text"
                    className={juntar(CLASSE_INPUT, erroNome && 'border-danger')}
                    aria-label={`Nome da atividade ${indice + 1}`}
                    aria-invalid={Boolean(erroNome)}
                    {...register(`atividades.${indice}.nome`)}
                  />
                  {erroNome && (
                    <p role="alert" className={CLASSE_ERRO}>
                      <Icone nome="AlertCircle" tamanho={15} />
                      {erroNome}
                    </p>
                  )}

                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[14px] text-ink-2">Pontos</span>
                    {/* Controller adapta o componente controlado StepperPontos ao estado do useForm */}
                    <Controller
                      control={control}
                      name={`atividades.${indice}.pontos`}
                      render={({ field: campoPontos }) => (
                        <StepperPontos
                          valor={campoPontos.value}
                          min={1}
                          max={10}
                          rotulo={`pontos da atividade ${indice + 1}`}
                          aoMudar={campoPontos.onChange}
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
          <p className="px-1 text-[13px] text-ink-2">
            A nova pontuação vale apenas para conclusões feitas dali em diante.
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="submit"
            className={classeBotao('primary', 'padrao', 'w-full')}
            disabled={enviando}
          >
            {enviando ? '...' : 'Salvar alterações'}
          </button>
          <button
            type="button"
            className={classeBotao('secondary', 'padrao', 'w-full')}
            disabled={enviando}
            onClick={aoFechar}
          >
            Cancelar
          </button>
        </div>
      </form>

      <div className="rounded-[18px] border border-danger/30 bg-danger-tint p-4">
        <h3 className="flex items-center gap-2 text-[17px] font-semibold text-danger">
          <Icone nome="AlertTriangle" tamanho={18} />
          Zona de perigo
        </h3>
        <p className="mt-1 text-[14px] leading-5 text-danger/90">
          Excluir o grupo apaga membros, ranking, feed e conclusões para todo mundo.
        </p>
        {/* Clique abre a segunda modal de confirmação (JanelaExcluirGrupo) sem apagar direto */}
        <button
          type="button"
          className={classeBotao('dangerSolid', 'padrao', 'mt-3 w-full')}
          disabled={enviando}
          onClick={aoSolicitarExclusao}
        >
          Excluir grupo
        </button>
      </div>
    </div>
  );
}

// Orquestra a abertura da modal de gerenciamento e da submodal de confirmação de exclusão (estado excluindo).
export function JanelaGerenciarGrupo({
  aberta,
  aoFechar,
  grupo,
  atividades,
  quantidadeMembros,
  aoConcluir,
  aoExcluido,
}: JanelaGerenciarGrupoProps) {
  const [excluindo, setExcluindo] = useState(false);

  function fecharTudo(): void {
    setExcluindo(false);
    aoFechar();
  }

  return (
    <>
      <JanelaModal aberto={aberta} aoFechar={fecharTudo} titulo="Gerenciar grupo">
        <FormularioGerenciarGrupo
          grupo={grupo}
          atividades={atividades}
          aoFechar={fecharTudo}
          aoConcluir={aoConcluir}
          aoSolicitarExclusao={() => setExcluindo(true)}
        />
      </JanelaModal>

      <JanelaExcluirGrupo
        aberta={excluindo}
        aoFechar={() => setExcluindo(false)}
        aoConcluir={() => {
          setExcluindo(false);
          if (aoExcluido) {
            aoExcluido();
          } else {
            aoConcluir();
          }
          aoFechar();
        }}
        grupo={{ id: grupo.id, nome: grupo.nome }}
        quantidadeMembros={quantidadeMembros}
      />
    </>
  );
}
