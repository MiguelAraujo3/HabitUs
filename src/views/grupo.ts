import { exigirLogin } from '../components/auth';
import {
  criarElemento, juntar, criarCabecalhoPagina, criarChipCategoria, criarSeloStatus, criarAviso,
  criarVazio, criarAbas, criarBotaoAcao, criarCampo, criarStepper, criarResumoErros,
  abrirJanela, criarCorpoJanela, criarAcoesJanela, mostrarToast, criarLinkAcao, CLASSE_INPUT,
  type FilhoDom, type VarianteBotao,
} from '../components/ui';
import {
  textoMembros, textoPeriodo, calcularPosicoes, montarLinkConvite, criarCaixaLink,
  criarLinhaRanking, criarLinhaAtividade, criarLinhaMembro, criarCartaoPostagem,
  type DadosPostagemGrupo, type ComentarioConclusaoGrupo,
} from '../components/grupos';
import { icone } from '../components/icones';
import { obterUsuarioAtual, getUserById } from '../data/index';
import { carregarGrupoCompleto, type AtividadeGrupo, type PessoaGrupo } from '../data/consultasGrupos';
import * as repoConclusoesGrupo from '../data/conclusoesGrupo';
import * as repoCurtidas from '../data/curtidas';
import * as repoComentarios from '../data/comentarios';
import { formatarDia, type StatusPeriodo } from '../utils/periodo';
// US22 / Task #83 — Encerramento: verificarEncerramento + grupoEncerrado + rankingFinal salvo.
import { verificarEncerramento } from '../services/encerramentoGrupo';
import { grupoEncerrado } from '../rules/encerramento';
import { MSG_DESAFIO_ENCERRADO } from '../rules/encerramento';
// US20 / Task #77-79 — Postar conclusão com foto reduzida + regra de pontos + atualização sem recarregar.
import { lerEreduzirImagem, validarFoto } from '../utils/imagem';
import { podePostar } from '../rules/conclusaoGrupo';
import { postarConclusao, mensagemErroConclusao } from '../services/conclusaoGrupo';

// US19 / Task #74-75 — Tela do grupo.
// Lê ?id= da URL, busca o grupo + atividades + membros + conclusões no Supabase,
// mostra cabeçalho, link de convite, contêineres de atividades/ranking/conclusões,
// botão "Postar conclusão" e menu do dono só para quem criou o grupo.
// Escopo mantido: ações de gerenciar/entrar/sair/postar são placeholders ("em construção").

interface GrupoInfo {
  id: string;
  nome: string;
  descricao: string;
  categoria: string;
  codigoConvite: string;
  dataInicio: string;
  dataFim: string;
  encerrado: boolean;
  rankingFinal: Array<{ membroId: string; nome: string; pontos: number; posicao: number; usuario?: string }> | null;
  atividades: AtividadeGrupo[];
  pessoas: PessoaGrupo[];
}

interface OpcoesConfirmacao {
  titulo: string;
  corpo: FilhoDom | FilhoDom[];
  textoConfirmar: string;
  tarefa: string;
  variante?: VarianteBotao | string;
}

