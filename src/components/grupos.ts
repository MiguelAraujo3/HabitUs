// Componentes específicos das telas de grupos (cartão, ranking, membros, convite...).
// Classes copiadas de docs/design/COMPONENTES.md. Os componentes só recebem dados
// já prontos; quem lê o LocalStorage é a página (tarefas S1-35, S1-40 em diante).

import { icone } from './icones';
import {
  criarElemento, juntar, criarChipCategoria, criarSeloStatus, criarAvatarIniciais,
  criarBotaoAcao, mostrarToast, criarLogo, criarLinkAcao, type VarianteBotao,
} from './ui';
import { formatarDia, type StatusPeriodo } from '../utils/periodo';
import type { Grupo } from '../data/grupos';
import { montarLinkConvite as montarLinkConvitePuro } from '../rules/codigoConvite';
import { alternarCurtidaConclusaoGrupo } from '../data/curtidas';
import { criar as criarComentario } from '../data/comentarios';

export interface PessoaComPontos {
  pontos: number;

}

export type PessoaComPosicao<T extends PessoaComPontos> = T & {
  posicao: number;
};

export interface OpcoesCartaoGrupo {
  grupo: Pick<Grupo, 'id' | 'nome' | 'categoria' | 'dataInicio' | 'dataFim'>;
  status: StatusPeriodo | string;
  quantidadeMembros: number;
  posicao?: number | null;
}

export interface OpcoesLinhaRanking {
  posicao: number;
  nome: string;
  usuario: string;
  pontos: number;
  voce?: boolean;
}

export interface OpcoesLinhaAtividade {
  nome: string;
  pontos: number;
  feitoHoje?: boolean;
}

export interface OpcoesLinhaMembro {
  nome: string;
  usuario: string;
  voce?: boolean;
  dono?: boolean;
  podeRemover?: boolean;
  aoRemover?: () => void;
}

export interface ComentarioConclusaoGrupo {
  id: string;
  nome: string;
  usuario: string;
  texto: string;
  dataHora: string;
}

export interface DadosPostagemGrupo {
  id?: string;
  nome: string;
  usuario: string;
  voce?: boolean;
  quando: string;
  grupo: string;
  atividade: string;
  pontos: number;
  texto: string;
  foto?: string;
  curtidas?: number;
  curtiu?: boolean;
  comentarios?: number;
  listaComentarios?: ComentarioConclusaoGrupo[];
  idUsuarioAtual?: string;
  usuarioAtual?: { id: string; name: string; username: string } | null;
  persistirNoBanco?: boolean;
}

export interface OpcoesCartaoPostagemGrupo {
  aoExcluir?: () => void;
}

export type TomConvite = 'neutro' | 'lima' | 'perigo' | 'acao' | 'encerrado';

export interface MetaConvite {
  categoria: string;
  quantidadeMembros: number;
  dataInicio: string;
  dataFim: string;
}

export interface OpcoesTelaConvite {
  iconeNome: string;
  tom: TomConvite | string;
  titulo: string;
  texto: string;
  meta?: MetaConvite;
  acoes: HTMLElement[];
  destinoLogo: string;
}

export interface OpcoesAcaoConvite {
  href?: string;
  variante?: VarianteBotao | string;
  aoClicar?: () => void;
}

// "1 membro" / "5 membros"
export function textoMembros(quantidade: number): string {
  return `${quantidade} ${quantidade === 1 ? 'membro' : 'membros'}`;
}

// "13 out – 12 nov"
export function textoPeriodo(dataInicio: string, dataFim: string): string {
  return `${formatarDia(dataInicio)} – ${formatarDia(dataFim)}`;
}

// Ranking com empate na mesma posição, sem pular (1º, 1º, 2º).
// RUBRICA: programação funcional (sort e map; a posição só muda quando os pontos mudam)
export function calcularPosicoes<T extends PessoaComPontos>(pessoas: T[]): Array<PessoaComPosicao<T>> {
  const ordenadas = [...pessoas].sort((a, b) => b.pontos - a.pontos);
  let posicao = 0;
  let anterior: number | null = null;
  return ordenadas.map((pessoa) => {
    if (pessoa.pontos !== anterior) {
      posicao += 1;
      anterior = pessoa.pontos;
    }
    return { ...pessoa, posicao };
  });
}

