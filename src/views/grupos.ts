import { exigirLogin } from '../components/auth';
import {
  criarElemento, criarTituloGrande, criarLinkAcao, criarBotaoAcao, criarVazio, CLASSE_INPUT,
} from '../components/ui';
import { criarCartaoGrupo } from '../components/grupos';
import { obterUsuarioAtual } from '../data/index';
import { listarMeusGrupos, type MeuGrupo } from '../data/consultasGrupos';
import { extrairCodigo } from '../rules/codigoConvite';
import type { StatusPeriodo } from '../utils/periodo';

interface SecaoGrupo {
  chave: StatusPeriodo;
  titulo: string;
}

const SECOES: SecaoGrupo[] = [
  { chave: 'andamento', titulo: 'Em andamento' },
  { chave: 'nao-iniciado', titulo: 'Não iniciado' },
  { chave: 'encerrado', titulo: 'Encerrado' },
];

// US19 / Task #72-73 — Página de grupos.
// Lista "meus grupos" (sou membro, não bloqueado): nome, categoria, minha posição e prazo;
// cada cartão leva para grupo.html?id=<id>. Estado vazio quando não participo de nenhum.
// "Criar grupo" vai para a página existente; "Entrar com link" encaminha o código para o
// convite (não implementa aqui a lógica de entrar no grupo — fora do escopo da US19).
export async function iniciarPaginaGrupos(): Promise<void> {
  const autorizado = await exigirLogin();
  if (!autorizado) return;

  const usuario = await obterUsuarioAtual();

  let meusGrupos: MeuGrupo[] = [];
  try {
    meusGrupos = await listarMeusGrupos(usuario?.id ?? null);
  } catch (erro) {
    // Falha ao consultar o Supabase: não quebra a página; mostra estado vazio e loga.
    console.error('Não foi possível carregar seus grupos no Supabase:', erro);
    meusGrupos = [];
  }

  montarPagina(meusGrupos);
}

function criarSecao(secao: SecaoGrupo, grupos: MeuGrupo[]): HTMLElement {
  const bloco = criarElemento('section', 'mb-6');
  bloco.setAttribute('aria-label', secao.titulo);
  bloco.appendChild(
    criarElemento('h2', 'mb-2 px-1 text-[13px] font-semibold tracking-wide text-ink-2 uppercase', secao.titulo)
  );
  const lista = criarElemento('ul', 'divide-y divide-line/70 overflow-hidden rounded-[18px] bg-surface');
  grupos.forEach((grupo) => {
    lista.appendChild(
      criarCartaoGrupo({
        grupo,
        status: secao.chave,
        quantidadeMembros: grupo.quantidadeMembros,
        posicao: grupo.minhaPosicao,
      })
    );
  });
  bloco.appendChild(lista);
  return bloco;
}

// "Entrar com link": aceita o link inteiro ou só o código (regra pura extrairCodigo).
function criarFormularioCodigo(): HTMLFormElement {
  const formulario = criarElemento('form', 'mt-4 flex gap-2');
  const rotulo = criarElemento('label', 'sr-only', 'Código de convite');
  rotulo.htmlFor = 'codigo-convite';
  const campo = criarElemento('input', CLASSE_INPUT);
  campo.id = 'codigo-convite';
  campo.placeholder = 'Tenho um código de convite';
  campo.autocapitalize = 'none';
  const entrar = criarBotaoAcao('Entrar', { variante: 'secondary', extra: 'shrink-0', tipo: 'submit', desabilitado: true });

  campo.addEventListener('input', () => {
    entrar.disabled = campo.value.trim() === '';
  });
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const codigo = extrairCodigo(campo.value);
    if (codigo) {
      window.location.href = `convite.html?codigo=${encodeURIComponent(codigo)}`;
    }
  });

  formulario.appendChild(rotulo);
  formulario.appendChild(campo);
  formulario.appendChild(entrar);
  return formulario;
}

function montarPagina(meusGrupos: MeuGrupo[]): void {
  const conteudo = document.querySelector('#conteudo')!;
  conteudo.replaceChildren();

  const botaoCriar = criarLinkAcao('Criar grupo', { href: 'criar-grupo.html', tamanho: 'm', iconeNome: 'Plus' });
  conteudo.appendChild(criarTituloGrande({ titulo: 'Grupos', direita: botaoCriar }));

  if (meusGrupos.length === 0) {
    conteudo.appendChild(
      criarVazio({
        iconeNome: 'Users',
        titulo: 'Nenhum grupo ainda',
        texto: 'Você ainda não está em nenhum grupo. Crie um ou entre por um link de convite.',
        acao: criarLinkAcao('Criar grupo', { href: 'criar-grupo.html' }),
      })
    );
  } else {
    // Programação funcional: filter agrupa os grupos por status (andamento / não iniciado / encerrado)
    SECOES.forEach((secao) => {
      const doStatus = meusGrupos.filter((g) => g.status === secao.chave);
      if (doStatus.length > 0) {
        conteudo.appendChild(criarSecao(secao, doStatus));
      }
    });
  }

  conteudo.appendChild(criarFormularioCodigo());
}