export async function iniciarPaginaGrupo(): Promise<void> {
  const autorizado = await exigirLogin();
  if (!autorizado) return;

  const conteudo = document.querySelector<HTMLElement>('#conteudo');
  if (!conteudo) return;

  const parametros = new URLSearchParams(window.location.search);
  const id = parametros.get('id');

  // Borda: ?id ausente → mensagem amigável + volta para a lista.
  if (!id || id.trim() === '') {
    renderizarMensagemGrupo(conteudo, {
      iconeNome: 'CircleHelp',
      titulo: 'Grupo não informado',
      texto: 'Falta o parâmetro ?id= na URL. Volte para a lista de grupos e escolha um grupo.',
      href: 'grupos.html',
    });
    return;
  }

  const usuarioAtual = await obterUsuarioAtual();
  const idUsuarioAtual = usuarioAtual?.id ?? null;

  let completo: Awaited<ReturnType<typeof carregarGrupoCompleto>>;
  try {
    completo = await carregarGrupoCompleto(id, idUsuarioAtual);
  } catch (erro) {
    console.error('Não foi possível carregar o grupo no Supabase:', erro);
    renderizarMensagemGrupo(conteudo, {
      iconeNome: 'CircleHelp',
      titulo: 'Não foi possível carregar o grupo',
      texto: 'Tente novamente em instantes ou volte para a lista de grupos.',
      href: 'grupos.html',
    });
    return;
  }

  // Borda: id inválido / grupo não encontrado.
  if (!completo) {
    renderizarMensagemGrupo(conteudo, {
      iconeNome: 'CircleHelp',
      titulo: 'Grupo não encontrado',
      texto: 'Esse grupo não existe ou você não tem acesso. Volte para a lista de grupos.',
      href: 'grupos.html',
    });
    return;
  }

  const { grupo, atividades, pessoas, souDono } = completo;

  // Status pelas datas reais; ?status= continua disponível como sobrescrita para testes/demo.
  const statusPedido = parametros.get('status') ?? '';
  // Real: grupo.encerrado (flag do banco) ou dataFim < hoje (statusDoPeriodo); ?status= sobrescreve para testes.
  const statusBase: StatusPeriodo = grupoEncerrado(grupo) ? 'encerrado' : completo.status;
  const status: StatusPeriodo = (
    ['andamento', 'nao-iniciado', 'encerrado'].includes(statusPedido)
      ? statusPedido
      : statusBase
  ) as StatusPeriodo;
  const encerrado = status === 'encerrado' || grupoEncerrado(grupo);

  const GRUPO: GrupoInfo = {
    id: grupo.id,
    nome: grupo.nome,
    descricao: grupo.descricao,
    categoria: grupo.categoria,
    codigoConvite: grupo.codigoConvite,
    dataInicio: grupo.dataInicio,
    dataFim: grupo.dataFim,
    encerrado: grupo.encerrado,
    rankingFinal: (grupo.rankingFinal ?? null) as GrupoInfo['rankingFinal'],
    atividades,
    pessoas,
  };

  const DONO_USUARIO = completo.donoUsername;

  // Conclusões (feed) reais do grupo + curtidas/comentários; mescla antes de renderizar.
  let POSTAGENS = await carregarConclusoesDoGrupo(
    GRUPO,
    status,
    idUsuarioAtual,
    usuarioAtual ? { id: usuarioAtual.id, name: usuarioAtual.name, username: usuarioAtual.username } : null
  );

  let meusPontos = GRUPO.pessoas.find((p) => p.voce)?.pontos ?? 0;
  let conclusoesGrupo = completo.conclusoes;
  const ABAS = ['feed', 'ranking', 'atividades', 'membros'];
  let abaAtual = 'feed';

  function emConstrucao(tarefa: string): void {
    mostrarToast(`Em construção · ${tarefa}`);
  }

  // Parágrafo com trechos em destaque: paragrafo('Você perde ', ['18 pontos'], ' ...')
  function paragrafo(...partes: Array<string | [string]>): HTMLParagraphElement {
    const p = criarElemento('p');
    partes.forEach((parte) => {
      if (Array.isArray(parte)) {
        p.appendChild(criarElemento('b', 'text-ink', parte[0]));
      } else {
        p.appendChild(document.createTextNode(parte));
      }
    });
    return p;
  }

  // ---------------------------------------------------------------------------
  // Janelas

  function abrirConfirmacao({ titulo, corpo, textoConfirmar, tarefa, variante = 'dangerSolid' }: OpcoesConfirmacao): void {
    abrirJanela(titulo, (fechar) => [
      criarCorpoJanela(corpo),
      criarAcoesJanela([
        criarBotaoAcao(textoConfirmar, {
          variante,
          aoClicar: () => {
            fechar();
            emConstrucao(tarefa);
          },
        }),
        criarBotaoAcao('Cancelar', { variante: 'secondary', aoClicar: fechar }),
      ]),
    ]);
  }

  function abrirJanelaSair(): void {
    const outros = GRUPO.pessoas.filter((p) => p.usuario !== DONO_USUARIO || !souDono);
    const sucessor = GRUPO.pessoas.find((p) => !p.voce);
    let titulo = 'Sair do grupo?';
    let textoConfirmar = 'Sair do grupo';
    let corpo = [
      paragrafo('Você perde os ', [`${meusPontos} pontos`], ` que acumulou em ${GRUPO.nome}.`),
      paragrafo('Se o grupo ainda aceitar membros, você pode voltar pelo link de convite.'),
    ];
    if (souDono && outros.length > 1) {
      titulo = 'Sair e transferir o grupo?';
      textoConfirmar = 'Sair e transferir grupo';
      corpo = [
        paragrafo([sucessor?.nome ?? 'Outro membro'], ', quem entrou primeiro, passa a ser a pessoa dona do grupo.'),
        paragrafo('Você perde seus pontos e pode voltar pelo link de convite.'),
      ];
    }
    abrirConfirmacao({ titulo, corpo, textoConfirmar, tarefa: 'S1-50' });
  }

  function abrirJanelaRemoverMembro(pessoa: PessoaGrupo): void {
    abrirConfirmacao({
      titulo: `Remover ${pessoa.nome.split(' ')[0]}?`,
      corpo: [
        paragrafo([pessoa.nome], ' perde todos os pontos neste grupo.'),
        paragrafo('A pessoa fica ', ['bloqueada permanentemente'], ' e não poderá voltar nem por convite.'),
      ],
      textoConfirmar: 'Remover e bloquear',
      tarefa: 'S1-48',
    });
  }

  function abrirJanelaExcluirConclusao(post: DadosPostagemGrupo): void {
    abrirConfirmacao({
      titulo: 'Excluir conclusão?',
      corpo: [paragrafo('Os ', [`${post.pontos} pontos`], ` concedidos por essa conclusão serão descontados do ranking de ${post.nome}.`)],
      textoConfirmar: 'Excluir e descontar pontos',
      tarefa: 'S1-49',
    });
  }

  function abrirJanelaExcluirGrupo(): void {
    abrirConfirmacao({
      titulo: 'Excluir este grupo?',
      corpo: [paragrafo('Essa ação é ', ['permanente'], `. ${GRUPO.pessoas.length} membros perdem o acesso a ${GRUPO.nome}.`)],
      textoConfirmar: 'Excluir grupo',
      tarefa: 'S1-51',
    });
  }

  // Menu do dono: data final, atividades e exclusão (edição de verdade: S1-47)
  function abrirJanelaGerenciar(): void {
    abrirJanela('Gerenciar grupo', (fechar) => {
      const entrada = criarElemento('input', CLASSE_INPUT);
      entrada.id = 'gerenciar-fim';
      entrada.type = 'date';
      entrada.value = GRUPO.dataFim;
      const campoFim = criarCampo({ id: 'gerenciar-fim', rotulo: 'Encerra em', controle: entrada });

      const lista = criarElemento('ul', 'space-y-2');
      GRUPO.atividades.forEach((atividade, indice) => {
        const item = criarElemento('li', 'rounded-[14px] bg-surface-2 p-3');
        const campo = criarElemento('input', CLASSE_INPUT);
        campo.value = atividade.nome;
        campo.setAttribute('aria-label', `Nome da atividade ${indice + 1}`);
        const linha = criarElemento('div', 'mt-2 flex items-center justify-between');
        linha.appendChild(criarElemento('span', 'text-[14px] text-ink-2', 'Pontos'));
        linha.appendChild(criarStepper({ rotulo: 'pontos', valor: atividade.pontos, min: 1, max: 10 }).elemento);
        item.appendChild(campo);
        item.appendChild(linha);
        lista.appendChild(item);
      });

      const perigo = criarElemento('div', 'rounded-[18px] border border-danger/30 bg-danger-tint p-4');
      const titulo = criarElemento('h3', 'flex items-center gap-2 text-[17px] font-semibold text-danger');
      titulo.appendChild(icone('AlertTriangle', { tamanho: 18 }));
      titulo.appendChild(document.createTextNode('Zona de perigo'));
      perigo.appendChild(titulo);
      perigo.appendChild(criarElemento('p', 'mt-1 text-[14px] leading-5 text-danger/90', 'Excluir o grupo apaga membros, ranking, feed e conclusões para todo mundo.'));
      perigo.appendChild(criarBotaoAcao('Excluir grupo', {
        variante: 'dangerSolid', extra: 'mt-3 w-full',
        aoClicar: () => {
          fechar();
          abrirJanelaExcluirGrupo();
        },
      }));

      const dica = criarElemento('p', 'px-1 text-[13px] text-ink-2', 'A nova pontuação vale apenas para conclusões feitas dali em diante.');
      const corpo = criarElemento('div', 'mt-4 space-y-5');
      [campoFim, criarElemento('p', 'text-[15px] font-medium', 'Atividades'), lista, dica].forEach((no) => corpo.appendChild(no));

      return [
        corpo,
        criarAcoesJanela([
          criarBotaoAcao('Salvar alterações', { aoClicar: () => { fechar(); emConstrucao('S1-47'); } }),
          criarBotaoAcao('Cancelar', { variante: 'secondary', aoClicar: fechar }),
        ]),
        criarElemento('div', 'mt-6', ''),
        perigo,
      ];
    });
  }

  // Postar conclusão: atividade + foto obrigatória + texto (salvar de verdade: S1-41 a S1-43)
  function abrirJanelaPostar(): void {
    abrirJanela('Postar conclusão', (fechar) => {
      let escolhida: string | null = null;
      let fotoDataUrl = '';

      const formulario = criarElemento('form', 'mt-4 space-y-5');
      formulario.noValidate = true;
      const resumo = criarElemento('div');

      // Atividade (radio)
      const conjunto = criarElemento('fieldset');
      conjunto.appendChild(criarElemento('legend', 'mb-2 text-[15px] font-medium', 'Atividade'));
      const grupoRadio = criarElemento('div', 'space-y-2');
      grupoRadio.setAttribute('role', 'radiogroup');
      const erroAtividade = criarElemento('div');
      function desenharAtividades(): void {
        grupoRadio.replaceChildren();
        GRUPO.atividades.forEach((atividade) => {
          const ligada = escolhida === atividade.id;
          const botao = criarElemento('button', juntar(
            'press flex min-h-14 w-full items-center gap-3 rounded-[12px] border px-4 py-2 text-left disabled:opacity-60',
            ligada ? 'border-action bg-action-tint ring-1 ring-action' : 'border-line bg-surface',
          ));
          botao.type = 'button';
          botao.setAttribute('role', 'radio');
          botao.setAttribute('aria-checked', String(ligada));
          botao.disabled = atividade.feitoHoje;
          const bolinha = criarElemento('span', juntar('flex size-5 shrink-0 items-center justify-center rounded-full border-2', ligada ? 'border-action' : 'border-line'));
          if (ligada) {
            bolinha.appendChild(criarElemento('span', 'size-2.5 rounded-full bg-action'));
          }
          const texto = criarElemento('span', 'min-w-0 flex-1');
          texto.appendChild(criarElemento('b', 'block text-[16px] font-medium', atividade.nome));
          if (atividade.feitoHoje) {
            texto.appendChild(criarElemento('span', 'text-[13px] text-ink-2', 'Já feita hoje, volte amanhã'));
          }
          botao.appendChild(bolinha);
          botao.appendChild(texto);
          botao.appendChild(criarElemento('span', 'tnum rounded-full bg-surface-2 px-2.5 py-1 text-[13px] font-semibold', `+${atividade.pontos}`));
          botao.addEventListener('click', () => {
            escolhida = atividade.id;
            desenharAtividades();
            desenharBotaoPublicar();
          });
          grupoRadio.appendChild(botao);
        });
      }
      conjunto.appendChild(grupoRadio);
      conjunto.appendChild(erroAtividade);

      // Foto (obrigatória). Ler, reduzir e guardar a imagem é a S1-41.
      const blocoFoto = criarElemento('div');
      blocoFoto.appendChild(criarElemento('p', 'mb-2 text-[15px] font-medium', 'Foto'));
      const entradaFoto = criarElemento('input', 'sr-only');
      entradaFoto.type = 'file';
      entradaFoto.accept = 'image/*';
      entradaFoto.id = 'foto';
      const areaFoto = criarElemento('div');
      const erroFoto = criarElemento('div');
      function desenharFoto(urlPrevia: string): void {
        areaFoto.replaceChildren();
        fotoDataUrl = urlPrevia;
        if (urlPrevia) {
          const caixa = criarElemento('div', 'relative overflow-hidden rounded-[14px] bg-surface-2');
          const imagem = criarElemento('img', 'aspect-[4/3] w-full object-cover');
          imagem.src = urlPrevia;
          imagem.alt = 'Prévia da foto selecionada';
          const remover = criarElemento('button', 'press absolute top-2 right-2 flex size-11 items-center justify-center rounded-full bg-black/70 text-white');
          remover.type = 'button';
          remover.setAttribute('aria-label', 'Remover foto');
          remover.appendChild(icone('X', { tamanho: 18 }));
          remover.addEventListener('click', () => {
            entradaFoto.value = '';
            desenharFoto('');
          });
          caixa.appendChild(imagem);
          caixa.appendChild(remover);
          areaFoto.appendChild(caixa);
        } else {
          const rotuloFoto = criarElemento('label', 'press flex min-h-[132px] cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-line bg-surface text-[15px] font-medium text-ink-2 hover:bg-surface-2');
          rotuloFoto.htmlFor = 'foto';
          rotuloFoto.appendChild(icone('Camera', { tamanho: 26 }));
          rotuloFoto.appendChild(document.createTextNode('Tirar ou escolher uma foto'));
          areaFoto.appendChild(rotuloFoto);
        }
      }
      entradaFoto.addEventListener('change', () => {
        const arquivo = entradaFoto.files?.[0];
        erroFoto.replaceChildren();
        if (!arquivo) {
          desenharFoto('');
          return;
        }
        const validacao = validarFoto(arquivo);
        if (!validacao.ok) {
          desenharFoto('');
          erroFoto.appendChild(criarResumoErros([validacao.motivo]) ?? document.createTextNode(validacao.motivo));
          return;
        }
        // Task #77: FileReader + canvas -> data URL reduzida (JPEG ~800px/0.7).
        void lerEreduzirImagem(arquivo)
          .then((dataUrlReduzida) => desenharFoto(dataUrlReduzida))
          .catch((erro: unknown) => {
            desenharFoto('');
            const msg = erro instanceof Error ? erro.message : 'Não foi possível ler a imagem.';
            erroFoto.appendChild(criarResumoErros([msg]) ?? document.createTextNode(msg));
          });
      });
      desenharFoto('');
      [entradaFoto, areaFoto, erroFoto].forEach((no) => blocoFoto.appendChild(no));

      // Texto opcional
      const texto = criarElemento('textarea', juntar(CLASSE_INPUT, 'py-3 leading-6'));
      texto.id = 'texto-conclusao';
      texto.rows = 3;
      texto.placeholder = 'Conte como foi';
      const campoTexto = criarCampo({ id: 'texto-conclusao', rotulo: 'Texto (opcional)', controle: texto });

      // Aviso
      const link = criarElemento('a', 'underline', 'Hoje');
      link.href = 'habitos.html';
      const aviso = criarAviso({
        tom: 'info', iconeNome: 'Info',
        conteudo: ['Publicar não marca nenhum hábito seu. Para registrar, vá em ', link, '.'],
      });

      // Botão publicar (mostra os pontos quando há atividade escolhida)
      const areaPublicar = criarElemento('div');
      function desenharBotaoPublicar(): void {
        areaPublicar.replaceChildren();
        const atividade = GRUPO.atividades.find((a) => a.id === escolhida);
        const rotulo = atividade ? `Publicar conclusão · +${atividade.pontos} pts` : 'Publicar conclusão';
        areaPublicar.appendChild(criarBotaoAcao(rotulo, { tipo: 'submit', extra: 'w-full' }));
      }

      formulario.addEventListener('submit', (evento) => {
        evento.preventDefault();
        void (async () => {
          const erros: string[] = [];
          if (!escolhida) {
            erros.push('Escolha a atividade que você concluiu.');
          }
          if (!fotoDataUrl) {
            erros.push('Foto não anexada (obrigatória).');
          }

          const atividade = GRUPO.atividades.find((a) => a.id === escolhida);
          // Regra #79: usuário + atividade + agora + conclusões + período do grupo.
          const check = podePostar(
            idUsuarioAtual ? { id: idUsuarioAtual } : null,
            atividade ? { id: atividade.id, pontos: atividade.pontos, idGrupo: GRUPO.id } : null,
            new Date(),
            conclusoesGrupo,
            { dataInicio: GRUPO.dataInicio, dataFim: GRUPO.dataFim, encerrado: GRUPO.encerrado }
          );
          if (escolhida && !check.permitido && check.motivo) {
            erros.push(check.motivo);
          }

          resumo.replaceChildren();
          const caixa = criarResumoErros(erros);
          if (caixa) {
            resumo.appendChild(caixa);
            return;
          }
          if (!atividade || !idUsuarioAtual || !fotoDataUrl) return;

          const botao = formulario.querySelector('button[type="submit"]') as HTMLButtonElement | null;
          if (botao) botao.disabled = true;
          try {
            await postarConclusao(
              { id: idUsuarioAtual },
              { id: atividade.id, pontos: atividade.pontos, idGrupo: GRUPO.id },
              new Date(),
              {
                idGrupo: GRUPO.id,
                idAtividade: atividade.id,
                foto: fotoDataUrl, // data URL reduzida (Task #77)
                texto: (texto as HTMLTextAreaElement).value, // opcional
              },
              conclusoesGrupo,
              { dataInicio: GRUPO.dataInicio, dataFim: GRUPO.dataFim, encerrado: GRUPO.encerrado }
            );
            fechar();
            mostrarToast(`Conclusão postada! +${atividade.pontos} pts`);
            await renderizar(); // ponto conta na hora; ranking + feed sem recarregar
          } catch (erro) {
            resumo.replaceChildren();
            const msg = mensagemErroConclusao(erro);
            resumo.appendChild(criarResumoErros([msg]) ?? document.createTextNode(msg));
          } finally {
            if (botao) botao.disabled = false;
          }
        })();
      });

      desenharAtividades();
      desenharBotaoPublicar();
      [resumo, conjunto, blocoFoto, campoTexto, aviso, areaPublicar].forEach((no) => formulario.appendChild(no));
      return [formulario];
    });
  }

  // ---------------------------------------------------------------------------
  // Blocos da página

  function criarBotaoGerenciar(): HTMLButtonElement {
    const botao = criarElemento('button', 'press flex min-h-11 items-center gap-1.5 rounded-full px-3 text-[15px] font-medium text-action hover:bg-action-tint');
    botao.type = 'button';
    botao.setAttribute('aria-label', 'Gerenciar grupo');
    botao.appendChild(icone('Settings', { tamanho: 18 }));
    botao.appendChild(criarElemento('span', 'hidden sm:inline', 'Gerenciar'));
    botao.addEventListener('click', abrirJanelaGerenciar);
    return botao;
  }

  function criarBotaoPostar(extra: string): HTMLButtonElement {
    return criarBotaoAcao('Postar conclusão', { extra, iconeNome: 'Camera', iconeTamanho: 19, aoClicar: abrirJanelaPostar });
  }

  function criarResumoDoGrupo(): HTMLElement {
    const secao = criarElemento('section', 'pt-5 pb-4');

    const chips = criarElemento('div', 'flex flex-wrap items-center gap-2');
    chips.appendChild(criarChipCategoria(GRUPO.categoria));
    chips.appendChild(criarSeloStatus(status));
    secao.appendChild(chips);

    secao.appendChild(criarElemento('h2', 'mt-3 text-[28px] leading-[34px] font-bold tracking-[-0.02em]', GRUPO.nome));
    if (GRUPO.descricao) {
      secao.appendChild(criarElemento('p', 'mt-1 text-[16px] leading-[22px] text-ink-2', GRUPO.descricao));
    }

    const info = criarElemento('p', 'tnum mt-2 text-[14px] text-ink-2', `${textoPeriodo(GRUPO.dataInicio, GRUPO.dataFim)} · ${textoMembros(GRUPO.pessoas.length)}`);
    if (!encerrado && status !== 'nao-iniciado') {
      info.appendChild(document.createTextNode(' · Você: '));
      info.appendChild(criarElemento('b', 'text-ink', `${meusPontos} pts`));
    }
    secao.appendChild(info);

    if (!encerrado) {
      secao.appendChild(criarCaixaLink(montarLinkConvite(GRUPO.codigoConvite)));
    }

    const situacao = criarElemento('div', 'mt-4');
    if (encerrado) {
      situacao.appendChild(criarAviso({
        tom: 'info', iconeNome: 'Lock',
        conteudo: `Grupo encerrado em ${formatarDia(GRUPO.dataFim, true)}. Ranking final salvo. Convites encerrados.`,
      }));
      secao.appendChild(situacao);
    } else if (status === 'nao-iniciado') {
      situacao.appendChild(criarAviso({
        tom: 'warn', iconeNome: 'Info',
        conteudo: `Este grupo começa em ${formatarDia(GRUPO.dataInicio, true)}. Você poderá postar conclusões a partir daí.`,
      }));
      secao.appendChild(situacao);
    } else {
      secao.appendChild(criarBotaoPostar('mt-4 w-full'));
    }
    return secao;
  }

  function criarListaCaixa(
    classeLista = 'divide-y divide-line/70 overflow-hidden rounded-[18px] bg-surface',
    tag: 'ul' | 'ol' = 'ul'
  ): HTMLUListElement | HTMLOListElement {
    return criarElemento(tag, classeLista);
  }

  function criarPainelFeed(): HTMLDivElement {
    if (POSTAGENS.length === 0) {
      const podePostarAqui = !encerrado && status === 'andamento';
      return criarVazio({
        iconeNome: 'Camera',
        titulo: 'Nenhuma conclusão ainda',
        texto: encerrado ? 'Este grupo encerrou sem conclusões publicadas.' : 'Seja a primeira pessoa a postar uma conclusão.',
        acao: podePostarAqui ? criarBotaoPostar('') : undefined,
      });
    }
    const lista = criarElemento('div', 'space-y-3');
    POSTAGENS.forEach((post) => {
      const aoExcluir = souDono && !encerrado ? () => abrirJanelaExcluirConclusao(post) : undefined;
      lista.appendChild(criarCartaoPostagem(post, { aoExcluir }));
    });
    return lista;
  }

  function criarPainelRanking(): HTMLDivElement {
    const raiz = criarElemento('div');
    // US22: grupo encerrado -> ranking SALVO (resultadoFinal/rankingFinal), não recalculado.
    const salvo = GRUPO.encerrado ? GRUPO.rankingFinal : null;
    if (encerrado || salvo) {
      raiz.appendChild(criarElemento('p', 'mb-2 px-1 text-[17px] font-semibold', 'Ranking final'));
    }
    const lista = criarListaCaixa(undefined, 'ol');
    if (salvo && salvo.length > 0) {
      renderizarRanking(lista, salvo);
    } else {
      // US21 #81: somarPontosPorMembro + ordenarRanking + atribuirPosicoes (denso) via renderizarRanking.
      renderizarRanking(lista, rankingAtual());
    }
    raiz.appendChild(lista);
    return raiz;
  }

  function criarPainelAtividades(): HTMLElement {
    const lista = criarListaCaixa();
    GRUPO.atividades.forEach((atividade) => lista.appendChild(criarLinhaAtividade(atividade)));
    return lista;
  }

  function criarPainelMembros(): HTMLDivElement {
    const raiz = criarElemento('div');
    const lista = criarListaCaixa();
    GRUPO.pessoas.forEach((pessoa) => {
      lista.appendChild(criarLinhaMembro({
        nome: pessoa.nome,
        usuario: pessoa.usuario,
        voce: pessoa.voce,
        dono: pessoa.dono,
        podeRemover: souDono && !pessoa.voce && !encerrado,
        aoRemover: () => abrirJanelaRemoverMembro(pessoa),
      }));
    });
    raiz.appendChild(lista);
    raiz.appendChild(criarBotaoAcao('Sair do grupo', { variante: 'danger', extra: 'mt-6 w-full', aoClicar: abrirJanelaSair }));
    return raiz;
  }

  const PAINEIS: Record<string, () => HTMLElement> = {
    feed: criarPainelFeed,
    ranking: criarPainelRanking,
    atividades: criarPainelAtividades,
    membros: criarPainelMembros,
  };

  function montarPagina(abaInicialParam?: string): void {
    conteudo!.replaceChildren();
    document.title = `${GRUPO.nome} - HabitUs`;

    conteudo!.appendChild(criarCabecalhoPagina({
      titulo: GRUPO.nome,
      voltarPara: 'grupos.html',
      direita: souDono ? criarBotaoGerenciar() : undefined,
    }));
    conteudo!.appendChild(criarResumoDoGrupo());

    const painel = criarElemento('div', 'mt-3');
    painel.setAttribute('role', 'tabpanel');

    function mostrarAba(aba: string): void {
      abaAtual = aba;
      painel.replaceChildren(PAINEIS[aba]());
      // A aba fica na URL (?aba=ranking), sem criar uma entrada nova no histórico
      const url = new URL(window.location.href);
      url.searchParams.set('aba', aba);
      window.history.replaceState(null, '', url);
    }

    const pedida = parametros.get('aba') ?? '';
    const abaInicial = abaInicialParam ?? (ABAS.includes(pedida) ? pedida : 'feed');

    const fixa = criarElemento('div', 'sticky top-14 z-10 -mx-4 bg-bg/92 px-4 py-2 backdrop-blur-lg md:mx-0');
    fixa.appendChild(criarAbas({
      rotulo: 'Seções do grupo',
      rolagem: true,
      valor: abaInicial,
      aoMudar: mostrarAba,
      opcoes: [
        { id: 'feed', rotulo: 'Feed' },
        { id: 'ranking', rotulo: 'Ranking' },
        { id: 'atividades', rotulo: 'Atividades' },
        { id: 'membros', rotulo: 'Membros' },
      ],
    }));
    conteudo!.appendChild(fixa);
    conteudo!.appendChild(painel);
    mostrarAba(abaInicial);
  }

  // US20: recarrega dados reais + re-renderiza ranking/feed SEM recarregar a página.
  async function renderizar(): Promise<void> {
    const usuarioAtualObj = usuarioAtual ? { id: usuarioAtual.id, name: usuarioAtual.name, username: usuarioAtual.username } : null;
    try {
      const novo = await carregarGrupoCompleto(GRUPO.id, idUsuarioAtual);
      if (novo) {
        // US22: verificar encerramento antes de atualizar; rankingFinal salvo não recalculado.
        const grupoAtualizado = await verificarEncerramento(novo.grupo);
        const novoCompleto = await carregarGrupoCompleto(GRUPO.id, idUsuarioAtual);
        const base = novoCompleto ?? novo;
        GRUPO.pessoas = base.pessoas;
        GRUPO.atividades = base.atividades;
        GRUPO.encerrado = grupoAtualizado.encerrado;
        GRUPO.rankingFinal = (grupoAtualizado.rankingFinal ?? null) as GrupoInfo['rankingFinal'];
        conclusoesGrupo = base.conclusoes;
        meusPontos = GRUPO.pessoas.find((p) => p.voce)?.pontos ?? 0;
        POSTAGENS = await carregarConclusoesDoGrupo(GRUPO, status, idUsuarioAtual, usuarioAtualObj);
      }
    } catch (erro) {
      console.error('Não foi possível atualizar o grupo sem recarregar:', erro);
    }
    montarPagina(abaAtual);
  }

  // US21 #81: ranking atual (PessoaGrupo já tem pontos) ordenado + empate denso.
  function rankingAtual() {
    return calcularPosicoes(GRUPO.pessoas);
  }

  // renderizarRanking(container, ranking): <ol>/linhas; reaproveita criarLinhaRanking; estado vazio.
  function renderizarRanking(container: HTMLElement, ranking: Array<{ posicao: number; nome: string; usuario?: string; pontos: number; voce?: boolean }>): void {
    container.replaceChildren();
    if (ranking.length === 0) {
      container.appendChild(criarVazio({ iconeNome: 'Users', titulo: 'Sem membros ou conclusões', texto: 'Ainda não há pontos para montar o ranking.' }));
      return;
    }
    ranking.forEach((pessoa) =>
      container.appendChild(
        criarLinhaRanking({ posicao: pessoa.posicao, nome: pessoa.nome, usuario: pessoa.usuario ?? 'usuario', pontos: pessoa.pontos, voce: pessoa.voce })
      )
    );
  }

  // atualizarRanking(): recarrega + redesenha ranking (e resto) sem recarregar página. US20 pode chamar.
  async function atualizarRanking(): Promise<void> {
    await renderizar();
  }

  montarPagina();
}