// ---------------------------------------------------------------------------
// Lista de grupos

// grupo: { id, nome, categoria, dataInicio, dataFim } ; status: 'andamento' | ...
export function criarCartaoGrupo({ grupo, status, quantidadeMembros, posicao }: OpcoesCartaoGrupo): HTMLLIElement {
  const item = criarElemento('li');
  const link = criarElemento('a', 'flex items-center gap-3 p-4 hover:bg-surface-2');
  link.href = `grupo.html?id=${encodeURIComponent(grupo.id)}`;

  const conteudo = criarElemento('div', 'min-w-0 flex-1 space-y-1.5');
  conteudo.appendChild(criarElemento('p', 'truncate text-[17px] leading-[22px] font-semibold', grupo.nome));

  const chips = criarElemento('div', 'flex flex-wrap items-center gap-2');
  chips.appendChild(criarChipCategoria(grupo.categoria));
  chips.appendChild(criarSeloStatus(status));
  conteudo.appendChild(chips);

  let prazo = `Até ${formatarDia(grupo.dataFim)}`;
  if (status === 'nao-iniciado') {
    prazo = `Começa em ${formatarDia(grupo.dataInicio)}`;
  } else if (status === 'encerrado') {
    prazo = `Encerrado em ${formatarDia(grupo.dataFim)}`;
  }
  conteudo.appendChild(criarElemento('p', 'text-[13px] text-ink-2', `${textoMembros(quantidadeMembros)} · ${prazo}`));
  link.appendChild(conteudo);

  if (posicao && status !== 'nao-iniciado') {
    const bloco = criarElemento('div', 'text-center');
    bloco.appendChild(criarElemento('p', 'tnum text-[26px] leading-7 font-bold', `${posicao}º`));
    bloco.appendChild(criarElemento('p', 'text-[11px] font-medium text-ink-2', status === 'encerrado' ? 'final' : 'posição'));
    link.appendChild(bloco);
  }

  link.appendChild(icone('ChevronRight', { tamanho: 18, classe: 'shrink-0 text-ink-2' }));
  item.appendChild(link);
  return item;
}

// ---------------------------------------------------------------------------
// Tela do grupo

// Link de convite do grupo: convite.html?codigo=CÓDIGO (mesma pasta da página atual).
export function montarLinkConvite(codigo: string): string {
  const baseUrl = window.location.origin + window.location.pathname.replace(/[^/]*$/, '');
  return montarLinkConvitePuro(codigo, baseUrl);
}

async function copiarTexto(texto: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // Fallback para execCommand logo abaixo.
    }
  }

  if (typeof document === 'undefined') return false;

  const area = document.createElement('textarea');
  area.value = texto;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  area.style.pointerEvents = 'none';
  document.body.appendChild(area);

  try {
    area.select();
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
}

