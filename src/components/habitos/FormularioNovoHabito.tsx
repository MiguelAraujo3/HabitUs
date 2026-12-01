'use client';

import { useId, useRef, useState, type FormEvent } from 'react';
import { equivaleATodosOsDias, validarFrequencia } from '../../rules/frequencia';
import {
  ROTULOS_CATEGORIA,
  TAMANHO_MAX_DESCRICAO,
  TAMANHO_MAX_NOME,
  validarCampos,
  type ErrosCampos,
} from '../../rules/habito';
import type { DadosFormularioHabito, Frequencia, TipoFrequencia } from '../../types/habito';
import { CLASSE_BTN_PRIMARIO, CLASSE_BTN_SECUNDARIO, CLASSE_CAMPO, CLASSE_ERRO } from './estilos';
import { SeletorFrequencia } from './SeletorFrequencia';

const META_PADRAO = 3; // vezes por semana já selecionadas ao escolher "Vezes por semana"

type Erros = ErrosCampos & { frequencia?: string; geral?: string };

interface FormularioNovoHabitoProps {
  aoSalvar: (dados: DadosFormularioHabito) => Promise<unknown>;
  aoCancelar: () => void;
}

// A frequência que o formulário representa (a validação é feita por validarFrequencia)
function montarFrequencia(tipo: TipoFrequencia, dias: number[], vezes: number): Frequencia {
  if (tipo === 'dias-semana') return { tipo, dias: [...dias].sort((a, b) => a - b) };
  if (tipo === 'vezes-semana') return { tipo, vezes };
  return { tipo: 'diaria' };
}

// Avisa quando a escolha equivale a "todos os dias" (7 dias, ou 7 vezes por semana):
// nesse caso o hábito é criado com a frequência "Todos os dias".
function avisoTodosOsDias(frequencia: Frequencia): string {
  if (!equivaleATodosOsDias(frequencia)) return '';
  return frequencia.tipo === 'dias-semana'
    ? 'Você escolheu os 7 dias, então o hábito será criado como “Todos os dias”.'
    : '7 vezes por semana é o mesmo que todos os dias: o hábito será criado como “Todos os dias”.';
}