// Conclusões reais do grupo (conclusoes_grupo) + curtidas/comentários; mapeia para DadosPostagemGrupo.
async function carregarConclusoesDoGrupo(
  grupo: GrupoInfo,
  status: StatusPeriodo,
  idUsuarioAtual: string | null,
  usuarioAtual: { id: string; name: string; username: string } | null
): Promise<DadosPostagemGrupo[]> {
  if (status === 'nao-iniciado') return [];

  try {
    const todasConclusoes = await repoConclusoesGrupo.listar();
    const doGrupo = todasConclusoes
      .filter((c) => c.idGrupo === grupo.id)
      .sort((a, b) => b.data.localeCompare(a.data));

    return Promise.all(
      doGrupo.map(async (conclusao) => {
        const [autor, listaCurtidas, comentariosBrutos] = await Promise.all([
          getUserById(conclusao.idUsuario),
          repoCurtidas.listarPorConclusaoGrupo(conclusao.id),
          repoComentarios.listarPorConclusaoGrupo(conclusao.id),
        ]);

        const atividade = grupo.atividades.find((a) => a.id === conclusao.idAtividade);
        const listaComentarios: ComentarioConclusaoGrupo[] = await Promise.all(
          comentariosBrutos.map(async (comentario) => {
            const autorComentario = await getUserById(comentario.idUsuario);
            return {
              id: comentario.id,
              nome: autorComentario?.name ?? 'Usuário',
              usuario: autorComentario?.username ?? 'usuario',
              texto: comentario.texto,
              dataHora: comentario.dataHora,
            };
          })
        );

        return {
          id: conclusao.id,
          nome: autor?.name ?? 'Usuário',
          usuario: autor?.username ?? 'usuario',
          voce: idUsuarioAtual !== null && conclusao.idUsuario === idUsuarioAtual,
          quando: formatarDia(conclusao.data),
          grupo: grupo.nome,
          atividade: atividade?.nome ?? 'Atividade',
          pontos: atividade?.pontos ?? 0,
          texto: conclusao.texto,
          foto: conclusao.foto ?? undefined,
          curtidas: listaCurtidas.length,
          curtiu: idUsuarioAtual !== null && listaCurtidas.some((c) => c.idUsuario === idUsuarioAtual),
          listaComentarios,
          idUsuarioAtual: idUsuarioAtual ?? undefined,
          usuarioAtual,
          persistirNoBanco: true,
        };
      })
    );
  } catch (erro) {
    console.error('Não foi possível carregar conclusões do grupo no Supabase:', erro);
    return [];
  }
}

// Mensagem amigável + volta para a lista (bordas: ?id ausente/inválido, grupo não encontrado).
function renderizarMensagemGrupo(
  conteudo: HTMLElement,
  { iconeNome, titulo, texto, href }: { iconeNome: string; titulo: string; texto: string; href: string }
): void {
  conteudo.replaceChildren();
  document.title = `${titulo} - HabitUs`;
  conteudo.appendChild(
    criarCabecalhoPagina({ titulo: 'Grupo', voltarPara: href })
  );
  conteudo.appendChild(
    criarVazio({
      iconeNome,
      titulo,
      texto,
      acao: criarLinkAcao('Voltar para Grupos', { href }),
    })
  );
}