// Arquivo: modal para postar conclusão de atividade do grupo com foto reduzida e regras US20/US22.
// Task: Etapa 4b de 5 da conversão da tela do grupo para React.
// Rubrica: Formulários e validação, Componentes React, Gerência de estado e Regras de negócio.

'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAutenticacao } from '../../contexts/AuthContext';
import type { AtividadeGrupo } from '../../data/consultasGrupos';
import type { ConclusaoGrupo, Grupo } from '../../data/modelo';
import { podePostar } from '../../rules/conclusaoGrupo';
import { mensagemErroConclusao, postarConclusao } from '../../services/conclusaoGrupo';
import { verificarAntesDePostar } from '../../services/encerramentoGrupo';
import { appPath } from '../../utils/appPath';
import { lerEreduzirImagem, validarFoto } from '../../utils/imagem';
import { JanelaModal } from '../habitos/JanelaModal';
import { CLASSE_INPUT, classeBotao, juntar, mostrarToast } from '../ui';
import { AvisoGrupo } from './AvisoGrupo';
import { Icone } from './Icone';

export interface JanelaPostarConclusaoProps {
  aberta: boolean;
  aoFechar: () => void;
  grupo: Grupo;
  atividades: AtividadeGrupo[];
  conclusoes: ConclusaoGrupo[];
  aoPublicar: () => void;
}

interface FormularioPostarConclusaoProps {
  grupo: Grupo;
  atividades: AtividadeGrupo[];
  conclusoes: ConclusaoGrupo[];
  aoFechar: () => void;
  aoPublicar: () => void;
}

function ResumoErrosPostagem({ erros }: { erros: string[] }) {
  if (erros.length === 0) return null;

  return (
    <div
      role="alert"
      className="rounded-[14px] border border-danger/30 bg-danger-tint p-4 text-[15px] text-danger"
    >
      <p className="flex items-center gap-2 font-semibold">
        <Icone nome="AlertCircle" tamanho={18} />
        <span>{`Revise ${erros.length === 1 ? '1 campo' : `${erros.length} campos`}`}</span>
      </p>
      <ul className="mt-1 list-disc pl-9 text-[14px] leading-5">
        {erros.map((erro, indice) => (
          <li key={`${indice}-${erro}`}>{erro}</li>
        ))}
      </ul>
    </div>
  );
}