export function criarCaixaLink(link: string): HTMLDivElement {
  const caixa = criarElemento('div', 'mt-4 flex items-center gap-2 rounded-[12px] bg-surface p-2 pl-3.5');
  caixa.appendChild(criarElemento('span', 'min-w-0 flex-1 truncate text-[14px] text-ink-2', link.replace(/^https?:\/\//, '')));
  const copiar = criarBotaoAcao('Copiar', {
    variante: 'secondary', tamanho: 'p', iconeNome: 'Copy', iconeTamanho: 15,
    aoClicar: async () => {
      const copiou = await copiarTexto(link);
      mostrarToast(copiou ? 'Link de convite copiado' : 'Não foi possível copiar o link');
    },
  });
  caixa.appendChild(copiar);
  return caixa;
}

export function criarLinhaRanking({ posicao, nome, usuario, pontos, voce }: OpcoesLinhaRanking): HTMLLIElement {
  const linha = criarElemento('li', juntar('relative flex items-center gap-3 px-4 py-3', voce && 'bg-action-tint'));
  if (voce) {
    const marca = criarElemento('span', 'absolute inset-y-0 left-0 w-1 bg-action');
    marca.setAttribute('aria-hidden', 'true');
    linha.appendChild(marca);
  }
  const lugar = criarElemento('span', juntar('tnum w-9 text-center', posicao <= 3 ? 'text-[20px] font-bold' : 'text-[16px] font-medium text-ink-2'));
  lugar.appendChild(criarElemento('span', 'sr-only', 'Posição '));
  lugar.appendChild(document.createTextNode(`${posicao}º`));
  linha.appendChild(lugar);
  linha.appendChild(criarAvatarIniciais(nome, 38));

  const link = criarElemento('a', 'min-w-0 flex-1 truncate text-[16px] font-semibold hover:underline');
  link.href = voce ? 'perfil.html' : `perfil.html?usuario=${encodeURIComponent(usuario)}`;
  link.appendChild(document.createTextNode(nome));
  if (voce) {
    link.appendChild(criarElemento('span', 'ml-2 rounded-full bg-action px-2 py-0.5 align-middle text-[11px] font-semibold text-white', 'Você'));
  }
  linha.appendChild(link);

  const total = criarElemento('span', 'tnum text-[17px] font-bold', String(pontos));
  total.appendChild(criarElemento('span', 'ml-1 text-[12px] font-medium text-ink-2', 'pts'));
  linha.appendChild(total);
  return linha;
}

export function criarLinhaAtividade({ nome, pontos, feitoHoje }: OpcoesLinhaAtividade): HTMLLIElement {
  const linha = criarElemento('li', 'flex items-center gap-3 px-4 py-3.5');
  linha.appendChild(criarElemento('span', 'min-w-0 flex-1 text-[16px] font-medium', nome));
  if (feitoHoje) {
    const selo = criarElemento('span', 'inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-xs font-semibold text-black');
    selo.appendChild(icone('Check', { tamanho: 12, espessura: 3 }));
    selo.appendChild(document.createTextNode('Feito hoje'));
    linha.appendChild(selo);
  }
  linha.appendChild(criarElemento('span', 'tnum rounded-full bg-surface-2 px-2.5 py-1 text-[13px] font-semibold', `+${pontos} pts`));
  return linha;
}

export function criarLinhaMembro({ nome, usuario, voce, dono, podeRemover, aoRemover }: OpcoesLinhaMembro): HTMLLIElement {
  const linha = criarElemento('li', 'flex items-center gap-3 px-4 py-3');
  linha.appendChild(criarAvatarIniciais(nome, 40));

  const link = criarElemento('a', 'min-w-0 flex-1 leading-5');
  link.href = voce ? 'perfil.html' : `perfil.html?usuario=${encodeURIComponent(usuario)}`;
  link.appendChild(criarElemento('b', 'block truncate text-[16px] font-semibold', voce ? `${nome} (você)` : nome));
  link.appendChild(criarElemento('span', 'text-[13px] text-ink-2', `@${usuario}`));
  linha.appendChild(link);

  if (dono) {
    const selo = criarElemento('span', 'inline-flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-xs font-semibold text-white');
    selo.appendChild(icone('Crown', { tamanho: 12 }));
    selo.appendChild(document.createTextNode('Dono'));
    linha.appendChild(selo);
  }
  if (podeRemover && aoRemover) {
    const remover = criarElemento('button', 'press min-h-11 rounded-full px-3 text-[14px] font-semibold text-danger hover:bg-danger-tint', 'Remover');
    remover.type = 'button';
    remover.addEventListener('click', aoRemover);
    linha.appendChild(remover);
  }
  return linha;
}

// post: { nome, usuario, voce, quando, grupo, atividade, pontos, texto, foto }
export function criarCartaoPostagem(
  post: DadosPostagemGrupo,
  { aoExcluir }: OpcoesCartaoPostagemGrupo = {}
): HTMLElement {
  const cartao = criarElemento('article', 'rounded-[14px] bg-surface');
  const destino = post.voce ? 'perfil.html' : `perfil.html?usuario=${encodeURIComponent(post.usuario)}`;

  const topo = criarElemento('div', 'flex items-center gap-3 p-4 pb-3');
  const linkAvatar = criarElemento('a');
  linkAvatar.href = destino;
  linkAvatar.appendChild(criarAvatarIniciais(post.nome));
  topo.appendChild(linkAvatar);
  const dados = criarElemento('div', 'min-w-0 flex-1 leading-5');
  const linkNome = criarElemento('a', 'block truncate text-[16px] font-semibold hover:underline', post.nome);
  linkNome.href = destino;
  dados.appendChild(linkNome);
  dados.appendChild(criarElemento('p', 'truncate text-[13px] text-ink-2', `@${post.usuario} · ${post.quando}`));
  topo.appendChild(dados);
  if (aoExcluir) {
    const excluir = criarElemento('button', 'press flex size-11 items-center justify-center rounded-full text-ink-2 hover:bg-danger-tint hover:text-danger');
    excluir.type = 'button';
    excluir.setAttribute('aria-label', 'Excluir postagem');
    excluir.appendChild(icone('Trash2', { tamanho: 19 }));
    excluir.addEventListener('click', aoExcluir);
    topo.appendChild(excluir);
  }
  cartao.appendChild(topo);

  const etiquetas = criarElemento('div', 'flex flex-wrap items-center gap-2 px-4');
  const grupo = criarElemento('span', 'inline-flex items-center rounded-full bg-black px-2.5 py-1 text-xs font-semibold text-white', post.grupo);
  etiquetas.appendChild(grupo);
  etiquetas.appendChild(criarElemento('span', 'rounded-full bg-lime px-2.5 py-1 text-xs font-semibold text-black', `${post.atividade} · +${post.pontos} pts`));
  cartao.appendChild(etiquetas);

  cartao.appendChild(criarElemento('p', 'px-4 pt-3 text-[17px] leading-6', post.texto));

  if (post.foto) {
    const foto = criarElemento('img', 'mt-3 aspect-[4/3] w-full bg-surface-2 object-cover');
    foto.src = post.foto;
    foto.alt = `Foto de ${post.nome}: ${post.texto.slice(0, 60)}`;
    foto.loading = 'lazy';
    cartao.appendChild(foto);
  }

  function formatarTempoComentario(dataHora: string): string {
    const segundos = Math.floor((Date.now() - new Date(dataHora).getTime()) / 1000);
    const minutos = Math.floor(segundos / 60);
    const horas = Math.floor(minutos / 60);
    const dias = Math.floor(horas / 24);
    if (minutos < 1) return 'agora';
    if (minutos < 60) return `há ${minutos} min`;
    if (horas < 24) return `há ${horas} h`;
    if (dias === 1) return 'ontem';
    if (dias < 7) return `há ${dias} dias`;
    return new Date(dataHora).toLocaleDateString('pt-BR');
  }

  function criarItemComentarioGrupo(comentario: ComentarioConclusaoGrupo): HTMLLIElement {
    const item = criarElemento('li', 'flex items-start gap-2.5 rounded-[12px] bg-surface-2 px-3 py-2.5');
    item.appendChild(criarAvatarIniciais(comentario.nome, 28));
    const corpo = criarElemento('div', 'min-w-0 flex-1 leading-snug');
    const topoComentario = criarElemento('div', 'flex flex-wrap items-baseline gap-1.5');
    topoComentario.appendChild(criarElemento('span', 'text-[13px] font-semibold text-ink', comentario.nome));
    topoComentario.appendChild(
      criarElemento('span', 'text-[12px] text-ink-2', `@${comentario.usuario} · ${formatarTempoComentario(comentario.dataHora)}`)
    );
    corpo.appendChild(topoComentario);
    corpo.appendChild(criarElemento('p', 'mt-0.5 text-[14px] text-ink break-words', comentario.texto));
    item.appendChild(corpo);
    return item;
  }

  const devePersistir = Boolean(post.id && post.idUsuarioAtual && post.persistirNoBanco !== false);
  const barra = criarElemento('div', 'flex items-center gap-1 p-2');
  let curtidas = post.curtidas ?? 0;
  let curtiu = Boolean(post.curtiu);
  const curtir = criarElemento('button', 'press flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[15px] font-medium hover:bg-surface-2 text-ink-2');
  curtir.type = 'button';
  curtir.setAttribute('aria-pressed', String(curtiu));
  const contagem = criarElemento('span', 'tnum', String(curtidas));
  function desenharCurtir(): void {
    curtir.replaceChildren();
    curtir.classList.toggle('text-coral-ink', curtiu);
    curtir.classList.toggle('text-ink-2', !curtiu);
    curtir.setAttribute('aria-pressed', String(curtiu));
    curtir.setAttribute('aria-label', curtiu ? 'Descurtir conclusão' : 'Curtir conclusão');
    contagem.textContent = String(curtidas);
    curtir.appendChild(icone('Heart', { tamanho: 20, preencher: curtiu }));
    curtir.appendChild(contagem);
    curtir.appendChild(criarElemento('span', '', 'Curtir'));
  }
  curtir.addEventListener('click', async () => {
    if (devePersistir && post.id && post.idUsuarioAtual) {
      curtir.disabled = true;
      try {
        const resultado = await alternarCurtidaConclusaoGrupo(post.id, post.idUsuarioAtual);
        curtiu = resultado.curtiu;
        curtidas = resultado.total;
        desenharCurtir();
      } catch (erro) {
        mostrarToast(erro instanceof Error ? erro.message : 'Não foi possível atualizar a curtida.');
      } finally {
        curtir.disabled = false;
      }
      return;
    }
    curtiu = !curtiu;
    curtidas += curtiu ? 1 : -1;
    desenharCurtir();
  });
  desenharCurtir();
  barra.appendChild(curtir);

  const listaComentarios: ComentarioConclusaoGrupo[] = [...(post.listaComentarios ?? [])];
  let totalComentarios = post.listaComentarios ? listaComentarios.length : (post.comentarios ?? 0);
  let comentariosAbertos = false;

  const comentar = criarElemento('button', 'press flex min-h-11 items-center gap-2 rounded-full px-3.5 text-[15px] font-medium text-ink-2 hover:bg-surface-2');
  comentar.type = 'button';
  function desenharComentar(): void {
    comentar.replaceChildren();
    comentar.classList.toggle('text-action', comentariosAbertos);
    comentar.classList.toggle('text-ink-2', !comentariosAbertos);
    comentar.setAttribute('aria-expanded', String(comentariosAbertos));
    comentar.appendChild(icone('MessageCircle', { tamanho: 20 }));
    comentar.appendChild(criarElemento('span', 'tnum', String(totalComentarios)));
    comentar.appendChild(document.createTextNode('Comentar'));
  }

  const secaoComentarios = criarElemento('div', 'flex flex-col gap-3 border-t border-line/60 px-4 pt-3 pb-4');
  secaoComentarios.hidden = true;

  const ulComentarios = criarElemento('ul', 'flex flex-col gap-2');
  const vazioComentarios = criarElemento(
    'p',
    'text-[13px] text-ink-2',
    'Nenhum comentário ainda. Seja a primeira pessoa a comentar!'
  );

  function renderizarComentarios(): void {
    ulComentarios.replaceChildren(...listaComentarios.map(criarItemComentarioGrupo));
    vazioComentarios.hidden = listaComentarios.length > 0;
  }

  const formComentario = criarElemento('form', 'flex items-center gap-2');
  const inputComentario = criarElemento(
    'input',
    'min-w-0 flex-1 rounded-[10px] border border-line bg-surface px-3 py-2 text-[14px] text-ink placeholder:text-[#8a8a86] focus:border-action focus:outline-none'
  );
  inputComentario.type = 'text';
  inputComentario.placeholder = 'Escreva um comentário...';
  inputComentario.setAttribute('aria-label', 'Escreva um comentário');

  const botaoEnviar = criarBotaoAcao('Enviar', { tipo: 'submit', tamanho: 'p', extra: 'shrink-0' });
  formComentario.append(inputComentario, botaoEnviar);

  formComentario.addEventListener('submit', async (evento: SubmitEvent) => {
    evento.preventDefault();
    const texto = inputComentario.value.trim();
    if (!texto) return;

    const idUsuario = post.idUsuarioAtual ?? post.usuarioAtual?.id;
    const nomeAutor = post.usuarioAtual?.name ?? 'Você';
    const usernameAutor = post.usuarioAtual?.username ?? 'voce';

    if (devePersistir && post.id && idUsuario) {
      botaoEnviar.disabled = true;
      try {
        const criado = await criarComentario({
          idConclusaoGrupo: post.id,
          idUsuario,
          texto,
        });
        listaComentarios.push({
          id: criado.id,
          nome: nomeAutor,
          usuario: usernameAutor,
          texto: criado.texto,
          dataHora: criado.dataHora,
        });
        totalComentarios = listaComentarios.length;
        inputComentario.value = '';
        renderizarComentarios();
        desenharComentar();
      } catch (erro) {
        mostrarToast(erro instanceof Error ? erro.message : 'Não foi possível publicar o comentário.');
      } finally {
        botaoEnviar.disabled = false;
      }
      return;
    }

    listaComentarios.push({
      id: crypto.randomUUID(),
      nome: nomeAutor,
      usuario: usernameAutor,
      texto,
      dataHora: new Date().toISOString(),
    });
    totalComentarios += 1;
    inputComentario.value = '';
    renderizarComentarios();
    desenharComentar();
  });

  secaoComentarios.append(vazioComentarios, ulComentarios, formComentario);

  comentar.addEventListener('click', () => {
    comentariosAbertos = !comentariosAbertos;
    secaoComentarios.hidden = !comentariosAbertos;
    desenharComentar();
    if (comentariosAbertos) {
      inputComentario.focus();
    }
  });

  renderizarComentarios();
  desenharComentar();
  barra.appendChild(comentar);
  cartao.appendChild(barra);
  cartao.appendChild(secaoComentarios);
  return cartao;
}

// ---------------------------------------------------------------------------
// Convite

const TONS_CONVITE: Record<string, string> = {
  neutro: 'bg-surface-2 text-ink-2',
  lima: 'bg-lime text-black',
  perigo: 'bg-danger-tint text-danger',
  acao: 'bg-action-tint text-action',
  encerrado: 'bg-surface-2 text-closed',
};

// Monta a tela do convite. acoes: lista de botões/links já criados.
export function criarTelaConvite({ iconeNome, tom, titulo, texto, meta, acoes, destinoLogo }: OpcoesTelaConvite): HTMLDivElement {
  const raiz = criarElemento('div', 'flex min-h-dvh flex-col items-center justify-center px-4 py-10');

  const linkLogo = criarElemento('a', 'mb-8');
  linkLogo.href = destinoLogo;
  linkLogo.appendChild(criarLogo(22));
  raiz.appendChild(linkLogo);

  const cartao = criarElemento('div', 'w-full max-w-[420px] rounded-[22px] bg-surface p-6 text-center shadow-[0_2px_12px_rgb(0_0_0/0.06)]');
  const circulo = criarElemento('span', juntar('mx-auto flex size-16 items-center justify-center rounded-full', TONS_CONVITE[tom]));
  circulo.appendChild(icone(iconeNome, { tamanho: 30 }));
  cartao.appendChild(circulo);
  cartao.appendChild(criarElemento('h1', 'mt-5 text-[26px] leading-8 font-bold tracking-[-0.02em]', titulo));
  cartao.appendChild(criarElemento('p', 'mt-2 text-[16px] leading-[22px] text-ink-2', texto));

  if (meta) {
    const caixa = criarElemento('div', 'mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-[14px] bg-surface-2 p-3 text-[13px] text-ink-2');
    caixa.appendChild(criarChipCategoria(meta.categoria));
    caixa.appendChild(criarElemento('span', '', textoMembros(meta.quantidadeMembros)));
    caixa.appendChild(criarElemento('span', '', textoPeriodo(meta.dataInicio, meta.dataFim)));
    cartao.appendChild(caixa);
  }

  const area = criarElemento('div', 'mt-6 flex flex-col gap-2');
  acoes.forEach((acao) => area.appendChild(acao));
  cartao.appendChild(area);

  raiz.appendChild(cartao);
  return raiz;
}

// Botão/link largo usado no cartão do convite.
export function criarAcaoConvite(
  texto: string,
  { href, variante = 'primary', aoClicar }: OpcoesAcaoConvite = {}
): HTMLAnchorElement | HTMLButtonElement {
  if (href) {
    return criarLinkAcao(texto, { href, variante, extra: 'w-full' });
  }
  return criarBotaoAcao(texto, { variante, extra: 'w-full', aoClicar });
}