export function FormularioNovoHabito({ aoSalvar, aoCancelar }: FormularioNovoHabitoProps) {
  const id = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const nomeRef = useRef<HTMLInputElement>(null);
  const categoriaRef = useRef<HTMLSelectElement>(null);
  const descricaoRef = useRef<HTMLTextAreaElement>(null);

  const [nome, setNome] = useState('');
  const [categoria, setCategoria] = useState('');
  const [descricao, setDescricao] = useState('');
  const [tipoFrequencia, setTipoFrequencia] = useState<TipoFrequencia>('diaria');
  const [dias, setDias] = useState<number[]>([]);
  const [vezes, setVezes] = useState(META_PADRAO);
  const [erros, setErros] = useState<Erros>({});
  const [salvando, setSalvando] = useState(false);

  const frequencia = montarFrequencia(tipoFrequencia, dias, vezes);

  // Leva o cursor ao primeiro controle da frequência escolhida
  function focarFrequencia(): void {
    const seletor =
      tipoFrequencia === 'dias-semana' ? 'input[name="dia"]' : 'input[name="frequencia"]:checked';
    formRef.current?.querySelector<HTMLInputElement>(seletor)?.focus();
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();

    const dados = { nome: nome.trim(), categoria, descricao: descricao.trim() };
    const errosCampos = validarCampos(dados);
    const erroFrequencia = validarFrequencia(frequencia);

    setErros({ ...errosCampos, ...(erroFrequencia ? { frequencia: erroFrequencia } : {}) });

    // Leva o cursor ao primeiro campo com problema
    if (errosCampos.nome) return nomeRef.current?.focus();
    if (errosCampos.categoria) return categoriaRef.current?.focus();
    if (errosCampos.descricao) return descricaoRef.current?.focus();
    if (erroFrequencia) return focarFrequencia();

    setSalvando(true);
    try {
      await aoSalvar({ ...dados, frequencia });
      aoCancelar(); // fecha a janela
    } catch (erro) {
      console.error(erro);
      setErros({ geral: 'Não foi possível salvar o hábito. Tente novamente.' });
      setSalvando(false);
    }
  }

  const idErroNome = `${id}-erro-nome`;
  const idErroCategoria = `${id}-erro-categoria`;
  const idErroDescricao = `${id}-erro-descricao`;

  return (
    <form ref={formRef} noValidate className="flex flex-col gap-4" onSubmit={aoEnviar}>
      <div>
        <label htmlFor={`${id}-nome`} className="mb-2 block text-[15px] font-semibold">
          Nome
        </label>
        <input
          ref={nomeRef}
          id={`${id}-nome`}
          name="nome"
          type="text"
          maxLength={TAMANHO_MAX_NOME}
          autoComplete="off"
          placeholder="Ex.: Correr 30 min"
          className={CLASSE_CAMPO}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          aria-invalid={erros.nome ? true : undefined}
          aria-describedby={erros.nome ? idErroNome : undefined}
          data-foco-inicial
        />
        {erros.nome && (
          <p id={idErroNome} className={CLASSE_ERRO}>
            {erros.nome}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-categoria`} className="mb-2 block text-[15px] font-semibold">
          Categoria
        </label>
        <select
          ref={categoriaRef}
          id={`${id}-categoria`}
          name="categoria"
          className={CLASSE_CAMPO}
          value={categoria}
          onChange={(e) => setCategoria(e.target.value)}
          aria-invalid={erros.categoria ? true : undefined}
          aria-describedby={erros.categoria ? idErroCategoria : undefined}
        >
          <option value="">Selecione uma categoria</option>
          {Object.entries(ROTULOS_CATEGORIA).map(([chave, rotulo]) => (
            <option key={chave} value={chave}>
              {rotulo}
            </option>
          ))}
        </select>
        {erros.categoria && (
          <p id={idErroCategoria} className={CLASSE_ERRO}>
            {erros.categoria}
          </p>
        )}
      </div>

      <div>
        <label htmlFor={`${id}-descricao`} className="mb-2 block text-[15px] font-semibold">
          Descrição (opcional)
        </label>
        <textarea
          ref={descricaoRef}
          id={`${id}-descricao`}
          name="descricao"
          rows={2}
          maxLength={TAMANHO_MAX_DESCRICAO}
          className={`${CLASSE_CAMPO} min-h-18 resize-y`}
          value={descricao}
          onChange={(e) => setDescricao(e.target.value)}
          aria-invalid={erros.descricao ? true : undefined}
          aria-describedby={erros.descricao ? idErroDescricao : undefined}
        />
        {erros.descricao && (
          <p id={idErroDescricao} className={CLASSE_ERRO}>
            {erros.descricao}
          </p>
        )}
      </div>

      <SeletorFrequencia
        tipo={tipoFrequencia}
        aoMudarTipo={setTipoFrequencia}
        dias={dias}
        aoMudarDias={setDias}
        vezes={vezes}
        aoMudarVezes={setVezes}
        aviso={avisoTodosOsDias(frequencia)}
        erro={erros.frequencia}
        idErro={`${id}-erro-frequencia`}
      />

      {erros.geral && (
        <p className={CLASSE_ERRO} role="alert">
          {erros.geral}
        </p>
      )}

      <div className="mt-1 flex justify-end gap-3">
        <button type="button" className={CLASSE_BTN_SECUNDARIO} onClick={aoCancelar}>
          Cancelar
        </button>
        <button type="submit" className={CLASSE_BTN_PRIMARIO} disabled={salvando}>
          Salvar hábito
        </button>
      </div>
    </form>
  );
}