// Subcomponente interno montado apenas enquanto JanelaModal está aberta (garantindo estado limpo
// a cada abertura, igual à JanelaGerenciarGrupo). Preserva validações, mensagens e ordem das chamadas
// de abrirJanelaPostar (src/views/grupo.ts).
function FormularioPostarConclusao({
  grupo,
  atividades,
  conclusoes,
  aoFechar,
  aoPublicar,
}: FormularioPostarConclusaoProps) {
  const { usuario } = useAutenticacao();

  const [escolhida, setEscolhida] = useState<string | null>(null);
  const [fotoDataUrl, setFotoDataUrl] = useState('');
  const [processandoFoto, setProcessandoFoto] = useState(false);
  const [erroFoto, setErroFoto] = useState('');
  const [texto, setTexto] = useState('');
  const [erros, setErros] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);

  const inputFotoRef = useRef<HTMLInputElement>(null);
  // Evita que uma redução assíncrona antiga sobrescreva uma remoção ou nova escolha de arquivo.
  const ticketFotoRef = useRef(0);

  const atividadeSelecionada = atividades.find((a) => a.id === escolhida) ?? null;

  function limparFormulario(): void {
    ticketFotoRef.current += 1;
    setEscolhida(null);
    setFotoDataUrl('');
    setProcessandoFoto(false);
    setErroFoto('');
    setTexto('');
    setErros([]);
    if (inputFotoRef.current) {
      inputFotoRef.current.value = '';
    }
  }

  function aoRemoverFoto(): void {
    ticketFotoRef.current += 1;
    if (inputFotoRef.current) {
      inputFotoRef.current.value = '';
    }
    setFotoDataUrl('');
    setErroFoto('');
    setProcessandoFoto(false);
  }

  function aoSelecionarFoto(evento: ChangeEvent<HTMLInputElement>): void {
    const ticket = ++ticketFotoRef.current;
    const arquivo = evento.target.files?.[0];
    setErroFoto('');

    if (!arquivo) {
      setFotoDataUrl('');
      setProcessandoFoto(false);
      return;
    }

    const validacao = validarFoto(arquivo);
    if (!validacao.ok) {
      setFotoDataUrl('');
      setProcessandoFoto(false);
      setErroFoto(validacao.motivo);
      return;
    }

    // Task #77: FileReader + canvas -> data URL reduzida (JPEG ~800px / 0.7).
    setFotoDataUrl('');
    setProcessandoFoto(true);
    void lerEreduzirImagem(arquivo)
      .then((dataUrlReduzida) => {
        if (ticketFotoRef.current !== ticket) return;
        setFotoDataUrl(dataUrlReduzida);
      })
      .catch((erro: unknown) => {
        if (ticketFotoRef.current !== ticket) return;
        setFotoDataUrl('');
        const msg = erro instanceof Error ? erro.message : 'Não foi possível ler a imagem.';
        setErroFoto(msg);
      })
      .finally(() => {
        if (ticketFotoRef.current !== ticket) return;
        setProcessandoFoto(false);
      });
  }

  async function aoEnviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (enviando || processandoFoto) return;

    // A data atual é lida apenas dentro do handler (nunca no render) para evitar divergência SSR.
    const agora = new Date();
    const idUsuarioAtual = usuario?.id ?? null;

    const listaErros: string[] = [];
    if (!escolhida) {
      listaErros.push('Escolha a atividade que você concluiu.');
    }
    if (!fotoDataUrl) {
      listaErros.push('Foto não anexada (obrigatória).');
    }

    const atividade = atividades.find((a) => a.id === escolhida) ?? null;
    const check = podePostar(
      idUsuarioAtual ? { id: idUsuarioAtual } : null,
      atividade ? { id: atividade.id, pontos: atividade.pontos, idGrupo: grupo.id } : null,
      agora,
      conclusoes,
      { dataInicio: grupo.dataInicio, dataFim: grupo.dataFim, encerrado: grupo.encerrado },
    );
    if (escolhida && !check.permitido && check.motivo) {
      listaErros.push(check.motivo);
    }

    if (listaErros.length > 0) {
      setErros(listaErros);
      return;
    }
    if (!atividade || !idUsuarioAtual || !fotoDataUrl) return;

    setErros([]);
    setEnviando(true);
    try {
      // US22: impede postagem se o grupo encerrou enquanto a janela estava aberta (ex.: virada do dia).
      await verificarAntesDePostar(grupo.id, agora);

      await postarConclusao(
        { id: idUsuarioAtual },
        { id: atividade.id, pontos: atividade.pontos, idGrupo: grupo.id },
        agora,
        {
          idGrupo: grupo.id,
          idAtividade: atividade.id,
          foto: fotoDataUrl,
          texto,
        },
        conclusoes,
        { dataInicio: grupo.dataInicio, dataFim: grupo.dataFim, encerrado: grupo.encerrado },
      );

      limparFormulario();
      aoFechar();
      mostrarToast(`Conclusão postada! +${atividade.pontos} pts`);
      aoPublicar();
    } catch (erro: unknown) {
      setErros([mensagemErroConclusao(erro)]);
    } finally {
      setEnviando(false);
    }
  }

  let rotuloPublicar = 'Publicar conclusão';
  if (processandoFoto) {
    rotuloPublicar = 'Processando foto...';
  } else if (enviando) {
    rotuloPublicar = 'Publicando...';
  } else if (atividadeSelecionada) {
    rotuloPublicar = `Publicar conclusão · +${atividadeSelecionada.pontos} pts`;
  }

  return (
    <form className="space-y-5" noValidate onSubmit={(e) => void aoEnviar(e)}>
      <ResumoErrosPostagem erros={erros} />

      <fieldset>
        <legend className="mb-2 text-[15px] font-medium">Atividade</legend>
        <div role="radiogroup" className="space-y-2">
          {atividades.map((atividade) => {
            const ligada = escolhida === atividade.id;
            return (
              <button
                key={atividade.id}
                type="button"
                role="radio"
                aria-checked={ligada}
                disabled={atividade.feitoHoje}
                onClick={() => setEscolhida(atividade.id)}
                className={juntar(
                  'press flex min-h-14 w-full items-center gap-3 rounded-[12px] border px-4 py-2 text-left disabled:opacity-60',
                  ligada ? 'border-action bg-action-tint ring-1 ring-action' : 'border-line bg-surface',
                )}
              >
                <span
                  className={juntar(
                    'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
                    ligada ? 'border-action' : 'border-line',
                  )}
                >
                  {ligada && <span className="size-2.5 rounded-full bg-action" />}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[16px] font-medium">{atividade.nome}</b>
                  {atividade.feitoHoje && (
                    <span className="text-[13px] text-ink-2">Já feita hoje, volte amanhã</span>
                  )}
                </span>
                <span className="tnum rounded-full bg-surface-2 px-2.5 py-1 text-[13px] font-semibold">
                  {`+${atividade.pontos}`}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <p className="mb-2 text-[15px] font-medium">Foto</p>
        <input
          ref={inputFotoRef}
          id="foto-conclusao"
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={aoSelecionarFoto}
        />

        {fotoDataUrl ? (
          <div className="relative overflow-hidden rounded-[14px] bg-surface-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fotoDataUrl}
              alt="Prévia da foto selecionada"
              className="aspect-[4/3] w-full object-cover"
            />
            <button
              type="button"
              aria-label="Remover foto"
              onClick={aoRemoverFoto}
              className="press absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-black/70 text-white"
            >
              <Icone nome="X" tamanho={18} />
            </button>
          </div>
        ) : (
          <label
            htmlFor="foto-conclusao"
            className="press flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-line bg-surface text-[15px] font-medium text-ink-2 hover:bg-surface-2"
          >
            <Icone nome="Camera" tamanho={26} />
            <span>{processandoFoto ? 'Processando foto...' : 'Tirar ou escolher uma foto'}</span>
          </label>
        )}

        {erroFoto && (
          <div className="mt-2">
            <ResumoErrosPostagem erros={[erroFoto]} />
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="texto-conclusao" className="block text-[15px] font-medium">
          Texto (opcional)
        </label>
        <textarea
          id="texto-conclusao"
          rows={3}
          placeholder="Conte como foi"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className={juntar(CLASSE_INPUT, 'py-3 leading-6')}
        />
      </div>

      <AvisoGrupo tom="info" iconeNome="Info">
        Publicar não marca nenhum hábito seu. Para registrar, vá em{' '}
        <a href={appPath('/habitos/')} className="underline">
          Hoje
        </a>
        .
      </AvisoGrupo>

      <div>
        <button
          type="submit"
          disabled={enviando || processandoFoto}
          className={classeBotao('primary', 'padrao', 'w-full')}
        >
          {rotuloPublicar}
        </button>
      </div>
    </form>
  );
}

// Empacota FormularioPostarConclusao em JanelaModal para garantir desmontagem e reset ao fechar.
export function JanelaPostarConclusao({
  aberta,
  aoFechar,
  grupo,
  atividades,
  conclusoes,
  aoPublicar,
}: JanelaPostarConclusaoProps) {
  return (
    <JanelaModal aberto={aberta} aoFechar={aoFechar} titulo="Postar conclusão">
      <FormularioPostarConclusao
        grupo={grupo}
        atividades={atividades}
        conclusoes={conclusoes}
        aoFechar={aoFechar}
        aoPublicar={aoPublicar}
      />
    </JanelaModal>
  );
}
